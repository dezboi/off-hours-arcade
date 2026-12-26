// Draws the game with three.js: the room, everyone in it, bubbles, light, sparks and the cut scenes.
import * as THREE from '../lib/three.module.min.js';
import { fx, FX } from './kit.js';
import { creature, thing } from './models.js';
import { buildRoom, buildBack } from './cave.js';
import { THEMES, FH, PLAT } from './levels.js';
import { TALL } from './sim.js';

const D = 30, Z = 0.62, BIG = 1.16, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const SHOTC = { rock: 0xd0b890, bottle: 0x50ffa0, fireball: 0xff7a20, laser: 0xff3050, quill: 0xff7040 }, ELC = { fire: 0xff7a20, water: 0x40a0ff, lightning: 0xfff060 };
const APART = 1.1;   // rock between one room and the next when scrolling

export class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0x000000, 33, 48);
    this.cam = new THREE.PerspectiveCamera(40, 1, 1, 200);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x403848, 1.25);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.002; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 3;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.objs = new Map(); this.rooms = new Map(); this.t = 0; this.shake = 0; this.dx = this.dy = 0; this.pr = Math.min(devicePixelRatio || 1, 2); this.flashes = []; this.lights = []; this.insets = { top: 50, bottom: 0, left: 0, right: 0 };
    this.makeParticles(); this.makeSkins();
  }
  makeSkins() {
    // a soap bubble: clear in the middle, rainbow and bright at the edge
    this.skin = (col, base = 0.1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, b: { value: base }, t: { value: 0 }, k: { value: 1 } },
      vertexShader: 'varying vec3 n, v, q; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal; q=position; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform vec3 c; uniform float b,t,k; varying vec3 n, v, q; void main(){ vec3 N=normalize(n); float e=1.-max(0.,dot(N,normalize(v))); float s=pow(max(0.,dot(N,normalize(vec3(-.5,.7,.6)))),28.)+pow(max(0.,dot(N,normalize(vec3(.6,-.6,.6)))),40.)*.4; vec3 h=.6+.4*cos(vec3(0.,2.,4.)+e*6.+q.y*2.5+t); gl_FragColor=vec4((mix(c,h,.35)*(b+pow(e,2.6)*1.25)+s*.9)*k,1.); }' });
    this.ball = new THREE.SphereGeometry(1, 24, 18);
    this.glowMat = (col, a = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, a: { value: a }, t: { value: 0 }, L: { value: 1 }, kind: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform vec3 c; uniform float a,t,L,kind; float h(float x){ return fract(sin(x*91.7)*43758.5); } float n(float x){ float i=floor(x); return mix(h(i),h(i+1.),smoothstep(0.,1.,fract(x))); }
        void main(){ float y=u.y*2.-1., g;
          if(kind<.5){ float w=.55+.3*n(u.x*L*2.-t*30.)+.15*n(u.x*L*6.-t*50.); g=smoothstep(w,w*.1,abs(y))*1.6; }                       // a jet of fire
          else if(kind<1.5){ float z=(n(u.x*L*2.5+floor(t*24.)*7.)-.5)*1.3; g=.09/(abs(y-z)+.03)+.03/(abs(y+z*.6)+.04); }              // lightning
          else { float r=length(u*2.-1.); g=smoothstep(.78,.97,r)*smoothstep(1.,.97,r)*2.2+smoothstep(.4,.97,r)*step(r,.97)*.35; }     // a ring
          gl_FragColor=vec4((c*g+vec3(1.)*max(0.,g-.9)*.7)*a,1.); }` });
    this.quad = new THREE.PlaneGeometry(1, 1); this.letters = {};
    for (const l of 'EXTND') { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.font = '96px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#5a1450'; g.strokeText(l, 64, 68); g.fillStyle = '#ffe44a'; g.fillText(l, 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.letters[l] = new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false, fog: false }); }
  }
  makeParticles() {
    const N = (this.N = 4200), g = new THREE.BufferGeometry(), f = (k) => new Float32Array(N * k);
    Object.assign(this, { pp: f(3), pc: f(3), ps: f(1), pv: f(3), pl: f(1), pm: f(1).fill(1), pg: f(1), pz: f(1), pf: new Uint8Array(N), pi: 0 }); this.rings = []; this.fest = false;
    g.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pc, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.ps, 1));
    this.pmat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 30 } },
      vertexShader: 'attribute float size; attribute vec3 color; varying vec3 c; uniform float k; void main(){ c=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=size*k*30./-p.z; }',
      fragmentShader: 'varying vec3 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(c*(a*a*1.3+smoothstep(.5,.0,d)*.9),1.); }' });
    this.points = new THREE.Points(g, this.pmat); this.points.frustumCulled = false; this.points.renderOrder = 9; this.scene.add(this.points);
  }
  spark(x, y, col, { n = 10, v = 5, size = 0.32, life = 0.6, g = 9, up = 0, z = 1.3 } = {}) {
    const c = new THREE.Color(col);
    for (let k = 0; k < n; k++) { const i = (this.pi = (this.pi + 1) % this.N), a = Math.random() * 6.283, s = v * (0.3 + Math.random() * 0.7), h = 0.75 + Math.random() * 0.5; this.pp.set([x, y, z], i * 3); this.pv.set([Math.cos(a) * s, Math.sin(a) * s + up, (Math.random() - 0.4) * s * 0.7], i * 3); this.pc.set([c.r * h, c.g * h, c.b * h], i * 3); this.pm[i] = this.pl[i] = life * (0.5 + Math.random() * 0.7); this.pz[i] = size * (0.5 + Math.random() * 0.8); this.pg[i] = g; this.pf[i] = 0; }
  }
  // the hidden button's fireworks: every pop throws glowing sparks that rain down to the ground, bounce and glimmer there
  party(x, y, big, rank = 1) {
    const n = big ? Math.min(260, 130 + rank * 25) : 42, hue = Math.random(), c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const i = (this.pi = (this.pi + 1) % this.N), a = Math.random() * 6.283, s = (big ? 8 : 5) * (0.25 + Math.random() ** 0.6 * 0.75);
      this.pp.set([x, y, 0.9 + Math.random() * 0.5], i * 3); this.pv.set([Math.cos(a) * s, Math.sin(a) * s + (big ? 3.5 : 2), (Math.random() - 0.5) * 1.2], i * 3);
      if (k % 5 === 0) c.set(0xfff4d0); else if (big) c.setHSL(Math.random(), 1, 0.6); else c.setHSL((hue + Math.random() * 0.18) % 1, 1, 0.62);
      this.pc.set([c.r * 1.3, c.g * 1.3, c.b * 1.3], i * 3); this.pm[i] = this.pl[i] = 2.2 + Math.max(0, y) * 0.07 + Math.random() * 1.8; this.pz[i] = (big ? 0.34 : 0.25) * (0.5 + Math.random() * 0.8); this.pg[i] = 7 + Math.random() * 5; this.pf[i] = 1;
    }
    const glow = c.setHSL(hue, 1, 0.62).getHex(), other = c.setHSL((hue + 0.4) % 1, 1, 0.62).getHex();
    this.flash(x, y, glow, big ? 8 : 4.5, big ? 2.6 : 1.5, big ? 0.7 : 0.4); this.rings.push({ id: 'ring' + this.pi + '-' + this.t, x, y, t: 0, r: big ? 4 : 1.9, len: big ? 0.6 : 0.4, col: glow }); if (this.rings.length > 14) this.rings.shift();
    // and the ground lights up as they land
    if (big) this.flashes.push({ x, y: 0.3, col: other, reach: 6.5, power: 1.7, life: 1.5, t: 1.5, wait: Math.sqrt(Math.max(0.1, y) / 5) + 0.45 });
  }
  flash(x, y, col, reach = 5, power = 2, life = 0.35) { this.flashes.push({ x, y, col, reach, power, life, t: life }); }
  light(x, y, col, reach, power, z = 1.1) { this.lights.push({ x, y, z, col, reach, power }); }

  // ---------------------------------------------------------------- framing
  resize(w, h, map) {
    this.w = w; this.h = h; this.fit = map; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); if (!map) return;
    const I = this.insets, aw = w - I.left - I.right, ah = h - I.top - I.bottom, s = (this.s = Math.min(aw / (map.W + 0.9), ah / (map.H + 0.9)));
    this.L = -(I.left + aw / 2) / s; this.R = this.L + w / s; const spare = ah - s * (map.H + 0.9);
    this.Bt = -0.5 - (I.bottom + spare / 2) / s; this.Tp = this.Bt + h / s; this.home = { x: 0, y: map.H * 0.6 }; this.pmat.uniforms.k.value = s * this.pr;
    this.sun.position.set(-6, map.H + 9, 17); this.sun.target.position.set(0, map.H / 2, 0);
    const c = this.sun.shadow.camera; c.left = -map.half - 2; c.right = map.half + 2; c.top = map.H * 0.7 + 2; c.bottom = -map.H * 0.7 - 2; c.near = 1; c.far = 50; c.updateProjectionMatrix();
  }
  toScreen(x, y) { return [(x - this.L) * this.s, (this.Tp - y) * this.s]; }
  // The playfield stays put on screen while the camera swings with Morgan, so the depth of everything shows.
  aim(dt, g) {
    const m = g.w.map, p = g.p; this.dx = lerp(this.dx, clamp(p.x / m.half, -1, 1) * 7, Math.min(1, dt * 2.6)); this.dy = lerp(this.dy, (clamp(p.y / m.H, 0, 1) - 0.4) * 5, Math.min(1, dt * 2));
    const c = this.cam, sh = this.shake, ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh, k = 1 / D;
    c.position.set(this.home.x + this.dx, this.home.y + this.dy, D); c.quaternion.identity();
    c.projectionMatrix.makePerspective((this.L + ox - c.position.x) * k, (this.R + ox - c.position.x) * k, (this.Tp + oy - c.position.y) * k, (this.Bt + oy - c.position.y) * k, 1, 200);
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld(); this.shake = Math.max(0, this.shake - dt * 1.6);
  }
  // put something in front of the ledges without it seeming to move or grow
  put(o, x, y, z = Z, s = 1) { const c = this.cam.position, k = (D - z) / D; o.position.set(c.x + (x - c.x) * k, c.y + (y - c.y) * k, z); o.scale.setScalar(s * k); }

  setRooms(g) {
    const want = [g.w.map, g.prev].filter(Boolean);
    for (const [m, o] of this.rooms) if (!want.includes(m)) { this.scene.remove(o); o.userData.free(); this.rooms.delete(m); }
    for (const m of want) if (!this.rooms.has(m)) { const o = buildRoom(m); this.scene.add(o); this.rooms.set(m, o); }
    const m = g.w.map;
    if (this.fit !== m) this.resize(this.w, this.h, m);
    if (this.theme !== m.theme || this.backLand !== m.land) {
      this.theme = m.theme; this.backLand = m.land; const T = THEMES[m.theme]; if (this.back) { this.scene.remove(this.back); this.back.userData.free(); }
      this.back = buildBack(m.theme, m.W, m.H); this.scene.add(this.back); this.scene.background = new THREE.Color(T.deep); this.scene.fog.color.set(T.deep);
      this.hemi.color.set(T.amb); fx.uRim.value.set(T.glow).multiplyScalar(0.45);
    }
    // the old room slides up and away as the next one follows it from below
    let up = 0; if (g.state === 'scroll') { const k = Math.min(1, g.st / 1.5); up = k * k * (3 - 2 * k); }
    const now = this.rooms.get(m), gap = m.H + APART; now.position.y = g.state === 'scroll' ? (up - 1) * gap : 0; now.userData.over.visible = g.state !== 'scroll'; now.userData.under.visible = true;
    if (g.prev) { const o = this.rooms.get(g.prev); if (o !== now) { o.position.y = up * gap; o.userData.under.visible = false; } }
    this.back.position.y = g.state === 'scroll' ? Math.sin(up * Math.PI) * 1.5 : 0;
  }

  // ---------------------------------------------------------------- each frame
  get(id, make) { let o = this.objs.get(id); if (!o) { o = make(); this.objs.set(id, o); this.scene.add(o); } o.userData.seen = this.frame; return o; }
  wipe() { for (const o of this.objs.values()) this.scene.remove(o); this.objs.clear(); }
  draw(g, dt) {
    this.t += dt; this.frame = (this.frame || 0) + 1; this.setRooms(g); this.aim(dt, g); this.lights = []; const w = g.w, hidden = g.state === 'scroll', drop = g.state === 'intro' ? (1 - Math.min(1, g.st / 1.1)) ** 2 : 0;
    this.morgan(g, dt);
    if (!hidden) {
      for (const e of w.enemies) this.enemy(e, g, dt, drop * (w.map.H + 2 - e.y));
      if (w.boss) this.harrumph(w.boss, g, dt, drop * 14);
      for (const b of w.bubbles) this.bubble(b);
      for (const s of w.shots) this.shot(s, dt);
      for (const o of w.foods) this.food(o, dt);
      this.attacks(w, dt); this.shocks(dt); if (w.chaser) this.chaser(w.chaser, dt); if (w.door) this.door(w.door, dt); if (w.waffle) this.waffle(w.waffle, dt);
    }
    for (const [id, o] of this.objs) if (o.userData.seen !== this.frame) { this.scene.remove(o); o.traverse((m) => { if (m.material && (m.material.isShaderMaterial || m.material === o.userData.mat || m.material === o.userData.c?.userData.mat)) m.material.dispose(); }); this.objs.delete(id); }
    this.particles(dt); this.glow(dt, this.cam.position); this.r.render(this.scene, this.cam);
  }
  glow(dt, c) {
    for (const f of this.flashes) { if (f.wait > 0) { f.wait -= dt; continue; } f.t -= dt; if (f.t > 0) this.light(f.x, f.y, f.col, f.reach, (f.power * f.t) / f.life, 1.4); }
    this.flashes = this.flashes.filter((f) => f.t > 0); this.lights.sort((a, b) => b.power * b.reach - a.power * a.reach);
    for (let i = 0; i < FX; i++) { const l = this.lights[i], P = fx.uFx.value[i], C = fx.uFxC.value[i]; if (l) { P.set(l.x, l.y, l.z, 1).applyMatrix4(this.cam.matrixWorldInverse); P.w = l.reach; C.set(l.col).multiplyScalar(l.power); } else { P.set(0, -999, 0, 0.001); C.setRGB(0, 0, 0); } }
  }
  particles(dt) {
    for (let i = 0; i < this.N; i++) { if (this.pl[i] <= 0) { this.ps[i] = 0; continue; } this.pl[i] -= dt; const j = i * 3; this.pv[j + 1] -= this.pg[i] * dt; for (let q = 0; q < 3; q++) this.pp[j + q] += this.pv[j + q] * dt; const left = Math.max(0, this.pl[i] / this.pm[i]);
      if (!this.pf[i]) { this.ps[i] = this.pz[i] * left; continue; }
      const m = this.fit; if (m) { if (Math.abs(this.pp[j]) > m.half - 0.1) { this.pp[j] = Math.sign(this.pp[j]) * (m.half - 0.1); this.pv[j] *= -0.6; } if (this.pp[j + 1] < 0.1 && this.pp[j + 1] > -0.4 && this.pv[j + 1] < 0 && m.floors[0].segs.some((s) => this.pp[j] > s[0] && this.pp[j] < s[1])) { this.pp[j + 1] = 0.1; this.pv[j + 1] *= -0.45; this.pv[j] *= 0.75; } }
      this.ps[i] = this.pz[i] * Math.min(1, left * 2.2) * (0.7 + 0.45 * Math.sin(this.t * 22 + i * 1.7)); }
    for (const k of ['position', 'color', 'size']) this.points.geometry.attributes[k].needsUpdate = true;
  }
  // turning to face left or right shows a model's sides, and the swing of the camera adds a little more
  face(o, u, dir, dt, yaw = 0.9, rate = 11) { u.yaw = lerp(u.yaw ?? dir * yaw, dir * yaw, Math.min(1, dt * rate)); o.rotation.y = u.yaw + ((this.cam.position.x - this.home.x) / 7) * 0.2; }
  walk(P, ph, amt) { const s = Math.sin(ph) * amt; if (P.legL) { P.legL.rotation.x = s; P.legR.rotation.x = -s; } if (P.armL) { P.armL.rotation.x = -s * 0.8; P.armR.rotation.x = s * 0.8; } }
  through(map, x, y) { for (let f = 1; f < map.n; f++) if (y < f * FH - 0.02 && y + TALL * 1.3 > f * FH - PLAT && map.floors[f].segs.some((s) => x + 0.5 > s[0] && x - 0.5 < s[1])) return true; return false; }
  holder(kind) { const h = new THREE.Group(), c = creature(kind); h.add(c); h.userData = { c, parts: c.userData.parts, mat: c.userData.mat, t0: Math.random() * 6 }; return h; }

  morgan(g, dt) {
    const p = g.p; if (['continue', 'over', 'won'].includes(g.state)) return;
    const o = this.get('morgan', () => { const h = this.holder('morgan'), s = new THREE.Mesh(this.ball, this.skin(0x9adfff, 0.14)); s.position.y = 0.55; s.renderOrder = 7; h.add(s); h.userData.s = s; return h; }), u = o.userData, c = u.c, P = u.parts;
    u.z = lerp(u.z ?? Z, p.dead || this.through(g.w.map, p.x, p.y) ? 1.7 : Z, Math.min(1, dt * 20)); this.put(o, p.x, p.y, u.z, BIG);
    c.visible = !(p.inv > 0 && !p.dead && g.state === 'play' && !p.shield && Math.floor(this.t * 18) % 3 === 0);
    this.face(c, u, p.face, dt); const run = Math.abs(p.vx), air = p.on < 0 && !p.ride && !p.dead; u.ph = (u.ph || 0) + run * dt * 3.2;
    u.lean = lerp(u.lean || 0, clamp(-p.vx * 0.05, -0.26, 0.26), Math.min(1, dt * 9)); c.rotation.z = u.lean; c.rotation.x = clamp(p.vy * 0.014, -0.18, 0.2);
    this.walk(P, u.ph, air ? 0.2 : Math.min(1, run / 4) * 0.95); if (air) { P.legL.rotation.x = -0.7; P.legR.rotation.x = 0.5; }
    const flap = air ? Math.sin(this.t * 30) * 0.6 : Math.sin(this.t * 3) * 0.12; P.wingL.rotation.z = -flap; P.wingR.rotation.z = flap; P.tail.rotation.y = Math.sin(this.t * 4 + u.ph) * 0.3; P.head.rotation.y = Math.sin(this.t * 0.9) * 0.08;
    const bob = air ? 0 : Math.abs(Math.sin(u.ph)) * 0.06 * Math.min(1, run / 3), puff = p.puff > 0 ? Math.min(1, p.puff * 6) : 0; for (const k of ['body', 'head', 'armL', 'armR']) P[k].position.y = P[k].userData.home.y + bob;
    P.head.scale.set(1 + puff * 0.1, 1 + puff * 0.06, 1 + puff * 0.12); P.head.rotation.x = -puff * 0.2; c.position.set(0, 0, 0);
    if (p.dead) { c.rotation.z = (1.7 - p.dead) * 8; c.position.y = 0.4; } u.squash = Math.max(0, (u.squash || 0) - dt * 5); c.scale.set(1 + u.squash * 0.16, 1 - u.squash * 0.18, 1 + u.squash * 0.16);
    u.mat.userData.uFlash.value = p.shield ? 0.12 + Math.sin(this.t * 12) * 0.1 : 0; if (p.shield) this.light(p.x, p.y + 0.5, 0xffee60, 3, 1 + Math.sin(this.t * 10) * 0.3);
    u.s.visible = g.state === 'scroll' || p.shield > 0; u.s.scale.setScalar(0.82 + Math.sin(this.t * 5) * 0.02); u.s.material.uniforms.t.value = this.t * 2; if (u.s.visible && g.state === 'scroll') this.light(p.x, p.y + 0.6, 0x80d0ff, 3.4, 0.9);
    if (g.superMode) { this.light(p.x, p.y + 0.5, 0xffa030, 2.4, p.fireCd ? 0.15 : 0.55 + Math.sin(this.t * 6) * 0.15); if (!p.fireCd && Math.random() < dt * 14) this.spark(p.x + (Math.random() - 0.5) * 0.7, p.y + Math.random(), 0xffb040, { n: 1, v: 0.3, up: 1.2, g: -1, life: 0.6, size: 0.22, z: 0.9 }); }
    this.last = o;
  }
  enemy(e, g, dt, lift = 0) {
    const o = this.get(e.id, () => this.holder(e.kind)), u = o.userData, c = u.c, P = u.parts, held = e.state === 'caught', gone = e.state === 'dying', cross = (e.angry || e.mad) && !held && !gone, fly = e.kind === 'bat' || e.kind === 'wisp';
    u.z = lerp(u.z ?? Z, gone ? 1.8 : held ? 1.0 : !fly && this.through(g.w.map, e.x, e.y) ? 1.5 : Z, Math.min(1, dt * 14)); this.put(o, e.x, e.y + lift, u.z, (held ? 0.8 : 1) * BIG);
    this.face(c, u, e.dir, dt, 0.8, 9); const moving = Math.abs(e.vx) > 0.1 && !held; u.ph = (u.ph || e.t) + (moving ? Math.abs(e.vx) * 3.4 : 1.5) * dt * (g.w.freeze ? 0 : 1);
    this.walk(P, held ? this.t * 14 + e.id : u.ph, held ? 0.7 : moving ? 0.8 : 0.08); c.rotation.x = 0; c.scale.set(1, 1, 1);
    c.rotation.z = held ? Math.sin(this.t * 5 + e.id) * 0.22 : moving ? -e.dir * 0.07 + Math.sin(u.ph) * 0.05 : 0; c.position.set(0, fly ? Math.sin(this.t * 4 + e.t) * 0.06 : moving && e.on >= 0 ? Math.abs(Math.sin(u.ph)) * 0.07 : 0, 0);
    if (P.wingL) { const f = Math.sin(this.t * (cross ? 26 : 17) + e.id) * 0.65; P.wingL.rotation.z = -f; P.wingR.rotation.z = f; } if (P.tail) P.tail.rotation.y = Math.sin(this.t * 6 + e.id) * 0.4;
    if (gone) { c.rotation.z = e.t * 13; c.position.y = 0.3; }
    if (e.tele > 0) { const k = 1 - e.tele / 0.55; c.scale.set(1 + k * 0.14, 1 - k * 0.14, 1 + k * 0.14); if (P.armR) P.armR.rotation.x = -2 * k; }
    u.red = lerp(u.red || 0, cross ? 1 : 0, Math.min(1, dt * 6)); u.mat.color.setRGB(1 + u.red * 0.9, 1 - u.red * 0.66, 1 - u.red * 0.66);
    u.mat.userData.uFlash.value = e.tele > 0 ? Math.max(0, Math.sin(this.t * 40)) * 0.3 : g.w.freeze ? 0.12 : cross ? 0.05 + Math.sin(this.t * 9 + e.id) * 0.04 : 0;
    if (cross) { this.light(e.x, e.y + 0.5, 0xff2030, 2, 0.55); if (Math.random() < dt * 7) this.spark(e.x, e.y + 1.1, 0xff3040, { n: 1, v: 0.6, up: 1.5, g: 0, life: 0.4, size: 0.24 }); }
    else if (e.kind === 'newt' || e.kind === 'wisp') this.light(e.x, e.y + 0.5, e.kind === 'newt' ? 0xff7a20 : 0x60ffe0, 1.9, 0.45);
  }
  bubble(b) {
    const col = b.element ? ELC[b.element] : b.foe ? 0x7affc8 : 0x8ad8ff;
    const o = this.get(b.id, () => { const h = new THREE.Group(), s = new THREE.Mesh(this.ball, this.skin(col, b.element ? 0.3 : 0.1)); s.renderOrder = 7; h.add(s); h.userData = { s }; if (b.letter) { const l = new THREE.Sprite(this.letters[b.letter]); l.scale.setScalar(0.82); l.renderOrder = 8; h.add(l); } return h; }), u = o.userData, s = u.s;
    if (b.cargo && !u.in) { u.in = thing(b.cargo); u.in.scale.setScalar(0.8); o.add(u.in); } if (u.in) u.in.rotation.set(this.t * 2, this.t * 3, 0);
    const grow = b.solid ? 1 : clamp(Math.abs(b.x - b.x0) / b.range, 0.35, 1), late = b.life < 2.2 && b.solid; if (b.foe && !u.foe) { u.foe = 1; s.material.uniforms.c.value.set(col); }
    this.put(o, b.x, b.y, b.foe ? 1.05 : 1.15, b.pop ? 1 + (0.06 - b.pop) * 7 : 1);
    const w = Math.sin(this.t * 4 + b.id) * 0.04 + (late ? Math.sin(this.t * 30) * 0.05 : 0), R = 0.62 * grow; s.scale.set(R * (1 + w) * (b.solid ? 1 : 1.2), R * (1 - w), R); s.material.uniforms.t.value = this.t * 2 + b.id; s.material.uniforms.k.value = b.solid ? 1 : 1.7;
    if (late && b.foe) s.material.uniforms.c.value.set(Math.sin(this.t * 24) > 0 ? 0xff4050 : col);
    if (!b.solid) this.light(b.x, b.y, 0x70d8ff, 3.2, 1.35); else if (b.element) this.light(b.x, b.y, col, 2.6, 0.7 + Math.sin(this.t * 14 + b.id) * 0.2); else if (b.foe) this.light(b.x, b.y, late ? 0xff4050 : col, 2, 0.45);
    if (b.element === 'fire' && Math.random() < 0.25) this.spark(b.x, b.y - 0.15, 0xff8a20, { n: 1, v: 0.5, up: 1.4, g: -1, life: 0.4, size: 0.36, z: 1.2 }); if (b.element === 'lightning' && Math.random() < 0.3) this.spark(b.x, b.y, 0xfff080, { n: 1, v: 2.4, g: 0, life: 0.16, size: 0.3, z: 1.2 }); if (b.element === 'water' && Math.random() < 0.2) this.spark(b.x, b.y + 0.2, 0x60b8ff, { n: 1, v: 0.7, g: 6, life: 0.35, size: 0.3, z: 1.2 });
  }
  shot(s, dt) {
    const o = this.get(s.id, () => thing(s.kind)), col = SHOTC[s.kind]; this.put(o, s.x, s.y, 0.95, 1.1);
    if (s.kind === 'rock') o.rotation.z -= s.vx * dt * 4; else if (s.kind === 'bottle') o.rotation.z -= Math.sign(s.vx) * dt * 11; else { o.rotation.set(0, 0, 0); o.lookAt(o.position.x + s.vx, o.position.y + s.vy, o.position.z + 0.001); }
    const hot = s.kind === 'fireball' || s.kind === 'laser' || s.kind === 'quill'; this.light(s.x, s.y, col, hot ? 3.2 : 1.8, hot ? 1.3 : 0.5); if (hot && Math.random() < dt * 34) this.spark(s.x, s.y, col, { n: 1, v: 0.7, g: 1, life: 0.35, size: 0.28, z: 1 });
  }
  food(f, dt) {
    const o = this.get(f.id, () => thing(f.item || f.kind)); o.visible = f.life > 2.5 || Math.floor(this.t * 12) % 2 === 0; this.put(o, f.x, f.y + 0.4 + (f.on >= 0 ? Math.sin(f.t * 3.4) * 0.05 : 0), 0.85, f.item ? 1.05 : 1.1); o.rotation.y = f.item ? Math.sin(f.t * 2.4) * 0.7 : f.t * 1.8;
    if (f.item) { this.light(f.x, f.y + 0.4, 0xffe080, 2, 0.6 + Math.sin(this.t * 6) * 0.2); if (Math.random() < dt * 5) this.spark(f.x + (Math.random() - 0.5) * 0.7, f.y + Math.random() * 0.8, 0xfff0a0, { n: 1, v: 0, g: -0.6, life: 0.5, size: 0.26 }); }
  }
  strip(id, kind, col) { return this.get(id, () => { const m = new THREE.Mesh(this.quad, this.glowMat(col)); m.material.uniforms.kind.value = kind; m.renderOrder = 8; m.frustumCulled = false; return m; }); }
  shocks(dt) { for (const q of this.rings) { q.t += dt; if (q.t > q.len) continue; const k = q.t / q.len, o = this.strip(q.id, 2, q.col); this.put(o, q.x, q.y, 1.7, q.r * 2 * (1 - (1 - k) ** 2) + 0.1); o.material.uniforms.a.value = (1 - k) * 0.8; } this.rings = this.rings.filter((q) => q.t <= q.len); }
  attacks(w, dt) {
    for (const f of w.flames) {
      const n = 1 + Math.round(f.spread * 2), fade = Math.min(1, (3.4 - f.t) * 2); this.light(f.x, f.y + 0.4, 0xff7a20, 3 + f.spread, 1.5 * fade);
      for (let i = 0; i < n; i++) if (Math.random() < dt * 26) this.spark(f.x + (n > 1 ? i / (n - 1) - 0.5 : 0) * f.spread * 2, f.y + 0.1, Math.random() < 0.4 ? 0xffd050 : 0xff6a18, { n: 1, v: 0.5, up: 2.2, g: -2, life: 0.55 * fade, size: 0.75, z: 0.9 });
    }
    for (const s of w.streams) s.trail.forEach((q, i) => {
      if (i % 5) return; const o = this.get(s.id + '-' + i, () => { const m = new THREE.Mesh(this.ball, this.skin(0x3090ff, 0.55)); m.renderOrder = 6; return m; }); this.put(o, q[0], q[1] + 0.34, 0.95, 0.42 * (1 - i / 70)); o.material.uniforms.t.value = this.t * 6 + i;
      if (i % 15 === 0) this.light(q[0], q[1] + 0.4, 0x40a0ff, 2.4, 0.8); if (Math.random() < 0.2) this.spark(q[0], q[1] + 0.4, 0x90d0ff, { n: 1, v: 1.6, up: 1, g: 9, life: 0.35, size: 0.22 });
    });
    for (const b of w.bolts) {
      const sup = b.kind === 'super', k = Math.min(1, b.t / 0.16), end = b.x + (b.to - b.x) * k, L = Math.abs(end - b.x) + 0.01, a = Math.min(1, (b.len - b.t) * 5), o = this.strip(b.id, sup ? 0 : 1, sup ? 0xff7a18 : 0xffee50), U = o.material.uniforms;
      this.put(o, (b.x + end) / 2, b.y, 1.5); o.scale.x *= L; o.scale.y *= sup ? 2 : 1.7; U.t.value = b.t * (b.dir > 0 ? 1 : -1); U.L.value = L; U.a.value = a;
      for (let i = 0; i < 4; i++) this.light(b.x + (end - b.x) * (i + 0.5) / 4, b.y, sup ? 0xff8020 : 0xfff080, 4, 1.7 * a); if (sup) for (let i = 0; i < 4; i++) this.spark(b.x + (end - b.x) * Math.random(), b.y + (Math.random() - 0.5), 0xffa030, { n: 1, v: 1.2, up: 1.5, g: -1, life: 0.5, size: 0.42 });
    }
    for (const v of w.waves) {
      const o = this.strip(v.id, 2, 0xff8a30); this.put(o, v.x, v.y, 1.8, v.r * 2); o.material.uniforms.a.value = 1.1;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + this.t; this.light(v.x + Math.cos(a) * v.r, v.y + Math.sin(a) * v.r, 0xff8a30, 4.5, 1.6); } for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283; this.spark(v.x + Math.cos(a) * v.r, v.y + Math.sin(a) * v.r, 0xffb040, { n: 1, v: 1, up: 0.6, g: 0, life: 0.5, size: 0.42 }); }
    }
  }
  chaser(k, dt) {
    const o = this.get(k.id, () => this.holder('chaser')), u = o.userData; this.put(o, k.x, k.y, 1.6, 1.2 + (k.go > 0 ? 0.1 : 0)); this.face(u.c, u, k.dir, dt, 0.5, 8); u.c.rotation.z = k.go > 0 ? Math.sin(this.t * 40) * 0.12 : Math.sin(this.t * 5) * 0.08;
    this.light(k.x, k.y, 0xff2070, 3.6, 1.1 + Math.sin(this.t * 9) * 0.3); if (Math.random() < dt * 22) this.spark(k.x, k.y, 0xff2070, { n: 1, v: 1, g: -1, life: 0.6, size: 0.36 });
  }
  door(d, dt) { const o = this.get(d.id, () => thing('door')); this.put(o, d.x, d.y, 0.35, 1.0); o.rotation.y = Math.sin(this.t * 0.8) * 0.15; const c = d.kind === 'warp' ? 0x60d0ff : 0xffe080; this.light(d.x, d.y + 0.8, c, 4, 1.1 + Math.sin(this.t * 5) * 0.3); if (Math.random() < dt * 18) this.spark(d.x + (Math.random() - 0.5) * 0.9, d.y + Math.random() * 1.4, c, { n: 1, v: 0.4, up: 0.8, g: -0.5, life: 0.8, size: 0.3 }); }
  waffle(f, dt) { const o = this.get(f.id, () => thing('waffle')); this.put(o, f.x, f.y + 0.45 + Math.sin(this.t * 2) * 0.18, 1, 1.3); o.rotation.set(0.15, this.t * 1.3, 0); this.light(f.x, f.y + 0.4, 0xffc040, 9, 1.7 + Math.sin(this.t * 4) * 0.3); for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283; if (Math.random() < dt * 40) this.spark(f.x + Math.cos(a) * 1.3, f.y + 0.4 + Math.sin(a) * 1.3, 0xffe080, { n: 1, v: 0.2, up: 0.5, g: 0, life: 0.9, size: 0.34 }); } }
  harrumph(b, g, dt, lift) {
    const o = this.get(b.id, () => { const h = this.holder('harrumph'), s = new THREE.Mesh(this.ball, this.skin(0x7affc8, 0.12)); s.position.y = 1.05; s.renderOrder = 7; h.add(s); h.userData.s = s; h.userData.c.position.y = 0; return h; }), u = o.userData, c = u.c, P = u.parts, held = b.state === 'caught', rage = 1 - b.hp / b.max;
    this.put(o, b.x, b.y - 1.1 + lift, 1.7, held ? 0.85 : 1.02); this.face(c, u, b.dir, dt, 0.55, 5); u.s.visible = held; u.s.scale.setScalar(1.9 + Math.sin(this.t * 4) * 0.04);
    const tele = b.state === 'tele' ? 1 - b.tele / 0.8 : 0, roll = b.state === 'roll'; u.roll = roll ? (u.roll || 0) - Math.sign(b.vx) * dt * 14 : 0;
    // spin about the middle when rolling
    c.rotation.z = u.roll + (held ? Math.sin(this.t * 4) * 0.3 : Math.sin(this.t * 2.2) * 0.06); c.rotation.x = 0; const s = Math.sin(c.rotation.z), q = Math.cos(c.rotation.z); c.position.set(s * 1.1, 1.1 - q * 1.1, 0);
    P.armL.rotation.x = Math.sin(this.t * 3) * 0.25 - tele * 1.9; P.armR.rotation.x = -Math.sin(this.t * 3) * 0.25 - tele * 1.9; P.head.rotation.x = -tele * 0.3; P.head.rotation.z = Math.sin(this.t * 1.7) * 0.06; this.legsHang(P, held ? 10 : 3); c.scale.set(1 + tele * 0.1, 1 - tele * 0.08, 1 + tele * 0.1);
    u.mat.userData.uFlash.value = b.hurt > 0 ? b.hurt * 2 : tele * Math.max(0, Math.sin(this.t * 36)) * 0.3; u.mat.color.setRGB(1 + rage * 0.5, 1 - rage * 0.35, 1 - rage * 0.35);
    this.light(b.x, b.y, held ? 0x7affc8 : 0xff5030, 4.5, 0.6 + tele * 1.4 + (roll ? 0.8 : 0)); if (roll && Math.random() < dt * 40) this.spark(b.x, b.y, 0xffa060, { n: 1, v: 3, life: 0.4 });
  }
  legsHang(P, v) { P.legL.rotation.x = Math.sin(this.t * v) * 0.3; P.legR.rotation.x = -Math.sin(this.t * v) * 0.3; }

  // ---------------------------------------------------------------- answers to what happens
  react(e) {
    const { x, y } = e; if (this.fest && (e.type === 'pop' || e.type === 'popfoe')) this.party(x, e.type === 'pop' ? y : y + 0.5, e.type === 'popfoe', e.n);
    switch (e.type) {
      case 'land': if (this.last) this.last.userData.squash = 1; this.spark(x, y + 0.1, 0x908878, { n: 4, v: 1.4, life: 0.3, size: 0.2 }); break;
      case 'pop': this.spark(x, y, e.full ? 0x90ffd8 : 0x90dcff, { n: e.full ? 14 : 8, v: 3.4, life: 0.35, g: 4, size: 0.24 }); this.flash(x, y, 0x90e0ff, 3, 1.2, 0.2); break;
      case 'trap': this.flash(x, y, 0x7affc8, 3.5, 1.6, 0.3); break;
      case 'popfoe': this.spark(x, y + 0.5, 0xffd860, { n: 14, v: 5, life: 0.5 }); this.flash(x, y + 0.5, 0xffd860, 4, 1.8); if (e.n > 2) this.shake = Math.max(this.shake, 0.2); break;
      case 'turned': case 'appear': this.spark(x, y + 0.4, 0xffffff, { n: 9, v: 2, life: 0.35, g: 2, size: 0.24 }); break;
      case 'item': case 'letter': this.spark(x, y + 0.3, 0xffe860, { n: 16, v: 4, life: 0.5, g: 3 }); this.flash(x, y, 0xffe860, 4.5, 1.8, 0.4); break;
      case 'escape': this.spark(x, y, 0xff3040, { n: 18, v: 4, life: 0.5 }); this.flash(x, y, 0xff3040, 4, 2); break;
      case 'element': this.spark(x, y, ELC[e.kind], { n: 22, v: 5, life: 0.5 }); this.flash(x, y, ELC[e.kind], 7, 2.4, 0.5); break;
      case 'smash': this.spark(x, y, 0x60ffa0, { n: 12, v: 3.6, life: 0.4, size: 0.24 }); this.flash(x, y, 0x60ffa0, 2.6, 1.2); break;
      case 'fizz': this.spark(x, y, SHOTC[e.kind] || 0xffffff, { n: 7, v: 2.6, life: 0.3 }); this.flash(x, y, SHOTC[e.kind] || 0xffffff, 3, 1.3, 0.25); break;
      case 'shot': this.flash(x, y, SHOTC[e.kind], 2.6, 1.2, 0.2); break;
      case 'die': this.spark(x, y + 0.5, 0xff9a40, { n: 24, v: 6 }); this.shake = 0.35; break;
      case 'superfire': this.shake = 0.25; break; case 'wave': this.shake = 0.6; this.flash(x, y, 0xffb050, 14, 2.6, 0.7); break;
      case 'waffle': for (let i = 0; i < 5; i++) this.flash(0, FH + 1, 0xffc040, 14, 2, 0.6 + i * 0.3); this.spark(0, FH + 1.4, 0xffe080, { n: 70, v: 8, life: 1.2 }); this.shake = 0.3; break;
      case 'bossHit': this.spark(x, y, 0xffe0a0, { n: 4 + e.n * 3, v: 5 }); if (e.n > 2) { this.shake = 0.3; this.flash(x, y, 0xffffff, 6, 2); } break;
      case 'bossTrap': case 'bossDead': this.shake = 0.7; this.spark(x, y, 0xa0ffe0, { n: 60, v: 9, life: 1.1 }); this.flash(x, y, 0xa0ffe0, 12, 3, 0.9); break; case 'stomp': this.shake = 0.3; break;
    }
  }
}
