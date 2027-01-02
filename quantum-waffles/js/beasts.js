// The creatures from Mark's xeno-fauna sheets: their jointed 3D models, and how each one hunts.
import { THREE, paint, build, GLOW } from './kit.js';
import { CELL } from './levels.js';
import { play } from './audio.js';
import shapes from './beastshapes.js';
const tex = {}, cache = {}, TURN = { iguana: .2, saber: .3, manta: .12, wyrm: 0 }, MIDDLE = { iguana: 212, wyrm: 95, saber: 235, manta: 226.5 };
export async function loadBeasts() { const L = new THREE.TextureLoader(); await Promise.all(Object.keys(shapes).map(async (k) => { const t = await L.loadAsync(`art/b-${k}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[k] = t; })); }
// Points come from the drawing, which faces left. In the game a creature faces along +x, with its left flank to the viewer.
function shape(name) {
  const D = shapes[name], k = D.k, cx = MIDDLE[name], flat = name === 'manta', pos = [], uv = [], idx = [], si = [], sw = [], bones = D.bones.map((b) => ({ name: b[0], up: b[1], x: b[2], y: b[3], ex: b[4], ey: b[5], z: 0 }));
  const place = flat ? (x, y, z) => [(D.gy - y) * k, z * k, (x - cx) * k] : (x, y, z) => [(cx - x) * k, (D.gy - y) * k, z * k];
  const put = (P, side) => {
    const own = P.b.map((i) => { if (side > 0 || !P.twin) { bones[i].z = P.z * side; return i; } const b = bones[i]; bones.push({ ...b, name: b.name + '_', z: P.z * side, up: P.b.includes(b.up) ? bones.length - 1 : b.up }); return bones.length - 1; });
    const n = P.v.length / 3, at = [], back = [], add = (x, y, z) => {
      pos.push(...place(x, y, z + P.z * side)); uv.push(x / D.w, 1 - (y + P.row * D.h / D.rows) / D.h);
      const w = own.map((i) => { const b = bones[i], ax = b.ex - b.x, ay = b.ey - b.y, t = Math.max(0, Math.min(1, ((x - b.x) * ax + (y - b.y) * ay) / (ax * ax + ay * ay))), d = Math.hypot(x - b.x - ax * t, y - b.y - ay * t); return [i, 1 / (d + 3) ** 4]; }).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, q) => a + q[1], 0); while (w.length < 4) w.push([0, 0]);
      for (const q of w) { si.push(q[0]); sw.push(q[1] / sum); } return pos.length / 3 - 1; };
    for (let i = 0; i < n; i++) { const [x, y, z] = P.v.slice(i * 3, i * 3 + 3); at.push(add(x, y, z)); back.push(z ? add(x, y, -z) : at[i]); }
    for (let i = 0; i < P.t.length; i += 3) { const [a, b, c] = P.t.slice(i, i + 3); flat ? idx.push(at[a], at[c], at[b], back[a], back[b], back[c]) : idx.push(at[a], at[b], at[c], back[a], back[c], back[b]); }
  };
  for (const P of D.parts) { put(P, 1); if (P.twin) put(P, -1); }
  // make sure outsides face out: the front of the first triangle should look along its own thickness
  const v = (i) => new THREE.Vector3(...pos.slice(i * 3, i * 3 + 3)), nn = v(idx[1]).sub(v(idx[0])).cross(v(idx[2]).sub(v(idx[0]))); if ((flat ? nn.y : nn.z) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  for (const b of bones) { b.at = place(b.x, b.y, b.z); b.end = place(b.ex, b.ey, b.z); } return { g, bones, mat: paint({ map: tex[name] }, .16) };
}
const ball = (c, r) => build((b) => b.ball(c, 0, 0, 0, r, {}, 10), { line: null, material: GLOW, shadow: false });
export class Beast {
  constructor(name) {
    const d = this.d = cache[name] ||= shape(name); this.name = name; this.bones = {}; const list = d.bones.map((b) => (this.bones[b.name] = new THREE.Bone())); this.root = new THREE.Group(); this.group = new THREE.Group(); this.group.add(this.root);
    d.bones.forEach((b, i) => { const u = b.up < 0 ? null : d.bones[b.up], o = u ? u.at : [0, 0, 0]; list[i].position.set(b.at[0] - o[0], b.at[1] - o[1], b.at[2] - o[2]); (u ? list[b.up] : this.root).add(list[i]); list[i].home = list[i].position.clone(); });
    this.mat = d.mat; if (name === 'wyrm') { this.cut = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); this.mat = paint({ map: tex.wyrm, clippingPlanes: [this.cut] }, .16); }
    this.body = new THREE.SkinnedMesh(d.g, this.mat); this.body.frustumCulled = false; this.root.add(this.body); this.body.castShadow = this.body.receiveShadow = true; this.group.updateMatrixWorld(true); const sk = new THREE.Skeleton(list); this.body.bind(sk); this.now = {}; this.yaw = null;
    if (name === 'iguana') { const k = 1.07, b = d.bones.find((q) => q.name === 'neck'), m = build((q) => q.slab('#8e3230', [[24, 69], [73, 73], [74, 90], [44, 84]].map(([x, y]) => [(b.x - x) * k, (b.y - y) * k]), 5, -2.5), { line: null }); this.bones.neck.add(m); } // inside of the mouth
    if (name === 'manta') this.tips = ['l3', 'r3'].map((n) => { const b = d.bones.find((q) => q.name === n), m = ball('#bff0ff', 5); m.position.set(b.end[0] - b.at[0], b.end[1] - b.at[1], b.end[2] - b.at[2]); this.bones[n].add(m); return m; });
    if (name === 'wyrm') { this.nodes = []; for (const n of ['w3', 'w4', 'w5', 'w6']) for (const s of [1, -1]) { const m = ball('#ffc24a', 4); m.scale.set(1.8, 1, .6); m.position.set(0, -10, s * 34); this.bones[n].add(m); this.nodes.push(m); } let s = 0; this.path = []; for (let i = 8; i >= 0; i--) { const b = d.bones[i], a = i === 8 ? [b.end, b.at] : [b.at, b.end], L = Math.hypot(b.end[0] - b.at[0], b.end[1] - b.at[1]); this.path.push({ i, s, len: i === 8 ? 0 : L, rest: Math.atan2(a[0][1] - a[1][1], a[0][0] - a[1][0]) }); if (i < 8) s += L; } this.list = list; }
  }
  // Turn joints to these angles (radians). Anything not named goes back to how it is drawn.
  set(want, dt, quick = 12) { const k = Math.min(1, dt * quick); for (const n in this.bones) { const t = want[n] || 0, a = Array.isArray(t) ? t : [0, 0, t], q = this.now[n] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) q[i] += (a[i] - q[i]) * k; this.bones[n].rotation.set(...q); } }
  face(dir, dt) { const w = dir > 0 ? -TURN[this.name] : -Math.PI + TURN[this.name]; this.yaw = this.yaw === null ? w : this.yaw + (w - this.yaw) * Math.min(1, dt * 7); this.group.rotation.y = this.yaw; }
  flash(on) { this.body.material = on ? (this.white ||= new THREE.MeshBasicMaterial({ color: 0xfff1cf, clippingPlanes: this.mat.clippingPlanes })) : this.mat; }
}
const step = (t, amp, n) => ({ [n + 1]: Math.sin(t) * amp, [n + 2]: -Math.max(0, Math.cos(t)) * amp * 1.1, [n + 3]: Math.max(0, Math.cos(t)) * amp * .5 });
const twin = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k + '_', v]));
const trot = (ph, amp) => ({ ...step(ph, amp, 'f'), ...twin(step(ph + Math.PI, amp, 'f')), ...step(ph + Math.PI * .9, amp, 'h'), ...twin(step(ph - .1 * Math.PI, amp, 'h')) });
// Where the wyrm's body runs: out of the ground or a wall, then curling over toward Frankie. u is how far along from the hole.
export function coil(f) { const E = f.out || 0, side = f.dir ? 1 : 0, bend = side ? -.12 : -(f.curl ?? .9); const ang = (u) => (side ? 0 : Math.PI / 2) + bend * Math.max(0, Math.min(1.5, (u - 50) / 130)); return { E, ang, at(u) { let x = 0, y = 0; if (u <= 0) return side ? [u, 0] : [0, u]; for (let q = 0; q < u; q += 10) { const a = ang(q + 5), s = Math.min(10, u - q); x += Math.cos(a) * s; y += Math.sin(a) * s; } return [x, y]; } }; }

export const POSE = {
  iguana(m, f, t, dt) {
    const w = f.state, b = Math.sin(t * 1.8) * .02, sway = Math.sin(t * 1.3); let q = { neck: b, jaw: 0, t1: sway * .03, t2: sway * .05, t3: sway * .08, t4: sway * .1, t5: sway * .16 }, y = 0, quick = 9;
    if (w === 'roar') { q = { ...q, hip: .42, h1: -.42, h1_: -.42, f1: .5, f1_: .8, f2: -.7, f2_: -.9, f3: -.4, f3_: -.4, neck: .12, spine: .08, jaw: -.42 + Math.sin(t * 40) * .03, t1: -.3, t2: -.12 }; }
    else if (w === 'charge') { Object.assign(q, trot(f.phase * .5, .5), { neck: -.16, spine: -.03, jaw: -.2, t1: -.12, t2: -.06 }); y = Math.abs(Math.sin(f.phase * .5)) * 6; quick = 20; }
    else if (w === 'coil') Object.assign(q, { t1: -.25, t2: -.3, t3: -.35, t4: -.2, t5: -.5, hip: -.04, neck: .1 });
    else if (w === 'whip') { const k = f.clock / .4; Object.assign(q, { t1: [0, -1.4 + 2.8 * (1 - k), .16], t2: [0, -.7 + 1.4 * (1 - k), .08], t3: .1, t4: .5, t5: .8 }); quick = 26; }
    else if (w === 'tired' || w === 'stun') Object.assign(q, { neck: -.26 + Math.sin(t * 7) * .04, jaw: -.16 + Math.sin(t * 7) * .06, spine: -.06, t1: .1, hip: w === 'stun' ? .2 : 0, h1: w === 'stun' ? -.2 : 0, h1_: w === 'stun' ? -.2 : 0, f1: w === 'stun' ? .35 : 0, f2: w === 'stun' ? -.4 : 0 });
    else if (f.vx) Object.assign(q, trot(f.phase * .5, .28));
    m.set(q, dt, quick); m.root.position.y = y; m.face(f.face, dt);
  },
  saber(m, f, t, dt) {
    const w = f.state, s = Math.sin(t * 2.2); let q = { neck: s * .03, t1: s * .06, t2: s * .1, t3: s * .14, t4: s * .1 }, y = 0, tilt = 0, quick = 12;
    if (w === 'crouch') { Object.assign(q, { f1: .35, f2: -.75, f3: .35, f1_: .5, f2_: -.8, f3_: .35, h1: .4, h2: -.7, h3: .3, h1_: .5, h2_: -.8, h3_: .3, neck: .1, t1: -.2 }); y = -16; }
    else if (w === 'leap') { tilt = Math.max(-.4, Math.min(.45, -f.vy / 700)); Object.assign(q, { f1: 1.0, f2: -.25, f1_: 1.2, f2_: -.4, h1: -.8, h2: .3, h1_: -.6, h2_: .3, neck: -.05, t1: -.25, t2: -.2 }); quick = 18; }
    else if (w === 'inhale') Object.assign(q, { neck: .3, spine: .1 }); else if (w === 'mist') Object.assign(q, { neck: -.12 + Math.sin(t * 30) * .02, spine: -.04 });
    else if (w === 'rest') { Object.assign(q, { neck: -.18, f1: .2, f2: -.3, h1: .2, h2: -.3 }); y = -7; } else if (f.vx) Object.assign(q, trot(f.phase * 1.1, .42));
    m.set(q, dt, quick); m.root.position.y += (y - m.root.position.y) * Math.min(1, dt * 12); m.root.rotation.z += (tilt - m.root.rotation.z) * Math.min(1, dt * 14); m.face(f.face, dt);
  },
  manta(m, f, t, dt) {
    const dive = f.state === 'dive', hang = f.state === 'charge', a = dive ? .35 : Math.sin(t * (hang ? 7 : 2.6)) * .42 + .1, b = dive ? -.1 : Math.sin(t * (hang ? 7 : 2.6) - .9) * .4, w = Math.sin(t * 2.1);
    m.set({ l1: [-a, 0, 0], l2: [-b * .6, 0, 0], l3: [-b, 0, 0], r1: [a, 0, 0], r2: [b * .6, 0, 0], r3: [b, 0, 0], t1: [0, w * .12, -.1], t2: [0, w * .2, w * .1], t3: [0, w * .25, w * .15], head: [0, 0, hang ? .2 : 0] }, dt, 14);
    m.face(f.face, dt); const roll = (hang ? .75 : .95) * (f.face > 0 ? 1 : -1); m.root.rotation.x += (roll - m.root.rotation.x) * Math.min(1, dt * 5); const pitch = Math.max(-.7, Math.min(.6, -f.vy / 420)); m.root.rotation.z += (pitch - m.root.rotation.z) * Math.min(1, dt * 6); m.group.position.z = f.z || 0;
    for (const p of m.tips) p.scale.setScalar((hang || dive ? 2.1 : 1) + Math.random() * .5);
  },
  wyrm(m, f, t, dt) {
    const C = coil(f); m.group.visible = C.E > 1; m.group.rotation.y = f.face > 0 ? 0 : Math.PI; const q = {}, w = Math.sin(t * 9) * .25; for (const [k, a, b] of [['s1', 's2', 's3'], ['s1_', 's2_', 's3_']]) { q[k] = (f.dir ? 1.05 : .5) + (k.endsWith('_') ? -w : w); q[a] = .35; q[b] = w * .6; } for (const k of ['a1', 'b1', 'c1', 'a1_', 'b1_', 'c1_']) q[k] = Math.sin(t * 11 + k.charCodeAt(0) * 2 + k.length) * .3; m.set(q, dt, 20);
    for (const p of m.path) { const u = C.E - 88 - p.s, [x, y] = C.at(u), b = m.list[p.i]; b.position.set(x, y, 0); b.rotation.set(0, 0, C.ang(u - p.len / 2) - p.rest + Math.sin(t * 5 + p.s * .02) * .04 + (p.i === 8 ? f.snap || 0 : 0)); }
    const d = f.dir || 0; if (d) m.cut.set(new THREE.Vector3(d, 0, 0), -d * f.ox); else m.cut.set(new THREE.Vector3(0, 1, 0), f.oy + 3); for (const n of m.nodes) { const s = .8 + Math.sin(t * 6) * .3; n.scale.set(1.8 * s, s, .6); n.visible = f.state === 'up'; }
  },
};

// Places a shot can land: x, y, size, and how much it counts there. Under 1 is armor, over 1 is a weak point.
export function zones(f) {
  const s = f.face, at = (x, y, r, k) => [f.x + x * s, f.y - y, r, k];
  if (f.b === 'iguana') { const up = f.state === 'roar' || f.state === 'stun', h = up ? 60 : 0; return [...(up ? [at(40, 95, 44, 2), at(95, 125, 34, 2)] : []), at(165, 150 + h, 42, .5), at(80, 125 + h * .6, 48, .75), at(-20, 115, 50, .75), at(60, 60, 34, 1), at(-55, 60, 36, 1), at(-140, 75, 34, .75), at(-215, 60, 26, .75)]; }
  if (f.b === 'saber') { const y = f.state === 'crouch' ? -12 : 0; return [at(100, 80 + y, 26, 1), at(55, 78 + y, 34, 1), at(0, 70 + y, 32, 1), at(-40, 66 + y, 30, 1), at(35, 28, 20, 1), at(-45, 26, 20, 1)]; }
  if (f.b === 'manta') return [at(70, 0, 34, 1), at(20, 0, 42, 1), at(-40, 0, 34, 1)];
  const C = coil(f), out = []; for (let u = C.E - 20, i = 0; u > 10; u -= 34, i++) { const [x, y] = C.at(u); out.push([f.ox + x * s, f.oy - y, i < 2 ? 32 : 34, i < 3 ? .5 : 2]); } return out;
}
export const struck = (f, x, y, pad = 0) => { let k = 0; if (!f.hid) for (const [zx, zy, r, m] of zones(f)) if (Math.hypot(x - zx, y - zy) < r + pad) k = Math.max(k, m); return k; };
const touch = (f, p, only) => zones(f).filter(only || (() => true)).some(([x, y, r]) => { const cy = Math.max(p.y - 74, Math.min(p.y - 8, y)); return Math.hypot(p.x - x, cy - y) < r * .8 + 9; });

export const HUNT = {
  // Finned Iguanodon: rears up and roars, then charges. Whips its tail at anyone behind it. The belly shows while it rears.
  iguana(P, f, dt) {
    const p = P.p, dx = p.x - f.x, near = Math.abs(dx), level = Math.abs(p.y - f.y) < 190, home = [f.x0 * CELL, f.x1 * CELL], go = (s, t) => { f.state = s; f.clock = t; }; f.clock -= dt; f.high = 200; f.at = f.state === 'roar' || f.state === 'stun' ? [f.x + f.face * 60, f.y - 100] : [f.x + (dx * f.face > 0 ? f.face * 120 : -f.face * 120), f.y - 100];
    f.body ||= { x: f.x, y: f.y, half: 90, high: 90, vx: 0, vy: 0 }; const B = f.body, inside = p.x > home[0] - 130 && p.x < home[1] + 130;
    if (f.state === 'roar') { f.vx = 0; if (f.sore >= 7) { go('stun', 2.4); f.sore = 0; play('boom'); P.g.shake(8); } else if (f.clock <= 0) { go('charge', 1.7); play('boom'); } }
    else if (f.state === 'charge') { f.vx = f.face * 300; if (Math.random() < dt * 40) P.burst(f.x - f.face * 60, f.y - 4, P.l.look.turf, 2); if (Math.floor(f.phase / 3) !== f.beat) { f.beat = Math.floor(f.phase / 3); P.g.shake(4); } if (f.clock <= 0 || B.wall || dx * f.face < -230 || (f.face < 0 ? f.x < home[0] : f.x > home[1])) { go('tired', 1.5); P.g.shake(6); play('land'); } }
    else if (f.state === 'coil') { f.vx = 0; if (f.clock <= 0) { go('whip', .4); play('phase'); } }
    else if (f.state === 'whip') { if (f.clock <= 0) { go('walk', 0); f.wait = 1; } else if (dx * f.face < 40 && near < 330 && p.y > f.y - 58 && p.y < f.y + 30) P.hurt(1, f.x); }
    else if (f.state === 'tired' || f.state === 'stun') { f.vx *= Math.exp(-dt * 6); if (f.clock <= 0) { go('walk', 0); f.wait = .7; } }
    else if (near < 460 && level && inside) { f.vx = 0; if (f.wait <= 0) { if (dx * f.face < 0 && near < 300 && !f.turned) { go('coil', .65); f.turned = 1; } else { f.turned = 0; f.face = Math.sign(dx) || 1; f.sore = 0; go('roar', 1.25); play('boom'); P.g.shake(5); } } }
    else { f.vx = f.wait < 0 ? f.face * 34 : 0; if (f.x < home[0] + 60) f.face = 1; if (f.x > home[1] - 60) f.face = -1; if (f.wait < -5) f.wait = 2.5; }
    if (f.x < home[0] && f.vx < 0 || f.x > home[1] && f.vx > 0) f.vx = 0; B.vx = f.vx; const x = B.x; P.careful(B, dt); f.x = B.x; f.y = B.y; f.vx = B.vx; f.phase = (f.phase || 0) + Math.abs(B.x - x) * .06;
    if (f.state === 'charge') { if (touch(f, p)) P.hurt(2, f.x); } else if (f.state !== 'stun' && f.state !== 'roar' && touch(f, p, (z) => z[3] <= 1)) P.hurt(1, f.x);
  },
  // Cryo-Stalker Saber-Beast: stalks, crouches and leaps, or breathes a cone of freezing mist.
  saber(P, f, dt) {
    const p = P.p, dx = p.x - f.x, near = Math.abs(dx), level = Math.abs(p.y - f.y) < 170, go = (s, t) => { f.state = s; f.clock = t; }, L = f.x0 * CELL, R = f.x1 * CELL; f.clock -= dt; f.at = [f.x + f.face * 30, f.y - 70]; const sees = near < 430 && level && p.x > L - 90 && p.x < R + 90;
    if (f.state === 'crouch') { f.vx = 0; if (f.clock <= 0) { const T = .72, to = Math.max(L, Math.min(R, p.x + p.vx * .25)); f.vx = Math.max(-560, Math.min(560, (to - f.x) / T)); f.vy = -900 * T / 2 + Math.max(-140, Math.min(60, (p.y - f.y) / T)); f.floor = false; go('leap', 1.4); play('jump'); } }
    else if (f.state === 'leap') { if (f.floor || f.clock <= 0) { f.vx *= .3; go('rest', 1.05); play('land'); P.burst(f.x, f.y, '#ffffff', 12); } }
    else if (f.state === 'inhale') { f.vx = 0; if (f.clock <= 0) { go('mist', .95); play('phase'); } }
    else if (f.state === 'mist') { f.vx = 0; const mx = f.x + f.face * 122, my = f.y - 74; for (let i = 0; i < 2; i++) P.bits.push({ x: mx, y: my, z: Math.random() * 40 - 20, vx: f.face * (150 + Math.random() * 110), vy: 10 + Math.random() * 90, g: -30, t: .75, r: 6 + Math.random() * 9, color: Math.random() < .5 ? '#e9f8ff' : '#bfe6f7' }); const d = (p.x - mx) * f.face; if (d > -20 && d < 185 && p.y > my + 8 - d * .1 && p.y - 60 < my + 20 + d * .5 && P.clear(mx, my, p.x, p.y - 40)) { p.chill = 2.4; P.hurt(1, f.x); } if (f.clock <= 0) go('rest', .8); }
    else if (f.state === 'rest') { f.vx *= Math.exp(-dt * 5); if (f.clock <= 0) { go('', 0); f.wait = .5; } }
    else if (sees) { f.face = Math.sign(dx) || 1; f.vx = near > 230 ? f.face * 70 : near < 90 ? -f.face * 60 : 0; if (f.wait <= 0) { if (near < 250 && f.last !== 'mist' && Math.abs(p.y - f.y) < 60) { f.last = 'mist'; go('inhale', .6); } else { f.last = 'leap'; go('crouch', .6); } } }
    else { if (f.wait <= 0) { f.face = f.x > f.hx ? -1 : 1; f.wait = 3; } f.vx = f.wait > 1.2 ? f.face * 40 : 0; }
    if (f.x < L && f.vx < 0 || f.x > R && f.vx > 0) f.vx = 0; if (f.state === 'leap') { const h = f.high; f.high = 60; const v = f.vx; P.careful(f, dt); if (!f.floor && !f.wall) f.vx = v; f.high = h; } else P.careful(f, dt);
    if (f.state !== 'rest' && touch(f, p)) P.hurt(1, f.x);
  },
  // Aetheric Cloud-Manta: glides past in the open air, then charges up and dives, throwing lightning as it passes over.
  manta(P, f, dt) {
    const p = P.p, dx = p.x - f.x, d = Math.hypot(dx, p.y - 60 - f.y); f.clock -= dt; f.at = [f.x, f.y]; const x0 = f.x, y0 = f.y;
    if (f.state === 'charge') { f.lead = (p.y - (f.py ?? p.y)) / dt * .65; f.py = p.y; f.z += (0 - f.z) * dt * 4; f.y -= 20 * dt; f.face = Math.sign(dx) || 1; if (Math.random() < dt * 30) P.burst(f.x + (Math.random() - .5) * 260, f.y + 30, '#bff0ff', 1); if (f.clock <= 0) { f.state = 'dive'; f.clock = f.span = 1.35; f.from = [f.x, f.y]; f.mid = [p.x, p.y - 128 + (p.car ? f.lead : 0)]; f.py = undefined; f.to = [p.x + f.face * 380, Math.min(f.hy, p.y - 230)]; f.bolt = 0; play('phase'); } }
    else if (f.state === 'dive') { const u = 1 - Math.max(0, f.clock) / f.span, c = [2 * f.mid[0] - (f.from[0] + f.to[0]) / 2, 2 * f.mid[1] - (f.from[1] + f.to[1]) / 2], q = (i) => (1 - u) ** 2 * f.from[i] + 2 * u * (1 - u) * c[i] + u * u * f.to[i]; f.x = q(0); f.y = q(1); f.z *= Math.exp(-dt * 6);
      if (u > .47 && !f.bolt) { f.bolt = 1; play('bolt'); P.g.shake(4); const r = Math.max(1, Math.ceil((P.l.floor(Math.floor(f.x / CELL), Math.floor(f.y / CELL)) - f.y) / 12)); let x = f.x; for (let i = 0; i < Math.min(26, r); i++) { x += (Math.random() - .5) * 16; P.bits.push({ x, y: f.y + 20 + i * 11, vx: 0, vy: 0, g: 0, t: .3, r: 5, color: i % 2 ? '#c8f4ff' : '#ffffff' }); } if (Math.abs(p.x - f.x) < 46 && p.y > f.y && p.y - f.y < 300) P.hurt(1, f.x); }
      if (f.clock <= 0) { f.state = ''; f.wait = 2.6; } }
    else { f.glide = (f.glide || 0) + dt * .42; f.z += (24 - f.z) * dt; const tx = f.hx + Math.sin(f.glide) * f.roam, ty = f.hy + Math.sin(f.glide * 2.3) * 46, k = Math.min(1, dt * 1.1); f.x += Math.max(-190 * dt, Math.min(190 * dt, (tx - f.x) * k)); f.y += Math.max(-150 * dt, Math.min(150 * dt, (ty - f.y) * k)); if (Math.abs(f.x - x0) > dt * 12) f.face = Math.sign(f.x - x0); if (f.wait <= 0 && d < 430 && p.y > f.y + 30) { f.state = 'charge'; f.clock = .8; } }
    f.vx = (f.x - x0) / dt; f.vy = (f.y - y0) / dt; if (f.state === 'dive' && touch(f, p)) P.hurt(1, f.x);
  },
  // Tunnel-Wyrm: follows footsteps from under the floor, then bursts up, or out of a wall close by. The joints below its head shield are soft.
  wyrm(P, f, dt) {
    const p = P.p, L = f.x0 * CELL, R = f.x1 * CELL, l = P.l, inside = p.x > L - 10 && p.x < R + 10 && p.y < f.y + 40 && p.y > f.y - 200; f.clock -= dt; f.hid = (f.out || 0) < 40;
    const C = coil(f), m = C.at(Math.max(20, C.E - 125)); f.at = [f.ox + m[0] * f.face, f.oy - m[1]];
    if (f.state === 'rumble') { P.g.shake(2.5); if (Math.random() < dt * 60) P.burst(f.ox + (f.dir ? 0 : (Math.random() - .5) * 60), f.oy + (f.dir ? (Math.random() - .5) * 60 : 0), l.look.rock, 2); if (f.clock <= 0) { f.state = 'burst'; f.clock = .26; play('boom'); P.g.shake(10); P.burst(f.ox, f.oy - (f.dir ? 0 : 10), l.look.rock, 30); } }
    else if (f.state === 'burst') { f.out = f.reach * (1 - Math.max(0, f.clock) / .26); f.hid = false; if (f.clock <= 0) { f.state = 'up'; f.clock = 2.7; } }
    else if (f.state === 'up') { f.out = f.reach + Math.sin(f.t * 3) * 6; if (!f.dir) f.curl = .95 + Math.sin(f.t * 2.4) * .45; f.snap = Math.sin(f.t * 8) * .16; if (f.clock <= 0) { f.state = 'sink'; f.clock = .5; play('land'); } }
    else if (f.state === 'sink') { f.out = f.reach * Math.max(0, f.clock) / .5; if (f.clock <= 0) { f.state = ''; f.out = 0; f.wait = 2.2 + Math.random(); } }
    else { f.x += Math.max(-150 * dt, Math.min(150 * dt, (inside ? p.x : f.hx) - f.x)); f.x = Math.max(L + 40, Math.min(R - 40, f.x)); f.ox = f.x; f.oy = l.floor(Math.floor(f.x / CELL), Math.round(f.y / CELL) - 3); if (inside && Math.random() < dt * 9) P.burst(f.ox + (Math.random() - .5) * 30, f.oy, l.look.rock, 1);
      if (inside && p.floor && f.wait <= 0 && Math.abs(p.x - f.x) < 60) { const row = Math.floor((p.y - 60) / CELL), c = Math.floor(p.x / CELL); f.dir = 0; if (f.last !== 'wall') for (const s of [1, -1]) for (let i = 3; i < 11 && !f.dir; i++) if ([0, 1, 2, -1].every((k) => l.at(c + s * i, row + k - 1) === 1) && l.at(c + s * (i + 2), row) === 1) { f.dir = -s; f.ox = (c + s * i + (s > 0 ? 0 : 1)) * CELL; f.oy = p.y - 86; f.face = -s; } else if (l.solid(c + s * i, row)) break;
        f.last = f.dir ? 'wall' : 'floor'; if (!f.dir) { f.face = Math.sign(p.vx) || p.face; let up = 0; while (up < 12 && !l.solid(Math.floor(f.ox / CELL), Math.floor(f.oy / CELL) - 1 - up)) up++; f.reach = Math.min(265, up * CELL * 1.25); } else f.reach = 280; f.state = 'rumble'; f.clock = .85; play('lever'); } }
    if (!f.hid && f.state !== 'sink' && touch(f, p)) P.hurt(1, f.dir ? f.ox : f.ox - f.face * 5);
  },
};
