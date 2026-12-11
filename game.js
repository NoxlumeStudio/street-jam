import { areas, stages, roles, laneY } from './world.js';
import { render, cameraMetrics, visualGroundY, propVisualBounds, ORB_LANE_COLORS, NOTE_LEAD_BEATS, getTaikoMetrics } from './art.js';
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
let guideEnabled = true;
let lastPromptKey = '';

const isPortraitMode = () => {
  const vw = window.visualViewport?.width || window.innerWidth;
  const vh = window.visualViewport?.height || window.innerHeight;
  return vh > vw && vw <= 900;
};
const isMobileMode = () => mobile.matches || isPortraitMode() || (navigator.maxTouchPoints > 0 && window.innerWidth <= 1024);
const rotationBlocked = () => false;

const newState = (mode, stage) => ({
  stage,
  mode,
  isPortrait: isPortraitMode(),
  x: stage.startX,
  py: laneY[0],
  lane: 0,
  facing: 1,
  lookahead: 48,
  camera: 0,
  move: 0,
  dash: null,
  dashGhosts: [],
  holdRepeatAt: 0,
  walkTarget: null,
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
  orbFX: [],
  notes: [],
  activeTarget: null,
  preferredTarget: null,
  phraseId: 0,
  phraseHits: 0,
  phraseTotal: 4,
  nextPhraseBeat: 2,
  cruiseStep: null,
  fx: { waves: [], arcs: [], particles: [] }
});

let state = newState('title', selected);

const active = () => state.mode === 'play' || state.mode === 'finale';
const clock = () => (music.ctx && music.bus ? music.ctx.currentTime : performance.now() / 1000);
const stageNo = n => String(n).padStart(2, '0');
const scoreText = n => n.toLocaleString('ja-JP');
const formatClock = sec => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function spawnOrbFX(s, lane, color = ORB_LANE_COLORS[lane] || '#48f3ff', big = false) {
  const { hitX } = getTaikoMetrics(s.isPortrait);
  s.orbFX.push({
    x: hitX,
    color,
    big,
    maxR: big ? 124 : 54,
    seed: Math.random() * Math.PI,
    born: s.time,
    dur: big ? 0.44 : 0.22
  });
  if (s.orbFX.length > 18) s.orbFX.splice(0, s.orbFX.length - 18);
}

// --- Particle & FX Spawners ---
function spawnHitFX(s, obj, result, firstRestore, lane = 1) {
  const fx = s.fx;
  const col = ROLE_COLORS[obj.role] || '#ff52a8';
  const b = propVisualBounds(obj);
  const ox = b.cx;
  const oy = b.top + b.h * 0.45;
  const t = s.time;

  if (result === 'MISS') return;

  s.hitAnim = 1;
  spawnOrbFX(s, lane, firstRestore ? '#ffe95c' : result === 'PERFECT' ? ORB_LANE_COLORS[lane] : col, true);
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
  const doorY = 290;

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
    const b = propVisualBounds(o);
    fx.arcs.push({
      x1: b.cx,
      y1: b.top + b.h * 0.45,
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
    const b = propVisualBounds(o);
    fx.particles.push({
      x: b.cx + (Math.random() - 0.5) * Math.min(54, b.w * 0.45),
      y: b.top + 8,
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

// --- Screen & Responsive Layout (Desktop + Mobile Landscape + Mobile Portrait) ---
const show = mode => {
  for (const id of ['title', 'select', 'results', 'ending']) $(id).hidden = mode !== id;
  const isPlaying = mode === 'play' || mode === 'finale';
  const hasGuideBtn = mode === 'play' && state.finaleAt === undefined;
  $('hud').hidden = !isPlaying;
  $('stage').classList.toggle('is-playing', isPlaying);
  $('stage').classList.toggle('has-guide', hasGuideBtn);
  $('pause-btn').hidden = mode !== 'play' || state.finaleAt !== undefined;
  $('guide-toggle').hidden = !hasGuideBtn;
  $('pause').hidden = !manualPause || !isPlaying;
  if (!isPlaying) {
    $('wave-dock').hidden = true;
    $('fever-badge').hidden = true;
    $('now-target').hidden = true;
  }
  $('district').textContent = mode === 'title' ? 'NOX LUME CITY' : areas[state.stage.area].name;
  fit();
};

function fit() {
  const frameEl = $('frame');
  const isPort = isPortraitMode();
  const isMob = isMobileMode();
  state.isPortrait = isPort;
  frameEl.classList.toggle('is-portrait', isPort);
  frameEl.classList.toggle('is-mobile', isMob);

  if (isPort) {
    $('stage').style.removeProperty('--scale');
  } else {
    const r = frameEl.getBoundingClientRect();
    const v = window.visualViewport;
    const scale = Math.min(r.width / 1200, r.height / 675, (v?.width || r.width) / 1200, (v?.height || r.height) / 675);
    $('stage').style.setProperty('--scale', scale);
  }

  const isPlayable = state.mode === 'play' && state.finaleAt === undefined && !manualPause;
  $('touch').hidden = true;
  $('wave-dock').hidden = !isPlayable;
  $('footer-help').textContent = isMob
    ? '流れてくるコマンドが左の枠に重なったら下のボタンをタップ'
    : '右から流れるコマンドが左の枠に重なったら ← ↓ ↑ → ／ SPACE を押す';

  const shouldPause = active() && manualPause;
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
  $('full').textContent = document.fullscreenElement ? '⛶' : '⛶';
  fit();
});

function muteLabel() {
  $('mute').textContent = progress.muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', String(progress.muted));
}
$('mute').onclick = e => {
  progress.muted = !progress.muted;
  music.mute(progress.muted);
  muteLabel();
  persist();
  e.currentTarget.blur();
  if (active()) focusGameStage();
};
muteLabel();

function syncGuideToggleLabel() {
  $('guide-toggle').textContent = guideEnabled ? '✦ ガイド' : 'ガイド OFF';
  $('guide-toggle').setAttribute('aria-pressed', String(guideEnabled));
}
$('guide-toggle').onclick = e => {
  music.playUI('click');
  guideEnabled = !guideEnabled;
  syncGuideToggleLabel();
  lastPromptKey = '';
  e.currentTarget.blur();
  if (active()) focusGameStage();
};
syncGuideToggleLabel();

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
  lastPromptKey = '';
  $('hud-stage').textContent = `STAGE ${stageNo(stage.number)} - ${stage.name}`;
  show('play');
  $('stage').tabIndex = -1;
  try { window.focus(); } catch {}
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
    if (t >= now - 0.035) {
      try {
        music.schedule(i, Math.max(t, now), s.audible, stage.music, live.length);
      } catch {}
    }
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
      s.notice = { text: 'MUSIC LINK! ' + link.name + ' OPEN!', until: elapsed + 3.0 };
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
  s.notes = [];
  s.activeTarget = null;
  s.dash = null;
  s.move = 0;
  s.finaleCamera = s.camera;
  manualPause = false;
  $('pause').hidden = true;
  $('pause-btn').hidden = true;
  $('guide-toggle').hidden = true;
  $('stage').classList.remove('has-guide');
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

// --- 5-Command Phrase Generator (0:←, 1:↓, 2:SPACE, 3:↑, 4:→) & Auto-Cruise Street Choreography ---
const ROLE_PATTERNS = {
  DRUM:   [[0, 4, 0, 2], [1, 2, 1, 2], [0, 1, 4, 2]],
  BASS:   [[1, 0, 1, 2], [1, 4, 1, 2], [0, 1, 3, 2]],
  SYNTH:  [[0, 1, 3, 4], [4, 3, 1, 2], [0, 3, 4, 2]],
  MELODY: [[3, 4, 2, 3], [0, 3, 4, 2], [1, 3, 2, 4]],
  PERC:   [[4, 2, 0, 2], [3, 1, 3, 2], [0, 4, 2, 4]],
  VOICE:  [[0, 2, 4, 2], [1, 3, 2, 2], [0, 1, 3, 2]],
  HARM:   [[1, 3, 4, 2], [3, 1, 0, 2], [0, 2, 3, 4]],
  AUX:    [[4, 3, 2, 1], [0, 4, 3, 2], [1, 2, 3, 2]]
};

function spawnInstrumentPhrase(s, obj) {
  const { beat } = s.stage;
  const bank = ROLE_PATTERNS[obj.role] || ROLE_PATTERNS.SYNTH;
  const pattern = bank[(s.phraseId + (obj.variant || 0) + s.stage.number) % bank.length];
  const currentBeat = s.time / beat;
  // Comfortable Taiko-style horizontal scroll runway (~2.6+ beats before reaching Judgment Circle)
  const firstBeat = Math.max(Math.ceil(currentBeat + 2.6), s.nextPhraseBeat);

  s.phraseId++;
  s.phraseHits = 0;
  s.phraseTotal = pattern.length;
  s.activeTarget = obj;
  s.notes = pattern.map((lane, idx) => ({
    id: `${s.phraseId}-${idx}`,
    phraseId: s.phraseId,
    lane,
    obj,
    beatIndex: firstBeat + idx,
    time: (firstBeat + idx) * beat,
    phraseLast: idx === pattern.length - 1,
    hit: false,
    missed: false
  }));
  // Leave a clean breath after the 4th note while heroine auto-dashes to the next instrument
  s.nextPhraseBeat = firstBeat + pattern.length + 1.8;
}

function completeInstrument(s, obj, t, perfectPhrase) {
  const { stage } = s;
  let firstRestore = false;
  if (!s.restored.has(obj.id)) {
    firstRestore = true;
    s.restored.add(obj.id);
    const feverMult = s.streak >= 5 ? 2 : 1;
    s.score += (260 + (perfectPhrase ? 220 : 0)) * feverMult;
  } else if (perfectPhrase) {
    s.score += 180 * (s.streak >= 5 ? 2 : 1);
  }

  // Reflect visual & Music Link progression immediately so doors burst open on the 4th note!
  const old = s.parts[obj.role];
  if (old && old !== obj && !s.swaps.has(obj.id)) {
    s.swaps.add(obj.id);
    s.score += 75;
  }
  s.parts[obj.role] = obj;

  // Lock this instrument seamlessly into the live beat-aligned looping soundtrack!
  const switchSteps = stage.music.beatsPerSwitch * 4;
  const next = Math.ceil((t + newPartLead) / (stage.step * switchSteps)) * switchSteps;
  if (s.pending[obj.role]?.object !== obj) {
    if (s.audible[obj.role] === obj) delete s.pending[obj.role];
    else s.pending[obj.role] = { step: next, object: obj };
  }

  // Trigger any newly completed Music Link doors immediately!
  const liveNow = matchingLinks(stage, s.parts);
  s.live = new Set(liveNow.map(l => l.id));
  for (const link of liveNow) {
    if (s.opened.has(link.id) || t > stage.seconds) continue;
    s.opened.add(link.id);
    s.score += 400;
    s.notice = { text: 'MUSIC LINK! ' + link.name + ' OPEN!', until: t + 3.0 };
    spawnLinkFX(s, link);
    music.playLinkOpen();
  }
  refreshHints(s);

  if (firstRestore || perfectPhrase) {
    spawnHitFX(s, obj, 'PERFECT', true, 2);
    music.feedback('PERFECT', true, s.streak, obj.role, 2);
  }
  s.preferredTarget = null;
  checkGoal(s, t);
}

function chooseNextTarget(s) {
  if (s.preferredTarget && accessible(s.preferredTarget, s)) return s.preferredTarget;
  const plan = goalGuide(s);
  const { stage } = s;
  const isActive = o => o && (s.parts[o.role] === o || s.pending[o.role]?.object === o);

  if (plan?.link && !s.opened.has(plan.link.id)) {
    const remaining = plan.link.pair
      .map(id => stage.byId[id])
      .filter(o => !isActive(o) && accessible(o, s));
    if (remaining.length) {
      remaining.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x));
      return remaining[0];
    }
  }
  if (plan?.target && accessible(plan.target, s) && (!s.restored.has(plan.target.id) || plan.link)) {
    return plan.target;
  }
  // Prefer unrestored instruments that unlock a brand-new musical role, then any unrestored accessible instrument
  const pool = stage.objects.filter(o => accessible(o, s));
  const unrestored = pool.filter(o => !s.restored.has(o.id));
  const newRoleUnrestored = unrestored.filter(o => !s.parts[o.role]);
  const list = newRoleUnrestored.length ? newRoleUnrestored : unrestored.length ? unrestored : pool;
  return list.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] || null;
}

function startAutoDashTo(s, obj) {
  if (!obj) return;
  // If currently indoors in another gate, hop out to entry lane first
  if (s.lane === 2 && obj.gate !== s.gate?.id) {
    const exitLane = s.gate?.entry ?? 0;
    s.lane = exitLane;
    s.gate = null;
    s.laneHop = 1;
    music.playLaneMove(false);
  }

  // If target is inside an opened doorway, dash to doorway then hop inside!
  if (obj.gate && s.gate?.id !== obj.gate) {
    const gate = s.stage.links.find(l => l.id === obj.gate);
    if (gate && s.opened.has(gate.id)) {
      const doorX = (gate.from + gate.to) / 2;
      if (s.lane !== gate.entry) {
        s.lane = gate.entry;
        s.laneHop = 1;
      }
      launchDash(s, doorX, () => {
        s.gate = gate;
        s.lane = 2;
        s.laneHop = 1;
        music.playLaneMove(true);
        if (Math.abs(obj.x - s.x) > 12) launchDash(s, obj.x);
      });
      return;
    }
  }

  // Otherwise hop smoothly to target street lane and anime-dash directly up to it!
  if (obj.lane !== 2 && s.lane !== obj.lane) {
    s.lane = obj.lane;
    s.gate = null;
    s.laneHop = 1;
    music.playLaneMove(false);
  }
  launchDash(s, obj.x);
}

function updateAutoCruiseAndNotes(s, now) {
  const { stage } = s;
  const goodWin = Math.max(0.24, stage.beat * 0.50);
  const { hitX } = getTaikoMetrics(s.isPortrait);

  // 1. Check for missed notes past +goodWin
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (s.time - n.time > goodWin) {
      n.missed = true;
      s.counts.MISS++;
      s.streak = 0;
      s.feedback = { text: 'MISS', until: s.time + 0.42, detail: '', x: hitX };
      music.feedback('MISS', false, 0, n.obj.role, n.lane);
    }
  }

  // 2. Check if active phrase has finished (all 4 notes resolved)
  const pendingNotes = s.notes.filter(n => !n.hit && !n.missed);
  if (s.notes.length > 0 && pendingNotes.length === 0) {
    const finishedObj = s.activeTarget;
    const hits = s.phraseHits;
    const perfectPhrase = hits >= s.phraseTotal;
    s.notes = [];

    if (finishedObj && hits >= 1) {
      completeInstrument(s, finishedObj, s.time, perfectPhrase);
      settle(s, now);
    }
    if (s.finaleAt !== undefined) return;

    // Pick next instrument along the street and auto-dash there immediately!
    const nextObj = hits >= 1 ? chooseNextTarget(s) : finishedObj || chooseNextTarget(s);
    if (nextObj) {
      if (nextObj !== finishedObj || Math.abs(nextObj.x - s.x) > 24 || nextObj.lane !== s.lane) {
        startAutoDashTo(s, nextObj);
      }
      spawnInstrumentPhrase(s, nextObj);
    }
    return;
  }

  // 3. Initial launch at stage start (before first phrase exists)
  if (s.notes.length === 0 && !s.activeTarget) {
    const first = chooseNextTarget(s);
    if (first) {
      startAutoDashTo(s, first);
      spawnInstrumentPhrase(s, first);
    }
  }
}

function hitLane(lane) {
  const s = state;
  if (s.mode !== 'play' || s.finaleAt !== undefined || pausedAt !== null || rotationBlocked()) return;
  const now = clock();
  const t = now - s.start;
  const { stage } = s;
  settle(s, now);

  const perfectWin = Math.max(0.13, stage.beat * 0.27);
  const goodWin = Math.max(0.24, stage.beat * 0.50);
  const { hitX } = getTaikoMetrics(s.isPortrait);

  // Match the earliest unhit note inside the Taiko judgment window for this command!
  let best = null;
  let bestAbs = Infinity;
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (n.lane !== lane) continue;
    const absDt = Math.abs(n.time - t);
    if (absDt <= goodWin && absDt < bestAbs) {
      bestAbs = absDt;
      best = n;
    }
  }

  // Friendly visual pop if tapped between notes (never punish idle groove taps!)
  if (!best) {
    flashOrbPress(lane);
    return;
  }

  const hitLaneIdx = best.lane;
  flashOrbPress(hitLaneIdx);
  best.hit = true;
  s.phraseHits++;

  const result = bestAbs <= perfectWin ? 'PERFECT' : 'GOOD';
  s.counts[result]++;
  s.streak++;
  const feverMult = s.streak >= 5 ? 2 : 1;
  const pts = ((result === 'PERFECT' ? 120 : 75) + Math.min(8, s.streak - 1) * 20) * feverMult;
  s.score += pts;

  const isPhraseEnd = best.phraseLast;
  const allHit = isPhraseEnd && s.phraseHits >= s.phraseTotal;
  s.feedback = {
    text: result,
    until: Math.max(t, 0) + 0.52,
    detail: allHit ? 'PHRASE PERFECT!' : '',
    x: hitX
  };

  // Snap finish dash (including chained doorway entry) if arriving right as the note hits
  for (let hops = 0; hops < 2 && s.dash; hops++) {
    s.x = s.dash.toX;
    const cb = s.dash.onArrive;
    s.dash = null;
    s.move = 0;
    if (cb) cb();
  }

  music.feedback(result, false, s.streak, best.obj.role, hitLaneIdx);
  spawnHitFX(s, best.obj, result, isPhraseEnd && !s.restored.has(best.obj.id), hitLaneIdx);
  s.lastObject = best.obj.id;
}

// --- Keyboard & Multi-Touch Input (Strictly ← ↓ SPACE ↑ → + Direct Orb Tap) ---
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

const laneKeys = {
  ArrowLeft: 0,
  ArrowDown: 1,
  Space: 2,
  ArrowUp: 3,
  ArrowRight: 4
};
const keyFallback = {
  ArrowLeft: 'ArrowLeft', Left: 'ArrowLeft',
  ArrowDown: 'ArrowDown', Down: 'ArrowDown',
  ' ': 'Space', Spacebar: 'Space',
  ArrowUp: 'ArrowUp', Up: 'ArrowUp',
  ArrowRight: 'ArrowRight', Right: 'ArrowRight'
};
const keyCodeFallback = {
  37: 'ArrowLeft',
  40: 'ArrowDown',
  32: 'Space',
  38: 'ArrowUp',
  39: 'ArrowRight'
};
const resolveKeyCode = e => (laneKeys[e.code] !== undefined ? e.code : keyFallback[e.key] || keyCodeFallback[e.keyCode] || '');

function focusGameStage() {
  try { window.focus(); } catch {}
  $('stage').tabIndex = -1;
  $('stage').focus({ preventScroll: true });
}

function launchDash(s, toX, onArrive = null) {
  const minX = s.gate?.from ?? 30;
  const maxX = s.gate?.to ?? s.stage.length - 30;
  const targetX = Math.max(minX, Math.min(maxX, toX));
  const dist = Math.abs(targetX - s.x);
  if (dist < 6) {
    s.x = targetX;
    s.dash = null;
    if (onArrive) onArrive();
    return;
  }
  const dir = Math.sign(targetX - s.x);
  s.facing = dir;
  const nowSec = performance.now() / 1000;
  const dur = Math.min(0.32, Math.max(0.14, 0.12 + dist * 0.00028));

  const ghostSteps = dist > 140 ? 4 : 2;
  for (let i = 0; i < ghostSteps; i++) {
    const frac = i / (ghostSteps + 0.5);
    s.dashGhosts.push({
      x: s.x + (targetX - s.x) * frac,
      py: s.py,
      facing: dir,
      born: s.time + i * 0.025,
      dur: 0.22
    });
  }
  if (s.dashGhosts.length > 12) s.dashGhosts.splice(0, s.dashGhosts.length - 12);

  const footY = visualGroundY(s.py) - 6;
  for (let i = 0; i < 6 && s.fx.particles.length < 75; i++) {
    s.fx.particles.push({
      x: s.x - dir * (6 + i * 5),
      y: footY - Math.random() * 14,
      vx: -dir * (75 + Math.random() * 90),
      vy: -20 - Math.random() * 45,
      g: 120,
      size: 6 + Math.random() * 5,
      glyph: i % 2 === 0 ? '✦' : null,
      color: i % 2 === 0 ? '#5cf7ff' : '#dcff54',
      born: s.time,
      dur: 0.26 + Math.random() * 0.12
    });
  }

  s.dash = { fromX: s.x, toX: targetX, start: nowSec, dur, onArrive };
  music.playDash(dir);
}

function pointerToWorldX(e) {
  const rect = $('street').getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const coverScale = isPortraitMode()
    ? Math.max(rect.width / 1200, rect.height / 675)
    : rect.width / 1200;
  const offsetLeft = (rect.width - 1200 * coverScale) / 2;
  const canvasX = (e.clientX - rect.left - offsetLeft) / coverScale;
  const { zoom, maxCam } = cameraMetrics('play', state.stage.length);
  const cam = Math.max(0, Math.min(maxCam, state.camera));
  return cam + canvasX / zoom;
}

// Optional interactive touch: tapping directly on any visible instrument cues the heroine to jam it next!
$('street').addEventListener('pointerdown', e => {
  if (!active()) return;
  focusGameStage();
  const s = state;
  if (s.mode !== 'play' || s.finaleAt !== undefined || manualPause) return;
  const worldX = pointerToWorldX(e);
  if (worldX === null) return;
  let picked = null;
  let bestDist = 95;
  for (const o of s.stage.objects) {
    if (!accessible(o, s)) continue;
    const d = Math.abs(o.x - worldX);
    if (d < bestDist) {
      bestDist = d;
      picked = o;
    }
  }
  if (picked && picked !== s.activeTarget) {
    s.preferredTarget = picked;
  }
});

const orbButtons = [0, 1, 2, 3, 4].map(i => $('orb-' + i));
const orbRings = [0, 1, 2, 3, 4].map(i => $('ring-' + i));

function flashOrbPress(lane) {
  const btn = orbButtons[lane];
  if (!btn) return;
  btn.classList.add('is-pressed');
  setTimeout(() => btn.classList.remove('is-pressed'), 100);
}

window.addEventListener('keydown', e => {
  if ((e.code === 'Escape' || e.code === 'KeyP' || e.key === 'Escape') && !e.repeat && state.mode === 'play' && state.finaleAt === undefined) {
    e.preventDefault();
    setManualPause(!manualPause);
    return;
  }
  const code = resolveKeyCode(e);
  if (code === 'Space' && active()) playSpaceHeld = true;
  if (state.mode === 'results' && ((code === 'Space' && (playSpaceHeld || e.repeat)) || (e.code === 'Enter' && e.repeat))) {
    e.preventDefault();
    return;
  }
  const isOrbBtn = e.target instanceof HTMLButtonElement && e.target.hasAttribute('data-lane');
  if (!code || state.mode !== 'play' || manualPause || (e.target instanceof HTMLButtonElement && !isOrbBtn && code === 'Space')) return;
  e.preventDefault();
  if (!e.repeat && !keys.has(code)) {
    hitLane(laneKeys[code]);
  }
  keys.add(code);
}, true);

window.addEventListener('keyup', e => {
  const code = resolveKeyCode(e);
  if (code === 'Space' && playSpaceHeld) {
    if (state.mode === 'results') e.preventDefault();
    playSpaceHeld = false;
  }
  if (code) keys.delete(code);
  keys.delete(e.code);
}, true);

for (const button of orbButtons) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    const lane = Number(button.dataset.lane);
    hitLane(lane);
    button.blur();
    focusGameStage();
  });
}

function clearInput() {
  keys.clear();
  pointers.clear();
  for (const b of orbButtons) b.classList.remove('is-pressed');
}
window.addEventListener('blur', () => {
  playSpaceHeld = false;
  clearInput();
});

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

  // Compact visual token ribbon only (zero prose sentences!)
  let link = '';
  const gate = plan?.gate;
  if (s.finaleAt !== undefined) {
    link = s.clear ? '✦ STAGE CLEAR!' : '✦ FINALE';
  } else if (gate) {
    link = `${gate.name} ✓ ▸ ${targetObj?.label ?? ''}`;
  } else if (plan?.link) {
    const tokens = plan.link.pair.map(id => {
      const o = stage.byId[id];
      const activeOrPending = s.parts[o.role] === o || s.pending[o.role]?.object === o;
      return o.label + (activeOrPending ? ' ✓' : '');
    });
    link = `${tokens.join(' + ')} ▸ ${plan.link.name}`;
  } else if (targetObj) {
    link = `▸ ${targetObj.label}`;
  }

  const shownScore = Math.round(s.displayScore);
  const value = [time, shownScore, count, link].join('|');
  if (lastUI !== value) {
    lastUI = value;
    $('time').textContent = formatClock(time);
    $('time').parentElement.classList.toggle('is-low', time <= 15 && s.finaleAt === undefined);
    $('score').textContent = String(shownScore).padStart(7, '0');
    $('color').textContent = count + '/' + stage.objects.length;
    $('color-fill').style.width = `${Math.round((count / stage.objects.length) * 100)}%`;
    $('link').textContent = link;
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

  updateActionPrompt(s);
}

// --- Live 4-Orb Pop'n Dock & Active Instrument Spotlight Updater ---
const targetDots = [...$('now-target-dots').querySelectorAll('i')];

function updateActionPrompt(s) {
  const dock = $('wave-dock');
  const feverEl = $('fever-badge');
  const nowTargetEl = $('now-target');
  const isPlaying = s.mode === 'play' && s.finaleAt === undefined;
  const isFever = s.streak >= 5 && isPlaying;
  dock.classList.toggle('is-fever', isFever);
  feverEl.hidden = !isFever;

  // Show active instrument name + 4-dot phrase meter above the waveform
  const activeObj = s.activeTarget;
  nowTargetEl.hidden = !isPlaying || !activeObj;
  if (activeObj && isPlaying) {
    const key = `${activeObj.id}|${s.phraseHits}|${s.phraseTotal}`;
    if (lastPromptKey !== key) {
      lastPromptKey = key;
      $('now-target-name').textContent = activeObj.label;
      for (let i = 0; i < targetDots.length; i++) {
        targetDots[i].classList.toggle('is-lit', i < s.phraseHits);
      }
    }
  }

  // Spotlight active instrument cleanly in world space
  s.prompt = guideEnabled && isPlaying && activeObj
    ? {
        visible: true,
        world: {
          targetObj: activeObj,
          x: activeObj.x,
          y: laneY[activeObj.lane],
          kind: 'hit',
          accent: ROLE_COLORS[activeObj.role] || '#dcff54'
        }
      }
    : { visible: false };

  // Gently highlight ONLY the very next command button on the bottom tap bar as a subtle cue
  const { beat } = s.stage;
  const sweetWin = Math.max(0.13, beat * 0.27);
  const leadSec = NOTE_LEAD_BEATS * beat;

  let nextNote = null;
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    const dt = n.time - s.time;
    if (dt <= leadSec && dt >= -0.24 && (!nextNote || dt < nextNote.dt)) {
      nextNote = { lane: n.lane, dt };
    }
  }

  for (let l = 0; l < 5; l++) {
    const btn = orbButtons[l];
    const ring = orbRings[l];
    const isNext = nextNote && nextNote.lane === l;
    const isNow = isNext && Math.abs(nextNote.dt) <= sweetWin;
    btn.classList.toggle('is-incoming', !!isNext);
    btn.classList.toggle('is-now', !!isNow);
    ring.style.setProperty('--beat-alpha', '0');
  }
}

// --- Main Render & Simulation Loop ---
function frame(now) {
  try {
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
        const nowSec = performance.now() / 1000;
        const minX = s.gate?.from ?? 30;
        const maxX = s.gate?.to ?? stage.length - 30;

        // Auto-cruise choreography & 4-lane Pop'n phrase engine
        updateAutoCruiseAndNotes(s, current);

        // Execute smooth choreographed anime auto-dash between instruments & doorways
        if (s.dash) {
          const prog = Math.min(1, (nowSec - s.dash.start) / s.dash.dur);
          const ease = 1 - Math.pow(1 - prog, 3);
          s.x = Math.max(minX, Math.min(maxX, s.dash.fromX + (s.dash.toX - s.dash.fromX) * ease));
          s.move = Math.sign(s.dash.toX - s.dash.fromX);
          if (s.move !== 0) s.facing = s.move;
          if (prog >= 1) {
            s.x = Math.max(minX, Math.min(maxX, s.dash.toX));
            const cb = s.dash.onArrive;
            s.dash = null;
            s.move = 0;
            if (cb) cb();
          }
        } else {
          s.move = 0;
        }

        s.boost = Math.max(0, s.boost - dt);
        s.py += (laneY[s.lane] - s.py) * Math.min(1, dt * 20);

        if (s.dash && s.fx.particles.length < 75) {
          s.fx.particles.push({
            x: s.x - s.facing * 14,
            y: visualGroundY(s.py) - 4,
            vx: -s.facing * (45 + Math.random() * 45),
            vy: -14 - Math.random() * 18,
            g: 50,
            size: 5,
            color: '#5cf7ff',
            born: s.time,
            dur: 0.22
          });
        }

        // Smooth cinematic camera tracking the heroine & upcoming street showcase
        const { viewW, maxCam } = cameraMetrics('play', stage.length);
        const port = isPortraitMode();
        const anchorX = s.dash ? s.dash.toX : s.x;
        const desiredLookahead = port ? s.facing * 14 : s.facing * 48;
        s.lookahead += (desiredLookahead - s.lookahead) * Math.min(1, dt * 6);
        const targetCam = Math.max(0, Math.min(maxCam, anchorX - viewW * 0.5 + s.lookahead));
        s.camera += (targetCam - s.camera) * Math.min(1, dt * 9);

        s.near = s.activeTarget || target(s);
        s.goalsGuide = goalGuide(s);
        s.guide = null;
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
  } catch (err) {
    console.error(err);
  } finally {
    requestAnimationFrame(frame);
  }
}

fit();
requestAnimationFrame(frame);
