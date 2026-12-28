// Draws the end of the game: the odd book, the ladders and the counter, Saturn's rings, and the parts of the fight with Kaiwan that move by themselves.
import * as THREE from '../lib/three.module.min.js';
import { beastShape } from './beasts.js';
import { BOOK, LADDER } from './spots.js';

const lerp = THREE.MathUtils.lerp, flat = (a, b, n = 48) => new THREE.RingGeometry(a, b, n).rotateX(-Math.PI / 2);
export const ENDSHAPES = ['oddcase', 'oddbook', 'ladder', 'hatch', 'counter', 'kaiwanarm', 'kaiwanring', 'ringshot', 'skyshard'];
export class EndStage {
  constructor(stage) {
    this.s = stage; this.v = stage.v; this.g = stage.g; this.waves = new Map(); this.marks = new Map(); const paint = (color, opacity) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.mats = { wave: paint(0xffe08a, 0.95), glow: paint(0xff9a4a, 0.45), mark: paint(0xff4a5e, 0.42), rim: paint(0xffe0a0, 0.9) }; this.shapes = { wave: flat(0.955, 1), glow: flat(0.86, 0.955), disc: new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), rim: flat(0.93, 1) };
  }
  // the bands of Saturn's rings, far below the crag
  sky() {
    if (this.rings) return this.rings; const pos = [], col = [], c = new THREE.Color(), N = 96, TONES = [0xf8dca0, 0xd8a870, 0xfff0c8, 0xb8845e, 0xe8c088, 0x9a6a78, 0xffe4b0, 0xc89868]; let r = 15;
    for (let k = 0; r < 120; k++) { const w = 1.1 + Math.abs(Math.sin(k * 2.3)) * 2.6, gap = k % 5 === 3 ? 1.3 : 0.12; c.set(TONES[k % 8]).multiplyScalar(0.62); for (let i = 0; i < N; i++) { const a = (i / N) * 6.2832, b = ((i + 1) / N) * 6.2832, P = (q, m) => [Math.sin(q) * m, 0, Math.cos(q) * m]; pos.push(...P(a, r), ...P(a, r + w), ...P(b, r + w), ...P(a, r), ...P(b, r + w), ...P(b, r)); for (let j = 0; j < 6; j++) col.push(c.r, c.g, c.b); } r += w + gap; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); this.rings = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); this.rings.position.set(32, -10.5, 30); this.rings.rotation.z = 0.05; this.rings.visible = false; this.v.scene.add(this.rings); return this.rings;
  }
  spot(s, o) {
    o.position.x += 0.5; const u = o.userData; if (s.type === BOOK) { const shelf = new THREE.Group(), book = this.s.mesh('oddbook'); book.position.set(0, 0.935, -0.1); shelf.add(this.s.mesh('oddcase'), book); o.add(this.s.mesh('ladder'), shelf); u.shelf = shelf; u.book = book; o.children[0].visible = s.on; }
    else if (s.type === LADDER) o.add(this.s.mesh('hatch')); else { const c = this.s.mesh('candle'); c.scale.setScalar(1.5); c.position.set(0, 0.81, 0.02); o.add(this.s.mesh('counter'), c); u.candle = c; }
  }
  come(b, o) { o.root?.scale.setScalar(1.25); const part = (n) => { const m = this.s.mesh(n, o.mat); o.body.add(m); return m; }; o.arms = [part('kaiwanarm'), part('kaiwanarm')]; o.arms.forEach((a, i) => a.position.set(i ? 0.86 : -0.86, 1.78, 0)); o.ring = part('kaiwanring'); o.ring.position.y = 1.35; o.pose = 0; }
  // how Kaiwan holds himself
  pose(b, o, dt) {
    const t = b.age, k = b.tell || 0, bound = b.mood === 'bound', up = b.mood === 'slam' ? k : b.mood === 'call' || b.mood === 'roar' ? Math.min(1, k * 2) : b.mood === 'rouse' ? 1 - k : 0, out = b.mood === 'aim' ? k : 0, low = b.mood === 'tired' ? 1 : 0;
    const x = bound ? 0.15 : -2.9 * up - 1.5 * out + (b.mood === 'charge' || b.mood === 'paw' ? 0.9 : 0) - 0.5 * low + Math.sin(t * 2) * 0.06, z = 0.22 + up * 0.25 + (b.mood === 'charge' ? 0.7 : 0), e = Math.min(1, dt * 12);
    o.arms.forEach((a, i) => { a.rotation.x = lerp(a.rotation.x, x, e); a.rotation.z = (i ? 1 : -1) * lerp(Math.abs(a.rotation.z), z, e); }); const lean = bound ? 0.28 : b.mood === 'charge' ? 0.4 : b.mood === 'paw' ? -0.22 * k : low ? 0.2 : up * -0.12; o.pose = lerp(o.pose, lean, e); o.body.rotation.x = o.pose; o.body.position.y = bound ? 0 : 0.12 + Math.sin(t * 2.2) * 0.06;
    o.spin = (o.spin || 0) + dt * (bound ? 0.15 : 1 + b.phase * 0.8 + (b.mood === 'aim' || b.mood === 'charge' ? 6 : 0)); o.ring.rotation.set(0.32, o.spin, 0.12, 'XZY'); if (b.dead) { const f = b.dead / b.kind.fade; o.body.rotation.x = -f * 0.9; o.body.rotation.z = 0; o.ring.scale.setScalar(1 + f * 2.4); o.ring.position.y = 1.35 - f * 0.8; }
  }
  draw(dt) {
    const g = this.g, T = this.s, rings = g.T?.boss ? this.sky() : this.rings; if (rings) { rings.visible = !!g.T?.boss; rings.rotation.y += dt * 0.004; }
    T.match(this.waves, g.waves || [], () => { const o = new THREE.Group(); o.add(new THREE.Mesh(this.shapes.wave, this.mats.wave), new THREE.Mesh(this.shapes.glow, this.mats.glow)); const up = new THREE.Mesh(this.shapes.wave, this.mats.wave); up.position.y = 0.16; o.add(up); return o; }); for (const [w, o] of this.waves) { o.position.set(w.x, w.y + 0.05, w.z); o.scale.set(w.r + 0.15, 1, w.r + 0.15); }
    T.match(this.marks, g.marks || [], () => { const o = new THREE.Group(), s = T.mesh('skyshard'); o.add(new THREE.Mesh(this.shapes.disc, this.mats.mark), new THREE.Mesh(this.shapes.rim, this.mats.rim), s); return o; }); for (const [m, o] of this.marks) { const k = Math.min(1, m.t / m.fuse), [disc, rim, s] = o.children; o.position.set(m.x, m.y + 0.04, m.z); disc.scale.setScalar(0.1 + k * 0.95); rim.scale.setScalar(1.05); s.position.y = (1 - k) * 16; s.rotation.y = m.t * 6; }
    for (const o of T.spots.values()) { const u = o.userData; if (u.shelf) { u.open += ((u.s.on ? 1 : 0) - u.open) * Math.min(1, dt * 1.9); u.shelf.position.y = -1.95 * u.open; u.shelf.visible = u.open < 0.97; if (u.s.on) o.children[0].visible = true; u.book.position.z = -0.1 + (u.s.on ? 0.14 : 0) + (u.s.on ? 0 : Math.max(0, Math.sin(T.t * 1.6)) * 0.035); } if (u.candle) u.candle.visible = !g.sold('candle'); }
  }
}
