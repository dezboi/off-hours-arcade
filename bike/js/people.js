// The people at the corner store and the school: where they are and where they are going. Nothing here is drawn. Places are feet along the lot (u) and back from the middle of the street (v).
import { STORE, HOME, inLot, houses, links, NODES, SIGNS_OUT, TOYS, START, FIRST, along, clear } from './streets.js';
const { hypot, atan2, max, min, PI } = Math, DOOR = [0, 71];
// way: places walked to in turn and then back again; null in the way means a wait, out of sight if it is at the door. Without a way they stand where they are and face look.
const FOLK = { store: [
  { look: 0, way: [[-37, 54], [-24, 50], [-5, 62], DOOR], wait: 7 }, { look: 1, way: [[35, 54], [22, 49], [4, 62], DOOR], wait: 9, cart: true, start: 2 },
  { look: 2, way: [[-31, 15], [-29, 40], [-7, 61], DOOR], wait: 8, start: 1 }, { look: 3, way: [[-33, 14], [-31, 42], [-9, 64], DOOR], wait: 8, start: 1, small: true },
  { look: 4, way: [[-50, 14.5], [50, 14.5]], wait: 2 }, { look: 5, way: [[31, 15], [29, 38], [6, 60], DOOR], wait: 12, start: 3 },
  { look: 6, at: [-19, 65], to: [-14.5, 66] }, { look: 7, at: [-14.5, 66], to: [-19, 65] }, { look: 8, at: [17, 66.5], to: [10, 40] }, { look: 9, at: [44, 53], to: [47, 56] }],
  school: [ // children off the bus and in from the street, two running about, three talking by the bicycles, and grown-ups at the door and going by
    { look: 2, small: true, way: [[-12, 34], [-6, 50], DOOR], wait: 6 }, { look: 7, small: true, way: [[-15, 37], [-9, 53], DOOR], wait: 7, start: 1 }, { look: 5, small: true, way: [[31, 15], [26, 40], [6, 60], DOOR], wait: 9 }, { look: 10, small: true, way: [[34, 14], [29, 42], [8, 62], DOOR], wait: 9, start: 1 },
    { look: 11, small: true, run: true, way: [[-46, 46], [-20, 54], [-44, 64], [-24, 43]], wait: 0.4 }, { look: 13, small: true, run: true, way: [[-46, 46], [-20, 54], [-44, 64], [-24, 43]], wait: 0.4, start: 1 },
    { look: 14, small: true, at: [44, 54], to: [41, 57] }, { look: 8, small: true, at: [40.5, 54.5], to: [43, 57] }, { look: 1, small: true, at: [43, 58.5], to: [42, 54] }, { look: 9, at: [-10, 66], to: [0, 50] }, { look: 6, at: [10, 66.5], to: [0, 50] }, { look: 4, way: [[-50, 14.5], [50, 14.5]], wait: 2 }] };
export class Crowd {
  constructor() { this.all = STORE ? (FOLK[STORE.kind] ?? []).map((f) => { const p = { f, i: f.start ?? 0, dir: 1, rest: 0, step: 0, going: false, inside: false }; [p.u, p.v] = f.at ?? f.way[p.i]; if (f.at) p.h = atan2(f.to[1] - p.v, f.to[0] - p.u); else p.h = 0; this.place(p); return p; }) : []; }
  place(p) { Object.assign(p, STORE.at(p.u, p.v)); p.a = STORE.turn(p.h); }
  step(dt, kid) {
    for (const p of this.all) { const { f } = p; if (!f.way) continue; if (p.rest > 0) { p.rest -= dt; p.going = false; continue; } p.inside = false;
      const [tu, tv] = f.way[p.i], d = hypot(tu - p.u, tv - p.v); if (d < 0.6) { if (p.i === 0 && p.dir < 0 || p.i === f.way.length - 1 && p.dir > 0) { p.dir *= -1; p.rest = f.wait; p.inside = f.way[p.i] === DOOR; } p.i = max(0, min(f.way.length - 1, p.i + p.dir)); continue; }
      const du = (tu - p.u) / d, dv = (tv - p.v) / d, X = STORE.at(p.u + du * 4, p.v + dv * 4); if (hypot(X.x - kid.x, X.z - kid.z) < 5) { p.going = false; continue; } // lets the bicycle by
      const s = min(d, (f.run ? 9 : 4.6) * dt); p.u += du * s; p.v += dv * s; p.step += s; p.going = true; p.h = atan2(dv, du); this.place(p); }
  }
  get blocks() { return this.all.filter((p) => !p.inside); }
}

// The neighbors: on porches, out walking, and children playing in front yards. They come and go only while the kid cannot see them, like the creature, and are gone wherever it is close. Any the kid is looking at when it gets close go indoors.
// Each group has who (the people) and may have a ball. Empty chairs and balls stay behind.
const near = (a, b) => hypot(a.x - b.x, a.z - b.z);
export class Neighbors {
  constructor() {
    this.groups = []; let n = 0; const open = (pts, r) => pts.every((p) => clear(p.x, p.z, 1) && !inLot(p.x, p.z, 8) && !(STORE?.kind === 'park' && near(p, STORE.front) < 260) && near(p, START) > 26 && near(p, FIRST) > 24 && [...SIGNS_OUT, ...TOYS].every((s) => near(s, p) > r)), add = (kind, who, more = {}) => this.groups.push({ kind, who: who.map((w) => ({ f: { look: n++, small: kind === 'tag' || kind === 'catch', sit: kind === 'porch' }, step: 0, going: false, y: 0.05, ...w })), here: true, hid: 0, t: n * 1.7, ...more });
    for (const h of houses) { if (h === HOME.h) continue; const c = Math.cos(h.a), s = Math.sin(h.a), at = (x, z) => ({ x: h.x + c * x - s * z, z: h.z + s * x + c * z }), out = h.a - PI / 2, k = h.paper === undefined ? h.look % 9 : h.paper % 2; // a house's front is toward -z; out is the way it faces
      if (k < 3) { const who = (k ? [-10.4] : [-10.4, -14.6]).map((x) => ({ ...at(x, -14.6), a: out })); if (open(who, 4)) add('porch', who, { paper: h.paper }); }
      else if (k < 5) { const ring = Array.from({ length: 12 }, (_, i) => at(-9 + Math.cos(i * PI / 6) * 8, -21 + Math.sin(i * PI / 6) * 4.4)); if (open(ring, 4)) add('tag', [{}, {}], { ring: (t) => at(-9 + Math.cos(t) * 8, -21 + Math.sin(t) * 4.4) }); }
      else if (k < 6) { const [p, q] = [at(-17, -21), at(2, -21)]; if (open([p, q, at(-8, -21)], 4)) { const a = atan2(q.z - p.z, q.x - p.x); add('catch', [{ ...p, a }, { ...q, a: a + PI }], { ball: { ...at(-8, -23), y: 0 }, rest: at(-8, -23) }); } } }
    // Walkers keep to a stretch of sidewalk with nothing standing on it, and turn back at its ends.
    links.forEach((list, i) => { for (const l of list) { if (l.to < i) continue; const long = hypot(NODES[l.to][0] - NODES[i][0], NODES[l.to][1] - NODES[i][1]); for (const side of [13, -13, 15.8, -15.8]) { let from = 24, best = null; for (let d = 24; d <= long - 20; d += 3) { const p = along(i, l, d, side); if (!p || !open([p], 3.4) || d + 3 > long - 20) { if (d - from > 66 && (!best || d - from > best[1] - best[0])) best = [from, d - 3]; from = d + 3; } }
      if (best && (i + l.to + (side > 0)) % 2 === 0) { const [a, b] = best; add('walk', [{ d: a + (b - a) * ((n * 0.37) % 1), dir: n % 2 ? 1 : -1 }], { way: (d) => along(i, l, d, side), a, b }); break; } } } });
    // On the paper route they go in one by one as the papers go out (late: how much of the route each one sees). Someone is at the first three houses; by the time the kid gets to the others, nobody is.
    this.groups.forEach((g, i) => { g.late = g.paper === undefined ? 0.1 + 0.6 * ((i * 0.618) % 1) : g.paper < 3 ? (g.paper + 0.6) / 6 : (g.paper - 1.4) / 6; this.act(g, 0, { x: 1e6, z: 1e6 }); });
  }
  // Going indoors, in plain sight: up from the chair or off the sidewalk, to the nearest front door, by its front walk.
  leave(g, dt) {
    let left = 0; for (const p of g.who) { if (!p.to) { const doors = houses.filter((h) => h !== HOME.h).map((h) => { const c = Math.cos(h.a), s = Math.sin(h.a), at = (x, z) => ({ x: h.x + c * x - s * z, z: h.z + s * x + c * z }); return { door: at(-6, -13.4), walk: at(-6, -27) }; }).sort((a, b) => near(a.door, p) - near(b.door, p)), d = doors[0]; p.was = { x: p.x, z: p.z, a: p.a, sit: p.f.sit }; p.f.sit = false; p.to = g.kind === 'walk' ? [d.walk, d.door] : [d.door]; }
      const q = p.to[0]; if (!q) { p.inside = true; p.going = false; continue; } left++; const d = near(p, q), go = (p.f.small ? 9 : 6) * dt; if (d <= go) { Object.assign(p, { x: q.x, z: q.z }); p.to.shift(); continue; } Object.assign(p, { x: p.x + (q.x - p.x) / d * go, z: p.z + (q.z - p.z) / d * go, a: atan2(q.z - p.z, q.x - p.x), going: true }); p.step += go; }
    if (g.ball) Object.assign(g.ball, g.rest, { y: 0 }); if (!left) { this.vanish(g); g.indoors = true; }
  }
  vanish(g) { g.here = false; if (g.ball) Object.assign(g.ball, g.rest, { y: 0 }); for (const p of g.who) if (p.was) { const { sit, ...at } = p.was; Object.assign(p, at, { inside: false, going: false, to: null, was: null }); p.f.sit = sit; } g.leaving = false; }
  act(g, dt, kid) { g.t += dt;
    if (g.kind === 'tag') g.who.forEach((p, i) => { const t = g.t * 1.15 + i * 2.3 + Math.sin(g.t * 0.9 + i) * 0.35, q = g.ring(t), r = g.ring(t + 0.05); Object.assign(p, q, { a: atan2(r.z - q.z, r.x - q.x), going: true }); p.step += 7.5 * dt; });
    if (g.kind === 'catch') { const u = g.t % 3.2, back = u >= 1.6, k = min(1, (u % 1.6) / 1.05), [p, q] = back ? [g.who[1], g.who[0]] : g.who; Object.assign(g.ball, { x: p.x + (q.x - p.x) * (0.1 + 0.8 * k), z: p.z + (q.z - p.z) * (0.1 + 0.8 * k), y: 3 + 5 * Math.sin(PI * k) }); }
    if (g.kind === 'walk') { const [p] = g.who, ahead = g.way(p.d + p.dir * 4); p.going = !(ahead && near(ahead, kid) < 5); if (p.going) { p.d += p.dir * 4.4 * dt; p.step += 4.4 * dt; } if (p.d > g.b) p.dir = -1; if (p.d < g.a) p.dir = 1; const q = g.way(p.d); Object.assign(p, { x: q.x, z: q.z, a: q.a + (p.dir < 0 ? PI : 0) }); }
  }
  // Nobody is about near the creature, nobody at all once it is close to the kid, and on the way home (left) nobody except around the store. On the paper route left is how much of it is done.
  lonely(g, it, kid, left) { const [p] = g.who; if (STORE?.kind === 'park' ? left : STORE ? left && near(p, STORE.front) > 220 : left > g.late) return true; // nobody is ever placed near the park
    if (it.phase === 'home') return near(it, p) < 160; if (it.phase === 'stalking') return near(it, kid) < 80 || near(it, p) < 130; return it.phase === 'second' && near(it, p) < 110; }
  step(dt, kid, sight, it, left) {
    this.company = false; for (const g of this.groups) { const seen = g.who.some((p) => sight.figure(p.x, p.z)); g.hid = seen ? 0 : g.hid + dt; const gone = this.lonely(g, it, kid, left);
      if (g.here) { if (seen) this.company = true; if (gone && seen && (it.phase === 'home' || it.phase === 'stalking' && near(it, kid) < 95)) g.leaving = true; if (gone && g.hid > 0.4) this.vanish(g); else if (g.leaving) this.leave(g, dt); else this.act(g, dt, kid); } else if (!gone && !seen && near(g.who[0], kid) > 145) { g.here = true; g.indoors = false; } }
  }
  get blocks() { return this.groups.flatMap((g) => (g.here ? g.who : [])); }
  far(kid) { let d = 1e9; for (const g of this.groups) if (g.here && g.who[0].f.small) d = min(d, near(g.who[0], kid)); return d; } // how far off the nearest children playing are
}
