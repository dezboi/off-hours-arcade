// Checks the two worlds: everything stands in the open on solid ground, and every place can be reached. Run: node quantum-waffles/test.mjs
import assert from 'node:assert';
import { WORLDS, CELL } from './js/levels.js';
// A coarse walker: he needs 4 cells of headroom, jumps 4 cells up (8 with the jump artifact) and up to 5 across.
function reach(l, up) {
  const solid = (x, y) => l.at(x, y) === 1, foot = (x, y) => l.at(x, y) > 0 && [1, 2, 3, 4].every((k) => !solid(x, y - k)), seen = new Set(), todo = [[l.ship, l.top[l.ship]]];
  while (todo.length) { const [x, y] = todo.pop(), k = x + ',' + y; if (seen.has(k) || !foot(x, y)) continue; seen.add(k);
    for (const s of [-1, 1]) for (let d = 0; d <= 5; d++) { const X = x + s * d; if (d && solid(X, y - 2) && solid(X, y - 4)) break; for (let j = 0; j <= up; j++) if (l.at(X, y - j) > 0 && !solid(X, y - j - 1)) todo.push([X, y - j]); }
    for (const s of [-1, 0, 1]) { if (!s && l.at(x, y) !== 2) continue; for (let Y = y + (s ? 0 : 1); Y < l.h; Y++) { if (l.at(x + s, Y) > 0) { todo.push([x + s, Y]); break; } } } }
  return seen;
}
for (const l of WORLDS) {
  const plain = reach(l, 4), boots = reach(l, 8), has = (s, x, y) => [-1, 0, 1].some((d) => s.has(x + d + ',' + y));
  for (const [x, y, k] of [...l.ore, ...l.artifacts, ...l.crates]) { assert(!l.at(x, y), `${l.name}: ${k || 'crate'} at ${x},${y} is inside rock`); const f = l.floor(x, y) / CELL; assert(f - y < 12, `${l.name}: ${k} at ${x},${y} hangs in the air`); assert(has(boots, x, f), `${l.name}: ${k || 'crate'} at ${x},${f} can't be reached`); }
  for (const [k, x, y] of l.foes) assert(!l.at(x, y), `${l.name}: ${k} starts inside rock`);
  const jump = l.artifacts.find((a) => a[2] === 'jump'); if (jump) assert(has(plain, jump[0], l.floor(jump[0], jump[1]) / CELL), 'the jump artifact needs no double jump');
  if (l.diner) assert(has(plain, l.diner, l.top[l.diner]), 'the diner can be reached');
  console.log(l.name, 'ok:', plain.size, 'places on foot,', boots.size, 'with the jump artifact');
}
