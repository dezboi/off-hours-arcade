// Draws the game with three.js: models, light, beams, sparks and the shifting backdrop.
import * as THREE from '../lib/three.module.min.js';
import { fx, FX } from './kit.js';
import { creature, thing } from './models.js';
import { Place } from './world.js';
import { FH, PLAT } from './levels.js';
import { HOLD_WARN, HOLD_MAX, WINDUP, BOSS_WINDUP } from './sim.js';

const D = 30, BIG = 1.2,   // characters are drawn a touch bigger than their hit boxes
  lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const SHOTC = { fire: 0xff7a20, flame: 0xff6a10, laser: 0xff3a5a, plasma: 0x40ffb0, magic: 0xc060ff, water: 0x2080ff, pumpkin: 0xff7a12, seed: 0x90c020, missile: 0xff9030, snow: 0x80b0e0, ink: 0x7030c0, egg: 0xa07040, bone: 0x807860, mini: 0xc03030 };
const KINDC = { spitter: 0xff6a30, mummy: 0xe8d8a0, robot: 0x70b0ff, pumpkin: 0xff8a20, zombie: 0x90e060, octopus: 0xc060ff, firemonster: 0xff7a20, snowman: 0xc0e8ff, yeti: 0x90d0ff, plant: 0xff4a90, caveman: 0xf0a050, mudman: 0xb07a40, yurei: 0xb0b8ff, kappa: 0x50e090, skeleton: 0xf0e8d0, grey: 0x80ffc0, spaceman: 0xff9a50 };

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.0;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(40, 1, 1, 400);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x404060, 1.5); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.002; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3;
    this.scene.add(this.sun, this.sun.target);
    this.front = new THREE.DirectionalLight(0xffffff, 0.45); this.front.position.set(0.3, 0.4, 1); this.scene.add(this.front);
    this.objs = new Map(); this.t = 0; this.shake = 0; this.dx = 0; this.dy = 0; this.pr = Math.min(devicePixelRatio || 1, 2);
    this.flashes = []; this.place = null; this.map = null;
    this.makeParticles(); this.makeShaders();
    this.insets = { top: 50, bottom: 40, side: 0 };
  }
  // ---------------------------------------------------------------- see-through things
  makeShaders() {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.beamMat = () => new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(0x7fe8ff) }, a: { value: 0 } },
      vertexShader: 'varying vec2 u; varying vec3 n; varying vec3 v; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p; }',
      fragmentShader: `uniform float t,a; uniform vec3 c; varying vec2 u; varying vec3 n, v;
        void main(){ float e = 1.0-abs(dot(normalize(n),normalize(v)));
          float rings = pow(.5+.5*sin(u.y*26.+t*22.),4.), swirl = pow(.5+.5*sin(u.x*25.13+u.y*9.+t*11.),6.);
          float k = (.16+pow(e,2.)*.55+rings*.42+swirl*.4)*smoothstep(1.,.55,u.y)*(1.15-u.y*.6);
          gl_FragColor=vec4(mix(c,vec3(1.),rings*.45)*k*a,1.); }` });
    // a soap-bubble skin: bright at the edge, clear in the middle
    this.skin = (col, base = 0.1) => new THREE.ShaderMaterial({ ...add, uniforms: { c: { value: new THREE.Color(col) }, b: { value: base }, t: { value: 0 } },
      vertexShader: 'varying vec3 n, v, q; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; q=position; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform vec3 c; uniform float b,t; varying vec3 n, v, q; void main(){ vec3 N=normalize(n); float e=1.-max(0.,dot(N,normalize(v))); float s=pow(max(0.,dot(N,normalize(vec3(-.5,.7,.6)))),24.); vec3 h=.6+.4*cos(vec3(0.,2.,4.)+e*5.+q.y*2.+t); gl_FragColor=vec4(mix(c,c*h*1.4,.5)*(b+pow(e,2.4)*1.5)+s*.9,1.); }' });
    this.ballGeo = new THREE.SphereGeometry(1, 24, 18);
    this.cone = new THREE.CylinderGeometry(0.2, 0.95, 1, 28, 1, true).translate(0, -0.5, 0).rotateZ(Math.PI / 2);  // points along +x
    const uv = this.cone.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    this.letters = {};
    for (const l of 'POALZ') {
      const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      g.font = '100px Bungee, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#7a1040'; g.strokeText(l, 64, 70); g.fillStyle = '#ffe04a'; g.fillText(l, 64, 70);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.letters[l] = new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false });
    }
  }
  makeParticles() {
    const N = (this.N = 1400), g = new THREE.BufferGeometry();
    this.pp = new Float32Array(N * 3); this.pc = new Float32Array(N * 3); this.ps = new Float32Array(N); this.pv = new Float32Array(N * 3); this.pl = new Float32Array(N); this.pm = new Float32Array(N); this.pg = new Float32Array(N); this.pz = new Float32Array(N); this.pi = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.ps, 1));
    this.pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 30 } },
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float k; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*k*30./-p.z; }',
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(c*(a*a*1.3+smoothstep(.5,.0,d)*.9),1.); }' });
    this.points = new THREE.Points(g, this.pmat); this.points.frustumCulled = false; this.points.renderOrder = 9; this.scene.add(this.points);
    // weather
    const W = 170, w = (this.wx = { n: W, p: new Float32Array(W * 3), s: Array.from({ length: W }, () => [Math.random(), Math.random(), Math.random(), Math.random()]) });
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(w.p, 3)); w.c = new Float32Array(W * 3); wg.setAttribute('color', new THREE.BufferAttribute(w.c, 3)); w.z = new Float32Array(W); wg.setAttribute('size', new THREE.BufferAttribute(w.z, 1));
    w.o = new THREE.Points(wg, this.pmat); w.o.frustumCulled = false; w.o.renderOrder = -1; this.scene.add(w.o);
  }
  spark(x, y, col, { n = 10, v = 5, size = 0.35, life = 0.6, g = 9, up = 0, z = 1.3 } = {}) {
    const c = new THREE.Color(col);
    for (let k = 0; k < n; k++) {
      const i = (this.pi = (this.pi + 1) % this.N), a = Math.random() * 6.283, s = v * (0.3 + Math.random() * 0.7), h = 0.75 + Math.random() * 0.5;
      this.pp.set([x, y, z], i * 3); this.pv.set([Math.cos(a) * s, Math.sin(a) * s + up, (Math.random() - 0.4) * s * 0.7], i * 3);
      this.pc.set([c.r * h, c.g * h, c.b * h], i * 3); this.pm[i] = this.pl[i] = life * (0.5 + Math.random() * 0.7); this.pz[i] = size * (0.5 + Math.random() * 0.8); this.pg[i] = g;
    }
  }
  flash(x, y, col, reach = 5, power = 2.2, life = 0.35) { this.flashes.push({ x, y, col: new THREE.Color(col), reach, power, life, t: life }); }

  // ---------------------------------------------------------------- framing
  resize(w, h, map) {
    this.w = w; this.h = h; this.fit = map;
    this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false);
    const I = this.insets, aw = w - I.side * 2, ah = h - I.top - I.bottom;
    const s = (this.s = Math.min(aw / (map.W + 1.1), ah / (map.H + 1.15)));   // pixels per unit
    const spare = ah - s * (map.H + 1.15);
    this.L = -w / 2 / s; this.R = w / 2 / s;
    this.Bt = -0.7 - (I.bottom + spare * (map.land ? 0.5 : 0.35)) / s; this.Tp = this.Bt + h / s;
    this.home = { x: 0, y: map.H * 0.66 };
    this.pmat.uniforms.k.value = s * this.pr;
    this.place?.layout(this.home, D, { w: w / s, h: h / s, cy: (this.Tp + this.Bt) / 2 });
    this.sun.position.set(-7, map.H + 12, 15); this.sun.target.position.set(0, map.H / 2, 0);
    const c = this.sun.shadow.camera; c.left = -map.half - 2; c.right = map.half + 2; c.top = map.H * 0.75 + 2; c.bottom = -map.H * 0.75 - 2; c.near = 1; c.far = 50; c.updateProjectionMatrix();
  }
  toScreen(x, y) { return [(x - this.L) * this.s, (this.Tp - y) * this.s]; }
  // The playfield stays put on screen while the camera moves, so only depth is revealed.
  aim(dt, g) {
    let tx = 0, ty = 0;
    const live = g.players.filter((p) => !p.out);
    if (live.length) { tx = live.reduce((a, p) => a + p.x, 0) / live.length / g.w.map.half; ty = live.reduce((a, p) => a + p.y, 0) / live.length / g.w.map.H; }
    this.dx = lerp(this.dx, tx * 5, Math.min(1, dt * 2.6)); this.dy = lerp(this.dy, (ty - 0.4) * 2.4, Math.min(1, dt * 2));
    const c = this.cam, n = 1, sh = this.shake, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
    c.position.set(this.home.x + this.dx, this.home.y + this.dy, D);
    const k = n / D;
    c.projectionMatrix.makePerspective((this.L + ox - c.position.x) * k, (this.R + ox - c.position.x) * k, (this.Tp + oy - c.position.y) * k, (this.Bt + oy - c.position.y) * k, n, 400);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    this.shake = Math.max(0, this.shake - dt * 1.6);
  }
  // put something in front of the platforms without it seeming to move or grow
  put(o, x, y, z = 0, s = 1) { const c = this.cam.position, k = (D - z) / D; o.position.set(c.x + (x - c.x) * k, c.y + (y - c.y) * k, z); o.scale.setScalar(s * k); }

  setPlace(level) {
    if (this.place?.level === level) return;
    if (this.place) { this.scene.remove(this.place.back, this.place.field); this.place.dispose(); }
    this.place = new Place(level); this.scene.add(this.place.back); this.map = null;
    const P = this.place.P;
    this.hemi.color.set(P.hemi[0]); this.hemi.groundColor.set(P.hemi[1]); this.hemi.intensity = P.hemi[2] * 0.62;
    this.sun.color.set(P.sun[0]); this.sun.intensity = P.sun[1]; fx.uRim.value.set(P.rim);
    this.scene.background = new THREE.Color(P.sky[3]);
    const cols = { snow: [0xffffff, 0xd0e8ff], petals: [0xffa0c8, 0xffd0e0], dust: [0x805830, 0x604020], motes: [0x605838, 0x404858], stars: [0x8080c0, 0xc0c0ff], confetti: [0xff60a0, 0xffe040, 0x40e0ff, 0x70ff90], none: [0] }[P.weather], c = new THREE.Color();
    this.weather = P.weather;
    for (let i = 0; i < this.wx.n; i++) { c.set(cols[i % cols.length]).toArray(this.wx.c, i * 3); this.wx.z[i] = P.weather === 'none' ? 0 : (0.12 + this.wx.s[i][3] * 0.2) * (P.weather === 'petals' || P.weather === 'confetti' ? 1.6 : 1); }
    this.wx.o.geometry.attributes.color.needsUpdate = this.wx.o.geometry.attributes.size.needsUpdate = true;
    this.resize(this.w, this.h, this.fit);
  }

  // ---------------------------------------------------------------- each frame
  get(id, make) { let o = this.objs.get(id); if (!o) { o = make(); this.objs.set(id, o); this.scene.add(o); } o.userData.seen = this.frame; return o; }
  draw(g, dt) {
    this.t += dt; this.frame = (this.frame || 0) + 1;
    this.setPlace(g.w.bonus ? 11 : g.level);
    if (this.map !== g.w.map) { if (this.place.field) this.scene.remove(this.place.field); this.map = g.w.map; this.scene.add(this.place.build(this.map)); if (this.fit?.land !== this.map.land || !this.fit) this.resize(this.w, this.h, this.map); }
    this.aim(dt, g);
    this.lights = [];
    const w = g.w;
    for (const p of g.players) this.player(p, g, dt);
    for (const e of w.enemies) this.enemy(e, g, dt);
    if (w.boss) this.boss(w.boss, g, dt);
    for (const b of w.balls) this.ball(b, dt);
    for (const s of w.shots) this.shot(s, dt);
    for (const i of w.items) this.item(i, dt);
    for (const b of w.bubbles) this.bubble(b);
    if (w.vampire) this.vampire(w.vampire, dt);
    for (const [id, o] of this.objs) if (o.userData.seen !== this.frame) { this.scene.remove(o); o.traverse((m) => { if (m.material?.userData?.uFlash && m.material === o.userData.mat) m.material.dispose(); if (m.material?.isShaderMaterial) m.material.dispose(); }); this.objs.delete(id); }
    this.particles(dt, w.map);
    this.glow(dt);
    this.r.render(this.scene, this.cam);
  }
  light(x, y, col, reach, power, z = 0.8) { this.lights.push({ x, y, z, col, reach, power }); }
  glow(dt) {
    for (const f of this.flashes) { f.t -= dt; if (f.t > 0) this.light(f.x, f.y, f.col, f.reach, (f.power * f.t) / f.life, 1.2); }
    this.flashes = this.flashes.filter((f) => f.t > 0);
    this.lights.sort((a, b) => b.power * b.reach - a.power * a.reach);
    const c = this.cam.position;
    for (let i = 0; i < FX; i++) {
      const l = this.lights[i], P = fx.uFx.value[i], C = fx.uFxC.value[i];
      if (l) { P.set(l.x - c.x, l.y - c.y, l.z - c.z, l.reach); C.set(l.col).multiplyScalar(l.power); } else { P.set(0, -999, 0, 0.001); C.setRGB(0, 0, 0); }
    }
  }
  // turning to face left or right shows the model's sides; leaning into the run adds to it
  face(o, u, dir, dt, yaw = 0.95, rate = 11) { u.yaw = lerp(u.yaw ?? dir * yaw, dir * yaw, Math.min(1, dt * rate)); o.rotation.y = u.yaw - (this.cam.position.x - o.position.x) * 0.012; }
  limbs(u, ph, amt) {
    const P = u.parts, s = Math.sin(ph) * amt;
    if (P.legL) { P.legL.rotation.x = s; P.legR.rotation.x = -s; }
    if (P.armL) { P.armL.rotation.x = -s * 0.8; P.armR.rotation.x = s * 0.8; }
    for (let i = 0; i < 8; i++) { const q = P['ten' + i]; if (q) { q.rotation.z = Math.sin(ph * 0.7 + i * 1.3) * 0.28; q.rotation.x = Math.cos(ph * 0.7 + i * 1.7) * 0.22; } }
  }
  // is this body passing up through a slab? then bring it forward so it isn't hidden
  through(map, x, y, hw = 0.4, tall = 1.3) { for (let f = 1; f < map.n; f++) if (y < f * FH - 0.02 && y + tall > f * FH - PLAT && map.floors[f].segs.some((s) => x + hw > s[0] && x - hw < s[1])) return true; return false; }

  player(p, g, dt) {
    if (p.out) return;
    const o = this.get(p.id, () => { const c = creature('hunter', p.i); const beam = new THREE.Mesh(this.cone, this.beamMat()); beam.renderOrder = 6; beam.frustumCulled = false; c.userData.beam = beam; c.userData.pips = []; const h = new THREE.Group(); h.add(c, beam); h.userData = c.userData; h.userData.c = c; return h; });
    const u = o.userData, c = u.c, P = u.parts;
    u.z = lerp(u.z || 0, p.dead ? 2.4 : p.vy > 3 || this.through(g.w.map, p.x, p.y) ? 1.9 : 0.15, Math.min(1, dt * 22));
    this.put(o, p.x, p.y, u.z, BIG);
    o.visible = !(p.inv > 0 && !p.dead && g.state !== 'intro' && Math.floor(this.t * 20) % 3 === 0);
    this.face(c, u, p.face, dt);
    const run = Math.abs(p.vx), air = p.on < 0 && !p.dead;
    u.ph = (u.ph || 0) + run * dt * 3;
    u.lean = lerp(u.lean || 0, clamp(-p.vx * 0.035, -0.26, 0.26) + (p.beam ? p.face * 0.12 : 0), Math.min(1, dt * 9));
    c.rotation.z = u.lean; c.rotation.x = clamp(p.vy * 0.012, -0.16, 0.2);
    this.limbs(u, u.ph, air ? 0.2 : Math.min(1, run / 4) * 0.85);
    P.armL.rotation.x = P.armR.rotation.x = 0;
    if (air) { P.legL.rotation.x = -0.7; P.legR.rotation.x = 0.5; }
    const bob = air ? 0 : Math.abs(Math.sin(u.ph)) * 0.06 * Math.min(1, run / 3) + Math.sin(this.t * 3) * 0.012;
    for (const k of ['body', 'head', 'armL', 'armR', 'gun']) P[k].position.y = P[k].userData.home.y + bob;
    P.head.rotation.y = Math.sin(this.t * 0.9) * 0.08; P.head.rotation.x = p.beam ? 0.12 : 0;
    p.kick = Math.max(0, (p.kick || 0) - dt); P.gun.position.z = 0.3 - p.kick * 1.1 + (p.beam ? Math.sin(this.t * 60) * 0.012 : 0);
    const warn = p.load.length && p.hold > HOLD_WARN, w = warn ? (p.hold - HOLD_WARN) / (HOLD_MAX - HOLD_WARN) : 0;
    // a full tank swells and shakes before it bursts
    const swell = 1 + p.load.length * 0.03 + (warn ? Math.sin(this.t * 34) * 0.07 * (0.4 + w) : 0);
    P.body.scale.set(1, 1, swell); u.mat.userData.uFlash.value = warn ? Math.max(0, Math.sin(this.t * (12 + w * 22))) * 0.3 * (0.4 + w) : 0;
    c.position.set(warn ? (Math.random() - 0.5) * 0.06 * w : 0, 0, 0); c.scale.setScalar(1);
    if (p.dead) { c.rotation.z = (0.95 - p.dead) * 9; c.position.y = 0.5; }
    const beam = u.beam, bu = beam.material.uniforms;
    bu.t.value = this.t; bu.a.value = lerp(bu.a.value, p.beam ? 1 : 0, Math.min(1, dt * 18)); beam.visible = bu.a.value > 0.02;
    beam.position.set(p.face * 0.62, 0.68 + bob, 0.25); beam.rotation.y = p.face > 0 ? -0.05 : Math.PI + 0.05;
    beam.scale.set((g.reach(p) - 0.5) / BIG, 0.8 + Math.sin(this.t * 40) * 0.03, 0.8); bu.c.value.set(p.i ? 0x90ff9a : 0x7fe8ff);
    if (p.beam) {
      const R = g.reach(p), k = 1 + Math.sin(this.t * 30) * 0.12, col = bu.c.value;
      this.light(p.x + p.face * 0.9, p.y + 0.7, col, 2.8, 0.95 * k, 1); this.light(p.x + p.face * R * 0.66, p.y + 0.5, col, 3.4, 0.75 * k, 1);
      if (Math.random() < dt * 60) this.sparkIn(p.x + p.face * (1 + Math.random() * (R - 1)), p.y + 0.7 + (Math.random() - 0.5) * 1.2, p, col);
    }
    // captured monsters circle overhead as coloured lights, reddening as time runs out
    while (u.pips.length < p.load.length) { const m = new THREE.Mesh(this.ballGeo, this.skin(0xffffff, 0.7)); o.add(m); u.pips.push(m); }
    u.pips.forEach((m, i) => { m.visible = i < p.load.length && !p.dead; if (!m.visible) return; const a = this.t * 4 + (i / p.load.length) * 6.283; m.position.set(Math.cos(a) * 0.42, 1.85 + Math.sin(this.t * 6 + i) * 0.04, Math.sin(a) * 0.3); m.scale.setScalar(0.13 + w * 0.05); m.material.uniforms.c.value.set(KINDC[p.load[i]] || 0xffffff).lerp(new THREE.Color(0xff1020), w); });
    if (p.load.length) this.light(p.x, p.y + 0.9, warn ? 0xff2030 : 0x60d0ff, 2.6, warn ? 1 + Math.sin(this.t * 20) * 0.6 : 0.5);
  }
  sparkIn(x, y, p, col) {
    this.spark(x, y, col, { n: 1, v: 0, size: 0.24, life: 0.3, g: 0, z: 0.6 });
    this.pv[this.pi * 3] = (p.x + p.face * 0.6 - x) * 3.6; this.pv[this.pi * 3 + 1] = (p.y + 0.7 - y) * 3.6;
  }
  enemy(e, g, dt) {
    const o = this.get(e.id, () => { const c = creature(e.kind), h = new THREE.Group(); h.add(c); h.userData = c.userData; h.userData.c = c; return h; });
    const u = o.userData, c = u.c, P = u.parts, moving = Math.abs(e.vx) > 0.1 && e.stun <= 0;
    u.z = lerp(u.z || 0, e.state === 'hop' ? 1.7 : 0, Math.min(1, dt * 14));
    let s = 1;
    if (e.state === 'suck') s = Math.max(0.12, 1 - e.pull * 0.9);
    this.put(o, e.x, e.y, u.z, s * BIG);
    this.face(c, u, e.dir, dt, e.stun > 0 ? 0.5 : 0.85, 9);
    u.ph = (u.ph || e.t) + (moving ? Math.abs(e.vx) * 3.4 : 1.5) * dt;
    const floaty = e.kind === 'yurei' || e.kind === 'grey';
    this.limbs(u, u.ph, moving ? 0.7 : 0.08);
    c.rotation.x = 0; c.position.set(0, floaty ? 0.14 + Math.sin(this.t * 3.4 + e.t) * 0.09 : Math.abs(Math.sin(u.ph)) * (moving ? 0.07 : 0), 0);
    c.rotation.z = moving ? -e.dir * (e.charge > 0 ? 0.3 : 0.06) + Math.sin(u.ph) * 0.05 : 0;
    c.scale.set(1, 1, 1);
    if (P.jaw) P.jaw.rotation.x = 0.15 + Math.abs(Math.sin(this.t * 5 + e.t)) * 0.45;
    if (e.tele > 0) { const k = 1 - e.tele / WINDUP; c.scale.set(1 + k * 0.12, 1 - k * 0.14, 1 + k * 0.12); u.mat.userData.uFlash.value = Math.max(0, Math.sin(this.t * 40)) * 0.35; if (P.armR) P.armR.rotation.x = -1.8 * k; }
    else u.mat.userData.uFlash.value = 0;
    if (e.stun > 0 || e.state === 'suck') { // caught in the beam: stretched and shaken towards the nozzle
      const k = clamp(e.suck, 0, 1), j = Math.sin(this.t * 46 + e.t);
      c.rotation.z = j * 0.13; c.rotation.x = -0.25; c.position.x = j * 0.05; c.position.y += k * 0.3; c.scale.set(1 + k * 0.25, 1 - k * 0.22, 1 + k * 0.1);
      if (e.state === 'suck') c.rotation.y += e.pull * 14;
      u.mat.userData.uFlash.value = k * 0.08;
    }
    const hide = e.hide > 0;
    u.hide = lerp(u.hide || 0, hide ? 1 : 0, Math.min(1, dt * 9));
    if (e.kind === 'mudman') c.scale.set(c.scale.x * (1 + u.hide * 0.35), c.scale.y * (1 - u.hide * 0.88), c.scale.z * (1 + u.hide * 0.3));
    if (e.kind === 'yurei') { u.mat.transparent = u.hide > 0.03; u.mat.opacity = 1 - u.hide * 0.76; u.mat.depthWrite = u.hide < 0.5; }
    if (e.kind === 'firemonster' || e.kind === 'spitter' && e.tele > 0) this.light(e.x, e.y + 0.8, 0xff6a18, 2.8, 0.9 + Math.sin(this.t * 17 + e.t) * 0.25);
    if (e.kind === 'firemonster' && Math.random() < dt * 14) this.spark(e.x, e.y + 1.2, 0xff7a20, { n: 1, v: 0.6, up: 1.8, g: -1, life: 0.5, z: 0.3 });
    if (e.mad > 1 && Math.random() < dt * 8) this.spark(e.x, e.y + 1.3, 0xff3040, { n: 1, v: 0.6, up: 1.5, g: 0, life: 0.4 });
  }
  boss(b, g, dt) {
    const k = b.kind, o = this.get(b.id, () => { const h = new THREE.Group(); h.userData = { m: [] }; const add = (n) => { const c = creature(n); h.add(c); h.userData.m.push(c); return c; }; add(k); if (k === 'dragon') for (let i = 0; i < 6; i++) add('dragonseg'); if (k === 'twohead') { add('planthead'); add('planthead'); for (let i = 0; i < 16; i++) add('vine'); } return h; });
    const u = o.userData, c = u.m[0], P = c.userData.parts, t = this.t, z = 2;
    const rage = b.tele > 0 ? 1 - b.tele / BOSS_WINDUP : 0;
    const fl = b.flash > 0 ? 0.8 * (b.flash / 0.35) : b.dying ? Math.max(0, Math.sin(t * 40)) * 0.6 : rage * Math.max(0, Math.sin(t * 36)) * 0.35;
    for (const m of u.m) m.userData.mat.userData.uFlash.value = fl;
    let s = b.dying ? Math.max(0.1, 1 - Math.max(0, b.dying - 1.6) * 1.1) : 1;
    if (b.away) s *= 0.001 + Math.abs(b.away / 0.9 - 0.5) * 1.2;
    const jx = b.dying ? (Math.random() - 0.5) * 0.25 : 0;
    this.put(c, b.x + jx, b.y, z, s);
    const p = g.nearest(b.x, b.y), look = p ? Math.sign(p.x - b.x) || 1 : 1;
    this.face(c, u, k === 'dragon' ? b.dir : look, dt, k === 'dragon' ? 1.25 : 0.5, 4);
    c.rotation.z = 0; for (const q of Object.values(P)) q.rotation.set(0, 0, 0);
    const sw = Math.sin(t * 3);
    if (P.head) { P.head.rotation.z = Math.sin(t * 1.7) * 0.07; P.head.rotation.x = -rage * 0.3; }
    if (P.wingL) { const f = Math.sin(t * 13) * 0.6; P.wingL.rotation.z = -f; P.wingR.rotation.z = f; }
    if (P.armL) { P.armL.rotation.x = sw * 0.25 - rage * 1.9; P.armR.rotation.x = -sw * 0.25 - rage * 1.9; }
    if (P.rotor) P.rotor.rotation.y = t * 26;
    if (k === 'turkey' || k === 'flybot' || k === 'alienbot') c.rotation.z = Math.sin(t * 1.4) * 0.09;
    if (k === 'alienbot') P.body.rotation.y = t * 1.6;
    if (k === 'genie') c.position.y += Math.sin(t * 2.2) * 0.12;
    if (k === 'bigoctopus') { this.limbs(c.userData, t * 5, 0); P.body.scale.set(1 + sw * 0.03, 1 - sw * 0.04, 1); }
    if (b.arc) { const q = b.arc.t; c.scale.y *= 1 + Math.sin(q * 3.14) * 0.12; if (P.legL) { P.legL.rotation.x = -0.6; P.legR.rotation.x = 0.4; } }
    else if ('move' in b && b.move < 0.35 && ['bigsnowman', 'daruma', 'scientist'].includes(k)) c.scale.y *= 0.84 + b.move * 0.4;
    if (k === 'scientist') { P.legL.rotation.x += Math.sin(t * 5) * 0.12; P.legR.rotation.x -= Math.sin(t * 5) * 0.12; }
    if (k === 'daruma') for (let i = 0; i < 4; i++) { const q = P['d' + i]; q.visible = i < b.stack; q.position.x = Math.sin(b.t * 3 + i) * 0.1 * i; q.rotation.z = Math.sin(b.t * 3 + i) * 0.07 * (i + 1); }
    if (k === 'dragon') {
      P.jaw.rotation.x = 0.15 + rage * 0.6 + Math.abs(Math.sin(t * 4)) * 0.12; u.pitch = 0;
      for (let i = 0; i < 6; i++) { const q = b.trail[Math.min(b.trail.length - 1, 12 + i * 13)], m = u.m[i + 1]; if (q) { this.put(m, q.x, q.y, z - 0.35 - i * 0.03, s * (1 - i * 0.09)); m.rotation.y = c.rotation.y; } }
      this.light(b.x + b.dir * 1.1, b.y + 0.8, 0xff6a18, 4, 0.9 + rage);
    }
    if (k === 'twohead') b.heads.forEach((h, i) => {
      const m = u.m[1 + i]; this.put(m, h.x + jx, h.y, z + 0.3, s); m.rotation.y = clamp((p ? p.x - h.x : 0) * 0.2, -0.9, 0.9); m.rotation.z = Math.sin(t * 2 + i * 2) * 0.15; m.userData.parts.jaw.rotation.x = 0.2 + Math.abs(Math.sin(t * 4 + i)) * 0.4 + rage * 0.3;
      for (let j = 0; j < 8; j++) { const q = (j + 0.5) / 8, bx = (1 - q) ** 2 * 0 + 2 * q * (1 - q) * (h.x * 0.25) + q * q * h.x, by = (1 - q) ** 2 * 1.2 + 2 * q * (1 - q) * (h.y + 2.2) + q * q * h.y; const v = u.m[3 + i * 8 + j]; this.put(v, bx, by, z - 0.3, s * (1.25 - q * 0.4)); v.rotation.z = j; }
    });
    const heat = { turkey: 0xff9040, genie: 0xb060ff, flybot: 0xff5a2a, bigoctopus: 0xff6040, bigsnowman: 0x60c8ff, twohead: 0xff50b0, daruma: 0xff4040, alienbot: 0x40ffd0, scientist: 0x60f0ff }[k];
    if (heat) this.light(b.x, b.y + 1.4, heat, 4.2, 0.45 + rage * 1.8 + (b.flash > 0 ? 1 : 0));
    if (k === 'flybot' && Math.random() < dt * 30) for (const q of [-0.5, 0.5]) this.spark(b.x + q, b.y, 0xffa030, { n: 1, v: 0.6, up: -3, g: 0, life: 0.35, z: 2 });
  }
  vampire(v, dt) {
    const c = this.get(v.id, () => creature('vampire')), u = c.userData, P = u.parts;
    this.put(c, v.x, v.y, 2.2, 1.12); this.face(c, u, v.dir, dt, 0.6, 5);
    c.rotation.z = -v.dir * 0.12; const f = Math.sin(v.t * 9) * 0.55; P.wingL.rotation.z = -f; P.wingR.rotation.z = f; P.head.rotation.z = Math.sin(v.t * 2) * 0.1;
    this.light(v.x, v.y + 1, 0xff1030, 4.6, 1.1 + Math.sin(v.t * 8) * 0.3);
    if (Math.random() < dt * 26) this.spark(v.x + (Math.random() - 0.5) * 1.6, v.y + Math.random(), 0xa01040, { n: 1, v: 0.5, g: -1, life: 0.8, size: 0.4 });
  }
  ball(b, dt) {
    const col = KINDC[b.kinds[0]] || 0x80e0ff;
    const o = this.get(b.id, () => { const h = new THREE.Group(), i = new THREE.Group(), s = new THREE.Mesh(this.ballGeo, this.skin(col, 0.16)); s.renderOrder = 5; h.add(i, s); h.userData = { i, s, n: 0 }; return h; });
    const u = o.userData;
    while (u.n < Math.min(3, b.kinds.length)) { const c = creature(b.kinds[u.n]); c.scale.setScalar(0.62); c.position.y = -0.42; const g = new THREE.Group(); g.add(c); g.rotation.z = u.n * 2.1; if (u.n) c.position.y = -0.8; u.i.add(g); u.n++; }
    this.put(o, b.x, b.y + b.r, 0.5);
    const sq = b.on >= 0 ? 0.94 : 1.03;
    u.i.scale.setScalar(b.r / 0.62 * 0.85); u.i.rotation.z = b.spin; u.s.scale.set(b.r / sq, b.r * sq, b.r); u.s.material.uniforms.t.value = this.t * 4;
    this.light(b.x, b.y + b.r, col, 3.8, 1.35);
    if (Math.random() < dt * 40) this.spark(b.x - Math.sign(b.vx) * b.r * 0.8, b.y + Math.random() * b.r * 1.6, col, { n: 1, v: 0.9, g: 1, life: 0.45, z: 0.8 });
  }
  shot(s, dt) {
    const o = this.get(s.id, () => thing(s.type)), col = SHOTC[s.type] || 0xffffff;
    this.put(o, s.x, s.y, s.through ? 2.3 : 0.4, (s.r / 0.28) * (s.by ? Math.max(0.15, 1 - s.pull * 0.8) : 1)); // shrinking into the nozzle
    if (s.type === 'laser' || s.type === 'fire' || s.type === 'missile' || s.type === 'water') { o.rotation.set(0, 0, 0); o.lookAt(o.position.x + s.vx, o.position.y + s.vy, o.position.z + 0.001); }
    else if (s.type === 'flame') { const k = Math.min(1, s.t * 6, s.life * 4); o.scale.multiplyScalar(k * (1 + Math.sin(this.t * 24 + s.id) * 0.1)); o.scale.y *= 1 + Math.sin(this.t * 31 + s.id) * 0.18; }
    else { o.rotation.z -= Math.sign(s.vx || 1) * dt * 9; o.rotation.y = s.type === 'mini' || s.type === 'pumpkin' ? 0.4 : this.t * 3; }
    const hot = ['fire', 'flame', 'laser', 'plasma', 'magic', 'missile', 'pumpkin'].includes(s.type);
    this.light(s.x, s.y, col, hot ? 3 : 1.6, hot ? 1.1 : 0.4);
    if (hot && Math.random() < dt * 26) this.spark(s.x, s.y, col, { n: 1, v: 0.7, up: s.still ? 2 : 0, g: s.still ? -1 : 1, life: 0.4, size: 0.3, z: s.through ? 2.3 : 0.6 });
  }
  item(i, dt) {
    const o = this.get(i.id, () => thing(i.kind));
    o.visible = i.life > 2.5 || Math.floor(this.t * 12) % 2 === 0;
    this.put(o, i.x, i.y + 0.36 + (i.still || i.on >= 0 ? Math.sin(i.t * 3) * 0.06 : 0), 0.4, i.kind === 'life' ? 1.35 : 1); o.rotation.y = i.t * 2.4;
    if (i.kind in { range: 1, power: 1, speed: 1, life: 1 }) { o.rotation.y = Math.sin(i.t * 2) * 0.6; this.light(i.x, i.y + 0.4, 0xffe080, 1.8, 0.45); }
    if (Math.random() < dt * 0.9) this.spark(i.x + (Math.random() - 0.5) * 0.5, i.y + 0.3 + Math.random() * 0.4, 0xffffff, { n: 1, v: 0, g: 0, life: 0.35, size: 0.45 });
  }
  bubble(b) {
    const o = this.get(b.id, () => { const h = new THREE.Group(), s = new THREE.Mesh(this.ballGeo, this.skin(0x9adfff, 0.1)); s.renderOrder = 7; const l = new THREE.Sprite(this.letters[b.letter]); l.scale.setScalar(0.92); l.renderOrder = 8; h.add(l, s); h.userData = { s }; return h; });
    const k = Math.min(1, b.t * 4) * (b.life < 3 ? 0.94 + Math.sin(this.t * 20) * 0.06 : 1);
    this.put(o, b.x, b.y, 1.6, k); const w = Math.sin(this.t * 4 + b.id) * 0.05, s = o.userData.s; s.scale.set(0.72 * (1 + w), 0.72 * (1 - w), 0.72); s.material.uniforms.t.value = this.t * 2;
  }
  particles(dt, map) {
    for (let i = 0; i < this.N; i++) {
      if (this.pl[i] <= 0) { this.ps[i] = 0; continue; }
      this.pl[i] -= dt; const j = i * 3;
      this.pv[j + 1] -= this.pg[i] * dt;
      this.pp[j] += this.pv[j] * dt; this.pp[j + 1] += this.pv[j + 1] * dt; this.pp[j + 2] += this.pv[j + 2] * dt;
      if (this.pp[j + 1] < 0.03 && this.pv[j + 1] < 0) { this.pp[j + 1] = 0.03; this.pv[j + 1] *= -0.45; }
      this.ps[i] = this.pz[i] * Math.max(0, this.pl[i] / this.pm[i]);
    }
    const a = this.points.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = a.size.needsUpdate = true;
    const W = this.wx, k = this.weather, vw = (this.R - this.L) * 1.4, vh = (this.Tp - this.Bt) * 1.3;
    if (k === 'none') return;
    const fall = { snow: 0.07, petals: 0.05, confetti: 0.08, dust: 0.004, motes: -0.008, stars: 0 }[k], drift = { snow: 0.02, petals: 0.04, dust: 0.05, motes: 0.004, stars: 0.006, confetti: 0.01 }[k];
    for (let i = 0; i < W.n; i++) {
      const s = W.s[i], y = (((s[1] - this.t * fall * (0.6 + s[3])) % 1) + 1) % 1, x = (((s[0] + this.t * drift * (0.5 + s[3])) % 1) + 1) % 1;
      W.p[i * 3] = (x - 0.5) * vw + Math.sin(this.t * (0.6 + s[2]) + i) * 0.4; W.p[i * 3 + 1] = this.Bt + y * vh; W.p[i * 3 + 2] = -3 - s[2] * 10;
    }
    W.o.geometry.attributes.position.needsUpdate = true;
  }
  // sparks and flashes for what just happened
  react(e) {
    const s = (c, o) => this.spark(e.x, e.y, c, o);
    switch (e.type) {
      case 'land': s(0xb0a890, { n: 5, v: 1.6, life: 0.3, size: 0.25 }); break;
      case 'jump': case 'vault': s(0xb0a890, { n: 4, v: 1.4, life: 0.25, size: 0.25 }); break;
      case 'caught': this.spark(e.x + e.p.face * 0.6, e.y + 0.7, 0x9ff4ff, { n: 14, v: 4, g: 0, life: 0.35 }); this.flash(e.x, e.y + 0.7, 0x9ff4ff, 4, 2); break;
      case 'throw': this.spark(e.x, e.y + 0.6, 0xffffff, { n: 12, v: 5, g: 2, life: 0.3 }); this.flash(e.x, e.y + 0.6, 0xb0f0ff, 4.5, 2); break;
      case 'bounce': s(0xffe090, { n: 16, v: 6, life: 0.4 }); this.flash(e.x, e.y, 0xffd070, 4, 2); this.shake = Math.max(this.shake, 0.12); break;
      case 'thud': s(0xffe090, { n: 6, v: 3, life: 0.3 }); break;
      case 'sweep': case 'bowl': this.spark(e.x, e.y + 0.6, 0xffc040, { n: 18, v: 7, life: 0.5 }); this.spark(e.x, e.y + 0.6, KINDC[e.kind] || 0xffffff, { n: 10, v: 5, size: 0.5 }); this.flash(e.x, e.y + 0.6, 0xffc040, 4); break;
      case 'shatter': for (const c of [0xffe060, 0xff7a30, 0x70e8ff, 0xffffff]) this.spark(e.x, e.y, c, { n: 22 + e.n * 5, v: 9 + e.n, up: 4, life: 1.05, g: 14, size: 0.42 }); this.flash(e.x, e.y, 0xffd070, 8, 3.2, 0.55); this.shake = 0.3; break;
      case 'die': case 'escape': this.spark(e.x, e.y + 0.7, 0xff4050, { n: 30, v: 7 }); this.flash(e.x, e.y + 0.7, 0xff3040, 6, 2.6, 0.5); this.shake = 0.35; break;
      case 'respawn': case 'summon': this.spark(e.x, e.y + 0.5, 0x90d0ff, { n: 18, v: 4, g: 0 }); break;
      case 'gulp': this.spark(e.x, e.y, SHOTC[e.kind] || 0xffffff, { n: 5, v: 2, life: 0.25 }); break;
      case 'puff': this.spark(e.x, e.y, SHOTC[e.kind] || 0xffffff, { n: 8, v: 3, life: 0.35 }); break;
      case 'item': case 'power': case 'life': this.spark(e.x, e.y + 0.4, 0xffe070, { n: 12, v: 4, g: 0, life: 0.4 }); break;
      case 'letter': case 'popped': s(0x9adfff, { n: 24, v: 6, g: 2, life: 0.5 }); this.flash(e.x, e.y, 0x9adfff, 4); break;
      case 'magic': s(0xc070ff, { n: 34, v: 6, g: 0, life: 0.7, z: 2.2 }); this.flash(e.x, e.y, 0xb060ff, 6, 2.4); break;
      case 'stomp': this.spark(e.x, e.y, 0xd0c0a0, { n: 24, v: 6, up: 2, life: 0.5 }); this.shake = 0.35; break;
      case 'bossHit': this.shake = 0.4; break;
      case 'boom': s(0xffb040, { n: 22, v: 8, z: 2.4 }); s(0xffffff, { n: 8, v: 5, z: 2.4, size: 0.7 }); this.flash(e.x, e.y, 0xffa040, 7, 2.6); this.shake = 0.25; break;
      case 'bossDead': for (const c of [0xffe060, 0xff6a30, 0xffffff, 0x70e8ff]) s(c, { n: 60, v: 14, life: 1.4, size: 0.6, z: 2 }); this.flash(e.x, e.y, 0xffffff, 16, 4, 0.9); this.shake = 0.8; break;
    }
  }
}
