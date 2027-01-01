// The neighborhood the ride is in. Sizes are in feet. Streets are only points and the lines that join them, made up (here) or
// looked up (osm.js). build() sets out the houses, hedges, trees, signs and toys along whichever streets it is given.
export const MADE_UP = { nodes: [[-300, -300], [0, -320], [280, -290], [-310, -50], [-10, -60], [275, -50], [-290, 200], [0, 210], [285, 200], [410, -40], [-150, 245], [15, 335]],
  edges: [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 10], [10, 7], [7, 8], [5, 9], [7, 11]] };
export const ROAD = 11, WALK = 17, END = 25; // from the middle of the street: to the curb, to the far side of the sidewalk; and how wide a dead end is
export const NODES = [], EDGES = [], links = [], houses = [], hedges = [], trees = [], solid = [], SIGNS_OUT = [], TOYS = [];
export let START, FIRST, STOPS, real = false; // where the ride starts, where the creature is first met, the errand's stops, and whether these are real streets
export const TOLD = 'Mom needs something from the corner store. Ride there, then come straight home.'; // what the kid is told before the ride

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
// The corner nearest to d feet of riding away.
function away(from, d) {
  const far = NODES.map(() => Infinity), todo = new Set(NODES.keys()); far[from] = 0; while (todo.size) { let n = -1; for (const i of todo) if (n < 0 || far[i] < far[n]) n = i; if (far[n] === Infinity) break; todo.delete(n); for (const l of links[n]) far[l.to] = min(far[l.to], far[n] + gapTo(n, l.to)); }
  return far.reduce((b, f, i) => (abs(f - d) < abs(far[b] - d) ? i : b), from);
}

// Sets everything out. Returns false if there are too few streets to ride.
export function build(map) {
  seed = 11; for (const a of [NODES, EDGES, links, houses, hedges, trees, solid, SIGNS_OUT, TOYS]) a.length = 0; NODES.push(...map.nodes); EDGES.push(...map.edges); real = !!map.real;
  links.push(...NODES.map(() => [])); EDGES.forEach(([a, b], e) => { for (const [n, to] of [[a, b], [b, a]]) links[n].push({ e, to, a: atan2(NODES[to][1] - NODES[n][1], NODES[to][0] - NODES[n][0]) }); });
  const all = streets();
  // Houses face the street, set back behind a lawn. Hedges run between some of them.
  for (const q of all) for (const s of [1, -1]) for (let d = 44; d < q.long - 30; d += 54 + rnd() * 6) { const o = along(q.n, q.link, d), at = (u, v) => ({ x: o.x + cos(o.a) * u - sin(o.a) * v * s, z: o.z + sin(o.a) * u + cos(o.a) * v * s }), roomy = (b, gap) => corners(b).every(([x, z]) => fromRoad(x, z) > gap);
    const h = { ...at(0, 45 + rnd() * 4), a: s > 0 ? o.a : o.a + PI, hx: 20, hz: 12, look: floor(rnd() * 1e6) }; if (!roomy(h, 27) || houses.some((b) => clash({ ...h, hx: 23, hz: 15 }, b))) continue; houses.push(h);
    const g = { ...at(27.5, 38), a: o.a + PI / 2, hx: 13, hz: 1.3 }; if (rnd() < 0.6 && roomy(g, 20) && ![...houses, ...hedges].some((b) => clash(g, b))) hedges.push(g);
    const r = { ...at(-22 + rnd() * 6, 25 + rnd() * 3), s: 0.8 + rnd() * 0.5, c: floor(rnd() * 3) }; if (rnd() < 0.7 && fromRoad(r.x, r.z) > 21) trees.push(r); }
  for (let i = hedges.length; i--;) if (houses.some((h) => clash(hedges[i], h))) hedges.splice(i, 1);
  for (let i = trees.length; i--;) if (houses.some((h) => clash({ x: trees[i].x, z: trees[i].z, a: 0, hx: 3, hz: 3 }, h))) trees.splice(i, 1);
  solid.push(...houses, ...hedges);
  if (real) { const b = beginning(all); if (!b) return false; START = { ...b.start, a: b.start.a + PI }; FIRST = { ...b.meet, a: b.meet.a + PI, id: 'chaser', color: 'orange' }; const n = away(b.n, 560), l = links[n][0]; if (hypot(NODES[n][0] - START.x, NODES[n][1] - START.z) < 200) return false;
    STOPS = [{ name: 'the corner store', ...along(n, l, min(30, gapTo(n, l.to) / 2)) }, { name: 'home', ...along(b.n, b.link, b.from - 10) }]; }
  else { START = along(7, links[7].find((l) => l.to === 4), 24, 4); FIRST = spot(7, 4, 128, 14, 'chaser', 'orange'); STOPS = [{ name: 'the corner store', ...spot(2, 1, 30, 0) }, { name: 'home', ...spot(7, 4, 34, 0) }];
    SIGNS_OUT.push(spot(7, 4, 66, -14, 'diamond', 'orange'), spot(7, 4, 205, 14, 'aframe', 'yellow'), spot(4, 3, 150, 14, 'runner', 'yellow'), spot(4, 5, 130, -14, 'greeter', 'teal'), spot(4, 1, 120, 14, 'aframe', 'green'), spot(3, 0, 110, -14, 'diamond', 'yellow'), spot(3, 6, 120, 14, 'greeter', 'pink'), spot(5, 8, 110, 14, 'runner', 'blue'), spot(5, 2, 120, -14, 'aframe', 'orange'), spot(7, 8, 140, -14, 'diamond', 'pink'), spot(0, 1, 140, 14, 'runner', 'red'), spot(10, 7, 70, 14, 'aframe', 'white')); }
  // More signs, and toys, on the sidewalks, in the yards and here and there at the edge of the road. None of the signs ever moves.
  const SIDES = [14, 24, 27, 14, 22, 9, 25, 15], BAG = ['ball', 'sign', 'tricycle', 'bat', 'sign', 'ball', 'tricycle', 'sign', 'bat'], IDS = ['runner', 'greeter', 'diamond', 'aframe'], HUES = ['yellow', 'red', 'green', 'blue', 'orange', 'pink', 'teal', 'purple', 'white']; let i = 0;
  for (const q of all) for (let d = 26 + rnd() * 12; d < q.long - 24; d += 24 + rnd() * 18) { const side = (SIDES[floor(rnd() * 8)] + rnd() * 2) * (rnd() < 0.5 ? 1 : -1), p = along(q.n, q.link, d, side), id = BAG[i % 9];
    if (!clear(p.x, p.z, 4) || fromRoad(p.x, p.z) < 8 || [START, FIRST, ...SIGNS_OUT, ...TOYS].some((o) => hypot(o.x - p.x, o.z - p.z) < 15)) continue; i++;
    if (id === 'sign') SIGNS_OUT.push({ ...p, a: p.a + (rnd() < 0.5 ? PI : 0), id: IDS[floor(rnd() * 4)], color: HUES[floor(rnd() * 9)] }); else TOYS.push({ ...p, a: rnd() * 2 * PI, id, look: i }); }
  return true;
}
build(MADE_UP);
