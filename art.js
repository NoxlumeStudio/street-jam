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

assetOverrides.player = { enabled: true };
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

const propAssets = [
  ['shutter-pop.webp', ['shutter', 'shutter-east', 'stage-02/a', 'stage-03/h']],
  ['neon-pop.webp', ['neon', 'neon-east', 'stage-12/b']],
  ['vending-pop.webp', ['machine']],
  ['manhole-pop.webp', ['cover']],
  ['window-pop.webp', ['window', 'window-east']],
  ['walker-pop.webp', ['walker']],
  ['accessory-stand.webp', ['stage-02/b']],
  ['percussion-pop.webp', ['stage-02/c', 'stage-03/g']],
  ['speaker-ribbon.webp', ['stage-02/d']],
  ['musicbox-pop.webp', ['stage-02/e']],
  ['vendor-pop.webp', ['stage-02/f', 'stage-03/f']],
  ['chorus-pop.webp', ['stage-02/g', 'stage-03/e', 'stage-12/i']],
  ['light-market.webp', ['stage-02/h']],
  ['synth-candy.webp', ['stage-03/a']],
  ['bass-candy.webp', ['stage-03/b', 'stage-03/c']],
  ['keyboard-candy.webp', ['stage-03/d']],
  ['shutter-underground.webp', ['stage-07/a', 'stage-09/c']],
  ['bass-graffiti.webp', ['stage-07/b', 'stage-08/e']],
  ['percussion-paint.webp', ['stage-07/c']],
  ['synth-underground.webp', ['stage-07/d', 'stage-09/d']],
  ['melody-graffiti.webp', ['stage-07/e', 'stage-08/c']],
  ['mc-underground.webp', ['stage-07/f', 'stage-09/f']],
  ['light-underground.webp', ['stage-07/g', 'stage-08/g', 'stage-09/h']],
  ['skate-ramp.webp', ['stage-08/a']],
  ['synth-skate.webp', ['stage-08/b']],
  ['percussion-metal.webp', ['stage-08/d', 'stage-09/g']],
  ['pa-underground.webp', ['stage-08/f', 'stage-09/e']],
  ['subwoofer-a.webp', ['stage-09/a']],
  ['subwoofer-b.webp', ['stage-09/b']],
  ['coin-slot.webp', ['stage-04/a']],
  ['arcade-pixel.webp', ['stage-04/b']],
  ['arcade-boss.webp', ['stage-04/c']],
  ['arcade-sound.webp', ['stage-04/d']],
  ['walker-arcade.webp', ['stage-04/e']],
  ['rhythm-arcade.webp', ['stage-04/f']],
  ['display-retro.webp', ['stage-04/g']],
  ['drum-retro.webp', ['stage-05/a', 'stage-05/c', 'stage-06/a']],
  ['bass-retro.webp', ['stage-05/b', 'stage-05/f', 'stage-06/b']],
  ['keyboard-disco.webp', ['stage-05/d']],
  ['turntable-retro.webp', ['stage-05/e']],
  ['chorus-retro.webp', ['stage-05/g', 'stage-06/e']],
  ['synth-funk.webp', ['stage-06/c']],
  ['speaker-retro.webp', ['stage-06/d']],
  ['dance-pad.webp', ['stage-06/f']],
  ['light-disco.webp', ['stage-06/g']],
  ['bass-neon-pink.webp', ['stage-10/a']],
  ['bass-neon-cyan.webp', ['stage-10/c']],
  ['controller-neon.webp', ['stage-10/b', 'stage-11/g', 'stage-12/g']],
  ['drum-neon.webp', ['stage-10/d', 'stage-11/a', 'stage-11/d']],
  ['synth-neon-pa.webp', ['stage-10/e', 'stage-10/f']],
  ['harmony-neon.webp', ['stage-10/g']],
  ['display-cyber.webp', ['stage-11/b']],
  ['tower-signal.webp', ['stage-11/c']],
  ['amplifier-cyber.webp', ['stage-11/e', 'stage-12/f']],
  ['tower-relay.webp', ['stage-11/f']],
  ['shutter-festival.webp', ['stage-12/a']],
  ['arcade-festival.webp', ['stage-12/c']],
  ['rail-festival.webp', ['stage-12/d']],
  ['pa-festival.webp', ['stage-12/e']],
  ['vocalist-festival.webp', ['stage-12/h']]
];
for (const [file, keys] of propAssets) {
  for (const key of keys) assetOverrides[key] = { enabled: true, src: 'assets/' + file };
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

// Camera framing constants (strictly separated from gameplay logical coordinates)
export const CAMERA_ZOOM = {
  play: 1.34,
  title: 1.2,
  select: 1.2,
  finale: 1.24,
  results: 1.2,
  ending: 1.18
};

export function cameraMetrics(mode, stageLength) {
  const zoom = CAMERA_ZOOM[mode] ?? CAMERA_ZOOM.play;
  const viewW = W / zoom;
  const maxCam = Math.max(0, stageLength - viewW);
  // Anchor sidewalk line (y=352) to screen y=362 so buildings sit cleanly below HUD and road fills bottom
  const horizonScreenY = mode === 'title' ? 378 : 360;
  return { zoom, viewW, maxCam, horizonScreenY };
}

const cachedArt = new WeakMap();
const images = new Map();

// Preserved native aspect ratios at enlarged world scale for sharp 1:1 presence under zoom
const propSizes = {
  DRUM: [142, 116],
  BASS: [148, 67],
  SYNTH: [80, 128],
  MELODY: [140, 93],
  PERC: [116, 39],
  VOICE: [98, 157],
  HARM: [120, 95],
  AUX: [108, 70]
};

function propAnchorOffset(o, w, h) {
  if (o.role === 'PERC') return { ox: -w / 2, oy: -h * 0.56, grounded: true, wall: false };
  if (o.role === 'VOICE') return { ox: -w / 2, oy: -h, grounded: true, wall: false };
  if (o.lane === 2) return { ox: -w / 2, oy: -h - 2, grounded: false, wall: true };
  if (o.role === 'BASS' && o.lane === 0) return { ox: -w / 2, oy: -h - 26, grounded: false, wall: true };
  if (o.role === 'DRUM' && o.lane === 0) return { ox: -w / 2, oy: -h - 8, grounded: true, wall: true };
  if (o.lane === 1) return { ox: -w / 2, oy: -h + 4, grounded: true, wall: false };
  return { ox: -w / 2, oy: -h - 6, grounded: true, wall: false };
}

function stageArt(stage) {
  if (cachedArt.has(stage)) return cachedArt.get(stage);
  const area = areas[stage.area];
  const prefix = stagePrefix(stage.number);
  const sprite = (name, w, h, z, paint, anchor) =>
    graphic(prefix + name, w, h, z, paint, { ...anchor, ...assetOverrides[prefix + name] });

  const widthRatio = stage.length / 1590;
  // Maintain natural building proportions across longer/shorter stages
  const heightScale = Math.max(0.96, Math.min(1.16, widthRatio));

  const art = {
    sky: sprite('sky', 1200, 675, 0, g => sky(g, area), { x: 0, y: 0 }),
    street: sprite('street', stage.length, 323, 2, g => street(g, stage.length), { x: 0, y: SIDEWALK_Y }),
    buildings: facades.map(([base, _y, baseW, baseH, , c], i) => {
      const x = Math.round(base * widthRatio);
      const nextBase = i < facades.length - 1 ? facades[i + 1][0] : 1590;
      const nextX = Math.round(nextBase * widthRatio);
      const w = Math.max(120, nextX - x + 2);
      const h = Math.round(baseH * heightScale);
      const y = SIDEWALK_Y - h;
      const shopName = (stage.shops ?? area.shops)[i];
      return sprite('building-' + (i + 1), w, h, 1, g => building(g, w, h, shopName, i % 2 ? area.color : c, i), {
        x,
        y,
        shopName
      });
    }),
    props: Object.fromEntries(
      stage.objects.map(o => {
        const [w, h] = propSizes[o.role];
        const anchor = propAnchorOffset(o, w, h);
        const z = o.lane === 1 ? 6 : o.lane === 2 ? 3.6 : 4.2;
        return [o.id, sprite(o.art || o.id, w, h, z, g => prop(g, o, w, h), anchor)];
      })
    ),
    doors: stage.links.map((l, i) => {
      const dw = 86;
      const dh = 112;
      return sprite('door-' + (i + 1), dw, dh, 3, door, {
        x: (l.from + l.to) / 2 - dw / 2,
        y: SIDEWALK_Y - dh
      });
    }),
    player: graphic('player', 114, 161, 5, person, { ox: -57, oy: -161, ...assetOverrides.player }),
    spark: graphic('spark', 110, 110, 8, spark, { ox: -55, oy: -55, ...assetOverrides.spark })
  };

  for (const v of [art.sky, art.street, ...art.buildings, ...Object.values(art.props), ...art.doors, art.player, art.spark]) {
    if (!v.enabled) continue;
    for (const path of [v.src, v.dullSrc].filter(Boolean)) {
      if (!images.has(path)) {
        const im = new Image();
        im.src = path;
        images.set(path, im);
      }
    }
  }
  cachedArt.set(stage, art);
  return art;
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
function prop(g, { role, variant }, w, h) {
  const c = palette[(roles.indexOf(role) + variant) % palette.length];
  box(g, 0, 0, w, h, '#201a2a');
  box(g, 4, 4, w - 8, h - 8, c);
  label(g, role, w / 2, h / 2 + 6, 16, '#211a2c', 'center');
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

// --- Stylized distant skyline parallax layer ---
function drawDistantSkyline(g, area, cam, sat) {
  g.save();
  if (sat < 0.99) g.filter = `saturate(${Math.max(0.08, sat * 0.85)})`;
  const parallax = cam * 0.28;
  g.fillStyle = area.sky[0];
  g.globalAlpha = 0.42;
  for (let i = -1; i < 24; i++) {
    const bw = 62 + ((i * 37) % 48);
    const bh = 95 + ((i * 73) % 135);
    const bx = ((i * 78 - parallax) % (W + 240) + (W + 240)) % (W + 240) - 120;
    const by = 370 - bh;
    g.fillRect(bx, by, bw, bh);
    // Tiny glowing distant city windows
    g.fillStyle = area.color;
    g.globalAlpha = 0.22 + sat * 0.28;
    for (let wy = by + 12; wy < 310; wy += 18) {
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
  const sidewalkHeight = 76;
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

// --- Dynamic Beat Electro-Waveform across the Street (Concept-Art Inspired) ---
function drawBeatWaveform(g, cam, viewW, lane, phase, pulse, energy, areaColor, sat) {
  const baseY = lane === 1 ? laneY[1] + 22 : laneY[0] + 18;
  const startX = cam - 40;
  const endX = cam + viewW + 40;
  const amp = (4 + pulse * 14 + energy * 10) * (0.45 + sat * 0.55);

  g.save();
  // Soft neon under-glow
  const grad = g.createLinearGradient(startX, baseY, endX, baseY);
  grad.addColorStop(0, '#ff52a8');
  grad.addColorStop(0.5, '#3ff4ff');
  grad.addColorStop(1, areaColor || '#d9fa54');

  g.globalAlpha = 0.25 + pulse * 0.45;
  g.strokeStyle = grad;
  g.lineWidth = 5 + pulse * 3;
  g.beginPath();
  for (let x = startX; x <= endX; x += 14) {
    const beatCycle = ((x * 0.015) - phase * Math.PI * 2);
    const spike = Math.pow(Math.max(0, Math.cos(beatCycle)), 6) * (Math.sin(x * 0.08) >= 0 ? 1 : -1);
    const wave = Math.sin(x * 0.025 + phase * Math.PI * 2) * 2.5 + spike * amp;
    if (x === startX) g.moveTo(x, baseY + wave);
    else g.lineTo(x, baseY + wave);
  }
  g.stroke();

  // Crisp bright core line
  g.globalAlpha = 0.55 + pulse * 0.4;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.6;
  g.stroke();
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

  // In-range converging beat timing ring (pure rhythm affordance, no fixed note lanes)
  if (isNear) {
    const topY = y + s.oy - 18;
    const distToBeat = Math.min(pulse, 1); // pulse=1 right on the beat!
    const outerR = 13 + (1 - distToBeat) * 26;
    const perfectZone = pulse > 0.72;

    g.save();
    // Target inner circle
    g.strokeStyle = perfectZone ? '#fff88f' : '#ffffffcc';
    g.lineWidth = perfectZone ? 3.5 : 2.2;
    g.beginPath();
    g.arc(cx, topY, 13, 0, Math.PI * 2);
    g.stroke();

    // Converging outer timing ring
    g.strokeStyle = perfectZone ? '#ff52c8' : roleColor;
    g.lineWidth = perfectZone ? 3.5 : 2.4;
    g.globalAlpha = 0.45 + pulse * 0.55;
    g.beginPath();
    g.arc(cx, topY, outerR, 0, Math.PI * 2);
    g.stroke();

    // Inner music note icon
    g.globalAlpha = 1;
    g.fillStyle = perfectZone ? '#fff88f' : '#ffffff';
    g.font = '900 14px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('♪', cx, topY + 1);
    g.restore();

    // Crisp target frame around prop
    g.save();
    roundRectPath(g, cx + s.ox - 5, y + s.oy - 5, s.w + 10, s.h + 10, 8);
    g.strokeStyle = perfectZone ? '#fff06b' : roleColor;
    g.lineWidth = perfectZone ? 3 : 2;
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

// --- Particle & Shockwave FX Renderer ---
function drawEffects(g, fx, now) {
  if (!fx) return;

  // Expanding neon color restoration shockwaves
  for (let i = fx.waves.length - 1; i >= 0; i--) {
    const wv = fx.waves[i];
    const age = (now - wv.born) / wv.dur;
    if (age >= 1) {
      fx.waves.splice(i, 1);
      continue;
    }
    const ease = 1 - Math.pow(1 - age, 3);
    const r = wv.r0 + (wv.r1 - wv.r0) * ease;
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
    g.arc(wv.x, wv.y, r * 0.78, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  // Link completion energy arcs
  for (let i = fx.arcs.length - 1; i >= 0; i--) {
    const arc = fx.arcs[i];
    const age = (now - arc.born) / arc.dur;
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
  const pop = elapsed < 0.09 ? 0.7 + (elapsed / 0.09) * 0.45 : 1.15 - Math.min(0.15, (elapsed - 0.09) * 0.8);
  const alpha = Math.min(1, remain / 0.14);
  const floatY = -elapsed * 26;

  g.save();
  g.translate(sx, sy + floatY);
  g.scale(pop, pop);
  g.rotate(feedback.text === 'MISS' ? 0.04 : -0.07);
  g.globalAlpha = alpha;

  const isPerfect = feedback.text === 'PERFECT';
  const isGood = feedback.text === 'GOOD';
  const text = feedback.text === 'MISS' ? 'MISS' : feedback.text + '!';

  g.font = '900 38px "Archivo Black", Impact, system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  // Drop shadow & thick anime comic stroke
  g.strokeStyle = '#160d24';
  g.lineWidth = 9;
  g.strokeText(text, 2, 3);

  const grad = g.createLinearGradient(0, -18, 0, 18);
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

  // Combo badge right underneath on streaks >= 2
  if (!feedback.detail && streak >= 2 && (isPerfect || isGood)) {
    g.font = '900 18px "Archivo Black", Impact, system-ui, sans-serif';
    const comboText = `COMBO ×${streak}`;
    g.strokeStyle = '#160d24';
    g.lineWidth = 6;
    g.strokeText(comboText, 0, 29);
    g.fillStyle = '#fff570';
    g.fillText(comboText, 0, 29);
  } else if (feedback.detail) {
    g.font = '900 15px "M PLUS Rounded 1c", system-ui, sans-serif';
    g.strokeStyle = '#160d24';
    g.lineWidth = 5;
    g.strokeText(feedback.detail, 0, 27);
    g.fillStyle = '#ffd6e8';
    g.fillText(feedback.detail, 0, 27);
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
  const py = 365;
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

  // 3. World-space 2.5D Camera Transform (Zoomed & Anchored to Horizon)
  g.save();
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

  // Interactive Music Props & Residents
  for (const o of objects) {
    if (!isShowcase && o.gate !== undefined && !opened.has(o.gate)) continue;
    const s = art.props[o.id];
    const oyPos = laneY[o.lane];
    const isRestored = isShowcase || restored.has(o.id);
    const isPlaying = !isShowcase && state.parts?.[o.role]?.id === o.id;
    const isNear = !isShowcase && near?.id === o.id;
    const rCol = roleColors[o.role] || '#ff5ca3';
    const lvl = roleLevels[o.role] ?? 0;

    queue.push({
      z: s.z,
      draw: () => {
        const bounce = isPlaying ? (pulse * 0.045 + lvl * 0.04) : isShowcase ? pulse * 0.025 : 0;
        const propSat = isRestored ? 1 : 0.07;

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
          glow: isPlaying ? rCol : isNear ? '#fff176' : null,
          glowStrength: isPlaying ? 0.5 + lvl * 0.5 : isNear ? 0.45 : 0,
          bright: isNear ? 1.08 : 1
        });
      }
    });
  }

  // Player Heroine with procedural anime motion (direction flip, running lean, beat bob, hit pop)
  const playerSprite = art.player;
  if (!isShowcase) {
    const isMoving = move !== 0;
    const stride = isMoving ? Math.abs(Math.sin(time * 14.5)) : 0;
    const hitPop = Math.max(0, state.hitAnim ?? 0);
    const laneHop = Math.max(0, state.laneHop ?? 0);
    const hopY = Math.sin(laneHop * Math.PI) * 26 + stride * 7 + pulse * (state.boost > 0 ? 7 : isMoving ? 3 : 2.5) + hitPop * 9;
    const lean = isMoving ? move * 0.085 : Math.sin(phase * Math.PI * 2) * 0.015;
    const sx = (facing < 0 ? -1 : 1) * (1 + hitPop * 0.1 - stride * 0.03);
    const sy = 1 + hitPop * 0.1 + stride * 0.045;

    queue.push({
      z: lane === 1 ? 7 : 5,
      draw: () => {
        // Ground contact shadow & neon sneaker aura
        const shScale = Math.max(0.65, 1 - hopY / 90);
        oval(g, x, py + 3, 34 * shScale, 8 * shScale, 'rgba(18, 9, 34, 0.44)');
        if (state.boost > 0 || hitPop > 0.1) {
          g.save();
          g.strokeStyle = '#ff6ad5';
          g.lineWidth = 2.5;
          g.globalAlpha = Math.max(state.boost * 4, hitPop);
          g.beginPath();
          g.ellipse(x, py + 2, 42 + pulse * 8, 11, 0, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }
        drawSprite(g, playerSprite, x + playerSprite.ox, py + playerSprite.oy - hopY, 1, {
          scaleX: sx,
          scaleY: sy,
          rotate: lean,
          glow: hitPop > 0.15 ? '#fff275' : '#ff69c8',
          glowStrength: hitPop > 0.15 ? 0.85 : 0.25 + pulse * 0.18
        });
      }
    });
  } else {
    // Showcase pose on Title / Stage Select screens (commanding hero presence on right half)
    const heroX = cam + viewW * 0.72;
    const heroY = laneY[0] + 44;
    const bob = pulse * 6;
    queue.push({
      z: 7,
      draw: () => {
        oval(g, heroX, heroY + 4, 42, 10, 'rgba(18, 9, 34, 0.48)');
        drawSprite(g, playerSprite, heroX + playerSprite.ox, heroY + playerSprite.oy - bob, 1, {
          scaleX: 1.18,
          scaleY: 1.18 + pulse * 0.03,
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
      g.save();
      line(g, start, SIDEWALK_Y, end, SIDEWALK_Y, col, link.shortcut ? 5 : 2.8);
      line(g, start, SIDEWALK_Y, start, laneY[link.entry] - 4, col, 2.2);
      line(g, end, SIDEWALK_Y, end, laneY[link.entry] - 4, col, 2.2);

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
      const y = laneY[2] + 8;
      const radius = state.stage.range;
      const left = Math.max(state.gate.from, px - radius);
      const right = Math.min(state.gate.to, px + radius);
      line(g, left, y, right, y, '#df9bff', 3.5);
      label(g, '◆', px, y + 18, 14, '#f4d1ff', 'center');
    }
  }

  // 5. Road Electro-Waveform Beat Pulse (replaces primitive rectangles)
  drawBeatWaveform(g, cam, viewW, isShowcase ? 1 : lane, phase, pulse, beatEnergy, area.color, sat);

  // 6. Music Link Pairing Hints (animated glowing tether between linked instruments)
  if (!isShowcase && hints?.length) {
    g.save();
    g.setLineDash([7, 7]);
    g.lineDashOffset = -time * 42;
    for (const { from, to, link } of hints) {
      if (opened.size && link !== state.goalsGuide?.link) continue;
      const a = art.props[from.id];
      const b = art.props[to.id];
      const y1 = laneY[from.lane] + a.oy + a.h * 0.45;
      const y2 = laneY[to.lane] + b.oy + b.h * 0.45;
      const cyan = pulse > 0.5 ? '#8fffff' : '#58e0eecc';
      g.strokeStyle = cyan;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(from.x, y1);
      g.quadraticCurveTo((from.x + to.x) / 2, Math.min(y1, y2) - 48, to.x, y2);
      g.stroke();

      g.setLineDash([]);
      roundRectPath(g, to.x + b.ox - 7, laneY[to.lane] + b.oy - 7, b.w + 14, b.h + 14, 8);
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
    const top = laneY[object.lane] + s.oy;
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

  // 8. World-space Particle & Shockwave FX
  drawEffects(g, fx, time);

  // Restore camera transform back to screen space (1200x675)
  g.restore();

  // 9. Screen-space Finale Festival Lightwash & Offscreen Target Pointer & Comic Judgment
  if (mode === 'finale') {
    g.save();
    const fGrad = g.createLinearGradient(0, 0, W, H);
    fGrad.addColorStop(0, '#ff52b833');
    fGrad.addColorStop(0.5, '#4ef4ff22');
    fGrad.addColorStop(1, '#d9fa5433');
    g.globalAlpha = 0.25 + pulse * 0.45;
    g.fillStyle = fGrad;
    g.fillRect(0, 0, W, H);
    g.restore();
  }

  if (mode === 'play' && state.finaleAt === undefined) {
    drawOffscreenPointer(g, state.goalsGuide?.target, cam, viewW, pulse);
  }

  if (!isShowcase && feedback && time < feedback.until) {
    const screenX = Math.max(130, Math.min(W - 130, (x - cam) * zoom));
    const screenY = Math.max(135, Math.min(H - 135, horizonScreenY + (py - 175 - SIDEWALK_Y) * zoom));
    drawJudgment(g, screenX, screenY, feedback, state.streak, time);
  }
}
