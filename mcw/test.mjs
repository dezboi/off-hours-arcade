// node mcw/test.mjs - a bot plays all 100 rooms, upright and sideways, and the rules are checked.
import assert from 'node:assert';
import { Game, CHASE, HURRY, FOODS, BOSS_HP } from './js/sim.js';
import { Bot } from './js/bot.js';
import { Thumb } from './js/thumb.js';
import { FH, LAST, makeLayout, roster } from './js/levels.js';

const DT = 1 / 60;
for (const land of [true, false]) {
  const seen = new Set();
  for (let l = 1; l <= LAST; l++) {
    const m = makeLayout(l, land); seen.add(JSON.stringify(m.floors));
    assert.equal(m.n, land ? 6 : 8, 'eight elevations upright, six sideways');
    for (const F of m.floors.slice(1)) if (F.segs.length) assert(F.gaps.some((g) => g[1] - g[0] >= 2), `room ${l} has a way down`);
    assert(m.floors[0].segs.some((s) => m.start.x > s[0] + 0.3 && m.start.x < s[1] - 0.3), 'solid start');
  }
  assert.equal(seen.size, LAST, 'a hundred different rooms');
}
const only = process.argv[2]; let clears = 0, runs = 0, deaths = 0, time = 0; const bad = [], slow = [];
for (const land of [true, false]) for (let l = 1; l <= LAST; l++) {
  if (only && +only !== l) continue;
  const g = new Game({ land, level: l, seed: l * 100 }), bot = new Bot(g); let t = 0, done = false, d = 0;
  for (; t < 420 && !done; t += DT) {
    g.update(DT, bot.think(DT));
    for (const e of g.events) { if (e.type === 'clear' || e.type === 'won') done = true; if (e.type === 'die') d++; }
    g.events.length = 0; if (g.state === 'continue') g.insertCoin();
    const m = g.w.map; for (const b of [g.p, ...g.w.enemies, ...g.w.bubbles, ...g.w.foods]) assert(Number.isFinite(b.x + b.y) && Math.abs(b.x) <= m.half + 0.01 && b.y > -4 && b.y < m.H + 2, `inside room ${l}: ${JSON.stringify(b)}`);
  }
  runs++; deaths += d; time += t; if (done) { clears++; if (t > 150) slow.push(`${land ? 'L' : 'P'}${l}:${Math.round(t)}s`); } else bad.push(`${land ? 'L' : 'P'}${l}`);
  if (only) console.log(land, done, t.toFixed(0), d);
}
console.log(`bot cleared ${clears}/${runs}, ${deaths} lives lost, ${(time / runs).toFixed(0)}s a room; slow: ${slow.join(' ') || 'none'}; not cleared: ${bad.join(' ') || 'none'}`);
if (only) process.exit();
assert.equal(clears, runs, 'every room can be finished');

// ---- rules
const empty = (o = {}) => { const g = new Game({ land: true, seed: 3, level: 1, ...o }); g.w.enemies = []; g.setState('play'); g.w.nextLetter = g.w.nextItem = g.w.nextElement = 1e9; g.p.inv = 0; const e = foe(g, 9, 0); e.far = true; return g; };
function foe(g, x, y = 0, kind = 'hoglet') { const e = g.makeEnemy(kind, 0, 1); Object.assign(e, { x, y, on: Math.round(y / FH), pace: 0, turn: 1e9, cd: 1e9 }); g.w.enemies.push(e); return e; }
const run = (g, s, inp = {}) => { const ev = []; for (let t = 0; t < s; t += DT) { g.update(DT, inp); ev.push(...g.events); g.events.length = 0; } return ev; };
const has = (ev, t) => ev.some((e) => e.type === t);
{ // caught on the way out, not after
  const g = empty(); g.p.x = 0; const e = foe(g, 2.5); run(g, 0.05, { fire: 1 }); run(g, 0.4); assert.equal(e.state, 'caught');
  const h = empty(); h.p.x = 0; const f = foe(h, 6); run(h, 0.05, { fire: 1 }); run(h, 0.6); assert.equal(f.state, 'free', 'too far'); assert(h.w.bubbles[0].solid); const y = h.w.bubbles[0].y; run(h, 1); assert(h.w.bubbles[0].y > y + 0.6, 'floats up');
}
{ // popping two together scores more and makes better food where they land
  const g = empty(); g.p.x = 0; const a = foe(g, 1.6), b = foe(g, 2.2);
  for (const e of [a, b]) { const q = { id: 0, x: e.x, y: 0.5, solid: true, t: 0, life: 9, vx: 0, vy: 0, touch: 0 }; g.w.bubbles.push(q); g.trap(q, e); }
  const ev = run(g, 4, { x: 1 }); assert.deepEqual(ev.filter((e) => e.type === 'popfoe').map((e) => e.n), [1, 2]); assert.equal(ev.filter((e) => e.type === 'turned').length, 2);
}
{ // left too long: out it comes, angry; a life lost calms it
  const g = empty(); g.p.x = -8; const e = foe(g, -6); run(g, 0.05, { fire: 1 }); let ev = run(g, 11); assert(has(ev, 'escape')); assert(e.angry);
  g.p.inv = 0; g.hurt(); assert(!e.angry); assert.equal(g.p.lives, 2);
}
{ // shots are caught too
  const g = empty(); g.p.x = 0; g.fling('fireball', 3, 0.5, -6); const ev = run(g, 0.5, { fire: 1 }); assert(has(ev, 'catch')); assert.equal(g.p.lives, 3);
  g.w.bubbles = []; g.p.inv = 0; g.fling('laser', 3, 0.5, -10); run(g, 0.5); assert.equal(g.p.lives, 2);
}
{ // hurry, then the chaser; both go when a life is lost
  const g = empty(); foe(g, 8); g.p.inv = 1e9; let ev = run(g, HURRY + 1); assert(has(ev, 'hurry')); ev = run(g, CHASE - HURRY); assert(has(ev, 'chaser')); assert(g.w.chaser);
  g.p.inv = 0; g.hurt(); assert.equal(g.w.chaser, null);
}
{ // the last one left is cross
  const g = empty(); run(g, 0.1); assert(g.w.enemies[0].mad);
}
{ // fall through the floor, come in at the roof
  const g = empty({ level: 9 }); const gap = g.w.map.floors[0].gaps[0]; assert(gap); g.p.x = (gap[0] + gap[1]) / 2; g.p.on = -1; g.p.y = 0.2; assert(has(run(g, 1), 'wrap')); assert(g.p.y > 2);
}
{ // down drops to the ledge below, one at a time, and never through the ground
  for (const land of [true, false]) {
    const g = empty({ land }); g.w.map = { ...g.w.map, floors: g.w.map.floors.map(() => ({ segs: [[-g.w.map.half, g.w.map.half]], gaps: [] })) };
    Object.assign(g.p, { x: 0, y: 3 * FH, on: 3 }); assert(has(run(g, DT, { drop: 1 }), 'dropdown')); run(g, 1); assert.equal(g.p.on, 2); assert.equal(g.p.y, 2 * FH);
    for (const f of [1, 0, 0]) { run(g, DT, { drop: 1 }); run(g, 1); assert.equal(g.p.on, f); }
  }
}
{ // stand on a bubble and ride it up
  const g = empty(); g.p.x = 0; g.p.y = 1.6; g.p.on = -1; g.w.map = { ...g.w.map, floors: g.w.map.floors.map((f, i) => (i ? { segs: [], gaps: [] } : f)) }; g.w.bubbles.push({ id: 1, x: 0, y: 0.5, solid: true, t: 0, life: 14, vx: 0, vy: 0, touch: 0 });
  const ev = run(g, 4); assert(has(ev, 'ride')); assert(g.p.y > 3); run(g, 0.1, { jump: 1 }); assert.equal(g.p.ride, null);
}
{ // EXTEND
  const g = empty(); g.word = [true, true, true, true, true, false]; g.collect({ slot: 5, letter: 'D', x: 0, y: 0 }); assert.equal(g.p.lives, 4); const ev = run(g, 6); assert(has(ev, 'stage')); assert.equal(g.level, 2);
}
{ // leftovers become fruit
  const g = empty(); g.w.enemies = []; g.w.bubbles.push({ id: 1, x: 3, y: 5, solid: true, t: 0, life: 14, vx: 0, vy: 0, touch: 0 }); run(g, 0.05); assert.equal(g.state, 'clear'); assert.equal(g.w.foods[0].kind, 'berry');
}
{ // doorway, waffle, Super Mode, back again
  const g = empty({ level: 1 }); g.unbroken = true; g.enter(20); assert(g.w.door); g.setState('play'); const e = g.w.enemies.length; Object.assign(g.p, { x: g.w.door.x, y: g.w.door.y, on: Math.round(g.w.door.y / FH) }); run(g, 0.05); assert(g.w.waffle);
  const bot = new Bot(g); let got = false; for (let t = 0; t < 12; t += DT) { g.update(DT, bot.think(DT)); if (has(g.events, 'waffle')) got = true; g.events.length = 0; if (!g.w.map.secret) break; } assert(got && g.superMode); assert.equal(g.level, 20); assert.equal(g.w.enemies.length, e);
  g.w.enemies = []; g.p.x = -9; g.p.y = 0; g.p.on = 0; g.p.face = 1; const a = foe(g, 5), up = foe(g, 5, FH * 3); run(g, 0.4, { super: 1 }); assert.equal(a.state, 'dying'); assert.equal(up.state, 'free'); run(g, 0.1, { wave: 1 }); run(g, 1.5); assert.notEqual(up.state, 'free'); assert(g.w.waveUsed);
  const h = empty({ level: 1 }); h.hurt(); h.enter(20); assert.equal(h.w.door, null, 'no doorway after losing a life'); h.enter(50); assert.equal(h.w.door, null);
  const k = empty({ level: 19 }); k.enter(20); assert.equal(k.w.door, null, 'nor when starting part way');
}
{ // the warp
  const g = empty(); g.enter(50); assert.equal(g.w.door.kind, 'warp'); g.setState('play'); Object.assign(g.p, { x: g.w.door.x, y: g.w.door.y, on: Math.round(g.w.door.y / FH) }); run(g, 0.05); assert.equal(g.level, 70);
}
{ // out of lives: insert coin and carry on in the same room
  const g = empty({ level: 7 }); g.p.lives = 1; g.hurt(); const ev = run(g, 3); assert(has(ev, 'continue')); g.insertCoin(); assert.equal(g.level, 7); assert.equal(g.p.lives, 3); assert.equal(g.state, 'play');
}
{ // the ending knows about Super Mode
  for (const superMode of [true, false]) { const g = empty({ level: LAST, superMode }); g.hitBoss(BOSS_HP); assert.equal(g.w.boss.state, 'caught'); g.p.inv = 1e9; const bot = new Bot(g); let won = null; for (let t = 0; t < 40 && !won; t += DT) { g.update(DT, bot.think(DT)); won = g.events.find((e) => e.type === 'won'); g.events.length = 0; } assert.equal(won?.superMode, superMode); }
}
{ // turning the phone mid-room
  const g = new Game({ land: true, level: 33, seed: 5 }), bot = new Bot(g); for (let i = 0; i < 40; i++) { for (let t = 0; t < 1; t += DT) g.update(DT, bot.think(DT)); g.turn(!g.land); if (g.state === 'continue') g.insertCoin(); assert(Math.abs(g.p.x) < g.w.map.half); }
}
for (const [size, arm] of [[148, 46], [142, 46], [134, 42]]) { // the thumb: pushes jump, drift and wobble don't
  const go = (from, path) => { const th = new Thumb(size, arm); let n = 0, d = 0, t = 0; const hit = (way) => { if (way > 0) n++; if (way < 0) d++; }; hit(th.press(...from, 0)); for (const [x, y, ms] of path) { const x0 = th.px ?? from[0], y0 = th.py ?? from[1], k = Math.max(1, Math.round(ms / 12)); for (let i = 1; i <= k; i++) { t += ms / k; hit(th.move(x0 + ((x - x0) * i) / k, y0 + ((y - y0) * i) / k, t)); hit(th.wait(t)); } th.px = x; th.py = y; } go.drops = d; return [n, th.x, th.up]; };
  const drops = (...a) => [go(...a)[0], go.drops];
  assert.equal(go([0, 50], [])[0], 1, 'the up arrow is instant');
  assert.deepEqual(go([50, 0], [[56, 30, 700], [50, 60, 900]]), [0, 1, false], 'creeping up while running');
  assert.deepEqual(go([50, 26], [[52, 30, 100]]), [0, 1, false], 'landing in the corner above an arrow');
  assert.equal(go([-50, 0], [[50, 18, 160], [-50, 4, 160], [50, 20, 160]])[0], 0, 'swinging from side to side');
  assert.equal(go([50, 0], [[52, 14, 60], [50, 0, 60], [48, 15, 60], [50, 0, 60]])[0], 0, 'wobbling');
  assert.deepEqual(go([50, 0], [[52, 52, 120]]), [1, 1, true], 'a push while running is a running jump');
  assert.equal(go([50, 0], [[52, 52, 120], [52, 54, 1500]])[0], 1, 'staying up there is still one jump');
  assert.equal(go([50, 0], [[52, 52, 120], [50, 0, 120], [52, 52, 120]])[0], 2, 'back down and up again is two');
  assert.equal(go([50, 0], [[50, 34, 900], [50, 34, 400], [52, 86, 120]])[0], 1, 'a push still works after drifting');
  assert.equal(go([0, 0], [[0, 50, 600], [0, 50, 150]])[0], 1, 'sliding slowly on to the up arrow');
  assert.deepEqual(drops([0, -50], []), [0, 1], 'the bottom of the stick drops at once');
  assert.deepEqual(drops([0, 0], [[0, -52, 120], [0, -54, 1500]]), [0, 1], 'holding down is one drop');
  assert.deepEqual(drops([0, 0], [[0, -52, 120], [0, 12, 80], [0, 0, 60]]), [0, 1], 'coming back from a drop is not a jump');
  assert.deepEqual(drops([0, 0], [[0, -52, 120], [0, 0, 900]]), [0, 1], 'coming back slowly from a drop is still one');
  assert.deepEqual(drops([0, 0], [[0, 52, 120], [0, 0, 900]]), [1, 0], 'and from a jump');
  assert.deepEqual(drops([0, 0], [[0, 52, 120], [0, -12, 80], [0, 0, 60]]), [1, 0], 'coming back from a jump is not a drop');
  assert.deepEqual(drops([0, 0], [[0, -52, 120], [0, 0, 120], [0, -52, 120]]), [0, 2], 'down twice is two');
  assert.deepEqual(drops([50, 0], [[52, -52, 120]]), [0, 1], 'a push down while running');
  assert.deepEqual(drops([50, 0], [[56, -30, 700], [50, -60, 900]]), [0, 0], 'creeping down while running');
  assert.deepEqual(drops([0, 0], [[64, -42, 100]]), [0, 0], 'more sideways than down is just running');
}
console.log('rules hold');
