// Emberfall Vale — world data: one hand-built valley, seeded decoration.
// Everything here is original data for this game; no external assets are loaded.

export const WORLD = { w: 3200, h: 2400 };

// Deterministic RNG so every visit (and every screenshot) sees the same valley.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const VILLAGE = { x: 1450, y: 1150, name: 'Emberfall Village' };

// Roads are polylines the terrain painter strokes and the minimap reuses.
export const ROADS = [
  // West gate -> village plaza -> bridge -> lighthouse coast
  [[120, 1250], [620, 1210], [1050, 1170], [1450, 1150], [1900, 1120], [2315, 1115], [2620, 1080], [2920, 980]],
  // Village -> castle hill (north-west)
  [[1450, 1150], [1280, 880], [1020, 640], [760, 470], [560, 380]],
  // Village -> windmill fields (west)
  [[1380, 1180], [1050, 1330], [720, 1420], [470, 1470]],
  // Village -> stone circle (south)
  [[1480, 1230], [1560, 1560], [1660, 1860], [1740, 2050]],
  // Castle -> north woods shrine
  [[560, 380], [900, 300], [1300, 320], [1650, 420]],
];

// Buildings: x/y is the centre of the footprint, w/d its size, h wall height.
export const BUILDINGS = [
  { x: 1280, y: 1020, w: 150, d: 110, h: 74, roof: '#a44a3a', wall: '#e8d7b8', label: 'Inn' },
  { x: 1620, y: 1010, w: 130, d: 100, h: 66, roof: '#7a5aa0', wall: '#efe3cc', label: 'Bakery' },
  { x: 1240, y: 1300, w: 120, d: 96, h: 60, roof: '#3f7d6b', wall: '#e2d2ae', label: 'Smithy' },
  { x: 1660, y: 1290, w: 140, d: 104, h: 70, roof: '#b5772e', wall: '#f0e0c0', label: 'Market Hall' },
  { x: 1450, y: 920, w: 110, d: 90, h: 92, roof: '#8a4a6b', wall: '#eadfc6', label: 'Elder House' },
  { x: 1080, y: 1120, w: 96, d: 80, h: 54, roof: '#96603a', wall: '#e6d3ac', label: 'Cottage' },
  { x: 1830, y: 1130, w: 100, d: 82, h: 56, roof: '#5a7da4', wall: '#eee0c4', label: 'Cottage' },
  { x: 1450, y: 1420, w: 118, d: 92, h: 58, roof: '#a44a3a', wall: '#e8d7b8', label: 'Stable' },
  { x: 2890, y: 1090, w: 104, d: 84, h: 58, roof: '#3f7d6b', wall: '#f2e6ca', label: "Keeper's Cottage" },
  { x: 760, y: 1560, w: 104, d: 84, h: 56, roof: '#b5772e', wall: '#e8d7b8', label: 'Farmhouse' },
];

export const LANDMARKS = [
  { id: 'castle', x: 520, y: 350, name: 'Ember Castle' },
  { id: 'lighthouse', x: 2960, y: 930, name: 'Dawnspire Lighthouse' },
  { id: 'windmill', x: 430, y: 1440, name: 'Grainwind Mill' },
  { id: 'stones', x: 1760, y: 2080, name: 'Old Ember Stones' },
  { id: 'shrine', x: 1680, y: 430, name: 'Pine Shrine' },
  { id: 'bridge', x: 2315, y: 1115, name: 'River Bridge' },
];

export const NPCS = [
  { id: 'mira', name: 'Elder Mira', x: 1450, y: 1010, home: [1450, 1010], cloak: '#8a4a6b', role: 'quest' },
  { id: 'tomas', name: 'Tomas the Baker', x: 1580, y: 1090, home: [1580, 1090], cloak: '#b5772e', role: 'flavor',
    line: 'Fresh ember buns at dawn. The mill road is safe if you keep to the lanterns.' },
  { id: 'wren', name: 'Wren the Smith', x: 1310, y: 1210, home: [1310, 1210], cloak: '#4a5a6b', role: 'flavor',
    line: 'A cart beats boots on the coast road. Take mine by the stable, just bring it back.' },
  { id: 'keeper', name: 'Keeper Ansel', x: 2890, y: 1010, home: [2890, 1010], cloak: '#3f7d6b', role: 'quest' },
  { id: 'faye', name: 'Faye the Herbalist', x: 1520, y: 1360, home: [1520, 1360], cloak: '#5a8a4a', role: 'quest' },
  { id: 'pip', name: 'Pip', x: 1400, y: 1200, home: [1400, 1200], cloak: '#c45a4a', role: 'flavor',
    line: 'I counted forty-one fireflies by the stones last night. Beat that!' },
];

export const LANTERNS = [
  { x: 1330, y: 1080 }, { x: 1570, y: 1080 }, { x: 1330, y: 1240 },
  { x: 1570, y: 1240 }, { x: 1450, y: 1330 },
];

export const HERBS = [
  { x: 1620, y: 1990 }, { x: 1860, y: 1980 }, { x: 1700, y: 2180 },
  { x: 1900, y: 2140 }, { x: 1560, y: 2100 }, { x: 1820, y: 2240 },
];

export const QUESTS = [
  {
    id: 'lanterns', giver: 'mira', title: 'Light the Village Lanterns',
    intro: 'Dusk comes early in the vale. Light the five plaza lanterns for me, traveller.',
    objective: 'Light the plaza lanterns', reward: { coins: 30, xp: 40 },
  },
  {
    id: 'parcel', giver: 'mira', title: 'A Parcel for the Lighthouse',
    intro: 'Take this parcel east over the bridge to Keeper Ansel. The cart will speed you.',
    objective: 'Deliver the parcel to Keeper Ansel', reward: { coins: 45, xp: 60 },
  },
  {
    id: 'herbs', giver: 'faye', title: 'Ember Herbs for Faye',
    intro: 'Ember herbs glow by the Old Stones after the rain. Bring me six, gently picked.',
    objective: 'Gather ember herbs by the Old Stones', reward: { coins: 35, xp: 55 },
  },
];

// Seeded forest: dense in the north and south-west, sparse near roads and town.
export function buildForest() {
  const rand = mulberry32(20261224);
  const trees = [];
  const nearRoad = (x, y) => ROADS.some((road) => road.some(([rx, ry]) => Math.hypot(x - rx, y - ry) < 120));
  let guard = 0;
  while (trees.length < 520 && guard++ < 20000) {
    const x = 60 + rand() * (WORLD.w - 120);
    const y = 60 + rand() * (WORLD.h - 120);
    const density = y < 760 ? 0.92 : (x < 900 && y > 1500 ? 0.8 : 0.34);
    if (rand() > density) continue;
    if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < 430) continue;
    if (x > 2220 && x < 2420) continue; // river
    if (x > 2780 && y < 1250) continue; // coast
    if (nearRoad(x, y)) continue;
    if (BUILDINGS.some((b) => Math.abs(x - b.x) < b.w && Math.abs(y - b.y) < b.d)) continue;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 170)) continue;
    trees.push({ x, y, s: 0.75 + rand() * 0.8, pine: rand() < 0.62, hue: rand() });
  }
  return trees;
}

export function buildCoins() {
  const rand = mulberry32(777);
  const coins = [];
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i]; const [bx, by] = road[i + 1];
      const steps = Math.floor(Math.hypot(bx - ax, by - ay) / 170);
      for (let s = 1; s < steps; s++) {
        if (rand() < 0.45) continue;
        coins.push({
          x: ax + (bx - ax) * (s / steps) + (rand() - 0.5) * 70,
          y: ay + (by - ay) * (s / steps) + (rand() - 0.5) * 70,
          taken: false, phase: rand() * 6.28,
        });
      }
    }
  }
  return coins;
}

export function buildFlowers() {
  const rand = mulberry32(4242);
  const flowers = [];
  for (let i = 0; i < 900; i++) {
    flowers.push({
      x: 40 + rand() * (WORLD.w - 80), y: 40 + rand() * (WORLD.h - 80),
      c: ['#f2c14e', '#e87a9a', '#ffffff', '#9a7ae8'][Math.floor(rand() * 4)],
      r: 1.6 + rand() * 2.2,
    });
  }
  return flowers;
}
