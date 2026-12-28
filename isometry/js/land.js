// The lie of the land: stepped ground, streams, ponds, slopes and stairs.
// Worked out in squares of R x R tiles. Inside each square every place can be walked to from every other,
// so the player can always get back up from wherever they drop down to.
import { hash, noise, fbm, clamp, smooth } from './noise.js';
import { sortOf } from './themes.js';
import { makeTown, isTown } from './town.js';
import { makeIndoors, isIndoor } from './rooms.js';

export const R = 64, C = 16;                       // tiles in a square of land, tiles in a drawn chunk
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const LAND = 0, STREAM = 1, SHALLOW = 2, DEEP = 3, LAVA = 4, BUILT = 5; // DEEP and up can't be walked into; BUILT is under a building, and only `world.js` sees it
export const NONE = -99;                             // `under` where there is no bridge
export const DUG = 0.28;                             // how deep a dug hole is
export const BED = 0.35, WATER = 0.13, STEP = 0.5; // how far a stream bed and the water's surface sit below the bank; highest step the player walks up
const M = 3, W = R + M * 2;

// Mountains: long ridges with terraces between them, some one step high and some sheer.
function peakLevel(seed, x, z) {
  const ridge = 1 - Math.abs(fbm(seed + 1, x * 0.0165, z * 0.0165, 3)) * 2.3, broad = noise(seed + 2, x * 0.011, z * 0.011), dip = noise(seed + 3, x * 0.07, z * 0.07), sheer = noise(seed + 7, x * 0.026, z * 0.026);
  const v = clamp(1.6 + 12 * smooth(-0.15, 1, ridge) * (0.7 + 0.45 * broad) + 2.2 * broad + 0.45 * dip, 0, 15); return sheer > 0.34 ? Math.floor(v / 3) * 3 : sheer > -0.05 ? Math.floor(v / 2) * 2 : Math.floor(v);
}
function rawLevel(seed, x, z) {
  const base = fbm(seed + 1, x * 0.013, z * 0.013, 3), hill = noise(seed + 2, x * 0.02, z * 0.02), dip = noise(seed + 3, x * 0.06, z * 0.06);
  // rolling terraces, with bluffs that rise two steps at a time
  return clamp(Math.floor(2.4 + 2.3 * base + 0.25 * dip) + (hill + 0.1 * dip > 0.3 ? 2 : 0) + (hill + 0.12 * dip > 0.66 ? 2 : 0), 0, 9);
}
// Desert: long dunes, with flat-topped mesas standing over them.
function sandLevel(seed, x, z) {
  const base = fbm(seed + 1, x * 0.014, z * 0.014, 2), dune = 1 - Math.abs(noise(seed + 2, x * 0.018 + z * 0.012, z * 0.034 - x * 0.012)) * 2, mesa = noise(seed + 3, x * 0.021, z * 0.021) + 0.1 * noise(seed + 7, x * 0.09, z * 0.09);
  return clamp(Math.floor(1.7 + 1.7 * base + 1.2 * dune) + (mesa > 0.34 ? 3 : 0) + (mesa > 0.58 ? 2 : 0), 0, 10);
}
// How far a tile is from the middle of the nearest great cone. Each has a lake of lava in its top.
function cone(seed, x, z) {
  const S = 104, a = Math.floor(x / S), b = Math.floor(z / S); if (hash(seed, a, b, 30) > 0.8) return 99; return Math.hypot(x - (a + 0.25 + hash(seed, a, b, 31) * 0.5) * S, z - (b + 0.25 + hash(seed, a, b, 32) * 0.5) * S);
}
// Volcanic country: broken, jagged peaks, and here and there a great cone.
function fireLevel(seed, x, z) {
  const ridge = 1 - Math.abs(fbm(seed + 1, x * 0.021, z * 0.021, 3)) * 2.5, broad = noise(seed + 2, x * 0.012, z * 0.012), dip = noise(seed + 3, x * 0.1, z * 0.1), sheer = noise(seed + 7, x * 0.03, z * 0.03), d = cone(seed, x, z) + dip * 1.6;
  const v = clamp(1.7 + 9.5 * smooth(0.1, 1, ridge) * (0.75 + 0.5 * broad) + 1.4 * broad + 0.7 * dip, 0, 14), up = d < 20 ? (d < 5 ? 8 : Math.min(9, 0.6 + (20 - d) * 0.72)) : 0;
  return Math.floor(Math.max(sheer > 0.2 ? Math.floor(v / 3) * 3 : sheer > -0.2 ? Math.floor(v / 2) * 2 : v, up));
}
// The moon: rolling dust and mountains, with craters of all sizes stamped into it.
function moonGround(seed, x, z) { const m = 1 - Math.abs(fbm(seed + 1, x * 0.014, z * 0.014, 3)) * 2.4; return 2.7 + 1.5 * fbm(seed + 2, x * 0.013, z * 0.013, 2) + 7 * smooth(0.45, 1, m); }
function moonLevel(seed, x, z) {
  for (const [S, lo, hi, deep, k] of [[34, 7, 13, 2, 33], [13, 2.6, 4.4, 1, 37]]) {
    const a = Math.floor(x / S), b = Math.floor(z / S); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      if (hash(seed, a + i, b + j, k) > 0.62) continue; const r = lo + hash(seed, a + i, b + j, k + 1) * (hi - lo), cx = (a + i + 0.2 + hash(seed, a + i, b + j, k + 2) * 0.6) * S, cz = (b + j + 0.2 + hash(seed, a + i, b + j, k + 3) * 0.6) * S, d = Math.hypot(x - cx, z - cz) + noise(seed + 8, x * 0.16, z * 0.16) * 0.9; if (d > r) continue;
      const at = Math.floor(moonGround(seed, cx, cz)); return clamp(d > r * 0.76 ? at + (deep > 1 ? 1 : 0) : at - deep, 0, 13);
    }
  } return clamp(Math.floor(moonGround(seed, x, z)), 0, 13);
}
// Alien lands: tall shelves under the giant caps, spires of rock among the crystals, and the flat plates of something built.
const ALIEN = [
  (seed, x, z) => { const base = fbm(seed + 1, x * 0.014, z * 0.014, 3), hill = noise(seed + 2, x * 0.023, z * 0.023) + 0.12 * noise(seed + 3, x * 0.08, z * 0.08); return clamp(Math.floor(2.6 + 2.6 * base) + (hill > 0.22 ? 2 : 0) + (hill > 0.46 ? 3 : 0), 0, 11); },
  (seed, x, z) => { const ridge = 1 - Math.abs(fbm(seed + 1, x * 0.024, z * 0.024, 2)) * 2.6, broad = noise(seed + 2, x * 0.013, z * 0.013), v = 1.8 + 8 * smooth(0.3, 1, ridge) + 2 * broad; return clamp(noise(seed + 7, x * 0.03, z * 0.03) > 0 ? Math.floor(v / 3) * 3 : Math.floor(v), 0, 12); },
  (seed, x, z) => { const a = hash(seed, Math.floor((x + 3) / 9), Math.floor(z / 8), 31), b = hash(seed, Math.floor((x - 5) / 19), Math.floor((z + 7) / 17), 32); return clamp(Math.floor(1.6 + 1.6 * fbm(seed + 1, Math.floor(x / 9) * 0.12, Math.floor(z / 8) * 0.12, 2)) + (a < 0.5 ? 0 : a < 0.8 ? 1 : a < 0.93 ? 2 : 4) + (b < 0.55 ? 0 : b < 0.85 ? 2 : 3), 0, 10); },
];
// The height of the ground, whether streams run, and the pools of each kind of world: how many tries, how likely each is, and the least and extra size.
const SHAPE = {
  plain: { level: rawLevel, stream: STREAM, pools: [[3, 1, 3, 3.4, DEEP]] }, mountain: { level: peakLevel, stream: STREAM, pools: [[3, 1, 3, 3.4, DEEP]] },
  desert: { level: sandLevel, pools: [[2, 0.62, 2.6, 1.8, DEEP]] }, volcano: { level: fireLevel, stream: LAVA, pools: [[1, 0.6, 2.8, 2.2, LAVA], [2, 0.5, 2.2, 1.6, SHALLOW]] }, moon: { level: moonLevel, pools: [] }, alien: { stream: STREAM, pools: [[3, 0.8, 2.6, 3.2, DEEP]] },
};
function isLava(seed, x, z) { return cone(seed, x, z) < 3.4 || (Math.abs(fbm(seed + 4, x * 0.0125 + 40, z * 0.0125, 2)) < 0.026 + 0.01 * noise(seed + 5, x * 0.06, z * 0.06) && noise(seed + 6, x * 0.008, z * 0.008) > -0.22 && cone(seed, x, z) > 21); }
function isStream(seed, x, z) {
  const s = fbm(seed + 4, x * 0.0115 + 40, z * 0.0115, 2);
  return Math.abs(s) < 0.028 + 0.012 * noise(seed + 5, x * 0.06, z * 0.06) && noise(seed + 6, x * 0.007, z * 0.007) > -0.35;
}

export class Land {
  // `door`: this world was entered through a portal, which stands beside the start
  constructor(seed, theme = 'plain', door = false) { this.seed = seed | 0; this.theme = theme; this.door = door; this.squares = new Map(); this.dug = new Set(); }
  square(rx, rz) {
    const id = rx + ',' + rz; let s = this.squares.get(id);
    if (!s) { s = isTown(this.theme) ? makeTown(this.seed, rx, rz, this.theme) : isIndoor(this.theme) ? makeIndoors(this.seed, rx, rz, this.theme) : makeSquare(this.seed, rx, rz, this.theme); this.squares.set(id, s); if (this.squares.size > 40) this.squares.delete(this.squares.keys().next().value); }
    return s;
  }
  // everything about one tile, written into `o`
  tile(x, z, o = {}) {
    const rx = Math.floor(x / R), rz = Math.floor(z / R), s = this.square(rx, rz), i = (z - rz * R) * R + x - rx * R;
    o.h = s.h[i]; o.shape = s.shape[i]; o.kind = s.kind[i]; o.keep = s.keep[i]; o.under = s.under ? s.under[i] : NONE; o.surf = s.surf ? s.surf[i] : 0; o.built = s.built ? s.built[i] : 0; o.dug = this.dug.has(x + ',' + z); if (o.dug) o.h -= DUG; return o;
  }
  // a dry, flat, open tile near the middle of the first square
  start() {
    const t = {}, q = this.square(0, 0).begin; if (q) return { x: q[0] + 0.5, z: q[1] + 0.5, y: this.tile(...q, t).h };
    for (let r = 0; r < 30; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const x = 32 + a, z = 32 + b; let ok = true, h = this.tile(x, z, t).h;
      for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) { this.tile(x + i, z + j, t); ok = t.h === h && !t.shape && t.kind === LAND && !(t.keep && (isTown(this.theme) || isIndoor(this.theme))); }
      if (ok) return { x: x + 0.5, z: z + 0.5, y: h };
    }
    return { x: 32.5, z: 32.5, y: this.tile(32, 32, t).h };
  }
}

// Heights of a tile's four corners: [x0z0, x1z0, x1z1, x0z1]. shape 0 is flat; 1-4 a slope and 5-8 stairs, rising half a step towards DIRS[(shape - 1) % 4].
const RISE = [[0, 1, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1], [1, 1, 0, 0]];
export function corner(h, shape, c) { return shape ? h + 0.5 * RISE[(shape - 1) & 3][c] : h; }
// Walking height at a point inside a tile
export function floorAt(t, u, v) {
  if (t.kind && t.kind !== BUILT) return t.h - BED; if (!t.shape) return t.h;
  const d = (t.shape - 1) & 3; return t.h + 0.5 * (d === 0 ? u : d === 1 ? v : d === 2 ? 1 - u : 1 - v);
}

function makeSquare(seed, rx, rz, theme) {
  const high = theme !== 'plain', Y = SHAPE[theme], level = Y.level || ALIEN[sortOf(theme, seed)], hot = Y.stream === LAVA, wets = hot ? isLava : Y.stream ? isStream : () => false;
  const ox = rx * R - M, oz = rz * R - M;
  // ground levels, with specks smoothed away
  let lv = new Int8Array(W * W); const wet = new Uint8Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { lv[z * W + x] = level(seed, ox + x, oz + z); wet[z * W + x] = wets(seed, ox + x, oz + z) ? 1 : 0; }
  const gate = new Set();
  // steep country could leave two squares with no way between them, so each shared edge gets two level crossings, where it is least steep, the same from both sides
  if (high) for (const [a, b, k] of [[rx, rz, 0], [rx + 1, rz, 0], [rx, rz, 1], [rx, rz + 1, 1]]) {
    for (const half of [0, 1]) {
    let best = null; for (let t = 0; t < 7; t++) { // of a few places along each half of the edge, the gentlest
      const along = 7 + half * 26 + Math.floor(hash(seed, a, b, 70 + k + t * 2 + half * 20) * 25), gx = k ? a * R + along : a * R, gz = k ? b * R : b * R + along, to = level(seed, gx, gz); let rough = 0;
      for (const [i, j] of [[4, 0], [-4, 0], [0, 4], [0, -4], [8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]]) rough += Math.abs(level(seed, gx + i, gz + j) - to) ** 2; if (!best || rough < best[0]) best = [rough, gx, gz, to];
    }
    const [, gx, gz, to] = best;
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { const u = ox + x - gx, v = oz + z - gz; if (k ? u > -3 && u < 3 && v > -4 && v < 3 : v > -3 && v < 3 && u > -4 && u < 3) { lv[z * W + x] = to; wet[z * W + x] = 0; if (x >= M && z >= M && x < W - M && z < W - M) gate.add((z - M) * R + x - M); } }
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    const n = lv.slice();
    for (let z = 1; z < W - 1; z++) for (let x = 1; x < W - 1; x++) {
      const i = z * W + x, a = lv[i], around = [lv[i - 1], lv[i + 1], lv[i - W], lv[i + W], lv[i - W - 1], lv[i - W + 1], lv[i + W - 1], lv[i + W + 1]];
      for (const v of around) if (v !== a && around.filter((q) => q === v).length >= 5) { n[i] = v; break; }
    }
    lv = n;
  }
  // water runs at the level of its lowest bank
  const h = new Float32Array(R * R), shape = new Uint8Array(R * R), kind = new Uint8Array(R * R), keep = new Uint8Array(R * R);
  for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) {
    const i = (z + M) * W + x + M, k = z * R + x; let v = lv[i];
    if (wet[i]) { kind[k] = Y.stream; for (const q of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) v = Math.min(v, lv[i + q]); if (hot) v -= 1; }
    h[k] = v;
  }
  const pools = []; let first = 0; for (const o of Y.pools) { ponds(seed, rx, rz, h, kind, gate, o, first, pools); first += o[0]; }
  const under = hot ? new Float32Array(R * R).fill(NONE) : null; if (hot) bridges(seed, rx, rz, h, kind, keep, under, gate);
  join(seed, rx, rz, h, shape, kind, keep, high, gate, under);
  return { h, shape, kind, keep, under, pools, perches: high ? perches(seed, rx, rz, h, shape, kind, keep) : [] };
}

// Lone crags in the mountains, too steep to climb. A springy cap at the foot throws the player up, and it is a short hop back down.
export const PERCH = 3;
function perches(seed, rx, rz, h, shape, kind, keep) {
  const out = []; for (let t = 0; t < 400 && out.length < 2; t++) {
    const x = 5 + Math.floor(hash(seed, rx, rz, 900 + t * 2) * (R - 10)), z = 5 + Math.floor(hash(seed, rx, rz, 901 + t * 2) * (R - 10)), lo = h[z * R + x]; let ok = Math.abs(x + rx * R - 32) + Math.abs(z + rz * R - 32) > 14;
    for (let a = -3; a <= 3 && ok; a++) for (let b = -3; b <= 3 && ok; b++) { const i = (z + b) * R + x + a; ok = h[i] === lo && !shape[i] && !kind[i] && !keep[i]; } if (!ok) continue;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const i = (z + b) * R + x + a; keep[i] = 1; if (Math.hypot(a, b) < 2.3) h[i] = lo + PERCH; }
    const [dx, dz] = DIRS[Math.floor(hash(seed, x, z, 88) * 4)]; out.push({ x, z, pad: [x + dx * 3, z + dz * 3], top: [x + dx, z + dz], lo });
  } return out;
}

function ponds(seed, rx, rz, h, kind, gate, [n, chance, least, extra, what], first, pools) {
  for (let p = first; p < first + n; p++) {
    if (chance < 1 && hash(seed, rx, rz, 200 + p) > chance) continue;
    const r = least + hash(seed, rx, rz, 20 + p) * extra, cx = 10 + hash(seed, rx, rz, 30 + p) * (R - 20), cz = 10 + hash(seed, rx, rz, 40 + p) * (R - 20), at = [];
    let lo = 99, hi = -99, wet = 0;
    for (let z = Math.floor(cz - r - 3); z <= cz + r + 3; z++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
      const a = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz) - r * (0.85 + 0.22 * Math.sin(a * 2 + p * 2 + rx) + 0.12 * Math.sin(a * 3 + rz)), k = z * R + x;
      if (d < 1.6) { at.push([k, d]); lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]); if (kind[k]) wet += kind[k] === LAVA || what === LAVA ? 999 : 1; if (gate.has(k)) wet = 999; }
    }
    if (hi - lo > 1 || wet > at.length * 0.25) continue; pools.push([cx, cz, r]);
    for (const [k, d] of at) { h[k] = lo; if (d < 0) { if (what === LAVA) { kind[k] = LAVA; h[k] = lo - 1; } else kind[k] = d < -1.5 ? what : SHALLOW; } }
  }
}

// ---- natural bridges over lava: rock left standing, with the lava still running underneath
// Two tiles wide where both banks are level with each other.
function bridges(seed, rx, rz, h, kind, keep, under, gate) {
  const tries = [], built = [], solid = (i, y) => !kind[i] && !keep[i] && h[i] === y;
  for (let z = 1; z < R - 2; z++) for (let x = 1; x < R - 2; x++) for (const d of [0, 1]) {
    const [dx, dz] = DIRS[d], a = at(x, z), y = h[a]; if (kind[a] || kind[at(x + dx, z + dz)] !== LAVA) continue; let n = 0; while (n < 8 && inside(x + dx * (n + 1), z + dz * (n + 1)) && kind[at(x + dx * (n + 1), z + dz * (n + 1))] === LAVA) n++;
    if (n > 7 || !inside(x + dx * (n + 1), z + dz * (n + 1))) continue; let ok = true; for (const w of [0, 1]) for (let k = 0; k <= n + 1 && ok; k++) { const i = at(x + dx * k + dz * w, z + dz * k + dx * w); ok = k && k <= n && kind[i] === LAVA ? h[i] < y : solid(i, y); }
    if (ok) tries.push([hash(seed, rx * R + x, rz * R + z, 56 + d) + n * 0.15, x, z, dx, dz, n, y]);
  }
  tries.sort((a, b) => a[0] - b[0]);
  for (const [, x, z, dx, dz, n, y] of tries) { if (built.some((b) => Math.abs(b[0] - x) + Math.abs(b[1] - z) < 13)) continue; built.push([x, z]); for (const w of [0, 1]) for (let k = 0; k <= n + 1; k++) { const i = at(x + dx * k + dz * w, z + dz * k + dx * w); keep[i] = 1; if (kind[i]) { under[i] = h[i]; h[i] = y; kind[i] = LAND; } } }
}
// Where lava still cuts a place off, a bridge one tile wide is made to it, with steps if one bank is higher. Returns whether it made one.
function reachOver(s, p, keep, under, gate) {
  const { h, shape, kind } = s, main = p.sizes.indexOf(Math.max(...p.sizes)); let best = null; const flat = (i) => !shape[i] && !kind[i] && under[i] === NONE;
  for (let z = 1; z < R - 1; z++) for (let x = 1; x < R - 1; x++) { const a = at(x, z), c = p.id[a]; if (c < 0 || !flat(a)) continue;
    for (let d = 0; d < 4; d++) { const [dx, dz] = DIRS[d], tile = (k) => (inside(x + dx * k, z + dz * k) ? at(x + dx * k, z + dz * k) : -1); let n = 0, i; while ((i = tile(n + 1)) >= 0 && kind[i] === LAVA && n < 16) n++; if (!n || i < 0 || n > 15 || !flat(i)) continue; const e = p.id[i], up = h[i] - h[a]; if (e === c || (e !== main && c !== main) || up < 0) continue;
      let ok = true; const back = Math.max(0, up * 2 - n); for (let k = 0; k <= back && ok && back; k++) { const j = tile(-k); ok = j >= 0 && flat(j) && !keep[j] && !gate.has(j) && h[j] === h[a]; } if (!ok) continue; const cost = n + up * 3 + (back ? 6 : 0) - Math.min(4, Math.log(Math.min(p.sizes[c], p.sizes[e]))); if (!best || cost < best[0]) best = [cost, x, z, d, n, up, back]; } }
  if (!best) return false; const [, x, z, d, n, up, back] = best, lo = h[at(x, z)], from = back ? 1 - back : 1; for (let k = from - 1; k <= n + 1; k++) { const i = at(x + DIRS[d][0] * k, z + DIRS[d][1] * k), step = k - from; if (kind[i]) { under[i] = h[i]; kind[i] = LAND; } keep[i] = 1; if (step >= 0 && k <= n) { h[i] = step < up * 2 ? lo + step * 0.5 : lo + up; if (step < up * 2) { shape[i] = d + 5; keep[i] = 2; } } }
  return true;
}

// ---- making sure everywhere can be reached
const at = (x, z) => z * R + x, inside = (x, z) => x >= 0 && z >= 0 && x < R && z < R;
// Can you walk between two neighbouring tiles, both ways?
const EDGE = [[[1, 2], [0, 3]], [[3, 2], [0, 1]], [[0, 3], [1, 2]], [[0, 1], [3, 2]]];
function open(s, a, b, d) {
  if (s.kind[a] >= DEEP || s.kind[b] >= DEEP || s.built?.[a] || s.built?.[b]) return false;
  const da = s.kind[a] ? BED : 0, db = s.kind[b] ? BED : 0, [ea, eb] = EDGE[d];
  for (let k = 0; k < 2; k++) if (Math.abs(corner(s.h[a], s.shape[a], ea[k]) - da - corner(s.h[b], s.shape[b], eb[k]) + db) > 0.4) return false;
  return true;
}
export function parts(s) {
  const id = new Int16Array(R * R).fill(-1), sizes = [], q = [];
  for (let i = 0; i < R * R; i++) {
    if (id[i] >= 0 || s.kind[i] >= DEEP || s.built?.[i]) continue; const n = sizes.length; let size = 0; id[i] = n; q.push(i);
    while (q.length) { const a = q.pop(), x = a % R, z = (a / R) | 0; size++; for (let d = 0; d < 4; d++) { const u = x + DIRS[d][0], v = z + DIRS[d][1]; if (!inside(u, v)) continue; const b = at(u, v); if (id[b] < 0 && open(s, a, b, d)) { id[b] = n; q.push(b); } } }
    sizes.push(size);
  }
  return { id, sizes };
}

function join(seed, rx, rz, h, shape, kind, keep, high, gate, under) {
  const s = { h, shape, kind }, first = parts(s), up = first.sizes.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const tries = [], built = [];
  for (let z = 1; z < R - 1; z++) for (let x = 1; x < R - 1; x++) for (let d = 0; d < 4; d++) {
    const a = at(x, z), b = at(x + DIRS[d][0], z + DIRS[d][1]), rise = h[b] - h[a];
    if (rise >= 1 && rise <= (high ? 7 : 3) && kind[a] < DEEP) tries.push([hash(seed, rx * R + x, rz * R + z, 50 + d) + (rise - 1) * 0.35, x, z, d, rise]);
  }
  tries.sort((a, b) => a[0] - b[0]);
  // in steep country, places still cut off are tried again with narrow stairs
  for (const thin of high ? [0, 1] : [0]) for (const [roll, x, z, d, rise] of tries) {
    const [dx, dz] = DIRS[d], px = -dz, pz = dx, len = rise * 2, a = at(x, z), lo = h[a];
    const joins = find(first.id[a]) !== find(first.id[at(x + dx, z + dz)]);
    if (!joins && (thin || roll > 0.12 || built.some((b) => Math.abs(b[0] - x) + Math.abs(b[1] - z) < 11))) continue;
    const wide = thin ? 1 : hash(seed, rx * R + x, rz * R + z, 60) < 0.4 ? 3 : 2, cutFirst = hash(seed, rx * R + x, rz * R + z, 61) < 0.55;
    // stairs are cut into the high ground, slopes run out over the low ground
    for (const cut of cutFirst ? [1, 0] : [0, 1]) {
      const from = cut ? 1 : 1 - len, level = cut ? lo + rise : lo; let ok = true;
      for (let w = 0; w < wide && ok; w++) for (let k = from - 1; k <= from + len && ok; k++) {
        const u = x + dx * k + px * w, v = z + dz * k + pz * w; if (!inside(u, v)) { ok = false; break; }
        const i = at(u, v), want = k < from ? lo : k >= from + len ? lo + rise : level; ok = !keep[i] && !kind[i] && h[i] === want && !(k >= from && k < from + len && gate.has(i));
      }
      if (!ok) continue;
      for (let w = 0; w < wide; w++) for (let k = from - 1; k <= from + len; k++) {
        const i = at(x + dx * k + px * w, z + dz * k + pz * w); keep[i] = 1;
        if (k >= from && k < from + len) { h[i] = lo + (k - from) * 0.5; shape[i] = d + 1 + (cut ? 4 : 0); keep[i] = 2; }
      }
      up[find(first.id[a])] = find(first.id[at(x + dx, z + dz)] < 0 ? first.id[a] : first.id[at(x + dx, z + dz)]); built.push([x, z]); break;
    }
  }
  // high places still cut off get a stairway hewn straight through whatever rock is in the way
  if (high) for (let guard = 0; guard < 40; guard++) {
    const p = parts(s); if (p.sizes.length < 2) break; const main = p.sizes.indexOf(Math.max(...p.sizes)); let best = null;
    for (let z = 1; z < R - 1; z++) for (let x = 1; x < R - 1; x++) {
      const a = at(x, z), c = p.id[a]; if (c < 0 || shape[a] || kind[a] || keep[a]) continue;
      for (let d = 0; d < 4; d++) for (let rise = 1; rise <= 8; rise++) {
        const [dx, dz] = DIRS[d], n = rise * 2 + 1, u = x + dx * n, v = z + dz * n; if (!inside(u, v)) break; const b = at(u, v), e = p.id[b];
        if (e < 0 || e === c || (e !== main && c !== main) || h[b] !== h[a] + rise || shape[b] || kind[b] || keep[b]) continue;
        let ok = true, work = rise * 0.6 - Math.min(3, Math.log(p.sizes[e === main ? c : e])); for (let k = 1; k < n && ok; k++) { const i = at(x + dx * k, z + dz * k); ok = !keep[i] && !kind[i] && !gate.has(i); work += Math.abs(h[i] - h[a] - k * 0.5) * 0.4; }
        if (ok && (!best || work < best[0])) best = [work, x, z, d, rise];
      }
    }
    if (!best) { if (under && reachOver(s, p, keep, under, gate)) continue; break; } const [, x, z, d, rise] = best, lo = h[at(x, z)];
    for (let k = 0; k <= rise * 2 + 1; k++) { const i = at(x + DIRS[d][0] * k, z + DIRS[d][1] * k); keep[i] = 1; if (k && k <= rise * 2) { h[i] = lo + (k - 1) * 0.5; shape[i] = d + 5; keep[i] = 2; } }
  }
  // anything still cut off is levelled with the ground beside it
  for (let guard = 0; guard < 60; guard++) {
    let p = parts(s); if (p.sizes.length < 2) break;
    if (under && reachOver(s, p, keep, under, gate)) continue;
    if (globalThis.dbg) globalThis.dbg(p.sizes);
    const main = p.sizes.indexOf(Math.max(...p.sizes)), worst = p.sizes.map((n, i) => [n, i]).filter((e) => e[1] !== main).sort((a, b) => a[0] - b[0]);
    for (const [, c] of worst.slice(0, 8)) {
      let best = null;
      for (let i = 0; i < R * R; i++) if (p.id[i] === c) for (let d = 0; d < 4; d++) {
        const u = (i % R) + DIRS[d][0], v = ((i / R) | 0) + DIRS[d][1]; if (!inside(u, v)) continue; const j = at(u, v);
        if (p.id[j] === c || kind[j] >= DEEP || shape[j]) continue; const gap = Math.abs(h[j] - h[i]); if (!best || gap < best[0]) best = [gap, h[j]];
      }
      for (let i = 0; i < R * R; i++) if (p.id[i] === c) { if (best) h[i] = best[1]; else h[i] = Math.floor(h[i]); shape[i] = 0; if (!best && under) islet(s, i); if (keep[i] === 2) keep[i] = 1; }
    }
  }
}
// a scrap of rock alone in the lava: the lava round it sets, until it meets something
function islet(s, i) { for (const [dx, dz] of DIRS) { const x = (i % R) + dx, z = ((i / R) | 0) + dz; if (inside(x, z) && s.kind[at(x, z)] === LAVA) { s.kind[at(x, z)] = LAND; s.h[at(x, z)] = s.h[i]; } } }
