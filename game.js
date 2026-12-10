import { areas, stages, roles, laneY } from './world.js';
import { render, cameraMetrics } from './art.js';
import { Music } from './music.js';
import { isUnlocked, rankFor, ranks, loadProgress, saveProgress } from './progress.js';

const $ = id => document.getElementById(id);
const g = $('street').getContext('2d');
const music = new Music();
const keys = new Set();
const pointers = new Map();
const mobile = matchMedia('(pointer: coarse)');
const portrait = matchMedia('(orientation: portrait)');
const testMode = new URLSearchParams(location.search).get('test') === '1';
const storage = () => localStorage;
const progress = loadProgress(testMode, storage);
const records = progress.records;
const allowed = number => testMode || isUnlocked(number, records);
const persist = () => saveProgress(testMode, storage, progress);

const ROLE_COLORS = {
  DRUM: '#ff52a8',
  BASS: '#39f0ff',
  SYNTH: '#c27dff',
  MELODY: '#ffe45e',
  PERC: '#ff9642',
  VOICE: '#ff66c4',
  HARM: '#7affc2',
  AUX: '#9ee8ff'
};

const finaleLength = 4;
const lookahead = 0.085;
const newPartLead = 0.09;

let selected = stages[0];
let starting = false;
let previous = performance.now();
let lastUI = '';
let scheduler;
let pausedAt = null;
let pausing = false;
let pauseIntent = false;
let manualPause = false;

const newState = (mode, stage) => ({
  stage,
  mode,
  x: stage.startX,
  py: laneY[0],
  lane: 0,
  facing: 1,
  lookahead: 48,
  camera: 0,
  move: 0,
  phase: 0,
  time: 0,
  hitAnim: 0,
  laneHop: 0,
  displayScore: 0,
  restored: new Set(),
  opened: new Set(),
  live: new Set(),
  pending: {},
  audible: {},
  parts: {},
  commits: [],
  swaps: new Set(),
  nextStep: 0,
  counts: { PERFECT: 0, GOOD: 0, MISS: 0 },
  score: 0,
  lastBeat: null,
  lastVisualBeat: -1,
  boost: 0,
  streak: 0,
  hints: [],
  roleLevels: music.roleLevels,
  fx: { waves: [], arcs: [], particles: [] }
});

let state = newState('title', selected);

const active = () => state.mode === 'play' || state.mode === 'finale';
const rotationBlocked = () => mobile.matches && portrait.matches;
const clock = () => (music.ctx && music.bus ? music.ctx.currentTime : performance.now() / 1000);
const stageNo = n => String(n).padStart(2, '0');
const scoreText = n => n.toLocaleString('ja-JP');
const formatClock = sec => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

// --- Particle & FX Spawners ---
function spawnHitFX(s, obj, result, firstRestore) {
  const fx = s.fx;
  const col = ROLE_COLORS[obj.role] || '#ff52a8';
  const ox = obj.x;
  const oy = laneY[obj.lane] - (obj.role === 'PERC' ? 16 : 62);
  const t = s.time;

  if (result === 'MISS') return;

  s.hitAnim = 1;
  fx.waves.push({
    x: ox,
    y: oy,
    r0: 14,
    r1: firstRestore ? 250 : 120,
    color: firstRestore ? '#ff58c6' : col,
    born: t,
    dur: firstRestore ? 0.72 : 0.42
  });

  if (firstRestore) {
    fx.waves.push({
      x: ox,
      y: oy,
      r0: 8,
      r1: 185,
      color: '#4ef4ff',
      born: t + 0.06,
      dur: 0.62
    });
  }

  const count = firstRestore ? 16 : result === 'PERFECT' ? 10 : 6;
  const glyphs = ['✦', '♪', '♫', '★', '✧'];
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = 75 + Math.random() * (firstRestore ? 155 : 95);
    fx.particles.push({
      x: ox,
      y: oy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      g: 160,
      size: 13 + Math.random() * 10,
      glyph: glyphs[i % glyphs.length],
      color: i % 3 === 0 ? '#fff570' : i % 3 === 1 ? col : '#6ef7ff',
      born: t,
      dur: 0.55 + Math.random() * 0.35,
      spin: (Math.random() - 0.5) * 3
    });
  }
}

function spawnLinkFX(s, link) {
  const fx = s.fx;
  const t = s.time;
  const doorX = (link.from + link.to) / 2;
  const doorY = 296;

  fx.waves.push({
    x: doorX,
    y: doorY,
    r0: 18,
    r1: 290,
    color: '#5cf7ff',
    born: t,
    dur: 0.85
  });

  for (const id of link.pair) {
    const o = s.stage.byId[id];
    if (!o) continue;
    fx.arcs.push({
      x1: o.x,
      y1: laneY[o.lane] - 55,
      x2: doorX,
      y2: doorY,
      color: ROLE_COLORS[o.role] || '#5cf7ff',
      born: t,
      dur: 0.8
    });
  }

  for (let i = 0; i < 18; i++) {
    const ang = (Math.PI * 2 * i) / 18;
    const spd = 95 + Math.random() * 140;
    fx.particles.push({
      x: doorX,
      y: doorY,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 50,
      g: 120,
      size: 16,
      glyph: i % 2 ? '✦' : '♫',
      color: i % 2 ? '#dcff54' : '#5cf7ff',
      born: t,
      dur: 0.8,
      spin: (Math.random() - 0.5) * 2
    });
  }
}

function spawnAmbientNotes(s) {
  const fx = s.fx;
  const t = s.time;
  if (fx.particles.length > 65) return;
  for (const o of Object.values(s.parts)) {
    fx.particles.push({
      x: o.x + (Math.random() - 0.5) * 44,
      y: laneY[o.lane] - 78,
      vx: (Math.random() - 0.5) * 26,
      vy: -52 - Math.random() * 28,
      g: -8,
      size: 14,
      glyph: Math.random() > 0.45 ? '♪' : '♫',
      color: ROLE_COLORS[o.role] || '#fff570',
      born: t,
      dur: 0.9,
      grow: true
    });
  }
}

// --- Screen & Responsive Layout ---
const show = mode => {
  for (const id of ['title', 'select', 'results', 'ending']) $(id).hidden = mode !== id;
  const isPlaying = mode === 'play' || mode === 'finale';
  $('hud').hidden = !isPlaying;
  $('stage').classList.toggle('is-playing', isPlaying);
  $('pause-btn').hidden = mode !== 'play' || state.finaleAt !== undefined;
  $('pause').hidden = !manualPause || !isPlaying;
  $('district').textContent = mode === 'title' ? 'NOX LUME CITY' : areas[state.stage.area].name;
  fit();
};

function fit() {
  const r = $('frame').getBoundingClientRect();
  const v = window.visualViewport;
  const scale = Math.min(r.width / 1200, r.height / 675, (v?.width || r.width) / 1200, (v?.height || r.height) / 675);
  $('stage').style.setProperty('--scale', scale);
  const showTouch = mobile.matches && state.mode === 'play' && state.finaleAt === undefined && !manualPause;
  $('touch').hidden = !showTouch;
  $('footer-help').textContent = mobile.matches
    ? '左右で移動　／　上下でレーン切替　／　光が重なる瞬間に JAM'
    : '← → / A D　移動　／　↑ ↓ / W S　レーン・通路　／　SPACE　演奏　／　ESC　一時停止';
  $('frame').inert = rotationBlocked();
  const shouldPause = active() && (manualPause || rotationBlocked());
  if (shouldPause !== pauseIntent) {
    pauseIntent = shouldPause;
    clearInput();
    syncPause();
  }
}

async function syncPause() {
  if (pausing) return;
  pausing = true;
  try {
    if (pauseIntent && pausedAt === null) {
      pausedAt = clock();
      if (music.ctx && music.bus && music.ctx.state === 'running') await music.ctx.suspend();
    }
    if (!pauseIntent && pausedAt !== null) {
      if (music.ctx && music.bus && music.ctx.state === 'suspended') await music.ctx.resume();
      else if (active()) state.start += clock() - pausedAt;
      pausedAt = null;
    }
  } catch {
    if (!pauseIntent && pausedAt !== null) {
      const elapsed = pausedAt - state.start;
      music.stop();
      state.start = clock() - elapsed;
      pausedAt = null;
    }
  } finally {
    pausing = false;
    if ((!pauseIntent && pausedAt !== null) || (pauseIntent && pausedAt === null)) syncPause();
  }
}

function setManualPause(on) {
  if (!active() || state.finaleAt !== undefined) return;
  manualPause = on;
  $('pause').hidden = !on;
  if (on) {
    $('pause-stage').textContent = `STAGE ${stageNo(state.stage.number)}　／　${state.stage.name}`;
    $('pause-goal').textContent = '目標　' + state.stage.objective;
    $('pause-heading').focus({ preventScroll: true });
  } else {
    $('stage').focus({ preventScroll: true });
  }
  fit();
}

new ResizeObserver(fit).observe($('frame'));
window.visualViewport?.addEventListener('resize', fit);
for (const q of [mobile, portrait]) q.addEventListener('change', fit);

$('full').hidden = !document.fullscreenEnabled || !document.documentElement.requestFullscreen;
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('full').hidden = true;
  }
};
document.addEventListener('fullscreenchange', () => {
  $('full').textContent = document.fullscreenElement ? '⛶ 全画面解除' : '⛶ 全画面';
  fit();
});

function muteLabel() {
  $('mute').textContent = progress.muted ? '🔇 音 OFF' : '🔊 音 ON';
  $('mute').setAttribute('aria-pressed', String(progress.muted));
}
$('mute').onclick = () => {
  progress.muted = !progress.muted;
  music.mute(progress.muted);
  muteLabel();
  persist();
};
muteLabel();

$('pause-btn').onclick = () => setManualPause(!manualPause);
$('pause-resume').onclick = () => {
  music.playUI('start');
  setManualPause(false);
};
$('pause-retry').onclick = () => {
  manualPause = false;
  $('pause').hidden = true;
  start(state.stage);
};
$('pause-map').onclick = () => {
  manualPause = false;
  $('pause').hidden = true;
  music.stop();
  clearInterval(scheduler);
  openMap(state.stage);
};

// --- Map & Stage Select ---
function openMap(stage = selected) {
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  state = newState('select', stage);
  selectStage(stage);
  show('select');
  $('stage-list').firstElementChild?.focus({ preventScroll: true });
}

const areaTabs = areas.map((area, i) => {
  const button = document.createElement('button');
  button.textContent = area.name;
  button.style.setProperty('--area-color', area.color);
  button.onclick = () => {
    music.playUI('click');
    selectStage(stages.slice(i * 3, i * 3 + 3).find(s => allowed(s.number)) ?? stages[i * 3]);
  };
  $('area-tabs').append(button);
  return button;
});

const stageButtons = Array.from({ length: 3 }, (_, i) => {
  const button = document.createElement('button');
  const status = document.createElement('span');
  const name = document.createElement('strong');
  button.className = 'stage-choice';
  button.append(status, name);
  button.onclick = () => {
    music.playUI('click');
    selectStage(stages[selected.area * 3 + i]);
  };
  $('stage-list').append(button);
  return { button, status, name };
});

function selectStage(stage) {
  selected = stage;
  state.stage = stage;
  const area = areas[stage.area];
  $('district').textContent = area.name;
  $('select').style.setProperty('--area-color', area.color);
  const clearedCount = Object.values(records).filter(r => r.clear).length;
  $('campaign-count').textContent = (testMode ? 'TEST MODE　／　' : '') + clearedCount + ' / 12 CLEAR';
  $('campaign-fill').style.width = `${Math.round((clearedCount / 12) * 100)}%`;

  areaTabs.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === stage.area));
    button.classList.toggle('area-locked', !stages.slice(i * 3, i * 3 + 3).some(s => allowed(s.number)));
  });

  stageButtons.forEach(({ button, status, name }, i) => {
    const item = stages[stage.area * 3 + i];
    const unlocked = allowed(item.number);
    const record = records[item.number];
    button.setAttribute('aria-pressed', String(item === stage));
    button.classList.toggle('locked', !unlocked);
    button.classList.toggle('cleared', !!record?.clear);
    status.textContent =
      'STAGE ' + stageNo(item.number) + '　' + (record?.clear ? 'CLEAR' : unlocked ? 'OPEN' : 'LOCKED') +
      (record ? '　RANK ' + record.rank + ' / ' + scoreText(record.score) : '');
    name.textContent = item.name;
  });

  $('stage-meta').textContent =
    'STAGE ' + stageNo(stage.number) + '　／　' + stage.music.genre + '　／　' + stage.music.bpm + ' BPM　／　' + stage.seconds + ' 秒';
  $('stage-name').textContent = stage.name;
  $('stage-theme').textContent = stage.theme;
  $('stage-goal').textContent = '目標　' + stage.objective;
  const best = records[stage.number];
  $('stage-best').textContent = best
    ? 'ベスト ' + scoreText(best.score) + '　／　最高ランク ' + best.rank
    : 'ベスト —　／　最高ランク —';
  $('play-stage').disabled = !allowed(stage.number);
  $('play-stage').innerHTML = allowed(stage.number) ? 'プレイ <span>✦</span>' : '未解放';
}

$('start').onclick = async () => {
  await music.ensureUIReady(progress.muted);
  music.playUI('start');
  openMap(stages.find(s => allowed(s.number) && !records[s.number]?.clear) ?? selected);
};
$('back-title').onclick = () => {
  music.playUI('back');
  state = newState('title', stages[0]);
  show('title');
  $('start').focus({ preventScroll: true });
};
$('play-stage').onclick = () => start(selected);
$('retry').onclick = () => start(state.stage);
$('result-map').onclick = () => {
  music.playUI('back');
  openMap(state.stage);
};
$('ending-map').onclick = () => {
  music.playUI('back');
  openMap(state.stage);
};

// --- Start Stage ---
async function start(stage) {
  if (starting || !allowed(stage.number) || rotationBlocked()) return;
  starting = true;
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  try {
    await music.start(progress.muted);
  } catch {
    music.stop();
  } finally {
    starting = false;
  }
  clearInterval(scheduler);
  clearInput();
  selected = stage;
  state = newState('play', stage);
  state.start = clock() + 0.18;
  lastUI = '';
  $('hud-stage').textContent = `STAGE ${stageNo(stage.number)} - ${stage.name}`;
  show('play');
  $('stage').tabIndex = -1;
  $('stage').focus({ preventScroll: true });
  schedule();
  scheduler = setInterval(schedule, 22);
}

// --- Rhythm Sequencer & Commit Engine ---
function matchingLinks(stage, parts) {
  return stage.links.filter(link => link.pair.every(id => parts[stage.byId[id].role]?.id === id));
}

function schedule() {
  if (!active() || pausedAt !== null) return;
  const now = clock();
  const s = state;
  const { stage } = s;
  const limit = (s.finaleAt ?? stage.seconds + stage.music.beatsPerBar * stage.beat) + finaleLength;
  while (s.nextStep * stage.step + s.start < now + lookahead && s.nextStep * stage.step < limit) {
    const i = s.nextStep++;
    const stepTime = s.start + i * stage.step;
    const changes = [];
    for (const role of roles) {
      const p = s.pending[role];
      if (p && p.step <= i) {
        s.audible[role] = p.object;
        delete s.pending[role];
        changes.push(p.object);
      }
    }
    const live = matchingLinks(stage, s.audible);
    if (changes.length) s.commits.push({ time: stepTime, changes, live });
    const t = stepTime + (i % 2 ? (stage.music.swing ?? 0) * stage.step : 0);
    if (t >= now - 0.035) music.schedule(i, Math.max(t, now), s.audible, stage.music, live.length);
  }
}

function settle(s, now) {
  while (s.commits[0]?.time <= now) {
    const { time, changes, live } = s.commits.shift();
    const elapsed = time - s.start;
    for (const object of changes) {
      const old = s.parts[object.role];
      if (old && old !== object && !s.swaps.has(object.id)) {
        s.swaps.add(object.id);
        s.score += 75;
      }
      s.parts[object.role] = object;
    }
    s.live = new Set(live.map(l => l.id));
    for (const link of live) {
      if (s.opened.has(link.id) || elapsed > s.stage.seconds) continue;
      s.opened.add(link.id);
      s.score += 400;
      s.notice = { text: 'MUSIC LINK! ' + link.name + ' 開放　' + (link.entry ? '車道' : '歩道') + 'から上入力', until: elapsed + 3.4 };
      spawnLinkFX(s, link);
      music.playLinkOpen();
    }
    refreshHints(s);
    checkGoal(s, elapsed);
  }
}

function checkGoal(s, elapsed) {
  if (s.finaleAt !== undefined || elapsed > s.stage.seconds) return;
  const approved = s.stage.goals.some(goal =>
    goal.hits.every(id => s.restored.has(id)) &&
    goal.opened.every(id => s.opened.has(id)) &&
    Object.keys(s.parts).length >= goal.minRoles &&
    s.restored.size >= goal.minRestored
  );
  if (approved) queueFinale(s, Math.max(0, elapsed), true);
}

function queueFinale(s, elapsed, clear) {
  const bar = s.stage.beat * s.stage.music.beatsPerBar;
  s.clear = clear;
  s.finaleAt = Math.ceil((elapsed + 0.1) / bar) * bar;
  s.near = null;
  s.guide = null;
  s.hints = [];
  s.goalsGuide = null;
  s.move = 0;
  s.finaleCamera = s.camera;
  manualPause = false;
  $('pause').hidden = true;
  $('pause-btn').hidden = true;
  clearInput();
  fit();
}

function refreshHints(s) {
  s.hints = s.stage.links.flatMap(link => {
    if (s.opened.has(link.id)) return [];
    const objects = link.pair.map(id => s.stage.byId[id]);
    const from = objects.find(o => s.parts[o.role] === o);
    if (!from) return [];
    return objects.filter(o => s.parts[o.role] !== o && accessible(o, s)).map(to => ({ from, to, link }));
  });
}

// --- Spatial Logic (100% Preserved World Coordinates) ---
const inGate = (gate, x) => x >= gate.from && x <= gate.to;
const accessible = (o, s) => o.gate === undefined || s.opened.has(o.gate);
const available = (o, s) => o.lane === s.lane && accessible(o, s) && (s.lane !== 2 || s.gate?.id === o.gate);

function target(s) {
  let best;
  let distance = s.stage.range;
  for (const o of s.stage.objects) {
    const dx = Math.abs(o.x - s.x);
    if (available(o, s) && dx < distance) {
      best = o;
      distance = dx;
    }
  }
  return best;
}

function upcoming(s, elapsed) {
  if (!s.move) return null;
  const { range, speed, beat } = s.stage;
  const velocity = speed * (s.gate?.shortcut ? 1.45 : 1);
  const required = s.goalsGuide?.target;
  let best = null;
  for (const object of s.stage.objects) {
    if (object === s.near || !available(object, s)) continue;
    if (s.restored.has(object.id) && !(required === object && s.parts[object.role] !== object)) continue;
    const distance = (object.x - s.x) * s.move;
    if (distance <= 0 || distance > range + velocity * beat * 2) continue;
    let wait = null;
    let gap = range;
    for (let beatIndex = Math.max(0, Math.ceil(elapsed / beat)); beatIndex * beat - elapsed <= beat * 2.1; beatIndex++) {
      const time = beatIndex * beat - elapsed;
      const travel = velocity * time + 84 * Math.min(s.boost, time);
      const miss = Math.abs(distance - travel);
      if (miss < gap) {
        gap = miss;
        wait = time;
      }
    }
    if (wait !== null && (!best || distance < best.distance)) best = { object, distance, wait };
  }
  return best;
}

function goalGuide(s) {
  const { links, byId, goals, objects } = s.stage;
  const distance = o => Math.abs(o.x - s.x) + (o.lane === s.lane ? 0 : 110);
  const candidates = goals.map(goal => {
    const missingLinks = goal.opened.filter(id => !s.opened.has(id));
    const next = links.find(l => l.id === missingLinks[0]);
    const hits = goal.hits.map(id => byId[id]).filter(o => !s.restored.has(o.id));
    const nextParts = (next?.pair ?? []).map(id => byId[id]).filter(o => s.parts[o.role] !== o);
    const fromOpenGate = hits.find(o => o.gate && accessible(o, s));
    const options = next ? nextParts.filter(o => accessible(o, s)) : hits;
    const inCurrentGate = s.gate && [...hits, ...nextParts].find(o => o.gate === s.gate.id);
    const extra = !next && !hits.length && objects
      .filter(o => accessible(o, s) && !s.restored.has(o.id))
      .sort((a, b) => distance(a) - distance(b))[0];
    const targetObj = inCurrentGate || fromOpenGate || options.slice().sort((a, b) => distance(a) - distance(b))[0] || extra || null;
    const gate = targetObj?.gate && links.find(l => l.id === targetObj.gate);
    const latched = goal.opened.length - missingLinks.length;
    const matched = (next?.pair.length ?? 0) - nextParts.length;
    return {
      link: next,
      target: targetObj,
      gate,
      selection: latched * 3000 + matched * 360 + (inCurrentGate ? 7000 : 0) - (targetObj ? distance(targetObj) : 0)
    };
  });
  return candidates.reduce((best, current) => (current.selection > best.selection ? current : best));
}

// --- Rhythm Action Input ---
function act() {
  const s = state;
  const now = clock();
  const t = now - s.start;
  const { stage } = s;
  settle(s, now);
  if (s.finaleAt !== undefined || t < -stage.good || t >= stage.seconds) return;
  const o = target(s);
  const bin = Math.round(t / stage.beat);
  const error = Math.abs(t - bin * stage.beat);
  if (s.lastBeat === bin) return;
  s.lastBeat = bin;

  const result = o && error <= stage.good ? (error <= stage.perfect ? 'PERFECT' : 'GOOD') : 'MISS';
  s.counts[result]++;
  const detail = result === 'MISS' ? (o ? (t < bin * stage.beat ? 'EARLY' : 'LATE') : '範囲外') : '';
  s.feedback = { text: result, until: Math.max(t, 0) + 0.48, detail };

  if (result === 'MISS') {
    music.feedback('MISS', false);
    s.streak = 0;
    s.lastObject = null;
    return;
  }

  let firstRestore = false;
  if (!s.restored.has(o.id)) {
    firstRestore = true;
    s.restored.add(o.id);
    s.streak = s.lastObject && s.lastObject !== o.id && bin - s.lastHit <= 4 ? s.streak + 1 : 1;
    s.score += (result === 'PERFECT' ? 100 : 55) + 150 + Math.min(3, s.streak - 1) * 35;
  } else {
    s.streak = s.lastObject && bin - s.lastHit <= 4 ? s.streak + 1 : 1;
  }

  music.feedback(result, firstRestore);
  spawnHitFX(s, o, result, firstRestore);

  s.lastObject = o.id;
  s.lastHit = bin;
  const switchSteps = stage.music.beatsPerSwitch * 4;
  const next = Math.ceil((t + newPartLead) / (stage.step * switchSteps)) * switchSteps;
  if (s.pending[o.role]?.object !== o) {
    if (s.audible[o.role] === o) delete s.pending[o.role];
    else s.pending[o.role] = { step: next, object: o };
  }
  if (s.move) s.boost = 0.16;
  checkGoal(s, t);
}

function openGate(s) {
  return s.stage.links.find(link => s.opened.has(link.id) && link.entry === s.lane && inGate(link, s.x));
}

function input(action) {
  const s = state;
  if (s.mode !== 'play' || s.finaleAt !== undefined || pausedAt !== null || rotationBlocked()) return;
  if (action === 'play') {
    act();
    return;
  }
  if (action === 'up' && s.lane !== 2) {
    const gate = openGate(s);
    if (gate) {
      s.gate = gate;
      s.lane = 2;
      s.laneHop = 1;
      music.playLaneMove(true);
    } else if (s.lane === 1) {
      s.lane = 0;
      s.laneHop = 1;
      music.playLaneMove(false);
    }
  }
  if (action === 'down') {
    const prevLane = s.lane;
    s.lane = s.lane === 2 ? s.gate.entry : 1;
    s.gate = null;
    if (s.lane !== prevLane) {
      s.laneHop = 1;
      music.playLaneMove(false);
    }
  }
}

// --- Keyboard & Multi-Touch Input (with accidental click protection preserved) ---
let playSpaceHeld = false;
let resultPointerButton = null;
const results = $('results');
results.addEventListener('pointerdown', e => { resultPointerButton = e.target.closest('button'); });
results.addEventListener('pointercancel', () => { resultPointerButton = null; });
results.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (e.detail > 0 && button && button !== resultPointerButton) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  resultPointerButton = null;
}, true);

const mapped = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'play'
};

window.addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && state.mode === 'play' && state.finaleAt === undefined) {
    e.preventDefault();
    setManualPause(!manualPause);
    return;
  }
  if (e.code === 'Space' && active()) playSpaceHeld = true;
  if (state.mode === 'results' && ((e.code === 'Space' && (playSpaceHeld || e.repeat)) || (e.code === 'Enter' && e.repeat))) {
    e.preventDefault();
    return;
  }
  if (!mapped[e.code] || state.mode !== 'play' || manualPause || (e.target instanceof HTMLButtonElement && e.code === 'Space')) return;
  e.preventDefault();
  if (!e.repeat && !keys.has(e.code)) input(mapped[e.code]);
  keys.add(e.code);
}, true);

window.addEventListener('keyup', e => {
  if (e.code === 'Space' && playSpaceHeld) {
    if (state.mode === 'results') e.preventDefault();
    playSpaceHeld = false;
  }
  keys.delete(e.code);
}, true);

for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, button.dataset.key);
    input(button.dataset.key);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, e => pointers.delete(e.pointerId));
  }
}

function clearInput() {
  keys.clear();
  pointers.clear();
}
window.addEventListener('blur', () => {
  playSpaceHeld = false;
  clearInput();
});

const held = action => [...keys].some(k => mapped[k] === action) || [...pointers.values()].includes(action);

// --- Results & Ending ---
function result() {
  const s = state;
  const { stage } = s;
  s.mode = 'results';
  manualPause = false;
  music.stop();
  clearInterval(scheduler);
  clearInput();
  music.playResult(s.clear);

  const rank = rankFor(s.score, stage.ranks);
  const prior = records[stage.number];
  records[stage.number] = {
    clear: s.clear || !!prior?.clear,
    score: Math.max(s.score, prior?.score ?? 0),
    rank: prior && ranks.indexOf(prior.rank) < ranks.indexOf(rank) ? prior.rank : rank
  };
  persist();

  $('result-stage').textContent = 'STAGE ' + stageNo(stage.number) + '　／　' + stage.name;
  $('result-status').textContent = s.clear ? 'STAGE CLEAR ✦' : 'TRY AGAIN';
  const rankEl = $('result-rank');
  rankEl.textContent = rank;
  rankEl.className = 'rank-stamp rank-' + rank;
  $('total').textContent = scoreText(s.score);

  const c = s.counts;
  const attempts = c.PERFECT + c.GOOD + c.MISS;
  const accuracy = attempts ? Math.round(((c.PERFECT + c.GOOD * 0.65) / attempts) * 100) : 0;
  $('breakdown').textContent =
    '精度 ' + accuracy + '%　／　復活 ' + s.restored.size + ' / ' + stage.objects.length + '　／　リンク ' + s.opened.size + ' / ' + stage.links.length;
  $('breakdown').append(document.createElement('br'), 'PERFECT ' + c.PERFECT + '　 GOOD ' + c.GOOD + '　 MISS ' + c.MISS);
  if (s.opened.size) {
    $('breakdown').append(
      document.createElement('br'),
      stage.links.filter(l => s.opened.has(l.id)).map(l => l.name).join('　／　')
    );
  }
  $('result-goal').textContent = '目標　' + stage.objective;

  const next =
    stages.find(item => item.number > stage.number && item.area === stage.area && allowed(item.number) && !records[item.number]?.clear) ??
    stages.find(item => item.number !== stage.number && item.area === stage.area && allowed(item.number) && !records[item.number]?.clear) ??
    stages.find(item => item.area === stage.area + 1 && allowed(item.number) && !records[item.number]?.clear);
  const button = $('next-stage');
  const final = s.clear && stage.number === 12;
  button.hidden = !s.clear || (!final && !next);
  button.textContent = final ? 'エンディング ✦' : '次：' + (next?.name ?? '');
  button.onclick = final ? ending : next ? () => openMap(next) : null;
  resultPointerButton = null;
  show('results');
  $('result-status').focus({ preventScroll: true });
}

function ending() {
  state.mode = 'ending';
  $('ending-progress').textContent = '復活したステージ　' + Object.values(records).filter(r => r.clear).length + ' / 12';
  show('ending');
  $('ending-map').focus({ preventScroll: true });
}

// --- Live EQ Track Strip & HUD Update ---
const chips = Object.fromEntries(
  roles.map(role => {
    const slot = document.createElement('div');
    slot.className = 'track-slot';
    slot.style.setProperty('--role-color', ROLE_COLORS[role]);
    const labelSpan = document.createElement('span');
    labelSpan.textContent = role;
    const eq = document.createElement('div');
    eq.className = 'eq';
    const bars = Array.from({ length: 4 }, () => {
      const b = document.createElement('i');
      eq.append(b);
      return b;
    });
    slot.append(labelSpan, eq);
    $('tracks').append(slot);
    return [role, { slot, labelSpan, bars }];
  })
);

function updateUI(s) {
  const { stage } = s;
  const time = Math.max(0, Math.ceil(stage.seconds - s.time));
  const count = s.restored.size;
  const plan = s.goalsGuide;
  const targetObj = plan?.target;
  const direction = x => (Math.abs(x - s.x) < 24 ? 'すぐ近く' : x > s.x ? '右' : '左');
  const up = mobile.matches ? '▲' : '↑ / W';
  const down = mobile.matches ? '▼' : '↓ / S';
  const laneName = lane => (lane === 1 ? '車道' : '歩道');

  let cue = s.lane === 2 ? '通路内　' + down + ' で外へ' : '演奏できる物に近づいてビートで演奏';
  if (s.guide) cue = '予告　' + s.guide.object.label + '　リングが重なる瞬間に演奏';
  if (s.near) cue = s.near.label + ' [' + s.near.role + ']　光が重なる瞬間に演奏！';
  if (s.guide && s.near) cue += '　／　次 ' + s.guide.object.label;

  let link = '';
  const gate = plan?.gate;
  if (gate) {
    if (s.gate === gate) {
      link = gate.name + ' 内　目標 ' + targetObj.label + '：' + (s.near === targetObj ? '演奏範囲内' : direction(targetObj.x));
    } else {
      const approach = inGate(gate, s.x) ? 'ここ' : direction((gate.from + gate.to) / 2);
      link = gate.name + ' ✓開放　' + laneName(gate.entry) + 'の' + approach + 'で ' + up + '　→ ' + targetObj.label;
      if (s.lane === 2) link = down + ' で外へ　→ ' + gate.name + ' (' + laneName(gate.entry) + ')';
    }
  } else if (plan?.link) {
    const conditions = plan.link.pair.map(id => {
      const o = stage.byId[id];
      return o.label + (s.parts[o.role] === o ? ' ✓' : s.pending[o.role]?.object === o ? ' ⏳' : s.restored.has(id) ? ' ↻' : '');
    });
    link = plan.link.name + '　' + conditions.join(' ＋ ');
    if (targetObj) {
      cue =
        (s.lane === 2 && targetObj.gate !== s.gate?.id ? down + ' で外へ　／　' : '') +
        '目標 ' + targetObj.label + ' (' + (targetObj.lane === 2 ? '室内' : laneName(targetObj.lane)) + '・' + direction(targetObj.x) + ')' +
        (s.restored.has(targetObj.id) && s.parts[targetObj.role] !== targetObj ? ' 再演奏' : '');
    }
  } else if (targetObj) {
    link = '次の目標　' + targetObj.label + ' (' + laneName(targetObj.lane) + '・' + direction(targetObj.x) + ')';
  }

  if (s.notice && s.time < s.notice.until && !gate && !link) link = s.notice.text;
  if (s.finaleAt !== undefined) {
    cue = s.mode === 'finale' ? 'FINALE　街のセッションを聴こう ✦' : s.clear ? '目標達成！ 次の小節でフィナーレ' : 'TIME UP　次の小節でフィナーレ';
    link = '';
  }

  const shownScore = Math.round(s.displayScore);
  const value = [time, shownScore, count, cue, link].join('|');
  if (lastUI !== value) {
    lastUI = value;
    $('time').textContent = formatClock(time);
    $('time').parentElement.classList.toggle('is-low', time <= 15 && s.finaleAt === undefined);
    $('score').textContent = String(shownScore).padStart(7, '0');
    $('color').textContent = count + '/' + stage.objects.length;
    $('color-fill').style.width = `${Math.round((count / stage.objects.length) * 100)}%`;
    $('cue').textContent = cue;
    $('link').textContent = link;
    $('objective').innerHTML = `<b>OBJECTIVE »</b><span>${stage.objective}</span>`;
  }

  const pulse = Math.pow(1 - Math.min(s.phase, 1 - s.phase) * 2, 2);
  for (const role of roles) {
    const part = s.parts[role];
    const pending = s.pending[role]?.object;
    const { slot, labelSpan, bars } = chips[role];
    slot.className = 'track-slot' + (part ? ' playing' : pending ? ' queued' : '');
    slot.title = part?.label ?? pending?.label ?? '';
    const suffix = part?.variant ? ' B' : part && stage.objects.some(o => o.role === role && o.variant) ? ' A' : '';
    labelSpan.textContent = role + suffix;

    const lvl = part ? Math.max(0.28, (music.roleLevels[role] ?? 0) * 0.8 + pulse * 0.45) : 0;
    for (let i = 0; i < bars.length; i++) {
      const h = part ? Math.max(3, Math.round((0.35 + 0.65 * Math.abs(Math.sin(s.time * 9 + i * 1.4))) * lvl * 12)) : 3;
      bars[i].style.height = h + 'px';
    }
  }
}

// --- Main Render & Simulation Loop ---
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  const s = state;
  const { stage } = s;

  music.decayLevels(dt);

  if (s.mode === 'title' || s.mode === 'select') {
    s.time = now / 1000;
    s.phase = (s.time / stage.beat) % 1;
  }

  if (active() && pausedAt === null) {
    const current = clock();
    s.time = Math.max(0, current - s.start);
    s.phase = (s.time / stage.beat) % 1;
    s.hitAnim = Math.max(0, s.hitAnim - dt * 4.5);
    s.laneHop = Math.max(0, s.laneHop - dt * 5.2);
    s.displayScore += (s.score - s.displayScore) * Math.min(1, dt * 14);

    // Emit gentle floating music notes on every beat from active instruments
    const visualBeat = Math.floor(s.time / stage.beat);
    if (visualBeat !== s.lastVisualBeat) {
      s.lastVisualBeat = visualBeat;
      if (Object.keys(s.parts).length > 0) spawnAmbientNotes(s);
    }

    settle(s, current);
    if (s.mode === 'play' && s.time >= stage.seconds && s.finaleAt === undefined) queueFinale(s, stage.seconds, false);
    if (s.mode === 'play' && s.finaleAt !== undefined && s.time >= s.finaleAt) {
      s.mode = 'finale';
      fit();
    }

    if (s.mode === 'play' && s.finaleAt === undefined) {
      s.move = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
      if (s.move !== 0) s.facing = s.move;

      const speed = stage.speed * (s.gate?.shortcut ? 1.45 : 1) + (s.boost > 0 ? 84 : 0) + Math.cos(s.phase * 2 * Math.PI) * 12;
      s.boost = Math.max(0, s.boost - dt);
      s.x = Math.max(s.gate?.from ?? 30, Math.min(s.gate?.to ?? stage.length - 30, s.x + s.move * speed * dt));
      s.py += (laneY[s.lane] - s.py) * Math.min(1, dt * 15);

      // Subtle sneaker trail sparks while sprinting
      if (s.move !== 0 && Math.random() < (s.boost > 0 ? 0.55 : 0.22) && s.fx.particles.length < 70) {
        s.fx.particles.push({
          x: s.x - s.facing * 14,
          y: s.py - 4,
          vx: -s.facing * (35 + Math.random() * 35),
          vy: -14 - Math.random() * 18,
          g: 50,
          size: s.boost > 0 ? 6 : 4,
          color: s.boost > 0 ? '#dcff54' : '#ff6ed2',
          born: s.time,
          dur: 0.28
        });
      }

      // Smooth forward-lookahead zoomed camera (strictly visual, gameplay coords unchanged)
      const { viewW, maxCam } = cameraMetrics('play', stage.length);
      const desiredLookahead = s.move !== 0 ? s.move * 108 : s.facing * 52;
      s.lookahead += (desiredLookahead - s.lookahead) * Math.min(1, dt * 4.5);
      const targetCam = Math.max(0, Math.min(maxCam, s.x - viewW * 0.5 + s.lookahead));
      s.camera += (targetCam - s.camera) * Math.min(1, dt * 7.5);

      s.near = target(s);
      s.goalsGuide = goalGuide(s);
      s.guide = upcoming(s, current - s.start);
    }

    if (s.mode === 'finale') {
      const { maxCam } = cameraMetrics('finale', stage.length);
      const prog = Math.min(1, (s.time - s.finaleAt) / finaleLength);
      const pan = Math.sin((prog * Math.PI) / 2);
      const end = s.finaleCamera > maxCam / 2 ? 0 : maxCam;
      s.camera = s.finaleCamera + (end - s.finaleCamera) * pan * 0.78;
    }

    updateUI(s);
    if (s.mode === 'finale' && s.time >= s.finaleAt + finaleLength) result();
  }

  render(g, state);
  requestAnimationFrame(frame);
}

fit();
requestAnimationFrame(frame);
