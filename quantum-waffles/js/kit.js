// The 3D toolbox: comic-book shading with ink hatching in the shadows, ink outlines, and simple shapes joined into one model.
import * as THREE from '../lib/three.module.min.js';
export { THREE };
export const INK = 0x1d1a20, TALL = 88; // Frankie's height in world units
const steps = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 176, 176, 176, 255, 236, 236, 236, 255, 255, 255, 255, 255]), 4, 1); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
// Every surface uses this: flat bands of light, and slanting ink lines where the light is low.
export function paint(o = {}, hatch = .3) {
  const m = new THREE.MeshToonMaterial({ gradientMap: steps, ...o });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vInk;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 ik = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nik = instanceMatrix * ik;\n#endif\nvInk = (modelMatrix * ik).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vInk;').replace('#include <opaque_fragment>', `
      { vec3 li = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float base = max(dot(diffuseColor.rgb, vec3(.333)), .03), lum = dot(li, vec3(.333)) / base;
        float q = (vInk.x + vInk.y * .8 + vInk.z * .55) * .19, w = fwidth(q), line = smoothstep(.34 + w, .34 - w, abs(fract(q) - .5) * 1.6), fade = 1. - smoothstep(.25, .6, w);
        outgoingLight *= 1. - line * fade * ${hatch.toFixed(2)} * smoothstep(1.02, .72, lum); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ink' + hatch; return m;
}
export function inkLine(w = 1) { // the outline: the same shape again, a little fatter, inside out and black
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.userData.w = { value: w };
  m.onBeforeCompile = (s) => { s.uniforms.fat = m.userData.w; s.vertexShader = 'uniform float fat;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * fat;'); }; m.customProgramCacheKey = () => 'line'; return m;
}
export const LINE = inkLine(1.1), SOLID = paint({ vertexColors: true }), GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// Average the normals of points that touch, so an outline has no gaps at sharp corners.
export function weld(g) {
  const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = (i) => `${Math.round(p.getX(i) * 20)},${Math.round(p.getY(i) * 20)},${Math.round(p.getZ(i) * 20)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || [0, 0, 0, new Set()], t = `${n.getX(i).toFixed(1)}${n.getY(i).toFixed(1)}${n.getZ(i).toFixed(1)}`; if (!s[3].has(t)) { s[3].add(t); s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); } sum.set(k, s); }
  const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = sum.get(key(i)), d = Math.hypot(s[0], s[1], s[2]) || 1; out[i * 3] = s[0] / d; out[i * 3 + 1] = s[1] / d; out[i * 3 + 2] = s[2] / d; }
  const w = new THREE.BufferGeometry(); for (const k in g.attributes) if (k !== 'normal' && k !== 'color' && k !== 'uv') w.setAttribute(k, g.attributes[k]); w.setAttribute('normal', new THREE.BufferAttribute(out, 3)); w.setIndex(g.index); return w;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), SC = new THREE.Vector3(), COL = new THREE.Color();
export class Build { // collects coloured shapes and turns them into one model
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.bright = null; this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, f, rx = 0, ry = 0, rz = 0, s = 1) { this.stack.push(new THREE.Matrix4().multiplyMatrices(this.stack.at(-1), M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), typeof s === 'number' ? SC.set(s, s, s) : SC.set(...s)))); f(this); this.stack.pop(); return this; }
  add(g, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
    if (!g.index) { g.setIndex([...Array(g.attributes.position.count).keys()]); } const m = new THREE.Matrix4().multiplyMatrices(this.stack.at(-1), M.compose(V.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), typeof s === 'number' ? SC.set(s, s, s) : SC.set(...s))), nm = new THREE.Matrix3().getNormalMatrix(m), base = this.pos.length / 3, p = g.attributes.position, n = g.attributes.normal; COL.set(color);
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(V.x, V.y, V.z); this.col.push(COL.r, COL.g, COL.b); }
    const flip = m.determinant() < 0; for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i) + base, b = g.index.getX(i + 1) + base, c = g.index.getX(i + 2) + base; flip ? this.idx.push(a, c, b) : this.idx.push(a, b, c); } g.dispose(); return this;
  }
  box(c, x, y, z, w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), c, x, y, z, o); }
  soft(c, x, y, z, w, h, d, r = 4, o) { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; r = Math.max(.5, r); s.moveTo(-a - r, -b); s.lineTo(-a - r, b); s.absarc(-a, b, r, Math.PI, Math.PI / 2, true); s.lineTo(a, b + r); s.absarc(a, b, r, Math.PI / 2, 0, true); s.lineTo(a + r, -b); s.absarc(a, -b, r, 0, -Math.PI / 2, true); s.lineTo(-a, -b - r); s.absarc(-a, -b, r, -Math.PI / 2, -Math.PI, true); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, o); }
  tube(c, x, y, z, r, h, o = {}, r2 = r, n = 16) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), c, x, y, z, o); }
  ball(c, x, y, z, r, o, n = 16) { return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), c, x, y, z, o); }
  pill(c, x, y, z, r, len, o) { return this.add(new THREE.CapsuleGeometry(r, len, 8, 18), c, x, y, z, o); }
  ring(c, x, y, z, r, t, o, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, t, 8, 26, arc), c, x, y, z, o); }
  spin(c, pts, x, y, z, o, n = 28, a = 0, b = Math.PI * 2) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n, a, b), c, x, y, z, o); }
  rod(c, a, b, r, n = 10) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); p.add(q).multiplyScalar(.5); return this.add(g, c, p.x, p.y, p.z); }
  pipe(c, pts, r, n = 24) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', .12), n, r, 9), c); }
  slab(c, pts, depth, z = 0, o) { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth, bevelEnabled: false }); return this.add(g, c, 0, 0, z, o); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); return g; }
  model({ line = LINE, material = SOLID, shadow = true } = {}) { const g = this.geometry(), o = new THREE.Group(), m = new THREE.Mesh(g, material); m.castShadow = shadow; m.receiveShadow = shadow; o.add(m); if (line) o.add(new THREE.Mesh(weld(g), line)); return o; }
}
export const build = (f, o) => { const b = new Build(); f(b); return b.model(o); };
export function dice(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function drawn(w, h, f, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); return t; }
export const HEAD = "'Oswald', 'Arial Narrow', sans-serif", FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif";
export function picture(tex, w, h, lit = true) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? paint({ map: tex }, 0) : new THREE.MeshBasicMaterial({ map: tex })); }
export function scrap(o) { o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }

/* A pool of round sparks and puffs. */
export class Bits {
  constructor(scene, n = 220) { this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), n); this.m.frustumCulled = false; this.n = n; scene.add(this.m); }
  show(list, flip = -1) { let i = 0; for (const b of list) { if (i >= this.n) break; const s = b.r * Math.min(1, b.t * 3); M.makeScale(s, s, s).setPosition(b.x, b.y * flip, b.z || 0); this.m.setMatrixAt(i, M); this.m.setColorAt(i++, COL.set(b.color)); } this.m.count = i; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}
