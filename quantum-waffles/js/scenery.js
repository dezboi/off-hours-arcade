// What stands in each world besides rock: bridges, stairs, scaffolds, mushrooms, ruins and vaults, built from Mark's sheets.
// Positions are in grid cells; X and Y turn them into units.
import { CELL } from './levels.js';
import { THREE, Build, build, inkLine, LINE, GLOW, dice } from './kit.js';
import { crag } from './terrain.js';
import { cryo, vulcan, aetheria, celestia, palace } from './places.js';
export const X = (c) => c * CELL, Y = (r) => -r * CELL;
export const STYLE = {
  stone: { face: '#b7a07c', trim: '#8d7a5f' }, wood: { face: '#9a6b3f', trim: '#6f4a2c' }, metal: { face: '#7f7a78', trim: '#5a5557' }, basalt: { face: '#4a4146', trim: '#8a5a35' }, ice: { face: '#cfe6f2', trim: '#8fb8d2' }, marble: { face: '#efe6da', trim: '#d2a94e' }, palace: { face: '#efe6da', trim: '#d2a94e' }, city: { face: '#d9c8a4', trim: '#c79a45' },
};
/* Decks and stairs you can stand on. */
export function deck(b, d, L, rnd) {
  const a = X(d.x0), w = X(d.x1 + 1) - a, y = Y(d.y); if (d.style === 'none') return;
  if (d.style === 'rock' || d.style === 'icerock') { const h = 17 + rnd() * 8, pts = [[0, 0], [w, 0], [w - 5, -9]]; for (let u = w - 16; u > 12; u -= 17) pts.push([u, -h + rnd() * 8]); pts.push([5, -9]); b.at(a, y, 0, () => { b.slab(L.rock, pts.reverse().map(([u, v]) => [u, v - 4]), 92, -62); b.box(L.turf, w / 2, -2.5, -16, w + 1, 5, 95); }); return; }
  if (d.style === 'shelf') { b.at(a + w / 2, y, -10, () => { b.spin('#e0ad62', [[0, -15], [w * .3, -15], [w * .54, -12], [w * .52, -7], [w * .3, -1], [0, 0]], 0, 0, 0, { s: [1, 1, .8] }, 22); }); return; }
  if (d.style === 'wood') { for (let u = 6; u < w; u += 12) b.box(rnd() < .5 ? '#a9774a' : '#96683f', a + u, y - 3, -14, 11, 6, 92 + rnd() * 6); for (const z of [-52, 24]) b.box('#6f4a2c', a + w / 2, y - 10, z, w + 4, 8, 7); return; }
  const s = STYLE[d.style] || STYLE.stone; b.box(s.face, a + w / 2, y - 8, -16, w, 16, 96); b.box(s.trim, a + w / 2, y - 4, 33.5, w + 3, 5, 3); if (d.style === 'metal') for (let u = 12; u < w; u += 24) b.box(s.trim, a + u, y - 12, 33, 3, 8, 3);
}
export function flight(b, f) { // one step to a cell, on a sloping beam
  const s = STYLE[f.style] || STYLE.stone, n = Math.abs(f.x1 - f.x0), dir = Math.sign(f.x1 - f.x0), dy = Math.sign(f.y1 - f.y0); for (let i = 0; i <= n; i++) { const x = X(f.x0 + dir * i) + 12, y = Y(f.y0 + dy * i); b.box(s.face, x, y - 9, -20, 25, 18, 84); b.box(s.trim, x, y - 2.5, 22.5, 26, 5, 3); }
  const ax = X(f.x0) + 12, ay = Y(f.y0) - 22, bx = X(f.x1) + 12, by = Y(f.y1) - 22, q = [[ax, ay + 8], [bx, by + 8], [bx, by - 12], [ax, ay - 12]]; b.slab(s.trim, dir * dy > 0 ? q.reverse() : q, 70, -54);
  if (f.rail) for (const z of [-66]) { for (let i = 0; i <= n; i += 2) b.tube(s.face, X(f.x0 + dir * i) + 12, Y(f.y0 + dy * i) + 20, z, 5, 42, {}, 4, 8); b.rod(s.trim, [ax, ay + 66, z], [bx, by + 66, z], 5, 6); }
}
export function span(b, d, rnd) {
  const a = X(d.x0), w = X(d.x1 + 1) - a, y = Y(d.y), n = Math.round(w / 13), big = w > 400, H = big ? 104 : 62;
  if (d.style === 'rope') {
    for (let i = 0; i < n; i++) b.box(i % 3 ? '#a4754a' : '#8d613a', a + (i + .5) * w / n, y - 3 - rnd() * 1.4, -16, w / n - 1.6, 5, 78 + rnd() * 8, { rz: (rnd() - .5) * .05 });
    for (const z of [-56, 24]) { b.box('#6f4a2c', a + w / 2, y - 9, z, w, 5, 5); for (const e of [0, w]) { b.tube('#7a5030', a + e, y + H / 2 - 18, z, 7, H + 36, {}, 6, 9); b.tube('#c9a76a', a + e, y + H - 10, z, 8.5, 9, {}, 8.5, 9); } const pts = [], low = big ? 26 : 22; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([a + t * w, y + low + (H - 8 - low) * (2 * t - 1) ** 2, z]); } b.pipe('#c9a76a', pts, 2.6, 60); for (let i = 1; i < n / 2; i++) { const t = i / (n / 2); b.rod('#b8955c', [a + t * w, y - 4, z], [a + t * w, y + low + (H - 8 - low) * (2 * t - 1) ** 2, z], 1, 4); } }
  } else {
    const s = STYLE[d.style]; b.box(s.face, a + w / 2, y - 7, -16, w, 14, 92); for (const z of [-58, 28]) { b.box(s.trim, a + w / 2, y - 6, z, w, 16, 5); if (z > 0) continue; for (let i = 0; i <= w / 40; i++) b.box(s.trim, a + i * w / Math.round(w / 40), y + 20, z, 5, 42, 5); b.box(s.trim, a + w / 2, y + 42, z, w, 6, 7); }
    if (d.style === 'marble') { const k = 2, r = w / k / 2; for (let i = 0; i < k; i++) { const cx = a + r + i * r * 2, pts = [[-r, 0], [-r, -r * .9]]; for (let j = 0; j <= 12; j++) { const t = Math.PI - j / 12 * Math.PI; pts.push([Math.cos(t) * (r - 16), -r * .9 + Math.sin(t) * (r * .9 - 18)]); } pts.push([r, -r * .9], [r, 0]); b.slab(s.face, pts.map(([u, v]) => [cx + u, y - 14 + v]).reverse(), 60, -46); } }
    else { const h = 52; for (let i = 0; i < Math.round(w / 60); i++) { const u = a + (i + .5) * w / Math.round(w / 60), q = w / Math.round(w / 60) / 2; b.rod(s.trim, [u - q, y - 14, -16], [u, y - h, -16], 4, 6); b.rod(s.trim, [u + q, y - 14, -16], [u, y - h, -16], 4, 6); } b.box(s.trim, a + w / 2, y - h, -16, w - 60, 7, 40); }
  }
}
/* Shapes used in more than one world. */
export function mushroom(b, glow, x, y, z, h, r, rnd, lean = 0) {
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([(1 - t) ** 2.4 * r * .2 + r * .17 + t ** 6 * r * .06, t * h]); } const from = b.pos.length / 3; b.spin('#ead9b0', pts, x, y, z, {}, 16); for (let i = from; i < b.pos.length / 3; i++) { const t = (b.pos[i * 3 + 1] - y) / h; b.pos[i * 3] += lean * Math.sin(t * Math.PI) * r * .4; }
  b.spin('#d6a45c', [[r * .2, -r * .1], [r * .96, -r * .16]], x, y + h, z, {}, 30); b.spin('#c98a3c', [[r * .96, -r * .17], [r * 1.02, -r * .1], [r * .97, r * .06], [r * .8, r * .27], [r * .5, r * .42], [r * .2, r * .48], [0, r * .49]].reverse().map((p) => p).reverse(), x, y + h, z, {}, 30); b.ring('#ead9b0', x, y + h * .86, z, r * .25, r * .04, { rx: Math.PI / 2 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + rnd() * .3, e = .25 + rnd() * .95, c = Math.cos(e), s = Math.sin(e); glow.ball('#ffe9a0', x + Math.cos(a) * c * r * .96, y + h + s * r * .47, z + Math.sin(a) * c * r * .96, r * (.035 + rnd() * .05), { s: [1, .7, 1] }, 7); }
}
export function crystals(b, x, y, z, size, color, tip, rnd, n = 9) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = i ? .15 + rnd() * .75 : 0, h = size * (i ? .4 + rnd() * .5 : 1), r = h * .16; b.at(x + Math.cos(a) * (i ? size * .2 : 0), y - 4, z + Math.sin(a) * size * .12, () => { b.tube(color, 0, h * .4, 0, r * .85, h * .8, {}, r, 6); b.tube(tip, 0, h * .8 + h * .13, 0, r, h * .26, {}, 0, 6); }, Math.sin(a) * q * .5, 0, -Math.cos(a) * q); } }
export function gear(b, x, y, z, r, color, teeth = 14, d = 9, spokes = 5) { const p = [], n = teeth * 4; for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = i % 4 < 2 ? r : r * .87; p.push([Math.cos(a) * q, Math.sin(a) * q]); } const s = new THREE.Shape(p.map((q) => new THREE.Vector2(...q))); s.holes.push(new THREE.Path().absarc(0, 0, r * .66, 0, 6.2832, true)); b.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 10 }), color, x, y, z); b.tube(color, x, y, z + d / 2, r * .2, d + 4, { rx: Math.PI / 2 }, r * .2, 12); for (let i = 0; i < spokes; i++) { const a = i / spokes * 6.283 + .3; b.rod(color, [x + Math.cos(a) * r * .15, y + Math.sin(a) * r * .15, z + d / 2], [x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, z + d / 2], r * .055, 6); } }
export function column(b, x, y, z, h, s, r = 13) { b.box(s.trim, x, y + 6, z, r * 2.9, 12, r * 2.9); b.tube(s.face, x, y + h / 2, z, r, h - 24, {}, r * .9, 12); b.tube(s.trim, x, y + 16, z, r * 1.25, 8, {}, r * 1.15, 12); b.tube(s.trim, x, y + h - 20, z, r * 1.1, 10, {}, r * 1.4, 12); b.box(s.trim, x, y + h - 7, z, r * 3, 14, r * 2.6); }
export function statue(b, x, y, z, h, s) { b.box(s.trim, x, y + h * .06, z, h * .34, h * .12, h * .26); const g = s.face, o = y + h * .12, k = h * .88; for (const d of [-1, 1]) { b.tube(g, x + d * k * .055, o + k * .2, z, k * .055, k * .4, {}, k * .06, 10); b.pill(g, x + d * k * .15, o + k * .58, z, k * .035, k * .22, { rz: d * .12 }); b.ball(s.trim, x + d * k * .135, o + k * .73, z, k * .065, {}, 10); } b.tube(g, x, o + k * .58, z, k * .1, k * .34, {}, k * .13, 12); b.ball(g, x, o + k * .86, z, k * .07, {}, 12); b.tube(s.trim, x, o + k * .92, z, k * .075, k * .05, {}, k * .03, 10); b.rod(s.trim, [x + k * .2, o, z + 6], [x + k * .2, o + k, z + 6], k * .015, 6); }
export function hung(b, glow, x, top, z, y, s) { b.rod(s.trim, [x, top, z], [x, y + 16, z], 1.5, 5); b.spin(s.trim, [[15, 4], [12, -4], [5, -10], [0, -11]], x, y, z, {}, 14); glow.ball('#ffe2a0', x, y + 5, z, 9, {}, 10); }
// A round-headed doorway: two piers, a ring of blocks and a keystone. w is the opening.
export function arch(b, x, y, z, w, h, s, d = 34) {
  const r = w / 2, up = h - r, t = w * .2; for (const q of [-1, 1]) { b.box(s.face, x + q * (r + t / 2), y + up / 2, z, t, up, d); b.box(s.trim, x + q * (r + t / 2), y + 8, z, t * 1.3, 16, d + 8); b.box(s.trim, x + q * (r + t / 2), y + up - 5, z, t * 1.25, 10, d + 6); for (let k = 1; k < 5; k++) b.box(s.trim, x + q * (r + t / 2), y + up * k / 5, z + d / 2, t * .5, up * .09, 3); }
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI, p = r + t / 2; b.box(i % 2 ? s.face : s.trim, x + Math.cos(a) * p, y + up + Math.sin(a) * p, z, t, (r + t) * Math.PI / 9 * 1.02, d, { rz: a }); } b.slab(s.face, [[-t * .4, 0], [t * .4, 0], [t * .62, t * 1.35], [-t * .62, t * 1.35]].map(([u, v]) => [x + u, y + up + r - 4 + v]), d + 10, z - d / 2 - 5);
}
// The sunburst gear-door that fills an archway. It turns when it opens.
export function sunburst(r, s) { return build((b) => { gear(b, 0, 0, -6, r, s.trim, 20, 10, 0); b.tube(s.face, 0, 0, 0, r * .7, 8, { rx: Math.PI / 2 }, r * .7, 26); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.add(new THREE.ConeGeometry(r * .08, r * .42, 4), s.trim, Math.cos(a) * r * .43, Math.sin(a) * r * .43, 6, { rz: a - Math.PI / 2 }); } b.tube(s.trim, 0, 0, 5, r * .2, 10, { rx: Math.PI / 2 }, r * .2, 16); b.ball('#8a6cd8', 0, 0, 10, r * .11, {}, 10); }); }
export function wall(b, pts, z, color) { b.slab(color, pts, 6, z); }
// The hall and domed sanctum every vault has: v = { hall: [x0,x1,top,floor], dome: [x0,x1,top,floor,bend], s: style, dark }
export function vault(b, glow, v, rnd) {
  const s = v.s, [hx0, hx1, ht, hf] = v.hall, [dx0, dx1, dt, df, bend] = v.dome, c = (dx0 + dx1 + 1) / 2, R = X(dx1 + 1 - dx0) / 2, z = -108, cx = X(c);
  wall(b, [[X(hx0) - 14, Y(hf) - 16], [X(hx1 + 1) + 14, Y(hf) - 16], [X(hx1 + 1) + 14, Y(ht) + 12], [X(hx0) - 14, Y(ht) + 12]], z - 5, v.dark); for (let r = ht + 2; r < hf; r += 3) b.box(s.trim, X((hx0 + hx1 + 1) / 2), Y(r), z + 2, X(hx1 - hx0 + 1), 2.4, 2);
  const p = [[cx - R - 12, Y(df) - 16], [cx + R + 12, Y(df) - 16]]; for (let i = 0; i <= 22; i++) { const u = 1 - i / 11; p.push([cx + u * (R + 12), Y(dt + bend * u * u) + 14]); } wall(b, p, z - 5, v.dark);
  for (const k of [-1, -.62, -.3, 0, .3, .62, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const u = k * (1 - (i / 10) ** 1.6); pts.push([cx + u * (R - 6), Y(dt + bend) + 6 + (Y(dt) - Y(dt + bend) - 12) * Math.sin(i / 10 * Math.PI / 2) * 1, z + 12]); } b.pipe(s.trim, pts, 5, 14); } b.box(s.trim, cx, Y(dt + bend) + 2, z + 10, R * 2, 14, 16); glow.tube('#fff3c8', cx, Y(dt) - 14, z + 10, 44, 5, { rx: .5 }, 44, 20);
  for (const u of [-.86, -.44, .44, .86]) column(b, cx + u * R, Y(df), z + 22, Y(dt + bend) - Y(df) + 6, s, 14); for (const u of [-.65, .65]) { statue(b, cx + u * R, Y(df), z + 26, 176, s); hung(b, glow, cx + u * R * .5, Y(dt + bend * .12), z + 34, Y(dt + bend) - 40, s); }
  const floor = (x0, x1, r, h = 9) => b.box(s.face, X((x0 + x1 + 1) / 2), Y(r) - h / 2 + 3, -20, X(x1 - x0 + 1), h, 178); for (const f of v.floors || []) floor(...f);
}
/* Sector 01. */
export function verdant(b, glow, l, rnd, o) {
  const s = STYLE.stone, G = Y(40);
  // the spore grove: the big one is climbed, the others stand behind
  mushroom(b, glow, X(82.5), G - 6, -70, X(24) - 98, 206, rnd, .1); for (const [x, z, h, r] of [[63, -190, 250, 84], [70, -260, 380, 120], [92, -230, 330, 110], [75, -150, 150, 56], [90, -120, 96, 34], [57, -130, 90, 30], [66.5, -80, 60, 20], [96.5, -60, 54, 18]]) mushroom(b, glow, X(x), G - 6, z, h, r, rnd, rnd() - .5);
  // landing berth
  for (let i = 0; i < 9; i++) b.box('#6f655f', X(20 + i * 3.2), G + 1, 44, 34, 4, 10); for (const x of [18.4, 47.6]) { b.tube('#5b5557', X(x), G + 34, 30, 3, 68); glow.ball('#ffb066', X(x), G + 72, 30, 6, {}, 9); }
  // mining scaffold with its hoist
  for (const x of [64, 70]) for (const z of [-56, 28]) b.box('#7a5030', X(x), (Y(33) + Y(56)) / 2, z, 9, Y(33) - Y(56), 9); for (const z of [-56, 28]) b.box('#8d613a', X(67), Y(33), z, X(7), 10, 10); b.box('#8d613a', X(67), Y(33) + 8, -14, 10, 10, 96); b.tube('#5b5557', X(67), Y(33) - 14, -14, 14, 7, { rx: Math.PI / 2 }); b.rod('#c9a76a', [X(67), Y(33) - 14, -14], [X(67), Y(46), -40], 1.4, 5); b.box('#96683f', X(67), Y(46.4), -44, 34, 26, 30); for (const r of [40, 48]) { b.rod('#7a5030', [X(64), Y(r), -58], [X(70), Y(r + 8), -58], 4, 5); b.rod('#7a5030', [X(70), Y(r), -58], [X(64), Y(r + 8), -58], 4, 5); }
  // ore-cart track, cart and turntable
  for (let u = X(71); u < X(101); u += 20) b.box('#6f4a2c', u, Y(56) + 1.5, -58, 8, 4, 58); for (const z of [-76, -42]) b.box('#8b8587', X(86), Y(56) + 5, z, X(30), 4, 4); b.tube('#7a7476', X(98.5), Y(56) + 2, -58, 44, 6, {}, 44, 22); b.at(X(94), Y(56) + 6, -58, () => { b.slab('#7a7476', [[-34, 18], [34, 18], [44, 58], [-44, 58]], 52, -26); for (const e of [-30, 0, 30]) b.box('#5a5557', e, 38, 27, 5, 40, 3); b.box('#5a5557', 0, 57, 0, 92, 6, 58); for (const e of [-22, 22]) for (const z of [-20, 20]) b.tube('#4a4548', e, 10, z, 11, 6, { rx: Math.PI / 2 }); crystals(b, 0, 50, 0, 40, '#8e6fd8', '#f0d8ff', rnd, 7); });
  for (const x of [95, 101]) for (const z of [-50, 26]) b.box('#7a5030', X(x), (Y(56) + Y(84)) / 2 - 6, z, 9, Y(56) - Y(84), 9); for (let r = 60; r < 82; r += 8) b.rod('#7a5030', [X(95), Y(r), -50], [X(101), Y(r + 8), -50], 4, 5);
  // timbers in the caverns
  for (const [x, r, t] of [[56, 56, 50], [92, 56, 50], [80, 70, 64], [88, 84, 76.5], [144, 56, 50], [174, 56, 51], [146, 70, 64], [166, 70, 63.5]]) for (const z of [-92]) { const h = Y(t) - Y(r); for (const e of [-26, 26]) b.box('#7a5030', X(x) + e, Y(r) + h / 2, z, 11, h, 11); b.box('#8d613a', X(x), Y(t), z, 86, 12, 14); }
  // big crystal beds and purple lightning in the rock
  for (const [x, r, k] of [[97, 72, 120], [92, 70, 90], [138, 70, 100], [73, 56, 60], [176, 56, 80], [152, 70, 100], [111, 98, 70], [133, 70, 60], [87, 84, 60], [189, 108, 60], [214, 40, 40], [143, 40, 44]]) crystals(b, X(x), Y(r), -78, k, '#8e6fd8', '#ecd0ff', rnd, 11);
  for (let i = 0; i < 46; i++) { let x = X(48 + rnd() * 176), y = Y(43 + rnd() * 62); const pts = [[x, y]]; for (let k = 0; k < 5; k++) { x += (rnd() - .5) * 60; y -= 14 + rnd() * 26; pts.push([x, y]); } if (pts.some(([u, v]) => [-1, 0, 1].some((e) => l.at(Math.floor(u / CELL + e), Math.floor(-v / CELL)) !== 1 || l.at(Math.floor(u / CELL), Math.floor(-v / CELL) + e) !== 1))) continue; crystals(b, pts[0][0], pts[0][1] - 6, 58, 26 + rnd() * 22, '#8e6fd8', '#ecd0ff', rnd, 6); for (let k = 0; k < 5; k++) { glow.rod('#c49bff', [...pts[k], 63], [...pts[k + 1], 63], 4.2 - k * .7, 4); if (rnd() < .6) glow.rod('#a97cf0', [...pts[k], 63], [pts[k][0] + (rnd() - .5) * 60, pts[k][1] - 20 * rnd(), 63], 1.2, 4); } }
  // the canyon's far side
  b.box('#a8674a', X(117), (Y(39) + Y(112)) / 2 - 8, -480, X(50), Y(39.6) - Y(112), 12); for (const [z, h, n, c] of [[-425, 1040, 12, '#9a5a42'], [-360, 640, 9, '#86503d'], [-300, 300, 9, '#7a4a3b']]) for (let i = 0; i < n; i++) crag(b, X(90 + i / (n - 1) * 54), Y(85) - 30, z + rnd() * 30, 190, h * (.8 + rnd() * .22), 120, c, l.look.cap, rnd);
  for (let i = 0; i < 26; i++) crag(b, X(95 + rnd() * 43), Y(84) - 6, -110 - rnd() * 150, 40 + rnd() * 60, 20 + rnd() * 70, 40, '#8a5340', l.look.turf, rnd, 7); b.box('#7d4c39', X(117), Y(84) - 20, -290, X(48), 30, 370);
  // ruin arch on the surface, and stones round it
  arch(b, X(155.5), G - 2, -62, 150, 236, s, 60); for (const [x, z, k] of [[151, -20, 26], [160, 10, 20], [161, -70, 40], [149.6, -90, 34], [164, -40, 18]]) b.box(s.face, X(x), G + k * .3, z, k * 1.5, k, k, { ry: rnd() * 2, rz: (rnd() - .5) * .5 }); for (let i = 0; i < 3; i++) b.box(s.trim, X(155.5), G + 3 - i * 0, -20 + i * 14, 190 - i * 10, 7 - i * 2, 16);
  // the vault
  vault(b, glow, { s, dark: '#6d5f55', hall: [166, 191, 82, 98], dome: [193, 221, 74, 98, 11], floors: [[172, 192, 98], [193, 215, 98], [162, 166, 92]] }, rnd); for (let i = 0; i < 6; i++) b.box(i % 2 ? s.face : s.trim, X(166.5 + i) - 4, Y(92 + i) - 16, -20, 36, 38, 178); b.box(s.face, X(207.5), Y(97) - 12, -20, X(11) + 14, 30, 178); b.box(s.trim, X(207.5), Y(96) - 11, -20, X(7) + 14, 28, 177);
  arch(b, X(161.5), Y(92), -80, 150, 214, s, 44); arch(b, X(192.5), Y(98), -86, 130, 250, s, 44); for (const x of [169, 175, 188]) column(b, X(x), Y(x < 172 ? 95 : 98), -90, x < 172 ? 300 : 372, s, 13); statue(b, X(172.6), Y(98), -84, 150, s);
  // gear pit
  for (const [x, r, k] of [[190, 105, 46], [196, 104.4, 60], [202, 105.6, 50], [209, 104.6, 62]]) gear(b, X(x), Y(r), -96, k, '#8a7a5c', 16, 12); for (const y of [103.8, 107]) b.pipe('#6f655f', [[X(186), Y(y), -70], [X(214), Y(y), -70]], 7, 4); b.tube('#5a5557', X(207), Y(101), -60, 16, 120); for (let r = 99; r < 109; r += 2) b.box('#5a5557', X(221), Y(r), -60, 6, 5, 50);
  // railings and planks of the diner's platform
  for (let i = 0; i < 44; i++) b.box(i % 2 ? '#96683f' : '#a4754a', X(180.4) + i * 21, G + 1, -30, 20, 5, 176); for (let i = 0; i <= 14; i++) if (Math.abs(i - 7) > 1) b.box('#7a5030', X(180.4) + i * 65, G + 24, -112, 6, 46, 6); b.box('#8d613a', X(199), G + 46, -112, X(38), 5, 7); for (let i = 0; i < 11; i++) b.box('#6f4a2c', X(182) + i * 84, G - 24, 58, 13, 50, 10);
  // grass and small plants
  for (let i = 0; i < 260; i++) { const x = 8 + rnd() * 218; if (x > 92 && x < 143) continue; if (x > 180 && x < 219) continue; const z = rnd() < .3 ? 40 + rnd() * 10 : -70 - rnd() * 320, h = 14 + rnd() * 26, c = ['#7f9a5a', '#94a861', '#6f8b58'][i % 3]; for (let k = -1; k <= 1; k++) b.add(new THREE.ConeGeometry(3, h * (k ? .8 : 1), 4), c, X(x) + k * 5, G + h * .4, z, { rz: -k * .35 }); }
}
// Hanging spikes of rock or ice wherever a cave has a roof.
export function spikes(b, l, rnd, color, tip, n = 1) { for (let x = 2; x < l.w - 2; x++) for (let y = l.top[x] + 3; y < l.h - 2; y++) if (!l.at(x, y) && l.at(x, y - 1) === 1 && l.back[y * l.w + x] && !(l.bare || []).some(([a, c, d, e]) => x >= a && x <= c && y >= d && y <= e)) for (let k = 0; k < n; k++) { if (rnd() > .42) continue; const h = 16 + rnd() ** 2 * 66, r = 5 + h * .13; b.add(new THREE.ConeGeometry(r, h, 7), rnd() < .3 ? tip : color, X(x) + rnd() * 24, Y(y) - h / 2 + 8, -96 + rnd() * 50, { rx: Math.PI, ry: rnd() * 6 }); } }
// Floors and walls that people built: solid blocks with a cut face and a bright edge along the top.
function block(b, k) { const s = STYLE[k.style] || STYLE.marble, x0 = X(k.x0), w = X(k.x1 + 1) - x0, h = Y(k.y0) - Y(k.y1 + 1), cx = x0 + w / 2, cy = Y(k.y0) - h / 2, flat = w > h; b.box(s.face, cx, cy, -40, w, h, 148); b.box(s.trim, cx, flat ? Y(k.y0) - 3 : cy, 34.6, flat ? w : w * .3, flat ? 7 : h, 3); if (flat && w > 200) for (let u = 30; u < w; u += 60) b.box(s.trim, x0 + u, cy - 4, 34.4, 5, h * .5, 2); }
const DRESS = { verdant, cryo, vulcan, aetheria, celestia, palace };
export function dress(l) {
  const o = new THREE.Group(), L = l.look, rnd = dice(l.w * 5), b = new Build(), glow = new Build(); l.moving = []; for (const k of l.blocks) block(b, k); for (const d of l.decks) deck(b, d, L, rnd); for (const f of l.flights) flight(b, f); for (const d of l.spans) span(b, d, rnd); spikes(b, l, rnd, L.spike || L.back, L.rock, L.ice ? 2 : 1); DRESS[l.id](b, glow, l, rnd, o);
  o.add(b.model({ line: inkLine(1.3) })); if (glow.pos.length) o.add(glow.model({ line: null, material: GLOW, shadow: false }));
  if (l.pool) { const [x0, x1, r0, r1, c] = l.pool; const m = new THREE.Mesh(new THREE.BoxGeometry(X(x1 - x0 + 1), X(r1 - r0) - 14, 168), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false })); m.position.set(X((x0 + x1 + 1) / 2), Y((r0 + r1) / 2) - 8, -26); m.renderOrder = 1; o.add(m); }
  return o;
}
