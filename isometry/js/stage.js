// Draws everything that moves or can be picked up: monsters, creatures, finds, chests, campfires, the sword's sweep.
import * as THREE from '../lib/three.module.min.js';
import { beastShape, flame, wing } from './beasts.js';
import { FIRE, CHEST, PORTAL, BOUNCE, JUMP } from './spots.js';
import { POWER, TREASURE, NAMES } from './items.js';
import { MONSTER, CREATURE, like } from './game.js';
import { THEMES } from './themes.js';

// The newer worlds as seen in a doorway: sky above and below, the far shape and its colours, the near ground, and something that catches the eye.
const PICTURE = {
  desert: { sky: ['1., .93, .72', '.98, .72, .42'], far: 'max(.22 - abs(floor((q.x + .4) * 6.) / 6.) * .8, sin(q.x * 2.6 + 1.) * .14 - .16)', tone: '.86, .47, .29', near: 'sin(q.x * 3.4 + 2.) * .12 - .42', ground: '.96, .79, .47', more: 'float st = max(abs(q.x + .42) - .055, max(q.y - .02, -.6 - q.y)); float ar = max(abs(q.x + .3) - .13, abs(q.y + .2) - .04); if (min(st, ar) < 0.) c = vec3(.25, .6, .38);' },
  volcano: { sky: ['.98, .55, .34', '.35, .17, .3'], far: '.46 - abs(q.x + .1) * 1.15', tone: '.3, .22, .3', near: 'abs(fract(q.x * 2.3) - .5) * .4 - .56', ground: '.42, .3, .36', more: 'if (q.y < .4 && q.y > -.7 && abs(q.x + .1 + sin(q.y * 9.) * .07) < .05 + (.35 - q.y) * .06) c = mix(vec3(1., .85, .25), vec3(1., .35, .08), .5 + .5 * sin(q.y * 16. + t * 3.)); if (q.y > .4 && length(q - vec2(-.1, .52)) < .12) c = vec3(1., .75, .25);' },
  moon: { sky: ['.12, .12, .34', '.05, .05, .2'], far: 'max(.1 - abs(q.x - .5) * .8, sin(q.x * 3.) * .08 - .14)', tone: '.6, .57, .75', near: 'sin(q.x * 2.4 + 1.) * .08 - .36', ground: '.84, .83, .94', more: 'vec2 s = fract(q * 6.) - .5; if (q.y > .12 && length(s) < .06) c = vec3(1.); float e = length(q - vec2(-.35, .52)); if (e < .24) c = mix(vec3(.25, .6, 1.), vec3(.4, .85, .5), step(.1, sin(q.x * 18.) * sin(q.y * 15.))); vec2 k = (q - vec2(.25, -.68)) * vec2(1., 2.); if (length(k) < .3) c = vec3(.62, .6, .8);' },
  alien: { sky: ['.98, .62, .85', '.42, .3, .78'], far: 'sin(q.x * 5.) * .16 - .14', tone: '.25, .62, .66', near: 'sin(q.x * 3.6 + 2.6) * .09 - .42', ground: '.56, .32, .76', more: 'if (abs(q.x - .3) < .05 && q.y < .1 && q.y > -.7) c = vec3(1., .9, .97); if (length((q - vec2(.3, .08)) * vec2(1., 1.7)) < .33 && q.y > .06) c = vec3(1., .42, .72); if (length(q - vec2(-.45, .55)) < .15) c = vec3(1., .95, .6); if (length(q - vec2(-.12, .72)) < .07) c = vec3(.7, 1., .9);' },
};
const picture = (P) => `vec2 q = p + vec2(sin(p.y * 7. + t * 2.), cos(p.x * 6. + t * 1.7)) * .022; vec3 c = mix(vec3(${P.sky[0]}), vec3(${P.sky[1]}), smoothstep(-.3, 1., q.y)); if (q.y < ${P.far}) c = vec3(${P.tone}); if (q.y < ${P.near}) c = vec3(${P.ground}); ${P.more} c += .08 * sin(length(p) * 14. - t * 3.);`;
// What shows inside a portal: a swirl of stars for a completely new world, or a small rippling picture of the world it goes back to.
function gate(to) {
  const inside = to === 'new' ? `vec2 q = p; float r = length(q), a = atan(q.y, q.x), s = sin(a * 3. + r * 9. - t * 2.6), w = sin(a * 5. - r * 13. - t * 3.4); vec3 c = mix(vec3(.32, .08, .72), vec3(.95, .25, .75), .5 + .5 * s); c = mix(c, vec3(.25, .8, 1.), smoothstep(.2, 1., w) * .7); c = mix(vec3(1., .97, .75), c, smoothstep(0., .42, r)); vec2 g = floor(q * 9. + vec2(t * .3, 0.)); float h = fract(sin(dot(g, vec2(12.9, 78.2))) * 43758.5); c += step(.9, h) * (.5 + .5 * sin(t * 5. + h * 60.)) * .9;`
    : PICTURE[to] ? picture(PICTURE[to]) : `vec2 q = p + vec2(sin(p.y * 7. + t * 2.), cos(p.x * 6. + t * 1.7)) * .022; float n = ${to === 'plain' ? 'sin(q.x * 3. + .6) * .1 - .12' : 'max(.42 - abs(q.x + .28) * 1.5, .16 - abs(q.x - .42) * 1.1)'}, m = ${to === 'plain' ? 'sin(q.x * 4.3 + 2.) * .08 - .42' : 'sin(q.x * 5.) * .06 - .45'}; vec3 c = mix(vec3(.80, .94, 1.), vec3(.38, .72, .93), smoothstep(-.3, 1., q.y)); float sun = length(q - vec2(.38, .62)); c = mix(c, vec3(1., .93, .6), smoothstep(.15, .11, sun)); if (q.y < n) c = ${to === 'plain' ? 'vec3(.42, .76, .27)' : 'mix(vec3(.55, .54, .64), vec3(1.), smoothstep(.0, .06, q.y - n + .28 + sin(q.x * 22.) * .04))'}; if (q.y < m) c = ${to === 'plain' ? 'vec3(.27, .62, .24)' : 'vec3(.93, .96, 1.)'}; ${to === 'plain' ? 'vec2 f = fract(q * 7.) - .5; if (q.y < m && length(f) < .13) c = mod(floor(q.x * 7.), 2.) < .5 ? vec3(1., .85, .25) : vec3(1., .5, .6);' : 'vec2 f = fract(q * 5. + vec2(0., t * .35)) - .5; if (length(f) < .07) c = vec3(1.);'} c += .1 * sin(length(p) * 14. - t * 3.);`;
  return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, side: THREE.DoubleSide, vertexShader: `varying vec2 p; void main() { p = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec2 p; uniform float t; void main() { ${inside} gl_FragColor = vec4(c, 1.); }` });
}
const WINGS = { wasp: 0.32, icebat: 0.24, vulture: 0.26, emberling: 0.22, starmite: 0.24, glider: 0.001 }; // how high up the body the wings sit
const TINT = [0xffffff, 0xffd9a0, 0xe0b0ff, 0xff9a9a], lerp = THREE.MathUtils.lerp;
export class Stage {
  constructor(view, game) {
    this.v = view; this.g = game; this.mat = view.paint(new THREE.MeshLambertMaterial({ vertexColors: true }), 'me'); this.live = new Map(); this.drops = new Map(); this.spots = new Map(); this.bags = new Map(); this.t = 0; this.sees = new THREE.Vector3();
    const glow = document.createElement('canvas'); glow.width = glow.height = 64; const c = glow.getContext('2d'), r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,80,1)'); r.addColorStop(1, 'rgba(255,130,20,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64);
    this.glow = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glow), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }); this.disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.lit = new THREE.MeshBasicMaterial({ vertexColors: true }); this.flames = [flame(0xffe45a, 0xff7a1c, 0.2, 0.75), flame(0xfff6b0, 0xffc93c, 0.12, 0.5)]; this.star = flame(0xffffff, 0xfff0a0, 0.05, 0.2); this.wings = { wasp: wing(0xeaf8ff, 0.2, 0.1), butterfly: wing(0xff8a3c, 0.12, 0.13), butterfly2: wing(0x6ab8ff, 0.12, 0.13), bird: wing(0x3f98e6, 0.13, 0.08), ptarmigan: wing(0xffffff, 0.15, 0.09), icebat: wing(0x5a70d8, 0.27, 0.15), vulture: wing(0x5a3c50, 0.36, 0.16), emberling: wing(0xffd84a, 0.16, 0.1), starmite: wing(0xc8fbff, 0.2, 0.11), firefinch: wing(0xff8a3a, 0.13, 0.08), embermoth: wing(0xff7a2a, 0.14, 0.13), glowmoth: wing(0xa8f4ff, 0.14, 0.13), glider: wing(0x9a8aff, 0.32, 0.16) }; this.gates = Object.fromEntries(['new', ...Object.keys(THEMES)].map((n) => [n, gate(n)])); this.shots = new Map();
    const soft = (hex, opacity) => { const m = this.glow.clone(); m.map = white; m.color.set(hex); m.opacity = opacity; return m; }, w = document.createElement('canvas'); w.width = w.height = 64; const wc = w.getContext('2d'), wr = wc.createRadialGradient(32, 32, 0, 32, 32, 32); wr.addColorStop(0, 'rgba(255,255,255,1)'); wr.addColorStop(1, 'rgba(255,255,255,0)'); wc.fillStyle = wr; wc.fillRect(0, 0, 64, 64); const white = new THREE.CanvasTexture(w);
    this.halo = { new: soft(0xb05aff, 0.6), back: soft(0xfff0c0, 0.35), jump: soft(0x4ae8ff, 0.7) }; this.hoop = new THREE.TorusGeometry(0.5, 0.025, 5, 24).rotateX(Math.PI / 2); this.hoops = new THREE.MeshBasicMaterial({ color: 0xc8ffff, transparent: true, opacity: 0.75, depthWrite: false });
    // the sweep of a swing
    this.sweep = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.sweep.visible = false; view.scene.add(this.sweep);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0.55, depthWrite: false })); this.ring.visible = false; view.scene.add(this.ring);
    this.back = new THREE.MeshBasicMaterial({ color: 0x12343b }); this.front = new THREE.MeshBasicMaterial({ color: 0xff5a6e }); this.bar = new THREE.PlaneGeometry(1, 1);
    // the hand and the tool on the back
    const me = view.me; this.hand = new THREE.Mesh(beastShape('sword'), this.mat); this.hand.castShadow = true; this.hand.position.set(0, -0.32, 0.03); me.arms[0].add(this.hand); this.slung = new THREE.Mesh(beastShape('shovel'), this.mat); this.slung.castShadow = true; this.slung.position.set(-0.24, 0.32, -0.37); this.slung.rotation.z = -0.5; me.body.add(this.slung);
  }
  mesh(name, mat = this.mat) { const o = new THREE.Mesh(beastShape(name), mat); o.castShadow = o.receiveShadow = true; return o; }
  come(b) {
    const root = new THREE.Group(), mat = b.bad ? this.v.paint(new THREE.MeshLambertMaterial({ vertexColors: true, color: TINT[b.tier] }), 'me') : this.mat, body = this.mesh(b.name, mat), o = { root, body, mat, wings: [], b }; root.add(body);
    if (this.wings[b.name]) for (const s of [-1, 1]) { const w = new THREE.Mesh(this.wings[b.name], this.wingMat ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); w.scale.x = s; const fowl = !!b.kind.flies; w.position.set(s * 0.02, WINGS[b.name] ? WINGS[b.name] : fowl ? 0.18 : 0.03, fowl ? 0 : 0.02); body.add(w); o.wings.push(w); }
    this.v.scene.add(root); this.live.set(b, o);
  }
  away(b) { const o = this.live.get(b); if (o) { this.v.scene.remove(o.root); if (b.bad) o.mat.dispose(); this.live.delete(b); } }
  spot(s) {
    const o = new THREE.Group(); o.position.set(s.x, s.y, s.z); o.userData = { open: s.on ? 1 : 0, s };
    if (s.type === CHEST) { o.rotation.y = Math.PI / 4; const lid = this.mesh('chestlid'); lid.position.set(0, 0.36, -0.23); o.add(this.mesh('chestbox'), lid); o.userData.lid = lid; }
    else if (s.type === FIRE) { const fire = new THREE.Group(), g = new THREE.Mesh(this.disc, this.glow); g.scale.setScalar(5); g.position.y = 0.04; fire.add(g); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(this.flames[i % 2], this.lit); f.position.set(Math.sin(i * 2.1) * 0.09 * (i > 1 ? 1 : 0.4), 0.1, Math.cos(i * 2.1) * 0.09); fire.add(f); } o.add(this.mesh('camp'), fire); o.userData.fire = fire; }
    else if (s.type === PORTAL) {
      const back = s.leads === 'back', to = back ? this.g.back.world : 'new', door = new THREE.Mesh(back ? (this.arch ??= new THREE.PlaneGeometry(1.36, 2.02).translate(0, 1.1, 0)) : (this.round ??= new THREE.CircleGeometry(0.92, 32).translate(0, 1.3, 0)), this.gates[to]), g = new THREE.Mesh(this.disc, this.halo[back ? 'back' : 'new']); g.scale.setScalar(5.2); g.position.y = 0.04;
      const sign = new THREE.Mesh(beastShape(back ? 'arrow' : 'star'), this.lit); sign.position.y = 2.85; o.add(this.mesh(back ? 'backgate' : 'newgate'), door, g, sign); o.userData.sign = sign; o.userData.halo = g;
    } else if (s.type === BOUNCE) { const m = this.mesh(['plain', 'mountain'].includes(this.g.theme) ? 'bounce' : 'bounce_' + this.g.theme); o.add(m); o.userData.cap = m; }
    else if (s.type === JUMP) { const g = new THREE.Mesh(this.disc, this.halo.jump); g.scale.setScalar(2.4); g.position.y = 0.05; const rise = new THREE.Group(); for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(this.hoop, this.hoops); rise.add(r); } o.add(this.mesh('jumpring'), g, rise); o.userData.rise = rise; }
    else { const st = new THREE.Group(); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(this.star, this.lit); f.rotation.z = (i * Math.PI) / 2; st.add(f); } st.position.y = 0.42; o.add(this.mesh('glint'), st); o.userData.star = st; }
    this.v.scene.add(o); this.spots.set(s.id, o);
  }
  unspot(s) { const o = this.spots.get(s.id); if (o) { this.v.scene.remove(o); this.spots.delete(s.id); } }
  wipe() { for (const b of [...this.live.keys()]) this.away(b); for (const o of this.spots.values()) this.v.scene.remove(o); this.spots.clear(); for (const m of [this.drops, this.bags, this.shots]) { for (const o of m.values()) this.v.scene.remove(o); m.clear(); } }
  // keep one mesh for each thing in a list
  match(map, list, make) { const now = new Set(list); for (const [k, o] of map) if (!now.has(k)) { this.v.scene.remove(o); map.delete(k); } for (const k of list) if (!map.has(k)) { const o = make(k); map.set(k, o); this.v.scene.add(o); } }

  draw(dt, yaw, busy) {
    this.t += dt; const g = this.g, t = this.t, cam = this.v.cam, p = g.p;
    for (const [b, o] of this.live) {
      const fly = b.kind.fly || b.kind.air || 0, grow = Math.min(1, b.age * 3) * (b.dead ? Math.max(0, 1 - b.dead / 0.45) : 1) * (1 + b.tier * 0.12), run = Math.min(1, (b.pace || 0) / 2); let y = b.y + (b.kind.air ? b.kind.air + Math.sin(b.age * 2.6) * 0.22 : b.up), lean = 0, q = b.squash;
      if (b.kind.hop && !b.up && b.pace) y += Math.abs(Math.sin(b.age * (6 + b.pace))) * 0.16 * Math.max(1, b.kind.hop) * run; else if (!fly && b.pace) lean = Math.sin(b.age * (5 + b.pace * 2.2)) * 0.07; if (b.kind.swim) y += 0.18 + Math.sin(b.age * 2) * 0.015;
      o.root.position.set(b.x, y, b.z); o.root.rotation.y = b.face; o.body.rotation.z = lean + (b.dead ? b.dead * 3 : 0); o.body.scale.set(grow * (1 + q * 0.5), grow * (1 - q), grow * (1 + q * 0.5)); const way = like(b); if (way === 'wasp') o.body.rotation.x = b.mood === 'dart' ? 0.5 : 0.15; if (way === 'yeti') o.body.rotation.x = b.mood === 'pound' ? -0.35 * b.tell : b.mood === 'lob' ? -0.25 * b.tell : b.mood === 'tired' && b.squash > 0.02 ? 0.3 : 0; if ((b.name === 'rockling' || b.name === 'cinderback') && b.mood === 'charge') o.body.rotation.x = Math.sin(b.age * 22) * 0.25; if (way === 'beetle') o.body.position.z = b.mood === 'paw' ? Math.sin(b.age * 34) * 0.04 - 0.12 * b.tell : 0;
      if (way === 'bramble') { const hid = b.mood === 'hide'; if (hid) o.body.scale.y *= b.name === 'craterworm' ? 0.12 : 0.82; o.body.rotation.x = hid && (b.name === 'bramble' || b.name === 'snapper') ? -0.5 : 0; }
      const flap = b.kind.flies ? (b.up > 0.3 ? Math.sin(b.age * 26) * 0.9 : 1.35) : Math.sin(b.age * (b.name === 'wasp' ? 60 : b.name === 'icebat' ? 19 : b.name === 'vulture' ? 8 : b.name === 'glider' ? 5 : b.name === 'starmite' ? 40 : 15)) * 0.8; o.wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * flap));
      if (b.bad) { const f = b.flash > 0 ? 0.85 : 0, w = (b.tell || 0) * 0.45; o.mat.emissive.setRGB(f + w, f + w * 0.25 + (b.cold ? 0.08 : 0), f + (b.cold ? 0.35 : 0)); if (b.burn) o.mat.emissive.r += 0.35 + Math.sin(t * 20) * 0.15; if (b.hp < b.kind.hp * (1 + b.tier * 0.6) && !b.dead) { if (!o.bar) { o.bar = new THREE.Group(); const a = new THREE.Mesh(this.bar, this.back), c = new THREE.Mesh(this.bar, this.front); a.scale.set(0.8, 0.13, 1); c.scale.set(0.74, 0.07, 1); c.position.z = 0.02; o.bar.add(a, c); o.root.add(o.bar); } const k = Math.max(0, b.hp / (b.kind.hp * (1 + b.tier * 0.6))), c = o.bar.children[1]; c.scale.x = 0.74 * k + 0.001; c.position.x = -0.37 * (1 - k); o.bar.position.y = way === 'yeti' ? (b.name === 'sandspitter' ? 1.25 : 1.75) : b.name === 'craterworm' ? 1.4 : 1.15; o.bar.quaternion.setFromEuler(new THREE.Euler(0, -b.face, 0)).multiply(cam.quaternion); } else if (o.bar) o.bar.visible = !b.dead; }
    }
    this.match(this.drops, g.drops, (d) => { const o = this.mesh(d.id); o.scale.setScalar(POWER[d.id] || TREASURE[d.id] ? 1.35 : 1.15); return o; });
    for (const [d, o] of this.drops) { o.position.set(d.x, d.y + (d.t >= 1 ? Math.sin(t * 3 + d.n) * 0.06 : 0), d.z); o.rotation.y = t * 2 + d.n; o.visible = d.age < 172 || Math.sin(d.age * 14) > 0; }
    this.match(this.shots, g.shots, (q) => this.mesh(q.look)); for (const [q, o] of this.shots) { o.position.set(q.x, q.y, q.z); o.rotation.x = q.age * 9; }
    for (const m of Object.values(this.gates)) m.uniforms.t.value = t;
    this.match(this.bags, g.s.bags, () => this.mesh('bag')); for (const [b, o] of this.bags) { o.position.set(b.x, (g.world.floor(b.x, b.z) ?? b.y) + Math.abs(Math.sin(t * 2.4)) * 0.08, b.z); o.rotation.y = Math.sin(t) * 0.3; }
    for (const o of this.spots.values()) {
      const u = o.userData; if (u.lid) { u.open += ((u.s.on ? 1 : 0) - u.open) * Math.min(1, dt * 7); u.lid.rotation.x = -1.95 * u.open; }
      if (u.fire) { u.fire.visible = u.s.on; u.fire.children.forEach((f, i) => { if (i) { const k = 0.8 + Math.sin(t * (7 + i * 2.3) + i * 2) * 0.2; f.scale.set(1.1 - k * 0.15, k, 1.1 - k * 0.15); f.rotation.y = t * (1 + i); } else f.scale.setScalar(4.8 + Math.sin(t * 9) * 0.2); }); }
      if (u.sign) { u.sign.position.y = 2.85 + Math.sin(t * 2) * 0.09; if (u.s.leads === 'back') u.sign.rotation.y = yaw; else u.sign.rotation.set(0, yaw + Math.sin(t * 1.3) * 0.5, 0); u.halo.scale.setScalar(5.2 + Math.sin(t * 2.4) * 0.35); }
      if (u.cap) { u.hit = Math.max(0, (u.hit || 0) - dt * 2.2); const k = u.hit ? Math.sin(u.hit * 18) * u.hit * 0.45 : Math.sin(t * 2.6) * 0.03; u.cap.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); }
      if (u.rise) u.rise.children.forEach((r, i) => { const k = (t * 0.55 + i / 3) % 1; r.position.y = 0.1 + k * 1.1; r.scale.setScalar((1 - k * 0.45) * Math.min(1, k * 6, (1 - k) * 3) + 0.001); });
      if (u.star) { const k = Math.max(0, Math.sin(t * 2.2 + u.s.x)) ** 4; u.star.scale.setScalar(0.001 + k); u.star.quaternion.copy(cam.quaternion); u.star.position.y = 0.4 + k * 0.1; }
    }
    this.arms(dt, p, g.act); const at = !busy && !g.act && !g.down ? g.target() : null; this.ring.visible = !!at; if (at) this.ring.position.set(at.x + 0.5, at.y + 0.03, at.z + 0.5);
  }
  arms(dt, p, a) {
    const m = this.v.me, g = this.g, weapon = beastShape(g.s.weapon), digger = beastShape(g.s.digger), digging = a?.kind === 'dig'; this.hand.geometry = digging ? digger : weapon; this.slung.geometry = digger; this.slung.visible = !digging;
    m.root.rotation.x = 0; m.body.rotation.y = 0; this.sweep.visible = false; m.root.visible = !(g.safeT > 0 && !g.down && Math.sin(this.t * 40) > 0.35); const w = g.warp; m.root.scale.setScalar(w ? Math.max(0.02, w.done ? Math.min(1, (w.t - 0.28) / 0.2) : 1 - w.t / 0.28) : 1); if (w) m.root.rotation.y += w.t * 22;
    if (g.down) { const k = Math.min(1, g.down * 2.6); m.body.rotation.x = -1.5 * k * k; m.body.position.y = 0.12 * k; return; }
    const home = !!g.house; this.hand.visible = !home || a?.kind === 'remote'; this.slung.visible &&= !home; this.hand.rotation.set(1.05, 0, -0.3); this.hand.scale.setScalar(1);
    if (a?.kind === 'remote') { const k = Math.min(1, a.t * 6); this.hand.geometry = beastShape('remote'); this.hand.scale.setScalar(1.15); m.arms[0].rotation.set(-1.9 * k, 0, 0.35 * k); m.arms[1].rotation.set(-1.75 * k, 0, -0.55 * k); this.hand.rotation.set(1.7, 0, 0); this.hand.position.y = -0.3; m.head.rotation.x = 0.2; return; }
    if (digging) { const k = a.t / a.time, d = k < 0.55 ? lerp(-1.5, -2.6, Math.sin((k / 0.55) * Math.PI * 0.5)) : lerp(-0.55, -1.5, (k - 0.55) / 0.45); m.arms[0].rotation.set(d, 0, 0.25); m.arms[1].rotation.set(d, 0, -0.25); this.hand.rotation.x = 2.3; m.body.rotation.x = k < 0.55 ? -0.05 : 0.42 * (1 - (k - 0.55)); }
    else if (a) {
      const k = Math.min(1, a.t / a.time), s = a.side ? 1 : -1, e = k < 0.25 ? -0.2 * (k / 0.25) : k < 0.75 ? 1 - (1 - (k - 0.25) / 0.5) ** 3 : 1, poke = a.w.arc < 1;
      if (poke) { const f = Math.sin(Math.min(1, k * 1.15) * Math.PI); m.arms[0].rotation.set(-1.45, 0, 0); this.hand.rotation.x = 1.5; this.hand.position.y = -0.32 - f * 0.45; m.body.rotation.x = 0.25 * f; }
      else { const turn = lerp(1.25, -1.25, e) * s; m.body.rotation.y = turn; m.arms[0].rotation.set(-1.5, 0, a.id === 'hammer' || a.id === 'obsidianaxe' ? -0.2 : 0); this.hand.rotation.x = 1.5; }
      if (k > 0.2 && k < 0.95) { const key = a.id + a.side; if (this.sweepKey !== key) { this.sweepKey = key; const w = a.w, len = Math.min(w.arc * 2, 2.9); this.sweep.geometry.dispose(); this.sweep.geometry = new THREE.RingGeometry(w.reach * (poke ? 0.3 : 0.55), w.reach + 0.35, 16, 1, Math.PI / 2 - len / 2, len).rotateX(Math.PI / 2); } this.sweep.visible = true; this.sweep.material.opacity = 0.5 * Math.sin(((k - 0.2) / 0.75) * Math.PI); this.sweep.material.color.set({ amberblade: 0xffd45a, coppersword: 0xffc09a, ironsword: 0xd8e8ff, frostblade: 0x8fe0ff, goldspear: 0xffe05a, obsidianaxe: 0xb89aff, flameblade: 0xff9a3a, moonblade: 0xc8d8ff, plasmasword: 0x7affc8 }[a.id] || 0xffffff); this.sweep.position.set(p.x, p.y + 0.62, p.z); this.sweep.rotation.y = p.face + (poke ? 0 : lerp(0.35, -0.35, e) * s); }
    }
    if (!(a && a.w?.arc < 1)) this.hand.position.y = -0.32;
  }
  // While the loading words are up: make every shape and picture, so nothing has to be made in the middle of play.
  async warm(home) {
    if (this.warmed) return; this.warmed = true; let t = performance.now(); const pause = async () => { if (performance.now() - t > 40) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); } };
    for (const n of [...Object.keys(MONSTER), ...Object.keys(CREATURE), 'chestbox', 'chestlid', 'camp', 'glint', 'newgate', 'backgate', 'star', 'arrow', 'bounce', 'jumpring', 'snowball', 'sandball', 'lavaball', 'plasmaball', 'bounce_desert', 'bounce_volcano', 'bounce_moon', 'bounce_alien', 'parcel', 'remote']) { beastShape(n); await pause(); } for (const n of [...Object.keys(NAMES), 'bag', 'portal', 'oldportal', 'remote', 'parcel']) { this.icon(n); await pause(); }
    const b = { name: 'wasp', bad: true, tier: 0, kind: {} }, o = new THREE.Group(); this.come(b); for (const m of [this.lit, this.glow, this.back, this.front, this.hoops, ...Object.values(this.halo), ...Object.values(this.gates)]) o.add(new THREE.Mesh(this.bar, m)); this.v.scene.add(o); this.v.r.compile(this.v.scene, this.v.cam); this.v.scene.remove(o); this.away(b);
    await home.build(pause); this.v.r.compile(home.scene, this.v.cam);
  }
  // a small picture of a thing, for the pack
  icon(name) {
    this.icons ??= new Map(); if (this.icons.has(name)) return this.icons.get(name); const N = 128, r = this.v.r;
    if (!this.lab) { const s = new THREE.Scene(), l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(-2, 4, 5); s.add(new THREE.HemisphereLight(0xffffff, 0xb8a890, 2), l); this.lab = { s, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10), rt: new THREE.WebGLRenderTarget(N, N, { samples: 4 }), m: new THREE.MeshLambertMaterial({ vertexColors: true }), px: new Uint8Array(N * N * 4) }; }
    const L = this.lab, g = beastShape(name), o = new THREE.Mesh(g, L.m); g.computeBoundingBox(); const b = g.boundingBox, tall = b.max.y - b.min.y > 0.65; o.position.copy(b.min).add(b.max).multiplyScalar(-0.5); const h = new THREE.Group(); h.add(o); h.rotation.set(tall ? 0 : 0.35, tall ? 0 : -0.45, tall ? -0.75 : 0); L.s.add(h);
    const box = new THREE.Box3().setFromObject(h), k = Math.max(box.max.x, box.max.y, -box.min.x, -box.min.y) * 1.08; L.c.left = L.c.bottom = -k; L.c.right = L.c.top = k; L.c.position.z = 5; L.c.updateProjectionMatrix(); const col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setClearColor(0, 0); r.setRenderTarget(L.rt); r.clear(); r.render(L.s, L.c); r.readRenderTargetPixels(L.rt, 0, 0, N, N, L.px); r.setRenderTarget(null); r.setClearColor(col, al); r.shadowMap.autoUpdate = sh; L.s.remove(h);
    const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); for (let i = 0; i < N; i++) for (let j = 0; j < N * 4; j += 4) { const f = (N - 1 - i) * N * 4 + j, t = i * N * 4 + j, a = L.px[f + 3] / 255; for (let q = 0; q < 3; q++) { const v = a ? Math.min(1, L.px[f + q] / 255 / a) : 0; im.data[t + q] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); } im.data[t + 3] = L.px[f + 3]; } x.putImageData(im, 0, 0);
    const url = c.toDataURL(); this.icons.set(name, url); return url;
  }
  // where something in the world is on screen, in css pixels
  spotOn(x, y, z) { const v = this.sees.set(x, y, z).project(this.v.cam); return [((v.x + 1) / 2) * this.v.w, ((1 - v.y) / 2) * this.v.h]; }
}
