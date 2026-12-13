// STREET JAM Ver.4.0 — Music-First Single Source of Truth (12 Full Original Songs, 20 Routes)
// Every musical event AND every playable note is compiled from one shared integer-tick timeline.
// 1 bar = 16 ticks (16th-note grid), 1 beat = 4 ticks, 4/4 time signature.

export const SONG_DATA_VERSION = '4.0.0';
export const CHART_VERSION = '4.0.0';
export const TICKS_PER_BEAT = 4;
export const TICKS_PER_BAR = 16;

// --- Chord & Scale Utilities ---
const MAJ = [0, 4, 7];
const MIN = [0, 3, 7];
const MAJ7 = [0, 4, 7, 11];
const MIN7 = [0, 3, 7, 10];
const SUS4 = [0, 5, 7];
const DOM7 = [0, 4, 7, 10];

// Distinct, musical 8-bar / 4-bar chord progressions per stage (offset from tonic, chord intervals)
const CHORD_BANKS = {
  // Stage 01: Bright Tokyo Electropop (Am -> F -> C -> G, with B-section lift F -> G -> Em -> Am)
  s01_a: [[0, MIN], [-4, MAJ], [3, MAJ], [-2, MAJ]],
  s01_b: [[-4, MAJ7], [-2, MAJ], [7, MIN7], [0, MIN7]],
  // Stage 02: Colorful Dance Pop in D minor (Dm -> Bb -> C -> Am / Gm -> Am -> Bb -> C)
  s02_a: [[0, MIN], [-4, MAJ], [-2, MAJ], [7, MIN]],
  s02_b: [[5, MIN7], [7, MIN7], [-4, MAJ7], [-2, MAJ]],
  // Stage 03: Hyperpop in C minor (Cm -> Ab -> Eb -> Bb / Fm -> Ab -> Bb -> G)
  s03_a: [[0, MIN], [-4, MAJ], [3, MAJ], [-2, MAJ]],
  s03_b: [[5, MIN], [-4, MAJ], [-2, MAJ], [7, MAJ]],
  // Stage 04: Chiptune in A minor (heroic game-stage progression Am -> G -> F -> E7 / F -> G -> Am -> C)
  s04_a: [[0, MIN], [-2, MAJ], [-4, MAJ], [7, MAJ]],
  s04_b: [[-4, MAJ], [-2, MAJ], [0, MIN], [3, MAJ]],
  // Stage 05: Disco in D minor (lush minor7 funk Dm7 -> Gm7 -> C7 -> Fmaj7 / Bbmaj7 -> Am7 -> Gm7 -> A7)
  s05_a: [[0, MIN7], [5, MIN7], [-2, DOM7], [3, MAJ7]],
  s05_b: [[-4, MAJ7], [7, MIN7], [5, MIN7], [7, DOM7]],
  // Stage 06: Future Funk in C minor (Cm7 -> Fm7 -> Bb7 -> Ebmaj7 / Abmaj7 -> G7 -> Cm7 -> Bb7)
  s06_a: [[0, MIN7], [5, MIN7], [-2, DOM7], [3, MAJ7]],
  s06_b: [[-4, MAJ7], [7, DOM7], [0, MIN7], [-2, DOM7]],
  // Stage 07: Hip Hop in A minor (boom-bap moody Am7 -> Dm7 -> Fmaj7 -> E7)
  s07_a: [[0, MIN7], [5, MIN7], [-4, MAJ7], [7, DOM7]],
  s07_b: [[5, MIN7], [0, MIN7], [-2, MAJ], [7, DOM7]],
  // Stage 08: Breakbeats in D minor (driving Dm -> C -> Bb -> C / F -> G -> Bb -> A)
  s08_a: [[0, MIN], [-2, MAJ], [-4, MAJ], [-2, MAJ]],
  s08_b: [[3, MAJ], [5, MAJ], [-4, MAJ], [7, MAJ]],
  // Stage 09: UK Garage in C minor (deep 2-step Cm7 -> Abmaj7 -> Fm7 -> Gm7)
  s09_a: [[0, MIN7], [-4, MAJ7], [5, MIN7], [7, MIN7]],
  s09_b: [[5, MIN7], [7, MIN7], [-4, MAJ7], [-2, SUS4]],
  // Stage 10: House in A minor (deep Tokyo night house Am7 -> Fmaj7 -> Dm7 -> Em7)
  s10_a: [[0, MIN7], [-4, MAJ7], [5, MIN7], [7, MIN7]],
  s10_b: [[5, MIN7], [-2, MAJ], [3, MAJ7], [7, MIN7]],
  // Stage 11: Techno in D minor (hypnotic modal drive Dm -> Dm -> Bb -> C / Dm -> F -> Gm -> A)
  s11_a: [[0, MIN], [0, MIN], [-4, MAJ], [-2, MAJ]],
  s11_b: [[0, MIN], [3, MAJ], [5, MIN], [7, MAJ]],
  // Stage 12: Final Festival Electropop Hybrid (unified A minor anthem across all 4 districts!)
  s12_a: [[0, MIN], [-4, MAJ], [3, MAJ], [-2, MAJ]],
  s12_b: [[-4, MAJ7], [-2, MAJ], [0, MIN7], [3, MAJ7]],
  s12_c: [[5, MIN7], [7, MIN7], [-4, MAJ7], [-2, MAJ]]
};

// --- Signature Main Motifs (scale-degree intervals relative to song tonic, 16-tick bar offsets) ---
// Every song has a memorable, singable 2-bar motif + variation B that evolves across sections!
const MOTIFS = {
  1: {
    a: [[0, 12], [3, 15], [6, 19], [8, 17], [10, 15], [12, 12], [14, 10], [16, 12], [20, 15], [22, 19], [24, 24], [28, 19]],
    b: [[0, 15], [4, 19], [6, 22], [8, 24], [12, 19], [14, 17], [16, 15], [20, 12], [24, 19], [26, 17], [28, 15], [30, 12]]
  },
  2: {
    a: [[0, 12], [2, 14], [4, 15], [8, 19], [10, 17], [12, 15], [16, 14], [18, 15], [20, 19], [24, 22], [26, 19], [28, 17]],
    b: [[0, 19], [2, 17], [4, 15], [6, 14], [8, 12], [12, 15], [16, 19], [20, 22], [24, 24], [28, 19]]
  },
  3: {
    a: [[0, 24], [4, 19], [6, 22], [8, 24], [12, 15], [16, 19], [20, 22], [24, 24], [26, 27], [28, 24]],
    b: [[0, 15], [2, 19], [4, 24], [8, 22], [12, 19], [16, 24], [20, 27], [24, 24], [28, 19]]
  },
  4: {
    a: [[0, 12], [2, 15], [4, 19], [6, 24], [8, 22], [10, 19], [12, 15], [16, 17], [18, 19], [20, 24], [24, 22], [28, 19]],
    b: [[0, 24], [2, 22], [4, 19], [6, 17], [8, 15], [10, 19], [12, 24], [16, 19], [20, 22], [24, 24], [28, 27]]
  },
  5: {
    a: [[0, 12], [4, 15], [6, 17], [8, 19], [12, 15], [16, 17], [20, 19], [22, 22], [24, 19], [28, 15]],
    b: [[2, 19], [6, 22], [8, 24], [12, 22], [14, 19], [16, 17], [20, 15], [24, 19], [28, 17]]
  },
  6: {
    a: [[0, 15], [3, 19], [6, 22], [8, 24], [12, 22], [14, 19], [16, 15], [19, 17], [22, 19], [24, 22], [28, 24]],
    b: [[0, 24], [4, 22], [6, 19], [8, 15], [12, 19], [16, 22], [20, 24], [24, 27], [28, 24]]
  },
  7: {
    a: [[0, 12], [6, 15], [8, 19], [12, 17], [14, 15], [16, 12], [22, 10], [24, 12], [28, 15]],
    b: [[2, 15], [6, 19], [10, 17], [14, 15], [16, 19], [22, 22], [24, 19], [28, 12]]
  },
  8: {
    a: [[0, 12], [3, 15], [6, 19], [8, 17], [11, 15], [14, 14], [16, 12], [20, 19], [24, 22], [28, 19]],
    b: [[0, 19], [3, 17], [6, 15], [8, 12], [12, 15], [16, 19], [19, 22], [24, 24], [28, 22]]
  },
  9: {
    a: [[0, 15], [3, 19], [7, 22], [10, 19], [14, 15], [16, 17], [19, 19], [23, 24], [26, 22], [30, 19]],
    b: [[0, 19], [4, 15], [7, 17], [10, 22], [14, 19], [16, 24], [20, 22], [24, 19], [28, 15]]
  },
  10: {
    a: [[0, 12], [6, 15], [8, 19], [14, 17], [16, 15], [22, 19], [24, 24], [28, 22], [30, 19]],
    b: [[0, 19], [6, 22], [8, 24], [14, 19], [16, 17], [20, 15], [24, 19], [28, 12]]
  },
  11: {
    a: [[0, 12], [2, 15], [4, 12], [6, 19], [8, 17], [10, 15], [12, 12], [16, 12], [18, 15], [20, 19], [24, 22], [28, 19]],
    b: [[0, 19], [2, 15], [4, 19], [6, 22], [8, 24], [12, 19], [16, 15], [20, 19], [24, 24], [28, 19]]
  },
  12: {
    // Unified Festival Hybrid: quotes Harajuku (12->15->19->17), Retro (12->15->19->24), Underground, Neon in A minor!
    a: [[0, 12], [3, 15], [6, 19], [8, 24], [12, 22], [14, 19], [16, 15], [20, 19], [24, 24], [26, 22], [28, 19]],
    b: [[0, 24], [4, 19], [6, 22], [8, 24], [12, 27], [16, 24], [20, 22], [24, 19], [26, 17], [28, 19]]
  }
};

// --- Stage Song Blueprints (Target Times: 31m30s total, Exact 4/8-bar phrasing) ---
export const SONG_SPECS = {
  1: {
    title: 'NEON CATWALK',
    genre: 'エレクトロポップ',
    bpm: 120,
    targetSeconds: 120,
    key: 'A minor',
    tonic: 45,
    swing: 0,
    chordsA: CHORD_BANKS.s01_a,
    chordsB: CHORD_BANKS.s01_b,
    totalBars: 60, // 60 * 2.0s = 120.0s (2:00)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.45 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 16, bank: 'A', intensity: 0.65 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 16, endBar: 24, bank: 'B', intensity: 0.78 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 24, endBar: 36, bank: 'A', intensity: 0.92 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 36, endBar: 44, bank: 'B', intensity: 0.55 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 44, endBar: 56, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 56, endBar: 60, bank: 'A', intensity: 0.5 }
    ],
    routeTimelines: {
      shop: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'shutter' },
        { kind: 'PLAY', startBar: 4, endBar: 12, objId: 'shutter', threshold: 0.5, label: 'シャッター・ビート' },
        { kind: 'MOVE', startBar: 12, endBar: 14, toObjId: 'neon' },
        { kind: 'PLAY', startBar: 14, endBar: 22, objId: 'neon', threshold: 0.5, linkCheck: ['mix'], label: 'ネオンベース・グルーヴ' },
        { kind: 'MOVE', startBar: 22, endBar: 24, toObjId: 'window', altObjId: 'shutter' },
        { kind: 'PLAY', startBar: 24, endBar: 36, objId: 'window', gateRequired: 'mix', altObjId: 'neon', altLinkCheck: ['mix'], threshold: 0.5, label: 'ショップの窓・メインメロディー' },
        { kind: 'PLAY', startBar: 36, endBar: 42, objId: 'shutter', altObjId: 'shutter', threshold: 0.45, isBreakdown: true, label: 'ブレイクダウン・セッション' },
        { kind: 'MOVE', startBar: 42, endBar: 44, toObjId: 'window', altObjId: 'shutter' },
        { kind: 'FINAL_JAM', startBar: 44, endBar: 56, objId: 'window', altObjId: 'shutter', roles: ['DRUM', 'BASS', 'MELODY'], label: 'FINAL JAM — MIX SHOP LIVE' },
        { kind: 'OUTRO', startBar: 56, endBar: 60, objId: 'window', altObjId: 'shutter' }
      ],
      club: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'machine' },
        { kind: 'PLAY', startBar: 4, endBar: 12, objId: 'machine', threshold: 0.5, label: '自販機・クラブシンセ' },
        { kind: 'MOVE', startBar: 12, endBar: 14, toObjId: 'cover' },
        { kind: 'PLAY', startBar: 14, endBar: 22, objId: 'cover', threshold: 0.5, linkCheck: ['club'], label: 'マンホール・パーカッション' },
        { kind: 'MOVE', startBar: 22, endBar: 24, toObjId: 'walker', altObjId: 'machine' },
        { kind: 'PLAY', startBar: 24, endBar: 36, objId: 'walker', gateRequired: 'club', altObjId: 'cover', altLinkCheck: ['club'], threshold: 0.5, label: 'クラブ通行人・ボーカルチョップ' },
        { kind: 'PLAY', startBar: 36, endBar: 42, objId: 'machine', altObjId: 'machine', threshold: 0.45, isBreakdown: true, label: 'クラブ・ブレイクダウン' },
        { kind: 'MOVE', startBar: 42, endBar: 44, toObjId: 'walker', altObjId: 'machine' },
        { kind: 'FINAL_JAM', startBar: 44, endBar: 56, objId: 'walker', altObjId: 'machine', roles: ['SYNTH', 'PERC', 'VOICE'], label: 'FINAL JAM — HARAJUKU CLUB' },
        { kind: 'OUTRO', startBar: 56, endBar: 60, objId: 'walker', altObjId: 'machine' }
      ]
    }
  },
  2: {
    title: 'RIBBON PARADE',
    genre: 'ダンスポップ',
    bpm: 124,
    targetSeconds: 135,
    key: 'D minor',
    tonic: 50,
    swing: 0,
    chordsA: CHORD_BANKS.s02_a,
    chordsB: CHORD_BANKS.s02_b,
    totalBars: 68, // 68 * 1.9355s = 131.61s (2:12)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.48 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 20, bank: 'A', intensity: 0.68 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 20, endBar: 28, bank: 'B', intensity: 0.8 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 28, endBar: 44, bank: 'A', intensity: 0.92 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 44, endBar: 48, bank: 'B', intensity: 0.56 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 48, endBar: 64, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 64, endBar: 68, bank: 'A', intensity: 0.5 }
    ],
    routeTimelines: {
      decora: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 12, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 12, endBar: 14, toObjId: 'b' },
        { kind: 'PLAY', startBar: 14, endBar: 22, objId: 'b', threshold: 0.5, linkCheck: ['decora'] },
        { kind: 'MOVE', startBar: 22, endBar: 24, toObjId: 'g', altObjId: 'c' },
        { kind: 'PLAY', startBar: 24, endBar: 34, objId: 'g', gateRequired: 'decora', altObjId: 'a', altLinkCheck: ['decora'], threshold: 0.5 },
        { kind: 'MOVE', startBar: 34, endBar: 36, toObjId: 'c' },
        { kind: 'PLAY', startBar: 36, endBar: 44, objId: 'c', threshold: 0.5 },
        { kind: 'PLAY', startBar: 44, endBar: 48, objId: 'b', isBreakdown: true, threshold: 0.45 },
        { kind: 'FINAL_JAM', startBar: 48, endBar: 64, objId: 'g', altObjId: 'c', roles: ['DRUM', 'SYNTH', 'HARM', 'PERC'] },
        { kind: 'OUTRO', startBar: 64, endBar: 68, objId: 'g', altObjId: 'c' }
      ],
      night: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'd' },
        { kind: 'PLAY', startBar: 4, endBar: 12, objId: 'd', threshold: 0.5 },
        { kind: 'MOVE', startBar: 12, endBar: 14, toObjId: 'e' },
        { kind: 'PLAY', startBar: 14, endBar: 22, objId: 'e', threshold: 0.5, linkCheck: ['night'] },
        { kind: 'MOVE', startBar: 22, endBar: 24, toObjId: 'h', altObjId: 'f' },
        { kind: 'PLAY', startBar: 24, endBar: 34, objId: 'h', gateRequired: 'night', altObjId: 'd', altLinkCheck: ['night'], threshold: 0.5 },
        { kind: 'MOVE', startBar: 34, endBar: 36, toObjId: 'f' },
        { kind: 'PLAY', startBar: 36, endBar: 44, objId: 'f', threshold: 0.5 },
        { kind: 'PLAY', startBar: 44, endBar: 48, objId: 'e', isBreakdown: true, threshold: 0.45 },
        { kind: 'FINAL_JAM', startBar: 48, endBar: 64, objId: 'h', altObjId: 'f', roles: ['BASS', 'MELODY', 'AUX', 'VOICE'] },
        { kind: 'OUTRO', startBar: 64, endBar: 68, objId: 'h', altObjId: 'f' }
      ]
    }
  },
  3: {
    title: 'SUGAR GLITCH',
    genre: 'ハイパーポップ',
    bpm: 148,
    targetSeconds: 135,
    key: 'C minor',
    tonic: 48,
    swing: 0,
    halftime: true,
    chordsA: CHORD_BANKS.s03_a,
    chordsB: CHORD_BANKS.s03_b,
    totalBars: 84, // 84 * 1.6216s = 136.22s (2:16)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.5 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 20, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 20, endBar: 32, bank: 'B', intensity: 0.84 },
      { id: 'drop', name: 'DROP', kind: 'DROP', startBar: 32, endBar: 48, bank: 'A', intensity: 0.96 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 48, endBar: 56, bank: 'B', intensity: 0.52 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 56, endBar: 76, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 76, endBar: 84, bank: 'A', intensity: 0.48 }
    ],
    routeTimelines: {
      sugar: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'b' },
        { kind: 'PLAY', startBar: 18, endBar: 30, objId: 'b', threshold: 0.5, linkCheck: ['sugar'] },
        { kind: 'MOVE', startBar: 30, endBar: 32, toObjId: 'd', altObjId: 'f' },
        { kind: 'PLAY', startBar: 32, endBar: 48, objId: 'd', gateRequired: 'sugar', altObjId: 'a', altLinkCheck: ['sugar'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 48, endBar: 54, objId: 'f', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'd', altObjId: 'f' },
        { kind: 'FINAL_JAM', startBar: 56, endBar: 76, objId: 'd', altObjId: 'f', roles: ['SYNTH', 'BASS', 'MELODY', 'VOICE'] },
        { kind: 'OUTRO', startBar: 76, endBar: 84, objId: 'd', altObjId: 'f' }
      ],
      soda: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'c' },
        { kind: 'PLAY', startBar: 18, endBar: 30, objId: 'c', threshold: 0.5, linkCheck: ['soda'] },
        { kind: 'MOVE', startBar: 30, endBar: 32, toObjId: 'e', altObjId: 'g' },
        { kind: 'PLAY', startBar: 32, endBar: 48, objId: 'e', gateRequired: 'soda', altObjId: 'a', altLinkCheck: ['soda'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 48, endBar: 54, objId: 'g', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'e', altObjId: 'g' },
        { kind: 'FINAL_JAM', startBar: 56, endBar: 76, objId: 'e', altObjId: 'g', roles: ['SYNTH', 'BASS', 'HARM', 'PERC'] },
        { kind: 'OUTRO', startBar: 76, endBar: 84, objId: 'e', altObjId: 'g' }
      ]
    }
  },
  4: {
    title: '8-BIT OVERDRIVE',
    genre: 'チップチューン',
    bpm: 128,
    targetSeconds: 150,
    key: 'A minor',
    tonic: 45,
    swing: 0,
    chordsA: CHORD_BANKS.s04_a,
    chordsB: CHORD_BANKS.s04_b,
    totalBars: 80, // 80 * 1.875s = 150.0s (2:30)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.52 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 20, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 20, endBar: 32, bank: 'B', intensity: 0.84 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 32, endBar: 48, bank: 'A', intensity: 0.94 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 48, endBar: 56, bank: 'B', intensity: 0.6 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 56, endBar: 72, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 72, endBar: 80, bank: 'A', intensity: 0.55 }
    ],
    routeTimelines: {
      pixel: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 14, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 14, endBar: 16, toObjId: 'b' },
        { kind: 'PLAY', startBar: 16, endBar: 26, objId: 'b', threshold: 0.5, linkCheck: ['pixel'] },
        { kind: 'MOVE', startBar: 26, endBar: 28, toObjId: 'd', altObjId: 'f' },
        { kind: 'PLAY', startBar: 28, endBar: 40, objId: 'd', gateRequired: 'pixel', altObjId: 'b', altLinkCheck: ['pixel'], threshold: 0.5 },
        { kind: 'MOVE', startBar: 40, endBar: 42, toObjId: 'f' },
        { kind: 'PLAY', startBar: 42, endBar: 54, objId: 'f', threshold: 0.5, linkCheck: ['pixel-live'] },
        { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'd', altObjId: 'f' },
        { kind: 'FINAL_JAM', startBar: 56, endBar: 72, objId: 'd', altObjId: 'f', roles: ['PERC', 'SYNTH', 'MELODY', 'DRUM'] },
        { kind: 'OUTRO', startBar: 72, endBar: 80, objId: 'd', altObjId: 'f' }
      ],
      boss: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 14, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 14, endBar: 16, toObjId: 'c' },
        { kind: 'PLAY', startBar: 16, endBar: 26, objId: 'c', threshold: 0.5, linkCheck: ['boss'] },
        { kind: 'MOVE', startBar: 26, endBar: 28, toObjId: 'e', altObjId: 'g' },
        { kind: 'PLAY', startBar: 28, endBar: 40, objId: 'e', gateRequired: 'boss', altObjId: 'c', altLinkCheck: ['boss'], threshold: 0.5 },
        { kind: 'MOVE', startBar: 40, endBar: 42, toObjId: 'g' },
        { kind: 'PLAY', startBar: 42, endBar: 54, objId: 'g', threshold: 0.5, linkCheck: ['boss-live'] },
        { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'e', altObjId: 'g' },
        { kind: 'FINAL_JAM', startBar: 56, endBar: 72, objId: 'e', altObjId: 'g', roles: ['PERC', 'SYNTH', 'VOICE', 'AUX'] },
        { kind: 'OUTRO', startBar: 72, endBar: 80, objId: 'e', altObjId: 'g' }
      ]
    }
  },
  5: {
    title: "VELVET GROOVE '79",
    genre: 'ディスコ',
    bpm: 116,
    targetSeconds: 150,
    key: 'D minor',
    tonic: 50,
    swing: 0.04,
    chordsA: CHORD_BANKS.s05_a,
    chordsB: CHORD_BANKS.s05_b,
    totalBars: 72, // 72 * 2.069s = 148.97s (2:29)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.5 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 20, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 20, endBar: 28, bank: 'B', intensity: 0.82 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 28, endBar: 44, bank: 'A', intensity: 0.94 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 44, endBar: 52, bank: 'B', intensity: 0.58 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 52, endBar: 68, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 68, endBar: 72, bank: 'A', intensity: 0.52 }
    ],
    routeTimelines: {
      dance: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'b' },
        { kind: 'PLAY', startBar: 18, endBar: 28, objId: 'b', threshold: 0.5, linkCheck: ['dance'] },
        { kind: 'MOVE', startBar: 28, endBar: 30, toObjId: 'd', altObjId: 'a' },
        { kind: 'PLAY', startBar: 30, endBar: 44, objId: 'd', gateRequired: 'dance', altObjId: 'b', altLinkCheck: ['dance'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 44, endBar: 50, objId: 'a', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 50, endBar: 52, toObjId: 'd', altObjId: 'a' },
        { kind: 'FINAL_JAM', startBar: 52, endBar: 68, objId: 'd', altObjId: 'a', roles: ['DRUM', 'BASS', 'MELODY'] },
        { kind: 'OUTRO', startBar: 68, endBar: 72, objId: 'd', altObjId: 'a' }
      ],
      records: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'c' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'c', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'b' },
        { kind: 'PLAY', startBar: 18, endBar: 28, objId: 'b', threshold: 0.5, linkCheck: ['records'] },
        { kind: 'MOVE', startBar: 28, endBar: 30, toObjId: 'e', altObjId: 'c' },
        { kind: 'PLAY', startBar: 30, endBar: 44, objId: 'e', gateRequired: 'records', altObjId: 'b', altLinkCheck: ['records'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 44, endBar: 50, objId: 'c', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 50, endBar: 52, toObjId: 'e', altObjId: 'c' },
        { kind: 'FINAL_JAM', startBar: 52, endBar: 68, objId: 'e', altObjId: 'c', roles: ['DRUM', 'BASS', 'MELODY'] },
        { kind: 'OUTRO', startBar: 68, endBar: 72, objId: 'e', altObjId: 'c' }
      ],
      lounge: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'c' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'c', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'f' },
        { kind: 'PLAY', startBar: 18, endBar: 28, objId: 'f', threshold: 0.5, linkCheck: ['lounge'] },
        { kind: 'MOVE', startBar: 28, endBar: 30, toObjId: 'g', altObjId: 'f' },
        { kind: 'PLAY', startBar: 30, endBar: 44, objId: 'g', gateRequired: 'lounge', altObjId: 'f', altLinkCheck: ['lounge'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 44, endBar: 50, objId: 'f', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 50, endBar: 52, toObjId: 'g', altObjId: 'f' },
        { kind: 'FINAL_JAM', startBar: 52, endBar: 68, objId: 'g', altObjId: 'f', roles: ['DRUM', 'BASS', 'HARM'] },
        { kind: 'OUTRO', startBar: 68, endBar: 72, objId: 'g', altObjId: 'f' }
      ]
    }
  },
  6: {
    title: 'PLAZA CHORUS',
    genre: 'フューチャーファンク',
    bpm: 122,
    targetSeconds: 165,
    key: 'C minor',
    tonic: 48,
    swing: 0.04,
    chordsA: CHORD_BANKS.s06_a,
    chordsB: CHORD_BANKS.s06_b,
    totalBars: 84, // 84 * 1.9672s = 165.25s (2:45)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.5 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 24, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 24, endBar: 38, bank: 'B', intensity: 0.85 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 38, endBar: 56, bank: 'A', intensity: 0.96 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 56, endBar: 60, bank: 'B', intensity: 0.56 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 60, endBar: 76, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 76, endBar: 84, bank: 'A', intensity: 0.54 }
    ],
    linearTimeline: [
      { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
      { kind: 'PLAY', startBar: 4, endBar: 12, objId: 'a', threshold: 0.5 },
      { kind: 'MOVE', startBar: 12, endBar: 14, toObjId: 'b' },
      { kind: 'PLAY', startBar: 14, endBar: 22, objId: 'b', threshold: 0.5 },
      { kind: 'MOVE', startBar: 22, endBar: 24, toObjId: 'c' },
      { kind: 'PLAY', startBar: 24, endBar: 32, objId: 'c', threshold: 0.5, linkCheck: ['sound'] },
      { kind: 'MOVE', startBar: 32, endBar: 34, toObjId: 'd', altObjId: 'f' },
      { kind: 'PLAY', startBar: 34, endBar: 44, objId: 'd', gateRequired: 'sound', altObjId: 'c', altLinkCheck: ['sound'], threshold: 0.5 },
      { kind: 'MOVE', startBar: 44, endBar: 46, toObjId: 'f' },
      { kind: 'PLAY', startBar: 46, endBar: 54, objId: 'f', threshold: 0.5, linkCheck: ['dance'] },
      { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'e', altObjId: 'g' },
      // Chorus Spotlight on 住民コーラス (e) + Breakdown into Final Jam!
      { kind: 'PLAY', startBar: 56, endBar: 60, objId: 'e', gateRequired: 'dance', altObjId: 'g', altLinkCheck: ['dance'], threshold: 0.45, isBreakdown: true, label: '住民コーラス・コール＆レスポンス' },
      { kind: 'FINAL_JAM', startBar: 60, endBar: 76, objId: 'e', altObjId: 'g', roles: ['DRUM', 'BASS', 'SYNTH', 'MELODY', 'PERC', 'HARM'] },
      { kind: 'OUTRO', startBar: 76, endBar: 84, objId: 'e', altObjId: 'g' }
    ]
  },
  7: {
    title: 'CONCRETE BOUNCE',
    genre: 'ヒップホップ',
    bpm: 96,
    targetSeconds: 150,
    key: 'A minor',
    tonic: 45,
    swing: 0.16,
    chordsA: CHORD_BANKS.s07_a,
    chordsB: CHORD_BANKS.s07_b,
    totalBars: 60, // 60 * 2.5s = 150.0s (2:30)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.5 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 16, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 16, endBar: 24, bank: 'B', intensity: 0.82 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 24, endBar: 36, bank: 'A', intensity: 0.94 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 36, endBar: 44, bank: 'B', intensity: 0.58 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 44, endBar: 56, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 56, endBar: 60, bank: 'A', intensity: 0.5 }
    ],
    routeTimelines: {
      mural: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 14, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 14, endBar: 16, toObjId: 'b' },
        { kind: 'PLAY', startBar: 16, endBar: 24, objId: 'b', threshold: 0.5, linkCheck: ['mural'] },
        { kind: 'MOVE', startBar: 24, endBar: 26, toObjId: 'e', altObjId: 'a' },
        { kind: 'PLAY', startBar: 26, endBar: 36, objId: 'e', gateRequired: 'mural', altObjId: 'b', altLinkCheck: ['mural'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 36, endBar: 42, objId: 'a', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 42, endBar: 44, toObjId: 'e', altObjId: 'a' },
        { kind: 'FINAL_JAM', startBar: 44, endBar: 56, objId: 'e', altObjId: 'a', roles: ['DRUM', 'BASS', 'MELODY'] },
        { kind: 'OUTRO', startBar: 56, endBar: 60, objId: 'e', altObjId: 'a' }
      ],
      under: [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'c' },
        { kind: 'PLAY', startBar: 4, endBar: 14, objId: 'c', threshold: 0.5 },
        { kind: 'MOVE', startBar: 14, endBar: 16, toObjId: 'd' },
        { kind: 'PLAY', startBar: 16, endBar: 24, objId: 'd', threshold: 0.5, linkCheck: ['under'] },
        { kind: 'MOVE', startBar: 24, endBar: 26, toObjId: 'f', altObjId: 'c' },
        { kind: 'PLAY', startBar: 26, endBar: 36, objId: 'f', gateRequired: 'under', altObjId: 'd', altLinkCheck: ['under'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 36, endBar: 42, objId: 'g', gateRequired: 'under', altObjId: 'c', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 42, endBar: 44, toObjId: 'f', altObjId: 'c' },
        { kind: 'FINAL_JAM', startBar: 44, endBar: 56, objId: 'f', altObjId: 'c', roles: ['PERC', 'SYNTH', 'VOICE', 'AUX'] },
        { kind: 'OUTRO', startBar: 56, endBar: 60, objId: 'f', altObjId: 'c' }
      ]
    }
  },
  8: {
    title: 'RAIL BREAKER',
    genre: 'ブレイクビーツ',
    bpm: 136,
    targetSeconds: 150,
    key: 'D minor',
    tonic: 50,
    swing: 0.05,
    chordsA: CHORD_BANKS.s08_a,
    chordsB: CHORD_BANKS.s08_b,
    totalBars: 84, // 84 * 1.7647s = 148.24s (2:28)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.55 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 20, bank: 'A', intensity: 0.76 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 20, endBar: 36, bank: 'B', intensity: 0.86 },
      { id: 'drop', name: 'DROP', kind: 'DROP', startBar: 36, endBar: 50, bank: 'A', intensity: 0.96 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 50, endBar: 56, bank: 'B', intensity: 0.6 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 56, endBar: 76, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 76, endBar: 84, bank: 'A', intensity: 0.52 }
    ],
    linearTimeline: [
      { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
      { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'a', threshold: 0.5 },
      { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'd' },
      { kind: 'PLAY', startBar: 18, endBar: 28, objId: 'd', threshold: 0.5 },
      { kind: 'MOVE', startBar: 28, endBar: 30, toObjId: 'e' },
      { kind: 'PLAY', startBar: 30, endBar: 38, objId: 'e', threshold: 0.5, linkCheck: ['park'] },
      { kind: 'MOVE', startBar: 38, endBar: 40, toObjId: 'f', altObjId: 'b' },
      { kind: 'PLAY', startBar: 40, endBar: 50, objId: 'f', gateRequired: 'park', altObjId: 'e', altLinkCheck: ['park'], threshold: 0.5 },
      { kind: 'PLAY', startBar: 50, endBar: 54, objId: 'b', isBreakdown: true, threshold: 0.45 },
      { kind: 'MOVE', startBar: 54, endBar: 56, toObjId: 'f', altObjId: 'b' },
      { kind: 'FINAL_JAM', startBar: 56, endBar: 76, objId: 'f', altObjId: 'b', roles: ['DRUM', 'PERC', 'BASS', 'HARM', 'SYNTH'] },
      { kind: 'OUTRO', startBar: 76, endBar: 84, objId: 'f', altObjId: 'b' }
    ]
  },
  9: {
    title: 'SUBTERRANEAN 2-STEP',
    genre: 'UKガラージ',
    bpm: 132,
    targetSeconds: 165,
    key: 'C minor',
    tonic: 48,
    swing: 0.14,
    chordsA: CHORD_BANKS.s09_a,
    chordsB: CHORD_BANKS.s09_b,
    totalBars: 92, // 92 * 1.8182s = 167.27s (2:47)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 4, bank: 'A', intensity: 0.5 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 4, endBar: 24, bank: 'A', intensity: 0.74 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 24, endBar: 36, bank: 'B', intensity: 0.86 },
      { id: 'drop', name: 'DROP', kind: 'DROP', startBar: 36, endBar: 56, bank: 'A', intensity: 0.96 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 56, endBar: 64, bank: 'B', intensity: 0.58 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 64, endBar: 84, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 84, endBar: 92, bank: 'A', intensity: 0.5 }
    ],
    routeTimelines: {
      'venue-a': [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'a' },
        { kind: 'PLAY', startBar: 4, endBar: 18, objId: 'a', threshold: 0.5 },
        { kind: 'MOVE', startBar: 18, endBar: 20, toObjId: 'c' },
        { kind: 'PLAY', startBar: 20, endBar: 34, objId: 'c', threshold: 0.5, linkCheck: ['venue-a'] },
        { kind: 'MOVE', startBar: 34, endBar: 36, toObjId: 'e', altObjId: 'g' },
        { kind: 'PLAY', startBar: 36, endBar: 52, objId: 'e', gateRequired: 'venue-a', altObjId: 'c', altLinkCheck: ['venue-a'], threshold: 0.5 },
        { kind: 'MOVE', startBar: 52, endBar: 54, toObjId: 'g' },
        { kind: 'PLAY', startBar: 54, endBar: 62, objId: 'g', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 62, endBar: 64, toObjId: 'e', altObjId: 'g' },
        { kind: 'FINAL_JAM', startBar: 64, endBar: 84, objId: 'e', altObjId: 'g', roles: ['BASS', 'DRUM', 'HARM', 'PERC'] },
        { kind: 'OUTRO', startBar: 84, endBar: 92, objId: 'e', altObjId: 'g' }
      ],
      'venue-b': [
        { kind: 'INTRO', startBar: 0, endBar: 4, objId: 'b' },
        { kind: 'PLAY', startBar: 4, endBar: 16, objId: 'b', threshold: 0.5 },
        { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'c' },
        { kind: 'PLAY', startBar: 18, endBar: 28, objId: 'c', threshold: 0.5 },
        { kind: 'MOVE', startBar: 28, endBar: 30, toObjId: 'd' },
        { kind: 'PLAY', startBar: 30, endBar: 42, objId: 'd', threshold: 0.5, linkCheck: ['venue-b'] },
        { kind: 'MOVE', startBar: 42, endBar: 44, toObjId: 'f', altObjId: 'h' },
        { kind: 'PLAY', startBar: 44, endBar: 56, objId: 'f', gateRequired: 'venue-b', altObjId: 'd', altLinkCheck: ['venue-b'], threshold: 0.5 },
        { kind: 'PLAY', startBar: 56, endBar: 62, objId: 'h', isBreakdown: true, threshold: 0.45 },
        { kind: 'MOVE', startBar: 62, endBar: 64, toObjId: 'f', altObjId: 'h' },
        { kind: 'FINAL_JAM', startBar: 64, endBar: 84, objId: 'f', altObjId: 'h', roles: ['BASS', 'DRUM', 'SYNTH', 'VOICE'] },
        { kind: 'OUTRO', startBar: 84, endBar: 92, objId: 'f', altObjId: 'h' }
      ]
    }
  },
  10: {
    title: 'MIDNIGHT CHROMA',
    genre: 'ハウス',
    bpm: 126,
    targetSeconds: 180,
    key: 'A minor',
    tonic: 45,
    swing: 0.03,
    chordsA: CHORD_BANKS.s10_a,
    chordsB: CHORD_BANKS.s10_b,
    totalBars: 96, // 96 * 1.9048s = 182.86s (3:03)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 8, bank: 'A', intensity: 0.48 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 8, endBar: 26, bank: 'A', intensity: 0.72 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 26, endBar: 44, bank: 'B', intensity: 0.85 },
      { id: 'chorus', name: 'CHORUS', kind: 'CHORUS', startBar: 44, endBar: 62, bank: 'A', intensity: 0.95 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 62, endBar: 68, bank: 'B', intensity: 0.56 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 68, endBar: 88, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 88, endBar: 96, bank: 'A', intensity: 0.52 }
    ],
    linearTimeline: [
      { kind: 'INTRO', startBar: 0, endBar: 8, objId: 'a' },
      { kind: 'PLAY', startBar: 8, endBar: 16, objId: 'a', threshold: 0.5 },
      { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'b' },
      { kind: 'PLAY', startBar: 18, endBar: 26, objId: 'b', threshold: 0.5, linkCheck: ['pink'] },
      { kind: 'MOVE', startBar: 26, endBar: 28, toObjId: 'e', altObjId: 'd' },
      { kind: 'PLAY', startBar: 28, endBar: 36, objId: 'e', gateRequired: 'pink', altObjId: 'b', altLinkCheck: ['pink'], threshold: 0.5 },
      { kind: 'MOVE', startBar: 36, endBar: 38, toObjId: 'c' },
      { kind: 'PLAY', startBar: 38, endBar: 46, objId: 'c', threshold: 0.5, linkCheck: ['cyan'] },
      { kind: 'MOVE', startBar: 46, endBar: 48, toObjId: 'f', altObjId: 'd' },
      { kind: 'PLAY', startBar: 48, endBar: 56, objId: 'f', gateRequired: 'cyan', altObjId: 'c', altLinkCheck: ['cyan'], threshold: 0.5, linkCheck: ['roof'] },
      { kind: 'MOVE', startBar: 56, endBar: 58, toObjId: 'g', altObjId: 'd' },
      { kind: 'PLAY', startBar: 58, endBar: 68, objId: 'g', gateRequired: 'roof', altObjId: 'd', altLinkCheck: ['roof'], threshold: 0.5, isBreakdown: true },
      { kind: 'FINAL_JAM', startBar: 68, endBar: 88, objId: 'g', altObjId: 'd', roles: ['BASS', 'AUX', 'SYNTH', 'HARM', 'DRUM'] },
      { kind: 'OUTRO', startBar: 88, endBar: 96, objId: 'g', altObjId: 'd' }
    ]
  },
  11: {
    title: 'SIGNAL CASCADE',
    genre: 'テクノ',
    bpm: 140,
    targetSeconds: 180,
    key: 'D minor',
    tonic: 50,
    swing: 0,
    chordsA: CHORD_BANKS.s11_a,
    chordsB: CHORD_BANKS.s11_b,
    totalBars: 104, // 104 * 1.7143s = 178.29s (2:58)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 8, bank: 'A', intensity: 0.52 },
      { id: 'groove', name: 'GROOVE', kind: 'GROOVE', startBar: 8, endBar: 28, bank: 'A', intensity: 0.74 },
      { id: 'buildup', name: 'BUILD UP', kind: 'BUILD UP', startBar: 28, endBar: 46, bank: 'B', intensity: 0.86 },
      { id: 'drop', name: 'DROP', kind: 'DROP', startBar: 46, endBar: 66, bank: 'A', intensity: 0.96 },
      { id: 'breakdown', name: 'BREAKDOWN', kind: 'BREAKDOWN', startBar: 66, endBar: 72, bank: 'B', intensity: 0.6 },
      { id: 'finaljam', name: 'FINAL JAM', kind: 'FINAL JAM', startBar: 72, endBar: 96, bank: 'A', intensity: 1.0 },
      { id: 'outro', name: 'OUTRO', kind: 'OUTRO', startBar: 96, endBar: 104, bank: 'A', intensity: 0.52 }
    ],
    linearTimeline: [
      { kind: 'INTRO', startBar: 0, endBar: 8, objId: 'a' },
      { kind: 'PLAY', startBar: 8, endBar: 20, objId: 'a', threshold: 0.5 },
      { kind: 'MOVE', startBar: 20, endBar: 22, toObjId: 'b' },
      { kind: 'PLAY', startBar: 22, endBar: 34, objId: 'b', threshold: 0.5, linkCheck: ['west'] },
      { kind: 'MOVE', startBar: 34, endBar: 36, toObjId: 'c', altObjId: 'g' },
      { kind: 'PLAY', startBar: 36, endBar: 48, objId: 'c', gateRequired: 'west', altObjId: 'b', altLinkCheck: ['west'], threshold: 0.5 },
      { kind: 'MOVE', startBar: 48, endBar: 50, toObjId: 'e' },
      { kind: 'PLAY', startBar: 50, endBar: 60, objId: 'e', threshold: 0.5, linkCheck: ['east'] },
      { kind: 'MOVE', startBar: 60, endBar: 62, toObjId: 'f', altObjId: 'g' },
      { kind: 'PLAY', startBar: 62, endBar: 72, objId: 'f', gateRequired: 'east', altObjId: 'g', altLinkCheck: ['east'], threshold: 0.5, isBreakdown: true },
      { kind: 'FINAL_JAM', startBar: 72, endBar: 96, objId: 'f', altObjId: 'g', roles: ['DRUM', 'SYNTH', 'MELODY', 'BASS', 'HARM'] },
      { kind: 'OUTRO', startBar: 96, endBar: 104, objId: 'f', altObjId: 'g' }
    ]
  },
  12: {
    title: 'UNITY ANTHEM',
    genre: 'フェスティバル・エレクトロ',
    bpm: 134,
    targetSeconds: 210,
    key: 'A minor',
    tonic: 45,
    swing: 0,
    chordsA: CHORD_BANKS.s12_a,
    chordsB: CHORD_BANKS.s12_b,
    chordsC: CHORD_BANKS.s12_c,
    totalBars: 116, // 116 * 1.791s = 207.76s (3:28)
    sections: [
      { id: 'intro', name: 'INTRO', kind: 'INTRO', startBar: 0, endBar: 8, bank: 'A', district: 0, intensity: 0.52 },
      { id: 'act1', name: 'ACT 1 — HARAJUKU', kind: 'GROOVE', startBar: 8, endBar: 26, bank: 'A', district: 0, intensity: 0.74 },
      { id: 'act2', name: 'ACT 2 — RETRO', kind: 'BUILD UP', startBar: 26, endBar: 40, bank: 'B', district: 1, intensity: 0.82 },
      { id: 'act3', name: 'ACT 3 — UNDERGROUND', kind: 'CHORUS', startBar: 40, endBar: 58, bank: 'C', district: 2, intensity: 0.88 },
      { id: 'act4', name: 'ACT 4 — NEON', kind: 'DROP', startBar: 58, endBar: 76, bank: 'B', district: 3, intensity: 0.94 },
      { id: 'breakdown', name: 'FESTIVAL BREAK', kind: 'BREAKDOWN', startBar: 76, endBar: 82, bank: 'C', district: 3, intensity: 0.62 },
      { id: 'finaljam', name: 'FINAL JAM — 4 DISTRICTS', kind: 'FINAL JAM', startBar: 82, endBar: 108, bank: 'A', district: 4, intensity: 1.0 },
      { id: 'outro', name: 'GRAND OUTRO', kind: 'OUTRO', startBar: 108, endBar: 116, bank: 'A', district: 4, intensity: 0.58 }
    ],
    linearTimeline: [
      { kind: 'INTRO', startBar: 0, endBar: 8, objId: 'a' },
      { kind: 'PLAY', startBar: 8, endBar: 16, objId: 'a', threshold: 0.5 },
      { kind: 'MOVE', startBar: 16, endBar: 18, toObjId: 'b' },
      { kind: 'PLAY', startBar: 18, endBar: 26, objId: 'b', threshold: 0.5, linkCheck: ['fashion'] },
      { kind: 'MOVE', startBar: 26, endBar: 28, toObjId: 'c', altObjId: 'd' },
      { kind: 'PLAY', startBar: 28, endBar: 38, objId: 'c', gateRequired: 'fashion', altObjId: 'b', altLinkCheck: ['fashion'], threshold: 0.5 },
      { kind: 'MOVE', startBar: 38, endBar: 40, toObjId: 'd' },
      { kind: 'PLAY', startBar: 40, endBar: 48, objId: 'd', threshold: 0.5, linkCheck: ['street'] },
      { kind: 'MOVE', startBar: 48, endBar: 50, toObjId: 'e', altObjId: 'f' },
      { kind: 'PLAY', startBar: 50, endBar: 58, objId: 'e', gateRequired: 'street', altObjId: 'd', altLinkCheck: ['street'], threshold: 0.5 },
      { kind: 'MOVE', startBar: 58, endBar: 60, toObjId: 'f' },
      { kind: 'PLAY', startBar: 60, endBar: 67, objId: 'f', threshold: 0.5 },
      { kind: 'MOVE', startBar: 67, endBar: 68, toObjId: 'g' },
      { kind: 'PLAY', startBar: 68, endBar: 74, objId: 'g', threshold: 0.5, linkCheck: ['final'] },
      { kind: 'MOVE', startBar: 74, endBar: 76, toObjId: 'h', altObjId: 'i' },
      { kind: 'PLAY', startBar: 76, endBar: 82, objId: 'h', gateRequired: 'final', altObjId: 'i', altLinkCheck: ['final'], threshold: 0.45, isBreakdown: true },
      { kind: 'FINAL_JAM', startBar: 82, endBar: 108, objId: 'h', altObjId: 'i', roles: ['DRUM', 'BASS', 'SYNTH', 'PERC', 'MELODY', 'AUX', 'VOICE', 'HARM'] },
      { kind: 'OUTRO', startBar: 108, endBar: 116, objId: 'h', altObjId: 'i' }
    ]
  }
};

// --- Helper: Section & Chord Lookup at Exact Integer Bar ---
function getSectionAtBar(spec, bar) {
  return spec.sections.find(sec => bar >= sec.startBar && bar < sec.endBar) || spec.sections[spec.sections.length - 1];
}

function getChordAtBar(spec, bar) {
  const sec = getSectionAtBar(spec, bar);
  const bank = sec.bank === 'C' && spec.chordsC ? spec.chordsC : sec.bank === 'B' ? spec.chordsB : spec.chordsA;
  const idx = (bar - sec.startBar) % bank.length;
  const [offset, intervals] = bank[idx];
  return { root: spec.tonic + offset, intervals, offset, barInPhrase: idx, sec };
}

// --- Genre-Authentic Arrangement Pattern Generators ---
// Generates BOTH foundation backing AND role-specific musical events on the exact 16-tick bar grid!
function getGenreDrumGrid(stageNum, secKind, routeStyle, isBarEnd) {
  const isBreak = secKind === 'BREAKDOWN' || secKind === 'INTRO' || secKind === 'OUTRO';
  const isClimax = secKind === 'CHORUS' || secKind === 'DROP' || secKind === 'FINAL JAM';

  // Kick, Snare/Clap, Closed Hat, Open Hat
  if (stageNum === 7) {
    // Hip Hop boom-bap (96 BPM, laid-back swing)
    return {
      kick: isBreak ? [0, 10] : [0, 7, 10],
      snare: isBreak ? [4, 12] : [4, 12],
      hat: isBreak ? [0, 4, 8, 12] : [0, 2, 4, 6, 8, 10, 12, 14],
      openHat: isClimax ? [14] : [],
      fill: isBarEnd ? [12, 14, 15] : []
    };
  }
  if (stageNum === 8) {
    // Breakbeats (syncopated energetic breaks)
    return {
      kick: isBreak ? [0, 10] : [0, 3, 10],
      snare: isBreak ? [4, 12] : [4, 7, 12, 15],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openHat: isClimax ? [6, 14] : [14],
      fill: isBarEnd ? [12, 13, 14, 15] : []
    };
  }
  if (stageNum === 9) {
    // UK Garage 2-step (skippy kick + shuffled hats)
    return {
      kick: isBreak ? [0, 10] : [0, 6, 10],
      snare: routeStyle === 'club' ? [4, 12, 15] : [4, 12],
      hat: [2, 5, 7, 10, 13, 15],
      openHat: isClimax ? [7, 15] : [15],
      fill: isBarEnd ? [12, 14, 15] : []
    };
  }
  if (stageNum === 3) {
    // Hyperpop 148 BPM (halftime feel in intro/groove -> energetic bounce in drop/final!)
    if (!isClimax) {
      return {
        kick: [0, 10],
        snare: [8],
        hat: [0, 4, 8, 12],
        openHat: [12],
        fill: isBarEnd ? [12, 14] : []
      };
    }
    return {
      kick: [0, 6, 8, 14],
      snare: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openHat: [6, 14],
      fill: isBarEnd ? [12, 14, 15] : []
    };
  }
  if (stageNum === 5 || stageNum === 6 || stageNum === 10) {
    // Disco / Future Funk / House — classic four-on-the-floor + offbeat open hats!
    return {
      kick: isBreak ? [0, 8] : [0, 4, 8, 12],
      snare: isBreak ? [4, 12] : [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      openHat: isBreak ? [] : [2, 6, 10, 14],
      fill: isBarEnd ? [12, 14, 15] : []
    };
  }
  if (stageNum === 11) {
    // Techno — relentless 4-on-floor + crisp 16th offbeat rides
    return {
      kick: isBreak ? [0, 8] : [0, 4, 8, 12],
      snare: isClimax ? [4, 12] : [12],
      hat: [2, 6, 10, 14],
      openHat: isClimax ? [2, 6, 10, 14] : [6, 14],
      fill: isBarEnd ? [13, 14, 15] : []
    };
  }
  // Electropop / Dance Pop / Chiptune / Festival Hybrid
  return {
    kick: isBreak ? [0, 8] : (routeStyle === 'club' || isClimax ? [0, 4, 8, 12] : [0, 4, 8, 12]),
    snare: [4, 12],
    hat: isBreak ? [2, 6, 10, 14] : [0, 2, 4, 6, 8, 10, 12, 14],
    openHat: isClimax ? [6, 14] : [14],
    fill: isBarEnd ? [12, 14, 15] : []
  };
}

// Consistent musical lane assignment (0:←, 1:↓, 2:SPACE strong accent, 3:↑, 4:→)
function assignMusicalLane(role, stepInBar, idx, midi, prevMidi, isStrong) {
  if (isStrong) return 2; // SPACE always anchors strong accents & climax hits!
  if (role === 'DRUM') {
    if (stepInBar === 4 || stepInBar === 12) return 2;
    return stepInBar % 8 === 0 ? 0 : stepInBar % 4 === 0 ? 4 : 1;
  }
  if (role === 'BASS') {
    if (stepInBar === 12 || stepInBar === 0 && idx % 4 === 3) return 2;
    if (midi !== null && prevMidi !== null && midi > prevMidi + 2) return 3;
    return idx % 2 === 0 ? 1 : 0;
  }
  if (role === 'PERC') {
    if (stepInBar === 12 || stepInBar === 14) return 2;
    return [4, 0, 3, 1][idx % 4];
  }
  if (role === 'MELODY' || role === 'SYNTH' || role === 'VOICE') {
    if (prevMidi !== null && midi !== null) {
      if (midi > prevMidi + 3) return 3;
      if (midi < prevMidi - 3) return 1;
    }
    return idx % 2 === 0 ? 0 : 4;
  }
  if (role === 'HARM' || role === 'AUX') {
    return [1, 3, 4, 0][idx % 4];
  }
  return idx % 2 === 0 ? 0 : 4;
}

/**
 * Compile a complete SongChart for (stage, routeId) as the Single Source of Truth.
 * Generates all musical events first, then selects expressive playable notes directly from them.
 */
const compiledCache = new Map();

export function buildSongChart(stage, routeId = null) {
  const chosenRoute = routeId && stage.routeChoices?.length
    ? stage.routeChoices.find(r => r.id === routeId) || stage.routeChoices[0]
    : stage.routeChoices?.[0] || null;
  const effectiveRouteId = chosenRoute?.id || 'linear';
  const cacheKey = `${stage.number}:${effectiveRouteId}`;
  if (compiledCache.has(cacheKey)) return compiledCache.get(cacheKey);

  const spec = SONG_SPECS[stage.number];
  const routeStyle = chosenRoute?.musicStyle || '';
  const stepSec = 15 / spec.bpm; // exact 16th-note duration
  const barSec = stepSec * TICKS_PER_BAR;
  const totalTicks = spec.totalBars * TICKS_PER_BAR;
  const durationSec = spec.totalBars * barSec;

  // Deterministic tick -> exact song time (zero cumulative floating-point drift!)
  const tickToSec = tick => {
    const swingOff = (tick % 2 === 1) ? (spec.swing || 0) * stepSec : 0;
    return tick * stepSec + swingOff;
  };

  // Resolve timeline phases with exact tick & second boundaries
  const rawTimeline = spec.routeTimelines?.[effectiveRouteId] || spec.linearTimeline;
  const phases = rawTimeline.map((p, idx) => {
    const obj = p.objId ? stage.byId[p.objId] : (p.toObjId ? stage.byId[p.toObjId] : null);
    const altObj = p.altObjId ? stage.byId[p.altObjId] : null;
    const startTick = p.startBar * TICKS_PER_BAR;
    const endTick = p.endBar * TICKS_PER_BAR;
    return {
      ...p,
      id: `p${idx}_${p.kind.toLowerCase()}`,
      index: idx,
      obj,
      altObj,
      role: obj?.role || null,
      startTick,
      endTick,
      startSec: tickToSec(startTick),
      endSec: tickToSec(endTick),
      bars: p.endBar - p.startBar,
      noteIds: []
    };
  });

  const sections = spec.sections.map(sec => ({
    ...sec,
    startTick: sec.startBar * TICKS_PER_BAR,
    endTick: sec.endBar * TICKS_PER_BAR,
    startSec: tickToSec(sec.startBar * TICKS_PER_BAR),
    endSec: tickToSec(sec.endBar * TICKS_PER_BAR)
  }));

  const events = [];
  let evCounter = 0;
  const pushEvent = ev => {
    const id = `S${String(stage.number).padStart(2, '0')}_${effectiveRouteId}_e${evCounter++}`;
    const full = {
      id,
      bar: Math.floor(ev.tick / TICKS_PER_BAR),
      stepInBar: ev.tick % TICKS_PER_BAR,
      timeSec: tickToSec(ev.tick),
      durSec: (ev.durTicks || 2) * stepSec,
      vel: ev.vel ?? 0.85,
      variant: ev.variant ?? 0,
      lane: null,
      ...ev
    };
    events.push(full);
    return full;
  };

  const motifBank = MOTIFS[stage.number] || MOTIFS[1];
  const phaseAtBar = bar => phases.find(p => bar >= p.startBar && bar < p.endBar) || null;

  // Determine which objects are "planned restored" in chronological order (for Full Mix audition & part auto-play!)
  const plannedRoles = new Map();

  // --- STEP 1: Compose complete bar-by-bar musical arrangement across the entire song ---
  for (let bar = 0; bar < spec.totalBars; bar++) {
    const baseTick = bar * TICKS_PER_BAR;
    const { root, intervals, barInPhrase, sec } = getChordAtBar(spec, bar);
    const phase = phaseAtBar(bar);
    const secKind = sec.kind;
    const isPhaseEndBar = phase && bar === phase.endBar - 1;
    const isSectionEndBar = bar === sec.endBar - 1;
    const isFinalJam = phase?.kind === 'FINAL_JAM';
    const isPlayPhase = phase?.kind === 'PLAY';
    const isMovePhase = phase?.kind === 'MOVE';
    const isIntro = phase?.kind === 'INTRO';
    const isOutro = phase?.kind === 'OUTRO';
    const isBreakdown = phase?.isBreakdown || secKind === 'BREAKDOWN';
    const activeRole = isPlayPhase ? phase.role : null;
    const activeObj = isPlayPhase ? phase.obj : null;
    const activeVar = activeObj?.variant || 0;

    // Stage 12 district flavor changes smoothly across Acts 1-4 and cycles in Final Jam!
    const effStageStyle = stage.number === 12
      ? (sec.district === 1 ? 4 : sec.district === 2 ? 9 : sec.district === 3 ? 10 : sec.district === 4 ? [1, 4, 9, 10][Math.floor((bar - sec.startBar) / 2) % 4] : 1)
      : stage.number;

    const drumGrid = getGenreDrumGrid(effStageStyle, secKind, routeStyle, isPhaseEndBar || isSectionEndBar);

    // 1A. FOUNDATION BACKING (always audible heartbeat so song stays coherent even on MISS)
    for (const s of drumGrid.kick) {
      const playerOwnsThis = isPlayPhase && activeRole === 'DRUM' && (s === 0 || s === 8);
      if (!playerOwnsThis) {
        pushEvent({
          tick: baseTick + s, role: 'DRUM', sound: 'kick', midi: 36, durTicks: 2,
          vel: isIntro || isOutro ? 0.52 : isBreakdown ? 0.56 : 0.72,
          owner: 'foundation', phaseId: phase?.id
        });
      }
    }
    for (const s of drumGrid.hat) {
      const isOpen = drumGrid.openHat.includes(s);
      pushEvent({
        tick: baseTick + s, role: 'DRUM', sound: isOpen ? 'openHat' : 'hat', midi: 42, durTicks: isOpen ? 2 : 1,
        vel: isOpen ? 0.34 : 0.24,
        owner: 'foundation', phaseId: phase?.id
      });
    }
    // Gentle warm foundation pad on bar start so harmony is always rich & grounded
    if (bar % 2 === 0 || isIntro || isOutro || isBreakdown) {
      pushEvent({
        tick: baseTick, role: 'HARM', sound: effStageStyle === 10 ? 'piano' : 'pad',
        midi: root + 12, chord: intervals, durTicks: isOutro ? 16 : 14,
        vel: isIntro || isOutro ? 0.32 : isBreakdown ? 0.38 : 0.24,
        owner: 'foundation', phaseId: phase?.id
      });
    }
    // Subtle foundation bass root pulse on beat 1 (keeps low end glued)
    if (!isIntro && !isOutro && activeRole !== 'BASS') {
      pushEvent({
        tick: baseTick, role: 'BASS', sound: 'bass', midi: root - 12, durTicks: 4,
        vel: 0.36, owner: 'foundation', phaseId: phase?.id
      });
    }
    // Musical transition drum fill on MOVE bar end or section end!
    if ((isMovePhase && isPhaseEndBar) || (isSectionEndBar && !isOutro)) {
      for (const s of [12, 13, 14, 15]) {
        pushEvent({
          tick: baseTick + s, role: 'DRUM', sound: s === 15 ? 'clap' : 'fill', midi: 48 + (s - 12) * 3, durTicks: 1,
          vel: 0.52 + (s - 12) * 0.08, owner: 'foundation', phaseId: phase?.id
        });
      }
    }
    // Timbre preview / count-in on the last 2 beats of INTRO or MOVE so player hears the upcoming instrument!
    if ((isIntro || isMovePhase) && isPhaseEndBar) {
      const nextPhase = phases[phase.index + 1];
      if (nextPhase?.obj) {
        const previewRole = nextPhase.obj.role;
        const previewSound = previewRole === 'DRUM' ? 'snare' : previewRole === 'BASS' ? 'bass' : previewRole === 'PERC' ? 'perc' : previewRole === 'VOICE' ? 'voice' : 'pluck';
        for (const s of [8, 12]) {
          pushEvent({
            tick: baseTick + s, role: previewRole, sound: previewSound,
            midi: previewRole === 'BASS' ? root - 12 : root + 24 + (s === 12 ? intervals[2] : 0),
            durTicks: 2, vel: 0.45, owner: 'foundation', phaseId: phase.id
          });
        }
      }
    }

    // 1B. PLAYABLE PLAYER PART FOR THIS BAR (Music-First: compose real musical line, mark as owner:'player'!)
    if (isPlayPhase && activeObj) {
      const barOffsetInPhase = bar - phase.startBar;
      const isPickupBar = barOffsetInPhase === 0;
      const isClimaxBar = bar === phase.endBar - 1 || (barOffsetInPhase % 4 === 3);
      const twoBarTick = (bar % 2) * TICKS_PER_BAR;
      const motif = (sec.bank === 'B' || activeVar === 1) ? motifBank.b : motifBank.a;
      const densityScale = spec.halftime && !isClimaxBar ? 0.75 : 1;

      const emitPlayerNote = (step, sound, midi, durTicks, vel, chord, isStrong = false, idx = 0, prevMidi = null) => {
        const lane = assignMusicalLane(activeRole, step, idx, midi, prevMidi, isStrong);
        const ev = pushEvent({
          tick: baseTick + step,
          role: activeRole,
          sound,
          midi,
          chord,
          durTicks,
          vel,
          variant: activeVar,
          owner: 'player',
          phaseId: phase.id,
          objId: activeObj.id,
          lane,
          isStrong
        });
        phase.noteIds.push(ev.id);
        return ev;
      };

      if (activeRole === 'DRUM') {
        // Real kick/snare/clap groove with natural phrasing & fill at bar 4!
        const steps = isBreakdown
          ? [[0, 'kick', 36, false], [4, 'snare', 38, true], [12, 'clap', 39, true]]
          : isClimaxBar
            ? [[0, 'kick', 36, false], [4, 'snare', 38, true], [8, 'kick', 36, false], [10, 'kick', 36, false], [12, 'clap', 39, true]]
            : [[0, 'kick', 36, false], [4, 'snare', 38, true], [8, 'kick', 36, false], [12, 'snare', 38, true]];
        steps.forEach(([st, snd, m, strong], idx) => emitPlayerNote(st, snd, m, 2, strong ? 0.96 : 0.88, null, strong, idx));
      } else if (activeRole === 'BASS') {
        const bSound = (effStageStyle === 5 || effStageStyle === 6) ? 'slap' : effStageStyle === 11 ? 'acid' : effStageStyle === 9 ? 'reese' : 'bass';
        const bassPattern = activeVar
          ? [[0, 0, false], [6, intervals[1], false], [10, intervals[2], false], [12, 12, true]]
          : [[0, 0, false], [4, 0, false], [10, intervals[2], false], [12, 0, true]];
        const chosen = isBreakdown ? bassPattern.slice(0, 3) : bassPattern;
        let prevM = null;
        chosen.forEach(([st, deg, strong], idx) => {
          const m = root - 12 + deg;
          emitPlayerNote(st, bSound, m, 3, strong ? 0.94 : 0.86, null, strong, idx, prevM);
          prevM = m;
        });
      } else if (activeRole === 'SYNTH') {
        const sSound = effStageStyle === 4 ? 'arp' : effStageStyle === 5 || effStageStyle === 6 ? 'guitar' : effStageStyle === 10 ? 'piano' : 'stab';
        const pattern = effStageStyle === 4
          ? [[0, 0, false], [4, intervals[1], false], [8, intervals[2], false], [12, 12, true]]
          : (routeStyle === 'club' || activeVar)
            ? [[2, intervals[1], false], [6, intervals[2], false], [10, 12, false], [14, intervals[2], true]]
            : [[0, 0, false], [6, intervals[2], false], [10, intervals[1], false], [12, 12, true]];
        const chosen = isBreakdown ? pattern.filter((_, i) => i % 2 === 0) : (densityScale < 1 ? pattern.slice(0, 3) : pattern);
        let prevM = null;
        chosen.forEach(([st, deg, strong], idx) => {
          const m = root + 12 + deg;
          emitPlayerNote(st, sSound, m, 3, strong ? 0.92 : 0.84, sSound === 'stab' || sSound === 'piano' ? intervals : null, strong, idx, prevM);
          prevM = m;
        });
      } else if (activeRole === 'MELODY') {
        // Pull directly from the stage's signature Main Motif!
        const barNotes = motif.filter(([mt]) => mt >= twoBarTick && mt < twoBarTick + TICKS_PER_BAR);
        // Select up to 4-5 most musical notes per bar (avoid over-dense spam on fast BPM)
        const maxPerBar = spec.bpm >= 140 ? 3 : isBreakdown ? 3 : 4;
        const stepStride = Math.max(1, Math.ceil(barNotes.length / maxPerBar));
        const selected = barNotes.filter((_, i) => i % stepStride === 0 || i === barNotes.length - 1).slice(0, maxPerBar);
        let prevM = null;
        selected.forEach(([mt, deg], idx) => {
          const st = mt - twoBarTick;
          const m = spec.tonic + 12 + deg;
          const strong = idx === selected.length - 1 || st === 0;
          emitPlayerNote(st, effStageStyle === 4 ? 'arp' : 'lead', m, 3, strong ? 0.94 : 0.86, null, strong, idx, prevM);
          prevM = m;
        });
      } else if (activeRole === 'PERC') {
        const pPat = effStageStyle === 8
          ? [[2, 'perc', false], [6, 'rim', false], [10, 'perc', false], [12, 'clap', true]]
          : [[2, 'perc', false], [6, 'cowbell', false], [10, 'perc', false], [14, 'rim', true]];
        const chosen = isBreakdown ? [pPat[0], pPat[3]] : pPat;
        chosen.forEach(([st, snd, strong], idx) => emitPlayerNote(st, snd, root + 24 + intervals[idx % intervals.length], 2, strong ? 0.9 : 0.8, null, strong, idx));
      } else if (activeRole === 'VOICE') {
        // Expressive formant vocal chops locked to chord & motif!
        const vPat = isClimaxBar
          ? [[0, intervals[0], false], [6, intervals[2], false], [10, 12, false], [12, 12 + intervals[1], true]]
          : [[0, intervals[0], false], [6, intervals[1], false], [12, intervals[2], true]];
        let prevM = null;
        vPat.forEach(([st, deg, strong], idx) => {
          const m = root + 12 + deg;
          emitPlayerNote(st, 'voice', m, 3, strong ? 0.94 : 0.86, null, strong, idx, prevM);
          prevM = m;
        });
      } else if (activeRole === 'HARM') {
        // Lush chorus/harmony hits (Stage 06 Plaza Chorus gets call-and-response!)
        const hPat = stage.number === 6
          ? [[0, 0, false], [4, intervals[1], false], [8, intervals[2], false], [12, 12, true]]
          : [[0, 0, false], [6, intervals[2], false], [12, 12, true]];
        hPat.forEach(([st, deg, strong], idx) => {
          emitPlayerNote(st, 'choir', root + 12 + deg, 5, strong ? 0.9 : 0.82, intervals, strong, idx);
        });
      } else {
        // AUX: Sparkles, glitches, neon synth hits
        const aSound = effStageStyle === 3 ? 'glitch' : 'sparkle';
        const aPat = [[2, intervals[2], false], [6, 12, false], [10, 12 + intervals[1], false], [14, 24, true]];
        const chosen = isBreakdown ? [aPat[0], aPat[3]] : aPat;
        let prevM = null;
        chosen.forEach(([st, deg, strong], idx) => {
          const m = root + 12 + deg;
          emitPlayerNote(st, aSound, m, 2, strong ? 0.9 : 0.8, null, strong, idx, prevM);
          prevM = m;
        });
      }

      // Mark this role as planned-restored starting AFTER this phase ends
      if (bar === phase.endBar - 1) {
        plannedRoles.set(activeRole, { objId: activeObj.id, variant: activeVar });
      }
    }

    // 1C. FINAL JAM PLAYABLE CLIMAX NOTES (player actively jams the grand finale!)
    if (isFinalJam) {
      const jamBarIdx = bar - phase.startBar;
      const twoBarTick = (bar % 2) * TICKS_PER_BAR;
      const motif = (jamBarIdx % 4 >= 2) ? motifBank.b : motifBank.a;
      const barNotes = motif.filter(([mt]) => mt >= twoBarTick && mt < twoBarTick + TICKS_PER_BAR);
      const maxJam = spec.bpm >= 140 ? 4 : 5;
      const stride = Math.max(1, Math.ceil(barNotes.length / maxJam));
      const picked = barNotes.filter((_, i) => i % stride === 0 || i === barNotes.length - 1).slice(0, maxJam);
      const jamRole = phase.obj?.role || 'MELODY';
      const jamSound = jamRole === 'VOICE' ? 'voice' : jamRole === 'HARM' ? 'choir' : effStageStyle === 4 ? 'arp' : 'lead';
      let prevM = null;
      picked.forEach(([mt, deg], idx) => {
        const st = mt - twoBarTick;
        const m = spec.tonic + 12 + deg;
        const strong = idx === picked.length - 1 || st === 0;
        const lane = assignMusicalLane(jamRole, st, idx, m, prevM, strong);
        const ev = pushEvent({
          tick: baseTick + st,
          role: jamRole,
          sound: jamSound,
          midi: m,
          chord: jamRole === 'HARM' ? intervals : null,
          durTicks: 3,
          vel: strong ? 0.98 : 0.88,
          owner: 'player',
          phaseId: phase.id,
          objId: phase.obj?.id || null,
          lane,
          isStrong: strong,
          isFinalJam: true
        });
        phase.noteIds.push(ev.id);
        prevM = m;
      });
    }

    // 1D. RESTORED AUTO-PLAYING BAND PARTS (play automatically once that role is restored — zero clash with active player role!)
    // Emit auto-band parts for ALL roles other than the currently player-performed role on this bar
    const playerRoleNow = isPlayPhase ? activeRole : isFinalJam ? (phase.obj?.role || 'MELODY') : null;
    if (!isIntro) {
      const bandVel = isOutro ? 0.62 : isBreakdown ? 0.65 : isFinalJam ? 0.92 : 0.78;
      // DRUM auto-part (snare + punchy accents)
      if (playerRoleNow !== 'DRUM') {
        for (const s of drumGrid.snare) {
          pushEvent({
            tick: baseTick + s, role: 'DRUM', sound: s === 12 ? 'clap' : 'snare', midi: 38, durTicks: 2,
            vel: bandVel * 0.88, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // BASS auto-part (groove line)
      if (playerRoleNow !== 'BASS') {
        const bSound = (effStageStyle === 5 || effStageStyle === 6) ? 'slap' : effStageStyle === 11 ? 'acid' : effStageStyle === 9 ? 'reese' : 'bass';
        const steps = isBreakdown ? [[0, 0], [8, intervals[1]]] : [[0, 0], [6, intervals[1]], [10, intervals[2]], [14, 12]];
        for (const [st, deg] of steps) {
          pushEvent({
            tick: baseTick + st, role: 'BASS', sound: bSound, midi: root - 12 + deg, durTicks: 2.5,
            vel: bandVel * 0.78, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // SYNTH auto-part (chords / funky guitar / 8bit arp / house piano)
      if (playerRoleNow !== 'SYNTH') {
        const sSound = effStageStyle === 4 ? 'arp' : effStageStyle === 5 || effStageStyle === 6 ? 'guitar' : effStageStyle === 10 ? 'piano' : 'stab';
        const steps = sSound === 'arp' ? [0, 4, 8, 12] : [2, 10];
        for (const st of steps) {
          pushEvent({
            tick: baseTick + st, role: 'SYNTH', sound: sSound,
            midi: root + 12 + intervals[(st / 2) % intervals.length], chord: sSound === 'arp' ? null : intervals,
            durTicks: sSound === 'arp' ? 2 : 3, vel: bandVel * 0.62, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // MELODY auto-part (supporting motif counter-line)
      if (playerRoleNow !== 'MELODY' && !isBreakdown) {
        const twoBarTick = (bar % 2) * TICKS_PER_BAR;
        const barNotes = motifBank.a.filter(([mt]) => mt >= twoBarTick && mt < twoBarTick + TICKS_PER_BAR);
        for (let i = 0; i < barNotes.length; i += 2) {
          const [mt, deg] = barNotes[i];
          pushEvent({
            tick: baseTick + (mt - twoBarTick), role: 'MELODY', sound: effStageStyle === 4 ? 'arp' : 'pluck',
            midi: spec.tonic + 12 + deg, durTicks: 2.5, vel: bandVel * 0.62, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // PERC auto-part
      if (playerRoleNow !== 'PERC' && !isBreakdown) {
        for (const st of [3, 11, 14]) {
          pushEvent({
            tick: baseTick + st, role: 'PERC', sound: st === 14 ? 'rim' : 'perc', midi: root + 24, durTicks: 1,
            vel: bandVel * 0.56, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // VOICE auto-part
      if (playerRoleNow !== 'VOICE' && (secKind === 'CHORUS' || secKind === 'DROP' || isFinalJam)) {
        for (const [st, deg] of [[6, intervals[1]], [14, intervals[2]]]) {
          pushEvent({
            tick: baseTick + st, role: 'VOICE', sound: 'voice', midi: root + 12 + deg, durTicks: 2.5,
            vel: bandVel * 0.58, owner: 'part', phaseId: phase?.id
          });
        }
      }
      // HARM auto-part (lush strings / chorus pad)
      if (playerRoleNow !== 'HARM') {
        pushEvent({
          tick: baseTick, role: 'HARM', sound: 'choir', midi: root + 12, chord: intervals, durTicks: 12,
          vel: bandVel * 0.48, owner: 'part', phaseId: phase?.id
        });
      }
      // AUX auto-part (sparkles / glitch accents)
      if (playerRoleNow !== 'AUX' && !isBreakdown) {
        for (const [st, deg] of [[4, 12], [12, 12 + intervals[2]]]) {
          pushEvent({
            tick: baseTick + st, role: 'AUX', sound: effStageStyle === 3 ? 'glitch' : 'sparkle',
            midi: root + 24 + deg, durTicks: 2, vel: bandVel * 0.46, owner: 'part', phaseId: phase?.id
          });
        }
      }
    }
  }

  // Sort events strictly by tick & timeSec
  events.sort((a, b) => a.tick - b.tick || a.id.localeCompare(b.id));

  // Derive playable notes 1-to-1 from owner:'player' events (Single Source of Truth!)
  const eventById = new Map(events.map(e => [e.id, e]));
  const notes = events
    .filter(e => e.owner === 'player')
    .map(ev => ({
      id: ev.id,
      eventId: ev.id,
      ev,
      tick: ev.tick,
      time: ev.timeSec,
      bar: ev.bar,
      stepInBar: ev.stepInBar,
      lane: ev.lane,
      role: ev.role,
      objId: ev.objId,
      obj: stage.byId[ev.objId] || null,
      phaseId: ev.phaseId,
      isStrong: !!ev.isStrong,
      isFinalJam: !!ev.isFinalJam,
      hit: false,
      missed: false,
      deltaMs: null
    }));

  // Compute chart quality metrics (density, play time, rest/move time)
  const playBars = phases.filter(p => p.kind === 'PLAY' || p.kind === 'FINAL_JAM').reduce((a, b) => a + b.bars, 0);
  const moveBars = phases.filter(p => p.kind === 'MOVE').reduce((a, b) => a + b.bars, 0);
  const playSec = playBars * barSec;
  const avgDensity = playSec > 0 ? Number((notes.length / playSec).toFixed(2)) : 0;

  const songChart = {
    songId: `streetjam_s${String(stage.number).padStart(2, '0')}_${effectiveRouteId}`,
    songVersion: SONG_DATA_VERSION,
    chartVersion: CHART_VERSION,
    stageNumber: stage.number,
    routeId: effectiveRouteId,
    routeStyle,
    title: spec.title,
    genre: spec.genre,
    bpm: spec.bpm,
    key: spec.key,
    tonic: spec.tonic,
    swing: spec.swing || 0,
    beatsPerBar: 4,
    stepSec,
    barSec,
    totalBars: spec.totalBars,
    totalTicks,
    durationSec,
    targetSeconds: spec.targetSeconds,
    sections,
    phases,
    events,
    eventById,
    notes,
    tickToSec,
    metrics: {
      totalNotes: notes.length,
      playBars,
      moveBars,
      playSec: Number(playSec.toFixed(1)),
      avgNotesPerSec: avgDensity,
      diffFromTargetSec: Number((durationSec - spec.targetSeconds).toFixed(1))
    }
  };

  compiledCache.set(cacheKey, songChart);
  return songChart;
}

export function getSongMeta(stageNumber) {
  const spec = SONG_SPECS[stageNumber];
  if (!spec) return null;
  const barSec = (60 / spec.bpm) * 4;
  return {
    title: spec.title,
    genre: spec.genre,
    bpm: spec.bpm,
    key: spec.key,
    totalBars: spec.totalBars,
    durationSec: Math.round(spec.totalBars * barSec),
    targetSeconds: spec.targetSeconds
  };
}
