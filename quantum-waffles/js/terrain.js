// Draws a world's ground from its grid: soft inked outlines, washes and hatching, in tiles made as they come into view.
import { CELL } from './levels.js';
import { canvas, dice, ink, INK } from './art.js';
const TILE = 480;
function outline(l, cells) { // follow the edge between rock and air, through the middle of each cell side, then soften it
  const { w, h } = l, S = (x, y) => x < 0 || x >= w || y >= h || (y >= 0 && cells[y * w + x] === 1), next = new Map(), key = (x, y) => y * (w + 4) + x;
  const add = (ax, ay, bx, by) => { const k = key(ax + 1, ay + 1); if (!next.has(k)) next.set(k, []); next.get(k).push([ax, ay, bx, by]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S(x, y)) { if (!S(x, y - 1)) add(x, y, x + 1, y); if (x < w - 1 && !S(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (y < h - 1 && !S(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (x > 0 && !S(x - 1, y)) add(x, y + 1, x, y); }
  const loops = [], rnd = dice(w * 31 + h);
  const starts = [...next.values()].flat().filter(([x, , bx]) => x === 0 && bx === 1);
  const follow = (e) => {
    const pts = [], open = e[0] === 0; let cur = e;
    while (cur) {
      const [ax, ay, bx, by] = cur, k = key(ax + 1, ay + 1), list = next.get(k); if (!list || !list.includes(cur)) break; list.splice(list.indexOf(cur), 1);
      const flat = ay === by, up = flat && bx > ax; pts.push([(ax + bx) / 2 * CELL + (flat ? 0 : (rnd() - .5) * 9), (ay + by) / 2 * CELL + (flat ? (up ? (rnd() - .5) * 1.6 : rnd() * -7) : 0), up ? 1 : 0]);
      const opts = next.get(key(bx + 1, by + 1)) || []; cur = opts.find((o) => (o[2] - o[0]) * (by - ay) - (o[3] - o[1]) * (bx - ax) !== 0 && opts.length > 1) || opts[0];
    }
    return { pts, open };
  };
  for (const e of starts) if (next.get(key(e[0] + 1, e[1] + 1))?.includes(e)) loops.push(follow(e));
  for (const list of next.values()) while (list.length) loops.push(follow(list[0]));
  return loops.filter((o) => o.pts.length > 1).map((o) => {
    if (o.open) { const a = o.pts[0], b = o.pts.at(-1), left = a[0] < w * CELL / 2; o.pts.unshift([left ? -60 : w * CELL + 60, a[1], 1]); o.pts.push([left ? w * CELL + 60 : -60, b[1], 1]); }
    let p = o.pts; for (let n = 0; n < 2; n++) { const q = []; for (let i = 0; i < p.length - (o.open ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25, a[2]], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75, b[2]]); } if (o.open) { q.unshift(p[0]); q.push(p.at(-1)); } p = q; }
    return { pts: p, open: o.open };
  });
}
export class Terrain {
  constructor(l) { this.l = l; this.tiles = new Map(); this.front = this.shape(outline(l, l.cells)); this.back = this.shape(outline(l, l.back)); this.marks = this.front.marks; }
  shape(loops) {
    const deep = this.l.h * CELL + 80, fill = new Path2D(), line = new Path2D(), turf = new Path2D(), marks = [], rnd = dice(77);
    for (const { pts, open } of loops) {
      pts.forEach(([x, y], i) => { i ? (fill.lineTo(x, y), line.lineTo(x, y)) : (fill.moveTo(x, y), line.moveTo(x, y)); });
      if (open) { fill.lineTo(pts.at(-1)[0], deep); fill.lineTo(pts[0][0], deep); } else line.closePath(); fill.closePath();
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (a[2] && b[2] && dx > 0 && Math.abs(dy) < dx * 1.3) { turf.moveTo(a[0], a[1] + 3); turf.lineTo(b[0], b[1] + 3); }
        for (let s = rnd() * 5; s < d; s += 5) marks.push([a[0] + dx * s / d, a[1] + dy * s / d, -dy / d, dx / d, rnd()]); }
    }
    return { fill, line, turf, marks };
  }
  tile(tx, ty, scale) {
    const k = tx + ',' + ty, old = this.tiles.get(k); if (old && old.scale === scale) { this.tiles.delete(k); this.tiles.set(k, old); return old.c; }
    const c = canvas(TILE * scale, TILE * scale), g = c.getContext('2d'), L = this.l.look, X = tx * TILE, Y = ty * TILE; g.scale(scale, scale); g.translate(-X, -Y);
    const surf = Math.min(...this.l.top) * CELL, wash = (a, b) => { const q = g.createLinearGradient(0, surf, 0, this.l.h * CELL); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    // marks near an edge are drawn on both sides of it, so the tiles meet without a seam
    const around = (f) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) f(X + a * TILE, Y + b * TILE, dice((tx + a) * 131 + (ty + b) * 17 + 5)); };
    // the cave's back wall
    g.save(); g.clip(this.back.fill); g.fillStyle = wash(L.back, '#17141d'); g.fillRect(X, Y, TILE, TILE); g.globalAlpha = .2; g.beginPath();
    around((X, Y, rnd) => { for (let i = 0; i < 46; i++) { const x = X + rnd() * TILE, y = Y + rnd() * TILE, r = 12 + rnd() * 34; g.moveTo(x - r, y); g.quadraticCurveTo(x - r * .2, y - r * .7, x + r, y - r * .1); } }); ink(g, 1.6, '#0c0a10'); g.restore();
    // rock
    g.save(); g.clip(this.front.fill); g.fillStyle = wash(L.rock, L.deep); g.fillRect(X, Y, TILE, TILE);
    around((X, Y, rnd) => { for (let i = 0; i < 26; i++) { g.globalAlpha = .07; g.fillStyle = i % 2 ? '#fff0cc' : '#20131c'; g.beginPath(); g.ellipse(X + rnd() * TILE, Y + rnd() * TILE, 30 + rnd() * 60, 12 + rnd() * 26, rnd() * .6 - .3, 0, 7); g.fill(); } });
    g.globalAlpha = .3; g.beginPath(); for (let y = Math.floor(Y / 46) * 46; y < Y + TILE + 46; y += 46) for (let x = X - 20; x < X + TILE; x += 20) { const f = (u) => y + Math.sin(u * .013 + y) * 9 + Math.sin(u * .041 + y * 2) * 4; if (Math.sin(x * .07 + y * 1.7) > -.35) { g.moveTo(x, f(x)); g.lineTo(x + 20, f(x + 20)); } } ink(g, 1.2);
    g.globalAlpha = .55; g.beginPath(); for (const [x, y, nx, ny, r] of this.front.marks) if (x > X - 30 && x < X + TILE + 30 && y > Y - 30 && y < Y + TILE + 30) { const n = 5 + r * 15; g.moveTo(x + nx * 2, y + ny * 2); g.lineTo(x + nx * n + n * .35, y + ny * n + n * .2); } ink(g, 1);
    g.globalAlpha = 1; g.lineCap = 'round'; g.strokeStyle = L.turf; g.lineWidth = 7; g.stroke(this.front.turf); g.restore();
    g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(this.front.line);
    // ledges: slabs of rock
    for (let y = Math.max(0, Math.floor(Y / CELL) - 1); y <= Math.min(this.l.h - 1, (Y + TILE) / CELL); y++) for (let x = 0; x < this.l.w; x++) if (this.l.at(x, y) === 2 && this.l.at(x - 1, y) !== 2) {
      let e = x; while (this.l.at(e + 1, y) === 2) e++; const a = x * CELL, b = (e + 1) * CELL, t = y * CELL; if (b < X - 10 || a > X + TILE + 10) continue; const q = dice(x * 7 + y);
      g.beginPath(); g.moveTo(a, t); g.lineTo(b, t); g.lineTo(b - 3, t + 8); for (let u = b - 12; u > a + 8; u -= 13) g.lineTo(u, t + 11 + q() * 9); g.lineTo(a + 3, t + 8); g.closePath(); g.fillStyle = L.rock; g.fill(); g.save(); g.clip(); g.fillStyle = L.turf; g.fillRect(a, t, b - a, 5); g.beginPath(); for (let u = a; u < b; u += 6) { g.moveTo(u, t + 8); g.lineTo(u + 4, t + 18); } ink(g, 1); g.restore(); ink(g, 2.6);
    }
    if (this.tiles.size > 17) this.tiles.delete(this.tiles.keys().next().value); this.tiles.set(k, { c, scale }); return c;
  }
  draw(g, x0, y0, x1, y1, scale) { for (let ty = Math.floor(y0 / TILE); ty * TILE < y1; ty++) for (let tx = Math.floor(x0 / TILE); tx * TILE < x1; tx++) g.drawImage(this.tile(tx, ty, scale), tx * TILE, ty * TILE, TILE + .4, TILE + .4); }
}

// The layers behind a world, far to near. Each repeats sideways and slides at its own speed.
const RANGE = 1500;
function ridge(color, seed, tall, jag, scale) {
  const H = 620, c = canvas(RANGE * scale, H * scale), g = c.getContext('2d'), r = dice(seed), pts = []; g.scale(scale, scale);
  for (let x = 0; x < RANGE;) { const w = jag * (.6 + r()), up = 300 - tall * (.35 + r() * .65), low = 300 - tall * .12 * r(); pts.push([x, low], [x + w * .3, up], [x + w * (.5 + r() * .2), up + tall * .05 * r()], [x + w * .85, low + 8]); x += w + jag * r() * .5; }
  const path = (o) => { g.beginPath(); g.moveTo(o, H); g.lineTo(o, pts[0][1]); for (const [x, y] of pts) if (x < RANGE - 20) g.lineTo(x + o, y); g.lineTo(o + RANGE, pts[0][1]); g.lineTo(o + RANGE, H); };
  path(0); g.fillStyle = color; g.fill(); g.save(); g.clip(); const q = g.createLinearGradient(0, 300 - tall, 0, 420); q.addColorStop(0, '#fff2cc30'); q.addColorStop(1, '#1b152200'); g.fillStyle = q; g.fillRect(0, 0, RANGE, H);
  g.beginPath(); for (let i = 0; i < pts.length; i += 4) { const [ax, ay] = pts[i + 1], [bx, by] = pts[i + 3] || pts[i + 2]; for (let t = 0; t < 1; t += .09) { const x = ax + (bx - ax) * t, y = ay + (by - ay) * t; g.moveTo(x, y); g.lineTo(x - tall * .1 * (.5 + r()), y + tall * .32 * (.4 + r())); } } g.globalAlpha = .4; ink(g, 1.1); g.restore(); path(0); ink(g, 2.2); return c;
}
export function backdrop(l, scale) {
  const L = l.look, s = Math.min(1.5, scale), seed = l.w; const layers = [[ridge(L.far, seed + 1, 250, 210, s), .12, 40], [ridge(L.mid, seed + 2, 190, 130, s), .28, 90], [ridge(L.near, seed + 3, 120, 90, s), .5, 150]];
  return { behind(g, W, H, cx, cy, z, ground, t, other) {
    const q = g.createLinearGradient(0, 0, 0, H); L.sky.forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    // the other world hangs overhead, upside down to us
    const r = Math.min(W, H) * .17, wx = W * .74 - cx * z * .03, wy = H * .2 - (cy - ground) * z * .05; globe(g, wx, wy, r, other.look, Math.PI);
    for (const [c, k, up] of layers) { const w = RANGE * z, y = H * .5 + (ground - cy) * z * (.25 + k * .9) - (300 + up * -.5) * z + 20; let x = -((cx * k * z) % w); if (x > 0) x -= w; for (; x < W; x += w) g.drawImage(c, x, y, w + 1, 620 * z); }
  } };
}
export function globe(g, x, y, r, L, turn = 0) {
  g.save(); g.translate(x, y); g.rotate(turn - .35); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = L.body; g.fill(); g.save(); g.clip(); g.fillStyle = L.band; for (const [a, b] of [[-.62, .2], [-.2, .28], [.42, .17]]) { g.beginPath(); g.ellipse(0, a * r + b * r / 2, r * 1.1, b * r * .5, 0, 0, 7); g.fill(); }
  g.fillStyle = L.turf; g.globalAlpha = .5; for (const [a, b, s] of [[-.4, -.35, .2], [.3, .1, .26], [-.1, .55, .17]]) { g.beginPath(); g.ellipse(a * r, b * r, s * r, s * r * .6, .3, 0, 7); g.fill(); } g.globalAlpha = .45; g.beginPath(); for (let i = 0; i < 30; i++) { const a = -.5 + i * .1, q = r * (.72 + (i % 3) * .05); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ink(g, Math.max(.8, r * .012)); g.restore(); g.beginPath(); g.arc(0, 0, r, 0, 7); ink(g, Math.max(1.4, r * .03)); g.restore();
}
