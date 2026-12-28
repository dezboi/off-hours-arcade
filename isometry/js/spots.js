// Where campfires, chests and glinting ground are, for each square of land. Always the same for the same world.
import { R, LAND, PERCH } from './land.js';
import { hash } from './noise.js';
import { isTown, soft } from './town.js';
import { isIndoor } from './rooms.js';
// PORTAL leads to another world, BOUNCE throws you up onto a crag, JUMP is one of a pair of rings,
// LIFT is the floor of an elevator, which goes to any floor, and STAIR is the end of a flight of stairs to the next floor.
export const SPOT = 7; // numbers sent for each: type, x, z, height, and where it leads (x, z, height)
export const FIRE = 1, CHEST = 2, GLINT = 3, PORTAL = 4, BOUNCE = 5, JUMP = 6, LIFT = 7, STAIR = 8, BOOK = 9, LADDER = 10, COUNTER = 11; // the last three: the odd book, the ladder down, and the secret store's counter
export const doorAt = (start) => [Math.floor(start.x) - 1, Math.floor(start.z) - 1];
// the square beside the first that always has a portal
const sureOf = (seed, theme) => (theme === 'skyscraper' ? [0, 2] : [[1, 0], [0, 1], [-1, 0], [0, -1]][Math.floor(hash(seed, 5, 5, 400) * 4)]);
export const onward = (seed, theme, x, z) => { const [rx, rz] = sureOf(seed, theme); return Math.floor(x / R) === rx && Math.floor(z / R) === rz; };
const cache = new WeakMap();
export function spotsIn(land, rx, rz) {
  let all = cache.get(land); if (!all) cache.set(land, (all = new Map())); const id = rx + ',' + rz; if (all.has(id)) return all.get(id);
  const s = land.square(rx, rz), out = new Map(), took = [], aim = (out.aim = new Map());
  const tower = land.theme === 'skyscraper', town = isTown(land.theme) || isIndoor(land.theme), good = (x, z, room, dig) => { const h = s.h[z * R + x]; if (dig && town && !soft(s.surf[z * R + x])) return false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = (z + b) * R + x + a; if (s.h[i] !== h || s.shape[i] || s.kind[i] !== LAND || s.keep[i]) return false; } return took.every(([u, v]) => Math.abs(u - x) + Math.abs(v - z) > room); };
  const place = (type, n, k, room) => { for (let c = 0, t = 0; c < n && t < (tower ? 900 : town ? 290 : 60); t++) { const x = 2 + Math.floor(hash(land.seed, rx, rz, k + t * 2) * (R - 4)), z = 2 + Math.floor(hash(land.seed, rx, rz, k + t * 2 + 1) * (R - 4)); if (!good(x, z, room, type === GLINT)) continue; took.push([x, z]); out.set(z * R + x, type); c++; } };
  if (!rx && !rz) { const p = land.start(), x = Math.floor(p.x) - 1, z = Math.floor(p.z) + 1; out.set(z * R + x, FIRE); took.push([x, z], [x + 1, z - 1]); if (land.door) { const [u, v] = doorAt(p); out.set(v * R + u, PORTAL); took.push([u, v]); } } else if (!s.bare) place(FIRE, 1, 300, 6);
  for (const m of s.marks || []) { const i = m.z * R + m.x; out.set(i, { book: BOOK, ladder: LADDER, counter: COUNTER }[m.type]); if (m.to) aim.set(i, m.to); }
  if (s.bare) { all.set(id, out); return out; } // the secret store and the prison planet: nothing else turns up there
  place(CHEST, 3, tower ? 2500 : 500, tower ? 9 : 14); place(GLINT, 9, 700, 6);
  // portals turn up here and there; one of the four squares beside the first always has one
  const sure = sureOf(land.seed, land.theme); if ((rx || rz) && ((rx === sure[0] && rz === sure[1]) || hash(land.seed, rx, rz, 401) < 0.42)) place(PORTAL, 1, 410, 7);
  for (const c of s.perches) { out.set(c.z * R + c.x, CHEST); const i = c.pad[1] * R + c.pad[0]; out.set(i, BOUNCE); aim.set(i, [rx * R + c.top[0], rz * R + c.top[1], c.lo + PERCH]); }
  for (const l of s.lifts || []) for (const a of [0, 1]) for (const b of [0, 1]) { const i = (l.z + b) * R + l.x + a; out.set(i, l.type === 'lift' ? LIFT : STAIR); aim.set(i, [l.to[0] + a, l.to[1] + b, l.to[2]]); }
  if (land.theme !== 'plain' && !tower) { // a pair of rings, one low and one as high above it as can be
    const at = []; for (let t = 0; t < 160; t++) { const x = 2 + Math.floor(hash(land.seed, rx, rz, 1300 + t * 2) * (R - 4)), z = 2 + Math.floor(hash(land.seed, rx, rz, 1301 + t * 2) * (R - 4)); if (good(x, z, 5)) at.push([x, z, s.h[z * R + x]]); }
    let best = null; for (const a of at) for (const b of at) { const up = b[2] - a[2], far = Math.hypot(a[0] - b[0], a[1] - b[1]); if (up >= (town ? 1 : land.theme === 'mountain' ? 4 : 3) && far < 21 && (!best || up - far * 0.05 > best[0])) best = [up - far * 0.05, a, b]; }
    if (best) for (const [a, b] of [[best[1], best[2]], [best[2], best[1]]]) { const i = a[1] * R + a[0]; out.set(i, JUMP); aim.set(i, [rx * R + b[0], rz * R + b[1], b[2]]); }
  } all.set(id, out); if (all.size > 60) all.delete(all.keys().next().value); return out;
}
export const spotAt = (land, x, z) => { const rx = Math.floor(x / R), rz = Math.floor(z / R); return spotsIn(land, rx, rz).get((z - rz * R) * R + x - rx * R) || 0; };
export const aimAt = (land, x, z) => { const rx = Math.floor(x / R), rz = Math.floor(z / R); return spotsIn(land, rx, rz).aim.get((z - rz * R) * R + x - rx * R) || [0, 0, 0]; };
