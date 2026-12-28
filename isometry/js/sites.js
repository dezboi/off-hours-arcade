// The things to find in the wild worlds (the user's design, 2026-12-28): the traveling trader, hot springs, the desert ruin, the old forge and the crashed probe.
// They are added to a chunk after it has been made, and only on level, empty ground, so the land and its plants stay just as they were in worlds that are already saved.
import { KINDS, K } from './kinds.js';
import { SPOT } from './spots.js';
import { DUG } from './land.js';
import { hash } from './noise.js';

const C = 16, SQUARE = 4;                              // tiles in a chunk, and chunks along a square of land
// how many places in each square of 64 x 64 tiles are tried for one
export const SITES = { plain: { trader: 2 }, mountain: { trader: 5, hotspring: 5 }, desert: { trader: 2, ruin: 3 }, volcano: { trader: 14, forge: 18 }, moon: { trader: 5, probe: 4 } };
export const isWild = (theme) => theme in SITES;
// what stands at each: the kind of thing, and how far from the middle, before the whole of it is turned. room: how far plants that can be walked through are cleared away
const PARTS = {
  trader: { room: 1.5, list: [['tradertent', 0, 0]] }, hotspring: { room: 1.35, list: [['hotspring', 0, 0]] }, forge: { room: 1.2, list: [['oldforge', 0, 0]] }, probe: { room: 1.5, list: [['crashedprobe', 0, 0]] },
  ruin: { room: 2, list: [['ruincolumns', 0, -1.3], ['scrollstand', 0, 0.2], ['claypot', -1.5, 0.4], ['claypot', 1.5, -0.1], ['claypot', 1.1, 1.5]] },
};
// the plants and other things of a chunk, with what was found room for
export function withSites(seed, theme, c) {
  const want = SITES[theme]; if (!want) return c.inst; const rx = Math.floor(c.cx / SQUARE), rz = Math.floor(c.cz / SQUARE), here = (c.cz - rz * SQUARE) * SQUARE + c.cx - rx * SQUARE, X = c.cx * C, Z = c.cz * C, took = []; let inst = c.inst;
  Object.entries(want).forEach(([name, tries], j) => {
    const mine = Array.from({ length: tries }, (_, n) => Math.floor(hash(seed, rx, rz, 2000 + j * 40 + n) * SQUARE * SQUARE)).includes(here), at = mine && room(seed, c, j, took); if (!at) return; took.push(at);
    const { room: r, list } = PARTS[name], q = Math.floor(hash(seed, at[0], at[1], 2100) * 4), turn = (q * Math.PI) / 2, s = Math.round(Math.sin(turn)), k = Math.round(Math.cos(turn)), x = at[0] + 0.5, z = at[1] + 0.5, rows = [];
    for (let i = 0; i < inst.length; i += 7) if (KINDS[inst[i]].r || Math.hypot(inst[i + 1] - x, inst[i + 3] - z) > r) rows.push(...inst.slice(i, i + 7)); for (const [kind, a, b] of list) rows.push(K[kind], x + a * k + b * s, at[2], z - a * s + b * k, turn, 1, 1); inst = new Float32Array(rows);
  }); return inst;
  // somewhere with five by five tiles of level ground, and nothing solid on them. A tile that has been dug since counts as it was before
  function room(seed, c, j, took) {
    const level = (x, z) => { const i = z * C + x; return c.shape[i] || c.kind[i] || c.firm[i] === 1 ? null : c.h[i] + (c.firm[i] === 2 ? DUG : 0); }, solid = []; for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]]; if (k.r) solid.push([c.inst[i + 1], c.inst[i + 3], (k.r + (k.half || 0)) * c.inst[i + 5]]); }
    for (let t = 0; t < 60; t++) {
      const u = 2 + Math.floor(hash(seed, c.cx, c.cz, 2200 + j * 200 + t * 2) * (C - 4)), v = 2 + Math.floor(hash(seed, c.cx, c.cz, 2201 + j * 200 + t * 2) * (C - 4)), h = level(u, v); if (h === null) continue; let ok = true;
      for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2 && ok; b++) { const y = level(u + a, v + b); ok = y !== null && Math.abs(y - h) < 0.02; } if (!ok) continue; const x = X + u, z = Z + v;
      for (let i = 0; i < c.spots.length && ok; i += SPOT) ok = Math.hypot(c.spots[i + 1] - x, c.spots[i + 2] - z) > 3.4; if (!ok || Math.hypot(x - 32, z - 32) < 6) continue; // never on top of the start
      if (solid.every(([a, b, r]) => Math.hypot(a - x - 0.5, b - z - 0.5) > r + 2.1) && took.every((o) => Math.hypot(o[0] - x, o[1] - z) > 5)) return [x, z, Math.round(h * 1000) / 1000];
    } return null;
  }
}
