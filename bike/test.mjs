// node bike/test.mjs: rides the test neighborhood and checks the creature keeps to its rule.
import assert from 'node:assert';
import { NODES, links, houses, hedges, solid, fromRoad, turnTo, SIGNS_OUT, START } from './js/streets.js';
import { Sight, Kid, Creature, TOUCH, steady } from './js/rules.js';
const { hypot, atan2, abs } = Math;
assert(houses.length > 40, `only ${houses.length} houses`); for (const s of [START, ...SIGNS_OUT]) assert(fromRoad(s.x, s.z) < 15 && !solid.some((b) => hypot(b.x - s.x, b.z - s.z) < 10));
// Rides along corners, now and then looking back; every frame checks the rule.
function ride(route, { peek = 0, offset = 4, wobble = 0 } = {}) {
  const kid = new Kid(), it = new Creature(), sight = new Sight(), log = []; let t = 0, i = 0, close = 1e9; const dt = 1 / 60;
  while (i < route.length && t < 240) { t += dt; const n = NODES[route[i]], p = i ? NODES[route[i - 1]] : NODES[7], a = atan2(n[1] - p[1], n[0] - p[0]); if (hypot(n[0] - kid.x, n[1] - kid.z) < 11) { i++; continue; }
    const want = atan2(n[1] + Math.cos(a) * offset - kid.z, n[0] - Math.sin(a) * offset - kid.x) + Math.sin(t * 2) * wobble, was = [it.x, it.z], phase = it.phase;
    kid.step(dt, { go: 1, want, back: peek && t % peek < 1 }, [...SIGNS_OUT, ...(it.seen ? [it] : [])]); sight.aim(kid.x, kid.z, kid.h + kid.look); const before = sight.figure(...was); it.step(dt, kid, sight);
    if (it.x !== was[0] || it.z !== was[1]) { assert(!before, 'moved while seen'); assert(!sight.figure(it.x, it.z), 'moved into sight'); }
    close = Math.min(close, hypot(it.x - kid.x, it.z - kid.z)); if (phase !== it.phase) log.push({ t: +t.toFixed(1), to: it.phase, d: Math.round(hypot(it.x - kid.x, it.z - kid.z)), ahead: abs(turnTo(links[4][0] ? atan2(it.z - kid.z, it.x - kid.x) : 0, kid.h)) < 2 }); }
  assert(i === route.length, `stuck on the way to ${route[i]} at ${kid.x | 0},${kid.z | 0}`); return { log, close, it, kid };
}
// The opening: met once, then further down whichever street is turned into, then it follows.
for (const r of [[4, 3, 0], [4, 5, 8], [4, 3, 6], [4, 1, 0, 3], [4, 5, 2, 1]]) { const { log } = ride(r), s = log.find((l) => l.to === 'second'); assert.equal(log[0].to, 'waiting'); assert(s && s.d > 45 && s.d < 130, `${r}: ${JSON.stringify(log)}`); assert(log.some((l) => l.to === 'stalking'), `${r}: never seen again ${JSON.stringify(log)}`); }
for (const peek of [0, 3, 6]) for (const wobble of [0, 0.5]) ride([4, 3, 0, 1, 2, 5, 8, 7, 10, 6, 3, 4, 7], { peek, wobble });
// Stand still with your back to it, and it comes right up behind.
{ const { it, kid } = ride([4, 3]), sight = new Sight(); it.phase = 'stalking'; for (let i = 0; i < 1800; i++) { kid.step(1 / 60, {}); sight.aim(kid.x, kid.z, kid.h); it.step(1 / 60, kid, sight); } const d = hypot(it.x - kid.x, it.z - kid.z); if (!it.seen) assert(d < TOUCH + 1, `stopped ${d} away`); }
// A thumb that is 15 degrees off still goes up the street and stays on it.
for (const e of [-0.26, 0.26]) { const kid = new Kid(); for (let i = 0; i < 560; i++) { kid.step(1 / 60, { go: 1, want: steady(kid, -Math.PI / 2 + e) }); assert(fromRoad(kid.x, kid.z) < 11, 'left the road'); } assert(kid.z < 20); }
console.log(`ok: ${houses.length} houses, ${hedges.length} hedges; first ride`, JSON.stringify(ride([4, 3, 0]).log));
