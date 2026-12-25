// The ten places: sky, landmarks in layers at different distances, platform materials and weather.
// Landmarks are drawn in playfield units: x 0 is the middle, y 0 the ground. The renderer pushes each layer back
// and scales it up to match, so a small sideways move of the camera slides near and far layers by different amounts.
import * as THREE from '../lib/three.module.min.js';
import { S, B, BX, C, K, T, G, lathe, merge, litMaterial } from './kit.js';
import { rng, FH, PLAT } from './levels.js';

const PI = Math.PI;
const onion = lathe([[0, 1.75], [0.05, 1.45], [0.1, 1.3], [0.16, 1.18], [0.32, 1.04], [0.48, 0.92], [0.62, 0.78], [0.72, 0.62], [0.75, 0.5], [0.74, 0.4], [0.69, 0.27], [0.6, 0.14], [0.42, 0]], 48);
const swirl = (a, b, n = 8) => (x, y, z) => (Math.floor(((Math.atan2(x, z) + PI) / (PI * 2)) * n + y * 1.6) % 2 ? a : b);
const swirlGeo = onion.toNonIndexed();
const dome = (x, y, s, a, b) => [G(swirlGeo, a, [x, y, 0], s, { stripe: swirl(a, b) }), S(0xffe08a, [x, y + 1.78 * s, 0], 0.07 * s + 0.03, { g: 0.6 }), BX(0xffe08a, [x, y + 2.05 * s, 0], [0.05, 0.5 * s, 0.05], { g: 0.5 }), BX(0xffe08a, [x, y + 2.1 * s, 0], [0.24 * s, 0.05, 0.05], { g: 0.5 })];
const pyr = (c, x, h, w, z = 0) => K(c, [x, h / 2, z], [w, h], { n: 4, r: [0, PI / 4 + 0.35, 0] });
const hills = (c, y, h, n, seed, sx = 3.4) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => S(c, [-20 + (i * 40) / (n - 1) + r(), y, r() * 2], [sx + r() * 2, h * (0.6 + r() * 0.8), 2], { n: 12 })); };
const windows = (x, y, w, h, z, r, col = [0xffd98a, 0xfff2c0, 0xffb860], fill = 0.45, dx = 0.3, dy = 0.42) => { const o = []; for (let a = -w / 2 + dx * 0.7; a < w / 2 - dx * 0.4; a += dx) for (let b = 0.3; b < h - 0.2; b += dy) if (r() < fill) o.push(BX(col[Math.floor(r() * col.length)], [x + a, y + b, z], [0.13, 0.2, 0.03], { g: 0.75 })); return o; };
const palm = (x, h, z = 0, lean = 0.25, s = 1) => [...Array.from({ length: 7 }, (_, i) => C(i % 2 ? 0x7a5632 : 0x8d683e, [x + lean * (i / 6) ** 2 * h * 0.5, (i + 0.5) * h / 7, z], [0.1 * s, 0.13 * s, h / 7 + 0.04], { r: [0, 0, -lean * i * 0.08], n: 8 })), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * PI * 2, X = x + lean * h * 0.5; return S(i % 2 ? 0x2f8f3e : 0x3faa4a, [X + Math.sin(a) * 0.7 * s, h - 0.14 * s, z + Math.cos(a) * 0.6 * s], [0.85 * s, 0.08, 0.2 * s], { r: [0, a - PI / 2, Math.sin(a) > 0 ? -0.4 : 0.4], n: 8 }); })];
const tree = (x, h, c, c2, seed, trunk = 0x5a3a2a, z = 0) => { const r = rng(seed); return [C(trunk, [x, h * 0.35, z], [0.1, 0.18, h * 0.7], { r: [0, 0, 0.06] }), C(trunk, [x + 0.35, h * 0.62, z], [0.05, 0.09, h * 0.35], { r: [0, 0, -0.7] }), ...Array.from({ length: 11 }, () => S(r() < 0.5 ? c : c2, [x + (r() - 0.5) * h * 0.85, h * (0.72 + r() * 0.3), z + (r() - 0.5) * 0.9], [h * 0.2, h * 0.13, h * 0.16], { n: 10 }))]; };

function moscow() {
  const r = rng(5), brick = 0xa83a30, white = 0xf2e8dc;
  const drum = (x, h, w, a, b, s) => [C(brick, [x, h / 2, 0], [w * 0.8, w, h], { n: 8 }), ...[0.25, 0.5, 0.75].map((q) => C(white, [x, h * q, 0], [w * 0.98, w * 1.02, 0.1], { n: 8 })), C(white, [x, h + 0.1, 0], [w * 0.62, w * 0.86, 0.3], { n: 12 }), ...windows(x, h * 0.3, w * 1.2, h * 0.6, w * 0.92, r, [0xffd070], 0.5, 0.34, 0.6), ...dome(x, h + 0.2, s, a, b)];
  const tower = (x, h, s = 1) => [BX(brick, [x, h * 0.32, 0], [1.3 * s, h * 0.64, 1.2 * s]), BX(white, [x, h * 0.64, 0], [1.45 * s, 0.14, 1.3 * s]), BX(brick, [x, h * 0.73, 0], [0.95 * s, h * 0.18, 0.9 * s]), C(0x101820, [x, h * 0.73, 0.46 * s], [0.34 * s, 0.34 * s, 0.05], { r: [PI / 2, 0, 0] }), T(0xffd860, [x, h * 0.73, 0.49 * s], [0.34 * s, 0.04], { g: 0.7 }), BX(0xffd860, [x, h * 0.74, 0.5 * s], [0.03, 0.26 * s, 0.03], { g: 0.7 }), K(0x2f7a5a, [x, h * 0.92, 0], [0.62 * s, h * 0.24], { n: 8 }), ...[0, 1, 2, 3, 4].map((i) => K(0xff2a3a, [x + Math.sin(i * 1.257) * 0.15, h * 1.07 + Math.cos(i * 1.257) * 0.15, 0], [0.08, 0.24], { n: 3, r: [0, 0, -i * 1.257], g: 1.6 }))];
  return {
    sky: ['#0a1238', '#28417f', '#7f7fc0', '#d8a0b8'], stars: 160, moon: [0.78, 0.2, 0.06, '#f4f0d8'], tint: 0x6070b0, sun: [0xcfe0ff, 2.0], hemi: [0x9fb8ff, 0x605070, 1.7], weather: 'snow', accent: 0xff4a5a, rim: 0x4a68c0, stone: ['brick', '#9c3a34', '#c8574a', '#e8d8d0'],
    layers: [
      { d: 60, mix: 0.62, list: [...Array.from({ length: 26 }, (_, i) => { const x = -20 + i * 1.6, h = 2 + r() * 2.6; return [BX(0x4a5088, [x, h / 2, 0], [1.4, h, 1]), r() < 0.3 ? dome(x, h, 0.45, 0xd0b050, 0xb09040) : null, windows(x, 0, 1.3, h, 0.52, r, undefined, 0.3)]; })] },
      { d: 34, mix: 0.3, list: [drum(0.4, 5.4, 0.85, 0xf0c030, 0xe07828, 0.95), drum(-1.6, 3.6, 0.75, 0x2f9a5a, 0xf0d040, 0.95), drum(2.4, 3.8, 0.75, 0x3a6ad0, 0xf4f4f4, 0.95), drum(-2.9, 2.5, 0.62, 0xd83a3a, 0x3aa060, 0.8), drum(3.7, 2.6, 0.62, 0xe8a030, 0x7a3ac0, 0.8), drum(-0.7, 2.2, 0.6, 0x3a8ad8, 0xe04a4a, 0.75), drum(1.5, 2.1, 0.6, 0x40a860, 0xe8e0d0, 0.75), BX(white, [0.4, 0.4, 0.4], [8, 0.8, 1.6]), tower(-9.5, 8.2), tower(9.8, 7.2, 0.9)] },
      { d: 16, mix: 0.12, list: [...Array.from({ length: 27 }, (_, i) => { const x = -19.5 + i * 1.5; return [BX(0x8e3028, [x, 0.75, 0], [1.5, 1.5, 0.5]), BX(0x8e3028, [x - 0.38, 1.75, 0], [0.42, 0.55, 0.5]), BX(0x8e3028, [x + 0.38, 1.75, 0], [0.42, 0.55, 0.5]), BX(0xf4f8ff, [x, 1.53, 0.05], [1.5, 0.08, 0.56])]; }), tower(-5.4, 4.6, 0.8), tower(6, 4.6, 0.8), tower(-14.5, 5, 0.9), tower(15, 5, 0.9)] },
    ],
  };
}
function egypt() {
  const s = 0xe0b060;
  return {
    sky: ['#3a2a6a', '#c0508a', '#ff9a50', '#ffe08a'], sunDisc: [0.3, 0.52, 0.09, '#fff0b0'], tint: 0xf0986a, sun: [0xffd8a0, 2.5], hemi: [0xffc890, 0x805040, 1.5], weather: 'dust', accent: 0xffc83a, rim: 0xb06030, stone: ['hiero', '#c89850', '#e6bf78', '#7a5020'],
    layers: [
      { d: 62, mix: 0.45, list: [hills(0xd89a58, -0.3, 1.2, 12, 4), pyr(0xe0a860, -2.6, 6.6, 4.8), pyr(0xeab870, 3.8, 5, 3.6, 1.5), pyr(0xd89a50, -11, 4.6, 3.6), pyr(0xd89a50, 12, 6, 4.4), K(0xfff0d0, [-2.6, 6.2, 0], [0.6, 0.84], { n: 4, r: [0, PI / 4 + 0.35, 0] })] },
      { d: 32, mix: 0.2, list: [hills(0xc88a48, -0.5, 0.9, 12, 9),
        // the Sphinx
        B(s, [2.2, 0.9, -0.2], [4.4, 1.5, 1.6], { b: 0.4 }), B(s, [0.2, 0.42, 0.7], [2.6, 0.6, 0.5], { b: 0.2 }), B(s, [0.2, 0.42, -0.5], [2.6, 0.6, 0.5], { b: 0.2 }), B(s, [0.6, 1.8, 0], [1.1, 1.8, 1.2], { b: 0.4 }), K(0xd8a840, [0.5, 2.6, -0.05], [1.3, 1.9], { n: 4, r: [0, PI / 4, 0] }), ...[2.2, 2.5, 2.8].map((y) => BX(0xf0c850, [0.5, y, 0], [1.9 - (y - 2.2) * 0.9, 0.12, 1.85 - (y - 2.2) * 0.9])), B(s, [0.35, 2.95, 0.42], [0.95, 1.15, 0.9], { b: 0.35 }), S(0x2a1a10, [0.12, 3.08, 0.87], [0.11, 0.06, 0.05]), S(0x2a1a10, [0.55, 3.08, 0.87], [0.11, 0.06, 0.05]), B(0x9a7038, [0.33, 2.72, 0.88], [0.3, 0.06, 0.05]), B(0xf0c850, [0.33, 2.25, 0.8], [0.18, 0.5, 0.18]),
        ...[-9, 10.5].flatMap((x) => [C(0xd0a058, [x, 2.8, 0], [0.28, 0.48, 5.6], { n: 4, r: [0, PI / 4, 0] }), K(0xffe08a, [x, 5.85, 0], [0.4, 0.5], { n: 4, r: [0, PI / 4, 0], g: 0.6 })])] },
      { d: 14, mix: 0.05, list: [hills(0xb87a3c, -0.75, 0.9, 12, 2), palm(-4.6, 3.4, 0, -0.25), palm(-3.9, 2.6, 0.4, 0.2, 0.8), palm(5, 3, 0, 0.2), palm(-13, 4, 0, 0.2), palm(12.5, 3.6, 0, -0.2), palm(14, 2.8, 0, 0.3)] },
    ],
  };
}
function eiffel() {
  const c = 0xb08050, o = [], W = (y) => 2.1 * Math.exp(-y * 0.33) + 0.08, bar = (a, b, w) => { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), d = Bv.clone().sub(A), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q); return BX(c, A.add(Bv).multiplyScalar(0.5).toArray(), [w, L, w], { r: [e.x, e.y, e.z] }); };
  for (let i = 0; i < 20; i++) {
    const y0 = i * 0.46, y1 = y0 + 0.46, a = W(y0), b = W(y1), t = 0.16 - i * 0.004;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      o.push(bar([sx * a, y0, sz * a], [sx * b, y1, sz * b], t));
      const inner = Math.max(0, 0.62 - i * 0.035);
      if (i < 9) { o.push(bar([sx * a * (1 - inner * 0.55), y0, sz * a], [sx * b * (1 - inner * 0.55), y1, sz * b], t * 0.7), bar([sx * a, y0, sz * a], [sx * b * (1 - inner * 0.55), y1, sz * b], t * 0.45), bar([sx * a * (1 - inner * 0.55), y0, sz * a], [sx * b, y1, sz * b], t * 0.45)); }
    }
    if (i >= 6) o.push(bar([-a, y0, a], [b, y1, b], 0.05), bar([a, y0, a], [-b, y1, b], 0.05));
    if (i % 2 === 0) o.push(S(0xfff0a0, [a, y0, a + 0.08], 0.05, { g: 2, n: 6 }), S(0xfff0a0, [-a, y0, a + 0.08], 0.05, { g: 2, n: 6 }));
  }
  for (const y of [1.85, 3.9]) o.push(BX(0xc89868, [0, y, 0], [W(y) * 2.3, 0.2, W(y) * 2.3]), ...Array.from({ length: 9 }, (_, i) => S(0xfff0a0, [(i / 4 - 1) * W(y) * 1.1, y + 0.12, W(y) * 1.16], 0.045, { g: 2, n: 6 })));
  o.push(T(c, [0, 0.35, 2], [1.35, 0.07], { arc: PI }), BX(c, [0, 9.3, 0], [0.42, 0.3, 0.42]), BX(c, [0, 10, 0], [0.06, 1.3, 0.06]), S(0xffffff, [0, 10.7, 0], 0.12, { g: 2.5 }));
  return o;
}
function paris() {
  const r = rng(8), wall = 0xd8c8b0, roof = 0x5a6884;
  const house = (x, h, w = 1.9) => [BX(wall, [x, h / 2, 0], [w, h, 1.2]), C(roof, [x, h + 0.3, 0], [w * 0.52, w * 0.74, 0.62], { n: 4, r: [0, PI / 4, 0] }), BX(0xb87050, [x + w * 0.25, h + 0.75, 0], [0.22, 0.5, 0.22]), ...windows(x, 0.1, w, h, 0.62, r, [0xffe0a0, 0xffd080], 0.55, 0.45, 0.7), ...[1, 2].map((i) => BX(0xf0e4d0, [x, (h * i) / 3, 0.62], [w, 0.05, 0.08]))];
  return {
    sky: ['#251a50', '#6a4a9a', '#f088a0', '#ffd0a0'], stars: 60, moon: [0.2, 0.16, 0.05, '#fff4d8'], tint: 0xb080b0, sun: [0xffd8c8, 2], hemi: [0xe0b8ff, 0x604868, 1.6], weather: 'motes', accent: 0xffc070, rim: 0x9060c0, stone: ['iron', '#4c5672', '#8892b4', '#d8b070'],
    layers: [
      { d: 60, mix: 0.6, list: Array.from({ length: 22 }, (_, i) => house(-20 + i * 1.95, 1.6 + r() * 1.6)) },
      { d: 34, mix: 0.16, list: [eiffel(), ...[-10, 11].flatMap((x) => [BX(0xe0d0b0, [x - 1.2, 1.7, 0], [1.1, 3.4, 1.2]), BX(0xe0d0b0, [x + 1.2, 1.7, 0], [1.1, 3.4, 1.2]), BX(0xe0d0b0, [x, 3.7, 0], [3.7, 1.2, 1.3]), BX(0xf0e4c8, [x, 4.4, 0], [3.9, 0.2, 1.45]), T(0xe0d0b0, [x, 2.5, 0.3], [0.72, 0.16], { arc: PI })])] },
      { d: 15, mix: 0.08, list: [...[-17, -14.6, -6.6, -4.4, 4.6, 6.8, 14.4, 17].map((x, i) => house(x, 1.7 + (i % 3) * 0.55, 2.1)), ...[-2.6, 2.6, -9, 9.4].flatMap((x) => [C(0x202838, [x, 0.8, 0.8], [0.04, 0.07, 1.6]), S(0xfff0b0, [x, 1.72, 0.8], 0.16, { g: 1.8 }), BX(0x202838, [x, 1.9, 0.8], [0.26, 0.05, 0.26])]), ...Array.from({ length: 30 }, (_, i) => S(0x3a6a4a, [-19 + i * 1.3, 0.12, 0.6], [0.8, 0.42, 0.4], { n: 8 }))] },
    ],
  };
}
function newyork() {
  const r = rng(11);
  const box = (x, h, w, c, z = 0) => [BX(c, [x, h / 2, z], [w, h, 1.2]), windows(x, 0, w, h, z + 0.62, r, undefined, 0.42), r() < 0.4 ? [C(0x6a4a3a, [x, h + 0.35, z], [0.26, 0.26, 0.4], { n: 10 }), K(0x4a3428, [x, h + 0.65, z], [0.3, 0.22], { n: 10 })] : BX(c, [x, h + 0.12, z], [w * 0.5, 0.24, 0.6])];
  const g = 0x74c4a4;
  return {
    sky: ['#070a24', '#1c2358', '#5a3a80', '#e06a60'], stars: 90, moon: [0.24, 0.17, 0.07, '#ffe8b8'], tint: 0x40407a, sun: [0xffd0b0, 1.7], hemi: [0x90a0ff, 0x503858, 1.6], weather: 'motes', accent: 0xffd23a, rim: 0x5058c0, stone: ['steel', '#3c4460', '#6a78a0', '#ffcf40'],
    layers: [
      { d: 62, mix: 0.55, list: Array.from({ length: 30 }, (_, i) => box(-21 + i * 1.45, 2.5 + r() * 4.5, 1.3, 0x2c3464)) },
      { d: 36, mix: 0.18, list: [
        // Empire State
        BX(0x8a90b0, [1.2, 2, 0], [3, 4, 1.4]), BX(0x9aa0c0, [1.2, 5, 0], [2.1, 4, 1.2]), BX(0xa8aecc, [1.2, 7.7, 0], [1.4, 2, 1]), C(0xc0c8e0, [1.2, 9.2, 0], [0.24, 0.45, 1.2]), BX(0xe0e8ff, [1.2, 10.5, 0], [0.07, 1.6, 0.07], { g: 0.6 }), S(0xff4040, [1.2, 11.3, 0], 0.1, { g: 2 }), windows(1.2, 0, 2.9, 4, 0.72, r, undefined, 0.6), windows(1.2, 3, 2, 4, 0.62, r, undefined, 0.6), windows(1.2, 6.7, 1.3, 2, 0.52, r, [0xff6060, 0xffffff, 0x60a0ff], 0.8),
        // Chrysler
        BX(0x7a86a8, [-3.4, 3, 0], [1.7, 6, 1.2]), windows(-3.4, 0, 1.6, 6, 0.62, r, undefined, 0.55), ...[0, 1, 2, 3].map((i) => S(0xd8e4f4, [-3.4, 6 + i * 0.5, 0], [0.8 - i * 0.18, 0.62, 0.6 - i * 0.12], { g: 0.25 })), K(0xe8f0ff, [-3.4, 8.7, 0], [0.16, 2], { g: 0.5 }),
        box(5, 5.6, 1.8, 0x505a88), box(-6.4, 4.4, 1.8, 0x485080), box(-10.5, 6.6, 2, 0x505a88), box(9, 7, 2, 0x485080), box(12.5, 5, 2, 0x505a88), box(-14, 5, 2, 0x485080), box(16, 6, 2, 0x485080)] },
      { d: 15, mix: 0.05, list: [
        // Statue of Liberty
        BX(0xb8a890, [-3.6, 0.5, 0], [1.5, 1, 1.2]), BX(0xc8b8a0, [-3.6, 1.35, 0], [0.95, 0.9, 0.85]), C(g, [-3.6, 2.7, 0], [0.26, 0.48, 1.9]), S(g, [-3.6, 3.65, 0], [0.33, 0.3, 0.26]), S(g, [-3.6, 4.12, 0], [0.19, 0.24, 0.2]), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => K(g, [-3.6 + Math.sin(i * 0.4) * 0.38, 4.28 + Math.cos(i * 0.4) * 0.26, 0], [0.04, 0.3], { n: 4, r: [0, 0, -i * 0.4] })), C(g, [-3.98, 4.3, 0], [0.09, 0.12, 1.1], { r: [0, 0, 0.2] }), C(0xd0b050, [-4.1, 4.95, 0], [0.14, 0.07, 0.2]), S(0xffb040, [-4.1, 5.18, 0], [0.13, 0.22, 0.13], { g: 2 }), BX(g, [-3.2, 3.2, 0.24], [0.3, 0.45, 0.1], { r: [0, 0, -0.2] }),
        // Brooklyn Bridge
        ...[3.4, 11.4].flatMap((x) => [BX(0x9a7a68, [x - 0.5, 1.8, 0], [0.36, 3.6, 0.6]), BX(0x9a7a68, [x + 0.5, 1.8, 0], [0.36, 3.6, 0.6]), BX(0x9a7a68, [x, 3.5, 0], [1.4, 0.5, 0.7])]), BX(0x6a5a58, [10, 1.2, 0], [22, 0.18, 0.7]), ...Array.from({ length: 33 }, (_, i) => { const q = i / 32, x = 3.4 + q * 8, y = 3.6 - Math.sin(q * PI) * 2; return [S(0xffe8a0, [x, y, 0.3], 0.05, { g: 1.6, n: 6 }), BX(0x8a8a98, [x, (y + 1.2) / 2, 0.25], [0.02, y - 1.2, 0.02])]; }), ...[-8, -12, -16].map((x, i) => box(x, 2.4 + i * 0.5, 2.6, 0x3a3f66))] },
    ],
  };
}
function rio() {
  const g = 0x2f8a4a, d = 0x216a3c;
  return {
    sky: ['#1a6ad8', '#4ab0f0', '#a8e4f8', '#fff0c0'], sunDisc: [0.72, 0.2, 0.06, '#fffbe0'], clouds: 7, tint: 0x9ad8f0, sun: [0xfff4d8, 2.8], hemi: [0xc0e8ff, 0x60805a, 1.7], weather: 'motes', accent: 0x4ae07a, rim: 0x3a90c0, stone: ['wave', '#efe6d2', '#ffffff', '#5d6b7c'],
    layers: [
      { d: 60, mix: 0.42, list: [hills(0x4a9a70, -0.2, 2.6, 11, 3, 3), S(0x6a8a70, [4.2, 0, 0], [1.5, 5.2, 1.4], { n: 18 }), S(0x5a8a68, [6.4, 0, 0], [1.6, 2.6, 1.4], { n: 16 }), S(0x5a8a68, [11.5, 0, 0], [1.8, 5, 1.4], { n: 16 }), BX(0x303848, [5.6, 3.9, 0.3], [2.6, 0.02, 0.02], { r: [0, 0, -0.6] })] },
      { d: 38, mix: 0.18, list: [
        // Corcovado and the Redeemer
        S(d, [-1.8, -0.5, 0], [3.4, 6, 2], { n: 18 }), S(g, [-3.8, -0.5, 0.4], [2.8, 3.8, 1.8], { n: 14 }), S(g, [0.6, -0.5, 0.4], [2.6, 3.4, 1.8], { n: 14 }),
        BX(0xd8d4c8, [-1.8, 5.6, 0], [0.9, 0.7, 0.7]), C(0xf8f4ea, [-1.8, 7.1, 0], [0.3, 0.42, 2.4], { g: 0.12 }), B(0xf8f4ea, [-1.8, 7.9, 0], [4.0, 0.36, 0.36], { b: 0.12, g: 0.12 }), ...[-1, 1].map((s) => B(0xf8f4ea, [-1.8 + s * 1.05, 7.62, 0], [1.1, 0.5, 0.26], { b: 0.1, g: 0.1 })), S(0xf8f4ea, [-1.8, 8.55, 0], [0.24, 0.32, 0.26], { g: 0.12 }),
        ...Array.from({ length: 46 }, (_, i) => { const r = rng(i + 50), x = r() < 0.5 ? 7 + r() * 9 : -16 + r() * 9; return BX([0xf07050, 0xf0c040, 0x50b0e0, 0xf090b0, 0x70d080, 0xf4f0e0][i % 6], [x, 0.3 + r() * 1.0, r()], [0.8, 0.66, 0.6]); }), hills(g, -1.4, 2, 10, 7)] },
      { d: 14, mix: 0.03, list: [BX(0x2aa0c8, [0, 0.35, -1.6], [44, 0.7, 0.3], { g: 0.1 }), BX(0xf4fcff, [0, 0.72, -1.4], [44, 0.06, 0.2], { g: 0.3 }), BX(0xf4dca0, [0, 0.12, 0], [44, 0.24, 2]), palm(-4.4, 4.2, 0, 0.18), palm(4.6, 3.6, 0, -0.18), palm(-10, 4, 0, 0.2), palm(10.4, 4.4, 0, -0.2), palm(15, 3.8, 0, 0.2), palm(-15, 4.2, 0, -0.1), ...[[-1.6, 0xf04a4a, 0xffffff], [1.8, 0xffd040, 0x3a90e0], [-7.4, 0x3ac070, 0xffffff], [7.4, 0xf070b0, 0xffffff]].flatMap(([x, a, b]) => [C(0xf0f0f0, [x, 0.6, 0.4], [0.03, 0.03, 1.2]), ...Array.from({ length: 8 }, (_, i) => S(i % 2 ? a : b, [x + Math.sin(i * 0.785) * 0.32, 1.2, 0.4 + Math.cos(i * 0.785) * 0.32], [0.3, 0.1, 0.3], { n: 8 }))])] },
    ],
  };
}
function antarctica() {
  const r = rng(6), i1 = 0xc8e8fa, i2 = 0x8cc4ea, w = 0xffffff;
  const peak = (x, h, wd, z = 0) => [K(i2, [x, h / 2, z], [wd, h], { n: 6, r: [0, x, 0] }), K(w, [x, h * 0.82, z], [wd * 0.37, h * 0.37], { n: 6, r: [0, x, 0], g: 0.1 })];
  const berg = (x, h, s) => [K(i1, [x, h / 2, 0], [s, h], { n: 5, r: [0, x * 2, 0.12], g: 0.12 }), K(i2, [x + s * 0.7, h * 0.3, 0.2], [s * 0.7, h * 0.6], { n: 5, r: [0, x, -0.15], g: 0.12 })];
  const penguin = (x, s = 1) => [S(0x1c2434, [x, 0.42 * s, 0], [0.24 * s, 0.36 * s, 0.22 * s]), S(w, [x, 0.38 * s, 0.08 * s], [0.18 * s, 0.29 * s, 0.17 * s]), S(0x1c2434, [x, 0.84 * s, 0], [0.17 * s, 0.17 * s, 0.17 * s]), K(0xff9a2a, [x, 0.82 * s, 0.22 * s], [0.05 * s, 0.16 * s], { r: [PI / 2, 0, 0] }), S(w, [x - 0.07 * s, 0.88 * s, 0.13 * s], 0.05 * s), S(w, [x + 0.07 * s, 0.88 * s, 0.13 * s], 0.05 * s), S(0xff9a2a, [x, 0.05, 0.1], [0.2 * s, 0.05, 0.14 * s])];
  return {
    sky: ['#04122e', '#0e3a5e', '#3a8aa8', '#bfe8f0'], stars: 140, aurora: true, tint: 0x6ab0d0, sun: [0xe0f4ff, 2.1], hemi: [0xb8e4ff, 0x506a90, 1.8], weather: 'snow', accent: 0x6ae8ff, rim: 0x3a90d0, stone: ['ice', '#7cc0e6', '#e4f6ff', '#3f86b8'],
    layers: [
      { d: 60, mix: 0.4, list: [-17, -12.5, -8.5, -4.2, 0.4, 4.6, 9, 13, 17.5].map((x, i) => peak(x, 4.4 + r() * 3.6 + (i === 4 ? 2 : 0), 2.9 + r())) },
      { d: 34, mix: 0.18, list: [hills(0xe8f6ff, -0.7, 1.1, 12, 4), berg(-4, 3.6, 1.5), berg(5.6, 3, 1.4), berg(-10, 4.4, 1.9), berg(12.5, 4.6, 2),
        // the research station
        B(0xe04a3a, [1.2, 1.5, 0], [3.4, 1.1, 1.3], { b: 0.4 }), ...[-0.9, -0.3, 0.3, 0.9].map((x) => B(0xffe8a0, [1.2 + x, 1.6, 0.66], [0.36, 0.3, 0.05], { g: 1 })), ...[-1.2, 1.2].map((x) => C(0x606a80, [1.2 + x, 0.5, 0], [0.07, 0.07, 1])), S(0xf4f8ff, [2, 2.4, 0], 0.5), C(0x606a80, [0.1, 2.7, 0], [0.03, 0.03, 1.4]), S(0xff3030, [0.1, 3.45, 0], 0.08, { g: 2 })] },
      { d: 13, mix: 0.02, list: [hills(0xf4fbff, -0.8, 0.7, 14, 8),
        // the South Pole marker and its flags
        ...Array.from({ length: 7 }, (_, i) => C(i % 2 ? 0xffffff : 0xe03040, [-2.4, 0.14 + i * 0.27, 0], [0.1, 0.1, 0.27])), S(0xd0e0f0, [-2.4, 2.15, 0], 0.27, { g: 0.4 }), ...[0x3a6ae0, 0x3ab060, 0xf0c030, 0xe05050].flatMap((c, i) => { const x = -4.6 + i * 1.4 + (i > 1 ? 0.8 : 0); return [C(0xd0d8e4, [x, 0.9, -0.5], [0.025, 0.025, 1.8]), BX(c, [x + 0.28, 1.6, -0.5], [0.54, 0.34, 0.03])]; }), penguin(3, 1), penguin(3.7, 0.8), penguin(4.6, 1.1), penguin(-8, 1), penguin(-8.8, 0.8), penguin(9, 1.1), penguin(10.2, 0.9), penguin(13, 1)] },
    ],
  };
}
function australia() {
  const o = 0xc85a2a, sail = (x, h, w, lean, y = 1) => G(new THREE.SphereGeometry(1, 14, 10, 0, PI), 0xfaf6ea, [x, y, 0], [w, h, 1.1], { r: [0, lean, 0], g: 0.12 });
  return {
    sky: ['#2a5aa8', '#6aa8d8', '#ffc890', '#ff8a4a'], sunDisc: [0.22, 0.5, 0.075, '#fff0c0'], clouds: 4, tint: 0xf0a878, sun: [0xffe4b8, 2.5], hemi: [0xffd8b0, 0x804a30, 1.6], weather: 'dust', accent: 0xff9a3a, rim: 0xc07040, stone: ['dirt', '#b04e24', '#e0813e', '#6e2a12'],
    layers: [
      { d: 60, mix: 0.36, list: [ // Uluru
        S(o, [2, 0, 0], [6, 4.6, 2], { n: 20 }), S(o, [-2.4, 0, 0.3], [3.4, 3.5, 2], { n: 18 }), S(o, [6, 0, 0.3], [3.4, 3.3, 2], { n: 18 }), ...Array.from({ length: 14 }, (_, i) => S(0x9a3e1c, [-3.4 + i * 0.85, 1.4, 1.7], [0.1, 1.7 - Math.abs(i - 6.5) * 0.12, 0.3], { n: 8 })), hills(0xb86a38, -0.3, 1, 12, 5), S(o, [-14, 0, 0], [3.6, 2.6, 2]), S(o, [15, 0, 0], [3.2, 2.2, 2])] },
      { d: 33, mix: 0.12, list: [
        // Harbour Bridge
        ...Array.from({ length: 25 }, (_, i) => { const q = i / 24, x = -8.6 + q * 9.6, y = 1.7 + Math.sin(q * PI) * 3.4, y2 = 1.5 + Math.sin(q * PI) * 2.6; return [BX(0x6a7484, [x, y, -1.4], [0.48, 0.16, 0.3], { r: [0, 0, Math.cos(q * PI) * 0.95] }), BX(0x6a7484, [x, y2, -1.4], [0.46, 0.12, 0.3], { r: [0, 0, Math.cos(q * PI) * 0.8] }), BX(0x6a7484, [x, (y + y2) / 2, -1.4], [0.06, y - y2, 0.2]), BX(0x6a7484, [x, (y2 + 1.2) / 2, -1.4], [0.04, Math.max(0.1, y2 - 1.2), 0.1])]; }), BX(0x545e70, [-3.8, 1.2, -1.4], [13, 0.2, 0.6]), ...[-8.9, 1.3].map((x) => BX(0xd8c0a0, [x, 1.5, -1.4], [0.8, 3, 0.8])),
        // Opera House
        BX(0xc09a78, [2.4, 0.5, 0], [6.4, 1, 2]), ...[[0.5, 1.7, 0.9], [1.5, 2.6, 1.15], [2.8, 3.3, 1.3], [4.3, 2.3, 1.05]].flatMap(([x, h, w], i) => [K(0xfaf6ea, [x, 1 + h / 2, 0], [w * 0.75, h], { n: 3, r: [0, 0.5, -0.32], g: 0.14 }), K(0xe6dccc, [x - 0.35, 1 + h * 0.4, 0.3], [w * 0.6, h * 0.8], { n: 3, r: [0, 0.2, -0.45], g: 0.1 })]),
        BX(0x3a88b0, [0, 0.12, 0.8], [44, 0.3, 1], { g: 0.1 })] },
      { d: 14, mix: 0.02, list: [hills(0xa04a22, -0.8, 0.8, 14, 6), tree(-4.6, 4, 0x6a9a4a, 0x86b05a, 3, 0xd8c8b0), tree(5, 3.2, 0x7aa050, 0x5a8a40, 7, 0xd8c8b0), tree(-12, 4.4, 0x6a9a4a, 0x86b05a, 9, 0xd8c8b0), tree(12.5, 4.2, 0x7aa050, 0x5a8a40, 12, 0xd8c8b0),
        // a road sign for the wildlife
        C(0x9aa0a8, [2.4, 0.7, 0], [0.04, 0.04, 1.4]), B(0xffc81a, [2.4, 1.6, 0], [0.75, 0.75, 0.06], { r: [0, 0, PI / 4], b: 0.03 }), S(0x181818, [2.38, 1.55, 0.05], [0.1, 0.17, 0.03]), S(0x181818, [2.5, 1.76, 0.05], [0.07, 0.06, 0.03]), BX(0x181818, [2.24, 1.42, 0.05], [0.24, 0.05, 0.03], { r: [0, 0, 0.5] })] },
    ],
  };
}
function japan() {
  const red = 0xd8382c, p1 = 0xffb0cc, p2 = 0xff8ab4;
  const torii = (x, s) => [C(red, [x - 0.8 * s, 1.1 * s, 0], [0.1 * s, 0.13 * s, 2.2 * s]), C(red, [x + 0.8 * s, 1.1 * s, 0], [0.1 * s, 0.13 * s, 2.2 * s]), BX(red, [x, 1.72 * s, 0], [2 * s, 0.14 * s, 0.16 * s]), B(red, [x, 2.22 * s, 0], [2.6 * s, 0.2 * s, 0.28 * s], { b: 0.04 }), B(0x20242c, [x, 2.38 * s, 0], [2.8 * s, 0.12 * s, 0.36 * s], { b: 0.04 }), BX(0xf0d060, [x, 1.97 * s, 0], [0.26 * s, 0.36 * s, 0.1 * s])];
  const pagoda = (x, s, n = 5) => [BX(0xc8b8a0, [x, 0.15, 0], [2.6 * s, 0.3, 1.8 * s]), ...Array.from({ length: n }, (_, i) => { const y = 0.3 + i * 1.12 * s, w = (1.9 - i * 0.22) * s; return [BX(0xf4ecd8, [x, y + 0.36 * s, 0], [w, 0.74 * s, w * 0.8]), ...[-0.5, 0, 0.5].map((q) => BX(red, [x + q * w * 0.92, y + 0.36 * s, w * 0.41], [0.09, 0.74 * s, 0.05])), BX(0xffd880, [x + w * 0.24, y + 0.36 * s, w * 0.4], [w * 0.22, 0.34 * s, 0.03], { g: 0.9 }), BX(0xffd880, [x - w * 0.24, y + 0.36 * s, w * 0.4], [w * 0.22, 0.34 * s, 0.03], { g: 0.9 }), C(0x34506a, [x, y + 0.88 * s, 0], [w * 0.46, w * 1.02, 0.34 * s], { n: 4, r: [0, PI / 4, 0] }), BX(red, [x, y + 0.7 * s, 0], [w * 1.36, 0.06, w * 1.36])]; }), C(0xf0c850, [x, 0.3 + n * 1.12 * s + 0.6 * s, 0], [0.03, 0.06, 1.3 * s], { g: 0.4 })];
  return {
    sky: ['#4a5ac0', '#a08ae0', '#ffb0c8', '#ffe4c8'], sunDisc: [0.7, 0.3, 0.1, '#ff6a5a'], clouds: 4, tint: 0xe0a8d8, sun: [0xffe8e8, 2.4], hemi: [0xffd0f0, 0x705a80, 1.7], weather: 'petals', accent: 0xff7ab0, rim: 0xb070c0, stone: ['wood', '#8a4a30', '#c07a4a', '#e8d0a0'],
    layers: [
      { d: 62, mix: 0.42, list: [C(0x5a70b0, [1, 3.1, 0], [1.1, 6.6, 6.2], { n: 28 }), C(0xffffff, [1, 5.35, 0], [1.13, 2.7, 1.8], { n: 28, g: 0.12 }), ...Array.from({ length: 12 }, (_, i) => K(0xffffff, [1 + Math.sin(i * 0.52 - 1.4) * 2.75, 4.15, Math.cos(i * 0.52 - 1.4) * 2.75], [0.52, 1.3], { r: [PI, 0, 0], n: 5, g: 0.12 })), hills(0x7a88c0, -0.3, 1.5, 12, 3)] },
      { d: 34, mix: 0.14, list: [hills(0x6a9a6a, -0.8, 1.1, 12, 4), pagoda(-3, 1), pagoda(11.5, 1.15, 5), pagoda(-13.5, 0.9, 3), tree(3.4, 3.4, p1, p2, 4), tree(7, 3.8, p2, p1, 8), tree(-8.6, 3.6, p1, p2, 11)] },
      { d: 14, mix: 0.02, list: [torii(2.8, 1.25), torii(-9.4, 1.4), torii(12.4, 1.3), tree(-5, 4.4, p1, p2, 21), tree(5.8, 3.4, p2, p1, 24), tree(-14, 4.2, p1, p2, 27), tree(16, 4.4, p2, p1, 30), ...[-1.2, 0.6, -7, 8.6].flatMap((x) => [C(0x9a9aa4, [x, 0.4, 0.4], [0.09, 0.13, 0.8]), BX(0xffe0a0, [x, 0.92, 0.4], [0.3, 0.28, 0.3], { g: 1.2 }), C(0x9a9aa4, [x, 1.16, 0.4], [0.05, 0.34, 0.2], { n: 4, r: [0, PI / 4, 0] })]), hills(0x5a8a58, -0.8, 0.7, 14, 6)] },
    ],
  };
}
function space() {
  const r = rng(15), m = 0xc8d0e0;
  const rock = (x, y, s) => [S(0x7a7088, [x, y, 0], [s, s * 0.8, s * 0.9], { n: 7 }), S(0x655c74, [x + s * 0.4, y + s * 0.3, s * 0.4], s * 0.5, { n: 6 })];
  return {
    sky: ['#05031a', '#1a0a40', '#40125a', '#101a50'], stars: 420, nebula: true, tint: 0x30205a, sun: [0xfff4e0, 2.4], hemi: [0x9080ff, 0x302050, 1.5], weather: 'stars', accent: 0x40ffd0, rim: 0x6040d0, stone: ['panel', '#39425e', '#6d7ca8', '#40e8d0'],
    layers: [
      { d: 70, mix: 0.1, list: [ // a ringed planet, a red one and a small blue one
        S(0xe8b070, [2.6, 7.6, 0], 2.3, { n: 28, stripe: (x, y) => [0xe8b070, 0xd09050, 0xf0cc90, 0xc88048][Math.floor((y + 1) * 5.5) % 4] }), ...[0, 1, 2].map((i) => T([0xd8c090, 0xa88a60, 0xe8d8b0][i], [2.6, 7.6, 0], [3.1 + i * 0.36, 0.13], { r: [1.25, 0.25, 0], n: 60 })), S(0xd05038, [-3.8, 3.4, 0], 1.0, { n: 20 }), S(0xa83a28, [-3.6, 3.7, 0.5], 0.62, { n: 14 }), S(0x4a90e8, [-10.5, 8.4, 0], 1.6, { n: 20 }), S(0xc070e0, [12.5, 3.4, 0], 1.3, { n: 20 })] },
      { d: 36, mix: 0.04, list: [ // the space station
        C(m, [-1.4, 5.3, 0], [0.42, 0.42, 4.2], { r: [0, 0, PI / 2] }), C(0xf0f4fa, [-1.4, 5.3, 0], [0.62, 0.62, 1.2]), S(m, [0.9, 5.3, 0], 0.55), S(m, [-3.7, 5.3, 0], 0.5), BX(0x8a94a8, [-1.4, 6.4, 0], [6.4, 0.14, 0.14]), ...[-4.1, -3, 0.2, 1.3].flatMap((x) => [BX(0x2a4ac0, [x, 7.7, 0], [0.86, 2.2, 0.05], { g: 0.25 }), BX(0x2a4ac0, [x, 3.5, 0], [0.86, 1.5, 0.05], { g: 0.25 }), ...[0, 1, 2, 3].map((i) => BX(0xd8b050, [x, 6.8 + i * 0.56, 0.04], [0.86, 0.03, 0.03]))]), ...Array.from({ length: 9 }, (_, i) => S(0xffe8a0, [-3.2 + i * 0.44, 5.36, 0.42], 0.06, { g: 2, n: 6 })), ...[[10, 6], [-11, 4]].flatMap(([x, y]) => [B(0xd0a040, [x, y, 0], [0.8, 0.9, 0.7]), BX(0x2a4ac0, [x - 1.5, y, 0], [1.8, 0.7, 0.05], { g: 0.25 }), BX(0x2a4ac0, [x + 1.5, y, 0], [1.8, 0.7, 0.05], { g: 0.25 }), S(0xf0f4fa, [x, y + 0.7, 0.2], [0.44, 0.2, 0.44])])] },
      { d: 14, mix: 0, list: Array.from({ length: 22 }, () => rock(-19 + r() * 38, 0.2 + r() * 2.4 + (r() < 0.25 ? 7 : 0), 0.18 + r() * 0.5)) },
    ],
  };
}
function moon() {
  const g = 0xb8bac4, d = 0x8a8c98;
  const crater = (x, s, z = 0) => [T(g, [x, 0.12, z], [s, s * 0.24], { r: [PI / 2, 0, 0] }), C(0x6a6c78, [x, 0.12, z], [s, s, 0.1])];
  return {
    sky: ['#01010a', '#05061a', '#0a0e2a', '#141a3a'], stars: 520, tint: 0x30344c, sun: [0xffffff, 3], hemi: [0x8090c0, 0x404050, 1.3], weather: 'none', accent: 0x8ab8ff, rim: 0x5070c0, stone: ['rock', '#7c7f8e', '#b4b7c6', '#4a4c5a'],
    layers: [
      { d: 90, mix: 0, list: [ // Earth
        S(0x2a6ad8, [2.2, 8, 0], 2.4, { n: 32, g: 0.25 }), ...[[1.2, 8.8, 0.9, 0.7], [1.7, 7.4, 0.55, 0.9], [3.2, 8.7, 0.7, 0.55], [3.3, 7.5, 0.45, 0.6], [2.3, 9.6, 0.7, 0.3]].map(([x, y, a, b]) => { const dx = x - 2.2, dy = y - 8, z = Math.sqrt(Math.max(0, 5.3 - dx * dx - dy * dy)); return S(0x3aa858, [x, y, z * 0.93], [a, b, 0.3], { r: [-dy * 0.35, dx * 0.4, 0.3], g: 0.2 }); }), ...[[0.9, 7.9, 1], [2.9, 8.2, 0.9], [2, 6.6, 1.1], [2.6, 9.2, 0.8]].map(([x, y, a]) => { const dx = x - 2.2, dy = y - 8, z = Math.sqrt(Math.max(0, 5.5 - dx * dx - dy * dy)); return S(0xffffff, [x, y, z * 0.97], [a, 0.13, 0.25], { r: [-dy * 0.35, dx * 0.4, -0.2], g: 0.35 }); })] },
      { d: 50, mix: 0.3, list: [hills(d, -0.6, 2.3, 13, 3), hills(g, -0.8, 1.6, 13, 8), ...[-7.5, 8.5].flatMap((x) => [S(0x9ac8f0, [x, 0.8, 1], [1.5, 1.3, 1.2], { g: 0.35 }), T(0xf0f4ff, [x, 0.85, 2.2], [0.5, 0.08], {}), C(0xf0f4ff, [x + 2, 1.2, 1], [0.08, 0.08, 2.4]), S(0xff4050, [x + 2, 2.5, 1], 0.12, { g: 2 })])] },
      { d: 16, mix: 0.05, list: [hills(g, -0.85, 0.7, 14, 5), crater(1.4, 0.8), crater(-6.4, 1), crater(8, 1.1), crater(14, 0.8),
        // the lander and its flag
        C(0xe0b040, [-3, 1.2, 0], [0.95, 1.05, 0.75], { n: 8, g: 0.12 }), B(0xe8ecf4, [-3, 2.05, 0], [1.3, 1.0, 1.1], { b: 0.24 }), B(0x202838, [-3.3, 2.2, 0.55], [0.3, 0.26, 0.05], { r: [0, 0, 0.3] }), B(0x202838, [-2.7, 2.2, 0.55], [0.3, 0.26, 0.05], { r: [0, 0, -0.3] }), C(0x9aa4b8, [-3, 2.75, 0], [0.24, 0.24, 0.24]), T(0xe8ecf4, [-2.6, 2.95, 0], [0.22, 0.04], { r: [0.6, 0.6, 0] }), ...[-1, 1].flatMap((s) => [C(0xc0a050, [-3 + s * 1.15, 0.65, 0.3], [0.05, 0.05, 1.5], { r: [0, 0, s * 0.55] }), C(0xc0a050, [-3 + s * 1.55, 0.06, 0.3], [0.26, 0.3, 0.1])]), C(0x4a4c5a, [-3, 0.65, 0], [0.2, 0.36, 0.4]),
        C(0xe0e4ee, [-0.4, 1, 0.3], [0.03, 0.03, 2]), BX(0xe04050, [0.2, 1.78, 0.3], [1.1, 0.13, 0.04]), BX(0xffffff, [0.2, 1.65, 0.3], [1.1, 0.13, 0.04]), BX(0xe04050, [0.2, 1.52, 0.3], [1.1, 0.13, 0.04]), BX(0xffffff, [0.2, 1.39, 0.3], [1.1, 0.13, 0.04]), BX(0x2a4ab0, [-0.12, 1.71, 0.32], [0.46, 0.27, 0.04]),
        // a rover
        B(0xd8dce8, [4.4, 0.62, 0], [1.6, 0.2, 0.9]), ...[-0.6, 0.6].map((x) => C(0x505464, [4.4 + x, 0.32, 0.45], [0.3, 0.3, 0.2], { r: [PI / 2, 0, 0] })), S(0xf0f4ff, [4.9, 1.3, 0], [0.4, 0.4, 0.12], { r: [0.4, 0, 0] }), C(0xa0a8b8, [4.9, 0.95, 0], [0.03, 0.03, 0.6]), B(0xe0a040, [4.0, 0.95, 0], [0.5, 0.46, 0.6])] },
    ],
  };
}
const MAKE = [moscow, egypt, paris, newyork, rio, antarctica, australia, japan, space, moon];
// the bonus level floats among the stars, in party colours
const bonus = () => ({ ...space(), sky: ['#2a0a5a', '#8a1a9a', '#ff5aa0', '#ffc060'], nebula: false, accent: 0xffe04a, rim: 0xff60c0, tint: 0xc040a0, weather: 'confetti', hemi: [0xffc0ff, 0x804080, 1.9], stone: ['wave', '#ff5aa0', '#ffffff', '#6a2ad0'], layers: [{ d: 50, mix: 0.2, list: Array.from({ length: 26 }, (_, i) => { const r = rng(i + 3), c = [0xff5a8a, 0xffd040, 0x40d0ff, 0x70f080, 0xc080ff][i % 5], x = -18 + r() * 36, y = 1.5 + r() * 9; return [S(c, [x, y, 0], [0.62, 0.76, 0.6], { g: 0.25 }), K(c, [x, y - 0.8, 0], [0.12, 0.16], { g: 0.2 }), BX(0xffffff, [x, y - 1.6, 0], [0.02, 1.5, 0.02]), S(0xffffff, [x - 0.2, y + 0.28, 0.5], [0.12, 0.17, 0.08], { g: 0.5 })]; }) }] });

// ---------------------------------------------------------------- painted surfaces
const PAINT = {
  brick(c, w, h, p, r) { fill(c, w, h, p[3]); const bh = h / Math.max(2, Math.round(h / 32)); for (let y = 0, n = 0; y < h - 1; y += bh, n++) for (let x = -32; x < w; x += 64) { c.fillStyle = r() < 0.4 ? p[2] : p[1]; c.fillRect(x + (n % 2) * 32 + 2, y + 2, 60, bh - 4); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + (n % 2) * 32 + 2, y + 2, 60, 3); } },
  hiero(c, w, h, p, r) { fill(c, w, h, p[1]); const s = 64; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { c.fillStyle = r() < 0.5 ? p[2] : p[1]; c.fillRect(x + 1, y + 1, s - 2, s - 2); c.strokeStyle = c.fillStyle = p[3]; c.lineWidth = 4; const k = Math.floor(r() * 5), X = x + 32, Y = y + 32; c.beginPath(); if (k === 0) { c.ellipse(X, Y, 18, 9, 0, 0, 7); c.stroke(); c.beginPath(); c.arc(X, Y, 5, 0, 7); c.fill(); } else if (k === 1) { c.arc(X, Y - 9, 8, 0, 7); c.moveTo(X, Y); c.lineTo(X, Y + 20); c.moveTo(X - 13, Y + 6); c.lineTo(X + 13, Y + 6); c.stroke(); } else if (k === 2) { for (let i = 0; i < 3; i++) { c.moveTo(X - 20, Y - 12 + i * 12); for (let q = 1; q < 7; q++) c.lineTo(X - 20 + q * 6.6, Y - 12 + i * 12 + (q % 2 ? -5 : 0)); } c.stroke(); } else if (k === 3) { c.moveTo(X - 16, Y + 14); c.lineTo(X, Y - 16); c.lineTo(X + 16, Y + 14); c.closePath(); c.stroke(); } else { c.arc(X, Y, 13, 0, 7); c.stroke(); c.beginPath(); c.arc(X, Y, 4, 0, 7); c.fill(); } } },
  iron(c, w, h, p) { fill(c, w, h, p[1]); c.strokeStyle = p[2]; c.lineWidth = 6; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 64, y + 64); c.moveTo(x + 64, y); c.lineTo(x, y + 64); c.stroke(); c.fillStyle = p[3]; c.beginPath(); c.arc(x + 32, y + 32, 7, 0, 7); c.fill(); } c.strokeRect(0, 0, w, h); },
  steel(c, w, h, p) { fill(c, w, h, p[1]); for (let y = 0; y < h; y += 64) { c.fillStyle = p[2]; c.fillRect(0, y + 4, w, 8); c.fillRect(0, y + 52, w, 8); for (let x = 0; x < w; x += 32) { c.beginPath(); c.arc(x + 16, y + 32, 5, 0, 7); c.fill(); } } for (let x = 0; x < w; x += 128) { c.fillStyle = p[3]; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 18, h); c.lineTo(x + 10 + i * 18, h); c.lineTo(x + 24 + i * 18, h - 20); c.lineTo(x + 14 + i * 18, h - 20); c.fill(); } } },
  wave(c, w, h, p) { fill(c, w, h, p[1]); c.fillStyle = p[3]; for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y + 32); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + 26 + Math.sin((x / 128) * PI * 2) * 16); for (let x = w; x >= 0; x -= 4) c.lineTo(x, y + 46 + Math.sin((x / 128) * PI * 2 + 0.5) * 16); c.fill(); } },
  ice(c, w, h, p, r) { fill(c, w, h, p[1]); for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.6 ? p[2] : p[3]; c.globalAlpha = 0.35; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + r() * 50, y + r() * 30); c.lineTo(x + r() * 30, y + 20 + r() * 40); c.fill(); } c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.beginPath(); let x = r() * w, y = r() * h; c.moveTo(x, y); for (let q = 0; q < 4; q++) c.lineTo(x += (r() - 0.5) * 60, y += r() * 24); c.stroke(); } },
  dirt(c, w, h, p, r) { fill(c, w, h, p[1]); for (let y = 0; y < h; y += 22) { c.fillStyle = y % 44 ? p[2] : p[3]; c.globalAlpha = 0.45; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin((x / w) * PI * 4 + y) * 5); for (let x = w; x >= 0; x -= 8) c.lineTo(x, y + 9 + Math.sin((x / w) * PI * 6 + y) * 4); c.fill(); } c.globalAlpha = 1; for (let i = 0; i < 60; i++) { c.fillStyle = r() < 0.5 ? p[3] : p[2]; c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); c.fill(); } },
  wood(c, w, h, p, r) { for (let y = 0; y < h; y += 32) { c.fillStyle = (y / 32) % 2 ? p[1] : p[2]; c.fillRect(0, y, w, 32); c.strokeStyle = 'rgba(40,15,8,.35)'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); const Y = y + 7 + i * 9; c.moveTo(0, Y); for (let x = 0; x <= w; x += 16) c.lineTo(x, Y + Math.sin((x / w) * PI * 4 + y + i) * 2); c.stroke(); } c.fillStyle = 'rgba(30,10,5,.7)'; c.fillRect(0, y + 30, w, 3); c.fillRect(((y / 32) % 2) * 128 + 20, y, 3, 32); } },
  panel(c, w, h, p, r) { fill(c, w, h, p[1]); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.fillStyle = p[2]; c.globalAlpha = 0.3 + r() * 0.4; c.fillRect(x + 3, y + 3, 58, 58); c.globalAlpha = 1; c.fillStyle = p[1]; c.fillRect(x + 9, y + 9, 46, 46); if (r() < 0.6) { c.fillStyle = p[3]; c.fillRect(x + 14, y + 28, 36, 7); } else { c.fillStyle = p[2]; for (let i = 0; i < 4; i++) c.fillRect(x + 14, y + 15 + i * 9, 36, 3); } } },
  rock(c, w, h, p, r) { fill(c, w, h, p[1]); for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 16; c.fillStyle = p[3]; c.globalAlpha = 0.5; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = p[2]; c.beginPath(); c.arc(x + s * 0.2, y + s * 0.25, s * 0.78, 0, 7); c.fill(); } c.globalAlpha = 1; },
};
function fill(c, w, h, s) { c.fillStyle = s; c.fillRect(0, 0, w, h); }
function paint(stone, w, h, seed) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  PAINT[stone[0]](cv.getContext('2d'), w, h, stone, rng(seed));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function skyTexture(P, aspect = 1) { // painted to fit the screen's shape, so the moon stays round
  const h = 900, w = Math.round(Math.min(2048, h * aspect)), u = Math.min(w, h) / 1.1, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d'), r = rng(77), g = c.createLinearGradient(0, 0, 0, h * 0.8);
  P.sky.forEach((s, i) => g.addColorStop(i / (P.sky.length - 1), s));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const blob = (x, y, R, col, a) => { const q = c.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = q; c.fillRect(x - R, y - R, R * 2, R * 2); c.globalAlpha = 1; };
  if (P.nebula) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) blob(r() * w, r() * h * 0.8, 60 + r() * 190, ['#7a20c0', '#c02a80', '#2050c0', '#108a9a'][i % 4], 0.16); c.globalCompositeOperation = 'source-over'; }
  for (let i = 0; i < (P.stars || 0); i++) { c.fillStyle = ['#fff', '#ffe8c0', '#c0d8ff'][i % 3]; c.globalAlpha = 0.3 + r() * 0.7; const s = r() < 0.08 ? 2.4 : 1.2; c.beginPath(); c.arc(r() * w, r() * h * 0.75, s, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (P.aurora) { c.globalCompositeOperation = 'lighter'; for (const [col, y0, ph] of [['60,255,170', 230, 0], ['90,160,255', 320, 2], ['200,90,255', 180, 4]]) for (let x = 0; x < w; x += 3) { const y = y0 + Math.sin(x * 0.008 + ph) * 60 + Math.sin(x * 0.021 + ph) * 22, H = 130 + Math.sin(x * 0.05 + ph) * 40; const q = c.createLinearGradient(0, y - H, 0, y + 24); q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(0.8, `rgba(${col},.34)`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(x, y - H, 3, H + 24); } c.globalCompositeOperation = 'source-over'; }
  for (const d of [P.moon, P.sunDisc]) if (d) { const [x, y, R, col] = d; blob(x * w, y * h, R * u * 4, col, 0.55); c.fillStyle = col; c.beginPath(); c.arc(x * w, y * h, R * u, 0, 7); c.fill(); if (d === P.moon) { c.fillStyle = 'rgba(120,110,120,.22)'; for (const [a, b, s] of [[-0.3, -0.2, 0.24], [0.3, 0.1, 0.3], [-0.1, 0.45, 0.2]]) { c.beginPath(); c.arc(x * w + a * R * u, y * h + b * R * u, s * R * u, 0, 7); c.fill(); } } }
  for (let i = 0; i < (P.clouds || 0); i++) { const x = r() * w, y = 80 + r() * 330; for (let k = 0; k < 9; k++) blob(x + (r() - 0.5) * 220, y + (r() - 0.5) * 36, 40 + r() * 46, '#ffffff', 0.4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const backMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vGlow;'); }; return m; };

export class Place {
  constructor(level) { // 1 to 10, or 11 for the bonus level
    const P = (this.P = (MAKE[level - 1] || bonus)());
    this.level = level;
    this.back = new THREE.Group();
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false, toneMapped: false }));
    this.sky.renderOrder = -10; this.back.add(this.sky);
    this.mat = backMat();
    this.layers = P.layers.map((l) => { const m = new THREE.Mesh(merge(l.list, P.tint, l.mix), this.mat); m.userData.d = l.d; this.back.add(m); return m; });
    this.top = paint(P.stone, 256, 256, level); this.front = paint(P.stone, 256, 64, level + 40);
    this.matTop = litMaterial({ map: this.top, roughness: 0.8 }, 0.35); this.matFront = litMaterial({ map: this.front, roughness: 0.7 }, 0.45);
    this.matTrim = litMaterial({ color: P.accent, roughness: 0.4 }, 1.5);
    this.field = null;
  }
  // slide each layer back and scale it to look the same size from the resting camera position
  layout(cam, D, view) {
    for (const m of this.layers) { const k = (D + m.userData.d) / D; m.scale.setScalar(k); m.position.set(0, cam.y + (-0.2 - cam.y) * k, -m.userData.d); }
    const k = (D + 150) / D, w = view.w + 11, h = view.h + 6, a = w / h;   // wide enough to cover the camera's drift

    if (!(Math.abs(a - this.aspect) < 0.03)) { this.aspect = a; this.sky.material.map?.dispose(); this.sky.material.map = skyTexture(this.P, a); this.sky.material.needsUpdate = true; }
    this.sky.scale.set(w * k, h * k, 1); this.sky.position.set(0, cam.y + (view.cy - cam.y) * k, -150);
  }
  // the playfield: textured slabs with bright edges that catch the light of fire and beams
  build(map) {
    if (this.field) { this.field.traverse((o) => o.geometry?.dispose()); }
    const F = (this.field = new THREE.Group()), top = [], front = [], trim = [], z = 1.15;
    const quad = (out, a, b, c, d, n, u0, v0, u1, v1, lo = 1, hi = 1) => { out.push({ p: [a, b, c, d], n, sh: [lo, lo, hi, hi], uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] }); };
    const slab = (x0, x1, y1, h, zz = z) => {
      const y0 = y1 - h, L = (x1 - x0) / 2.6, vh = h > 1 ? h / 0.65 : 1, u = x0 / 2.6;
      if (y1 === 0) { // the ground darkens as it goes down
        quad(front, [x0, -1, zz], [x1, -1, zz], [x1, 0, zz], [x0, 0, zz], [0, 0, 1], u, 0, u + L, 1 / 0.65, 0.34, 0.95);
        quad(front, [x0, y0, zz], [x1, y0, zz], [x1, -1, zz], [x0, -1, zz], [0, 0, 1], u, -(h - 1) / 0.65, u + L, 0, 0.02, 0.34);
      } else quad(front, [x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], [0, 0, 1], u, 0, u + L, vh);
      quad(top, [x0, y1, zz], [x1, y1, zz], [x1, y1, -zz], [x0, y1, -zz], [0, 1, 0], u, 0, u + L, 0.9);
      quad(top, [x0, y0, -zz], [x1, y0, -zz], [x1, y0, zz], [x0, y0, zz], [0, -1, 0], u, 0, u + L, 0.9);
      quad(top, [x1, y0, zz], [x1, y0, -zz], [x1, y1, -zz], [x1, y1, zz], [1, 0, 0], 0, 0, 0.9, h / 2.6);
      quad(top, [x0, y0, -zz], [x0, y0, zz], [x0, y1, zz], [x0, y1, -zz], [-1, 0, 0], 0, 0, 0.9, h / 2.6);
      const e = 0.07;
      trim.push(BX(0xffffff, [(x0 + x1) / 2, y1 - e / 2, zz], [x1 - x0 + e, e, e], { g: 0.28 }), BX(0xffffff, [(x0 + x1) / 2, y0, zz], [x1 - x0 + e, e * 0.6, e], { g: 0.1 }), BX(0xffffff, [x0, y1 - h / 2, zz], [e, h, e], { g: 0.28 }), BX(0xffffff, [x1, y1 - h / 2, zz], [e, h, e], { g: 0.28 }), BX(0xffffff, [x0, y1 - e / 2, 0], [e, e, zz * 2], { g: 0.28 }), BX(0xffffff, [x1, y1 - e / 2, 0], [e, e, zz * 2], { g: 0.28 }));
    };
    map.floors.forEach((f, i) => { if (i) for (const [a, b] of f.segs) slab(a, b, i * FH, PLAT); });
    slab(-map.half - 30, map.half + 30, 0, 14, z + 0.02);
    for (const s of [-1, 1]) slab(s > 0 ? map.half : -map.half - 0.7, s > 0 ? map.half + 0.7 : -map.half, map.H + 0.5, map.H + 0.5, z + 0.03);
    for (const b of map.blocks) slab(b.x - b.w / 2, b.x + b.w / 2, b.f * FH + b.h, b.h, 0.8);
    const mesh = (qs, mat) => {
      const n = qs.length, pos = new Float32Array(n * 12), nor = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = [], col = new Float32Array(n * 12);
      qs.forEach((q, i) => { q.p.forEach((p, k) => { col.fill(q.sh[k], i * 12 + k * 3, i * 12 + k * 3 + 3); pos.set(p, i * 12 + k * 3); nor.set(q.n, i * 12 + k * 3); uv.set(q.uv[k], i * 8 + k * 2); }); const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n * 4).fill(0.06), 1)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; F.add(m);
    };
    mesh(front, this.matFront); mesh(top, this.matTop);
    F.add(new THREE.Mesh(merge(trim), this.matTrim));
    return F;
  }
  dispose() {
    this.back.traverse((o) => o.geometry?.dispose()); this.field?.traverse((o) => o.geometry?.dispose());
    for (const m of [this.mat, this.matTop, this.matFront, this.matTrim, this.sky.material]) m.dispose();
    for (const t of [this.top, this.front, this.sky.material.map]) t?.dispose();
  }
}
