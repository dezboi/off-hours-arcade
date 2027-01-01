// The made-up neighborhood for the test ride. Sizes are in feet. Streets are only points and the lines that join them,
// which is also the shape a real street lookup gives, so that can replace NODES and EDGES later.
export const NODES = [[-300, -300], [0, -320], [280, -290], [-310, -50], [-10, -60], [275, -50], [-290, 200], [0, 210], [285, 200], [410, -40], [-150, 245], [15, 335]];
export const EDGES = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 10], [10, 7], [7, 8], [5, 9], [7, 11]];
export const ROAD = 11, WALK = 17, END = 25; // from the middle of the street: to the curb, to the far side of the sidewalk; and how wide a dead end is
const { hypot, abs, max, min, atan2, cos, sin, PI } = Math;
export const turnTo = (a, b) => { const d = (b - a) % (2 * PI); return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; }; // the short way from angle a to angle b
export const links = NODES.map((_, n) => EDGES.flatMap(([a, b], e) => (a === n ? [{ e, to: b }] : b === n ? [{ e, to: a }] : [])).map((l) => ({ ...l, a: atan2(NODES[l.to][1] - NODES[n][1], NODES[l.to][0] - NODES[n][0]) })));
export function off([ax, az], [bx, bz], x, z) { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return hypot(x - ax - dx * t, z - az - dz * t); }
export const fromRoad = (x, z) => min(...EDGES.map(([a, b]) => off(NODES[a], NODES[b], x, z)), ...links.map((l, n) => (l.length === 1 ? max(0, hypot(x - NODES[n][0], z - NODES[n][1]) - END + ROAD) : 1e9)));
// A spot d feet down a street from a corner, side feet to the right of its middle. It carries on the straightest way past other corners.
export function along(n, link, d, side = 0) {
  for (let i = 0; i < 9; i++) { const A = NODES[n], B = NODES[link.to], l = hypot(B[0] - A[0], B[1] - A[1]); if (d <= l) return { x: A[0] + cos(link.a) * d - sin(link.a) * side, z: A[1] + sin(link.a) * d + cos(link.a) * side, a: link.a };
    const next = links[link.to].filter((k) => k.to !== n).sort((p, q) => abs(turnTo(link.a, p.a)) - abs(turnTo(link.a, q.a)))[0]; if (!next || abs(turnTo(link.a, next.a)) > 0.9) return null; d -= l; n = link.to; link = next; }
  return null;
}
let seed = 11; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// A box standing at an angle: middle x z, angle a, half length hx, half depth hz.
const corners = (b) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + cos(b.a) * b.hx * i - sin(b.a) * b.hz * j, b.z + sin(b.a) * b.hx * i + cos(b.a) * b.hz * j]);
function clash(p, q) { const P = corners(p), Q = corners(q); return [p.a, p.a + PI / 2, q.a, q.a + PI / 2].every((t) => { const f = (c) => c.map(([x, z]) => x * cos(t) + z * sin(t)), a = f(P), b = f(Q); return max(...a) > min(...b) && max(...b) > min(...a); }); }

// Houses face the street, set back behind a lawn. Hedges run between some of them.
export const houses = [], hedges = [], trees = [];
EDGES.forEach(([a, b], e) => { const A = NODES[a], B = NODES[b], l = hypot(B[0] - A[0], B[1] - A[1]), t = atan2(B[1] - A[1], B[0] - A[0]);
  for (const s of [1, -1]) for (let d = 44; d < l - 30; d += 54 + rnd() * 6) { const at = (u, v) => ({ x: A[0] + cos(t) * (d + u) - sin(t) * v * s, z: A[1] + sin(t) * (d + u) + cos(t) * v * s });
    const back = 45 + rnd() * 4, h = { ...at(0, back), a: s > 0 ? t : t + PI, hx: 20, hz: 12, look: Math.floor(rnd() * 1e6) }, roomy = (o, gap) => corners(o).every(([x, z]) => fromRoad(x, z) > gap);
    if (!roomy(h, 27) || houses.some((o) => clash({ ...h, hx: 23, hz: 15 }, o))) continue; houses.push(h);
    const g = { ...at(27.5, 38), a: t + PI / 2, hx: 13, hz: 1.3 }; if (rnd() < 0.6 && roomy(g, 20) && ![...houses, ...hedges].some((o) => clash(g, o))) hedges.push(g);
    const r = { ...at(-22 + rnd() * 6, 25 + rnd() * 3), s: 0.8 + rnd() * 0.5, c: Math.floor(rnd() * 3) }; if (rnd() < 0.7 && fromRoad(r.x, r.z) > 21) trees.push(r);
  } });
for (let i = hedges.length; i--;) if (houses.some((h) => clash(hedges[i], h))) hedges.splice(i, 1);
export const solid = [...houses, ...hedges];

const spot = (from, to, d, side, id, color) => ({ ...along(from, links[from].find((l) => l.to === to), d, side), id, color });
// The ordinary signs. They never move.
export const SIGNS_OUT = [spot(7, 4, 66, -14, 'diamond', 'orange'), spot(7, 4, 205, 14, 'aframe', 'yellow'), spot(4, 3, 150, 14, 'runner', 'yellow'), spot(4, 5, 130, -14, 'greeter', 'teal'), spot(4, 1, 120, 14, 'aframe', 'green'), spot(3, 0, 110, -14, 'diamond', 'yellow'), spot(3, 6, 120, 14, 'greeter', 'pink'), spot(5, 8, 110, 14, 'runner', 'blue'), spot(5, 2, 120, -14, 'aframe', 'orange'), spot(7, 8, 140, -14, 'diamond', 'pink'), spot(0, 1, 140, 14, 'runner', 'red'), spot(10, 7, 70, 14, 'aframe', 'white')];
export const START = along(7, links[7].find((l) => l.to === 4), 24, 4);
// The test errand: to the corner store, then home. No shop is built yet, only a marker where it will be.
export const TOLD = 'Mom needs something from the corner store. Ride there, then come straight home.'; // what the kid is told before the ride
export const STOPS = [{ name: 'the corner store', ...along(2, links[2].find((l) => l.to === 1), 30, 0) }, { name: 'home', ...along(7, links[7].find((l) => l.to === 4), 34, 0) }];
export const FIRST = spot(7, 4, 128, 14, 'chaser', 'orange'); // the creature, where it is first met

// Nothing solid, and no tree, within r feet.
export const clear = (x, z, r) => solid.every((b) => { const dx = x - b.x, dz = z - b.z; return hypot(max(0, abs(dx * cos(b.a) + dz * sin(b.a)) - b.hx), max(0, abs(dz * cos(b.a) - dx * sin(b.a)) - b.hz)) > r; }) && trees.every((t) => hypot(t.x - x, t.z - z) > r + 2);
// More signs, and toys, on the sidewalks, in the yards and here and there at the edge of the road.
export const TOYS = []; {
  const SIDES = [14, 24, 27, 14, 22, 9, 25, 15], BAG = ['ball', 'sign', 'tricycle', 'bat', 'sign', 'ball', 'tricycle', 'sign', 'bat'], IDS = ['runner', 'greeter', 'diamond', 'aframe'], HUES = ['yellow', 'red', 'green', 'blue', 'orange', 'pink', 'teal', 'purple', 'white']; let i = 0;
  EDGES.forEach(([a, b]) => { const link = links[a].find((l) => l.to === b), l = hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]); for (let d = 26 + rnd() * 12; d < l - 24; d += 24 + rnd() * 18) { const side = (SIDES[Math.floor(rnd() * 8)] + rnd() * 2) * (rnd() < 0.5 ? 1 : -1), p = along(a, link, d, side), id = BAG[i % 9];
    if (!clear(p.x, p.z, 4) || fromRoad(p.x, p.z) < 8 || [START, FIRST, ...SIGNS_OUT, ...TOYS].some((o) => hypot(o.x - p.x, o.z - p.z) < 15)) continue; i++;
    if (id === 'sign') SIGNS_OUT.push({ ...p, a: p.a + (rnd() < 0.5 ? PI : 0), id: IDS[Math.floor(rnd() * 4)], color: HUES[Math.floor(rnd() * 9)] }); else TOYS.push({ ...p, a: rnd() * 2 * PI, id, look: i }); } });
}
