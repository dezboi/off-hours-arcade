// The neighborhood the ride is in. Sizes are in feet. Streets are only points and the lines that join them, made up (here) or
// looked up (osm.js). build() sets out the houses, hedges, trees, signs and toys along whichever streets it is given.
export const MADE_UP = { nodes: [[-300, -300], [0, -320], [280, -290], [-310, -50], [-10, -60], [275, -50], [-290, 200], [0, 210], [285, 200], [410, -40], [-150, 245], [15, 335]],
  edges: [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 10], [10, 7], [7, 8], [5, 9], [7, 11]] };
export const ROAD = 11, WALK = 17, END = 25; // from the middle of the street: to the curb, to the far side of the sidewalk; and how wide a dead end is
export const NODES = [], EDGES = [], links = [], houses = [], hedges = [], trees = [], solid = [], SIGNS_OUT = [], TOYS = [], LAMPS = []; // LAMPS: the street lights, which are on in the evening
export const cars = [], bumps = []; // parked cars stop a bicycle but not a look; bumps is everything that stops a bicycle
export let STORE = null, OUT, START, FIRST, STOPS, real = false; // OUT: the top of the kid's own driveway, where the ride starts. START: the spot in the street nearby that the rest is planned from. Then where the creature is first met, the errand's stops, and whether these are real streets
// What Mom needs from the store, a different thing each trip: ordinary at first, then less so.
const WANTED = ['Mom needs a gallon of milk and a loaf of bread from the corner store.', 'Mom is out of eggs. She needs a dozen from the corner store.', 'Mom needs a stick of butter from the corner store. Dinner is already on the stove.',
  'Mom needs birthday candles from the corner store. The cake is already frosted.', 'The dog is out of food. Mom needs a bag from the corner store.', 'Mom needs a can of tomato soup from the corner store. Your brother is home sick.',
  'Mom needs batteries from the corner store. The flashlight is dead again.', 'Mom needs light bulbs from the corner store. The porch light keeps going out.', 'Mom needs tape from the corner store. She\u2019s putting up more flyers.'];
// How Mom ends every errand, a different way each time: ordinary at first, then worried. not: an errand the line does not suit, which gets the next one instead.
export const MOM = [{ say: '\u201cCome straight home,\u201d Mom says, \u201cand don\u2019t dawdle.\u201d' }, { say: '\u201cStraight there and straight back,\u201d Mom says. \u201cNo dawdling.\u201d', not: 'paper' }, { say: '\u201cNo stopping to play,\u201d Mom calls after you. \u201cCome straight home.\u201d' },
  { say: 'Mom points at the clock. \u201cStraight home. Don\u2019t dawdle.\u201d' }, { say: '\u201cCome straight home,\u201d Mom says. Then she says it again.' }, { say: '\u201cDon\u2019t dawdle,\u201d Mom says. \u201cI\u2019ll be watching for you.\u201d' }, { say: 'Mom follows you out to the driveway. \u201cStraight home. Promise me.\u201d' },
  { say: '\u201cDon\u2019t dawdle,\u201d Mom says, \u201cand don\u2019t stop for anyone. Come straight home.\u201d' }, { say: 'Mom holds on to your sleeve a little too long. \u201cCome straight home.\u201d' }, { say: '\u201cIf you hear something behind you, don\u2019t dawdle,\u201d Mom says. \u201cJust come home.\u201d' }];
// The same when it is getting late.
export const DUSK = ['\u201cIt\u2019s getting late,\u201d Mom says. \u201cDon\u2019t dawdle. Come straight home.\u201d', '\u201cLook how dark it\u2019s getting,\u201d Mom says. \u201cStraight home, and no dawdling.\u201d', '\u201cBe home before the street lights come on,\u201d Mom says. Then she looks outside. They\u2019re already on.'];
// And before the park, where she warns of other things.
export const PARK = ['\u201cStay where other kids are playing,\u201d Mom says. \u201cIf nobody\u2019s there, come home.\u201d', '\u201cDon\u2019t stay long,\u201d Mom says. \u201cAnd don\u2019t go off with anyone.\u201d', '\u201cIf anything feels wrong,\u201d Mom says, \u201cyou get on your bike and come home.\u201d', 'Mom stops you at the door. \u201cI don\u2019t like you going there by yourself. Don\u2019t stay long.\u201d'];
// Everything said before a ride. trip, nth, dusk, play: how many store trips, ordinary errands, late trips and visits to the park there have been.
export function tellOf(job, { trip = 0, nth = 0, dusk = 0, play = 0, late = false }) { const t = ERRANDS[job].told, m = MOM[nth % MOM.length]; return `${Array.isArray(t) ? t[trip % t.length] : t} ${job === 'park' ? PARK[play % PARK.length] : late ? DUSK[dusk % DUSK.length] : (m.not === job ? MOM[(nth + 1) % MOM.length] : m).say}`; }
// The errands: what the kid is told before the ride, and the place it goes to (stop). After school there is more to say (then).
export const ERRANDS = { store: { stop: 'the corner store', told: WANTED },
  school: { stop: 'school', told: 'Time for school.', then: 'School is out. Ride straight home.' },
  paper: { told: 'Time for your paper route. Ride up to each house and toss a paper.' },
  park: { stop: 'the park', told: 'Go play in the park.' } };
export let JOB = 'store'; // which errand the streets are set out for

const { hypot, abs, max, min, atan2, cos, sin, PI, floor } = Math;
export const turnTo = (a, b) => { const d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; }; // the short way from angle a to angle b
const gapTo = (a, b) => hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]);
export function off([ax, az], [bx, bz], x, z) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return hypot(x - ax - dx * t, z - az - dz * t); }
export function fromRoad(x, z) { let d = 1e9; for (const [a, b] of EDGES) d = min(d, off(NODES[a], NODES[b], x, z)); for (let n = 0; n < links.length; n++) if (links[n].length === 1) d = min(d, max(0, hypot(x - NODES[n][0], z - NODES[n][1]) - END + ROAD)); return d; }
// A spot d feet down a street from a corner, side feet to the right of its middle. It follows bends, and carries on the straightest way past other corners.
export function along(n, link, d, side = 0) {
  for (let i = 0; i < 200; i++) { const A = NODES[n], l = gapTo(n, link.to); if (d <= l) return { x: A[0] + cos(link.a) * d - sin(link.a) * side, z: A[1] + sin(link.a) * d + cos(link.a) * side, a: link.a };
    const next = links[link.to].filter((k) => k.e !== link.e).sort((p, q) => abs(turnTo(link.a, p.a)) - abs(turnTo(link.a, q.a)))[0]; if (!next || (links[link.to].length > 2 && abs(turnTo(link.a, next.a)) > 0.9)) return null; d -= l; n = link.to; link = next; }
  return null;
}
let seed; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// A box standing at an angle: middle x z, angle a, half length hx, half depth hz.
const corners = (b) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + cos(b.a) * b.hx * i - sin(b.a) * b.hz * j, b.z + sin(b.a) * b.hx * i + cos(b.a) * b.hz * j]);
function clash(p, q) { if (hypot(p.x - q.x, p.z - q.z) > hypot(p.hx, p.hz) + hypot(q.hx, q.hz)) return false; const P = corners(p), Q = corners(q); return [p.a, p.a + PI / 2, q.a, q.a + PI / 2].every((t) => { const f = (c) => c.map(([x, z]) => x * cos(t) + z * sin(t)), a = f(P), b = f(Q); return max(...a) > min(...b) && max(...b) > min(...a); }); }
// Nothing solid, and no tree, within r feet.
export const clear = (x, z, r) => solid.every((b) => { const dx = x - b.x, dz = z - b.z; return hypot(max(0, abs(dx * cos(b.a) + dz * sin(b.a)) - b.hx), max(0, abs(dz * cos(b.a) - dx * sin(b.a)) - b.hz)) > r; }) && trees.every((t) => hypot(t.x - x, t.z - z) > r + 2);
const spot = (from, to, d, side, id, color) => ({ ...along(from, links[from].find((l) => l.to === to), d, side), id, color });

// Whole streets, from corner to corner or dead end, however they bend. link leads in from corner n, back leads in from corner m.
function streets() {
  const used = new Set(), out = [], walk = (n, link) => { if (used.has(link.e)) return; let at = n, k = link, long = 0; for (;;) { used.add(k.e); long += gapTo(at, k.to); at = k.to; const next = links[at].length === 2 && links[at].find((q) => q.e !== k.e); if (!next || used.has(next.e)) break; k = next; } const e = k.e; out.push({ n, link, m: at, back: links[at].find((q) => q.e === e), long }); };
  links.forEach((L, n) => { if (L.length !== 2) for (const l of L) walk(n, l); }); links.forEach((L, n) => { for (const l of L) walk(n, l); }); return out;
}
// For real streets: a start with room for the first meeting before a corner that has a side street, as near the middle as can be.
function beginning(all) {
  let best = null; for (const s of all) for (const [n, link] of [[s.n, s.link], [s.m, s.back]]) { if (s.long < 176 || links[n].length < 3 || !links[n].some((k) => { const b = abs(turnTo(link.a + PI, k.a)); return b > 0.6 && b < 2.5; })) continue;
    const from = min(s.long - 14, 246), start = along(n, link, from, -4), score = hypot(start.x, start.z) - min(s.long, 300) * 0.5; if (best && score >= best.score) continue;
    const meet = [-14, 14, -24, 24].flatMap((q) => [104, 96, 112, 88].map((d) => along(n, link, from - d, q))).find((q) => q && clear(q.x, q.z, 3)); if (meet) best = { score, n, link, from, start, meet }; }
  return best;
}
// How far each corner is from one of them by street.
function distances(from) {
  const far = NODES.map(() => Infinity), todo = new Set(NODES.keys()); far[from] = 0; while (todo.size) { let n = -1; for (const i of todo) if (n < 0 || far[i] < far[n]) n = i; if (far[n] === Infinity) break; todo.delete(n); for (const l of links[n]) far[l.to] = min(far[l.to], far[n] + gapTo(n, l.to)); }
  return far;
}

// The corner store, the school or the park (STORE, whichever it is): a lot beside a street, 104 feet along it and reaching back 96 from its middle, with the building across the back facing the street.
const WIDE = 52, FRONT = 70, DEEP = 96;
function lot(o, s) { // o: the middle of the street in front; s: which side
  const c = cos(o.a), n = sin(o.a), at = (u, v) => ({ x: o.x + c * u - n * v * s, z: o.z + n * u + c * v * s }), box = (u, v, hx, hz, t = 0) => ({ ...at(u, v), a: o.a + t, hx, hz });
  const school = JOB === 'school', park = JOB === 'park', stuff = park ? [[-27, 62, 11, 2.6, 'swings'], [27, 66, 8.5, 2, 'slide'], [32, 41, 6, 2.6, 'bars'], [-34, 38, 3.4, 1.3, 'bench']].map(([u, v, hx, hz, kind]) => ({ ...box(u, v, hx, hz), a: s > 0 ? o.a : o.a + PI, kind })) : school ? [[-24, 26, 17, 4, 'bus'], [30, 60, 7, 1.6, 'rack'], [46, 40, 0.5, 0.5, 'flag']].map(([u, v, hx, hz, kind]) => ({ ...box(u, v, hx, hz), kind })) : null;
  return { o, s, kind: JOB, at, turn: (h) => atan2(n * cos(h) + c * s * sin(h), c * cos(h) - n * s * sin(h)), local: (x, z) => [(x - o.x) * c + (z - o.z) * n, (-(x - o.x) * n + (z - o.z) * c) * s], front: at(0, FRONT), box: { ...(park ? box(0, 92, 50, 1.3) : box(0, FRONT + 12, school ? 44 : 36, 12)), a: s > 0 ? o.a : o.a + PI }, ground: box(0, (WALK + DEEP) / 2, WIDE, (DEEP - WALK) / 2),
    cars: stuff ?? [[-46, 63, 0], [-36, 63, 1], [34, 63, 2], [45, 63, 3], [-9, 29, 4], [0, 29, 5]].map(([u, v, look]) => ({ ...box(u, v, 7.6, 3.3, PI / 2), look })) };
}
// On the lot, or within m feet of it, the street in front counting too.
export const inLot = (x, z, m = 0) => { if (!STORE) return false; const [u, v] = STORE.local(x, z); return abs(u) < WIDE + m && v > (m ? -m : WALK - 1) && v < DEEP + m; };
// The same, but only where there are people to be safe among. Nobody is at the park, so nothing there protects the kid.
export const sheltered = (x, z, m = 0) => STORE?.kind !== 'park' && inLot(x, z, m);
export const SAFE = 26; // this near the store nothing can happen to the kid
function findLot(all, n, places) {
  const far = distances(n); let best = null;
  for (const q of all) for (let d = WIDE + 22; d < q.long - WIDE - 22; d += 14) { const o = along(q.n, q.link, d), e = [-WIDE, WIDE].map((k) => along(q.n, q.link, d + k)); if (e.some((p) => abs(turnTo(p.a, o.a)) > 0.08)) continue; const ride = min(far[q.n] + d, far[q.m] + q.long - d); if (ride < 330 || ride > 1700) continue;
    for (const s of [1, -1]) { const L = lot(o, s); let score = abs(ride - 560) + (sin(o.a) * -s + cos(o.a) * s > 0 ? 400 : 0); // better to see its front than its back
      for (const p of places) if (p.kind === JOB || (p.kind === 'parking' && JOB !== 'park')) { const [u, v] = L.local(p.x, p.z); if (hypot(u, v - 60) < 110) score -= p.kind === JOB ? 1200 : 500; } // where there really is one
      if (best && score >= best.score) continue; const m = WIDE + SAFE + 20, near = ({ x, z }) => { const [u, v] = L.local(x, z); return abs(u) < m && abs(v) < DEEP + 40; }; if (near(START) || near(FIRST)) continue;
      let ok = true; for (let u = -WIDE; ok && u <= WIDE; u += 13) for (let v = 30; v <= DEEP; v += 11) { const p = L.at(u, v); if (fromRoad(p.x, p.z) < min(v - 3, 21)) { ok = false; break; } } if (ok) best = { score, L }; } }
  return best?.L ?? null;
}

// Home: the house nearest the start whose front can be seen, not hidden behind its own roof. The ride ends at the top of its driveway, by the garage, and its driveway is kept clear.
export let HOME = null;
function house() {
  const at = (h, x, z) => ({ x: h.x + cos(h.a) * x - sin(h.a) * z, z: h.z + sin(h.a) * x + cos(h.a) * z }); let best = null;
  for (const h of houses) { const stop = at(h, 12.5, -17), street = at(h, 12.5, -h.v), d = hypot(street.x - START.x, street.z - START.z), line = [[stop.x, stop.z], [street.x, street.z]]; if (off(...line, FIRST.x, FIRST.z) < 20 || fromRoad(street.x, street.z) > 4 || [...houses, ...hedges].some((b) => b !== h && clash({ ...at(h, 12.5, -25), a: h.a, hx: 6, hz: 13 }, b))) continue; const score = d + (sin(h.a) - cos(h.a) > 0.3 ? 0 : 150); if (!best || score < best.score) best = { h, d, score, stop, street, near: (x, z) => off(...line, x, z) }; }
  return best;
}
// The paper route: six houses, each further from home by street than the last and a short ride from it. Returns false if there are too few.
const PAPERS = 6;
function route(n) {
  const far = distances(n), list = houses.filter((h) => h !== HOME.h).map((h) => { const c = cos(h.a), s = sin(h.a), at = (x, z) => ({ x: h.x + c * x - s * z, z: h.z + s * x + c * z }); return { h, ride: min(far[h.q.n] + h.d, far[h.q.m] + h.q.long - h.d), stop: at(-6, 5 - h.v), step: at(-6, -15.5) }; }).filter((p) => hypot(p.stop.x - START.x, p.stop.z - START.z) > 130 && fromRoad(p.stop.x, p.stop.z) < 7);
  let last = START; for (let i = 0; i < PAPERS; i++) { let best = null; for (const p of list) { if (p.h.paper !== undefined) continue; const gap = hypot(p.stop.x - last.x, p.stop.z - last.z); if (gap < 75) continue; const score = abs(p.ride - 140 - i * 130) + abs(gap - 150); if (!best || score < best.score) best = { ...p, score }; }
    if (!best || best.score > 700) return false; best.h.paper = i; last = best.stop; STOPS.splice(i, 0, { name: `house ${i + 1} of ${PAPERS}`, ...best.stop, a: 0, step: best.step }); }
  return true;
}

// Sets everything out for an errand. Returns false if there are too few streets to ride.
export function build(map, job = 'store') {
  JOB = job; seed = 11; for (const a of [NODES, EDGES, links, houses, hedges, trees, solid, cars, bumps, SIGNS_OUT, TOYS, LAMPS]) a.length = 0; STORE = null; NODES.push(...map.nodes); EDGES.push(...map.edges); real = !!map.real;
  links.push(...NODES.map(() => [])); EDGES.forEach(([a, b], e) => { for (const [n, to] of [[a, b], [b, a]]) links[n].push({ e, to, a: atan2(NODES[to][1] - NODES[n][1], NODES[to][0] - NODES[n][0]) }); });
  const all = streets();
  // Houses face the street, set back behind a lawn. Hedges run between some of them.
  for (const q of all) for (const s of [1, -1]) for (let d = 44; d < q.long - 30; d += 54 + rnd() * 6) { const o = along(q.n, q.link, d), at = (u, v) => ({ x: o.x + cos(o.a) * u - sin(o.a) * v * s, z: o.z + sin(o.a) * u + cos(o.a) * v * s }), roomy = (b, gap) => corners(b).every(([x, z]) => fromRoad(x, z) > gap);
    const h = { ...at(0, 45 + rnd() * 4), a: s > 0 ? o.a : o.a + PI, hx: 20, hz: 12, look: floor(rnd() * 1e6), q, d }; h.v = hypot(h.x - o.x, h.z - o.z); if (!roomy(h, 27) || houses.some((b) => clash({ ...h, hx: 23, hz: 15 }, b))) continue; houses.push(h);
    const g = { ...at(27.5, 38), a: o.a + PI / 2, hx: 13, hz: 1.3 }; if (rnd() < 0.6 && roomy(g, 20) && ![...houses, ...hedges].some((b) => clash(g, b))) hedges.push(g);
    const r = { ...at(-22 + rnd() * 6, 25 + rnd() * 3), s: 0.8 + rnd() * 0.5, c: floor(rnd() * 3) }; if (rnd() < 0.7 && fromRoad(r.x, r.z) > 21) trees.push(r); }
  for (let i = hedges.length; i--;) if (houses.some((h) => clash(hedges[i], h))) hedges.splice(i, 1);
  for (let i = trees.length; i--;) if (houses.some((h) => clash({ x: trees[i].x, z: trees[i].z, a: 0, hx: 3, hz: 3 }, h))) trees.splice(i, 1);
  solid.push(...houses, ...hedges);
  let corner = 4; if (real) { const b = beginning(all); if (!b) return false; corner = b.n; START = { ...b.start, a: b.start.a + PI }; FIRST = { ...b.meet, a: b.meet.a + PI, id: 'chaser', color: 'orange' }; if (job !== 'paper') { STORE = findLot(all, b.n, map.places ?? []); if (!STORE) return false; } }
  else { START = along(7, links[7].find((l) => l.to === 4), 24, 4); FIRST = spot(7, 4, 128, 14, 'chaser', 'orange'); STORE = job === 'paper' ? null : job === 'school' ? lot(spot(0, 3, 125, 0), 1) : job === 'park' ? findLot(all, 7, []) : lot(spot(2, 1, 140, 0), 1);
    SIGNS_OUT.push(spot(7, 4, 66, -14, 'diamond', 'orange'), spot(7, 4, 205, 14, 'aframe', 'yellow'), spot(4, 3, 150, 14, 'runner', 'yellow'), spot(4, 5, 130, -14, 'greeter', 'teal'), spot(4, 1, 120, 14, 'aframe', 'green'), spot(3, 0, 110, -14, 'diamond', 'yellow'), spot(3, 6, 120, 14, 'greeter', 'pink'), spot(5, 8, 110, 14, 'runner', 'blue'), spot(5, 2, 120, -14, 'aframe', 'orange'), spot(7, 8, 140, -14, 'diamond', 'pink'), spot(0, 1, 140, 14, 'runner', 'red'), spot(10, 7, 70, 14, 'aframe', 'white')); }
  HOME = house(); if (!HOME) return false; OUT = { ...HOME.stop, a: atan2(HOME.street.z - HOME.stop.z, HOME.street.x - HOME.stop.x) }; STOPS = [{ name: 'home', ...HOME.stop, a: HOME.h.a, r: 5 }]; for (const list of [trees, SIGNS_OUT]) for (let i = list.length; i--;) if (HOME.near(list[i].x, list[i].z) < 10) list.splice(i, 1);
  if (!STORE && !route(corner)) return false;
  // The store takes the place of whatever stood there.
  if (STORE) { STOPS.unshift({ name: ERRANDS[job].stop, ...STORE.at(0, 58), a: 0 }); for (const list of [houses, hedges]) for (let i = list.length; i--;) if (clash({ ...STORE.ground, hx: WIDE + 3, hz: STORE.ground.hz + 2 }, list[i])) list.splice(i, 1); for (let i = trees.length; i--;) if (inLot(trees[i].x, trees[i].z, 5)) trees.splice(i, 1);
  for (let i = SIGNS_OUT.length; i--;) if (inLot(SIGNS_OUT[i].x, SIGNS_OUT[i].z, 6)) SIGNS_OUT.splice(i, 1); solid.length = 0; solid.push(...houses, ...hedges, STORE.box); cars.push(...STORE.cars); }
  if (job === 'park') { // trees at its edges, and things left lying about: two more of the signs, a ball and a tricycle
    for (const [u, v, s, c] of [[-46, 26, 1.2, 0], [45, 25, 1, 2], [-45, 82, 1.3, 1], [-14, 84, 1, 0], [15, 83, 1.2, 0], [46, 83, 1.1, 1]]) trees.push({ ...STORE.at(u, v), s, c });
    for (const [u, v, h, id, color] of [[-16, 27, -1.2, 'greeter', 'green'], [43, 54, 2.8, 'runner', 'red']]) SIGNS_OUT.push({ ...STORE.at(u, v), a: STORE.turn(h), id, color });
    TOYS.push({ ...STORE.at(17, 52), a: 1, id: 'ball', look: 1 }, { ...STORE.at(-15, 74), a: STORE.turn(0.6), id: 'tricycle', look: 2 }); }
  bumps.push(...solid, ...cars);
  // More signs, and toys, on the sidewalks, in the yards and here and there at the edge of the road. None of the signs ever moves.
  const SIDES = [14, 24, 27, 14, 22, 9, 25, 15], BAG = ['ball', 'sign', 'tricycle', 'bat', 'sign', 'ball', 'tricycle', 'sign', 'bat'], IDS = ['runner', 'greeter', 'diamond', 'aframe'], HUES = ['yellow', 'red', 'green', 'blue', 'orange', 'pink', 'teal', 'purple', 'white']; let i = 0;
  for (const q of all) for (let d = 26 + rnd() * 12; d < q.long - 24; d += 24 + rnd() * 18) { const side = (SIDES[floor(rnd() * 8)] + rnd() * 2) * (rnd() < 0.5 ? 1 : -1), p = along(q.n, q.link, d, side), id = BAG[i % 9];
    if (!clear(p.x, p.z, 4) || inLot(p.x, p.z, 6) || HOME.near(p.x, p.z) < 11 || fromRoad(p.x, p.z) < 8 || [START, FIRST, ...SIGNS_OUT, ...TOYS].some((o) => hypot(o.x - p.x, o.z - p.z) < 15)) continue; i++;
    if (id === 'sign') SIGNS_OUT.push({ ...p, a: p.a + (rnd() < 0.5 ? PI : 0), id: IDS[floor(rnd() * 4)], color: HUES[floor(rnd() * 9)] }); else TOYS.push({ ...p, a: rnd() * 2 * PI, id, look: i }); }
  // Street lights by the curb, on one side and then the other, far enough apart to leave dark stretches between them. The store has two over its door.
  let side = 1; for (const q of all) for (let d = 30; d < q.long - 24; d += 125) for (const k of [0, 7, -7, 14]) { const p = along(q.n, q.link, d + k, 11.8 * side); if (!p || fromRoad(p.x, p.z) < 11.4 || !clear(p.x, p.z, 1) || inLot(p.x, p.z, 8) || HOME.near(p.x, p.z) < 11 || LAMPS.some((o) => hypot(o.x - p.x, o.z - p.z) < 70) || [START, FIRST, ...SIGNS_OUT, ...TOYS].some((o) => hypot(o.x - p.x, o.z - p.z) < 5)) continue;
    LAMPS.push({ x: p.x, z: p.z, a: p.a - side * PI / 2 }); bumps.push({ x: p.x, z: p.z, a: 0, hx: 0.3, hz: 0.3 }); side = -side; break; }
  if (STORE?.kind === 'store') for (const u of [-22, 22]) LAMPS.push({ ...STORE.at(u, 56), wall: true });
  return true;
}
build(MADE_UP);
