// The two worlds: a grid of 24-unit cells. 0 open, 1 rock, 2 ledge you can jump up through.
// Names, layouts and what lies where are placeholders for Mark to change.
export const CELL = 24;

class Level {
  constructor(w, h, line) {
    this.w = w; this.h = h; this.top = []; this.cells = new Uint8Array(w * h); this.back = new Uint8Array(w * h);
    for (let x = 0, k = 0; x < w; x++) {
      while (k < line.length - 2 && x >= line[k + 1][0]) k++;
      const [ax, ay] = line[k], [bx, by] = line[k + 1], t = bx === ax ? 0 : Math.min(1, (x - ax) / (bx - ax));
      this.top[x] = Math.round(ay + (by - ay) * t);
      for (let y = this.top[x]; y < h; y++) this.cells[y * w + x] = this.back[y * w + x] = 1;
    }
  }
  at(x, y) { return x < 0 || x >= this.w || y >= this.h ? 1 : y < 0 ? 0 : this.cells[y * this.w + x]; }
  put(x, y, v) { if (x > 0 && y >= 0 && x < this.w - 1 && y < this.h - 1) this.cells[y * this.w + x] = v; }
  // A room with a rounded roof: open from its roof down to, not including, the floor row.
  room(x0, x1, roof, floor, bend = 5) {
    const c = (x0 + x1) / 2, r = (x1 - x0) / 2 || 1;
    for (let x = x0; x <= x1; x++) for (let y = Math.round(roof + bend * ((x - c) / r) ** 2); y < floor; y++) this.put(x, y, 0);
  }
  ledge(x0, x1, y) { for (let x = x0; x <= x1; x++) this.put(x, y, 2); }
  rock(x0, x1, y0, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.put(x, y, 1); }
  // The first floor at or below a cell, in units.
  floor(x, y) { while (y < this.h && !this.at(x, y)) y++; return y * CELL; }
}

// Slides everything from column x onwards to the right, to make room (the ship needs a wide landing place).
function widen(l, x, n) {
  const w = l.w + n, grow = (a) => { const b = new Uint8Array(w * l.h); for (let r = 0; r < l.h; r++) for (let c = 0; c < w; c++) b[r * w + c] = a[r * l.w + (c < x ? c : c < x + n ? x : c - n)]; return b; }, slide = (list) => list.map((e) => { const o = [...e], i = typeof o[0] === 'string' ? 1 : 0; if (o[i] >= x) o[i] += n; return o; });
  l.cells = grow(l.cells); l.back = grow(l.back); l.top = Array.from({ length: w }, (_, c) => l.top[c < x ? c : c < x + n ? x : c - n]); l.w = w; for (const k of ['ore', 'crates', 'foes', 'artifacts', 'signs']) l[k] = slide(l[k]); l.ship = x + n / 2; if (l.diner) l.diner += n; return l;
}

function one() {
  const l = new Level(122, 64, [[0, 16], [6, 16], [7, 36], [44, 36], [52, 32], [58, 28], [72, 28], [78, 33], [100, 33], [108, 30], [112, 30], [113, 14], [122, 14]]);
  l.room(76, 100, 38, 48, 4); l.room(80, 84, 33, 44, 0); l.ledge(80, 84, 33);
  l.ledge(80, 82, 45); l.ledge(82, 84, 42); l.ledge(80, 82, 39); l.ledge(82, 84, 36);
  l.ledge(62, 66, 25); l.ledge(67, 71, 22); l.ledge(61, 65, 19);
  return Object.assign(l, {
    name: 'WORLD 1', ship: 25, diner: 0, signs: [],
    look: { sky: ['#1f4a5c', '#5f9a98', '#f2d9a0'], far: '#8fb0a4', mid: '#6d8f7c', near: '#48695a', rock: '#b9834f', deep: '#5d3a2c', back: '#4a3129', turf: '#dcae66', body: '#c98f55', band: '#a66b40' },
    ore: [[41, 30, 'copper'], [48, 26, 'copper'], [69, 24, 'blue'], [63, 15, 'red'], [90, 40, 'blue'], [97, 42, 'blue'], [78, 43, 'copper'], [104, 26, 'copper']],
    crates: [[9, 30], [94, 40]], foes: [['soldier', 92, 30], ['flyer', 66, 12]], artifacts: [],
  });
}
function two() {
  const l = new Level(182, 100, [[0, 18], [5, 18], [6, 50], [42, 50], [50, 46], [62, 46], [62, 22], [93, 22], [93, 46], [122, 46], [128, 50], [170, 50], [171, 28], [182, 28]]);
  l.room(61, 93, 38, 46, 1);                                     // the tunnel through the mesa
  [[57, 61], [52, 56]].forEach(([a, b], i) => { for (let y = 43 - i * 3; y > 23; y -= 6) l.ledge(a, b, y); });
  l.room(58, 88, 55, 72, 6); l.room(74, 78, 46, 62, 0); l.ledge(74, 78, 46); // first cave, below the tunnel
  l.ledge(80, 84, 69); l.ledge(84, 87, 66); l.ledge(79, 82, 63); l.ledge(74, 77, 60); l.ledge(76, 78, 57); l.ledge(74, 76, 54); l.ledge(76, 78, 51); l.ledge(74, 76, 48.5 | 0);
  l.room(86, 96, 64, 72, 1); l.room(90, 118, 63, 80, 6); l.ledge(90, 95, 76); // second cave, deeper
  l.room(117, 122, 46, 80, 0); l.ledge(117, 122, 46);
  for (let y = 77, i = 0; y > 46; y -= 3, i++) i % 2 ? l.ledge(120, 122, y) : l.ledge(117, 119, y);
  l.rock(76, 82, 14, 16); l.ledge(84, 88, 19);
  return Object.assign(l, {
    name: 'WORLD 2', ship: 23, diner: 150, signs: [[42, 40, 'DINER'], [97, 36, 'DINER']],
    look: { sky: ['#2b2149', '#a4506a', '#f6b26b'], far: '#c47f78', mid: '#95566a', near: '#613a58', rock: '#5f8f8c', deep: '#2c4a57', back: '#253a48', turf: '#a5cfae', body: '#5b8f92', band: '#3f6f7c' },
    ore: [[45, 40, 'copper'], [67, 18, 'blue'], [90, 18, 'blue'], [78, 10, 'red'], [66, 41, 'copper'], [88, 41, 'copper'], [61, 66, 'blue'], [68, 66, 'red'], [100, 74, 'blue'], [107, 74, 'red'], [131, 44, 'copper'], [165, 44, 'blue']],
    crates: [[9, 44], [72, 18], [64, 66], [97, 74], [138, 44]],
    foes: [['soldier', 58, 41], ['soldier', 84, 41], ['flyer', 74, 12], ['flyer', 88, 14], ['flyer', 104, 38], ['soldier', 110, 41], ['brute', 106, 74], ['soldier', 136, 44]],
    artifacts: [[115, 74, 'jump'], [80, 10, 'ray']],
  });
}
export const WORLDS = [widen(one(), 25, 30), widen(two(), 24, 30)];

export const GOODS = { copper: { name: 'Copper ore', price: 5, color: '#d98a4a' }, blue: { name: 'Blue crystal', price: 12, color: '#58c9d6' }, red: { name: 'Red gem', price: 30, color: '#e2504a' }, supplies: { name: 'Supplies', price: 8, color: '#c9a56a' } };
export const ARTIFACTS = { jump: { name: 'JUMP ARTIFACT', does: 'Press JUMP again in the air for a second jump.' }, ray: { name: 'RAY ARTIFACT', does: 'Your ray pistol now hits twice as hard.' } };
export const MEALS = [{ id: 'breakfast', name: 'Breakfast', what: 'Waffles', price: 20, does: 'Full health, and one more waffle of health for good.' }, { id: 'lunch', name: 'Lunch', what: 'Plate of the day', price: 30, does: 'Full health. You mine twice as fast from now on.' }, { id: 'dinner', name: 'Dinner', what: 'The big plate', price: 45, does: 'Full health. You run faster from now on.' }];
