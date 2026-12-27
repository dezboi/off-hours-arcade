// The lie of the land: stepped ground, streams, ponds, slopes and stairs.
// Worked out in squares of R x R tiles. Inside each square every place can be walked to from every other,
// so the player can always get back up from wherever they drop down to.
import { hash, noise, fbm, clamp } from './noise.js';

export const R = 64, C = 16;                       // tiles in a square of land, tiles in a drawn chunk
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const LAND = 0, STREAM = 1, SHALLOW = 2, DEEP = 3;
export const DUG = 0.28;                             // how deep a dug hole is
export const BED = 0.35, WATER = 0.13, STEP = 0.5; // how far a stream bed and the water's surface sit below the bank; highest step the player walks up
const M = 3, W = R + M * 2;

function rawLevel(seed, x, z) {
  const base = fbm(seed + 1, x * 0.013, z * 0.013, 3), hill = noise(seed + 2, x * 0.02, z * 0.02), dip = noise(seed + 3, x * 0.06, z * 0.06);
  // rolling terraces, with bluffs that rise two steps at a time
  return clamp(Math.floor(2.4 + 2.3 * base + 0.25 * dip) + (hill + 0.1 * dip > 0.3 ? 2 : 0) + (hill + 0.12 * dip > 0.66 ? 2 : 0), 0, 9);
}
function isStream(seed, x, z) {
  const s = fbm(seed + 4, x * 0.0115 + 40, z * 0.0115, 2);
  return Math.abs(s) < 0.028 + 0.012 * noise(seed + 5, x * 0.06, z * 0.06) && noise(seed + 6, x * 0.007, z * 0.007) > -0.35;
}

export class Land {
  constructor(seed) { this.seed = seed | 0; this.squares = new Map(); this.dug = new Set(); }
  square(rx, rz) {
    const id = rx + ',' + rz; let s = this.squares.get(id);
    if (!s) { s = makeSquare(this.seed, rx, rz); this.squares.set(id, s); if (this.squares.size > 40) this.squares.delete(this.squares.keys().next().value); }
    return s;
  }
  // everything about one tile, written into `o`
  tile(x, z, o = {}) {
    const rx = Math.floor(x / R), rz = Math.floor(z / R), s = this.square(rx, rz), i = (z - rz * R) * R + x - rx * R;
    o.h = s.h[i]; o.shape = s.shape[i]; o.kind = s.kind[i]; o.keep = s.keep[i]; o.dug = this.dug.has(x + ',' + z); if (o.dug) o.h -= DUG; return o;
  }
  // a dry, flat, open tile near the middle of the first square
  start() {
    const t = {};
    for (let r = 0; r < 30; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const x = 32 + a, z = 32 + b; let ok = true, h = this.tile(x, z, t).h;
      for (let i = -1; i <= 1 && ok; i++) for (let j = -1; j <= 1 && ok; j++) { this.tile(x + i, z + j, t); ok = t.h === h && !t.shape && t.kind === LAND; }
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
  if (t.kind) return t.h - BED; if (!t.shape) return t.h;
  const d = (t.shape - 1) & 3; return t.h + 0.5 * (d === 0 ? u : d === 1 ? v : d === 2 ? 1 - u : 1 - v);
}

function makeSquare(seed, rx, rz) {
  const ox = rx * R - M, oz = rz * R - M;
  // ground levels, with specks smoothed away
  let lv = new Int8Array(W * W); const wet = new Uint8Array(W * W);
  for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { lv[z * W + x] = rawLevel(seed, ox + x, oz + z); wet[z * W + x] = isStream(seed, ox + x, oz + z) ? STREAM : 0; }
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
    if (wet[i]) { kind[k] = STREAM; for (const q of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) v = Math.min(v, lv[i + q]); }
    h[k] = v;
  }
  ponds(seed, rx, rz, h, kind);
  join(seed, rx, rz, h, shape, kind, keep);
  return { h, shape, kind, keep };
}

function ponds(seed, rx, rz, h, kind) {
  for (let p = 0; p < 3; p++) {
    const r = 3 + hash(seed, rx, rz, 20 + p) * 3.4, cx = 10 + hash(seed, rx, rz, 30 + p) * (R - 20), cz = 10 + hash(seed, rx, rz, 40 + p) * (R - 20), at = [];
    let lo = 99, hi = -99, wet = 0;
    for (let z = Math.floor(cz - r - 3); z <= cz + r + 3; z++) for (let x = Math.floor(cx - r - 3); x <= cx + r + 3; x++) {
      const a = Math.atan2(z - cz, x - cx), d = Math.hypot(x - cx, z - cz) - r * (0.85 + 0.22 * Math.sin(a * 2 + p * 2 + rx) + 0.12 * Math.sin(a * 3 + rz)), k = z * R + x;
      if (d < 1.6) { at.push([k, d]); lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]); if (kind[k]) wet++; }
    }
    if (hi - lo > 1 || wet > at.length * 0.25) continue;
    for (const [k, d] of at) { h[k] = lo; if (d < 0) kind[k] = d < -1.5 ? DEEP : SHALLOW; }
  }
}

// ---- making sure everywhere can be reached
const at = (x, z) => z * R + x, inside = (x, z) => x >= 0 && z >= 0 && x < R && z < R;
// Can you walk between two neighbouring tiles, both ways?
const EDGE = [[[1, 2], [0, 3]], [[3, 2], [0, 1]], [[0, 3], [1, 2]], [[0, 1], [3, 2]]];
function open(s, a, b, d) {
  if (s.kind[a] === DEEP || s.kind[b] === DEEP) return false;
  const da = s.kind[a] ? BED : 0, db = s.kind[b] ? BED : 0, [ea, eb] = EDGE[d];
  for (let k = 0; k < 2; k++) if (Math.abs(corner(s.h[a], s.shape[a], ea[k]) - da - corner(s.h[b], s.shape[b], eb[k]) + db) > 0.4) return false;
  return true;
}
export function parts(s) {
  const id = new Int16Array(R * R).fill(-1), sizes = [], q = [];
  for (let i = 0; i < R * R; i++) {
    if (id[i] >= 0 || s.kind[i] === DEEP) continue; const n = sizes.length; let size = 0; id[i] = n; q.push(i);
    while (q.length) { const a = q.pop(), x = a % R, z = (a / R) | 0; size++; for (let d = 0; d < 4; d++) { const u = x + DIRS[d][0], v = z + DIRS[d][1]; if (!inside(u, v)) continue; const b = at(u, v); if (id[b] < 0 && open(s, a, b, d)) { id[b] = n; q.push(b); } } }
    sizes.push(size);
  }
  return { id, sizes };
}

function join(seed, rx, rz, h, shape, kind, keep) {
  const s = { h, shape, kind }, first = parts(s), up = first.sizes.map((_, i) => i), find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const tries = [], built = [];
  for (let z = 1; z < R - 1; z++) for (let x = 1; x < R - 1; x++) for (let d = 0; d < 4; d++) {
    const a = at(x, z), b = at(x + DIRS[d][0], z + DIRS[d][1]), rise = h[b] - h[a];
    if (rise >= 1 && rise <= 3 && kind[a] !== DEEP) tries.push([hash(seed, rx * R + x, rz * R + z, 50 + d) + (rise - 1) * 0.35, x, z, d, rise]);
  }
  tries.sort((a, b) => a[0] - b[0]);
  for (const [roll, x, z, d, rise] of tries) {
    const [dx, dz] = DIRS[d], px = -dz, pz = dx, len = rise * 2, a = at(x, z), lo = h[a];
    const joins = find(first.id[a]) !== find(first.id[at(x + dx, z + dz)]);
    if (!joins && (roll > 0.12 || built.some((b) => Math.abs(b[0] - x) + Math.abs(b[1] - z) < 11))) continue;
    const wide = hash(seed, rx * R + x, rz * R + z, 60) < 0.4 ? 3 : 2, cutFirst = hash(seed, rx * R + x, rz * R + z, 61) < 0.55;
    // stairs are cut into the high ground, slopes run out over the low ground
    for (const cut of cutFirst ? [1, 0] : [0, 1]) {
      const from = cut ? 1 : 1 - len, level = cut ? lo + rise : lo; let ok = true;
      for (let w = 0; w < wide && ok; w++) for (let k = from - 1; k <= from + len && ok; k++) {
        const u = x + dx * k + px * w, v = z + dz * k + pz * w; if (!inside(u, v)) { ok = false; break; }
        const i = at(u, v), want = k < from ? lo : k >= from + len ? lo + rise : level; ok = !keep[i] && !kind[i] && h[i] === want;
      }
      if (!ok) continue;
      for (let w = 0; w < wide; w++) for (let k = from - 1; k <= from + len; k++) {
        const i = at(x + dx * k + px * w, z + dz * k + pz * w); keep[i] = 1;
        if (k >= from && k < from + len) { h[i] = lo + (k - from) * 0.5; shape[i] = d + 1 + (cut ? 4 : 0); keep[i] = 2; }
      }
      up[find(first.id[a])] = find(first.id[at(x + dx, z + dz)] < 0 ? first.id[a] : first.id[at(x + dx, z + dz)]); built.push([x, z]); break;
    }
  }
  // anything still cut off is levelled with the ground beside it
  for (let guard = 0; guard < 60; guard++) {
    const p = parts(s); if (p.sizes.length < 2) break;
    const main = p.sizes.indexOf(Math.max(...p.sizes)), worst = p.sizes.map((n, i) => [n, i]).filter((e) => e[1] !== main).sort((a, b) => a[0] - b[0]);
    for (const [, c] of worst.slice(0, 8)) {
      let best = null;
      for (let i = 0; i < R * R; i++) if (p.id[i] === c) for (let d = 0; d < 4; d++) {
        const u = (i % R) + DIRS[d][0], v = ((i / R) | 0) + DIRS[d][1]; if (!inside(u, v)) continue; const j = at(u, v);
        if (p.id[j] === c || kind[j] === DEEP || shape[j]) continue; const gap = Math.abs(h[j] - h[i]); if (!best || gap < best[0]) best = [gap, h[j]];
      }
      for (let i = 0; i < R * R; i++) if (p.id[i] === c) { if (best) h[i] = best[1]; else h[i] = Math.floor(h[i]); shape[i] = 0; if (keep[i] === 2) keep[i] = 1; }
    }
  }
}
