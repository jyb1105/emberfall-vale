// Emberfall Vale rendering: a pre-painted valley floor plus hand-drawn
// oblique-projection sprites (buildings, landmarks, people, the cart).
import { WORLD, ROADS, BUILDINGS, LANDMARKS, mulberry32, buildFlowers } from './world.js';

export const SQUASH = 0.86;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

// Paint the whole valley floor once: meadows, fields, river, coast and roads.
export function paintTerrain() {
  const c = document.createElement('canvas');
  c.width = WORLD.w;
  c.height = Math.round(WORLD.h * SQUASH);
  const g = c.getContext('2d');
  const Y = (y) => y * SQUASH;
  const rand = mulberry32(13579);

  const base = g.createLinearGradient(0, 0, WORLD.w, c.height);
  base.addColorStop(0, '#79a854');
  base.addColorStop(0.45, '#8fba5e');
  base.addColorStop(0.75, '#a8c46a');
  base.addColorStop(1, '#c2cd7d');
  g.fillStyle = base;
  g.fillRect(0, 0, c.width, c.height);

  // Meadow patches
  for (let i = 0; i < 260; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h, r = 60 + rand() * 220;
    const grad = g.createRadialGradient(x, Y(y), 0, x, Y(y), r);
    const tone = rand() < 0.5 ? 'rgba(90,140,60,0.20)' : 'rgba(190,205,110,0.18)';
    grad.addColorStop(0, tone);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(x, Y(y), r, r * SQUASH, 0, 0, 6.29); g.fill();
  }
  // North forest floor and castle hill
  g.fillStyle = 'rgba(52,96,52,0.35)';
  g.beginPath(); g.ellipse(1500, Y(330), 1500, 330 * SQUASH, 0, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(120,140,84,0.55)';
  g.beginPath(); g.ellipse(520, Y(380), 430, 300 * SQUASH, 0, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(150,150,140,0.5)';
  g.beginPath(); g.ellipse(520, Y(330), 250, 170 * SQUASH, 0, 0, 6.29); g.fill();

  // Crop fields near the windmill
  const fields = [[560, 1620, 420, 240, '#d9b45c'], [1020, 1660, 360, 220, '#b7c25e'],
    [600, 1300, 300, 170, '#c9a24e'], [1960, 1500, 380, 240, '#cdbb62']];
  for (const [x, y, w, d, col] of fields) {
    g.fillStyle = col;
    g.fillRect(x, Y(y), w, d * SQUASH);
    g.strokeStyle = 'rgba(120,90,40,0.35)';
    g.lineWidth = 3;
    for (let i = 1; i < 12; i++) {
      g.beginPath();
      g.moveTo(x + (w / 12) * i, Y(y));
      g.lineTo(x + (w / 12) * i, Y(y + d));
      g.stroke();
    }
    g.strokeStyle = 'rgba(90,70,40,0.6)';
    g.strokeRect(x, Y(y), w, d * SQUASH);
  }

  // Coast and sea (east)
  const sea = g.createLinearGradient(2760, 0, WORLD.w, 0);
  sea.addColorStop(0, '#e6d29a');
  sea.addColorStop(0.25, '#7fc4c9');
  sea.addColorStop(1, '#3d8fb8');
  g.fillStyle = sea;
  g.beginPath();
  g.moveTo(2790, 0);
  g.bezierCurveTo(2860, Y(600), 2780, Y(1050), 2900, Y(1500));
  g.bezierCurveTo(2960, Y(1900), 2920, Y(2200), 2980, Y(2400));
  g.lineTo(WORLD.w, Y(2400)); g.lineTo(WORLD.w, 0);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(2850, 0);
  g.bezierCurveTo(2910, Y(600), 2840, Y(1050), 2950, Y(1500));
  g.bezierCurveTo(3010, Y(1900), 2970, Y(2200), 3030, Y(2400));
  g.stroke();

  // River running north-south, crossed by the bridge
  const river = (width, style) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(2330, -40);
    g.bezierCurveTo(2260, Y(500), 2400, Y(850), 2315, Y(1115));
    g.bezierCurveTo(2240, Y(1450), 2380, Y(1900), 2300, Y(2440));
    g.stroke();
  };
  river(150, '#c9b57e');
  river(128, '#5aa7c4');
  river(88, '#79c2d8');
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 4;
  for (let i = 0; i < 46; i++) {
    const y = rand() * WORLD.h;
    const x = 2315 + Math.sin(y * 0.004) * 45 + (rand() - 0.5) * 60;
    g.beginPath(); g.moveTo(x - 22, Y(y)); g.lineTo(x + 22, Y(y)); g.stroke();
  }
  // Lake in the south-west
  g.fillStyle = '#6db3cc';
  g.beginPath(); g.ellipse(520, Y(2050), 300, 185 * SQUASH, 0, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.ellipse(450, Y(1990), 150, 60 * SQUASH, -0.4, 0, 6.29); g.fill();

  // Roads: dark edge, warm dirt, centre dashes
  const strokeRoad = (width, style, dash = []) => {
    g.strokeStyle = style;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.setLineDash(dash);
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => (i ? g.lineTo(x, Y(y)) : g.moveTo(x, Y(y))));
      g.stroke();
    }
    g.setLineDash([]);
  };
  strokeRoad(46, 'rgba(110,84,52,0.85)');
  strokeRoad(38, '#c8a876');
  strokeRoad(30, '#d6ba8a');
  strokeRoad(3, 'rgba(255,244,214,0.65)', [16, 22]);

  // Village plaza
  g.fillStyle = '#cbb489';
  g.beginPath(); g.ellipse(1450, Y(1150), 215, 150 * SQUASH, 0, 0, 6.29); g.fill();
  g.strokeStyle = 'rgba(120,94,58,0.55)';
  g.lineWidth = 4;
  for (const r of [70, 130, 190]) {
    g.beginPath(); g.ellipse(1450, Y(1150), r, r * 0.7 * SQUASH, 0, 0, 6.29); g.stroke();
  }
  // Fountain
  g.fillStyle = '#8fa3ad';
  g.beginPath(); g.ellipse(1450, Y(1150), 44, 30 * SQUASH, 0, 0, 6.29); g.fill();
  g.fillStyle = '#7fc4d8';
  g.beginPath(); g.ellipse(1450, Y(1150), 34, 22 * SQUASH, 0, 0, 6.29); g.fill();

  // Bridge deck over the river
  g.fillStyle = '#9a7448';
  g.fillRect(2225, Y(1078), 190, 74 * SQUASH);
  g.strokeStyle = 'rgba(80,56,30,0.8)';
  g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) {
    g.beginPath();
    g.moveTo(2225 + i * 24, Y(1078));
    g.lineTo(2225 + i * 24, Y(1152));
    g.stroke();
  }
  g.fillStyle = '#7d5c36';
  g.fillRect(2225, Y(1072), 190, 8);
  g.fillRect(2225, Y(1146), 190, 8);

  // Stone circle ground
  g.fillStyle = 'rgba(140,150,110,0.6)';
  g.beginPath(); g.ellipse(1760, Y(2080), 190, 140 * SQUASH, 0, 0, 6.29); g.fill();

  // Flowers everywhere the grass is
  for (const f of buildFlowers()) {
    if (f.x > 2240 && f.x < 2400) continue;
    g.fillStyle = f.c;
    g.beginPath(); g.arc(f.x, Y(f.y), f.r, 0, 6.29); g.fill();
  }
  // Grass tufts
  g.strokeStyle = 'rgba(70,120,50,0.5)';
  g.lineWidth = 2;
  for (let i = 0; i < 1400; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    g.beginPath();
    g.moveTo(x, Y(y));
    g.lineTo(x - 3, Y(y) - 7 - rand() * 6);
    g.moveTo(x + 3, Y(y));
    g.lineTo(x + 6, Y(y) - 6 - rand() * 6);
    g.stroke();
  }
  return c;
}

// --- Sprites. project(x, y, z) maps world to screen; s is the zoom. ---

export function drawTree(g, project, s, tree, time) {
  const [x, y] = project(tree.x, tree.y, 0);
  const k = tree.s * s;
  g.fillStyle = 'rgba(40,60,30,0.28)';
  g.beginPath(); g.ellipse(x + 8 * k, y + 4 * k, 26 * k, 9 * k, 0, 0, 6.29); g.fill();
  g.fillStyle = '#6d4a2f';
  g.fillRect(x - 3.5 * k, y - 26 * k, 7 * k, 27 * k);
  const sway = Math.sin(time * 0.0012 + tree.x * 0.01) * 2 * k;
  if (tree.pine) {
    const greens = ['#2e6b46', '#357a4e', '#3f8a58'];
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * k;
      const top = y - (86 - i * 24) * k;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(x + sway * (i + 1) * 0.4, top);
      g.lineTo(x - w / 2, top + 40 * k);
      g.lineTo(x + w / 2, top + 40 * k);
      g.closePath(); g.fill();
    }
  } else {
    const greens = ['#4d8a3f', '#5da04a', '#74b657'];
    const blobs = [[0, -64, 30], [-24, -46, 22], [24, -46, 22], [0, -40, 24]];
    blobs.forEach(([dx, dy, r], i) => {
      g.fillStyle = greens[i % 3];
      g.beginPath(); g.arc(x + dx * k + sway, y + dy * k, r * k, 0, 6.29); g.fill();
    });
    g.fillStyle = 'rgba(255,240,180,0.35)';
    g.beginPath(); g.arc(x - 10 * k + sway, y - 72 * k, 13 * k, 0, 6.29); g.fill();
    if (tree.hue > 0.72) {
      g.fillStyle = '#d9534f';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.arc(x + Math.sin(i * 2.4 + tree.x) * 22 * k, y - (44 + (i % 3) * 14) * k, 3.2 * k, 0, 6.29);
        g.fill();
      }
    }
  }
}

export function drawBuilding(g, project, s, b, night) {
  const [x, y] = project(b.x, b.y, 0);
  const w = b.w * s, d = b.d * SQUASH * s, h = b.h * s;
  g.fillStyle = 'rgba(40,50,30,0.30)';
  g.beginPath(); g.ellipse(x + 14 * s, y + d / 2 + 6 * s, w * 0.62, d * 0.34, 0, 0, 6.29); g.fill();
  // Side wall then front wall
  g.fillStyle = shade(b.wall, 0.78);
  g.beginPath();
  g.moveTo(x + w / 2, y - d / 2); g.lineTo(x + w / 2 + 16 * s, y - d / 2 - 12 * s);
  g.lineTo(x + w / 2 + 16 * s, y + d / 2 - h - 12 * s); g.lineTo(x + w / 2, y + d / 2 - h);
  g.closePath(); g.fill();
  g.fillStyle = b.wall;
  g.fillRect(x - w / 2, y + d / 2 - h, w, h);
  // Timber beams
  g.strokeStyle = 'rgba(110,78,48,0.55)';
  g.lineWidth = 3 * s;
  g.strokeRect(x - w / 2, y + d / 2 - h, w, h);
  g.beginPath();
  g.moveTo(x - w / 2, y + d / 2 - h * 0.55); g.lineTo(x + w / 2, y + d / 2 - h * 0.55);
  g.moveTo(x, y + d / 2 - h); g.lineTo(x, y + d / 2);
  g.stroke();
  // Roof: two slabs with a ridge
  const ry = y + d / 2 - h;
  g.fillStyle = shade(b.roof, 0.8);
  g.beginPath();
  g.moveTo(x, ry - d * 0.62); g.lineTo(x + w / 2 + 14 * s, ry + 4 * s);
  g.lineTo(x + w / 2 + 30 * s, ry - 8 * s); g.lineTo(x + 16 * s, ry - d * 0.62 - 12 * s);
  g.closePath(); g.fill();
  g.fillStyle = b.roof;
  g.beginPath();
  g.moveTo(x - w / 2 - 14 * s, ry + 4 * s); g.lineTo(x, ry - d * 0.62);
  g.lineTo(x + w / 2 + 14 * s, ry + 4 * s);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(70,40,30,0.35)';
  g.lineWidth = 2 * s;
  for (let i = 1; i < 4; i++) {
    const t = i / 4;
    g.beginPath();
    g.moveTo(x - (w / 2 + 14 * s) * (1 - t), ry + 4 * s - d * 0.62 * t);
    g.lineTo(x + (w / 2 + 14 * s) * (1 - t), ry + 4 * s - d * 0.62 * t);
    g.stroke();
  }
  // Door and glowing windows
  g.fillStyle = '#6d4a2f';
  g.fillRect(x - 11 * s, y + d / 2 - 34 * s, 22 * s, 34 * s);
  g.fillStyle = '#f2c14e';
  g.beginPath(); g.arc(x + 6 * s, y + d / 2 - 17 * s, 2.4 * s, 0, 6.29); g.fill();
  const win = night > 0.35 ? '#ffd97a' : '#bfe0ea';
  for (const dx of [-w * 0.32, w * 0.32]) {
    g.fillStyle = win;
    g.fillRect(x + dx - 10 * s, y + d / 2 - h + 16 * s, 20 * s, 20 * s);
    g.strokeStyle = 'rgba(110,78,48,0.8)';
    g.lineWidth = 2.5 * s;
    g.strokeRect(x + dx - 10 * s, y + d / 2 - h + 16 * s, 20 * s, 20 * s);
    g.beginPath();
    g.moveTo(x + dx, y + d / 2 - h + 16 * s); g.lineTo(x + dx, y + d / 2 - h + 36 * s);
    g.stroke();
  }
  // Chimney with smoke handled by caller particles; just the stack here
  g.fillStyle = '#9a8a7a';
  g.fillRect(x + w * 0.24, ry - d * 0.5, 14 * s, 30 * s);
}

export function drawCastle(g, project, s, time, night) {
  const lm = LANDMARKS[0];
  const [x, y] = project(lm.x, lm.y, 0);
  const k = s;
  g.fillStyle = 'rgba(40,50,40,0.3)';
  g.beginPath(); g.ellipse(x + 20 * k, y + 66 * k, 190 * k, 44 * k, 0, 0, 6.29); g.fill();
  const wall = '#b8b2a4', dark = '#8f897c', roof = '#5a6ba4';
  // Curtain wall
  g.fillStyle = wall;
  g.fillRect(x - 150 * k, y - 30 * k, 300 * k, 96 * k);
  g.fillStyle = dark;
  for (let i = 0; i < 12; i++) g.fillRect(x - 150 * k + i * 26 * k, y - 46 * k, 15 * k, 18 * k);
  // Gate
  g.fillStyle = '#4a3a2c';
  g.beginPath();
  g.moveTo(x - 26 * k, y + 66 * k); g.lineTo(x - 26 * k, y + 6 * k);
  g.quadraticCurveTo(x, y - 22 * k, x + 26 * k, y + 6 * k);
  g.lineTo(x + 26 * k, y + 66 * k); g.closePath(); g.fill();
  // Towers
  for (const dx of [-150, 150]) {
    g.fillStyle = wall;
    g.fillRect(x + dx * k - 34 * k, y - 150 * k, 68 * k, 216 * k);
    g.fillStyle = dark;
    g.fillRect(x + dx * k - 34 * k, y - 150 * k, 14 * k, 216 * k);
    g.fillStyle = roof;
    g.beginPath();
    g.moveTo(x + dx * k, y - 238 * k);
    g.lineTo(x + dx * k - 46 * k, y - 148 * k);
    g.lineTo(x + dx * k + 46 * k, y - 148 * k);
    g.closePath(); g.fill();
    const wave = Math.sin(time * 0.004 + dx) * 5 * k;
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 3 * k;
    g.beginPath(); g.moveTo(x + dx * k, y - 238 * k); g.lineTo(x + dx * k, y - 268 * k); g.stroke();
    g.fillStyle = '#c45a4a';
    g.beginPath();
    g.moveTo(x + dx * k, y - 268 * k);
    g.lineTo(x + dx * k + 34 * k, y - 260 * k + wave);
    g.lineTo(x + dx * k, y - 250 * k);
    g.closePath(); g.fill();
  }
  // Keep
  g.fillStyle = '#c4beb0';
  g.fillRect(x - 74 * k, y - 196 * k, 148 * k, 196 * k);
  g.fillStyle = dark;
  for (let i = 0; i < 6; i++) g.fillRect(x - 74 * k + i * 26 * k, y - 214 * k, 15 * k, 20 * k);
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(x, y - 300 * k); g.lineTo(x - 58 * k, y - 212 * k); g.lineTo(x + 58 * k, y - 212 * k);
  g.closePath(); g.fill();
  // Windows
  g.fillStyle = night > 0.35 ? '#ffd97a' : '#5a6b7a';
  for (const [dx, dy] of [[-40, -160], [0, -176], [40, -160], [-150, -110], [150, -110], [0, -90]]) {
    g.fillRect(x + dx * k - 6 * k, y + dy * k, 12 * k, 20 * k);
  }
}

export function drawLighthouse(g, project, s, time, night) {
  const lm = LANDMARKS[1];
  const [x, y] = project(lm.x, lm.y, 0);
  const k = s;
  g.fillStyle = 'rgba(40,50,40,0.3)';
  g.beginPath(); g.ellipse(x + 14 * k, y + 30 * k, 74 * k, 20 * k, 0, 0, 6.29); g.fill();
  // Rocks
  g.fillStyle = '#8f897c';
  for (const [dx, r] of [[-52, 30], [0, 40], [54, 28]]) {
    g.beginPath(); g.ellipse(x + dx * k, y + 22 * k, r * k, r * 0.55 * k, 0, 0, 6.29); g.fill();
  }
  // Striped tower, slightly tapered
  const bands = ['#e8e2d4', '#c45a4a', '#e8e2d4', '#c45a4a', '#e8e2d4'];
  bands.forEach((col, i) => {
    const y0 = y + 18 * k - i * 52 * k;
    const w0 = (46 - i * 4) * k, w1 = (42 - i * 4) * k;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - w0, y0); g.lineTo(x + w0, y0);
    g.lineTo(x + w1, y0 - 52 * k); g.lineTo(x - w1, y0 - 52 * k);
    g.closePath(); g.fill();
  });
  g.fillStyle = '#4a3a2c';
  g.fillRect(x - 11 * k, y - 16 * k, 22 * k, 34 * k);
  // Lamp room and rotating beam at night
  const lampY = y - 262 * k;
  if (night > 0.25) {
    const ang = time * 0.00045;
    const grad = g.createRadialGradient(x, lampY, 0, x, lampY, 420 * k);
    grad.addColorStop(0, `rgba(255,230,150,${0.5 * night})`);
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x, lampY);
    g.arc(x, lampY, 420 * k, ang - 0.16, ang + 0.16);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#3a4a5a';
  g.fillRect(x - 26 * k, lampY - 8 * k, 52 * k, 30 * k);
  g.fillStyle = night > 0.25 ? '#ffe9a0' : '#cfe8f2';
  g.fillRect(x - 16 * k, lampY - 2 * k, 32 * k, 20 * k);
  g.fillStyle = '#c45a4a';
  g.beginPath();
  g.moveTo(x, lampY - 48 * k); g.lineTo(x - 32 * k, lampY - 8 * k); g.lineTo(x + 32 * k, lampY - 8 * k);
  g.closePath(); g.fill();
}

export function drawWindmill(g, project, s, time) {
  const lm = LANDMARKS[2];
  const [x, y] = project(lm.x, lm.y, 0);
  const k = s;
  g.fillStyle = 'rgba(40,50,30,0.3)';
  g.beginPath(); g.ellipse(x + 12 * k, y + 34 * k, 66 * k, 18 * k, 0, 0, 6.29); g.fill();
  g.fillStyle = '#e8dcc0';
  g.beginPath();
  g.moveTo(x - 44 * k, y + 30 * k); g.lineTo(x - 28 * k, y - 150 * k);
  g.lineTo(x + 28 * k, y - 150 * k); g.lineTo(x + 44 * k, y + 30 * k);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(140,110,70,0.35)';
  g.beginPath();
  g.moveTo(x, y - 150 * k); g.lineTo(x + 28 * k, y - 150 * k);
  g.lineTo(x + 44 * k, y + 30 * k); g.lineTo(x, y + 30 * k);
  g.closePath(); g.fill();
  g.fillStyle = '#8a5a3a';
  g.beginPath();
  g.moveTo(x, y - 196 * k); g.lineTo(x - 38 * k, y - 148 * k); g.lineTo(x + 38 * k, y - 148 * k);
  g.closePath(); g.fill();
  g.fillStyle = '#6d4a2f';
  g.fillRect(x - 12 * k, y - 6 * k, 24 * k, 36 * k);
  g.fillStyle = '#bfe0ea';
  g.fillRect(x - 9 * k, y - 96 * k, 18 * k, 18 * k);
  // Sails
  const hubY = y - 158 * k;
  const ang = time * 0.0006;
  g.strokeStyle = '#7d5c36';
  g.lineWidth = 5 * k;
  for (let i = 0; i < 4; i++) {
    const a = ang + (i * Math.PI) / 2;
    const ex = x + Math.cos(a) * 104 * k, ey = hubY + Math.sin(a) * 104 * k;
    g.beginPath(); g.moveTo(x, hubY); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = 'rgba(250,244,224,0.92)';
    const px = Math.cos(a + Math.PI / 2) * 26 * k, py = Math.sin(a + Math.PI / 2) * 26 * k;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * 34 * k, hubY + Math.sin(a) * 34 * k);
    g.lineTo(ex, ey);
    g.lineTo(ex + px, ey + py);
    g.lineTo(x + Math.cos(a) * 34 * k + px, hubY + Math.sin(a) * 34 * k + py);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#5a4230';
  g.beginPath(); g.arc(x, hubY, 9 * k, 0, 6.29); g.fill();
}

export function drawStones(g, project, s, time, night) {
  const lm = LANDMARKS[3];
  const k = s;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const wx = lm.x + Math.cos(a) * 130;
    const wy = lm.y + Math.sin(a) * 92;
    const [x, y] = project(wx, wy, 0);
    const h = (74 + (i % 3) * 22) * k;
    g.fillStyle = 'rgba(40,50,40,0.3)';
    g.beginPath(); g.ellipse(x + 8 * k, y + 6 * k, 26 * k, 8 * k, 0, 0, 6.29); g.fill();
    g.fillStyle = i % 2 ? '#9aa39b' : '#aeb6ab';
    g.beginPath();
    g.moveTo(x - 17 * k, y);
    g.lineTo(x - 13 * k, y - h);
    g.quadraticCurveTo(x, y - h - 14 * k, x + 14 * k, y - h + 6 * k);
    g.lineTo(x + 17 * k, y);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(90,110,90,0.5)';
    g.fillRect(x - 13 * k, y - h * 0.4, 8 * k, h * 0.4);
    // Ember rune
    const pulse = 0.55 + Math.sin(time * 0.003 + i) * 0.45;
    g.fillStyle = `rgba(255,${140 + Math.floor(pulse * 60)},60,${0.5 + pulse * 0.5})`;
    g.beginPath(); g.arc(x, y - h * 0.62, 4.5 * k, 0, 6.29); g.fill();
  }
  if (night > 0.3) {
    const [cx, cy] = project(lm.x, lm.y, 0);
    const grad = g.createRadialGradient(cx, cy - 30 * k, 0, cx, cy - 30 * k, 190 * k);
    grad.addColorStop(0, `rgba(255,170,80,${0.22 * night})`);
    grad.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(cx, cy - 30 * k, 190 * k, 0, 6.29); g.fill();
  }
}

export function drawShrine(g, project, s) {
  const lm = LANDMARKS[4];
  const [x, y] = project(lm.x, lm.y, 0);
  const k = s;
  g.fillStyle = '#8a6a48';
  g.fillRect(x - 52 * k, y - 84 * k, 10 * k, 84 * k);
  g.fillRect(x + 42 * k, y - 84 * k, 10 * k, 84 * k);
  g.fillStyle = '#a44a3a';
  g.beginPath();
  g.moveTo(x - 74 * k, y - 84 * k);
  g.quadraticCurveTo(x, y - 122 * k, x + 74 * k, y - 84 * k);
  g.lineTo(x + 60 * k, y - 70 * k);
  g.quadraticCurveTo(x, y - 100 * k, x - 60 * k, y - 70 * k);
  g.closePath(); g.fill();
  g.fillStyle = '#cfc8b8';
  g.fillRect(x - 26 * k, y - 44 * k, 52 * k, 44 * k);
  g.fillStyle = '#f2a541';
  g.beginPath(); g.arc(x, y - 58 * k, 8 * k, 0, 6.29); g.fill();
}

export function drawPerson(g, project, s, p, time) {
  const [x, y] = project(p.x, p.y, 0);
  const k = s * (p.scale || 1);
  const bob = p.moving ? Math.abs(Math.sin(time * 0.012 + (p.phase || 0))) * 4 * k : Math.sin(time * 0.002 + (p.phase || 0)) * 1.2 * k;
  const face = p.face || 1;
  g.fillStyle = 'rgba(40,50,30,0.32)';
  g.beginPath(); g.ellipse(x, y + 3 * k, 17 * k, 6 * k, 0, 0, 6.29); g.fill();
  // Legs
  const stride = p.moving ? Math.sin(time * 0.012 + (p.phase || 0)) * 8 * k : 0;
  g.strokeStyle = '#4a4038';
  g.lineWidth = 6 * k;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 4 * k, y - 16 * k - bob); g.lineTo(x - 5 * k + stride, y - 1 * k);
  g.moveTo(x + 4 * k, y - 16 * k - bob); g.lineTo(x + 5 * k - stride, y - 1 * k);
  g.stroke();
  // Cloak / tunic
  g.fillStyle = p.cloak;
  g.beginPath();
  g.moveTo(x, y - 52 * k - bob);
  g.quadraticCurveTo(x + 17 * k, y - 44 * k - bob, x + 14 * k, y - 12 * k - bob);
  g.quadraticCurveTo(x, y - 6 * k - bob, x - 14 * k, y - 12 * k - bob);
  g.quadraticCurveTo(x - 17 * k, y - 44 * k - bob, x, y - 52 * k - bob);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath();
  g.moveTo(x, y - 52 * k - bob);
  g.quadraticCurveTo(x + 10 * k, y - 40 * k - bob, x + 8 * k, y - 14 * k - bob);
  g.lineTo(x, y - 12 * k - bob);
  g.closePath(); g.fill();
  // Belt and satchel
  g.fillStyle = '#6d4a2f';
  g.fillRect(x - 12 * k, y - 26 * k - bob, 24 * k, 5 * k);
  g.fillStyle = '#a4763f';
  g.fillRect(x + face * 9 * k - 6 * k, y - 24 * k - bob, 12 * k, 11 * k);
  // Arms
  g.strokeStyle = shade(p.cloak, 0.85);
  g.lineWidth = 6.5 * k;
  const swing = p.moving ? Math.sin(time * 0.012 + (p.phase || 0)) * 7 * k : 0;
  g.beginPath();
  g.moveTo(x - 11 * k, y - 46 * k - bob); g.lineTo(x - 16 * k, y - 26 * k - bob + swing);
  g.moveTo(x + 11 * k, y - 46 * k - bob); g.lineTo(x + 16 * k, y - 26 * k - bob - swing);
  g.stroke();
  // Head, hair, hood rim
  g.fillStyle = '#f0c8a0';
  g.beginPath(); g.arc(x, y - 62 * k - bob, 11.5 * k, 0, 6.29); g.fill();
  g.fillStyle = p.hair || '#5a4230';
  g.beginPath(); g.arc(x, y - 66 * k - bob, 11.5 * k, Math.PI * 1.02, Math.PI * 1.98); g.fill();
  g.fillRect(x - 11.5 * k, y - 66 * k - bob, 4 * k, 12 * k);
  g.fillRect(x + 7.5 * k, y - 66 * k - bob, 4 * k, 12 * k);
  g.fillStyle = '#3a2e26';
  g.beginPath();
  g.arc(x + face * 4 * k, y - 61 * k - bob, 1.7 * k, 0, 6.29);
  g.arc(x + face * 9 * k, y - 61 * k - bob, 1.7 * k, 0, 6.29);
  g.fill();
  if (p.scarf) {
    g.fillStyle = p.scarf;
    g.fillRect(x - 10 * k, y - 54 * k - bob, 20 * k, 6 * k);
    g.beginPath();
    g.moveTo(x - face * 8 * k, y - 50 * k - bob);
    g.lineTo(x - face * 20 * k, y - 34 * k - bob + Math.sin(time * 0.006) * 3 * k);
    g.lineTo(x - face * 10 * k, y - 32 * k - bob);
    g.closePath(); g.fill();
  }
}

export function drawCart(g, project, s, cart, time) {
  const [x, y] = project(cart.x, cart.y, 0);
  const k = s;
  const face = cart.face || 1;
  const bob = cart.moving ? Math.abs(Math.sin(time * 0.014)) * 2.5 * k : 0;
  g.fillStyle = 'rgba(40,50,30,0.32)';
  g.beginPath(); g.ellipse(x, y + 8 * k, 74 * k, 15 * k, 0, 0, 6.29); g.fill();
  // Horse
  const hx = x + face * 58 * k, hy = y - 34 * k - bob;
  g.strokeStyle = '#7a5a40';
  g.lineWidth = 7 * k;
  g.lineCap = 'round';
  const gallop = cart.moving ? Math.sin(time * 0.016) * 12 * k : 0;
  g.beginPath();
  g.moveTo(hx - 20 * k, hy + 16 * k); g.lineTo(hx - 24 * k + gallop, y + 4 * k);
  g.moveTo(hx - 8 * k, hy + 18 * k); g.lineTo(hx - 4 * k - gallop, y + 4 * k);
  g.moveTo(hx + 22 * k, hy + 16 * k); g.lineTo(hx + 26 * k - gallop, y + 4 * k);
  g.moveTo(hx + 32 * k, hy + 14 * k); g.lineTo(hx + 38 * k + gallop, y + 4 * k);
  g.stroke();
  g.fillStyle = '#96684a';
  g.beginPath(); g.ellipse(hx, hy, 40 * k, 21 * k, 0, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(255,235,200,0.25)';
  g.beginPath(); g.ellipse(hx - 8 * k, hy - 8 * k, 24 * k, 10 * k, -0.2, 0, 6.29); g.fill();
  // Neck and head
  g.strokeStyle = '#96684a';
  g.lineWidth = 17 * k;
  g.beginPath();
  g.moveTo(hx + face * 30 * k, hy - 8 * k);
  g.lineTo(hx + face * 52 * k, hy - 34 * k);
  g.stroke();
  g.fillStyle = '#a4765a';
  g.beginPath();
  g.ellipse(hx + face * 62 * k, hy - 34 * k, 17 * k, 10 * k, face * 0.5, 0, 6.29);
  g.fill();
  g.fillStyle = '#5a4230';
  g.beginPath();
  g.moveTo(hx + face * 44 * k, hy - 52 * k);
  g.lineTo(hx + face * 52 * k, hy - 66 * k);
  g.lineTo(hx + face * 56 * k, hy - 50 * k);
  g.closePath(); g.fill();
  // Mane and tail
  g.strokeStyle = '#4a3428';
  g.lineWidth = 8 * k;
  g.beginPath();
  g.moveTo(hx + face * 40 * k, hy - 48 * k);
  g.quadraticCurveTo(hx + face * 22 * k, hy - 30 * k, hx + face * 26 * k, hy - 8 * k);
  g.moveTo(hx - face * 38 * k, hy - 10 * k);
  g.quadraticCurveTo(hx - face * 54 * k, hy + 8 * k, hx - face * 48 * k, hy + 30 * k);
  g.stroke();
  g.fillStyle = '#2e2119';
  g.beginPath(); g.arc(hx + face * 58 * k, hy - 38 * k, 2.6 * k, 0, 6.29); g.fill();
  // Harness shafts
  g.strokeStyle = '#6d4a2f';
  g.lineWidth = 4 * k;
  g.beginPath();
  g.moveTo(x + face * 6 * k, y - 26 * k);
  g.lineTo(hx - face * 26 * k, hy + 6 * k);
  g.stroke();
  // Cart bed, canopy, crates
  const cx = x - face * 34 * k, cy = y - 30 * k - bob;
  g.fillStyle = '#8a6238';
  g.fillRect(cx - 42 * k, cy - 16 * k, 84 * k, 26 * k);
  g.strokeStyle = 'rgba(80,56,30,0.7)';
  g.lineWidth = 2.5 * k;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(cx - 42 * k, cy - 16 * k + i * 7 * k);
    g.lineTo(cx + 42 * k, cy - 16 * k + i * 7 * k);
    g.stroke();
  }
  g.fillStyle = '#b5772e';
  g.fillRect(cx - 34 * k, cy - 40 * k, 30 * k, 26 * k);
  g.fillStyle = '#7a9a5a';
  g.beginPath(); g.ellipse(cx + 22 * k, cy - 26 * k, 20 * k, 13 * k, 0, 0, 6.29); g.fill();
  g.strokeStyle = '#6d4a2f';
  g.lineWidth = 4 * k;
  g.beginPath();
  g.moveTo(cx - 38 * k, cy - 14 * k); g.quadraticCurveTo(cx, cy - 84 * k, cx + 38 * k, cy - 14 * k);
  g.stroke();
  g.fillStyle = 'rgba(232,220,192,0.92)';
  g.beginPath();
  g.moveTo(cx - 40 * k, cy - 30 * k);
  g.quadraticCurveTo(cx, cy - 88 * k, cx + 40 * k, cy - 30 * k);
  g.quadraticCurveTo(cx, cy - 52 * k, cx - 40 * k, cy - 30 * k);
  g.closePath(); g.fill();
  // Wheels
  for (const dx of [-30, 30]) {
    const wx = cx + dx * k, wy = y + 2 * k;
    g.strokeStyle = '#5a4230';
    g.lineWidth = 5 * k;
    g.beginPath(); g.arc(wx, wy - 14 * k, 16 * k, 0, 6.29); g.stroke();
    const rot = cart.moving ? time * 0.01 : 0.6;
    g.lineWidth = 3 * k;
    for (let i = 0; i < 3; i++) {
      const a = rot + (i * Math.PI) / 3;
      g.beginPath();
      g.moveTo(wx - Math.cos(a) * 15 * k, wy - 14 * k - Math.sin(a) * 15 * k);
      g.lineTo(wx + Math.cos(a) * 15 * k, wy - 14 * k + Math.sin(a) * 15 * k);
      g.stroke();
    }
  }
}

export function drawLantern(g, project, s, l, lit, time, night) {
  const [x, y] = project(l.x, l.y, 0);
  const k = s;
  g.fillStyle = '#4a4238';
  g.fillRect(x - 2.5 * k, y - 64 * k, 5 * k, 64 * k);
  g.beginPath();
  g.moveTo(x, y - 64 * k); g.lineTo(x + 16 * k, y - 64 * k); g.lineTo(x + 16 * k, y - 56 * k);
  g.strokeStyle = '#4a4238'; g.lineWidth = 4 * k; g.stroke();
  const lx = x + 16 * k, ly = y - 44 * k;
  if (lit) {
    const flicker = 0.85 + Math.sin(time * 0.02 + l.x) * 0.15;
    const grad = g.createRadialGradient(lx, ly, 0, lx, ly, 90 * k);
    grad.addColorStop(0, `rgba(255,205,110,${(0.35 + night * 0.4) * flicker})`);
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(lx, ly, 90 * k, 0, 6.29); g.fill();
  }
  g.fillStyle = '#3a342c';
  g.fillRect(lx - 9 * k, ly - 13 * k, 18 * k, 24 * k);
  g.fillStyle = lit ? '#ffcf7a' : '#8a94a0';
  g.fillRect(lx - 6 * k, ly - 10 * k, 12 * k, 18 * k);
  g.fillStyle = '#3a342c';
  g.beginPath();
  g.moveTo(lx, ly - 22 * k); g.lineTo(lx - 12 * k, ly - 12 * k); g.lineTo(lx + 12 * k, ly - 12 * k);
  g.closePath(); g.fill();
}

export { BUILDINGS, LANDMARKS };
