// Emberfall Vale: the world itself — terrain, roads, landmarks, people, quests.
// One big valley you can cross on foot or by horse-cart, from the harbor in the
// south to the crystal cave in the northern mountains.

export const WORLD_W = 4800;
export const WORLD_H = 3600;

function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rng = mulberry(20261225);

// Landmarks pull the player across the map; every one is a named place with a
// silhouette you can spot from far away.
export const LANDMARKS = [
  { id: 'harbor',   name: 'Lantern Harbor',   x: 2400, y: 3220, kind: 'harbor',   blurb: 'Fishing boats and the ferry bell' },
  { id: 'village',  name: 'Ember Village',    x: 2350, y: 2450, kind: 'village',  blurb: 'Home of the ember-keepers' },
  { id: 'windmill', name: 'Old Windmill',     x: 1250, y: 2050, kind: 'windmill', blurb: 'Its sails turn even on still days' },
  { id: 'castle',   name: 'Thornwatch Keep',  x: 3650, y: 1750, kind: 'castle',   blurb: 'A ruined keep above the pines' },
  { id: 'lake',     name: 'Mirror Lake',      x: 1450, y: 1150, kind: 'lake',     blurb: 'Still water, silver fish' },
  { id: 'shrine',   name: 'Sun Shrine',       x: 3000, y: 950,  kind: 'shrine',   blurb: 'Where the valley greets the dawn' },
  { id: 'cave',     name: 'Crystal Cave',     x: 2400, y: 420,  kind: 'cave',     blurb: 'Ember crystals grow in the dark' },
  { id: 'falls',    name: 'Veil Falls',       x: 700,  y: 650,  kind: 'falls',    blurb: 'A waterfall behind the cliffs' },
];

// Roads connect the landmarks: the route across the world.
export const ROADS = [
  ['harbor', 'village'], ['village', 'windmill'], ['village', 'castle'],
  ['windmill', 'lake'], ['lake', 'falls'], ['lake', 'cave'],
  ['castle', 'shrine'], ['shrine', 'cave'], ['village', 'shrine'],
  ['windmill', 'village'],
];
const byId = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));
export const roadPoints = ROADS.map(([a, b]) => [byId[a], byId[b]]);

// Rivers and the lake shape the terrain; mountains ring the north.
export const RIVER = [
  [700, 650], [980, 900], [1450, 1150], [1850, 1500],
  [2150, 1950], [2320, 2450], [2400, 3220],
];

export function terrainAt(x, y) {
  if (y > 3350) return 'sea';
  const lakeD = Math.hypot(x - 1450, (y - 1150) * 1.5);
  if (lakeD < 330) return 'water';
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < 42) return 'water';
  }
  if (y < 620 - Math.sin(x / 700) * 130) return 'mountain';
  if (x > 3950 || x < 260) return 'forest';
  if (y > 2900) return 'sand';
  return 'grass';
}

export function buildDecor() {
  const trees = [], rocks = [], flowers = [], houses = [];
  for (let i = 0; i < 2600; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    const t = terrainAt(x, y);
    if (t === 'grass' || t === 'forest') trees.push({ x, y, s: 0.7 + rng() * 0.9, pine: t === 'forest' || y < 1300 });
    else if (t === 'mountain' && rng() < 0.5) rocks.push({ x, y, s: 0.6 + rng() * 1.3 });
  }
  for (let i = 0; i < 900; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (terrainAt(x, y) === 'grass') flowers.push({ x, y, c: ['#ffd166', '#ef476f', '#f8f4ec', '#c77dff'][i % 4] });
  }
  const village = byId.village, harbor = byId.harbor;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = 130 + (i % 3) * 95;
    houses.push({ x: village.x + Math.cos(a) * r, y: village.y + Math.sin(a) * r * 0.75, roof: ['#b5523c', '#8a5a44', '#c96f4a'][i % 3] });
  }
  for (let i = 0; i < 8; i++) houses.push({ x: harbor.x - 420 + i * 120, y: harbor.y - 90 - (i % 2) * 70, roof: '#3e6b8a' });
  return { trees, rocks, flowers, houses };
}

// Villagers with a quest chain that walks you across the whole valley.
export const NPCS = [
  { id: 'mira',  name: 'Mira the Keeper', x: 2350, y: 2380, color: '#e76f51',
    lines: ['The ember lanterns are going out, traveler.',
            'Gather 5 ember crystals from the wilds and bring them to me.'] },
  { id: 'finn',  name: 'Finn the Fisher', x: 2520, y: 3150, color: '#2a9d8f',
    lines: ['Shadow wolves prowl the pine road to Thornwatch Keep.',
            'Drive off 4 of them and the road is safe again.'] },
  { id: 'sage',  name: 'Sage Ondine',     x: 3000, y: 1020, color: '#9b5de5',
    lines: ['The Sun Shrine has slept for a hundred years.',
            'Carry the lit lantern north to the Crystal Cave and wake the vale.'] },
];

export const QUESTS = [
  { id: 'crystals', title: 'Embers for Mira',     giver: 'mira', kind: 'collect', need: 5,
    text: 'Gather ember crystals in the wilds', target: { x: 1600, y: 2600, label: 'Crystal fields' } },
  { id: 'wolves',   title: 'Wolves on the Road',  giver: 'finn', kind: 'fight',   need: 4,
    text: 'Drive shadow wolves from the pine road', target: { x: 3300, y: 2050, label: 'Pine road' } },
  { id: 'lantern',  title: 'Wake the Vale',       giver: 'sage', kind: 'reach',   need: 1,
    text: 'Carry the lantern to the Crystal Cave', target: { x: 2400, y: 470, label: 'Crystal Cave' } },
];

export function buildCrystals() {
  const spots = [[1600, 2600], [1750, 2750], [1450, 2400], [1900, 2300], [1200, 2700],
                 [3100, 2600], [900, 1700], [3400, 1200], [2100, 800], [2600, 1500]];
  return spots.map(([x, y]) => ({ x, y, taken: false, bob: rng() * 6 }));
}

export function buildWolves() {
  const spots = [[3300, 2050], [3450, 1950], [3150, 2150], [3550, 2100], [3000, 1900], [3700, 2300]];
  return spots.map(([x, y]) => ({ x, y, hp: 3, alive: true, vx: 0, vy: 0, phase: rng() * 6 }));
}

// The horse-cart: park it, ride it, cross the valley in a minute.
export const CART_START = { x: 2430, y: 2560 };
