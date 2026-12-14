// STREET JAM Ver.4.0 — Music-First Song Timeline, Live Instrument Performance,
// Calibration & Mix Settings, Per-Route Saves, and Test Mode Audition & Chart Lab.

import { areas, stages, roles, laneY } from './world.js';
import { buildSongChart, getSongMeta, TICKS_PER_BEAT, TICKS_PER_BAR } from './songs.js';
import {
  render,
  cameraMetrics,
  visualGroundY,
  propVisualBounds,
  preloadStageArt,
  ORB_LANE_COLORS,
  NOTE_LEAD_SEC,
  getTaikoMetrics
} from './art.js';
import { Music } from './music.js';
import {
  APP_VERSION,
  DEFAULT_SETTINGS,
  isUnlocked,
  evaluatePerformance,
  analyzeUnmetConditions,
  recordRunResult,
  loadProgress,
  saveProgress,
  sanitizeSettings,
  computeCalibrationSuggestion,
  exportSaveBackup,
  importSaveBackup
} from './progress.js';
import {
  createPwaController,
  isPwaStandalone,
  isSmartphonePwa,
  isIOSDevice,
  tryLockLandscape
} from './pwa.js';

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
progress.settings = sanitizeSettings(progress.settings);
const settings = progress.settings;
const records = progress.records;
const allowed = number => testMode || isUnlocked(number, records);
const persist = () => saveProgress(testMode, storage, progress);

music.setMix(settings);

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

const LOOKAHEAD_SEC = 0.115;

let selected = stages[0];
let starting = false;
let previous = performance.now();
let lastUI = '';
let scheduler = null;
let pausedAt = null;
let pausedElapsed = null;
let pausing = false;
let pauseIntent = false;
let manualPause = false;
let guideEnabled = true;
let lastPromptKey = '';
let routeFocusIndex = 0;

// Test Mode (?test=1) live play verification controls
let devPlayMode = 'manual'; // 'manual' | 'auto' | 'backing' | 'mute-player'
let devMetroOn = false;

// Modal states
let calibOpen = false;
let calibResumedPause = false;
let auditionOpen = false;
let pwaGuideOpen = false;
let updateBannerDismissed = false;
let pwa = null;

const BASE_WIDTH = 1200;
const BASE_HEIGHT = 675;
let currentStageScale = 1;
let fitRafId = 0;
let fsNoticeTimer = 0;

const isMobileMode = () => mobile.matches || (navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) <= 1024);

const newState = (mode, stage) => ({
  stage,
  mode,
  isPortrait: false,
  selectedRoute: null,
  songChart: null,
  songBeatSec: stage.beat,
  visualOffsetSec: settings.visualOffsetMs / 1000,
  x: stage.startX,
  py: laneY[0],
  lane: 0,
  gate: null,
  facing: 1,
  lookahead: 48,
  camera: 0,
  move: 0,
  dash: null,
  dashGhosts: [],
  phase: 0,
  time: 0,
  hitAnim: 0,
  hitResult: 'PERFECT',
  hitRole: '',
  restoreAnim: 0,
  turnAnim: 0,
  laneHop: 0,
  displayScore: 0,
  restored: new Set(),
  opened: new Set(),
  live: new Set(),
  parts: {},
  objProgress: {},
  scoredRestores: new Set(),
  scoredLinks: new Set(),
  triggeredEvents: new Set(),
  enteredPhases: new Set(),
  finalizedPhases: new Set(),
  phaseResolvedObj: {},
  phaseStats: {},
  nextEventIdx: 0,
  nextMetroBeat: 0,
  counts: { PERFECT: 0, GOOD: 0, MISS: 0 },
  finalJamCounts: { PERFECT: 0, GOOD: 0, MISS: 0 },
  timingDeltas: [],
  lastDeltaMs: null,
  score: 0,
  lastVisualBeat: -1,
  boost: 0,
  streak: 0,
  maxCombo: 0,
  hints: [],
  roleLevels: music.roleLevels,
  orbFX: [],
  notes: [],
  noteByEventId: new Map(),
  activeTarget: null,
  activePhase: null,
  activeSection: null,
  songPhaseKind: 'INTRO',
  playPhase: 'INTRO',
  linkCue: null,
  clear: false,
  clearBonusAwarded: false,
  usedAutoPlay: false,
  songEnded: false,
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
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function syncCanvasResolution(stageScale = currentStageScale) {
  const dpr = window.devicePixelRatio || 1;
  // Match effective physical pixel density while staying within [1x, 2x] logical resolution for crispness & mobile performance
  const effectiveScale = Math.max(1, Math.min(2, stageScale * dpr));
  const targetW = Math.round(BASE_WIDTH * effectiveScale);
  const targetH = Math.round(BASE_HEIGHT * effectiveScale);
  if (canvasEl.width !== targetW || canvasEl.height !== targetH) {
    canvasEl.width = targetW;
    canvasEl.height = targetH;
  }
}

function clientToStagePoint(clientX, clientY) {
  const rect = $('stage').getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) / rect.width) * BASE_WIDTH,
    y: ((clientY - rect.top) / rect.height) * BASE_HEIGHT
  };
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
  const col = (obj && ROLE_COLORS[obj.role]) || '#ff52a8';
  const b = obj ? propVisualBounds(obj) : { cx: s.x, top: visualGroundY(s.py) - 110, h: 110 };
  const ox = b.cx;
  const oy = b.top + b.h * 0.45;
  const t = s.time;

  if (result === 'MISS') return;

  s.hitAnim = result === 'PERFECT' ? 1 : 0.72;
  s.hitResult = result;
  s.hitRole = obj?.role || '';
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

  const count = firstRestore ? 16 : result === 'PERFECT' ? 9 : 5;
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
  if (s.songPhaseKind === 'FINAL_JAM' && fx.particles.length < 85) {
    const { viewW } = cameraMetrics('play', s.stage.length);
    const count = s.stage.number === 12 ? 4 : 2;
    for (let i = 0; i < count; i++) {
      fx.particles.push({
        x: s.camera + Math.random() * viewW,
        y: 190 + Math.random() * 160,
        vx: (Math.random() - 0.5) * 38,
        vy: -50 - Math.random() * 35,
        g: 26,
        size: 15,
        glyph: i % 2 ? '✦' : '♫',
        color: ORB_LANE_COLORS[i % ORB_LANE_COLORS.length],
        born: t,
        dur: 1.0,
        spin: 2.0
      });
    }
  }
}

// --- Screen & Unified Viewport Scaling (Canonical 1200x675 / 16:9 Across All Devices) ---
const show = mode => {
  for (const id of ['title', 'select', 'route-select', 'results', 'ending']) $(id).hidden = mode !== id;
  const isPlaying = mode === 'play' || mode === 'finale';
  const hasGuideBtn = mode === 'play';
  $('hud').hidden = !isPlaying;
  $('stage').classList.toggle('is-playing', isPlaying);
  $('stage').classList.toggle('is-title', mode === 'title');
  $('stage').classList.toggle('is-test', testMode);
  $('stage').classList.toggle('has-guide', hasGuideBtn);
  $('pause-btn').hidden = mode !== 'play';
  $('guide-toggle').hidden = !hasGuideBtn;
  $('pause').hidden = !manualPause || !isPlaying;
  $('skip-finale').hidden = true;
  $('dev-overlay').hidden = !(testMode && mode === 'play');
  if (!isPlaying) {
    $('wave-dock').hidden = true;
    $('fever-badge').hidden = true;
    $('now-target').hidden = true;
    $('link-cue').hidden = true;
    $('tutorial-cue').hidden = true;
    $('link-notice').hidden = true;
  }
  $('district').textContent = mode === 'title' ? 'NOX LUME CITY' : areas[state.stage.area].name;
  if (isPlaying) {
    $('pwa-update-banner').hidden = true;
  } else {
    if (mode === 'title' || mode === 'select') pwa?.checkForUpdate(false);
    pwa?.notifyIfSafe();
  }
  fit();
};

function fit() {
  const frameEl = $('frame');
  const slotEl = $('stage-slot');
  const stageEl = $('stage');
  const vv = window.visualViewport;
  const standalone = isPwaStandalone();
  const phonePwa = isSmartphonePwa();

  // Keep #frame synced to the exact visible viewport (tracks mobile address bars & browser chrome changes)
  if (vv && vv.width > 0 && vv.height > 0 && (!vv.scale || Math.abs(vv.scale - 1) < 0.02)) {
    frameEl.style.width = `${Math.round(vv.width)}px`;
    frameEl.style.height = `${Math.round(vv.height)}px`;
    frameEl.style.left = `${Math.round(vv.offsetLeft)}px`;
    frameEl.style.top = `${Math.round(vv.offsetTop)}px`;
  } else {
    frameEl.style.width = '';
    frameEl.style.height = '';
    frameEl.style.left = '';
    frameEl.style.top = '';
  }

  // Measure safe-area-adjusted interior slot to guarantee notches & system bars never obscure the game
  const slotRect = slotEl.getBoundingClientRect();
  const availW = Math.max(1, slotRect.width);
  const availH = Math.max(1, slotRect.height);
  const scale = Math.min(availW / BASE_WIDTH, availH / BASE_HEIGHT);

  currentStageScale = scale;
  state.isPortrait = false;
  frameEl.classList.remove('is-portrait');
  frameEl.classList.toggle('is-mobile', isMobileMode());
  frameEl.classList.toggle('is-pwa', standalone);
  frameEl.classList.toggle('is-phone-pwa', phonePwa);
  stageEl.style.setProperty('--scale', scale.toFixed(6));
  syncCanvasResolution(scale);

  // Show subtle non-blocking landscape guidance ONLY in outer bottom letterbox margin when portrait
  const hintEl = $('orientation-hint');
  if (hintEl) {
    const renderedH = BASE_HEIGHT * scale;
    const bottomLetterbox = (availH - renderedH) * 0.5;
    const showPortraitHint = availH > availW * 1.05 && bottomLetterbox >= 42;
    hintEl.textContent = phonePwa
      ? '↻ 端末を横向きにしてください'
      : '↻ 横画面（LANDSCAPE）でのプレイをおすすめします';
    hintEl.hidden = !showPortraitHint;
  }

  const isPlayable = state.mode === 'play' && !manualPause && !calibOpen && !auditionOpen && !pwaGuideOpen;
  $('touch').hidden = true;
  $('wave-dock').hidden = !isPlayable;
  $('footer-help').textContent = isMobileMode()
    ? '流れてくるコマンドが左の枠に重なったら下の5ボタンをタップ'
    : '← ↓ ↑ → ＆ SPACE で街の楽器を演奏　／　⚙ 調整 で判定オフセット設定';

  const shouldPause = active() && (manualPause || calibOpen || auditionOpen || pwaGuideOpen);
  if (shouldPause !== pauseIntent) {
    pauseIntent = shouldPause;
    clearInput();
    syncPause();
  }
}

function scheduleFit() {
  if (fitRafId) return;
  fitRafId = requestAnimationFrame(() => {
    fitRafId = 0;
    fit();
  });
}

function scheduleFitDeferred() {
  clearInput();
  scheduleFit();
  setTimeout(scheduleFit, 90);
  setTimeout(scheduleFit, 280);
}

async function syncPause() {
  if (pausing) return;
  pausing = true;
  try {
    if (pauseIntent && pausedAt === null) {
      pausedAt = clock();
      pausedElapsed = active() ? Math.max(0, pausedAt - state.start) : null;
      if (music.ctx && music.bus && music.ctx.state === 'running' && !calibOpen && !auditionOpen) {
        await music.ctx.suspend();
      }
    }
    if (!pauseIntent && pausedAt !== null) {
      if (music.ctx && music.bus && music.ctx.state === 'suspended') {
        await music.ctx.resume();
      }
      if (active() && pausedElapsed !== null) {
        state.start = clock() - pausedElapsed;
      }
      pausedAt = null;
      pausedElapsed = null;
    }
  } catch {
    if (!pauseIntent && pausedAt !== null) {
      const elapsed = pausedElapsed ?? Math.max(0, pausedAt - state.start);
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
  if (!active()) return;
  manualPause = on;
  $('pause').hidden = !on;
  if (on) {
    const title = state.songChart ? ` ♪ ${state.songChart.title}` : '';
    $('pause-stage').textContent = `STAGE ${stageNo(state.stage.number)} ／ ${state.stage.name}${title}`;
    $('pause-goal').textContent = '目標　' + (state.selectedRoute ? state.selectedRoute.unlockLabel : state.stage.objective);
    $('pause-heading').focus({ preventScroll: true });
  } else {
    focusGameStage();
  }
  fit();
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInput();
    if (state.mode === 'play' && !manualPause) {
      setManualPause(true);
    }
  } else {
    scheduleFitDeferred();
  }
});

window.addEventListener('pagehide', () => {
  clearInput();
  if (state.mode === 'play' && !manualPause) {
    setManualPause(true);
  }
});

window.addEventListener('pageshow', () => {
  scheduleFitDeferred();
  if (isSmartphonePwa()) tryLockLandscape();
});

const viewportResizeObserver = new ResizeObserver(scheduleFit);
viewportResizeObserver.observe($('frame'));
viewportResizeObserver.observe($('stage-slot'));
window.addEventListener('resize', scheduleFit);
window.addEventListener('orientationchange', scheduleFitDeferred);
screen.orientation?.addEventListener?.('change', scheduleFitDeferred);
window.visualViewport?.addEventListener('resize', scheduleFit);
window.visualViewport?.addEventListener('scroll', scheduleFit);
for (const q of [mobile, portrait]) q.addEventListener('change', scheduleFitDeferred);

// Prevent unintended pinch-zoom / gesture zoom on touch devices while preserving button & modal interactions
for (const evt of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(evt, e => e.preventDefault(), { passive: false });
}
document.addEventListener('wheel', e => {
  if (e.ctrlKey) e.preventDefault();
}, { passive: false });

// --- Cross-Browser Fullscreen API & Standalone Web App Controller ---
const fullscreenButtons = [...document.querySelectorAll('[data-fullscreen-toggle]')];

const getFullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const isFullscreenApiSupported = () => {
  const el = document.documentElement;
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true;
  return Boolean(enabled && (el.requestFullscreen || el.webkitRequestFullscreen));
};

function showFullscreenNotice(message, durationMs = 4200) {
  const noticeEl = $('fullscreen-notice');
  if (!noticeEl) return;
  noticeEl.textContent = message;
  noticeEl.hidden = false;
  clearTimeout(fsNoticeTimer);
  fsNoticeTimer = setTimeout(() => {
    noticeEl.hidden = true;
  }, durationMs);
}

function syncFullscreenUI() {
  const activeFs = Boolean(getFullscreenElement());
  $('frame').classList.toggle('is-fullscreen', activeFs);
  const label = activeFs ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  const titleText = activeFs ? '全画面表示を解除' : '全画面表示に切替';
  for (const btn of fullscreenButtons) {
    btn.setAttribute('aria-pressed', String(activeFs));
    btn.title = titleText;
    const labelEl = btn.querySelector('.fs-label');
    if (labelEl) labelEl.textContent = label;
  }
}

async function toggleFullscreen(triggerBtn = null) {
  try {
    if (getFullscreenElement()) {
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
    } else if (isFullscreenApiSupported()) {
      const target = document.documentElement;
      if (target.requestFullscreen) {
        try {
          await target.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await target.requestFullscreen();
        }
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen();
      }
      if (isMobileMode()) tryLockLandscape();
    } else if (isPwaStandalone()) {
      showFullscreenNotice('ホーム画面Webアプリとして全画面表示中です');
    } else if (isIOSDevice()) {
      showFullscreenNotice('iPhoneでは「共有 → ホーム画面に追加」から全画面Webアプリとして起動できます（通常表示でもそのままプレイ可能）', 5200);
    } else {
      showFullscreenNotice('このブラウザーでは全画面表示を利用できません（通常表示のまま問題なくプレイできます）');
    }
  } catch {
    if (isIOSDevice()) {
      showFullscreenNotice('iPhoneでは「共有 → ホーム画面に追加」から全画面表示できます（通常表示でもそのままプレイ可能）', 5200);
    } else {
      showFullscreenNotice('全画面表示に切り替えられませんでした（通常表示のまま問題なくプレイできます）');
    }
  } finally {
    syncFullscreenUI();
    scheduleFitDeferred();
    triggerBtn?.blur?.();
    if (active() && !manualPause && !calibOpen && !auditionOpen) focusGameStage();
  }
}

for (const btn of fullscreenButtons) {
  btn.onclick = () => toggleFullscreen(btn);
}

for (const evt of ['fullscreenchange', 'webkitfullscreenchange']) {
  document.addEventListener(evt, () => {
    syncFullscreenUI();
    scheduleFitDeferred();
  });
}
for (const evt of ['fullscreenerror', 'webkitfullscreenerror']) {
  document.addEventListener(evt, () => {
    syncFullscreenUI();
    showFullscreenNotice('全画面表示に切り替えられませんでした（通常表示のまま問題なくプレイできます）');
  });
}
syncFullscreenUI();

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
$('pause-calib').onclick = () => openCalibModal();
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

// --- Map & Stage Select ---
function openMap(stage = selected) {
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  pausedElapsed = null;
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
  const songMeta = getSongMeta(stage.number);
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
      ? `　RANK ${cur.rank} / ${cur.bestAccuracy ?? 0}%`
      : leg
        ? `　旧評価 ${leg.rank}`
        : '';
    status.textContent =
      'STAGE ' + stageNo(item.number) + '　' + (record?.clear ? 'CLEAR' : unlocked ? 'OPEN' : 'LOCKED') + rankInfo;
    name.textContent = item.name;
  });

  $('stage-meta').textContent =
    `STAGE ${stageNo(stage.number)}　／　${songMeta.genre}　／　${songMeta.bpm} BPM　／　${formatClock(songMeta.durationSec)} (${songMeta.totalBars}小節)`;
  $('stage-name').textContent = stage.name;
  $('stage-song-info').textContent = `♪ ${songMeta.title}　[${songMeta.key}]`;
  $('stage-theme').textContent = stage.theme;
  $('stage-goal').textContent = '目標　' + stage.objective;

  const best = records[stage.number];
  const curBest = best?.current;
  const legBest = best?.legacy;
  if (curBest) {
    const accStr = curBest.bestAccuracy !== null && curBest.bestAccuracy !== undefined ? `　／　精度 ${curBest.bestAccuracy}%` : '';
    const legNote = legBest ? `　（旧記録：${legBest.rank}）` : '';
    $('stage-best').textContent = `Ver.4.0 ベスト ${scoreText(curBest.score)}　／　RANK ${curBest.rank}${accStr}${legNote}`;
  } else if (legBest) {
    $('stage-best').textContent = `Ver.4.0 未記録　／　旧記録(LEGACY) ${scoreText(legBest.score)}・RANK ${legBest.rank}`;
  } else {
    $('stage-best').textContent = 'ベスト —　／　最高ランク —';
  }

  const routesEl = $('stage-routes');
  if (stage.routeChoices?.length) {
    const clearedRoutes = new Set(best?.routesCleared || []);
    const perRoute = best?.routes || {};
    const summary = stage.routeChoices
      .map(rc => {
        const rr = perRoute[rc.id];
        const tag = rr ? `${rr.rank}(${rr.bestAccuracy ?? 0}%)` : clearedRoutes.has(rc.id) ? '✓' : '未';
        return `${rc.name.replace('ルート', '')} ${tag}`;
      })
      .join('　·　');
    routesEl.textContent = 'ルート記録　' + summary;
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
  const rec = records[stage.number];
  const clearedSet = new Set(rec?.routesCleared || []);
  const perRoute = rec?.routes || {};

  stage.routeChoices.forEach((rc, idx) => {
    const chart = buildSongChart(stage, rc.id);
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
    const rr = perRoute[rc.id];
    const done = clearedSet.has(rc.id);
    status.className = 'rc-status' + (done ? '' : ' is-new');
    status.textContent = rr ? `✓ ${rr.rank} / ${rr.bestAccuracy ?? 0}%` : done ? '✓ CLEAR' : '未攻略';
    head.append(title, status);

    const place = document.createElement('div');
    place.className = 'rc-place';
    place.textContent = `${rc.place}　／　${chart.metrics.totalNotes} NOTES`;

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

  const songMeta = getSongMeta(stage.number);
  $('route-stage-meta').textContent = `STAGE ${stageNo(stage.number)} ／ ${stage.name} ／ ♪ ${songMeta.title} (${formatClock(songMeta.durationSec)})`;
  renderRouteCards(stage, routeFocusIndex);
  $('route-confirm').onclick = () => {
    const chosen = stage.routeChoices[routeFocusIndex] || stage.routeChoices[0];
    music.playUI('start');
    launchStagePlay(stage, chosen);
  };
  show('route-select');
  $('route-heading').focus({ preventScroll: true });
}

// --- Start Stage (Ver.4.0 Fixed Song Timeline) ---
async function start(stage, presetRouteId = null) {
  if (starting || !allowed(stage.number)) return;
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
  if (starting || !allowed(stage.number)) return;
  starting = true;
  manualPause = false;
  pauseIntent = false;
  pausedAt = null;
  pausedElapsed = null;
  closeAuditionModal();
  music.clearRoleSoloMute();
  music.setMix(settings);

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

  const songChart = buildSongChart(stage, chosenRoute?.id || null);
  music.syncTempo(songChart.bpm, songChart.genre);

  state = newState('play', stage);
  state.selectedRoute = chosenRoute;
  state.songChart = songChart;
  state.songBeatSec = 60 / songChart.bpm;
  state.visualOffsetSec = settings.visualOffsetMs / 1000;
  state.notes = songChart.notes.map(n => ({ ...n, hit: false, missed: false, deltaMs: null }));
  state.noteByEventId = new Map(state.notes.map(n => [n.eventId, n]));
  state.usedAutoPlay = testMode && devPlayMode === 'auto';

  // Position heroine cleanly beside the very first target of the song
  const firstObj = songChart.phases[0]?.obj || stage.objects[0];
  if (firstObj) {
    state.lane = firstObj.lane === 2 ? 0 : firstObj.lane;
    state.py = laneY[state.lane];
    state.x = standXForObject(stage, firstObj, null);
    state.activeTarget = firstObj;
    const dir = Math.sign(firstObj.x - state.x);
    if (dir !== 0) state.facing = dir;
  }

  state.start = clock() + 0.18;
  lastUI = '';
  lastPromptKey = '';

  $('hud-stage').textContent = chosenRoute
    ? `STAGE ${stageNo(stage.number)} - ${stage.name} (${chosenRoute.name.replace('ルート', '')})`
    : `STAGE ${stageNo(stage.number)} - ${stage.name}`;
  $('hud-song-title').textContent = `♪ ${songChart.title}`;
  $('hud-section').textContent = 'INTRO';

  show('play');
  focusGameStage();
  schedule();
  scheduler = setInterval(schedule, 20);
}

// --- Spatial Logic (100% Preserved Ver.3.1 Anti-Overlap Coordinates) ---
const accessible = (o, s) => o.gate === undefined || s.opened.has(o.gate);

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
  const startSec = s.time;
  const dur = Math.min(0.45, Math.max(0.16, 0.14 + dist * 0.00032));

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

  s.dash = { fromX: s.x, toX: targetX, start: startSec, dur, onArrive };
  music.playDash(dir);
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

// Resolve a phase's actual accessible object (NEVER enters a locked gate; seamlessly uses altObj!)
function resolvePhaseObject(s, phase) {
  if (!phase) return null;
  if (s.phaseResolvedObj[phase.id]) return s.phaseResolvedObj[phase.id];
  const primary = phase.obj || (phase.toObjId ? s.stage.byId[phase.toObjId] : null);
  const alt = phase.altObj || (phase.altObjId ? s.stage.byId[phase.altObjId] : null);

  let chosen = primary;
  const lockedByPhase = phase.gateRequired && !s.opened.has(phase.gateRequired);
  const lockedByObj = primary && !accessible(primary, s);
  if ((lockedByPhase || lockedByObj) && alt && accessible(alt, s)) {
    chosen = alt;
  } else if (lockedByObj) {
    chosen = s.stage.objects.find(o => accessible(o, s) && !s.restored.has(o.id)) || s.stage.objects.find(o => accessible(o, s)) || primary;
  }
  if (chosen) s.phaseResolvedObj[phase.id] = chosen;
  return chosen;
}

// --- Ver.4.0 Unified Event Lookahead Sequencer (Zero Double-Triggering!) ---
function schedule() {
  if (state.mode !== 'play' || pausedAt !== null || !state.songChart) return;
  const now = clock();
  const s = state;
  const chart = s.songChart;
  const events = chart.events;

  // Optional Test Mode Metronome locked strictly to the exact song clock
  if (testMode && devMetroOn) {
    const beatSec = s.songBeatSec;
    while (s.nextMetroBeat * beatSec <= chart.durationSec && s.start + s.nextMetroBeat * beatSec <= now + LOOKAHEAD_SEC) {
      const b = s.nextMetroBeat++;
      const when = s.start + b * beatSec;
      if (when >= now - 0.03) {
        music.playMetronomeTick(Math.max(now, when), b % 4 === 0);
      }
    }
  }

  while (s.nextEventIdx < events.length) {
    const ev = events[s.nextEventIdx];
    const when = s.start + ev.timeSec;
    if (when > now + LOOKAHEAD_SEC) break;
    s.nextEventIdx++;

    if (s.triggeredEvents.has(ev.id)) continue;
    if (when < now - 0.04) continue;

    if (ev.owner === 'foundation') {
      s.triggeredEvents.add(ev.id);
      music.playEvent(ev, Math.max(now, when), 'bgm', 1.0, chart.genre);
    } else if (ev.owner === 'part') {
      const hasPart = !!s.parts[ev.role];
      if (hasPart) {
        s.triggeredEvents.add(ev.id);
        music.playEvent(ev, Math.max(now, when), 'bgm', 1.0, chart.genre);
      }
    } else if (ev.owner === 'player') {
      // In normal manual play, player events are NEVER auto-played — hitLane() plays them live!
      if (testMode && devPlayMode === 'auto') {
        s.usedAutoPlay = true;
        autoHitNote(s, ev, Math.max(now, when));
      }
      // In 'backing' or 'mute-player' modes, leave player notes silent so drop-out is directly audible!
    }
  }
}

function autoHitNote(s, ev, when) {
  const note = s.noteByEventId.get(ev.id);
  if (!note || note.hit || note.missed) return;
  if (s.triggeredEvents.has(ev.id)) return;
  s.triggeredEvents.add(ev.id);

  note.hit = true;
  note.deltaMs = 0;
  s.lastDeltaMs = 0;
  s.timingDeltas.push(0);
  s.counts.PERFECT++;
  if (note.isFinalJam) s.finalJamCounts.PERFECT++;
  s.streak++;
  if (s.streak > s.maxCombo) s.maxCombo = s.streak;

  const phase = s.songChart.phases.find(p => p.id === note.phaseId);
  const resolvedObj = resolvePhaseObject(s, phase) || note.obj;

  if (note.phaseId) {
    const ps = s.phaseStats[note.phaseId] || (s.phaseStats[note.phaseId] = { hits: 0, total: phase?.noteIds?.length || 1 });
    ps.hits++;
    if (resolvedObj && !s.restored.has(resolvedObj.id)) {
      s.objProgress[resolvedObj.id] = Math.min(0.95, ps.hits / Math.max(1, ps.total));
    }
  }

  const feverMult = s.streak >= 5 ? 1.5 : 1;
  s.score += Math.round((150 + Math.min(10, s.streak - 1) * 15) * feverMult);

  music.playEvent(ev, when, 'player', 1.06, s.songChart.genre);
  flashOrbPress(note.lane);
  const { hitX } = getTaikoMetrics(s.isPortrait);
  s.feedback = {
    text: 'PERFECT',
    until: s.time + 0.44,
    timing: null,
    detail: 'AUTO',
    x: hitX
  };
  spawnHitFX(s, resolvedObj, 'PERFECT', false, note.lane);
}

// --- Fixed Song Timeline Phase Evaluation & Restoration ---
function checkAndOpenLinks(s, nowSec) {
  const { stage } = s;
  const newlyOpened = [];
  for (const link of stage.links) {
    if (s.opened.has(link.id)) continue;
    const allPairRestored = link.pair.every(id => s.restored.has(id));
    if (allPairRestored) {
      s.opened.add(link.id);
      s.live.add(link.id);
      newlyOpened.push(link);
      if (!s.scoredLinks.has(link.id)) {
        s.scoredLinks.add(link.id);
        s.score += 400;
      }
      if (stage.number === 1 && s.tutorialStage < 3) s.tutorialStage = 3;
      spawnLinkFX(s, link);
      music.playLinkOpen(music.currentRoot, music.currentChord);
    }
  }
  if (newlyOpened.length) {
    const names = newlyOpened.map(l => l.name).join('・');
    s.linkCue = {
      text: `✦ MUSIC LINK！${names} 開放`,
      until: nowSec + 2.8
    };
  }
  refreshHints(s);
}

function finalizePlayPhase(s, phase) {
  if (s.finalizedPhases.has(phase.id)) return;
  s.finalizedPhases.add(phase.id);

  const resolvedObj = resolvePhaseObject(s, phase);
  if (!resolvedObj) return;

  const total = phase.noteIds?.length || 0;
  const ps = s.phaseStats[phase.id] || { hits: 0, total };
  const hitRate = total > 0 ? ps.hits / total : 1;
  const threshold = phase.threshold ?? 0.5;

  if (hitRate >= threshold) {
    const firstRestore = !s.restored.has(resolvedObj.id);
    s.restored.add(resolvedObj.id);
    s.parts[resolvedObj.role] = resolvedObj;
    s.objProgress[resolvedObj.id] = 1;

    if (firstRestore && !s.scoredRestores.has(resolvedObj.id)) {
      s.scoredRestores.add(resolvedObj.id);
      s.score += 300 + (hitRate >= 0.9 ? 120 : 0);
      if (s.stage.number === 1 && s.tutorialStage < 2) s.tutorialStage = 2;
    }

    spawnHitFX(s, resolvedObj, 'PERFECT', firstRestore, 2);
    music.playRestoreFlourish(music.currentRoot, music.currentChord);

    const { hitX } = getTaikoMetrics(s.isPortrait);
    s.feedback = {
      text: 'PERFECT',
      until: s.time + 0.68,
      timing: null,
      detail: `${resolvedObj.label} 復活！`,
      x: hitX
    };
    checkAndOpenLinks(s, s.time);
  } else {
    // Phrase hit rate below threshold -> keep partial color, report clearly without stopping the song!
    const pct = Math.round(hitRate * 100);
    const reqPct = Math.round(threshold * 100);
    s.linkCue = {
      text: `「${resolvedObj.label}」未復活（ヒット率 ${pct}% ／ 必要 ${reqPct}%）`,
      until: s.time + 2.6
    };
  }
}

function updateSongTimeline(s) {
  const chart = s.songChart;
  if (!chart || s.songEnded) return;

  // 1. Update active musical section (INTRO / GROOVE / CHORUS / BREAKDOWN / FINAL JAM / OUTRO)
  const sec = chart.sections.find(sc => s.time >= sc.startSec && s.time < sc.endSec) || chart.sections[chart.sections.length - 1];
  s.activeSection = sec;

  // 2. Finalize any PLAY phases whose endSec has passed (phrase-completion restoration!)
  for (const ph of chart.phases) {
    if (ph.kind === 'PLAY' && s.time >= ph.endSec && !s.finalizedPhases.has(ph.id)) {
      finalizePlayPhase(s, ph);
    }
  }

  // 3. Enter current phase cleanly
  const phase = chart.phases.find(ph => s.time >= ph.startSec && s.time < ph.endSec) || chart.phases[chart.phases.length - 1];
  s.activePhase = phase;
  s.songPhaseKind = phase?.kind || 'OUTRO';
  s.playPhase = phase?.kind || 'OUTRO';

  if (phase && !s.enteredPhases.has(phase.id)) {
    s.enteredPhases.add(phase.id);
    const resolvedObj = resolvePhaseObject(s, phase);
    if (phase.kind === 'MOVE') {
      if (resolvedObj) {
        s.activeTarget = resolvedObj;
        startAutoDashTo(s, resolvedObj);
      }
    } else if (phase.kind === 'PLAY' || phase.kind === 'FINAL_JAM') {
      if (resolvedObj) {
        s.activeTarget = resolvedObj;
        const dist = Math.abs(standXForObject(s.stage, resolvedObj, resolvedObj.lane === 2 ? s.gate : null) - s.x);
        if (dist > 24 || resolvedObj.lane !== s.lane) {
          startAutoDashTo(s, resolvedObj);
        }
      }
      if (phase.kind === 'FINAL_JAM') {
        s.linkCue = {
          text: s.stage.number === 12
            ? '✦ FINAL JAM — 全4地区の音がひとつになる！ ✦'
            : '✦ FINAL JAM — 復活パート合流クライマックス！ ✦',
          until: s.time + 3.0
        };
      }
    } else if (phase.kind === 'OUTRO') {
      s.linkCue = {
        text: '✦ OUTRO — 演奏フィニッシュ！',
        until: s.time + 2.4
      };
    }
  }

  // 4. Mark any unhit notes past +goodWin as MISS (using exact judgeTime!)
  const judgeTime = s.time - (settings.judgeOffsetMs / 1000) - music.getOutputLatency();
  const goodWin = Math.max(0.165, Math.min(0.215, s.songBeatSec * 0.40));
  const { hitX } = getTaikoMetrics(s.isPortrait);
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (judgeTime - n.time > goodWin) {
      n.missed = true;
      s.counts.MISS++;
      if (n.isFinalJam) s.finalJamCounts.MISS++;
      s.streak = 0;
      s.feedback = { text: 'MISS', until: s.time + 0.42, timing: null, detail: '', x: hitX };
      if (!testMode || devPlayMode === 'manual') {
        music.playMissTick();
      }
    }
  }

  // 5. End song cleanly at exact durationSec (never early-cutoff, never endless loop!)
  if (s.time >= chart.durationSec) {
    s.songEnded = true;
    // Evaluate clear condition strictly from stage.goals (independent of rhythm rank!)
    s.clear = s.stage.goals.some(goal =>
      goal.hits.every(id => s.restored.has(id)) &&
      goal.opened.every(id => s.opened.has(id)) &&
      Object.keys(s.parts).length >= goal.minRoles &&
      s.restored.size >= goal.minRestored
    );
    if (s.clear && !s.clearBonusAwarded) {
      s.clearBonusAwarded = true;
      s.score += 500;
    }
    result();
  }
}

function refreshHints(s) {
  s.hints = s.stage.links.flatMap(link => {
    if (s.opened.has(link.id)) return [];
    const objs = link.pair.map(id => s.stage.byId[id]);
    const from = objs.find(o => s.restored.has(o.id));
    if (!from) return [];
    return objs.filter(o => !s.restored.has(o.id) && accessible(o, s)).map(to => ({ from, to, link }));
  });
}

// --- Live Instant Player Instrument Hit Handler ---
function hitLane(lane) {
  const s = state;
  if (s.mode !== 'play' || pausedAt !== null || !s.songChart) return;
  if (testMode && devPlayMode === 'auto') {
    flashOrbPress(lane);
    return;
  }

  const now = clock();
  const rawElapsed = now - s.start;
  const judgeTime = rawElapsed - (settings.judgeOffsetMs / 1000) - music.getOutputLatency();
  const perfectWin = Math.max(0.085, Math.min(0.115, s.songBeatSec * 0.22));
  const goodWin = Math.max(0.165, Math.min(0.215, s.songBeatSec * 0.40));
  const nearMissWin = goodWin * 1.45;
  const { hitX } = getTaikoMetrics(s.isPortrait);

  let best = null;
  let bestAbs = Infinity;
  let bestSigned = 0;
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    if (n.lane !== lane) continue;
    const signed = judgeTime - n.time; // negative = EARLY, positive = LATE
    const absDt = Math.abs(signed);
    if (absDt <= nearMissWin && absDt < bestAbs) {
      bestAbs = absDt;
      bestSigned = signed;
      best = n;
    }
  }

  if (!best) {
    flashOrbPress(lane);
    return;
  }

  flashOrbPress(best.lane);
  const deltaMs = Math.round(bestSigned * 1000);
  best.deltaMs = deltaMs;
  s.lastDeltaMs = deltaMs;

  if (bestAbs > goodWin) {
    best.missed = true;
    s.counts.MISS++;
    if (best.isFinalJam) s.finalJamCounts.MISS++;
    s.streak = 0;
    s.feedback = {
      text: 'MISS',
      until: Math.max(rawElapsed, 0) + 0.44,
      timing: bestSigned < 0 ? 'EARLY' : 'LATE',
      detail: '',
      x: hitX
    };
    music.playMissTick();
    return;
  }

  best.hit = true;
  s.timingDeltas.push(deltaMs);
  const hitResult = bestAbs <= perfectWin ? 'PERFECT' : 'GOOD';
  s.counts[hitResult]++;
  if (best.isFinalJam) s.finalJamCounts[hitResult]++;
  s.streak++;
  if (s.streak > s.maxCombo) s.maxCombo = s.streak;
  if (s.stage.number === 1 && s.tutorialStage < 1) s.tutorialStage = 1;

  // Play the EXACT instrument event from songs.js on playerBus (NO generic chime!)
  const mutePlayer = testMode && (devPlayMode === 'backing' || devPlayMode === 'mute-player');
  if (!s.triggeredEvents.has(best.eventId)) {
    s.triggeredEvents.add(best.eventId);
    if (!mutePlayer) {
      const velScale = hitResult === 'PERFECT' ? 1.08 : 0.90;
      music.playEvent(best.ev, now + 0.002, 'player', velScale, s.songChart.genre);
    }
  }

  const phase = s.songChart.phases.find(p => p.id === best.phaseId);
  const resolvedObj = resolvePhaseObject(s, phase) || best.obj;
  if (best.phaseId) {
    const ps = s.phaseStats[best.phaseId] || (s.phaseStats[best.phaseId] = { hits: 0, total: phase?.noteIds?.length || 1 });
    ps.hits++;
    if (resolvedObj && !s.restored.has(resolvedObj.id)) {
      s.objProgress[resolvedObj.id] = Math.min(0.95, ps.hits / Math.max(1, ps.total));
    }
  }

  const feverMult = s.streak >= 5 ? 1.5 : 1;
  const basePts = hitResult === 'PERFECT' ? 150 : 90;
  const comboPts = Math.min(10, s.streak - 1) * 15;
  s.score += Math.round((basePts + comboPts) * feverMult);

  const timingLabel = hitResult === 'GOOD' ? (bestSigned < 0 ? 'EARLY' : 'LATE') : null;
  s.feedback = {
    text: hitResult,
    until: Math.max(rawElapsed, 0) + 0.48,
    timing: timingLabel,
    detail: best.isFinalJam ? 'FINAL JAM!' : '',
    x: hitX
  };

  spawnHitFX(s, resolvedObj, hitResult, false, best.lane);
}

// --- Keyboard & Multi-Touch Input (Strictly ← ↓ SPACE ↑ →) ---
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
const keyCodeFallback = { 37: 'ArrowLeft', 40: 'ArrowDown', 32: 'Space', 38: 'ArrowUp', 39: 'ArrowRight' };
const resolveKeyCode = e => (laneKeys[e.code] !== undefined ? e.code : keyFallback[e.key] || keyCodeFallback[e.keyCode] || '');

function focusGameStage() {
  try { window.focus(); } catch {}
  $('stage').tabIndex = -1;
  $('stage').focus({ preventScroll: true });
}

const orbButtons = [0, 1, 2, 3, 4].map(i => $('orb-' + i));
const orbRings = [0, 1, 2, 3, 4].map(i => $('ring-' + i));

function flashOrbPress(lane) {
  const btn = orbButtons[lane];
  if (!btn) return;
  btn.classList.add('is-pressed');
  setTimeout(() => btn.classList.remove('is-pressed'), 100);
}

window.addEventListener('keydown', e => {
  if (pwaGuideOpen) {
    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      closePwaGuideModal();
    }
    return;
  }
  // Calibration modal tap support (SPACE records tap while metronome running, ESC closes)
  if (calibOpen) {
    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      closeCalibModal();
      return;
    }
    if ((e.code === 'Space' || e.key === ' ') && !e.repeat && calibMetroTimer) {
      e.preventDefault();
      recordCalibTap();
      return;
    }
    return;
  }
  if (auditionOpen) {
    if (e.code === 'Escape' || e.key === 'Escape') {
      e.preventDefault();
      closeAuditionModal();
    }
    return;
  }

  // Route selection keyboard navigation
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

  if ((e.code === 'Escape' || e.code === 'KeyP' || e.key === 'Escape') && !e.repeat && state.mode === 'play') {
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
    if (pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, button.dataset.lane);
    hitLane(Number(button.dataset.lane));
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

// --- Results & Ending (Ver.4.0 Separated Accuracy / Hit Rate / Per-Route Saves) ---
function result() {
  const s = state;
  const { stage, songChart } = s;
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
  const perf = evaluatePerformance({
    counts: s.counts,
    maxCombo: s.maxCombo,
    clear: s.clear,
    unmetSummary,
    finalJamCounts: s.finalJamCounts
  });
  const { rank, rhythmRank, accuracy, hitRate, finalJamAccuracy, maxCombo, nextGoal } = perf;

  // NEVER save to localStorage if Auto-Play was used OR in ?test=1 mode!
  let saved = { record: records[stage.number], isNewBest: false };
  if (!testMode && !s.usedAutoPlay) {
    saved = recordRunResult(records[stage.number], {
      score: s.score,
      rank,
      accuracy,
      hitRate,
      maxCombo,
      clear: s.clear,
      routeId: s.selectedRoute?.id ?? 'linear',
      usedAutoPlay: s.usedAutoPlay
    });
    records[stage.number] = saved.record;
    persist();
  }
  const routesCleared = new Set(records[stage.number]?.routesCleared || []);

  $('result-stage').textContent = `STAGE ${stageNo(stage.number)} ／ ${stage.name} ／ ♪ ${songChart?.title || ''}`;
  $('result-status').textContent = s.clear
    ? (s.usedAutoPlay ? 'STAGE CLEAR (AUTO-PLAY)' : 'STAGE CLEAR ✦')
    : 'FAILED — TRY AGAIN';
  const rankEl = $('result-rank');
  rankEl.textContent = rank;
  rankEl.className = 'rank-stamp rank-' + rank;
  $('total').textContent = scoreText(s.score);
  $('result-new-best').hidden = !(s.clear && saved.isNewBest && !s.usedAutoPlay);
  $('result-route-line').textContent = s.selectedRoute
    ? `選択ルート：${s.selectedRoute.name}（演奏ランク ${rhythmRank}）`
    : `${songChart?.genre || stage.music.genre}（演奏ランク ${rhythmRank}）`;

  let timingTrend = '';
  if (s.timingDeltas.length >= 3) {
    const avgMs = Math.round(s.timingDeltas.reduce((a, b) => a + b, 0) / s.timingDeltas.length);
    if (avgMs <= -20) timingTrend = `タイミング傾向：やや早め (${avgMs}ms) — ⚙ 調整 で − 補正がおすすめ`;
    else if (avgMs >= 20) timingTrend = `タイミング傾向：やや遅め (+${avgMs}ms) — ⚙ 調整 で ＋ 補正がおすすめ`;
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
  addRow(`演奏精度 (Accuracy)　${accuracy}%`);
  addRow(`ヒット率 (Hit Rate)　${hitRate}%`);
  addRow(`最大コンボ　${maxCombo}`);
  addRow(finalJamAccuracy !== null ? `FINAL JAM 精度　${finalJamAccuracy}%` : `総ノーツ　${perf.totalNotes}`);
  addRow(`PERFECT ${c.PERFECT} ／ GOOD ${c.GOOD} ／ MISS ${c.MISS}`, true);
  addRow(`復活対象　${s.restored.size} / ${stage.objects.length}`);
  addRow(`リンク成立　${s.opened.size} / ${stage.links.length}`);
  if (timingTrend) addRow(timingTrend, true);
  if (s.usedAutoPlay) addRow('※ 自動演奏を使用したため、通常記録には保存されません', true);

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

// --- Live EQ Track Strip & Ver.4.0 HUD ---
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
  if (s.songPhaseKind === 'FINAL_JAM') return '✦ FINAL JAM — 街の音がひとつになるクライマックス！';
  if (s.songPhaseKind === 'OUTRO') return '✦ OUTRO — フィニッシュ！';

  const steps = s.selectedRoute?.flowSteps || stage.flowSteps;
  if (steps?.length) {
    return steps.map(st => {
      if (st.obj) {
        const done = s.restored.has(st.obj);
        if (done) return `${st.label} ✓`;
        if (s.activeTarget?.id === st.obj) return `▶ ${st.label}`;
        return st.label;
      }
      if (st.link) return s.opened.has(st.link) ? `${st.label} ✓` : st.label;
      if (st.minRestored) return `復活 ${s.restored.size}/${st.minRestored}`;
      return st.label;
    }).join(' → ');
  }
  return stage.objective;
}

const targetDots = [...$('now-target-dots').querySelectorAll('i')];

function updateUI(s) {
  const { stage, songChart } = s;
  const dur = songChart?.durationSec || stage.seconds;
  const remainSec = Math.max(0, Math.ceil(dur - s.time));
  const progPct = Math.min(100, Math.max(0, (s.time / dur) * 100));
  const count = s.restored.size;
  const link = buildProgressionRibbon(s);
  const cueVisible = s.linkCue && s.time < s.linkCue.until;
  const secName = s.activeSection?.name || 'INTRO';
  const shownScore = Math.round(s.displayScore);

  const value = [remainSec, shownScore, count, link, secName, cueVisible ? s.linkCue.text : ''].join('|');
  if (lastUI !== value) {
    lastUI = value;
    $('time').textContent = formatClock(remainSec);
    $('time').parentElement.classList.toggle('is-low', remainSec <= 15);
    $('song-progress-fill').style.width = `${progPct.toFixed(1)}%`;
    $('hud-section').textContent = secName;
    $('score').textContent = String(shownScore).padStart(7, '0');
    $('color').textContent = count + '/' + stage.objects.length;
    $('color-fill').style.width = `${Math.round((count / stage.objects.length) * 100)}%`;
    $('link').textContent = link;
    $('link-notice').hidden = true;
    const cueEl = $('link-cue');
    cueEl.hidden = !cueVisible;
    if (cueVisible) cueEl.textContent = s.linkCue.text;
  }

  const pulse = Math.pow(1 - Math.min(s.phase, 1 - s.phase) * 2, 2);
  for (const role of roles) {
    const part = s.parts[role];
    const isPlayingRole = s.activeTarget?.role === role && (s.songPhaseKind === 'PLAY' || s.songPhaseKind === 'FINAL_JAM');
    const { slot, labelSpan, bars } = chips[role];
    slot.className = 'track-slot' + (part ? ' playing' : isPlayingRole ? ' queued' : '');
    slot.title = part?.label ?? '';
    const suffix = part?.variant ? ' B' : part && stage.objects.some(o => o.role === role && o.variant) ? ' A' : '';
    labelSpan.textContent = role + suffix;

    const lvl = part ? Math.max(0.28, (music.roleLevels[role] ?? 0) * 0.8 + pulse * 0.45) : isPlayingRole ? (music.roleLevels[role] ?? 0) : 0;
    for (let i = 0; i < bars.length; i++) {
      const h = (part || isPlayingRole) ? Math.max(3, Math.round((0.35 + 0.65 * Math.abs(Math.sin(s.time * 9 + i * 1.4))) * lvl * 12)) : 3;
      bars[i].style.height = h + 'px';
    }
  }

  updateActionPrompt(s);
  if (testMode && s.mode === 'play') updateDevTelemetry(s);
}

function updateActionPrompt(s) {
  const dock = $('wave-dock');
  const feverEl = $('fever-badge');
  const nowTargetEl = $('now-target');
  const tutEl = $('tutorial-cue');
  const isPlaying = s.mode === 'play';
  const isFinalJam = s.songPhaseKind === 'FINAL_JAM';
  const isFever = (s.streak >= 5 || isFinalJam) && isPlaying;
  dock.classList.toggle('is-fever', isFever);
  feverEl.hidden = !isFever;
  if (isFever) feverEl.textContent = isFinalJam ? '✦ FINAL JAM LIVE ✦' : '✦ FEVER ×1.5 ✦';

  const activeObj = s.activeTarget;
  const phase = s.activePhase;
  nowTargetEl.hidden = !isPlaying || !activeObj;
  if (activeObj && isPlaying && phase) {
    const total = phase.noteIds?.length || 0;
    const ps = s.phaseStats[phase.id] || { hits: 0, total };
    const isRestored = s.restored.has(activeObj.id);
    const pct = total > 0 ? Math.round((ps.hits / total) * 100) : 0;
    const reqPct = Math.round((phase.threshold ?? 0.5) * 100);
    const key = `${activeObj.id}|${phase.id}|${ps.hits}|${total}|${isRestored ? 1 : 0}|${s.tutorialStage}|${guideEnabled ? 1 : 0}`;
    if (lastPromptKey !== key) {
      lastPromptKey = key;
      const roleEl = $('now-target-role');
      roleEl.textContent = activeObj.role;
      roleEl.style.setProperty('--role-accent', ROLE_COLORS[activeObj.role] || '#48f3ff');
      $('now-target-name').textContent = activeObj.label;

      if (phase.kind === 'INTRO') {
        $('now-target-progress').textContent = 'INTRO';
        $('now-target-remain').textContent = 'まもなく演奏開始';
      } else if (phase.kind === 'MOVE') {
        $('now-target-progress').textContent = '移動中';
        $('now-target-remain').textContent = '次の楽器へダッシュ';
      } else if (phase.kind === 'FINAL_JAM') {
        $('now-target-progress').textContent = 'FINAL JAM';
        $('now-target-remain').textContent = `${ps.hits}/${total} HIT`;
      } else if (phase.kind === 'OUTRO') {
        $('now-target-progress').textContent = 'OUTRO';
        $('now-target-remain').textContent = '演奏フィニッシュ';
      } else if (isRestored) {
        $('now-target-progress').textContent = '復活済み ✓';
        $('now-target-remain').textContent = `${ps.hits}/${total} HIT`;
      } else {
        $('now-target-progress').textContent = `フレーズ ${ps.hits}/${total} (${pct}%)`;
        $('now-target-remain').textContent = pct >= reqPct ? '復活条件クリア ✓' : `復活 ${reqPct}%以上`;
      }

      const litDots = isRestored ? 5 : total > 0 ? Math.min(5, Math.floor((ps.hits / total) * 5)) : 0;
      for (let i = 0; i < targetDots.length; i++) {
        targetDots[i].hidden = false;
        targetDots[i].classList.toggle('is-lit', i < litDots);
      }
    }

    const linkCueActive = s.linkCue && s.time < s.linkCue.until;
    if (s.stage.number === 1 && guideEnabled && s.time < 28 && !linkCueActive) {
      let msg = '';
      if (phase.kind === 'INTRO') msg = 'ビートを聴いて準備しよう！まもなくコマンドが流れてきます';
      else if (s.tutorialStage === 0) msg = '左の判定枠に重なったら押そう！押した瞬間に楽器が鳴ります';
      else if (s.tutorialStage === 1) msg = 'ナイス演奏！フレーズ終了時にヒット率50%以上で色彩復活！';
      else if (s.tutorialStage === 2) msg = '✦ 復活成功！復活した楽器はバンドとして鳴り続けます';
      tutEl.hidden = !msg;
      if (msg) tutEl.textContent = msg;
    } else {
      tutEl.hidden = true;
    }
  } else {
    tutEl.hidden = true;
  }

  s.prompt = guideEnabled && isPlaying && activeObj
    ? {
        visible: true,
        world: {
          targetObj: activeObj,
          x: activeObj.x,
          y: laneY[activeObj.lane],
          kind: phase?.kind === 'MOVE' ? 'move' : 'hit',
          accent: ROLE_COLORS[activeObj.role] || '#dcff54'
        }
      }
    : { visible: false };

  const visualTime = s.time + (s.visualOffsetSec || 0);
  const sweetWin = Math.max(0.095, Math.min(0.125, s.songBeatSec * 0.24));
  let nextNote = null;
  for (const n of s.notes) {
    if (n.hit || n.missed) continue;
    const dt = n.time - visualTime;
    if (dt <= NOTE_LEAD_SEC && dt >= -0.22 && (!nextNote || dt < nextNote.dt)) {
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

function updateDevTelemetry(s) {
  const chart = s.songChart;
  if (!chart) return;
  const barFloat = s.time / chart.barSec;
  const bar = Math.min(chart.totalBars, Math.floor(barFloat) + 1);
  const beatInBar = Math.floor((barFloat % 1) * 4) + 1;
  const secName = s.activeSection?.name || 'INTRO';
  const latMs = Math.round(music.getOutputLatency() * 1000);
  const deltaStr = s.lastDeltaMs !== null ? `${s.lastDeltaMs >= 0 ? '+' : ''}${s.lastDeltaMs}ms` : '--';
  const nextUn = s.notes.find(n => !n.hit && !n.missed);
  const nextStr = nextUn ? `${(nextUn.time - s.time).toFixed(2)}s` : 'END';
  $('dev-telemetry').textContent =
    `BAR ${String(bar).padStart(2, '0')}:${beatInBar}/${chart.totalBars} | ${secName} | ${s.time.toFixed(2)}s | NEXT ${nextStr} | Δ ${deltaStr} | LAT ${latMs}ms | EV ${s.triggeredEvents.size}`;
}

// --- Timing Calibration & Audio Mix Modal ---
let calibMetroTimer = null;
let calibStartTime = 0;
let calibNextBeat = 0;
let calibBeatSec = 0.5; // 120 BPM
let calibDeltas = [];
let calibSuggestedMs = null;

function syncCalibUI() {
  const j = settings.judgeOffsetMs;
  const v = settings.visualOffsetMs;
  $('calib-judge-val').textContent = `${j >= 0 ? '+' : ''}${j} ms`;
  $('calib-judge-range').value = String(j);
  $('calib-visual-val').textContent = `${v >= 0 ? '+' : ''}${v} ms`;
  $('calib-visual-range').value = String(v);

  $('vol-master').value = String(Math.round(settings.masterVol * 100));
  $('vol-master-val').textContent = `${Math.round(settings.masterVol * 100)}%`;
  $('vol-bgm').value = String(Math.round(settings.bgmVol * 100));
  $('vol-bgm-val').textContent = `${Math.round(settings.bgmVol * 100)}%`;
  $('vol-player').value = String(Math.round(settings.playerVol * 100));
  $('vol-player-val').textContent = `${Math.round(settings.playerVol * 100)}%`;
  $('vol-sfx').value = String(Math.round(settings.sfxVol * 100));
  $('vol-sfx-val').textContent = `${Math.round(settings.sfxVol * 100)}%`;

  $('calib-latency-info').textContent = `オーディオ出力レイテンシ自動補正: ${Math.round(music.getOutputLatency() * 1000)} ms`;
  state.visualOffsetSec = settings.visualOffsetMs / 1000;
  music.setMix(settings);
}

function stopCalibMetro() {
  if (calibMetroTimer) {
    clearInterval(calibMetroTimer);
    calibMetroTimer = null;
  }
  $('calib-tap-toggle').textContent = 'メトロノーム計測 開始';
  $('calib-tap-pad').disabled = true;
}

async function toggleCalibMetro() {
  if (calibMetroTimer) {
    stopCalibMetro();
    return;
  }
  await music.ensureUIReady(progress.muted);
  if (music.ctx?.state === 'suspended') await music.ctx.resume();
  calibDeltas = [];
  calibSuggestedMs = null;
  $('calib-apply-suggest').hidden = true;
  calibStartTime = clock() + 0.12;
  calibNextBeat = 0;
  $('calib-tap-toggle').textContent = 'メトロノーム 停止';
  $('calib-tap-pad').disabled = false;
  $('calib-tap-status').textContent = '120 BPM クリック再生中… ビートに合わせて8〜16回タップ（またはSPACE）してください';

  calibMetroTimer = setInterval(() => {
    const now = clock();
    while (calibStartTime + calibNextBeat * calibBeatSec <= now + 0.12) {
      const b = calibNextBeat++;
      music.playMetronomeTick(calibStartTime + b * calibBeatSec, b % 4 === 0);
    }
  }, 25);
}

function recordCalibTap() {
  if (!calibMetroTimer) return;
  const now = clock() - music.getOutputLatency();
  const elapsed = now - calibStartTime;
  const nearestBeat = Math.round(elapsed / calibBeatSec);
  const deltaMs = Math.round((elapsed - nearestBeat * calibBeatSec) * 1000);
  if (Math.abs(deltaMs) > 220) return;

  calibDeltas.push(deltaMs);
  if (calibDeltas.length > 24) calibDeltas.shift();
  const res = computeCalibrationSuggestion(calibDeltas);
  if (!res) {
    $('calib-tap-status').textContent = `計測 ${calibDeltas.length}回… あと ${Math.max(1, 3 - calibDeltas.length)} 回以上タップしてください`;
    $('calib-apply-suggest').hidden = true;
    return;
  }
  calibSuggestedMs = res.suggestedJudgeOffsetMs;
  const trendText = res.trend === 'EARLY' ? '早め (EARLY)' : res.trend === 'LATE' ? '遅め (LATE)' : 'ほぼジャスト';
  $('calib-tap-status').textContent =
    `計測 ${res.sampleCount}回 ／ 中央値 ${res.medianMs >= 0 ? '+' : ''}${res.medianMs}ms（${trendText}） → 推奨判定オフセット ${res.suggestedJudgeOffsetMs >= 0 ? '+' : ''}${res.suggestedJudgeOffsetMs}ms`;
  $('calib-apply-suggest').hidden = res.sampleCount < 4;
}

async function openCalibModal() {
  await music.ensureUIReady(progress.muted);
  calibOpen = true;
  calibResumedPause = manualPause;
  if (state.mode === 'play' && !manualPause) {
    manualPause = true;
  }
  $('calib-modal').hidden = false;
  syncCalibUI();
  fit();
}

function closeCalibModal() {
  stopCalibMetro();
  calibOpen = false;
  $('calib-modal').hidden = true;
  if (state.mode === 'play' && !calibResumedPause) {
    manualPause = false;
    $('pause').hidden = true;
  }
  persist();
  fit();
  if (active() && !manualPause) focusGameStage();
}

$('calib-btn').onclick = () => openCalibModal();
$('calib-close').onclick = () => closeCalibModal();
$('calib-tap-toggle').onclick = () => toggleCalibMetro();
$('calib-tap-pad').addEventListener('pointerdown', e => {
  e.preventDefault();
  recordCalibTap();
});
$('calib-apply-suggest').onclick = () => {
  if (calibSuggestedMs === null) return;
  settings.judgeOffsetMs = calibSuggestedMs;
  syncCalibUI();
  persist();
  music.playUI('start');
};
$('calib-reset').onclick = () => {
  settings.judgeOffsetMs = DEFAULT_SETTINGS.judgeOffsetMs;
  settings.visualOffsetMs = DEFAULT_SETTINGS.visualOffsetMs;
  syncCalibUI();
  persist();
  music.playUI('back');
};

$('calib-judge-range').addEventListener('input', e => {
  settings.judgeOffsetMs = Number(e.target.value);
  syncCalibUI();
  persist();
});
$('calib-visual-range').addEventListener('input', e => {
  settings.visualOffsetMs = Number(e.target.value);
  syncCalibUI();
  persist();
});
for (const btn of document.querySelectorAll('.step-btn[data-calib]')) {
  btn.onclick = () => {
    const kind = btn.dataset.calib;
    const delta = Number(btn.dataset.delta);
    if (kind === 'judge') {
      settings.judgeOffsetMs = Math.max(-200, Math.min(200, settings.judgeOffsetMs + delta));
    } else {
      settings.visualOffsetMs = Math.max(-200, Math.min(200, settings.visualOffsetMs + delta));
    }
    syncCalibUI();
    persist();
  };
}

for (const [id, key] of [
  ['vol-master', 'masterVol'],
  ['vol-bgm', 'bgmVol'],
  ['vol-player', 'playerVol'],
  ['vol-sfx', 'sfxVol']
]) {
  $(id).addEventListener('input', e => {
    settings[key] = Number(e.target.value) / 100;
    syncCalibUI();
    persist();
  });
}

// --- Test Mode (?test=1) Dev Overlay & Full 12-Song Music Audition Lab ---
if (testMode) {
  $('audition-btn').hidden = false;
}

for (const btn of document.querySelectorAll('.dev-pill[data-dev-mode]')) {
  btn.onclick = () => {
    devPlayMode = btn.dataset.devMode;
    if (devPlayMode === 'auto' && state.mode === 'play') state.usedAutoPlay = true;
    for (const b of document.querySelectorAll('.dev-pill[data-dev-mode]')) {
      b.setAttribute('aria-pressed', String(b.dataset.devMode === devPlayMode));
    }
    btn.blur();
    if (active()) focusGameStage();
  };
}
$('dev-metro').onclick = e => {
  devMetroOn = !devMetroOn;
  e.currentTarget.setAttribute('aria-pressed', String(devMetroOn));
  if (devMetroOn && state.songChart) {
    state.nextMetroBeat = Math.ceil(state.time / state.songBeatSec);
  }
  e.currentTarget.blur();
  if (active()) focusGameStage();
};

// Audition Player State (uses the EXACT same buildSongChart + music.playEvent engine!)
let audChart = null;
let audPlaying = false;
let audTimer = null;
let audStartClock = 0;
let audOffsetSec = 0;
let audNextEvIdx = 0;
let audMixMode = 'full'; // 'full' | 'backing' | 'player'

function initAuditionControls() {
  const stageSel = $('aud-stage-select');
  stageSel.replaceChildren();
  for (const st of stages) {
    const meta = getSongMeta(st.number);
    const opt = document.createElement('option');
    opt.value = String(st.number);
    opt.textContent = `S${stageNo(st.number)} ${meta.title} (${meta.genre} / ${meta.bpm}BPM)`;
    stageSel.append(opt);
  }

  const rolesWrap = $('aud-roles');
  rolesWrap.replaceChildren();
  for (const role of roles) {
    const box = document.createElement('div');
    box.className = 'aud-role-box';
    const lbl = document.createElement('span');
    lbl.textContent = role;
    lbl.style.color = ROLE_COLORS[role];
    const btns = document.createElement('div');
    btns.className = 'aud-role-btns';
    const soloBtn = document.createElement('button');
    soloBtn.type = 'button';
    soloBtn.textContent = 'S';
    soloBtn.dataset.audSolo = role;
    soloBtn.onclick = () => {
      music.setSoloRole(role);
      syncAuditionMixerButtons();
    };
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.textContent = 'M';
    muteBtn.dataset.audMute = role;
    muteBtn.onclick = () => {
      music.setRoleMute(role, !music.roleMutes.has(role));
      syncAuditionMixerButtons();
    };
    btns.append(soloBtn, muteBtn);
    box.append(lbl, btns);
    rolesWrap.append(box);
  }
}

function syncAuditionMixerButtons() {
  for (const btn of document.querySelectorAll('[data-aud-solo]')) {
    btn.classList.toggle('is-solo', music.soloRole === btn.dataset.audSolo);
  }
  for (const btn of document.querySelectorAll('[data-aud-mute]')) {
    btn.classList.toggle('is-mute', music.roleMutes.has(btn.dataset.audMute));
  }
}

function loadAuditionChart(stageNum, routeId = null) {
  stopAuditionPlayback();
  const stage = stages.find(s => s.number === Number(stageNum)) || stages[0];
  const routeSel = $('aud-route-select');
  routeSel.replaceChildren();
  const choices = stage.routeChoices?.length
    ? stage.routeChoices
    : [{ id: 'linear', name: '標準ルート' }];
  for (const rc of choices) {
    const opt = document.createElement('option');
    opt.value = rc.id;
    opt.textContent = rc.name;
    routeSel.append(opt);
  }
  const effectiveRoute = routeId && choices.some(c => c.id === routeId) ? routeId : choices[0].id;
  routeSel.value = effectiveRoute;

  audChart = buildSongChart(stage, effectiveRoute);
  audOffsetSec = 0;
  audNextEvIdx = 0;

  $('aud-song-title').textContent = `S${stageNo(stage.number)} — ${audChart.title}`;
  $('aud-meta-strip').innerHTML =
    `<span>${audChart.genre}</span><span>${audChart.bpm} BPM</span><span>${audChart.key}</span><span>${audChart.totalBars} 小節 / ${formatClock(audChart.durationSec)}</span><span>${audChart.metrics.totalNotes} NOTES (${audChart.metrics.avgNotesPerSec}/s)</span>`;

  const secWrap = $('aud-sections');
  secWrap.replaceChildren();
  for (const sec of audChart.sections) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'aud-chip';
    chip.dataset.secId = sec.id;
    chip.textContent = `${sec.name} (B${sec.startBar + 1})`;
    chip.onclick = () => seekAuditionTo(sec.startSec);
    secWrap.append(chip);
  }
  updateAuditionPositionUI(0);
}

function updateAuditionPositionUI(posSec) {
  if (!audChart) return;
  const clamped = Math.max(0, Math.min(audChart.durationSec, posSec));
  const barFloat = clamped / audChart.barSec;
  const bar = Math.min(audChart.totalBars, Math.floor(barFloat) + 1);
  const beat = Math.floor((barFloat % 1) * 4) + 1;
  const sec = audChart.sections.find(s => clamped >= s.startSec && clamped < s.endSec) || audChart.sections[audChart.sections.length - 1];
  $('aud-pos-text').textContent =
    `BAR ${String(bar).padStart(2, '0')}:${beat} ／ ${sec?.name || 'INTRO'} ／ ${formatClock(clamped)} / ${formatClock(audChart.durationSec)}`;
  $('aud-progress-fill').style.width = `${((clamped / audChart.durationSec) * 100).toFixed(1)}%`;
  for (const chip of document.querySelectorAll('.aud-chip')) {
    chip.classList.toggle('is-active', chip.dataset.secId === sec?.id);
  }
}

function stopAuditionPlayback() {
  audPlaying = false;
  if (audTimer) {
    clearInterval(audTimer);
    audTimer = null;
  }
  music.stopMusic();
  audOffsetSec = 0;
  audNextEvIdx = 0;
  $('aud-play-toggle').textContent = '▶ 再生';
  updateAuditionPositionUI(0);
}

async function startAuditionPlayback(fromSec = audOffsetSec) {
  if (!audChart) return;
  if (audTimer) clearInterval(audTimer);
  await music.start(progress.muted);
  music.syncTempo(audChart.bpm, audChart.genre);
  audOffsetSec = Math.max(0, Math.min(audChart.durationSec - 0.1, fromSec));
  audStartClock = clock() - audOffsetSec;
  audNextEvIdx = audChart.events.findIndex(e => e.timeSec >= audOffsetSec - 0.005);
  if (audNextEvIdx < 0) audNextEvIdx = audChart.events.length;
  audPlaying = true;
  $('aud-play-toggle').textContent = '⏸ 一時停止';

  audTimer = setInterval(() => {
    if (!audPlaying || !audChart) return;
    const now = clock();
    const pos = now - audStartClock;
    updateAuditionPositionUI(pos);

    while (audNextEvIdx < audChart.events.length) {
      const ev = audChart.events[audNextEvIdx];
      const when = audStartClock + ev.timeSec;
      if (when > now + LOOKAHEAD_SEC) break;
      audNextEvIdx++;
      if (when < now - 0.04) continue;

      const isPlayerEv = ev.owner === 'player';
      if (audMixMode === 'backing' && isPlayerEv) continue;
      if (audMixMode === 'player' && !isPlayerEv) continue;
      music.playEvent(ev, Math.max(now, when), isPlayerEv ? 'player' : 'bgm', 1.0, audChart.genre);
    }

    if (pos >= audChart.durationSec) {
      stopAuditionPlayback();
    }
  }, 20);
}

function seekAuditionTo(sec) {
  if (audPlaying) {
    startAuditionPlayback(sec);
  } else {
    audOffsetSec = sec;
    updateAuditionPositionUI(sec);
  }
}

async function openAuditionModal() {
  if (!testMode) return;
  if (state.mode === 'play' && !manualPause) setManualPause(true);
  auditionOpen = true;
  $('audition-modal').hidden = false;
  if (!$('aud-stage-select').options.length) initAuditionControls();
  loadAuditionChart(selected.number, state.selectedRoute?.id || null);
  syncAuditionMixerButtons();
  fit();
}

function closeAuditionModal() {
  if (!auditionOpen) return;
  stopAuditionPlayback();
  music.clearRoleSoloMute();
  auditionOpen = false;
  $('audition-modal').hidden = true;
  fit();
}

$('audition-btn').onclick = () => openAuditionModal();
$('aud-close').onclick = () => closeAuditionModal();
$('aud-stage-select').onchange = e => loadAuditionChart(e.target.value);
$('aud-route-select').onchange = e => loadAuditionChart($('aud-stage-select').value, e.target.value);
$('aud-mix-mode').onchange = e => { audMixMode = e.target.value; };
$('aud-play-toggle').onclick = () => {
  if (audPlaying) {
    const pos = clock() - audStartClock;
    stopAuditionPlayback();
    audOffsetSec = pos;
    updateAuditionPositionUI(pos);
  } else {
    startAuditionPlayback(audOffsetSec);
  }
};
$('aud-stop').onclick = () => stopAuditionPlayback();
$('aud-reset-mixer').onclick = () => {
  music.clearRoleSoloMute();
  syncAuditionMixerButtons();
};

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

    if (s.mode === 'play' && pausedAt === null && s.songChart) {
      const current = clock();
      s.time = Math.max(0, current - s.start);
      s.phase = (s.time / s.songBeatSec) % 1;
      s.hitAnim = Math.max(0, s.hitAnim - dt * 4.5);
      s.restoreAnim = Math.max(0, s.restoreAnim - dt * 2.4);
      s.turnAnim = Math.max(0, s.turnAnim - dt * 6.5);
      s.laneHop = Math.max(0, s.laneHop - dt * 5.2);
      s.displayScore += (s.score - s.displayScore) * Math.min(1, dt * 14);

      const visualBeat = Math.floor(s.time / s.songBeatSec);
      if (visualBeat !== s.lastVisualBeat) {
        s.lastVisualBeat = visualBeat;
        if (Object.keys(s.parts).length > 0) spawnAmbientNotes(s);
      }

      updateSongTimeline(s);
      if (s.mode !== 'play') {
        render(g, state);
        return;
      }

      const minX = s.gate?.from ?? 30;
      const maxX = s.gate?.to ?? stage.length - 30;
      if (s.dash) {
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

      const { viewW, maxCam } = cameraMetrics('play', stage.length);
      const anchorX = s.dash ? s.dash.toX : s.x;
      const desiredLookahead = s.facing * 48;
      s.lookahead += (desiredLookahead - s.lookahead) * Math.min(1, dt * 6);
      const targetCam = Math.max(0, Math.min(maxCam, anchorX - viewW * 0.5 + s.lookahead));
      s.camera += (targetCam - s.camera) * Math.min(1, dt * 9);

      s.near = s.activeTarget;
      s.guide = null;
      updateUI(s);
    }

    render(g, state);
  } catch (err) {
    console.error(err);
  } finally {
    requestAnimationFrame(frame);
  }
}

// --- PWA Install Guide, Safe Auto-Update, Offline Indicator & Save Data Transfer ---
function openPwaGuideModal(kind = 'ios-guide') {
  pwaGuideOpen = true;
  const titleEl = $('pwa-guide-title');
  const bodyEl = $('pwa-guide-body');
  const steps = kind === 'ios-guide'
    ? [
        'Safariのツールバーにある「共有」ボタン（四角から上矢印）をタップします。',
        'メニューを下にスクロールして「ホーム画面に追加」を選択します。',
        '右上の「追加」をタップするとホーム画面にSTREET JAMのアイコンが作成され、アドレスバーなしの横画面アプリとして起動できます。'
      ]
    : [
        'ブラウザのアドレスバー右端にあるインストールアイコン、またはブラウザメニュー（⋮ / ⋯）を開きます。',
        '「アプリをインストール」または「ホーム画面に追加」を選択してインストールを完了してください。',
        '対応していないブラウザ環境でも、そのまま通常のブラウザゲームとして快適にプレイできます。'
      ];
  if (titleEl) {
    titleEl.textContent = kind === 'ios-guide'
      ? 'iPhone / iPad でホーム画面に追加'
      : 'アプリとしてインストールする方法';
  }
  if (bodyEl) {
    bodyEl.replaceChildren(...steps.map((text, idx) => {
      const row = document.createElement('div');
      row.className = 'pwa-guide-step';
      const num = document.createElement('b');
      num.textContent = String(idx + 1);
      const span = document.createElement('span');
      span.textContent = text;
      row.append(num, span);
      return row;
    }));
  }
  $('pwa-install-modal').hidden = false;
  fit();
}

function closePwaGuideModal() {
  pwaGuideOpen = false;
  $('pwa-install-modal').hidden = true;
  fit();
  if (active() && !manualPause && !calibOpen && !auditionOpen) focusGameStage();
}

$('pwa-guide-close').onclick = () => closePwaGuideModal();

function syncPwaUI(pwaState) {
  if (!pwaState) return;
  $('offline-badge').hidden = pwaState.isOnline;
  const installBtns = document.querySelectorAll('[data-pwa-install]');
  for (const btn of installBtns) {
    btn.hidden = pwaState.isStandalone || pwaState.isInstalled;
  }
  const offEl = $('pwa-offline-status');
  if (offEl) {
    if (!pwaState.isOnline) {
      offEl.textContent = 'オフライン稼働中';
    } else if (pwaState.offlineProgress?.ready) {
      offEl.textContent = `オフライン準備完了 (${pwaState.offlineProgress.cached}/${pwaState.offlineProgress.total})`;
    } else if (pwaState.offlineProgress?.total > 0) {
      const pct = Math.round((pwaState.offlineProgress.cached / pwaState.offlineProgress.total) * 100);
      offEl.textContent = `オフライン用データ取得中 ${pct}%`;
    } else {
      offEl.textContent = 'オンライン（自動キャッシュ待機）';
    }
  }
  fit();
}

pwa = createPwaController({
  isSafeToNotifyUpdate: () => !active() && !updateBannerDismissed,
  onStateChange: syncPwaUI,
  onUpdateReady: () => {
    if (!active() && !updateBannerDismissed) {
      $('pwa-update-banner').hidden = false;
    }
  }
});

for (const btn of document.querySelectorAll('[data-pwa-install]')) {
  btn.onclick = async () => {
    music.playUI('click');
    const res = await pwa.triggerInstall();
    if (res.status === 'accepted') {
      showFullscreenNotice('STREET JAM をアプリとしてインストールしました ✦');
    } else if (res.status === 'ios-guide' || res.status === 'manual-guide') {
      openPwaGuideModal(res.status);
    }
  };
}

$('pwa-update-apply').onclick = () => {
  $('pwa-update-text').textContent = '最新バージョンを適用しています...';
  $('pwa-update-apply').disabled = true;
  if (!pwa.applyPendingUpdate()) {
    window.location.reload();
  }
};

$('pwa-update-later').onclick = () => {
  updateBannerDismissed = true;
  $('pwa-update-banner').hidden = true;
};

$('pwa-check-update').onclick = async () => {
  const statusEl = $('pwa-offline-status');
  if (!navigator.onLine) {
    if (statusEl) statusEl.textContent = 'オフラインのため更新確認不可';
    return;
  }
  if (statusEl) statusEl.textContent = '最新版を確認中...';
  const found = await pwa.checkForUpdate(true);
  if (found || pwa.getState().updateAvailable) {
    updateBannerDismissed = false;
    if (statusEl) statusEl.textContent = '新バージョンを検知しました！';
    if (!active()) $('pwa-update-banner').hidden = false;
  } else {
    if (statusEl) statusEl.textContent = '現在最新バージョンです ✓';
  }
};

// Save Data Export / Import (protects progress across iOS Safari <-> PWA and devices)
$('save-export-btn').onclick = async () => {
  const statusEl = $('save-backup-status');
  try {
    const payload = exportSaveBackup(progress);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'street-jam-save.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(payload).catch(() => {});
    }
    if (statusEl) statusEl.textContent = '書き出し完了 (JSON保存)';
  } catch {
    if (statusEl) statusEl.textContent = '書き出しに失敗しました';
  }
};

$('save-import-btn').onclick = () => {
  $('save-import-file').value = '';
  $('save-import-file').click();
};

$('save-import-file').addEventListener('change', async e => {
  const file = e.target.files?.[0];
  const statusEl = $('save-backup-status');
  if (!file) return;
  try {
    const text = await file.text();
    const restoredSave = importSaveBackup(text);
    if (!restoredSave) {
      if (statusEl) statusEl.textContent = '無効なセーブファイルです';
      return;
    }
    for (const k of Object.keys(records)) delete records[k];
    Object.assign(records, restoredSave.records);
    Object.assign(settings, restoredSave.settings);
    progress.muted = restoredSave.muted;
    music.mute(progress.muted);
    music.setMix(settings);
    muteLabel();
    syncCalibUI();
    persist();
    if (state.mode === 'select') selectStage(selected);
    if (statusEl) statusEl.textContent = 'セーブデータを復元しました ✓';
  } catch {
    if (statusEl) statusEl.textContent = '読み込みに失敗しました';
  }
});

if ($('app-version')) $('app-version').textContent = APP_VERSION;
if ($('footer-version')) $('footer-version').textContent = APP_VERSION;
window.__streetJamViewport = { BASE_WIDTH, BASE_HEIGHT, clientToStagePoint, getScale: () => currentStageScale };
pwa.init();
show('title');
requestAnimationFrame(frame);
