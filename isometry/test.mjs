// Checks the generated land, the drawn chunks and the save file. Run: node isometry/test.mjs
import assert from 'node:assert';
import { Land, parts, R, C, DEEP, LAND, LAVA } from './js/land.js';
import { THEMES, WORLDS, themeOf, sortOf, others, PLACES, seedOf } from './js/themes.js';
const KINDSOF = WORLDS, FAR = ['desert', 'volcano', 'moon', 'alien', 'city', 'suburb', 'moonbase', 'skyscraper'];

let slopes = 0, stairs = 0, water = 0, squares = 0, split = 0, levels = new Set(), ms = 0, worst = 0, joinsBad = 0;
for (const theme of KINDSOF) for (let seed = 1; seed <= 40; seed++) {
  const land = new Land(seed * 7919, theme);
  for (const [a, b] of theme === 'skyscraper' ? [[0, 0], [0, 2], [0, 40], [0, 78], [0, 80]] : [[0, 0], [1, 0], [0, 1], [-1, -1]]) { // the skyscraper's floors lie apart, and are joined by its stairs and elevators
    const t = performance.now(), s = land.square(a, b), d = performance.now() - t; ms += d; worst = Math.max(worst, d); squares++;
    const p = parts(s); if (p.sizes.length !== 1 + s.perches.length) split++;
    for (let i = 0; i < R * R; i++) { if (s.shape[i] > 4) stairs++; else if (s.shape[i]) slopes++; if (s.kind[i]) water++; levels.add(Math.floor(s.h[i])); }
  }
  // neighbouring squares meet somewhere you can walk across
  if (theme === 'skyscraper') continue; const A = land.square(0, 0), B = land.square(1, 0); let meet = 0;
  for (let z = 0; z < R; z++) { const i = z * R + R - 1, j = z * R; if (A.h[i] === B.h[j] && !A.shape[i] && !B.shape[j] && A.kind[i] < DEEP && B.kind[j] < DEEP) meet++; }
  if (!meet) joinsBad++;
}
console.log({ squares, split, joinsBad, slopes, stairs, water: (water / squares / R / R).toFixed(3), levels: levels.size, msAverage: +(ms / squares).toFixed(1), msWorst: +worst.toFixed(1) });
assert.equal(split, 0, 'every square is one connected place'); assert.equal(joinsBad, 0, 'squares connect'); assert(slopes && stairs && water);

import { buildChunk } from './js/chunk.js';
import { KINDS } from './js/kinds.js';
// The same dice every run, so a failure is a real one and can be repeated.
let dice = 20261227; Math.random = () => { dice = (dice + 0x6d2b79f5) | 0; let t = Math.imul(dice ^ (dice >>> 15), 1 | dice); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
{
  for (const [theme, seed] of [...KINDSOF.map((t) => [t, 12345]), ['alien', 12346], ['alien', 12347], ['saturn', 1]]) { const seen = {}, land = new Land(seed, theme); let most = 0, tris = 0, n = 0, t = 0, slow = 0; land.square(0, 0); land.square(0, -1); land.square(-1, 0); land.square(-1, -1); land.square(1, 0); land.square(1, 1); land.square(0, 1); land.square(1, -1); land.square(-1, 1);
  for (let x = -4; x < 8; x++) for (let z = -4; z < 8; z++) { const a = performance.now(), c = buildChunk(land, x, z), d = performance.now() - a; t += d; slow = Math.max(slow, d); n++; tris += c.idx.length / 3; most = Math.max(most, c.inst.length / 7); for (let i = 0; i < c.inst.length; i += 7) seen[KINDS[c.inst[i]].name] = (seen[KINDS[c.inst[i]].name] || 0) + 1; assert(c.pos.every(Number.isFinite) && c.inst.every(Number.isFinite)); }
  console.log({ chunkMs: +(t / n).toFixed(1), slowest: +slow.toFixed(1), trianglesPerChunk: Math.round(tris / n), mostThings: most, kindsSeen: Object.keys(seen).length, of: KINDS.length }); console.log(seen); }
}

// a stand-in for worker.js
const makeWorker = () => { let land, run; const k = { postMessage(m) { if (m.seed !== undefined) { run = m.run; land = new Land(m.seed, m.theme, m.door); for (const d of m.dug || []) land.dug.add(d); queueMicrotask(() => k.onmessage({ data: { ready: run, start: land.start() } })); return; } if (m.dig) land.dug.add(m.dig); const c = buildChunk(land, m.cx, m.cz); c.run = run; c.redo = !!m.redo; k.onmessage({ data: c }); } }; return k; };
// Walk a tireless explorer about through the real loading and movement code.
import { World } from './js/world.js';
import { Player } from './js/player.js';
import { floorAt } from './js/land.js';
import { check, parse, pack, VERSION } from './js/save.js';
import { Game, blank, MONSTER } from './js/game.js';
import { FIRE, CHEST, GLINT, PORTAL, BOUNCE, JUMP, spotsIn } from './js/spots.js';
import { RES, RECIPES, NAMES, STACK, SLOTS, FOOD, ORDERS, TREASURE, WEAPON } from './js/items.js';
import { House, THINGS, USES, HIGH } from './js/house.js';
import { STEP } from './js/land.js';
{
  let far = 0, stuck = 0, frames = 0, climbs = 0, drops = 0, deepest = 0;
  for (const [seed, theme] of [[3], [777], [90210], [5, 'mountain'], [777, 'mountain'], [4242, 'mountain'], [5, 'desert'], [777, 'desert'], [5, 'volcano'], [777, 'volcano'], [5, 'moon'], [777, 'moon'], [5, 'city'], [777, 'city'], [5, 'suburb'], [777, 'suburb'], [5, 'moonbase'], [777, 'moonbase'], [5, 'skyscraper'], [777, 'skyscraper'], [3, 'alien'], [4, 'alien'], [5, 'alien']]) {
    const w = new World({ reach: 24, add() {}, drop() {}, clear() {} }, makeWorker);
    const start = await w.open(seed, [], theme), p = new Player(); p.put(start.x, start.z, start.y); while (w.update(p.x, p.z, true)) ;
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
const makeWorld = () => new World({ reach: 24, add() {}, drop() {}, clear() {} }, makeWorker);
const all = (w, p) => { while (w.update(p.x, p.z, true)); };
const begin = async (seed, life = blank(), at, theme = 'plain', back = null, door = false) => { const w = makeWorld(seed), p = new Player(), said = {}, g = new Game(w, p, (n) => (said[n] = (said[n] || 0) + 1)); g.begin(life, null, { seed, theme, back }); const start = await w.open(seed, life.dug, theme, door); life.safe ??= { ...start }; const a = at || start; p.put(a.x, a.z, a.y); all(w, p); return { w, p, g, said, start }; };
const go = (o, secs, dx = 0, dz = 0) => { for (let i = 0; i < secs * 60; i++) { o.g.update(1 / 60, dx, dz); o.w.update(o.p.x, o.p.z); } };
{
  const o = await begin(12345), { w, p, g, said } = o; let dug = 0; go(o, 1);
  assert([...g.spots.values()].some((s) => s.type === FIRE && s.on), 'the first campfire is beside you and lights'); assert(g.s.safeId && said.safe === 1);
  // digging lowers the ground, once
  for (let k = 0; k < 400 && dug < 60; k++) { const a = k * 2.4; p.face = a; const at = g.target(); if (at) { const h = w.floor(at.x + 0.5, at.z + 0.5); g.dig(); go(o, 1.4); assert(Math.abs(w.floor(at.x + 0.5, at.z + 0.5) - (h - 0.28)) < 1e-6, 'a dug tile is lower'); assert.equal(w.soil(at.x + 0.5, at.z + 0.5), 2); dug++; } g.safeT = 9; go(o, 0.4, Math.sin(a * 0.31), Math.cos(a * 0.31)); }
  assert(dug > 30, 'found places to dig: ' + dug); assert(Object.keys(g.s.items).length > 1, 'digging finds things');
  // the same ground is still dug after saving and loading
  g.s.time = Math.round(g.s.time);
  const s = parse(JSON.stringify(pack({ seed: 12345, turn: 0, seconds: 1, p, life: g.s }))); assert.deepEqual(s.life, JSON.parse(JSON.stringify({ ...g.s, safe: { x: g.s.safe.x, y: g.s.safe.y, z: g.s.safe.z } }))); const b = await begin(12345, s.life, p); for (const d of s.life.dug.slice(-5)) { const [x, z] = d.split(',').map(Number); if (b.w.tile(x, z)) assert.equal(b.w.tile(x, z).h, w.tile(x, z).h); }
  console.log({ dug, items: g.s.items, treasure: g.s.treasure });
}
{ // everything can be made, from exactly what it asks for
  const { g } = await begin(7); g.bench = true; for (const r of RECIPES) { assert(NAMES[r.make]); for (const k in r.need) assert(RES[k] || k === r.after, k); if (r.after) assert(!g.knows(r), 'a secret recipe stays secret'); assert(!g.can(r)); for (const [k, n] of Object.entries(g.cost(r))) g.give(k, n); assert(g.can(r), r.make); assert(g.make(r.make)); assert.equal(g.can(r), false); }
  assert.equal(g.s.most, 6); assert.equal(g.s.weapon, 'plasmasword'); assert.equal(g.s.digger, 'stardrill'); assert.deepEqual(g.s.items, { litcandle: 1, tonic: 1 });
  g.s.hp = 1; assert(g.drink()); assert.equal(g.s.hp, 4); let left = 0; for (const k in RES) left += g.give(k, STACK * SLOTS); assert(left > 0); assert.equal(g.slots(), SLOTS, 'the pack fills up and stops');
}
{ // each kind of monster can hurt you and can be beaten with the first sword
  const tally = {}; for (const name of Object.keys(MONSTER).filter((n) => !MONSTER[n].boss)) { let won = 0, hits = 0, time = 0; for (let k = 0; k < 6; k++) {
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
  const o = await begin(4242), { p, g, w } = o; let chests = 0, glints = 0; for (const [rx, rz] of [[0, 0], [1, 0], [0, 1]]) for (let cx = rx * 64 + 8; cx < rx * 64 + 64; cx += 24) for (let cz = rz * 64 + 8; cz < rz * 64 + 64; cz += 24) { p.put(cx, cz, 0); all(w, p); for (const q of [...g.spots.values()]) { if ((q.type !== CHEST && q.type !== GLINT) || Math.floor(q.x / 64) !== rx || Math.floor(q.z / 64) !== rz || (q.type === CHEST && q.on)) continue; g.beasts = []; p.put(q.x + 0.75, q.z, w.floor(q.x + 0.75, q.z), -Math.PI / 2); if (q.type === GLINT) { for (let k = 0; k < 6 && g.spots.has(q.id); k++) { g.safeT = 9; p.x = q.x + 0.75; p.z = q.z; p.face = -Math.PI / 2; g.dig(); go(o, 1.5); } if (!g.spots.has(q.id)) glints++; } else { go(o, 1); assert(q.on, 'chest opens'); chests++; } } }
  console.log({ chests, glints, treasure: g.s.treasure, gear: g.s.gear }); assert.equal(chests, 9); assert(glints >= 25);
}
{ // a long wander: monsters and creatures come and go, nothing ends up under the ground or stuck in a wall of numbers
  const o = await begin(777), { p, g, w, said } = o; let a = 1, most = 0, ms = 0, worst = 0; const names = new Set(); for (let i = 0; i < 60 * 300; i++) { if (i % 80 === 0) a += Math.random() - 0.5; const x = p.x, z = p.z, t = performance.now(); if (g.nearest(1.6)) g.attack(); g.update(1 / 60, Math.sin(a), Math.cos(a)); const d = performance.now() - t; ms += d; worst = Math.max(worst, d); w.update(p.x, p.z); if (Math.hypot(p.x - x, p.z - z) < 0.004) a += 1.3; if (said.wake > (g.woke || 0)) { g.woke = said.wake; all(w, p); } most = Math.max(most, g.beasts.length); for (const b of g.beasts) { names.add(b.name); assert([b.x, b.y, b.z, b.up].every(Number.isFinite)); const h = w.floor(b.x, b.z); if (h !== null && b.age > 1 && !b.kind.fly && !b.kind.air) assert(b.y > h - 1.3, b.name + ' under ground'); } }
  console.log({ said, most, kinds: names.size, msPerFrame: +(ms / 18000).toFixed(3), worst: +worst.toFixed(1), hp: g.s.hp }); assert(names.size >= 10);
}
{ // a save from step 1 still opens
  const s = check({ game: 'isometry', version: 1, saved: 1, seed: 5, world: 'plain', turn: 1, walked: 9, seconds: 9, player: { x: 1, y: 0, z: 1, face: 0 } }); assert.deepEqual(s.life, blank()); assert.equal(s.back, null); assert.equal(VERSION, 6); assert.equal(s.kept, null); assert.equal(s.life.won, 0); assert.equal(s.home, null);
  const junk = check({ game: 'isometry', version: 2, seed: 5, player: { x: 1, y: 0, z: 1, face: 0 }, life: { hp: 'x', most: 1e9, items: { root: -4, gel: 1.5, nope: 3, clay: 1e12 }, gear: ['nope', 'spear', '__proto__'], weapon: 'nope', dug: [5, 'a', '1,2'], bags: [{ x: 1 }], safe: 4 } }).life; assert.deepEqual(junk.items, { clay: STACK * SLOTS }); assert.deepEqual(junk.gear, ['sword', 'shovel', 'spear']); assert.equal(junk.most, 10); assert.deepEqual(junk.dug, ['1,2']); assert.equal(junk.weapon, 'sword'); assert.equal(junk.bags.length, 0);
}
{ // the mountains: springy caps land you by their chest, rings lead to each other, portals are where they should be
  for (const theme of ['mountain', ...FAR]) { const tower = theme === 'skyscraper'; let caps = 0, rings = 0, highest = 0, first = 0; for (const seed of [11, 12, 13]) {
    const o = await begin(seed, blank(), null, theme), { p, g, w, said } = o, land = new Land(seed, theme); g.next = 1e9;
    for (const [rx, rz] of tower ? [2, 4, 6, 8, 10, 12, 14, 16].map((k) => [0, k]) : [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) for (const [i, type] of spotsIn(land, rx, rz)) {
      const x = rx * R + (i % R), z = rz * R + Math.floor(i / R); if (type === PORTAL && (rx || rz)) first++; if (type !== BOUNCE && type !== JUMP) continue;
      p.put(x + 0.5, z + 0.5, 0); all(w, p); const pad = g.spots.get(x + ',' + z), side = Math.abs(pad.to.x - x - 0.5) > Math.abs(pad.to.z - z - 0.5) ? [0, 1] : [1, 0]; p.put(x + 0.5 + side[0] * 0.95, z + 0.5 + side[1] * 0.95, 0); p.y = w.floor(p.x, p.z); g.hold = null; g.beasts = []; const s = g.spots.get(x + ',' + z), low = p.y; assert(s, 'the spot is there'); const said0 = said.jumped || 0;
      p.x = x + 0.5 + side[0] * 0.4; p.z = z + 0.5 + side[1] * 0.4; go(o, 1.5); assert(Math.hypot(p.x - s.to.x, p.z - s.to.z) < 0.7 && Math.abs(p.y - s.to.y) < 0.35, `${type === BOUNCE ? 'cap' : 'ring'} puts you down where it should: ${[p.x, p.y, p.z]} for ${JSON.stringify(s.to)}`);
      if (type === BOUNCE) { assert(p.y - low >= 2.9); caps++; const chest = [...g.spots.values()].find((c) => c.type === CHEST && Math.hypot(c.x - p.x, c.z - p.z) < 1.6); assert(chest, 'a chest on the crag'); go(o, 2, Math.sin(1), Math.cos(1)); }
      else { rings++; assert.equal((said.jumped || 0) - said0, 1, 'and not straight back again'); highest = Math.max(highest, Math.abs(s.to.y - low)); }
    }
  }
  console.log({ theme, caps, rings, highestJump: highest, portals: first }); assert(caps >= 6 && (tower ? rings === 0 : rings >= 6), theme); // stairs and elevators take the place of rings
    assert(first >= 2); }
}
{ // where portals lead: only new worlds at first; the linked one leads back once another world is kept
  const life = blank(), o = await begin(9, life); for (const s of o.g.spots.values()) if (s.type === PORTAL) assert.equal(s.leads, 'new'); life.link = '5,5'; o.g.back = { seed: 4, world: 'mountain' }; assert.equal(o.g.leads('5,5', 5, 5), 'back'); let back = 0; for (let i = 0; i < 400; i++) back += o.g.leads(i + ',0', i, 0) === 'back'; assert(back > 60 && back < 140);
  let near = 0; for (let seed = 1; seed <= 40; seed++) { const l = new Land(seed), one = [[1, 0], [0, 1], [-1, 0], [0, -1]].some(([a, b]) => [...spotsIn(l, a, b).values()].includes(PORTAL)); near += one; } assert.equal(near, 40, 'every first world has a portal close by'); const l = new Land(5, 'mountain', true); assert([...spotsIn(l, 0, 0).values()].includes(PORTAL), 'the way back stands at the start');
}
{ // there is always a way on: one portal near the start of every world leads somewhere new, whatever the player has done
  let sites = 0, there = 0; for (const theme of KINDSOF) for (let seed = 1; seed <= 12; seed++) { const land = new Land(seed, theme, true), g = new Game({}, {}, () => {}); g.begin(blank(), null, { seed, theme, back: { seed: 1, world: 'plain' } }); let found = 0; for (const [rx, rz] of theme === 'skyscraper' ? [[0, 2]] : [[1, 0], [0, 1], [-1, 0], [0, -1]]) for (const [i, type] of spotsIn(land, rx, rz)) { const x = rx * R + (i % R), z = rz * R + Math.floor(i / R); if (type === PORTAL && g.leads(x + ',' + z, x, z) === 'new') found = 1; } sites++; there += found; if (!found) console.log('no way on beside the start of', theme, seed); }
  console.log({ worlds: sites, withWayOn: there }); assert.equal(there, sites);
}
{ // the monsters far away are just as strong as the ones near the start
  const { p, g, w } = await begin(5); g.next = 1e9; const near = g.add('slime', p.x, p.z, true); p.put(p.x + 700, p.z, 0); all(w, p); const far = g.add('slime', p.x, p.z, true); assert.equal(far.hp, near.hp); assert.equal(far.r, near.r); assert.equal(far.hp, MONSTER.slime.hp);
}
{ // the secret menu's travel list: every kind of world once, each sort of alien world, and Saturn last, all with names and pictures of their own
  assert.deepEqual([...new Set(PLACES.map((o) => o.world))], [...WORLDS, 'saturn']); assert.equal(PLACES.length, WORLDS.length + 3); assert.equal(PLACES.at(-1).world, 'saturn'); assert.equal(new Set(PLACES.map((o) => o.title)).size, PLACES.length); assert(PLACES.every((o) => NAMES[o.pic]));
  for (const o of PLACES) for (let i = 0; i < 20; i++) { const s = seedOf(o.world, o.sort, () => Math.floor(Math.random() * 2 ** 31)); assert.equal(themeOf(o.world, s).title, o.title); }
}
{ // the secret menu upstairs: coins, being invincible, and Durendal, all kept in the save
  const o = await begin(5), { p, g } = o, u = USES.find((q) => q.id === 'secret'); assert.equal(u.level, 2); g.next = 1e9; for (let i = 0; i < 12; i++) g.secret('coins'); assert.equal(g.s.treasure.coin, 12000);
  g.safeT = 0; g.secret('unhurt'); assert(!g.hurt(3, p.x + 1, p.z)); assert.equal(g.s.hp, 5); g.secret('durendal'); g.secret('durendal'); assert.equal(g.s.weapon, 'durendal'); assert.equal(g.s.gear.filter((q) => q === 'durendal').length, 1);
  for (const name of ['slime', 'stalker', 'yeti']) { g.beasts = []; g.act = null; const b = g.add(name, p.x + 0.9, p.z, true); g.attack(); const was = b.hp; go(o, 0.3); assert(b.dead && was - b.hp === 100, 'one blow is enough for ' + name); }
  const r = parse(JSON.stringify(pack({ seed: 5, theme: 'plain', turn: 0, seconds: 1, p, life: g.s, back: null }))); assert.equal(r.life.treasure.coin, g.s.treasure.coin); assert.equal(r.life.unhurt, true); assert.equal(r.life.weapon, 'durendal'); g.s = r.life; g.secret('unhurt'); g.safeT = 0; assert(g.hurt(1, p.x + 1, p.z)); assert.equal(check({ game: 'isometry', version: 5, seed: 1, world: 'plain', player: { x: 1, y: 0, z: 1, face: 0 }, life: { unhurt: 'yes' } }).life.unhurt, false);
}
{ // both worlds are saved, and a damaged one is dropped without losing the rest
  const life = { ...blank(), been: ['plain', 'mountain'], dug: ['1,2'], link: '3,4' }, p = { x: 1, y: 0, z: 2, face: 0, walked: 5 }, back = { seed: 8, world: 'plain', door: false, player: { x: 3, y: 1, z: 4, face: 1 }, place: { dug: ['9,9'], opened: [], fires: ['7,7'], safe: { x: 1, y: 0, z: 1 }, safeId: '7,7', bags: [{ x: 1, y: 0, z: 2, items: { root: 3 } }], link: '6,6', picked: { '8,8': 40 }, felled: { '3,3': 9 } } }, s = pack({ seed: 2, theme: 'mountain', door: true, turn: 0, seconds: 1, p, life, back }), r = parse(JSON.stringify(s)); assert.deepEqual(r, JSON.parse(JSON.stringify(s)));
  for (const bad of [{ ...back, world: 'nope' }, { ...back, world: '__proto__' }, { ...back, seed: 'x' }, { ...back, player: null }, 5, []]) { const q = parse(JSON.stringify({ ...s, back: bad })); assert.equal(q.back, null); assert.deepEqual(q.life.dug, ['1,2']); } assert.equal(parse(JSON.stringify({ ...s, world: 'moonbses' })), null);
  const v2 = check({ game: 'isometry', version: 2, saved: 1, seed: 5, world: 'plain', turn: 1, walked: 9, seconds: 9, player: { x: 1, y: 0, z: 1, face: 0 }, life: { hp: 3, most: 6, items: { root: 4 }, dug: ['1,1'], fires: ['2,2'], safe: { x: 1, y: 0, z: 1 }, safeId: '2,2', gear: ['spear'] } }); assert.equal(v2.life.items.root, 4); assert.deepEqual(v2.life.dug, ['1,1']); assert.equal(v2.life.safeId, '2,2'); assert(v2.life.gear.includes('spear')); assert.equal(v2.back, null); assert.equal(v2.door, false);
}
{ // a cold blade slows, armour softens, a cloak lets you step off anything
  const o = await begin(100, blank(), null, 'mountain'), { p, g } = o; g.give('armour'); g.s.hp = 5; g.hurt(1.5, p.x + 1, p.z); assert.equal(g.s.hp, 4.5); g.give('cloak'); go(o, 0.1); assert(p.floats);
  const names = new Set(); let a = 1; for (let i = 0; i < 60 * 150; i++) { if (i % 80 === 0) a += Math.random() - 0.5; const x = p.x, z = p.z; g.s.hp = 5; if (g.nearest(1.6)) g.attack(); g.update(1 / 60, Math.sin(a), Math.cos(a)); o.w.update(p.x, p.z); if (Math.hypot(p.x - x, p.z - z) < 0.004) a += 1.3; for (const b of g.beasts) names.add(b.name); for (const q of g.shots) assert([q.x, q.y, q.z].every(Number.isFinite)); } console.log('mountain life', [...names].join(' ')); assert(names.size >= 8 && !names.has('slime') && !names.has('rabbit'));
}
{ // jumping: over bushes and onto ledges one step high, but not two, nor over trees or deep water
  const o = await begin(4242), { p, w, g } = o; g.next = 1e9; let one = 0, two = 0, bush = 0, tree = 0, walked = 0; const hopTo = (x, z, dx, dz) => { g.beasts = []; g.s.hp = 5; p.put(x, z, w.floor(x, z)); g.hold = null; go(o, 0.05); go(o, 0.12, dx, dz); g.jump(); let best = p.y; for (let i = 0; i < 45; i++) { go(o, 1 / 60, dx, dz); if (!p.air) best = Math.max(best, p.y); } return best; };
  for (const [ax, az] of [[8, 8], [40, 8], [8, 40], [40, 40], [-24, 8], [8, -24], [72, 8], [8, 72], [-24, -24], [100, 40]]) { p.put(ax, az, 0); all(w, p); for (let x = ax - 14; x < ax + 14; x++) for (let z = az - 14; z < az + 14; z++) for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    if (one > 60 && two > 60) break; const a = w.tile(x, z), b = w.tile(x + dx, z + dz), c = w.tile(x - dx, z - dz); if (!a || !b || !c || a.shape || b.shape || c.shape || a.kind || b.kind || c.h !== a.h || w.shut(x + 0.5, z + 0.5)) continue; const up = b.h - a.h; if (up < 1 || up > 4) continue; const near = [...w.map.values()].some((q) => { for (let i = 0; i < q.solid.length; i += 4) if (Math.hypot(q.solid[i] - x - 0.5 - dx * 0.5, q.solid[i + 1] - z - 0.5 - dz * 0.5) < 1.6 + q.solid[i + 2]) return true; return false; }); if (near) continue;
    const y = w.floor(x + 0.5, z + 0.5), t = w.floor(x + 0.5 + dx, z + 0.5 + dz) - y; const best = hopTo(x + 0.5 - dx * 0.35, z + 0.5 - dz * 0.35, dx, dz), got = best - y > t - 0.3; if (t < 1.05 && t > STEP + 0.05) { one++; assert(got, `up a ledge of ${t} at ${x},${z}: ${p.y - y}`); } else if (t > 1.05) { two++; assert(!got, `not up a ledge of ${t}`); }
  } }
  for (const [cx, cz] of [[0, 0], [40, 0], [0, 40], [-40, 0], [0, -40]]) { p.put(cx, cz, 0); all(w, p); for (const c of [...w.map.values()]) for (let i = 0; i < c.solid.length; i += 4) { const [x, z, r, top] = c.solid.slice(i, i + 4), y = w.floor(x, z); if (bush > 40 && tree > 40) break; if (y === null || r > 0.5) continue; let flat = true; for (let d = -2; d <= 2; d += 0.25) for (const e of [-0.35, 0, 0.35]) { if (w.shut(x + d, z + e) || Math.abs((w.floor(x + d, z + e) ?? 99) - y) > 0.01 || w.tile(x + d, z + e).kind) flat = false; } if (!flat) continue; let alone = true; for (const q of w.map.values()) for (let j = 0; j < q.solid.length; j += 4) if (q !== c || j !== i) if (Math.abs(q.solid[j + 1] - z) < 0.4 + q.solid[j + 2] && Math.abs(q.solid[j] - x) < 2.4) alone = false; if (!alone) continue;
    g.beasts = []; p.put(x - 1.25, z, y); go(o, 0.05); go(o, 0.1, 1, 0); g.jump(); go(o, 0.6, 1, 0); const over = p.x > x; if (top < 99) { bush++; assert(over, `over a low thing ${top - y} high, ${r} wide: ${p.x - x}`); } else { tree++; assert(!over || Math.abs(p.z - z) > 0.3, 'not through a tree'); } } }
  console.log({ ledgesOneStep: one, ledgesHigher: two, jumpedOver: bush, treesStillSolid: tree }); assert(one > 20 && two > 20 && bush > 15 && tree > 15);
}
{ // fruit: picked once, bare for a while, then back; it goes in the pack and gives hearts
  const got = {}; for (const theme of KINDSOF) { const o = await begin(31, blank(), null, theme), { p, g, w, said } = o; g.next = 1e9; let n = 0; for (let k = 0; k < 49 && n < 40; k++) { p.put((k % 7) * 24 - 70, Math.floor(k / 7) * 24 - 60, 0); all(w, p); for (const c of [...w.map.values()]) for (const f of c.fruit) { if (f.bare || (got[f.gives] || 0) >= 6) continue; let a = null; for (let i = 0; i < 12 && !a; i++) { const x = f.x + Math.sin(i / 2) * (f.r + 0.5), z = f.z + Math.cos(i / 2) * (f.r + 0.5); if (!w.shut(x, z) && Math.abs(w.floor(x, z) - f.y) < 0.4) a = [x, z]; } if (!a) continue; g.beasts = []; p.put(a[0], a[1], w.floor(...a)); go(o, 0.05); if (!g.ripe) continue; const q = g.ripe, was = g.s.items[q.gives] || 0; g.pick(); assert(q.bare && q.id in g.s.picked); go(o, 2.5); g.gather(); assert((g.s.items[q.gives] || 0) >= was + 2, 'fruit ends up in the pack'); assert.notEqual(g.ripe, q); got[q.gives] = (got[q.gives] || 0) + 1; n++; } } assert(n >= 5, 'fruit in ' + theme); const id = Object.keys(g.s.picked)[0]; g.s.time += 599; g.regrow(); g.s.time += 20; g.regrow(); assert(!(id in g.s.picked), 'grows back'); const food = Object.keys(g.s.items).find((i) => FOOD[i]); g.s.hp = 5; assert(!g.eat(food)); g.s.hp = 2; assert(g.eat(food)); assert.equal(g.s.hp, 2 + FOOD[food].heals); }
  console.log('picked', got); assert(['apple', 'berries', 'rowanberries', 'juniperberries', 'dates', 'pears', 'firepeppers', 'moonmelon', 'bubblefruit', 'tomatoes', 'peaches', 'strawberries', 'spacebeans', 'lemons'].every((f) => got[f]));
}
{ // home: every room can be walked to, every station reached, and nobody gets through a wall
  const h = new House(), p = new Player(), S = 0.25, key = (l, x, z) => l + ':' + x + ':' + z, seen = new Set([key(1, 8.5, 6.5)]), todo = [[1, 8.5, 6.5]], near = new Set(), rooms = { living: [1, 1.8, 7.4, 3.8, 9], kitchen: [1, 0, 7.4, 0, 3.4], hall: [1, 7.6, 12, 0, 4], frontGarden: [1, 3, 8, 10, 15], backGarden: [1, 8, 11, -4, -1], bedroom: [2, 2.6, 7.2, 4.4, 9], bathroom: [2, 0, 7.2, 1.2, 3.4], landing: [2, 7.6, 12, 0, 4], workroom: [0, 0, 7.2, 1.2, 4.2], storeroom: [0, 1, 7.2, 4.6, 9], cellar: [0, 7.6, 12, 0, 4] }, found = {};
  while (todo.length) { const [l, x, z] = todo.pop(); for (const [k, [a, x0, x1, z0, z1]] of Object.entries(rooms)) if (a === l && x > x0 && x < x1 && z > z0 && z < z1) found[k] = (found[k] || 0) + 1; for (const [a, c] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { h.level = l; p.put(x, z, 0, 0); h.settle(p); p.y = h.floor(x, z); const u = h.near(p, true); if (u) near.add(u.id); for (let i = 0; i < 16; i++) { p.move(h, Math.sign(x + a - p.x) * Math.min(1, Math.abs(x + a - p.x) * 9), Math.sign(z + c - p.z) * Math.min(1, Math.abs(z + c - p.z) * 9), 1 / 60); h.settle(p); } if (Math.hypot(p.x - x - a, p.z - z - c) > 0.09) continue; assert(Math.abs(p.y - h.floor(p.x, p.z)) < 0.2, `on the floor at ${h.level} ${p.x} ${p.z}: ${p.y}`); const k = key(h.level, x + a, z + c); if (!seen.has(k)) { seen.add(k); todo.push([h.level, x + a, z + c]); } } }
  console.log(found, [...near].join(' ')); assert.deepEqual(Object.keys(found).sort(), Object.keys(rooms).sort()); assert.deepEqual([...near].sort(), USES.map((u) => u.id).sort());
  for (const [x, from, way] of [[5, 6.4, 1], [5, 12.2, -1], [10, 3, -1], [10, -3.4, 1]]) { h.shutDoors(); h.level = 1; p.put(x, from, 0); const d = h.doors.find((q) => q.x === x); let moves = 0, least = 1; for (let i = 0; i < 75; i++) { p.move(h, 0, way, 1 / 60); h.settle(p); moves += h.swing(p, 1 / 60).length; if (Math.abs(p.z - d.z) < 0.3) least = Math.min(least, d.k); } assert.equal(least, 1, `the door is open before you reach it: ${least}`); assert.equal(moves, 2, 'opens once and shuts once'); for (let i = 0; i < 40; i++) h.swing(p, 1 / 60); assert(h.doors.every((q) => q.k === 0), 'shut again'); }
  h.level = 1; p.put(8.5, 6.5, 0); let a = 1, seed = 1; const lev = new Set(); for (let i = 0; i < 60 * 240; i++) { if (i % 50 === 0) a += ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 3; if (i % 97 === 0) p.hop(); const l = h.level, ox = p.x, oz = p.z; p.move(h, Math.sin(a), Math.cos(a), 1 / 60); h.settle(p); lev.add(h.level); assert(p.y > (h.level - 1) * HIGH - 3.05 && p.y < h.level * HIGH + 1.4, 'stays on a floor'); assert(h.level === 1 || (p.x > 0 && p.x < 12 && p.z > 0 && p.z < 9), 'inside'); if (l !== h.level) assert(Math.hypot(p.x - ox, p.z - oz) < 0.3); } console.log('wandered on floors', [...lev].sort().join(' '));
}
{ // the remote, the chest, the bench, the mailbox and the parcel
  const o = await begin(4242), { p, g, said } = o, house = new House(); g.remote(); assert.equal(g.act.kind, 'remote'); g.s.hp = 5; g.hurt(0.5, p.x + 1, p.z); assert.equal(g.act, null, 'being hit stops it'); go(o, 1.5); g.remote(); go(o, 0.8); assert.equal(said.remote, 1);
  g.house = house; house.level = 1; p.put(1.6, 6.3, 0); g.s.hp = 2; const home = (t, x = 0, z = 0) => { for (let i = 0; i < t * 60; i++) g.indoors(1 / 60, x, z); }; home(5); assert.equal(g.s.hp, 5, 'the hearth warms you'); g.remote(); home(0.8); assert.equal(said.remote, 2);
  g.give('copper', 10); g.give('clay', 3); g.give('root', 1); g.stash('copper', 9); assert.equal(g.s.items.copper, 1); assert.equal(g.s.home.store.copper, 9); g.stash('clay'); g.stash('root'); const cs = RECIPES.find((r) => r.make === 'coppersword'); g.s.home.store.clay = 4; g.s.home.store.root = 2; assert(!g.can(cs), 'out in the world only the pack counts'); g.bench = true; assert(g.can(cs)); assert(g.make('coppersword')); assert.equal(g.s.items.copper, undefined); assert.equal(g.s.home.store.copper, 4); assert(!g.s.home.store.clay); g.bench = false; assert(g.fetch('copper')); assert.equal(g.s.items.copper, 4); assert(!('copper' in g.s.home.store));
  g.give('crown'); assert(!g.order(ORDERS[0]) || g.s.treasure.coin >= 0); const c0 = g.s.treasure.coin || 0; g.trade('crown'); assert.equal(g.s.treasure.coin, c0 + 20); assert(!g.s.treasure.crown && g.s.known.includes('crown')); const pie = ORDERS.find((q) => q.id === 'pie'); assert(g.order(pie)); assert.equal(g.s.treasure.coin, c0 + 15); assert.deepEqual(g.s.home.parcel, {}); g.deliver(); assert.equal(g.s.home.parcel.pie, 1); assert.deepEqual(g.s.home.orders, {}); assert.deepEqual(g.unwrap(), { pie: 1 }); assert.equal(g.s.items.pie, 1); assert.deepEqual(g.s.home.parcel, {});
  for (const q of ORDERS) assert(NAMES[q.id] && q.cost > 0); for (const t of Object.values(TREASURE)) assert(t.worth > 0);
  g.stash('pie'); g.order(ORDERS[0]); const out = { x: 3, y: 1, z: 4, face: 0 }, s = JSON.parse(JSON.stringify(pack({ seed: 1, theme: 'plain', turn: 0, seconds: 1, p, life: g.s, back: null, out, house }))), r = check(s); assert.deepEqual(r.player, out); assert.equal(r.home.level, 1); assert.deepEqual(r.life.home, g.s.home); assert.deepEqual(r.life.known, g.s.known); assert.equal(check({ ...s, home: { x: 1, z: 1, level: 7, face: 0 } }).home, null); const v3 = check({ ...s, version: 3, home: undefined, life: { ...s.life, home: undefined, picked: undefined, known: undefined } }); assert.deepEqual(v3.life.home, blank().home); assert(v3.life.known.includes('coin')); assert.deepEqual(v3.life.picked, {});
}
{ // life in the newer worlds: only what belongs there, for every sort of alien world
  for (const [theme, seed] of [['moonbase', 100], ['skyscraper', 100], ['city', 100], ['suburb', 100], ['desert', 100], ['volcano', 100], ['moon', 100], ['alien', 99], ['alien', 100], ['alien', 101]]) { const o = await begin(seed, blank(), null, theme), { p, g, w, said } = o, T = themeOf(theme, seed); const names = new Set(); let a = 1, burnt = 0; for (let i = 0; i < 60 * 150; i++) { if (i % 80 === 0) a += Math.random() - 0.5; const x = p.x, z = p.z; g.s.hp = 5; g.s.time += 0; if (g.nearest(1.6)) g.attack(); g.update(1 / 60, Math.sin(a), Math.cos(a)); w.update(p.x, p.z); assert(!w.shut(p.x, p.z)); if (Math.hypot(p.x - x, p.z - z) < 0.004) a += 1.3; for (const b of g.beasts) { names.add(b.name); assert([b.x, b.y, b.z].every(Number.isFinite)); } } for (const n of names) assert(n in T.monsters || n in T.creatures, `${n} in ${theme}`); console.log(theme, sortOf(theme, seed), [...names].join(' '), said); assert(names.size >= 6, theme); }
  assert.equal(new Set([1, 2, 3, 4, 5, 6, 7, 8].map((q) => themeOf('alien', q).title)).size, 3); for (const t of Object.keys(THEMES)) for (const seed of [1, 2, 3]) { const T = themeOf(t, seed); assert(T.sky && T.light && T.title && T.mine, t); }
}
{ // a new portal can lead to any other kind of world, seen before or not, and never to the prison planet
  for (const t of KINDSOF) { assert.deepEqual(others(t), KINDSOF.filter((k) => k !== t)); }
}
{ // lava: nobody walks into it, it burns at the edge, the ward stops that, and bridges cross it
  let bridged = 0, burnt = 0, safe = 0; for (const seed of [5, 6]) { const o = await begin(seed, blank(), null, 'volcano'), { p, g, w, said } = o, land = new Land(seed, 'volcano'); g.next = 1e9; for (const [rx, rz] of [[0, 0], [1, 0], [0, 1]]) { const s = land.square(rx, rz); for (let i = 0; i < R * R; i++) { const X = rx * R + (i % R), Z = rz * R + Math.floor(i / R); if (s.under[i] > -50 && !s.shape[i] && bridged < 60) { p.put(X + 0.5, Z + 0.5, 0); all(w, p); g.beasts = []; assert(!w.shut(X + 0.5, Z + 0.5), 'a bridge can be walked on'); g.hold = null; g.s.hp = 5; const was = said.singe || 0; go(o, 0.3); assert.equal(said.singe || 0, was, 'and does not burn'); bridged++; } } let n = 0; for (let i = 0; i < R * R && n < 12; i++) { if (s.kind[i] !== LAVA || i % R < 2 || s.kind[i - 1] >= DEEP || s.shape[i - 1]) continue; const X = rx * R + (i % R), Z = rz * R + Math.floor(i / R); p.put(X - 0.5, Z + 0.5, 0); all(w, p); if (w.shut(X - 0.5, Z + 0.5)) continue; assert(w.shut(X + 0.5, Z + 0.5), 'lava is shut'); n++; g.beasts = []; g.hold = null; g.s.hp = 5; g.safeT = 0; g.s.gear = g.s.gear.filter((q) => q !== 'ward'); go(o, 0.8, 1, 0); if (g.s.hp < 5) { burnt++; assert(g.s.hp >= 4, 'a little at a time'); g.beasts = []; p.put(X - 0.5, Z + 0.5, w.floor(X - 0.5, Z + 0.5)); g.s.hp = 5; g.safeT = 0; g.hold = null; g.give('ward'); go(o, 0.8, 1, 0); assert.equal(g.s.hp, 5, 'the ward keeps you cool'); safe++; } } } }
  console.log({ bridged, burnt, safe }); assert(bridged >= 30 && burnt >= 15 && safe === burnt);
}
{ // the moon boots reach two steps, and the belt takes a blow now and then
  const o = await begin(4242), { p, w, g } = o; g.next = 1e9; let top = [0, 0]; for (const k of [0, 1]) { if (k) g.give('moonboots'); p.put(o.start.x, o.start.z, o.start.y); go(o, 0.3); const y = p.y; g.jump(); for (let i = 0; i < 70; i++) { go(o, 1 / 60); top[k] = Math.max(top[k], p.y - y); } } console.log('jump heights', top.map((q) => +q.toFixed(2))); assert(top[0] < 1.6 && top[1] > 2);
  g.beasts = []; g.give('belt'); g.s.hp = 5; g.safeT = 0; go(o, 0.1); g.hurt(1, p.x + 1, p.z); assert.equal(g.s.hp, 5, 'the belt takes it'); g.safeT = 0; g.hurt(1, p.x + 1, p.z); assert(g.s.hp < 5, 'but not the next one');
}
{ // the moon pulls less: higher, longer jumps, but no harm in it, and the same old jump indoors
  const up = {}, long = {}; for (const theme of ['plain', 'moon']) { const o = await begin(4242, blank(), null, theme), { p, g } = o; g.next = 1e9; go(o, 0.3); const y = p.y; let top = 0, t = 0; g.jump(); do { go(o, 1 / 60); top = Math.max(top, p.y - y); t += 1 / 60; } while (p.air && t < 9); up[theme] = +top.toFixed(2); long[theme] = +t.toFixed(2); }
  console.log('jumps', up, 'seconds in the air', long); assert(up.moon > up.plain * 1.4 && up.moon < 2.6 && long.moon > long.plain * 1.8);
}
{ // the city and the suburbs: streets, blocks, names over the stores, and nobody inside a wall
  const { K } = await import('./js/kinds.js'), { STORES, CIVIC, CORNER, HOMES } = await import('./js/town.js'), { floorAt: at } = await import('./js/land.js'), seen = new Set(); const all2 = (o) => all(o.w, o.p);
  for (const theme of ['city', 'suburb']) { let fires = 0, chests = 0, glints = 0, road = 0, built = 0, soft = 0; for (let seed = 1; seed <= 30; seed++) { const land = new Land(seed * 31, theme); for (const [a, b] of [[0, 0], [1, 0], [-1, 1]]) {
    const s = land.square(a, b), n = { [FIRE]: 0, [CHEST]: 0, [GLINT]: 0 }; for (const [i, type] of spotsIn(land, a, b)) { if (type in n) n[type]++; assert(!s.built[i], 'nothing to find is inside a building'); if (type === GLINT) assert(s.surf[i] <= 2, 'buried things are in soft ground'); }
    assert(n[FIRE] >= 1 && n[CHEST] >= 3 && n[GLINT] >= 5, `${theme} ${seed} ${a},${b}: ${Object.values(n)}`); fires += n[FIRE]; chests += n[CHEST]; glints += n[GLINT];
    for (const [name, x, z] of s.things) { assert(name in K, name); seen.add(name); assert(x >= 0 && z >= 0 && x < R && z < R); } for (let i = 0; i < R * R; i++) { road += s.surf[i] === 3; built += s.built[i]; soft += s.surf[i] <= 2; } } const q = land.start(); assert(land.square(0, 0).surf[q.z >= 0 ? Math.floor(q.z) * R + Math.floor(q.x) : 0] !== 3 || q.x < 0 || q.z < 0, 'you do not start in the road'); }
    console.log(theme, { fires, chests, glints, road: +(road / 90 / R / R).toFixed(2), built: +(built / 90 / R / R).toFixed(2), green: +(soft / 90 / R / R).toFixed(2) }); assert(road / 90 / R / R < 0.4 && built > 0 && soft / 90 / R / R > 0.15); }
  for (const n of [...Object.values(STORES).flat(), ...Object.values(CIVIC).flat(), ...CORNER, ...HOMES]) assert(seen.has(n), n + ' stands somewhere');
  for (const theme of ['city', 'suburb']) { const o = await begin(8, blank(), null, theme), { p, w, g } = o; g.next = 1e9; let walls = 0, tried = 0; const s = new Land(8, theme).square(0, 0); for (let i = 0; i < R * R && tried < 60; i += 3) { if (!s.built[i] || s.built[i - 1] || s.keep[i - 1] === 2) continue; const x = (i % R) - 0.5, z = Math.floor(i / R) + 0.5; p.put(x, z, 0); all2(o); if (w.shut(x, z)) continue; p.y = w.floor(x, z); g.beasts = []; g.hold = null; go(o, 0.05); g.jump(); go(o, 1.2, 1, 0); tried++; const t = w.tile(p.x, p.z); if (!w.shut(p.x, p.z) && p.y < w.floor(p.x, p.z) + 2) walls++; } console.log(theme, { ranAtAWall: tried, keptOut: walls }); assert(tried > 8 && walls === tried); }
}
{ // things made in the towns: skates, wellies, umbrella, gloves
  const o = await begin(8, blank(), null, 'suburb'), { p, g, w } = o; g.next = 1e9; go(o, 0.1); const slow = g.stride(); g.give('skates'); assert(g.stride() > slow && g.stride() > 1.28); g.give('wellies'); go(o, 0.1); assert(p.wades); const far = g.has('gloves'); g.give('gloves'); assert(!far && g.has('gloves'));
  for (const has of [0, 1]) { if (has) g.give('umbrella'); g.s.gear = g.s.gear.filter((q) => q !== 'belt'); let hurt = 0; for (let k = 0; k < 8; k++) { g.s.hp = 5; g.safeT = 0; g.down = 0; g.hold = null; g.shots = [{ x: p.x + 1.2, y: p.y + 0.7, z: p.z, vx: -6, vy: 1, vz: 0, age: 0, hurt: 1, look: 'waterball' }]; go(o, 0.6); hurt += g.s.hp < 5; } console.log(has ? 'with' : 'without', 'an umbrella, hit', hurt, 'of 8'); assert(has ? hurt === 0 : hurt >= 6); }
}
{ // the indoor worlds: every floor of the skyscraper is one connected place, its stairs and elevators match up, and the moon-base keeps its air in
  const { FLOORS, floorOf, floorZ, levelsOf, LEVELS, VOID, isIndoor } = await import('./js/rooms.js'), { LIFT, STAIR } = await import('./js/spots.js'), { K } = await import('./js/kinds.js'); let chests = 0; const types = new Set();
  for (const seed of [5, 777, 90210]) { const land = new Land(seed, 'skyscraper'), names = levelsOf(seed); assert.equal(names.length, FLOORS); assert.equal(names[0], 'lobby'); assert.equal(names[FLOORS - 1], 'roof'); for (const n of names) assert(LEVELS[n].name && LEVELS[n].short); names.forEach((n) => types.add(n));
    for (let f = 1; f <= FLOORS; f++) { const s = land.square(0, (f - 1) * 2), p = parts(s), spots = spotsIn(land, 0, (f - 1) * 2), n = {}; assert.equal(p.sizes.length, 1 + s.perches.length, `floor ${f} is one place`); for (const [i, type] of spots) { n[type] = (n[type] || 0) + 1; if (type !== LIFT && type !== STAIR) continue; const [x, z, y] = spots.aim.get(i), to = land.tile(x, z, {}); assert.equal(to.h, y, `floor ${f}: the other end is level`); assert(!to.built && !to.kind && to.surf !== VOID); if (type === STAIR) assert.equal(Math.abs(floorOf(z) - f), 1, 'stairs go to the next floor'); }
      assert.equal(n[LIFT], 8, 'two elevators'); assert.equal(n[STAIR], f === 1 || f === FLOORS ? 4 : 8); assert(n[FIRE] >= 1 && n[CHEST] >= 3, `floor ${f}: ${JSON.stringify(n)}`); chests += n[CHEST]; assert.equal(floorOf(floorZ(f) + 40), f); for (const [name] of s.things) assert(name in K, name); } assert.equal([...spotsIn(land, 0, 2).values()].filter((t) => t === PORTAL).length, 1, 'a portal on the second floor'); }
  // up the stairs on foot, and down again; into the elevator
  const o = await begin(5, blank(), null, 'skyscraper'), { p, g, w, said } = o; g.next = 1e9; let last = null; g.say = (n, a) => { said[n] = (said[n] || 0) + 1; if (n === 'stairs' || n === 'lift') last = a; }; p.put(26, 29.5, 4); all(w, p); go(o, 0.1);
  go(o, 4, 0, -1); assert.equal(said.stairs, 1, 'said once'); assert(p.y > 5.8); p.put(last.to.x, last.to.z, last.to.y); all(w, p); g.hold = { x: p.x, z: p.z, r: 1.6 }; p.y = w.floor(p.x, p.z); go(o, 4, 0, 1); assert.equal(said.stairs, 1, 'and not straight back'); assert.equal(floorOf(p.z), 2); assert(Math.abs(p.y - 4) < 0.1, 'up from the landing onto the floor');
  p.put(29, floorZ(2) + 29, 4); all(w, p); const opened = said.slide || 0; go(o, 3, 0, -1); assert.equal(said.lift, 1); assert(said.slide > opened, 'the doors open');
  // monsters can't open a door that nobody stands near
  let shut = 0; for (const theme of ['moonbase', 'skyscraper']) { const q = await begin(777, blank(), null, theme); all(q.w, q.p); for (const c of q.w.map.values()) for (const d of c.doors) if (!d.lift && Math.hypot(d.x - q.p.x, d.z - q.p.z) > 6) { const e = d.along ? [0, 1.2] : [1.2, 0], b = { x: d.x + e[0], z: d.z + e[1], y: d.y, bad: true, kind: { r: 0.3 } }, there = q.w.floor(b.x, b.z); if (there === null) continue; assert(!q.g.open(b, d.x, d.z)); shut++; const was = [q.p.x, q.p.z]; q.p.x = b.x; q.p.z = b.z; assert(q.g.open(b, d.x, d.z), 'but it opens with the player there'); [q.p.x, q.p.z] = was; } }
  // moon dust pulls lightly, a floor pulls as ever
  const m = await begin(31, blank(), null, 'moonbase'), pulls = {}; m.g.next = 1e9; for (let k = 0; k < 40 && Object.keys(pulls).length < 2; k++) { m.p.put((k % 7) * 20 - 60, Math.floor(k / 7) * 20 - 60, 0); all(m.w, m.p); for (const c of m.w.map.values()) for (let i = 0; i < 256; i += 7) { const x = c.cx * 16 + (i % 16) + 0.5, z = c.cz * 16 + Math.floor(i / 16) + 0.5; if (c.kind[i] || c.surf[i] in pulls || pulls[c.surf[i] ? 'floor' : 'dust']) continue; m.p.put(x, z, m.w.floor(x, z)); m.g.update(1 / 60, 0, 0); pulls[c.surf[i] ? 'floor' : 'dust'] = m.p.pull; } } assert.deepEqual(pulls, { dust: 0.42, floor: 1 });
  console.log({ types: types.size, chests, shut }); assert(types.size >= 12 && shut > 6);
}
{ // things made indoors: magnet, medical backpack, badge, slippers
  const o = await begin(100), { p, g } = o; g.next = 1e9; go(o, 0.2); const lay = () => { g.drops = [{ n: 1, id: 'coin', x: p.x + 3, z: p.z, y: p.y + 0.2, t: 1, age: 1 }]; g.s.treasure = {}; g.hold = null; go(o, 1.5); return g.s.treasure.coin || 0; }; assert.equal(lay(), 0); g.give('magnet'); assert.equal(lay(), 1); g.give('goldbadge'); assert.equal(lay(), 2);
  for (const s of g.spots.values()) if (s.type === FIRE) g.spots.delete(s.id); g.s.hp = 2; go(o, 13); assert.equal(g.s.hp, 2); g.give('medipack'); go(o, 13); assert.equal(g.s.hp, 2.5);
}
{ // the skyscraper's stores, vending machines and seats, and what is bought for home
  const { floorZ, FLOORS } = await import('./js/rooms.js'), { CLOTHES, LOOK, HOMEWARE, SNACKS, ROOMFUL } = await import('./js/items.js');
  const count = {}, tried = {}; for (const seed of [7, 99]) {
    const o = await begin(seed, blank(), null, 'skyscraper'), { w, p, g } = o; g.give('coin', 900);
    for (let f = 1; f <= FLOORS; f++) {
      p.put(32, floorZ(f) + 32, 4); all(w, p); const uses = [...w.map.values()].flatMap((c) => c.uses).filter((u) => Math.abs(u.z - floorZ(f) - 32) < 40); const here = {};
      for (const u of uses) {
        count[u.name] = (count[u.name] || 0) + 1; if ((here[u.name] = (here[u.name] || 0) + 1) > 3) continue; g.beasts = []; g.shots = []; g.next = 1e9; let found = null; // from some side of it, standing on open floor, it can be used
        const c = Math.cos(u.turn), q = Math.sin(u.turn), e = u.r + 0.4; for (const [a, b] of [[0, e], [u.half, e], [-u.half, e], [0, -e], [u.half, -e], [-u.half, -e], [u.half + e, 0], [-u.half - e, 0]]) { const x = u.x + a * c + b * q, z = u.z - a * q + b * c; if (found) break; if (w.shut(x, z) || w.tile(x, z).kind || Math.abs(w.floor(x, z) - u.y0) > 0.3) continue; p.put(x, z, w.floor(x, z)); if (!p.free(w, x, z)) continue; g.hold = null; g.act = null; go(o, 1 / 60); if (g.thing?.use === u) found = { x: p.x, z: p.z }; }
        tried[u.name] = (tried[u.name] || [0, 0]); tried[u.name][found ? 0 : 1]++; if (!found || u.what !== 'rest') continue;
        g.s.hp = 1; assert(g.rest(u)); assert.equal(p.face, u.turn); go(o, 2.2); assert.equal(g.s.hp, 2, 'hearts come back while resting'); assert(g.thing.up); const kept = check(JSON.parse(JSON.stringify(pack({ seed, theme: 'skyscraper', turn: 0, seconds: 1, p, life: g.s, back: null })))); assert(Math.hypot(kept.player.x - found.x, kept.player.z - found.z) < 0.01, 'saved where they stood');
        if (f % 3 === 0) { go(o, 0.1, 1, 0); assert.equal(g.act, null, 'walking gets up'); } else if (f % 3 === 1) { g.safeT = 0; g.hurt(0.5, p.x + 1, p.z); assert.equal(g.act, null, 'a hit gets the explorer up'); } else { g.jump(); assert.equal(g.act, null); } assert.equal(p.seat, null); assert(Math.hypot(p.x - found.x, p.z - found.z) < 0.7 && !w.shut(p.x, p.z), 'back on the floor');
      }
    }
  }
  console.log(count, tried); for (const n of ['till', 'clothesrack', 'shopshelf', 'mannequin', 'vending', 'lounger', 'sofa', 'hotelbed']) assert(count[n] && tried[n][0] > tried[n][1] * 9, n + ' can be used');
  const o = await begin(7), { p, g } = o; assert(!g.clothe('tophat') && !g.snack('candybar') && !g.furnish('aquarium'), 'nothing without coins'); g.give('coin', 100); assert(g.clothe('tophat')); assert.equal(g.s.treasure.coin, 88); assert.equal(g.s.look.hat, 'tophat'); assert(!g.clothe('tophat') && g.s.treasure.coin === 88, 'not sold twice'); assert(g.wear('strawhat') && !g.wear('beret')); g.wear('nohat');
  for (const c of SNACKS) { const n = g.s.treasure.coin; assert(g.snack(c.id)); assert.equal(g.s.treasure.coin, n - c.cost); assert(FOOD[c.id].heals); } g.s.hp = 1; assert(g.eat('candybar') && g.s.hp === 2 && !g.s.items.candybar);
  assert(g.furnish('aquarium')); g.give('coin', 500); assert(!g.setDown('aquarium'), 'only at home'); const house = new House(); g.house = house; house.level = 2; p.put(4, 5.2, 0, 0); house.settle(p); assert(g.setDown('aquarium')); const [a] = g.s.home.set; assert.deepEqual(g.s.home.goods, {}); for (let i = 0; i < 90; i++) g.indoors(1 / 60, 0, 1); assert(p.z < a.z - 0.5 || Math.abs(p.x - a.x) > 0.9, 'it is in the way'); p.put(a.x, a.z - 0.7, 0); g.indoors(1 / 60, 0, 0); assert.equal(g.near.id, 'own'); assert.equal(g.near.o, a); g.spin(a); assert(g.takeUp(a)); assert.deepEqual(g.s.home, { ...g.s.home, set: [], goods: { aquarium: 1 } });
  // wherever the explorer stands, what is put down leaves them free to walk, and fills no doorway
  const down = [0, 0, 0]; let no = 0; for (const level of [0, 1, 2]) for (let x = 0.4; x < 12; x += 0.7) for (let z = 0.4; z < 9; z += 0.7) for (const turn of [0, 1, 2, 3]) { house.goods = []; house.level = level; const q = { x, z }; if (house.clear(q, 0.27)) continue; const at = (p.put(x, z, 0, (turn * Math.PI) / 2), house.settle(p), house.space(HOMEWARE.aquarium.half, p, [])); if (!at) { no++; continue; } down[level]++; house.goods = [{ id: 'aquarium', ...at }]; assert(!house.clear(q, 0.27), 'not on their toes'); } console.log({ down, no }); assert(Math.min(...down) > 60, 'room on every storey');
  g.give('coin', 9000); while (g.furnish('palmpot')); assert.equal(g.crowd, ROOMFUL); house.level = 2; p.put(4.6, 6.4, 0, 0); house.settle(p); assert(g.setDown('palmpot'));
  const s = JSON.parse(JSON.stringify(pack({ seed: 7, theme: 'plain', turn: 0, seconds: 1, p, life: g.s, back: null }))), r = check(s); assert.deepEqual(r.life.home, g.s.home); assert.deepEqual(r.life.look, g.s.look); assert.deepEqual(r.life.clothes, ['tophat']);
  const bad = check({ ...s, life: { ...s.life, clothes: ['tophat', 'tophat', 'nope', 'strawhat', 7], look: { hat: 'beret', top: 'tophat', feet: 'constructor' }, home: { ...s.life.home, goods: { nope: 3, aquarium: 1e9 }, set: [null, { id: 'nope' }, { id: 'aquarium', level: 1, turn: 0, x: 1e9, z: 1 }, { id: 'aquarium', level: 1, turn: 0, x: 3, z: 6 }] } } }); assert.deepEqual(bad.life.clothes, ['tophat']); assert.deepEqual(bad.life.look, LOOK); assert.equal(bad.life.home.set.length, 1); assert.equal(bad.life.home.goods.aquarium, ROOMFUL - 1);
  const v5 = check({ ...s, version: 5, life: { ...s.life, clothes: undefined, look: undefined, home: { store: {}, orders: {}, parcel: {} } } }); assert.deepEqual(v5.life.look, LOOK); assert.deepEqual(v5.life.home, blank().home); for (const [id, c] of Object.entries(CLOTHES)) assert(NAMES[id] && c.cost >= 0);
}
{ // the top of the skyscraper: the odd book, the ladder behind it, and the secret store
  const { floorZ, inStore } = await import('./js/rooms.js'), { RARE } = await import('./js/items.js'); assert(!WORLDS.includes('saturn')); for (const t of WORLDS) assert(!others(t).includes('saturn'), 'no portal leads to the prison planet');
  for (const seed of [7, 99]) {
    const o = await begin(seed, blank(), null, 'skyscraper'), { w, p, g, said } = o, to = (q) => { p.put(q.x, q.z, q.y); all(w, p); p.y = w.floor(p.x, p.z); go(o, 0.1); }; g.next = 1e9; go(o, 0.1); const sees = (t) => [...g.spots.values()].find((q) => q.type === t);
    // walk in at the study's door from the roof
    to({ x: 32, z: floorZ(40) + 15.5, y: 4 }); for (let i = 0; i < 300 && !g.thing; i++) go(o, 1 / 60, 0, -1); assert.equal(g.thing?.label, 'An odd book', 'the book can be walked up to'); const book = g.thing.o; g.pull(book); go(o, 0.1); assert.equal(g.thing.label, 'Climb the secret ladder'); assert(said.secret && g.s.opened.includes(book.id));
    to(book.to); assert(inStore('skyscraper', p.z) && !w.shut(p.x, p.z)); const ladder = sees(10), counter = sees(11); assert(ladder && counter); g.next = 0; go(o, 40); assert.equal(g.beasts.length, 0, 'nothing gets into the store');
    let reached = false; for (let i = 0; i < 600 && !reached; i++) { const x = counter.x + 0.5 - p.x, z = counter.z + 1.2 - p.z, d = Math.hypot(x, z) || 1; go(o, 1 / 60, x / d, z / d); reached = g.thing?.o === counter; } assert(reached, 'the counter can be walked up to');
    assert(!g.buy('candle'), 'nothing without coins'); g.give('coin', 505); assert(g.buy('candle')); assert.equal(g.s.treasure.coin, 5); assert(g.sold('candle') && !g.buy('candle')); assert(g.knows(RECIPES.find((r) => r.make === 'litcandle'))); for (const r of RARE) assert(NAMES[r.id] && r.id !== 'ringshard'); assert(!g.can(RECIPES[0])); g.give('ringshard'); assert(g.make('litcandle')); assert(g.sold('candle') && !g.s.items.candle && !g.s.items.ringshard);
    to(ladder.to); assert(!inStore('skyscraper', p.z) && !w.shut(p.x, p.z)); assert.equal(sees(9).on, true, 'the ladder stays open');
  }
}
{ // a shard of Saturn's ring turns up now and then where the moon glints
  const T = themeOf('moon', 1); assert.equal(T.rare[0], 'ringshard'); assert(T.rare[1] > 0.02 && T.rare[1] < 0.2);
}
{ // the prison planet: walk from the landing to the arena, and fight Kaiwan three ways
  const { ARENA, awake, KAIWAN } = await import('./js/kaiwan.js'), fight = async (weapon, hp, skill, worn) => {
    const o = await begin(1, blank(), null, 'saturn', { seed: 1, world: 'plain' }, true), { p, g, w, said } = o; go(o, 0.2); assert([...g.spots.values()].some((s) => s.type === PORTAL && s.leads === 'back')); assert([...g.spots.values()].some((s) => s.type === FIRE && s.on));
    for (let i = 0; i < 60 * 25 && !awake(g); i++) { const x = 32.5 - p.x, z = 16.5 - p.z; go(o, 1 / 60, Math.sign(x) * Math.min(1, Math.abs(x)), z < 0 ? -1 : 0); } assert(awake(g), 'the arena can be walked to, and he wakes'); const b = g.boss; g.remote(); assert(said.noremote);
    g.give(weapon); if (worn) g.give(worn); g.s.weapon = weapon; g.s.most = hp; g.s.hp = hp; const moods = {}; let t = 0, low = hp;
    for (; t < 300 && !b.dead && !g.down; t += 1 / 60) { const x = b.x - p.x, z = b.z - p.z, d = Math.hypot(x, z); moods[b.mood] = 1; let u = d > 1.7 ? x / d : 0, v = d > 1.7 ? z / d : 0;
      if (skill) { if (b.mood === 'slam') { u = -x / d; v = -z / d; } else if (b.mood === 'charge' || b.mood === 'paw') { u = z / d; v = -x / d; } for (const m of g.marks) if (Math.hypot(m.x - p.x, m.z - p.z) < 1.4) { const a = Math.atan2(p.x - m.x, p.z - m.z); u = Math.sin(a); v = Math.cos(a); } if (Math.hypot(p.x - ARENA.x, p.z - ARENA.z) > 11) { u = (ARENA.x - p.x) / 11; v = (ARENA.z - p.z) / 11; } for (const q of g.waves) { const e = Math.hypot(p.x - q.x, p.z - q.z) - q.r; if (e > 0 && e < 1.1) p.jump = true; } }
      if (d < 2.4) g.attack(); go(o, 1 / 60, u, v); if (!b.dead) low = g.s.hp; assert(Math.hypot(b.x - ARENA.x, b.z - ARENA.z) < ARENA.r, 'he stays in the arena'); }
    return { o, won: !!b.dead, lost: !!g.down, t: Math.round(t), low, moods: Object.keys(moods).length };
  };
  const tally = {}; for (const [name, weapon, hp, skill, worn] of [['careless, first sword', 'sword', 5, false], ['careful, first sword', 'sword', 5, true], ['careful, amber blade, shell vest', 'amberblade', 8, true, 'vest'], ['careful, moon blade, armour', 'moonblade', 8, true, 'armour'], ['careful, plasma sword, armour', 'plasmasword', 8, true, 'armour'], ['careless, plasma sword, armour', 'plasmasword', 8, false, 'armour']]) { let won = 0, t = 0, left = 0, kinds = 0; for (let k = 0; k < 6; k++) { const f = await fight(weapon, hp, skill, worn); won += f.won; t += f.t / 6; left += f.low / 6; kinds = Math.max(kinds, f.moods); if (f.won) { const g = f.o.g; assert.equal(g.s.won, 1); assert(g.done.has(KAIWAN)); go(f.o, 4); assert.equal(g.beasts.length, 0); assert(!g.boss || g.boss.dead); } if (f.lost) { go(f.o, 3); assert(!awake(f.o.g), 'he is back in his place after you fall'); go(f.o, 1); assert.equal(f.o.g.boss.hp, f.o.g.boss.kind.hp); } } tally[name] = { won: won + '/6', seconds: Math.round(t), left: +left.toFixed(1), kinds }; } console.log(tally);
  assert(parseInt(tally['careless, first sword'].won) <= 1, 'he is not a pushover'); assert(parseInt(tally['careful, plasma sword, armour'].won) >= 4, 'he can be beaten');
}
{ // a save made on the prison planet keeps both of the other worlds
  const p = { x: 32.5, y: 4, z: 54.5, face: 0 }, other = (world) => ({ seed: 5, world, door: true, player: { x: 1, y: 0, z: 2, face: 0 }, place: {} }), life = blank(); life.won = 2; life.items.litcandle = 1;
  const s = parse(JSON.stringify(pack({ seed: 1, theme: 'saturn', turn: 0, seconds: 3, door: true, p, life, back: other('city'), kept: other('moon') }))); assert.equal(s.world, 'saturn'); assert.equal(s.back.world, 'city'); assert.equal(s.kept.world, 'moon'); assert.equal(s.life.won, 2); assert.equal(s.life.items.litcandle, 1);
}
{ // cliffs: down any depth on a rope, up any height with the P-CAD, in every kind of world
  let downs = 0, ups = 0, deepest = 0, highest = 0, none = 0, refused = 0; for (const theme of KINDSOF) {
    const o = await begin(31, blank(), null, theme), { p, g, w, said } = o, land = new Land(31, theme); g.next = 1e9; g.spawn = () => {}; g.touch = () => {}; let here = 0; for (const [rx, rz] of theme === 'skyscraper' ? [[0, 0]] : [[0, 0], [1, 0], [0, 1]]) { const s = land.square(rx, rz); for (let i = 0; i < R * R && here < 40; i++) {
      const x = i % R, z = (i / R) | 0; if (x < 3 || z < 3 || x > R - 4 || z > R - 4) continue; for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const j = (z + dz) * R + x + dx, drop = s.h[i] - s.h[j]; if (drop <= 1.3 || (drop <= 3.2 && (x * 7 + z * 3) % 23) || s.shape[i] || s.shape[j] || s.kind[i] || s.kind[j] || s.built?.[i] || s.built?.[j]) continue;
        const X = rx * R + x + 0.5, Z = rz * R + z + 0.5, clear = () => { const q = { x: p.x, z: p.z, y: p.y }; return !w.clear(q, 0.27); };
        // up: from the foot, facing the rock
        g.s.gear = ['sword', 'shovel', 'pcad']; p.put(X + dx * 0.85, Z + dz * 0.85, s.h[j], Math.atan2(-dx, -dz)); all(w, p); g.act = null; if (clear()) { go(o, 0.05); if (g.cliff) { const top = g.cliff.top; g.climb(); assert(p.leap?.line === 'pcad'); g.hurt(1, p.x, p.z); go(o, 9); assert(!p.leap && Math.abs(p.y - top) < 0.6 && !w.shut(p.x, p.z), 'stands at the top'); ups++; highest = Math.max(highest, drop); } else none++; }
        // down: walking off the top
        g.s.gear = ['sword', 'shovel']; p.put(X, Z, s.h[i], Math.atan2(dx, dz)); all(w, p); if (!clear()) continue; if (drop > p.reach) { go(o, 1.2, dx, dz); if (Math.abs(p.y - s.h[i]) > 0.3) continue; refused++; } g.give('rope'); p.put(X, Z, s.h[i], 0); g.act = null; let t = 0; while (!p.leap && t++ < 60) g.update(1 / 60, dx, dz); if (!p.leap) { none++; continue; } assert.equal(p.leap.line, 'rope'); const low = p.leap.c.low; go(o, 9); assert(!p.leap && Math.abs(p.y - low) < 0.6 && !w.shut(p.x, p.z), 'stands at the foot'); downs++; here += drop > p.reach ? 1 : 0.2; deepest = Math.max(deepest, drop);
      } } }
  } console.log({ downs, ups, deepest, highest, refused, none }); assert(downs > 150 && refused > 40 && ups > 150 && deepest >= 6 && none < (downs + ups) * 0.25);
}
{ // axes: each one better than the last, trees come down, leave wood and a stump, are remembered, and grow again
  const line = ['flintaxe', 'copperaxe', 'ironaxe', 'obsidianaxe', 'plasmaaxe'].map((id) => WEAPON[id]); for (let i = 1; i < line.length; i++) assert(line[i].hurt > line[i - 1].hurt && line[i].chops < line[i - 1].chops);
  const o = await begin(7), { p, g, w } = o; g.spawn = () => {}; const by = (t) => { for (let k = 0; k < 12; k++) { const x = t.x + Math.sin(k / 2) * (t.r + 0.5), z = t.z + Math.cos(k / 2) * (t.r + 0.5); if (!w.shut(x, z) && Math.abs(w.floor(x, z) - t.y) < 0.2 && !w.clear({ x, z, y: t.y }, 0.27)) { p.put(x, z, t.y); return true; } } }, trees = () => [...w.map.values()].flatMap((c) => c.trees); assert(trees().length > 20);
  let t = trees().find((q) => !q.cut && by(q)); assert(t); go(o, 0.1); assert.equal(g.tree, null, 'no axe, nothing to chop with'); g.chop(); assert(!g.act); assert(!g.can(RECIPES.find((r) => r.make === 'flintaxe'))); g.give('flint', 4); g.give('root', 4); assert(!g.make('flintaxe'), 'only at the bench'); g.bench = true; assert(g.make('flintaxe')); g.bench = false; assert.equal(g.s.weapon, 'flintaxe');
  const fell = () => { const had = g.s.items.wood || 0; let n = 0; while (!t.cut && n++ < 9) { g.tree = t; g.chop(); go(o, 0.6); } go(o, 2.5); return [n, (g.s.items.wood || 0) - had]; }; g.wield('sword'); go(o, 0.1); assert.equal(g.tree, t); const [n, got] = fell(); assert.equal(n, 5); assert(t.id in g.s.felled); assert(got + g.drops.filter((d) => d.id === 'wood').length >= 3); 
  const s = parse(JSON.stringify(pack({ seed: 7, turn: 0, seconds: 1, p, life: g.s }))); assert.deepEqual(s.life.felled, g.s.felled); const b = await begin(7, s.life, p); assert([...b.w.map.values()].flatMap((c) => c.trees).find((q) => q.id === t.id).cut, 'still felled after loading');
  g.s.time += 1300; g.regrow(); assert(t.cut, 'not while the player is close'); p.put(t.x + 16, t.z, 0); g.regrow(); assert(!t.cut && !(t.id in g.s.felled)); g.give('plasmaaxe'); assert.equal(g.axe(), 'plasmaaxe'); assert(by(t)); go(o, 0.1); assert.equal(fell()[0], 1);
  g.wield('flintaxe'); t = trees().find((q) => !q.cut && by(q)); go(o, 0.1); g.attack(); assert.equal(g.act.tree?.cut, false, 'an axe in the hand swings at a tree when there is nothing to fight'); go(o, 0.6); const m = g.add('beetle', p.x + 0.9, p.z, true); if (m) { g.attack(); assert.equal(g.act.tree, null, 'but at a monster first'); go(o, 0.6); assert(m.hp < 6); }
}
console.log('All good');
