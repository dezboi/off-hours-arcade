// The things lying about in the worlds, each a small 3D model: minerals, crates, artifacts, signs and the outside of the diner.
import { GOODS } from './levels.js';
import { THREE, INK, paint, build, weld, inkLine, LINE, GLOW, dice, drawn, HEAD, picture } from './kit.js';
const THIN = inkLine(.8);
export function sign(words, w, h, { bg = '#f0dcae', fg = '#1d1a20', size = .7, lit = false, rim = null } = {}) { const k = 4, t = drawn(w * k, h * k, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); if (rim) { g.strokeStyle = rim; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, H - 20); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${H * size}px ${HEAD}`; if (lit) { g.shadowColor = '#5ff0e4'; g.shadowBlur = 26; } g.fillText(words, W / 2, H * .55); }); return picture(t, w, h, !lit); }
export function mineral(o) { // copper sits in a boulder; the others are clusters of crystal
  const c = GOODS[o.kind].color, r = dice(o.seed * 9 + 3), n = 2 + o.left; return build((b) => {
    if (o.kind === 'copper') { b.add(new THREE.IcosahedronGeometry(17, 0), '#8a6350', 0, 8, 0, { s: [1.35, .95, 1], ry: r() * 6 }); for (let i = 0; i < n * 3; i++) { const a = r() * 6.283, e = .15 + r() * 1.1; b.add(new THREE.IcosahedronGeometry(3.4 + r() * 2.6, 0), c, Math.cos(a) * Math.cos(e) * 19, 8 + Math.sin(e) * 13, Math.sin(a) * Math.cos(e) * 14); } }
    else for (let i = 0; i < n + 2; i++) { const a = i / (n + 2) * 6.283 + r(), h = 20 + r() * 20, q = i ? .22 + r() * .3 : 0, x = Math.cos(a) * (i ? 9 : 0), z = Math.sin(a) * (i ? 7 : 0); b.at(x, -2, z, () => { b.tube(c, 0, h * .4, 0, 5.4, h * .8, {}, 6.4, 6); b.tube('#eaffff', 0, h * .8 + 5, 0, 6.4, 10, {}, 0, 6); }, Math.sin(a) * q, 0, -Math.cos(a) * q); }
  }, { line: THIN });
}
export const crate = () => build((b) => { b.box('#b98a52', 0, 15, 0, 36, 30, 28); for (const s of [-1, 1]) { b.box('#8f6636', s * 15, 15, 0, 5, 31, 30); b.box('#d9b071', 0, 15 + s * 11, 14.5, 25, 5, 1.5); } b.box('#d9b071', 0, 15, 14.5, 25, 4, 1.5, { rz: .5 }); }, { line: THIN });
let bits = null;
export function nugget(kind) { bits ||= {}; const g = bits[kind] ||= (() => { const a = kind === 'supplies' ? new THREE.BoxGeometry(11, 11, 11) : new THREE.OctahedronGeometry(8, 0); return { a, w: weld(a), m: paint({ color: GOODS[kind].color, flatShading: true }, 0) }; })(); const o = new THREE.Group(); const m = new THREE.Mesh(g.a, g.m); m.castShadow = true; o.add(m, new THREE.Mesh(g.w, THIN)); return o; }
export function relic(kind) {
  const c = kind === 'jump' ? '#7fe3e0' : '#ffd36b', o = new THREE.Group(); o.add(build((b) => { b.tube('#cdb98c', 0, 8, 0, 24, 16, {}, 19, 8); b.tube('#e8d8ae', 0, 18, 0, 17, 5, {}, 17, 8); }, { line: LINE }));
  const core = o.core = new THREE.Group(); core.position.y = 50; core.add(build((b) => b.add(new THREE.OctahedronGeometry(13, 0), '#4a5058', 0, 0, 0, { s: [.85, 1.35, .85] }), { line: THIN }), build((b) => b.ball(c, 0, 0, 0, 1, { s: [6, 6, 12] }), { line: null, material: GLOW, shadow: false }));
  o.rings = [0, 1].map((i) => { const m = build((b) => b.ring(c, 0, 0, 0, 24 + i * 5, 1.2), { line: null, material: GLOW, shadow: false }); core.add(m); return m; }); const l = new THREE.PointLight(c, 3.2, 300, .8); l.position.set(0, 60, 40); o.add(core, l); return o;
}
export function post(words) { const o = build((b) => { b.box('#7a5236', 0, 44, 0, 8, 90, 8); b.slab('#f0dcae', [[-50, 76], [44, 76], [66, 95], [44, 114], [-50, 114]], 6, 3); }); const s = sign(words, 80, 30); s.position.set(-3, 95, 9.4); o.add(s); return o; }
// The diner from outside: a long rounded steel car with lit windows and a sign on the roof.
export function dinerOutside() {
  const W = 640, H = 236, D = 210, o = new THREE.Group(); o.add(build((b) => {
    b.box('#6f6a70', 0, 8, 0, W - 30, 18, D - 20); const prof = (h, r, y) => { const s = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; s.push([D / 2 - r + Math.cos(a) * r, y + h - r + Math.sin(a) * r]); } return [[D / 2, y], ...s, ...s.map(([x, v]) => [-x, v]).reverse(), [-D / 2, y]]; };
    b.at(0, 0, 0, () => b.slab('#c9d2d2', prof(H - 18, 78, 18), W - 90, -(W - 90) / 2), 0, Math.PI / 2); for (const s of [-1, 1]) b.at(s * (W / 2 - 46), 0, 0, () => b.slab('#aebbbd', prof(H - 40, 72, 18), 46, -23, { s: [.93, 1, 1] }), 0, Math.PI / 2);
    for (const [y, h, c, k] of [[56, 20, '#c2432f', 3], [34, 5, '#8d9a9f', 2], [44, 5, '#8d9a9f', 2], [164, 7, '#c2432f', 3], [73, 4, '#eef1ec', 3]]) b.box(c, 0, y, 0, W - 86, h, D + k * 2); for (const s of [-1, 1]) for (const [y, h, c] of [[56, 20, '#c2432f'], [34, 5, '#8d9a9f'], [164, 7, '#c2432f']]) b.box(c, s * (W / 2 - 46), y, 0, 52, h, D * .93 + 6);
    for (let i = 0; i < 7; i++) { if (i === 3) continue; const x = -234 + i * 78; b.soft('#eef1ec', x, 119, D / 2, 64, 72, 8, 12); } b.soft('#eef1ec', 0, 92, D / 2 + 3, 92, 152, 14, 14); b.soft('#c2432f', 0, 88, D / 2 + 8, 72, 136, 10, 8); b.soft('#e8d9a8', 26, 82, D / 2 + 16, 6, 26, 6, 3); b.box('#a9a3a0', 0, 7, D / 2 + 18, 120, 14, 44); b.box('#8d9a9f', 0, 3, D / 2 + 48, 130, 8, 40);
    for (const x of [-120, 120]) b.box('#4a5560', x, H + 16, 0, 9, 46, 9); b.soft('#26323a', 0, H + 66, 0, 320, 84, 26, 18); b.soft('#ff8a6a', 0, H + 66, 13, 304, 68, 2, 12); b.soft('#26323a', 0, H + 66, 14, 296, 60, 2, 10);
    b.tube('#8d9a9f', 200, H + 10, -30, 13, 50); b.tube('#6f7a80', 200, H + 38, -30, 18, 8);
  }));
  o.add(build((b) => { for (let i = 0; i < 7; i++) if (i !== 3) { b.soft('#ffdf8e', -234 + i * 78, 119, D / 2 + 4.6, 52, 60, 1, 9); b.box('#fff6d6', -240 + i * 78, 122, D / 2 + 5.4, 5, 46, .4, { rz: -.6 }); b.box('#fff6d6', -226 + i * 78, 116, D / 2 + 5.4, 5, 40, .4, { rz: -.6 }); b.box('#b06a3e', -234 + i * 78, 94, D / 2 + 5.3, 50, 9, .4); } b.soft('#ffdf8e', 0, 118, D / 2 + 13.6, 46, 58, 1, 20); }, { line: null, material: GLOW, shadow: false }));
  o.lamp = sign('DINER', 280, 56, { bg: '#26323a', fg: '#b8fff6', size: .92, lit: true }); o.lamp.position.set(0, H + 66, 15.4); o.add(o.lamp); const l = new THREE.PointLight('#ffd58a', 2.6, 520, .7); l.position.set(0, 120, D / 2 + 120); o.add(l); return o;
}
export function pile(list, scene) { // keeps a model on screen for each thing in a list
  const have = new Map(); return (items, make, place) => { for (const [k, m] of have) if (!items.includes(k)) { scene.remove(m); have.delete(k); } for (const k of items) { let m = have.get(k); if (!m) { m = make(k); have.set(k, m); scene.add(m); } place(m, k); } };
}
