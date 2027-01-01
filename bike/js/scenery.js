// Draws the neighborhood: streets, houses, hedges, trees. Everything here is dimmed where the kid cannot see (see dim()).
import * as THREE from '../lib/three.module.min.js';
import { NODES, EDGES, links, ROAD, WALK, END, houses, hedges, trees } from './streets.js';
import { SIGHT } from './rules.js';
const { cos, sin, hypot, atan2, PI } = Math;

// What the kid sees, handed to every material: the middle, the way they look, and how far each of 720 looks gets.
export const view = { eye: { value: new THREE.Vector3() }, rays: { value: new THREE.DataTexture(new Float32Array(720), 720, 1, THREE.RedFormat, THREE.FloatType) } };
export function dim(m, give = 1.2) { // give: how far past the first wall still counts as seen, so the fronts and roofs of houses stay lit
  m.onBeforeCompile = (s) => { s.uniforms.eye = view.eye; s.uniforms.rays = view.rays;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform vec3 eye; uniform sampler2D rays; float ray(float i) { return texelFetch(rays, ivec2(int(mod(i, 720.0)), 0), 0).r; }')
      .replace('#include <tonemapping_fragment>', `{ vec2 d = vAt - eye.xy; float l = length(d), a = atan(d.y, d.x), t = (a + PI) / (2.0 * PI) * 720.0, i = floor(t), r = mix(ray(i), ray(i + 1.0), t - i);
        float off = abs(mod(a - eye.z + PI, 2.0 * PI) - PI), lit = (1.0 - smoothstep(${(SIGHT.half - 0.16).toFixed(3)}, ${SIGHT.half.toFixed(3)}, off)) * (1.0 - smoothstep(r + ${give.toFixed(1)}, r + ${(give + 2).toFixed(1)}, l)); lit = max(lit, 1.0 - smoothstep(3.0, 7.0, l));
        vec3 c = gl_FragColor.rgb; float g = dot(c, vec3(0.3, 0.55, 0.15)); gl_FragColor.rgb = mix(mix(vec3(g), c, 0.35) * vec3(0.17, 0.2, 0.33), c, lit); }\n#include <tonemapping_fragment>`); };
  m.customProgramCacheKey = () => `dim${give}`; return m;
}

class Pile { // gathers colored shapes into one
  constructor() { this.p = []; this.n = []; this.c = []; }
  face(pts, color) { const c = new THREE.Color(color), [a, b, d] = pts.map((q) => new THREE.Vector3(...q)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (let i = 2; i < pts.length; i++) for (const q of [pts[0], pts[i - 1], pts[i]]) { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); } }
  add(g, color, m) { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); const c = new THREE.Color(color); this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) this.c.push(c.r, c.g, c.b); }
  box(f, x1, x2, y1, y2, z1, z2, color, top = color) { const q = (x, y, z) => f(x, y, z), F = [[[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]], [[x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1]], [[x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2]], [[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]]]; for (const w of F) this.face(w.map((v) => q(...v)), color); this.face([[x1, y2, z2], [x2, y2, z2], [x2, y2, z1], [x1, y2, z1]].map((v) => q(...v)), top); }
  mesh(give) { const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, dim(new THREE.MeshLambertMaterial({ vertexColors: true }), give)); m.castShadow = m.receiveShadow = true; return m; }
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
  scene.add(G.mesh(3.5));
}

// A stand-in kid on a bicycle. Faces +x, in feet, drawn larger than life so it reads on a phone.
export function rider() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.scale.setScalar(1.5); const mat = (c) => new THREE.MeshLambertMaterial({ color: c }), V = (a) => new THREE.Vector3(...a), up = new THREE.Vector3(0, 1, 0);
  const bar = (a, b, r, c, into = body) => { const l = V(a).distanceTo(V(b)), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 8), mat(c)); m.castShadow = true; into.add(m); m.aim = (p, q) => { m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(up, q.clone().sub(p).normalize()); }; m.aim(V(a), V(b)); return m; };
  const blob = (at, r, c, s = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(c)); m.position.set(...at); m.scale.set(...s); m.castShadow = true; body.add(m); return m; };
  const FR = 0xc9402f, DK = 0x23262b, SK = 0xd9a47c, SH = 0x2f6fb5, PT = 0x4a4f5c, wheels = [-1.55, 1.55].map((x) => { const w = new THREE.Group(); w.position.set(x, 0.95, 0); const t = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.1, 8, 24), mat(DK)); t.castShadow = true; w.add(t); for (let i = 0; i < 4; i++) bar([cos(i * PI / 4) * 0.8, sin(i * PI / 4) * 0.8, 0], [-cos(i * PI / 4) * 0.8, -sin(i * PI / 4) * 0.8, 0], 0.02, 0xc8ccd2, w); body.add(w); return w; });
  for (const [a, b] of [[[-1.55, 0.95, 0], [0, 0.9, 0]], [[-1.55, 0.95, 0], [-0.5, 2, 0]], [[0, 0.9, 0], [-0.55, 2.2, 0]], [[0, 0.9, 0], [1.05, 1.95, 0]], [[-0.5, 2, 0], [1, 2.15, 0]], [[1.55, 0.95, 0], [0.95, 2.6, 0]]]) bar(a, b, 0.07, FR);
  bar([0.9, 2.75, -0.6], [0.9, 2.75, 0.6], 0.06, DK); bar([-0.85, 2.3, 0], [-0.35, 2.34, 0], 0.15, DK);
  const torso = new THREE.Group(); body.add(torso); bar([-0.5, 2.65, 0], [-0.05, 3.6, 0], 0.42, SH, torso); const head = new THREE.Group(); head.position.set(0.1, 4.45, 0); body.add(head);
  const on = (m) => { body.remove(m); head.add(m); return m; }; on(blob([0, 0, 0], 0.46, SK)); on(blob([-0.06, 0.13, 0], 0.52, 0xe8e6df, [1.08, 0.82, 1])); on(blob([0.45, -0.08, 0], 0.09, SK)); for (const z of [0.17, -0.17]) on(blob([0.42, 0, z], 0.05, DK));
  for (const z of [0.42, -0.42]) { bar([0, 3.55, z], [0.45, 2.95, z * 1.4], 0.14, SH); bar([0.45, 2.95, z * 1.4], [0.88, 2.82, z * 1.25], 0.11, SK); }
  const legs = [1, -1].map((s) => ({ s, thigh: bar([0, 0, 0], [0, 0.95, 0], 0.19, PT), shin: bar([0, 0, 0], [0, 0.95, 0], 0.14, PT), shoe: bar([0, 0, 0], [0.28, 0, 0], 0.13, 0xf0eee8) }));
  g.pose = (kid) => { const w = kid.rolled / 1.4, c = w * 0.42; for (const q of wheels) q.rotation.z = -w; body.rotation.x = kid.lean; head.rotation.y = -Math.min(kid.look, 2.3) * 0.95;
    legs.forEach((l) => { const z = l.s * 0.24, hip = V([-0.45, 2.55, z]), foot = V([cos(-c + (l.s > 0 ? 0 : PI)) * 0.42, 0.95 + sin(-c + (l.s > 0 ? 0 : PI)) * 0.42, z * 1.2]), d = hip.distanceTo(foot), k = Math.sqrt(Math.max(0, 0.98 ** 2 - (d / 2) ** 2)), t = atan2(foot.y - hip.y, foot.x - hip.x), knee = hip.clone().add(foot).multiplyScalar(0.5).add(V([-sin(t) * k, cos(t) * k, 0])); l.thigh.aim(hip, knee); l.shin.aim(knee, foot); l.shoe.aim(foot, foot.clone().add(V([0.28, -0.02, 0]))); });
    g.position.set(kid.x, 0.14, kid.z); g.rotation.y = -kid.h; };
  return g;
}
