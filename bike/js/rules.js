// The rules of the test ride, with nothing drawn: what the kid can see, how the bicycle moves, and what the creature does.
import { NODES, links, along, fromRoad, turnTo, solid, SIGNS_OUT, TOYS, OUT, HOME, FIRST, LAMPS, ROAD, WALK, clear, bumps, cars, inLot, sheltered, SAFE } from './streets.js';
const { hypot, abs, cos, sin, max, min, atan2, PI } = Math;
export const SIGHT = { half: 66 * PI / 180, far: 125, late: false, dark: 48, pool: 24 }; // how far to each side, and how far ahead, the kid sees. In the evening (late): only as far as dark, and whatever stands in the pool of light under a street light

// How far a look from x z toward dx dz gets before a house or hedge stops it.
function reach(list, x, z, dx, dz, far) { let best = far;
  for (const b of list) { const c = cos(b.a), s = sin(b.a), px = (x - b.x) * c + (z - b.z) * s, pz = -(x - b.x) * s + (z - b.z) * c, vx = dx * c + dz * s, vz = -dx * s + dz * c; let t0 = 0, t1 = best;
    for (const [p, v, h] of [[px, vx, b.hx], [pz, vz, b.hz]]) { if (abs(v) < 1e-9) { if (abs(p) > h) t1 = -1; continue; } const a = (-h - p) / v, e = (h - p) / v; t0 = max(t0, min(a, e)); t1 = min(t1, max(a, e)); } if (t0 <= t1) best = min(best, t0); }
  return best; }
export class Sight {
  constructor() { this.near = []; this.rays = new Float32Array(720); }
  aim(x, z, a) { Object.assign(this, { x, z, a }); this.near = solid.filter((b) => hypot(b.x - x, b.z - z) < SIGHT.far + 24); this.lamps = SIGHT.late ? LAMPS.filter((l) => hypot(l.x - x, l.z - z) < SIGHT.far + SIGHT.pool) : null; }
  sweep() { for (let i = 0; i < 720; i++) { const t = i / 720 * 2 * PI - PI; this.rays[i] = reach(this.near, this.x, this.z, cos(t), sin(t), SIGHT.far); } return this.rays; }
  point(x, z) { const dx = x - this.x, dz = z - this.z, d = hypot(dx, dz); if (d < 0.1) return true; return d < SIGHT.far && (!this.lamps || d < SIGHT.dark || this.lamps.some((l) => hypot(l.x - x, l.z - z) < SIGHT.pool)) && abs(turnTo(this.a, atan2(dz, dx))) < SIGHT.half && reach(this.near, this.x, this.z, dx / d, dz / d, d) > d - 0.5; }
  figure(x, z) { const d = hypot(x - this.x, z - this.z) || 1, u = -(z - this.z) / d * 2.4, v = (x - this.x) / d * 2.4; return this.point(x, z) || this.point(x + u, z + v) || this.point(x - u, z - v); } // any part of a figure
}

// Bike trouble: now and then a tire goes flat or the chain slips off, and the bicycle coasts to a stop. A flat can be ridden on, very slowly; without its chain the bicycle will not go at all.
// Fixing it takes strokes of the pump, or a steady hand on the chain, and only works standing still and not looking over the shoulder. What has been done so far is never lost.
export const LIMP = 4.5, STROKES = 10, STROKE = 0.42, CHAIN = 4.2; // feet a second on a flat; pushes of the pump and the seconds each takes; seconds to put the chain back on
export class Trouble {
  constructor(luck = Math.random) { this.luck = luck; this.kind = null; this.next = 300 + luck() * 380; this.turn = luck() < 0.5 ? 0 : 1; this.stroke = 0; this.done = 0; this.fixing = false; this.count = 0; }
  get hold() { return this.kind === 'chain' || (this.kind && !this.stopped) || this.fixing; } // no pedaling
  // work: the button, held or just pressed. Returns what just happened: flat, chain, stroke or fixed.
  step(dt, kid, it, work, far = 1e9) {
    if (!this.kind) { const away = it.phase === 'waiting' || (it.phase === 'stalking' && hypot(it.x - kid.x, it.z - kid.z) > 110); if (kid.rolled < this.next || kid.v < 13 || !away || far < 90 || kid.look > 0.3 || (it.left && it.alone < 5) || fromRoad(kid.x, kid.z) > ROAD || inLot(kid.x, kid.z, 70)) return null;
      this.kind = this.turn++ % 2 ? 'chain' : 'flat'; Object.assign(this, { done: 0, stroke: 0, stopped: false, since: 0, came: false }); this.count++; kid.trouble = this; return this.kind; }
    this.since += dt; if (kid.v < 0.3) this.stopped = true; const still = kid.v < 0.3 && kid.look < 0.5; let what = null; this.fixing = false;
    if (this.kind === 'flat') { if (this.stroke > 0) { this.fixing = true; this.stroke -= dt; if (this.stroke <= 0) this.done += 1 / STROKES; } else if (work && still) { this.fixing = true; this.stroke = STROKE; what = 'stroke'; } }
    else if (work && still) { this.fixing = true; this.done += dt / CHAIN; }
    if (this.done > 0.999) { this.kind = null; this.fixing = false; kid.trouble = null; this.next = kid.rolled + 650 + this.luck() * 500; return 'fixed'; }
    if (this.stopped && !this.came && it.phase === 'waiting' && this.since > 3.2 && !(it.left && it.alone < 5)) this.came = it.behind(kid); // and this is when it comes
    return what;
  }
}
// Panic: while the bicycle is broken down and the creature is close, the kid can toss it to the ground and run home, sprinting at first. It comes at the same pace as ever, by the same rules, a little quicker than the kid can run. The trip is off, and the bicycle stays where it fell.
export const RUN = 11.5, SPRINT = 20, BURST = 2.2, NEAR = 78; // feet a second on foot; the same at first, and for how many seconds before it eases off; how close it is when the button shows
export const scared = (kid, it, trouble, was) => !!trouble.kind && !kid.foot && trouble.stopped && it.phase === 'stalking' && !it.caught && hypot(it.x - kid.x, it.z - kid.z) < NEAR * (was ? 1.4 : 1);
export function panic(kid, it, trouble, errand) {
  Object.assign(trouble, { kind: null, fixing: false, stroke: 0, next: Infinity }); Object.assign(kid, { trouble: null, foot: 0.001, left: { x: kid.x, z: kid.z, h: kid.h }, v: 0 }); errand.i = errand.stops.length - 1; it.lurk = false;
}
export class Kid {
  constructor(at = OUT) { Object.assign(this, { x: at.x, z: at.z, h: at.a, v: 0, want: at.a, look: 0, lean: 0, rolled: 0, trouble: null }); }
  // go: how hard to pedal, 0 to 1. want: the way to go. back: looking over the shoulder.
  step(dt, { go = 0, want = this.h, back = false }, blocks = []) {
    this.want = want; this.look += max(-dt * 9, min(dt * 9, (back ? PI : 0) - this.look));
    if (this.foot) this.foot += dt; const top = (this.foot ? RUN + (SPRINT - RUN) * max(0, min(1, BURST + 1 - this.foot)) : inLot(this.x, this.z) ? 15 : fromRoad(this.x, this.z) > ROAD + 6.5 ? 11 : 22) * go * (back ? this.foot ? 0.55 : 0.45 : 1) * (this.trouble?.hold ? 0 : 1), slow = this.trouble?.kind === 'flat' ? LIMP : 99, aim = min(top, slow); this.v += max((this.trouble ? -7 : -26) * dt, min((this.foot ? 34 : 13) * dt, aim - this.v)); // with something wrong it coasts to a stop
    if (!go && this.v < 0.3) this.v = 0;
    const d = turnTo(this.h, want), turn = this.v > 0.4 ? max(-2.9, min(2.9, d * 7)) * min(1, 0.35 + this.v / 10) : 0; this.h += abs(turn * dt) > abs(d) ? d : turn * dt; this.lean += (turn * this.v * 0.011 - this.lean) * min(1, dt * 8);
    this.x += cos(this.h) * this.v * dt; this.z += sin(this.h) * this.v * dt; this.rolled += this.v * dt;
    const bump = (px, pz) => { const along = px * cos(this.h) + pz * sin(this.h); this.x += px; this.z += pz; if (along < 0) this.v *= max(0, 1 - dt * 5); };
    for (const b of bumps) { const w0 = b.hx + b.hz + 4; if (abs(b.x - this.x) > w0 || abs(b.z - this.z) > w0) continue; const c = cos(b.a), s = sin(b.a), u = (this.x - b.x) * c + (this.z - b.z) * s, w = -(this.x - b.x) * s + (this.z - b.z) * c, ox = b.hx + 2.2 - abs(u), oz = b.hz + 2.2 - abs(w); if (ox <= 0 || oz <= 0) continue;
      if (ox < oz) { const m = ox * Math.sign(u || 1); bump(m * c, m * s); } else { const m = oz * Math.sign(w || 1); bump(-m * s, m * c); } }
    for (const b of blocks) { const dx = this.x - b.x, dz = this.z - b.z, l = hypot(dx, dz) || 1; if (l < 3.6) bump(dx / l * (3.6 - l), dz / l * (3.6 - l)); }
    const r = fromRoad(this.x, this.z); if (r > 78) { const e = 0.5, gx = fromRoad(this.x + e, this.z) - r, gz = fromRoad(this.x, this.z + e) - r, l = hypot(gx, gz) || 1; bump(-gx / l * (r - 78), -gz / l * (r - 78)); }
  }
}

// A thumb is not exact, so a way that is nearly down a street becomes down that street, easing back to the road if the bicycle has strayed.
// An arrow key points halfway between two streets, so it has a wider catch and keeps to whichever is nearer the way the kid is going.
export function steady(kid, want, key = false) {
  const g = kid.goal; if (g && inLot(g.x, g.z) && inLot(kid.x, kid.z, 8)) { const a = atan2(g.z - kid.z, g.x - kid.x); if (abs(turnTo(want, a)) < (key ? 1 : 0.42)) return a; } // the same help into the store's lot
  if (g?.name === 'home' && !kid.wary && hypot(g.x - kid.x, g.z - kid.z) < 52) { const a = atan2(g.z - kid.z, g.x - kid.x); if (abs(turnTo(want, a)) < (key ? 0.9 : 0.5)) return a; } // and up the driveway
  if (g && g.name !== 'home' && HOME.near(kid.x, kid.z) < 8 && fromRoad(kid.x, kid.z) > 5 && hypot(kid.x - HOME.stop.x, kid.z - HOME.stop.z) < 30) { const a = atan2(HOME.street.z - kid.z, HOME.street.x - kid.x); if (abs(turnTo(want, a)) < (key ? 1.7 : 0.8)) return a; } // and down it at the start
  if (fromRoad(kid.x, kid.z) > WALK + 4) { kid.press = null; return want; }
  if (!key) { kid.press = null; const s = street(kid, want, 0.42); if (!s) return want; const d = turnTo(s.a, want); return s.out + d * max(0, (abs(d) - 0.2) / 0.22); } // a small slip of the thumb is put right, a bigger push moves the bicycle across the street
  // Two arrow keys can mean the same street. The one the kid is riding by keeps to it. Pressing the other one means to turn off: at a corner into the other street, and anywhere else straight the way the key points.
  const s = street(kid, want, 1.3, 0.1), old = kid.press; if (old && abs(turnTo(old.want, want)) < 0.3) old.want = want; else kid.press = { want, off: !!(s && kid.keep && kid.v > 4 && abs(turnTo(kid.h, s.a)) < 0.4 && abs(turnTo(kid.keep.a, s.a)) < 0.4 && abs(turnTo(kid.keep.want, want)) > 0.3), h: kid.h };
  if (kid.press.off) { const other = street(kid, want, 1.3, 0, kid.press.h); if (other) { kid.keep = { want, a: other.a }; kid.press.turned = true; return other.out; }
    if (kid.press.turned) return s ? s.out : want;
    const near = NODES.some(([x, z], n) => { const dx = x - kid.x, dz = z - kid.z; return hypot(dx, dz) < 45 && dx * cos(kid.press.h) + dz * sin(kid.press.h) > 0 && links[n].some((l) => abs(turnTo(want, l.a)) < 1.3 && abs(turnTo(kid.press.h, l.a)) > 0.6); }); return near && s ? s.out : want; }
  if (!s) return want; kid.keep = { want, a: s.a }; return s.out;
}
// The street here that runs nearest to a way, if any is within a given angle of it. not: a way already being ridden, to be left out.
function street(kid, want, within, hold = 0, not = null) {
  let best = within, got = null; for (const [n, list] of links.entries()) for (const l of list) { const [ax, az] = NODES[n], [bx, bz] = NODES[l.to], t = (kid.x - ax) * cos(l.a) + (kid.z - az) * sin(l.a), side = -(kid.x - ax) * sin(l.a) + (kid.z - az) * cos(l.a), turn = abs(turnTo(want, l.a)) + abs(turnTo(kid.h, l.a)) * hold; if (t < -WALK || t > hypot(bx - ax, bz - az) - 4 || abs(side) > WALK + 4 || turn > best || (not !== null && abs(turnTo(not, l.a)) < 0.6)) continue;
    best = turn; const over = abs(side) - 6; got = { a: l.a, out: l.a - (over > 0 ? Math.sign(side) * min(0.5, over * 0.07) : 0) }; }
  return got;
}

// The errand: stops to reach in order, by any way the player likes. way is straight toward the next one.
export class Errand {
  constructor(stops) { this.stops = stops; this.i = 0; }
  get stop() { return this.stops[this.i]; }
  get done() { return this.i >= this.stops.length; }
  look(kid) { const dx = this.stop.x - kid.x, dz = this.stop.z - kid.z; this.far = hypot(dx, dz); this.way = atan2(dz, dx); }
  step(kid) { if (this.done) return false; this.look(kid); if (this.far > (this.stop.r ?? 11)) return false; this.i++; return true; }
}

// A loose ball rolls when the bicycle runs into it.
export class Ball {
  constructor(s) { Object.assign(this, { s, x: s.x, z: s.z, vx: 0, vz: 0, r: 1.1 }); }
  step(dt, kid) { const dx = this.x - kid.x, dz = this.z - kid.z, l = hypot(dx, dz); if (l < 2.8 && kid.v > 1) { const p = kid.v * 1.25; this.vx = cos(kid.h) * p * 0.8 + dx / (l || 1) * p * 0.45; this.vz = sin(kid.h) * p * 0.8 + dz / (l || 1) * p * 0.45; }
    const v = hypot(this.vx, this.vz); if (!v) return 0; const k = max(0, 1 - 7 * dt / v), x = this.x + this.vx * dt, z = this.z + this.vz * dt; if (clear(x, z, 1.2)) { this.x = x; this.z = z; this.vx *= k; this.vz *= k; } else { this.vx *= -0.5; this.vz *= -0.5; } return v * dt; }
}

// The creature. It only ever moves while no part of it, where it is or where it will be, is in the kid's sight.
export const QUICK = 14, TOUCH = 7, GRACE = 1.5, LINGER = 5; // feet a second; how near it comes; how long it waits there, unseen, before it takes the kid; how long a kid can stay in one spot before it comes
const WHERE = [[24, -24, 14, -14], [14, -14], [-27, 27, -14, 14], [9, -9, 14], [-22, 22, 14]], DRIFT = [0, 13, -20, 0, -13, 20]; // feet from the middle of the street: in a yard, on the sidewalk, in the road
export class Creature {
  constructor(turns = 0) { Object.assign(this, { x: FIRST.x, z: FIRST.z, a: FIRST.a + PI, phase: 'first', hid: 0, met: 0, moves: 0 }); this.trail = []; this.at = -1; this.entry = null; this.turns = turns; this.reach = 0; this.caught = false; this.off = 0; }
  step(dt, kid, sight) {
    if (this.caught) return;
    const last = this.trail.at(-1); if (!last || hypot(last[0] - kid.x, last[1] - kid.z) > 3) { this.trail.push([kid.x, kid.z]); if (this.trail.length > 400) { this.trail.shift(); this.at--; } }
    const n = NODES.findIndex((p, i) => links[i].length > 2 && hypot(p[0] - kid.x, p[1] - kid.z) < 34); if (n < 0) this.entry = null; else if (this.entry?.n !== n) this.entry = { n, a: atan2(NODES[n][1] - kid.z, NODES[n][0] - kid.x) };
    this.sight = sight; this.seen = sight.figure(this.x, this.z); this.safe = sheltered(kid.x, kid.z, SAFE); if (this.seen) { this.hid = 0; this.met += dt; this.at = -1; } else this.hid += dt;
    const far = hypot(this.x - kid.x, this.z - kid.z), free = this.hid > 0.3; // the wait lets it fade from view first
    // Among people, nothing happens. It is simply not there any more once it is out of sight, and it takes a while to come back.
    if (this.safe) { this.reach = 0; this.alone = 0; this.left = true; if (free && this.phase !== 'gone') { this.phase = 'gone'; this.x = this.z = 1e5; this.at = -1; this.entry = null; } return; }
    // Some days it is home first, standing in the kid's own safe place (lurk). Riding up to it is the end. Once the kid has seen it there and looks away, it is somewhere nearby instead.
    const own = hypot(HOME.stop.x - kid.x, HOME.stop.z - kid.z);
    if (this.phase === 'home') { if (far < 9) { this.caught = true; return; } if (free && this.met > 0.7 && far < 90) this.slip(kid, sight); return; }
    if (this.lurk && this.homeward && this.phase !== 'first' && free && own > 110 && own < 240 && (far > 50 || this.phase === 'gone') && !sight.figure(HOME.stop.x, HOME.stop.z)) { this.lurk = false; this.move(HOME.stop.x, HOME.stop.z, kid); this.a = OUT.a; Object.assign(this, { phase: 'home', met: 0, at: -1, left: false, reach: 0 }); return; }
    if (this.phase === 'gone') { this.phase = 'waiting'; } if (this.left && this.phase === 'waiting') { this.alone += dt; if (this.alone > 14 && this.onward(kid, sight)) { this.phase = 'second'; this.met = 0; this.left = false; return; } }
    this.reach = !this.seen && !this.company && this.phase === 'stalking' && far < TOUCH + 1.5 ? this.reach + dt : 0; if (this.reach > GRACE) { this.caught = true; return; } // a look back in time stops it, and so does anyone else in view (company)
    // Not met yet, and the kid is riding some other way: it is standing ahead of them on that street instead.
    if (this.phase === 'first' && !this.met && free) { this.astray = fromRoad(kid.x, kid.z) < 8 && kid.v > 8 && abs(turnTo(kid.h, atan2(this.z - kid.z, this.x - kid.x))) > 1.75 ? (this.astray || 0) + dt : 0; if ((this.astray > 0.6 || (far > 230 && kid.v > 8)) && (this.ahead(kid, sight) || this.onward(kid, sight))) this.astray = 0; return; }
    if (this.phase === 'first' && this.met > 0.7) this.phase = 'waiting';
    if (this.phase === 'second') { if (this.met > 0.7) this.phase = 'stalking'; else if (free && far > 150) this.phase = 'waiting'; }
    if (free && (this.phase === 'waiting' || (this.phase === 'stalking' && far > 140)) && this.ahead(kid, sight)) { this.phase = 'second'; this.met = 0; return; }
    // A kid who lingers is come for, from behind, corner or no corner.
    if (!this.spot || hypot(kid.x - this.spot[0], kid.z - this.spot[1]) > 12) { this.spot = [kid.x, kid.z]; this.idle = 0; } else this.idle += dt;
    if (free && this.phase === 'waiting' && this.idle > LINGER && !(this.left && this.alone < 14) && (this.behind(kid) || this.along(kid))) return;
    // The park: it comes in after the kid, once.
    if (!this.parked && free && this.phase === 'waiting' && inLot(kid.x, kid.z, -8) && this.behind(kid)) { this.parked = true; return; }
    if (free && this.phase === 'stalking' && (far > TOUCH || this.at < 0)) this.follow(dt, kid, sight);
  }
  // Out of the kid's safe place, to somewhere close by: not where they are looking, nor where they will be looking when they face forward again.
  slip(kid, sight) {
    let best = null; for (let d = 36; d <= 76; d += 8) for (let k = 1.6; k <= PI; k += 0.1) for (const s of [1, -1]) { const a = kid.h + k * s, x = kid.x + cos(a) * d, z = kid.z + sin(a) * d; if (hypot(x - HOME.stop.x, z - HOME.stop.z) < 30 || sight.figure(x, z) || !this.fits(x, z)) continue;
      const score = abs(d - 48) + (reach(solid, x, z, -cos(a), -sin(a), d) < d - 0.5 ? 200 : 0) + ((this.turns + (s > 0)) % 2) * 6; if (!best || score < best.score) best = { x, z, score }; }
    this.turns++; if (best) { this.move(best.x, best.z, kid); this.trail = [[best.x, best.z], [kid.x, kid.z]]; Object.assign(this, { phase: 'stalking', at: 1, path: [best.x, best.z], ease: 0, off: 0, met: 0 }); return; }
    if (!this.behind(kid)) { this.x = this.z = 1e5; this.phase = 'waiting'; }
  }
  // Further down the street the kid is turning into.
  ahead(kid, sight) {
    if (!this.entry) return false; const { n, a } = this.entry;
    for (const l of links[n]) { const bend = abs(turnTo(a, l.a)); if (bend < 0.6 || bend > 2.5 || abs(turnTo(kid.want, l.a)) > 0.95) continue;
      const sides = WHERE[this.turns % WHERE.length]; for (let d = 60; d < 112; d += 6) for (const side of sides) { const p = along(n, l, d, side); if (!p || sight.figure(p.x, p.z) || !this.fits(p.x, p.z)) continue; this.turns++; this.move(p.x, p.z, kid); return true; } }
    return false;
  }
  // For a ride home with no corner to turn: further along the street the kid is on, too far off to be seen yet.
  onward(kid, sight) {
    let best = null; for (const [n, list] of links.entries()) for (const l of list) { const t = (kid.x - NODES[n][0]) * cos(l.a) + (kid.z - NODES[n][1]) * sin(l.a), side = abs(-(kid.x - NODES[n][0]) * sin(l.a) + (kid.z - NODES[n][1]) * cos(l.a)); if (t < 0 || t > hypot(NODES[l.to][0] - NODES[n][0], NODES[l.to][1] - NODES[n][1]) || side > WALK || abs(turnTo(kid.h, l.a)) > 0.6) continue; if (!best || side < best.side) best = { n, l, t, side }; }
    if (!best) return false; for (let d = 128; d < 170; d += 6) for (const side of WHERE[this.turns % WHERE.length]) { const p = along(best.n, best.l, best.t + d, side); if (!p || sight.figure(p.x, p.z) || !this.fits(p.x, p.z)) continue; this.turns++; this.move(p.x, p.z, kid); return true; } return false;
  }
  // While the kid is stopped, with bike trouble or not, or in the park: back along the way they came, still a good way off, and out of sight.
  behind(kid) {
    for (let i = this.trail.length; i--;) { const [x, z] = this.trail[i], d = hypot(x - kid.x, z - kid.z); if (d < 104) continue; if (d > 138) break; for (const k of [0, 9, -9]) { const X = x + k * sin(kid.h), Z = z - k * cos(kid.h); if (this.sight?.figure(X, Z) || !this.fits(X, Z)) continue; this.move(X, Z, kid); Object.assign(this, { phase: 'stalking', at: -1, met: 0, left: false }); return true; } } return false;
  }
  // The same for a kid who has not ridden far enough to have a way back that long: down the street they are on, from behind them if it can.
  along(kid) {
    const ways = []; for (const [n, list] of links.entries()) for (const l of list) { const dx = kid.x - NODES[n][0], dz = kid.z - NODES[n][1], t = dx * cos(l.a) + dz * sin(l.a), side = abs(-dx * sin(l.a) + dz * cos(l.a)); if (t < 0 || t > hypot(NODES[l.to][0] - NODES[n][0], NODES[l.to][1] - NODES[n][1]) || side > 50) continue; ways.push({ n, l, t, rank: side - abs(turnTo(kid.h, l.a)) * 8 }); }
    ways.sort((a, b) => a.rank - b.rank); for (const { n, l, t } of ways) for (let d = t + 104; d < t + 140; d += 5) for (const side of [0, 9, -9]) { const p = along(n, l, d, side); if (!p || hypot(p.x - kid.x, p.z - kid.z) < 96 || this.sight?.figure(p.x, p.z) || !this.fits(p.x, p.z)) continue;
      const way = []; for (let s = d; s > t; s -= 3) { const q = along(n, l, s); if (!q) break; way.push([q.x, q.z]); } if (way.length < 20) continue; this.trail = [...way, [kid.x, kid.z]]; this.move(p.x, p.z, kid); Object.assign(this, { phase: 'stalking', at: -1, met: 0, left: false }); return true; } return false;
  }
  fits(x, z) { return !sheltered(x, z, SAFE) && clear(x, z, 4) && cars.every((c) => hypot(c.x - x, c.z - z) > max(c.hx, c.hz) + 3) && LAMPS.every((l) => l.wall || hypot(l.x - x, l.z - z) > 3) && [...SIGNS_OUT, ...TOYS].every((s) => hypot(s.x - x, s.z - z) > 6); }
  follow(dt, kid, sight) { // along the way the kid came, off to one side at first, in from there as it gets close
    const T = this.trail; if (this.at < 0) { let best = 1e9; for (let i = T.length; i--;) { const d = hypot(T[i][0] - this.x, T[i][1] - this.z); if (d < best - 0.01) { best = d; this.at = i; } } this.path = [this.x, this.z]; this.ease = 0; this.off = DRIFT[this.turns++ % DRIFT.length]; }
    let go = QUICK * dt, [x, z] = this.path; if (hypot(x - kid.x, z - kid.z) <= TOUCH) return; while (go > 0 && this.at < T.length) { const [tx, tz] = T[this.at], d = hypot(tx - x, tz - z); if (d <= go) { x = tx; z = tz; go -= d; this.at++; } else { x += (tx - x) / d * go; z += (tz - z) / d * go; go = 0; } }
    const d = hypot(x - kid.x, z - kid.z) || 1, w = this.off * (this.ease = min(1, this.ease + dt)) * max(0, min(1, (d - TOUCH) / 24)), ux = -(kid.z - z) / d, uz = (kid.x - x) / d;
    for (const k of [1, 0.6, 0]) { const X = x + ux * w * k, Z = z + uz * w * k; if (k && !this.fits(X, Z)) continue; if (!clear(X, Z, 0.5)) { this.path = [x, z]; return; } if (!sight.figure(X, Z)) { this.path = [x, z]; this.move(X, Z, kid); return; } }
  }
  move(x, z, kid) { this.x = x; this.z = z; this.a = atan2(kid.z - z, kid.x - x); this.moves++; }
}
