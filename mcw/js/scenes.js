// The cut scenes: the walk in the park, and the two endings. Each is a set, some actors and a list of lines.
import * as THREE from '../lib/three.module.min.js';
import { S, B, BX, C, K, merge, litMaterial, fx, FX } from './kit.js';
import { creature } from './models.js';
const PI = Math.PI, lerp = THREE.MathUtils.lerp, ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mat = litMaterial({ roughness: 0.85 }), HUMP = 1.05;

function outdoors() {
  const L = [], win = [0xffe9a0, 0x9adcff, 0xfff4d0];
  L.push(BX(0x5a5f72, [6, -0.1, 0], [50, 0.2, 5]), BX(0xc8ccd8, [6, 0, -2.1], [50, 0.12, 1.6]), BX(0x62b848, [44, -0.08, 0], [26, 0.24, 16]), BX(0xe8d49a, [44, 0.05, 0], [26, 0.02, 2.4]), BX(0x4a5a48, [72, -0.09, 0], [32, 0.24, 16]));
  for (let x = -16; x < 31; x += 2.4) L.push(BX(0xf4f0d0, [x, 0.01, 0.6], [1.1, 0.02, 0.12]));
  const cols = [0xe88a6a, 0x7aa8d8, 0xf0c070, 0x9a8ad0, 0x78c0a8, 0xd87a9a];
  for (let i = 0; i < 13; i++) { const x = -16 + i * 3.5, h = 5 + ((i * 7) % 5) * 1.4, c = cols[i % 6]; L.push(B(c, [x, h / 2, -5], [3.2, h, 3], { b: 0.12 }), BX(0x40485c, [x, h, -5], [3.4, 0.2, 3.2])); for (let y = 1.4; y < h - 0.6; y += 1.3) for (const q of [-0.95, 0, 0.95]) L.push(BX(win[(i + Math.round(y) + q + 9 | 0) % 3], [x + q, y, -3.47], [0.55, 0.75, 0.06], { g: 0.35 })); }
  for (let i = 0; i < 5; i++) L.push(C(0x39404f, [-12 + i * 9, 1.6, -1.2], [0.05, 0.07, 3.2]), S(0xfff0b0, [-12 + i * 9, 3.3, -1.2], 0.2, { g: 1 }));
  const tree = (x, z, k = 1) => L.push(C(0x7a5030, [x, 0.8 * k, z], [0.16 * k, 0.24 * k, 1.7 * k]), S(0x3fa040, [x, 2.3 * k, z], [1.0 * k, 0.95 * k, 0.95 * k]), S(0x58c04c, [x - 0.5 * k, 2.0 * k, z + 0.35], 0.65 * k), S(0x4ab048, [x + 0.55 * k, 2.1 * k, z + 0.3], 0.62 * k));
  for (let i = 0; i < 9; i++) tree(32 + i * 3.1, -3.4 - (i % 3) * 1.3, 1 + (i % 2) * 0.25);
  for (let i = 0; i < 30; i++) { const x = 32 + ((i * 7.3) % 24), z = i % 2 ? -1.6 - (i % 5) * 0.2 : 1.7 + (i % 4) * 0.2; L.push(C(0x3a8a30, [x, 0.15, z], [0.02, 0.02, 0.26]), S([0xff6a9a, 0xffe050, 0xffffff][i % 3], [x, 0.32, z], [0.09, 0.07, 0.09], { g: 0.2 })); }
  L.push(BX(0xa8703c, [38, 0.5, -1.9], [1.8, 0.1, 0.5]), BX(0xa8703c, [38, 0.85, -2.12], [1.8, 0.4, 0.08]), BX(0x505868, [37.3, 0.25, -1.9], [0.1, 0.5, 0.4]), BX(0x505868, [38.7, 0.25, -1.9], [0.1, 0.5, 0.4]));
  // the mouth of the Cave
  for (let i = 0; i < 44; i++) { const a = (i / 43) * PI, r = 3 + (i % 3) * 0.9; L.push(B([0x5a5a66, 0x6c6878, 0x4a4856][i % 3], [68 + Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.2, -2.6 - (i % 2) * 0.8], [1.9, 1.7, 2.4], { b: 0.5, r: [i, i * 2, i] })); }
  L.push(S(0x050208, [68, 0.6, -3], [2.6, 2.9, 0.5]));
  for (const s of [-1, 1]) L.push(C(0x7a5030, [68 + s * 2.6, 0.9, -0.9], [0.06, 0.08, 1.7]), K(0xff9a30, [68 + s * 2.6, 1.95, -0.9], [0.17, 0.5], { g: 1.7 }));
  for (let i = 0; i < 8; i++) L.push(S(0xffffff, [-10 + i * 12, 10 + (i % 3), -16], [2.4, 0.8, 0.8], { g: 0.2 }), S(0xffffff, [-8.6 + i * 12, 10.6 + (i % 3), -16], [1.4, 0.9, 0.8], { g: 0.2 }));
  return L;
}
function chamber() {
  const L = [BX(0x3a2c44, [0, -0.15, 0], [40, 0.3, 14])];
  for (let i = 0; i < 80; i++) { const x = -16 + (i * 5.7) % 32, y = (i * 2.3) % 11; L.push(B([0x4a3654, 0x3c2c48, 0x5a4060][i % 3], [x, y, -5.5 - (i % 3) * 0.5], [2.6, 2.2, 2], { b: 0.5, r: [0, 0, i] })); }
  for (let i = 0; i < 20; i++) L.push(K(i % 3 ? 0xff70b0 : 0x70e0ff, [-14 + i * 1.5, 0.6, -3.6 - (i % 2)], [0.2, 1.2 + (i % 4) * 0.4], { n: 6, r: [0, 0, ((i % 5) - 2) * 0.14], g: 0.6 }));
  return L;
}

export class Scene {
  constructor(view, name) {
    this.v = view; this.name = name; this.t = 0; this.done = false; this.lights = [];
    const s = (this.scene = new THREE.Scene()), out = name === 'intro'; s.background = new THREE.Color(out ? 0x8ad0f4 : 0x140a1c); s.fog = new THREE.Fog(s.background, 16, 34);
    s.add(new THREE.HemisphereLight(0xffffff, out ? 0x80a070 : 0x503860, out ? 1.5 : 1.2)); const sun = new THREE.DirectionalLight(0xfff0d8, out ? 2.4 : 1.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; const c = sun.shadow.camera; c.left = -9; c.right = 9; c.top = 9; c.bottom = -4; this.sun = sun; s.add(sun, sun.target);
    const m = new THREE.Mesh(merge(out ? outdoors() : chamber()), mat); m.receiveShadow = m.castShadow = true; s.add(m); this.set = m;
    this.cam = new THREE.PerspectiveCamera(40, 1, 0.5, 80); this.cast = {}; this.points = view.points; view.scene.remove(view.points); s.add(view.points);
    this.lines = LINES[name]; this.len = this.lines[this.lines.length - 1][0] + 5; this.once = new Set();
  }
  actor(kind) { return (this.cast[kind] ??= (() => { const h = new THREE.Group(), c = creature(kind); h.add(c); h.userData = c.userData; h.userData.c = c; this.scene.add(h); return h; })()); }
  // walk = how fast the legs go, yaw = which way they face
  pose(kind, x, { y = 0, z = 0, yaw = 0, walk = 0, s = 1.25, roll = 0, cheer = 0, flash = 0 } = {}) {
    const o = this.actor(kind), P = o.userData.parts, t = this.t; o.visible = s > 0.01; o.position.set(x, y + (walk ? Math.abs(Math.sin(t * walk)) * 0.07 : 0) + (cheer ? Math.abs(Math.sin(t * 6 + x)) * cheer : 0), z); o.scale.setScalar(Math.max(0.01, s)); o.userData.yaw = lerp(o.userData.yaw ?? yaw, yaw, 0.14); o.rotation.set(0, o.userData.yaw, roll);
    this.v.t = t; this.v.walk(P, t * walk, walk ? 0.7 : 0); if (cheer) { P.armL.rotation.x = P.armR.rotation.x = -2.4; } if (P.wingL) { const f = Math.sin(t * 5) * 0.2; P.wingL.rotation.z = -f; P.wingR.rotation.z = f; } if (P.tail) P.tail.rotation.y = Math.sin(t * 4) * 0.35; o.userData.mat.userData.uFlash.value = flash; return o;
  }
  hide(...k) { for (const n of k) if (this.cast[n]) this.cast[n].visible = false; }
  at(t, f) { if (this.t >= t && !this.once.has(t)) { this.once.add(t); f(); } }
  update(dt) {
    this.t += dt; const { t, v } = this; this.lights = []; v.lights = []; v.t += dt;
    const shot = this[this.name](t); // returns [x, y, distance]
    const tall = v.h > v.w, d = shot[2] * (tall ? 1.55 : 1); this.cam.aspect = v.w / v.h; this.cam.updateProjectionMatrix(); this.cam.position.set(shot[0] + Math.sin(t * 0.4) * 0.8, shot[1] + 1 + Math.random() * v.shake * 0.3, d); this.cam.lookAt(shot[0], shot[1] + (tall ? 0.1 : 0), 0); this.cam.updateMatrixWorld(); this.cam.matrixWorldInverse.copy(this.cam.matrixWorld).invert(); v.shake = Math.max(0, v.shake - dt * 1.4);
    this.sun.position.set(shot[0] - 5, 11, 8); this.sun.target.position.set(shot[0], 0, 0);
    v.particles(dt); v.pmat.uniforms.k.value = (v.h * v.pr) / 26; const keep = v.cam; v.cam = this.cam; v.glow(dt, this.cam.position); v.cam = keep; v.r.render(this.scene, this.cam);
    if (t > this.len) this.done = true;
    const now = this.lines.filter((l) => l[0] <= t).pop(); return now ? now[1] : '';
  }
  end() { this.scene.remove(this.points); this.v.scene.add(this.points); this.set.geometry.dispose(); this.v.pl.fill(0); this.v.flashes = []; this.v.shake = 0; this.v.fit = null; }

  intro(t) {
    const v = this.v, say = (e) => this.sound?.(e);
    if (t < 9.6) { // the city, then the park
      const park = t > 4.6, x = park ? 33 + (t - 4.6) * 1.5 : -6 + t * 1.7;
      const z = park ? 0 : -1.95, y = park ? 0 : 0.06; this.pose('morgan', x - 0.7, { yaw: 1.0, walk: 9, z: z + 0.3, y }); this.pose('charlie', x + 0.7, { yaw: 0.9, walk: 9, z, y }); return [x + 0.4, 1.3, park ? 7.2 : 5.6];
    }
    const X = 40.5;
    if (t < 16) { // Harrumph!
      const k = ease((t - 9.9) / 0.7), run = ease((t - 13.4) / 2.6);
      const hx = X + 5.5 - k * 2.6 + run * 11, hy = Math.sin(Math.min(1, Math.max(0, (t - 9.9) / 0.7)) * PI) * 2.6;
      this.pose('harrumph', hx, { y: hy, yaw: t < 13.2 ? -0.7 : 1.1, walk: t > 13.4 ? 12 : 0, s: HUMP }); this.at(10.6, () => { v.shake = 0.9; v.spark(X + 2.9, 0.2, 0xd8c090, { n: 40, v: 5, z: 0.4 }); say('stomp'); });
      const held = t > 12.4, g = ease((t - 12) / 0.5); this.at(12, () => say('escape'));
      this.pose('charlie', lerp(X + 0.7, hx - 0.1, g), { y: held ? 2.55 * g : 0, yaw: held ? -0.2 : 0.9, roll: held ? Math.sin(t * 12) * 0.25 : 0, cheer: held ? 0.08 : 0, z: g * 0.5 });
      this.pose('morgan', X - 0.7 - (t > 10.5 && t < 13.6 ? 0.4 : 0) + ease((t - 14.2) / 2) * 6, { yaw: 1.0, walk: t > 14.2 ? 14 : 0, z: 0.3, y: t > 10.6 && t < 11 ? Math.sin((t - 10.6) / 0.4 * PI) * 0.6 : 0 }); return [X + 1.6 + run * 4, 1.5, 8];
    }
    // into the Cave
    for (const s of [-1, 1]) { v.light(68 + s * 2.6, 2, 0xff8a30, 5, 0.9 + Math.sin(t * 13 + s) * 0.2, -0.6); if (Math.random() < 0.4) v.spark(68 + s * 2.6, 2.1, 0xffa040, { n: 1, v: 0.4, up: 1.4, g: -1, life: 0.5, z: -0.8 }); }
    const q = ease((t - 16) / 2.2), go = ease((t - 21.2) / 1.6), hx = 62 + q * 6, back = ease((t - 18.2) / 1.2);
    this.pose('harrumph', hx, { z: -back * 2.8, yaw: back > 0 ? PI : 1.1, walk: 12, s: back >= 1 ? 0 : HUMP }); this.pose('charlie', hx, { y: 2.5, z: 0.4 - back * 2.8, yaw: 0, roll: Math.sin(t * 12) * 0.25, s: back >= 1 ? 0 : 1.25 }); this.at(19.4, () => say('chaser'));
    const mx = 60.5 + ease((t - 18.4) / 1.8) * 7.5; this.pose('morgan', mx, { yaw: go > 0 ? PI : t > 20.2 ? 0.2 : 1.0, walk: t > 18.4 && t < 20.2 || go > 0 ? 13 : 0, z: 0.8 - go * 3.6, s: go >= 1 ? 0 : 1.25 }); return [67, 1.8, 9.5 - go * 3];
  }
  // the spell breaking: a burst of light, and a dragon is a person
  change(from, to, x, t0, o = {}) {
    const t = this.t, v = this.v; if (t < t0) { this.pose(from, x, { ...o, flash: Math.max(0, t - t0 + 1.4) * 0.6 * (0.6 + Math.sin(t * 30) * 0.4) }); if (t > t0 - 1.6) { v.light(x, 1, 0xfff0b0, 5, 1.4, 1); v.spark(x, 0.8, 0xffe890, { n: 1, v: 2.4, up: 1, g: -1, life: 0.6, z: 0.6 }); } this.hide(to); return; }
    this.at(t0 + x * 1e-4, () => { v.spark(x, 1, 0xfff4c0, { n: 70, v: 8, life: 1.1, z: 0.8 }); v.flash(x, 1, 0xfff0c0, 9, 3, 0.9); v.shake = 0.4; this.sound?.('waffle'); }); this.hide(from); this.pose(to, x, { ...o, s: 1.25 * Math.min(1, 0.6 + (t - t0) * 1.6), flash: Math.max(0, 0.9 - (t - t0)) });
  }
  ending(t) {
    const v = this.v, off = ease((t - 2.6) / 2.4);
    this.pose('harrumph', 2.6 + off * 13, { yaw: off > 0 ? 1.1 : -0.6, roll: off > 0 ? -off * 14 : Math.sin(t * 16) * 0.05, y: off > 0 ? 0.3 : 0, s: off >= 1 ? 0 : HUMP });
    const meet = ease((t - 4.2) / 1.6), near = t > 4.2 && t < 5.8; const m = { yaw: t > 13 ? 0.35 : 0.9, walk: near ? 9 : 0, cheer: t > 11.4 && t < 14.6 ? 0.25 : 0 }, c = { yaw: t > 13 ? -0.35 : -0.9, walk: near ? 9 : 0, cheer: m.cheer };
    this.change('morgan', 'morganHuman', -3 + meet * 2.2, 9.6, m); this.change('charlie', 'charlieHuman', 5 - meet * 4.2, 10, c); return [0.3, 1.3, 7 - ease((t - 6) / 3)];
  }
  superEnding(t) {
    const v = this.v, away = ease((t - 6.6) / 3);
    if (t < 7) { this.pose('harrumph', 1.8, { yaw: -0.4, roll: Math.sin(t * 20) * 0.05 * Math.min(1, t / 3), s: HUMP, flash: Math.max(0, t - 4) * 0.25 * (0.6 + Math.sin(t * 28) * 0.4) }); this.hide('mum', 'dad'); if (t > 3.6) v.spark(1.8, 1.4, 0xff4080, { n: 1, v: 3, g: -1, life: 0.6, z: 0.8 }); v.light(1.8, 1.4, 0xff4080, 6, Math.max(0, t - 3) * 0.4, 1); }
    else { this.at(7, () => { v.spark(1.8, 1.4, 0xffe0f0, { n: 110, v: 10, life: 1.3, z: 0.8 }); v.flash(1.8, 1.4, 0xffffff, 14, 3, 1.1); v.shake = 0.9; this.sound?.('bossDead'); }); this.hide('harrumph'); const o = { yaw: t > 13 ? -0.2 : -0.7, cheer: t > 18 ? 0.2 : 0, flash: Math.max(0, 0.9 - (t - 7)) }; this.pose('mum', 1.5, o); this.pose('dad', 2.6, { ...o, z: -0.2 }); }
    if (t > 7 && away < 1) this.pose('chaser', 2 + away * 7, { y: 2.6 + away * 6, s: 1.5 * (1 - away * 0.5), roll: t * 3 }); else this.hide('chaser');
    const m = { yaw: 0.8, cheer: t > 18 ? 0.25 : 0 }; this.change('morgan', 'morganHuman', -1.6 + ease((t - 14) / 2) * 0.7, 13.2, m); this.change('charlie', 'charlieHuman', -3 + ease((t - 14) / 2) * 0.8, 13.6, m); return [0.2, 1.3, 7.4 - ease((t - 9) / 4) * 0.8];
  }
}
const LINES = {
  intro: [[0.2, 'Morgan and Charlie: two happy-go-lucky dragons living in the city.'], [4.8, 'One fine day they go for a walk in the park.'], [10.6, 'HARRUMPH, THE QUILL PIG!'], [12.4, 'Charlie is snatched away…'], [16.2, '…and carried off into the Cave.'], [19.6, 'A hundred levels down. Hold on, Charlie!']],
  ending: [[0.3, 'Harrumph is beaten!'], [4.2, 'Morgan! Charlie! Together again.'], [7.6, 'Then the magic comes undone…'], [10.6, 'Morgan and Charlie were human all along.'], [15, 'But whoever cast the spell took Morgan’s parents too…'], [19.4, 'Find the magic waffle, and finish in Super Mode, to find them.']],
  superEnding: [[0.3, 'Harrumph is beaten! But wait…'], [3.6, 'Something else has been in control all along.'], [7.8, 'Harrumph was Morgan’s parents!'], [11, 'Whatever controlled them is gone, and the spell goes with it.'], [15, 'Morgan is human again, with Mom, Dad and Charlie.'], [19, 'Time to finish that walk.']],
};
