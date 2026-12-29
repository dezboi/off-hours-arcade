// Draws the home: a wooden house on a small island, inside a bubble among the stars.
// The house opens up around the explorer: storeys above are lifted off, walls on the near side are cut low, and so is anything tall that would hide them.
import * as THREE from '../lib/three.module.min.js';
import { WALLS, RAILS, UP, DOWN, THINGS, PLANTS, HIGH, WIDE, LONG, MID, ISLE, PARCEL, HEARTH } from './house.js';
import { furniture, picture, put, WOOD, DARK, HONEY, PALE, CREAM, RED, TEAL, STONE, STONE2, GOLD } from './homeshapes.js';
import { Mould, shapeOf, cone, ball } from './models.js';
import { beastShape } from './beasts.js';
import { K } from './kinds.js';
import { hash } from './noise.js';
import { Goods } from './homeware.js';

const ROW = 0.36, ROWS = 8, SILL = 3, HEAD = 6, LOW = 0.4, KEEN = Math.SQRT1_2;      // boards in a wall; windows sit between the sill and the head
const TALL = { fireplace: 3, books: 2.4, pantry: 2.2, stove: 2.8, counter: 1.9, workbench: 2.2, alchemy: 1.75, shelves: 1.9, wardrobe: 2.3, lookingglass: 1.95, coats: 1.85, lamp: 1.7, basin: 1.95, lanternpost: 1.75, bed: 1.25, crates: 0.95, line: 1.5, line2: 1.5, post: 1.45 };
const TREES = { blossom: 2.9, appletree: 2.8, maple: 3, birch: 3.2, pine: 2.9 };
// pictures: storey, wall (which way it runs, where), place along it, middle height, width, height, which painting
const PICS = [[1, 'z', 0, 5.12, 1.75, 0.2, 0.26, 3], [1, 'z', 0, 7.5, 1.95, 0.24, 0.2, 0], [1, 'z', 0, 7.48, 1.55, 0.2, 0.26, 1], [1, 'z', 0, 3.8, 1.7, 0.18, 0.22, 2], [1, 'x', 9, 3.4, 1.75, 0.26, 0.2, 1], [1, 'x', 9, 3.75, 1.7, 0.18, 0.24, 3], [1, 'x', 9, 6.3, 1.7, 0.3, 0.24, 0], [1, 'x', 9, 6.8, 1.75, 0.2, 0.28, 2], [1, 'x', 0, 8.3, 1.7, 0.3, 0.24, 1], [1, 'x', 0, 8.75, 1.75, 0.18, 0.24, 0], [1, 'z', 12, 3.1, 1.75, 0.32, 0.26, 0], [1, 'z', 12, 3.6, 1.7, 0.2, 0.24, 3], [1, 'x', 0, 6.1, 1.7, 0.22, 0.28, 0], [1, 'x', 0, 6.5, 1.75, 0.18, 0.2, 2],
  [2, 'z', 0, 5.75, 1.75, 0.3, 0.24, 2], [2, 'z', 0, 6.85, 1.75, 0.24, 0.3, 0], [2, 'z', 0, 8.6, 1.7, 0.2, 0.26, 3], [2, 'x', 9, 4.1, 1.75, 0.3, 0.24, 1], [2, 'x', 9, 4.6, 1.7, 0.2, 0.26, 0], [2, 'x', 0, 7.9, 1.75, 0.3, 0.24, 0], [2, 'x', 0, 8.35, 1.7, 0.18, 0.24, 3], [2, 'x', 0, 11.1, 1.75, 0.34, 0.26, 1], [2, 'x', 0, 6.2, 1.7, 0.24, 0.2, 0], [2, 'z', 12, 3.3, 1.75, 0.3, 0.24, 2]];
const GLOWS = [[1, 6.85, 4.15, 3.4], [1, 1.2, 6.3, 5], [2, 0.4, 5.05, 2.2], [2, 0.4, 7.5, 2.2], [2, 7.8, 7.7, 3.4], [0, 8.2, 0.6, 3.6]];
const base = (l) => (l - 1) * HIGH;

export class HomeStage {
  constructor(view, stage, house) { Object.assign(this, { v: view, st: stage, house, t: 0, scene: new THREE.Scene(), flames: [], hinges: [], smoke: 0 }); }
  add(geo, parent = this.scene, x = 0, y = 0, z = 0, turn = 0) { const o = new THREE.Mesh(geo, this.mat); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); o.rotation.y = turn; parent.add(o); return o; }
  make(fn, parent) { const m = new Mould(11); fn(m); return this.add(m.done(), parent); }
  async build(pause = async () => {}) {
    if (this.built) return; this.built = true; const S = this.scene; this.v.r.localClippingEnabled = true; this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.cut = [0, 1, 2].map((l) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), base(l) + 0.85)] }));
    this.sky = new THREE.HemisphereLight(0xfff0dc, 0x8a6f78, 1.5); this.sun = new THREE.DirectionalLight(0xffe2b8, 2.1); this.sun.castShadow = true; const sh = this.sun.shadow; sh.bias = -0.0006; sh.normalBias = 0.035; sh.radius = 3; sh.mapSize.set(2048, 2048); const c = sh.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 80; this.sun.target.position.set(MID[0], 0, MID[1]); this.sun.position.set(MID[0] - 17, 34, MID[1] + 12); this.warmth = new THREE.PointLight(0xff8a3c, 0, 6.5, 1.1); this.warmth.position.set(1.25, 0.75, HEARTH.z); S.add(this.sky, this.sun, this.sun.target, this.warmth);
    this.levels = [0, 1, 2].map((l) => { const g = new THREE.Group(), things = new THREE.Group(); g.add(things); S.add(g); return { g, things, walls: [], tall: [] }; });
    this.heavens(); await pause(); this.island(); await pause(); for (const l of [0, 1, 2]) { this.floor(l); await pause(); } for (const w of WALLS) { this.wall(w); await pause(); } this.stairs(); this.top(); await pause();
    const parts = new Map(); for (const [l, name, x, z, turn] of THINGS) { if (!parts.has(name)) { parts.set(name, furniture(name)); await pause(); } const out = l === 1 && !(x > 0 && x < WIDE && z > 0 && z < LONG), o = this.add(parts.get(name), out ? this.yard : this.levels[l].things, x, base(l), z, (turn * Math.PI) / 2); if (TALL[name]) (out ? this.tall : this.levels[l].tall).push({ o, l, h: TALL[name], r: name === 'fireplace' || name === 'shelves' || name === 'workbench' || name === 'alchemy' || name === 'bed' ? 0.95 : name === 'wardrobe' || name === 'counter' || name === 'books' || name === 'pantry' ? 0.65 : 0.3 }); }
    this.veg = this.yard.children.find((o) => o.geometry === parts.get('patch')); this.reaped = this.add(furniture('patchBare'), this.yard, this.veg.position.x, 0, this.veg.position.z);
    for (const [name, x, z, s] of PLANTS) { const o = this.add(shapeOf(name, K[name]), this.yard, x, 0, z, x * 7 + z); o.scale.setScalar(s); if (TREES[name]) this.tall.push({ o, l: 1, h: TREES[name] * s, r: 1 }); } await pause();
    this.goods = new Goods(this); this.flag = this.add(furniture('flag'), this.yard, 7.1, 1, 10.62); this.parcel = this.add(beastShape('parcel'), this.yard, PARCEL[0], 0, PARCEL[1], 0.4); this.parcel.scale.setScalar(1.7);
    // the fire in the hearth, and soft pools of light by the lamps
    const fire = new THREE.Group(); fire.position.set(0.44, 0.14, HEARTH.z); for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(this.st.flames[i % 2], this.st.lit); f.position.set(0.05 + (i % 2) * 0.08, 0.08, (i - 2.5) * 0.1); fire.add(f); this.flames.push(f); } this.levels[1].things.add(fire);
    for (const [l, x, z, s] of GLOWS) { const g = new THREE.Mesh(this.st.disc, this.st.glow), out = l === 1 && (z > LONG || z < 0); g.position.set(x, base(l) + 0.1, z); g.scale.setScalar(s); (out ? this.yard : this.levels[l].things).add(g); if (z === HEARTH.z) this.pool = g; }
  }
  // stars and coloured haze outside, and the bubble itself
  heavens() {
    const N = 900, a = new Float32Array(N * 3), b = new Float32Array(N); for (let i = 0; i < N; i++) { const r = 17 + hash(i, 1) * 34, t = hash(i, 2) * 6.283; a.set([MID[0] + Math.sin(t) * r, -4 - hash(i, 3) * 28, MID[1] + Math.cos(t) * r], i * 3); b[i] = hash(i, 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('k', new THREE.BufferAttribute(b, 1));
    this.su = { t: { value: 0 }, size: { value: 4 } }; const stars = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.su, transparent: true, depthWrite: false, vertexShader: `attribute float k; uniform float t, size; varying float a; varying vec3 c; void main() { a = .55 + .45 * sin(t * (.6 + k * 2.) + k * 90.); c = mix(vec3(1., .93, .75), vec3(.7, .88, 1.), step(.5, fract(k * 7.))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = size * (.5 + k * k * 1.6); }`, fragmentShader: `varying float a; varying vec3 c; void main() { float r = length(gl_PointCoord - .5); gl_FragColor = vec4(c, a * smoothstep(.5, .12, r)); }` })); stars.frustumCulled = false; this.scene.add(stars);
    for (const [x, y, z, s, hex, o] of [[-18, -24, -12, 46, 0x7a3ae0, 0.32], [28, -24, 10, 42, 0x1fa8b8, 0.24], [8, -26, 34, 40, 0xd84a9a, 0.2], [2, -24, -34, 44, 0x3a6af0, 0.26]]) { const m = this.st.halo.new.clone(); m.color.set(hex); m.opacity = o; const h = new THREE.Mesh(this.st.disc, m); h.position.set(x, y, z); h.scale.setScalar(s); this.scene.add(h); }
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(15.4, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.su.t }, vertexShader: `varying vec3 n, w; void main() { n = normalMatrix * normal; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec3 n, w; uniform float t; void main() { float f = 1. - abs(normalize(n).z); vec3 c = .6 + .4 * cos(vec3(0., 2.1, 4.2) + w.y * .35 + w.x * .18 + t * .25); gl_FragColor = vec4(mix(c, vec3(1.), .35), pow(f, 3.2) * .62 + pow(f, 12.) * .3); }` })); bubble.position.set(MID[0], 0.5, MID[1]); bubble.renderOrder = 5; this.scene.add(bubble); this.bubble = bubble;
  }
  island() {
    this.yard = new THREE.Group(); this.tall = []; this.scene.add(this.yard); const over = (x, z) => x >= 0 && x < WIDE && z >= 0 && z < LONG, tile = (m, x, z, y0, y1, top, low) => put(m, 1, y1 - y0, 1, x + 0.5, y0, z + 0.5, top, { low, speck: 0.03 });
    const deep = (x, z) => { const d = Math.hypot(x + 0.5 - MID[0], z + 0.5 - MID[1]); return d > ISLE + 0.75 ? 0 : 1.1 + (1 - d / (ISLE + 0.75)) * 6.5 + hash(x, z, 5) * 1.3; };
    this.make((m) => { for (let x = -8; x < 20; x++) for (let z = -9; z < 18; z++) { const d = deep(x, z); if (!d || over(x, z)) continue; const path = (x >= 4 && x < 6 && z >= 9 && z < 15) || (x >= 9 && x < 11 && z < 0 && z > -5) || (x === 6 && z === 11), a = (x + z) % 2; put(m, 1, 0.3, 1, x + 0.5, -0.3, z + 0.5, path ? (a ? 0xe8cf98 : 0xdfc48a) : a ? 0x7cc94a : 0x72c045, { low: path ? 0xc9a868 : 0x5aa63a, speck: 0.03 }); tile(m, x, z, -Math.min(d, 1.1), -0.3, 0x9a6a42, 0x7a5236); if (d > 1.1) tile(m, x, z, -Math.min(d, 3.3), -1.1, 0x84717a, 0x6a5a6c); } }, this.yard);
    this.make((m) => { for (let x = -8; x < 20; x++) for (let z = -9; z < 18; z++) { const d = deep(x, z); if (d > 3.3) tile(m, x, z, -Math.max(d, 4.4), over(x, z) ? -HIGH - 0.14 : -3.3, 0x6a5a6c, 0x3c3458); } });
  }
  // planks, tiles or flagstones, leaving out the stairwell
  floor(l) {
    const y = base(l), hole = l === 1 ? DOWN : l === 2 ? UP : null, rows = 36, d = LONG / rows; this.levels[l].floor = this.make((m) => {
      if (l === 0) { for (let z = 0; z < 12; z++) for (let x = 0; x < 16; x++) put(m, 0.74, 0.12, 0.74, (x + 0.5) * 0.75, y - 0.12, (z + 0.5) * 0.75, [STONE, 0xb4aca2, 0x9a948e, 0xaaa09a][Math.floor(hash(x, z, 3) * 4)], { low: STONE2, speck: 0.02 }); put(m, WIDE, 0.04, LONG, MID[0], y - 0.13, MID[1], 0x5a5458); return; }
      for (let r = 0; r < rows; r++) { const z0 = r * d, z = z0 + d / 2, gap = hole && z > 4 && z < 8 ? [hole.x0 - 0.02, hole.x1 + 0.05] : null, tiles = z < 3.6 && (l === 1 || l === 2); let x = tiles ? 7.4 : 0; if (tiles && r % 2 === 0) for (let i = 0; i < 15; i++) { const w = i === 14 ? 0.4 : 0.5, a = (i + r / 2) % 2; put(m, w - 0.008, 0.12, Math.min(0.5, 3.6 - z0) - 0.008, i * 0.5 + w / 2, y - 0.12, z0 + Math.min(0.5, 3.6 - z0) / 2, l === 1 ? (a ? 0xf6ead0 : 0xd88f5c) : a ? 0xf4f7f4 : 0x7cc0c8, { speck: 0.015 }); }
        while (x < WIDE - 0.01) { let e = Math.min(WIDE, x + 1.3 + hash(r, Math.round(x * 10), l) * 1.8); if (gap) { if (x < gap[0] && e > gap[0]) e = gap[0]; else if (x >= gap[0] - 0.01 && x < gap[1]) { x = gap[1]; continue; } } if (WIDE - e < 0.3) e = WIDE; put(m, e - x - 0.01, 0.12, d - 0.01, (x + e) / 2, y - 0.12, z, [0xc98a4c, 0xbf7f42, 0xd2965a, 0xb8763c][Math.floor(hash(r, Math.round(x * 10), l + 5) * 4)], { speck: 0.02 }); x = e; } }
    }, this.levels[l].g);
  }
  wall(w) {
    const L = this.levels[w.level], y = base(w.level), X = w.along === 'x', out = w.out ? (X ? w.out[1] : w.out[0]) : 0, bar = (m, a, b, y0, h, off, t, c, o) => { if (b - a > 0.005) X ? put(m, b - a, h, t, (a + b) / 2, y + y0, w.at + off, c, o) : put(m, t, h, b - a, w.at + off, y + y0, (a + b) / 2, c, o); };
    const paper = (at) => { if (w.level === 0) return null; const cool = X ? w.at < 3 && at < 7.4 : w.at < 3 && at < 3.6; return cool ? (w.level === 1 ? 0xf6e3b8 : 0xd3ecea) : w.level === 1 ? 0xd79f62 : 0xe2b27a; };
    const boards = (m, a, b, r0, r1) => { for (let r = r0; r < r1; r++) { if (w.level === 0) { let x = a, i = 0; while (x < b - 0.01) { let e = Math.min(b, x + 0.35 + hash(r, i, 7) * 0.4); if (b - e < 0.15) e = b; bar(m, x, e, r * ROW, ROW - 0.01, 0, 0.2, [0x9c948e, 0x8c8480, 0xa8a098, 0x948a86][Math.floor(hash(r, i, w.at * 3) * 4)], { speck: 0.03 }); x = e; i++; } continue; } for (const [s, e] of [[a, Math.min(b, X ? 7.4 : 3.6)], [Math.max(a, X ? 7.4 : 3.6), b]]) if (e - s > 0.005) { const c = new THREE.Color(paper((s + e) / 2)).multiplyScalar(r < 2 ? 0.8 : 0.96 + (r % 2) * 0.05).getHex(); bar(m, s, e, r * ROW, ROW, out ? -out * 0.045 : 0, out ? 0.09 : 0.14, c, { speck: 0.012 }); } if (out) bar(m, a, b, r * ROW + 0.01, ROW - 0.02, out * 0.05, 0.1, r % 2 ? 0xa8683a : 0x9a5c32, { low: 0x84492a, speck: 0.03 }); } };
    const spans = []; let at = w.from; for (const g of w.gaps) { spans.push([at, g.a, null], [g.a, g.b, g.kind]); at = g.b; } spans.push([at, w.to, null]);
    const low = this.make((m) => { for (const [a, b, kind] of spans) if (kind !== 'door' && kind !== 'way') { boards(m, a, b, 0, 1); bar(m, a, b, ROW, 0.05, 0, 0.22, w.level ? 0x8a5530 : 0x6e6866); } }, L.g); if (!w.out) { L.walls.push({ low }); return; }
    const full = this.make((m) => {
      for (const [a, b, kind] of spans) {
        if (!kind) { boards(m, a, b, 0, ROWS); continue; } boards(m, a, b, HEAD, ROWS); const top = HEAD * ROW, sill = kind === 'window' ? SILL * ROW : 0; if (sill) boards(m, a, b, 0, SILL);
        for (const s of [a, b]) bar(m, s - 0.05, s + 0.05, sill, top - sill, 0, 0.26, DARK); bar(m, a - 0.1, b + 0.1, top - 0.02, 0.1, 0, 0.28, DARK);
        if (kind === 'window') { bar(m, a - 0.1, b + 0.1, sill - 0.05, 0.08, 0, 0.34, PALE); bar(m, a, b, sill, top - sill, 0, 0.03, 0xfff2c4, { low: 0xffdf9a, speck: 0 }); bar(m, (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, sill, top - sill, 0, 0.09, DARK); bar(m, a, b, (sill + top) / 2, 0.04, 0, 0.09, DARK); const c = w.level === 1 ? RED : TEAL; for (const s of [a, b]) { const k = s === a ? 1 : -1; bar(m, Math.min(s - k * 0.08, s + k * 0.16), Math.max(s - k * 0.08, s + k * 0.16), sill - 0.12, top - sill + 0.12, -out * 0.13, 0.06, c, { speck: 0.05 }); } bar(m, a - 0.18, b + 0.18, top + 0.02, 0.035, -out * 0.14, 0.035, GOLD); if (w.level === 1) { bar(m, a + 0.05, b - 0.05, sill - 0.2, 0.16, out * 0.2, 0.2, WOOD); for (let i = 0; i < (b - a) * 5; i++) { const p = a + 0.12 + i * 0.2; if (p < b - 0.08) { const q = [p, y + sill + 0.02, w.at + out * 0.2]; m.add(ball(0), 0x4f9e3e, { at: X ? q : [q[2], q[1], q[0]], size: 0.09 }); m.add(ball(0), [0xff6a8a, 0xffd35a, 0xffffff, 0xff8a4a][i % 4], { at: X ? [q[0], q[1] + 0.07, q[2] + out * 0.03] : [q[2] + out * 0.03, q[1] + 0.07, q[0]], size: 0.055 }); } } } }
      }
      bar(m, w.from - 0.1, w.to + 0.1, ROW * ROWS, 0.12, out * 0.03, 0.26, w.level ? 0x7d4c28 : 0x6e6866, {}); for (const s of [w.from, w.to]) if (w.level) bar(m, s - 0.11, s + 0.11, 0, ROW * ROWS, out * 0.03, 0.26, 0x7d4c28);
      for (const [l, along, at, x, cy, pw, ph, kind] of PICS) if (l === w.level && along === w.along && at === w.at) { const p = new Mould(3); picture(p, kind, pw, ph, x, 0, along); for (let i = 0; i < p.p.length; i += 3) { const j = X ? 2 : 0; p.p[i + j] = w.at - out * (0.09 + p.p[i + j]); p.p[i + 1] += y + cy; } if (out > 0) for (let i = 0; i < p.p.length; i += 9) for (let k = 0; k < 3; k++) { [p.p[i + k], p.p[i + 3 + k]] = [p.p[i + 3 + k], p.p[i + k]]; [p.c[i + k], p.c[i + 3 + k]] = [p.c[i + 3 + k], p.c[i + k]]; } m.p.push(...p.p); m.c.push(...p.c); m.s.push(...p.s); }
      if (!X && w.at === 0 && w.level) put(m, 0.62, HIGH, 1.2, -0.38, y, HEARTH.z, STONE, { low: STONE2, lump: 0.01 });
    }, L.g);
    const rec = { low, full, out: w.out }; L.walls.push(rec); for (const d of this.house.doors) if (d.wall === w) this.leaf(d, rec, L.g);
  }
  // a door on its hinges, whole for a tall wall and short for one that is cut low
  leaf(d, wall, parent) {
    const front = d.z > 0, out = front ? 1 : -1, w = 1.1, h = HEAD * ROW - 0.05, top = front ? 0x3f8a7c : 0x3f6a9a, low = front ? 0x2f6c62 : 0x2f5078, g = new THREE.Group(); g.position.set(d.x + 0.55, 0, d.z + out * 0.09); parent.add(g);
    const whole = this.make((m) => { put(m, w, h, 0.07, -w / 2, 0.02, 0, top, { low }); for (const s of [-1, 1]) { put(m, w - 0.24, 0.66, 0.03, -w / 2, 1.2, s * 0.035, 0xfff2c4, { speck: 0 }); put(m, 0.05, 0.66, 0.045, -w / 2, 1.2, s * 0.035, low); put(m, w - 0.3, 0.6, 0.03, -w / 2, 0.3, s * 0.035, front ? 0x4f9c8d : 0x4f7cae); m.add(ball(1), GOLD, { at: [-w + 0.12, 1, s * 0.075], size: 0.05 }); } }, g), short = this.make((m) => { put(m, w, 0.42, 0.07, -w / 2, 0.02, 0, top, { low }); }, g);
    this.hinges.push({ d, g, whole, short, wall, out });
  }
  stairs() {
    const steps = (g, x0, x1, y0, up) => this.make((m) => { for (let i = 0; i < 12; i++) { const z = up ? 8 - (i + 0.5) / 3 : 4 + (11 - i + 0.5) / 3, h = (i + 1) * 0.25; put(m, x1 - x0, h - 0.05, 0.334, (x0 + x1) / 2, y0, z, i % 2 ? 0xb8763c : 0xbf7f42, { low: 0x9a5f34 }); put(m, x1 - x0 + 0.03, 0.055, 0.38, (x0 + x1) / 2, y0 + h - 0.055, z + (up ? 0.02 : 0.02), 0xdba262); put(m, (x1 - x0) * 0.56, 0.018, 0.385, (x0 + x1) / 2, y0 + h, z + 0.02, 0xb8443a); } }, g);
    this.up = steps(this.levels[1].g, 10.66, 11.9, 0, true); this.down = steps(this.levels[0].g, 9.16, 10.52, -HIGH, false);
    for (const l of [1, 2]) this.make((m) => { for (const [n, x0, z0, x1, z1] of RAILS) { if (n !== l) continue; const X = z0 === z1, len = X ? x1 - x0 : z1 - z0, c = Math.max(1, Math.round(len / 0.28)); X ? put(m, len + 0.1, 0.07, 0.1, (x0 + x1) / 2, base(l) + 0.86, z0, HONEY) : put(m, 0.1, 0.07, len + 0.1, x0, base(l) + 0.86, (z0 + z1) / 2, HONEY); for (let i = 0; i <= c; i++) put(m, i % c ? 0.045 : 0.1, i % c ? 0.86 : 1, i % c ? 0.045 : 0.1, x0 + ((x1 - x0) * i) / c, base(l), z0 + ((z1 - z0) * i) / c, i % c ? CREAM : WOOD); } }, this.levels[l].g);
  }
  top() {
    const y = HIGH * 2, rise = 2.7, over = 0.55, half = LONG / 2 + over, len = Math.hypot(half, rise + 0.33), lean = Math.atan2(rise + 0.33, half), rows = 11; this.roof = this.make((m) => {
      for (const s of [-1, 1]) for (let r = 0; r < rows; r++) { const k = (r + 0.5) / rows, z = MID[1] + s * half * (1 - k), h = y - 0.33 + (rise + 0.33) * k + 0.12; for (let i = 0; i < 14; i++) { const w = (WIDE + over * 2) / 14, x = -over + (i + 0.5) * w; m.add(new THREE.BoxGeometry(w - 0.012, 0.13, len / rows + 0.08), [0xb8503c, 0xc65c44, 0xa84634, 0xbe5640][Math.floor(hash(r, i, s + 2) * 4)], { at: [x, h + hash(i, r, s + 4) * 0.02, z], turn: [s * lean + s * 0.05, 0, 0], low: 0x8e3a2c }); } }
      put(m, WIDE + over * 2 + 0.1, 0.16, 0.26, MID[0], y + rise + 0.08, MID[1], 0x8e3a2c); for (const x of [0, WIDE]) for (let r = 0; r < 9; r++) { const w = LONG * (1 - (r + 0.4) / 9.2); put(m, 0.16, rise / 9 + 0.01, w, x, y + (r * rise) / 9, MID[1], r % 2 ? 0xa8683a : 0x9a5c32); }
      for (const x of [-0.1, WIDE + 0.1]) { m.add(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 18), DARK, { at: [x, y + 1.05, MID[1]], turn: [0, 0, Math.PI / 2] }); m.add(new THREE.CylinderGeometry(0.36, 0.36, 0.13, 18), 0xffe9a8, { at: [x, y + 1.05, MID[1]], turn: [0, 0, Math.PI / 2], speck: 0 }); }
      put(m, 0.62, 3.3, 1.0, -0.38, y, HEARTH.z, STONE, { low: STONE2 }); put(m, 0.76, 0.16, 1.14, -0.38, y + 3.3, HEARTH.z, 0xc4bcb0); put(m, 0.4, 0.2, 0.7, -0.38, y + 3.4, HEARTH.z, 0x5a4a48);
    });
  }

  come() { this.goods.match(this.st.g.s.home.set); this.v.home = this; this.scene.add(this.v.me.root, this.v.puff); this.v.r.setClearColor(0x1a1446); this.st.sweep.visible = false; }
  go() { if (this.v.home !== this) return; this.v.home = null; this.v.scene.add(this.v.me.root, this.v.puff); }
  // would the house hide someone standing here, outside?
  behind(p, cx, cz) { for (let t = 0; t < 11; t += 0.25) { const x = p.x + cx * t, z = p.z + cz * t; if (x > -0.8 && x < WIDE + 0.5 && z > -0.5 && z < LONG + 0.5 && t * KEEN < HIGH * 2 + 2.6 - Math.abs(z - MID[1]) * 0.6) return true; } return false; }
  draw(dt, yaw, p) {
    const t = (this.t += dt), H = this.house, L = H.level, cx = Math.sin(yaw), cz = Math.cos(yaw), indoors = H.indoors, open = indoors || this.behind(p, cx, cz), [a, b, c] = this.levels, whole = !open;
    this.yard.visible = L > 0; a.g.visible = L === 0 || open; a.things.visible = a.floor.visible = L === 0; b.g.visible = L > 0; c.g.visible = L === 2 || whole; this.roof.visible = whole; b.things.visible = c.things.visible = open;
    this.levels.forEach((S, l) => { for (const w of S.walls) { if (!w.full) { w.low.visible = l === L && open; continue; } const shut = whole || l < L; w.full.visible = shut ? l > 0 : l === L && indoors && w.out[0] * cx + w.out[1] * cz < 0.05; w.low.visible = !w.full.visible && l === L; } });
    for (const q of this.hinges) { const k = q.d.k, e = k * k * (3 - 2 * k); q.g.rotation.y = q.out * e * 3.0; q.whole.visible = q.wall.full.visible; q.short.visible = q.wall.low.visible; }
    const hides = (q) => { const dx = q.o.position.x - p.x, dz = q.o.position.z - p.z, deep = dx * cx + dz * cz, side = Math.abs(dx * cz - dz * cx); return deep > -0.35 && side < q.r + 0.42 && base(q.l) + q.h - p.y > (deep - q.r) * KEEN; };
    for (const q of [...this.tall, ...this.levels[L].tall]) q.o.material = hides(q) ? this.cut[q.l] : this.mat; this.goods.draw(dt, L, hides); const steps = (s, y) => { const on = p.z > 4 && p.z < 8 && p.x > s.x0 - 0.1 && p.x < s.x1 + 0.1; for (let t = 0.1; !on && t < 5; t += 0.1) { const x = p.x + cx * t, z = p.z + cz * t; if (x > s.x0 - 0.35 && x < s.x1 + 0.35 && z > 3.8 && z < 8.2 && y + ((8.2 - z) / 4) * HIGH > p.y + 0.3 + t * KEEN) return true; } return false; };
    this.up.material = L === 1 && steps(UP, 0) ? this.cut[1] : this.mat; this.down.material = L === 0 && steps(DOWN, -HIGH) ? this.cut[0] : this.mat;
    this.flames.forEach((f, i) => { const k = 0.8 + Math.sin(t * (6.5 + i * 1.7) + i * 2) * 0.22; f.scale.set(1.15 - k * 0.15, k, 1.15 - k * 0.15); f.rotation.y = t * (1 + i * 0.4); }); this.warmth.intensity = L === 1 && open ? 7 + Math.sin(t * 9) * 0.7 + Math.sin(t * 5.3) * 0.7 : 0; this.pool.scale.setScalar(4.8 + Math.sin(t * 9) * 0.18);
    this.su.t.value = t; this.su.size.value = (this.v.h / this.v.tall) * 0.24 * this.v.pr; const h = this.st.g.s.home; this.parcel.visible = Object.keys(h.parcel).length > 0; this.veg.visible = this.st.g.grown; this.reaped.visible = !this.veg.visible; this.flag.rotation.x = Object.keys(h.orders).length ? 0 : 1.5;
    if (whole && (this.smoke -= dt) < 0) { this.smoke = 0.5; this.v.burst(-0.38, 9.5, HEARTH.z, 0xe8e0ea, 1, 0.25, 0.2, 2.6); }
    this.st.arms(dt, p, this.st.g.act);
  }
}
