// Things bought for the home: their shapes, and how they are drawn there. The aquarium has real fish in it.
import * as THREE from '../lib/three.module.min.js';
import { ball, tube, cone, box } from './models.js';
import { towerrooms } from './towershapes.js';
import { beastShape } from './beasts.js';
import { HOMEWARE } from './items.js';

const PI = Math.PI, tor = (r, t, n = 16) => new THREE.TorusGeometry(r, t, 5, n), W = 1.5, D = 0.54, Y0 = 0.56, H = 0.82; // the tank: how wide, how deep, where it starts and how high
const FISH = [[0xff8a3a, 0xffffff, 1.15], [0xffe04a, 0x4a9af0, 0.95], [0xff5a9a, 0xffc0dc, 0.85], [0x9a5af0, 0x5af0d0, 1], [0x4ac8f0, 0xffe04a, 0.8]];
const fish = (m, i, x = 0, y = 0, z = 0, face = 1) => { const [a, b, s] = FISH[i]; m.add(ball(1), a, { low: b, at: [x, y, z], size: [0.1 * s, 0.07 * s, 0.035 * s], speck: 0.02 }); m.add(cone(0.055 * s, 0.09 * s, 3), b, { at: [x - face * 0.13 * s, y, z], turn: [0, 0, (-face * PI) / 2], size: [1, 1, 0.4] }); m.add(cone(0.04 * s, 0.06 * s, 3), b, { at: [x, y + 0.06 * s, z], size: [1, 1, 0.3] }); for (const k of [-1, 1]) m.add(ball(0), 0x2a2030, { at: [x + face * 0.06 * s, y + 0.012, z + k * 0.028 * s], size: 0.013 }); };
const tank = (m) => {
  m.add(box(W + 0.04, 0.5, D + 0.02), 0xc98a4c, { low: 0x8a5530, at: [0, 0.27, 0] }); m.add(box(W + 0.1, 0.05, D + 0.08), 0xdba262, { at: [0, 0.535, 0] }); for (const s of [-1, 1]) { m.add(box(W / 2 - 0.08, 0.36, 0.03), 0xdba262, { low: 0xb8763c, at: [s * (W / 4), 0.27, D / 2 + 0.01] }); m.add(ball(0), 0xffd35a, { at: [s * 0.08, 0.3, D / 2 + 0.035], size: 0.028 }); }
  m.add(box(W - 0.02, 0.08, D - 0.02), 0xffe8a8, { low: 0xf0c878, at: [0, Y0 + 0.04, 0], speck: 0.12 });
  for (const [x, z, h, c] of [[-0.6, -0.1, 0.46, 0x3ac07a], [-0.5, -0.16, 0.34, 0x5ad86a], [0.12, -0.17, 0.4, 0x3ac07a], [0.62, -0.08, 0.5, 0x5ad86a], [0.53, -0.16, 0.36, 0x3ac07a]]) for (const d of [-1, 0, 1]) m.add(ball(1), c, { low: 0x1f8a5a, at: [x + d * 0.035, Y0 + 0.06 + h / 2 - Math.abs(d) * 0.05, z], size: [0.022, h / 2, 0.016], turn: [0, 0, -d * 0.16] });
  for (const [x, z, c, s] of [[-0.25, -0.05, 0xff6a8a, 1], [0.36, 0.02, 0xffa04a, 0.8]]) for (let i = 0; i < 5; i++) m.add(ball(0), c, { at: [x + (i - 2) * 0.045 * s, Y0 + 0.12 + (i % 2 ? 0.06 : 0) + (i === 2 ? 0.09 : 0), z], size: [0.03 * s, 0.075 * s, 0.03 * s] });
  m.add(tube(0.08, 0.1, 0.14, 7), 0xb8a8c8, { low: 0x8a7aa0, at: [-0.02, Y0 + 0.06, -0.04] }); m.add(cone(0.12, 0.11, 7), 0xe86a7a, { at: [-0.02, Y0 + 0.2, -0.04] }); m.add(box(0.05, 0.07, 0.02), 0x3a2a4a, { at: [-0.02, Y0 + 0.11, 0.055] }); m.add(ball(1), 0xa8a0b0, { at: [0.2, Y0 + 0.09, 0.1], size: [0.07, 0.045, 0.05] });
};
const tanktop = (m) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(box(0.035, H, 0.035), 0x4a6a9a, { at: [x * (W / 2), Y0 + H / 2, z * (D / 2)] }); for (const s of [-1, 1]) { m.add(box(W + 0.06, 0.08, 0.05), 0x5a82c8, { low: 0x3a5a9a, at: [0, Y0 + H + 0.03, s * (D / 2)] }); m.add(box(0.05, 0.08, D), 0x5a82c8, { low: 0x3a5a9a, at: [s * (W / 2), Y0 + H + 0.03, 0] }); } m.add(box(W, 0.05, 0.1), 0x5a82c8, { low: 0xfff6c8, at: [0, Y0 + H + 0.08, -0.12] }); // open at the top, so the fish can be seen from above
};
export const homelife = {
  tank, tanktop, ...Object.fromEntries(FISH.map((_, i) => ['petfish' + i, (m) => fish(m, i)])),
  // its picture, with a coloured back; the one at home is clear glass all round
  aquarium(m) { tank(m); tanktop(m); m.add(box(W, H, 0.03), 0x8ae4ff, { low: 0x2a7ad0, at: [0, Y0 + H / 2, -D / 2 + 0.015], speck: 0.01 }); [[-0.42, 0.42, 1], [0.4, 0.6, -1], [-0.05, 0.62, 1], [0.2, 0.36, -1], [0.62, 0.3, -1]].forEach(([x, y, f], i) => fish(m, i, x, Y0 + y, 0.12, f)); },
  palmpot: towerrooms.pottedpalm, arcadegame: towerrooms.arcadered, talllamp: towerrooms.floorlamp, knotstatue: towerrooms.sculpture,
  beanbag(m) { m.add(ball(2), 0xf0586a, { low: 0xc03050, at: [0, 0.2, 0.02], size: [0.4, 0.22, 0.38], lump: 0.05 }); m.add(ball(2), 0xf46a7a, { low: 0xd03e5a, at: [0, 0.38, -0.14], size: [0.31, 0.22, 0.2], turn: [-0.35, 0, 0], lump: 0.05 }); m.add(ball(1), 0xff8a96, { at: [0, 0.33, 0.1], size: [0.2, 0.05, 0.17] }); m.add(tor(0.05, 0.018, 8), 0xffd35a, { at: [0, 0.6, -0.2] }); },
};

// one thing standing at home: a group with a solid part, and for the aquarium its water, fish and bubbles
export class Goods {
  constructor(home) { this.h = home; this.list = new Map(); this.t = 0; }
  // make what is drawn match what has been put down
  match(set) {
    const h = this.h; for (const [o, q] of this.list) if (!set.includes(o)) { q.g.removeFromParent(); this.list.delete(o); }
    for (const o of set) {
      let q = this.list.get(o); if (!q) {
        const g = new THREE.Group(), kind = HOMEWARE[o.id], tank = o.id === 'aquarium', main = h.add(beastShape(tank ? 'tank' : o.id), g); q = { g, main, r: Math.max(...kind.half) + 0.05, h: kind.tall, l: o.level, live: null };
        if (tank) { this.bright ??= new THREE.MeshBasicMaterial({ vertexColors: true }); const live = (q.live = new THREE.Group()); q.fish = [0, 1, 2, 3, 4].map((i) => { const f = h.add(beastShape('petfish' + i), live); f.castShadow = f.receiveShadow = false; f.material = this.bright; f.scale.setScalar(1.45); return f; }); h.add(beastShape('tanktop'), g).castShadow = false; this.bead ??= new THREE.IcosahedronGeometry(0.016, 0); this.air ??= new THREE.MeshBasicMaterial({ color: 0xffffff }); q.beads = [0, 1, 2, 3].map(() => { const b = new THREE.Mesh(this.bead, this.air); live.add(b); return b; }); this.water ??= new THREE.MeshBasicMaterial({ color: 0x58ccf4, transparent: true, opacity: 0.26, depthWrite: false }); this.pane ??= new THREE.BoxGeometry(W - 0.01, H - 0.02, D - 0.04); const glass = new THREE.Mesh(this.pane, this.water); glass.position.set(0, Y0 + H / 2, 0.02); live.add(glass); g.add(live); }
        if (o.id === 'talllamp') { const p = new THREE.Mesh(h.st.disc, h.st.glow); p.position.y = 0.1; p.scale.setScalar(3.4); g.add(p); }
        this.list.set(o, q);
      }
      if (q.g.parent !== h.levels[o.level].things) h.levels[o.level].things.add(q.g); q.l = o.level; q.g.position.set(o.x, (o.level - 1) * 3, o.z); q.g.rotation.y = (o.turn * PI) / 2;
    }
  }
  // `hides` says whether a thing stands between the explorer and the viewer, and is cut low for it. The aquarium is not: it is glass, so the explorer and the fish both stay in sight
  draw(dt, level, hides) {
    const t = (this.t += dt); for (const q of this.list.values()) {
      if (q.l !== level) continue; const cut = !q.live && hides({ o: q.g, l: q.l, h: q.h, r: q.r }); q.main.material = cut ? this.h.cut[q.l] : this.h.mat; if (!q.live) continue;
      q.fish.forEach((f, i) => { const a = t * (0.34 + i * 0.07) + i * 2.4, wide = 0.53 - i * 0.03, x = Math.sin(a) * wide, go = Math.cos(a); f.position.set(x, Y0 + 0.3 + i * 0.09 + Math.sin(t * 0.8 + i * 1.9) * 0.045, 0.02 + Math.sin(a * 0.5 + i) * 0.12); f.rotation.y = (PI / 2) * (1 - Math.max(-1, Math.min(1, go * 4))) + Math.sin(t * (5 + i)) * 0.14; });
      q.beads.forEach((b, i) => { const k = (t * 0.28 + i / 4) % 1; b.position.set(-0.02 + Math.sin(k * 9 + i) * 0.02, Y0 + 0.32 + k * 0.45, 0.05); });
    }
  }
}
