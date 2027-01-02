// Checks the worlds by playing them: a walker using the game's own movement tries every walk, jump, drop and stair it can.
// Everything lying about must be in the open and within reach. Run: node quantum-waffles/test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { WORLDS, CELL, GOODS, ARTIFACTS } from './js/levels.js';
const src = readFileSync(new URL('./js/planet.js', import.meta.url), 'utf8'), grab = (n) => src.slice(src.indexOf(`export function ${n}(`), src.indexOf('\n}\n', src.indexOf(`export function ${n}(`)) + 2).replace('export ', '');
const [GRAVITY, JUMP, HALF, HIGH] = /GRAVITY = (\d+), JUMP = (\d+), HALF = (\d+), HIGH = (\d+)/.exec(src).slice(1).map(Number);
const move = new Function('CELL', 'GRAVITY', grab('move') + '\nreturn move;')(CELL, GRAVITY), DT = 1 / 60;
const PLANS = []; for (const d of [-1, 1]) for (const w of [-1, 0, 1]) PLANS.push({ d, want: w, n: 9 }); PLANS.push({ drop: true, d: 0 }, { drop: true, d: -1 }, { drop: true, d: 1 }); for (const d of [-1, 0, 1]) for (const v of d ? [0, d * 168] : [0]) for (const k of d ? [8, 18, 30, 99] : [99]) for (const hold of [5, 99]) PLANS.push({ jump: true, d, v, k, hold }); for (const d of [-1, 1]) for (const k of [12, 20]) PLANS.push({ jump: true, d: 0, late: d, k, hold: 99 });
function reach(l, spots) {
  const seen = new Map(), todo = spots.map(([x, y]) => [x * CELL, y * CELL]), key = (x, y) => Math.round(x / 8) + ',' + Math.round(y / CELL);
  while (todo.length) { const [x, y] = todo.pop(), k = key(x, y); if (seen.has(k)) continue; seen.set(k, [x, y]);
    for (const p of PLANS) { const b = { x, y, vx: p.v || 0, vy: 0, half: HALF, high: HIGH, floor: true }, car = (l.lifts || []).some((q) => x > q.x0 * CELL && x < (q.x1 + 1) * CELL && (q.stops || [q.y0, q.y1]).includes(y / CELL)); if (!car) { move(l, b, 0, false); if (!b.floor) continue; } const thin = b.thin; if (p.drop && !thin) continue; if (p.jump) { b.vy = -JUMP; b.floor = false; }
      for (let i = 0; i < 520; i++) { const go = p.jump ? (p.late ? (i >= p.k ? p.late : 0) : i < p.k ? p.d : 0) : p.drop ? p.d : i < p.n ? p.d : 0; b.vx += (go * 168 - b.vx) * Math.min(1, DT * (b.floor ? 14 : 7)); b.lift = b.vy < 0 && !(p.jump && i < p.hold) ? 1.9 : 1; if (p.drop && !i) b.floor = false; move(l, b, DT, p.drop && i < 13, p.want || 0); if (b.y > l.h * CELL || (l.lava || []).some(([x0, x1, r]) => b.x > x0 * CELL && b.x < (x1 + 1) * CELL && b.y > r * CELL + 8 && b.y < (r + 14) * CELL)) break; for (const q of l.lifts || []) if (b.vy >= 0 && b.x > q.x0 * CELL && b.x < (q.x1 + 1) * CELL && b.y >= q.y0 * CELL && b.y <= q.y1 * CELL + 1) for (const r of q.stops || [q.y0, q.y1]) todo.push([b.x, r * CELL]); if (b.floor && (p.n ? i >= p.n : true)) { todo.push([b.x, b.y]); break; } } } }
  return seen;
}
const fill = (l, g, v) => { for (let x = g.x0 ?? g.x; x <= (g.x1 ?? g.x); x++) for (let y = g.y0; y <= g.y1; y++) l.put(x, y, v); };
const only = process.argv.slice(2).filter((a) => !a.startsWith('-')); for (const l of WORLDS.filter((l) => !only.length || only.includes(l.id))) {
  for (const g of [...l.gates, ...l.rubble]) fill(l, g, 0);
  for (const [x0, x1, y] of l.crumbles || []) for (let x = x0; x <= x1; x++) l.put(x, y, 2);
  const seen = reach(l, [l.ship ? [l.ship + 2.5, l.land(l.ship)] : l.start]), near = (cx, y, r = 30) => { for (let d = -r; d <= r; d += 8) if (seen.has(Math.round(((cx + .5) * CELL + d) / 8) + ',' + Math.round(y / CELL))) return true; return false; }, bad = [], ok = (v, s) => v || bad.push(s);
  for (const [x, y, k = 'crate'] of [...l.ore, ...l.relics, ...l.crates]) { ok(k === 'crate' || GOODS[k] || ARTIFACTS[k], `unknown thing ${k}`); ok(!l.at(x, y), `${k} at ${x},${y} is inside rock`); const f = l.floor(x, y); ok(f / CELL - y < 12, `${k} at ${x},${y} hangs in the air`); ok(near(x, f), `${k} at ${x},${f / CELL} can't be reached`); }
  for (const [k, x, y] of l.foes) ok(!l.solid(x, y), `${k} at ${x},${y} starts inside rock`);
  if (l.diner) ok(near(l.diner, l.land(l.diner) * CELL), 'the diner cannot be reached'); if (l.warp) for (const [x, y] of [l.warp.a, l.warp.b]) ok(near(x, y * CELL), `the arch at ${x},${y} cannot be reached`);
  for (const g of l.gates) for (const x of [g.plate, ...(g.levers || [])]) if (x) ok(near(x, (g.y1 + 1) * CELL), `the switch at ${x} for ${g.id} cannot be reached`);
  for (const w of l.doors || []) { ok(near(w.x, w.y * CELL), `the door at ${w.x} cannot be reached`); const to = WORLDS.find((q) => q.id === w.world); ok(to && to.solid(w.to[0], w.to[1]) && !to.solid(w.to[0], w.to[1] - 1), `the door at ${w.x} leads into rock`); }
  // nowhere to get stuck: from the deepest places the ship can be reached again
  const home = Math.round((l.ship ? l.ship : l.start[0]) * CELL / 8), spots = [...seen.values()], low = [...spots].sort((a, b) => b[1] - a[1]); for (const [x, y] of [low[0], ...Array.from({ length: 5 }, (_, i) => spots[Math.floor(spots.length * (i + .5) / 5)])]) { const back = reach(l, [[x / CELL, y / CELL]]); ok([-6, 0, 6].some((d) => back.has(home + d + ',' + (l.ship ? l.land(l.ship) : l.start[1]))), `stuck at ${Math.round(x / CELL)},${y / CELL}`); }
  if (process.argv.includes('--map')) for (let y = 14; y < l.h; y++) { let s = ''; for (let x = 0; x < l.w; x++) s += seen.has(Math.round((x + .5) * CELL / 8) + ',' + y) ? 'o' : ' #=/'[l.at(x, y)]; console.log(String(y).padStart(3), s); } assert(!bad.length, `${l.name}:\n${bad.join('\n')}`); console.log(l.name, 'ok:', seen.size, 'places on foot');
}
