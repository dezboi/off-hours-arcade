// Where campfires, chests and glinting ground are, for each square of land. Always the same for the same world.
import { R, LAND } from './land.js';
import { hash } from './noise.js';
export const FIRE = 1, CHEST = 2, GLINT = 3;
const cache = new WeakMap();
export function spotsIn(land, rx, rz) {
  let all = cache.get(land); if (!all) cache.set(land, (all = new Map())); const id = rx + ',' + rz; if (all.has(id)) return all.get(id);
  const s = land.square(rx, rz), out = new Map(), took = [];
  const good = (x, z, room) => { const h = s.h[z * R + x]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = (z + b) * R + x + a; if (s.h[i] !== h || s.shape[i] || s.kind[i] !== LAND || s.keep[i]) return false; } return took.every(([u, v]) => Math.abs(u - x) + Math.abs(v - z) > room); };
  const place = (type, n, k, room) => { for (let c = 0, t = 0; c < n && t < 60; t++) { const x = 2 + Math.floor(hash(land.seed, rx, rz, k + t * 2) * (R - 4)), z = 2 + Math.floor(hash(land.seed, rx, rz, k + t * 2 + 1) * (R - 4)); if (!good(x, z, room)) continue; took.push([x, z]); out.set(z * R + x, type); c++; } };
  if (!rx && !rz) { const p = land.start(), x = Math.floor(p.x) - 1, z = Math.floor(p.z) + 1; out.set(z * R + x, FIRE); took.push([x, z], [x + 1, z - 1]); } else place(FIRE, 1, 300, 6);
  place(CHEST, 3, 500, 14); place(GLINT, 9, 700, 6); all.set(id, out); if (all.size > 60) all.delete(all.keys().next().value); return out;
}
export const spotAt = (land, x, z) => { const rx = Math.floor(x / R), rz = Math.floor(z / R); return spotsIn(land, rx, rz).get((z - rz * R) * R + x - rx * R) || 0; };
