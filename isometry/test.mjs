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
import { check, parse, pack, VERSION } from './js/save.js';
import { Game, blank, MONSTER } from './js/game.js';
import { FIRE, CHEST, GLINT } from './js/spots.js';
import { RES, RECIPES, NAMES, STACK, SLOTS } from './js/items.js';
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
    const s = pack({ seed, turn: -3, seconds: 12.4, p, life: blank() }), back = parse(JSON.stringify(s)); assert.deepEqual(back, s); assert.equal(back.turn, 1);
  }
  console.log({ frames, furthest: Math.round(far), climbingFrames: climbs, drops, stuck }); assert.equal(stuck, 0);
  for (const bad of ['', '{}', '[]', 'null', '{"game":"isometry"}', '{"game":"isometry","version":1,"seed":5,"player":{"x":"1","y":0,"z":0,"face":0}}']) assert.equal(parse(bad), null);
}

// Dig, fight, gather, make things, fall and come back, with the real rules.
const makeWorld = (seed) => { let land = new Land(seed); return new World({ reach: 24, add() {}, drop() {}, clear() {} }, () => { const k = { postMessage(m) { if (m.seed !== undefined) { land = new Land(m.seed); for (const d of m.dug || []) land.dug.add(d); queueMicrotask(() => k.onmessage({ data: { ready: m.seed, start: land.start() } })); return; } if (m.dig) land.dug.add(m.dig); const c = buildChunk(land, m.cx, m.cz); c.seed = land.seed; c.redo = !!m.redo; k.onmessage({ data: c }); } }; return k; }); };
const all = (w, p) => { while (w.update(p.x, p.z, true)); };
const begin = async (seed, life = blank(), at) => { const w = makeWorld(seed), p = new Player(), said = {}, g = new Game(w, p, (n) => (said[n] = (said[n] || 0) + 1)); g.begin(life, { x: 0, y: 0, z: 0 }); const lost = !life.safeId, start = await w.open(seed, life.dug); if (lost) life.safe = { ...start }; const a = at || start; p.put(a.x, a.z, a.y); all(w, p); return { w, p, g, said, start }; };
const go = (o, secs, dx = 0, dz = 0) => { for (let i = 0; i < secs * 60; i++) { o.g.update(1 / 60, dx, dz); o.w.update(o.p.x, o.p.z); } };
{
  const o = await begin(12345), { w, p, g, said } = o; let dug = 0; go(o, 1);
  assert([...g.spots.values()].some((s) => s.type === FIRE && s.on), 'the first campfire is beside you and lights'); assert(g.s.safeId && said.safe === 1);
  // digging lowers the ground, once
  for (let k = 0; k < 400 && dug < 60; k++) { const a = k * 2.4; p.face = a; const at = g.target(); if (at) { const h = w.floor(at.x + 0.5, at.z + 0.5); g.dig(); go(o, 1.4); assert(Math.abs(w.floor(at.x + 0.5, at.z + 0.5) - (h - 0.28)) < 1e-6, 'a dug tile is lower'); assert.equal(w.soil(at.x + 0.5, at.z + 0.5), 2); dug++; } g.safeT = 9; go(o, 0.4, Math.sin(a * 0.31), Math.cos(a * 0.31)); }
  assert(dug > 30, 'found places to dig: ' + dug); assert(Object.keys(g.s.items).length > 1, 'digging finds things');
  // the same ground is still dug after saving and loading
  const s = parse(JSON.stringify(pack({ seed: 12345, turn: 0, seconds: 1, p, life: g.s }))); assert.deepEqual(s.life, JSON.parse(JSON.stringify({ ...g.s, safe: { x: g.s.safe.x, y: g.s.safe.y, z: g.s.safe.z } }))); const b = await begin(12345, s.life, p); for (const d of s.life.dug.slice(-5)) { const [x, z] = d.split(',').map(Number); if (b.w.tile(x, z)) assert.equal(b.w.tile(x, z).h, w.tile(x, z).h); }
  console.log({ dug, items: g.s.items, treasure: g.s.treasure });
}
{ // everything can be made, from exactly what it asks for
  const { g } = await begin(7); for (const r of RECIPES) { assert(NAMES[r.make]); for (const k in r.need) assert(RES[k], k); assert(!g.can(r)); for (const [k, n] of Object.entries(g.cost(r))) g.give(k, n); assert(g.can(r), r.make); assert(g.make(r.make)); assert.equal(g.can(r), false); }
  assert.equal(g.s.most, 6); assert.equal(g.s.weapon, 'amberblade'); assert.equal(g.s.digger, 'amberspade'); assert.deepEqual(g.s.items, { tonic: 1 });
  g.s.hp = 1; assert(g.drink()); assert.equal(g.s.hp, 4); let left = 0; for (const k in RES) left += g.give(k, STACK * SLOTS); assert(left > 0); assert.equal(g.slots(), SLOTS, 'the pack fills up and stops');
}
{ // each kind of monster can hurt you and can be beaten with the first sword
  const tally = {}; for (const name of Object.keys(MONSTER)) { let won = 0, hits = 0, time = 0; for (let k = 0; k < 6; k++) {
    const o = await begin(100 + k), { p, g } = o; for (const f of g.spots.values()) g.spots.delete(f.id); g.next = 1e9; let at = null; for (let t = 0; t < 40 && !at; t++) at = g.place(3, 5, '', false); assert(at); const b = g.add(name, ...at, true); b.angry = true; for (let i = 0; i < 24 && !o.said.ouch; i++) go(o, 0.5); hits += o.said.ouch ? 1 : 0;
    g.s.hp = 50; g.down = 0; for (let i = 0; i < 60 * 40 && g.beasts.includes(b); i++) { const d = Math.hypot(b.x - p.x, b.z - p.z); const far = d > 1.2 || Math.abs(b.y - p.y) > 1; if (d < 1.7) g.attack(); g.update(1 / 60, far ? (b.x - p.x) / d : 0, far ? (b.z - p.z) / d : 0); time += 1 / 60; } won += b.dead ? 1 : 0; }
    tally[name] = { hurtYou: hits + '/6', beaten: won + '/6', seconds: +(time / 6).toFixed(1) }; assert(hits >= 4, name + ' can hurt you'); assert(won >= 5, name + ' can be beaten'); } console.log(tally);
}
{ // falling: resources stay behind, everything else comes back with you, and the bag can be fetched
  const o = await begin(12345), { p, g, w, said } = o; go(o, 1); g.give('root', 7); g.give('amber', 2); g.give('tonic'); g.give('spear'); g.give('crown'); const home = { ...g.s.safe }; let a = 0.7; for (let i = 0; i < 60 * 6; i++) { const x = p.x, z = p.z; g.safeT = 1; g.update(1 / 60, Math.sin(a), Math.cos(a)); w.update(p.x, p.z); if (Math.hypot(p.x - x, p.z - z) < 0.004) a += 1.1; }
  const have = { ...g.s.items }; delete have.tonic; const spot = { x: p.x, z: p.z }; g.safeT = 0; g.power = {}; g.s.hp = 0.25; assert(g.hurt(1, p.x + 1, p.z)); assert.equal(said.fall, 1); assert.deepEqual(g.s.bags[0].items, have); assert.deepEqual(Object.keys(g.s.items), ['tonic']); go(o, 2.3); assert.equal(said.wake, 1); assert(Math.hypot(p.x - home.x, p.z - home.z) < 0.6); assert.equal(g.s.hp, g.s.most); assert(g.has('spear') && g.s.treasure.crown);
  const s = parse(JSON.stringify(pack({ seed: 1, turn: 0, seconds: 1, p, life: g.s }))); assert.deepEqual(s.life.bags, g.s.bags); p.put(spot.x, spot.z, g.s.bags[0].y); all(w, p); p.y = w.floor(p.x, p.z); go(o, 0.2); assert.equal(g.s.bags.length, 0); assert.equal(g.s.items.root, have.root); 
}
{ // chests and glints: every one near the start can be reached and opened, once
  const o = await begin(4242), { p, g, w } = o; let chests = 0, glints = 0; for (const [rx, rz] of [[0, 0], [1, 0], [0, 1]]) for (let cx = rx * 64 + 8; cx < rx * 64 + 64; cx += 24) for (let cz = rz * 64 + 8; cz < rz * 64 + 64; cz += 24) { p.put(cx, cz, 0); all(w, p); for (const q of [...g.spots.values()]) { if (q.type === FIRE || Math.floor(q.x / 64) !== rx || Math.floor(q.z / 64) !== rz || (q.type === CHEST && q.on)) continue; g.beasts = []; p.put(q.x + 0.75, q.z, w.floor(q.x + 0.75, q.z), -Math.PI / 2); if (q.type === GLINT) { for (let k = 0; k < 6 && g.spots.has(q.id); k++) { g.safeT = 9; p.x = q.x + 0.75; p.z = q.z; p.face = -Math.PI / 2; g.dig(); go(o, 1.5); } if (!g.spots.has(q.id)) glints++; } else { go(o, 1); assert(q.on, 'chest opens'); chests++; } } }
  console.log({ chests, glints, treasure: g.s.treasure, gear: g.s.gear }); assert.equal(chests, 9); assert(glints >= 25);
}
{ // a long wander: monsters and creatures come and go, nothing ends up under the ground or stuck in a wall of numbers
  const o = await begin(777), { p, g, w, said } = o; let a = 1, most = 0, ms = 0, worst = 0; const names = new Set(); for (let i = 0; i < 60 * 300; i++) { if (i % 80 === 0) a += Math.random() - 0.5; const x = p.x, z = p.z, t = performance.now(); if (g.nearest(1.6)) g.attack(); g.update(1 / 60, Math.sin(a), Math.cos(a)); const d = performance.now() - t; ms += d; worst = Math.max(worst, d); w.update(p.x, p.z); if (Math.hypot(p.x - x, p.z - z) < 0.004) a += 1.3; if (said.wake > (g.woke || 0)) { g.woke = said.wake; all(w, p); } most = Math.max(most, g.beasts.length); for (const b of g.beasts) { names.add(b.name); assert([b.x, b.y, b.z, b.up].every(Number.isFinite)); const h = w.floor(b.x, b.z); if (h !== null && b.age > 1 && !b.kind.fly && !b.kind.air) assert(b.y > h - 1.3, b.name + ' under ground'); } }
  console.log({ said, most, kinds: names.size, msPerFrame: +(ms / 18000).toFixed(3), worst: +worst.toFixed(1), hp: g.s.hp }); assert(names.size >= 12);
}
{ // a save from step 1 still opens
  const s = check({ game: 'isometry', version: 1, saved: 1, seed: 5, world: 'plain', turn: 1, walked: 9, seconds: 9, player: { x: 1, y: 0, z: 1, face: 0 } }); assert.deepEqual(s.life, blank()); assert.equal(VERSION, 2);
  const junk = check({ game: 'isometry', version: 2, seed: 5, player: { x: 1, y: 0, z: 1, face: 0 }, life: { hp: 'x', most: 1e9, items: { root: -4, gel: 1.5, nope: 3, clay: 1e12 }, gear: ['nope', 'spear', '__proto__'], weapon: 'nope', dug: [5, 'a', '1,2'], bags: [{ x: 1 }], safe: 4 } }).life; assert.deepEqual(junk.items, { clay: STACK * SLOTS }); assert.deepEqual(junk.gear, ['sword', 'shovel', 'spear']); assert.equal(junk.most, 10); assert.deepEqual(junk.dug, ['1,2']); assert.equal(junk.weapon, 'sword'); assert.equal(junk.bags.length, 0);
}
console.log('All good');
