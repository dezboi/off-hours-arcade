// The shapes of everything, made in code: each is one small mesh with its colours painted on.
import * as THREE from '../lib/three.module.min.js';
import { hash } from './noise.js';

const V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), MX = new THREE.Matrix4(), col = new THREE.Color(), col2 = new THREE.Color();
export class Mould {
  constructor(seed = 1) { this.p = []; this.c = []; this.s = []; this.seed = seed; this.n = 0; }
  // add a piece: colour at the top, colour at the bottom, where it goes, how lumpy it is and how much it sways
  add(geo, top, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, low = top, lump = 0, sway = 0, speck = 0.06 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position, n = ++this.n; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y || 1;
    MX.compose(V.set(...at), Q.setFromEuler(E.set(...turn)), typeof size === 'number' ? S.setScalar(size) : S.set(...size)); const T = MX.clone();
    for (let i = 0; i < a.count; i += 3) {
      const tone = 1 + (hash(this.seed, i, n, 5) - 0.5) * speck * 2;
      for (let k = 0; k < 3; k++) {
        V.fromBufferAttribute(a, i + k); const f = (V.y - y0) / (y1 - y0 || 1);
        if (lump) { const r = 1 + (hash(this.seed + n, Math.round(V.x * 50), Math.round(V.y * 50), Math.round(V.z * 50)) - 0.5) * lump * 2; V.multiplyScalar(r); }
        V.applyMatrix4(T); this.p.push(V.x, V.y, V.z); col.set(low).lerp(col2.set(top), f).multiplyScalar(tone); this.c.push(col.r, col.g, col.b); this.s.push(sway * Math.max(0, V.y));
      }
    }
    return this;
  }
  done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('sway', new THREE.Float32BufferAttribute(this.s, 1)); g.computeVertexNormals(); return g; }
}
export const ball = (d = 1) => new THREE.IcosahedronGeometry(1, d), tube = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n).translate(0, h / 2, 0), cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
// one blade or leaf: a thin bent strip, seen from both sides
export const blade = (w, h, bend) => { const g = new THREE.BufferGeometry(), a = [-w, 0, 0], b = [w, 0, 0], c = [w * 0.7, h * 0.55, bend * 0.35], d = [-w * 0.7, h * 0.55, bend * 0.35], e = [0, h, bend]; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, d, c, e, b, a, c, c, a, d, c, d, e].flat(), 3)); return g; };
export const TAU = Math.PI * 2, ring = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * TAU, i); };

const tufts = (m, n, w, h, spread, top, low, sway = 0.16) => ring(n, (a, i) => { const k = 0.7 + hash(m.seed, i, 3) * 0.5; m.add(blade(w, h * k, h * 0.35), top, { low, at: [Math.sin(a) * spread, 0, Math.cos(a) * spread], turn: [0, a + hash(m.seed, i, 4), 0], sway }); });
export const leafy = (m, blobs, top, low, sway = 0.018) => blobs.forEach(([x, y, z, r]) => m.add(ball(1), top, { low, at: [x, y, z], size: [r, r * 0.86, r], lump: 0.09, sway, speck: 0.07 }));
const bloom = (m, x, z, h, petal, heart, n = 5, r = 0.075, stem = 0x4f9e3e) => { m.add(tube(0.012, 0.016, h, 3), stem, { at: [x, 0, z], sway: 0.2 }); ring(n, (a) => m.add(ball(0), petal, { at: [x + Math.sin(a) * r, h, z + Math.cos(a) * r], size: [r * 0.62, r * 0.35, r * 0.62], sway: 0.2 })); m.add(ball(0), heart, { at: [x, h + 0.015, z], size: r * 0.5, sway: 0.2 }); };
export const rock = (m, x, z, r, y = 0.75, top = 0xb9b6ae, low = 0x8b8580) => m.add(ball(1), top, { low, at: [x, r * y * 0.55, z], size: [r, r * y, r * 0.88], turn: [0, x * 9 + z, 0], lump: 0.13, speck: 0.08 });
const trunk = (m, h, r, c = 0x8a5a3a, low = 0x6b4530) => m.add(tube(r * 0.62, r, h, 6), c, { low, lump: 0.02 });
const lying = (m, r, l, bark, low, ends = 0xe2b87c, n = 8) => { m.add(tube(r, r * 1.06, l, n), bark, { low, at: [-l / 2, r * 0.9, 0], turn: [0, 0, -Math.PI / 2], lump: 0.02 }); for (const s of [-1, 1]) { m.add(new THREE.CircleGeometry(r * 0.86, n), ends, { at: [s * (l / 2 + 0.012), r * 0.9, 0], turn: [0, (s * Math.PI) / 2, 0] }); m.add(new THREE.CircleGeometry(r * 0.45, n), 0xc6935a, { at: [s * (l / 2 + 0.02), r * 0.9, 0], turn: [0, (s * Math.PI) / 2, 0] }); } };

const make = {
  oak(m) { trunk(m, 1.5, 0.2); m.add(tube(0.06, 0.1, 0.7, 5), 0x8a5a3a, { at: [0.05, 0.95, 0], turn: [0, 0, -0.8] }); leafy(m, [[0, 2.15, 0, 0.95], [0.62, 1.75, 0.2, 0.6], [-0.58, 1.8, 0.28, 0.62], [0.05, 1.8, -0.62, 0.6], [0.1, 2.75, 0.05, 0.6]], 0x6cc644, 0x2f8a3c); },
  oak2(m) { trunk(m, 1.2, 0.22); leafy(m, [[0.3, 1.75, 0.1, 0.85], [-0.48, 1.6, -0.12, 0.72], [-0.1, 2.3, 0.15, 0.72], [0.1, 1.55, -0.6, 0.5]], 0x93d14a, 0x43983c); },
  birch(m) { m.add(tube(0.07, 0.11, 2, 6), 0xf6f2e6, { low: 0xe4ded0 }); for (let i = 0; i < 6; i++) m.add(box(0.09, 0.035, 0.03), 0x3d3a3a, { at: [Math.sin(i * 2.4) * 0.09, 0.3 + i * 0.24, Math.cos(i * 2.4) * 0.09], turn: [0, i * 2.4, 0] }); leafy(m, [[0, 2.2, 0, 0.62], [0.24, 1.75, 0.12, 0.42], [-0.26, 1.85, -0.1, 0.42], [0, 2.75, 0, 0.42]], 0xb4e05a, 0x63b045, 0.026); },
  pine(m) { trunk(m, 0.8, 0.15, 0x7a4e34); [[0.5, 0.92, 1], [1.02, 0.76, 0.95], [1.55, 0.58, 0.9], [2.05, 0.38, 0.85]].forEach(([y, r, h], i) => m.add(cone(r, h, 8), 0x3f9f62, { low: 0x1c6a4c, at: [0, y, 0], turn: [0, i, 0], lump: 0.04, sway: 0.012 })); },
  pine2(m) { trunk(m, 1.3, 0.13, 0x8b5638); [[1.0, 0.7, 0.8], [1.5, 0.62, 0.8], [2, 0.5, 0.75], [2.5, 0.36, 0.7], [2.9, 0.2, 0.55]].forEach(([y, r, h], i) => m.add(cone(r, h, 7), 0x58b06a, { low: 0x26774f, at: [Math.sin(i) * 0.05, y, 0], turn: [0, i * 1.3, 0.04], lump: 0.05, sway: 0.014 })); },
  fir(m) { trunk(m, 0.5, 0.12, 0x6f4a35); [[0.22, 0.72, 0.8], [0.62, 0.6, 0.75], [1, 0.46, 0.7], [1.36, 0.3, 0.6]].forEach(([y, r, h], i) => m.add(cone(r, h, 9), 0x5fc0a0, { low: 0x2a7f78, at: [0, y, 0], turn: [0, i * 0.7, 0], lump: 0.03, sway: 0.012 })); },
  poplar(m) { trunk(m, 0.9, 0.13, 0x937050); m.add(ball(1), 0x9bd85a, { low: 0x3f9a4a, at: [0, 2.05, 0], size: [0.5, 1.5, 0.5], lump: 0.09, sway: 0.02 }); },
  maple(m) { trunk(m, 1.3, 0.18, 0x7d4b36); leafy(m, [[0, 1.95, 0, 0.85], [0.55, 1.65, 0.15, 0.55], [-0.5, 1.6, 0.25, 0.55], [-0.05, 1.7, -0.55, 0.55], [0.05, 2.5, 0, 0.52]], 0xff8a3c, 0xd0402e); },
  goldtree(m) { trunk(m, 1.4, 0.15, 0x8a6248); leafy(m, [[0, 2, 0, 0.76], [0.42, 1.7, -0.2, 0.52], [-0.4, 1.72, 0.2, 0.52], [0, 2.55, 0.05, 0.48]], 0xffd84a, 0xe09a2c, 0.024); },
  blossom(m) { trunk(m, 1.1, 0.17, 0x6e4540); m.add(tube(0.05, 0.09, 0.7, 5), 0x6e4540, { at: [0, 0.7, 0], turn: [0, 0, 0.8] }); leafy(m, [[0.12, 1.8, 0, 0.75], [-0.52, 1.6, 0.12, 0.56], [0.55, 1.5, -0.16, 0.52], [0, 1.55, 0.52, 0.48], [0, 2.25, -0.05, 0.5]], 0xffc4dc, 0xee7fb0); },
  appletree(m) { trunk(m, 0.95, 0.18); leafy(m, [[0, 1.55, 0, 0.82], [0.5, 1.4, 0.1, 0.5], [-0.48, 1.42, 0.12, 0.52]], 0x7ccb48, 0x37903f); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = 1.15 + (i % 5) * 0.2, r = 0.84 - Math.abs(y - 1.5) * 0.3; m.add(ball(0), i % 4 ? 0xe8382f : 0xffb63a, { at: [Math.sin(a) * r, y, Math.cos(a) * r], size: 0.085, sway: 0.018 }); } },
  willow(m) { trunk(m, 1.6, 0.24, 0x7d6248); leafy(m, [[0, 2.2, 0, 0.9], [0.4, 2, 0.3, 0.6], [-0.4, 2, -0.2, 0.6]], 0xa8d860, 0x63ac4a); ring(16, (a, i) => m.add(tube(0.1, 0.03, 1.1 + (i % 3) * 0.24, 4), 0x9fd35c, { low: 0x6cb14b, at: [Math.sin(a) * 0.92, 0.95 - (i % 3) * 0.16, Math.cos(a) * 0.92], sway: 0.03 })); },
  deadtree(m) { const c = 0xa89684, l = 0x7f6c60; m.add(tube(0.07, 0.19, 1.9, 6), c, { low: l, lump: 0.03 }); [[0.9, 0.9], [1.25, -1], [1.5, 0.7]].forEach(([y, t], i) => m.add(tube(0.02, 0.07, 0.85, 5), c, { at: [0, y, 0], turn: [0.3 * i, i * 1.9, t] })); },
  bush(m) { leafy(m, [[0, 0.3, 0, 0.42], [0.3, 0.24, 0.1, 0.3], [-0.27, 0.26, 0.12, 0.32], [0, 0.24, -0.28, 0.3]], 0x74c84a, 0x2f8641, 0.05); },
  roundbush(m) { leafy(m, [[0, 0.38, 0, 0.5]], 0xa9d94f, 0x4c9b45, 0.05); },
  berrybush(m) { leafy(m, [[0, 0.32, 0, 0.44], [0.25, 0.24, -0.15, 0.3], [-0.25, 0.24, 0.1, 0.3]], 0x4aa85c, 0x23704a, 0.05); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.2 + (i % 5) * 0.1, r = 0.46 - Math.max(0, y - 0.4) * 0.6; m.add(ball(0), i % 3 ? 0xd9304e : 0xff6a7c, { at: [Math.sin(a) * r, y, Math.cos(a) * r], size: 0.05, sway: 0.05 }); } },
  flowerbush(m) { leafy(m, [[0, 0.3, 0, 0.42], [0.26, 0.24, 0.12, 0.3], [-0.26, 0.24, -0.1, 0.3]], 0x62b850, 0x2c8046, 0.05); for (let i = 0; i < 13; i++) { const a = i * 2.4, y = 0.22 + (i % 5) * 0.11, r = 0.46 - Math.max(0, y - 0.35) * 0.62; m.add(ball(0), [0xc77dff, 0xe0a4ff, 0xffffff][i % 3], { at: [Math.sin(a) * r, y, Math.cos(a) * r], size: [0.085, 0.06, 0.085], sway: 0.05 }); } },
  fern(m) { ring(8, (a, i) => m.add(blade(0.09, 0.62, 0.42), 0x6fce5c, { low: 0x2c8a4b, turn: [0.35 + (i % 2) * 0.35, a, 0], sway: 0.1 })); },
  boulder(m) { rock(m, 0, 0, 0.66, 0.85); rock(m, 0.5, 0.35, 0.24); },
  rocks(m) { rock(m, 0.1, 0, 0.46, 0.95, 0xc9b9a4, 0x94806f); rock(m, -0.4, 0.2, 0.32, 0.8, 0xbcab98, 0x8c796a); rock(m, 0.2, -0.45, 0.25, 0.7, 0xc9b9a4, 0x94806f); rock(m, 0.45, 0.35, 0.17); },
  mossrock(m) { rock(m, 0, 0, 0.58, 0.8, 0xa3aaa4, 0x7a7f80); m.add(ball(1), 0x8fcf4f, { low: 0x5da546, at: [0, 0.42, 0], size: [0.46, 0.2, 0.42], lump: 0.14 }); rock(m, -0.5, 0.28, 0.22, 0.8, 0xa3aaa4, 0x7a7f80); },
  slab(m) { m.add(tube(0.6, 0.68, 0.24, 7), 0xc7c4bd, { low: 0x928d88, lump: 0.06 }); m.add(tube(0.4, 0.46, 0.2, 6), 0xd4d1c9, { low: 0xa09a94, at: [0.08, 0.24, -0.05], turn: [0, 0.6, 0], lump: 0.06 }); },
  pebbles(m) { [[0, 0, 0.11], [0.2, 0.09, 0.075], [-0.15, 0.13, 0.085], [0.05, -0.19, 0.06]].forEach(([x, z, r], i) => rock(m, x, z, r, 0.65, i % 2 ? 0xd2ccc0 : 0xb5afa8, 0x918b86)); },
  log(m) { lying(m, 0.24, 1.6, 0x9a6a45, 0x6f4a34); m.add(tube(0.05, 0.08, 0.3, 5), 0x9a6a45, { at: [0.25, 0.38, 0.05], turn: [0.5, 0, 0] }); },
  mossylog(m) { lying(m, 0.25, 1.7, 0x8a6245, 0x614332); [[-0.5, 0.2], [0.05, 0.27], [0.5, 0.18]].forEach(([x, r]) => m.add(ball(1), 0x93d052, { low: 0x5aa347, at: [x, 0.42, 0.02], size: [r * 1.25, 0.09, r * 0.85], lump: 0.12 })); [[-0.2, 0.24], [0.28, 0.2]].forEach(([x, z]) => { m.add(tube(0.025, 0.03, 0.12, 4), 0xf4e6cc, { at: [x, 0.36, z] }); m.add(cone(0.09, 0.08, 7), 0xf08a3c, { at: [x, 0.46, z] }); }); },
  birchlog(m) { lying(m, 0.17, 1.4, 0xf4efe2, 0xd2cabb, 0xf0d3a2); for (let i = 0; i < 6; i++) m.add(box(0.04, 0.02, 0.14), 0x45403e, { at: [-0.55 + i * 0.21, 0.325, ((i % 3) - 1) * 0.05] }); },
  hollowlog(m) { m.add(new THREE.CylinderGeometry(0.34, 0.36, 1.3, 9, 1, true), 0x966a48, { low: 0x6d4934, at: [0, 0.33, 0], turn: [0, 0, Math.PI / 2], lump: 0.03 }); for (const s of [-1, 1]) { m.add(new THREE.RingGeometry(0.24, 0.35, 9), 0xddb27a, { at: [s * 0.655, 0.33, 0], turn: [0, (s * Math.PI) / 2, 0] }); m.add(new THREE.CircleGeometry(0.25, 9), 0x33211c, { at: [s * 0.64, 0.33, 0], turn: [0, (s * Math.PI) / 2, 0] }); } tufts(m, 4, 0.03, 0.3, 0.42, 0x8fd64f, 0x4c9b45); },
  stump(m) { m.add(tube(0.28, 0.38, 0.42, 8), 0x92643f, { low: 0x694530, lump: 0.05 }); m.add(new THREE.CircleGeometry(0.26, 8), 0xeac48c, { at: [0, 0.432, 0], turn: [-Math.PI / 2, 0, 0] }); m.add(new THREE.RingGeometry(0.11, 0.15, 8), 0xc08f58, { at: [0, 0.438, 0], turn: [-Math.PI / 2, 0, 0] }); ring(4, (a) => m.add(tube(0.03, 0.09, 0.3, 4), 0x7c5236, { at: [Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42], turn: [-Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9] })); },
  grass(m) { tufts(m, 5, 0.032, 0.27, 0.06, 0x9be05a, 0x4fae42); },
  tallgrass(m) { tufts(m, 6, 0.034, 0.5, 0.07, 0xc5e566, 0x57b045); },
  clover(m) { ring(6, (a, i) => m.add(ball(0), i % 2 ? 0x5fc25a : 0x4bb050, { at: [Math.sin(a) * 0.13, 0.06 + (i % 3) * 0.02, Math.cos(a) * 0.13], size: [0.07, 0.022, 0.07], sway: 0.1 })); m.add(ball(0), 0xffffff, { at: [0, 0.13, 0], size: 0.045, sway: 0.1 }); },
  reeds(m) { tufts(m, 8, 0.03, 0.95, 0.13, 0xa9d65e, 0x4f9a4c, 0.1); },
  cattail(m) { tufts(m, 5, 0.026, 0.8, 0.1, 0x9ccf5c, 0x4f9a4c, 0.1); [[0.06, 0.02, 1.05], [-0.08, 0.05, 0.9], [0.01, -0.09, 0.98]].forEach(([x, z, h]) => { m.add(tube(0.012, 0.016, h, 3), 0x7fb850, { at: [x, 0, z], sway: 0.1 }); m.add(tube(0.042, 0.042, 0.24, 6), 0x8a4f2c, { at: [x, h - 0.2, z], sway: 0.1 }); }); },
  lily(m) { [[0, 0, 0.3], [0.36, 0.2, 0.2], [-0.2, 0.32, 0.17]].forEach(([x, z, r]) => m.add(new THREE.CylinderGeometry(r, r, 0.025, 9, 1, false, 0.3, 5.7), 0x55bb5c, { low: 0x2f8a55, at: [x, 0.012, z], turn: [0, x * 7, 0] })); },
  lilyflower(m) { make.lily(m); ring(7, (a) => m.add(ball(0), 0xffb3d6, { low: 0xff7fb8, at: [Math.sin(a) * 0.09, 0.09, Math.cos(a) * 0.09], size: [0.045, 0.1, 0.045], turn: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6] })); m.add(ball(0), 0xffe15a, { at: [0, 0.1, 0], size: 0.05 }); },
  daisy(m) { bloom(m, 0, 0, 0.27, 0xffffff, 0xffc928, 6); bloom(m, 0.17, 0.1, 0.2, 0xffffff, 0xffc928, 6, 0.06); },
  poppy(m) { bloom(m, 0, 0, 0.32, 0xff4a36, 0x3a2030, 4, 0.08); bloom(m, -0.15, 0.12, 0.24, 0xff6a3e, 0x3a2030, 4, 0.065); },
  bluebell(m) { [[0, 0, 0.36], [0.14, 0.08, 0.28]].forEach(([x, z, h]) => { m.add(tube(0.012, 0.016, h, 3), 0x4f9e3e, { at: [x, 0, z], sway: 0.2 }); for (let i = 0; i < 4; i++) m.add(cone(0.05, 0.08, 5), 0x8fa2ff, { low: 0x5568f0, at: [x + Math.sin(i * 2) * 0.045, h - 0.06 - i * 0.055, z + Math.cos(i * 2) * 0.045], sway: 0.2 }); }); },
  tulip(m) { [[0, 0, 0.3, 0xff5fa2], [0.16, 0.08, 0.24, 0xffc53a], [-0.12, 0.13, 0.26, 0xff7b3a]].forEach(([x, z, h, c]) => { m.add(tube(0.013, 0.016, h, 3), 0x4f9e3e, { at: [x, 0, z], sway: 0.2 }); m.add(ball(0), c, { at: [x, h + 0.05, z], size: [0.058, 0.09, 0.058], sway: 0.2 }); m.add(blade(0.03, 0.2, 0.08), 0x5fb84a, { at: [x, 0, z], turn: [0, x * 9, 0], sway: 0.1 }); }); },
  sunflower(m) { m.add(tube(0.02, 0.028, 0.85, 4), 0x5aa545, { sway: 0.08 }); m.add(blade(0.07, 0.3, 0.14), 0x5fb84a, { at: [0, 0.3, 0], turn: [0.7, 0.6, 0], sway: 0.08 }); m.add(blade(0.07, 0.3, 0.14), 0x5fb84a, { at: [0, 0.42, 0], turn: [0.7, 3.6, 0], sway: 0.08 }); ring(10, (a) => m.add(ball(0), 0xffc81e, { at: [Math.sin(a) * 0.15, 0.88 + Math.cos(a) * 0.1, 0.05 - Math.cos(a) * 0.1], size: [0.055, 0.045, 0.055], sway: 0.08 })); m.add(ball(1), 0x6d3f22, { at: [0, 0.89, 0.06], size: [0.11, 0.09, 0.09], sway: 0.08 }); },
  lavender(m) { ring(6, (a, i) => { const x = Math.sin(a) * 0.1, z = Math.cos(a) * 0.1, h = 0.26 + (i % 3) * 0.05; m.add(tube(0.01, 0.014, h, 3), 0x6aa968, { at: [x, 0, z], sway: 0.16 }); m.add(ball(0), 0xb98cff, { low: 0x8f5fe6, at: [x, h + 0.05, z], size: [0.035, 0.09, 0.035], sway: 0.16 }); }); },
  redcap(m) { [[0, 0, 1], [0.19, 0.1, 0.6]].forEach(([x, z, k]) => { m.add(tube(0.05 * k, 0.07 * k, 0.2 * k, 6), 0xfff3dd, { at: [x, 0, z] }); m.add(new THREE.SphereGeometry(0.17 * k, 9, 4, 0, TAU, 0, 1.6), 0xf0382e, { low: 0xc42a30, at: [x, 0.17 * k, z] }); ring(5, (a) => m.add(ball(0), 0xffffff, { at: [x + Math.sin(a) * 0.11 * k, 0.29 * k, z + Math.cos(a) * 0.11 * k], size: 0.026 * k })); }); },
  browncap(m) { [[0, 0, 1], [-0.16, 0.08, 0.7], [0.1, 0.16, 0.55]].forEach(([x, z, k]) => { m.add(tube(0.05 * k, 0.06 * k, 0.16 * k, 6), 0xf3e4c8, { at: [x, 0, z] }); m.add(new THREE.SphereGeometry(0.14 * k, 8, 3, 0, TAU, 0, 1.6), 0xc98a4e, { low: 0x8f5a34, at: [x, 0.13 * k, z] }); }); },
};
export const shapeOf = (name, i) => { const m = new Mould(i * 37 + 5); make[name](m); return m.done(); };

// The explorer. Legs, arms and head are separate so they can move.
export function explorer(material) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const piece = (fn, at, parent = body) => { const m = new Mould(3); fn(m); const o = new THREE.Mesh(m.done(), material); o.castShadow = true; o.position.set(...at); parent.add(o); return o; };
  const skin = 0xe9b48c, coat = 0x2f7fd0, coat2 = 0x1f5aa6, trouser = 0x5b4a6a, boot = 0x6e4028, scarf = 0xff7a3c;
  piece((m) => { m.add(tube(0.17, 0.25, 0.42, 8), coat, { low: coat2 }); m.add(new THREE.TorusGeometry(0.235, 0.028, 4, 10), 0x7a4a2a, { at: [0, 0.09, 0], turn: [Math.PI / 2, 0, 0] }); m.add(box(0.09, 0.07, 0.03), 0xffd35a, { at: [0, 0.09, 0.25] }); m.add(new THREE.TorusGeometry(0.15, 0.06, 5, 10), scarf, { at: [0, 0.42, 0], turn: [Math.PI / 2, 0, 0] }); }, [0, 0.42, 0]);
  piece((m) => { m.add(box(0.32, 0.34, 0.17), 0xa9713f, { low: 0x855330, lump: 0.02 }); m.add(box(0.34, 0.1, 0.19), 0x8a5632, { at: [0, 0.15, 0] }); m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 7), 0xe8d9a8, { at: [0, 0.27, 0], turn: [0, 0, Math.PI / 2] }); }, [0, 0.64, -0.26]);
  const tail = piece((m) => m.add(box(0.1, 0.3, 0.04), scarf, { at: [0, -0.13, 0], low: 0xe0562a }), [0.12, 0.84, -0.14]);
  const head = piece((m) => { m.add(ball(2), skin, { at: [0, 0.2, 0], size: [0.21, 0.21, 0.2], speck: 0.01 }); m.add(new THREE.SphereGeometry(0.225, 10, 5, 0, TAU, 0, 1.75), 0x6a3b26, { at: [0, 0.225, -0.02] }); for (const s of [-1, 1]) m.add(ball(1), 0x2a2030, { at: [s * 0.078, 0.2, 0.185], size: [0.024, 0.036, 0.02] }); m.add(tube(0.17, 0.21, 0.15, 9), 0xd9b264, { low: 0xc4954c, at: [0, 0.31, 0] }); m.add(tube(0.34, 0.36, 0.035, 12), 0xe2be72, { low: 0xc4954c, at: [0, 0.29, 0] }); m.add(tube(0.212, 0.215, 0.05, 9), 0xc8443a, { at: [0, 0.322, 0] }); }, [0, 0.88, 0]);
  const legs = [-1, 1].map((s) => piece((m) => { m.add(tube(0.085, 0.075, 0.3, 6), trouser, { at: [0, -0.3, 0] }); m.add(box(0.15, 0.13, 0.24), boot, { at: [0, -0.375, 0.035] }); }, [s * 0.115, 0.44, 0]));
  const arms = [-1, 1].map((s) => piece((m) => { m.add(tube(0.07, 0.06, 0.28, 6), coat, { at: [0, -0.28, 0], low: coat2 }); m.add(ball(1), skin, { at: [0, -0.32, 0], size: 0.068 }); }, [s * 0.24, 0.8, 0]));
  return { root, body, head, legs, arms, tail };
}
