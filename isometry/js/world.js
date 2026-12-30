// Keeps the land around the player loaded, and answers "how high is the ground here?" and "is something in the way?"
import { C, DEEP, BUILT, DUG, floorAt } from './land.js';
import { KINDS, K } from './kinds.js';
import { withSites } from './sites.js';
import { FIRE, CHEST, BOOK, LADDER, COUNTER, SPOT } from './spots.js';

// furniture that can be used: what it is for, the words over it, and how high up they go. `lie` and `sit`: how someone rests on it (see `Game.rest`)
export const USE = {
  till: { what: 'mall', label: 'Shop', y: 1.3 }, clothesrack: { what: 'mall', label: 'Clothes', y: 1.5 }, mannequin: { what: 'mall', label: 'Clothes', y: 1.7 }, shopshelf: { what: 'mall', home: 1, label: 'Things for your home', y: 1.7 }, vending: { what: 'vending', label: 'Vending machine', y: 1.9 },
  // the city's stores and carts, used from the street (see STALLS in items.js), and what else can be used there. side, front: where the door is; there is another at the back. only: the one world it works in
  ...Object.fromEntries(Object.entries({ books: 'Books', pizza: 'Pizza', candy: 'Candy', cafe: 'Café', hats: 'Hats', shoes: 'Shoes', tools: 'Tools', bakery: 'Bakery', icecream: 'Ice cream', grocer: 'Grocer', arcade: 'Arcade' }).map(([k, label], i) => [k, { what: k === 'arcade' ? 'arcade' : 'stall', shop: k, only: 'city', side: i < 7 ? 1.26 : 1.76, front: 2.05, r: 0.35, half: 0.25, label, y: 1.2 }])),
  hotdogcart: { what: 'stall', shop: 'hotdogcart', only: 'city', label: 'Hot dogs', y: 1.9 }, icecreamcart: { what: 'stall', shop: 'icecreamcart', only: 'city', label: 'Ice cream', y: 1.9 }, newsstand: { what: 'stall', shop: 'newsstand', only: 'city', label: 'Newsstand', y: 1.9 },
  dumpster: { what: 'search', only: 'city', label: 'Search the dumpster', y: 1.1 }, crates: { what: 'search', only: 'city', label: 'Search the crates', y: 1.1 }, litterbin: { what: 'search', only: 'city', label: 'Search the bin', y: 0.9 }, fountain: { what: 'wish', only: 'city', label: 'Make a wish, 1 coin', y: 1.9 },
  // the suburbs. verb: the word on the button. A ride has a second kind, without its moving part, for while someone is on it (see RIDES in kinds.js)
  ...Object.fromEntries(Object.entries({ cornershop: ['Corner shop', 1.76, 2.05], diner: ['Diner', 1.76, 2.05], laundry: ['Laundry', 1.76, 2.05], school: ['School', 0, 2.55], firestation: ['Fire station', 2.75, 2.55] }).map(([k, [label, side, front]]) => [k, { what: 'stall', shop: k, side, front, r: 0.35, half: k === 'school' ? 0.5 : 0.25, label, y: 1.2 }])),
  swings: { what: 'ride', verb: 'Play', label: 'Swing', y: 1.7 }, slide: { what: 'ride', verb: 'Play', label: 'Go down the slide', y: 1.4 }, seesaw: { what: 'ride', verb: 'Play', label: 'Seesaw', y: 1 }, roundabout: { what: 'ride', verb: 'Play', label: 'Go for a spin', y: 1 }, paddlingpool: { what: 'ride', verb: 'Splash', label: 'Splash about', y: 0.9 },
  sandpit: { what: 'search', verb: 'Dig', r: 0.85, label: 'Dig in the sandpit', y: 0.6 }, letterbox: { what: 'search', verb: 'Look', label: 'Look in the letterbox', y: 1 }, birdbath: { what: 'tip', verb: 'Drop in', label: 'Drop in a coin', y: 1 }, barbecue: { what: 'cook', verb: 'Cook', label: 'Barbecue', y: 1.2 }, doghouse: { what: 'call', verb: 'Call', label: 'Call the dog', y: 1.2 },
  // the moon-base. turned: lying across it, not along it
  ...Object.fromEntries(Object.entries({
    foodmachine: { what: 'stall', shop: 'foodmachine', label: 'Food machine', y: 1.9 }, suitrack: { what: 'stall', shop: 'suitrack', label: 'Space suits', y: 1.8 }, holotable: { what: 'stall', shop: 'holotable', label: 'Hologram table', y: 1.8 }, labbench: { what: 'search', verb: 'Search', label: 'Search the lab bench', y: 1.2 }, locker: { what: 'search', label: 'Search the locker', y: 1.8 }, cargo: { what: 'search', label: 'Search the cargo', y: 1.3 },
    telescope: { what: 'gaze', verb: 'Look', label: 'Telescope', y: 2.1 }, console: { what: 'scan', verb: 'Scan', label: 'Scan for treasure', y: 1.4 }, bunk: { what: 'rest', pose: 'bunk', turned: 1, label: 'Lie down', y: 1.9 }, podchair: { what: 'rest', pose: 'pod', label: 'Sit down', y: 1.3 },
  }).map(([k, u]) => [k, { ...u, only: 'moonbase' }])),
  // the wild worlds: hollow logs and the like, and what sites.js puts there. The trader's goods are STALLS['trader_' and the world's name]
  hollowlog: { what: 'search', only: 'plain', label: 'Look in the hollow log', y: 0.9 }, ribs: { what: 'search', only: 'desert', label: 'Search the giant ribs', y: 1 }, meteorite: { what: 'search', only: 'moon', label: 'Search the meteorite', y: 0.9 }, claypot: { what: 'search', verb: 'Smash', label: 'Smash the urn', y: 0.9 }, crashedprobe: { what: 'search', label: 'Search the crashed probe', y: 1.7 },
  tradertent: { what: 'stall', shop: 'trader', label: 'Traveling trader', y: 2.1 }, cairn: { what: 'stack', verb: 'Add', label: 'Add a stone for luck, 1 flint', y: 1.2 }, hotspring: { what: 'rest', pose: 'bathe', label: 'Sit in the hot spring', y: 1 }, scrollstand: { what: 'read', verb: 'Read', label: 'An old scroll', y: 1.2 }, oldforge: { what: 'temper', verb: 'Heat', label: 'Heat your weapon', y: 1.8 },
  bench: { what: 'rest', pose: 'bench', wide: 0.26, label: 'Sit down', y: 0.9 }, cafetable: { what: 'rest', pose: 'stool', wide: 0.45, inward: 1, label: 'Sit down', y: 0.9 },
  lounger: { what: 'rest', pose: 'lounge', label: 'Lie down', y: 1 }, hotelbed: { what: 'rest', pose: 'lie', wide: 0.42, label: 'Lie down', y: 1.2 }, sofa: { what: 'rest', pose: 'sit', wide: 0.365, label: 'Sit down', y: 1.2 },
};
const key = (a, b) => a + ',' + b;
export class World {
  constructor(view, makeWorker) { this.view = view; this.makeWorker = makeWorker; this.map = new Map(); this.asked = new Map(); this.inbox = []; this.seed = null; }
  open(seed, dug = [], theme = 'plain', door = false) {
    this.view.clear(); if (this.gone) for (const c of this.map.values()) this.gone(c); this.map.clear(); this.asked.clear(); this.inbox = []; this.seed = seed | 0; this.theme = theme; this.run = (this.run || 0) + 1;
    if (!this.worker) { this.worker = this.makeWorker(); this.worker.onmessage = ({ data }) => { if (data.ready !== undefined) { if (data.ready === this.run) this.ready?.(data.start); } else if (data.run === this.run) this.got(data); }; this.worker.onerror = (e) => this.fail?.(e); }
    return new Promise((ok) => { this.ready = ok; this.worker.postMessage({ seed: this.seed, run: this.run, theme, door, dug }); });
  }
  // a finished chunk: a newer drawing of the same chunk takes the older one's place in the queue
  got(c) { const i = this.inbox.findIndex((o) => o.cx === c.cx && o.cz === c.cz); if (i >= 0) this.inbox[i] = c; else this.inbox[c.redo ? 'unshift' : 'push'](c); }
  // Ask for what is near, nearest first, a few at a time; take in at most one finished chunk a frame.
  update(x, z, all = false) {
    const r = (this.view.land || this.view.reach) + 7, cx = Math.floor(x / C), cz = Math.floor(z / C), n = Math.ceil(r / C) + 1, want = [];
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      const u = cx + a, v = cz + b, d = Math.hypot(Math.max(0, Math.abs((u + 0.5) * C - x) - C / 2), Math.max(0, Math.abs((v + 0.5) * C - z) - C / 2));
      if (d < r && !this.map.has(key(u, v)) && !this.asked.has(key(u, v))) want.push([d, u, v]);
    }
    want.sort((p, q) => p[0] - q[0]); for (const [, u, v] of want) { if (this.asked.size >= (all ? 99 : 4)) break; this.asked.set(key(u, v), 1); this.worker.postMessage({ cx: u, cz: v }); }
    for (let k = all ? 6 : 1; k > 0 && this.inbox.length; k--) this.take(this.inbox.shift());
    if (!this.inbox.length) for (const [id, c] of this.map) if (Math.hypot((c.cx + 0.5) * C - x, (c.cz + 0.5) * C - z) > r + C * 1.8) { this.gone?.(c); this.view.drop(id); this.map.delete(id); break; }
    return want.length + this.asked.size + this.inbox.length;
  }
  take(c) {
    c.inst = withSites(this.seed, this.theme, c); const id = key(c.cx, c.cz), again = this.map.has(id); this.asked.delete(id); if (again) this.view.drop(id); const solid = [], fruit = [], doors = [], trees = [], uses = [], rocks = [], own = new Map(); // own: the things that can be broken or felled, by their place in the list
    for (let i = 0; i < c.inst.length; i += 7) { // rocks that have been broken up, and urns that have been smashed
      const k = KINDS[c.inst[i]]; if (!k.rubble && k.name !== 'claypot') continue; const x = c.inst[i + 1], z = c.inst[i + 3], at = Math.floor(x) + ',' + Math.floor(z); if (!k.rubble) { if (this.spent?.(at)) c.inst[i] = K.potshards; continue; } if (this.broken?.(at)) { c.inst[i] = K[k.rubble]; continue; }
      const t = { rock: k.name, id: at, chunk: id, i, x, z, y: c.inst[i + 2], size: c.inst[i + 5], r: k.r * c.inst[i + 5], left: k.rubble }; rocks.push(t); own.set(i, t);
    }
    for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]], u = USE[k.name]; if (!u || (u.only && u.only !== this.theme)) continue; const x = c.inst[i + 1], z = c.inst[i + 3], t = c.inst[i + 4], s = Math.sin(t), q = Math.cos(t); for (const w of u.front ? [1, -1] : [1]) { const a = (u.side || 0) * w, b = (u.front || 0) * w; uses.push({ chunk: id, i, r: k.r, half: k.half || 0, ...u, ...(u.shop === 'trader' && { shop: 'trader_' + this.theme }), name: k.name, id: Math.floor(x) + ',' + Math.floor(z), x: x + a * q + b * s, y0: c.inst[i + 2], z: z - a * s + b * q, turn: w > 0 ? t : t + Math.PI }); if (k.name === 'claypot') own.set(i, uses.at(-1)); } }
    for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]]; if (!k.fruit) continue; const x = c.inst[i + 1], z = c.inst[i + 3], at = Math.floor(x) + ',' + Math.floor(z), bare = !!this.picked?.(at); fruit.push({ id: at, chunk: id, i, x, z, y: c.inst[i + 2], r: k.r * c.inst[i + 5], gives: k.fruit, tall: !!k.r && !k.top, full: c.inst[i], bare }); if (bare) c.inst[i] = K[k.name + 'Bare']; }
    // trees, some of them already felled
    for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]]; if (!k.wood) continue; const x = c.inst[i + 1], z = c.inst[i + 3], s = c.inst[i + 5], at = Math.floor(x) + ',' + Math.floor(z), f = fruit.find((q) => q.i === i), t = { id: at, chunk: id, i, x, z, y: c.inst[i + 2], turn: c.inst[i + 4], size: s, r: k.r * s, full: f ? f.full : c.inst[i], fruit: f, cut: !!this.felled?.(at) }; trees.push(t); own.set(i, t); if (t.cut) { c.inst[i] = K.stump; if (f) f.gone = true; } }
    this.view.add(c);
    for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]], o = own.get(i); if (o) o.at = solid.length; if (k.door) doors.push({ x: c.inst[i + 1], z: c.inst[i + 3], y: c.inst[i + 2], along: Math.abs(Math.sin(c.inst[i + 4])) < 0.5, lift: k.name === 'liftdoor', open: false }); if (!k.r) continue; const x = c.inst[i + 1], z = c.inst[i + 3], s = c.inst[i + 5], t = c.inst[i + 4], top = k.top ? c.inst[i + 2] + k.top * s : 999; if (k.half) for (const e of [-1, 0, 1]) solid.push(x + Math.cos(t) * k.half * e * s, z - Math.sin(t) * k.half * e * s, k.r * s, top); else solid.push(x, z, k.r * s, top); }
    for (let i = 0; i < c.spots.length; i += SPOT) if (c.spots[i] === FIRE || c.spots[i] === CHEST) solid.push(c.spots[i + 1] + 0.5, c.spots[i + 2] + 0.5, 0.41, c.spots[i + 3] + (c.spots[i] === FIRE ? 0.45 : 0.6));
    const wide = { [BOOK]: [0, 1], [LADDER]: [0.5], [COUNTER]: [-0.45, 0.5, 1.45] }; for (let i = 0; i < c.spots.length; i += SPOT) for (const a of wide[c.spots[i]] || []) solid.push(c.spots[i + 1] + 0.5 + a, c.spots[i + 2] + 0.5, 0.45, 999);
    this.map.set(id, { cx: c.cx, cz: c.cz, h: c.h, shape: c.shape, kind: c.kind, surf: c.surf, solid, fruit, trees, rocks, firm: c.firm, spots: c.spots, doors, uses });
    if (!again) this.arrived?.(this.map.get(id));
  }
  // the fruit on one plant is picked, or has grown back
  strip(f, bare) { f.bare = bare; if (!f.gone) this.view.swap?.(f.chunk, f.i, bare ? K[KINDS[f.full].name + 'Bare'] : f.full); }
  // the moving part of a ride is taken away while someone is on it, and put back after
  ride(u, on) { if (this.map.has(u.chunk)) this.view.swap?.(u.chunk, u.i, K[u.name + (on ? 'On' : '')]); }
  // a tree comes down and leaves a stump, or has grown again
  fell(t, cut) {
    t.cut = cut; t.cuts = 0; const f = t.fruit; if (f) f.gone = cut; const kind = cut ? K.stump : f?.bare ? K[KINDS[t.full].name + 'Bare'] : t.full, k = KINDS[kind], s = this.map.get(t.chunk)?.solid; if (s) { s[t.at + 2] = k.r * t.size; s[t.at + 3] = k.top ? t.y + k.top * t.size : 999; } this.view.swap?.(t.chunk, t.i, kind);
  }
  // a rock or an urn is broken for good: nothing is in the way there any more
  smash(t, left) { const s = this.map.get(t.chunk)?.solid; if (s) s[t.at] = s[t.at + 1] = 1e9; t.gone = true; for (const u of this.map.get(t.chunk)?.uses || []) if (u.i === t.i) u.gone = true; this.view.swap?.(t.chunk, t.i, K[left]); }
  tile(x, z) { const u = Math.floor(x), v = Math.floor(z), cx = Math.floor(u / C), cz = Math.floor(v / C), c = this.map.get(key(cx, cz)); if (!c) return null; const i = (v - cz * C) * C + u - cx * C; return { h: c.h[i], shape: c.shape[i], kind: c.kind[i], surf: c.surf[i] }; }
  // the sliding door that stands here, if there is one
  door(x, z) { const cx = Math.floor(x / C), cz = Math.floor(z / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const d of this.map.get(key(cx + a, cz + b))?.doors || []) if (Math.abs(x - d.x) < (d.along ? 1 : 0.5) && Math.abs(z - d.z) < (d.along ? 0.5 : 1)) return d; return null; }
  floor(x, z) { const t = this.tile(x, z); return t ? floorAt(t, x - Math.floor(x), z - Math.floor(z)) : null; }
  // how far off the ground as drawn is, looking from x, y, z along dx, dy, dz; null if there is none within `far`
  probe(...a) { return this.view.probe ? this.view.probe(...a) : null; }
  // ground the player may not enter: too deep, not loaded yet
  shut(x, z) { const t = this.tile(x, z); return !t || t.kind >= DEEP; }
  // 0 can be dug, 1 too firm, 2 already dug, 3 something is standing on it
  soil(x, z) {
    const u = Math.floor(x), v = Math.floor(z), cx = Math.floor(u / C), cz = Math.floor(v / C), c = this.map.get(key(cx, cz)); if (!c) return 1; const f = c.firm[(v - cz * C) * C + u - cx * C]; if (f) return f;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const s = this.map.get(key(cx + a, cz + b))?.solid; if (s) for (let i = 0; i < s.length; i += 4) if (Math.hypot(s[i] - u - 0.5, s[i + 1] - v - 0.5) < s[i + 2] + 0.3) return 3; } return 0;
  }
  // lower one tile, then have the chunks it touches redrawn
  dig(x, z) {
    const u = Math.floor(x), v = Math.floor(z), cx = Math.floor(u / C), cz = Math.floor(v / C), c = this.map.get(key(cx, cz)), i = (v - cz * C) * C + u - cx * C; c.h[i] -= DUG; c.firm[i] = 2;
    const near = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) near.add(key(Math.floor((u + a) / C), Math.floor((v + b) / C)));
    for (const id of near) { const [p, q] = id.split(',').map(Number); this.worker.postMessage({ cx: p, cz: q, dig: u + ',' + v, redo: this.map.has(id) }); if (!this.map.has(id)) this.asked.set(id, 1); }
  }
  // push a circle out of any trees and rocks, a little at a time; low ones can be jumped over
  clear(p, r) {
    const cx = Math.floor(p.x / C), cz = Math.floor(p.z / C); let hit = false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const c = this.map.get(key(cx + a, cz + b)); if (!c) continue; const s = c.solid;
      for (let i = 0; i < s.length; i += 4) { if (p.air && p.y > s[i + 3] - 0.3) continue; const dx = p.x - s[i], dz = p.z - s[i + 1], m = r + s[i + 2], d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-9) { const d = Math.sqrt(d2), k = Math.min(m - d, 0.16) / d; p.x += dx * k; p.z += dz * k; hit = true; } }
    }
    return hit;
  }
}
