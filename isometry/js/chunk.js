// Builds one chunk of land: the shape and colour of the ground and water, and where every plant and rock goes.
// Runs in a worker, so none of this work holds up the picture.
import { R, C, DIRS, LAND, STREAM, DEEP, LAVA, BUILT, NONE, BED, WATER, DUG, corner } from './land.js';
import { hash, noise, fbm, clamp, smooth } from './noise.js';
import { K } from './kinds.js';
import { spotAt, aimAt } from './spots.js';
import { lookOf, scatter } from './looks.js';
import { KERB, soft } from './town.js';
import { VOID, FACADE } from './rooms.js';

const P = C + 4;                                    // the chunk's tiles plus two around it
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (n) => [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const GRASS = [0x5fbf3f, 0x86cf45, 0x3fae5a, 0xb5cf4a].map(rgb), DIRT = rgb(0xc99a5b), STONE = rgb(0xb9b4a8), SAND = rgb(0xe6d08e), SOIL = rgb(0x9a6a42), BEDC = rgb(0x5f9a86), DEEPC = rgb(0x1f6d86);
const ROCK = [0xb98a5e, 0xa57a58, 0xc79c6c].map(rgb), LIP = rgb(0x3f9440);
const ALP = [0x7fb552, 0xa3bf5c, 0x5a9f62, 0xc2bb72].map(rgb), CRAG = [0x958f9d, 0x827c8c, 0xa9a3ae].map(rgb), GRAVEL = rgb(0xa9a4ab), SNOW = rgb(0xe2ebf7), SNOW2 = rgb(0xc4d8f0), ALPLIP = rgb(0x5a8a4c);
// where the snow begins, which wanders a little
const snowline = (seed, x, z) => 7.6 + 1.7 * noise(seed + 21, x * 0.05, z * 0.05);
const CX = [0, 1, 1, 0], CZ = [0, 0, 1, 1];

export function buildChunk(land, cx, cz) {
  const high = land.theme === 'mountain', L = lookOf(land), town = !!L?.tone, seed = land.seed, X0 = cx * C, Z0 = cz * C, T = new Array(P * P);
  for (let z = 0; z < P; z++) for (let x = 0; x < P; x++) { const t = (T[z * P + x] = land.tile(X0 + x - 2, Z0 + z - 2, {})); t.spot = spotAt(land, X0 + x - 2, Z0 + z - 2); }
  const tile = (x, z) => T[(z + 2) * P + x + 2];     // x, z counted from the chunk's own corner
  const pos = [], nor = [], col = [], idx = [], wp = [], wi = [], wd = [], ep = [], ec = [], ed = [], eo = [], ee = [];

  // Corners of the grid are nudged so ledges curve instead of running in dead straight lines.
  const nudged = new Map();
  const nudge = (i, j) => {
    const id = (j + 1) * 64 + i + 1; let o = nudged.get(id); if (o) return o;
    const q = [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)], v = q.map((t) => t.h - (t.kind ? 0.5 : 0)); o = [i, j];
    if (!L?.square && !q.some((t) => t.shape || t.under !== NONE) && !(v[0] === v[1] && v[1] === v[2] && v[2] === v[3])) {
      o[0] += (hash(seed, X0 + i, Z0 + j, 1) - 0.5) * 0.24; o[1] += (hash(seed, X0 + i, Z0 + j, 2) - 0.5) * 0.24;
      for (let k = 0; k < 4; k++) if (v.every((n, m) => m === k || (n !== v[k] && n === v[(k + 1) & 3]))) { const by = q.some((t) => t.dug) ? 0.1 : 0.26; o[0] += k === 0 || k === 3 ? -by : by; o[1] += k < 2 ? -by : by; }
    }
    nudged.set(id, o); return o;
  };
  // `flat` ground always faces straight up, and is split along whichever diagonal keeps both halves the right way round
  const face = (pts, cols, flat) => {
    if (flat) { const area = (p, q, r) => (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), w = Math.min(area(pts[0], pts[1], pts[2]), area(pts[0], pts[2], pts[3])), o = Math.min(area(pts[1], pts[2], pts[3]), area(pts[1], pts[3], pts[0])); if (o > w) { pts = [pts[1], pts[2], pts[3], pts[0]]; cols = [cols[1], cols[2], cols[3], cols[0]]; } }
    const n = pos.length / 3; let nx = 0, ny = 0, nz = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; if (flat) { nx = nz = 0; ny = 1; }
    pts.forEach((p, i) => { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); const k = cols[i]; col.push(k[0], k[1], k[2]); });
    idx.push(n, n + 1, n + 2); if (pts[3]) idx.push(n, n + 2, n + 3);
  };
  const grassAt = (x, z, y = 0) => {
    if (L) return L.ground(land, x, z, y);
    if (high) {
      const a = noise(seed + 11, x * 0.04, z * 0.04), b = noise(seed + 12, x * 0.06, z * 0.06), s = smooth(-0.4, 0.5, y - snowline(seed, x, z));
      const low = mix(mix(mix(ALP[0], ALP[1], smooth(-0.2, 0.6, a)), b > 0 ? ALP[2] : ALP[3], smooth(0.1, 0.7, Math.abs(b)) * 0.8), GRAVEL, smooth(0.05, 0.5, noise(seed + 18, x * 0.055, z * 0.055) + (y - 5) * 0.09) * 0.85); return s ? mix(low, mix(SNOW, SNOW2, smooth(-0.3, 0.7, b)), s) : low;
    }
    const a = noise(seed + 11, x * 0.035, z * 0.035), b = noise(seed + 12, x * 0.05, z * 0.05);
    return mix(mix(GRASS[0], GRASS[1], smooth(-0.2, 0.6, a)), b > 0 ? GRASS[2] : GRASS[3], smooth(0.15, 0.8, Math.abs(b)) * 0.8);
  };

  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) {
    const t = tile(x, z); if (L?.face && t.surf === VOID) continue; const gx = X0 + x, gz = Z0 + z, drop = t.kind ? BED : 0, pts = [], cols = [], speck = 0.955 + hash(seed, gx, gz, 3) * 0.09, chk = (gx + gz) & 1 ? 1.018 : 0.982;
    const wetNear = !t.kind && [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => tile(x + a, z + b).kind);
    for (let c = 0; c < 4; c++) {
      const i = x + CX[c], j = z + CZ[c], [nx, nz] = nudge(i, j), y = corner(t.h, t.shape, c) - drop; pts.push([nx, y, nz]);
      let k = t.kind >= DEEP ? (L ? L.deep : DEEPC) : t.kind ? (L ? L.bed : BEDC) : t.dug ? (L ? L.soil : SOIL) : grassAt(X0 + i, Z0 + j, t.h), dark = 1; if (c === 0) t.hot = L?.crust && wetNear && lavaBy(x, z);
      if (t.under !== NONE) k = L.path;
      if (town && !t.kind && !t.dug) { k = L.tone(land, t, gx, gz) || k; if (wetNear && soft(t.surf)) k = mix(k, L.bank, 0.4); }
      else if (!t.kind && !t.dug) {
        const path = t.shape ? 0.85 : [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)].some((q) => q.shape) ? 0.7 : 0;
        if (path) k = mix(k, L ? L.path : high ? GRAVEL : DIRT, high || L ? path * 0.8 : path); else if (wetNear) { const near = [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)].some((q) => q.kind); if (near) k = mix(k, L ? (t.hot ? L.crust : L.bank) : high ? GRAVEL : SAND, 0.75); }
      }
      for (const [a, b] of [[-1, -1], [0, -1], [0, 0], [-1, 0]]) { const q = tile(i + a, j + b); if (q.h > y + 0.6 || (q.built && !t.built)) dark -= 0.13; }
      cols.push(k.map((v) => v * speck * chk * Math.max(0.6, dark)));
    }
    if (t.shape > 4) stairs(t, pts); else face([pts[0], pts[3], pts[2], pts[1]], [cols[0], cols[3], cols[2], cols[1]], !t.shape);
    // the drop on each side
    for (let d = 0; d < 4; d++) {
      brink(t, tile(x + DIRS[d][0], z + DIRS[d][1]), pts, cols, d, x, z);
      const o = tile(x + DIRS[d][0], z + DIRS[d][1]), [c0, c1] = [[1, 2], [2, 3], [3, 0], [0, 1]][d], [o0, o1] = [[0, 3], [1, 0], [2, 1], [3, 2]][d], od = o.kind ? BED : 0;
      const a = pts[c0], b = pts[c1], la = corner(o.h, o.shape, o0) - od, lb = corner(o.h, o.shape, o1) - od;
      if (t.under !== NONE) { if (o.kind === LAVA) wall(a, b, a[1] - 0.42, b[1] - 0.42, t, gx, gz, d); continue; } // a bridge is a slab with the lava going by beneath it
      if (o.under !== NONE) { wall(a, b, o.under - BED, o.under - BED, t, gx, gz, d); continue; }
      if (a[1] - la > 0.01 || b[1] - lb > 0.01) wall(a, b, Math.min(la, a[1]), Math.min(lb, b[1]), t, gx, gz, d);
      if (t.kind) {
        const top = t.h - WATER, low = o.kind ? o.h - WATER : o.h;
        if (o.kind && top - low > 0.3) fall(a, b, top, low - 0.05, DIRS[d], t.kind === LAVA);
      }
    }
    if (t.under !== NONE || t.kind === LAVA) {
      const n = wp.length / 3, y = (t.kind ? t.h : t.under) - WATER, runs = (e) => e.kind === LAVA || e.under !== NONE;
      for (let c = 0; c < 4; c++) { const i = x + CX[c], j = z + CZ[c], q = [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)]; wp.push(pts[c][0], y, pts[c][2]); wd.push(q.every(runs) ? 0 : 1, 3, 0); }
      wi.push(n, n + 3, n + 2, n, n + 2, n + 1);
    } else if (t.kind) {
      const n = wp.length / 3;
      for (let c = 0; c < 4; c++) {
        const i = x + CX[c], j = z + CZ[c]; wp.push(pts[c][0], t.h - WATER, pts[c][2]);
        const q = [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)]; wd.push(q.some((e) => !e.kind) ? 1 : q.some((e) => e.h !== t.h) ? 0.8 : 0, t.kind === STREAM ? 0.2 : q.every((e) => e.kind >= DEEP) ? 1 : 0.5, 0);
      }
      wi.push(n, n + 3, n + 2, n, n + 2, n + 1);
    }
  }
  // Where the ground drops away from the eye the wall can't be seen, and the land below runs on in the same colour. So every drop
  // carries a standing strip along its top: a pale line, and a soft shade above it that falls over the land beyond. view.js shows it only from behind.
  function brink(t, o, pts, cols, d, x, z) {
    if ((L?.face && o.surf === VOID) || t.under !== NONE || o.under !== NONE || t.kind === LAVA) return; const ends = [[1, 2], [2, 3], [3, 0], [0, 1]][d], over = [[0, 3], [1, 0], [2, 1], [3, 2]][d], wet = t.kind ? BED - WATER : 0;
    const y = ends.map((c) => pts[c][1] + wet), drop = y.map((v, i) => v - (corner(o.h, o.shape, over[i]) - (o.kind ? WATER : 0))); if (Math.max(...drop) < 0.45) return;
    // whether the drop carries on past each end, when seen with the side to the right also turned away, and with the side to the left; if not, the shade fades out there
    const on = ends.map((c, n) => { const i = x + CX[c], j = z + CZ[c], q = [tile(i - 1, j - 1), tile(i, j - 1), tile(i, j), tile(i - 1, j)], hs = q.map((e, k) => corner(e.h, e.shape, (k + 2) & 3)), r = [0, 0]; for (let k = 0; k < 4; k++) { const m = (k + 1) & 3, u = hs[k] - hs[m]; if (Math.abs(u) < 0.45 || Math.max(hs[k], hs[m]) < y[n] - wet - 0.3 || (q[k] === t && q[m] === o) || (q[k] === o && q[m] === t)) continue; const e = ((u > 0 ? k : k + 2) - d) & 3; if (e < 2) r[0] = 1; if (e === 0 || e === 3) r[1] = 1; } return r; });
    for (const [i, up] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const c = ends[i], k = cols[c]; ep.push(pts[c][0], y[i], pts[c][2]); ec.push(k[0], k[1], k[2]); ed.push(up, Math.max(0, drop[i])); eo.push(...DIRS[d]); ee.push(...on[i]); }
  }
  function lavaBy(x, z) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (tile(x + a, z + b).kind === LAVA) return true; return false; }
  function wall(a, b, la, lb, t, gx, gz, d) {
    if (town && !t.kind && !t.dug && !(soft(t.surf) && Math.max(a[1] - la, b[1] - lb) < 0.45)) return townWall(a, b, la, lb, t, gx, gz, d);
    // a grassy lip on top, then bands of earth and rock
    const tone = (L ? L.rock : high ? CRAG : ROCK)[Math.floor(hash(seed, gx, gz, 5 + d) * 3)], lip = t.kind || t.shape || t.under !== NONE ? 0 : Math.max(a[1] - la, b[1] - lb) < DUG + 0.05 ? 0.07 : 0.2, top = [a[1], b[1]], span = [a[1] - la, b[1] - lb], out = DIRS[d];
    const at = (p, y, push = 0) => [p[0] + out[0] * push, y, p[2] + out[1] * push];
    let ta = top[0], tb = top[1];
    if (lip) {
      const own = grassAt(X0 + a[0], Z0 + a[2], t.h), g = L ? mix(own, L.lip, 0.5) : high ? mix(own, t.h > snowline(seed, X0 + a[0], Z0 + a[2]) ? SNOW2 : ALPLIP, 0.5) : mix(own, LIP, 0.45), deep = (q) => lip + (lip > 0.1 ? 0.12 : 0.03) * noise(seed + 17, (X0 + q[0]) * 1.3, (Z0 + q[2]) * 1.3), da = Math.min(deep(a), span[0]), db = Math.min(deep(b), span[1]);
      face([at(a, ta), at(b, tb), at(b, tb - db), at(a, ta - da)], [g, g, g.map((v) => v * 0.8), g.map((v) => v * 0.8)]); ta -= da; tb -= db;
    }
    const full = Math.max(ta - la, tb - lb), n = Math.max(1, Math.ceil(full / 0.55));
    for (let k = 0; k < n; k++) {
      const p = k / n, q = (k + 1) / n, band = 0.8 + (L ? L.bands : 0.28) * hash(seed, Math.floor((t.h - full * p) * 2), 3, 4) + 0.1 * hash(seed, gx * 5 + k, gz * 5 + d, 6), foot = k === n - 1 ? 0.72 : 1, c = tone.map((v) => v * band), e = c.map((v) => v * foot);
      face([at(a, ta + (la - ta) * p), at(b, tb + (lb - tb) * p), at(b, tb + (lb - tb) * q), at(a, ta + (la - ta) * q)], [c, c, e, e]);
    }
  }
  // in town: a pale kerb, or a wall of brick or stone with a coping along the top
  // the sides of a high platform indoors: framed panels, with a coloured band near the top
  function townWall(a, b, la, lb, t, gx, gz, d) {
    const out = DIRS[d], up = Math.max(a[1] - la, b[1] - lb), at = (p, y, push) => [p[0] + out[0] * push, y, p[2] + out[1] * push], flat = (y0, y1, z0, z1, push, c, e) => face([at(a, y0, push), at(b, y1, push), at(b, z1, push), at(a, z0, push)], [c, c, e, e]);
    if (up <= KERB + 0.02) { flat(a[1], b[1], la, lb, 0, L.kerb, L.kerb.map((v) => v * 0.8)); return; }
    const cap = Math.min(0.14, up * 0.5), ea = Math.max(la, a[1] - cap), eb = Math.max(lb, b[1] - cap), tone = L.wall(t); flat(a[1], b[1], ea, eb, 0, L.coping, L.coping.map((v) => v * 0.82)); const full = Math.max(ea - la, eb - lb), n = Math.max(1, Math.round(full / 0.25));
    if (L.face && full > FACADE - 2) { const m = FACADE - 2; for (let k = 0; k < m; k++) { const c = L.face(k, gx, gz, seed), e = c.map((v) => v * 0.8); flat(ea + (la - ea) * (k / m), eb + (lb - eb) * (k / m), ea + (la - ea) * ((k + 1) / m), eb + (lb - eb) * ((k + 1) / m), 0, c, e); } return; } // the outside of the skyscraper, storey after storey
    const panel = (k, n, p, q, v) => { const y = (e, l, s) => e + (l - e) * s, x = (s) => [a[0] + (b[0] - a[0]) * s, 0, a[2] + (b[2] - a[2]) * s], rail = k === 0 || k === n - 1 || k === 3; for (const [s, e, edge] of rail ? [[0, 1, 1]] : [[0, 0.1, 1], [0.1, 0.9, 0], [0.9, 1, 1]]) { const c = (edge ? L.frame : k < 3 ? L.band : tone).map((m) => m * (k === n - 1 ? 0.8 : edge ? 1 : v)), u = x(s), w = x(e); face([at(u, y(ea, la, p), 0), at(w, y(eb, lb, p), 0), at(w, y(eb, lb, q), 0), at(u, y(ea, la, q), 0)], [c, c, c, c]); } };
    for (let k = 0; k < n; k++) { const p = k / n, q = (k + 1) / n, v = (k & 1 ? 0.92 : 1.04) * (0.94 + 0.12 * hash(seed, gx * 5 + k, gz * 5 + d, 6)) * (k === n - 1 ? 0.8 : 1), c = tone.map((m) => m * v); if (L.frame && full > 2) { panel(k, n, p, q, v); continue; } flat(ea + (la - ea) * p, eb + (lb - eb) * p, ea + (la - ea) * q, eb + (lb - eb) * q, 0, c, c); }
  }
  function stairs(t, pts) {
    // two steps to a tile, as natural stone
    const d = (t.shape - 1) & 3, order = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2]][d], [a, b, c, e] = order.map((i) => pts[i]);
    const on = (p, q, k) => [p[0] + (q[0] - p[0]) * k, 0, p[2] + (q[2] - p[2]) * k], y = (p, h) => [p[0], h, p[2]];
    for (let s = 0; s < 2; s++) {
      const l0 = on(a, b, s / 2), l1 = on(a, b, (s + 1) / 2), r0 = on(e, c, s / 2), r1 = on(e, c, (s + 1) / 2), lo = t.h + s * 0.25, hi = lo + 0.25, v = 0.88 + hash(seed, X0 + a[0] * 2 + s, Z0 + a[2] * 2, 8) * 0.2, k = (L ? L.stone : STONE).map((n) => n * v), m = k.map((n) => n * 0.66), w = k.map((n) => n * 1.12);
      face([y(l0, hi), y(r0, hi), y(r1, hi), y(l1, hi)], [w, w, k, k]);
      face([y(l0, lo), y(r0, lo), y(r0, hi), y(l0, hi)], [m, m, k, k]);
      face([y(l0, t.h), y(l0, hi), y(l1, hi), y(l1, t.h)], [m, k, k, m]); face([y(r1, t.h), y(r1, hi), y(r0, hi), y(r0, t.h)], [m, k, k, m]);
    }
  }
  function fall(a, b, top, low, out, hot) {
    const n = wp.length / 3, u = hash(seed, a[0] * 9 + X0, a[2] * 9 + Z0), len = top - low;
    for (const [p, y, k] of [[a, top, 0], [b, top, 0], [b, low, len], [a, low, len]]) { wp.push(p[0] + out[0] * (k ? 0.12 : 0), y, p[2] + out[1] * (k ? 0.12 : 0)); wd.push(k ? 1 : 0, hot ? 3 : u, 1 + k); }
    wi.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }

  // ---- plants, rocks and logs
  const spots = [], inst = [], put = (kind, x, z, y, size = 1, tint = 1) => inst.push(kind, X0 + x, y, Z0 + z, hash(seed, Math.round((X0 + x) * 40), Math.round((Z0 + z) * 40), 77) * 6.2832, size, tint);
  const roll = (x, z) => hash(seed, X0 + x, Z0 + z, 100);
  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) {
    const t = tile(x, z), gx = X0 + x, gz = Z0 + z, h = (k) => hash(seed, gx, gz, 110 + k);
    const near = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) near.push(tile(x + a, z + b));
    if (t.kind === LAVA || t.under !== NONE) continue;
    if (t.kind) {
      const float = L ? L.wet[0] : null, edge = L ? L.wet[1] : null;
      if (t.kind !== STREAM && near.every((q) => q.kind) && h(1) < 0.2) put(float ? float[Math.floor(h(2) * float.length)] : h(2) < 0.35 ? K.lilyflower : K.lily, x + 0.3 + h(3) * 0.4, z + 0.3 + h(4) * 0.4, t.h - WATER + 0.02, 0.8 + h(5) * 0.5);
      else if (t.kind !== DEEP && near.some((q) => !q.kind)) { if (h(1) < 0.14) put(edge ? edge[Math.floor(h(2) * edge.length)] : h(2) < 0.5 ? K.reeds : K.cattail, x + 0.3 + h(3) * 0.4, z + 0.3 + h(4) * 0.4, t.h - BED, 0.8 + h(5) * 0.4); else if (h(1) < 0.24) put(L ? L.pebble : K.pebbles, x + 0.5, z + 0.5, t.h - BED, 0.9 + h(5) * 0.5); }
      continue;
    }
    const spot = spotAt(land, gx, gz); if (spot) spots.push(spot, gx, gz, t.h, ...aimAt(land, gx, gz)); if (spot || t.dug || (town && (t.keep || !soft(t.surf)))) continue;
    if (t.keep) { if (!t.shape && h(1) < 0.15) put(L ? L.pebble : high ? K.scree : K.pebbles, x + 0.2 + h(3) * 0.6, z + 0.2 + h(4) * 0.6, t.h, 0.6 + h(5) * 0.3); continue; }
    const by = near.some((q) => q.spot), flat = !by && near.every((q) => q.h + (q.dug ? DUG : 0) === t.h && !q.kind && !q.shape), bank = near.some((q) => q.kind), r = roll(x, z);
    const wood = fbm(seed + 13, gx * 0.045, gz * 0.045, 2) - 0.55 * smooth(13, 4, Math.hypot(gx - 32, gz - 32)), sort = noise(seed + 14, gx * 0.028, gz * 0.028), bloom = noise(seed + 15, gx * 0.06, gz * 0.06);
    let big = flat && !(town && near.some((q) => q.built)); if (big) for (let a = -1; a <= 1 && big; a++) for (let b = -1; b <= 1; b++) if ((a || b) && roll(x + a, z + b) > r) { big = false; break; }
    const px = x + 0.35 + h(3) * 0.3, pz = z + 0.35 + h(4) * 0.3, size = 0.82 + h(5) * 0.42, tint = 0.9 + h(6) * 0.2;
    if (high) { heights(x, z, t, { h, px, pz, size, tint, big, flat, bank, wood, sort, bloom, near, snow: t.h > snowline(seed, gx, gz) }); continue; }
    if (L) { scatter(L, land, { h, put, x, z, gx, gz, t, near, big, flat, px, pz, size, tint, wood, sort, bloom }); continue; }
    if (big && h(1) < clamp(0.36 + wood * 1.1, 0.07, 0.94)) {
      // each part of the plain has its own mix of trees
      const mixes = [[K.pine, K.pine2, K.birch, K.fir], [K.oak, K.birch, K.oak2, K.poplar], [K.oak2, K.blossom, K.oak, K.appletree], [K.maple, K.birch, K.goldtree, K.oak]], band = clamp(Math.floor((sort + 0.75) / 0.38 + (h(7) - 0.5) * 0.9), 0, 3);
      const m = mixes[band], q = h(8), wild = h(9);
      if (wild < 0.1) put([K.boulder, K.rocks, K.mossrock, K.stump, K.log, K.mossylog, K.hollowlog][Math.floor(h(10) * 7)], px, pz, t.h, size, tint);
      else if (wild < 0.13) put(K.deadtree, px, pz, t.h, size, tint);
      else put(q < 0.45 ? m[0] : q < 0.7 ? m[1] : q < 0.88 ? m[2] : m[3], px, pz, t.h, size, tint);
      continue;
    }
    if (bank && flat === false && h(1) < 0.05 && near.every((q) => q.h === t.h && !q.shape)) { put(K.willow, px, pz, t.h, 0.9 + h(5) * 0.2, tint); continue; }
    if (big && h(1) > 0.9) { put([K.boulder, K.rocks, K.mossrock, K.slab, K.log, K.birchlog, K.stump, K.hollowlog][Math.floor(h(10) * 8)], px, pz, t.h, size, tint); continue; }
    // smaller things
    const s = h(11), sx = x + 0.2 + h(12) * 0.6, sz = z + 0.2 + h(13) * 0.6, same = near.every((q) => q.h <= t.h + 0.01);
    if (s < 0.07 + Math.max(0, wood) * 0.12 && flat) { const w = h(14); put(w < 0.3 ? K.bush : w < 0.48 ? K.berrybush : w < 0.66 ? K.flowerbush : w < 0.86 ? K.fern : K.roundbush, sx, sz, t.h, 0.75 + h(15) * 0.5, tint); }
    else if (s < 0.1 && wood > 0.05) put(h(14) < 0.5 ? K.redcap : K.browncap, sx, sz, t.h, 0.8 + h(15) * 0.5);
    else if (s < 0.13) put(K.pebbles, sx, sz, t.h, 0.6 + h(15) * 0.6);
    if (bloom > 0.12 && h(16) < smooth(0.1, 0.7, bloom) * 0.95) {
      const f = [K.daisy, K.poppy, K.bluebell, K.tulip, K.sunflower, K.lavender], pick = clamp(Math.floor((noise(seed + 16, gx * 0.045, gz * 0.045) + 0.7) * 4.3 + (h(17) - 0.5) * 1.6), 0, 5);
      put(f[pick], x + 0.15 + h(18) * 0.7, z + 0.15 + h(19) * 0.7, t.h, 0.8 + h(20) * 0.45); if (h(21) < 0.5) put(f[pick], x + 0.15 + h(22) * 0.7, z + 0.15 + h(23) * 0.7, t.h, 0.75 + h(24) * 0.4);
    }
    const n = h(25) < 0.55 ? 1 + (h(26) < 0.45 ? 1 : 0) : 0;
    for (let k = 0; k < n; k++) put(bank && same && h(30 + k) < 0.3 ? K.reeds : h(30 + k) < 0.68 ? K.grass : h(30 + k) < 0.9 ? K.tallgrass : K.clover, x + 0.12 + h(33 + k) * 0.76, z + 0.12 + h(36 + k) * 0.76, t.h, 0.75 + h(39 + k) * 0.6, 0.88 + h(42 + k) * 0.24);
  }

  // in town: buildings, cars, lamps and the rest, just as they were laid out
  if (town) { const rx = Math.floor(cx * C / R), rz = Math.floor(cz * C / R); for (const [name, x, z, turn, size, tint] of land.square(rx, rz).things) { const u = x + rx * R - X0, v = z + rz * R - Z0; if (u < 0 || v < 0 || u >= C || v >= C) continue; const t = tile(Math.floor(u), Math.floor(v)); inst.push(K[name], X0 + u, t.dug ? t.h + DUG : t.h, Z0 + v, turn, size, tint); } }

  function heights(x, z, t, o) {
    const { h, px, pz, size, tint, snow } = o, sx = x + 0.2 + h(12) * 0.6, sz = z + 0.2 + h(13) * 0.6, any = (a, k) => a[Math.floor(h(k) * a.length)];
    if (o.big && h(1) < clamp(0.3 + o.wood * 1.05, 0.08, 0.88)) {
      if (h(9) < 0.17) put(any(snow ? [K.snowrock, K.crag, K.snowlog, K.icecrystal, K.snowrock] : [K.greyrocks, K.boulder, K.crag, K.log, K.stump, K.mossrock], 10), px, pz, t.h, size, tint);
      else { const m = snow ? [K.snowpine, K.snowfir, K.snowpine, K.snowfir] : [[K.pine, K.larch, K.fir, K.rowan], [K.larch, K.pine2, K.birch, K.rowan], [K.fir, K.pine, K.windpine, K.larch]][clamp(Math.floor((o.sort + 0.6) / 0.42 + (h(7) - 0.5) * 0.9), 0, 2)], q = h(8); put(q < 0.42 ? m[0] : q < 0.68 ? m[1] : q < 0.88 ? m[2] : m[3], px, pz, t.h, size, tint); }
      return;
    }
    if (o.big && h(1) > (snow ? 0.8 : 0.86)) { put(any(snow ? [K.icecrystal, K.snowrock, K.crag, K.cairn, K.holly, K.frostbush, K.holly, K.icecrystal] : [K.greyrocks, K.crag, K.boulder, K.windpine, K.cairn, K.slab, K.log, K.greyrocks], 10), px, pz, t.h, size, tint); return; }
    const s = h(11);
    if (snow) { if (s < 0.09 && o.flat) put(K.snowmound, sx, sz, t.h, 0.7 + h(15) * 0.7); else if (s < 0.13) put(h(14) < 0.5 ? K.holly : K.frostbush, sx, sz, t.h, 0.7 + h(15) * 0.45, tint); else if (s < 0.18) put(h(14) < 0.5 ? K.scree : K.alpgrass, sx, sz, t.h, 0.6 + h(15) * 0.4); else if (s < 0.2) put(K.edelweiss, sx, sz, t.h, 0.9);
      if (o.bloom > -0.05 && h(16) < smooth(-0.05, 0.5, o.bloom) * 0.75) { put(K.crocus, x + 0.15 + h(18) * 0.7, z + 0.15 + h(19) * 0.7, t.h, 0.85 + h(20) * 0.5); if (h(21) < 0.5) put(K.crocus, x + 0.15 + h(22) * 0.7, z + 0.15 + h(23) * 0.7, t.h, 0.8 + h(24) * 0.4); } return; }
    if (s < 0.1 + Math.max(0, o.wood) * 0.1 && o.flat) put(any([K.juniper, K.rhodo, K.juniper, K.rhodo, K.fern, K.bush], 14), sx, sz, t.h, 0.75 + h(15) * 0.5, tint); else if (s < 0.145) put(K.scree, sx, sz, t.h, 0.7 + h(15) * 0.6); else if (s < 0.22) put(K.cushion, sx, sz, t.h, 0.8 + h(15) * 0.5);
    if (o.bloom > 0.02 && h(16) < smooth(0, 0.6, o.bloom) * 0.9) { const f = [K.gentian, K.heather, K.edelweiss, K.heather, K.poppy][clamp(Math.floor((noise(seed + 16, (X0 + x) * 0.05, (Z0 + z) * 0.05) + 0.7) * 3.6 + (h(17) - 0.5) * 1.5), 0, 4)]; put(f, x + 0.15 + h(18) * 0.7, z + 0.15 + h(19) * 0.7, t.h, 0.8 + h(20) * 0.45); if (h(21) < 0.55) put(f, x + 0.15 + h(22) * 0.7, z + 0.15 + h(23) * 0.7, t.h, 0.75 + h(24) * 0.4); }
    if (h(25) < 0.5) put(h(30) < 0.62 ? K.alpgrass : K.grass, x + 0.12 + h(33) * 0.76, z + 0.12 + h(36) * 0.76, t.h, 0.75 + h(39) * 0.6, 0.88 + h(42) * 0.24);
  }

  // what the player needs to know to walk on it
  const h = new Float32Array(C * C), shape = new Uint8Array(C * C), kind = new Uint8Array(C * C), firm = new Uint8Array(C * C), surf = new Uint8Array(C * C);
  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const t = tile(x, z), i = z * C + x; h[i] = t.h; shape[i] = t.shape; kind[i] = t.built ? BUILT : t.kind; surf[i] = t.surf; firm[i] = t.built || (town && !soft(t.surf)) || t.shape || t.keep || t.under !== NONE || t.kind || (t.spot && t.spot !== 3) ? 1 : t.dug ? 2 : 0; }
  return { cx, cz, pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col), idx: new Uint32Array(idx), wp: new Float32Array(wp), wd: new Float32Array(wd), wi: new Uint32Array(wi), ep: new Float32Array(ep), ec: new Float32Array(ec), ed: new Float32Array(ed), eo: new Float32Array(eo), ee: new Float32Array(ee), inst: new Float32Array(inst), h, shape, kind, firm, surf, spots };
}
export const buffers = (c) => [c.pos, c.nor, c.col, c.idx, c.wp, c.wd, c.wi, c.ep, c.ec, c.ed, c.eo, c.ee, c.inst, c.h, c.shape, c.kind, c.firm, c.surf].map((a) => a.buffer);
