// Molded plastic. A figure is described as soft shapes that melt into each other, and a smooth skin is wrapped around them.
// Sizes are in inches. A figure faces +x, y is up, z is its side.
import * as THREE from '../lib/three.module.min.js';
const { hypot, min, max, abs, sqrt, floor } = Math, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// The shapes. k is how softly a shape melts into the ones before it. cut() takes the shape away instead.
export const limb = (a, b, r, r2 = r, k = 0.8, flat = 1) => { // a rounded limb from a to b; flat < 1 squashes it from the sides
  const [ax, ay, az] = a, x = b[0] - ax, y = b[1] - ay, z = (b[2] - az) / flat, l = x * x + y * y + z * z || 1, R = max(r, r2);
  return { k, lo: a.map((v, i) => min(v, b[i]) - R), hi: a.map((v, i) => max(v, b[i]) + R), d(px, py, pz) { px -= ax; py -= ay; pz = (pz - az) / flat; const t = clamp((px * x + py * y + pz * z) / l); return (hypot(px - x * t, py - y * t, pz - z * t) - r - (r2 - r) * t) * flat; } };
};
export const egg = (c, r, k = 0.8) => ({ k, lo: c.map((v, i) => v - r[i]), hi: c.map((v, i) => v + r[i]), d(x, y, z) {
  x -= c[0]; y -= c[1]; z -= c[2]; const a = hypot(x / r[0], y / r[1], z / r[2]), b = hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return b < 1e-6 ? -min(...r) : a * (a - 1) / b; } });
export const block = (c, h, r = 0.5, k = 0.3) => ({ k, lo: c.map((v, i) => v - h[i]), hi: c.map((v, i) => v + h[i]), d(x, y, z) {
  x = abs(x - c[0]) - h[0] + r; y = abs(y - c[1]) - h[1] + r; z = abs(z - c[2]) - h[2] + r; return hypot(max(x, 0), max(y, 0), max(z, 0)) + min(max(x, y, z), 0) - r; } });
export const disc = (c, axis, R, half, r = 0.4, k = 0.3) => { const u = (axis + 1) % 3, v = (axis + 2) % 3, h = [R, R, R]; h[axis] = half; // a round slab
  return { k, lo: c.map((q, i) => q - h[i]), hi: c.map((q, i) => q + h[i]), d(x, y, z) { const p = [x, y, z], a = hypot(p[u] - c[u], p[v] - c[v]) - R + r, b = abs(p[axis] - c[axis]) - half + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; } }; };
export const cut = (s, k = 0.15) => ({ ...s, k, neg: true });

// A soccer ball: 12 five-sided and 20 six-sided patches with a groove between them.
const PHI = (1 + sqrt(5)) / 2, patches = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) for (let i = 0; i < 3; i++) { const v = [0, a, b * PHI], w = [0, b * PHI, a / PHI], n = hypot(1, PHI), m = hypot(1 / PHI, PHI); patches.push([v[i], v[(i + 1) % 3], v[(i + 2) % 3]].map((q) => q / n / 2.327), [w[i], w[(i + 1) % 3], w[(i + 2) % 3]].map((q) => q / m / 2.267)); }
for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) patches.push([a, b, c].map((q) => q / sqrt(3) / 2.267));
export const ball = (c, r) => ({ k: 0, lo: c.map((v) => v - r), hi: c.map((v) => v + r), d(x, y, z) {
  x -= c[0]; y -= c[1]; z -= c[2]; const l = hypot(x, y, z) || 1; let a = -9, b = -9; if (abs(l - r) < 1) for (const p of patches) { const q = (p[0] * x + p[1] * y + p[2] * z) / l; if (q > a) { b = a; a = q; } else if (q > b) b = q; }
  return l - r + 0.24 * max(0, 1 - (a - b) / 0.022); } });

// Wraps the skin (the "surface nets" method). res is the size of its smallest detail.
export function mold(shapes, res = 0.42) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of shapes) if (!s.neg) for (let i = 0; i < 3; i++) { lo[i] = min(lo[i], s.lo[i] - res * 2); hi[i] = max(hi[i], s.hi[i] + res * 2); }
  const field = (x, y, z) => { let d = 1e9; for (const s of shapes) { const e = s.d(x, y, z), k = s.k; if (s.neg) { const h = k ? max(k - abs(d + e), 0) / k : 0; d = max(d, -e) + h * h * k / 4; } else { const h = k ? max(k - abs(d - e), 0) / k : 0; d = min(d, e) - h * h * k / 4; } } return d; };
  const [nx, ny, nz] = lo.map((v, i) => Math.ceil((hi[i] - v) / res) + 1), F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) F[at(x, y, z)] = field(lo[0] + x * res, lo[1] + y * res, lo[2] + z * res);
  const pos = [], nor = [], idx = [], e = 0.05, E = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) E.push([i, i | b]);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const v = []; let m = 0; for (let i = 0; i < 8; i++) { v[i] = F[at(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2))]; if (v[i] < 0) m |= 1 << i; } if (!m || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]), g = (s) => (a >> s & 1) + ((b >> s & 1) - (a >> s & 1)) * t; X += g(0); Y += g(1); Z += g(2); n++; }
    let p = [lo[0] + (x + X / n) * res, lo[1] + (y + Y / n) * res, lo[2] + (z + Z / n) * res], N;
    for (let i = 0; i < 2; i++) { const d = field(...p); N = [0, 1, 2].map((a) => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return field(...q) - field(...r); }); const l = hypot(...N) || 1; N = N.map((q) => q / l); if (!i) { const s = max(-res / 2, min(res / 2, d)); p = p.map((q, a) => q - N[a] * s); } }
    id[at(x, y, z)] = pos.length / 3; pos.push(...p); nor.push(...N);
  }
  const S = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const o = at(x, y, z), a = F[o] < 0;
    for (let i = 0; i < 3; i++) if (a !== F[o + S[i]] < 0) { const u = S[(i + 1) % 3], v = S[(i + 2) % 3], q = [id[o], id[o - u], id[o - u - v], id[o - v]]; if (!a) q.reverse(); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

// Joins pieces into one.
export function join(list) {
  const P = [], N = []; for (let g of list) { if (g.index) g = g.toNonIndexed(); P.push(g.attributes.position.array); N.push(g.attributes.normal.array); }
  const sum = (A) => { const o = new Float32Array(A.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of A) { o.set(a, i); i += a.length; } return o; };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sum(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(sum(N), 3)); return g;
}
// A flat panel with rounded edges, its middle at 0, facing +z. pts is its outline; hole is an optional slot [x, y, half width, half height].
export function panel(pts, thick, round = 1, hole = null, bevel = 0.3) {
  const n = pts.length, s = new THREE.Shape();
  pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], go = (q) => { const l = hypot(q[0] - p[0], q[1] - p[1]), t = min(round / l, 0.5); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }, A = go(a), B = go(b); if (i) s.lineTo(...A); else s.moveTo(...A); s.quadraticCurveTo(...p, ...B); }); s.closePath();
  if (hole) { const [x, y, w, h] = hole, o = new THREE.Path(); o.moveTo(x - w + h, y - h); o.lineTo(x + w - h, y - h); o.absarc(x + w - h, y, h, -Math.PI / 2, Math.PI / 2); o.lineTo(x - w + h, y + h); o.absarc(x - w + h, y, h, Math.PI / 2, Math.PI * 1.5); s.holes.push(o); }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick - bevel * 2, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, bevel - thick / 2); return g;
}
export const box = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];

// Raised lettering, drawn with our own rounded strokes.
const arc = (x, y, rx, ry, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
const bowl = (y, r) => [[0, y + r], ...arc(0.27, y, 0.27, r, 90, -90), [0, y - r]];
const LET = {
  S: [0.56, [...arc(0.28, 0.745, 0.28, 0.255, 25, 270), ...arc(0.28, 0.245, 0.28, 0.245, 90, -155)]], L: [0.48, [[0, 1], [0, 0], [0.48, 0]]], O: [0.66, arc(0.33, 0.5, 0.33, 0.5, 0, 360, 18)], W: [0.92, [[0, 1], [0.23, 0], [0.46, 0.8], [0.69, 0], [0.92, 1]]],
  '!': [0.04, [[0.02, 1], [0.02, 0.36]], [[0.02, 0], [0.02, 0.01]]], C: [0.58, arc(0.33, 0.5, 0.33, 0.5, 48, 312, 14)], H: [0.56, [[0, 0], [0, 1]], [[0.56, 0], [0.56, 1]], [[0, 0.5], [0.56, 0.5]]], I: [0.02, [[0.01, 0], [0.01, 1]]],
  D: [0.58, [[0, 0], [0, 1], ...arc(0.18, 0.5, 0.4, 0.5, 90, -90, 12), [0, 0]]], R: [0.54, [[0, 0], [0, 1]], bowl(0.74, 0.26), [[0.25, 0.48], [0.54, 0]]], E: [0.46, [[0.46, 1], [0, 1], [0, 0], [0.46, 0]], [[0, 0.5], [0.4, 0.5]]], N: [0.58, [[0, 0], [0, 1], [0.58, 0], [0.58, 1]]],
  A: [0.66, [[0, 0], [0.33, 1], [0.66, 0]], [[0.12, 0.34], [0.54, 0.34]]], T: [0.56, [[0, 1], [0.56, 1]], [[0.28, 1], [0.28, 0]]], P: [0.54, [[0, 0], [0, 1]], bowl(0.72, 0.28)], Y: [0.6, [[0, 1], [0.3, 0.48], [0.6, 1]], [[0.3, 0.48], [0.3, 0]]], K: [0.54, [[0, 0], [0, 1]], [[0.52, 1], [0, 0.42]], [[0.18, 0.6], [0.54, 0]]], ' ': [0.26],
};
function stroke([x, y], [X, Y], r, deep) {
  const a = Math.atan2(Y - y, X - x), s = new THREE.Shape(); s.absarc(X, Y, r, a - Math.PI / 2, a + Math.PI / 2); s.absarc(x, y, r, a + Math.PI / 2, a + Math.PI * 1.5); s.closePath(); const b = min(0.12, r * 0.4);
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 });
}
// The words, in the middle of 0, standing out toward +z. high is the height of a letter.
export function words(str, high, { deep = 0.35, fat = 0.1, wide = 1 } = {}) {
  const gap = 0.3, out = []; let w = -gap; for (const c of str) w += LET[c][0] + gap; let x = -w / 2;
  for (const c of str) { const [cw, ...lines] = LET[c]; for (const l of lines) for (let i = 1; i < l.length; i++) { const p = ([a, b]) => [(x + a) * high * wide, (b - 0.5) * high]; out.push(stroke(p(l[i - 1]), p(l[i]), fat * high, deep)); } x += cw + gap; }
  return join(out);
}
export const lines = (list, r, deep = 0.35) => join(list.flatMap((l) => l.slice(1).map((p, i) => stroke(l[i], p, r, deep)))); // a picture in the same strokes
// Puts a piece in place: turned to face a way ('front', 'back', 'left' = +z, 'right' = -z), leaned, then moved.
export function put(g, face, at, { lean = 0, roll = 0 } = {}) {
  if (roll) g.rotateZ(roll); if (lean) g.rotateX(lean); g.rotateY({ front: Math.PI / 2, back: -Math.PI / 2, left: 0, right: Math.PI }[face]); return g.translate(...at);
}
