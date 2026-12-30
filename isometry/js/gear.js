// Draws a climb (the line, the piton and how the explorer moves) and trees as they come down.
import * as THREE from '../lib/three.module.min.js';
import { beastShape } from './beasts.js';
import { BACK } from './cliffs.js';

const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), AX = new THREE.Vector3(), OVER = new THREE.Vector3(), SHOT = 0.32, FALL = 0.85;
export class GearStage {
  constructor(stage) {
    this.s = stage; this.v = stage.v; this.trees = []; const g = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0), mat = new THREE.MeshLambertMaterial({ color: 0xe8c98c }); const line = (g) => { const o = new THREE.Mesh(g, mat); o.castShadow = true; o.visible = false; this.v.scene.add(o); return o; }, bend = new THREE.SphereGeometry(1, 8, 6); this.lines = [g, g, g].map(line); this.bends = [bend, bend].map(line);
    this.piton = stage.mesh('piton'); this.piton.visible = false; this.v.scene.add(this.piton);
  }
  wipe() { for (const t of this.trees) this.v.scene.remove(t.o); this.trees = []; }
  // a line pulled tight from a to b
  pull(o, a, b, r) { AX.subVectors(b, a); const l = AX.length(); o.visible = l > 0.02; if (!o.visible) return; o.position.copy(a); o.quaternion.setFromUnitVectors(UP, AX.divideScalar(l)); o.scale.set(r, l, r); }
  // a line pulled tight from a, out in front of the cliff c, to b. Where the ledge is in the way it goes round the rim in two bends.
  string(c, a, b, r) {
    const [ox, oz] = c.out, lip = c.lip ?? c.top, out = (v) => (v.x - c.ex) * ox + (v.z - c.ez) * oz, i = out(a), j = out(b); if (i <= 0 || j >= 0 || a.y + ((b.y - a.y) * i) / (i - j) > lip + r + 0.02) { this.pull(this.lines[0], a, b, r); return; }
    const [p, q] = this.bends; p.position.set(c.ex + ox * (r + 0.03), Math.max(a.y, lip - 0.02), c.ez + oz * (r + 0.03)); q.position.set(c.ex - ox * 0.02, lip + r + 0.015, c.ez - oz * 0.02); for (const o of this.bends) { o.scale.setScalar(r); o.visible = true; }
    this.pull(this.lines[0], a, p.position, r); this.pull(this.lines[1], p.position, q.position, r); this.pull(this.lines[2], q.position, b, r);
  }
  draw(dt, p) {
    const l = p.leap?.line ? p.leap : null; for (const o of [...this.lines, ...this.bends, this.piton]) o.visible = false;
    if (l) { // the piton stands on top, back from the rim, and the line lies over the ledge and bends down it
      const c = l.c, [ox, oz] = c.out, peg = c.peg ?? c.top, foot = (c.foot ?? c.low) + 0.05, on = (v, s, y) => v.set(c.ex + ox * s, y, c.ez + oz * s), k = Math.min(1, l.t / SHOT); on(this.piton.position, -BACK, peg + 0.07); this.piton.quaternion.identity(); this.piton.visible = true;
      if (l.line === 'rope') { on(A, 0.07, c.top - (c.top - foot) * Math.min(1, l.t / 0.45)); this.string(c, A, on(B, -BACK, peg + 0.13), 0.04); }
      else {
        const f = l.turn, hand = A.set(p.x + Math.sin(f) * 0.12, p.y + 1.25, p.z + Math.cos(f) * 0.12), gap = 0.08 - (hand.x - c.ex) * ox - (hand.z - c.ez) * oz; if (gap > 0) { hand.x += ox * gap; hand.z += oz * gap; }
        if (k < 1) { // fired up past the rim, then over it and down into the ground
          const over = on(OVER, 0.12, c.top + 0.35), at = this.piton.position, end = B.copy(at), rise = hand.distanceTo(over), m = (k * (rise + over.distanceTo(end))) / rise, u = Math.min(1, m); if (m < 1) { at.lerpVectors(hand, over, u); AX.subVectors(hand, over); } else { at.lerpVectors(over, end, ((m - 1) * rise) / over.distanceTo(end)); AX.subVectors(over, end); }
          this.piton.quaternion.setFromUnitVectors(UP, AX.normalize()); B.copy(at);
        } else on(B, -BACK, peg + 0.13);
        if (p.y < c.top - 0.6) this.string(c, hand, B, 0.032);
      }
    }
    for (let i = this.trees.length - 1; i >= 0; i--) {
      const t = this.trees[i]; t.age += dt; const k = Math.min(1, t.age / FALL), a = 1.45 * k * k + (k === 1 ? Math.sin(Math.min(1, (t.age - FALL) / 0.2) * Math.PI) * -0.06 : 0); t.o.quaternion.setFromAxisAngle(t.axis, a).multiply(t.turn);
      if (k === 1 && !t.down) { t.down = true; this.v.shake = 0.22; for (const d of [0.7, 1.5, 2.3]) this.v.burst(t.o.position.x + t.dir[0] * d * t.size, t.o.position.y + 0.2, t.o.position.z + t.dir[1] * d * t.size, d < 1 ? 0xe4dcb0 : 0x7ac05a, 7, 2, 0.12, 1.6); }
      if (t.age > FALL + 0.35) t.o.scale.setScalar(t.size * Math.max(0.001, 1 - (t.age - FALL - 0.35) / 0.3)); if (t.age > FALL + 0.65) { this.v.scene.remove(t.o); this.trees.splice(i, 1); }
    }
  }
  // `face` is the way the explorer is looking, which is the way it goes
  fell(t, face) {
    const o = new THREE.Mesh(this.v.kinds[t.full].mesh.geometry, this.s.mat); o.castShadow = true; o.position.set(t.x, t.y + 0.2, t.z); o.scale.setScalar(t.size); const turn = new THREE.Quaternion().setFromAxisAngle(UP, t.turn); o.quaternion.copy(turn); this.v.scene.add(o);
    this.trees.push({ o, turn, size: t.size, age: 0, dir: [Math.sin(face), Math.cos(face)], axis: new THREE.Vector3(Math.cos(face), 0, -Math.sin(face)) });
  }
  // hand over hand down the rope; hauled up by the P-CAD with feet against the rock
  pose(m, l) {
    const s = this.s, step = Math.sin(l.t * 11), up = l.line === 'pcad'; s.hand.visible = up; m.body.position.y = 0; m.body.rotation.x = up ? -0.12 : -0.2; m.head.rotation.x = up ? -0.45 : 0.25; s.hand.position.y = -0.32;
    if (up) { s.hand.geometry = beastShape('pcad'); s.hand.rotation.set(Math.PI, 0, 0); m.arms[0].rotation.set(-2.75, 0, 0.22); m.arms[1].rotation.set(-2.6, 0, -0.35); } else { m.arms[0].rotation.set(-2.3 + step * 0.45, 0, 0.3); m.arms[1].rotation.set(-2.3 - step * 0.45, 0, -0.3); }
    const go = up && l.step < 2 ? 0 : 1; m.legs[0].rotation.x = go * (-0.75 + step * 0.4); m.legs[1].rotation.x = go * (-0.75 - step * 0.4);
  }
}
