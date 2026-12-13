import { areas, stages, roles, laneY } from './world.js';
import {
  render,
  cameraMetrics,
  visualGroundY,
  propVisualBounds,
  preloadStageArt,
  ORB_LANE_COLORS,
  NOTE_LEAD_BEATS,
  getTaikoMetrics
} from './art.js';
import { Music } from './music.js';
import {
  APP_VERSION,
  isUnlocked,
  ranks,
  evaluatePerformance,
  analyzeUnmetConditions,
  recordRunResult,
  loadProgress,
  saveProgress
} from './progress.js';

const $ = id => document.getElementById(id);
const canvasEl = $('street');
const g = canvasEl.getContext('2d');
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

const lookahead = 0.105;
const newPartLead = 0.115;

let selected = stages[0];
let starting = false;
let previous = performance.now();
let lastUI = '';
let scheduler;
let pausedAt = null;
let pausedElapsed = null;
let pausing = false;
let pauseIntent = false;
let manualPause = false;
let guideEnabled = true;
let lastPromptKey = '';
let routeFocusIndex = 0;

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
  selectedRoute: null,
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
  hitResult: 'PERFECT',
  restoreAnim: 0,
  turnAnim: 0,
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
  scoredRestores: new Set(),
  scoredLinks: new Set(),
  objHits: {},
  nextStep: 0,
  counts: { PERFECT: 0, GOOD: 0, MISS: 0 },
  timingDeltas: [],
  score: 0,
  lastBeat: null,
  lastVisualBeat: -1,
  boost: 0,
  streak: 0,
  maxCombo: 0,
  hints: [],
  roleLevels: music.roleLevels,
  orbFX: [],
  notes: [],
  activeTarget: null,
  preferredTarget: null,
  playPhase: 'PREPARING',
  transitionUntil: 0,
  transitionNextObj: null,
  linkCue: null,
  phraseId: 0,
  phraseHits: 0,
  phraseTotal: 4,
  nextPhraseBeat: 2,
  finaleDur: 4.8,
  clearBonusAwarded: false,
  tutorialStage: 0,
  fx: { waves: [], arcs: [], particles: [] }
});

let state = newState('title', selected);
preloadStageArt(stages[0]);

const active = () => state.mode === 'play' || state.mode === 'finale';
const clock = () => (music.ctx && music.bus ? music.ctx.currentTime : performance.now() / 1000);
const stageNo = n => String(n).padStart(2, '0');
const scoreText = n => Math.round(n).toLocaleString('ja-JP');
const formatClock = sec => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function syncCanvasResolution() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(1200 * dpr);
  const targetH = Math.round(675 * dpr);
  if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
    canvasEl.width = targetW;
    canvasEl.height = targetH;
  }
}

function setFacing(s, dir) {
  if (!dir || dir === s.facing) return;
  s.facing = dir;
  s.turnAnim = 1;
}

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

  s.hitAnim = result === 'PERFECT' ? 1 : 0.72;
  s.hitResult = result;
  if (firstRestore) s.restoreAnim = 1;
  spawnOrbFX(s, lane, firstRestore ? '#ffe95c' : result === 'PERFECT' ? ORB_LANE_COLORS[lane] : col, firstRestore || result === 'PERFECT');

  fx.waves.push({
    x: ox,
    y: oy,
    r0: 14,
    r1: firstRestore ? 255 : result === 'PERFECT' ? 135 : 95,
    color: firstRestore ? '#ff58c6' : col,
    born: t,
    dur: firstRestore ? 0.74 : 0.4
  });

  if (firstRestore) {
    fx.waves.push({
      x: ox,
      y: oy,
      r0: 8,
      r1: 190,
      color: '#4ef4ff',
      born: t + 0.06,
      dur: 0.62
    });
  }

  const count = firstRestore ? 16 : result === 'PERFECT' ? 10 : 5;
  const glyphs = ['✦', '♪', '♫', '★', '✧'];
  for (let i = 0; i < count && fx.particles.length < 85; i++) {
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
      dur: 0.55 + Math.random() * 0.32,
      spin: (Math.random() - 0.5) * 3
    });
  }

  // Headphone musical spark right above heroine on PERFECT hits
  if (result === 'PERFECT' && fx.particles.length < 85) {
    const hy = visualGroundY(s.py) - 145;
    fx.particles.push({
      x: s.x + s.facing * 12,
      y: hy,
      vx: s.facing * 24,
      vy: -65,
      g: 25,
      size: 16,
      glyph: s.streak >= 5 ? '★' : '♪',
      color: s.streak >= 5 ? '#ffe95c' : '#5cf7ff',
      born: t,
      dur: 0.55,
      spin: 1.4
    });
  }
}

function spawnLinkFX(s, link) {
  const fx = s.fx;
  const t = s.time;
  const doorX = (link.from + link.to) / 2;
  const doorY = 290;
  s.restoreAnim = 1;

  fx.waves.push({
    x: doorX,
    y: doorY,
    r0: 18,
    r1: 295,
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
      dur: 0.82
    });
  }

  for (let i = 0; i < 18 && fx.particles.length < 90; i++) {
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
  if (fx.particles.length > 68) return;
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
  // Stage 12 & clear finale extra celebratory beat sparkles
  if (s.mode === 'finale' && s.clear && fx.particles.length < 85) {
    const { viewW } = cameraMetrics('finale', s.stage.length);
    const count = s.stage.number === 12 ? 5 : 2;
    for (let i = 0; i < count; i++) {
      fx.particles.push({
        x: s.camera + Math.random() * viewW,
        y: 190 + Math.random() * 180,
        vx: (Math.random() - 0.5) * 40,
        vy: -55 - Math.random() * 40,
        g: 30,
        size: 16,
        glyph: i % 2 ? '✦' : '♫',
        color: ORB_LANE_COLORS[i % ORB_LANE_COLORS.length],
        born: t,
        dur: 1.1,
        spin: 2.2
      });
    }
  }
}

// --- Screen & Responsive Layout (Desktop + Mobile Landscape + Mobile Portrait) ---
const show = mode => {
  for (const id of ['title', 'select', 'route-select', 'results', 'ending']) $(id).hidden = mode !== id;
  const isPlaying = mode === 'play' || mode === 'finale';
  const hasGuideBtn = mode === 'play' && state.finaleAt === undefined;
  $('hud').hidden = !isPlaying;
  $('stage').classList.toggle('is-playing', isPlaying);
  $('stage').classList.toggle('has-guide', hasGuideBtn);
  $('pause-btn').hidden = mode !== 'play' || state.finaleAt !== undefined;
  $('guide-toggle').hidden = !hasGuideBtn;
  $('pause').hidden = !manualPause || !isPlaying;
  $('skip-finale').hidden = !(mode === 'finale' && state.clear);
  if (!isPlaying) {
    $('wave-dock').hidden = true;
    $('fever-badge').hidden = true;
    $('now-target').hidden = true;
    $('link-cue').hidden = true;
    $('tutorial-cue').hidden = true;
    $('link-notice').hidden = true;
  }
  $('district').textContent = mode === 'title' ? 'NOX LUME CITY' : areas[state.stage.area].name;
  fit();
};

function fit() {
  syncCanvasResolution();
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
  $('skip-finale').hidden = !(state.mode === 'finale' && state.clear);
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
      pausedElapsed = active() ? Math.max(0, pausedAt - state.start) : null;
      if (music.ctx && music.bus && music.ctx.state === 'running') await music.ctx.suspend();
    }
    if (!pauseIntent && pausedAt !== null) {
      if (music.ctx && music.bus && music.ctx.state === 'suspended') await music.ctx.resume();
      if (active() && pausedElapsed !== null) {
        state.start = clock() - pausedElapsed;
      }
      pausedAt = null;
      pausedElapsed = null;
    }
  } catch {
    if (!pauseIntent && pausedAt !== null) {
      const elapsed = pausedElapsed ?? Math.max(0, pausedAt - state.start);
      music.stop();
      state.start = clock() - elapsed;
      pausedAt = null;
      pausedElapsed = null;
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
    $('pause-goal').textContent = '目標　' + (state.selectedRoute ? state.selectedRoute.unlockLabel : state.stage.objective);
    $('pause-heading').focus({ preventScroll: true });
  } else {
    $('stage').focus({ preventScroll: true });
  }
  fit();
}

// Prevent audio/note desync when switching browser tabs during gameplay
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state.mode === 'play' && state.finaleAt === undefined && !manualPause) {
    setManualPause(true);
  }
});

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
  $('full').textContent = '⛶';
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
  start(state.stage, state.selectedRoute?.id ?? null);
};
$('pause-map').onclick = () => {
  manualPause = false;
  $('pause').hidden = true;
  music.stop();
  clearInterval(scheduler);
  openMap(state.stage);
};
$('skip-finale').onclick = () => {
  if (state.mode === 'finale') result();
};

// --- Map & Stage Select ---
function openMap(stage = selected) {
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  music.stop();
  clearInterval(scheduler);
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
  preloadStageArt(stage);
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
    const cur = record?.current;
    const leg = record?.legacy;
    button.setAttribute('aria-pressed', String(item === stage));
    button.classList.toggle('locked', !unlocked);
    button.classList.toggle('cleared', !!record?.clear);
    const rankInfo = cur
      ? `　RANK ${cur.rank} / ${scoreText(cur.score)}`
      : leg
        ? `　旧評価 ${leg.rank} / ${scoreText(leg.score)}`
        : '';
    status.textContent =
      'STAGE ' + stageNo(item.number) + '　' + (record?.clear ? 'CLEAR' : unlocked ? 'OPEN' : 'LOCKED') + rankInfo;
    name.textContent = item.name;
  });

  $('stage-meta').textContent =
    'STAGE ' + stageNo(stage.number) + '　／　' + stage.music.genre + '　／　' + stage.music.bpm + ' BPM　／　' + stage.seconds + ' 秒';
  $('stage-name').textContent = stage.name;
  $('stage-theme').textContent = stage.theme;
  $('stage-goal').textContent = '目標　' + stage.objective;
  const best = records[stage.number];
  const curBest = best?.current;
  const legBest = best?.legacy;
  if (curBest) {
    const accStr = curBest.bestAccuracy !== null && curBest.bestAccuracy !== undefined ? `　／　最高精度 ${curBest.bestAccuracy}%` : '';
    const legNote = legBest ? `　（旧評価 LEGACY：${legBest.rank}）` : '';
    $('stage-best').textContent = `ベスト ${scoreText(curBest.score)}　／　最高ランク ${curBest.rank}${accStr}${legNote}`;
  } else if (legBest) {
    $('stage-best').textContent = `現行ベスト 未記録　／　旧評価（LEGACY）${scoreText(legBest.score)}・RANK ${legBest.rank}`;
  } else {
    $('stage-best').textContent = 'ベスト —　／　最高ランク —';
  }

  const routesEl = $('stage-routes');
  if (stage.routeChoices?.length) {
    const clearedRoutes = new Set(best?.routesCleared || []);
    const summary = stage.routeChoices
      .map(rc => `${rc.name.replace('ルート', '')} ${clearedRoutes.has(rc.id) ? '✓' : '未'}`)
      .join('　·　');
    routesEl.textContent = 'ルート達成　' + summary;
    routesEl.hidden = false;
  } else {
    routesEl.hidden = true;
  }

  $('play-stage').disabled = !allowed(stage.number);
  $('play-stage').innerHTML = allowed(stage.number)
    ? (stage.routeChoices?.length ? 'ルートを選んでプレイ <span>✦</span>' : 'プレイ <span>✦</span>')
    : '未解放';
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
$('retry').onclick = () => start(state.stage, state.selectedRoute?.id ?? null);
$('result-map').onclick = () => {
  music.playUI('back');
  openMap(state.stage);
};
$('ending-map').onclick = () => {
  music.playUI('back');
  openMap(state.stage);
};

// --- Player-Driven Route Selection System (Branching Stages, Zero Timer Drain) ---
function renderRouteCards(stage, focusIdx) {
  const container = $('route-cards');
  container.replaceChildren();
  const clearedSet = new Set(records[stage.number]?.routesCleared || []);

  stage.routeChoices.forEach((rc, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'route-card';
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', String(idx === focusIdx));
    card.style.setProperty('--rc-accent', rc.accent || '#ff4fa8');

    const head = document.createElement('div');
    head.className = 'rc-head';
    const title = document.createElement('span');
    title.className = 'rc-title';
    title.textContent = rc.name;
    const status = document.createElement('span');
    const done = clearedSet.has(rc.id);
    status.className = 'rc-status' + (done ? '' : ' is-new');
    status.textContent = done ? '✓ CLEAR' : '未攻略';
    head.append(title, status);

    const place = document.createElement('div');
    place.className = 'rc-place';
    place.textContent = rc.place;

    const rows = document.createElement('div');
    rows.className = 'rc-rows';
    const infoRows = [
      ['対象', rc.targetsLabel],
      ['パート', rc.parts.join(' · ')],
      ['リズム', rc.rhythmStyle]
    ];
    for (const [k, v] of infoRows) {
      const row = document.createElement('div');
      row.className = 'rc-row';
      const strong = document.createElement('strong');
      strong.textContent = k;
      row.append(strong, document.createTextNode(v));
      rows.append(row);
    }

    const unlock = document.createElement('div');
    unlock.className = 'rc-unlock';
    unlock.textContent = '▸ ' + rc.unlockLabel;

    card.append(head, place, rows, unlock);
    card.onclick = () => {
      if (routeFocusIndex !== idx) {
        routeFocusIndex = idx;
        music.playUI('click');
        syncRouteCardSelection(stage);
      } else {
        music.playUI('start');
        launchStagePlay(stage, rc);
      }
    };
    card.ondblclick = () => {
      routeFocusIndex = idx;
      music.playUI('start');
      launchStagePlay(stage, rc);
    };
    container.append(card);
  });
  syncRouteCardSelection(stage);
}

function syncRouteCardSelection(stage = state.stage) {
  const cards = [...$('route-cards').querySelectorAll('.route-card')];
  cards.forEach((el, idx) => el.setAttribute('aria-checked', String(idx === routeFocusIndex)));
  const chosen = stage?.routeChoices?.[routeFocusIndex] || stage?.routeChoices?.[0];
  if (chosen) {
    $('route-confirm').innerHTML = `「${chosen.name}」でスタート <span>✦</span>`;
  }
}

function openRouteSelect(stage, defaultRouteId = null) {
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  pausedElapsed = null;
  music.stop();
  clearInterval(scheduler);
  clearInput();
  selected = stage;
  preloadStageArt(stage);
  state = newState('route-select', stage);

  const clearedSet = new Set(records[stage.number]?.routesCleared || []);
  let initialIdx = 0;
  if (defaultRouteId) {
    const found = stage.routeChoices.findIndex(r => r.id === defaultRouteId);
    if (found >= 0) initialIdx = found;
  } else {
    const unplayedIdx = stage.routeChoices.findIndex(r => !clearedSet.has(r.id));
    if (unplayedIdx >= 0) initialIdx = unplayedIdx;
  }
  routeFocusIndex = initialIdx;

  $('route-stage-meta').textContent = `STAGE ${stageNo(stage.number)}　／　${stage.name}　／　${stage.music.genre}`;
  renderRouteCards(stage, routeFocusIndex);
  $('route-confirm').onclick = () => {
    const chosen = stage.routeChoices[routeFocusIndex] || stage.routeChoices[0];
    music.playUI('start');
    launchStagePlay(stage, chosen);
  };
  show('route-select');
  $('route-heading').focus({ preventScroll: true });
}

// --- Start Stage ---
async function start(stage, presetRouteId = null) {
  if (starting || !allowed(stage.number) || rotationBlocked()) return;
  if (stage.routeChoices?.length && !presetRouteId) {
    await music.ensureUIReady(progress.muted);
    openRouteSelect(stage);
    return;
  }
  const chosenRoute = presetRouteId && stage.routeChoices?.length
    ? stage.routeChoices.find(r => r.id === presetRouteId) || stage.routeChoices[0]
    : null;
  await launchStagePlay(stage, chosenRoute);
}

async function launchStagePlay(stage, chosenRoute = null) {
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
  preloadStageArt(stage);
  state = newState('play', stage);
  state.selectedRoute = chosenRoute;
  state.start = clock() + 0.2;
  lastUI = '';
  lastPromptKey = '';
  $('hud-stage').textContent = chosenRoute
    ? `STAGE ${stageNo(stage.number)} - ${stage.name} (${chosenRoute.name.replace('ルート', '')})`
    : `STAGE ${stageNo(stage.number)} - ${stage.name}`;
  show('play');
  focusGameStage();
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
  const limit = (s.finaleAt ?? stage.seconds + stage.music.beatsPerBar * stage.beat) + (s.finaleDur ?? 4.8);
  const routeStyle = s.selectedRoute?.musicStyle || '';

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
        music.schedule(i, Math.max(t, now), s.audible, stage.music, live.length, routeStyle, {
          stageNumber: stage.number,
          openedCount: s.opened.size
        });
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
        s.score += 100;
      }
      s.parts[object.role] = object;
    }
    s.live = new Set(live.map(l => l.id));
    for (const link of live) {
      if (s.opened.has(link.id) || elapsed > s.stage.seconds) continue;
      s.opened.add(link.id);
      if (!s.scoredLinks.has(link.id)) {
        s.scoredLinks.add(link.id);
        s.score += 400;
      }
      s.linkCue = { text: `✦ MUSIC LINK！${link.name} 開放`, until: elapsed + 2.4 };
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
  if (approved) {
    if (!s.clearBonusAwarded) {
      s.clearBonusAwarded = true;
      const remainSec = Math.max(0, Math.floor(s.stage.seconds - elapsed));
      const timeBonus = Math.min(500, remainSec * 10);
      s.score += 500 + timeBonus;
    }
    queueFinale(s, Math.max(0, elapsed), true);
  }
}

function queueFinale(s, elapsed, clear) {
  const bar = s.stage.beat * s.stage.music.beatsPerBar;
  s.clear = clear;
  s.finaleDur = clear ? (s.stage.number === 12 ? 6.8 : 4.8) : 1.4;
  s.finaleAt = clear ? Math.ceil((elapsed + 0.12) / bar) * bar : elapsed + 0.12;
  s.near = null;
  s.guide = null;
  s.hints = [];
  s.goalsGuide = null;
  s.notes = [];
  s.activeTarget = null;
  s.transitionNextObj = null;
  s.playPhase = clear ? 'STAGE_CLEAR' : 'PREPARING';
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

function goalGuide(s) {
  const { links, byId, goals, objects } = s.stage;
  const distance = o => Math.abs(o.x - s.x) + (o.lane === s.lane ? 0 : 110);
  // If player chose a specific route, prioritize that route's goal first!
  const activeGoals = s.selectedRoute && goals[s.selectedRoute.goalIndex]
    ? [goals[s.selectedRoute.goalIndex]]
    : goals;

  const candidates = activeGoals.map(goal => {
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

// --- Part-Specific & 12-Stage Differentiated Musical Rhythm Engine (0:←, 1:↓, 2:SPACE, 3:↑, 4:→) ---
// Each pattern defines BOTH expressive musical timing offsets (beatOff) AND ergonomic lane contours!
const ROLE_RHYTHMS = {
  // Strong steady on-beat foundation + punchy SPACE accent
  DRUM: [
    [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 0 }, { b: 3, l: 2 }],
    [{ b: 0, l: 1 }, { b: 1, l: 2 }, { b: 2, l: 1 }, { b: 2.5, l: 4 }, { b: 3, l: 2 }],
    [{ b: 0, l: 0 }, { b: 1, l: 1 }, { b: 2, l: 4 }, { b: 3, l: 2 }]
  ],
  // Syncopated off-beat bass groove & rests
  BASS: [
    [{ b: 0, l: 1 }, { b: 1.5, l: 0 }, { b: 2, l: 1 }, { b: 3.5, l: 2 }],
    [{ b: 0, l: 1 }, { b: 0.75, l: 4 }, { b: 2, l: 1 }, { b: 3, l: 3 }, { b: 3.5, l: 2 }],
    [{ b: 0, l: 0 }, { b: 1.5, l: 1 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }]
  ],
  // Crisp electronic pulses & playful short 2-hit bursts
  SYNTH: [
    [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 2 }],
    [{ b: 0, l: 4 }, { b: 0.5, l: 3 }, { b: 1.5, l: 1 }, { b: 2, l: 3 }, { b: 3, l: 2 }],
    [{ b: 0, l: 0 }, { b: 1, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }]
  ],
  // Singable melodic contours with breathing rests
  MELODY: [
    [{ b: 0, l: 0 }, { b: 1, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 2 }],
    [{ b: 0, l: 3 }, { b: 1, l: 4 }, { b: 2, l: 1 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }],
    [{ b: 0, l: 1 }, { b: 0.75, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }]
  ],
  // Intricate off-beat percussion & crisp metallic accents
  PERC: [
    [{ b: 0.5, l: 4 }, { b: 1, l: 0 }, { b: 2, l: 4 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
    [{ b: 0, l: 3 }, { b: 0.5, l: 1 }, { b: 1.5, l: 3 }, { b: 2.5, l: 2 }],
    [{ b: 0.5, l: 0 }, { b: 1.5, l: 4 }, { b: 2, l: 0 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }]
  ],
  // Vocal-chop call-and-response phrases with big SPACE climax
  VOICE: [
    [{ b: 0, l: 0 }, { b: 0.5, l: 2 }, { b: 1.5, l: 4 }, { b: 2.5, l: 2 }],
    [{ b: 0, l: 1 }, { b: 0.5, l: 3 }, { b: 1, l: 2 }, { b: 2.5, l: 4 }, { b: 3, l: 2 }],
    [{ b: 0, l: 3 }, { b: 1, l: 2 }, { b: 1.5, l: 0 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }]
  ],
  // Spacious, lush harmonic chords with relaxed timing
  HARM: [
    [{ b: 0, l: 1 }, { b: 1.5, l: 3 }, { b: 3, l: 2 }],
    [{ b: 0, l: 0 }, { b: 1.5, l: 3 }, { b: 2.5, l: 4 }, { b: 4, l: 2 }],
    [{ b: 0, l: 3 }, { b: 1.25, l: 1 }, { b: 2.5, l: 4 }, { b: 3.75, l: 2 }]
  ],
  // Stage-specific signature sparkle accents
  AUX: [
    [{ b: 0, l: 4 }, { b: 1, l: 3 }, { b: 1.5, l: 2 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
    [{ b: 0, l: 0 }, { b: 0.5, l: 4 }, { b: 2, l: 3 }, { b: 3, l: 2 }],
    [{ b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 0 }, { b: 3.5, l: 2 }]
  ]
};

// Stage & Route Signature Overrides (makes Stage 01 Shop vs Club, Stage 04 Pixel vs Boss, Stage 08 Ramp vs Rail, Stage 12 Medley unmistakably distinct!)
export function buildStageRolePhrase(stage, obj, selectedRoute, phraseId = 0) {
  const style = stage.chart?.style || 'electropop';
  const rStyle = selectedRoute?.musicStyle || '';

  // STAGE 01: Gentle beginner Shop Route (clean quarter notes) vs Bouncy Club Route (off-beat dance groove)
  if (stage.number === 1) {
    if (rStyle === 'club') {
      const clubBank = {
        SYNTH: [{ b: 0, l: 0 }, { b: 1, l: 3 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }],
        PERC: [{ b: 0.5, l: 4 }, { b: 1.5, l: 0 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
        VOICE: [{ b: 0, l: 3 }, { b: 1, l: 2 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }]
      };
      if (clubBank[obj.role]) return clubBank[obj.role];
    } else {
      const shopBank = {
        DRUM: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 0 }, { b: 3, l: 2 }],
        BASS: [{ b: 0, l: 1 }, { b: 1, l: 0 }, { b: 2, l: 4 }, { b: 3, l: 2 }],
        MELODY: [{ b: 0, l: 0 }, { b: 1, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }]
      };
      if (shopBank[obj.role]) return shopBank[obj.role];
    }
  }

  // STAGE 02 (DECORA MARKET — Dance Pop): 4-note phrases on EVERY role (incl. HARM) so 1 miss never traps player in an extra loop!
  if (style === 'dancepop') {
    if (rStyle === 'club' || obj.lane === 1 || obj.id === 'h') {
      const nightBank = {
        BASS: [{ b: 0, l: 1 }, { b: 1, l: 0 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }],
        MELODY: [{ b: 0, l: 3 }, { b: 1, l: 4 }, { b: 2, l: 1 }, { b: 3, l: 2 }],
        AUX: [{ b: 0, l: 4 }, { b: 1, l: 3 }, { b: 2, l: 0 }, { b: 3, l: 2 }],
        VOICE: [{ b: 0, l: 0 }, { b: 0.75, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }]
      };
      return nightBank[obj.role] || [{ b: 0, l: 1 }, { b: 1, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }];
    }
    const decoraBank = {
      DRUM: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 1 }, { b: 3, l: 2 }],
      SYNTH: [{ b: 0, l: 0 }, { b: 0.75, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }],
      HARM: [{ b: 0, l: 1 }, { b: 1, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }],
      PERC: [{ b: 0, l: 4 }, { b: 1, l: 0 }, { b: 2, l: 3 }, { b: 3, l: 2 }]
    };
    return decoraBank[obj.role] || [{ b: 0, l: 0 }, { b: 1, l: 3 }, { b: 2, l: 4 }, { b: 3, l: 2 }];
  }

  // STAGE 03 (Hyperpop 148 BPM): Breathable spaced pairs so fast BPM feels awesome, not punishing
  if (style === 'hyperpop') {
    return obj.variant
      ? [{ b: 0, l: 1 }, { b: 1, l: 4 }, { b: 2.5, l: 3 }, { b: 4, l: 2 }]
      : [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 2, l: 4 }, { b: 3.5, l: 2 }];
  }

  // STAGE 04 (ARCADE STREET — Chiptune): Crisp 8-bit PIXEL repeating arps vs BOSS aggressive rapid double-taps
  if (style === 'chiptune') {
    if (rStyle === 'boss' || obj.id === 'c' || obj.id === 'e') {
      return [
        { b: 0, l: 0 }, { b: 0.5, l: 4 }, { b: 1, l: 0 }, { b: 2, l: 3 }, { b: 2.5, l: 1 }, { b: 3, l: 2 }
      ];
    }
    return [
      { b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1, l: 4 }, { b: 2, l: 3 }, { b: 3, l: 2 }
    ];
  }

  // STAGE 05 (VINTAGE AVENUE — Disco): Dance 4-on-floor vs Records off-beat vs Lounge spacious chords
  if (style === 'disco') {
    if (rStyle === 'mellow') {
      return [{ b: 0, l: 1 }, { b: 1.5, l: 3 }, { b: 3, l: 4 }, { b: 4.5, l: 2 }];
    }
    if (rStyle === 'club') {
      return [{ b: 0.5, l: 4 }, { b: 1.5, l: 1 }, { b: 2.5, l: 3 }, { b: 3, l: 0 }, { b: 3.5, l: 2 }];
    }
    return [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 1 }, { b: 3, l: 3 }, { b: 4, l: 2 }];
  }

  // STAGE 06 (RETRO MUSIC PLAZA — Future Funk): Clear 6-step arc building to a memorable Chorus Climax!
  if (style === 'futurefunk') {
    const funkBank = {
      a: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 0 }, { b: 3, l: 1 }, { b: 3.5, l: 2 }],
      b: [{ b: 0, l: 1 }, { b: 0.75, l: 1 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }],
      c: [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }],
      d: [{ b: 0, l: 3 }, { b: 0.75, l: 4 }, { b: 1.5, l: 0 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }],
      f: [{ b: 0.5, l: 4 }, { b: 1, l: 0 }, { b: 2, l: 4 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
      // Chorus climax ("住民コーラス") — wide joyful call-and-response phrase after break!
      e: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 3 }, { b: 3, l: 4 }, { b: 4, l: 2 }]
    };
    if (funkBank[obj.id]) return funkBank[obj.id];
  }

  // STAGE 07 (GRAFFITI ALLEY — Hip Hop 96 BPM): Laid-back boom-bap syncopation vs Underpass rap-flow bursts
  if (style === 'hiphop') {
    if (rStyle === 'club' || obj.id === 'c' || obj.id === 'd' || obj.id === 'f') {
      return [{ b: 0, l: 0 }, { b: 0.5, l: 4 }, { b: 1.5, l: 1 }, { b: 2, l: 3 }, { b: 2.5, l: 2 }];
    }
    return [{ b: 0, l: 1 }, { b: 0.75, l: 0 }, { b: 1.75, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }];
  }

  // STAGE 08 (SKATE PARK — Breakbeats): Distinct Ramp vs Rail vs Handrail Bass break-syncopation!
  if (style === 'breakbeats') {
    if (obj.id === 'a') {
      return [{ b: 0, l: 0 }, { b: 0.75, l: 1 }, { b: 2, l: 4 }, { b: 2.75, l: 0 }, { b: 3.5, l: 2 }];
    }
    if (obj.id === 'd') {
      return [{ b: 0, l: 4 }, { b: 0.5, l: 4 }, { b: 1.5, l: 0 }, { b: 2, l: 0 }, { b: 3, l: 2 }];
    }
    if (obj.id === 'e') {
      return [{ b: 0.5, l: 1 }, { b: 1.5, l: 3 }, { b: 2.5, l: 1 }, { b: 3.25, l: 4 }, { b: 4, l: 2 }];
    }
  }

  // STAGE 09 (UNDERGROUND CLUB — UK Garage): Signature 2-step skipped beat + bouncy off-beat chops
  if (style === 'ukgarage') {
    if (rStyle === 'club' || obj.role === 'VOICE') {
      return [{ b: 0, l: 3 }, { b: 0.5, l: 2 }, { b: 1.5, l: 4 }, { b: 2.5, l: 0 }, { b: 3, l: 2 }];
    }
    return [{ b: 0, l: 1 }, { b: 1.5, l: 0 }, { b: 2.5, l: 4 }, { b: 3.25, l: 3 }, { b: 4, l: 2 }];
  }

  // STAGE 10 (NEON STREET — House): 3-act progressive energy (Pink steady -> Cyan driving -> Rooftop euphoric)
  if (style === 'house') {
    if (obj.id === 'g') {
      return [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 1 }, { b: 3, l: 3 }, { b: 4, l: 2 }];
    }
    if (obj.id === 'c' || obj.id === 'f') {
      return [{ b: 0, l: 1 }, { b: 0.75, l: 4 }, { b: 1.5, l: 3 }, { b: 2.5, l: 0 }, { b: 3.5, l: 2 }];
    }
  }

  // STAGE 11 (CYBER POP CITY — Techno): 5-step West-to-East district escalation to Relay Tower climax
  if (style === 'techno') {
    const technoBank = {
      a: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 0 }, { b: 3, l: 4 }, { b: 3.5, l: 2 }],
      b: [{ b: 0, l: 3 }, { b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 0 }, { b: 3.5, l: 2 }],
      c: [{ b: 0, l: 0 }, { b: 0.5, l: 1 }, { b: 1, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 2 }],
      e: [{ b: 0, l: 1 }, { b: 0.75, l: 4 }, { b: 1.5, l: 1 }, { b: 2.25, l: 3 }, { b: 3, l: 2 }],
      f: [{ b: 0, l: 0 }, { b: 0.5, l: 1 }, { b: 1, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }]
    };
    if (technoBank[obj.id]) return technoBank[obj.id];
  }

  // STAGE 12 (FINAL FESTIVAL — True 4-District Medley Climax!)
  if (style === 'festival') {
    const medleyBank = {
      // Act 1: Harajuku Electropop
      a: [{ b: 0, l: 0 }, { b: 1, l: 4 }, { b: 2, l: 0 }, { b: 3, l: 3 }, { b: 3.5, l: 2 }],
      b: [{ b: 0, l: 1 }, { b: 1, l: 3 }, { b: 2, l: 4 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
      // Act 2: Retro Chiptune 8-bit arpeggio
      c: [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1, l: 4 }, { b: 2, l: 3 }, { b: 2.5, l: 0 }, { b: 3.5, l: 2 }],
      // Act 3: Underground Breakbeat & Garage syncopation
      d: [{ b: 0, l: 4 }, { b: 0.5, l: 4 }, { b: 1.5, l: 0 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
      e: [{ b: 0, l: 1 }, { b: 0.75, l: 3 }, { b: 1.75, l: 4 }, { b: 2.5, l: 0 }, { b: 3.5, l: 2 }],
      // Act 4: Neon Future driving synth & signal pulse
      f: [{ b: 0, l: 1 }, { b: 0.75, l: 0 }, { b: 1.5, l: 4 }, { b: 2.25, l: 3 }, { b: 3, l: 2 }],
      g: [{ b: 0, l: 4 }, { b: 0.5, l: 3 }, { b: 1.5, l: 0 }, { b: 2.5, l: 4 }, { b: 3.5, l: 2 }],
      // Grand Finale: 4-District Medley Vocal Climax!
      h: [{ b: 0, l: 0 }, { b: 0.5, l: 3 }, { b: 1, l: 4 }, { b: 2, l: 2 }, { b: 2.5, l: 1 }, { b: 3.5, l: 2 }],
      i: [{ b: 0, l: 1 }, { b: 0.5, l: 3 }, { b: 1.5, l: 4 }, { b: 2.5, l: 3 }, { b: 3.5, l: 2 }]
    };
    if (medleyBank[obj.id]) return medleyBank[obj.id];
  }

  // Default: Role-characteristic rhythm bank rotated cleanly by phraseId + variant + stage
  const bank = ROLE_RHYTHMS[obj.role] || ROLE_RHYTHMS.SYNTH;
  const targetLen = stage.chart?.phraseLen ?? 4;
  const chosen = bank[(phraseId + (obj.variant || 0) + stage.number) % bank.length];
  if (chosen.length >= targetLen) return chosen.slice(0, targetLen);
  return chosen;
}

function requiredHitsFor(stage, obj) {
  const base = stage.chart?.hitReq ?? 3;
  // Slightly lighter on spacious HARM pads if phrase has only 3 notes
  if (obj.role === 'HARM' && base > 3) return 3;
  return base;
}

function spawnInstrumentPhrase(s, obj) {
  const { beat } = s.stage;
  const template = buildStageRolePhrase(s.stage, obj, s.selectedRoute, s.phraseId);
  const currentBeat = s.time / beat;
  const firstBeat = Math.max(Math.ceil(currentBeat + 2.2), s.nextPhraseBeat);

  s.phraseId++;
  s.phraseHits = 0;
  s.phraseTotal = template.length;
  s.activeTarget = obj;
  s.playPhase = 'PLAYING';
  s.notes = template.map((pt, idx) => ({
    id: `${s.phraseId}-${idx}`,
    phraseId: s.phraseId,
    lane: pt.l,
    obj,
    beatIndex: firstBeat + pt.b,
    time: (firstBeat + pt.b) * beat,
    phraseLast: idx === template.length - 1,
    hit: false,
    missed: false,
    deltaMs: null
  }));
  const spanBeats = template.length ? template[template.length - 1].b : 3;
  s.nextPhraseBeat = firstBeat + Math.ceil(spanBeats) + 1.5;
}

function completeInstrument(s, obj, t, perfectPhrase) {
  const { stage } = s;
  let firstRestore = false;
  if (!s.restored.has(obj.id)) {
    firstRestore = true;
    s.restored.add(obj.id);
    if (!s.scoredRestores.has(obj.id)) {
      s.scoredRestores.add(obj.id);
      s.score += 300 + (perfectPhrase ? 120 : 0);
    }
    if (stage.number === 1 && s.tutorialStage < 2) s.tutorialStage = 2;
  }

  // Reflect visual & Music Link progression immediately so doors burst open on completion!
  const old = s.parts[obj.role];
  if (old && old !== obj && !s.swaps.has(obj.id)) {
    s.swaps.add(obj.id);
    s.score += 100;
  }
  s.parts[obj.role] = obj;

  // Lock this instrument strictly on the next beat-aligned boundary >= s.nextStep (zero off-beat audio drift!)
  const switchSteps = stage.music.beatsPerSwitch * 4;
  const minStep = Math.ceil(s.nextStep / switchSteps) * switchSteps;
  const timeStep = Math.ceil((t + newPartLead) / (stage.step * switchSteps)) * switchSteps;
  const next = Math.max(minStep, timeStep);
  if (s.pending[obj.role]?.object !== obj) {
    if (s.audible[obj.role] === obj) delete s.pending[obj.role];
    else s.pending[obj.role] = { step: next, object: obj };
  }

  // Trigger any newly completed Music Link doors immediately!
  const openedLinks = [];
  const liveNow = matchingLinks(stage, s.parts);
  s.live = new Set(liveNow.map(l => l.id));
  for (const link of liveNow) {
    if (s.opened.has(link.id) || t > stage.seconds) continue;
    s.opened.add(link.id);
    openedLinks.push(link);
    if (!s.scoredLinks.has(link.id)) {
      s.scoredLinks.add(link.id);
      s.score += 400;
    }
    if (stage.number === 1 && s.tutorialStage < 3) s.tutorialStage = 3;
    spawnLinkFX(s, link);
    music.playLinkOpen();
  }
  refreshHints(s);

  if (firstRestore) {
    spawnHitFX(s, obj, 'PERFECT', true, 2);
    music.feedback('PERFECT', true, s.streak, obj.role, 2);
  }
  s.preferredTarget = null;
  checkGoal(s, t);
  return { firstRestore, openedLinks };
}

function chooseNextTarget(s) {
  if (s.preferredTarget && accessible(s.preferredTarget, s)) return s.preferredTarget;
  const { stage } = s;
  const isActive = o => o && (s.parts[o.role] === o || s.pending[o.role]?.object === o);

  // Follow player's chosen route sequence (or linear stage sequence) strictly & predictably!
  const seq = s.selectedRoute?.sequence || stage.linearSequence;
  if (seq?.length) {
    for (const id of seq) {
      const o = stage.byId[id];
      if (!o || !accessible(o, s)) continue;
      if (!s.restored.has(o.id)) return o;
      // If a link in this route still requires this role to be active (e.g. switched away), re-activate it
      const neededForPendingLink = stage.links.some(
        l => !s.opened.has(l.id) && l.pair.includes(o.id) && !isActive(o)
      );
      if (neededForPendingLink) return o;
    }
  }

  const plan = goalGuide(s);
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

  const pool = stage.objects.filter(o => accessible(o, s));
  const unrestored = pool.filter(o => !s.restored.has(o.id));
  const newRoleUnrestored = unrestored.filter(o => !s.parts[o.role]);
  const list = newRoleUnrestored.length ? newRoleUnrestored : unrestored.length ? unrestored : pool;
  return list.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0] || null;
}

// Stand cleanly beside large/standing objects (vending machines, cabinets, speakers, residents)
// so heroine NEVER overlaps them while staying comfortably inside stage.range!
export function standXForObject(stage, obj, gate = null) {
  const minX = (gate?.from ?? 38) + 14;
  const maxX = (gate?.to ?? stage.length - 38) - 14;
  const bounds = propVisualBounds(obj);
  const needsOffset = bounds.w >= 76 || bounds.h >= 120 || ['SYNTH', 'VOICE', 'HARM', 'DRUM', 'MELODY', 'BASS'].includes(obj.role);
  if (!needsOffset) return Math.max(minX, Math.min(maxX, obj.x));

  const maxAllowed = Math.max(44, (stage.range ?? 78) - 10);
  const off = Math.min(maxAllowed, Math.max(50, Math.round(bounds.w * 0.46 + 18)));
  const leftCand = obj.x - off;
  const rightCand = obj.x + off;

  const sameLaneOthers = stage.objects.filter(o => o.id !== obj.id && o.lane === obj.lane);
  const clearance = x => sameLaneOthers.reduce((m, o) => Math.min(m, Math.abs(o.x - x)), Infinity);

  const leftOk = leftCand >= minX;
  const rightOk = rightCand <= maxX;
  if (leftOk && rightOk) {
    return clearance(leftCand) >= clearance(rightCand) ? leftCand : rightCand;
  }
  if (leftOk) return leftCand;
  if (rightOk) return rightCand;
  return Math.max(minX, Math.min(maxX, obj.x));
}

function startAutoDashTo(s, obj) {
  if (!obj) return;
  const faceObj = () => {
    const dir = Math.sign(obj.x - s.x);
    if (dir !== 0) setFacing(s, dir);
  };

  if (s.lane === 2 && obj.gate !== s.gate?.id) {
    const exitLane = s.gate?.entry ?? 0;
    s.lane = exitLane;
    s.gate = null;
    s.laneHop = 1;
    music.playLaneMove(false);
  }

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
        const standX = standXForObject(s.stage, obj, gate);
        if (Math.abs(standX - s.x) > 10) launchDash(s, standX, faceObj);
        else faceObj();
      });
      return;
    }
  }

  if (obj.lane !== 2 && s.lane !== obj.lane) {
    s.lane = obj.lane;
    s.gate = null;
    s.laneHop = 1;
    music.playLaneMove(false);
  }
  const activeGate = obj.lane === 2 ? s.gate : null;
  const standX = standXForObject(s.stage, obj, activeGate);
  launchDash(s, standX, faceObj);
}

function beginTransitionToNext(s, finishedObj, openedLinks = []) {
  const { stage } = s;
  const nextObj = chooseNextTarget(s);
  s.notes = [];

  if (!nextObj) return;

  const hasLink = openedLinks.length > 0;
  const isFinalTarget = stage.goals.some(g => g.hits.length && g.hits[g.hits.length - 1] === nextObj.id);
  const isStage06Chorus = stage.number === 6 && nextObj.id === 'e';
  const isStage12Finale = stage.number === 12 && nextObj.id === 'h';

  if (hasLink) {
    const linkNames = openedLinks.map(l => l.name).join('・');
    s.playPhase = isFinalTarget ? 'FINAL_UNLOCKED' : 'LINK_OPENED';
    s.linkCue = {
      text: isStage06Chorus
        ? `✦ ${linkNames} 開放！コーラス突入「${nextObj.label}」`
        : isStage12Finale
          ? `✦ 最終会場開放！4地区メドレー「${nextObj.label}」`
          : isFinalTarget
            ? `✦ ${linkNames} 開放 → 最終対象「${nextObj.label}」`
            : `✦ MUSIC LINK！${linkNames} 開放`,
      until: s.time + 2.4
    };
  } else {
    s.playPhase = 'MOVING';
  }

  const pauseDur = isStage12Finale ? 1.05 : isStage06Chorus ? 0.95 : hasLink ? 0.68 : 0.34;
  s.transitionNextObj = nextObj;
  s.transitionUntil = s.time + pauseDur;
  s.activeTarget = nextObj;

  if (nextObj !== finishedObj || Math.abs(standXForObject(stage, nextObj, nextObj.lane === 2 ? s.gate : null) - s.x) > 16 || nextObj.lane !== s.lane) {
    startAutoDashTo(s, nextObj);
  }
}

function updateAutoCruiseAndNotes(s, now) {
  const { stage } = s;
  const goodWin = stage.chart?.goodWin ?? Math.max(0.22, stage.beat * 0.46);
  const { hitX } = getTaikoMetrics(s.isPortrait);

  // 0. Handle clean transition / link-open / dash period (ZERO redundant notes or input demanded!)
  if (s.transitionNextObj) {
    const nextObj = s.transitionNextObj;
    if (s.time >= s.transitionUntil && !s.dash) {
      s.transitionNextObj = null;
      s.nextPhraseBeat = Math.ceil(s.time / stage.beat + 1.4);
      spawnInstrumentPhrase(s, nextObj);
    } else if (s.dash && s.playPhase !== 'LINK_OPENED' && s.playPhase !== 'FINAL_UNLOCKED') {
      s.playPhase = 'MOVING';
    } else if (!s.dash && s.playPhase === 'MOVING') {
      s.playPhase = 'PREPARING';
    }
    return;
  }

  // 1. Check for unpressed missed notes past +goodWin (NEVER attach fake EARLY/LATE!)
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (s.time - n.time > goodWin) {
      n.missed = true;
      s.counts.MISS++;
      s.streak = 0;
      s.feedback = { text: 'MISS', until: s.time + 0.42, timing: null, detail: '', x: hitX };
      music.feedback('MISS', false, 0, n.obj.role, n.lane);
    }
  }

  // 2. Check if active phrase has finished (all notes resolved)
  const pendingNotes = s.notes.filter(n => !n.hit && !n.missed);
  if (s.notes.length > 0 && pendingNotes.length === 0) {
    const finishedObj = s.activeTarget;
    const req = finishedObj ? requiredHitsFor(stage, finishedObj) : 3;
    const objDone = finishedObj && ((s.objHits[finishedObj.id] ?? 0) >= req || s.restored.has(finishedObj.id));
    const perfectPhrase = s.phraseHits >= s.phraseTotal;
    s.notes = [];

    if (finishedObj && objDone) {
      const { openedLinks } = completeInstrument(s, finishedObj, s.time, perfectPhrase);
      settle(s, now);
      if (s.finaleAt !== undefined) return;
      beginTransitionToNext(s, finishedObj, openedLinks);
      return;
    }

    // Current instrument still needs more hits: cleanly prepare next phrase on SAME object
    if (finishedObj) {
      s.playPhase = 'PREPARING';
      spawnInstrumentPhrase(s, finishedObj);
    }
    return;
  }

  // 3. Initial launch at stage start
  if (s.notes.length === 0 && !s.activeTarget) {
    const first = chooseNextTarget(s);
    if (first) {
      s.activeTarget = first;
      s.transitionNextObj = first;
      s.transitionUntil = s.time + 0.28;
      s.playPhase = 'MOVING';
      startAutoDashTo(s, first);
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

  // Ignore taps cleanly during zero-input move/link transition windows
  if (s.transitionNextObj || s.notes.length === 0) {
    flashOrbPress(lane);
    return;
  }

  const perfectWin = stage.chart?.perfectWin ?? Math.max(0.12, stage.beat * 0.26);
  const goodWin = stage.chart?.goodWin ?? Math.max(0.22, stage.beat * 0.46);
  const nearMissWin = goodWin * 1.55;
  const { hitX } = getTaikoMetrics(s.isPortrait);

  // Match the earliest unhit note inside the judgment window for this command
  let best = null;
  let bestAbs = Infinity;
  let bestSigned = 0;
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (n.lane !== lane) continue;
    const signed = t - n.time; // negative = EARLY, positive = LATE
    const absDt = Math.abs(signed);
    if (absDt <= nearMissWin && absDt < bestAbs) {
      bestAbs = absDt;
      bestSigned = signed;
      best = n;
    }
  }

  // Idle tap far from any note: gentle visual pop only (no unfair penalty)
  if (!best) {
    flashOrbPress(lane);
    return;
  }

  const hitLaneIdx = best.lane;
  flashOrbPress(hitLaneIdx);
  const deltaMs = Math.round(bestSigned * 1000);
  best.deltaMs = deltaMs;

  // Player tapped this command noticeably too early or too late -> honest EARLY/LATE MISS feedback!
  if (bestAbs > goodWin) {
    best.missed = true;
    s.counts.MISS++;
    s.streak = 0;
    const timingLabel = bestSigned < 0 ? 'EARLY' : 'LATE';
    s.feedback = {
      text: 'MISS',
      until: Math.max(t, 0) + 0.46,
      timing: timingLabel,
      detail: '',
      x: hitX
    };
    music.feedback('MISS', false, 0, best.obj.role, hitLaneIdx);
    return;
  }

  best.hit = true;
  s.phraseHits++;
  s.timingDeltas.push(deltaMs);

  const result = bestAbs <= perfectWin ? 'PERFECT' : 'GOOD';
  s.counts[result]++;
  s.streak++;
  if (s.streak > s.maxCombo) s.maxCombo = s.streak;

  // Honest cumulative restore progress for this instrument!
  const prevHits = s.objHits[best.obj.id] ?? 0;
  const newHits = prevHits + 1;
  s.objHits[best.obj.id] = newHits;
  const req = requiredHitsFor(stage, best.obj);
  const justRestoredNow = !s.restored.has(best.obj.id) && newHits >= req;
  const justReactivatedNow = s.restored.has(best.obj.id) && s.parts[best.obj.role] !== best.obj && newHits >= req;

  if (stage.number === 1 && s.tutorialStage < 1) s.tutorialStage = 1;

  // Score calculation (anti-farming: reduced repeat score on already-restored instruments)
  const feverMult = s.streak >= 5 ? 1.5 : 1;
  const basePts = result === 'PERFECT' ? 150 : 90;
  const comboPts = Math.min(10, s.streak - 1) * 15;
  const repeatScale = s.restored.has(best.obj.id) ? 0.5 : 1;
  s.score += Math.round((basePts + comboPts) * feverMult * repeatScale);

  // Show EARLY / LATE strictly from real input timestamp delta on GOOD hits
  const timingLabel = result === 'GOOD' ? (bestSigned < 0 ? 'EARLY' : 'LATE') : null;
  const allHit = best.phraseLast && s.phraseHits >= s.phraseTotal;
  s.feedback = {
    text: result,
    until: Math.max(t, 0) + 0.52,
    timing: timingLabel,
    detail: justRestoredNow ? `${best.obj.label} 復活！` : allHit ? 'PHRASE PERFECT!' : '',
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
  spawnHitFX(s, best.obj, result, justRestoredNow, hitLaneIdx);
  s.lastObject = best.obj.id;

  // Immediately complete restoration & transition — ZERO leftover notes on an already-restored object!
  if (justRestoredNow || justReactivatedNow) {
    s.playPhase = 'RESTORED';
    s.notes = [];
    const { openedLinks } = completeInstrument(s, best.obj, t, s.phraseHits >= req);
    settle(s, now);
    if (s.finaleAt !== undefined) return;
    beginTransitionToNext(s, best.obj, openedLinks);
  }
}

// --- Keyboard & Multi-Touch Input (Strictly ← ↓ SPACE ↑ → + Route Selection Keyboard Support) ---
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
  setFacing(s, dir);
  // Shared Web Audio timeline (s.time) so dashes stay 100% synced across pause/resume!
  const startSec = s.time;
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

  s.dash = { fromX: s.x, toX: targetX, start: startSec, dur, onArrive };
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

// Optional interactive choice: tapping any visible instrument cues the heroine to jam it next!
$('street').addEventListener('pointerdown', e => {
  if (!active()) return;
  focusGameStage();
  const s = state;
  if (s.mode === 'finale' && s.clear && s.time - s.finaleAt > 0.7) {
    result();
    return;
  }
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
  // Keyboard navigation inside Route Select overlay
  if (state.mode === 'route-select') {
    const count = state.stage.routeChoices?.length || 0;
    if (!count) return;
    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      music.playUI('back');
      openMap(state.stage);
      return;
    }
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowUp') && !e.repeat) {
      e.preventDefault();
      routeFocusIndex = (routeFocusIndex - 1 + count) % count;
      music.playUI('click');
      syncRouteCardSelection();
      return;
    }
    if ((e.code === 'ArrowRight' || e.code === 'ArrowDown') && !e.repeat) {
      e.preventDefault();
      routeFocusIndex = (routeFocusIndex + 1) % count;
      music.playUI('click');
      syncRouteCardSelection();
      return;
    }
    if ((e.key === '1' || e.key === '2' || e.key === '3') && !e.repeat) {
      const idx = Number(e.key) - 1;
      if (idx < count) {
        e.preventDefault();
        routeFocusIndex = idx;
        music.playUI('click');
        syncRouteCardSelection();
      }
      return;
    }
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      e.preventDefault();
      const chosen = state.stage.routeChoices[routeFocusIndex] || state.stage.routeChoices[0];
      music.playUI('start');
      launchStagePlay(state.stage, chosen);
      return;
    }
    return;
  }

  // Skip clear musical finale via Space/Enter after short showcase beat
  if (state.mode === 'finale' && state.clear && (e.code === 'Space' || e.code === 'Enter') && !e.repeat && state.time - state.finaleAt > 0.65) {
    e.preventDefault();
    result();
    return;
  }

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

// Prevent duplicate touch/pointer triggers per pointerId
for (const button of orbButtons) {
  button.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, button.dataset.lane);
    const lane = Number(button.dataset.lane);
    hitLane(lane);
    button.blur();
    focusGameStage();
  });
  const release = e => pointers.delete(e.pointerId);
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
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

// --- Results & Ending (Ver.3.1 Accurate Failure Reasons + Strict Legacy/Current Separation) ---
function result() {
  const s = state;
  const { stage } = s;
  s.mode = 'results';
  manualPause = false;
  pausedAt = null;
  pausedElapsed = null;
  music.stop();
  clearInterval(scheduler);
  clearInput();
  music.playResult(s.clear);

  const unmetSummary = s.clear
    ? null
    : analyzeUnmetConditions(stage, {
        restored: s.restored,
        opened: s.opened,
        parts: Object.keys(s.parts).length,
        selectedRoute: s.selectedRoute?.id ?? null
      });
  const perf = evaluatePerformance({ counts: s.counts, maxCombo: s.maxCombo, clear: s.clear, unmetSummary });
  const { rank, accuracy, maxCombo, nextGoal } = perf;

  // Record under Ver.3.1 current rules ONLY — legacy records remain strictly isolated!
  const saved = recordRunResult(records[stage.number], {
    score: s.score,
    rank,
    accuracy,
    maxCombo,
    clear: s.clear,
    routeId: s.selectedRoute?.id ?? null
  });
  records[stage.number] = saved.record;
  const routesCleared = new Set(saved.record.routesCleared || []);
  persist();

  $('result-stage').textContent = 'STAGE ' + stageNo(stage.number) + '　／　' + stage.name;
  $('result-status').textContent = s.clear ? 'STAGE CLEAR ✦' : 'FAILED — TRY AGAIN';
  const rankEl = $('result-rank');
  rankEl.textContent = rank;
  rankEl.className = 'rank-stamp rank-' + rank;
  $('total').textContent = scoreText(s.score);
  $('result-new-best').hidden = !(s.clear && saved.isNewBest);
  $('result-route-line').textContent = s.selectedRoute ? `選択ルート：${s.selectedRoute.name}` : stage.music.genre;

  // Timing tendency insight derived from real recorded input deltas (ms)
  let timingTrend = '';
  if (s.timingDeltas.length >= 3) {
    const avgMs = Math.round(s.timingDeltas.reduce((a, b) => a + b, 0) / s.timingDeltas.length);
    if (avgMs <= -25) timingTrend = `タイミング傾向：やや早め (${avgMs}ms)`;
    else if (avgMs >= 25) timingTrend = `タイミング傾向：やや遅め (+${avgMs}ms)`;
    else timingTrend = `タイミング傾向：安定 (${avgMs >= 0 ? '+' : ''}${avgMs}ms)`;
  }

  const c = s.counts;
  const bd = $('breakdown');
  bd.replaceChildren();
  const addRow = (text, full = false) => {
    const div = document.createElement('div');
    if (full) div.className = 'rb-full';
    div.textContent = text;
    bd.append(div);
  };
  addRow(`精度　${accuracy}%`);
  addRow(`最大コンボ　${maxCombo}`);
  addRow(`PERFECT ${c.PERFECT} ／ GOOD ${c.GOOD} ／ MISS ${c.MISS}`, true);
  addRow(`復活対象　${s.restored.size} / ${stage.objects.length}`);
  addRow(`リンク成立　${s.opened.size} / ${stage.links.length}`);
  if (timingTrend) addRow(timingTrend, true);

  // Explicit failure reason & unmet clear conditions block (NEVER prompts already-opened links!)
  const failEl = $('result-failure');
  failEl.replaceChildren();
  if (!s.clear && unmetSummary) {
    failEl.hidden = false;
    const head = document.createElement('div');
    head.className = 'rf-head';
    head.textContent = unmetSummary.headline;
    failEl.append(head);

    if (unmetSummary.alreadyDone.length) {
      const doneRow = document.createElement('div');
      doneRow.className = 'rf-done';
      doneRow.textContent = '達成済み：' + unmetSummary.alreadyDone.join(' ／ ');
      failEl.append(doneRow);
    }

    const list = document.createElement('ul');
    list.className = 'rf-list';
    for (const item of unmetSummary.unmetItems) {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    }
    failEl.append(list);
  } else {
    failEl.hidden = true;
  }

  $('result-next-rank').textContent = nextGoal;
  $('result-goal').textContent = s.clear
    ? (s.opened.size
        ? '開放エリア　' + stage.links.filter(l => s.opened.has(l.id)).map(l => l.name).join(' ／ ')
        : '目標達成　' + stage.objective)
    : 'クリア条件　' + stage.objective;

  // TRY ANOTHER ROUTE button (shown ONLY on stages with alternative routes!)
  const altBtn = $('try-route');
  const altRoutes = (stage.routeChoices || []).filter(r => r.id !== s.selectedRoute?.id);
  if (altRoutes.length > 0) {
    altBtn.hidden = false;
    if (altRoutes.length === 1) {
      const other = altRoutes[0];
      altBtn.textContent = `別ルート：${other.name.replace('ルート', '')}`;
      altBtn.onclick = () => {
        music.playUI('start');
        start(stage, other.id);
      };
    } else {
      const unplayed = altRoutes.find(r => !routesCleared.has(r.id)) || altRoutes[0];
      altBtn.textContent = '別ルートに挑戦';
      altBtn.onclick = () => {
        music.playUI('click');
        openRouteSelect(stage, unplayed.id);
      };
    }
  } else {
    altBtn.hidden = true;
    altBtn.onclick = null;
  }

  const next =
    stages.find(item => item.number > stage.number && item.area === stage.area && allowed(item.number) && !records[item.number]?.clear) ??
    stages.find(item => item.number !== stage.number && item.area === stage.area && allowed(item.number) && !records[item.number]?.clear) ??
    stages.find(item => item.area === stage.area + 1 && allowed(item.number) && !records[item.number]?.clear);
  const button = $('next-stage');
  const final = s.clear && stage.number === 12;
  button.hidden = !s.clear || (!final && !next);
  if (final) {
    button.textContent = 'エンディング ✦';
  } else if (next) {
    button.textContent = next.number < stage.number
      ? `未クリア：STAGE ${stageNo(next.number)} ${next.name}`
      : `次のステージ：${next.name}`;
  }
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

// --- Live EQ Track Strip & HUD Progression Flow ---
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

function buildProgressionRibbon(s) {
  const { stage } = s;
  if (s.finaleAt !== undefined) {
    return s.clear ? '✦ STAGE CLEAR! 完成した楽曲を楽しもう' : '✦ TIME UP';
  }
  const steps = s.selectedRoute?.flowSteps || stage.flowSteps;
  if (steps?.length) {
    return steps.map(st => {
      if (st.obj) {
        const o = stage.byId[st.obj];
        const done = s.restored.has(st.obj);
        if (done) return `${st.label} ✓`;
        if (s.activeTarget?.id === st.obj) {
          const cur = Math.min(requiredHitsFor(stage, o), s.objHits[st.obj] ?? 0);
          return `${st.label} ${cur}/${requiredHitsFor(stage, o)}`;
        }
        return st.label;
      }
      if (st.link) {
        return s.opened.has(st.link) ? `${st.label} ✓` : st.label;
      }
      if (st.minRestored) {
        return `復活 ${s.restored.size}/${st.minRestored}`;
      }
      return st.label;
    }).join(' → ');
  }

  const plan = s.goalsGuide;
  const targetObj = plan?.target;
  if (plan?.gate) return `${plan.gate.name} ✓ → ${targetObj?.label ?? ''}`;
  if (plan?.link) {
    const tokens = plan.link.pair.map(id => {
      const o = stage.byId[id];
      const activeOrPending = s.parts[o.role] === o || s.pending[o.role]?.object === o;
      return o.label + (activeOrPending ? ' ✓' : '');
    });
    return `${tokens.join(' + ')} → ${plan.link.name}`;
  }
  return targetObj ? `→ ${targetObj.label}` : '';
}

function updateUI(s) {
  const { stage } = s;
  const time = Math.max(0, Math.ceil(stage.seconds - s.time));
  const count = s.restored.size;
  const link = buildProgressionRibbon(s);
  const cueVisible = s.linkCue && s.time < s.linkCue.until;

  const shownScore = Math.round(s.displayScore);
  const value = [time, shownScore, count, link, cueVisible ? s.linkCue.text : ''].join('|');
  if (lastUI !== value) {
    lastUI = value;
    $('time').textContent = formatClock(time);
    $('time').parentElement.classList.toggle('is-low', time <= 15 && s.finaleAt === undefined);
    $('score').textContent = String(shownScore).padStart(7, '0');
    $('color').textContent = count + '/' + stage.objects.length;
    $('color-fill').style.width = `${Math.round((count / stage.objects.length) * 100)}%`;
    $('link').textContent = link;
    // Keep top #link-notice hidden to avoid duplicate banners; show concise #link-cue near judgment sightline!
    $('link-notice').hidden = true;
    const cueEl = $('link-cue');
    cueEl.hidden = !cueVisible;
    if (cueVisible) cueEl.textContent = s.linkCue.text;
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

// --- Unified Sightline Restore Progress, Stage 01 Live Tutorial & Bottom Tap Bar ---
const targetDots = [...$('now-target-dots').querySelectorAll('i')];

function updateActionPrompt(s) {
  const dock = $('wave-dock');
  const feverEl = $('fever-badge');
  const nowTargetEl = $('now-target');
  const tutEl = $('tutorial-cue');
  const isPlaying = s.mode === 'play' && s.finaleAt === undefined;
  const isFever = s.streak >= 5 && isPlaying;
  dock.classList.toggle('is-fever', isFever);
  feverEl.hidden = !isFever;

  // Honest Restore Progress & Explicit Progression State right above the Waveform
  const activeObj = s.activeTarget;
  nowTargetEl.hidden = !isPlaying || !activeObj;
  if (activeObj && isPlaying) {
    const req = requiredHitsFor(s.stage, activeObj);
    const cur = Math.min(req, s.objHits[activeObj.id] ?? 0);
    const rem = Math.max(0, req - cur);
    const isRestored = s.restored.has(activeObj.id);
    const phase = s.playPhase || 'PLAYING';
    const key = `${activeObj.id}|${cur}|${req}|${isRestored ? 1 : 0}|${phase}|${s.tutorialStage}|${guideEnabled ? 1 : 0}`;
    if (lastPromptKey !== key) {
      lastPromptKey = key;
      const roleEl = $('now-target-role');
      roleEl.textContent = activeObj.role;
      roleEl.style.setProperty('--role-accent', ROLE_COLORS[activeObj.role] || '#48f3ff');
      $('now-target-name').textContent = activeObj.label;

      if (phase === 'MOVING') {
        $('now-target-progress').textContent = '移動中';
        $('now-target-remain').textContent = '次の対象へ';
      } else if (phase === 'LINK_OPENED' || phase === 'FINAL_UNLOCKED') {
        $('now-target-progress').textContent = phase === 'FINAL_UNLOCKED' ? '最終対象解放' : 'LINK成立';
        $('now-target-remain').textContent = '準備中';
      } else if (phase === 'PREPARING') {
        $('now-target-progress').textContent = `RESTORE ${cur}/${req}`;
        $('now-target-remain').textContent = '準備中';
      } else if (isRestored) {
        $('now-target-progress').textContent = '復活完了 ✓';
        $('now-target-remain').textContent = '切替中';
      } else {
        $('now-target-progress').textContent = `RESTORE ${cur}/${req}`;
        $('now-target-remain').textContent = `あと${rem} HIT`;
      }
      for (let i = 0; i < targetDots.length; i++) {
        targetDots[i].hidden = i >= req;
        targetDots[i].classList.toggle('is-lit', i < cur || isRestored);
      }
    }

    // Concise non-blocking Stage 01 interactive tutorial (suppressed while link-cue is visible so no clutter!)
    const linkCueActive = s.linkCue && s.time < s.linkCue.until;
    if (s.stage.number === 1 && guideEnabled && s.time < 22 && !linkCueActive) {
      let msg = '';
      if (s.tutorialStage === 0) msg = '右から来るコマンドが左の枠に重なったら押そう！';
      else if (s.tutorialStage === 1 && rem > 0) msg = `ナイス！あと${rem} HITで色彩と音が復活！`;
      else if (s.tutorialStage === 2 && s.opened.size === 0) msg = '✦ 復活成功！次の楽器へ自動ダッシュ！';
      else if (s.tutorialStage === 3 && s.restored.size < 3) msg = '✦ 開放された対象を演奏してステージクリア！';
      tutEl.hidden = !msg;
      if (msg) tutEl.textContent = msg;
    } else {
      tutEl.hidden = true;
    }
  } else {
    tutEl.hidden = true;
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
  const sweetWin = s.stage.chart?.perfectWin ?? Math.max(0.12, beat * 0.26);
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

    if (s.mode === 'title' || s.mode === 'select' || s.mode === 'route-select') {
      s.time = now / 1000;
      s.phase = (s.time / stage.beat) % 1;
    }

    if (active() && pausedAt === null) {
      const current = clock();
      s.time = Math.max(0, current - s.start);
      s.phase = (s.time / stage.beat) % 1;
      s.hitAnim = Math.max(0, s.hitAnim - dt * 4.5);
      s.restoreAnim = Math.max(0, s.restoreAnim - dt * 2.4);
      s.turnAnim = Math.max(0, s.turnAnim - dt * 6.5);
      s.laneHop = Math.max(0, s.laneHop - dt * 5.2);
      s.displayScore += (s.score - s.displayScore) * Math.min(1, dt * 14);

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
        const minX = s.gate?.from ?? 30;
        const maxX = s.gate?.to ?? stage.length - 30;

        updateAutoCruiseAndNotes(s, current);

        if (s.dash) {
          // Shared Web Audio timeline (s.time) keeps movement 100% synced across pause/resume!
          const prog = Math.max(0, Math.min(1, (s.time - s.dash.start) / s.dash.dur));
          const ease = 1 - Math.pow(1 - prog, 3);
          s.x = Math.max(minX, Math.min(maxX, s.dash.fromX + (s.dash.toX - s.dash.fromX) * ease));
          s.move = Math.sign(s.dash.toX - s.dash.fromX);
          if (s.move !== 0) setFacing(s, s.move);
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
        const prog = Math.min(1, (s.time - s.finaleAt) / (s.finaleDur ?? 4.8));
        const pan = Math.sin((prog * Math.PI) / 2);
        if (stage.number === 12 && s.clear) {
          // Grand tour across all 4 districts on Stage 12!
          s.camera = maxCam * (1 - pan * 0.85);
        } else {
          const end = s.finaleCamera > maxCam / 2 ? 0 : maxCam;
          s.camera = s.finaleCamera + (end - s.finaleCamera) * pan * 0.78;
        }
      }

      updateUI(s);
      if (s.mode === 'finale' && s.time >= s.finaleAt + (s.finaleDur ?? 4.8)) result();
    }

    render(g, state);
  } catch (err) {
    console.error(err);
  } finally {
    requestAnimationFrame(frame);
  }
}

if ($('app-version')) $('app-version').textContent = APP_VERSION;
if ($('footer-version')) $('footer-version').textContent = APP_VERSION;
fit();
requestAnimationFrame(frame);
