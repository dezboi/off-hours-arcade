// Builds a world in 3D from its grid: solid rock you can see into, lit from above, with ranges of hills standing at four distances behind it.
// Because each range really is farther away, it slides past more slowly than the one in front.
import { CELL } from './levels.js';
import { THREE, INK, paint, inkLine, LINE, SOLID, Build, build, weld, dice, drawn } from './kit.js';
export const FRONT = 62, BACK = -112, DEEP = -560;
function outline(l, cells) { // follow the edge between rock and air, through the middle of each cell side, then soften it
  const { w, h } = l, S = (x, y) => x < 0 || x >= w || y >= h || (y >= 0 && cells[y * w + x] === 1), next = new Map(), key = (x, y) => y * (w + 4) + x;
  const add = (ax, ay, bx, by) => { const k = key(ax + 1, ay + 1); if (!next.has(k)) next.set(k, []); next.get(k).push([ax, ay, bx, by]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S(x, y)) { if (!S(x, y - 1)) add(x, y, x + 1, y); if (x < w - 1 && !S(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (y < h - 1 && !S(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (x > 0 && !S(x - 1, y)) add(x, y + 1, x, y); }
  const loops = [], rnd = dice(w * 31 + h), starts = [...next.values()].flat().filter(([x, , bx]) => x === 0 && bx === 1);
  const follow = (e) => {
    const pts = [], open = e[0] === 0; let cur = e;
    while (cur) {
      const [ax, ay, bx, by] = cur, list = next.get(key(ax + 1, ay + 1)); if (!list || !list.includes(cur)) break; list.splice(list.indexOf(cur), 1);
      const flat = ay === by, up = flat && bx > ax; pts.push([(ax + bx) / 2 * CELL + (flat ? 0 : (rnd() - .5) * 11), (ay + by) / 2 * CELL + (flat && !up ? rnd() * -10 : 0), up ? 1 : 0]);
      const opts = next.get(key(bx + 1, by + 1)) || []; cur = opts.find((o) => (o[2] - o[0]) * (by - ay) - (o[3] - o[1]) * (bx - ax) !== 0 && opts.length > 1) || opts[0];
    }
    return { pts, open };
  };
  for (const e of starts) if (next.get(key(e[0] + 1, e[1] + 1))?.includes(e)) loops.push(follow(e));
  for (const list of next.values()) while (list.length) loops.push(follow(list[0]));
  return loops.filter((o) => o.pts.length > 1).map((o) => {
    if (o.open) { o.pts.unshift([-3200, o.pts[0][1], 1]); o.pts.push([w * CELL + 3200, o.pts.at(-1)[1], 1]); }
    let p = o.pts; for (let n = 0; n < 1; n++) { const q = []; for (let i = 0; i < p.length - (o.open ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25, a[2]], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75, b[2]]); } if (o.open) { q.unshift(p[0]); q.push(p.at(-1)); } p = q; }
    return { pts: p, open: o.open };
  });
}
let rockTex = null;
const rock = () => (rockTex ||= drawn(512, 512, (g) => { // painted rock: washes, cracks and ink strokes, made to repeat
  const r = dice(12); g.fillStyle = '#e9e4da'; g.fillRect(0, 0, 512, 512); const wrap = (f) => { for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { g.save(); g.translate(a, b); f(); g.restore(); } };
  for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512, w = 30 + r() * 80, h = 14 + r() * 34, c = i % 2 ? 'rgba(255,250,235,.22)' : 'rgba(90,70,80,.13)'; wrap(() => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); }); }
  g.lineCap = 'round'; for (let i = 0; i < 90; i++) { let x = r() * 512, y = r() * 512; const p = [[x, y]], n = 3 + r() * 4, s = r() < .72; for (let k = 0; k < n; k++) { x += s ? 14 + r() * 20 : (r() - .5) * 14; y += s ? (r() - .5) * 9 : 10 + r() * 12; p.push([x, y]); } const w = .8 + r() * 1.6, a = .3 + r() * .4; wrap(() => { g.strokeStyle = `rgba(35,25,32,${a})`; g.lineWidth = w; g.beginPath(); p.forEach((q, k) => (k ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }); }
  for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512; wrap(() => { g.strokeStyle = 'rgba(35,25,32,.4)'; g.lineWidth = 1.1; g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(x + k * 6, y); g.lineTo(x + k * 6 - 7, y + 12 + k % 2 * 5); } g.stroke(); }); }
}, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }));
const C = (s) => new THREE.Color(s), T = 330;
function solid(loops, l, zf, zb, face, low, turf, seed, bump) {
  const pos = [], uv = [], col = [], idx = [], line = [], lidx = [], rnd = dice(seed), deep = l.h * CELL + 1600, surf = Math.min(...l.top) * CELL, cf = C(face), cl = C(low), ct = C(turf), tone = (y, k = 1) => cf.clone().lerp(cl, Math.max(0, Math.min(1, (y - surf) / (l.h * CELL - surf)))).multiplyScalar(k), B = 13;
  const put = (x, y, z, u, v, c) => { pos.push(x, -y, z); uv.push(u / T, v / T); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; }, out = new THREE.Color();
  for (const { pts, open } of loops) {
    const n = pts.length, nr = pts.map((p, i) => { const a = open ? pts[Math.max(0, i - 1)] : pts[(i + n - 1) % n], b = open ? pts[Math.min(n - 1, i + 1)] : pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d]; });
    // the cut face, set in a little so its edge is rounded
    const ring = pts.map((p, i) => new THREE.Vector2(p[0] + nr[i][0] * B * .7, p[1] + nr[i][1] * B * .7)); if (open) { ring.push(new THREE.Vector2(pts[n - 1][0], deep), new THREE.Vector2(pts[0][0], deep)); }
    const base = pos.length / 3; ring.forEach((p) => put(p.x, p.y, zf, p.x, -p.y, tone(p.y))); for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring, [])) { const p = ring[a], q = ring[b], r = ring[c]; (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0 ? idx.push(base + a, base + b, base + c) : idx.push(base + a, base + c, base + b); }
    // round the edge and run back into the distance
    const zs = [zf, zf - B, zf - 60, (zf + zb) / 2, zb], rows = []; let run = 0; const along = pts.map((p, i) => (run += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0));
    zs.forEach((z, k) => rows.push(pts.map((p, i) => { const [nx, ny] = nr[i], top = ny > .42, w = k === 0 ? B * .7 : top || k === 1 ? 0 : (rnd() - .35) * bump; out.copy(top ? ct : tone(p[1], .92)); if (top && k === 0) out.multiplyScalar(.86); return put(p[0] - nx * -w, p[1] + ny * w, z + (top || k < 2 ? 0 : (rnd() - .5) * 16), along[i], -z, out); })));
    for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n - (open ? 1 : 0); i++) { const j = (i + 1) % n, a = rows[k][i], b = rows[k][j], c = rows[k + 1][i], d = rows[k + 1][j]; idx.push(a, b, c, b, d, c); }
    // an ink line along the front edge
    const L0 = line.length / 3; pts.forEach((p, i) => { const [nx, ny] = nr[i], t = 1.7 + rnd() * 1.1; for (const s of [-.4, 1]) line.push(p[0] + nx * (B * .7 + t * s), -(p[1] + ny * (B * .7 + t * s)), zf + .8); }); for (let i = 0; i < n - (open ? 1 : 0); i++) { const a = L0 + i * 2, b = L0 + ((i + 1) % n) * 2; lidx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = new THREE.Group(), m = new THREE.Mesh(g, paint({ map: rock(), vertexColors: true, side: THREE.DoubleSide }, .26)); m.castShadow = m.receiveShadow = true; o.add(m); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); e.setIndex(lidx); o.add(new THREE.Mesh(e, new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide }))); return o;
}
// One standing rock: rings of a rough shape, narrower toward a flat top, banded like cut stone.
export function crag(b, x, y, z, w, h, d, color, cap, rnd, sides = 9) {
  const rows = 6, pos = [], idx = [], shape = Array.from({ length: sides }, (_, i) => .78 + rnd() * .36), lean = (rnd() - .5) * w * .3; for (let k = 0; k <= rows; k++) { const t = k / rows, s = (1.16 - t * .46) * (k % 2 ? 1.03 : .96); for (let i = 0; i < sides; i++) { const a = i / sides * 6.283; pos.push(Math.cos(a) * w * .5 * s * shape[i] + lean * t, h * (k === rows ? 1 - shape[i] * .05 : t), Math.sin(a) * d * .5 * s * shape[i]); } } pos.push(lean, h, 0);
  for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) { const a = k * sides + i, c = k * sides + (i + 1) % sides; idx.push(a, a + sides, c, c, a + sides, c + sides); } for (let i = 0; i < sides; i++) idx.push(rows * sides + i, rows * sides + sides, rows * sides + (i + 1) % sides);
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); const from = b.pos.length / 3; b.add(g, color, x, y, z); const a = C(color), c = C(cap); for (let i = from; i < b.pos.length / 3; i++) { const t = (b.pos[i * 3 + 1] - y) / h, q = t > .93 ? c : a, s = t > .93 ? 1 : (.8 + .2 * t) * (Math.floor(t * 6.01) % 2 ? 1 : .9); b.col[i * 3] = q.r * s; b.col[i * 3 + 1] = q.g * s; b.col[i * 3 + 2] = q.b * s; }
}
export function planetTexture(L) { return drawn(1024, 512, (g) => { const r = dice(L.body.length * 7 + L.body.charCodeAt(2)); g.fillStyle = L.body; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 9; i++) { const y = 30 + i * 54 + r() * 20, h = 12 + r() * 26; g.fillStyle = i % 2 ? L.band : L.rock; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x / 1024 * 6.283 * (2 + i % 3) + i) * 9); for (let x = 1024; x >= 0; x -= 32) g.lineTo(x, y + h + Math.sin(x / 1024 * 6.283 * (3 - i % 2) + i) * 7); g.fill(); } for (let i = 0; i < 16; i++) { g.globalAlpha = .6; g.fillStyle = L.turf; g.beginPath(); const x = 60 + r() * 900; g.ellipse(x, 60 + r() * 400, 20 + r() * 46, 9 + r() * 18, 0, 0, 7); g.fill(); } g.globalAlpha = .35; g.strokeStyle = '#1d1a20'; g.lineWidth = 1.6; for (let i = 0; i < 240; i++) { const x = r() * 1024, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + r() * 34, y + (r() - .5) * 5); g.stroke(); } }); }
export function globe(L, r, line = 3) { const o = new THREE.Group(), g = new THREE.SphereGeometry(r, 40, 26); o.add(new THREE.Mesh(g, paint({ map: planetTexture(L) }, 0)), new THREE.Mesh(g, inkLine(line))); return o; }
export function skyTexture(stops) { return drawn(16, 512, (g) => { const q = g.createLinearGradient(0, 0, 0, 512); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1) * .86, c)); g.fillStyle = q; g.fillRect(0, 0, 16, 512); }); }

export function world(l) {
  const o = new THREE.Group(), L = l.look, rnd = dice(l.w * 5), wide = l.w * CELL, base = Math.max(...l.top) * CELL; const cells = outline(l, l.cells);
  o.add(solid(cells, l, FRONT, BACK, L.rock, L.deep, L.turf, 3, 13)); o.add(solid(outline(l, l.back), l, BACK, DEEP, L.back, '#2c2230', L.turf, 4, 5));
  // loose rocks on the ground and rock showing in the cut face
  const geo = new THREE.IcosahedronGeometry(1, 0), n = 420, mat = paint({ flatShading: true }, .3), im = new THREE.InstancedMesh(geo, mat, n), il = new THREE.InstancedMesh(weld(geo), inkLine(.09), n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cr = C(L.rock), cd = C(L.deep), sf = Math.min(...l.top) * CELL; let k = 0;
  while (k < n) { const x = 1 + Math.floor(rnd() * (l.w - 2)), y = Math.floor(rnd() * l.h), here = l.at(x, y); let z, s, py = y * CELL; if (here !== 1) { if (l.at(x, y + 1) !== 1 || rnd() < .2) continue; py = (y + 1) * CELL + 2; z = BACK + 18 + rnd() * 22; s = 5 + rnd() * 13; } else { if (![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => l.at(x + a, y + b) === 1) || rnd() < .4) continue; z = FRONT - 5; s = 9 + rnd() * 17; }
    M.compose(new THREE.Vector3((x + rnd()) * CELL, -py, z), q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(s * 1.3, s * .85, s * .8)); im.setMatrixAt(k, M); il.setMatrixAt(k, M); im.setColorAt(k, cr.clone().lerp(cd, Math.max(0, Math.min(1, (py - sf) / (l.h * CELL - sf)))).multiplyScalar(.86 + rnd() * .2)); k++; }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = il.frustumCulled = false; o.add(im, il);
  // the plain, and four ranges behind it: near, middle, far and farthest
  const plain = new THREE.Mesh(new THREE.PlaneGeometry(90000, 13000), paint({ color: L.plain }, .1)); plain.rotation.x = -Math.PI / 2; plain.position.set(wide / 2, -base - 14, DEEP - 6400); o.add(plain);
  const pale = (c, t) => '#' + C(c).lerp(C(L.sky[2]), t).getHexString();
  for (const [z, deep, gap, w, h, color, cap, line] of [[-900, 420, 330, 210, 330, L.near, L.mid, 2], [-2700, 900, 760, 520, 820, L.mid, L.far, 4], [-5900, 1500, 1900, 1100, 1350, L.far, pale(L.far, .35), 7], [-11200, 1400, 3300, 1900, 2000, pale(L.far, .5), pale(L.far, .75), 11]]) {
    const b = new Build(), side = 1600 - z * .95; for (let x = -side; x < wide + side; x += gap * (.6 + rnd() * .9)) crag(b, x, -base - 20, z - rnd() * deep, w * (.5 + rnd() * .9), h * (.3 + rnd() ** 1.6 * .8), w * (.5 + rnd() * .5), color, cap, rnd); o.add(b.model({ line: inkLine(line), shadow: false }));
  }
  o.heaven = heaven(l); o.add(o.heaven); o.sky = skyTexture(L.sky); return o;
}
// What hangs in the sky: stars, moons, ringed planets. It follows the view, so it looks endlessly far away.
export function heaven(l) {
  const o = new THREE.Group(), L = l.look, r = dice(l.w), n = 900; if (L.stars) { const p = []; for (let i = 0; i < n; i++) p.push((r() - .5) * 15000, 400 + r() * 6400, -1500 - r() * 200); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = o.stars = new THREE.Points(g, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, color: '#fff6d8', transparent: true, opacity: .8, fog: false, depthWrite: false })); m.frustumCulled = false; o.add(m); }
  for (const [x, y, size, color, ring, band] of L.moons || []) { const q = new THREE.Group(), t = band ? planetTexture({ body: color, band, rock: band, turf: color }) : null; q.add(new THREE.Mesh(new THREE.SphereGeometry(size, 36, 24), paint(t ? { map: t, fog: false } : { color, fog: false }, 0)), new THREE.Mesh(new THREE.SphereGeometry(size, 36, 24), inkLine(size > 500 ? 12 : 6))); if (ring) { const g = new THREE.RingGeometry(size * 1.35, size * 2, 60); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: ring, side: THREE.DoubleSide, transparent: true, opacity: .75, fog: false })); m.rotation.set(1.25, .3, 0); q.add(m); } q.position.set(x, y, 0); o.add(q); }
  if (L.galaxy) { const t = drawn(512, 300, (g) => { g.translate(256, 150); g.rotate(-.25); g.scale(1, .5); const k = g.createRadialGradient(0, 0, 4, 0, 0, 200); k.addColorStop(0, 'rgba(255,244,220,.95)'); k.addColorStop(.25, 'rgba(200,190,240,.5)'); k.addColorStop(1, 'rgba(120,140,220,0)'); g.fillStyle = k; g.fillRect(-256, -300, 512, 600); for (let i = 0; i < 1500; i++) { const u = r(), a = u * 9 + (i % 2) * Math.PI + (r() - .5) * .7, q = 14 + u * 210; g.fillStyle = `rgba(${225 + r() * 30},${215 + r() * 40},255,${.75 - u * .5})`; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, .8 + r() * 2.4, 0, 7); g.fill(); } }); const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1760), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); m.position.set(-900, 4600, -300); o.add(m); }
  if (L.aurora) { const t = drawn(256, 256, (g) => { const k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, 'rgba(170,110,230,0)'); k.addColorStop(.4, 'rgba(170,120,230,.55)'); k.addColorStop(.75, 'rgba(90,240,170,.85)'); k.addColorStop(1, 'rgba(90,240,170,0)'); g.fillStyle = k; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${r() * .35})`; g.fillRect(r() * 256, 0, 2 + r() * 8, 256); } }, { wrapS: THREE.RepeatWrapping }); for (let n = 0; n < 3; n++) { const g = new THREE.PlaneGeometry(7600, 1300, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) / 700 + n * 2) * 260 + p.getX(i) * .1); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide })); m.position.set(300 + n * 900, 3300 + n * 620, -200 - n * 60); o.add(m); } }
  o.follow = (x) => o.position.set(x, -l.land(l.ship) * CELL, -15400); return o;
}
