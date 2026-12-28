// The indoor worlds. The moon-base is endless: corridors, rooms and open yards of moon dust, with stairs and ramps where one part stands higher than the next.
// The skyscraper has forty floors. Each floor lies on its own patch of the world, far enough from the others never to be seen; stairs and elevators lead between them.
// This file is the plan: where walls and doors are, what each room is, and what stands in it. Shapes are in moonshapes.js and towershapes.js.
import { hash, noise, clamp } from './noise.js';
const R = 64, SHALLOW = 2, DEEP = 3, PERCH = 3, PI = Math.PI;      // the same as in land.js
export const isIndoor = (theme) => theme === 'moonbase' || theme === 'skyscraper' || theme === 'saturn';

// ---- floors: the number kept for each tile, and its colours for looks.js. 0 to 2 are soft ground: outside or park, lawn, planting beds.
export const VOID = 255, FACADE = 14;                               // nothing at all, and how far the skyscraper's outside is drawn below its floor
export const FLOORING = {
  corridor: [0xdfe4f0, 0xd2d9e8], hazard: [0xffc83a, 0x4a4a5c, 'stripe'], lab: [0xeafaf6, 0xcdeee8], control: [0x6a78a8, 0x5c6a9a], bunks: [0xf2c79a, 0xe8b888, 'plank'], mess: [0xffe6b0, 0xffb98a], hangar: [0xb4bccc, 0xa8b0c2], engine: [0x7d86a8, 0x6f789a], store: [0xc9c2b4, 0xbdb6a8], lounge: [0xc7a0e8, 0xb990dc], green: [0xcfe8c8, 0xbfdcb8], deck: [0xf6d27a, 0xecc262],
  hall: [0xf6eede, 0xe9dcc6], office: [0x8fc4d8, 0x84b8ce], meeting: [0xd8a878, 0xcc9a6a, 'plank'], library: [0xb87850, 0xac6c46, 'plank'], hotel: [0xe89aa8, 0xde8c9c], kitchen: [0xffffff, 0x8ad0c0], food: [0xe05a50, 0xfff0e0], pool: [0xdff6fb, 0xc4ebf4], arcade: [0x5a4a9a, 0x7a54b8], gallery: [0xf2ead8, 0xe8dfca, 'plank'], aquarium: [0x4a7ab8, 0x3f6cac], servers: [0x5c6888, 0x505c7c], gym: [0xf0b060, 0xe6a452, 'plank'], shop: [0xffe0ee, 0xffc4dc], studio: [0x6a5a8a, 0x5e4e7e], lobby: [0xfff6e6, 0xd8b88a], roof: [0xd8d2c8, 0xccc6bc], street: [0x767b92, 0x767b92], pave: [0xe6dfcf, 0xdcd4c2], lift: [0xffd98a, 0xf4c86a], marble: [0xffffff, 0xf0d8a8],
  // the prison planet
  slate: [0x8a78b0, 0x7e6ca6], cell: [0x5e5488, 0x564c80], arena: [0xd8b480, 0xcfa974], gild: [0xffd878, 0xf8c860], dusk: [0xa8809c, 0x9e7694],
};
export const SURF = Object.fromEntries(Object.keys(FLOORING).map((k, i) => [k, i + 10]));
const DUST = 0, LAWN = 1, BED = 2;

// how many tiles a thing takes, across its front and from front to back
const SIZE = {
  labbench: [2, 1], specimen: [1, 1], console: [2, 1], bigscreen: [3, 1], holotable: [2, 2], bunk: [2, 1], locker: [1, 1], messtable: [2, 2], foodmachine: [1, 1], reactor: [3, 3], coolpipes: [2, 1], battery: [1, 1], cargo: [1, 1], barrels: [1, 1], rover: [3, 2], lander: [3, 3], suitrack: [2, 1], beanrack: [2, 1], hydrobed: [2, 1], growlamp: [1, 1], telescope: [2, 2], robotarm: [1, 1], dish: [2, 2], solarpanel: [2, 1], moonflag: [1, 1], podchair: [1, 1], moonpot: [1, 1], oxytank: [1, 1], toolbench: [2, 1], aquaglobe: [1, 1],
  deskset: [2, 2], watercooler: [1, 1], photocopier: [1, 1], filing: [1, 1], whiteboard: [2, 1], longtable: [4, 2], pottedpalm: [1, 1], sofa: [2, 1], coffeetable: [1, 1], reception: [3, 1], bookcase: [2, 1], readingtable: [2, 1], hotelbed: [2, 2], wardrobe: [1, 1], bathtub: [2, 1], stoverange: [2, 1], worktop: [2, 1], dinertable: [2, 2], fridge: [1, 1], lounger: [1, 2], divingboard: [1, 2], arcadered: [1, 1], arcadeblue: [1, 1], pooltable: [2, 2], painting1: [2, 1], painting2: [2, 1], painting3: [2, 1], vaseplinth: [1, 1], dinosaur: [4, 2], sculpture: [1, 1], fishtank: [3, 1], bigtank: [3, 3], serverrack: [1, 1], treadmill: [1, 2], weights: [2, 1], punchbag: [1, 1], clothesrack: [2, 1], shopshelf: [2, 1], till: [1, 1], mannequin: [1, 1], tvcamera: [1, 1], stagelight: [1, 1], newsdesk: [3, 1], vending: [1, 1], lemonpot: [1, 1], helicopter: [4, 4], watertank: [2, 2], grandpiano: [2, 2], floorlamp: [1, 1],
  bench: [1, 1], fountain: [3, 3], cafetable: [1, 1], statue: [1, 1],
};
export const INDOOR_THINGS = Object.keys(SIZE);
// how a wall looks: a name in moonshapes.js or towershapes.js, and a colour number
const at = (x, z) => z * R + x, inside = (x, z) => x >= 0 && z >= 0 && x < R && z < R;
const SIDES = [[0, -1, 0], [0, 1, PI], [-1, 0, PI / 2], [1, 0, -PI / 2]]; // the wall at the back, front, left and right of a room, and which way a thing against it faces

// ---- a sheet of squared paper to draw one square of land on. `map`: 1 wall, 2 window wall, 3 door, 4 airlock, 5 open, 6 nothing there
class Sheet {
  constructor(L) { const N = R * R; Object.assign(this, { h: new Float32Array(N).fill(L), shape: new Uint8Array(N), kind: new Uint8Array(N), keep: new Uint8Array(N).fill(1), surf: new Uint8Array(N), built: new Uint8Array(N), things: [], pools: [], perches: [], lifts: [], doors: [], under: null, map: new Uint8Array(N).fill(1), busy: new Uint8Array(N), col: new Uint8Array(N), rooms: [] }); }
  put(name, x, z, turn = 0, size = 1, tint = 1) { if (inside(Math.floor(x), Math.floor(z))) this.things.push([name, x, z, turn, size, tint]); }
  carve(x, z, w, d, L, surf, keep = 1) { for (let a = x; a < x + w; a++) for (let b = z; b < z + d; b++) if (inside(a, b)) { const i = at(a, b); this.map[i] = 5; this.h[i] = L; this.surf[i] = surf; this.keep[i] = keep; } }
  open(x, z) { return inside(x, z) && this.map[at(x, z)] === 5; }
  // places for a door: two wall tiles side by side with level floor on both sides and wall at each end
  sites(room) {
    const out = [], { x, z, w, d } = room; for (const [side, n] of [[0, w], [1, w], [2, d], [3, d]]) for (let k = 0; k < n - 1; k++) {
      const [ox, oz] = SIDES[side], along = side < 2 ? [1, 0] : [0, 1], bx = side === 3 ? x + w : side === 2 ? x - 1 : x + k, bz = side === 1 ? z + d : side === 0 ? z - 1 : z + k; let ok = k > 0 && k < n - 2, id = null;
      for (let q = -1; q <= 2 && ok; q++) { const u = bx + along[0] * q, v = bz + along[1] * q; ok = inside(u, v) && this.map[at(u, v)] <= 2; if (ok && q >= 0 && q < 2) { const a = [u + ox, v + oz], b = [u - ox, v - oz]; ok = this.open(...a) && this.open(...b) && this.h[at(...a)] === this.h[at(...b)] && !this.shape[at(...a)] && !this.shape[at(...b)] && !this.kind[at(...a)] && !this.kind[at(...b)]; if (ok) id = this.rooms.findIndex((r) => r.has(...a)); } }
      if (ok) out.push({ side, x: bx, z: bz, along, to: id });
    } return out;
  }
  door(s, kind = 3) { for (const q of [0, 1]) { const u = s.x + s.along[0] * q, v = s.z + s.along[1] * q, i = at(u, v), [ox, oz] = SIDES[s.side]; this.map[i] = kind; this.h[i] = this.h[at(u + ox, v + oz)]; this.surf[i] = SURF[kind === 4 ? 'hazard' : 'deck']; for (const r of [1, 2]) for (const t of [1, -1]) { const a = u + ox * r * t, b = v + oz * r * t; if (inside(a, b)) this.busy[at(a, b)] ||= 2; } } this.doors.push([s.x + (s.along[0] ? 1 : 0.5), s.z + (s.along[1] ? 1 : 0.5), s.along[0] ? 0 : PI / 2, kind]); }
  // every room gets a way in from the corridors, or through another room; some get two
  link(roll, special = () => 3) {
    const left = new Set(this.rooms.keys()), sites = this.rooms.map((r) => this.sites(r)), go = (r, to) => { const all = sites[r].filter((s) => (to < 0 ? s.to < 0 : s.to === to) && [0, 1].every((q) => this.map[at(s.x + s.along[0] * q, s.z + s.along[1] * q)] <= 2)); if (!all.length) return false; const s = all[Math.floor(roll() * all.length)]; this.door(s, special(this.rooms[r], this.rooms[to])); return s; };
    for (const r of [...left]) { const s = go(r, -1); if (s) { left.delete(r); this.rooms[r].ways = 1; if (roll() < 0.6) { const more = sites[r].filter((q) => q.to < 0 && (q.side !== s.side || Math.abs(q.x - s.x) + Math.abs(q.z - s.z) > 6)); if (more.length) { const q = more[Math.floor(roll() * more.length)]; this.door(q, special(this.rooms[r])); } } } }
    for (let guard = 0; left.size && guard < 9; guard++) for (const r of [...left]) for (const s of sites[r]) if (s.to >= 0 && !left.has(s.to)) { go(r, s.to); left.delete(r); break; }
    return left.size;
  }
  // the walls themselves, once every door is in. `look`: 'm' or 't' for the two worlds
  raise(look) {
    const { map, h, built } = this, solid = (x, z) => inside(x, z) && map[at(x, z)] >= 1 && map[at(x, z)] <= 4;
    for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) { const i = at(x, z); if (map[i] > 2) continue; built[i] = 1; let top = -99, beside = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (this.open(x + a, z + b)) { const j = at(x + a, z + b); top = Math.max(top, this.kind[j] ? h[j] : h[j] + (this.shape[j] ? 0.5 : 0)); if (!beside || this.surf[j] >= 10) beside = this.surf[j]; } if (top > -99) { h[i] = Math.ceil(top); this.surf[i] = beside; } }
    for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) {
      const i = at(x, z); if (map[i] > 2) continue; const n = [[1, 0], [0, -1], [-1, 0], [0, 1]].map(([a, b]) => solid(x + a, z + b)); if (n.filter(Boolean).length < 2) [[1, 0], [0, -1], [-1, 0], [0, 1]].forEach(([a, b], k) => { if (inside(x + a, z + b) && map[at(x + a, z + b)] === 7) n[k] = true; }); const c = this.col[i], pane = map[i] === 2 ? 'win' : 'wall', cx = x + 0.5, cz = z + 0.5;
      if (n[0] && n[2] && !n[1] && !n[3]) this.put(look + pane + c, cx, cz, 0); else if (n[1] && n[3] && !n[0] && !n[2]) this.put(look + pane + c, cx, cz, PI / 2);
      else { this.put(look + 'post' + c, cx, cz); n.forEach((on, k) => on && this.put(look + 'half' + c, cx, cz, (k * PI) / 2)); }
    }
    for (const [x, z, t, kind] of this.doors) this.put(kind === 5 ? 'liftdoor' : kind === 4 ? 'airlock' : look + 'door', x, z, t);
  }
  done() { for (let i = 0; i < R * R; i++) if (this.busy[i] || this.map[i] !== 5) this.keep[i] ||= 1; return this; }
}

// ---- one room, and ways to fill it. Nothing is ever put where it would cut one part of the room off from another.
class Room {
  constructor(S, x, z, w, d, L, type, roll) { Object.assign(this, { S, x, z, w, d, L, type, roll }); this.any = (l) => l[Math.floor(roll() * l.length)]; }
  has(x, z) { return x >= this.x && z >= this.z && x < this.x + this.w && z < this.z + this.d; }
  floor(name, keep = 0) { this.S.carve(this.x, this.z, this.w, this.d, this.L, typeof name === 'number' ? name : SURF[name], keep); if (this.tower) this.perch(this.roll() < 0.5 ? 3 : this.w - 4, 3, this.tower); }
  // a patch of another floor; a and b count from the room's corner
  patch(a, b, w, d, name, keep = 0) { for (let u = a; u < a + w; u++) for (let v = b; v < b + d; v++) { const x = this.x + u, z = this.z + v; if (this.has(x, z)) { this.S.surf[at(x, z)] = typeof name === 'number' ? name : SURF[name]; this.S.keep[at(x, z)] = keep; } } }
  joined() { const { S } = this, seen = new Set(), all = []; for (let v = this.z; v < this.z + this.d; v++) for (let u = this.x; u < this.x + this.w; u++) if (S.busy[at(u, v)] !== 1) all.push(at(u, v)); if (!all.length) return false; const q = [all[0]]; seen.add(all[0]); while (q.length) { const i = q.pop(), x = i % R, z = (i / R) | 0; for (const [a, b] of SIDES) { const j = at(x + a, z + b); if (this.has(x + a, z + b) && !seen.has(j) && S.busy[j] !== 1) { seen.add(j); q.push(j); } } } return seen.size === all.length; }
  // side: which wall it has its back to (see SIDES). a, b: its nearest corner, counted from the room's
  set(name, a, b, side = 0, force = false) {
    const { S } = this, [n, m] = SIZE[name], turned = side > 1, w = turned ? m : n, d = turned ? n : m, took = []; for (let u = a; u < a + w; u++) for (let v = b; v < b + d; v++) { const x = this.x + u, z = this.z + v, i = at(x, z); if (!this.has(x, z) || (S.busy[i] && !force) || S.kind[i] || S.shape[i] || S.h[i] !== S.h[at(this.x + a, this.z + b)]) return false; took.push(i); }
    for (const i of took) S.busy[i] = 1; if (!this.joined()) { for (const i of took) S.busy[i] = 0; return false; } S.put(name, this.x + a + w / 2, this.z + b + d / 2, SIDES[side][2]); return true;
  }
  // things in a line along a wall. gap: how often a space is left. `step`: at least this many tiles between
  line(side, names, gap = 0.25, step = 0, inset = 0) { const n = side < 2 ? this.w : this.d; for (let k = Math.floor(this.roll() * 2); k < n; ) { const name = this.any(names), [w, m] = SIZE[name], deep = side < 2 ? this.d : this.w, b = side === 0 || side === 2 ? inset : deep - m - inset; if (this.roll() >= gap && this.set(name, side < 2 ? k : b, side < 2 ? b : k, side)) k += w + step; else k++; } }
  edge(names, gap, step) { for (const s of [0, 1, 2, 3]) this.line(s, names, gap, step); }
  // the same thing over and over in rows, with room to walk between
  rows(names, dx, dz, side = 0, edge = 1) { for (let b = edge; b < this.d - edge; b += dz) for (let a = edge; a < this.w - edge; a += dx) { const name = this.any(names), [n, m] = SIZE[name]; if (a + (side > 1 ? m : n) <= this.w - edge && b + (side > 1 ? n : m) <= this.d - edge) this.set(name, a, b, side); } }
  mid(name, side = 0) { const [n, m] = SIZE[name], w = side > 1 ? m : n, d = side > 1 ? n : m; return this.set(name, (this.w - w) >> 1, (this.d - d) >> 1, side); }
  scatter(names, n) { for (let k = 0, t = 0; k < n && t < n * 6; t++) if (this.set(this.any(names), 1 + Math.floor(this.roll() * (this.w - 2)), 1 + Math.floor(this.roll() * (this.d - 2)), Math.floor(this.roll() * 4))) k++; }
  mark(name, a, b, turn = 0, size = 1) { this.S.put(name, this.x + a, this.z + b, turn, size); }
  // water, `deep` in the middle; what is round it stays dry
  water(a, b, w, d, round = false) { const { S } = this; let any = 0; for (let u = a; u < a + w; u++) for (let v = b; v < b + d; v++) { const x = this.x + u, z = this.z + v; if (!this.has(x, z) || S.busy[at(x, z)]) continue; const e = round ? 1 - Math.hypot((u + 0.5 - a) / w - 0.5, (v + 0.5 - b) / d - 0.5) * 2 : 1; if (e < 0.02) continue; const far = round ? e > 0.55 : u > a && v > b && u < a + w - 1 && v < b + d - 1; S.kind[at(x, z)] = far ? DEEP : SHALLOW; any++; } if (any) S.pools.push([this.x + a + w / 2, this.z + b + d / 2, Math.min(w, d) / 2]); for (let u = a; u < a + w; u++) for (let v = b; v < b + d; v++) if (this.has(this.x + u, this.z + v) && S.kind[at(this.x + u, this.z + v)] === DEEP) S.busy[at(this.x + u, this.z + v)] = 1; }
  // raised or sunken floor, with stairs along one side: up one level for every two tiles
  deck(a, b, w, d, by, name, side = 1) {
    const { S } = this, n = Math.abs(by) * 2; const cells = []; for (let u = a; u < a + w; u++) for (let v = b; v < b + d; v++) cells.push([this.x + u, this.z + v]); if (cells.some(([x, z]) => !this.has(x, z) || S.busy[at(x, z)])) return false;
    for (const [x, z] of cells) { const i = at(x, z); S.h[i] = this.L + by; S.surf[i] = typeof name === 'number' ? name : SURF[name]; S.keep[i] = 0; }
    const [ox, oz] = SIDES[side], wide = side < 2 ? w : d, from = Math.max(0, (wide >> 1) - 1); // the stairs are cut into the deck
    for (let q = from; q < Math.min(wide, from + 2); q++) for (let k = 0; k < n; k++) { const x = this.x + (side < 2 ? a + q : side === 2 ? a + k : a + w - 1 - k), z = this.z + (side > 1 ? b + q : side === 0 ? b + k : b + d - 1 - k), i = at(x, z), up = by > 0 ? [-ox, -oz] : [ox, oz], dir = up[0] === 1 ? 0 : up[1] === 1 ? 1 : up[0] === -1 ? 2 : 3; S.h[i] = by > 0 ? this.L + k * 0.5 : this.L - (k + 1) * 0.5; S.shape[i] = dir + 5; S.keep[i] = 2; S.busy[i] = 2; } return true;
  }
  // a high platform with a chest on it, and a springy thing to reach it by
  perch(a, b, name, r = 2) { const { S } = this, x = this.x + a, z = this.z + b; for (let u = -r; u <= r; u++) for (let v = -r; v <= r + 1; v++) if (!this.has(x + u, z + v) || S.busy[at(x + u, z + v)] || S.kind[at(x + u, z + v)] || S.shape[at(x + u, z + v)]) return false; for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) { const i = at(x + u, z + v); S.h[i] = this.L + PERCH; S.surf[i] = typeof name === 'number' ? name : SURF[name]; S.keep[i] = 1; S.busy[i] = 1; } const p = at(x, z + r + 1); S.keep[p] = 1; S.busy[p] = 2; if (!this.joined()) { for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) { const i = at(x + u, z + v); S.h[i] = this.L; S.busy[i] = 0; } return false; } S.perches.push({ x, z, pad: [x, z + r + 1], top: [x, z + 1], lo: this.L }); return true; }
  // a path through a garden, from door to door
  path(name) { const mx = this.w >> 1, mz = this.d >> 1; this.patch(mx - 1, 0, 2, this.d, name, 1); this.patch(0, mz - 1, this.w, 2, name, 1); }
}

// ---- what each kind of room holds
const FILL = {
  // the moon-base
  yard(r) { r.floor(DUST); const big = Math.min(r.w, r.d) > 11; if (big) r.perch(r.roll() < 0.5 ? 4 : r.w - 5, 3 + Math.floor(r.roll() * (r.d - 9)), DUST); r.scatter(['dish', 'solarpanel', 'solarpanel', 'moonflag', 'rover'], 3); },
  dome(r) { r.floor(LAWN); r.path('green'); const q = Math.min(r.w, r.d) >> 1; if (!r.home) r.water(1, 1, q - 2, q - 2, true); else r.set('statue', 1, 1); r.set('bench', (r.w >> 1) + 1, 1, 2); r.set('bench', (r.w >> 1) + 1, r.d - 2, 2); r.set('growlamp', (r.w >> 1) + 1, (r.d >> 1) + 1); r.set('aquaglobe', (r.w >> 1) - 2, (r.d >> 1) + 1); },
  green(r) { r.floor('green'); for (let b = 2; b + 2 < r.d; b += 5) r.patch(1, b, r.w - 2, 3, BED); for (let b = 0; b < r.d; b += 5) { for (let a = 1; a < r.w - 2; a += 3) r.set(r.any(['beanrack', 'hydrobed', 'beanrack']), a, b); } for (const a of [0, r.w - 1]) for (let b = 1; b < r.d; b += 5) r.set('growlamp', a, b); r.line(1, ['hydrobed', 'oxytank', 'beanrack'], 0.4); },
  lab(r) { r.floor('lab'); r.edge(['labbench', 'labbench', 'specimen', 'specimen', 'console', 'locker'], 0.25); r.rows(['labbench', 'specimen', 'robotarm', 'labbench'], 4, 4, 0, 3); },
  control(r) { r.floor('control'); r.set('bigscreen', (r.w >> 1) - 1, 0); r.line(0, ['bigscreen', 'console', 'battery'], 0.2); r.mid('holotable'); for (const s of [2, 3]) r.line(s, ['console', 'console', 'battery'], 0.3); r.scatter(['podchair'], 3); },
  bunks(r) { r.floor('bunks'); for (const s of [2, 3]) r.line(s, ['bunk', 'bunk', 'locker'], 0.12); r.line(0, ['bunk', 'locker', 'moonpot'], 0.25); r.scatter(['podchair', 'moonpot'], 3); },
  mess(r) { r.floor('mess'); r.line(0, ['foodmachine', 'foodmachine', 'worktop', 'oxytank'], 0.15); r.rows(['messtable'], 4, 4, 0, 2); r.line(3, ['moonpot', 'foodmachine', 'aquaglobe'], 0.6); },
  hangar(r) { r.floor('hangar'); r.patch(1, 1, r.w - 2, 1, 'hazard'); r.patch(1, r.d - 2, r.w - 2, 1, 'hazard'); const s = r.roll() < 0.5; r.perch(s ? 4 : r.w - 5, 4, 'deck'); r.set('lander', s ? r.w - 5 : 2, 2); r.set('rover', s ? r.w - 6 : 3, r.d - 5, 0); r.line(1, ['toolbench', 'cargo', 'barrels', 'cargo'], 0.35); for (const e of [2, 3]) r.line(e, ['cargo', 'barrels', 'toolbench', 'suitrack', 'oxytank'], 0.45); },
  engine(r) { r.floor('engine'); r.mid('reactor'); r.edge(['coolpipes', 'coolpipes', 'battery', 'oxytank', 'console'], 0.25); },
  store(r) { r.floor('store'); r.edge(['cargo', 'cargo', 'barrels', 'locker', 'oxytank'], 0.2); r.scatter(['cargo', 'barrels', 'cargo'], 4); },
  suits(r) { r.floor('corridor'); r.line(0, ['suitrack', 'suitrack', 'locker'], 0.12); for (const s of [2, 3]) r.line(s, ['suitrack', 'locker', 'oxytank'], 0.3); r.mid('bench'); },
  lounge(r) { r.floor('lounge'); r.edge(['moonpot', 'aquaglobe', 'sofa', 'podchair', 'foodmachine'], 0.4); r.set('sofa', (r.w >> 1) - 1, (r.d >> 1) + 1, 1); r.mid('coffeetable'); },
  stars(r) { r.floor('control'); r.mid('telescope'); r.edge(['bigscreen', 'console', 'podchair', 'moonpot'], 0.45); },
  // the skyscraper
  office(r) { r.floor('office'); r.rows(['deskset'], 3, 4, 0, 2); r.edge(['filing', 'photocopier', 'pottedpalm', 'watercooler', 'filing', 'whiteboard'], 0.45); },
  meeting(r) { r.floor('meeting'); r.mid('longtable', r.w >= r.d ? 0 : 2); r.edge(['whiteboard', 'pottedpalm', 'watercooler', 'floorlamp'], 0.6, 1); },
  garden(r) { r.floor(DUST); r.path('pave'); const w = r.w >> 1, d = r.d >> 1; if (w > 5 && d > 5) r.water(w + 2, d + 2, r.w - w - 3, r.d - d - 3, true); r.set('statue', w + 1, d - 2); for (const b of [1, r.d - 2]) r.set('bench', w - 2, b, 3); r.set('lemonpot', w - 2, d + 1); r.set('lemonpot', w - 2, d - 2); if (r.w > 14 && r.d > 13) r.perch(3, 3, LAWN); },
  nook(r) { r.floor('hall'); r.patch(1, 1, r.w - 2, r.d - 2, LAWN); r.patch((r.w >> 1) - 1, 0, 2, r.d, 'pave', 1); r.patch(0, (r.d >> 1) - 1, r.w, 2, 'pave', 1); r.line(0, ['bench', 'lemonpot', 'pottedpalm'], 0.5, 1); },
  library(r) { r.floor('library'); if (r.w > 11 && r.d > 11) r.deck(1, 1, r.w - 2, 7, 1, 'meeting', 1); for (const s of [0, 2, 3]) r.line(s, ['bookcase'], 0.08); r.rows(['bookcase', 'bookcase', 'readingtable'], 3, 3, 0, 2); r.scatter(['floorlamp', 'readingtable', 'sofa'], 3); },
  hotel(r) { r.floor('hotel'); r.set('hotelbed', 1, 0); if (r.w > 8) r.set('hotelbed', r.w - 3, 0); r.patch(0, r.d - 3, 3, 3, 'pool'); r.set('bathtub', 0, r.d - 1, 1); r.edge(['wardrobe', 'floorlamp', 'pottedpalm', 'sofa', 'wardrobe'], 0.5, 1); },
  kitchen(r) { r.floor('kitchen'); r.line(0, ['stoverange', 'worktop', 'fridge', 'stoverange'], 0.05); for (const s of [2, 3]) r.line(s, ['worktop', 'fridge', 'worktop'], 0.25); r.rows(['worktop'], 3, 3, 0, 3); },
  food(r) { r.floor('food'); r.rows(['dinertable'], 4, 4, 0, 1); r.edge(['pottedpalm', 'vending', 'lemonpot', 'floorlamp'], 0.7, 2); if (r.w > 11 && r.d > 11) r.scatter(['grandpiano'], 1); },
  pool(r) { r.floor('pool'); r.water(3, 3, r.w - 6, r.d - 6); r.set('divingboard', (r.w >> 1), 1, 0); for (const s of [2, 3]) r.line(s, ['lounger', 'pottedpalm', 'lounger'], 0.3, 1); r.line(1, ['pottedpalm', 'sofa', 'lemonpot'], 0.5, 1); },
  arcade(r) { r.floor('arcade'); r.edge(['arcadered', 'arcadeblue', 'arcadered', 'arcadeblue', 'vending'], 0.18); r.rows(['pooltable', 'pooltable', 'arcadeblue'], 4, 4, 0, 3); },
  gallery(r) { r.floor('gallery'); r.edge(['painting1', 'painting2', 'painting3'], 0.2, 1); if (r.w > 9 && r.d > 7) r.mid('dinosaur', r.w >= r.d ? 0 : 2); else r.rows(['vaseplinth', 'sculpture', 'vaseplinth'], 3, 3, 0, 3); r.scatter(['sculpture', 'vaseplinth', 'bench'], 3); },
  aquarium(r) { r.floor('aquarium'); if (Math.min(r.w, r.d) > 7) r.mid('bigtank'); r.edge(['fishtank'], 0.12, 1); r.scatter(['bench'], 2); },
  servers(r) { r.floor('servers'); r.rows(['serverrack'], 1, 3, 0, 1); r.line(1, ['battery', 'console', 'watercooler'], 0.4); },
  gym(r) { r.floor('gym'); r.line(0, ['treadmill'], 0.15, 1); r.line(1, ['weights', 'watercooler', 'weights'], 0.3, 1); for (const s of [2, 3]) r.line(s, ['weights', 'punchbag'], 0.4, 1); r.scatter(['punchbag', 'punchbag'], 2); if (r.w > 11 && r.d > 11) r.perch(r.w >> 1, r.d >> 1, 'hotel'); },
  shop(r) { r.floor('shop'); r.edge(['shopshelf', 'shopshelf', 'clothesrack', 'mannequin'], 0.2); r.rows(['clothesrack', 'shopshelf', 'mannequin'], 3, 3, 0, 2); r.set('till', r.w - 2, r.d - 2); },
  studio(r) { r.floor('studio'); if (r.d > 8) r.deck(1, 1, r.w - 2, 4, 1, 'arcade', 1); r.set('newsdesk', (r.w >> 1) - 1, 1); r.scatter(['tvcamera', 'tvcamera', 'stagelight', 'stagelight'], 4); r.edge(['stagelight', 'bigscreen', 'sofa', 'pottedpalm'], 0.6, 1); },
  lobby(r) { r.floor('lobby'); r.set('reception', (r.w >> 1) - 1, 1); r.edge(['pottedpalm', 'sofa', 'sofa', 'lemonpot', 'floorlamp'], 0.5, 1); if (Math.min(r.w, r.d) > 8) r.mid('fountain'); r.scatter(['coffeetable', 'sofa'], 3); },
  lounge2(r) { r.floor('hotel'); if (Math.min(r.w, r.d) > 9) r.deck(3, 3, r.w - 6, r.d - 6, -1, 'meeting', 1); r.edge(['sofa', 'pottedpalm', 'vending', 'lemonpot', 'bookcase', 'floorlamp'], 0.4, 1); r.scatter(['sofa', 'coffeetable', 'grandpiano'], 4); },
};
FILL.lounge2.at = 1;

// ---- the moon-base
const WIDE = 6, DECKS = ['yard', 'yard', 'dome', 'green', 'science', 'living', 'hangar', 'works', 'mixed'];
const PARTS = { science: ['lab', 'control', 'stars', 'lab'], living: ['bunks', 'mess', 'lounge', 'bunks'], works: ['engine', 'store', 'engine', 'suits'], mixed: ['lab', 'bunks', 'store', 'suits', 'mess', 'green', 'lounge', 'control', 'stars'] };
const WHOLE = new Set(['yard', 'dome', 'green', 'hangar']);
const from = (seed, c, axis) => { const r = Math.floor(c / 3), k = c - r * 3; return r * R - 3 + (k ? k * 21 + (k === 2 ? 1 : 0) + Math.floor(hash(seed, c, axis, 91) * 3) - 1 : 0); };
const levelOf = (seed, i, j) => clamp(Math.floor(2.6 + 2.5 * noise(seed + 1, i * 0.41 + 0.3, j * 0.41 + 0.6) + 0.9 * noise(seed + 2, i * 0.93 + 0.2, j * 0.93 + 0.4)), 0, 6);
const typeOf = (seed, i, j) => { const rx = Math.floor(i / 3), rz = Math.floor(j / 3), k = (j - rz * 3) * 3 + i - rx * 3, d = DECKS.map((t, n) => [hash(seed, rx * 9 + n, rz, 93), t]).sort((a, b) => a[0] - b[0]).map((e) => e[1]); if (!rx && !rz) { const p = d.indexOf('dome'); [d[4], d[p]] = [d[p], d[4]]; } return d[k]; };

function moonbase(seed, rx, rz) {
  const S = new Sheet(0), xs = [], zs = []; for (let k = 0; k < 5; k++) { xs.push(from(seed, rx * 3 + k, 1) - rx * R); zs.push(from(seed, rz * 3 + k, 2) - rz * R); }
  let n = 0; const roll = () => hash(seed, rx * 977 + n++, rz, 94), lanes = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { // corridors, climbing or falling at their far ends
    const i = rx * 3 + a, j = rz * 3 + b, X = xs[a], Z = zs[b], U = xs[a + 1] - X, V = zs[b + 1] - Z, L = levelOf(seed, i, j), ends = [levelOf(seed, i, j + 1) - L, levelOf(seed, i + 1, j) - L];
    S.carve(X + 1, Z + 1, 4, 4, L, SURF.corridor); for (const [ox, oz, w, d] of [[0, 1, 1, 4], [5, 1, 1, 4], [1, 0, 4, 1], [1, 5, 4, 1]]) S.carve(X + ox, Z + oz, w, d, L, SURF.corridor);
    for (const down of [1, 0]) { const len = down ? V : U, rise = ends[down ? 0 : 1]; for (let t = WIDE; t < len; t++) for (let s = 1; s < 5; s++) { const x = X + (down ? s : t), z = Z + (down ? t : s), q = t - len + Math.abs(rise) * 2; if (!inside(x, z)) continue; S.carve(x, z, 1, 1, L, SURF.corridor); if (rise && q >= 0) { const k = at(x, z); S.h[k] = rise > 0 ? L + q * 0.5 : L - (q + 1) * 0.5; S.shape[k] = 1 + (down ? 1 : 0) + (rise < 0 ? 2 : 0) + (s === 2 || s === 3 ? 0 : 4); S.keep[k] = 2; S.surf[k] = SURF.deck; } } lanes.push([X, Z, down, len - Math.abs(rise) * 2]); }
  }
  for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
    const i = rx * 3 + a, j = rz * 3 + b, x = xs[a] + WIDE, z = zs[b] + WIDE, w = xs[a + 1] - x, d = zs[b + 1] - z, L = levelOf(seed, i, j), type = typeOf(seed, i, j), colour = Math.floor(hash(seed, i, j, 95) * 4), add = (x, z, w, d, t) => { const r = new Room(S, x, z, w, d, L, t, roll); S.carve(x, z, w, d, L, 0); S.rooms.push(r); return r; };
    for (let u = x - 1; u <= x + w; u++) for (let v = z - 1; v <= z + d; v++) if (inside(u, v)) S.col[at(u, v)] = colour;
    if (WHOLE.has(type)) { add(x, z, w, d, type).home = !rx && !rz && a === 1 && b === 1; continue; }
    const list = PARTS[type].map((t) => [roll(), t]).sort((p, q) => p[0] - q[0]).map((e) => e[1]), cut = (n) => 6 + Math.floor(roll() * (n - 12)), p = cut(w), q = cut(d);
    if (type === 'mixed' || roll() < 0.35) { add(x, z, p, q, list[0]); add(x + p + 1, z, w - p - 1, q, list[1]); add(x, z + q + 1, p, d - q - 1, list[2]); add(x + p + 1, z + q + 1, w - p - 1, d - q - 1, list[3]); } else if (roll() < 0.5) { add(x, z, p, d, list[0]); add(x + p + 1, z, w - p - 1, d, list[1]); } else { add(x, z, w, q, list[0]); add(x, z + q + 1, w, d - q - 1, list[1]); }
  }
  const out = (r) => r?.type === 'yard'; S.link(roll, (r, to) => (out(r) || out(to) ? 4 : 3)); windows(S, roll, (r) => out(r) || r.type === 'dome' || r.type === 'green', 0.14);
  for (const r of S.rooms) FILL[r.type](r);
  // along the corridors: pots, tanks and benches by the walls, and lights in the floor
  for (const [X, Z, down, last] of lanes) { for (let t = 7; t < last - 1; t += 3) S.put('floorlight', X + (down ? 3 : t + 0.5), Z + (down ? t + 0.5 : 3), down ? 0 : PI / 2); for (const s of [1, 4]) for (let t = 7 + Math.floor(roll() * 3); t < last - 1; t += 3 + Math.floor(roll() * 4)) { const x = X + (down ? s : t), z = Z + (down ? t : s); if (!inside(x, z) || S.busy[at(x, z)] || S.map[at(x, z)] !== 5) continue; S.busy[at(x, z)] = 1; const r = roll(); S.put(r < 0.3 ? 'moonpot' : r < 0.45 ? 'oxytank' : r < 0.6 ? 'locker' : r < 0.72 ? 'cargo' : r < 0.84 ? 'aquaglobe' : r < 0.93 ? 'barrels' : 'foodmachine', x + 0.5, z + 0.5, down ? (s === 1 ? PI / 2 : -PI / 2) : s === 1 ? 0 : PI); } }
  S.raise('m'); return S.done();
}
// some walls have windows: all those beside a room that `bright` picks out, and a few of the rest
function windows(S, roll, bright, chance) { const lit = new Set(); for (const r of S.rooms) if (bright(r)) for (let u = r.x - 1; u <= r.x + r.w; u++) for (let v = r.z - 1; v <= r.z + r.d; v++) if (inside(u, v)) lit.add(at(u, v)); for (let i = 0; i < R * R; i++) if (S.map[i] === 1 && (lit.has(i) || roll() < chance)) S.map[i] = 2; }

// ---- the skyscraper
export const FLOORS = 40, APART = 2;                                // how many floors, and how many squares of land lie between one and the next
export const floorOf = (z) => clamp(Math.floor(z / (R * APART)) + 1, 1, FLOORS), floorZ = (f) => (f - 1) * R * APART;
// what the floors are, dealt out in a different order in every skyscraper. rooms: the kinds of room, the big one first; col: the colour of the walls
export const LEVELS = {
  lobby: { name: 'The lobby', short: 'Lobby', big: 'lobby', rooms: ['lounge2', 'shop', 'office', 'food'], col: 0 }, office: { name: 'The offices', short: 'Offices', big: 'office', rooms: ['office', 'meeting', 'office', 'lounge2'], col: 1 }, garden: { name: 'The hanging garden', short: 'Garden', big: 'garden', rooms: ['nook', 'garden', 'food', 'lounge2'], col: 2 }, library: { name: 'The library', short: 'Library', big: 'library', rooms: ['library', 'meeting', 'library', 'lounge2'], col: 3 }, hotel: { name: 'The hotel', short: 'Hotel', big: 'lounge2', rooms: ['hotel', 'hotel', 'hotel', 'food'], col: 4 }, food: { name: 'The restaurants', short: 'Food', big: 'food', rooms: ['kitchen', 'food', 'kitchen', 'nook'], col: 4 },
  pool: { name: 'The swimming pools', short: 'Pools', big: 'pool', rooms: ['gym', 'pool', 'lounge2', 'food'], col: 1 }, arcade: { name: 'The arcade', short: 'Arcade', big: 'arcade', rooms: ['arcade', 'arcade', 'food', 'shop'], col: 3 }, gallery: { name: 'The museum', short: 'Museum', big: 'gallery', rooms: ['gallery', 'library', 'gallery', 'shop'], col: 0 }, aquarium: { name: 'The aquarium', short: 'Fish', big: 'aquarium', rooms: ['aquarium', 'aquarium', 'pool', 'shop'], col: 1 }, servers: { name: 'The machine rooms', short: 'Machines', big: 'servers', rooms: ['servers', 'office', 'servers', 'meeting'], col: 2 }, gym: { name: 'The gym', short: 'Gym', big: 'gym', rooms: ['gym', 'pool', 'gym', 'lounge2'], col: 0 }, shop: { name: 'The shops', short: 'Shops', big: 'shop', rooms: ['shop', 'shop', 'food', 'shop'], col: 4 }, studio: { name: 'The television studios', short: 'Studios', big: 'studio', rooms: ['studio', 'office', 'studio', 'lounge2'], col: 3 }, roof: { name: 'The roof garden', short: 'Roof', big: 'garden', rooms: ['nook'], col: 2 },
};
export function levelsOf(seed) { const mid = Object.keys(LEVELS).filter((k) => k !== 'lobby' && k !== 'roof'), out = ['lobby']; for (let round = 0; out.length < FLOORS - 1; round++) out.push(...mid.map((t, i) => [hash(seed, round, i, 96), t]).sort((a, b) => a[0] - b[0]).map((e) => e[1])); out.length = FLOORS - 1; out.push('roof'); for (let i = 1; i < FLOORS; i++) if (out[i] === out[i - 1]) [out[i], out[i + 1]] = [out[i + 1], out[i]]; return out; }
const BASE = 4, O = 8, PLATE = 48;                                   // the height floors are drawn at, and where the building stands in its square
// where the stairs and elevators are, the same on every floor
export const STAIR_UP = [O + 17, O + 14], STAIR_DOWN = [O + 29, O + 14], CABINS = [[O + 20, O + 17], [O + 26, O + 17]];

function outside(seed, rx, rz) { // the street round the foot of the skyscraper
  const S = new Sheet(BASE); S.map.fill(6); S.built.fill(1); let n = 0; const roll = () => hash(seed, rx * 31 + n++, rz, 97);
  for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) { const X = x + rx * R - 32, Z = z + rz * R - 32, d = Math.max(Math.abs(X + 0.5), Math.abs(Z + 0.5)), i = at(x, z); S.surf[i] = d < 29 ? SURF.pave : d < 34 ? SURF.street : d < 36 ? SURF.pave : LAWN; if (d >= 29 && d < 34) S.h[i] -= 0.12; if (d >= 62) S.surf[i] = VOID; else if (((d > 26 && d < 28) || (d > 37 && d < 60)) && !(x % 5) && !(z % 5)) S.put(roll() < 0.5 ? 'planetree' : roll() < 0.5 ? 'blossom' : 'streetlamp', x + 0.5, z + 0.5, roll() * 6); }
  return S;
}
function emptiness(floor, seed) { const S = new Sheet(BASE - FACADE); S.map.fill(6); S.built.fill(1); S.surf.fill(VOID); return S; }
// The very top: a little library built on the roof. One book on its back shelf is not a book, and behind it a ladder goes up to the secret store.
const NOOK = [O + 18, O + 1, 12, 8];
function study(S) { // its walls and door, before the walls are raised
  const [x, z, w, d] = NOOK; S.carve(O + 15, O + 1, 18, 11, BASE, SURF.roof, 1); for (let u = x - 1; u <= x + w; u++) for (let v = z - 1; v <= z + d; v++) if (u < x || v < z || u === x + w || v === z + d) { const i = at(u, v); S.map[i] = v >= z && (u + v) % 3 === 0 && v < z + d ? 2 : 1; S.h[i] = BASE; S.col[i] = 3; }
  S.carve(x, z, w, d, BASE, SURF.library, 1); S.door({ side: 1, x: O + 23, z: z + d, along: [1, 0] });
}
function shelves(S, roll) {
  const [x, z, w, d] = NOOK, r = new Room(S, x, z, w, d, BASE, 'study', roll); for (const a of [5, 6]) S.busy[at(x + a, z)] = 1; for (const a of [1, 3, 7, 9]) r.set('bookcase', a, 0); r.set('floorlamp', 0, 0); r.set('floorlamp', 11, 0);
  for (const s of [2, 3]) for (const b of [2, 4]) r.set('bookcase', s === 2 ? 0 : w - 1, b, s); r.set('readingtable', 2, 4); r.set('readingtable', 8, 4); r.set('pottedpalm', 1, d - 1); r.set('pottedpalm', w - 2, d - 1);
  S.marks = [{ x: x + 5, z, type: 'book', to: [28, 33 + floorZ(FLOORS + 1), BASE] }];
}
export const inStore = (theme, z) => theme === 'skyscraper' && z > FLOORS * APART * R;
function store(seed) {
  const S = emptiness(), x = 25, z = 25, w = 14, d = 11; let n = 0; const roll = () => hash(seed, n++, 41, 99); S.bare = true;
  for (let k = 0; k < 16; k++) { const a = Math.floor(roll() * 62) + 1, b = Math.floor(roll() * 62) + 1; if (a < x - 5 || b < z - 5 || a > x + w + 4 || b > z + d + 4) S.put('cloud', a, b, Math.floor(roll() * 4) * (PI / 2), 0.8 + roll() * 0.7); }
  for (let v = z - 1; v <= z + d; v++) for (let u = x - 1; u <= x + w; u++) { const i = at(u, v); S.map[i] = (u + v) % 4 ? 1 : 2; S.h[i] = BASE; S.built[i] = 0; S.col[i] = 3; }
  const r = new Room(S, x, z, w, d, BASE, 'store', roll); r.floor('library', 1); S.rooms.push(r); r.patch(3, 3, 8, 6, 'gild', 1); r.patch(4, 4, 6, 4, 'hotel', 1);
  for (let a = 4; a < 10; a++) S.busy[at(x + a, z + 2)] = 1; for (const a of [1, 2]) S.busy[at(x + a, z + 8)] = 1;
  for (const [t, a, b, s] of [['bookcase', 1, 0, 0], ['shopshelf', 4, 0, 0], ['shopshelf', 6, 0, 0], ['shopshelf', 8, 0, 0], ['bookcase', 11, 0, 0], ['vaseplinth', 0, 2, 0], ['sculpture', 0, 4, 2], ['aquaglobe', 0, 6, 0], ['vaseplinth', 13, 2, 0], ['sculpture', 13, 4, 3], ['fishtank', 13, 6, 3], ['floorlamp', 3, 1, 0], ['floorlamp', 10, 1, 0], ['pottedpalm', 13, 10, 0], ['pottedpalm', 5, 10, 0], ['sofa', 8, 10, 1]]) r.set(t, a, b, s);
  S.marks = [{ x: 31, z: 27, type: 'counter' }, { x: 26, z: 33, type: 'ladder', to: [O + 24, O + 3 + floorZ(FLOORS), BASE] }]; S.raise('t'); return S.done();
}
// ---- the prison planet of Saturn: a crag among the rings, with a landing, a hall of empty cells, and the round arena where Kaiwan is held
function prison(seed, rx, rz) {
  const S = emptiness(); let n = 0; const roll = () => hash(seed, rx * 57 + n++, rz, 101); S.bare = true;
  if (Math.abs(rx) < 3 && Math.abs(rz) < 3) for (let k = 0; k < 26; k++) { const x = Math.floor(roll() * 62) + 1, z = Math.floor(roll() * 62) + 1; if (rx || rz || Math.hypot(x - 32, z - 16) > 19 && (Math.abs(x - 32) > 16 || z < 30)) S.put(roll() < 0.5 ? 'ringrock1' : 'ringrock2', x, z, roll() * 6, 0.5 + roll() * 1.1); }
  if (rx || rz) return S;
  const lay = (x, z, surf) => { const i = at(x, z); S.map[i] = 5; S.h[i] = BASE; S.surf[i] = SURF[surf]; S.built[i] = 0; S.keep[i] = 1; }, wall = (x, z, bars) => { const i = at(x, z); S.map[i] = bars ? 2 : 1; S.h[i] = BASE; S.built[i] = 0; };
  for (let z = 0; z < R; z++) for (let x = 0; x < R; x++) { const a = Math.hypot(x - 32, z - 16), b = Math.hypot(x - 31.5, z - 54); if (a < 13.4) lay(x, z, a < 1.6 || (a > 5 && a < 6) || a > 12.4 ? 'gild' : a > 9.4 && a < 10.4 ? 'dusk' : 'arena'); else if (b < 7) lay(x, z, b > 5.8 ? 'gild' : 'slate'); }
  for (let z = 31; z <= 47; z++) for (let x = 21; x <= 42; x++) wall(x, z); for (let z = 32; z <= 46; z++) for (let x = 28; x <= 35; x++) lay(x, z, x > 30 && x < 33 ? 'dusk' : 'slate');
  for (let x = 30; x <= 33; x++) for (const z of [28, 29, 30, 31, 47]) lay(x, z, 'gild');
  for (const [k, z] of [32, 37, 42].entries()) for (const s of [0, 1]) { for (let v = z; v < z + 4 + (k === 2); v++) { for (let u = 22; u < 27; u++) lay(s ? 63 - u : u, v, 'cell'); wall(s ? 36 : 27, v, true); } const gap = z + 1 + ((k + s) % 2); for (const v of [gap, gap + 1]) lay(s ? 36 : 27, v, 'cell'); // the bars are broken here
    const u = s ? 41 : 22; S.put('cot', u + 0.5, z + 1.5, s ? -PI / 2 : PI / 2); S.put('shackles', s ? 39.5 : 24.5, z + 0.32, 0); }
  for (let k = 0; k < 12; k++) if (k !== 0) { const a = (k * PI) / 6; S.put('chainpillar', 32.5 + Math.sin(a) * 12.1, 16.5 + Math.cos(a) * 12.1, a + PI); }
  for (const [x, z] of [[28.5, 32.6], [35.5, 32.6], [28.5, 46.4], [35.5, 46.4], [27, 51], [37, 51], [28.5, 58.5], [35.5, 58.5], [28.6, 29.9], [35.4, 29.9]]) if (S.open(Math.floor(x), Math.floor(z))) S.put('starlamp', x, z, 0);
  S.begin = [32, 54]; S.raise('s'); return S.done();
}
function skyscraper(seed, rx, rz) {
  if (rx === 0 && rz === FLOORS * APART) return store(seed); const f = rz / APART + 1, real = rx === 0 && Number.isInteger(f) && f >= 1 && f <= FLOORS; if (!real) return Math.abs(rx) < 2 && Math.abs(rz) < 2 ? outside(seed, rx, rz).done() : emptiness().done();
  const S = f === 1 ? outside(seed, 0, 0) : emptiness(), all = levelsOf(seed), type = all[f - 1], T = LEVELS[type]; let n = 0; const roll = () => hash(seed, f * 131 + n++, 5, 98);
  const box = (x, z, w, d, L, surf, keep) => S.carve(O + x, O + z, w, d, L, surf, keep), room = (x, z, w, d, t) => { const r = new Room(S, O + x, O + z, w, d, BASE, t, roll); r.S.carve(r.x, r.z, w, d, BASE, 0); S.rooms.push(r); return r; };
  if (f > 1) { // the sky outside: clouds, and lower down the roofs of other buildings
    for (let k = 0; k < 14; k++) { const x = Math.floor(roll() * 62) + 1, z = Math.floor(roll() * 62) + 1; if (x < O - 3 || z < O - 3 || x > O + PLATE + 2 || z > O + PLATE + 2) S.put(f < 14 && roll() < 0.6 ? (roll() < 0.5 ? 'farroof1' : 'farroof2') : 'cloud', x, z, Math.floor(roll() * 4) * (PI / 2), 0.8 + roll() * 0.7); }
  }
  for (let z = 0; z < PLATE; z++) for (let x = 0; x < PLATE; x++) { const i = at(O + x, O + z), e = !x || !z || x === PLATE - 1 || z === PLATE - 1; S.map[i] = e && (x + z) % 6 ? 2 : 1; S.h[i] = BASE; S.surf[i] = SURF.hall; S.col[i] = T.col; S.built[i] = 0; }
  const roof = type === 'roof', W = 10 + Math.floor(roll() * 3), E = 34 + Math.floor(roll() * 3); // the two long corridors begin here, four tiles wide
  if (roof) { // no rooms up here: one great garden under the sky
    for (const [x, z, w, d, t] of [[1, 1, 14, 46, 'garden'], [33, 1, 14, 46, 'garden'], [15, 30, 18, 17, 'pad'], [15, 1, 18, 11, 'study']]) { const r = new Room(S, O + x, O + z, w, d, BASE, t, roll); S.carve(r.x, r.z, w, d, BASE, 0); S.rooms.push(r); } box(15, 20, 18, 10, BASE, SURF.roof, 0);
  } else {
    box(W + 3, 20, E - W - 2, 8, BASE, SURF[type === 'lobby' ? 'marble' : 'hall'], 0);
    const corner = [roll() < 0.35, roll() < 0.35, roll() < 0.5, roll() < 0.5]; // where a corridor stops short, a big corner room takes its place
    for (const [x, a, b] of [[W, corner[0], corner[2]], [E, corner[1], corner[3]]]) { const top = a ? 13 : 1, end = b ? 32 : 46; box(x, top, 4, end - top + 1, BASE, SURF.hall, 1); }
    const list = [], next = () => { if (!list.length) list.push(...T.rooms.map((t) => [roll(), t]).sort((p, q) => p[0] - q[0]).map((e) => e[1])); return list.pop(); };
    const strip = (x, w, z0, z1) => { let z = z0; while (z1 - z + 1 >= 6) { let d = 7 + Math.floor(roll() * 5); if (z1 - z + 1 - d < 8) d = z1 - z + 1; room(x, z, w, d, next()); z += d + 1; } };
    strip(1, W - 2, corner[0] ? 13 : 1, corner[2] ? 32 : 46); strip(E + 5, 42 - E, corner[1] ? 13 : 1, corner[3] ? 32 : 46);
    if (corner[0]) room(1, 1, W + 3, 11, next()); if (corner[1]) room(E, 1, 47 - E, 11, next()); if (corner[2]) room(1, 34, W + 3, 13, next()); if (corner[3]) room(E, 34, 47 - E, 13, next());
    room(W + 5, 1, E - W - 6, 11, S.rooms.some((r) => ['nook', 'garden'].includes(r.type)) ? next() : 'nook'); const big = room(W + 5, 29, E - W - 6, 18, T.big); if (!['garden', 'pool', 'gym', 'aquarium', 'gallery', 'library'].includes(T.big)) big.tower = 'lift';
  }
  // the core: stairs up, two elevators, stairs down
  for (let z = 13; z < 20; z++) for (let x = 16; x < 32; x++) { const i = at(O + x, O + z); S.map[i] = 1; S.h[i] = BASE; S.surf[i] = SURF.hall; }
  const flight = (x, up) => { box(x, 14, 2, 2, BASE + (up ? 2 : -2), SURF.deck); for (let k = 0; k < 4; k++) { box(x, 19 - k, 2, 1, up ? BASE + k * 0.5 : BASE - (k + 1) * 0.5, SURF.deck, 2); for (const q of [0, 1]) S.shape[at(O + x + q, O + 19 - k)] = up ? 8 : 6; } };
  const spot = (x, z, type, tx, tz, ty) => S.lifts.push({ x, z, type, to: [tx, tz, ty] });
  if (f < FLOORS) { flight(17, true); spot(...STAIR_UP, 'stairs', STAIR_DOWN[0], STAIR_DOWN[1] + floorZ(f + 1), BASE - 2); } if (f > 1) { flight(29, false); spot(...STAIR_DOWN, 'stairs', STAIR_UP[0], STAIR_UP[1] + floorZ(f - 1), BASE + 2); }
  for (const [x, z] of CABINS) { S.carve(x, z, 2, 2, BASE, SURF.lift); for (const q of [0, 1]) { const i = at(x + q, z + 2); S.map[i] = 3; S.surf[i] = SURF.lift; } S.doors.push([x + 1, z + 2.5, 0, 5]); S.lifts.push({ x, z, type: 'lift', to: [x, z, BASE] }); for (const q of [0, 1]) for (const r of [3, 4]) S.busy[at(x + q, z + r)] = 2; }
  for (let z = 14; z < 17; z++) for (let x = 20; x < 28; x++) S.map[at(O + x, O + z)] = 7; for (let z = 17; z < 19; z++) for (const x of [23, 24]) S.map[at(O + x, O + z)] = 7;
  const thick = []; for (let z = 12; z < 20; z++) for (let x = 14; x < 35; x++) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if ([[0, 0], [a, 0], [0, b], [a, b]].every(([u, v]) => [1, 2].includes(S.map[at(O + x + u, O + z + v)]) && z + v > 11 && z + v < 20)) { thick.push(at(O + x, O + z)); break; } for (const i of thick) S.map[i] = 7; // where walls would stand several deep, solid masonry
  for (const [i] of [...S.map.entries()].filter((e) => e[1] === 7)) { S.built[i] = 1; S.h[i] = BASE + 1.9; S.surf[i] = SURF.roof; }
  if (roof) study(S);
  if (!roof) { S.link(roll); for (const r of S.rooms) for (let u = r.x - 1; u <= r.x + r.w; u++) for (let v = r.z - 1; v <= r.z + r.d; v++) if (S.map[at(u, v)] === 1 && !((u + v) % 3) && ['garden', 'nook', 'pool', 'aquarium', 'office', 'meeting'].includes(r.type)) S.map[at(u, v)] = 2; }
  for (const r of S.rooms) { if (r.type === 'pad') { r.floor('roof'); r.mark('helipad', r.w / 2, r.d / 2 + 1); r.set('helicopter', (r.w >> 1) - 2, (r.d >> 1) - 1); r.line(1, ['watertank', 'lemonpot'], 0.5, 2); } else if (r.type === 'study') shelves(S, roll); else FILL[r.type](r); }
  // the hall, and things along the corridors
  const hall = new Room(S, O + (roof ? 15 : W + 4), O + 20, roof ? 18 : E - W - 4, 8, BASE, 'hall', roll); hall.any = (l) => l[Math.floor(roll() * l.length)]; hall.line(1, type === 'lobby' ? ['reception', 'pottedpalm', 'lemonpot'] : ['pottedpalm', 'sofa', 'vending', 'lemonpot'], 0.4, 1);
  if (!roof) for (const x of [W, E]) for (const s of [0, 3]) for (let z = 2 + Math.floor(roll() * 3); z < 46; z += 3 + Math.floor(roll() * 4)) { const u = O + x + s, v = O + z, i = at(u, v); if (S.map[i] !== 5 || S.busy[i] || S.surf[i] !== SURF.hall || S.map[at(u + (s ? 1 : -1), v)] > 2) continue; S.busy[i] = 1; S.put(hall.any(['pottedpalm', 'pottedpalm', 'watercooler', 'vending', 'floorlamp', 'vaseplinth', 'lemonpot', 'filing']), u + 0.5, v + 0.5, s ? -PI / 2 : PI / 2); }
  S.raise('t'); for (const [x] of CABINS) S.put('liftsign', x + 1, O + 19.5, 0); if (f < FLOORS) S.put('signup', O + 18, O + 20.02, 0); if (f > 1) S.put('signdown', O + 30, O + 20.02, 0); const digits = String(f); [...digits].forEach((c, k) => S.put('num' + c, O + 24 + (k - (digits.length - 1) / 2) * 0.72, O + 19.5, 0)); return S.done();
}
export const makeIndoors = (seed, rx, rz, theme) => (theme === 'moonbase' ? moonbase : theme === 'saturn' ? prison : skyscraper)(seed, rx, rz);
