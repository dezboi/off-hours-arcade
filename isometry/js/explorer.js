// The explorer, and every piece of clothing there is to wear. Legs, arms and head are separate so they can move.
// Each kind of clothing is drawn by the same few lines on the explorer and in its picture for the stores. Names and prices are in items.js.
import * as THREE from '../lib/three.module.min.js';
import { Mould, ball, tube, cone, box } from './models.js';
import { CLOTHES, LOOK } from './items.js';

const PI = Math.PI, SKIN = 0xe9b48c, STRAW = 0xe2be72, STRAW2 = 0xc4954c, tor = (r, t, n = 14, arc = PI * 2) => new THREE.TorusGeometry(r, t, 5, n, arc), flat = [PI / 2, 0, 0];
const around = (n, r, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; fn(Math.sin(a) * r, Math.cos(a) * r, i, a); } };
// hats sit on the head: its middle is at 0.2, and its top at 0.42
const HAT = {
  nohat() {},
  strawhat(m) { m.add(tube(0.17, 0.21, 0.15, 9), 0xd9b264, { low: STRAW2, at: [0, 0.31, 0] }); m.add(tube(0.34, 0.36, 0.035, 12), STRAW, { low: STRAW2, at: [0, 0.29, 0] }); m.add(tube(0.212, 0.215, 0.05, 9), 0xc8443a, { at: [0, 0.322, 0] }); },
  ballcap(m) { m.add(new THREE.SphereGeometry(0.236, 12, 5, 0, PI * 2, 0, 1.45), 0xf0503f, { low: 0xc8342c, at: [0, 0.24, 0] }); m.add(tube(0.17, 0.17, 0.03, 12), 0xc8342c, { at: [0, 0.255, 0.2], size: [1.05, 1, 1] }); m.add(box(0.13, 0.1, 0.03), 0xffffff, { at: [0, 0.345, 0.2], turn: [-0.42, 0, 0] }); m.add(ball(0), 0xffffff, { at: [0, 0.475, 0], size: 0.03 }); },
  bobblehat(m) { m.add(new THREE.SphereGeometry(0.24, 12, 6, 0, PI * 2, 0, 1.4), 0x3fae8c, { low: 0x2a8a70, at: [0, 0.27, -0.01], size: [1, 1.15, 1] }); m.add(tube(0.245, 0.25, 0.08, 12), 0xffffff, { low: 0xe4ecf0, at: [0, 0.26, -0.01] }); m.add(tube(0.222, 0.238, 0.045, 12), 0xffe08a, { at: [0, 0.375, -0.01] }); m.add(ball(1), 0xffffff, { at: [0, 0.59, -0.01], size: 0.085, lump: 0.1, speck: 0.04 }); },
  beret(m) { m.add(ball(2), 0x9a5ad0, { low: 0x7038a8, at: [0.05, 0.38, -0.02], size: [0.29, 0.09, 0.28], turn: [0, 0, -0.2] }); m.add(tube(0.205, 0.215, 0.05, 12), 0x7038a8, { at: [0, 0.31, -0.01] }); m.add(tube(0.012, 0.016, 0.06, 5), 0x7038a8, { at: [0.07, 0.46, -0.02], turn: [0, 0, -0.3] }); },
  flowercrown(m) { m.add(tor(0.222, 0.03, 16), 0x4f9e3e, { low: 0x3a8038, at: [0, 0.32, -0.01], turn: flat }); around(9, 0.235, (x, z, i, a) => { const c = [0xff6a9a, 0xffffff, 0xffd23f][i % 3]; for (let k = 0; k < 5; k++) { const b = (k / 5) * PI * 2; m.add(ball(0), c, { at: [x + Math.cos(a) * Math.sin(b) * 0.036, 0.34 + Math.cos(b) * 0.036, z - 0.01 - Math.sin(a) * Math.sin(b) * 0.036], size: 0.027 }); } m.add(ball(0), i % 3 === 2 ? 0xff8a3a : 0xffc83a, { at: [x * 1.1, 0.34, z * 1.1 - 0.01], size: 0.024 }); }); },
  cowboyhat(m) { m.add(tube(0.15, 0.21, 0.2, 10), 0xa8683a, { low: 0x84492a, at: [0, 0.3, 0] }); m.add(box(0.05, 0.05, 0.24), 0x84492a, { at: [0, 0.5, 0] }); m.add(tube(0.34, 0.33, 0.03, 14), 0xa8683a, { low: 0x84492a, at: [0, 0.29, 0], size: [0.92, 1, 1.05] }); for (const s of [-1, 1]) m.add(box(0.07, 0.035, 0.5), 0xb87846, { at: [s * 0.32, 0.345, 0], turn: [0, 0, s * 0.75] }); m.add(tube(0.205, 0.213, 0.045, 10), 0x4a2c20, { at: [0, 0.32, 0] }); m.add(ball(0), 0xffd23f, { at: [0, 0.345, 0.21], size: 0.032 }); },
  tophat(m) { m.add(tube(0.21, 0.195, 0.36, 14), 0x3a3450, { low: 0x2a2440, at: [0, 0.3, 0], speck: 0.02 }); m.add(tube(0.32, 0.32, 0.03, 16), 0x3a3450, { at: [0, 0.29, 0], speck: 0.02 }); m.add(tube(0.202, 0.202, 0.07, 14), 0xd8485a, { at: [0, 0.322, 0] }); m.add(tube(0.213, 0.213, 0.012, 14), 0x4a4468, { at: [0, 0.655, 0] }); },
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
  bluecoat: [(m) => { m.add(tube(0.17, 0.25, 0.42, 8), 0x2f7fd0, { low: 0x1f5aa6 }); belt(m); }, (m) => sleeve(m, 0x2f7fd0, 0x1f5aa6)],
  stripytop: [(m) => { for (let i = 0; i < 6; i++) m.add(tube(0.243 - (i + 1) * 0.0123, 0.243 - i * 0.0123, 0.07, 10), i % 2 ? 0xffffff : 0xe8485a, { at: [0, i * 0.07, 0] }); m.add(tube(0.25, 0.245, 0.04, 10), 0xb8303f, { at: [0, -0.015, 0] }); }, (m) => { for (let i = 0; i < 4; i++) m.add(tube(0.0625 + i * 0.0025, 0.06 + i * 0.0025, 0.07, 6), i % 2 ? 0xffffff : 0xe8485a, { at: [0, -0.28 + i * 0.07, 0] }); }],
  flowershirt: [(m) => { m.add(tube(0.17, 0.26, 0.42, 8), 0x2ac0b0, { low: 0x1a9aa0 }); for (const [a, y, c] of [[0.3, 0.26, 0xffe04a], [-0.35, 0.16, 0xff7ab0], [0.45, 0.07, 0xffffff], [-0.7, 0.3, 0xffffff], [1.2, 0.2, 0xff7ab0], [-1.4, 0.1, 0xffe04a], [2.1, 0.12, 0xffffff], [-2.2, 0.1, 0xff7ab0]]) { const r = 0.262 - y * 0.2; for (let k = 0; k < 4; k++) m.add(ball(0), c, { at: [Math.sin(a + (k % 2 ? (k - 2) * 0.13 : 0)) * r, y + (k % 2 ? 0 : (k - 1) * 0.034), Math.cos(a + (k % 2 ? (k - 2) * 0.13 : 0)) * r], size: 0.028 }); m.add(ball(0), 0xff8a3a, { at: [Math.sin(a) * (r + 0.015), y, Math.cos(a) * (r + 0.015)], size: 0.018 }); } }, (m) => { m.add(tube(0.056, 0.055, 0.18, 6), SKIN, { at: [0, -0.28, 0] }); m.add(tube(0.072, 0.082, 0.15, 6), 0x2ac0b0, { low: 0x1a9aa0, at: [0, -0.15, 0] }); m.add(ball(0), 0xffe04a, { at: [0, -0.09, 0.075], size: 0.026 }); }],
  raincoat: [(m) => { m.add(tube(0.17, 0.3, 0.56, 10), 0xffd62e, { low: 0xf0a818, at: [0, -0.14, 0] }); m.add(tube(0.16, 0.19, 0.06, 10), 0xffe676, { at: [0, 0.37, 0] }); m.add(box(0.03, 0.5, 0.02), 0xe09a18, { at: [0, 0.11, 0.245], turn: [-0.23, 0, 0] }); for (let i = 0; i < 3; i++) m.add(ball(0), 0x3a6ac0, { at: [0.05, 0.02 + i * 0.13, 0.274 - i * 0.03], size: 0.024 }); }, (m) => { sleeve(m, 0xffd62e, 0xf0a818); m.add(tube(0.072, 0.075, 0.04, 6), 0xffe676, { at: [0, -0.28, 0] }); }],
  starjacket: [(m) => { m.add(tube(0.17, 0.25, 0.42, 8), 0x5a3ab0, { low: 0x3a2480 }); m.add(tube(0.25, 0.25, 0.05, 10), 0xffc83a, { at: [0, -0.01, 0] }); m.add(box(0.022, 0.38, 0.02), 0xffc83a, { at: [0, 0.22, 0.215], turn: [-0.19, 0, 0] }); for (const [a, y] of [[0.45, 0.28], [-0.5, 0.15], [0.5, 0.1], [-1.3, 0.28], [1.4, 0.18], [2.4, 0.08], [-2.4, 0.09]]) { const r = 0.252 - y * 0.19; for (const t of [0, PI / 2]) m.add(box(0.08, 0.024, 0.02), 0xffe88a, { at: [Math.sin(a) * r, y, Math.cos(a) * r], turn: [0, a, t] }); } }, (m) => { sleeve(m, 0xf4f0ff, 0xd8ccf4); m.add(tube(0.068, 0.068, 0.04, 6), 0xffc83a, { at: [0, -0.28, 0] }); }],
  suitjacket: [(m) => { m.add(tube(0.17, 0.25, 0.44, 8), 0x3f4a6a, { low: 0x2c3450, at: [0, -0.02, 0] }); m.add(box(0.12, 0.22, 0.03), 0xffffff, { at: [0, 0.29, 0.187], turn: [-0.19, 0, 0] }); m.add(box(0.045, 0.2, 0.02), 0xe8384a, { at: [0, 0.29, 0.207], turn: [-0.19, 0, 0] }); for (const s of [-1, 1]) m.add(box(0.05, 0.25, 0.03), 0x566290, { at: [s * 0.075, 0.28, 0.197], turn: [-0.19, 0, s * -0.22] }); for (const y of [0.05, 0.12]) m.add(ball(0), 0xffd35a, { at: [0, y, 0.25 - y * 0.18], size: 0.02 }); }, (m) => { sleeve(m, 0x3f4a6a, 0x2c3450); m.add(tube(0.064, 0.064, 0.025, 6), 0xffffff, { at: [0, -0.29, 0] }); }],
};
// one leg, and what hangs from the hips for a skirt
const leg = (m, c, low = c) => m.add(tube(0.085, 0.075, 0.3, 6), c, { low, at: [0, -0.3, 0] });
const LEGS = {
  brownpants: [(m) => leg(m, 0x5b4a6a)], jeans: [(m) => { leg(m, 0x4a7ac0, 0x35609e); m.add(tube(0.082, 0.082, 0.05, 6), 0x9ac0ec, { at: [0, -0.3, 0] }); }], suitpants: [(m) => { leg(m, 0x3f4a6a, 0x2c3450); m.add(box(0.012, 0.28, 0.01), 0x6a78a4, { at: [0, -0.16, 0.08] }); }],
  shorts: [(m) => { m.add(tube(0.062, 0.058, 0.2, 6), SKIN, { at: [0, -0.3, 0] }); m.add(tube(0.09, 0.105, 0.16, 6), 0x5ab84a, { low: 0x3f9a3c, at: [0, -0.15, 0] }); }],
  pinkskirt: [(m) => { m.add(tube(0.062, 0.058, 0.3, 6), SKIN, { at: [0, -0.3, 0] }); m.add(tube(0.066, 0.064, 0.09, 6), 0xffffff, { at: [0, -0.3, 0] }); }, (m) => { m.add(tube(0.215, 0.34, 0.24, 14), 0xff8ac0, { low: 0xe85a9a, at: [0, -0.2, 0] }); m.add(tube(0.336, 0.345, 0.035, 14), 0xffffff, { at: [0, -0.2, 0] }); }],
};
const FEET = {
  brownboots(m) { m.add(box(0.15, 0.13, 0.24), 0x6e4028, { at: [0, -0.375, 0.035] }); },
  sneakers(m) { m.add(box(0.145, 0.09, 0.23), 0xf0483c, { low: 0xc8302c, at: [0, -0.355, 0.035] }); m.add(box(0.155, 0.045, 0.25), 0xffffff, { at: [0, -0.418, 0.04] }); m.add(box(0.08, 0.02, 0.09), 0xffffff, { at: [0, -0.305, 0.07] }); },
  sandals(m) { m.add(ball(1), SKIN, { at: [0, -0.38, 0.05], size: [0.065, 0.045, 0.11] }); m.add(box(0.145, 0.04, 0.25), 0xa8683a, { at: [0, -0.42, 0.04] }); for (const z of [0.0, 0.1]) m.add(box(0.15, 0.06, 0.035), 0xd8905a, { at: [0, -0.375, z] }); },
  smartshoes(m) { m.add(box(0.13, 0.1, 0.15), 0x2a2438, { at: [0, -0.37, 0] }); m.add(ball(1), 0x3a3450, { low: 0x2a2438, at: [0, -0.395, 0.1], size: [0.075, 0.05, 0.11], speck: 0.02 }); m.add(box(0.14, 0.03, 0.27), 0x1f1a30, { at: [0, -0.425, 0.045] }); },
};

// `look` has one piece of clothing for each part (LOOK in items.js)
export function explorer(material) {
  const root = new THREE.Group(), body = new THREE.Group(), all = []; root.add(body);
  const piece = (fn, at) => { const o = new THREE.Mesh(new THREE.BufferGeometry(), material); o.castShadow = true; o.position.set(...at); body.add(o); all.push([o, fn]); return o; };
  piece((m, l) => { TOP[l.top][0](m); LEGS[l.legs][1]?.(m); NECK[l.neck](m); }, [0, 0.42, 0]);
  const pack = piece((m) => { m.add(box(0.32, 0.34, 0.17), 0xa9713f, { low: 0x855330, lump: 0.02 }); m.add(box(0.34, 0.1, 0.19), 0x8a5632, { at: [0, 0.15, 0] }); m.add(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 7), 0xe8d9a8, { at: [0, 0.27, 0], turn: [0, 0, PI / 2] }); }, [0, 0.64, -0.26]);
  const tail = piece((m, l) => end(m, l.neck), [0.12, 0.84, -0.14]);
  const head = piece((m, l) => { m.add(ball(2), SKIN, { at: [0, 0.2, 0], size: [0.21, 0.21, 0.2], speck: 0.01 }); m.add(new THREE.SphereGeometry(0.225, 10, 5, 0, PI * 2, 0, 1.75), 0x6a3b26, { at: [0, 0.225, -0.02] }); for (const s of [-1, 1]) m.add(ball(1), 0x2a2030, { at: [s * 0.078, 0.2, 0.185], size: [0.024, 0.036, 0.02] }); HAT[l.hat](m); FACE[l.face](m); }, [0, 0.88, 0]);
  const legs = [-1, 1].map((s) => piece((m, l) => { LEGS[l.legs][0](m); FEET[l.feet](m); }, [s * 0.115, 0.44, 0]));
  const arms = [-1, 1].map((s) => piece((m, l) => { TOP[l.top][1](m); m.add(ball(1), SKIN, { at: [0, -0.32, 0], size: 0.068 }); }, [s * 0.24, 0.8, 0]));
  const me = { root, body, pack, head, legs, arms, tail, dress(look) { const now = JSON.stringify(look); if (now === me.worn) return; me.worn = now; for (const [o, fn] of all) { const m = new Mould(3); fn(m, look); o.geometry.dispose(); o.visible = m.p.length > 0; o.geometry = o.visible ? m.done() : new THREE.BufferGeometry(); } } };
  me.dress(LOOK); return me;
}

// each piece by itself, for its picture. Nothing at all is a small red cross.
const cross = (m) => { for (const t of [PI / 4, -PI / 4]) m.add(box(0.5, 0.1, 0.08), 0xf0705a, { low: 0xd04a44, turn: [0, 0, t] }); };
const shift = (m, from, dx, dy = 0) => { for (let i = from; i < m.p.length; i += 3) { m.p[i] += dx; m.p[i + 1] += dy; } }, pair = (m, fn, gap) => { for (const s of [-1, 1]) { const n = m.p.length; fn(m); shift(m, n, s * gap); } };
export const wearlife = Object.fromEntries(Object.entries(CLOTHES).map(([id, { part }]) => [id, id.startsWith('no') ? cross : part === 'hat' ? HAT[id] : part === 'face' ? FACE[id] : part === 'neck' ? (m) => { NECK[id](m); const n = m.p.length; end(m, id); for (let i = n; i < m.p.length; i += 3) { m.p[i] += 0.1; m.p[i + 1] += 0.36; m.p[i + 2] += 0.2; } for (const a of [m.p]) for (let i = 0; i < a.length; i += 3) { const y = a[i + 1] - 0.4, z = a[i + 2], c = Math.cos(0.75), k = Math.sin(0.75) * (id === 'bowtie' ? 0 : 1); if (k) { a[i + 1] = y * c - z * k; a[i + 2] = y * k + z * c; } } } : part === 'top' ? (m) => { TOP[id][0](m); for (const s of [-1, 1]) { const n = m.p.length; TOP[id][1](m); const c = Math.cos(0.7), k = Math.sin(0.7) * s; for (let i = n; i < m.p.length; i += 3) { const x = m.p[i], y = m.p[i + 1]; m.p[i] = x * c - y * k + s * 0.17; m.p[i + 1] = x * k + y * c + 0.37; } } } : part === 'legs' ? (m) => { if (LEGS[id][1]) LEGS[id][1](m); else { pair(m, LEGS[id][0], 0.1); const c = { brownpants: 0x5b4a6a, jeans: 0x4a7ac0, shorts: 0x5ab84a, suitpants: 0x3f4a6a }[id]; m.add(box(0.36, 0.09, 0.17), c, { at: [0, 0.03, 0] }); } } : (m) => pair(m, FEET[id], 0.12)]));
