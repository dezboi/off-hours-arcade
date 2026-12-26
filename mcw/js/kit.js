// Building blocks: shapes merged into a few meshes per creature, and one lighting trick shared by everything:
// up to twelve "glow" points (bubbles, fire, energy) that light up the edges of whatever is near them.
import * as THREE from '../lib/three.module.min.js';

export const FX = 12;
export const fx = {
  uFx: { value: Array.from({ length: FX }, () => new THREE.Vector4(0, -999, 0, 0.001)) },   // view space xyz, reach
  uFxC: { value: Array.from({ length: FX }, () => new THREE.Color(0)) },
  uRim: { value: new THREE.Color(0x223355) },
};
export function litMaterial(o = {}, edge = 0) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, ...o });
  m.userData.uFlash = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fx, { uFlash: m.userData.uFlash });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vGlow; uniform vec4 uFx[${FX}]; uniform vec3 uFxC[${FX}]; uniform vec3 uRim; uniform float uFlash;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vGlow;
float rimK = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);
totalEmissiveRadiance += uRim * rimK * ${edge ? '0.0' : '0.5'};
for (int i = 0; i < ${FX}; i++) {
  vec3 L = uFx[i].xyz + vViewPosition; float d = length(L);
  float a = max(0.0, 1.0 - d / uFx[i].w); a *= a;
  totalEmissiveRadiance += uFxC[i] * a * (${edge.toFixed(1)} + rimK * 2.4 + pow(max(dot(normal, L / max(d, 0.001)), 0.0), 2.0) * ${edge ? '0.45' : '0.16'});
}
totalEmissiveRadiance += vec3(uFlash);`);
  };
  m.customProgramCacheKey = () => 'lit' + edge;
  return m;
}

// ---- shapes
const cache = new Map();
const geo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
function roundBox(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal;
  const at = (v, H) => { const i = Math.round((v + 0.5) * 5), c = H - r; return [-H, -c - r * 0.45, -c, c, c + r * 0.45, H][i]; };
  const v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(at(p.getX(i), w / 2), at(p.getY(i), h / 2), at(p.getZ(i), d / 2));
    q.set(THREE.MathUtils.clamp(v.x, r - w / 2, w / 2 - r), THREE.MathUtils.clamp(v.y, r - h / 2, h / 2 - r), THREE.MathUtils.clamp(v.z, r - d / 2, d / 2 - r));
    v.sub(q).normalize();
    n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, q.x + v.x * r, q.y + v.y * r, q.z + v.z * r);
  }
  return g;
}
// Each shape is [geometry, colour, position, scale, options]. Options: r rotation, g glow.
export const S = (col, at, r, o = {}) => ({ geo: geo('s' + (o.n || 14) + !!o.stripe, () => { const g = new THREE.SphereGeometry(1, o.n || 14, Math.round((o.n || 14) * 0.75)); return o.stripe ? g.toNonIndexed() : g; }), col, at, sc: Array.isArray(r) ? r : [r, r, r], ...o });
export const B = (col, at, d, o = {}) => ({ geo: geo('b' + d + (o.b ?? ''), () => roundBox(...d, o.b ?? Math.min(...d) * 0.3)), col, at, sc: [1, 1, 1], ...o });
export const BX = (col, at, d, o = {}) => ({ geo: geo('box', () => new THREE.BoxGeometry(1, 1, 1)), col, at, sc: d, ...o });
export const C = (col, at, [a, b, h], o = {}) => ({ geo: geo(`c${a},${b},${h},${o.n || 14}`, () => new THREE.CylinderGeometry(a, b, h, o.n || 14)), col, at, sc: [1, 1, 1], ...o });
export const K = (col, at, [r, h], o = {}) => C(col, at, [0.001, r, h], o);
export const T = (col, at, [R, r], o = {}) => ({ geo: geo(`t${R},${r},${o.arc || 0},${o.n || 0}`, () => new THREE.TorusGeometry(R, r, 8, o.n || 20, o.arc || Math.PI * 2)), col, at, sc: [1, 1, 1], ...o });
export const G = (g, col, at, sc = 1, o = {}) => ({ geo: g, col, at, sc: Array.isArray(sc) ? sc : [sc, sc, sc], ...o });
export const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), n);

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), N3 = new THREE.Matrix3(), V = new THREE.Vector3(), Cc = new THREE.Color(), Tc = new THREE.Color();
// Merge a list of shapes into one geometry. tint/mix fade it toward a colour, for distance.
export function merge(list, tint = null, mix = 0) {
  list = list.flat(9).filter(Boolean);
  let nv = 0, ni = 0;
  for (const s of list) { nv += s.geo.attributes.position.count; ni += s.geo.index ? s.geo.index.count : s.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), glo = new Float32Array(nv), idx = new Uint32Array(ni);
  let v = 0, i = 0;
  if (tint !== null) Tc.set(tint);
  for (const s of list) {
    const P = s.geo.attributes.position, N = s.geo.attributes.normal, r = s.r || [0, 0, 0];
    M.compose(V.set(...s.at), Q.setFromEuler(E.set(...r)), new THREE.Vector3(...s.sc));
    N3.getNormalMatrix(M);
    Cc.set(s.col); if (tint !== null) Cc.lerp(Tc, mix * (s.g ? 0.35 : 1));
    for (let k = 0; k < P.count; k++) {
      V.fromBufferAttribute(P, k).applyMatrix4(M).toArray(pos, (v + k) * 3);
      V.fromBufferAttribute(N, k).applyMatrix3(N3).normalize().toArray(nor, (v + k) * 3);
      let j = null;
      if (s.stripe) { const t = k - (k % 3), m = (f) => (P[f](t) + P[f](t + 1) + P[f](t + 2)) / 3; j = s.stripe(m('getX'), m('getY'), m('getZ')); } // one colour per triangle
      if (j !== null) { const c2 = new THREE.Color(j); if (tint !== null) c2.lerp(Tc, mix); c2.toArray(col, (v + k) * 3); } else Cc.toArray(col, (v + k) * 3);
      glo[v + k] = s.g || 0;
    }
    const I = s.geo.index, flip = s.sc[0] * s.sc[1] * s.sc[2] < 0;
    const n = I ? I.count : P.count;
    for (let k = 0; k < n; k += 3) {
      const a = I ? I.getX(k) : k, b = I ? I.getX(k + 1) : k + 1, c = I ? I.getX(k + 2) : k + 2;
      idx[i++] = v + a; idx[i++] = v + (flip ? c : b); idx[i++] = v + (flip ? b : c);
    }
    v += P.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('glow', new THREE.BufferAttribute(glo, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
