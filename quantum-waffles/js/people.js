// Everyone in the game as a jointed 3D model. Shapes and textures were wrapped from the front and side views on Mark's sheets.
import { THREE, TALL, paint, inkLine, weld, build, INK } from './kit.js';
import measured from './shapes.js';
export const NAMES = ['frankie', 'vance', 'zeke', 'sterling', 'bolt', 'lyra', 'sparks', 'soldier', 'brute', 'flyer'];
const U = TALL / 800, TILE = { head: [0, 0, 512, 320], torso: [0, 320, 512, 512], cape: [0, 832, 512, 192], arm: [512, 0, 256, 512], leg: [768, 0, 256, 512] }, HIP = 430, WAIST = 335;
const shapes = measured, tex = {}, cache = {};
export async function loadPeople(step) {
  let n = 0; const L = new THREE.TextureLoader();
  await Promise.all(NAMES.map(async (k) => { const t = await L.loadAsync(`art/m-${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[k] = t; step(++n / NAMES.length); }));
}
const at = (tab, y) => { let i = 0; while (i < tab.length - 2 && y > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); };
const mix = (y, mid, r) => Math.max(0, Math.min(1, (y - mid + r) / (2 * r)));
// Bones: 0 hips, 1 spine, 2 head, then arm, forearm, leg, shin for each side.
function shape(name) {
  const S = shapes[name], pos = [], uv = [], idx = [], si = [], sw = [], P = S.parts, zc = S.z;
  const loft = (part, side, rows, ringAt, bones) => {
    const [tx, ty, tw, th] = TILE[part], tab = P[part], y0 = tab[0][0], y1 = tab.at(-1)[0], N = part === 'arm' || part === 'leg' ? 18 : 30, base = pos.length / 3; const box = S.box && (part === 'torso') ? 7 : S.box && part === 'head' ? 3 : part === 'torso' ? 2.5 : 2.15;
    const ys = new Set(tab.map((r) => r[0])); for (let i = 0; i <= rows; i++) ys.add(y0 + (y1 - y0) * i / rows); const list = [...ys].sort((a, b) => a - b);
    const put = (x, y, z, u, v, py) => { pos.push(x, y, z); uv.push(u, v); const b = bones(py); si.push(b[0], b[1], 0, 0); sw.push(1 - b[2], b[2], 0, 0); };
    list.forEach((py) => { const [cx, cz, rx, rz] = ringAt(at(tab, py)); for (let i = 0; i <= N; i++) { const a = -Math.PI + i / N * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), e = 2 / box, q = (v) => Math.sign(v) * Math.abs(v) ** e; put(cx + rx * q(s) * (side || 1), (800 - py) * U, cz + rz * q(c), (tx + 1.5 + (tw - 3) * i / N) / 1024, 1 - (ty + 1.5 + (th - 3) * (py - y0) / (y1 - y0)) / 1024, py); } });
    for (let r = 0; r < list.length - 1; r++) for (let i = 0; i < N; i++) { const a = base + r * (N + 1) + i, b = a + N + 1; side === -1 ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); }
    for (const [r, up] of [[0, 1], [list.length - 1, 0]]) { const [cx, cz, , rz] = ringAt(at(tab, list[r])), c = pos.length / 3; put(cx, (800 - list[r]) * U + (up ? 1 : -1) * Math.min(1.2, rz * .15), cz, (tx + tw / 2) / 1024, 1 - (ty + (up ? 3 : th - 3)) / 1024, list[r]); for (let i = 0; i < N; i++) { const a = base + r * (N + 1) + i; (up ? side !== -1 : side === -1) ? idx.push(c, a, a + 1) : idx.push(c, a + 1, a); } }
  };
  const full = ([, l, r, b, f]) => [((l + r) / 2 - S.c) * U, ((b + f) / 2 - zc) * U, (r - l) / 2 * U, (f - b) / 2 * U];
  loft('head', 0, 22, full, (y) => [1, 2, 1 - mix(y, 128, 8)]); loft('torso', 0, 30, full, (y) => [1, 0, mix(y, WAIST, 34)]); if (P.cape) loft('cape', 0, 16, full, (y) => [1, 0, mix(y, WAIST, 60)]);
  const at0 = P.arm[0], top = (P.arm[2][1] + P.arm[2][2]) / 2, front = !!S.box, dz = -10; for (const [k, s] of [[3, 1], [5, -1]]) loft('arm', s, 22, ([, b, f]) => { const m = (b + f) / 2 - top, r = (f - b) / 2 * U; return front ? [s * (S.sh + m) * U, -2 * U, r, r * 1.04] : [s * S.sh * U, (m + dz) * U, r * .8, r]; }, (y) => [k, k + 1, mix(y, S.elbow, 22)]);
  if (P.leg) { const h = at(P.leg, HIP + 10), hx = (h[1] + h[2]) / 2 - S.c; for (const [k, s] of [[7, 1], [9, -1]]) loft('leg', s, 24, ([y, l, r, b, f]) => { const m = (l + r) / 2 - S.c; return [s * (hx + (m - hx) * .3) * U, ((b + f) / 2 - zc) * U, (r - l) / 2 * U, (f - b) / 2 * U]; }, (y) => [k, k + 1, mix(y, S.knee, 20)]); S.hx = hx; const hz = at(P.leg, HIP); S.hz = (hz[3] + hz[4]) / 2 - zc; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  const mat = paint({ map: tex[name] }, .16), hit = new THREE.MeshBasicMaterial({ map: tex[name], color: 0xffffff }); return { g, line: weld(g), mat, hit, S, shoulder: (800 - at0[0] - 14) * U, dz: dz * U };
}
const LINES = inkLine(.62);
function plate(name, key, depth, plane) { // a flat piece cut from the drawing and given thickness
  const p = shapes[name].plates[key], sh = new THREE.Shape(p.pts.map(([x, y]) => new THREE.Vector2(x, -y))), g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), a = g.attributes.position, u = g.attributes.uv; g.translate(0, 0, -depth / 2);
  for (let i = 0; i < a.count; i++) u.setXY(i, (512 + (a.getX(i) - p.box[0]) * p.k) / 1024, 1 - (512 + (-a.getY(i) - p.box[1]) * p.k) / 1024); const o = new THREE.Group(); g.setIndex([...Array(a.count).keys()]);
  const S = shapes[name]; g.translate(plane === 'side' ? -S.z : -S.c, 800, 0); g.scale(U, U, U); if (plane === 'side') g.rotateY(-Math.PI / 2); const w = new THREE.Mesh(g, paint({ map: tex[name], side: THREE.DoubleSide }, .16)); w.castShadow = true; o.add(w, new THREE.Mesh(weld(g), LINES)); return o;
}
export function pistol() { return build((b) => { b.at(0, 0, 0, () => { b.spin('#b9bfc2', [[0, -6], [2, -6], [3.4, -3], [3.6, 2], [2.6, 5], [1.2, 6.5], [1.2, 13], [2, 13.4], [2, 15], [0, 15.4]], 0, 0, 0, {}, 14); for (const y of [7.5, 9, 10.5]) b.tube('#8e979b', 0, y, 0, 2.6, .7, {}, 2.6, 12); }, Math.PI / 2, 0, 0); b.box('#7a4a2c', 0, -5, -3, 2.4, 8, 3.4, { rx: .3 }); b.slab('#9aa3a7', [[0, 0], [6, 0], [-2, 5]], .9, -.45, { ry: -Math.PI / 2 }); }, { line: LINES }); }
// The Grav-Pick and the Atomic Ray-Drill Mk. IV, from the gear sheet.
export function pickaxe() { return build((b) => { b.tube('#7f8688', 0, 13, 0, 1.4, 44); b.tube('#8a4a2c', 0, -2, 0, 1.9, 15); b.tube('#5b6469', 0, -11, 0, 2.6, 4); b.pipe('#c9ced0', [[0, 35, 2], [0, 37, 8], [0, 34, 15], [0, 27, 21]], 1.8, 14); b.tube('#8a9398', 0, 34.5, -8, 4, 7, { rx: Math.PI / 2 }); b.tube('#8a9398', 0, 34.5, -4, 2.4, 6, { rx: Math.PI / 2 }); b.box('#c99a4a', 0, 35, 0, 5, 6, 6); b.tube('#fdf7e6', 2.8, 35, 0, 2, .6, { rz: Math.PI / 2 }); b.pill('#c99a4a', 0, 22, 4.4, 2.6, 7); b.pipe('#8a5a35', [[0, 17, 4], [0, 12, 6], [0, 8, 2]], .8, 10); }, { line: LINES }); }
export function raydrill() { return build((b) => b.at(0, 0, 0, () => { b.spin('#c99a4a', [[0, -11], [5, -11], [6.4, -8], [6.4, 5], [5, 9], [3.4, 11]], 0, 0, 0, {}, 16); for (const y of [-5, -2, 1]) b.tube('#7f8688', 0, y, 0, 6.9, 1.6, {}, 6.9, 14); b.spin('#7f8688', [[4.4, 9], [4.4, 14], [2.8, 18], [1.6, 19]], 0, 0, 0, {}, 14); b.ball('#ffd27a', 0, 19.5, 0, 1.8, {}, 8); b.tube('#ffe2a0', 0, -7, -8, 2, 6, { rx: Math.PI / 2 }); b.pipe('#8a5a35', [[0, -10, -3], [0, -15, -2], [0, -12, 4]], 1, 12); b.tube('#8a4a2c', 0, -5, 8.6, 1.7, 8, { rx: Math.PI / 2 }); b.tube('#8a4a2c', 0, 5, 8.6, 1.6, 8, { rx: Math.PI / 2 }); b.tube('#fdf7e6', 5.6, 3, 0, 2.4, 2, { rz: Math.PI / 2 }); }, Math.PI / 2), { line: LINES }); }
// The portable vacuum-lamp, worn on the belt underground.
export function lantern() { return build((b) => { b.tube('#b0683a', 0, -5, 0, 4, 2.4); b.tube('#fff0b8', 0, 0, 0, 3, 8); for (let i = 0; i < 5; i++) b.rod('#b0683a', [Math.cos(i * 1.257) * 3.6, -4, Math.sin(i * 1.257) * 3.6], [Math.cos(i * 1.257) * 3.6, 4, Math.sin(i * 1.257) * 3.6], .4, 4); b.spin('#b0683a', [[4.2, 4], [3, 7], [0, 8.4]], 0, 0, 0, {}, 12); }, { line: LINES }); }
const rifle = () => build((b) => { b.box('#6d4526', 0, -1, -9, 2.6, 5, 13, { rx: .12 }); b.box('#767f84', 0, 1.5, 3, 3, 5.4, 15); b.tube('#5b6469', 0, 2, 19, 1, 20, { rx: Math.PI / 2 }); b.tube('#8a9398', 0, 6, 3, 1.4, 9, { rx: Math.PI / 2 }); b.box('#5b6469', 0, -4, 5, 2, 7, 3.4); b.box('#6d4526', 0, .4, 14, 3, 3, 8); }, { line: LINES });
const EXTRA = {
  frankie: (r) => r.bones[0].add(build((b) => { const x = 10.6, y = -3; b.slab('#7a4a2c', [[-4.4, 5], [4, 5], [2.6, -14], [-1.8, -14]], 3.2, 0, { ry: Math.PI / 2 }); b.box('#5c3520', 1.6, 4.4, 0, 3.8, 3.4, 9); b.box('#c99a4a', 3.6, 4.4, 0, .6, 1.8, 2); }, { line: LINES })),
  bolt: (r) => r.bones[2].add(build((b) => { const y = -r.y(2); b.tube('#aab2b5', 0, y + 83, 0, .7, 6); b.ball('#d9dfe0', 0, y + 87, 0, 1.5); for (const s of [-1, 1]) { b.tube('#8f989c', s * 7.6, y + 74, 0, 3, 2, { rz: Math.PI / 2 }); b.tube('#aab2b5', s * 9.6, y + 74, 0, .7, 4, { rz: Math.PI / 2 }); } }, { line: LINES })),
  soldier: (r) => { r.hang(2, plate('soldier', 'crest', 26, 'side')); r.gun = rifle(); r.bones[4].add(r.gun); r.gun.position.set(-3, -13, 2); r.gun.rotation.x = Math.PI / 2; },
  lyra: (r) => r.hang(2, plate('lyra', 'crown', 10, 'front'), 0, 0, -.6),
  zeke: (r) => { const w = build((b) => { b.box('#9aa3a7', 0, 0, 0, 1.4, 2.6, 17); for (const s of [-1, 1]) b.ring('#9aa3a7', 0, 0, s * 9.5, 2.4, 1, { ry: Math.PI / 2, rx: s > 0 ? -.9 : 2.2 }, 4.6); }, { line: LINES }); r.bones[4].add(w); w.position.set(0, -19, 3); },
  vance: (r) => { const w = build((b) => { b.box('#7a5236', 0, 0, 0, 1.2, 16, 12); b.box('#f6efdc', .8, 0, 0, .5, 14, 10); b.box('#aab2b5', 1.2, 7, 0, 1, 1.6, 4); }, { line: LINES }); r.bones[4].add(w); w.position.set(1.6, -14, 5); w.rotation.set(.12, 0, 0); },
  flyer: (r) => {
    r.bones[1].add(build((b) => { const y = 60 - r.y(1); for (const s of [-1, 1]) b.at(s * 4.4, y, -10, () => { b.pill('#a3adb0', 0, 0, 0, 3.7, 15); b.tube('#7d878b', 0, -13, 0, 3.6, 4, {}, 2.4); b.ring('#7d878b', 0, 4, 0, 3.8, .5, { rx: Math.PI / 2 }); }); b.box('#6d4a33', 0, y + 1, -7, 9, 14, 3); }, { line: LINES }));
    r.flames = build((b) => { const y = 60 - r.y(1); for (const s of [-1, 1]) b.at(s * 4.4, y - 15, -10, () => b.add(new THREE.ConeGeometry(2.8, 15, 10), '#ffcf5a', 0, -7, 0, { rx: Math.PI })); }, { line: null, shadow: false, material: new THREE.MeshBasicMaterial({ vertexColors: true }) }); r.bones[1].add(r.flames);
    r.wings = [1, -1].map((s) => { const p = new THREE.Group(), w = plate('flyer', 'wing', 5, 'front'); p.position.set(0, 71 - r.y(1), -7); w.position.set(5, -71, 0); w.rotation.y = .0; if (s > 0) p.scale.x = -1; p.add(w); r.bones[1].add(p); return p; });
  },
};
export class Person {
  constructor(name, scale = 1) {
    const d = this.d = cache[name] ||= shape(name), S = d.S; this.name = name; this.bones = Array.from({ length: 11 }, () => new THREE.Bone()); const b = this.bones, Y = (py) => (800 - py) * U; this.rest = [[0, Y(HIP), 0], [0, Y(WAIST), 0], [0, Y(130), 0]];
    for (const s of [1, -1]) this.rest.push([s * S.sh * U, d.shoulder, d.dz], [s * S.sh * U, Y(S.elbow), d.dz]); for (const s of [1, -1]) this.rest.push([s * (S.hx || 40) * U, Y(HIP), (S.hz || 0) * U], [s * (S.hx || 40) * U, Y(S.knee || 585), (S.hz || 0) * U]);
    const up = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9]; up.forEach((p, i) => { const r = this.rest[i], q = p < 0 ? [0, 0, 0] : this.rest[p]; b[i].position.set(r[0] - q[0], r[1] - q[1], r[2] - q[2]); if (p >= 0) b[p].add(b[i]); });
    this.group = new THREE.Group(); this.body = new THREE.SkinnedMesh(d.g, d.mat); this.body.castShadow = true; this.body.receiveShadow = true; this.body.frustumCulled = false; const o = this.outline = new THREE.SkinnedMesh(d.line, LINES); o.frustumCulled = false; this.group.add(b[0], this.body, o); this.group.updateMatrixWorld(true); const sk = new THREE.Skeleton(b); this.body.bind(sk); o.bind(sk); this.group.scale.setScalar(scale); this.yaw = 1.2; this.now = null; EXTRA[name]?.(this);
  }
  y(i) { return this.rest[i][1]; }
  hang(i, o, x = 0, y = 0, z = 0) { o.position.set(x - this.rest[i][0], y - this.rest[i][1], z - this.rest[i][2]); this.bones[i].add(o); }
  // Turns are about the sideways axis: minus swings forward. legs: [near thigh, near knee, far thigh, far knee]
  set(p, dt = 1) {
    const t = [0, p.lean || 0, p.nod || 0, p.arm || 0, p.fore ?? -.18, p.far || 0, p.farfore ?? -.18, p.legs[0], p.legs[1], p.legs[2], p.legs[3]], k = this.now ? Math.min(1, dt * (p.quick || 16)) : 1; this.now ||= [...t]; for (let i = 0; i < 11; i++) { this.now[i] += (t[i] - this.now[i]) * k; if (i) this.bones[i].rotation.x = this.now[i]; }
    const n = this.now, len = (this.rest[7][1] - this.rest[8][1]), low = this.rest[8][1], reach = (a, b) => len * Math.cos(a) + low * Math.cos(a + b) + Math.max(0, Math.sin(a + b)) * 3; this.bones[0].position.y = p.sit ? p.sit : Math.max(reach(n[7], n[8]), reach(n[9], n[10])); this.bones[3].rotation.z = .07 + (p.wide || 0); this.bones[5].rotation.z = -.07 - (p.wide || 0); this.bones[1].rotation.y = p.twist || 0; this.bones[2].rotation.y = p.look || 0;
  }
  face(want, dt = 1) { this.yaw += (want - this.yaw) * Math.min(1, dt * 13); this.group.rotation.y = this.yaw; }
  flash(on) { this.body.material = on ? (this.white ||= new THREE.MeshBasicMaterial({ color: 0xfff1cf })) : this.d.mat; }
}
export const stand = (t) => ({ legs: [.04, .02, -.08, .06], arm: Math.sin(t * 2) * .04, far: -.05, lean: Math.sin(t * 2) * .012 });
export function walk(p, run = 1) { const s = Math.sin(p), c = Math.cos(p); return { legs: [-s * .62 * run, Math.max(0, c) * 1.0 * run + .06, s * .62 * run, Math.max(0, -c) * 1.0 * run + .06], arm: s * .62 * run, far: -s * .62 * run, fore: -.45 - Math.max(0, -s) * .3, farfore: -.45 - Math.max(0, s) * .3, lean: .07 * run, twist: s * .1, quick: 40 }; }
export const leap = (up) => (up ? { legs: [-1.0, 1.2, .25, .5], arm: -.9, far: .6, fore: -.6, farfore: -.5 } : { legs: [-.45, .55, .3, .5], arm: -.6, far: -.4, wide: .5 });
export const sitting = (sit = 40) => ({ legs: [-1.5, 1.45, -1.46, 1.42], arm: -.75, far: -.8, fore: -.55, farfore: -.5, sit });
