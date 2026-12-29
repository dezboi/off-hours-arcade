// The explorer, and every piece of clothing there is to wear. Legs, arms and head are separate so they can move.
// Each kind of clothing is drawn by the same few lines on the explorer and in its picture for the stores. Names and prices are in items.js.
import * as THREE from '../lib/three.module.min.js';
import { Mould, ball, tube as tube1, cone, box as box1 } from './models.js';
import { CLOTHES, LOOK } from './items.js';
import { SELF, SKINS, TINTS, EYES, DYES } from './selves.js';

// What is being drawn just now: the skin, the color of the plain clothes for each part, and the body, if one has been picked.
let SKIN = SKINS.sand[1], DYE = SELF.dye, BODY = '';
const dyed = (part) => DYES[DYE[part]][1], shade = (c, f = 0.76) => new THREE.Color(c).multiplyScalar(f).getHex();
// a picked body has a waist and shoulders, so whatever is worn on it needs more rings to follow them
const tube = (a, b, h, n) => (BODY && b > 0.15 && h > 0.1 ? new THREE.CylinderGeometry(a, b, h, Math.max(n || 6, 12), Math.ceil(h / 0.045)).translate(0, h / 2, 0) : tube1(a, b, h, n)), box = (x, y, z) => (BODY && y > 0.12 && x < 0.3 ? new THREE.BoxGeometry(x, y, z, 1, Math.ceil(y / 0.04), 1) : box1(x, y, z));
// How wide each body is at a height above the hips. Clothes are drawn on a plain cone, `CONE`, and bent to fit, so every one of them fits both.
const CONE = (y) => 0.25 - 0.19 * y, SHAPE = { one: [[0, 0.205], [0.1, 0.2], [0.2, 0.208], [0.3, 0.216], [0.35, 0.205], [0.42, 0.17]], two: [[0, 0.232], [0.17, 0.172], [0.29, 0.18], [0.42, 0.156]] }, REACH = { '': 0.24, one: 0.268, two: 0.226 };
const wide = (y) => { const s = SHAPE[BODY]; if (y <= 0) return s[0][1]; for (let i = 1; i < s.length; i++) if (y <= s[i][0]) { const [a, p] = s[i - 1], [b, q] = s[i], k = (y - a) / (b - a); return p + (q - p) * k * k * (3 - 2 * k); } return s.at(-1)[1]; };
function fit(m) {
  if (!BODY) return; for (let i = 0; i < m.p.length; i += 3) {
    const x = m.p[i], y = m.p[i + 1], z = m.p[i + 2], f = wide(y) / CONE(Math.max(0, Math.min(0.42, y))), r = Math.hypot(x, z); m.p[i] = x * f; m.p[i + 2] = z * (BODY === 'one' ? 1 + (f - 1) * 0.55 : f);
    if (BODY === 'two' && z > 0 && r > 0.1) m.p[i + 2] += 0.05 * (z / r) ** 1.5 * Math.exp(-(((y - 0.25) / (y > 0.25 ? 0.09 : 0.065)) ** 2)); // a gentle slope to the chest
  }
}
const PI = Math.PI, STRAW = 0xe2be72, STRAW2 = 0xc4954c, tor = (r, t, n = 14, arc = PI * 2) => new THREE.TorusGeometry(r, t, 5, n, arc), flat = [PI / 2, 0, 0];
const around = (n, r, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; fn(Math.sin(a) * r, Math.cos(a) * r, i, a); } };
// hats sit on the head: its middle is at 0.2, and its top at 0.42
const HAT = {
  nohat() {},
  sunhat(m) { const c = dyed('hat'), d = shade(c); m.add(new THREE.SphereGeometry(0.24, 14, 6, 0, PI * 2, 0, 1.5), c, { low: d, at: [0, 0.27, -0.01], size: [1, 0.95, 1] }); m.add(tube1(0.25, 0.37, 0.07, 16), c, { low: d, at: [0, 0.255, -0.01] }); m.add(tube1(0.247, 0.252, 0.05, 14), shade(c, 0.55), { at: [0, 0.31, -0.01] }); },
  strawhat(m) { m.add(tube(0.17, 0.21, 0.15, 9), 0xd9b264, { low: STRAW2, at: [0, 0.31, 0] }); m.add(tube(0.34, 0.36, 0.035, 12), STRAW, { low: STRAW2, at: [0, 0.29, 0] }); m.add(tube(0.212, 0.215, 0.05, 9), 0xc8443a, { at: [0, 0.322, 0] }); },
  ballcap(m) { m.add(new THREE.SphereGeometry(0.236, 12, 5, 0, PI * 2, 0, 1.45), 0xf0503f, { low: 0xc8342c, at: [0, 0.24, 0] }); m.add(tube(0.17, 0.17, 0.03, 12), 0xc8342c, { at: [0, 0.255, 0.2], size: [1.05, 1, 1] }); m.add(box(0.13, 0.1, 0.03), 0xffffff, { at: [0, 0.345, 0.2], turn: [-0.42, 0, 0] }); m.add(ball(0), 0xffffff, { at: [0, 0.475, 0], size: 0.03 }); },
  bobblehat(m) { m.add(new THREE.SphereGeometry(0.24, 12, 6, 0, PI * 2, 0, 1.4), 0x3fae8c, { low: 0x2a8a70, at: [0, 0.27, -0.01], size: [1, 1.15, 1] }); m.add(tube(0.245, 0.25, 0.08, 12), 0xffffff, { low: 0xe4ecf0, at: [0, 0.26, -0.01] }); m.add(tube(0.222, 0.238, 0.045, 12), 0xffe08a, { at: [0, 0.375, -0.01] }); m.add(ball(1), 0xffffff, { at: [0, 0.59, -0.01], size: 0.085, lump: 0.1, speck: 0.04 }); },
  beret(m) { m.add(ball(2), 0x9a5ad0, { low: 0x7038a8, at: [0.05, 0.38, -0.02], size: [0.29, 0.09, 0.28], turn: [0, 0, -0.2] }); m.add(tube(0.205, 0.215, 0.05, 12), 0x7038a8, { at: [0, 0.31, -0.01] }); m.add(tube(0.012, 0.016, 0.06, 5), 0x7038a8, { at: [0.07, 0.46, -0.02], turn: [0, 0, -0.3] }); },
  flowercrown(m) { m.add(tor(0.222, 0.03, 16), 0x4f9e3e, { low: 0x3a8038, at: [0, 0.32, -0.01], turn: flat }); around(9, 0.235, (x, z, i, a) => { const c = [0xff6a9a, 0xffffff, 0xffd23f][i % 3]; for (let k = 0; k < 5; k++) { const b = (k / 5) * PI * 2; m.add(ball(0), c, { at: [x + Math.cos(a) * Math.sin(b) * 0.036, 0.34 + Math.cos(b) * 0.036, z - 0.01 - Math.sin(a) * Math.sin(b) * 0.036], size: 0.027 }); } m.add(ball(0), i % 3 === 2 ? 0xff8a3a : 0xffc83a, { at: [x * 1.1, 0.34, z * 1.1 - 0.01], size: 0.024 }); }); },
  cowboyhat(m) { m.add(tube(0.15, 0.21, 0.2, 10), 0xa8683a, { low: 0x84492a, at: [0, 0.3, 0] }); m.add(box(0.05, 0.05, 0.24), 0x84492a, { at: [0, 0.5, 0] }); m.add(tube(0.34, 0.33, 0.03, 14), 0xa8683a, { low: 0x84492a, at: [0, 0.29, 0], size: [0.92, 1, 1.05] }); for (const s of [-1, 1]) m.add(box(0.07, 0.035, 0.5), 0xb87846, { at: [s * 0.32, 0.345, 0], turn: [0, 0, s * 0.75] }); m.add(tube(0.205, 0.213, 0.045, 10), 0x4a2c20, { at: [0, 0.32, 0] }); m.add(ball(0), 0xffd23f, { at: [0, 0.345, 0.21], size: 0.032 }); },
  tophat(m) { m.add(tube(0.21, 0.195, 0.36, 14), 0x3a3450, { low: 0x2a2440, at: [0, 0.3, 0], speck: 0.02 }); m.add(tube(0.32, 0.32, 0.03, 16), 0x3a3450, { at: [0, 0.29, 0], speck: 0.02 }); m.add(tube(0.202, 0.202, 0.07, 14), 0xd8485a, { at: [0, 0.322, 0] }); m.add(tube(0.213, 0.213, 0.012, 14), 0x4a4468, { at: [0, 0.655, 0] }); },
  // a white shell with a round opening for the face, and its gold visor pushed up
  spacehelmet(m) { m.add(new THREE.SphereGeometry(0.31, 20, 10, PI / 2 + 0.88, PI * 2 - 1.76), 0xffffff, { low: 0xc4cee4, at: [0, 0.23, -0.02], speck: 0.02 }); m.add(new THREE.SphereGeometry(0.312, 14, 4, PI / 2 - 0.9, 1.8, 0, 0.82), 0xffffff, { low: 0xe8eefc, at: [0, 0.23, -0.02], speck: 0.02 }); m.add(new THREE.SphereGeometry(0.33, 14, 4, PI / 2 - 0.95, 1.9, 0.42, 0.5), 0xffd45a, { low: 0xf09a2a, at: [0, 0.235, -0.02], speck: 0 }); m.add(tor(0.215, 0.032, 22), 0xff8a4a, { at: [0, 0.2, 0.2], size: [1.06, 0.98, 1] }); m.add(tube(0.2, 0.22, 0.05, 16), 0x8a96b4, { at: [0, -0.06, -0.01] }); for (const s of [-1, 1]) m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), 0xff8a4a, { low: 0xd8602e, at: [s * 0.315, 0.22, -0.03], turn: [0, 0, PI / 2] }); m.add(tube(0.009, 0.009, 0.14, 4), 0x8a96b4, { at: [0.2, 0.44, -0.08] }); m.add(ball(0), 0xff5a5a, { at: [0.2, 0.6, -0.08], size: 0.026 }); },
};
const FACE = {
  noglasses() {},
  roundglasses(m) { for (const s of [-1, 1]) { m.add(tor(0.058, 0.012, 14), 0x4a2c20, { at: [s * 0.08, 0.2, 0.208] }); m.add(box(0.012, 0.014, 0.2), 0x4a2c20, { at: [s * 0.175, 0.21, 0.11], turn: [0, s * -0.35, 0] }); } m.add(box(0.05, 0.014, 0.014), 0x4a2c20, { at: [0, 0.21, 0.214] }); },
  sunglasses(m) { for (const s of [-1, 1]) { m.add(box(0.125, 0.085, 0.03), 0x1f1a30, { low: 0x5a4a8a, at: [s * 0.08, 0.2, 0.205], turn: [0, s * 0.2, 0], speck: 0 }); m.add(box(0.014, 0.018, 0.2), 0x1f1a30, { at: [s * 0.185, 0.22, 0.11], turn: [0, s * -0.35, 0] }); } m.add(box(0.07, 0.022, 0.02), 0x1f1a30, { at: [0, 0.225, 0.215] }); },
};
// round the neck, measured from the hips like the tops
const wrap = (m, c) => m.add(tor(0.15, 0.06, 10), c, { at: [0, 0.42, 0], turn: flat });
const NECK = {
  noscarf() {}, orangescarf(m) { wrap(m, 0xff7a3c); }, bluescarf(m) { wrap(m, 0x4ab0f0); },
  stripyscarf(m) { for (let i = 0; i < 10; i++) m.add(tor(0.15, 0.06, 1, PI / 5 + 0.03), i % 2 ? 0xffffff : 0xe8485a, { at: [0, 0.42, 0], turn: [PI / 2, 0, (i / 5) * PI] }); },
  bowtie(m) { m.add(tube(0.13, 0.14, 0.05, 10), 0xffffff, { at: [0, 0.4, 0] }); for (const s of [-1, 1]) m.add(cone(0.055, 0.11, 4), 0xe8384a, { low: 0xb8243a, at: [s * 0.1, 0.4, 0.18], turn: [0, 0, s * (PI / 2)] }); m.add(ball(0), 0xb8243a, { at: [0, 0.4, 0.185], size: 0.028 }); },
};
const END = { orangescarf: [0xff7a3c, 0xe0562a], bluescarf: [0x4ab0f0, 0x2a80c8], stripyscarf: [0xe8485a, 0xe8485a] }; // the loose end of a scarf, which flutters
const end = (m, id) => { const c = END[id]; if (!c) return; m.add(box(0.1, 0.3, 0.04), c[0], { at: [0, -0.13, 0], low: c[1] }); if (id === 'stripyscarf') for (const y of [-0.04, -0.16]) m.add(box(0.105, 0.05, 0.046), 0xffffff, { at: [0, y, 0] }); };
const belt = (m, c = 0x7a4a2a, gold = 0xffd35a) => { m.add(tor(0.235, 0.028, 10), c, { at: [0, 0.09, 0], turn: flat }); m.add(box(0.09, 0.07, 0.03), gold, { at: [0, 0.09, 0.25] }); };
// body and sleeves: [body, one arm]
const sleeve = (m, c, low = c) => m.add(tube(0.07, 0.06, 0.28, 6), c, { at: [0, -0.28, 0], low });
const TOP = {
  tshirt: [(m) => { const c = dyed('top'); m.add(tube(0.17, 0.25, 0.42, 10), c, { low: shade(c) }); m.add(tor(0.125, 0.022, 12), shade(c, 0.86), { at: [0, 0.42, 0], turn: flat }); }, (m) => { const c = dyed('top'); m.add(tube(0.056, 0.055, 0.2, 6), SKIN, { at: [0, -0.28, 0] }); m.add(tube(0.072, 0.084, 0.15, 7), c, { low: shade(c), at: [0, -0.15, 0] }); }],
  hoodie: [(m) => { const c = dyed('top'), d = shade(c); m.add(tube(0.175, 0.255, 0.42, 10), c, { low: d }); m.add(tube(0.25, 0.255, 0.05, 10), d, { at: [0, -0.02, 0] }); m.add(tor(0.135, 0.05, 12), d, { at: [0, 0.42, -0.015], turn: [PI / 2 - 0.2, 0, 0] }); m.add(ball(1), d, { at: [0, 0.37, -0.16], size: [0.14, 0.1, 0.07] }); m.add(box(0.2, 0.125, 0.03), shade(c, 0.88), { at: [0, 0.1, 0.236], turn: [-0.19, 0, 0] }); for (const s of [-1, 1]) m.add(box(0.014, 0.13, 0.014), 0xffffff, { at: [s * 0.05, 0.3, 0.2], turn: [-0.19, 0, 0] }); }, (m) => { const c = dyed('top'); sleeve(m, c, shade(c)); m.add(tube(0.068, 0.066, 0.045, 7), shade(c), { at: [0, -0.29, 0] }); }],
  buttonshirt: [(m) => { const c = dyed('top'); m.add(tube(0.17, 0.25, 0.44, 10), c, { low: shade(c), at: [0, -0.02, 0] }); m.add(box(0.045, 0.38, 0.016), shade(c, 0.9), { at: [0, 0.19, 0.22], turn: [-0.19, 0, 0] }); for (let i = 0; i < 4; i++) m.add(ball(0), 0xfff8e8, { at: [0, 0.05 + i * 0.09, 0.25 - i * 0.017], size: 0.016 }); m.add(tube(0.13, 0.15, 0.05, 10), c, { at: [0, 0.395, 0] }); for (const s of [-1, 1]) m.add(box(0.085, 0.06, 0.022), c, { at: [s * 0.055, 0.385, 0.165], turn: [-0.35, 0, s * 0.5] }); }, (m) => { const c = dyed('top'); sleeve(m, c, shade(c)); m.add(tube(0.066, 0.066, 0.05, 7), shade(c, 0.9), { at: [0, -0.29, 0] }); }],
  bluecoat: [(m) => { m.add(tube(0.17, 0.25, 0.42, 8), 0x2f7fd0, { low: 0x1f5aa6 }); belt(m); }, (m) => sleeve(m, 0x2f7fd0, 0x1f5aa6)],
  stripytop: [(m) => { for (let i = 0; i < 6; i++) m.add(tube(0.243 - (i + 1) * 0.0123, 0.243 - i * 0.0123, 0.07, 10), i % 2 ? 0xffffff : 0xe8485a, { at: [0, i * 0.07, 0] }); m.add(tube(0.25, 0.245, 0.04, 10), 0xb8303f, { at: [0, -0.015, 0] }); }, (m) => { for (let i = 0; i < 4; i++) m.add(tube(0.0625 + i * 0.0025, 0.06 + i * 0.0025, 0.07, 6), i % 2 ? 0xffffff : 0xe8485a, { at: [0, -0.28 + i * 0.07, 0] }); }],
  flowershirt: [(m) => { m.add(tube(0.17, 0.26, 0.42, 8), 0x2ac0b0, { low: 0x1a9aa0 }); for (const [a, y, c] of [[0.3, 0.26, 0xffe04a], [-0.35, 0.16, 0xff7ab0], [0.45, 0.07, 0xffffff], [-0.7, 0.3, 0xffffff], [1.2, 0.2, 0xff7ab0], [-1.4, 0.1, 0xffe04a], [2.1, 0.12, 0xffffff], [-2.2, 0.1, 0xff7ab0]]) { const r = 0.262 - y * 0.2; for (let k = 0; k < 4; k++) m.add(ball(0), c, { at: [Math.sin(a + (k % 2 ? (k - 2) * 0.13 : 0)) * r, y + (k % 2 ? 0 : (k - 1) * 0.034), Math.cos(a + (k % 2 ? (k - 2) * 0.13 : 0)) * r], size: 0.028 }); m.add(ball(0), 0xff8a3a, { at: [Math.sin(a) * (r + 0.015), y, Math.cos(a) * (r + 0.015)], size: 0.018 }); } }, (m) => { m.add(tube(0.056, 0.055, 0.18, 6), SKIN, { at: [0, -0.28, 0] }); m.add(tube(0.072, 0.082, 0.15, 6), 0x2ac0b0, { low: 0x1a9aa0, at: [0, -0.15, 0] }); m.add(ball(0), 0xffe04a, { at: [0, -0.09, 0.075], size: 0.026 }); }],
  raincoat: [(m) => { m.add(tube(0.17, 0.3, 0.56, 10), 0xffd62e, { low: 0xf0a818, at: [0, -0.14, 0] }); m.add(tube(0.16, 0.19, 0.06, 10), 0xffe676, { at: [0, 0.37, 0] }); m.add(box(0.03, 0.5, 0.02), 0xe09a18, { at: [0, 0.11, 0.245], turn: [-0.23, 0, 0] }); for (let i = 0; i < 3; i++) m.add(ball(0), 0x3a6ac0, { at: [0.05, 0.02 + i * 0.13, 0.274 - i * 0.03], size: 0.024 }); }, (m) => { sleeve(m, 0xffd62e, 0xf0a818); m.add(tube(0.072, 0.075, 0.04, 6), 0xffe676, { at: [0, -0.28, 0] }); }],
  starjacket: [(m) => { m.add(tube(0.17, 0.25, 0.42, 8), 0x5a3ab0, { low: 0x3a2480 }); m.add(tube(0.25, 0.25, 0.05, 10), 0xffc83a, { at: [0, -0.01, 0] }); m.add(box(0.022, 0.38, 0.02), 0xffc83a, { at: [0, 0.22, 0.215], turn: [-0.19, 0, 0] }); for (const [a, y] of [[0.45, 0.28], [-0.5, 0.15], [0.5, 0.1], [-1.3, 0.28], [1.4, 0.18], [2.4, 0.08], [-2.4, 0.09]]) { const r = 0.252 - y * 0.19; for (const t of [0, PI / 2]) m.add(box(0.08, 0.024, 0.02), 0xffe88a, { at: [Math.sin(a) * r, y, Math.cos(a) * r], turn: [0, a, t] }); } }, (m) => { sleeve(m, 0xf4f0ff, 0xd8ccf4); m.add(tube(0.068, 0.068, 0.04, 6), 0xffc83a, { at: [0, -0.28, 0] }); }],
  suitjacket: [(m) => { m.add(tube(0.17, 0.25, 0.44, 8), 0x3f4a6a, { low: 0x2c3450, at: [0, -0.02, 0] }); m.add(box(0.12, 0.22, 0.03), 0xffffff, { at: [0, 0.29, 0.187], turn: [-0.19, 0, 0] }); m.add(box(0.045, 0.2, 0.02), 0xe8384a, { at: [0, 0.29, 0.207], turn: [-0.19, 0, 0] }); for (const s of [-1, 1]) m.add(box(0.05, 0.25, 0.03), 0x566290, { at: [s * 0.075, 0.28, 0.197], turn: [-0.19, 0, s * -0.22] }); for (const y of [0.05, 0.12]) m.add(ball(0), 0xffd35a, { at: [0, y, 0.25 - y * 0.18], size: 0.02 }); }, (m) => { sleeve(m, 0x3f4a6a, 0x2c3450); m.add(tube(0.064, 0.064, 0.025, 6), 0xffffff, { at: [0, -0.29, 0] }); }],
  spacesuit: [(m) => { m.add(tube(0.19, 0.265, 0.42, 12), 0xffffff, { low: 0xc4cee4, speck: 0.02 }); m.add(tube(0.17, 0.2, 0.05, 12), 0xff8a4a, { at: [0, 0.37, 0] }); m.add(tube(0.268, 0.268, 0.05, 12), 0x5a6690, { at: [0, 0.0, 0] }); m.add(box(0.2, 0.13, 0.05), 0x8a96b4, { low: 0x5a6690, at: [0, 0.2, 0.225], turn: [-0.18, 0, 0] }); for (const [x, c] of [[-0.06, 0xff5a5a], [0, 0xffd23f], [0.06, 0x5af08a]]) m.add(ball(0), c, { at: [x, 0.215, 0.253], size: 0.022, speck: 0 }); m.add(tor(0.07, 0.014, 9, PI), 0xff8a4a, { at: [0.14, 0.12, 0.215], turn: [0, 0.4, -1.4] }); }, (m) => { m.add(tube(0.082, 0.074, 0.29, 8), 0xffffff, { at: [0, -0.28, 0], low: 0xd4dcee, speck: 0.02 }); m.add(tube(0.084, 0.082, 0.045, 8), 0xff8a4a, { at: [0, -0.14, 0] }); m.add(tube(0.08, 0.08, 0.04, 8), 0x5a6690, { at: [0, -0.3, 0] }); }],
};
// one leg, and what hangs from the hips for a skirt
const leg = (m, c, low = c) => m.add(tube(0.085, 0.075, 0.3, 6), c, { low, at: [0, -0.3, 0] });
const LEGS = {
  plaintrousers: [(m) => { const c = dyed('legs'); leg(m, c, shade(c)); }], plainshorts: [(m) => { const c = dyed('legs'); m.add(tube(0.062, 0.058, 0.2, 6), SKIN, { at: [0, -0.3, 0] }); m.add(tube(0.09, 0.103, 0.18, 7), c, { low: shade(c), at: [0, -0.17, 0] }); }],
  plainskirt: [(m) => m.add(tube(0.062, 0.058, 0.3, 6), SKIN, { at: [0, -0.3, 0] }), (m) => { const c = dyed('legs'); m.add(tube(0.215, 0.32, 0.26, 14), c, { low: shade(c), at: [0, -0.22, 0] }); }],
  brownpants: [(m) => leg(m, 0x5b4a6a)], jeans: [(m) => { leg(m, 0x4a7ac0, 0x35609e); m.add(tube(0.082, 0.082, 0.05, 6), 0x9ac0ec, { at: [0, -0.3, 0] }); }], suitpants: [(m) => { leg(m, 0x3f4a6a, 0x2c3450); m.add(box(0.012, 0.28, 0.01), 0x6a78a4, { at: [0, -0.16, 0.08] }); }],
  spacepants: [(m) => { m.add(tube(0.1, 0.092, 0.3, 8), 0xffffff, { low: 0xc4cee4, at: [0, -0.3, 0], speck: 0.02 }); m.add(tube(0.101, 0.101, 0.05, 8), 0xff8a4a, { at: [0, -0.2, 0] }); }],
  shorts: [(m) => { m.add(tube(0.062, 0.058, 0.2, 6), SKIN, { at: [0, -0.3, 0] }); m.add(tube(0.09, 0.105, 0.16, 6), 0x5ab84a, { low: 0x3f9a3c, at: [0, -0.15, 0] }); }],
  pinkskirt: [(m) => { m.add(tube(0.062, 0.058, 0.3, 6), SKIN, { at: [0, -0.3, 0] }); m.add(tube(0.066, 0.064, 0.09, 6), 0xffffff, { at: [0, -0.3, 0] }); }, (m) => { m.add(tube(0.215, 0.34, 0.24, 14), 0xff8ac0, { low: 0xe85a9a, at: [0, -0.2, 0] }); m.add(tube(0.336, 0.345, 0.035, 14), 0xffffff, { at: [0, -0.2, 0] }); }],
};
const FEET = {
  plainshoes(m) { const c = dyed('feet'); m.add(box(0.14, 0.085, 0.225), c, { low: shade(c), at: [0, -0.36, 0.035] }); m.add(box(0.15, 0.035, 0.245), 0xf4efe4, { at: [0, -0.418, 0.037] }); },
  plainboots(m) { const c = dyed('feet'); m.add(tube(0.092, 0.088, 0.15, 8), c, { low: shade(c), at: [0, -0.34, 0] }); m.add(tube(0.098, 0.098, 0.03, 8), shade(c, 0.6), { at: [0, -0.2, 0] }); m.add(box(0.15, 0.1, 0.245), c, { low: shade(c), at: [0, -0.365, 0.035] }); m.add(box(0.16, 0.035, 0.26), shade(c, 0.45), { at: [0, -0.42, 0.037] }); },
  brownboots(m) { m.add(box(0.15, 0.13, 0.24), 0x6e4028, { at: [0, -0.375, 0.035] }); },
  sneakers(m) { m.add(box(0.145, 0.09, 0.23), 0xf0483c, { low: 0xc8302c, at: [0, -0.355, 0.035] }); m.add(box(0.155, 0.045, 0.25), 0xffffff, { at: [0, -0.418, 0.04] }); m.add(box(0.08, 0.02, 0.09), 0xffffff, { at: [0, -0.305, 0.07] }); },
  sandals(m) { m.add(ball(1), SKIN, { at: [0, -0.38, 0.05], size: [0.065, 0.045, 0.11] }); m.add(box(0.145, 0.04, 0.25), 0xa8683a, { at: [0, -0.42, 0.04] }); for (const z of [0.0, 0.1]) m.add(box(0.15, 0.06, 0.035), 0xd8905a, { at: [0, -0.375, z] }); },
  smartshoes(m) { m.add(box(0.13, 0.1, 0.15), 0x2a2438, { at: [0, -0.37, 0] }); m.add(ball(1), 0x3a3450, { low: 0x2a2438, at: [0, -0.395, 0.1], size: [0.075, 0.05, 0.11], speck: 0.02 }); m.add(box(0.14, 0.03, 0.27), 0x1f1a30, { at: [0, -0.425, 0.045] }); },
  spaceboots(m) { m.add(tube(0.105, 0.105, 0.09, 9), 0xffffff, { low: 0xc4cee4, at: [0, -0.34, 0] }); m.add(box(0.175, 0.1, 0.27), 0xffffff, { low: 0xc4cee4, at: [0, -0.36, 0.04] }); m.add(box(0.19, 0.05, 0.295), 0x5a6690, { at: [0, -0.415, 0.045] }); m.add(box(0.18, 0.035, 0.09), 0xff8a4a, { at: [0, -0.315, 0.08] }); },
};

// ---- hair and faces. The head is a ball with its middle at 0.2. `hatted`: there is a hat, so nothing may stand up through it
const dome = (m, c, r = 0.225, deep = 1.75, at = 0.225) => m.add(new THREE.SphereGeometry(r, 10, 5, 0, PI * 2, 0, deep), c, { at: [0, at, -0.02], turn: [BODY ? -0.34 : 0, 0, 0] }); // tipped back, to show the forehead
// lumps all over the head but the face
const lumps = (m, c, n, r, size, top) => { for (let i = 0; i < n; i++) { const v = 1 - (1.45 * (i + 0.5)) / n, s = Math.sqrt(1 - v * v), a = i * 2.39996, x = Math.sin(a) * s, z = Math.cos(a) * s; if ((z > 0.25 && v < 0.55) || v > top) continue; m.add(ball(1), c, { at: [x * r, 0.23 + v * r, z * r - 0.02], size: size * (i % 3 ? 1 : 1.12), lump: 0.06, speck: 0.05 }); } };
// a curtain of hair round the back and sides, open at the face
const curtain = (m, c, low, r, end, open) => { for (const s of [1, -1]) m.add(new THREE.CylinderGeometry(r, r * (s > 0 ? 1.03 : 0.93), 0.27 - end, 14, 2, true, open, PI * 2 - open * 2), s > 0 ? c : low, { low, at: [0, (0.27 + end) / 2, -0.02], size: [s, 1, 1] }); for (const s of [-1, 1]) m.add(tube1(0.026, 0.034, 0.27 - end, 6), c, { low, at: [s * Math.sin(open) * r, end, Math.cos(open) * r - 0.02] }); };
const HAIR = {
  none() {}, short(m, c) { dome(m, c); }, cropped(m, c) { dome(m, c, 0.216, 1.5, 0.215); },
  curly(m, c, d, h) { dome(m, c); lumps(m, c, 44, 0.215, 0.066, h ? 0.02 : 2); }, afro(m, c, d, h) { dome(m, c); lumps(m, c, 40, h ? 0.24 : 0.27, h ? 0.1 : 0.13, h ? -0.08 : 2); },
  bob(m, c, d) { dome(m, c, 0.236); curtain(m, c, d, 0.234, 0.02, 0.95); },
  long(m, c, d) { dome(m, c, 0.232); curtain(m, c, d, 0.23, -0.04, 1); m.add(ball(1), c, { low: d, at: [0, 0.03, -0.155], size: [0.205, 0.22, 0.1] }); },
  ponytail(m, c, d) { dome(m, c); m.add(ball(1), 0xf0503f, { at: [0, 0.26, -0.255], size: [0.05, 0.05, 0.035] }); m.add(ball(1), c, { at: [0, 0.23, -0.31], size: [0.075, 0.08, 0.07] }); m.add(tube1(0.075, 0.025, 0.27, 7), c, { low: d, at: [0, -0.05, -0.33], turn: [0.06, 0, 0] }); },
  bun(m, c, d, h) { dome(m, c); m.add(ball(1), c, { low: d, at: h ? [0, 0.12, -0.26] : [0, 0.47, -0.08], size: 0.1, lump: 0.05 }); },
  braids(m, c, d) { dome(m, c); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) m.add(ball(1), c, { low: d, at: [s * (0.215 + i * 0.006), 0.13 - i * 0.062, 0.035 + i * 0.016], size: [0.046, 0.044, 0.046] }); m.add(ball(0), 0xffc83a, { at: [s * 0.246, -0.165, 0.112], size: 0.032 }); m.add(cone(0.036, 0.075, 6), c, { low: d, at: [s * 0.248, -0.17, 0.115], turn: [PI, 0, 0] }); } },
  locs(m, c, d) { dome(m, c, 0.23); for (let i = 0; i < 13; i++) { const a = 0.95 + (i / 12) * (PI * 2 - 1.9), n = i % 3; m.add(tube1(0.036, 0.026, 0.27 + n * 0.035, 6), c, { low: d, at: [Math.sin(a) * 0.222, -0.03 - n * 0.035, Math.cos(a) * 0.222 - 0.02], turn: [0, 0, 0] }); m.add(ball(0), c, { at: [Math.sin(a) * 0.205, 0.25, Math.cos(a) * 0.205 - 0.02], size: 0.042 }); } },
  mohawk(m, c, d, h) { dome(m, shade(c, 0.8), 0.214, 1.35, 0.213); if (!h) for (let i = 0; i < 8; i++) { const a = -0.75 + i * 0.32; m.add(cone(0.06, 0.2 - Math.abs(i - 3) * 0.013, 5), c, { low: d, at: [0, 0.215 + Math.cos(a) * 0.19, -Math.sin(a) * 0.19 - 0.01], turn: [-a, 0, 0] }); } },
};
const jaw = (m, c, d, r, from, len, side) => m.add(new THREE.SphereGeometry(r, 14, 6, PI / 2 - side, side * 2, from, len), c, { low: d, at: [0, 0.2, -0.004] });
const tache = (m, c) => { for (const s of [-1, 1]) m.add(ball(1), c, { at: [s * 0.036, 0.122, 0.192], size: [0.044, 0.018, 0.022], turn: [0, s * 0.2, s * -0.3] }); };
const BEARD = { none() {}, mustache: tache, goatee(m, c, d) { tache(m, c); m.add(ball(1), c, { low: d, at: [0, 0.055, 0.15], size: [0.05, 0.05, 0.045] }); }, short(m, c, d) { jaw(m, c, d, 0.219, 2.02, 0.85, 1.5); tache(m, c); }, full(m, c, d) { jaw(m, c, d, 0.228, 1.98, 0.95, 1.55); m.add(ball(1), c, { low: d, at: [0, 0.045, 0.1], size: [0.155, 0.12, 0.1], lump: 0.05 }); tache(m, c); } };
function headOf(m, l, w) {
  m.add(ball(2), SKIN, { at: [0, 0.2, 0], size: [0.21, 0.21, 0.2], speck: 0.01 }); const c = TINTS[w.tint][1], d = shade(c, 0.8); if (l.hat === 'spacehelmet') HAIR[w.hair === 'none' ? 'none' : 'cropped'](m, c); else HAIR[w.hair](m, c, d, l.hat !== 'nohat'); BEARD[w.beard](m, c, d);
  // eyes with a color are a little larger, with a dark middle and a glint, so that the color can be seen
  for (const s of [-1, 1]) if (w.eyes === 'dark') m.add(ball(1), EYES.dark[1], { at: [s * 0.078, 0.2, 0.185], size: [0.024, 0.036, 0.02] }); else { m.add(ball(2), EYES[w.eyes][1], { at: [s * 0.078, 0.2, 0.18], size: [0.032, 0.043, 0.023], speck: 0 }); m.add(ball(1), 0x1a1420, { at: [s * 0.078, 0.198, 0.192], size: [0.016, 0.024, 0.016], speck: 0 }); m.add(ball(0), 0xffffff, { at: [s * 0.078 + 0.011, 0.215, 0.204], size: 0.008, speck: 0 }); }
  HAT[l.hat](m); FACE[l.face](m);
}
// draw as this person, then go back to nobody in particular, so that the pictures of clothes are not changed by it
const as = (w, fn) => { SKIN = SKINS[w.skin][1]; DYE = w.dye; BODY = w.body; try { return fn(); } finally { SKIN = SKINS.sand[1]; DYE = SELF.dye; BODY = ''; } };
// for the pictures on the New Game page: a head by itself, and a plain piece of clothing in one color
export const headShape = (look, self) => as(self, () => { const m = new Mould(3); headOf(m, look, self); return m.done(); });
export const dyedShape = (id, dye, skin = SELF.skin) => as({ ...SELF, skin, dye: { ...SELF.dye, [CLOTHES[id].part]: dye } }, () => { const m = new Mould(3); wearlife[id](m); return m.done(); });

// `look` has one piece of clothing for each part (LOOK in items.js), and `self` is who wears it (SELF in selves.js)
export function explorer(material) {
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const piece = (fn, at) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), material); o.castShadow = true; o.position.set(...at); body.add(o); all.push([o, fn]); return o; };
  piece((m, l) => { TOP[l.top][0](m); LEGS[l.legs][1]?.(m); NECK[l.neck](m); fit(m); }, [0, 0.42, 0]);
  const pack = piece((m) => { m.add(box(0.32, 0.34, 0.17), 0xa9713f, { low: 0x855330, lump: 0.02 }); m.add(box(0.34, 0.1, 0.19), 0x8a5632, { at: [0, 0.15, 0] }); m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 7), 0xe8d9a8, { at: [0, 0.27, 0], turn: [0, 0, PI / 2] }); }, [0, 0.64, -0.26]);
  const tail = piece((m, l) => end(m, l.neck), [0.12, 0.84, -0.14]);
  const head = piece(headOf, [0, 0.88, 0]);
  const legs = [-1, 1].map((s) => piece((m, l) => { LEGS[l.legs][0](m); FEET[l.feet](m); }, [s * 0.115, 0.44, 0]));
  const arms = [-1, 1].map((s) => piece((m, l) => { TOP[l.top][1](m); m.add(ball(1), SKIN, { at: [0, -0.32, 0], size: 0.068 }); }, [s * 0.24, 0.8, 0]));
  const me = { root, body, pack, head, legs, arms, tail, dress(look, self = SELF) { const now = JSON.stringify([look, self]); if (now === me.worn) return; me.worn = now; arms.forEach((o, i) => (o.position.x = (i ? 1 : -1) * REACH[self.body])); for (const [o, fn] of all) { const m = new Mould(3); as(self, () => fn(m, look, self)); o.geometry.dispose(); o.visible = m.p.length > 0; o.geometry = o.visible ? m.done() : new THREE.BufferGeometry(); } } };
  me.dress(LOOK); return me;
}

// each piece by itself, for its picture. Nothing at all is a small red cross.
const cross = (m) => { for (const t of [PI / 4, -PI / 4]) m.add(box(0.5, 0.1, 0.08), 0xf0705a, { low: 0xd04a44, turn: [0, 0, t] }); };
const shift = (m, from, dx, dy = 0) => { for (let i = from; i < m.p.length; i += 3) { m.p[i] += dx; m.p[i + 1] += dy; } }, pair = (m, fn, gap) => { for (const s of [-1, 1]) { const n = m.p.length; fn(m); shift(m, n, s * gap); } };
export const wearlife = Object.fromEntries(Object.entries(CLOTHES).map(([id, { part }]) => [id, id.startsWith('no') ? cross : part === 'hat' ? HAT[id] : part === 'face' ? FACE[id] : part === 'neck' ? (m) => { NECK[id](m); const n = m.p.length; end(m, id); for (let i = n; i < m.p.length; i += 3) { m.p[i] += 0.1; m.p[i + 1] += 0.36; m.p[i + 2] += 0.2; } for (const a of [m.p]) for (let i = 0; i < a.length; i += 3) { const y = a[i + 1] - 0.4, z = a[i + 2], c = Math.cos(0.75), k = Math.sin(0.75) * (id === 'bowtie' ? 0 : 1); if (k) { a[i + 1] = y * c - z * k; a[i + 2] = y * k + z * c; } } } : part === 'top' ? (m) => { TOP[id][0](m); for (const s of [-1, 1]) { const n = m.p.length; TOP[id][1](m); const c = Math.cos(0.7), k = Math.sin(0.7) * s; for (let i = n; i < m.p.length; i += 3) { const x = m.p[i], y = m.p[i + 1]; m.p[i] = x * c - y * k + s * 0.17; m.p[i + 1] = x * k + y * c + 0.37; } } } : part === 'legs' ? (m) => { if (LEGS[id][1]) LEGS[id][1](m); else { pair(m, LEGS[id][0], 0.1); const c = { brownpants: 0x5b4a6a, jeans: 0x4a7ac0, shorts: 0x5ab84a, suitpants: 0x3f4a6a, spacepants: 0xffffff }[id] ?? dyed('legs'); m.add(box1(0.36, 0.09, 0.17), c, { at: [0, 0.03, 0] }); } } : (m) => pair(m, FEET[id], 0.12)]));
