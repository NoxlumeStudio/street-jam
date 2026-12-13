// STREET JAM Ver.4.0 — Event-Driven Multi-Genre Web Audio Synthesizer & 4-Bus Stem Mixer
// Designed for Music-First real-time player instrument performance, clean stem mixing,
// zero-clip dynamics protection, instant teardown on stop/seek, and output latency reporting.

export const AUDIO_ENGINE_VERSION = '4.0.0';

const GENRE_PROFILES = {
  'エレクトロポップ': {
    id: 'electropop',
    kickPitch: 134, kickEnd: 40, kickDecay: 0.16, kickGain: 0.36,
    snareFreq: 1980, snareSnap: 215, clap: true,
    hatFreq: 8800,
    bassType: 'sawtooth', bassFilter: 780, bassSub: 0.45,
    synthType: 'sawtooth', synthDetune: 11, synthFilter: 2700,
    leadType: 'triangle', leadBright: 3900,
    duck: 0.32, reverbSend: 0.22, delaySend: 0.20
  },
  'ダンスポップ': {
    id: 'dancepop',
    kickPitch: 142, kickEnd: 44, kickDecay: 0.15, kickGain: 0.36,
    snareFreq: 2180, snareSnap: 230, clap: true,
    hatFreq: 9400,
    bassType: 'sawtooth', bassFilter: 940, bassSub: 0.42,
    synthType: 'triangle', synthDetune: 9, synthFilter: 3200,
    leadType: 'sine', leadBright: 4400,
    duck: 0.36, reverbSend: 0.24, delaySend: 0.22
  },
  'ハイパーポップ': {
    id: 'hyperpop',
    kickPitch: 168, kickEnd: 38, kickDecay: 0.14, kickGain: 0.40,
    snareFreq: 2800, snareSnap: 295, clap: true,
    hatFreq: 10500,
    bassType: 'sawtooth', bassFilter: 1380, bassSub: 0.56,
    synthType: 'square', synthDetune: 16, synthFilter: 3900,
    leadType: 'square', leadBright: 5200,
    duck: 0.44, reverbSend: 0.18, delaySend: 0.28
  },
  'チップチューン': {
    id: 'chiptune',
    kickPitch: 162, kickEnd: 48, kickDecay: 0.11, kickGain: 0.32,
    snareFreq: 2450, snareSnap: 265, clap: false,
    hatFreq: 7800,
    bassType: 'triangle', bassFilter: 1900, bassSub: 0.22,
    synthType: 'square', synthDetune: 4, synthFilter: 4400,
    leadType: 'square', leadBright: 5600,
    duck: 0.10, reverbSend: 0.10, delaySend: 0.14, chipArp: true
  },
  'ディスコ': {
    id: 'disco',
    kickPitch: 122, kickEnd: 48, kickDecay: 0.14, kickGain: 0.34,
    snareFreq: 1850, snareSnap: 198, clap: true,
    hatFreq: 8800,
    bassType: 'triangle', bassFilter: 1120, bassSub: 0.36,
    synthType: 'triangle', synthDetune: 8, synthFilter: 2500,
    leadType: 'sawtooth', leadBright: 3300,
    duck: 0.22, reverbSend: 0.26, delaySend: 0.18, discoStrings: true
  },
  'フューチャーファンク': {
    id: 'futurefunk',
    kickPitch: 138, kickEnd: 43, kickDecay: 0.16, kickGain: 0.38,
    snareFreq: 2050, snareSnap: 225, clap: true,
    hatFreq: 9200,
    bassType: 'sawtooth', bassFilter: 1180, bassSub: 0.46,
    synthType: 'sawtooth', synthDetune: 13, synthFilter: 2900,
    leadType: 'sawtooth', leadBright: 3700,
    duck: 0.44, reverbSend: 0.25, delaySend: 0.23, discoStrings: true
  },
  'ヒップホップ': {
    id: 'hiphop',
    kickPitch: 112, kickEnd: 35, kickDecay: 0.22, kickGain: 0.40,
    snareFreq: 1550, snareSnap: 175, clap: false,
    hatFreq: 7200,
    bassType: 'sine', bassFilter: 520, bassSub: 0.72,
    synthType: 'sine', synthDetune: 6, synthFilter: 1700,
    leadType: 'triangle', leadBright: 2500,
    duck: 0.20, reverbSend: 0.28, delaySend: 0.20, warmRhodes: true
  },
  'ブレイクビーツ': {
    id: 'breakbeats',
    kickPitch: 130, kickEnd: 42, kickDecay: 0.15, kickGain: 0.38,
    snareFreq: 2100, snareSnap: 245, clap: false,
    hatFreq: 8600,
    bassType: 'sawtooth', bassFilter: 1020, bassSub: 0.56,
    synthType: 'sawtooth', synthDetune: 14, synthFilter: 2550,
    leadType: 'sawtooth', leadBright: 3550,
    duck: 0.26, reverbSend: 0.18, delaySend: 0.22
  },
  'UKガラージ': {
    id: 'ukgarage',
    kickPitch: 122, kickEnd: 38, kickDecay: 0.17, kickGain: 0.37,
    snareFreq: 2250, snareSnap: 255, clap: true,
    hatFreq: 9600,
    bassType: 'sine', bassFilter: 660, bassSub: 0.74,
    synthType: 'triangle', synthDetune: 7, synthFilter: 2050,
    leadType: 'sine', leadBright: 3000,
    duck: 0.30, reverbSend: 0.28, delaySend: 0.24, warmRhodes: true
  },
  'ハウス': {
    id: 'house',
    kickPitch: 134, kickEnd: 42, kickDecay: 0.17, kickGain: 0.38,
    snareFreq: 1980, snareSnap: 215, clap: true,
    hatFreq: 9500,
    bassType: 'sawtooth', bassFilter: 760, bassSub: 0.52,
    synthType: 'sawtooth', synthDetune: 12, synthFilter: 2400,
    leadType: 'triangle', leadBright: 3500,
    duck: 0.42, reverbSend: 0.26, delaySend: 0.24
  },
  'テクノ': {
    id: 'techno',
    kickPitch: 152, kickEnd: 37, kickDecay: 0.18, kickGain: 0.40,
    snareFreq: 2400, snareSnap: 200, clap: true,
    hatFreq: 10200,
    bassType: 'sawtooth', bassFilter: 1220, bassSub: 0.54,
    synthType: 'sawtooth', synthDetune: 15, synthFilter: 3300,
    leadType: 'sawtooth', leadBright: 4300,
    duck: 0.46, reverbSend: 0.24, delaySend: 0.30, acidBass: true
  },
  'フェスティバル・エレクトロ': {
    id: 'festival',
    kickPitch: 146, kickEnd: 39, kickDecay: 0.17, kickGain: 0.40,
    snareFreq: 2160, snareSnap: 230, clap: true,
    hatFreq: 9600,
    bassType: 'sawtooth', bassFilter: 1080, bassSub: 0.52,
    synthType: 'sawtooth', synthDetune: 15, synthFilter: 3400,
    leadType: 'sawtooth', leadBright: 4600,
    duck: 0.40, reverbSend: 0.28, delaySend: 0.26
  }
};

const midiToFreq = n => 440 * (2 ** ((n - 69) / 12));

function makeSoftClipCurve(amount = 0.35) {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = amount * 6 + 1;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * k) / Math.tanh(k);
  }
  return curve;
}

export class Music {
  constructor() {
    this.ctx = null;
    this.bus = null;       // Master output gain (compatibility alias: masterBus)
    this.comp = null;
    this.shaper = null;
    this.bgmBus = null;    // Foundation + restored band parts
    this.duckBus = null;   // Sidechained harmonic sub-bus inside bgmBus
    this.playerBus = null; // Live player-performed notes (clear, present, zero duck)
    this.sfxBus = null;    // Subtle musical cues & muted miss tick
    this.delayIn = null;
    this.delayNode = null;
    this._delayFeedback = null;
    this.reverbIn = null;
    this._reverbFilter = null;
    this._reverbIR = null;
    this.noise = null;

    this.muted = false;
    this.mix = {
      masterVol: 0.85,
      bgmVol: 0.82,
      playerVol: 0.96,
      sfxVol: 0.72
    };
    this.roleMutes = new Set();
    this.soloRole = null;

    this.currentRoot = 45;
    this.currentChord = [0, 3, 7];
    this.roleLevels = { DRUM: 0, BASS: 0, SYNTH: 0, MELODY: 0, PERC: 0, VOICE: 0, HARM: 0, AUX: 0 };
  }

  ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx && AudioCtx) {
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
    }
    return this.ctx;
  }

  getOutputLatency() {
    if (!this.ctx) return 0;
    const raw = Number(this.ctx.outputLatency || this.ctx.baseLatency || 0);
    return Number.isFinite(raw) ? Math.max(0, Math.min(0.25, raw)) : 0;
  }

  async ensureUIReady(muted = false) {
    this.muted = muted;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch { return false; }
    }
    if (!this.bus) {
      this._buildGraph(muted);
    } else {
      this._applyMixVolumes();
    }
    return true;
  }

  _buildGraph(muted) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.bus = ctx.createGain();
    this.bus.gain.value = muted ? 0 : this.mix.masterVol;

    // Gentle safety limiter + soft saturation prevents distortion even in dense FINAL JAMs
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 14;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.003;
    comp.release.value = 0.14;
    this.comp = comp;

    const shaper = ctx.createWaveShaper();
    shaper.curve = makeSoftClipCurve(0.25);
    shaper.oversample = '2x';
    this.shaper = shaper;

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.mix.sfxVol;
    this.sfxBus.connect(comp);

    comp.connect(shaper);
    shaper.connect(this.bus);
    this.bus.connect(ctx.destination);

    // Precompute smooth stereo room reverb impulse once
    const len = Math.floor(ctx.sampleRate * 0.72);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.42;
      }
    }
    this._reverbIR = ir;

    // White noise buffer (0.6s)
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this._buildMusicSubgraph();
  }

  _buildMusicSubgraph() {
    const ctx = this.ctx;
    if (!ctx || !this.comp) return;
    this._teardownMusicSubgraph();

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = this.mix.bgmVol;

    this.duckBus = ctx.createGain();
    this.duckBus.gain.value = 1.0;

    this.playerBus = ctx.createGain();
    this.playerBus.gain.value = this.mix.playerVol;

    // Rhythmic dotted-eighth delay
    this.delayIn = ctx.createGain();
    this.delayIn.gain.value = 0.22;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.24;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2800;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    this.delayIn.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(this.duckBus);
    this.delayNode = delay;
    this._delayFeedback = delayFeedback;

    // Clean room reverb send
    this.reverbIn = ctx.createGain();
    this.reverbIn.gain.value = 0.20;
    const convolver = ctx.createConvolver();
    if (this._reverbIR) convolver.buffer = this._reverbIR;
    const revFilter = ctx.createBiquadFilter();
    revFilter.type = 'highpass';
    revFilter.frequency.value = 280;
    this.reverbIn.connect(convolver);
    convolver.connect(revFilter);
    revFilter.connect(this.bgmBus);
    this._reverbFilter = revFilter;

    this.duckBus.connect(this.bgmBus);
    this.bgmBus.connect(this.comp);
    this.playerBus.connect(this.comp);
  }

  _teardownMusicSubgraph() {
    const nodes = [
      this.bgmBus, this.duckBus, this.playerBus,
      this.delayIn, this.delayNode, this._delayFeedback,
      this.reverbIn, this._reverbFilter
    ];
    for (const node of nodes) {
      if (!node) continue;
      try { node.disconnect(); } catch {}
    }
    this.bgmBus = null;
    this.duckBus = null;
    this.playerBus = null;
    this.delayIn = null;
    this.delayNode = null;
    this._delayFeedback = null;
    this.reverbIn = null;
    this._reverbFilter = null;
  }

  setMix(partial = {}) {
    if (Number.isFinite(partial.masterVol)) this.mix.masterVol = Math.max(0, Math.min(1, partial.masterVol));
    if (Number.isFinite(partial.bgmVol)) this.mix.bgmVol = Math.max(0, Math.min(1, partial.bgmVol));
    if (Number.isFinite(partial.playerVol)) this.mix.playerVol = Math.max(0, Math.min(1, partial.playerVol));
    if (Number.isFinite(partial.sfxVol)) this.mix.sfxVol = Math.max(0, Math.min(1, partial.sfxVol));
    this._applyMixVolumes();
  }

  _applyMixVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.bus) this.bus.gain.setTargetAtTime(this.muted ? 0 : this.mix.masterVol, now, 0.015);
    if (this.bgmBus) this.bgmBus.gain.setTargetAtTime(this.mix.bgmVol, now, 0.015);
    if (this.playerBus) this.playerBus.gain.setTargetAtTime(this.mix.playerVol, now, 0.015);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.mix.sfxVol, now, 0.015);
  }

  setRoleMute(role, muted) {
    if (!role) return;
    if (muted) this.roleMutes.add(role);
    else this.roleMutes.delete(role);
  }

  setSoloRole(role) {
    this.soloRole = this.soloRole === role ? null : (role || null);
  }

  clearRoleSoloMute() {
    this.roleMutes.clear();
    this.soloRole = null;
  }

  isRoleAudible(role) {
    if (!role) return true;
    if (this.soloRole) return this.soloRole === role;
    return !this.roleMutes.has(role);
  }

  async start(muted) {
    this.muted = muted;
    this.stopMusic();
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (!this.bus) {
      this._buildGraph(muted);
    } else {
      this._buildMusicSubgraph();
      this._applyMixVolumes();
    }
    this._resetLevels();
  }

  stopMusic() {
    this._resetLevels();
    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const b of [this.bgmBus, this.playerBus]) {
        if (!b) continue;
        try {
          b.gain.cancelScheduledValues(now);
          b.gain.setValueAtTime(0, now);
        } catch {}
      }
    }
    this._teardownMusicSubgraph();
  }

  stop() {
    this.stopMusic();
  }

  _resetLevels() {
    for (const k of Object.keys(this.roleLevels)) this.roleLevels[k] = 0;
  }

  decayLevels(dt) {
    const rate = Math.exp(-dt * 7.5);
    for (const k of Object.keys(this.roleLevels)) {
      this.roleLevels[k] *= rate;
      if (this.roleLevels[k] < 0.01) this.roleLevels[k] = 0;
    }
  }

  mute(on) {
    this.muted = on;
    this._applyMixVolumes();
  }

  syncTempo(bpm, genre = '') {
    if (!this.ctx || !this.delayNode) return;
    const stepSec = 15 / Math.max(60, bpm || 120);
    const p = GENRE_PROFILES[genre] || GENRE_PROFILES['エレクトロポップ'];
    const now = this.ctx.currentTime;
    try {
      this.delayNode.delayTime.setTargetAtTime(Math.min(0.85, stepSec * 3), now, 0.02);
      if (this.delayIn) this.delayIn.gain.setTargetAtTime(p.delaySend, now, 0.03);
      if (this.reverbIn) this.reverbIn.gain.setTargetAtTime(p.reverbSend, now, 0.03);
    } catch {}
  }

  // --- Unified Event Player (Music-First Single Source of Truth) ---
  // Plays any musical event from songs.js on either 'bgm' (foundation/restored parts) or 'player' (live player hit!).
  playEvent(ev, when, busType = 'bgm', velScale = 1, genre = '') {
    if (!ev || !this.ctx || !this.bus || !this.bgmBus || !this.playerBus) return;
    if (!this.isRoleAudible(ev.role)) return;

    const a = this.ctx;
    const t = Math.max(a.currentTime, Number.isFinite(when) ? when : a.currentTime);
    const p = GENRE_PROFILES[genre] || GENRE_PROFILES['エレクトロポップ'];
    const isPlayer = busType === 'player';
    const outDirect = isPlayer ? this.playerBus : this.bgmBus;
    const outHarm = isPlayer ? this.playerBus : this.duckBus;
    const vel = Math.max(0.05, Math.min(1.35, (ev.vel ?? 0.85) * velScale * (isPlayer ? 1.12 : 0.96)));
    const dur = Math.max(0.05, Math.min(3.5, ev.durSec || 0.25));

    // Keep track of live song harmony for key-matched restore/link flourishes
    if (ev.chord && Number.isFinite(ev.midi)) {
      this.currentRoot = ev.midi - 12;
      this.currentChord = ev.chord;
    } else if (ev.role === 'BASS' && Number.isFinite(ev.midi) && ev.stepInBar === 0) {
      this.currentRoot = ev.midi + 12;
    }
    if (ev.role && Object.prototype.hasOwnProperty.call(this.roleLevels, ev.role)) {
      this.roleLevels[ev.role] = Math.max(this.roleLevels[ev.role], isPlayer ? 1.0 : Math.min(0.95, vel));
    }

    switch (ev.sound) {
      case 'kick':
        this._kick(t, p, vel, outDirect, !isPlayer);
        break;
      case 'snare':
        this._snare(t, p, ev.variant || 0, vel, outDirect);
        break;
      case 'clap':
        this._clap(t, vel, outDirect);
        break;
      case 'hat':
        this._hat(t, p, false, vel * 0.24, outDirect);
        break;
      case 'openHat':
        this._hat(t, p, true, vel * 0.28, outDirect);
        break;
      case 'fill':
        this._tomFill(t, ev.midi || 48, vel, outDirect);
        break;
      case 'perc':
        this._perc(t, ev.variant || 0, vel, outDirect);
        break;
      case 'rim':
        this._rim(t, vel, outDirect);
        break;
      case 'cowbell':
        this._cowbell(t, vel, outDirect);
        break;
      case 'bass':
        this._bass(t, ev.midi || 36, dur, p, ev.variant || 0, vel, outHarm, 'std');
        break;
      case 'slap':
        this._bass(t, ev.midi || 36, dur, p, 1, vel, outHarm, 'slap');
        break;
      case 'acid':
        this._bass(t, ev.midi || 36, dur, p, 1, vel, outHarm, 'acid');
        break;
      case 'reese':
        this._bass(t, ev.midi || 36, dur, p, 0, vel, outHarm, 'reese');
        break;
      case 'stab':
        this._synthChord(t, ev.midi || 60, ev.chord || [0, 3, 7], dur, p, ev.variant || 0, vel, outHarm, isPlayer);
        break;
      case 'piano':
        this._pianoChord(t, ev.midi || 60, ev.chord || [0, 3, 7], dur, vel, outHarm, isPlayer);
        break;
      case 'guitar':
        this._funkGuitar(t, ev.midi || 60, ev.chord || [0, 3, 7], dur, vel, outHarm);
        break;
      case 'arp':
        this._chipArp(t, ev.midi || 69, dur, vel, outHarm, isPlayer);
        break;
      case 'pad':
        this._pad(t, ev.midi || 57, ev.chord || [0, 3, 7], dur, p, vel, outHarm);
        break;
      case 'choir':
        this._choir(t, ev.midi || 60, ev.chord || [0, 3, 7], dur, p, vel, outHarm, isPlayer);
        break;
      case 'lead':
        this._lead(t, ev.midi || 72, dur, p, ev.variant || 0, vel, outHarm, isPlayer);
        break;
      case 'pluck':
        this._pluck(t, ev.midi || 72, dur, p, vel, outHarm, isPlayer);
        break;
      case 'voice':
        this._voiceChop(t, ev.midi || 64, dur, ev.variant || 0, vel, outHarm, isPlayer);
        break;
      case 'glitch':
        this._glitch(t, ev.midi || 76, dur, vel, outHarm);
        break;
      case 'sparkle':
      default:
        this._sparkle(t, ev.midi || 76, dur, ev.variant || 0, vel, outHarm);
        break;
    }
  }

  // --- Instrument Synthesis Voices ---

  _kick(t, p, vel, dest, triggerDuck) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(p.kickPitch, t);
    o.frequency.exponentialRampToValueAtTime(p.kickEnd, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(Math.max(28, p.kickEnd * 0.78), t + p.kickDecay);

    const amp = p.kickGain * vel;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.0025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.kickDecay + 0.02);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + p.kickDecay + 0.03);

    const click = a.createOscillator();
    const cg = a.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(980, t);
    click.frequency.exponentialRampToValueAtTime(140, t + 0.016);
    cg.gain.setValueAtTime(0.13 * vel, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.019);
    click.connect(cg).connect(dest);
    click.start(t);
    click.stop(t + 0.022);

    if (triggerDuck && p.duck > 0 && this.duckBus) {
      const target = Math.max(0.45, 1 - p.duck * Math.min(1, vel));
      this.duckBus.gain.cancelScheduledValues(t);
      this.duckBus.gain.setValueAtTime(target, t);
      this.duckBus.gain.linearRampToValueAtTime(1.0, t + 0.15);
    }
  }

  _snare(t, p, variant, vel, dest) {
    const a = this.ctx;
    const src = a.createBufferSource();
    src.buffer = this.noise;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = variant ? p.snareFreq * 1.22 : p.snareFreq;
    bp.Q.value = variant ? 1.7 : 1.05;
    const ng = a.createGain();
    const dur = variant ? 0.12 : 0.16;
    ng.gain.setValueAtTime(0.24 * vel, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(ng);
    ng.connect(dest);
    if (this.reverbIn) ng.connect(this.reverbIn);
    src.start(t);
    src.stop(t + dur + 0.015);

    const body = a.createOscillator();
    const bg = a.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(variant ? p.snareSnap * 1.25 : p.snareSnap, t);
    body.frequency.exponentialRampToValueAtTime(102, t + 0.065);
    bg.gain.setValueAtTime(0.17 * vel, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.078);
    body.connect(bg).connect(dest);
    body.start(t);
    body.stop(t + 0.085);
  }

  _clap(t, vel, dest) {
    const a = this.ctx;
    for (const [idx, off] of [0, 0.011, 0.022].entries()) {
      const src = a.createBufferSource();
      src.buffer = this.noise;
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1480 + idx * 140;
      bp.Q.value = 1.9;
      const g = a.createGain();
      const dur = idx === 2 ? 0.15 : 0.04;
      g.gain.setValueAtTime((idx === 2 ? 0.18 : 0.13) * vel, t + off);
      g.gain.exponentialRampToValueAtTime(0.0001, t + off + dur);
      src.connect(bp).connect(g);
      g.connect(dest);
      if (idx === 2 && this.reverbIn) g.connect(this.reverbIn);
      src.start(t + off);
      src.stop(t + off + dur + 0.01);
    }
  }

  _hat(t, p, open, vol, dest) {
    const a = this.ctx;
    const src = a.createBufferSource();
    src.buffer = this.noise;
    const f = a.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = p.hatFreq;
    const g = a.createGain();
    const dur = open ? 0.15 : 0.036;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  _tomFill(t, midi, vel, dest) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    const base = midiToFreq(Math.max(36, Math.min(64, midi)));
    o.type = 'triangle';
    o.frequency.setValueAtTime(base * 1.45, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.09);
    g.gain.setValueAtTime(0.18 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.12);
  }

  _perc(t, variant, vel, dest) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = variant ? 'square' : 'triangle';
    const base = variant ? 720 : 480;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.5, t + 0.07);
    g.gain.setValueAtTime(0.11 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.09);

    const src = a.createBufferSource();
    src.buffer = this.noise;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = variant ? 4800 : 3400;
    bp.Q.value = 2.8;
    const ng = a.createGain();
    ng.gain.setValueAtTime(0.12 * vel, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(bp).connect(ng).connect(dest);
    src.start(t);
    src.stop(t + 0.07);
  }

  _rim(t, vel, dest) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1620, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.025);
    g.gain.setValueAtTime(0.18 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.04);
  }

  _cowbell(t, vel, dest) {
    const a = this.ctx;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 820;
    bp.Q.value = 2.5;
    const g = a.createGain();
    g.gain.setValueAtTime(0.15 * vel, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    bp.connect(g).connect(dest);
    for (const f of [560, 845]) {
      const o = a.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(f, t);
      o.connect(bp);
      o.start(t);
      o.stop(t + 0.13);
    }
  }

  _bass(t, midi, dur, p, variant, vel, dest, style) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    const g = a.createGain();

    if (style === 'slap') {
      const o = a.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, t);
      const sub = a.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq * 0.5, t);
      filter.frequency.setValueAtTime(2600, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + Math.min(dur, 0.18));
      filter.Q.value = 3.5;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.24 * vel, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
      o.connect(filter);
      sub.connect(filter);
      filter.connect(g).connect(dest);
      o.start(t); sub.start(t);
      o.stop(t + dur + 0.04); sub.stop(t + dur + 0.04);
      return;
    }

    if (style === 'reese') {
      filter.frequency.setValueAtTime(920, t);
      filter.frequency.exponentialRampToValueAtTime(260, t + dur);
      filter.Q.value = 2.4;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.20 * vel, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
      filter.connect(g).connect(dest);
      for (const det of [-14, 14]) {
        const o = a.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, t);
        o.detune.setValueAtTime(det, t);
        o.connect(filter);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
      return;
    }

    const o = a.createOscillator();
    const sub = a.createOscillator();
    o.type = style === 'acid' ? 'sawtooth' : (variant ? 'square' : p.bassType);
    o.frequency.setValueAtTime(freq, t);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, t);

    const isAcid = style === 'acid' || p.acidBass;
    filter.Q.value = isAcid ? 8.5 : variant ? 3.2 : 1.6;
    filter.frequency.setValueAtTime(isAcid ? p.bassFilter * 2.5 : p.bassFilter * 1.5, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(150, p.bassFilter * 0.52), t + dur);

    const subGain = a.createGain();
    subGain.gain.value = p.bassSub;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.20 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);

    o.connect(filter);
    sub.connect(subGain).connect(filter);
    filter.connect(g).connect(dest);
    o.start(t); sub.start(t);
    o.stop(t + dur + 0.04); sub.stop(t + dur + 0.04);
  }

  _synthChord(t, baseMidi, chord, dur, p, variant, vel, dest, isPlayer) {
    const a = this.ctx;
    const notes = chord && chord.length ? chord : [0, 3, 7];
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(p.synthFilter * (isPlayer ? 1.3 : 1.0), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(460, p.synthFilter * 0.45), t + dur);
    filter.Q.value = p.warmRhodes ? 1.1 : 2.1;

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.12 * vel) / Math.sqrt(notes.length), t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

    filter.connect(g);
    g.connect(dest);
    if (this.reverbIn) g.connect(this.reverbIn);
    if (this.delayIn && p.delaySend > 0.16) g.connect(this.delayIn);

    for (const st of notes) {
      const freq = midiToFreq(baseMidi + st);
      for (const det of [-p.synthDetune, p.synthDetune]) {
        const o = a.createOscillator();
        o.type = variant && p.synthType === 'triangle' ? 'sawtooth' : p.synthType;
        o.frequency.setValueAtTime(freq, t);
        o.detune.setValueAtTime(det, t);
        o.connect(filter);
        o.start(t);
        o.stop(t + dur + 0.06);
      }
    }
  }

  _pianoChord(t, baseMidi, chord, dur, vel, dest, isPlayer) {
    const a = this.ctx;
    const notes = chord && chord.length ? chord : [0, 3, 7];
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isPlayer ? 4800 : 3600, t);
    filter.frequency.exponentialRampToValueAtTime(1100, t + Math.min(dur, 0.35));
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.14 * vel) / Math.sqrt(notes.length), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    filter.connect(g);
    g.connect(dest);
    if (this.reverbIn) g.connect(this.reverbIn);

    for (const st of notes) {
      const freq = midiToFreq(baseMidi + st);
      const o1 = a.createOscillator();
      const o2 = a.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq * 2, t);
      const g2 = a.createGain();
      g2.gain.value = 0.28;
      o1.connect(filter);
      o2.connect(g2).connect(filter);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.09); o2.stop(t + dur + 0.09);
    }
  }

  _funkGuitar(t, baseMidi, chord, dur, vel, dest) {
    const a = this.ctx;
    const notes = chord && chord.length ? chord : [0, 3, 7];
    const chopDur = Math.min(dur, 0.14);
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(980, t + chopDur);
    bp.Q.value = 1.6;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.15 * vel) / Math.sqrt(notes.length), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + chopDur + 0.02);
    bp.connect(g).connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    notes.forEach((st, idx) => {
      const o = a.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(midiToFreq(baseMidi + st), t + idx * 0.006);
      o.connect(bp);
      o.start(t + idx * 0.006);
      o.stop(t + chopDur + 0.03);
    });
  }

  _chipArp(t, midi, dur, vel, dest, isPlayer) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'square';
    const f = midiToFreq(midi);
    o.frequency.setValueAtTime(f, t);
    if (dur > 0.14) {
      o.frequency.setValueAtTime(f * 1.25, t + dur * 0.45);
    }
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isPlayer ? 5200 : 3800;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    o.connect(lp).connect(g).connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  _pad(t, baseMidi, chord, dur, p, vel, dest) {
    const a = this.ctx;
    const notes = chord && chord.length ? chord : [0, 3, 7];
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.08 * vel) / Math.sqrt(notes.length), t + Math.min(0.14, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const lp = a.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = p.discoStrings ? 2200 : 1450;
    lp.connect(g).connect(dest);
    if (this.reverbIn) g.connect(this.reverbIn);

    for (const st of notes) {
      const o = a.createOscillator();
      o.type = p.discoStrings ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(midiToFreq(baseMidi + st), t);
      o.detune.setValueAtTime((st % 2 === 0 ? -6 : 6), t);
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  _choir(t, baseMidi, chord, dur, p, vel, dest, isPlayer) {
    const a = this.ctx;
    const notes = chord && chord.length ? [...chord, 12] : [0, 3, 7, 12];
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((0.11 * vel) / Math.sqrt(notes.length), t + (isPlayer ? 0.015 : 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);

    const bp = a.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = p.discoStrings ? 2900 : 2100;
    bp.connect(g);
    g.connect(dest);
    if (this.reverbIn) g.connect(this.reverbIn);

    for (const st of notes) {
      const o = a.createOscillator();
      o.type = p.discoStrings ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(midiToFreq(baseMidi + st), t);
      o.detune.setValueAtTime((st % 2 === 0 ? -9 : 9), t);
      o.connect(bp);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }

  _lead(t, midi, dur, p, variant, vel, dest, isPlayer) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const o1 = a.createOscillator();
    const o2 = a.createOscillator();
    const filter = a.createBiquadFilter();
    const g = a.createGain();

    o1.type = p.leadType;
    o2.type = variant ? 'square' : 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * (variant ? 2 : 1), t);
    o2.detune.setValueAtTime(8, t);

    const o2g = a.createGain();
    o2g.gain.value = variant ? 0.22 : 0.38;

    filter.type = 'lowpass';
    const bright = p.leadBright * (isPlayer ? 1.18 : 0.92);
    filter.frequency.setValueAtTime(bright, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(900, bright * 0.45), t + dur);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.14 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

    o1.connect(filter);
    o2.connect(o2g).connect(filter);
    filter.connect(g);
    g.connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    if (this.reverbIn) g.connect(this.reverbIn);
    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.06); o2.stop(t + dur + 0.06);
  }

  _pluck(t, midi, dur, p, vel, dest, isPlayer) {
    const a = this.ctx;
    const o = a.createOscillator();
    const lp = a.createBiquadFilter();
    const g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(midiToFreq(midi), t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isPlayer ? 4200 : 2800, t);
    lp.frequency.exponentialRampToValueAtTime(520, t + Math.min(dur, 0.22));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.12 * vel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    o.connect(lp).connect(g).connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _voiceChop(t, midi, dur, variant, vel, dest, isPlayer) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const o = a.createOscillator();
    const g = a.createGain();
    const vDur = Math.max(0.16, Math.min(0.32, dur));
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.linearRampToValueAtTime(freq * (variant ? 1.05 : 0.96), t + vDur * 0.85);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((isPlayer ? 0.14 : 0.10) * vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + vDur);

    const formants = variant ? [620, 1480, 2600] : [780, 1280, 2450];
    for (const f of formants) {
      const bp = a.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = 4.4;
      o.connect(bp).connect(g);
    }
    g.connect(dest);
    if (this.reverbIn) g.connect(this.reverbIn);
    if (this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + vDur + 0.03);
  }

  _glitch(t, midi, dur, vel, dest) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    const f = midiToFreq(midi);
    o.type = 'square';
    o.frequency.setValueAtTime(f * 1.5, t);
    o.frequency.setValueAtTime(f, t + 0.03);
    o.frequency.setValueAtTime(f * 2, t + 0.065);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.10 * vel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.15, dur));
    o.connect(g).connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + Math.min(0.17, dur + 0.02));
  }

  _sparkle(t, midi, dur, variant, vel, dest) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = variant ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(midiToFreq(midi), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.095 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(0.22, dur + 0.05));
    o.connect(g).connect(dest);
    if (this.delayIn) g.connect(this.delayIn);
    o.start(t);
    o.stop(t + Math.min(0.25, dur + 0.07));
  }

  // --- Metronome (Calibration Modal & Test Mode Chart Lab) ---
  playMetronomeTick(when = null, accent = false) {
    if (!this.sfxBus || !this.ctx) return;
    const a = this.ctx;
    const t = Math.max(a.currentTime, Number.isFinite(when) ? when : a.currentTime);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(accent ? 1320 : 880, t);
    o.frequency.exponentialRampToValueAtTime(accent ? 990 : 660, t + 0.025);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(accent ? 0.24 : 0.16, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.05);
  }

  // --- Subtle Musical Cues (Never overrides player instrument notes!) ---
  _sfxTone(t, freq, dur, vol, type = 'triangle', endFreq = freq) {
    if (!this.sfxBus || !this.ctx) return;
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Soft damped muted tick when the player misses — unobtrusive, lets the dropped instrument speak for itself
  playMissTick() {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    this._sfxTone(t, 138, 0.055, 0.08, 'triangle', 84);
  }

  // Key-locked harmonic shimmer on phrase restoration (subtle musical flourish, never a jarring chime)
  playRestoreFlourish(rootMidi = null, chord = null) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const root = (Number.isFinite(rootMidi) ? rootMidi : this.currentRoot) + 24;
    const ch = chord && chord.length ? chord : this.currentChord;
    const seq = [0, ch[1] ?? 3, ch[2] ?? 7, 12];
    seq.forEach((st, idx) => {
      this._sfxTone(t + idx * 0.036, midiToFreq(root + st), 0.24, 0.085, 'sine');
    });
  }

  playLinkOpen(rootMidi = null, chord = null) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.01;
    const root = (Number.isFinite(rootMidi) ? rootMidi : this.currentRoot) + 24;
    const ch = chord && chord.length ? chord : this.currentChord;
    const notes = [0, ch[1] ?? 3, ch[2] ?? 7, 12, 12 + (ch[2] ?? 7)];
    notes.forEach((st, idx) => {
      this._sfxTone(t + idx * 0.05, midiToFreq(root + st), 0.30, 0.095, 'triangle');
    });
  }

  playLaneMove(enterDoor = false) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    if (enterDoor) {
      this._sfxTone(t, 440, 0.10, 0.08, 'sine', 880);
      this._sfxTone(t + 0.045, 660, 0.14, 0.075, 'triangle', 1080);
    } else {
      this._sfxTone(t, 320, 0.05, 0.05, 'sine', 470);
    }
  }

  playDash(dir = 1) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    this._sfxTone(t, dir > 0 ? 350 : 410, 0.06, 0.048, 'triangle', dir > 0 ? 740 : 600);
  }

  playResult(clear) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    const root = this.currentRoot + 24;
    const ch = this.currentChord;
    const seq = clear ? [0, ch[1] ?? 4, ch[2] ?? 7, 12, 12 + (ch[2] ?? 7)] : [ch[2] ?? 7, ch[1] ?? 3, 0];
    seq.forEach((st, idx) => {
      this._sfxTone(t + idx * 0.075, midiToFreq(root + st), clear ? 0.34 : 0.24, 0.10, clear ? 'triangle' : 'sine');
    });
  }

  playUI(kind = 'click') {
    if (this.muted) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + 0.002;
    if (kind === 'start') {
      this._sfxTone(t, 523.25, 0.085, 0.095, 'triangle');
      this._sfxTone(t + 0.05, 783.99, 0.14, 0.10, 'triangle');
    } else if (kind === 'back') {
      this._sfxTone(t, 520, 0.065, 0.07, 'sine', 340);
    } else {
      this._sfxTone(t, 660, 0.055, 0.07, 'triangle', 820);
    }
  }
}
