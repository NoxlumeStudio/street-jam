// Multi-genre procedural Web Audio synthesizer, mixer, and musical SFX engine for STREET JAM.
// Supports all 12 stage genres with common BPM/key/chord synchronization, A/B variant phrasing,
// sidechain ducking, stereo delay/reverb ambience, and key-matched sound effects.

const GENRE_PROFILES = {
  'エレクトロポップ': {
    id: 'electropop',
    kickPitch: 132, kickEnd: 40, kickDecay: 0.16, kickGain: 0.34,
    snareFreq: 1950, snareSnap: 210, clap: true,
    hatFreq: 8600, openHat: [6, 14],
    bassType: 'sawtooth', bassFilter: 760, bassSub: 0.45,
    synthType: 'sawtooth', synthDetune: 11, synthFilter: 2600,
    leadType: 'triangle', leadBright: 3800,
    duck: 0.34, reverbSend: 0.24, delaySend: 0.22
  },
  'ダンスポップ': {
    id: 'dancepop',
    kickPitch: 140, kickEnd: 44, kickDecay: 0.15, kickGain: 0.34,
    snareFreq: 2150, snareSnap: 230, clap: true,
    hatFreq: 9400, openHat: [2, 6, 10, 14],
    bassType: 'sawtooth', bassFilter: 920, bassSub: 0.4,
    synthType: 'triangle', synthDetune: 9, synthFilter: 3100,
    leadType: 'sine', leadBright: 4400,
    duck: 0.38, reverbSend: 0.26, delaySend: 0.24
  },
  'ハイパーポップ': {
    id: 'hyperpop',
    kickPitch: 168, kickEnd: 38, kickDecay: 0.14, kickGain: 0.38,
    snareFreq: 2800, snareSnap: 290, clap: true,
    hatFreq: 10500, openHat: [3, 11],
    bassType: 'sawtooth', bassFilter: 1350, bassSub: 0.55,
    synthType: 'square', synthDetune: 16, synthFilter: 3800,
    leadType: 'square', leadBright: 5200,
    duck: 0.46, reverbSend: 0.2, delaySend: 0.3
  },
  'チップチューン': {
    id: 'chiptune',
    kickPitch: 160, kickEnd: 46, kickDecay: 0.11, kickGain: 0.3,
    snareFreq: 2400, snareSnap: 260, clap: false,
    hatFreq: 7800, openHat: [],
    bassType: 'triangle', bassFilter: 1800, bassSub: 0.2,
    synthType: 'square', synthDetune: 4, synthFilter: 4400,
    leadType: 'square', leadBright: 5600,
    duck: 0.12, reverbSend: 0.1, delaySend: 0.14, chipArp: true
  },
  'ディスコ': {
    id: 'disco',
    kickPitch: 120, kickEnd: 48, kickDecay: 0.14, kickGain: 0.32,
    snareFreq: 1800, snareSnap: 195, clap: true,
    hatFreq: 8800, openHat: [2, 6, 10, 14],
    bassType: 'triangle', bassFilter: 1100, bassSub: 0.35,
    synthType: 'triangle', synthDetune: 8, synthFilter: 2400,
    leadType: 'sawtooth', leadBright: 3200,
    duck: 0.24, reverbSend: 0.28, delaySend: 0.18, discoStrings: true
  },
  'フューチャーファンク': {
    id: 'futurefunk',
    kickPitch: 136, kickEnd: 43, kickDecay: 0.16, kickGain: 0.36,
    snareFreq: 2050, snareSnap: 225, clap: true,
    hatFreq: 9200, openHat: [2, 6, 10, 14],
    bassType: 'sawtooth', bassFilter: 1150, bassSub: 0.45,
    synthType: 'sawtooth', synthDetune: 13, synthFilter: 2800,
    leadType: 'sawtooth', leadBright: 3600,
    duck: 0.48, reverbSend: 0.26, delaySend: 0.25, discoStrings: true
  },
  'ヒップホップ': {
    id: 'hiphop',
    kickPitch: 112, kickEnd: 35, kickDecay: 0.22, kickGain: 0.38,
    snareFreq: 1550, snareSnap: 175, clap: false,
    hatFreq: 7200, openHat: [14],
    bassType: 'sine', bassFilter: 480, bassSub: 0.7,
    synthType: 'sine', synthDetune: 6, synthFilter: 1650,
    leadType: 'triangle', leadBright: 2400,
    duck: 0.22, reverbSend: 0.3, delaySend: 0.22, warmRhodes: true
  },
  'ブレイクビーツ': {
    id: 'breakbeats',
    kickPitch: 130, kickEnd: 42, kickDecay: 0.15, kickGain: 0.36,
    snareFreq: 2100, snareSnap: 240, clap: false,
    hatFreq: 8600, openHat: [6, 14],
    bassType: 'sawtooth', bassFilter: 980, bassSub: 0.55,
    synthType: 'sawtooth', synthDetune: 14, synthFilter: 2500,
    leadType: 'sawtooth', leadBright: 3500,
    duck: 0.26, reverbSend: 0.2, delaySend: 0.24, breakGhost: true
  },
  'UKガラージ': {
    id: 'ukgarage',
    kickPitch: 122, kickEnd: 38, kickDecay: 0.17, kickGain: 0.35,
    snareFreq: 2250, snareSnap: 255, clap: true,
    hatFreq: 9600, openHat: [5, 13],
    bassType: 'sine', bassFilter: 620, bassSub: 0.72,
    synthType: 'triangle', synthDetune: 7, synthFilter: 1950,
    leadType: 'sine', leadBright: 2900,
    duck: 0.32, reverbSend: 0.3, delaySend: 0.26, warmRhodes: true
  },
  'ハウス': {
    id: 'house',
    kickPitch: 134, kickEnd: 42, kickDecay: 0.17, kickGain: 0.36,
    snareFreq: 1980, snareSnap: 215, clap: true,
    hatFreq: 9500, openHat: [2, 6, 10, 14],
    bassType: 'sawtooth', bassFilter: 720, bassSub: 0.5,
    synthType: 'sawtooth', synthDetune: 12, synthFilter: 2300,
    leadType: 'triangle', leadBright: 3400,
    duck: 0.44, reverbSend: 0.28, delaySend: 0.25
  },
  'テクノ': {
    id: 'techno',
    kickPitch: 152, kickEnd: 37, kickDecay: 0.18, kickGain: 0.38,
    snareFreq: 2400, snareSnap: 200, clap: true,
    hatFreq: 10200, openHat: [2, 6, 10, 14],
    bassType: 'sawtooth', bassFilter: 1180, bassSub: 0.52,
    synthType: 'sawtooth', synthDetune: 15, synthFilter: 3200,
    leadType: 'sawtooth', leadBright: 4200,
    duck: 0.48, reverbSend: 0.26, delaySend: 0.32, acidBass: true
  },
  'フェスティバル・エレクトロ': {
    id: 'festival',
    kickPitch: 145, kickEnd: 39, kickDecay: 0.17, kickGain: 0.38,
    snareFreq: 2150, snareSnap: 230, clap: true,
    hatFreq: 9600, openHat: [2, 6, 10, 14],
    bassType: 'sawtooth', bassFilter: 1050, bassSub: 0.52,
    synthType: 'sawtooth', synthDetune: 15, synthFilter: 3300,
    leadType: 'sawtooth', leadBright: 4500,
    duck: 0.44, reverbSend: 0.3, delaySend: 0.28
  }
};

const midiToFreq = n => 440 * (2 ** ((n - 69) / 12));

export class Music {
  constructor() {
    this.ctx = null;
    this.bus = null;
    this.musicBus = null;
    this.duckBus = null;
    this.sfxBus = null;
    this.delayIn = null;
    this.reverbIn = null;
    this.noise = null;
    this.muted = false;
    this.currentRoot = 45;
    this.currentChord = [0, 3, 7];
    this.roleLevels = { DRUM: 0, BASS: 0, SYNTH: 0, MELODY: 0, PERC: 0, VOICE: 0, HARM: 0, AUX: 0 };
  }

  ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx && AudioCtx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  async ensureUIReady(muted = false) {
    this.muted = muted;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try { await ctx.resume(); } catch { return false; }
    }
    if (!this.sfxBus) {
      this._buildGraph(muted);
    }
    return true;
  }

  _buildGraph(muted) {
    const ctx = this.ctx;
    if (!ctx) return;

    this.bus = ctx.createGain();
    this.bus.gain.value = muted ? 0 : 0.82;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -13;
    comp.knee.value = 14;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;
    this.comp = comp;

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.78;
    this.sfxBus.connect(comp);
    comp.connect(this.bus);
    this.bus.connect(ctx.destination);

    // Precompute room reverb impulse once for instant clean subgraph rebuilds
    const len = Math.floor(ctx.sampleRate * 0.75);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.7);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    this._reverbIR = ir;

    // White noise buffer (0.5s)
    this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    this._buildMusicSubgraph();
  }

  _buildMusicSubgraph() {
    const ctx = this.ctx;
    if (!ctx || !this.comp) return;
    this._teardownMusicSubgraph();

    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.86;

    this.duckBus = ctx.createGain();
    this.duckBus.gain.value = 1.0;

    // Rhythmic stereo-feel delay
    this.delayIn = ctx.createGain();
    this.delayIn.gain.value = 0.24;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.24;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 2800;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.3;
    this.delayIn.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(this.duckBus);
    this.delayNode = delay;
    this._delayFeedback = delayFeedback;

    // Synthetic bright room reverb impulse
    this.reverbIn = ctx.createGain();
    this.reverbIn.gain.value = 0.22;
    const convolver = ctx.createConvolver();
    if (this._reverbIR) convolver.buffer = this._reverbIR;
    const revFilter = ctx.createBiquadFilter();
    revFilter.type = 'highpass';
    revFilter.frequency.value = 260;
    this.reverbIn.connect(convolver);
    convolver.connect(revFilter);
    revFilter.connect(this.musicBus);
    this._reverbFilter = revFilter;

    this.duckBus.connect(this.musicBus);
    this.musicBus.connect(this.comp);
  }

  _teardownMusicSubgraph() {
    const nodes = [this.musicBus, this.duckBus, this.delayIn, this.delayNode, this._delayFeedback, this.reverbIn, this._reverbFilter];
    for (const node of nodes) {
      if (!node) continue;
      try { node.disconnect(); } catch {}
    }
    this.musicBus = null;
    this.duckBus = null;
    this.delayIn = null;
    this.delayNode = null;
    this._delayFeedback = null;
    this.reverbIn = null;
    this._reverbFilter = null;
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
      this.bus.gain.setTargetAtTime(muted ? 0 : 0.82, ctx.currentTime, 0.015);
    }
    this._resetLevels();
  }

  stopMusic() {
    this._resetLevels();
    if (this.musicBus && this.ctx) {
      try {
        this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicBus.gain.setValueAtTime(0, this.ctx.currentTime);
      } catch {}
    }
    // Detach delay/reverb/music bus immediately so no scheduled notes or feedback tails bleed into retry/next stage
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
    if (this.bus && this.ctx) {
      this.bus.gain.setTargetAtTime(on ? 0 : 0.82, this.ctx.currentTime, 0.015);
    }
  }

  _profileFor(config, sectionIndex) {
    if (config.genre === 'フェスティバル・エレクトロ') {
      const cycle = ['エレクトロポップ', 'チップチューン', 'UKガラージ', 'フェスティバル・エレクトロ'];
      return GENRE_PROFILES[cycle[sectionIndex % cycle.length]];
    }
    return GENRE_PROFILES[config.genre] || GENRE_PROFILES['エレクトロポップ'];
  }

  // --- Instruments ---

  _kick(t, p, accent = 1) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(p.kickPitch, t);
    o.frequency.exponentialRampToValueAtTime(p.kickEnd, t + 0.055);
    o.frequency.exponentialRampToValueAtTime(Math.max(28, p.kickEnd * 0.8), t + p.kickDecay);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p.kickGain * accent, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.kickDecay + 0.02);

    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + p.kickDecay + 0.03);

    // Click transient for punch
    const click = a.createOscillator();
    const cg = a.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(900, t);
    click.frequency.exponentialRampToValueAtTime(140, t + 0.018);
    cg.gain.setValueAtTime(0.11 * accent, t);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);
    click.connect(cg).connect(this.musicBus);
    click.start(t);
    click.stop(t + 0.025);

    // Musical sidechain ducking on the harmonic bus
    if (p.duck > 0 && this.duckBus) {
      const target = Math.max(0.42, 1 - p.duck);
      this.duckBus.gain.setValueAtTime(target, t);
      this.duckBus.gain.linearRampToValueAtTime(1.0, t + 0.16);
    }
  }

  _snare(t, p, variant = 0, gainScale = 1) {
    const a = this.ctx;
    // Noise snap
    const src = a.createBufferSource();
    src.buffer = this.noise;
    const hp = a.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = variant ? p.snareFreq * 1.25 : p.snareFreq;
    hp.Q.value = variant ? 1.8 : 1.05;
    const ng = a.createGain();
    const dur = variant ? 0.11 : 0.15;
    ng.gain.setValueAtTime(0.24 * gainScale, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(hp).connect(ng);
    ng.connect(this.musicBus);
    ng.connect(this.reverbIn);
    src.start(t);
    src.stop(t + dur + 0.01);

    // Body tone
    const body = a.createOscillator();
    const bg = a.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(variant ? p.snareSnap * 1.3 : p.snareSnap, t);
    body.frequency.exponentialRampToValueAtTime(105, t + 0.065);
    bg.gain.setValueAtTime(0.16 * gainScale, t);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    body.connect(bg).connect(this.musicBus);
    body.start(t);
    body.stop(t + 0.085);

    // Optional layered handclap
    if (p.clap && gainScale > 0.7) {
      for (const offset of [0.008, 0.017]) {
        const cs = a.createBufferSource();
        cs.buffer = this.noise;
        const cf = a.createBiquadFilter();
        cf.type = 'bandpass';
        cf.frequency.value = 1450;
        cf.Q.value = 2.0;
        const cg = a.createGain();
        cg.gain.setValueAtTime(0.09 * gainScale, t + offset);
        cg.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.065);
        cs.connect(cf).connect(cg).connect(this.musicBus);
        cs.start(t + offset);
        cs.stop(t + offset + 0.07);
      }
    }
  }

  _hat(t, p, open = false, vol = 0.07) {
    const a = this.ctx;
    const src = a.createBufferSource();
    src.buffer = this.noise;
    const f = a.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = p.hatFreq;
    const g = a.createGain();
    const dur = open ? 0.14 : 0.036;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.musicBus);
    src.start(t);
    src.stop(t + dur + 0.01);
  }

  _bass(t, midi, dur, p, variant = 0) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const o = a.createOscillator();
    const sub = a.createOscillator();
    const filter = a.createBiquadFilter();
    const g = a.createGain();

    o.type = variant ? (p.bassType === 'sawtooth' ? 'square' : 'sawtooth') : p.bassType;
    o.frequency.setValueAtTime(freq, t);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, t);

    filter.type = 'lowpass';
    const peakCut = (p.acidBass || variant) ? p.bassFilter * 2.1 : p.bassFilter * 1.45;
    filter.Q.value = p.acidBass ? 7.5 : variant ? 3.8 : 1.6;
    filter.frequency.setValueAtTime(peakCut, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, p.bassFilter * 0.55), t + dur);

    const subGain = a.createGain();
    subGain.gain.value = p.bassSub;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.17, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);

    o.connect(filter);
    sub.connect(subGain).connect(filter);
    filter.connect(g).connect(this.duckBus);
    o.start(t);
    sub.start(t);
    o.stop(t + dur + 0.04);
    sub.stop(t + dur + 0.04);
  }

  _synthChord(t, rootMidi, chord, dur, p, variant = 0) {
    const a = this.ctx;
    const notes = variant ? [...chord, 10] : chord;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(p.synthFilter * (variant ? 1.25 : 1.0), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, p.synthFilter * 0.42), t + dur);
    filter.Q.value = p.warmRhodes ? 1.0 : 2.2;

    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.075 / Math.sqrt(notes.length), t + (p.warmRhodes ? 0.012 : 0.016));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

    filter.connect(g);
    g.connect(this.duckBus);
    g.connect(this.reverbIn);
    if (p.delaySend > 0.18) g.connect(this.delayIn);

    for (const semitone of notes) {
      const freq = midiToFreq(rootMidi + 12 + semitone);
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

  _lead(t, midi, dur, p, waveOverride, variant = 0) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const o1 = a.createOscillator();
    const o2 = a.createOscillator();
    const filter = a.createBiquadFilter();
    const g = a.createGain();

    const type = waveOverride || p.leadType;
    o1.type = type;
    o2.type = variant ? 'square' : 'triangle';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * (variant ? 2 : 1), t);
    o2.detune.setValueAtTime(7, t);

    const o2g = a.createGain();
    o2g.gain.value = variant ? 0.25 : 0.4;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(p.leadBright, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(850, p.leadBright * 0.45), t + dur);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.088, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);

    o1.connect(filter);
    o2.connect(o2g).connect(filter);
    filter.connect(g);
    g.connect(this.duckBus);
    g.connect(this.delayIn);
    g.connect(this.reverbIn);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  _perc(t, p, variant = 0) {
    const a = this.ctx;
    // Metallic rim / cowbell / shaker hit
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = variant ? 'square' : 'triangle';
    const base = variant ? 680 : 440;
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 0.48, t + 0.075);
    g.gain.setValueAtTime(0.075, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    o.connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 0.09);

    const src = a.createBufferSource();
    src.buffer = this.noise;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = variant ? 4600 : 3300;
    bp.Q.value = 2.6;
    const ng = a.createGain();
    ng.gain.setValueAtTime(0.095, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
    src.connect(bp).connect(ng).connect(this.musicBus);
    src.start(t);
    src.stop(t + 0.07);
  }

  _voiceChop(t, midi, variant = 0) {
    const a = this.ctx;
    const freq = midiToFreq(midi);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.linearRampToValueAtTime(freq * (variant ? 1.06 : 0.94), t + 0.16);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.085, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);

    const formants = variant ? [620, 1480, 2600] : [780, 1280, 2450];
    for (const f of formants) {
      const filter = a.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = f;
      filter.Q.value = 4.6;
      o.connect(filter).connect(g);
    }
    g.connect(this.duckBus);
    g.connect(this.reverbIn);
    g.connect(this.delayIn);
    o.start(t);
    o.stop(t + 0.23);
  }

  _padHarm(t, rootMidi, chord, dur, p) {
    const a = this.ctx;
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.048, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = p.discoStrings ? 2600 : 1850;
    filter.connect(g);
    g.connect(this.duckBus);
    g.connect(this.reverbIn);

    for (const st of [...chord, 12]) {
      const o = a.createOscillator();
      o.type = p.discoStrings ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(midiToFreq(rootMidi + 12 + st), t);
      o.detune.setValueAtTime((Math.random() - 0.5) * 10, t);
      o.connect(filter);
      o.start(t);
      o.stop(t + dur + 0.04);
    }
  }

  _auxSparkle(t, midi, variant = 0) {
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = variant ? 'sine' : 'triangle';
    o.frequency.setValueAtTime(midiToFreq(midi), t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g);
    g.connect(this.duckBus);
    g.connect(this.delayIn);
    o.start(t);
    o.stop(t + 0.16);
  }

  // --- Sequencer step ---

  schedule(i, t, parts, config, liveLinks, routeStyle = '', stageCtx = null) {
    if (!this.bus || !this.musicBus || !this.duckBus || !this.ctx) return;

    const bar = config.beatsPerBar * 4;
    const b = i % bar;
    const barIndex = Math.floor(i / bar) % config.loopBars;
    const [offset, chord] = config.chords[barIndex];
    const stageNum = stageCtx?.stageNumber || 0;
    const openedCount = stageCtx?.openedCount ?? liveLinks ?? 0;

    // Stage 12 ties each area gate to its district's musical style, then cycles a 4-district medley in the final venue!
    let sectionIndex = config.sections
      ? Math.floor((barIndex * config.sections.length) / config.loopBars)
      : 0;
    if (stageNum === 12 && config.sections) {
      sectionIndex = openedCount >= 3
        ? Math.floor(barIndex / 2) % config.sections.length
        : Math.min(config.sections.length - 1, openedCount);
    }
    const section = config.sections?.[sectionIndex];
    const baseProfile = this._profileFor(config, sectionIndex);
    // Subtle route-flavored arrangement coloration + long-stage escalation (STAGE 06 chorus / STAGE 11 district build / STAGE 12 finale)
    let p = routeStyle === 'club'
      ? { ...baseProfile, kickGain: baseProfile.kickGain * 1.1, bassFilter: baseProfile.bassFilter * 1.22, duck: Math.min(0.54, baseProfile.duck + 0.08) }
      : routeStyle === 'boss'
        ? { ...baseProfile, synthType: 'square', bassFilter: baseProfile.bassFilter * 1.35, leadBright: baseProfile.leadBright * 1.15 }
        : routeStyle === 'mellow'
          ? { ...baseProfile, synthFilter: baseProfile.synthFilter * 0.82, reverbSend: Math.min(0.38, baseProfile.reverbSend + 0.08) }
          : { ...baseProfile };

    if (stageNum === 11) {
      // Progressive techno filter & intensity build-up across West -> Signal Tower -> East District Link
      const intensity = Math.min(1, openedCount * 0.4 + (Object.keys(parts).length * 0.1));
      p.synthFilter = Math.round(p.synthFilter * (0.82 + intensity * 0.55));
      p.bassFilter = Math.round(p.bassFilter * (0.88 + intensity * 0.35));
      p.leadBright = Math.round(p.leadBright * (0.9 + intensity * 0.32));
    } else if (stageNum === 6 && openedCount >= 2) {
      // Stage 06 chorus glow: open up synth & reverb when the Dance Plaza chorus unlocks
      p.synthFilter = Math.round(p.synthFilter * 1.25);
      p.reverbSend = Math.min(0.36, p.reverbSend + 0.08);
    } else if (stageNum === 12 && openedCount >= 3) {
      // Stage 12 Final Festival medley climax
      p.kickGain = Math.min(0.6, p.kickGain * 1.08);
      p.leadBright = Math.round(p.leadBright * 1.2);
      p.delaySend = Math.min(0.34, p.delaySend + 0.06);
    }

    const root = config.tonic + offset;
    this.currentRoot = root;
    this.currentChord = chord;

    // Sync delay time to dotted-eighth of current BPM
    const stepSec = 15 / config.bpm;
    if (this.delayNode) {
      this.delayNode.delayTime.setValueAtTime(Math.min(0.9, stepSec * 3), t);
    }
    if (this.delayIn) this.delayIn.gain.setValueAtTime(p.delaySend, t);
    if (this.reverbIn) this.reverbIn.gain.setValueAtTime(p.reverbSend, t);

    const motif = [...chord, 12];
    const kicks = section?.kick ?? config.kick;

    // Foundation pulse (always audible as street heartbeat)
    if (kicks.includes(b)) {
      this._kick(t, p, parts.DRUM ? 1.05 : 0.72);
      if (parts.DRUM) this.roleLevels.DRUM = 1;
    }
    if (config.hat.includes(b) || (routeStyle === 'club' && (b === 3 || b === 11))) {
      const open = (p.openHat.includes(b) || (routeStyle === 'club' && b === 10)) && (parts.DRUM || parts.PERC);
      this._hat(t, p, open, parts.DRUM ? 0.078 : 0.046);
    }

    // DRUM part (A = standard punchy groove, B = syncopated rim/fill groove)
    if (parts.DRUM) {
      const v = parts.DRUM.variant ? 1 : 0;
      if (b === 4 || b === bar - 4) {
        this._snare(t, p, v, 1.0);
        this.roleLevels.DRUM = 1;
      }
      if ((p.breakGhost || routeStyle === 'boss') && (b === 7 || b === 9 || b === 15)) {
        this._snare(t, p, 1, 0.44);
      }
      if ((v || routeStyle === 'club' ? [3, 10, 14] : [7, 15]).includes(b)) {
        this._kick(t, p, 0.64);
        this.roleLevels.DRUM = Math.max(this.roleLevels.DRUM, 0.78);
      }
    }

    // BASS part (A = driving root/octave, B = funky syncopated fifth/seventh)
    if (parts.BASS) {
      const v = parts.BASS.variant ? 1 : 0;
      const shifted = (b + (v ? 1 : 0)) % bar;
      if (config.bass.includes(shifted)) {
        const jump = v
          ? (b % 4 === 2 ? chord[1] : b === 14 ? 12 : 0)
          : (b === 14 || b === 6 ? 12 : 0);
        this._bass(t, root - 12 + jump, stepSec * (v ? 1.5 : 1.8), p, v);
        this.roleLevels.BASS = 1;
      }
    }

    // SYNTH part (A = rich chord stabs, B = shimmering rhythmic arpeggio)
    if (parts.SYNTH) {
      const v = parts.SYNTH.variant ? 1 : 0;
      if (p.chipArp || v || routeStyle === 'chip') {
        if (b % 2 === 0) {
          const note = chord[(b / 2 + barIndex) % chord.length];
          this._auxSparkle(t, root + 12 + note, 1);
          this.roleLevels.SYNTH = 0.85;
        }
        if (b % 8 === 5) {
          this._synthChord(t, root, chord, stepSec * 2.4, p, 1);
          this.roleLevels.SYNTH = 1;
        }
      } else if (b % 8 === 2 || b === 0) {
        this._synthChord(t, root, chord, stepSec * (b === 0 ? 3.2 : 2.2), p, 0);
        this.roleLevels.SYNTH = 1;
      }
    }

    // MELODY part (A = bright main hook, B = upbeat counter-melody octave)
    if (parts.MELODY) {
      const v = parts.MELODY.variant ? 1 : 0;
      const shifted = (b + (v ? 2 : 0)) % bar;
      if (config.lead.includes(shifted)) {
        const idx = (b + barIndex * 2 + (v ? 1 : 0)) % motif.length;
        const note = root + 24 + motif[idx] + (v && b >= 8 ? 5 : 0);
        this._lead(t, note, stepSec * 1.45, p, section?.wave ?? config.wave, v);
        this.roleLevels.MELODY = 1;
      }
    }

    // PERC part
    if (parts.PERC) {
      const v = parts.PERC.variant ? 1 : 0;
      if (b % 4 === (v ? 1 : 3) || ((v || routeStyle === 'club') && b === 14)) {
        this._perc(t, p, v);
        this.roleLevels.PERC = 1;
      }
    }

    // VOICE part (formant vocal chops locked to chord)
    if (parts.VOICE) {
      const v = parts.VOICE.variant ? 1 : 0;
      if (b === 7 || b === bar - 1 || ((v || routeStyle === 'club' || routeStyle === 'boss') && b === 11)) {
        const interval = b === 7 ? chord[2] : b === 11 ? chord[1] : 0;
        this._voiceChop(t, root + 12 + interval, v);
        this.roleLevels.VOICE = 1;
      }
    }

    // HARM part (lush warm chord pads / disco strings)
    if (parts.HARM && b % 8 === 0) {
      this._padHarm(t, root, chord, stepSec * 7.5, p);
      this.roleLevels.HARM = 1;
    }

    // AUX part (high stereo sparkle accents)
    if (parts.AUX && (b % 8 === 5 || b === 15)) {
      const v = parts.AUX.variant ? 1 : 0;
      this._auxSparkle(t, root + 24 + chord[(b + barIndex) % chord.length] + 12, v);
      this.roleLevels.AUX = 1;
    }

    // Live Music Link harmonic shimmer & long-stage climax accents
    if (liveLinks > 0 && b % 8 === 4) {
      this._auxSparkle(t, root + 24 + (liveLinks > 1 ? 12 : 7), 0);
    }
    if (stageNum === 6 && openedCount >= 2 && (b === 12 || b === 14)) {
      this._auxSparkle(t, root + 24 + (b === 14 ? 12 : chord[2]), 1);
    }
    if (stageNum === 11 && openedCount >= 2 && (b === 6 || b === 14)) {
      this._hat(t, p, true, 0.065);
    }
    if (stageNum === 12 && openedCount >= 3 && (b === 0 || b === 8)) {
      this._auxSparkle(t, root + 24 + chord[(sectionIndex + (b === 8 ? 2 : 0)) % chord.length] + 12, 1);
    }
  }

  // --- Musical Sound Effects (Section 10) ---

  _sfxTone(t, freq, dur, vol, type = 'triangle', endFreq = freq) {
    if (!this.sfxBus || !this.ctx) return;
    const a = this.ctx;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  feedback(result, firstRestore = false, streak = 1, role = '', lane = -1) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    const root = this.currentRoot + 24;
    const chord = this.currentChord;
    const laneSteps = [0, chord[1] ?? 4, 12, chord[2] ?? 7, (chord[2] ?? 7) + 5];
    const laneOff = lane >= 0 && lane < 5 ? laneSteps[lane] : 12;
    const octaveBoost = streak >= 8 ? 12 : 0;

    if (result === 'MISS') {
      this._sfxTone(t, 165, 0.07, 0.11, 'triangle', 95);
      return;
    }

    // Distinct Pop'n musical pitch per lane (← ↓ SPACE ↑ → play a real chord melody!)
    if (result === 'PERFECT') {
      const f1 = midiToFreq(root + laneOff + octaveBoost);
      const f2 = midiToFreq(root + laneOff + 7 + octaveBoost);
      this._sfxTone(t, f1, 0.14, 0.17, 'triangle');
      this._sfxTone(t + 0.02, f2, 0.19, 0.13, 'sine');
      if (streak >= 5) {
        this._sfxTone(t + 0.042, midiToFreq(root + laneOff + 12), 0.22, 0.1, 'sine');
      }
    } else {
      const f1 = midiToFreq(root + laneOff);
      this._sfxTone(t, f1, 0.11, 0.13, 'triangle');
    }

    // Instant role-flavored musical groove accent so every hit feels like playing the instrument live
    if (role === 'DRUM' || role === 'PERC') {
      this._sfxTone(t, 150, 0.08, 0.16, 'sine', 52);
    } else if (role === 'BASS') {
      const bassStep = [0, 3, 7, 5, 10][lane] ?? 0;
      this._sfxTone(t, midiToFreq(this.currentRoot + bassStep), 0.16, 0.16, 'sawtooth');
    } else if (role === 'SYNTH' || role === 'HARM') {
      this._sfxTone(t + 0.015, midiToFreq(root + laneOff + 4), 0.18, 0.1, 'triangle');
    } else if (role === 'MELODY' || role === 'VOICE') {
      this._sfxTone(t + 0.02, midiToFreq(root + 12 + laneOff), 0.16, 0.11, 'sine');
    }

    if (firstRestore) {
      // Phrase complete + Color bloom Pop'n fanfare arpeggio!
      [0, chord[1], chord[2], 12, 12 + chord[2]].forEach((st, idx) => {
        this._sfxTone(t + 0.025 + idx * 0.032, midiToFreq(root + st), 0.26, 0.11, 'sine');
      });
    }
  }

  playLinkOpen() {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    const root = this.currentRoot + 24;
    const notes = [0, this.currentChord[1], this.currentChord[2], 12, 12 + this.currentChord[2]];
    notes.forEach((st, idx) => {
      this._sfxTone(t + idx * 0.055, midiToFreq(root + st), 0.32, 0.12, 'triangle');
    });
  }

  playLaneMove(enterDoor = false) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    if (enterDoor) {
      this._sfxTone(t, 440, 0.11, 0.1, 'sine', 880);
      this._sfxTone(t + 0.05, 660, 0.15, 0.09, 'triangle', 1100);
    } else {
      this._sfxTone(t, 320, 0.055, 0.06, 'sine', 490);
    }
  }

  playDash(dir = 1) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.002;
    this._sfxTone(t, dir > 0 ? 360 : 420, 0.065, 0.055, 'triangle', dir > 0 ? 780 : 620);
  }

  playResult(clear) {
    if (!this.sfxBus || !this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    const root = this.currentRoot + 24;
    const seq = clear ? [0, 4, 7, 12, 16] : [7, 5, 3, 0];
    seq.forEach((st, idx) => {
      this._sfxTone(t + idx * 0.08, midiToFreq(root + st), clear ? 0.36 : 0.24, 0.13, clear ? 'triangle' : 'sine');
    });
  }

  playUI(kind = 'click') {
    if (this.muted) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxBus) return;
    const t = ctx.currentTime + 0.002;
    if (kind === 'start') {
      this._sfxTone(t, 523.25, 0.09, 0.11, 'triangle');
      this._sfxTone(t + 0.055, 783.99, 0.15, 0.12, 'triangle');
    } else if (kind === 'back') {
      this._sfxTone(t, 520, 0.07, 0.08, 'sine', 340);
    } else {
      this._sfxTone(t, 660, 0.06, 0.08, 'triangle', 820);
    }
  }
}
