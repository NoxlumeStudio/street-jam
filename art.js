import { areas, roles, laneY } from './world.js';

const W = 1200;
const H = 675;
const SIDEWALK_Y = 352;

const palette = ['#ff5ca3', '#c9fa57', '#75e6eb', '#ba9bff', '#ffbe65', '#f5a5f4'];
const roleColors = {
  DRUM: '#ff52a8',
  BASS: '#39f0ff',
  SYNTH: '#c27dff',
  MELODY: '#ffe45e',
  PERC: '#ff9642',
  VOICE: '#ff66c4',
  HARM: '#7affc2',
  AUX: '#9ee8ff'
};

const facades = [
  [0, 145, 140, 207, 'CUT / UP', '#b79ceb'],
  [145, 144, 251, 208, 'MIX SHOP', '#ff75af'],
  [396, 186, 203, 166, 'POP MART', '#79dce5'],
  [599, 119, 241, 233, '原宿 CLUB', '#d5ed89'],
  [840, 157, 240, 195, 'LOOP ROOM', '#c795ff'],
  [1080, 132, 325, 220, 'BEAT LAB', '#76e2db'],
  [1405, 173, 185, 179, 'AFTER HOURS', '#ff83a7']
];

const graphic = (name, w, h, z, paint, extra = {}) => ({
  src: 'assets/' + name + '.webp',
  enabled: false,
  w,
  h,
  z,
  paint,
  ...extra
});

// Preserve all 110 production asset overrides and mapping keys intact.
export const assetOverrides = {};
const buildingSets = [
  { name: 'harajuku', stages: [1, 2, 3], count: 7, roadStart: 342 },
  { name: 'retro', stages: [4, 5, 6], count: 7, roadStart: 308 },
  { name: 'underground', stages: [7, 8, 9], count: 7, roadStart: 342 },
  { name: 'neon', stages: [10, 11, 12], count: 7, roadStart: 262 }
];
const stagePrefix = number => (number === 1 ? '' : 'stage-' + String(number).padStart(2, '0') + '/');

assetOverrides.player = {
  enabled: true,
  src: 'assets/aistudio/player_545a8640.webp',
  fallbackSrc: 'assets/player.webp'
};
// Future P3 optional animation frame slots (drop-in ready without code changes)
assetOverrides.playerPoses = {
  run: null,
  hit: null,
  clear: null
};
assetOverrides.spark = { enabled: true };

for (const { name, stages, count, roadStart } of buildingSets) {
  for (const number of stages) {
    const prefix = stagePrefix(number);
    assetOverrides[prefix + 'sky'] = { enabled: true, src: 'assets/sky-' + name + '.webp' };
    assetOverrides[prefix + 'street'] = { enabled: true, src: 'assets/street-' + name + '.webp', roadStart };
    for (let i = 1; i <= count; i++) {
      assetOverrides[prefix + 'building-' + i] = {
        enabled: true,
        src: 'assets/building-' + name + '-' + i + '.webp',
        imageOffsetY: name === 'harajuku' && i === 5 ? 7.5 : name === 'neon' && i === 7 ? 2.5 : 0,
        shopPlateY: name === 'neon' && i === 3 ? 64 : 10
      };
    }
  }
}

const doorAssets = [
  ['door-harajuku-1.webp', ['door-1', 'stage-03/door-1', 'stage-03/door-2', 'stage-12/door-1']],
  ['door-harajuku-2.webp', ['door-2', 'stage-02/door-1', 'stage-02/door-2']],
  ['door-harajuku-3.webp', ['door-3']],
  ['door-retro-1.webp', ['stage-04/door-1', 'stage-04/door-2'], 5.0],
  ['door-retro-2.webp', ['stage-05/door-2']],
  ['door-retro-3.webp', ['stage-04/door-3', 'stage-04/door-4', 'stage-05/door-1', 'stage-05/door-3', 'stage-06/door-1', 'stage-06/door-2']],
  ['door-underground-1.webp', ['stage-07/door-1']],
  ['door-underground-2.webp', ['stage-07/door-2', 'stage-08/door-1']],
  ['door-underground-3.webp', ['stage-09/door-1', 'stage-09/door-2', 'stage-12/door-2']],
  ['door-neon-1.webp', ['stage-10/door-1', 'stage-11/door-1']],
  ['door-neon-2.webp', ['stage-10/door-2']],
  ['door-neon-3.webp', ['stage-10/door-3', 'stage-11/door-2', 'stage-12/door-3']]
];
for (const [file, keys, imageOffsetY] of doorAssets) {
  for (const key of keys) assetOverrides[key] = { enabled: true, src: 'assets/' + file, imageOffsetY };
}

// Each HD override declares its guaranteed official 110-asset fallback so no gray placeholder ever appears!
const propAssets = [
  ['shutter-pop.webp', ['shutter', 'shutter-east', 'stage-02/a', 'stage-03/h']],
  ['neon-pop.webp', ['neon', 'neon-east', 'stage-12/b']],
  ['aistudio/vending-pop_11c5eb10.webp', ['machine'], 'vending-pop.webp'],
  ['manhole-pop.webp', ['cover']],
  ['window-pop.webp', ['window', 'window-east']],
  ['aistudio/walker-pop_681c28b7.webp', ['walker'], 'walker-pop.webp'],
  ['aistudio/accessory-stand_11d8b6a9.webp', ['stage-02/b'], 'accessory-stand.webp'],
  ['percussion-pop.webp', ['stage-02/c', 'stage-03/g']],
  ['speaker-ribbon.webp', ['stage-02/d']],
  ['musicbox-pop.webp', ['stage-02/e']],
  ['aistudio/vendor-pop_2005e46a.webp', ['stage-02/f', 'stage-03/f'], 'vendor-pop.webp'],
  ['aistudio/chorus-pop_863f096c.webp', ['stage-02/g', 'stage-03/e', 'stage-12/i'], 'chorus-pop.webp'],
  ['light-market.webp', ['stage-02/h']],
  ['aistudio/synth-candy_6aa41645.webp', ['stage-03/a'], 'synth-candy.webp'],
  ['bass-candy.webp', ['stage-03/b', 'stage-03/c']],
  ['keyboard-candy.webp', ['stage-03/d']],
  ['shutter-underground.webp', ['stage-07/a', 'stage-09/c']],
  ['bass-graffiti.webp', ['stage-07/b', 'stage-08/e']],
  ['percussion-paint.webp', ['stage-07/c']],
  ['aistudio/synth-underground_74ec2f84.webp', ['stage-07/d', 'stage-09/d'], 'synth-underground.webp'],
  ['melody-graffiti.webp', ['stage-07/e', 'stage-08/c']],
  ['aistudio/mc-underground_9afd2542.webp', ['stage-07/f', 'stage-09/f'], 'mc-underground.webp'],
  ['aistudio/light-underground_70a44e70.webp', ['stage-07/g', 'stage-08/g', 'stage-09/h'], 'light-underground.webp'],
  ['skate-ramp.webp', ['stage-08/a']],
  ['aistudio/synth-skate_6294ecf6.webp', ['stage-08/b'], 'synth-skate.webp'],
  ['percussion-metal.webp', ['stage-08/d', 'stage-09/g']],
  ['pa-underground.webp', ['stage-08/f', 'stage-09/e']],
  ['subwoofer-a.webp', ['stage-09/a']],
  ['subwoofer-b.webp', ['stage-09/b']],
  ['coin-slot.webp', ['stage-04/a']],
  ['aistudio/arcade-pixel_584bf975.webp', ['stage-04/b'], 'arcade-pixel.webp'],
  ['aistudio/arcade-boss_9b932ae0.webp', ['stage-04/c'], 'arcade-boss.webp'],
  ['arcade-sound.webp', ['stage-04/d']],
  ['aistudio/walker-arcade_8b2a5f01.webp', ['stage-04/e'], 'walker-arcade.webp'],
  ['rhythm-arcade.webp', ['stage-04/f']],
  ['aistudio/display-retro_fed4e76e.webp', ['stage-04/g'], 'display-retro.webp'],
  ['aistudio/drum-retro_4ee4392b.webp', ['stage-05/a', 'stage-05/c', 'stage-06/a'], 'drum-retro.webp'],
  ['bass-retro.webp', ['stage-05/b', 'stage-05/f', 'stage-06/b']],
  ['keyboard-disco.webp', ['stage-05/d']],
  ['turntable-retro.webp', ['stage-05/e']],
  ['aistudio/chorus-retro_9cb2738b.webp', ['stage-05/g', 'stage-06/e'], 'chorus-retro.webp'],
  ['aistudio/synth-funk_d5a2565f.webp', ['stage-06/c'], 'synth-funk.webp'],
  ['speaker-retro.webp', ['stage-06/d']],
  ['dance-pad.webp', ['stage-06/f']],
  ['light-disco.webp', ['stage-06/g']],
  ['bass-neon-pink.webp', ['stage-10/a']],
  ['bass-neon-cyan.webp', ['stage-10/c']],
  ['aistudio/controller-neon_27ba3805.webp', ['stage-10/b', 'stage-11/g', 'stage-12/g'], 'controller-neon.webp'],
  ['drum-neon.webp', ['stage-10/d', 'stage-11/a', 'stage-11/d']],
  ['synth-neon-pa.webp', ['stage-10/e', 'stage-10/f']],
  ['harmony-neon.webp', ['stage-10/g']],
  ['aistudio/display-cyber_affaa222.webp', ['stage-11/b'], 'display-cyber.webp'],
  ['tower-signal.webp', ['stage-11/c']],
  ['amplifier-cyber.webp', ['stage-11/e', 'stage-12/f']],
  ['tower-relay.webp', ['stage-11/f']],
  ['shutter-festival.webp', ['stage-12/a']],
  ['aistudio/arcade-festival_f468a532.webp', ['stage-12/c'], 'arcade-festival.webp'],
  ['rail-festival.webp', ['stage-12/d']],
  ['pa-festival.webp', ['stage-12/e']],
  ['aistudio/vocalist-festival_72d21d76.webp', ['stage-12/h'], 'vocalist-festival.webp']
];
for (const [file, keys, fallback] of propAssets) {
  for (const key of keys) {
    assetOverrides[key] = {
      enabled: true,
      src: 'assets/' + file,
      ...(fallback ? { fallbackSrc: 'assets/' + fallback } : {})
    };
  }
}
assetOverrides['stage-03/b'].propTag = 'グミ';
assetOverrides['stage-03/c'].propTag = 'ソーダ';
assetOverrides['stage-05/a'].propTag = '古着屋';
assetOverrides['stage-05/c'].propTag = 'レコード';
assetOverrides['stage-05/b'].propTag = 'カフェ';
assetOverrides['stage-05/f'].propTag = 'アンプ';
assetOverrides['stage-10/e'].propTag = 'ピンク';
assetOverrides['stage-10/f'].propTag = 'シアン';
assetOverrides['stage-11/a'].propTag = '西電源';
assetOverrides['stage-11/d'].propTag = '東電源';

// Camera framing constants (Ver.2.2 — framed cleanly above the bottom Pop'n Waveform Command Dock)
export const CAMERA_ZOOM = {
  play: 1.24,
  title: 1.18,
  select: 1.18,
  finale: 1.2,
  results: 1.18,
  ending: 1.18
};

export function cameraMetrics(mode, stageLength) {
  const zoom = CAMERA_ZOOM[mode] ?? CAMERA_ZOOM.play;
  const viewW = W / zoom;
  const maxCam = Math.max(0, stageLength - viewW);
  const horizonScreenY = mode === 'title' || mode === 'select' ? 448 : 434;
  return { zoom, viewW, maxCam, horizonScreenY };
}

// Continuous 2.5D visual ground Y projection (logical laneY = [411, 519, 349] untouched!)
// Maps: indoor 349 -> 346 (screen 427), sidewalk 411 -> 388 (screen 479), road 519 -> 428 (screen 528, cleanly above y=546 waveform rail!)
export function visualGroundY(worldY) {
  const yIn = laneY[2];   // 349
  const yMid = laneY[0];  // 411
  const yRoad = laneY[1]; // 519
  const vIn = 346;
  const vMid = 388;
  const vRoad = 428;
  if (worldY <= yMid) {
    const t = (worldY - yIn) / (yMid - yIn);
    return vIn + (vMid - vIn) * t;
  }
  const t = (worldY - yMid) / (yRoad - yMid);
  return vMid + (vRoad - vMid) * t;
}

// Smooth continuous 2.5D depth scaling (unified across heroine & objects so foreground items match real-world proportions)
export function playerDepthScale(worldY) {
  const yIn = laneY[2];   // 349
  const yMid = laneY[0];  // 411
  const yRoad = laneY[1]; // 519
  if (worldY <= yMid) {
    const t = Math.max(0, Math.min(1, (worldY - yIn) / (yMid - yIn)));
    return 0.8 + (1.0 - 0.8) * t;
  }
  const t = Math.max(0, Math.min(1, (worldY - yMid) / (yRoad - yMid)));
  return 1.0 + (1.18 - 1.0) * t;
}

// Unified 2.5D depth scale for props & residents (matches heroine at equivalent lane depth)
export function propDepthScale(o) {
  return o.lane === 1 ? 1.18 : o.lane === 2 ? 0.8 : 1.0;
}

const cachedArt = new WeakMap();
const images = new Map();

// Realistic real-world scale calibrated to heroine base height (167 = ~160cm) while preserving exact native .webp aspect ratios:
// SYNTH (vending/arcade ~178cm), VOICE (person ~156cm), DRUM (~120cm), MELODY (~95cm), HARM (~108cm), AUX (~78cm), BASS (~71cm), PERC (manhole ~82cm wide)
const propSizes = {
  DRUM: [154, 125],
  BASS: [164, 74],
  SYNTH: [117, 186],
  MELODY: [148, 99],
  PERC: [86, 29],
  VOICE: [102, 163],
  HARM: [142, 113],
  AUX: [124, 81]
};

function propAnchorOffset(o, w, h) {
  if (o.role === 'PERC') return { ox: -w / 2, oy: -h * 0.65, grounded: true, wall: false };
  if (o.role === 'VOICE') return { ox: -w / 2, oy: -h, grounded: true, wall: false };
  if (o.lane === 2) return { ox: -w / 2, oy: -h - 4, grounded: false, wall: true };
  if (o.role === 'BASS' && o.lane === 0) return { ox: -w / 2, oy: -h - 32, grounded: false, wall: true };
  if (o.role === 'DRUM' && o.lane === 0) return { ox: -w / 2, oy: -h - 8, grounded: true, wall: true };
  if (o.lane === 1) return { ox: -w / 2, oy: -h, grounded: true, wall: false };
  return { ox: -w / 2, oy: -h - 6, grounded: true, wall: false };
}

// Single source of truth for any prop's depth-scaled world bounding box (used by sprites, rings, hints, guides & FX)
export function propVisualBounds(o) {
  const [baseW, baseH] = propSizes[o.role];
  const scale = propDepthScale(o);
  const w = baseW * scale;
  const h = baseH * scale;
  const anchor = propAnchorOffset(o, w, h);
  const y = visualGroundY(laneY[o.lane]);
  return {
    cx: o.x,
    y,
    left: o.x + anchor.ox,
    top: y + anchor.oy,
    w,
    h,
    ox: anchor.ox,
    oy: anchor.oy,
    scale,
    grounded: anchor.grounded,
    wall: anchor.wall
  };
}

function stageArt(stage) {
  if (cachedArt.has(stage)) return cachedArt.get(stage);
  const area = areas[stage.area];
  const prefix = stagePrefix(stage.number);
  const sprite = (name, w, h, z, paint, anchor) =>
    graphic(prefix + name, w, h, z, paint, { ...assetOverrides[prefix + name], ...anchor });

  const widthRatio = stage.length / 1590;
  // Ver.2.1: Enlarge buildings one size up while strictly preserving native aspect ratios & keeping roofs below HUD
  const bScale = Math.max(1.08, Math.min(1.18, widthRatio * 1.16));

  const art = {
    sky: sprite('sky', 1200, 675, 0, g => sky(g, area), { x: 0, y: 0 }),
    street: sprite('street', stage.length, 210, 2, g => street(g, stage.length), { x: 0, y: SIDEWALK_Y }),
    buildings: facades.map(([base, _y, baseW, baseH, , c], i) => {
      const slotX = Math.round(base * widthRatio);
      const nextBase = i < facades.length - 1 ? facades[i + 1][0] : 1590;
      const nextSlotX = Math.round(nextBase * widthRatio);
      const slotW = Math.max(120, nextSlotX - slotX);
      const h = Math.min(270, Math.round(baseH * bScale));
      // Preserve native facade aspect ratio cleanly, ensuring full seamless horizontal coverage with zero gaps
      const nativeW = Math.round(h * (baseW / baseH));
      const w = Math.max(slotW + 4, nativeW);
      const x = Math.round(slotX + (slotW - w) / 2);
      const y = SIDEWALK_Y - h;
      const shopName = (stage.shops ?? area.shops)[i];
      const ov = assetOverrides[prefix + 'building-' + (i + 1)] || {};
      const hRatio = h / baseH;
      return sprite('building-' + (i + 1), w, h, 1 + (i % 2) * 0.02, g => building(g, w, h, shopName, i % 2 ? area.color : c, i), {
        x,
        y,
        shopName,
        imageOffsetY: (ov.imageOffsetY ?? 0) * hRatio,
        shopPlateY: Math.round((ov.shopPlateY ?? 10) * hRatio)
      });
    }),
    props: Object.fromEntries(
      stage.objects.map(o => {
        const b = propVisualBounds(o);
        const z = o.lane === 1 ? 6 : o.lane === 2 ? 3.6 : 4.2;
        return [
          o.id,
          sprite(o.art || o.id, b.w, b.h, z, g => prop(g, o, b.w, b.h), {
            ox: b.ox,
            oy: b.oy,
            grounded: b.grounded,
            wall: b.wall,
            depthScale: b.scale
          })
        ];
      })
    ),
    doors: stage.links.map((l, i) => {
      const dw = 96;
      const dh = 124;
      const ov = assetOverrides[prefix + 'door-' + (i + 1)] || {};
      return sprite('door-' + (i + 1), dw, dh, 3, door, {
        x: (l.from + l.to) / 2 - dw / 2,
        y: SIDEWALK_Y - dh,
        imageOffsetY: (ov.imageOffsetY ?? 0) * (dh / 96)
      });
    }),
    player: graphic('player', 118, 167, 5, person, { ox: -59, oy: -167, ...assetOverrides.player }),
    spark: graphic('spark', 110, 110, 8, spark, { ox: -55, oy: -55, ...assetOverrides.spark })
  };

  const queueImage = (path, fallbackSrc) => {
    if (!path || images.has(path)) return;
    const im = new Image();
    im.decoding = 'async';
    if (fallbackSrc && fallbackSrc !== path) {
      im.onerror = () => {
        im.onerror = null;
        im.src = fallbackSrc;
      };
    }
    im.src = path;
    images.set(path, im);
  };

  for (const v of [art.sky, art.street, ...art.buildings, ...Object.values(art.props), ...art.doors, art.player, art.spark]) {
    if (!v.enabled) continue;
    queueImage(v.src, v.fallbackSrc);
    if (v.dullSrc) queueImage(v.dullSrc, v.fallbackSrc);
  }
  for (const posePath of Object.values(assetOverrides.playerPoses || {})) {
    if (posePath) queueImage(posePath, assetOverrides.player.fallbackSrc);
  }
  cachedArt.set(stage, art);
  return art;
}

export function preloadStageArt(stage) {
  if (stage) stageArt(stage);
}

// --- Fallback vector helpers ---
function box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function label(g, s, x, y, size, c, align = 'left', font = 'system-ui') {
  g.font = `900 ${size}px ${font}`;
  g.textAlign = align;
  g.fillStyle = c;
  g.fillText(s, x, y);
}
function oval(g, x, y, rx, ry, c) {
  if (rx <= 0 || ry <= 0) return;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = c;
  g.fill();
}
function line(g, x1, y1, x2, y2, color, w = 2) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
function roundRectPath(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function sky(g, area) {
  const gradient = g.createLinearGradient(0, 0, 0, 400);
  gradient.addColorStop(0, area.sky[0]);
  gradient.addColorStop(1, area.sky[1]);
  box(g, 0, 0, W, H, gradient);
  oval(g, 890, 170, 87, 87, area.color);
}
function building(g, w, h, name, c, i) {
  box(g, 0, 0, w - 4, h, '#242032');
  box(g, 5, 6, w - 14, h - 6, c);
  box(g, 12, 12, w - 29, h - 12, '#4a354e');
  box(g, 16, 22, w - 45, 37, c);
  label(g, name, w / 2, 49, w < 155 ? 16 : 21, '#211b31', 'center');
}
function street(g, length) {
  box(g, 0, 0, length, 64, '#756382');
  box(g, 0, 62, length, 9, '#d6b3d5');
  box(g, 0, 72, length, 251, '#373245');
  box(g, 0, 177, length, 4, '#dfb57a');
}
function prop(g, { role }, w, h) {
  // Subtle translucent outline while async asset decodes (never an opaque gray labeled debug box!)
  const c = roleColors[role] || '#ff5ca3';
  g.save();
  g.globalAlpha = 0.28;
  roundRectPath(g, 2, 2, w - 4, h - 4, 8);
  g.fillStyle = '#181128';
  g.fill();
  g.strokeStyle = c;
  g.lineWidth = 2;
  g.stroke();
  g.restore();
}
function door(g, w, h) {
  box(g, 0, 0, w, h, '#292138');
  box(g, 3, 3, w - 6, h - 3, '#fca7e5');
  box(g, 11, 9, w - 22, h - 9, '#452b69');
  label(g, 'OPEN', w / 2, 47, 15, '#deff75', 'center');
}
function person(g, w, h, t = 0, c = '#f86cb1') {
  const x = w / 2;
  const stride = Math.sin(t) * 10;
  oval(g, x, h - 4, 32, 7, '#1a152674');
  line(g, x - 7, h - 40, x - 14 + stride, h - 12, '#231a3a', 15);
  line(g, x + 7, h - 40, x + 12 - stride, h - 12, '#513480', 15);
  box(g, x - 17, h - 74, 34, 37, c);
  oval(g, x, h - 86, 15, 16, '#fbc8a3');
}
function spark(g, w, h) {
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    line(g, w / 2 + Math.cos(a) * 29, h / 2 + Math.sin(a) * 29, w / 2 + Math.cos(a) * 46, h / 2 + Math.sin(a) * 46, palette[i % 6], 4);
  }
}

// --- Stylized distant skyline parallax layer (lowered to match Ver.2.1 horizon) ---
function drawDistantSkyline(g, area, cam, sat) {
  g.save();
  if (sat < 0.99) g.filter = `saturate(${Math.max(0.08, sat * 0.85)})`;
  const parallax = cam * 0.28;
  g.fillStyle = area.sky[0];
  g.globalAlpha = 0.42;
  for (let i = -1; i < 24; i++) {
    const bw = 62 + ((i * 37) % 48);
    const bh = 95 + ((i * 73) % 145);
    const bx = ((i * 78 - parallax) % (W + 240) + (W + 240)) % (W + 240) - 120;
    const by = 458 - bh;
    g.fillRect(bx, by, bw, bh);
    g.fillStyle = area.color;
    g.globalAlpha = 0.22 + sat * 0.28;
    for (let wy = by + 12; wy < 395; wy += 18) {
      for (let wx = bx + 8; wx < bx + bw - 12; wx += 14) {
        if (((wx + wy + i) % 3) === 0) g.fillRect(wx, wy, 5, 7);
      }
    }
    g.fillStyle = area.sky[0];
    g.globalAlpha = 0.42;
  }
  g.restore();
}

function drawStreetTiles(g, im, s) {
  const tileWidth = im.naturalWidth / 2;
  const sidewalkHeight = 60;
  for (let x = 0; x < s.w; x += tileWidth) {
    const width = Math.min(tileWidth, s.w - x);
    const sourceWidth = width * 2;
    g.drawImage(im, 0, 0, sourceWidth, s.roadStart, x, 0, width, sidewalkHeight);
    g.drawImage(
      im,
      0,
      s.roadStart,
      sourceWidth,
      im.naturalHeight - s.roadStart,
      x,
      sidewalkHeight,
      width,
      s.h - sidewalkHeight
    );
  }
}

function drawSprite(g, s, x, y, sat, opts = {}) {
  const {
    phase = 0,
    scaleX = 1,
    scaleY = 1,
    rotate = 0,
    glow = null,
    glowStrength = 0,
    bright = 1,
    pivotX = s.w / 2,
    pivotY = s.h
  } = opts;

  g.save();
  g.translate(Math.round(x + pivotX), Math.round(y + pivotY));
  if (rotate) g.rotate(rotate);
  if (scaleX !== 1 || scaleY !== 1) g.scale(scaleX, scaleY);
  g.translate(-pivotX, -pivotY);

  const alternate = sat < 0.2 && s.dullSrc;
  const filters = [];
  if (!alternate && sat < 0.99) {
    filters.push(`saturate(${sat.toFixed(2)})`);
    if (sat < 0.25) filters.push(`brightness(${(0.84 * bright).toFixed(2)})`);
  } else if (bright !== 1) {
    filters.push(`brightness(${bright.toFixed(2)})`);
  }
  if (glow && glowStrength > 0.05) {
    filters.push(`drop-shadow(0 0 ${Math.round(glowStrength * 14)}px ${glow})`);
  }
  if (filters.length) g.filter = filters.join(' ');

  const im = images.get(alternate || s.src);
  if (im?.naturalWidth) {
    if (s.roadStart) {
      drawStreetTiles(g, im, s);
    } else {
      g.drawImage(im, 0, s.imageOffsetY ?? 0, s.w, s.h);
    }
    if (s.propTag) {
      g.filter = 'none';
      const tw = Math.max(46, s.propTag.length * 11 + 14);
      roundRectPath(g, s.w / 2 - tw / 2, s.h - 15, tw, 17, 4);
      g.fillStyle = '#171124eb';
      g.fill();
      g.strokeStyle = glow || '#ff6ec7';
      g.lineWidth = 1.4;
      g.stroke();
      label(g, s.propTag, s.w / 2, s.h - 3, 10, '#fff5fc', 'center');
    }
    if (s.shopName) {
      g.filter = 'none';
      g.font = '900 11px "M PLUS Rounded 1c", system-ui, sans-serif';
      g.textAlign = 'center';
      const plateW = Math.min(s.w - 14, g.measureText(s.shopName).width + 18);
      const plateY = s.shopPlateY ?? 10;
      g.save();
      g.translate(s.w / 2, plateY + 10);
      g.transform(1, 0, -0.14, 1, 0, 0);
      roundRectPath(g, -plateW / 2, -10, plateW, 20, 4);
      g.fillStyle = '#161126d8';
      g.fill();
      g.strokeStyle = sat > 0.5 ? '#ff75c3cc' : '#ffffff44';
      g.lineWidth = 1.3;
      g.stroke();
      g.fillStyle = '#fff5fb';
      g.fillText(s.shopName, 0, 4, plateW - 8);
      g.restore();
    }
  } else {
    s.paint(g, s.w, s.h, phase);
  }
  g.restore();
}

// --- Screen-Space Taiko-Style Single Horizontal Electro-Waveform Highway (← ↓ SPACE ↑ → flowing Right -> Left) ---
export const WAVE_Y = 584;
export const HIT_X = 216;
export const ORB_LANE_X = [260, 430, 600, 770, 940];
export const ORB_LANE_COLORS = ['#ff4fa8', '#48f3ff', '#dcff54', '#c27dff', '#ff9248'];
export const ORB_LANE_GLYPHS = ['←', '↓', 'SPACE', '↑', '→'];
export const NOTE_LEAD_BEATS = 3.6;
export const NOTE_LEAD_SEC = 1.85; // Constant-time approach (1.85s) independent of BPM for crisp readability across 96-148 BPM

export function getTaikoMetrics(isPortrait = false) {
  return isPortrait
    ? { hitX: 486, spawnX: 764, waveY: 560 }
    : { hitX: HIT_X, spawnX: 1176, waveY: WAVE_Y };
}

function drawWaveformDock(g, state, phase, pulse, energy, areaColor, sat) {
  const isPlay = state.mode === 'play' || state.mode === 'finale';
  const { hitX, spawnX, waveY: y } = getTaikoMetrics(!!state.isPortrait);
  const time = state.time;
  const visualTime = time + (state.visualOffsetSec || 0);
  const isFinalJam = state.songPhaseKind === 'FINAL_JAM';
  const isFever = (state.streak ?? 0) >= 5 || isFinalJam;
  const amp = (5 + pulse * 14 + energy * 9 + (isFever ? 6 : 0)) * (isPlay ? 0.65 + sat * 0.35 : 0.7);
  const beat = state.songBeatSec || state.stage.beat;
  const leadSec = NOTE_LEAD_SEC;
  const travelW = spawnX - hitX;

  g.save();
  // Clean translucent dark asphalt lane band so the single flowing waveform & command orbs always have 100% contrast
  const laneHalfH = 44;
  const bandGrad = g.createLinearGradient(0, y - laneHalfH - 18, 0, H);
  bandGrad.addColorStop(0, 'rgba(14, 9, 26, 0)');
  bandGrad.addColorStop(0.24, 'rgba(14, 9, 26, 0.56)');
  bandGrad.addColorStop(0.72, 'rgba(14, 9, 26, 0.76)');
  bandGrad.addColorStop(1, 'rgba(14, 9, 26, 0.92)');
  g.fillStyle = bandGrad;
  g.fillRect(0, y - laneHalfH - 18, W, H - (y - laneHalfH - 18));

  // Subtle Taiko-style top & bottom neon rail borders framing the 1 horizontal track
  g.strokeStyle = isFinalJam ? 'rgba(255, 224, 96, 0.78)' : isFever ? 'rgba(255, 233, 92, 0.55)' : 'rgba(72, 243, 255, 0.32)';
  g.lineWidth = isFinalJam ? 2.4 : 1.5;
  g.beginPath();
  g.moveTo(0, y - 38);
  g.lineTo(W, y - 38);
  g.moveTo(0, y + 38);
  g.lineTo(W, y + 38);
  g.stroke();

  // Scrolling vertical measure barlines & beat ticks synced to visualTime
  if (state.mode === 'play' && state.finaleAt === undefined) {
    const startBeat = Math.max(0, Math.floor(visualTime / beat));
    const endBeat = Math.ceil((visualTime + leadSec) / beat);
    for (let b = startBeat; b <= endBeat; b++) {
      const dt = b * beat - visualTime;
      const bx = hitX + (dt / leadSec) * travelW;
      if (bx < hitX - 40 || bx > spawnX + 20) continue;
      const isBar = b % 4 === 0;
      g.strokeStyle = isBar
        ? (isFinalJam ? 'rgba(255, 240, 128, 0.55)' : 'rgba(255, 255, 255, 0.44)')
        : 'rgba(255, 255, 255, 0.14)';
      g.lineWidth = isBar ? 2.4 : 1;
      g.beginPath();
      g.moveTo(bx, y - (isBar ? 36 : 22));
      g.lineTo(bx, y + (isBar ? 36 : 22));
      g.stroke();
    }
  }

  // Main single glowing electro-waveform flowing right through the Taiko Judgment Ring
  const grad = g.createLinearGradient(0, y, W, y);
  if (isFever) {
    grad.addColorStop(0, '#ff4fa8');
    grad.addColorStop(0.25, '#ffe95c');
    grad.addColorStop(0.5, '#48f3ff');
    grad.addColorStop(0.75, '#dcff54');
    grad.addColorStop(1, '#ff9248');
  } else {
    grad.addColorStop(0, '#ff4fa8');
    grad.addColorStop(0.32, '#48f3ff');
    grad.addColorStop(0.65, '#c27dff');
    grad.addColorStop(1, areaColor || '#dcff54');
  }

  g.globalAlpha = 0.42 + pulse * 0.48;
  g.strokeStyle = grad;
  g.lineWidth = isFever ? 7 + pulse * 4 : 5.5 + pulse * 3.5;
  g.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const distHit = Math.abs(x - hitX);
    const beatCycle = distHit * 0.022 - phase * Math.PI * 2;
    const spike = Math.pow(Math.max(0, Math.cos(beatCycle)), 5) * (Math.sin(x * 0.09) >= 0 ? 1 : -1);
    const wave = Math.sin(x * 0.03 + time * 5.2) * 2.2 + spike * amp;
    if (x === 0) g.moveTo(x, y + wave);
    else g.lineTo(x, y + wave);
  }
  g.stroke();

  // Crisp bright white neon core along the waveform
  g.globalAlpha = 0.72 + pulse * 0.28;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  g.stroke();

  // Check if any note is currently inside the sweet spot at the Judgment Circle
  let sweetNote = null;
  const sweetWin = state.stage.chart?.perfectWin ?? Math.max(0.11, beat * 0.24);
  if (state.mode === 'play' && state.finaleAt === undefined && state.notes?.length) {
    for (const n of state.notes) {
      if (n.hit || n.missed) continue;
      if (Math.abs(n.time - visualTime) <= sweetWin) {
        sweetNote = n;
        break;
      }
    }
  }

  // --- Taiko-Style Single Judgment Circle (判定枠) at (hitX, y) ---
  if (isPlay) {
    const ringR = (sweetNote ? 37 : 34) + pulse * 2.5;
    const ringCol = sweetNote ? ORB_LANE_COLORS[sweetNote.lane] : isFever ? '#ffe95c' : '#48f3ff';

    g.save();
    // Soft glowing backdrop halo
    const halo = g.createRadialGradient(hitX, y, 8, hitX, y, ringR + 22);
    halo.addColorStop(0, sweetNote ? ringCol + '88' : 'rgba(72, 243, 255, 0.26)');
    halo.addColorStop(1, 'rgba(72, 243, 255, 0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(hitX, y, ringR + 22, 0, Math.PI * 2);
    g.fill();

    // Dark translucent inner well
    g.fillStyle = sweetNote ? 'rgba(255, 248, 122, 0.24)' : 'rgba(16, 10, 30, 0.78)';
    g.beginPath();
    g.arc(hitX, y, ringR, 0, Math.PI * 2);
    g.fill();

    // Outer thick bright Judgment Ring
    g.strokeStyle = sweetNote ? '#fff87a' : '#ffffff';
    g.lineWidth = sweetNote ? 4.5 : 3.5;
    g.beginPath();
    g.arc(hitX, y, ringR, 0, Math.PI * 2);
    g.stroke();

    // Inner colored neon target ring
    g.strokeStyle = ringCol;
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(hitX, y, ringR - 7, 0, Math.PI * 2);
    g.stroke();

    // Subtle "HIT" reticle when idle between notes
    if (!sweetNote) {
      g.fillStyle = 'rgba(255, 255, 255, 0.32)';
      g.font = '900 11px "Archivo Black", system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('HIT', hitX, y + 1);
    }
    g.restore();
  }

  // --- Flowing Command Orbs (Right -> Left along the single Taiko Waveform, synced to visualTime!) ---
  if (state.mode === 'play' && state.finaleAt === undefined && state.notes?.length) {
    const visible = [];
    for (const n of state.notes) {
      if (n.hit || n.missed) continue;
      const dt = n.time - visualTime;
      if (dt > leadSec + 0.16 || dt < -0.26) continue;
      visible.push({ n, dt });
    }
    visible.sort((a, b) => b.dt - a.dt);

    for (const { n, dt } of visible) {
      const nx = hitX + (dt / leadSec) * travelW;
      const col = ORB_LANE_COLORS[n.lane] || '#dcff54';
      const isSpace = n.lane === 2;
      const isSweet = Math.abs(dt) <= sweetWin;
      const baseR = isSpace ? 32 : 26;
      const r = baseR + (isSweet ? 4 : 0) + (n.isStrong ? pulse * 2.5 : 0);
      const fadeIn = Math.min(1, Math.max(0, (leadSec + 0.16 - dt) * 3));
      const fadeOut = dt < -0.06 ? Math.max(0, 1 + (dt + 0.06) * 4.5) : 1;

      g.save();
      g.globalAlpha = fadeIn * fadeOut;

      // Sleek horizontal motion trail streaking behind the orb (to the right)
      const tailW = isSpace ? 56 : 42;
      const tGrad = g.createLinearGradient(nx, y, nx + tailW, y);
      tGrad.addColorStop(0, isSweet ? '#fff87a88' : col + '77');
      tGrad.addColorStop(1, col + '00');
      g.strokeStyle = tGrad;
      g.lineWidth = r * 1.15;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(nx, y);
      g.lineTo(nx + tailW, y);
      g.stroke();

      // Golden pulsing accent halo on strong musical downbeats / FINAL JAM highlight notes!
      if (n.isStrong || n.isFinalJam) {
        g.strokeStyle = n.isFinalJam ? '#ff73e0' : '#fff570';
        g.lineWidth = n.isFinalJam ? 3.2 : 2.6;
        g.beginPath();
        g.arc(nx, y, r + 6 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
        g.stroke();
      }

      // Main vibrant arcade command orb
      const nGrad = g.createRadialGradient(nx - r * 0.28, y - r * 0.28, 3, nx, y, r);
      nGrad.addColorStop(0, '#ffffff');
      nGrad.addColorStop(0.42, isSweet ? '#fff87a' : col);
      nGrad.addColorStop(1, '#1a0e2e');
      g.fillStyle = nGrad;
      g.beginPath();
      g.arc(nx, y, r, 0, Math.PI * 2);
      g.fill();

      // Thick dark outer edge + crisp white inner rim for instant readability
      g.strokeStyle = '#160d24';
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = isSweet ? '#fff87a' : '#ffffff';
      g.lineWidth = isSweet ? 3.2 : 2.5;
      g.stroke();

      // Exact command label right inside the flowing orb (← ↓ SPACE ↑ →)
      const glyph = ORB_LANE_GLYPHS[n.lane] || 'SPACE';
      g.fillStyle = isSweet || isSpace ? '#160d24' : '#ffffff';
      g.font = isSpace
        ? `900 ${Math.round(r * 0.45)}px "Archivo Black", system-ui, sans-serif`
        : `900 ${Math.round(r * 1.05)}px system-ui`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (!isSweet && !isSpace) {
        g.strokeStyle = '#160d24';
        g.lineWidth = 4;
        g.strokeText(glyph, nx, y + 1);
      }
      g.fillText(glyph, nx, y + 1);
      g.restore();
    }
  }

  // Screen-space Taiko radial starbursts & shockwaves right on the Judgment Circle!
  if (state.orbFX?.length) {
    for (let i = state.orbFX.length - 1; i >= 0; i--) {
      const fx = state.orbFX[i];
      const age = (time - fx.born) / fx.dur;
      if (age < 0) continue;
      if (age >= 1) {
        state.orbFX.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - age, 3);
      const r = Math.max(1, 34 + fx.maxR * ease);
      g.save();
      g.translate(fx.x ?? hitX, y);
      // Expanding Taiko shockwave ring
      g.globalAlpha = (1 - age) * 0.94;
      g.strokeStyle = fx.color;
      g.lineWidth = Math.max(1.5, (1 - age) * (fx.big ? 10 : 5));
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();

      // Secondary crisp white ring
      g.globalAlpha = (1 - age) * 0.68;
      g.strokeStyle = '#ffffff';
      g.lineWidth = Math.max(1, (1 - age) * 3.5);
      g.beginPath();
      g.arc(0, 0, Math.max(1, r * 0.72), 0, Math.PI * 2);
      g.stroke();

      // Radiating starbursts
      const rays = fx.big ? 14 : 6;
      for (let j = 0; j < rays; j++) {
        const ang = (Math.PI * 2 * j) / rays + fx.seed;
        const inner = 28 + ease * (fx.big ? 44 : 24);
        const outer = inner + (1 - age) * (fx.big ? 58 : 26);
        g.strokeStyle = j % 3 === 0 ? '#fff87a' : j % 3 === 1 ? fx.color : '#48f3ff';
        g.lineWidth = fx.big ? 3.8 : 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        g.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        g.stroke();
      }
      g.restore();
    }
  }
  g.restore();
}

// --- Mini audio-reactive equalizer & beat ring on active/nearby props ---
function drawPropAudioAura(g, o, s, cx, y, roleColor, level, pulse, isPlaying, isRestored, isNear, hasAlt) {
  // Ground contact shadow
  if (s.grounded) {
    const shRx = o.role === 'PERC' ? s.w * 0.52 : s.w * 0.44;
    const shRy = o.role === 'PERC' ? 10 : 8;
    oval(g, cx, y + 3, shRx, shRy, isPlaying ? 'rgba(18,8,34,0.42)' : 'rgba(16,10,28,0.34)');
  }

  // Playing neon ground ring (especially striking on manhole/road/speakers)
  if (isPlaying) {
    g.save();
    const rx = Math.max(44, s.w * 0.54) + pulse * 8;
    const ry = o.role === 'PERC' ? 20 + pulse * 4 : 13 + pulse * 3;
    g.strokeStyle = roleColor;
    g.lineWidth = 2.4 + level * 1.8;
    g.globalAlpha = 0.48 + pulse * 0.42;
    g.beginPath();
    g.ellipse(cx, y + 1, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // Active target neon frame around the instrument currently being jammed
  if (isNear) {
    g.save();
    roundRectPath(g, cx + s.ox - 6, y + s.oy - 6, s.w + 12, s.h + 12, 9);
    g.strokeStyle = pulse > 0.65 ? '#fff06b' : roleColor;
    g.lineWidth = pulse > 0.65 ? 3.2 : 2.2;
    g.globalAlpha = 0.55 + pulse * 0.42;
    g.stroke();
    g.restore();
  }

  // Active playing EQ bars & role/variant tag
  if (isPlaying || (isRestored && hasAlt)) {
    const badgeY = y + s.oy - (isNear ? 42 : 12);
    g.save();
    if (isPlaying) {
      // Mini 5-bar live equalizer right above active prop
      const bars = 5;
      const bw = 4;
      const gap = 3;
      const totalW = bars * bw + (bars - 1) * gap;
      const bx0 = cx - totalW / 2;
      for (let i = 0; i < bars; i++) {
        const wave = 0.35 + 0.65 * Math.abs(Math.sin(pulse * Math.PI + i * 1.15));
        const bh = 4 + (level * 0.7 + pulse * 0.35) * 14 * wave;
        g.fillStyle = i % 2 === 0 ? roleColor : '#fff275';
        g.fillRect(bx0 + i * (bw + gap), badgeY - bh, bw, bh);
      }
    }
    if (hasAlt) {
      const vTag = o.variant ? 'B' : 'A';
      roundRectPath(g, cx + s.ox + s.w - 18, y + s.oy + 2, 18, 16, 4);
      g.fillStyle = isPlaying ? roleColor : '#1c152ce0';
      g.fill();
      g.strokeStyle = roleColor;
      g.lineWidth = 1.2;
      g.stroke();
      label(g, vTag, cx + s.ox + s.w - 9, y + s.oy + 13, 10, isPlaying ? '#151022' : '#ffffff', 'center');
    }
    g.restore();
  }
}

// --- Sleek In-World Target Spotlight & Floor Chevrons (All Command Icons Live on the Bottom Waveform Dock) ---
function drawActionWorldGuide(g, state, art, pulse) {
  const { x, py, time, prompt } = state;
  const w = prompt?.world;
  if (!w) return;

  const vpy = visualGroundY(py);
  const propBox = w.targetObj ? propVisualBounds(w.targetObj) : null;
  const tx = propBox ? propBox.cx : w.x;
  const ty = propBox ? propBox.y : visualGroundY(w.y);
  const topY = propBox ? propBox.top - 12 : (w.door ? SIDEWALK_Y - 128 : ty - 154);
  const col = w.accent || '#dcff54';
  const isNow = w.kind === 'hit' && pulse > 0.65;

  // 1. Soft vertical spotlight cone shining down on the active target
  g.save();
  const beam = g.createLinearGradient(tx, topY - 76, tx, ty + 18);
  beam.addColorStop(0, 'rgba(255, 245, 112, 0)');
  beam.addColorStop(0.5, (isNow ? '#fff46b' : col) + '20');
  beam.addColorStop(1, (isNow ? '#ff58c6' : col) + '3c');
  g.fillStyle = beam;
  g.beginPath();
  g.moveTo(tx - 20, topY - 72);
  g.lineTo(tx + 20, topY - 72);
  g.lineTo(tx + 56, ty + 10);
  g.lineTo(tx - 56, ty + 10);
  g.closePath();
  g.fill();

  // Pulsing ground target ring at feet level
  const ringScale = propBox ? propBox.scale : 1;
  g.strokeStyle = isNow ? '#fff88f' : col;
  g.lineWidth = isNow ? 3.5 : 2.4;
  g.globalAlpha = 0.65 + pulse * 0.35;
  g.beginPath();
  g.ellipse(tx, ty + 2, (42 + pulse * 8) * ringScale, (10 + pulse * 2.5) * ringScale, 0, 0, Math.PI * 2);
  g.stroke();

  // Subtle floating downward pointer arrow right above the target (no duplicate text box clutter!)
  const bob = Math.sin(time * 8) * 5;
  const arrowTipY = topY - 6 + bob;
  g.fillStyle = isNow ? '#fff875' : col;
  g.strokeStyle = '#150d24';
  g.lineWidth = 2.5;
  g.beginPath();
  g.moveTo(tx, arrowTipY);
  g.lineTo(tx - 10, arrowTipY - 12);
  g.lineTo(tx + 10, arrowTipY - 12);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();

  // 2. Flowing animated neon floor chevrons from player toward target
  const dx = tx - x;
  if (Math.abs(dx) > 48 && w.kind !== 'hit') {
    const dir = Math.sign(dx);
    const span = Math.abs(dx) - 44;
    const step = 30;
    const flow = (time * 92) % step;
    g.save();
    g.strokeStyle = col;
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let d = flow; d < span; d += step) {
      const px = x + dir * (28 + d);
      const frac = d / Math.max(1, span);
      const cy = vpy + (ty - vpy) * frac - 4;
      g.globalAlpha = Math.sin(frac * Math.PI) * 0.9;
      g.beginPath();
      g.moveTo(px - dir * 7, cy - 7);
      g.lineTo(px + dir * 4, cy);
      g.lineTo(px - dir * 7, cy + 7);
      g.stroke();
    }
    g.restore();
  }
}

// --- Particle & Shockwave FX Renderer ---
function drawEffects(g, fx, now) {
  if (!fx) return;

  // Expanding neon color restoration shockwaves
  for (let i = fx.waves.length - 1; i >= 0; i--) {
    const wv = fx.waves[i];
    const age = (now - wv.born) / wv.dur;
    if (age < 0) continue;
    if (age >= 1) {
      fx.waves.splice(i, 1);
      continue;
    }
    const ease = 1 - Math.pow(1 - age, 3);
    const r = Math.max(0.5, wv.r0 + (wv.r1 - wv.r0) * ease);
    g.save();
    g.globalAlpha = (1 - age) * 0.85;
    g.strokeStyle = wv.color;
    g.lineWidth = Math.max(1.5, (1 - age) * 9);
    g.beginPath();
    g.arc(wv.x, wv.y, r, 0, Math.PI * 2);
    g.stroke();

    // Secondary inner sparkle ring
    g.globalAlpha = (1 - age) * 0.45;
    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(1, (1 - age) * 3.5);
    g.beginPath();
    g.arc(wv.x, wv.y, Math.max(0.5, r * 0.78), 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // Link completion energy arcs
  for (let i = fx.arcs.length - 1; i >= 0; i--) {
    const arc = fx.arcs[i];
    const age = (now - arc.born) / arc.dur;
    if (age < 0) continue;
    if (age >= 1) {
      fx.arcs.splice(i, 1);
      continue;
    }
    const alpha = Math.sin(age * Math.PI);
    g.save();
    g.globalAlpha = alpha * 0.9;
    g.strokeStyle = arc.color;
    g.lineWidth = 4 + alpha * 4;
    g.beginPath();
    g.moveTo(arc.x1, arc.y1);
    const mx = (arc.x1 + arc.x2) / 2;
    const my = Math.min(arc.y1, arc.y2) - 95;
    g.quadraticCurveTo(mx, my, arc.x2, arc.y2);
    g.stroke();

    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();
  }

  // Star, sparkle & floating note particles
  for (let i = fx.particles.length - 1; i >= 0; i--) {
    const p = fx.particles[i];
    const age = (now - p.born) / p.dur;
    if (age < 0) continue;
    if (age >= 1) {
      fx.particles.splice(i, 1);
      continue;
    }
    const px = p.x + p.vx * (now - p.born);
    const py = p.y + p.vy * (now - p.born) + 0.5 * (p.g ?? 0) * Math.pow(now - p.born, 2);
    const scale = p.grow ? 0.6 + age * 0.8 : 1 - age * 0.5;

    g.save();
    g.translate(px, py);
    g.rotate((p.rot ?? 0) + age * (p.spin ?? 0));
    g.scale(scale, scale);
    g.globalAlpha = Math.min(1, (1 - age) * 1.4);
    if (p.glyph) {
      g.font = `900 ${p.size}px system-ui`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.strokeStyle = '#181026';
      g.lineWidth = 3.5;
      g.strokeText(p.glyph, 0, 0);
      g.fillStyle = p.color;
      g.fillText(p.glyph, 0, 0);
    } else {
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
}

// --- Stylized Comic / Graffiti Judgment Callout (Screen Space) ---
function drawJudgment(g, sx, sy, feedback, streak, time) {
  const remain = feedback.until - time;
  const dur = 0.48;
  const elapsed = Math.max(0, dur - remain);
  const pop = elapsed < 0.08 ? 0.78 + (elapsed / 0.08) * 0.32 : 1.1 - Math.min(0.1, (elapsed - 0.08) * 0.7);
  const alpha = Math.min(1, remain / 0.14);
  const floatY = -elapsed * 10;

  g.save();
  g.translate(sx, sy + floatY);
  g.scale(pop, pop);
  g.rotate(feedback.text === 'MISS' ? 0.03 : -0.05);
  g.globalAlpha = alpha;

  const isPerfect = feedback.text === 'PERFECT';
  const isGood = feedback.text === 'GOOD';
  const text = feedback.text === 'MISS' ? 'MISS' : feedback.text + '!';

  g.font = '900 30px "Archivo Black", Impact, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  // Drop shadow & thick anime comic stroke
  g.strokeStyle = '#160d24';
  g.lineWidth = 7.5;
  g.strokeText(text, 2, 2);

  const grad = g.createLinearGradient(0, -15, 0, 15);
  if (isPerfect) {
    grad.addColorStop(0, '#fffb8f');
    grad.addColorStop(0.55, '#ff73c8');
    grad.addColorStop(1, '#6ef7ff');
  } else if (isGood) {
    grad.addColorStop(0, '#e3ff78');
    grad.addColorStop(1, '#58f2ff');
  } else {
    grad.addColorStop(0, '#ff8eb8');
    grad.addColorStop(1, '#b87cff');
  }
  g.fillStyle = grad;
  g.fillText(text, 0, 0);

  // Timing bias tag (EARLY / LATE) shown strictly from real player input timestamps (never on unhit misses!)
  if (feedback.timing) {
    const isEarly = feedback.timing === 'EARLY';
    const tagY = -24;
    const tagText = feedback.timing;
    g.font = '900 12px "Archivo Black", system-ui, sans-serif';
    const tw = g.measureText(tagText).width + 14;
    roundRectPath(g, -tw / 2, tagY - 9, tw, 18, 5);
    g.fillStyle = '#140c24ee';
    g.fill();
    g.strokeStyle = isEarly ? '#48f3ff' : '#ff9248';
    g.lineWidth = 1.8;
    g.stroke();
    g.fillStyle = isEarly ? '#7ef8ff' : '#ffb86c';
    g.fillText(tagText, 0, tagY + 1);
  }

  // Combo badge or sub-detail right underneath
  if (feedback.detail) {
    g.font = '900 14px "M PLUS Rounded 1c", system-ui, sans-serif';
    g.strokeStyle = '#160d24';
    g.lineWidth = 4.5;
    g.strokeText(feedback.detail, 0, 24);
    g.fillStyle = '#fff570';
    g.fillText(feedback.detail, 0, 24);
  } else if (streak >= 2 && (isPerfect || isGood)) {
    g.font = '900 16px "Archivo Black", Impact, system-ui, sans-serif';
    const comboText = `COMBO ×${streak}`;
    g.strokeStyle = '#160d24';
    g.lineWidth = 5;
    g.strokeText(comboText, 0, 24);
    g.fillStyle = streak >= 5 ? '#fff570' : '#7ef8ff';
    g.fillText(comboText, 0, 24);
  }
  g.restore();
}

// --- Off-Screen Target Edge Indicator (compensates for zoomed framing) ---
function drawOffscreenPointer(g, targetObj, cam, viewW, pulse) {
  if (!targetObj) return;
  const margin = 38;
  const leftEdge = cam + margin;
  const rightEdge = cam + viewW - margin;
  if (targetObj.x >= leftEdge && targetObj.x <= rightEdge) return;

  const isRight = targetObj.x > rightEdge;
  const px = isRight ? W - 26 : 26;
  const py = 435;
  const bob = Math.sin(pulse * Math.PI * 2) * 4;
  const col = roleColors[targetObj.role] || '#d9fa54';

  g.save();
  g.translate(px + (isRight ? bob : -bob), py);
  const labelText = (isRight ? `${targetObj.label} ▶` : `◀ ${targetObj.label}`);
  g.font = '900 13px "M PLUS Rounded 1c", system-ui, sans-serif';
  const tw = g.measureText(labelText).width + 22;
  const boxX = isRight ? -tw : 0;

  g.transform(1, 0, -0.14, 1, 0, 0);
  roundRectPath(g, boxX, -17, tw, 34, 6);
  g.fillStyle = '#151026e8';
  g.fill();
  g.strokeStyle = col;
  g.lineWidth = 2.2;
  g.stroke();

  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(labelText, boxX + tw / 2, 1);
  g.restore();
}

export function render(g, state) {
  // Always reset canvas transform cleanly with DPR scaling (sharp HiDPI sprites, identical 1200x675 logical space)
  const dpr = g.canvas && g.canvas.width > 0 ? g.canvas.width / W : 1;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in g) g.imageSmoothingQuality = 'high';
  g.globalAlpha = 1;
  g.filter = 'none';
  g.setLineDash([]);

  const {
    x, lane, py, camera, restored, opened, near, guide, hints,
    phase, time, feedback, move, mode, facing = 1, roleLevels = {}, fx
  } = state;
  const { objects, links, length, beat } = state.stage;
  const area = areas[state.stage.area];
  const art = stageArt(state.stage);

  const isShowcase = mode === 'title' || mode === 'select';
  const restoreRatio = objects.length ? restored.size / objects.length : 1;
  // Smooth dramatic monochrome-to-vibrant bloom as the street wakes up
  const sat = isShowcase ? 1 : 0.08 + 0.92 * Math.pow(restoreRatio, 0.78);
  const pulse = Math.pow(1 - Math.min(phase, 1 - phase) * 2, 3);
  const beatEnergy = Object.values(roleLevels).reduce((a, b) => a + b, 0) / 4;

  const { zoom, viewW, maxCam, horizonScreenY } = cameraMetrics(mode, length);
  const cam = isShowcase
    ? Math.min(maxCam, 70 + Math.sin(time * 0.16) * 45)
    : Math.max(0, Math.min(maxCam, camera));

  // 1. Sky layer (subtle horizontal parallax, edge-to-edge full bleed)
  g.save();
  if (sat < 0.99) g.filter = `saturate(${sat.toFixed(2)}) brightness(${(0.84 + sat * 0.16).toFixed(2)})`;
  const skyIm = images.get(art.sky.src);
  if (skyIm?.naturalWidth) {
    const skyScale = Math.max(W / skyIm.naturalWidth, H / skyIm.naturalHeight) * 1.12;
    const drawW = skyIm.naturalWidth * skyScale;
    const drawH = skyIm.naturalHeight * skyScale;
    const maxShift = Math.max(0, drawW - W);
    const skyShift = maxCam > 0 ? (cam / maxCam) * maxShift * 0.35 : 0;
    g.drawImage(skyIm, -skyShift, -16, drawW, drawH);
  } else {
    sky(g, area);
  }
  g.restore();

  // Ambient beat sky shimmer
  if (beatEnergy > 0.08 || isShowcase) {
    g.save();
    const glowGrad = g.createRadialGradient(W * 0.5, 190, 40, W * 0.5, 190, 560);
    glowGrad.addColorStop(0, area.color + '33');
    glowGrad.addColorStop(1, 'transparent');
    g.globalAlpha = isShowcase ? 0.35 : Math.min(0.6, pulse * 0.32 + beatEnergy * 0.2);
    g.fillStyle = glowGrad;
    g.fillRect(0, 0, W, 420);
    g.restore();
  }

  // 2. Distant city silhouette parallax layer
  drawDistantSkyline(g, area, cam, sat);

  const vpy = visualGroundY(py);
  const pDepth = playerDepthScale(py);

  // 3. World-space 2.5D Camera Transform (Zoomed & Anchored to Horizon, strictly guarded)
  g.save();
  try {
    g.translate(0, horizonScreenY);
    g.scale(zoom, zoom);
    g.translate(-cam, -SIDEWALK_Y);

  // Build render queue in world space
  const queue = [];

  for (const b of art.buildings) {
    if (b.x + b.w < cam - 120 || b.x > cam + viewW + 120) continue;
    queue.push({ z: b.z, draw: () => drawSprite(g, b, b.x, b.y, sat) });
  }

  queue.push({
    z: art.street.z,
    draw: () => drawSprite(g, art.street, art.street.x, art.street.y, sat)
  });

  // Opened doors with inviting neon portal illumination
  art.doors.forEach((s, i) => {
    const link = links[i];
    if (!isShowcase && !opened.has(link.id)) return;
    queue.push({
      z: s.z,
      draw: () => {
        // Warm doorway interior glow
        g.save();
        const dg = g.createRadialGradient(s.x + s.w / 2, s.y + s.h * 0.65, 8, s.x + s.w / 2, s.y + s.h * 0.65, 72);
        dg.addColorStop(0, (state.live?.has(link.id) ? '#6ef7ff' : '#ff75d8') + 'aa');
        dg.addColorStop(1, 'transparent');
        g.fillStyle = dg;
        g.fillRect(s.x - 24, s.y - 16, s.w + 48, s.h + 24);
        g.restore();
        drawSprite(g, s, s.x, s.y, 1, {
          glow: state.live?.has(link.id) ? '#6ef7ff' : '#ff8be0',
          glowStrength: 0.45 + pulse * 0.35
        });
      }
    });
  });

  // Precompute which roles have multiple objects in this stage (for A/B clarity)
  const roleCount = {};
  for (const o of objects) roleCount[o.role] = (roleCount[o.role] || 0) + 1;

  // Interactive Music Props & Residents (with 2.5D depth scaling & visual ground projection)
  for (const o of objects) {
    if (!isShowcase && o.gate !== undefined && !opened.has(o.gate)) continue;
    const s = art.props[o.id];
    const oyPos = visualGroundY(laneY[o.lane]);
    const isRestored = isShowcase || restored.has(o.id);
    const isPlaying = !isShowcase && state.parts?.[o.role]?.id === o.id;
    const isNear = !isShowcase && near?.id === o.id;
    const rCol = roleColors[o.role] || '#ff5ca3';
    const lvl = roleLevels[o.role] ?? 0;

    queue.push({
      z: s.z,
      draw: () => {
        const bounce = isPlaying ? (pulse * 0.045 + lvl * 0.04) : isShowcase ? pulse * 0.025 : 0;
        const partialProg = Math.max(0, Math.min(1, state.objProgress?.[o.id] || 0));
        // Progressive partial color during phrase play, popping cleanly to 100% full color on restoration!
        const propSat = isRestored ? 1 : 0.08 + partialProg * 0.66;

        // Subtle interior glowing frame for lane 2 (shop/indoor) props
        if (o.lane === 2 && !isShowcase) {
          g.save();
          roundRectPath(g, o.x + s.ox - 8, oyPos + s.oy - 8, s.w + 16, s.h + 14, 10);
          g.fillStyle = '#180f2994';
          g.fill();
          g.strokeStyle = isPlaying ? rCol : '#ffffff55';
          g.lineWidth = 1.8;
          g.stroke();
          g.restore();
        }

        drawPropAudioAura(g, o, s, o.x, oyPos, rCol, lvl, pulse, isPlaying, isRestored, isNear, roleCount[o.role] > 1);

        drawSprite(g, s, o.x + s.ox, oyPos + s.oy, propSat, {
          scaleX: 1 + bounce * 0.6,
          scaleY: 1 + bounce,
          glow: isPlaying ? rCol : isNear ? '#fff176' : partialProg > 0.2 ? rCol : null,
          glowStrength: isPlaying ? 0.5 + lvl * 0.5 : isNear ? 0.45 : partialProg * 0.35,
          bright: isNear ? 1.08 : 1
        });
      }
    });
  }

  // Player Heroine with role-aware expressive state-driven motion (idle, dash, turn, hit, perfect, combo, restore, link, clear)
  const playerSprite = art.player;
  if (!isShowcase) {
    const isDashing = !!state.dash;
    const isMoving = move !== 0 || isDashing;
    const isFinaleClear = mode === 'finale' && state.clear;
    const isFinalJam = state.songPhaseKind === 'FINAL_JAM';
    const isFever = (state.streak ?? 0) >= 5 || isFinalJam;
    const stride = isMoving ? Math.abs(Math.sin(time * 16)) : 0;
    const hitPop = Math.max(0, state.hitAnim ?? 0);
    const isPerfectHit = state.hitResult !== 'GOOD';
    const hitRole = state.hitRole || '';
    const restorePop = Math.max(0, state.restoreAnim ?? 0);
    const turnPop = Math.max(0, state.turnAnim ?? 0);
    const laneHop = Math.max(0, state.laneHop ?? 0);
    const clearBounce = isFinaleClear ? Math.abs(Math.sin(phase * Math.PI)) * 18 : 0;
    const grooveBounce = pulse * (isFever ? 7.5 : state.boost > 0 ? 6 : isMoving ? 3 : 3.2);
    // Role-specific musical reaction (DRUM/PERC punchy bounce, BASS deep groove, MELODY/SYNTH bright sparkle lift, VOICE/HARM wide sway)
    const roleLiftMult = (hitRole === 'MELODY' || hitRole === 'SYNTH' || hitRole === 'AUX') ? 1.25 : (hitRole === 'BASS') ? 0.65 : 1.0;
    const roleLeanMult = (hitRole === 'VOICE' || hitRole === 'HARM') ? 1.35 : (hitRole === 'BASS') ? 1.2 : 1.0;
    const hitLift = hitPop * (isPerfectHit ? 13 : 7) * roleLiftMult;
    const hopY = (Math.sin(laneHop * Math.PI) * 26 + (isDashing ? 10 : stride * 7) + grooveBounce + hitLift + restorePop * 18 + clearBounce) * pDepth;
    const lean = isDashing
      ? facing * 0.14
      : isMoving
        ? move * 0.08
        : isFinaleClear
          ? Math.sin(phase * Math.PI * 2) * 0.07
          : hitPop > 0.12
            ? -facing * hitPop * (isPerfectHit ? 0.062 : 0.034) * roleLeanMult
            : Math.sin(phase * Math.PI * 2) * (isFever ? 0.032 : 0.018);
    // Natural, crisp pose bounce synced to judgment without distorting artwork proportions
    const turnSquash = 1 - Math.sin(turnPop * Math.PI) * 0.18;
    const hitScale = hitPop * (isPerfectHit ? 0.055 : 0.03);
    const sx = (facing < 0 ? -1 : 1) * pDepth * turnSquash * (1 + hitScale + restorePop * 0.065 + (isDashing ? 0.04 : -stride * 0.02));
    const sy = pDepth * (1 + hitScale + restorePop * 0.075 + (isDashing ? -0.025 : stride * 0.03));

    // Optional P3 animation pose swap hook (uses official HD player.webp by default)
    const poseKey = isFinaleClear ? 'clear' : isDashing ? 'run' : hitPop > 0.25 ? 'hit' : null;
    const activePlayerSprite = poseKey && assetOverrides.playerPoses?.[poseKey]
      ? { ...playerSprite, src: assetOverrides.playerPoses[poseKey] }
      : playerSprite;

    queue.push({
      z: lane === 1 ? 7 : lane === 2 ? 3.8 : 5,
      draw: () => {
        // Translucent neon anime afterimages while snap-dashing
        if (state.dashGhosts?.length) {
          for (let i = state.dashGhosts.length - 1; i >= 0; i--) {
            const gh = state.dashGhosts[i];
            const age = (time - gh.born) / gh.dur;
            if (age >= 1) {
              state.dashGhosts.splice(i, 1);
              continue;
            }
            if (age < 0) continue;
            const gDepth = playerDepthScale(gh.py);
            const gVpy = visualGroundY(gh.py);
            g.save();
            g.globalAlpha = (1 - age) * 0.42;
            drawSprite(g, activePlayerSprite, gh.x + playerSprite.ox, gVpy + playerSprite.oy - 8 * gDepth, 1, {
              scaleX: (gh.facing < 0 ? -1 : 1) * gDepth * 1.04,
              scaleY: gDepth * 0.97,
              rotate: gh.facing * 0.14,
              glow: i % 2 === 0 ? '#5cf7ff' : '#ff52b8',
              glowStrength: 0.75
            });
            g.restore();
          }
        }

        // Depth-scaled ground contact shadow & state-reactive rhythm aura
        const shScale = Math.max(0.62, 1 - hopY / 115) * pDepth;
        oval(g, x, vpy + 3, 35 * shScale, 8 * shScale, 'rgba(18, 9, 34, 0.46)');
        if (state.boost > 0 || hitPop > 0.1 || restorePop > 0.1 || isDashing || isFever || isFinaleClear) {
          g.save();
          const auraCol = restorePop > 0.1 || isFinaleClear ? '#ffe95c' : isDashing ? '#5cf7ff' : isFever ? '#dcff54' : '#ff6ad5';
          g.strokeStyle = auraCol;
          g.lineWidth = restorePop > 0.1 ? 3.5 : isFever ? 3 : 2.4;
          g.globalAlpha = Math.min(1, Math.max(state.boost * 3, hitPop, restorePop, isDashing ? 0.85 : 0, isFever ? 0.45 + pulse * 0.45 : 0, isFinaleClear ? 0.85 : 0));
          g.beginPath();
          g.ellipse(x, vpy + 2, (42 + pulse * 9 + restorePop * 18) * pDepth, (10 + restorePop * 4) * pDepth, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        drawSprite(g, activePlayerSprite, x + playerSprite.ox, vpy + playerSprite.oy - hopY, 1, {
          scaleX: sx,
          scaleY: sy,
          rotate: lean,
          glow: restorePop > 0.1 || isFinaleClear ? '#ffe95c' : isDashing ? '#5cf7ff' : hitPop > 0.15 ? '#fff275' : isFever ? '#dcff54' : '#ff69c8',
          glowStrength: restorePop > 0.1 ? 0.95 : isDashing ? 0.7 : hitPop > 0.15 ? 0.85 : isFever ? 0.48 + pulse * 0.3 : 0.25 + pulse * 0.18
        });
      }
    });
  } else {
    // Showcase pose on Title / Stage Select screens (commanding foreground hero next to enlarged storefronts)
    const heroX = cam + viewW * 0.72;
    const heroY = visualGroundY(laneY[1]) - 8;
    const bob = pulse * 6;
    queue.push({
      z: 7,
      draw: () => {
        oval(g, heroX, heroY + 4, 46, 10, 'rgba(18, 9, 34, 0.48)');
        drawSprite(g, playerSprite, heroX + playerSprite.ox, heroY + playerSprite.oy - bob, 1, {
          scaleX: 1.24,
          scaleY: 1.24 + pulse * 0.03,
          rotate: -0.02 + Math.sin(time * 2.2) * 0.02,
          glow: '#ff69c8',
          glowStrength: 0.4 + pulse * 0.3
        });
      }
    });
  }

  queue.sort((a, b) => a.z - b.z);
  for (const item of queue) item.draw();

  // 4. Opened Music Link Routes & Doorway Guide Beams
  if (!isShowcase) {
    for (const link of links) {
      if (!opened.has(link.id)) continue;
      const isLive = state.live.has(link.id);
      const col = isLive ? '#5efcff' : '#d2a8ff';
      const start = link.from;
      const end = link.to;
      const entryY = visualGroundY(laneY[link.entry]) - 4;
      g.save();
      line(g, start, SIDEWALK_Y, end, SIDEWALK_Y, col, link.shortcut ? 5 : 2.8);
      line(g, start, SIDEWALK_Y, start, entryY, col, 2.2);
      line(g, end, SIDEWALK_Y, end, entryY, col, 2.2);

      // Stylized floating route banner
      const mid = (start + end) / 2;
      const tag = `${link.name} ✓`;
      g.font = '900 12px "M PLUS Rounded 1c", system-ui, sans-serif';
      const tw = g.measureText(tag).width + 16;
      roundRectPath(g, mid - tw / 2, SIDEWALK_Y + 4, tw, 20, 5);
      g.fillStyle = '#150f24e6';
      g.fill();
      g.strokeStyle = col;
      g.lineWidth = 1.5;
      g.stroke();
      label(g, tag, mid, SIDEWALK_Y + 18, 12, col, 'center');
      g.restore();
    }

    // Active indoor target range bar
    const required = state.goalsGuide?.target;
    if (state.gate && required?.gate === state.gate.id) {
      const px = required.x;
      const y = visualGroundY(laneY[2]) + 8;
      const radius = state.stage.range;
      const left = Math.max(state.gate.from, px - radius);
      const right = Math.min(state.gate.to, px + radius);
      line(g, left, y, right, y, '#df9bff', 3.5);
      label(g, '◆', px, y + 18, 14, '#f4d1ff', 'center');
    }
  }

  // 5. Music Link Pairing Hints (animated glowing tether between linked instruments)
  if (!isShowcase && hints?.length) {
    g.save();
    g.setLineDash([7, 7]);
    g.lineDashOffset = -time * 42;
    for (const { from, to, link } of hints) {
      if (opened.size && link !== state.goalsGuide?.link) continue;
      const a = art.props[from.id];
      const b = art.props[to.id];
      const y1 = visualGroundY(laneY[from.lane]) + a.oy + a.h * 0.45;
      const y2 = visualGroundY(laneY[to.lane]) + b.oy + b.h * 0.45;
      const cyan = pulse > 0.5 ? '#8fffff' : '#58e0eecc';
      g.strokeStyle = cyan;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(from.x, y1);
      g.quadraticCurveTo((from.x + to.x) / 2, Math.min(y1, y2) - 48, to.x, y2);
      g.stroke();

      const toY = visualGroundY(laneY[to.lane]);
      g.setLineDash([]);
      roundRectPath(g, to.x + b.ox - 7, toY + b.oy - 7, b.w + 14, b.h + 14, 8);
      g.strokeStyle = cyan;
      g.lineWidth = 2.2;
      g.stroke();
      g.setLineDash([7, 7]);
    }
    g.restore();
  }

  // 7. Approaching / Lookahead Beat Guide on next playable prop while running
  if (!isShowcase && guide) {
    const { object, wait } = guide;
    const s = art.props[object.id];
    const cx = object.x;
    const top = visualGroundY(laneY[object.lane]) + s.oy;
    const glow = 1 - Math.min(1, wait / (beat * 1.6));
    const spread = 12 + (1 - glow) * 24;
    g.save();
    g.globalAlpha = 0.52 + glow * 0.45;
    g.strokeStyle = '#e5ff78';
    g.lineWidth = 2.2;
    g.setLineDash([6, 5]);
    roundRectPath(g, cx + s.ox - 5, top - 5, s.w + 10, s.h + 10, 8);
    g.stroke();
    g.setLineDash([]);
    line(g, cx - spread - 10, top - 18, cx - spread, top - 18, '#e5ff78', 3.2);
    line(g, cx + spread, top - 18, cx + spread + 10, top - 18, '#e5ff78', 3.2);
    oval(g, cx, top - 18, 2.5 + glow * 4.5, 2.5 + glow * 4.5, '#e5ff78');
    g.restore();
  }

  // 8. In-World Animated Iconic Beat Guide (All 12 Stages)
  if (!isShowcase && state.prompt?.visible && state.prompt.world) {
    drawActionWorldGuide(g, state, art, pulse);
  }

  // Click-to-walk neon destination marker on ground
  if (!isShowcase && state.walkTarget) {
    const wx = state.walkTarget.x;
    const wy = visualGroundY(laneY[lane]) + 4;
    const ws = playerDepthScale(laneY[lane]);
    const r = (14 + Math.sin(time * 12) * 3) * ws;
    g.save();
    g.strokeStyle = '#dcff54';
    g.lineWidth = 2.4;
    g.globalAlpha = 0.85;
    g.beginPath();
    g.ellipse(wx, wy, r * 1.4, r * 0.4, 0, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.ellipse(wx, wy, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
    g.fillStyle = '#5cf7ff';
    g.fill();
    g.restore();
  }

  // 9. World-space Particle & Shockwave FX
  drawEffects(g, fx, time);
  } finally {
    // Always restore camera transform back to screen space (1200x675)
    g.restore();
  }

  // 10. Screen-space Pop'n Electro-Waveform Command Dock Line + Approaching Beat Sparks + Orb Explosions
  drawWaveformDock(g, state, phase, pulse, beatEnergy, area.color, sat);

  if (mode === 'finale') {
    const isGrand = state.stage.number === 12 && state.clear;
    g.save();
    const fGrad = g.createLinearGradient(0, 0, W, H);
    fGrad.addColorStop(0, isGrand ? '#ff4fa844' : '#ff52b82a');
    fGrad.addColorStop(0.5, isGrand ? '#ffe95c33' : '#4ef4ff22');
    fGrad.addColorStop(1, isGrand ? '#48f3ff44' : '#d9fa542a');
    g.globalAlpha = 0.22 + pulse * (isGrand ? 0.42 : 0.32);
    g.fillStyle = fGrad;
    g.fillRect(0, 0, W, H);
    g.restore();

    // Non-intrusive musical celebration banner cleanly showcasing the completed street & song
    if (state.clear) {
      const bannerTitle = isGrand
        ? '✦ ALL 4 DISTRICTS UNITED — FINAL FESTIVAL ✦'
        : `✦ ${state.selectedRoute ? state.selectedRoute.name + ' COMPLETE' : 'STAGE CLEAR'} — FULL MIX LIVE ✦`;
      g.save();
      g.font = '900 18px "Archivo Black", "M PLUS Rounded 1c", system-ui, sans-serif';
      const tw = Math.min(W - 80, g.measureText(bannerTitle).width + 44);
      const bx = W / 2 - tw / 2;
      const by = 520;
      roundRectPath(g, bx, by, tw, 40, 10);
      g.fillStyle = 'rgba(18, 11, 34, 0.88)';
      g.fill();
      g.strokeStyle = isGrand ? '#ffe95c' : '#dcff54';
      g.lineWidth = 2.4;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(bannerTitle, W / 2, by + 20);
      g.restore();
    }
  }

  if (mode === 'play' && state.finaleAt === undefined) {
    drawOffscreenPointer(g, state.goalsGuide?.target, cam, viewW, pulse);
  }

  // Crisp Taiko judgment callout anchored tightly to the Judgment Zone — dynamically avoids heroine boots!
  if (!isShowcase && feedback && time < feedback.until) {
    const tm = getTaikoMetrics(!!state.isPortrait);
    const baseSx = feedback.x ?? tm.hitX;
    const heroScreenX = (x - cam) * zoom;
    const avoidBoots = !state.isPortrait && Math.abs(heroScreenX - baseSx) < 92;
    const judgeX = avoidBoots ? baseSx + 104 : baseSx;
    drawJudgment(g, judgeX, tm.waveY - 50, feedback, state.streak, time);
  }
}
