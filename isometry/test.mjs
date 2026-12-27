// Checks the generated land, the drawn chunks and the save file. Run: node isometry/test.mjs
import assert from 'node:assert';
import { Land, parts, R, C, DEEP, LAND } from './js/land.js';

let slopes = 0, stairs = 0, water = 0, squares = 0, split = 0, levels = new Set(), ms = 0, worst = 0, joinsBad = 0;
for (let seed = 1; seed <= 60; seed++) {
  const land = new Land(seed * 7919);
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, -1]]) {
    const t = performance.now(), s = land.square(a, b), d = performance.now() - t; ms += d; worst = Math.max(worst, d); squares++;
    const p = parts(s); if (p.sizes.length !== 1) split++;
    for (let i = 0; i < R * R; i++) { if (s.shape[i] > 4) stairs++; else if (s.shape[i]) slopes++; if (s.kind[i]) water++; levels.add(Math.floor(s.h[i])); }
  }
  // neighbouring squares meet somewhere you can walk across
  const A = land.square(0, 0), B = land.square(1, 0); let meet = 0;
  for (let z = 0; z < R; z++) { const i = z * R + R - 1, j = z * R; if (A.h[i] === B.h[j] && !A.shape[i] && !B.shape[j] && A.kind[i] !== DEEP && B.kind[j] !== DEEP) meet++; }
  if (!meet) joinsBad++;
}
console.log({ squares, split, joinsBad, slopes, stairs, water: (water / squares / R / R).toFixed(3), levels: levels.size, msAverage: +(ms / squares).toFixed(1), msWorst: +worst.toFixed(1) });
assert.equal(split, 0, 'every square is one connected place'); assert.equal(joinsBad, 0, 'squares connect'); assert(slopes && stairs && water);

import { buildChunk } from './js/chunk.js';
import { KINDS } from './js/kinds.js';
{
  const seen = {}, land = new Land(12345); let most = 0, tris = 0, n = 0, t = 0, slow = 0; land.square(0, 0); land.square(0, -1); land.square(-1, 0); land.square(-1, -1); land.square(1, 0); land.square(1, 1); land.square(0, 1); land.square(1, -1); land.square(-1, 1);
  for (let x = -4; x < 8; x++) for (let z = -4; z < 8; z++) { const a = performance.now(), c = buildChunk(land, x, z), d = performance.now() - a; t += d; slow = Math.max(slow, d); n++; tris += c.idx.length / 3; most = Math.max(most, c.inst.length / 7); for (let i = 0; i < c.inst.length; i += 7) seen[KINDS[c.inst[i]].name] = (seen[KINDS[c.inst[i]].name] || 0) + 1; assert(c.pos.every(Number.isFinite) && c.inst.every(Number.isFinite)); }
  console.log({ chunkMs: +(t / n).toFixed(1), slowest: +slow.toFixed(1), trianglesPerChunk: Math.round(tris / n), mostThings: most, kindsSeen: Object.keys(seen).length, of: KINDS.length }); console.log(seen);
}

// Walk a tireless explorer about through the real loading and movement code.
import { World } from './js/world.js';
import { Player } from './js/player.js';
import { floorAt } from './js/land.js';
import { check, parse, pack } from './js/save.js';
{
  let far = 0, stuck = 0, frames = 0, climbs = 0, drops = 0, deepest = 0;
  for (const seed of [3, 777, 4242, 90210]) {
    const land = new Land(seed), w = new World({ reach: 24, add() {}, drop() {}, clear() {} }, () => { const k = { postMessage(m) { if (m.seed !== undefined) queueMicrotask(() => k.onmessage({ data: { ready: m.seed, start: land.start() } })); else { const c = buildChunk(land, m.cx, m.cz); c.seed = seed; k.onmessage({ data: c }); } } }; return k; });
    const start = await w.open(seed), p = new Player(); p.put(start.x, start.z, start.y); while (w.update(p.x, p.z, true)) ;
    assert.equal(w.floor(p.x, p.z), start.y, 'starts on the ground');
    let a = seed, still = 0, n = seed; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60 * 240; i++) {
      if (i % 90 === 0) a += (rnd() - 0.5) * 1.6; const x = p.x, z = p.z, y = p.y, air = p.air; p.move(w, Math.sin(a), Math.cos(a), 1 / 60); w.update(p.x, p.z); frames++;
      assert([p.x, p.y, p.z].every(Number.isFinite)); assert(!w.shut(p.x, p.z), 'never in deep or unloaded ground'); assert(p.y >= w.floor(p.x, p.z) - 0.55, 'never under the ground');
      if (p.air && !air) drops++; if (p.y > y + 0.01) climbs++;
      if (Math.hypot(p.x - x, p.z - z) < 0.004) { if (++still > 25) { a += 1.9 + rnd(); still = 0; if (++deepest > 14) { stuck++; deepest = 0; } } } else { still = 0; if (Math.hypot(p.x - x, p.z - z) > 0.03) deepest = 0; }
    }
    far = Math.max(far, Math.hypot(p.x - start.x, p.z - start.z)); assert(w.map.size < 80, 'old land is let go');
    const s = pack({ seed, turn: -3, seconds: 12.4, p }), back = parse(JSON.stringify(s)); assert.deepEqual(back, s); assert.equal(back.turn, 1);
  }
  console.log({ frames, furthest: Math.round(far), climbingFrames: climbs, drops, stuck }); assert.equal(stuck, 0);
  for (const bad of ['', '{}', '[]', 'null', '{"game":"isometry"}', '{"game":"isometry","version":1,"seed":5,"player":{"x":"1","y":0,"z":0,"face":0}}']) assert.equal(parse(bad), null);
}
console.log('All good');
