// Draws what some shots leave behind: the ember mortar's patch of fire, the void lily's whirl, and the bubbles that hold monsters up. The rules are in powers.js.
import * as THREE from '../lib/three.module.min.js';

const TAU = Math.PI * 2, mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
export class Pools {
  constructor(stage) {
    this.stage = stage; this.t = 0; this.pools = new Map(); this.held = new Map();
    this.m = { glow: mat(0xff6a1c, 0.5), heart: mat(0xffc83a, 0.55), flame: mat(0xffa02a, 0.85), tip: mat(0xfff0a0, 0.9), dark: mat(0x1c0a40, 0.72), arm: mat(0xd89aff, 0.8), petal: mat(0xff8ab8, 0.75), film: mat(0xb8ecff, 0.3), shine: mat(0xffffff, 0.75) };
    this.disc = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2); this.cone = new THREE.ConeGeometry(0.16, 0.55, 6).translate(0, 0.27, 0); this.arc = new THREE.TorusGeometry(1, 0.045, 4, 20, 1.5).rotateX(Math.PI / 2); this.ball = new THREE.IcosahedronGeometry(1, 2); this.dot = new THREE.IcosahedronGeometry(1, 1);
  }
  get mats() { return Object.values(this.m); }
  wipe() { for (const m of [this.pools, this.held]) { for (const o of m.values()) this.stage.v.scene.remove(o); m.clear(); } }
  make(q) {
    const o = new THREE.Group(), add = (g, m, order) => { const r = new THREE.Mesh(g, this.m[m]); r.renderOrder = order; o.add(r); return r; };
    if (q.look === 'fire') { add(this.disc, 'glow', 2).scale.setScalar(q.r); add(this.disc, 'heart', 3).scale.setScalar(q.r * 0.6); o.children[1].position.y = 0.01; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = q.r * Math.sqrt(i / 9) * 0.9; for (const [m, k] of [['flame', 1], ['tip', 0.5]]) { const f = add(this.cone, m, 4); f.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); f.userData.k = k; f.userData.i = i; } } }
    else { add(this.disc, 'dark', 2).scale.setScalar(q.r * 0.5); for (let i = 0; i < 9; i++) { const r = add(this.arc, i % 3 === 2 ? 'petal' : 'arm', 3); r.userData.i = i; } const c = add(this.ball, 'dark', 4); c.scale.setScalar(0.3); c.position.y = 0.5; }
    return o;
  }
  draw(dt, g) {
    this.t += dt; const t = this.t; this.stage.match(this.pools, g.pools, (q) => this.make(q));
    for (const [q, o] of this.pools) {
      const k = Math.min(1, q.t * 6, (q.time - q.t) * 3); o.position.set(q.x, q.y + 0.05, q.z); if (q.look === 'fire') { o.scale.set(k, 1, k); for (const f of o.children) if (f.userData.k) { const h = f.userData.k * k * (0.8 + Math.sin(t * (9 + f.userData.i) + f.userData.i * 2) * 0.35); f.scale.set(0.9 * f.userData.k + 0.3, Math.max(0.01, h), 0.9 * f.userData.k + 0.3); } }
      else { o.scale.setScalar(Math.max(0.01, k)); o.children.forEach((f) => { const i = f.userData.i; if (i === undefined) return; const u = (((i % 3) / 3 + t * 0.9) % 1); f.scale.set(q.r * (1 - u) + 0.1, 1, q.r * (1 - u) + 0.1); f.position.y = 0.06 + u * 0.4; f.rotation.y = -t * 5 + (Math.floor(i / 3) * TAU) / 3 + u * 2; }); }
    }
    this.stage.match(this.held, g.beasts.filter((b) => b.bubble > 0 && !b.dead), () => { const o = new THREE.Group(), a = new THREE.Mesh(this.ball, this.m.film), c = new THREE.Mesh(this.dot, this.m.shine); a.renderOrder = 4; c.renderOrder = 5; c.position.set(-0.4, 0.68, 0.45); c.scale.set(0.16, 0.1, 0.1); o.add(a, c); return o; });
    for (const [b, o] of this.held) { const s = b.r + 0.45 + Math.sin(t * 5 + b.n) * 0.03; o.position.set(b.x, b.y + b.up + 0.5, b.z); o.scale.set(s, s * (1 + Math.sin(t * 4) * 0.04), s); }
  }
}
