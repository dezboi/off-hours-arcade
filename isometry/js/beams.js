// Draws beams of light: the ray gun's, the security robot's, the thin line that shows where the robot is about to fire, and the glow of a charging shot.
import * as THREE from '../lib/three.module.min.js';

const LAST = 0.26, UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
export class Beams {
  constructor(stage) {
    this.v = stage.v; this.rod = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0); this.list = [];
    const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }); this.kinds = { mine: [mat(0x3ad8ff, 0.5), mat(0xf0ffff, 1)], theirs: [mat(0xff3a4a, 0.5), mat(0xfff0d8, 1)] }; this.aims = new Map(); this.aim = mat(0xff3a4a, 0.6); this.strip = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    this.orb = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat(0x8af4ff, 0.75)); this.orb.visible = false; this.v.scene.add(this.orb); this.t = 0;
  }
  get mats() { return [...this.kinds.mine, ...this.kinds.theirs, this.aim, this.orb.material]; }
  // from a to b, `wide` is how thick it is
  fire({ a, b, wide, mine }) {
    const o = new THREE.Group(), m = this.kinds[mine ? 'mine' : 'theirs'].map((k) => k.clone()); D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = D.length() || 0.01; o.position.set(...a); o.quaternion.setFromUnitVectors(UP, D.divideScalar(len));
    for (const [i, k] of [[0, 1], [1, 0.42]]) { const r = new THREE.Mesh(this.rod, m[i]); r.scale.set(k, len, k); r.renderOrder = 3 + i; o.add(r); } o.userData = { age: 0, wide, m }; this.v.scene.add(o); this.list.push(o);
  }
  wipe() { for (const o of this.list) { this.v.scene.remove(o); for (const m of o.userData.m) m.dispose(); } this.list = []; for (const o of this.aims.values()) this.v.scene.remove(o); this.aims.clear(); this.orb.visible = false; }
  draw(dt, g) {
    this.t += dt; const p = g.p;
    for (let i = this.list.length - 1; i >= 0; i--) { const o = this.list[i], u = o.userData; u.age += dt; const k = 1 - u.age / LAST; if (k <= 0) { this.v.scene.remove(o); for (const m of u.m) m.dispose(); this.list.splice(i, 1); continue; } o.scale.set(u.wide * k, 1, u.wide * k); u.m[0].opacity = 0.5 * k; u.m[1].opacity = k; }
    // the line on the floor grows brighter and wider until the robot fires
    const now = new Set(); for (const b of g.beasts) if (b.sight && !b.dead) { now.add(b); let o = this.aims.get(b); if (!o) { o = new THREE.Mesh(this.strip, this.aim); o.renderOrder = 2; this.aims.set(b, o); this.v.scene.add(o); } o.position.set(b.x, b.y + 0.05, b.z); o.rotation.y = b.sight.dir; o.scale.set(0.1 + 0.45 * b.tell ** 2, 1, b.sight.len); this.aim.opacity = 0.35 + 0.35 * b.tell + 0.15 * Math.sin(this.t * 26); }
    for (const [b, o] of this.aims) if (!now.has(b)) { this.v.scene.remove(o); this.aims.delete(b); }
    const c = g.charging || 0; this.orb.visible = c > 0.12; if (this.orb.visible) { const s = Math.sin(p.face), k = Math.cos(p.face); this.orb.position.set(p.x + s * 0.72 - k * 0.12, p.y + 0.78, p.z + k * 0.72 + s * 0.12); this.orb.scale.setScalar(0.05 + 0.15 * Math.min(1, c) + (c >= 1 ? Math.sin(this.t * 24) * 0.025 : 0)); this.orb.material.color.set(c >= 1 ? 0xffffff : 0x8af4ff); }
  }
}
