// Draws the neighborhood: streets, houses, hedges, trees. Everything here is dimmed where the kid cannot see (see dim()).
import * as THREE from '../lib/three.module.min.js';
import { NODES, EDGES, links, ROAD, WALK, END, houses, hedges, trees, STORE, LAMPS, cars } from './streets.js';
import { SIGHT } from './rules.js';
const { cos, sin, hypot, atan2, PI } = Math;

// What the kid sees, handed to every material: the middle, the way they look, and how far each of 720 looks gets.
export const view = { eye: { value: new THREE.Vector3() }, rays: { value: new THREE.DataTexture(new Float32Array(720), 720, 1, THREE.RedFormat, THREE.FloatType) }, late: { value: 0 }, lamps: { value: Array.from({ length: 20 }, () => new THREE.Vector2(1e6, 1e6)) } };
export function dim(m, give = 1.2) { // give: how far past the first wall still counts as seen, so the fronts and roofs of houses stay lit
  m.onBeforeCompile = (s) => { s.uniforms.eye = view.eye; s.uniforms.rays = view.rays; s.uniforms.late = view.late; s.uniforms.lamps = view.lamps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform vec3 eye; uniform sampler2D rays; uniform float late; uniform vec2 lamps[20]; float ray(float i) { return texelFetch(rays, ivec2(int(mod(i, 720.0)), 0), 0).r; }')
      .replace('#include <tonemapping_fragment>', `{ vec2 d = vAt - eye.xy; float l = length(d), a = atan(d.y, d.x), t = (a + PI) / (2.0 * PI) * 720.0, i = floor(t), r = mix(ray(i), ray(i + 1.0), t - i);
        float off = abs(mod(a - eye.z + PI, 2.0 * PI) - PI), lit = (1.0 - smoothstep(${(SIGHT.half - 0.16).toFixed(3)}, ${SIGHT.half.toFixed(3)}, off)) * (1.0 - smoothstep(r + ${give.toFixed(1)}, r + ${(give + 2).toFixed(1)}, l)); lit = max(lit, 1.0 - smoothstep(3.0, 7.0, l));
        float pool = 0.0; if (late > 0.5) { for (int k = 0; k < 20; k++) pool = max(pool, 1.0 - smoothstep(${(SIGHT.pool * 0.55).toFixed(1)}, ${(SIGHT.pool + 2).toFixed(1)}, distance(vAt, lamps[k]))); lit *= max(pool, 1.0 - smoothstep(${(SIGHT.dark * 0.5).toFixed(1)}, ${(SIGHT.dark + 4).toFixed(1)}, l)); }
        vec3 c = gl_FragColor.rgb; float g = dot(c, vec3(0.3, 0.55, 0.15)); gl_FragColor.rgb = mix(mix(vec3(g), c, 0.35) * vec3(0.17, 0.2, 0.33) * (1.0 - 0.45 * late + pool * 1.1), c, lit); gl_FragColor.rgb *= mix(vec3(1.0), vec3(2.7, 1.95, 1.0), pool * late); }\n#include <tonemapping_fragment>`); };
  m.customProgramCacheKey = () => `dim${give}`; return m;
}

class Pile { // gathers colored shapes into one
  constructor() { this.p = []; this.n = []; this.c = []; }
  face(pts, color) { const c = new THREE.Color(color), [a, b, d] = pts.map((q) => new THREE.Vector3(...q)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (let i = 2; i < pts.length; i++) for (const q of [pts[0], pts[i - 1], pts[i]]) { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); } }
  add(g, color, m) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const c = new THREE.Color(color); this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) this.c.push(c.r, c.g, c.b); }
  box(f, x1, x2, y1, y2, z1, z2, color, top = color) { const q = (x, y, z) => f(x, y, z), F = [[[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]], [[x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1]], [[x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2]], [[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]]]; for (const w of F) this.face(w.map((v) => q(...v)), color); this.face([[x1, y2, z2], [x2, y2, z2], [x2, y2, z1], [x1, y2, z1]].map((v) => q(...v)), top); }
  mesh(give, skin) { const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, skin ?? dim(new THREE.MeshLambertMaterial({ vertexColors: true }), give)); m.castShadow = m.receiveShadow = true; return m; }
}
const WALLS = [0xe9dcc3, 0xb9cdd6, 0xd9b99a, 0xc9d2b0, 0xe6e2da, 0xd8a79a], ROOFS = [0x7a4a3c, 0x4f5661, 0x6b5b4b, 0x8a4038], DOORS = [0xa33a2c, 0x2f5d73, 0x3f6b48, 0xe0b23a];

export function scenery(scene) {
  const flat = (shapes, y, color) => { const g = new Pile(); for (const s of shapes) g.face(s.map(([x, z]) => [x, y, z]), color); const m = g.mesh(1.2); m.castShadow = false; scene.add(m); };
  const strip = ([ax, az], [bx, bz], w, a = 0, b = 0) => { const l = hypot(bx - ax, bz - az), u = (bx - ax) / l, v = (bz - az) / l, p = (d, s) => [ax + u * d - v * s, az + v * d + u * s]; return [p(a, w), p(l - b, w), p(l - b, -w), p(a, -w)]; };
  const round = ([x, z], r) => Array.from({ length: 28 }, (_, i) => [x + cos(-i * PI / 14) * r, z + sin(-i * PI / 14) * r]), layer = (w) => [...EDGES.map(([a, b]) => strip(NODES[a], NODES[b], w)), ...NODES.map((n, i) => round(n, links[i].length === 1 ? END - ROAD + w : w))];
  flat([[[-2600, 2600], [2600, 2600], [2600, -2600], [-2600, -2600]]], 0, 0x6f9f4a); flat(layer(WALK), 0.04, 0xc6c1b4);
  const out = (b) => (x, y, z) => [b.x + cos(b.a) * x - sin(b.a) * z, y, b.z + sin(b.a) * x + cos(b.a) * z]; // a house's own sides; its front is -z
  flat(houses.map((h) => { const f = out(h), q = (x, z) => { const p = f(x, 0, z); return [p[0], p[2]]; }; return [q(7, -12), q(18, -12), q(18, -38), q(7, -38)]; }), 0.06, 0xb5b0a4);
  flat(houses.map((h) => { const f = out(h), q = (x, z) => { const p = f(x, 0, z); return [p[0], p[2]]; }; return [q(-7.5, -12), q(-4.5, -12), q(-4.5, -31), q(-7.5, -31)]; }), 0.07, 0xc6c1b4);
  flat(layer(ROAD + 0.9), 0.1, 0x9d998e); flat(layer(ROAD), 0.14, 0x5b5f67);
  flat(EDGES.flatMap(([a, b]) => { const l = hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]), o = []; for (let d = 26; d < l - 30; d += 17) o.push(strip(NODES[a], NODES[b], 0.3, d, l - d - 7)); return o; }), 0.18, 0xe3cf8a);

  const H = new Pile(); for (const h of houses) { const f = out(h), k = h.look, wall = WALLS[k % 6], roof = ROOFS[(k >> 3) % 4], trim = 0xf6f2e8, glass = 0x2b3a4a, top = 10;
    H.box(f, -20, 4, 0, top, -12, 12, wall); H.box(f, 4, 20, 0, 8.5, -11, 10, wall); // the house and its garage
    const gable = (x1, x2, z1, z2, y, up) => { const m = (z1 + z2) / 2, o = 1.4; H.face([f(x1 - o, y - 0.6, z1 - o), f(x1 - o, y + up, m), f(x2 + o, y + up, m), f(x2 + o, y - 0.6, z1 - o)], roof); H.face([f(x2 + o, y - 0.6, z2 + o), f(x2 + o, y + up, m), f(x1 - o, y + up, m), f(x1 - o, y - 0.6, z2 + o)], roof); H.face([f(x2, y, z2), f(x2, y, z1), f(x2, y + up - 0.5, m)], wall); H.face([f(x1, y, z1), f(x1, y, z2), f(x1, y + up - 0.5, m)], wall); };
    gable(-20, 4, -12, 12, top, 7.5); gable(4, 20, -11, 10, 8.5, 5);
    const pane = (x1, x2, y1, y2, z, c, e = 0.45) => { H.box(f, x1 - e, x2 + e, y1 - e, y2 + e, z - 0.25, z + 0.1, trim); H.box(f, x1, x2, y1, y2, z - 0.4, z + 0.1, c); };
    pane(-7.8, -4.2, 0.6, 7.6, -12, DOORS[(k >> 5) % 4]); pane(-17.5, -11, 3.4, 7.4, -12, glass); pane(-1.5, 2.2, 3.4, 7.4, -12, glass); pane(7.5, 17.5, 0.6, 7, -11, 0xe8e4da); H.box(f, -8.6, -3.4, 0, 0.6, -14.5, -12, 0xaaa59a);
    for (const [x, s] of [[-20, -1], [20, 1]]) H.box(f, s < 0 ? x - 0.35 : x, s < 0 ? x : x + 0.35, 3.4, 7, -4, 2, glass); pane(-15, -9, 3.4, 7.2, 12.3, glass); H.box(f, -14, -11, top, top + 9.5, 2, 5, 0x9a5a48); }
  scene.add(H.mesh(27));
  const G = new Pile(); for (const h of hedges) G.box(out(h), -h.hx, h.hx, 0, 5, -h.hz, h.hz, 0x3c6b38, 0x4d8444);
  for (const t of trees) { const M = (x, y, z) => new THREE.Matrix4().makeTranslation(t.x + x * t.s, y * t.s, t.z + z * t.s); G.add(new THREE.CylinderGeometry(0.5 * t.s, 0.75 * t.s, 5 * t.s, 7), 0x6d4f38, M(0, 2.5, 0)); const c = [0x4f8a3e, 0x6a9a3a, 0xb9762f][t.c]; for (const [x, y, z, r] of [[0, 7.2, 0, 3.6], [1.9, 5.9, 1, 2.4], [-1.7, 6.1, -1.2, 2.5]]) G.add(new THREE.IcosahedronGeometry(r * t.s, 1), c, M(x, y, z)); }
  const bulbs = new Pile(); for (const l of LAMPS) { if (l.wall) continue; const f = out(l); G.box(f, -0.22, 0.22, 0, 15, -0.22, 0.22, 0x59606b); G.box(f, 0, 4.6, 14.6, 15, -0.16, 0.16, 0x59606b); G.box(f, 3, 5.6, 14.3, 15.1, -0.55, 0.55, 0x59606b); bulbs.box(f, 3.2, 5.4, 13.9, 14.3, -0.45, 0.45, 0xffffff); }
  { const m = bulbs.mesh(3.5, new THREE.MeshBasicMaterial({ color: SIGHT.late ? 0xffe2a0 : 0x8a8f96 })); m.castShadow = m.receiveShadow = false; scene.add(m); }
  scene.add(G.mesh(3.5)); if (STORE) ({ school, park }[STORE.kind] ?? store)(scene, flat, out);
}

// The corner store, its lot and the parked cars. Its windows and sign are lit, so they are never dimmed.
function store(scene, flat, out) {
  const at = (u, v) => { const p = STORE.at(u, v); return [p.x, p.z]; }, r = (u1, u2, v1, v2) => { const q = [at(u1, v2), at(u2, v2), at(u2, v1), at(u1, v1)]; return STORE.s > 0 ? q : q.reverse(); }, lines = [];
  flat([r(-52, 52, 17, 96), r(-41, -22, 9, 18), r(22, 41, 9, 18)], 0.16, 0x666a71); flat([r(-37, 37, 65, 70.5)], 0.3, 0xbdb8ab); for (const u of [-51, -41, -31, 29, 39.5, 50.5]) lines.push(r(u - 0.3, u + 0.3, 55, 71)); for (const u of [-13.5, -4.5, 4.5]) lines.push(r(u - 0.3, u + 0.3, 20.5, 37.5)); flat(lines, 0.2, 0xe9e6da);
  const P = new Pile(), f = out(STORE.box), W = 0xe7dcc4, trim = 0xf6f2e8, red = 0xb23a2e; P.box(f, -36, 36, 0, 14, -12, 12, W, 0x777b80); P.box(f, -36.6, 36.6, 13.2, 15.2, -12.6, -11.4, trim); P.box(f, -36.6, 36.6, 13.2, 15.2, 11.4, 12.6, trim); for (const s of [-1, 1]) P.box(f, s * 36 - 0.6, s * 36 + 0.6, 13.2, 15.2, -12.6, 12.6, trim);
  P.box(f, -16, 16, 14, 19.5, -12.8, -11.2, red); for (let i = 0; i < 18; i++) { const x = -36 + i * 4, c = i % 2 ? trim : red; P.face([f(x + 4, 9.4, -16.5), f(x, 9.4, -16.5), f(x, 11.6, -12), f(x + 4, 11.6, -12)], c); P.face([f(x + 4, 8.5, -16.5), f(x, 8.5, -16.5), f(x, 9.4, -16.5), f(x + 4, 9.4, -16.5)], c); }
  for (const x of [-33, -24.5, -16, 9, 17.5, 26]) P.box(f, x - 0.5, x + 7.5, 1.6, 8.4, -12.25, -12, trim); P.box(f, -5.2, 5.2, 0, 8.6, -12.25, -12, trim); P.box(f, 10, 20, 14, 17.5, 0, 7, 0x8d9298); P.box(f, -33, -27, 0.3, 4.2, -14.6, -12.6, 0x4b7fa8); // the last two: a cooler on the roof and an ice chest by the wall
  for (const c of cars) { const g = out(c), k = [0x3f6ea5, 0xb8bcc2, 0x8e2f2b, 0x3d6a52, 0xd8c48a, 0x2f3238][c.look], gl = 0x27323e; P.box(g, -7.4, 7.4, 0.9, 3.3, -3.1, 3.1, k); P.box(g, -4.4, 3.4, 3.3, 5.3, -2.7, 2.7, gl, k); P.box(g, -0.7, -0.2, 3.3, 5.32, -2.75, 2.75, k); for (const x of [-4.7, 4.6]) for (const z of [-2.9, 2.9]) P.add(new THREE.CylinderGeometry(1.25, 1.25, 0.7, 12).rotateX(PI / 2), 0x1e2024, new THREE.Matrix4().makeRotationY(-c.a).setPosition(...g(x, 1.25, z))); for (const z of [-2.1, 2.1]) { P.box(g, 7.3, 7.55, 1.9, 2.6, z - 0.6, z + 0.6, 0xf4efd8); P.box(g, -7.55, -7.3, 1.9, 2.6, z - 0.6, z + 0.6, 0xa8271f); } }
  scene.add(P.mesh(27));
  lit(scene, f, [[-33, -26, 2.1, 7.9], [-24.5, -17.5, 2.1, 7.9], [-16, -9, 2.1, 7.9], [9, 16, 2.1, 7.9], [17.5, 24.5, 2.1, 7.9], [26, 33, 2.1, 7.9], [-4.7, -0.15, 0.3, 8.1], [0.15, 4.7, 0.3, 8.1]]); board(scene, f, 'CORNER STORE', 15.4, 14.3, 19.3, '#b23a2e', '#fff6de');
}
// Lit windows on the front of a building, and a sign with its name on it.
function lit(scene, f, panes) {
  const glow = new THREE.BufferGeometry(), v = []; for (const [x1, x2, y1, y2] of panes) { const q = [f(x2, y1, -12.4), f(x1, y1, -12.4), f(x1, y2, -12.4), f(x2, y2, -12.4)]; for (const i of [0, 1, 2, 0, 2, 3]) v.push(...q[i]); } glow.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); scene.add(new THREE.Mesh(glow, new THREE.MeshBasicMaterial({ color: 0xffe6a8 })));
}
function board(scene, f, text, w, y1, y2, back, ink) {
  const pic = document.createElement('canvas'); pic.width = 1024; pic.height = Math.round(512 * (y2 - y1) / w); const g = pic.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, 1024, pic.height); g.fillStyle = ink; g.font = `800 ${Math.round(pic.height * 0.7)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, pic.height * 0.535, 960); const tex = new THREE.CanvasTexture(pic); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sg = new THREE.BufferGeometry(), a = [f(w, y1, -12.95), f(-w, y1, -12.95), f(-w, y2, -12.95), f(w, y2, -12.95)]; sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => a[i]), 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); scene.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex })));
}

// The school: a brick building with a paved yard in front, a bus, a bicycle rack and a flag.
function school(scene, flat, out) {
  const at = (u, v) => { const p = STORE.at(u, v); return [p.x, p.z]; }, r = (u1, u2, v1, v2) => { const q = [at(u1, v2), at(u2, v2), at(u2, v1), at(u1, v1)]; return STORE.s > 0 ? q : q.reverse(); };
  flat([r(-52, 52, 17, 96), r(-41, -22, 9, 18), r(22, 41, 9, 18)], 0.16, 0x74777c); flat([r(-45, 45, 65, 70.5), r(-4, 4, 38, 65)], 0.3, 0xbdb8ab); flat([r(-50, -16, 41.6, 42), r(-50, -16, 64, 64.4), r(-50, -49.6, 42, 64), r(-16.4, -16, 42, 64), r(-33.2, -32.8, 42, 64)], 0.2, 0xe9e6da);
  const P = new Pile(), f = out(STORE.box), brick = 0xa4553f, trim = 0xefe9dc; P.box(f, -44, 44, 0, 17, -12, 12, brick, 0x777b80); for (const [a, b] of [[-12.6, -11.4], [11.4, 12.6]]) P.box(f, -44.6, 44.6, 16.2, 18, a, b, trim); for (const s of [-1, 1]) P.box(f, s * 44 - 0.6, s * 44 + 0.6, 16.2, 18, -12.6, 12.6, trim); P.box(f, -44.3, 44.3, 0, 1.4, -12.3, 12.3, 0x8b8a86);
  P.box(f, -11, 11, 16, 22, -12.8, -9, trim, 0x777b80); P.box(f, -7.5, 7.5, 9.6, 10.6, -18, -12, trim); for (const x of [-6.8, 6.1]) P.box(f, x, x + 0.7, 0, 9.6, -17.6, -16.9, trim); P.box(f, -5.4, 5.4, 0, 9.2, -12.25, -12, trim); P.box(f, 20, 32, 17, 20, 0, 7, 0x8d9298);
  const panes = [[-4.9, -0.2, 0.3, 8.7], [0.2, 4.9, 0.3, 8.7]]; for (const s of [-1, 1]) for (const x of [13.5, 23.5, 33.5]) { const a = s > 0 ? x : -x - 8; P.box(f, a - 0.5, a + 8.5, 4, 12.5, -12.25, -12, trim); for (const d of [0, 2.8, 5.6]) panes.push([a + d, a + d + 2.4, 4.5, 12]); }
  for (const c of cars) { const g = out(c);
    if (c.kind === 'bus') { const y = 0xf2b21f, k = 0x1e2024, gl = 0x27323e; P.box(g, -17, 12.5, 1.3, 9.8, -3.8, 3.8, y); P.box(g, 12.5, 17, 1.3, 5.2, -3.4, 3.4, y); P.box(g, -16.5, 12, 9.8, 10.2, -3.4, 3.4, 0xf4efd8); P.box(g, -17.1, 12.6, 3, 3.4, -3.9, 3.9, k); P.box(g, -17.1, 12.6, 4.4, 4.7, -3.9, 3.9, k); for (let x = -15.5; x < 10; x += 4) P.box(g, x, x + 3.2, 5.9, 8.5, -3.92, 3.92, gl); P.box(g, 12.4, 12.7, 5.6, 8.9, -3.2, 3.2, gl); for (const z of [-2.3, 2.3]) P.box(g, 16.9, 17.2, 2.4, 3.3, z - 0.6, z + 0.6, 0xf4efd8); for (const x of [-10, 12.5]) for (const z of [-3.5, 3.5]) P.add(new THREE.CylinderGeometry(1.7, 1.7, 0.9, 14).rotateX(PI / 2), k, new THREE.Matrix4().makeRotationY(-c.a).setPosition(...g(x, 1.7, z))); }
    if (c.kind === 'rack') { for (let x = -6.5; x < 7; x += 2.6) { P.box(g, x - 0.12, x + 0.12, 0, 2.7, -1.3, -1.05, 0x9aa0a8); P.box(g, x - 0.12, x + 0.12, 0, 2.7, 1.05, 1.3, 0x9aa0a8); P.box(g, x - 0.12, x + 0.12, 2.5, 2.75, -1.3, 1.3, 0x9aa0a8); } for (const [x, k] of [[-5.2, 0x2f8f8a], [0, 0xc9543f], [2.6, 0x3b6fa8]]) { for (const z of [-1.7, 1.7]) P.add(new THREE.TorusGeometry(1.25, 0.16, 6, 18).rotateY(PI / 2), 0x1e2024, new THREE.Matrix4().makeRotationY(-c.a).setPosition(...g(x, 1.4, z))); P.box(g, x - 0.12, x + 0.12, 2.6, 2.9, -1.2, 1.3, k); P.box(g, x - 0.1, x + 0.1, 1.3, 2.7, 0, 0.25, k); P.box(g, x - 0.9, x + 0.9, 3.5, 3.7, -1.4, -1.2, 0x1e2024); P.box(g, x - 0.1, x + 0.1, 2.8, 3.6, -1.4, -1.2, k); P.box(g, x - 0.3, x + 0.3, 3.2, 3.5, 0.8, 1.7, 0x1e2024); } }
    if (c.kind === 'flag') { P.box(g, -0.2, 0.2, 0, 30, -0.2, 0.2, 0xd8dade); P.box(g, -1, 1, 0, 0.8, -1, 1, 0xbdb8ab); for (let i = 0; i < 7; i++) P.box(g, 0.2, 9, 23.6 + i * 0.8, 24.4 + i * 0.8, -0.08, 0.08, i % 2 ? 0xf6f2e8 : 0xb23a2e); P.box(g, 0.2, 4, 26, 29.2, -0.12, 0.12, 0x2e4a7a); } }
  scene.add(P.mesh(27)); lit(scene, f, panes); board(scene, f, 'SCHOOL', 9, 17.3, 21.2, '#efe9dc', '#2e3a5a');
}

// The park: grass, a path, swings, a slide, bars to climb and a bench. Nobody is there.
function park(scene, flat, out) {
  const at = (u, v) => { const p = STORE.at(u, v); return [p.x, p.z]; }, face = (q) => (STORE.s > 0 ? q : q.reverse()), r = (u1, u2, v1, v2) => face([at(u1, v2), at(u2, v2), at(u2, v1), at(u1, v1)]), ring = (u, v, a, b) => face(Array.from({ length: 24 }, (_, i) => at(u + cos(-i * PI / 12) * a, v + sin(-i * PI / 12) * b)));
  flat([r(-52, 52, 17, 94)], 0.16, 0x7cae54); flat([r(-4.5, 4.5, 9, 52), ring(0, 58, 13, 12)], 0.24, 0xcdb98f); flat([ring(-27, 62, 15, 9), ring(28, 66, 13, 7), ring(32, 41, 9.5, 6.5)], 0.2, 0xa87f52);
  const P = new Pile(), steel = 0x8f979f, wood = 0x8a6242, red = 0xc4473a, blue = 0x3b6fa8, yellow = 0xe3b341; P.box(out(STORE.box), -50, 50, 0, 5.5, -1.3, 1.3, 0x3c6b38, 0x4d8444);
  const rod = (g, a, b, w, color) => { const p = new THREE.Vector3(...g(...a)), q = new THREE.Vector3(...g(...b)), d = q.clone().sub(p); P.add(new THREE.CylinderGeometry(w, w, d.length(), 7), color, new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); };
  for (const c of cars) { const g = out(c);
    if (c.kind === 'swings') { for (const x of [-10.5, 10.5]) for (const z of [-2.6, 2.6]) rod(g, [x, 0, z], [x, 10, 0], 0.22, blue); rod(g, [-10.5, 10, 0], [10.5, 10, 0], 0.25, blue); for (const x of [-7, 0, 7]) { for (const d of [-1, 1]) rod(g, [x + d, 10, 0], [x + d, 2.1, 0], 0.07, steel); P.box(g, x - 1.2, x + 1.2, 1.9, 2.15, -0.5, 0.5, 0x23252a); } }
    if (c.kind === 'slide') { for (const z of [-1.2, 1.2]) { rod(g, [-8, 0, z], [-5.6, 8.4, z], 0.16, red); rod(g, [-3.2, 0, z], [-3.2, 8.4, z], 0.16, red); rod(g, [-5.6, 8.4, z], [-3.2, 8.4, z], 0.14, red); } for (let i = 1; i < 6; i++) rod(g, [-8 + i * 0.4, i * 1.15, -1.2], [-8 + i * 0.4, i * 1.15, 1.2], 0.1, steel); P.box(g, -5.8, -3, 5.9, 6.2, -1.3, 1.3, yellow);
      for (const [z1, z2, up] of [[-1.2, 1.2, 0], [-1.4, -1.2, 0.8], [1.2, 1.4, 0.8]]) { const a = (x, y, z) => g(x, y, z); P.face([a(-3, 6.2 + up, z2), a(6.5, 1 + up, z2), a(6.5, 1 + up, z1), a(-3, 6.2 + up, z1)], up ? red : yellow); P.face([a(-3, 6 - up * 0, z1), a(6.5, 0.8, z1), a(6.5, 0.8, z2), a(-3, 6, z2)], yellow); if (up) for (const z of [z1, z2]) { const q = [a(-3, 6, z), a(6.5, 0.8, z), a(6.5, 1 + up, z), a(-3, 6.2 + up, z)]; P.face(z === z2 ? q : q.reverse(), red); } } P.box(g, 6.5, 8.4, 0.8, 1, -1.2, 1.2, yellow); }
    if (c.kind === 'bars') { for (const x of [-5.6, 5.6]) for (const z of [-2.2, 2.2]) rod(g, [x, 0, z], [x, 7.6, z], 0.2, yellow); for (const z of [-2.2, 2.2]) rod(g, [-5.6, 7.6, z], [5.6, 7.6, z], 0.18, yellow); for (let x = -5.6; x < 6; x += 1.6) rod(g, [x, 7.6, -2.2], [x, 7.6, 2.2], 0.12, steel); for (let y = 1.5; y < 7; y += 1.5) for (const x of [-5.6, 5.6]) rod(g, [x, y, -2.2], [x, y, 2.2], 0.12, steel); }
    if (c.kind === 'bench') { P.box(g, -3.4, 3.4, 1.5, 1.8, -1, 0.7, wood); P.box(g, -3.4, 3.4, 2.1, 3.6, 0.8, 1.1, wood); for (const x of [-2.8, 2.5]) { P.box(g, x, x + 0.3, 0, 1.5, -0.9, -0.6, steel); P.box(g, x, x + 0.3, 0, 3.4, 0.55, 0.85, steel); } } }
  const f = out({ ...STORE.at(21, 24 + 12.95), a: STORE.box.a }); for (const x of [-5.4, 4.8]) P.box(f, x, x + 0.6, 0, 6.6, -12.9, -12.3, wood); P.box(f, -6, 6, 2.6, 6.2, -12.9, -12.5, wood); scene.add(P.mesh(3.5)); board(scene, f, 'PARK', 5.6, 2.9, 5.9, '#2f5d3a', '#f4efd8');
}

// One of the people at the store or the school. Faces +x. Everyone is made of three pieces: the body, and two legs that swing with the arms.
const SKIN = [0xf0c8a4, 0x8a5a3c, 0xd9a47c, 0x5f3d2a, 0xe8b890], HAIR = [0x2b2320, 0x6b4a2e, 0xc9a25c, 0x1d1b1e, 0x9a9a9a, 0x7c3a22], TOPS = [0x3b6fa8, 0xc9543f, 0xe3b341, 0xe3b341, 0x6f9a5b, 0x8b6bb0, 0xe9e4d8, 0x2f8f8a, 0xc9543f, 0x566074], PANTS = [0x3b4454, 0x5a4a3c, 0x2e3a5a, 0x7a6f5e];
export function someone(p, skinOf) { // skinOf: one see-through material for all of them, for people who fade from view
  const k = p.f.look % 10, g = new THREE.Group(), q = new THREE.Group(); g.add(q); q.scale.setScalar(p.f.small ? 0.92 : 1.42); const skin = SKIN[k * 3 % 5], top = TOPS[k], legs = PANTS[k % 4], M = (x, y, z, s = [1, 1, 1]) => new THREE.Matrix4().makeScale(...s).setPosition(x, y, z), part = (w, x, y, z) => { const m = w.mesh(3, skinOf); m.position.set(x, y, z); q.add(m); return m; };
  const b = new Pile(); b.add(new THREE.CapsuleGeometry(0.5, 1.25, 4, 10), top, M(0, 3.2, 0, [0.72, 1, 1])); b.add(new THREE.SphereGeometry(0.47, 14, 10), skin, M(0.02, 4.85, 0)); b.add(new THREE.SphereGeometry(0.51, 14, 10), HAIR[k % 6], M(-0.09, 4.97, 0, [1, 0.92, 1.02])); b.add(new THREE.CylinderGeometry(0.17, 0.19, 0.4, 8), skin, M(0, 4.35, 0)); part(b, 0, 0, 0);
  const swing = [1, -1].map((s) => { const l = new Pile(); l.add(new THREE.CapsuleGeometry(0.22, 1.75, 3, 8), legs, M(0, -1.05, 0)); l.add(new THREE.CapsuleGeometry(0.17, 0.35, 3, 8).rotateZ(PI / 2), 0x2a2622, M(0.13, -2.1, 0)); const r = new Pile(); r.add(new THREE.CapsuleGeometry(0.15, 1.2, 3, 8), top, M(0, -0.72, 0)); r.add(new THREE.SphereGeometry(0.17, 8, 6), skin, M(0, -1.55, 0)); return { s, leg: part(l, 0, 2.3, s * 0.26), arm: part(r, 0, 3.95, s * 0.62) }; });
  if (p.f.cart) { const c = new Pile(), F = (x, y, z) => [x, y, z]; c.box(F, 1.1, 3.3, 1.5, 2.7, -0.75, 0.75, 0xb9bec6, 0x8d8f96); c.box(F, 1.2, 3.2, 0.5, 0.65, -0.65, 0.65, 0x9aa0a8); c.box(F, 0.95, 1.1, 2.6, 2.85, -0.8, 0.8, 0xb23a2e); for (const [x, z, h] of [[1.7, -0.3, 0.8], [2.4, 0.3, 1.1], [2.9, -0.2, 0.6]]) c.box(F, x - 0.3, x + 0.3, 2.6, 2.7 + h, z - 0.25, z + 0.25, 0xc99a5c); part(c, 0, 0, 0); }
  g.take = (q) => { p = q; }; g.pose = () => { g.visible = !p.inside; g.position.set(p.x, p.f.sit ? -1.05 : p.y ?? (p.v > 65 ? 0.3 : 0.16), p.z); const t = p.going ? Math.sin(p.step * 1.15) * 0.55 : 0; g.rotation.y = -p.a; for (const { s, leg, arm } of swing) { leg.rotation.z = p.f.sit ? 1.2 : t * s; arm.rotation.z = p.f.cart ? 1.15 : p.f.sit ? 0.5 : p.up ? 1.7 : -t * s * 0.8; } };
  return g;
}

// A stand-in kid on a bicycle. Faces +x, in feet, drawn larger than life so it reads on a phone.
export function rider() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(1.5); const mat = (c) => new THREE.MeshLambertMaterial({ color: c }), V = (a) => new THREE.Vector3(...a), up = new THREE.Vector3(0, 1, 0);
  const bar = (a, b, r, c, into = body) => { const l = V(a).distanceTo(V(b)), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 8), mat(c)); m.castShadow = true; into.add(m); m.aim = (p, q) => { m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize()); }; m.aim(V(a), V(b)); return m; };
  const blob = (at, r, c, s = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(c)); m.position.set(...at); m.scale.set(...s); m.castShadow = true; body.add(m); return m; };
  const FR = 0xc9402f, DK = 0x23262b, SK = 0xd9a47c, SH = 0x2f6fb5, PT = 0x4a4f5c, wheels = [-1.55, 1.55].map((x) => { const w = new THREE.Group(); w.position.set(x, 0.95, 0); const t = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.1, 8, 24), mat(DK)); t.castShadow = true; w.add(t); for (let i = 0; i < 4; i++) bar([cos(i * PI / 4) * 0.8, sin(i * PI / 4) * 0.8, 0], [-cos(i * PI / 4) * 0.8, -sin(i * PI / 4) * 0.8, 0], 0.02, 0xc8ccd2, w); body.add(w); return w; });
  for (const [a, b] of [[[-1.55, 0.95, 0], [0, 0.9, 0]], [[-1.55, 0.95, 0], [-0.5, 2, 0]], [[0, 0.9, 0], [-0.55, 2.2, 0]], [[0, 0.9, 0], [1.05, 1.95, 0]], [[-0.5, 2, 0], [1, 2.15, 0]], [[1.55, 0.95, 0], [0.95, 2.6, 0]]]) bar(a, b, 0.07, FR);
  bar([0.9, 2.75, -0.6], [0.9, 2.75, 0.6], 0.06, DK); bar([-0.85, 2.3, 0], [-0.35, 2.34, 0], 0.15, DK);
  const who = new THREE.Group(), arms = new THREE.Group(); body.add(who); const torso = new THREE.Group(); who.add(torso); who.add(arms); bar([-0.5, 2.65, 0], [-0.05, 3.6, 0], 0.42, SH, torso); const head = new THREE.Group(); head.position.set(0.1, 4.45, 0); who.add(head);
  const on = (m) => { body.remove(m); head.add(m); return m; }; on(blob([0, 0, 0], 0.46, SK)); on(blob([-0.06, 0.13, 0], 0.52, 0xe8e6df, [1.08, 0.82, 1])); on(blob([0.45, -0.08, 0], 0.09, SK)); for (const z of [0.17, -0.17]) on(blob([0.42, 0, z], 0.05, DK));
  for (const z of [0.42, -0.42]) { bar([0, 3.55, z], [0.45, 2.95, z * 1.4], 0.14, SH, arms); bar([0.45, 2.95, z * 1.4], [0.88, 2.82, z * 1.25], 0.11, SK, arms); }
  const legs = [1, -1].map((s) => ({ s, thigh: bar([0, 0, 0], [0, 0.95, 0], 0.19, PT, who), shin: bar([0, 0, 0], [0, 0.95, 0], 0.14, PT, who), shoe: bar([0, 0, 0], [0.28, 0, 0], 0.13, 0xf0eee8, who) }));
  const pump = new THREE.Group(), handle = new THREE.Group(); pump.add(handle); bar([0, 0.1, 0], [0, 1.5, 0], 0.13, 0x3b6fa8, pump); bar([-0.3, 0.06, 0], [0.3, 0.06, 0], 0.06, DK, pump); bar([0, 0, 0], [0, 1.1, 0], 0.05, 0xc8ccd2, handle); bar([0, 1.1, -0.42], [0, 1.1, 0.42], 0.08, DK, handle); pump.position.set(-1.55, 0, 0.75); body.add(pump); // for a flat
  const loose = new THREE.Group(); bar([-1.5, 0.75, 0.16], [-0.8, 0.22, 0.2], 0.05, DK, loose); bar([-0.8, 0.22, 0.2], [0.1, 0.5, 0.16], 0.05, DK, loose); body.add(loose); // a chain hanging down
  g.pose = (kid) => { const w = kid.rolled / 1.4, c = w * 0.42, T = kid.trouble, flat = T?.kind === 'flat', off = !!T && T.stopped && kid.v < 0.3 && (T.fixing || T.done > 0), push = T?.stroke > 0 ? Math.sin(PI * (1 - T.stroke / 0.42)) : 0, low = !off ? 0 : flat ? -0.75 - push * 0.4 : -1.5 + Math.sin(T.done * 60) * 0.05;
    // Off the bike to fix it, the kid stands beside the wheel or kneels by the chain.
    pump.visible = flat && off; handle.position.y = 1.4 - push * 0.75; loose.visible = T?.kind === 'chain'; who.position.set(off ? (flat ? -1.55 : -0.5) : 0, 0, off ? (flat ? 1.75 : 1.5) : 0); who.rotation.y = off ? PI / 2 : 0; torso.position.y = arms.position.y = low; head.position.y = 4.45 + low; wheels[0].scale.y = flat ? 0.86 + T.done * 0.14 : 1; wheels[0].position.y = flat ? 0.95 - 0.12 * (1 - T.done) : 0.95; if (flat) body.position.y = kid.v > 0.5 ? Math.abs(Math.sin(w / 2)) * 0.12 : 0; else body.position.y = 0; wheels[1].rotation.z = -w; wheels[0].rotation.z = flat ? 0 : -w; body.rotation.x = kid.lean; head.rotation.y = -Math.min(kid.look, 2.3) * 0.95 - (off ? PI / 2 : 0);
    legs.forEach((l) => { const z = l.s * 0.24, hip = V([-0.45, 2.55 + low, z]), foot = off ? V([flat ? -0.3 : l.s * 0.3 - 0.2, 0.13, z * 1.3]) : V([cos(-c + (l.s > 0 ? 0 : PI)) * 0.42, 0.95 + sin(-c + (l.s > 0 ? 0 : PI)) * 0.42, z * 1.2]), d = hip.distanceTo(foot), k = Math.sqrt(Math.max(0, 0.98 ** 2 - (d / 2) ** 2)), t = atan2(foot.y - hip.y, foot.x - hip.x), knee = hip.clone().add(foot).multiplyScalar(0.5).add(V([-sin(t) * k, cos(t) * k, 0])); l.thigh.aim(hip, knee); l.shin.aim(knee, foot); l.shoe.aim(foot, foot.clone().add(V([0.28, -0.02, 0]))); });
    g.position.set(kid.x, 0.14, kid.z); g.rotation.y = -kid.h; };
  return g;
}
// A porch chair for everyone who sits on one. It stays when they are gone.
export function chairs(scene, list) {
  if (!list.length) return; const P = new Pile(); for (const p of list) { const c = cos(p.a), s = sin(p.a), f = (x, y, z) => [p.x + c * x - s * z, y, p.z + s * x + c * z], w = 0xf1ede2; P.box(f, -1, 1.1, 1.7, 2, -1.1, 1.1, w); P.box(f, -1.25, -0.95, 1.7, 4.9, -1.1, 1.1, w); for (const z of [-1.1, 0.85]) { P.box(f, -1.2, -0.95, 0, 1.7, z, z + 0.25, w); P.box(f, 0.85, 1.1, 0, 3, z, z + 0.25, w); P.box(f, -1, 1.1, 2.9, 3.1, z - 0.05, z + 0.3, w); } }
  scene.add(P.mesh(3));
}
