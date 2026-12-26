// The hundred rooms of the Cave: platforms, holes, air currents, who lives there, and the look of each ten.
export const LAST = 100;
export const FH = 2.3;      // height from one platform to the next
export const PLAT = 0.36;   // platform thickness
export const EXTEND = 'EXTEND';

// One look for every ten rooms. rock, platform top, glow, second glow, fog, light
export const THEMES = [
  { name: 'moss', rock: 0x3f5a52, top: 0x6fce5c, glow: 0x7dff9a, glow2: 0xffd86a, deep: 0x0b1c20, amb: 0xbfe8d8 },
  { name: 'crystal', rock: 0x4a4a7c, top: 0x8a90ff, glow: 0x7ab8ff, glow2: 0xd080ff, deep: 0x0d0f2c, amb: 0xc4c8ff },
  { name: 'mushroom', rock: 0x5c4058, top: 0xe58ab0, glow: 0xff7ad0, glow2: 0x7affe0, deep: 0x1d0c22, amb: 0xf0c8e4 },
  { name: 'lava', rock: 0x54352e, top: 0xd8723a, glow: 0xff6a20, glow2: 0xffc040, deep: 0x220a06, amb: 0xffd0b0 },
  { name: 'ice', rock: 0x4c6c86, top: 0xd6f4ff, glow: 0x90e8ff, glow2: 0xffffff, deep: 0x0a1c30, amb: 0xd4ecff },
  { name: 'gold', rock: 0x66522c, top: 0xf0c04a, glow: 0xffd040, glow2: 0xff8a50, deep: 0x1c1404, amb: 0xffecc0 },
  { name: 'swamp', rock: 0x4a5230, top: 0xa8c840, glow: 0xc8ff40, glow2: 0x60ffb0, deep: 0x10180a, amb: 0xe0f0b8 },
  { name: 'coral', rock: 0x2f5c74, top: 0xff8a7a, glow: 0x40f0e0, glow2: 0xff90a0, deep: 0x04202c, amb: 0xc0f0f0 },
  { name: 'bone', rock: 0x605a58, top: 0xe8dcc4, glow: 0xb0a0ff, glow2: 0x80ffd0, deep: 0x141018, amb: 0xe4dcf0 },
  { name: 'quill', rock: 0x482c48, top: 0xc04a68, glow: 0xff4070, glow2: 0xffa040, deep: 0x1a0414, amb: 0xf4c0d0 },
];
export const themeOf = (level) => Math.min(9, Math.floor((level - 1) / 10));

// from: the first room they appear in. shot: what they send at you.
export const KINDS = {
  hoglet: { from: 1, speed: 1.7 },
  bat: { from: 4, speed: 2.3, fly: 1 },
  mole: { from: 8, speed: 1.6, shot: 'rock', cd: 3.6 },
  frog: { from: 14, speed: 2.0, hop: 1 },
  imp: { from: 21, speed: 1.9, shot: 'bottle', cd: 3.2 },
  newt: { from: 28, speed: 1.9, shot: 'fireball', cd: 3.0 },
  wisp: { from: 37, speed: 1.5, fly: 2 },
  robot: { from: 46, speed: 1.8, shot: 'laser', cd: 3.0 },
};

export function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Room shapes. Each says whether there is rock at column c of floor f.
// u runs from 0 in the middle to 1 at the walls; q is floor/number of floors; k, k2 are random numbers for the room.
const SHAPES = [
  (o) => (o.f % 2 ? o.u < 0.55 + o.k * 0.2 : o.u > 0.25 + o.k * 0.15),                       // ledges in and out
  (o) => (o.f % 2 ? o.c < o.W * (0.66 + o.k * 0.12) : o.c >= o.W * (0.34 - o.k * 0.12)),      // zigzag
  (o) => o.u < 1.02 - o.q * (0.7 + o.k * 0.2),                                              // pyramid
  (o) => (o.c + (o.f % 2 ? 0 : 3 + Math.floor(o.k * 2))) % 6 < 3 + Math.round(o.k2),          // bricks
  (o) => o.u > 0.62 - o.q * 0.5 + (o.f % 3 === 0 ? 0.2 : 0) || (o.f % 3 === 0 && o.u < 0.3),    // cups
  (o) => { const d = Math.abs(o.q - 0.55) * 1.7; return Math.abs(o.u + d - 0.75) < 0.24 || o.f === 1 && o.u < 0.5; }, // diamond
  (o) => (((o.c - o.f * 2) % o.W) + o.W) % Math.ceil(o.W / 2) < 4,                           // stairs
  (o) => (o.f % 3 === 1 ? o.u < 0.72 : o.f % 3 === 2 ? o.u > 0.5 : o.u < 0.34 || o.u > 0.8),   // towers
  (o) => o.u > o.q * (0.55 + o.k * 0.2) + 0.1,                                              // funnel
  (o) => Math.sin(o.c * (0.7 + o.k * 0.5) + o.f * (1.4 + o.k2)) > -0.25,                      // waves
  (o) => (o.f % 2 ? Math.abs(o.u - 0.55) < 0.27 : o.u < 0.24 || o.u > 0.72),                  // checks
  (o) => (o.f % 4 < 2 ? o.c < o.W * 0.42 || o.c >= o.W * 0.72 : o.c < o.W * 0.28 || o.c >= o.W * 0.58), // broken halls
  (o) => { const m = o.u < 0.5 ? o.f % 2 : (o.f + 1) % 2; return m ? o.u < 0.42 || o.u > 0.56 : false; }, // rungs
  (o) => o.R[o.f % o.R.length][Math.floor((o.u * o.W) / 4)] > 0.4,                                      // rubble, mirrored
];
const SLIDE = new Set([0, 1, 3, 6, 7, 9, 10, 11, 12].map((i) => SHAPES[i]));   // shapes that can start on any floor
const runsOf = (row) => { const out = []; let s = -1; for (let i = 0; i <= row.length; i++) { if (row[i] && s < 0) s = i; if (!row[i] && s >= 0) { out.push([s, i]); s = -1; } } return out; };

const cache = new Map();
export function makeLayout(level, land) {
  const key = level + (land ? 'l' : 'p');
  if (!cache.has(key)) cache.set(key, build(level, land));
  return cache.get(key);
}
function build(level, land) {
  const r = rng(level * 7919 + 13), W = land ? 20 : 12, n = land ? 6 : 8, half = W / 2, H = n * FH;
  const boss = level === LAST, nest = !boss && level % 9 === 5;   // nest: a missing floor, so the top is for bubble riders
  const shape = SHAPES[(level * 5 + Math.floor(level / 14) * 3) % SHAPES.length];
  const k = r(), k2 = r(), R = Array.from({ length: n + 1 }, () => Array.from({ length: 8 }, () => r())), flip = r() < 0.5, off = Math.floor(r() * 3);
  // a few floors get a bite taken out or a ledge added, the same on both sides, so no two rooms match
  const bites = Array.from({ length: land ? 3 : 4 }, () => ({ f: 1 + Math.floor(r() * (n - 1)), at: Math.floor(r() * (half - 1)), add: r() < 0.5 }));
  const gapFloor = nest ? n - 3 : -1;
  const rows = [Array(W).fill(true)];
  // holes in the ground wrap round to the roof
  const holes = boss ? 0 : level < 3 ? 0 : [1, 0, 2, 2, 1, 0, 2][level % 7];
  const wide = land ? 3 : 2;
  if (holes === 1) for (let i = 0; i < wide; i++) rows[0][Math.floor(W / 2 - wide / 2) + i] = false;
  if (holes === 2) { const at = land ? 5 : 3; for (let i = 0; i < 2; i++) rows[0][at + i] = rows[0][W - 1 - at - i] = false; }
  for (let f = 1; f < n; f++) {
    let row = Array.from({ length: W }, (_, i) => {
      const c = flip ? W - 1 - i : i;
      if (f === gapFloor) return false;
      if (boss) return f % 2 && f < n - 1 ? (land ? c < 4 || c >= W - 4 : c < 3 || c >= W - 3) : false;
      const cc = Math.min(c, W - 1 - c), bite = level > 1 && bites.find((b) => b.f === f && (cc === b.at || cc === b.at + 1));
      if (bite) return bite.add;
      return !!shape({ f: SLIDE.has(shape) ? f + off : f, c, W, n, q: f / n, u: Math.abs(c + 0.5 - half) / half, k, k2, R });
    });
    // drop crumbs, and always leave a way down that's wide enough
    for (const [a, b] of runsOf(row)) if (b - a < 2) { if (a > 0 && b < W) row[a] = false; else row[a ? a - 1 : b] = true; }
    if (!runsOf(row.map((v) => !v)).some(([a, b]) => b - a >= 2)) { const a = f % 2 ? 0 : W - 2; row[a] = row[a + 1] = false; if (land) row[a ? a - 1 : 2] = false; }
    for (const [a, b] of runsOf(row)) if (b - a < 2) row[a] = false;
    rows.push(row);
  }
  // make sure each floor can be jumped to from the one below
  let ok = [[0, W]];
  for (let f = 1; f < n; f++) {
    if (f === gapFloor || boss) { if (f === gapFloor) ok = null; continue; }
    let runs = runsOf(rows[f]);
    if (ok) {
      const near = (a) => ok.some((b) => a[0] < b[1] + 1 && a[1] > b[0] - 1);
      let good = runs.filter(near);
      for (let again = true; again;) { again = false; for (const a of runs) if (!good.includes(a) && good.some((b) => Math.min(Math.abs(a[0] - b[1]), Math.abs(b[0] - a[1])) <= 2)) { good.push(a); again = true; } }
      for (const a of runs) if (!good.includes(a)) for (let i = a[0]; i < a[1]; i++) rows[f][i] = false;
      if (!good.length) { const b = ok[Math.floor(r() * ok.length)], c = Math.max(0, Math.min(W - 3, Math.floor((b[0] + b[1]) / 2) - 1)); rows[f][c] = rows[f][c + 1] = rows[f][c + 2] = true; }
    }
    if (!runsOf(rows[f]).length) for (let i = -2; i < 2; i++) rows[f][half + i] = true;
    ok = runsOf(rows[f]);
  }
  const floors = rows.map((row) => ({ segs: runsOf(row).map(([a, b]) => [a - half, b - half]), gaps: runsOf(row.map((v) => !v)).map(([a, b]) => [a - half, b - half]) }));
  // slow air: each floor pushes bubbles sideways, then they gather at one or two spots under the roof
  const cur = Array.from({ length: n + 1 }, () => (level < 6 ? 0 : (r() - 0.5) * Math.min(2, 0.8 + level * 0.02)));
  const top = floors[n - 1].segs.length ? floors[n - 1].segs : [[-half, half]];
  const mid = (s) => Math.max(-half + 1.6, Math.min(half - 1.6, (s[0] + s[1]) / 2));
  const gather = top.length > 1 && r() < 0.5 ? [mid(top[0]), mid(top[top.length - 1])] : [mid(top[Math.floor(r() * top.length)])];
  const element = level < 5 ? null : boss ? 'all' : ['fire', 'water', 'lightning', null][Math.floor(r() * 3.6)];
  return { level, land, W, n, half, H, floors, cur, gather, element, nest, boss, theme: themeOf(level), start: { x: -half + 1.2, y: 0 } };
}

// the room behind the doorway
export function secretLayout(land, level) {
  const W = land ? 20 : 12, n = land ? 6 : 8, half = W / 2;
  const floors = [{ segs: [[-half, half]], gaps: [] }];
  for (let f = 1; f < n; f++) floors.push({ segs: f === 1 ? [[-3, 3]] : f === 2 ? [[-half, -half + 2], [half - 2, half]] : [], gaps: [] });
  return { level, land, W, n, half, H: n * FH, floors, cur: Array(n + 1).fill(0), gather: [0], element: null, secret: true, theme: 5, start: { x: -half + 1.2, y: 0 } };
}

export function roster(level) {
  if (level === LAST) return [];
  const r = rng(level * 331 + 7), all = Object.keys(KINDS).filter((k) => KINDS[k].from <= level);
  const n = Math.min(8, 3 + Math.floor(level / 11) + (level % 5 === 0 ? 1 : 0));
  const fresh = all.find((k) => KINDS[k].from === level);
  const kinds = [all[Math.floor(r() * all.length)], all[Math.max(0, all.length - 1 - Math.floor(r() * 3))]];
  if (level > 30) kinds.push(all[Math.floor(r() * all.length)]);
  if (fresh) kinds[0] = kinds[1] = fresh;
  return Array.from({ length: n }, (_, i) => kinds[i % kinds.length]);
}
