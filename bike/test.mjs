// node bike/test.mjs: rides the test neighborhood and checks the creature keeps to its rule.
import assert from 'node:assert';
import { NODES, links, houses, hedges, solid, fromRoad, turnTo, SIGNS_OUT, TOYS, START, STOPS, clear } from './js/streets.js';
import { pace } from './js/sound.js';
import { Sight, Kid, Creature, TOUCH, steady, Errand } from './js/rules.js';
const { hypot, atan2, abs } = Math;
assert(houses.length > 40, `only ${houses.length} houses`); for (const s of [START]) assert(fromRoad(s.x, s.z) < 15 && !solid.some((b) => hypot(b.x - s.x, b.z - s.z) < 10));
// Rides along corners, now and then looking back; every frame checks the rule.
const stood = []; function ride(route, { peek = 0, offset = 4, wobble = 0 } = {}) {
  const kid = new Kid(), it = new Creature(stood.length), sight = new Sight(), log = []; let t = 0, i = 0, close = 1e9; const dt = 1 / 60;
  while (i < route.length && t < 240) { t += dt; const n = NODES[route[i]], p = i ? NODES[route[i - 1]] : NODES[7], a = atan2(n[1] - p[1], n[0] - p[0]); if (hypot(n[0] - kid.x, n[1] - kid.z) < 11) { i++; continue; }
    const want = atan2(n[1] + Math.cos(a) * offset - kid.z, n[0] - Math.sin(a) * offset - kid.x) + Math.sin(t * 2) * wobble, was = [it.x, it.z], phase = it.phase;
    kid.step(dt, { go: 1, want, back: peek && t % peek < 1 }, [...SIGNS_OUT, ...(it.seen ? [it] : [])]); sight.aim(kid.x, kid.z, kid.h + kid.look); const before = sight.figure(...was); it.step(dt, kid, sight);
    if (it.x !== was[0] || it.z !== was[1]) { assert(!before, 'moved while seen'); assert(!sight.figure(it.x, it.z), 'moved into sight'); }
    close = Math.min(close, hypot(it.x - kid.x, it.z - kid.z)); if (phase !== it.phase && it.phase === 'second') { const r = fromRoad(it.x, it.z); stood.push(r < 11 ? 'road' : r < 18 ? 'sidewalk' : 'yard'); } assert(clear(it.x, it.z, 0), 'inside a wall'); if (phase !== it.phase) log.push({ t: +t.toFixed(1), to: it.phase, d: Math.round(hypot(it.x - kid.x, it.z - kid.z)), ahead: abs(turnTo(links[4][0] ? atan2(it.z - kid.z, it.x - kid.x) : 0, kid.h)) < 2 }); }
  assert(i === route.length, `stuck on the way to ${route[i]} at ${kid.x | 0},${kid.z | 0}`); assert(!it.caught, 'caught at speed'); return { log, close, it, kid };
}
// The opening: met once, then further down whichever street is turned into, then it follows.
for (const r of [[4, 3, 0], [4, 5, 8], [4, 3, 6], [4, 1, 0, 3], [4, 5, 2, 1]]) { const { log } = ride(r), s = log.find((l) => l.to === 'second'); assert.equal(log[0].to, 'waiting'); assert(s && s.d > 45 && s.d < 130, `${r}: ${JSON.stringify(log)}`); assert(log.some((l) => l.to === 'stalking'), `${r}: never seen again ${JSON.stringify(log)}`); }
for (const peek of [0, 3, 6]) for (const wobble of [0, 0.5]) ride([4, 3, 0, 1, 2, 5, 8, 7, 10, 6, 3, 4, 7], { peek, wobble });
// Stand still with your back to it, and it comes right up behind.
{ const { it, kid } = ride([4, 3]), sight = new Sight(); it.phase = 'stalking'; for (let i = 0; i < 1800; i++) { kid.step(1 / 60, {}); sight.aim(kid.x, kid.z, kid.h); it.step(1 / 60, kid, sight); } const d = hypot(it.x - kid.x, it.z - kid.z); if (!it.seen) assert(d < TOUCH + 1, `stopped ${d} away`); }
// A thumb that is 15 degrees off still goes up the street and stays on it.
for (const e of [-0.26, 0.26]) { const kid = new Kid(); for (let i = 0; i < 560; i++) { kid.step(1 / 60, { go: 1, want: steady(kid, -Math.PI / 2 + e) }); assert(fromRoad(kid.x, kid.z) < 11, 'left the road'); } assert(kid.z < 20); }
// The arrow keys: each goes the way it points, on either kind of street. On screen, up is toward -x and -z, right is toward +x and -z.
const Q = Math.PI / 4; for (const [want, ways] of [[-3 * Q, [[-1, 0], [0, -1]]], [-Q, [[1, 0], [0, -1]]], [Q, [[1, 0], [0, 1]]], [3 * Q, [[-1, 0], [0, 1]]]]) for (const at of [[0, 120], [-150, -55]]) for (const h of [0, 2 * Q, 4 * Q, 6 * Q]) { const kid = new Kid(); Object.assign(kid, { x: at[0], z: at[1], h }); const a = steady(kid, want, true); assert(ways.some(([x, z]) => Math.cos(a) * x + Math.sin(a) * z > 0.9), `${want} ${at} ${h} gave ${a}`); }
for (const s of [...TOYS, ...SIGNS_OUT]) assert(clear(s.x, s.z, 2), `${s.id} is in a wall`); for (const id of ['ball', 'tricycle', 'bat']) assert(TOYS.filter((t) => t.id === id).length > 5); assert([...TOYS, ...SIGNS_OUT].filter((s) => fromRoad(s.x, s.z) > 19).length > 15, 'few in yards');
assert(new Set(stood).size > 2, `it only stood at ${[...new Set(stood)]}`);
// The errand counts by whichever way it is ridden, and points straight at the stop.
for (const way of [[4, 5, 2], [4, 1, 2], [8, 5, 2], [10, 6, 3, 0, 1, 2]]) { const kid = new Kid(), e = new Errand(STOPS), go = (list) => { for (const n of list) { let t = 0; while (hypot(NODES[n][0] - kid.x, NODES[n][1] - kid.z) > 8 && t++ < 3000) { kid.step(1 / 60, { go: 1, want: atan2(NODES[n][1] - kid.z, NODES[n][0] - kid.x) }); e.step(kid); } } }; assert(hypot(START.x - STOPS[0].x, START.z - STOPS[0].z) > 300); e.step(kid); assert(abs(turnTo(e.way, atan2(STOPS[0].z - kid.z, STOPS[0].x - kid.x))) < 1e-6); go([...way, 1]); assert.equal(e.i, 1, `${way}: store not reached`); go([4, 7]); assert(e.done, 'home not reached'); }
// The warning gets quicker and louder all the way in.
for (let f = 94; f > 9; f--) { const a = pace(f + 1), b = pace(f); assert(b.gap < a.gap && b.loud > a.loud && b.gap > 0.2 && b.loud <= 1); }
// Stop anywhere just past it, and it still comes.
for (const z of [75, 70, 60, 45, 20]) { const kid = new Kid(), it = new Creature(), sight = new Sight(); it.phase = 'stalking'; Object.assign(kid, { x: -4, z }); let t = 0; while (t < 20 && !it.caught) { t += 1 / 60; kid.step(1 / 60, {}); sight.aim(kid.x, kid.z, kid.h); it.step(1 / 60, kid, sight); } assert(it.caught, `stuck ${Math.hypot(it.x - kid.x, it.z - kid.z)} feet away with the kid at ${z}`); }
// Stand still and it takes the kid. Look back often enough and it cannot. At full speed it never catches up.
for (const look of [false, true]) { const { it, kid } = ride([4, 3]), sight = new Sight(); it.phase = 'stalking'; let t = 0; while (t < 30 && !it.caught) { t += 1 / 60; kid.step(1 / 60, { back: look && t % 2 > 1 }); sight.aim(kid.x, kid.z, kid.h + kid.look); it.step(1 / 60, kid, sight); } if (look) assert(!it.caught, 'caught while checking'); else { assert(it.caught, 'never caught'); console.log(`standing still, caught after ${t.toFixed(1)} seconds`); } }
console.log(`${TOYS.length} toys, ${SIGNS_OUT.length} signs, it stood: ${stood.join(' ')}`);
console.log(`ok: ${houses.length} houses, ${hedges.length} hedges; first ride`, JSON.stringify(ride([4, 3, 0]).log));

// Real streets, from an answer in the lookup's own form: a grid turned 20 degrees, a curved street, a stray street that joins nothing, and a street that runs off the map.
{
  const { toMap, question } = await import('./js/osm.js'), { build, MADE_UP, STOPS: _, ...town } = await import('./js/streets.js'), lat = 41, lon = -88, kx = 111320 * Math.cos(lat * Math.PI / 180), kz = 110950, c = Math.cos(0.35), s = Math.sin(0.35), at = (x, z) => ({ lon: lon + (x * c - z * s) / kx, lat: lat - (x * s + z * c) / kz }); // meters
  const way = (id, pts) => ({ type: 'way', id, nodes: pts.map((p) => p.join()), geometry: pts.map(([x, z]) => at(x, z)), tags: { highway: 'residential' } }), G = [-200, -100, 0, 100, 200], els = [...G.map((x, i) => way(i, [-400, ...G, 400].map((z) => [x, z]))), ...G.map((z, i) => way(10 + i, G.map((x) => [x, z]))), way(20, Array.from({ length: 12 }, (_, i) => [200 + Math.sin(i / 11 * 3) * 30, i / 11 * 100])), way(21, [[30, 30], [60, 40]]), { type: 'way', id: 30, geometry: [[110, 10], [150, 10], [150, 40], [110, 40], [110, 10]].map(([x, z]) => at(x, z)), tags: { amenity: 'parking' } }];
  const map = toMap({ elements: els }, lat, lon); assert(map.nodes.every(([x, z]) => hypot(x, z) < 801)); assert(map.places.some((p) => p.kind === 'parking')); assert(map.nodes.length < 60 && map.edges.length > 30, `${map.nodes.length} ${map.edges.length}`);
  const slant = Math.max(...map.edges.map(([a, b]) => [map.nodes[a], map.nodes[b]]).filter(([p, q]) => hypot(p[0] - q[0], p[1] - q[1]) > 250).map(([p, q]) => abs(Math.sin(2 * atan2(q[1] - p[1], q[0] - p[0]))))); assert(slant < 0.15, `turned wrong: ${slant}`);
  assert(build(map), 'nothing to ride'); const m = await import('./js/streets.js'); assert(m.houses.length > 60 && m.TOYS.length > 30); assert(fromRoad(m.START.x, m.START.z) < 5); for (const q of [...m.TOYS, ...m.SIGNS_OUT, m.FIRST]) assert(clear(q.x, q.z, 2)); for (const q of m.STOPS) assert(fromRoad(q.x, q.z) < 1);
  for (let i = 0; i < 4; i++) { const kid = new Kid(), it = new Creature(i), sight = new Sight(); let t = 0, moved = 0; while (t < 60 && !it.caught) { t += 1 / 60; const x = it.x, z = it.z; kid.step(1 / 60, { go: 1, want: steady(kid, kid.h + (Math.floor(t / 4 + i) % 3 ? 0 : 1.4)) }); sight.aim(kid.x, kid.z, kid.h); const saw = sight.figure(x, z); it.step(1 / 60, kid, sight); if (x !== it.x) { moved++; assert(!saw && !sight.figure(it.x, it.z), 'moved while seen on real streets'); } } assert(moved || t > 1); }
  assert(!build({ nodes: [[0, 0], [90, 0]], edges: [[0, 1]], real: true }), 'one short street is not enough'); assert(build(MADE_UP)); assert(question(1, 2, 300).includes('(around:300,1,2)'));
  console.log(`lookup ok: ${map.nodes.length} points, ${map.edges.length} lines`);
}
{ const { findZip } = await import('./js/zips.js'), near = (z, la, lo) => { const p = findZip(z); assert(p && abs(p[0] - la) < 0.06 && abs(p[1] - lo) < 0.06, `${z} ${p}`); }; near('60634', 41.946, -87.806); near('10001-1234', 40.75, -73.997); near(' 501 '.replace(' 501 ', '90210'), 34.1, -118.41); near('02139', 42.364, -71.104); near('967010000', 21.39, -157.9); for (const bad of ['00000', '1234', 'abcde', '60634-12', '']) assert(!findZip(bad), bad); console.log('zips ok'); }
