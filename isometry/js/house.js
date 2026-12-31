// Home: a wooden house on a tiny island in a bubble of its own. This file is the plan of it: floors, stairs, walls, what gets in the way and what can be used.
// It answers the same questions as world.js, so the explorer walks about in it the same way. homestage.js draws it.
import { HOMEWARE } from './items.js';
export const HIGH = 3, WIDE = 12, LONG = 9, MID = [6, 4.5], ISLE = 11.4;           // height of a storey, the size of the house, its middle, the island's radius
const T = 0.09;                                                                      // half the thickness of a wall
// walls: storey (0 basement, 1 ground, 2 upstairs), along x or z, where, from, to, which way is outside (0 for an inner wall), and the gaps in it
export const WALLS = []; const wall = (level, along, at, from, to, out, ...gaps) => WALLS.push({ level, along, at, from, to, out, gaps }), win = (a, b) => ({ a, b, kind: 'window' }), door = (a, b) => ({ a, b, kind: 'door' }), way = (a, b) => ({ a, b, kind: 'way' });
wall(0, 'z', 0, 0, 9, [-1, 0]); wall(0, 'z', 12, 0, 9, [1, 0]); wall(0, 'x', 0, 0, 12, [0, -1]); wall(0, 'x', 9, 0, 12, [0, 1]); wall(0, 'x', 4.4, 0, 7.4, 0, way(3, 5)); wall(0, 'z', 7.4, 0, 9, 0, way(1.2, 2.6), way(5.4, 7.4));
wall(1, 'z', 0, 0, 9, [-1, 0], win(1.3, 2.5), win(4, 4.9), win(7.8, 8.6)); wall(1, 'z', 12, 0, 9, [1, 0], win(1.2, 2.6), win(5.2, 6.6)); wall(1, 'x', 0, 0, 12, [0, -1], win(2.2, 3.8), door(9.4, 10.6)); wall(1, 'x', 9, 0, 12, [0, 1], win(1.4, 3), door(4.4, 5.6), win(8, 9.6));
wall(1, 'x', 3.6, 0, 7.4, 0, way(3, 5.2)); wall(1, 'z', 7.4, 0, 9, 0, way(1.2, 2.6), way(7, 8.7));
wall(2, 'z', 0, 0, 9, [-1, 0], win(1, 2.2), win(4.4, 5.3), win(7.4, 8.3)); wall(2, 'z', 12, 0, 9, [1, 0], win(1.2, 2.6)); wall(2, 'x', 0, 0, 12, [0, -1], win(3.7, 4.4), win(8.8, 10.4)); wall(2, 'x', 9, 0, 12, [0, 1], win(1.8, 3.4), win(8, 9.6));
wall(2, 'x', 3.6, 0, 7.4, 0); wall(2, 'z', 7.4, 0, 9, 0, way(1.2, 2.4), way(4.8, 6.2));
// banisters: storey, x, z to x, z
export const RAILS = [[1, 9.1, 4.1, 9.1, 8.1], [1, 10.58, 4.1, 10.58, 7.9], [1, 9.1, 8.1, 10.58, 8.1], [2, 10.58, 4.1, 10.58, 8.1], [2, 10.58, 8.1, 11.9, 8.1], [0, 9.1, 4.1, 9.1, 7.3], [0, 10.58, 4.1, 10.58, 7.3]];
// stairs run along z between 4 and 8
export const UP = { x0: 10.62, x1: 11.95 }, DOWN = { x0: 9.14, x1: 10.54 };
// furniture: storey, shape, x, z, quarter turns, and half its room along x and z (0 if it can be walked over)
export const THINGS = [
  [1, 'fireplace', 0.42, 6.3, 1, 0.42, 0.95], [1, 'rug', 3.1, 6.3, 0, 0, 0], [1, 'sofa', 5.15, 6.2, 3, 0.45, 0.95], [1, 'lowtable', 3.2, 6.3, 0, 0.32, 0.5], [1, 'armchair', 2.7, 4.35, 0, 0.42, 0.42], [1, 'books', 0.3, 8.2, 1, 0.22, 0.6], [1, 'lamp', 6.85, 4.15, 0, 0.18, 0.18], [1, 'pot', 6.9, 8.5, 0, 0.22, 0.22], [1, 'logs', 0.4, 4.95, 1, 0.25, 0.3],
  [1, 'stove', 0.75, 0.48, 0, 0.45, 0.4], [1, 'sinkunit', 2.95, 0.45, 0, 0.75, 0.36], [1, 'counter', 1.7, 0.45, 0, 0.5, 0.36], [1, 'pantry', 4.75, 0.42, 0, 0.6, 0.36], [1, 'table', 1.75, 2.3, 0, 0.62, 0.42], [1, 'stool', 0.75, 2.3, 0, 0.2, 0.2], [1, 'stool', 2.75, 2.3, 0, 0.2, 0.2], [1, 'basket', 6.6, 0.45, 0, 0.26, 0.26],
  [1, 'coats', 7.75, 0.4, 0, 0.2, 0.2], [1, 'mat', 10, 0.75, 0, 0, 0], [1, 'mat', 5, 8.35, 0, 0, 0], [1, 'runner', 8.3, 5.2, 0, 0, 0], [1, 'pot', 11.5, 0.5, 0, 0.22, 0.22], [1, 'sidetable', 11.6, 2.9, 3, 0.25, 0.4],
  [2, 'bed', 1.2, 6.3, 1, 1.15, 0.78], [2, 'nightstand', 0.4, 5.05, 1, 0.25, 0.25], [2, 'nightstand', 0.4, 7.5, 1, 0.25, 0.25], [2, 'wardrobe', 3, 4.02, 0, 0.7, 0.3], [2, 'lookingglass', 4.5, 3.9, 0, 0.36, 0.16], [2, 'roundrug', 4, 6.5, 0, 0, 0], [2, 'desk', 5.6, 8.5, 2, 0.75, 0.32], [2, 'stool', 5.6, 7.75, 0, 0.2, 0.2], [2, 'pot', 6.9, 4.05, 0, 0.22, 0.22], [2, 'toychest', 3.1, 8.55, 2, 0.45, 0.28],
  [2, 'tub', 1.15, 0.72, 0, 0.9, 0.48], [2, 'loo', 3.05, 0.5, 0, 0.25, 0.36], [2, 'basin', 5.1, 0.4, 0, 0.45, 0.3], [2, 'bathmat', 1.3, 1.7, 0, 0, 0], [2, 'towels', 0.25, 2.9, 1, 0.15, 0.35], [2, 'pot', 6.9, 0.45, 0, 0.22, 0.22],
  [2, 'books', 8.6, 8.7, 2, 0.6, 0.22], [2, 'armchair', 8.5, 6.6, 1, 0.42, 0.42], [2, 'lamp', 7.8, 7.7, 0, 0.18, 0.18], [2, 'roundrug', 9.1, 6.4, 0, 0, 0], [2, 'sidetable', 7.75, 3.4, 1, 0.25, 0.4], [2, 'runner', 9.6, 2, 1, 0, 0],
  [0, 'workbench', 2.3, 0.6, 0, 1.05, 0.42], [0, 'anvil', 4.7, 1.5, 0, 0.35, 0.3], [0, 'crates', 6.6, 0.7, 0, 0.55, 0.45], [0, 'grindstone', 0.55, 2.7, 1, 0.3, 0.35], [0, 'barrel', 0.5, 3.9, 0, 0.27, 0.27], [0, 'shelves', 0.35, 6, 1, 0.3, 0.85], [0, 'shelves', 0.35, 7.95, 1, 0.3, 0.85], [0, 'bigchest', 3.3, 6.9, 0, 0.62, 0.42], [0, 'barrel', 6.8, 8.4, 0, 0.27, 0.27], [0, 'barrel', 6.1, 8.5, 0, 0.27, 0.27], [0, 'crates', 6.6, 5, 1, 0.45, 0.55], [0, 'oldrug', 3.3, 7.9, 0, 0, 0], [0, 'barrel', 11.4, 0.6, 0, 0.27, 0.27], [0, 'alchemy', 9.8, 0.62, 0, 0.95, 0.42], [0, 'crates', 11.2, 6, 1, 0.45, 0.55], [0, 'lanternpost', 8.2, 0.6, 0, 0.15, 0.15],
  // outside
  [1, 'mailbox', 6.9, 10.6, 0, 0.18, 0.18], [1, 'step', 5, 9.45, 0, 0, 0], [1, 'step', 10, -0.45, 0, 0, 0], [1, 'post', 3.1, 11.8, 0, 0.12, 0.12], [1, 'post', 8.2, -1.7, 0, 0.12, 0.12], [1, 'bench', 1.2, 10.1, 0, 0.7, 0.28], [1, 'patch', 4.2, -2.6, 0, 0, 0], [1, 'line', 13.9, 5.2, 0, 0.1, 0.1], [1, 'line2', 13.9, 7.4, 0, 0.1, 0.1], [1, 'birdbath', 9.6, 11.6, 0, 0.32, 0.32], [1, 'woodpile', 13.1, 2, 1, 0.35, 0.8],
];
// garden plants, by the names in kinds.js: x, z, size, room taken
export const PLANTS = [['blossom', -2.2, 8.4, 1.05, 0.3], ['appletree', -2.4, 1.2, 1, 0.3], ['maple', 11.6, -3.2, 1, 0.3], ['birch', 14.6, 9.6, 0.95, 0.25], ['pine', 0.4, -3.6, 0.9, 0.3], ['flowerbush', 0.6, 9.75, 0.8, 0.28], ['bush', 11.2, 9.9, 0.9, 0.3], ['roundbush', -1.4, 4.6, 0.8, 0.28], ['berrybush', 13, -0.4, 0.9, 0.3], ['flowerbush', 7.1, -0.9, 0.75, 0.26], ['fern', -0.9, 6.2, 1, 0], ['redcap', -2.9, 3.4, 1, 0], ['sunflower', 2.4, -1, 1, 0], ['sunflower', 1.8, -0.85, 1.1, 0], ['sunflower', 5.9, -1, 0.95, 0], ['tulip', 2.2, 9.7, 1.1, 0], ['tulip', 2.8, 9.8, 1, 0], ['daisy', 3.2, 10.9, 1, 0], ['daisy', 7.9, 12.6, 1.1, 0], ['lavender', 7.6, 9.7, 1.1, 0], ['lavender', 8.3, 9.75, 1, 0], ['bluebell', 9.1, 9.7, 1.1, 0], ['poppy', 5.9, 13.4, 1, 0], ['tulip', 9.7, 9.8, 1.1, 0], ['bluebell', -1, 10.8, 1, 0], ['daisy', 12.9, 7.9, 1, 0], ['daisy', -3, 6, 1.1, 0], ['grass', 4, 14.2, 1, 0], ['grass', 0, 12.6, 1, 0], ['grass', 14, 3.4, 1.1, 0], ['grass', -3.6, 5, 1, 0], ['tallgrass', 9, -4.4, 1, 0], ['tallgrass', 2.2, -5, 1, 0], ['clover', 11, 12.4, 1.2, 0], ['clover', -1.6, 2.8, 1.1, 0], ['boulder', 15.2, 6, 0.8, 0.45], ['pebbles', 6.3, 12, 1, 0]];
// what can be used, and the words shown over it
export const USES = [
  { id: 'bench', level: 0, x: 2.3, z: 1.2, y: 1.5, label: 'Workbench' }, { id: 'brew', level: 0, x: 9.8, z: 1.2, y: 1.6, label: 'Alchemy table' }, { id: 'cook', level: 1, x: 0.75, z: 0.95, y: 1.5, label: 'Kitchen stove' }, { id: 'store', level: 0, x: 3.3, z: 6.9, y: 1.2, label: 'Storage chest' }, { id: 'pantry', level: 1, x: 4.75, z: 0.9, y: 2.2, label: 'Pantry' }, { id: 'bed', level: 2, x: 1.6, z: 6.3, y: 1.2, r: 1.8, label: 'Go to bed' }, { id: 'secret', level: 2, x: 8.6, z: 8.2, y: 2.3, r: 0.95, label: 'Bookshelf' }, { id: 'wardrobe', level: 2, x: 3, z: 4.4, y: 2.2, label: 'Wardrobe' }, { id: 'mirror', level: 2, x: 4.5, z: 4.3, y: 2.1, label: 'Mirror' },
  { id: 'mail', level: 1, x: 6.9, z: 10.6, y: 1.5, label: 'Send for a delivery' }, { id: 'parcel', level: 1, x: 3.6, z: 9.75, y: 0.9, label: 'Open the parcel' }, { id: 'patch', level: 1, x: 4.2, z: -2.6, y: 0.8, r: 1.9, label: 'Pick the vegetables' },
];
export const HEARTH = { level: 1, x: 1.2, z: 6.3 }, PARCEL = [3.6, 9.75];

// the floor a bought thing takes up, as x0, z0, x1, z1
const roomOf = (o, half = HOMEWARE[o.id].half) => { const [a, b] = o.turn % 2 ? [half[1], half[0]] : half; return [o.x - a, o.z - b, o.x + a, o.z + b]; };
// is this bought thing, from an older save, where the alchemy table or the mirror stands now?
export const inTheWay = (o) => THINGS.some(([l, name, x, z, , a, b]) => { if (l !== o.level || !['alchemy', 'lookingglass'].includes(name)) return false; const [x0, z0, x1, z1] = roomOf(o); return x0 < x + a && x1 > x - a && z0 < z + b && z1 > z - b; });
// kept clear of bought things: the stairwell, and in front of every door and way through
const CLEAR = [0, 1, 2].map((l) => [[9, 3.3, 12, 8.9], ...WALLS.filter((w) => w.level === l).flatMap((w) => w.gaps.filter((g) => g.kind !== 'window').map((g) => (w.along === 'x' ? [g.a, w.at - 0.75, g.b, w.at + 0.75] : [w.at - 0.75, g.a, w.at + 0.75, g.b])))]);
const inside = (x, z) => x > 0 && x < WIDE && z > 0 && z < LONG;
export class House {
  constructor() {
    this.level = 1; this.goods = []; this.doors = WALLS.flatMap((w) => w.gaps.filter((g) => g.kind === 'door').map((g) => ({ wall: w, x: (g.a + g.b) / 2, z: w.at, open: false, k: 0 }))); this.solid = [[], [], []]; const add = (l, x0, z0, x1, z1) => this.solid[l].push([x0, z0, x1, z1]);
    for (const w of WALLS) { let a = w.from; const put = (b) => { if (b - a > 0.01) w.along === 'x' ? add(w.level, a, w.at - T, b, w.at + T) : add(w.level, w.at - T, a, w.at + T, b); }; for (const g of w.gaps) if (g.kind !== 'window') { put(g.a); a = g.b; } put(w.to); }
    for (const [l, x0, z0, x1, z1] of RAILS) add(l, x0 - 0.04, z0 - 0.04, x1 + 0.04, z1 + 0.04);
    for (const [l, , x, z, , hx, hz] of THINGS) if (hx) add(l, x - hx, z - hz, x + hx, z + hz);
    for (const [, x, z, , r] of PLANTS) if (r) add(1, x - r * 0.8, z - r * 0.8, x + r * 0.8, z + r * 0.8);
  }
  get indoors() { return this.x === undefined || inside(this.x, this.z) || this.level !== 1; }
  tile() { return { h: 0, shape: 0, kind: 0 }; }
  floor(x, z) {
    if (z > 4 && z < 8) { if (x > UP.x0 && x < UP.x1 && this.level > 0) return ((8 - z) / 4) * HIGH; if (x > DOWN.x0 && x < DOWN.x1 && this.level < 2) return (-(z - 4) / 4) * HIGH; }
    return (this.level - 1) * HIGH;
  }
  shut(x, z) { return this.level === 1 ? Math.hypot(x - MID[0], z - MID[1]) > ISLE : !inside(x, z); }
  // push the explorer out of walls and furniture
  clear(p, r) {
    let hit = false; const own = this.goods.filter((o) => o.level === this.level).map((o) => roomOf(o)); for (const [x0, z0, x1, z1] of own.length ? [...this.solid[this.level], ...own] : this.solid[this.level]) { const nx = Math.max(x0, Math.min(x1, p.x)), nz = Math.max(z0, Math.min(z1, p.z)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz); if (d >= r) continue; hit = true; if (d > 1e-6) { p.x += (dx / d) * (r - d); p.z += (dz / d) * (r - d); } else { const s = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], i = s.indexOf(Math.min(...s)); if (i < 2) p.x = i ? x1 + r : x0 - r; else p.z = i > 2 ? z1 + r : z0 - r; } }
    const dx = p.x - MID[0], dz = p.z - MID[1], d = Math.hypot(dx, dz), m = ISLE - r - 0.05; if (this.level === 1 && d > m) { p.x = MID[0] + (dx / d) * m; p.z = MID[1] + (dz / d) * m; } return hit;
  }
  // after each step: which storey is this? Only the stairs lead from one to another, so it is a matter of how far along them the explorer is.
  settle(p) {
    const { x, z } = p; this.x = x; this.z = z; if (z <= 4 || z >= 8) return;
    if (x > UP.x0 - 0.1 && x < UP.x1 + 0.1 && this.level > 0) this.level = z < (this.level === 2 ? 4.95 : 4.8) ? 2 : 1; else if (x > DOWN.x0 - 0.1 && x < DOWN.x1 + 0.1 && this.level < 2) this.level = z > (this.level === 0 ? 4.25 : 4.4) ? 0 : 1;
  }
  // The outside doors open by themselves for the explorer and shut again behind them: `k` is how far open each one is. Returns the doors that have just started to move.
  swing(p, dt) {
    return this.doors.filter((d) => {
      const far = Math.hypot(p.x - d.x, p.z - d.z), step = far - (d.far ?? far); d.far = far; if (Math.abs(step) > 1e-4) d.leaving = step > 0;
      const reach = d.leaving ? (d.open ? 1.4 : 0) : d.open ? 1.95 : 1.7, want = this.level === 1 && Math.abs(p.x - d.x) < Math.max(0, reach - 0.4) && Math.abs(p.z - d.z) < reach, moved = want !== d.open;
      d.open = want; d.k = Math.max(0, Math.min(1, d.k + (want ? dt / 0.26 : -dt / 0.42))); return moved;
    });
  }
  shutDoors() { for (const d of this.doors) { d.open = d.leaving = false; d.k = 0; d.far = undefined; } }
  // the things to use from here, nearest first
  near(...a) { return this.nears(...a)[0] || null; }
  nears(p, parcel, goods = [], grown = true) { const all = []; for (const u of USES) { if (u.level !== this.level || (u.id === 'parcel' && !parcel) || (u.id === 'patch' && !grown)) continue; const d = Math.hypot(u.x - p.x, u.z - p.z); if (d < (u.r || 1.35)) all.push([d, u]); }
    for (const o of goods) { if (o.level !== this.level) continue; const [x0, z0, x1, z1] = roomOf(o), d = Math.hypot(p.x - Math.max(x0, Math.min(x1, p.x)), p.z - Math.max(z0, Math.min(z1, p.z))); if (d < 0.55) all.push([d + 0.35, { id: 'own', o, level: o.level, x: o.x, z: o.z, y: HOMEWARE[o.id].tall, label: HOMEWARE[o.id].name }]); } return all.sort((a, b) => a[0] - b[0]).map((q) => q[1]);
  }
  // Is there room for a bought thing here? It may stand on a rug, but not in a doorway, on the stairs, or on the explorer's toes.
  fits(half, o, p, goods) { const [a, b, c, d] = roomOf(o, half), hits = ([x0, z0, x1, z1]) => a < x1 - 0.001 && c > x0 + 0.001 && b < z1 - 0.001 && d > z0 + 0.001; return a > 0 && b > 0 && c < WIDE && d < LONG && !this.solid[o.level].some(hits) && !CLEAR[o.level].some(hits) && !goods.some((q) => q.level === o.level && hits(roomOf(q))) && Math.hypot(p.x - Math.max(a, Math.min(c, p.x)), p.z - Math.max(b, Math.min(d, p.z))) > 0.27; }
  // Where a bought thing would go: in front of the explorer and facing them, pushed back against a wall if there is one close behind. Null if there is no room.
  space(half, p, goods) {
    if (!this.indoors) return null; const q = ((Math.round(p.face / (Math.PI / 2)) % 4) + 4) % 4, fx = [0, 1, 0, -1][q], fz = [1, 0, -1, 0][q], turn = (q + 2) % 4, level = this.level, at = (far, side) => ({ level, x: +(p.x + fx * far + fz * side).toFixed(2), z: +(p.z + fz * far - fx * side).toFixed(2), turn }), ok = (o) => this.fits(half, o, p, goods);
    for (let far = half[1] + 0.35; far < half[1] + 1.2; far += 0.1) for (const side of [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.8, -0.8]) { const o = at(far, side); if (!ok(o)) continue; for (let b = 0.05; b < 0.9; b += 0.05) if (!ok(at(far + b, side))) return at(far + b - 0.05, side); return o; } return null;
  }
  byFire(p) { return this.level === HEARTH.level && Math.hypot(p.x - HEARTH.x, p.z - HEARTH.z) < 2.4; }
}
