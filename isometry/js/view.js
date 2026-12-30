// Draws the world with three.js: ground, water, plants, the explorer, light, and a view that turns in quarter turns.
import * as THREE from '../lib/three.module.min.js';
import { KINDS, K } from './kinds.js';
import { shapeOf } from './models.js';
import { explorer } from './explorer.js';
import { themeOf } from './themes.js';

const TILT = Math.atan(1 / Math.SQRT2), FAR = 60, clamp = THREE.MathUtils.clamp;
export class View {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0x9fd6e8);
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, FAR * 2); this.look = new THREE.Vector3();
    this.sky = new THREE.HemisphereLight(0xdff3ff, 0x9a8f62, 1.55); this.scene.add(this.sky); this.sun = new THREE.DirectionalLight(0xfff0d0, 2.35); this.sun.castShadow = true; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.035; this.sun.shadow.radius = 2.5; this.scene.add(this.sun, this.sun.target);
    this.u = { time: { value: 0 }, shallow: { value: new THREE.Vector3(0.16, 0.72, 0.78) }, deep: { value: new THREE.Vector3(0.03, 0.28, 0.55) }, foam: { value: new THREE.Vector3(0.93, 1, 1) } };
    this.quality = 0; this.zoom = 1; this.dpr = Math.min(devicePixelRatio || 1, 2); this.chunks = new Map(); this.busy = [];
    this.ground = this.paint(new THREE.MeshLambertMaterial({ vertexColors: true }), 'ground'); this.u.me = { value: new THREE.Vector3() }; this.leaf = this.paint(new THREE.MeshLambertMaterial({ vertexColors: true }), 'plant'); this.wall = this.paint(new THREE.MeshLambertMaterial({ vertexColors: true }), 'wall'); this.wallShade = this.paint(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 'wall'); this.water = this.wet(); this.brink = this.edge();
    this.kinds = KINDS.map((k, i) => { const cap = 128, m = new THREE.InstancedMesh(k.of ? shapeOf(k.of, K[k.of], true) : shapeOf(k.name, i), k.wall ? this.wall : this.leaf, cap); if (k.wall) m.customDepthMaterial = this.wallShade; m.count = 0; m.frustumCulled = false; m.castShadow = !!k.cast; m.receiveShadow = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); this.scene.add(m); return { mesh: m, cap }; });
    // a speck of water out of sight, so the water is made ready before the first stream comes along
    const w = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'wet']) w.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); const drip = new THREE.Mesh(w, this.water); drip.frustumCulled = false; drip.receiveShadow = true; this.scene.add(drip); this.shown = new Set();
    this.me = explorer(this.paint(new THREE.MeshLambertMaterial({ vertexColors: true }), 'me')); this.scene.add(this.me.root); this.puffs(); this.flakes();
    this.setQuality(0);
  }
  // Plants sway in the breeze. Nothing is ever see-through: the player turns the view instead.
  paint(mat, what) {
    // Doors slide open for whoever comes near. Walls stand whole, also in front of the explorer (the user's decision, 2026-12-28).
    // `sway` holds the piece's code here: 10 or -10 slides, anything else stays put.
    if (what === 'wall') {
      mat.onBeforeCompile = (s) => { s.uniforms.uMe = this.u.me;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uMe; attribute float sway;').replace('#include <begin_vertex>', `#include <begin_vertex>
          if (abs(sway) > 5.) transformed.x += sign(sway) * .84 * smoothstep(2.4, 1.5, length(instanceMatrix[3].xz - uMe.xz));`); };
      mat.customProgramCacheKey = () => what; return mat;
    }
    if (what !== 'plant') return mat;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.u.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; attribute float sway;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          { vec4 wp = instanceMatrix * vec4(transformed, 1.); float g = uTime * 1.7 + wp.x * .45 + wp.z * .35; wp.x += sin(g) * sway; wp.z += cos(g * .8) * sway * .6; mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition; }`);
    };
    mat.customProgramCacheKey = () => what; return mat;
  }
  wet() {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.u.time; s.uniforms.shallow = this.u.shallow; s.uniforms.deep = this.u.deep; s.uniforms.foam = this.u.foam;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wet; varying vec3 vWet, vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWet = wet; vAt = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWet, vAt; uniform float uTime; uniform vec3 shallow, deep, foam;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 heat = vec3(0.);
        if (vWet.y > 1.5) { // lava: dark crust drifting on a bright glow
          vec2 p = vWet.z > .5 ? vec2((vAt.x + vAt.z) * 1.4, vAt.y * 1.2 + uTime * .5) : vAt.xz; float a = n2(p * 1.1 + vec2(uTime * .12, uTime * .07)), b = n2(p * 2.3 - vec2(uTime * .09, -uTime * .13)), k = a * .62 + b * .38, crack = smoothstep(.05, .0, abs(k - .46)), crust = smoothstep(.5, .66, k + (1. - vWet.x) * .04);
          vec3 glow = mix(vec3(.95, .13, .01), vec3(1., .34, .03), smoothstep(.62, .36, k)); glow = mix(glow, vec3(1., .72, .14), crack * .7); heat = mix(glow, vec3(.16, .025, .02), crust * .9) * (.82 + .08 * sin(uTime * 1.3 + p.x * .7)); diffuseColor = vec4(vec3(.05), 1.);
        } else if (vWet.z > .5) { // falling water
          float s = n2(vec2((vAt.x + vAt.z) * 9., (vAt.y * 1.6 + uTime * 3.2))), e = smoothstep(.55, .8, s) + smoothstep(.55, 1., vWet.x) * .7;
          diffuseColor = vec4(mix(shallow, foam, clamp(e, 0., 1.)) * 1.7, .93);
        } else {
          vec2 p = vAt.xz; float a = n2(p * 1.5 + vec2(uTime * .35, uTime * .2)), b = n2(p * 2.1 - vec2(uTime * .3, -uTime * .16)), r = abs(a - b);
          float line = smoothstep(.055, .02, r) * .5, edge = smoothstep(.62, .8, vWet.x + (n2(p * 3. + uTime * .5) - .5) * .35);
          diffuseColor = vec4(mix(mix(shallow, deep, vWet.y), foam, clamp(line * .55 + edge * .75, 0., 1.)), mix(.72, .9, vWet.y));
        }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += heat;');
    };
    return m;
  }
  // the strip along the top of every drop (see `brink` in chunk.js): a pale line and a shade beyond it, only where the ground falls away from the eye
  edge() {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 tone; attribute vec2 fall, out2, more; varying vec3 vTone; varying float vUp, vAway, vTall, vDrop, vOn;
        void main() { vTone = tone; vDrop = smoothstep(.2, .8, fall.y); vTall = .6 + .25 * min(fall.y, 4.); vUp = fall.x * vTall; vec3 eye = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); vAway = smoothstep(.1, .5, -dot(normalize(eye.xz), out2)); vOn = mix(more.x, more.y, step(0., dot(eye.xz, vec2(-out2.y, out2.x))));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0., fall.x * vTall, 0.), 1.); }`,
      fragmentShader: `varying vec3 vTone; varying float vUp, vAway, vTall, vDrop, vOn;
        void main() { float line = 1. - smoothstep(.07, .1, vUp), k = 1. - clamp(vUp / vTall, 0., 1.); vec3 pale = mix(vTone, vec3(1.), .42), dark = vTone * vec3(.1, .1, .16);
          gl_FragColor = vec4(mix(dark, pale, line), mix(k * k * .8 * vOn, .9, line) * vAway * vDrop);
          #include <colorspace_fragment>
        }` });
  }
  // little puffs of dust and splashes
  puffs() {
    const N = (this.pn = 90), m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial(), N); m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); this.puff = m; this.pp = Array.from({ length: N }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 })); this.pi = 0; this.scene.add(m);
  }
  // the light and sky of a kind of world
  setTheme(name, seed = 0) { const T = themeOf(name, seed), [a, b, i, c, j] = T.light; this.theme = name; this.r.setClearColor(T.sky); this.sky.color.set(a); this.sky.groundColor.set(b); this.sky.intensity = i; this.sun.color.set(c); this.sun.intensity = j; this.cold = 0; const w = T.water || [0, 0, 0], c1 = new THREE.Color(); [[this.u.shallow, w[0], [0.16, 0.72, 0.78]], [this.u.deep, w[1], [0.03, 0.28, 0.55]], [this.u.foam, w[2], [0.93, 1, 1]]].forEach(([u, hex, plain]) => (hex ? (c1.set(hex), u.value.set(c1.r, c1.g, c1.b)) : u.value.set(...plain)));
    this.pull = T.pull || 1; this.air = T.air || null; const f = this.fu, A = this.air; f.tint.value.set(...(A ? A.c : [1, 1, 1])); f.rise.value = A ? A.rise : -1; f.wind.value = A ? A.wind : 1; }
  // snow that drifts down on high ground, moved entirely by the graphics chip
  flakes() {
    const N = 260, g = new THREE.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const u = (this.fu = { t: this.u.time, at: { value: new THREE.Vector3() }, wide: { value: 30 }, size: { value: 5 }, show: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, rise: { value: -1 }, wind: { value: 1 } });
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `uniform float t, wide, size, show, rise, wind; uniform vec3 at; varying float a; void main() { vec3 q = position * vec3(wide, 11., wide); q.x += t * .9 * wind + sin(t * .9 + position.y * 20.) * .5; q.y += rise * t * (1.1 + position.x * .9); q.z += t * .35 * wind + cos(t * .7 + position.x * 20.) * .4; q = mod(q - at, vec3(wide, 11., wide)) - vec3(wide * .5, 2.5, wide * .5); a = show * smoothstep(8.5, 6., q.y) * smoothstep(-2.5, -1., q.y); gl_Position = projectionMatrix * viewMatrix * vec4(q + at, 1.); gl_PointSize = size * (.6 + position.z * .8); }`, fragmentShader: `varying float a; uniform vec3 tint; void main() { float r = length(gl_PointCoord - .5); gl_FragColor = vec4(tint, a * smoothstep(.5, .25, r)); }` })); this.snow.frustumCulled = false; this.scene.add(this.snow);
  }
  burst(x, y, z, colour, n, speed, size, up) { for (let k = 0; k < n; k++) { const i = (this.pi = (this.pi + 1) % this.pn), a = Math.random() * 6.283, p = this.pp[i]; Object.assign(p, { t: 0, life: 0.35 + Math.random() * 0.25, x, y: y + 0.05, z, vx: Math.sin(a) * speed, vz: Math.cos(a) * speed, vy: up * (0.6 + Math.random() * 0.6), s: size * (0.6 + Math.random() * 0.7) }); this.puff.setColorAt(i, new THREE.Color(colour)); } this.puff.instanceColor.needsUpdate = true; }

  // ---- chunks of land arriving and leaving
  add(c) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(c.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(c.col, 3)); g.setIndex(new THREE.BufferAttribute(c.idx, 1)); g.computeBoundingSphere();
    const land = new THREE.Mesh(g, this.ground); land.position.set(c.cx * 16, 0, c.cz * 16); land.castShadow = land.receiveShadow = true; land.matrixAutoUpdate = false; land.updateMatrix(); this.scene.add(land); let wet = null;
    if (c.wi.length) { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(c.wp, 3)); w.setAttribute('wet', new THREE.BufferAttribute(c.wd, 3)); w.setIndex(new THREE.BufferAttribute(c.wi, 1)); w.computeVertexNormals(); wet = new THREE.Mesh(w, this.water); wet.receiveShadow = true; wet.position.copy(land.position); wet.renderOrder = -2; this.scene.add(wet); }
    let brink = null; if (c.ep.length) { const n = c.ep.length / 12, b = new THREE.BufferGeometry(), i = new Uint32Array(n * 6); for (let k = 0; k < n; k++) i.set([0, 1, 2, 0, 2, 3].map((v) => v + k * 4), k * 6); for (const [name, a, size] of [['position', c.ep, 3], ['tone', c.ec, 3], ['fall', c.ed, 2], ['out2', c.eo, 2], ['more', c.ee, 2]]) b.setAttribute(name, new THREE.BufferAttribute(a, size)); b.setIndex(new THREE.BufferAttribute(i, 1)); b.computeBoundingSphere(); b.boundingSphere.radius += 2; brink = new THREE.Mesh(b, this.brink); brink.position.copy(land.position); brink.renderOrder = -1; this.scene.add(brink); }
    this.chunks.set(c.cx + ',' + c.cz, { land, wet, brink, inst: c.inst, lots: this.sort(c.inst), x: c.cx * 16 + 8, z: c.cz * 16 + 8 });
  }
  // plants sorted into one batch for each kind
  sort(inst) {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), s = new THREE.Vector3(), count = new Map(), lots = new Map();
    for (let i = 0; i < inst.length; i += 7) count.set(inst[i], (count.get(inst[i]) || 0) + 1);
    for (const [k, n] of count) lots.set(this.kinds[k], { m: new Float32Array(n * 16), c: new Float32Array(n * 3), n: 0 });
    for (let i = 0; i < inst.length; i += 7) { const a = inst, l = lots.get(this.kinds[a[i]]), n = l.n++; M.compose(at.set(a[i + 1], a[i + 2], a[i + 3]), q.setFromAxisAngle(up, a[i + 4]), s.setScalar(a[i + 5])).toArray(l.m, n * 16); l.c.fill(a[i + 6], n * 3, n * 3 + 3); }
    return lots;
  }
  // one plant becomes another: the i-th number in its chunk's list
  swap(id, i, kind) { const o = this.chunks.get(id); if (!o) return; const was = this.kinds[o.inst[i]]; o.inst[i] = kind; o.lots = this.sort(o.inst); this.redo = [...(this.redo || []), was, this.kinds[kind]]; }
  // Only plants in chunks near the screen are handed to the graphics chip, and only when that set changes.
  arrange(turning) {
    const now = new Set(), changed = [];
    for (const o of this.chunks.values()) if (turning ? Math.hypot(o.x - this.look.x, o.z - this.look.z) < this.reach + 11.4 : this.sees(o.x, o.z, 11.4)) now.add(o);
    for (const o of now) if (!this.shown.has(o)) changed.push(o); for (const o of this.shown) if (!now.has(o)) changed.push(o);
    if (!changed.length && !this.redo) return; this.shown = now; const kinds = new Set(this.redo || []); this.redo = null; for (const o of changed) for (const K of o.lots.keys()) kinds.add(K);
    for (const K of kinds) {
      let n = 0; for (const o of now) n += o.lots.get(K)?.n || 0; if (n > K.cap) this.grow(K, n); const m = K.mesh; m.count = n; n = 0;
      for (const o of now) { const l = o.lots.get(K); if (l) { m.instanceMatrix.array.set(l.m, n * 16); m.instanceColor.array.set(l.c, n * 3); n += l.n; } }
      m.visible = n > 0; for (const [b, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { b.clearUpdateRanges(); b.addUpdateRange(0, n * w); b.needsUpdate = true; }
    }
  }
  grow(K, n) { const o = K.mesh; while (K.cap < n) K.cap *= 2; const m = new THREE.InstancedMesh(o.geometry, o.material, K.cap); if (o.customDepthMaterial) m.customDepthMaterial = o.customDepthMaterial; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.castShadow = o.castShadow; m.receiveShadow = true; this.scene.remove(o); o.dispose(); this.scene.add(m); K.mesh = m; }
  drop(id) { const c = this.chunks.get(id); if (!c) return; this.scene.remove(c.land); c.land.geometry.dispose(); if (c.wet) { this.scene.remove(c.wet); c.wet.geometry.dispose(); } if (c.brink) { this.scene.remove(c.brink); c.brink.geometry.dispose(); } this.chunks.delete(id); }
  probe(x, y, z, dx, dy, dz, far) {
    const r = (this.ray ||= new THREE.Raycaster()); r.ray.origin.set(x, y, z); r.ray.direction.set(dx, dy, dz); r.near = 0; r.far = far; const near = new Set(); for (const a of [-1, 1]) for (const b of [-1, 1]) { const c = this.chunks.get(Math.floor((x + a) / 16) + ',' + Math.floor((z + b) / 16)); if (c) near.add(c.land); }
    return r.intersectObjects([...near], false)[0]?.distance ?? null;
  }
  clear() { for (const id of [...this.chunks.keys()]) this.drop(id); }

  // ---- size and quality
  setQuality(q) {
    this.quality = q; this.pr = [this.dpr, Math.min(this.dpr, 1.5), Math.min(this.dpr, 1.15), 1][q]; const s = [2048, 1536, 1024, 1024][q], sh = this.sun.shadow; if (sh.mapSize.x !== s) { sh.mapSize.set(s, s); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    this.r.shadowMap.type = q > 1 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; if (this.w) this.resize(this.w, this.h);
  }
  resize(w, h) {
    this.w = w; this.h = h; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.frame(); }
  // how much of the world fits on the screen: `zoom` is 1 as the game starts, more is closer
  setZoom(z) { this.zoom = z; this.frame(); }
  frame() {
    const a = this.w / this.h, whole = clamp(12.5 / a, 13.5, 24), far = (t) => Math.hypot((t * a) / 2, t / 2 / Math.sin(TILT)) + 2, tall = whole / this.zoom, wide = tall * a, c = this.cam; c.left = -wide / 2; c.right = wide / 2; c.top = tall / 2; c.bottom = -tall / 2; c.updateProjectionMatrix(); this.tall = tall; this.wide = wide; document.documentElement.style.setProperty('--unit', this.h / tall + 'px');
    this.reach = far(tall); this.land = Math.max(this.reach, far(whole)); // zooming in keeps the land around loaded
    const s = this.sun.shadow.camera, d = this.reach + 2; s.left = s.bottom = -d; s.right = s.top = d; s.near = 1; s.far = 110; s.updateProjectionMatrix();
  }
  // is this circle of ground anywhere on screen?
  sees(x, z, r) { const dx = x - this.look.x, dz = z - this.look.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw), side = dx * c - dz * s, deep = dx * s + dz * c; return Math.abs(side) < this.wide / 2 + r + 2 && Math.abs(deep) < this.tall / 2 / Math.sin(TILT) + r + 6; }

  draw(p, yaw, dt, turning = true) {
    this.u.time.value = (this.u.time.value + dt) % 3600; this.yaw = yaw; const L = this.look, k = 1 - Math.exp(-dt * 9), ky = 1 - Math.exp(-dt * 5); if (p.jump) { L.set(p.x, p.y + 0.6, p.z); p.jump = false; } const sh = (this.shake = Math.max(0, (this.shake || 0) - dt * 1.4)); L.x += (p.x - L.x) * k; L.z += (p.z - L.z) * k; L.y += (p.y + 0.6 - L.y) * ky;
    const c = this.cam, f = Math.cos(TILT) * FAR; c.position.set(L.x + Math.sin(yaw) * f, L.y + Math.sin(TILT) * FAR, L.z + Math.cos(yaw) * f); c.lookAt(L); if (sh) { c.position.x += (Math.random() - 0.5) * sh; c.position.y += (Math.random() - 0.5) * sh; } c.updateMatrixWorld();
    if (this.home) { this.walkAnim(p, dt); this.home.draw(dt, yaw, p); this.fly(dt); this.r.render(this.home.scene, c); return; } // indoors: another scene altogether
    this.arrange(turning); this.u.me.value.set(p.x, p.y, p.z);
    // the sun stays put in the world, stepping by whole shadow dots so edges don't shimmer
    const step = ((this.reach + 2) * 2) / this.sun.shadow.mapSize.x, q = (v) => Math.round(v / step) * step, sx = q(L.x), sy = q(L.y), sz = q(L.z); this.sun.target.position.set(sx, sy, sz); this.sun.position.set(sx - 26, sy + 46, sz + 17);
    const cold = this.air ? this.air.much : this.theme === 'mountain' ? clamp((p.y - 5) / 3, 0, 1) : 0; this.cold = (this.cold || 0) + (cold - (this.cold || 0)) * Math.min(1, dt * 0.8); this.snow.visible = this.cold > 0.01; if (this.snow.visible) { const f = this.fu; f.at.value.copy(L); f.wide.value = this.reach * 2; f.size.value = (this.h / this.tall) * (this.air ? this.air.size : 0.17) * this.pr; f.show.value = this.cold * 0.9; }
    this.walkAnim(p, dt); this.stage?.draw(dt, yaw, turning); this.fly(dt); this.r.render(this.scene, c);
    if (!this.ready) { this.ready = true; for (const K of this.kinds) K.mesh.visible = K.mesh.count > 0; } // every shape has now been sent to the graphics chip once
  }
  walkAnim(p, dt) {
    const m = this.me, s = p.pace, a = Math.sin(p.stride), air = p.air ? 1 : 0; m.root.position.set(p.x, p.y, p.z); m.root.rotation.y = p.face; this.lean = (this.lean || 0) + (s * 0.13 - (this.lean || 0)) * Math.min(1, dt * 9); m.body.rotation.x = this.lean;
    m.legs[0].rotation.x = a * 0.85 * s - air * 0.5; m.legs[1].rotation.x = -a * 0.85 * s + air * 0.4; m.arms[0].rotation.x = -a * 0.75 * s - air * 1.8; m.arms[1].rotation.x = a * 0.75 * s - air * 1.8; m.arms[0].rotation.z = -0.12 - air * 0.7; m.arms[1].rotation.z = 0.12 + air * 0.7;
    m.body.position.y = Math.abs(Math.cos(p.stride)) * (p.pull < 1 ? 0.13 : 0.055) * s + Math.sin(this.u.time.value * 2.2) * 0.008 * (1 - s); m.head.rotation.x = -this.lean * 0.6; m.tail.rotation.x = -0.25 - s * 0.7 + Math.sin(this.u.time.value * 7) * 0.12 * (0.3 + s);
  }
  fly(dt) { const M = new THREE.Matrix4(); this.pp.forEach((p, i) => { p.t += dt; const k = p.t / p.life, s = k < 1 ? p.s * (1 - k * k) : 0; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy -= 5 * (this.home ? 1 : this.pull || 1) * dt; this.puff.setMatrixAt(i, M.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); }); this.puff.instanceMatrix.needsUpdate = true; }
}
