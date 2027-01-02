// node pop-palooza/test.mjs - a bot plays all 50 stages, upright and sideways, and the rules are checked.
import assert from 'node:assert';
import { Game, HOLD_MAX, HOLD_FIRE, WINDUP } from './js/sim.js';
import { Bot } from './js/bot.js';
import { LEVELS, STAGES, FH, WORD, isBoss, makeLayout } from './js/levels.js';

const DT = 1 / 60;
for (const land of [true, false]) for (let l = 1; l <= 10; l++) for (let s = 1; s <= STAGES; s++) {
  const m = makeLayout(l, s, land);
  assert.equal(m.n, land ? 4 : 5, 'four floors sideways, five upright');
  assert.deepEqual(m.floors[0].gaps, [], 'the bottom is solid');
  for (const f of m.floors.slice(1)) { assert(f.segs.length === 3 && f.gaps.length === 2, 'a middle platform, a gap each side, a platform at each end'); assert(f.segs.every((q) => q[1] - q[0] > 0.9), 'room to stand'); assert(f.gaps.length, 'every upper floor has a way down'); for (const g of f.gaps) assert(g[1] - g[0] >= 2, 'gap is wide enough'); }
}

let clears = 0, runs = 0, slow = [], deaths = 0, bonuses = 0;
const only = process.argv[2];
for (const land of [true, false]) for (let l = 1; l <= 10; l++) for (let s = 1; s <= STAGES; s++) {
  if (only && only !== `${l}-${s}`) continue;
  const g = new Game({ land, level: l, stage: s, seed: l * 100 + s });
  const bot = new Bot(g);
  let t = 0, done = false;
  for (; t < 400 && !done; t += DT) {
    g.update(DT, [bot.think(DT)]);
    for (const e of g.events) {
      if (e.type === 'clear') done = true;
      if (e.type === 'die') deaths++;
      if (e.type === 'bonus') bonuses++;
    }
    g.events.length = 0;
    if (g.state === 'continue') g.insertCoin();
    const m = g.w.map;
    for (const b of [...g.players.filter((p) => !p.dead), ...g.w.enemies, ...g.w.balls, ...g.w.items]) {
      assert(Number.isFinite(b.x + b.y), `finite ${l}-${s}`);
      assert(Math.abs(b.x) <= m.half + 0.01 && b.y >= -0.01, `inside the field ${l}-${s}`);
    }
  }
  runs++; if (done) clears++; else slow.push(`${land ? 'L' : 'P'}${l}-${s}`);
}
console.log(`bot cleared ${clears}/${runs} stages, ${deaths} deaths, ${bonuses} bonus levels; not cleared: ${slow.join(' ') || 'none'}`);
if (only) process.exit();
assert(clears === runs, 'every stage can be finished');

// ---- rules
const empty = (o = {}) => { const g = new Game({ land: true, seed: 3, ...o }); g.w.enemies = []; g.w.map.blocks = []; g.setState('play'); g.w.nextBubble = 1e9; g.players[0].inv = 0; return g; };
const run = (g, secs, inp = {}) => { const ev = []; for (let t = 0; t < secs; t += DT) { g.update(DT, [inp]); ev.push(...g.events); g.events.length = 0; } return ev.map((e) => e.type); };
const dummy = (g, x, y = 0) => { const e = g.addEnemy('spitter', x, y); e.stun = 1e9; return e; };
{ // down drops to the platform below: one push is one floor, never through the bottom, not off a low wall
  for (const land of [true, false]) {
    const g = empty({ land }), p = g.players[0], h = g.w.map.half; dummy(g, h - 0.5); g.w.map.floors = g.w.map.floors.map(() => ({ segs: [[-h, h]], gaps: [] }));
    Object.assign(p, { x: 0, y: 3 * FH, on: 3 }); assert(run(g, 1.5, { down: true }).includes('dropdown')); assert.equal(p.y, 2 * FH, 'holding down is one floor');
    for (const f of [1, 0, 0]) { run(g, 0.1); run(g, 1.2, { down: true }); assert.equal(p.y, f * FH); }
    g.w.map.blocks = [{ f: 1, x: 0, w: 0.8, h: 0.95 }]; Object.assign(p, { x: 0, y: FH + 0.95, on: 1, vy: 0 }); run(g, 0.5); run(g, 0.5, { down: true }); assert(Math.abs(p.y - FH - 0.95) < 0.01, 'a low wall is solid');
  }
}
{ // beam contact must be kept up
  const g = empty(), p = g.players[0]; Object.assign(p, { x: 0, face: 1 });
  const e = dummy(g, 2); run(g, 0.3, { beam: true }); assert(e.suck > 0 && !p.load.length);
  run(g, 0.6); assert.equal(e.suck, 0, 'progress is lost when the beam stops');
  run(g, 1.2, { beam: true }); assert.equal(p.load.length, 1, 'held beam captures');
}
{ // the beam swallows shots, but only in front
  const g = empty(), p = g.players[0]; Object.assign(p, { x: 0, face: 1 }); dummy(g, 9.5).kind = 'mummy';
  g.shoot(2.5, 0.7, -8, 0, 'fire'); g.shoot(1.5, 0.3, 0, 0, 'flame', 0, 9);
  const ev = run(g, 1, { beam: true }); assert.equal(ev.filter((e) => e === 'gulp').length, 2); assert.equal(p.lives, 3); assert.equal(p.load.length, 0);
  g.shoot(-2.5, 0.7, 8, 0, 'fire'); run(g, 1, { beam: true }); assert.equal(p.lives, 2, 'a shot from behind still hurts');
  const h = empty(); dummy(h, 9.5); h.shoot(2.5, 0.7, -8, 0, 'fire'); run(h, 1); assert.equal(h.players[0].lives, 2, 'no beam, no help');
}
{ // monsters wait before firing, and the longer beam works
  const g = empty(), p = g.players[0]; p.inv = 1e9; g.addEnemy('spitter', 5, 0); let t = 0;
  while (!g.w.shots.length && t < 30) { g.update(DT, []); t += DT; }
  assert(t >= HOLD_FIRE + WINDUP - 0.05 && t < 30, 'first shot after ' + t);
  const a = g.reach(p); g.take(p, { kind: 'range', x: 0, y: 0 }); assert(g.reach(p) > a + 1);
}
{ // kept too long, it breaks out and costs a life and the power-ups
  const g = empty(), p = g.players[0]; Object.assign(p, { face: 1, power: 2, speed: 2 });
  dummy(g, 2); const ev = run(g, HOLD_MAX + 1.5, { beam: true });
  assert(ev.includes('warn') && ev.includes('escape') && p.lives === 2 && p.power === 0 && p.speed === 0);
}
{ // swept up before the first bounce, bowled over after it, shatters at the bottom, never hurts the player
  const g = empty(), p = g.players[0]; Object.assign(p, { x: 0, face: 1, load: ['spitter'] });
  dummy(g, 4); dummy(g, -6);
  const ev = run(g, 5);
  assert.deepEqual(ev.filter((e) => ['sweep', 'bounce', 'bowl', 'shatter'].includes(e)), ['sweep', 'bounce', 'bowl', 'shatter']);
  assert.equal(p.lives, 3); assert(ev.includes('clear'));
}
{ // a ball thrown on the top floor works its way down to the bottom
  const g = empty(), p = g.players[0]; Object.assign(p, { x: g.w.map.floors[3].segs[0][0] + 1, y: 3 * FH, face: 1, load: ['spitter'] });
  dummy(g, 0, 0).hide = 1e9; g.w.enemies[0].kind = 'mudman';
  let low = 99; for (let t = 0; t < 12; t += DT) { g.update(DT, []); for (const b of g.w.balls) low = Math.min(low, b.y); }
  assert(low < 0.5, 'ball reached the bottom'); assert.equal(g.w.balls.length, 0);
}
for (const boss of [false, true]) { // the word sends you to the bonus level and back, even mid-boss
  const g = empty(boss ? { stage: 5 } : {}), w = g.w; dummy(g, 9);
  g.word.fill(true); run(g, 0.02); assert(g.w.bonus && g.word.every((v) => !v), 'word resets');
  assert(g.w.items.some((i) => i.kind === 'life'), 'extra life on offer');
  const p = g.players[0]; g.setState('play'); g.w.time = 0.01; p.inv = 0;
  assert(run(g, 25).includes('vampire'), 'vampire comes when time is up');
  assert(g.w === w && !w.bonus, 'back where we were');
}
{ // bosses only take damage from thrown monsters
  const g = empty({ stage: 5 }), b = g.w.boss, p = g.players[0];
  p.inv = 1e9; b.hp = 2; g.w.balls.push({ id: -1, x: b.parts[0].x, y: b.parts[0].y - 0.5, vx: 1, vy: 0, hw: 0.5, r: 0.5, kinds: ['spitter', 'spitter'], n: 2, bounces: 0, spin: 0, p, t: 0 });
  const ev = run(g, 4); assert(ev.includes('bossDown') && ev.includes('clear'));
}
{ // a boss that has just been hit is too dazed to hurt you by touch, then it isn't
  const g = empty({ stage: 5 }), b = g.w.boss, p = g.players[0]; b.spawn = b.cd = 1e9; g.moveBoss = () => {}; b.daze = 1;
  Object.assign(p, { x: b.parts[0].x, y: 0 }); b.parts[0].y = 0.7; run(g, 0.8); assert.equal(p.lives, 3); run(g, 0.5); assert.equal(p.lives, 2);
}
for (const land of [true, false]) for (let l = 1; l <= 10; l++) { // no boss stays on top of someone who is against a wall
  const g = new Game({ land, level: l, stage: 5, seed: l }), b = g.w.boss, p = g.players[0], h = g.w.map.half; g.setState('play'); g.w.time = b.spawn = b.cd = 1e9; b.hp = b.max / 2;
  let near = 0, n = 0;
  for (let t = 0; t < 40; t += DT) {
    const s = t % 20 < 10 ? 1 : -1; Object.assign(p, { x: s * (h - 0.42), y: (Math.floor(t / 2.5) % 4) * FH, vy: 0, on: 0, inv: 1 }); g.update(DT, []); g.events.length = 0;
    if (t % 2.5 > 1.3) { n++; if (!b.away && b.parts.some((c) => Math.hypot(c.x - p.x, c.y - p.y - 0.65) < c.r + 1.2)) near++; }
  }
  assert(near / n < 0.03, `${b.kind} crowds the wall ${near}/${n}`);
}
{ // out of lives, insert a coin
  const g = empty(), p = g.players[0]; dummy(g, 9); p.lives = 1; g.kill(p); run(g, 1.2);
  assert.equal(g.state, 'continue'); g.insertCoin(); assert.equal(g.state, 'play'); assert.equal(p.lives, 3);
}
{ // beat the boss and you're in the next place
  const g = empty({ level: 1, stage: 5 }); assert(g.w.boss); g.w.boss = null; run(g, 8); assert.equal(`${g.level}-${g.stage}`, '2-1');
  const seen = new Set(); for (let s = 1; s <= 4; s++) new Game({ level: 10, stage: s }).w.enemies.forEach((e) => seen.add(e.kind)); assert.equal(seen.size, LEVELS[9].enemies.length, 'the Moon has every monster');
}
{ // walking into a block hops it without going up a floor, both ways, slow or with the vacuum on
  for (const [x, inp] of [[1, { x: 1 }], [-1, { x: -1 }], [1, { x: 1, beam: true }]]) {
    const g = empty(), p = g.players[0], f = 1; g.w.map.floors[f] = { segs: [[-10, 10]], gaps: [] }; g.w.map.blocks = [{ f, x: 0, w: 0.8, h: 0.95 }]; dummy(g, 9, 2 * FH);
    Object.assign(p, { x: -2 * x, y: f * FH, on: f }); let top = 0;
    for (let t = 0; t < 1.6; t += DT) { g.update(DT, [inp]); top = Math.max(top, p.y); }
    assert(p.x * x > 1, 'past the block'); assert(top < 2 * FH - 0.5 && Math.abs(p.y - f * FH) < 0.01, 'still on the same floor');
  }
}
{ // turning the phone keeps the stage going
  const g = empty(); dummy(g, 5, FH); g.turn(false); assert.equal(g.w.map.n, 5); run(g, 1); assert.equal(g.w.enemies.length, 1);
}
for (let l = 1; l <= 10; l++) for (const s of [3, 5]) { // and turning it over and over breaks nothing, bosses and bonus level included
  const g = new Game({ land: false, level: l, stage: s, seed: l }), bot = new Bot(g);
  for (let i = 1; i < 3600; i++) {
    if (i % 97 === 0) g.turn(!g.land);
    if (i === 1500) g.word.fill(true);
    g.update(DT, [bot.think(DT)]); g.events.length = 0; if (g.state === 'continue') g.insertCoin();
  }
}
{ const g = empty({ level: 10, stage: 5 }); assert(g.w.boss); g.w.boss = null; run(g, 8); assert.equal(g.state, 'won'); }
assert.equal(WORD.length, 10); assert.equal(LEVELS.length, 10); assert([1, 2, 3, 4].every((s) => !isBoss(1, s)) && isBoss(1, 5) && isBoss(10, 5));
console.log('ok: rules hold');
