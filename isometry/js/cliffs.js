// Cliffs: finding the edge in front of the explorer, and a place to stand at the other end of the climb.
// Every way it looks is along the tiles, because that is how ledges run.
import { VOID } from './rooms.js';
import { BUILT } from './land.js';

const OUT = 0.34, SIDES = [0, 0.3, -0.3, 0.6, -0.6], FAR = [0.45, 0.6, 0.75, 0.9, 1.1, 1.3]; // how far from the rock the climber hangs; where to look for room to stand
export const TALL = 1.2;                              // what counts as a cliff: anything lower can be jumped

// room to stand at x, z, on ground about as high as y
function stands(w, x, z, y) {
  for (const [a, b] of [[0, 0], [-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]]) { const t = w.tile(x + a, z + b); if (!t || w.shut(x + a, z + b) || t.surf === VOID || Math.abs(w.floor(x + a, z + b) - y) > 0.5) return false; }
  return !w.clear({ x, z, y, air: false }, 0.27);
}
// Looks from the explorer towards ux, uz (one of the four ways). `deep`: the least drop that counts, or `tall`: the least rise.
function look(w, p, ux, uz, { deep, tall }) {
  for (let k = 0.25; k < 0.86; k += 0.05) {
    const x = p.x + ux * k, z = p.z + uz * k, t = w.tile(x, z); if (!t || t.kind === BUILT) return null; const h = w.floor(x, z), up = h - p.y; if (Math.abs(up) < 0.55) continue;
    if (w.shut(x, z) || t.surf === VOID || (deep !== undefined ? -up <= deep : up < tall)) return null;
    // the line between the two tiles
    const ex = ux ? Math.floor(x) + (ux > 0 ? 0 : 1) : p.x, ez = uz ? Math.floor(z) + (uz > 0 ? 0 : 1) : p.z, top = Math.max(h, p.y), low = Math.min(h, p.y), way = deep !== undefined ? 1 : -1;
    for (const s of SIDES) for (const f of FAR) { const a = ex + ux * f + uz * s, b = ez + uz * f + ux * s; if (stands(w, a, b, h)) return { up: up > 0, ux, uz, ex, ez, top, low, out: [ux * way, uz * way], hang: [ex + ux * way * OUT, ez + uz * way * OUT], land: { x: a, z: b, y: w.floor(a, b) } }; }
    return null;
  } return null;
}
const ways = (dx, dz) => [[Math.sign(dx), 0, Math.abs(dx)], [0, Math.sign(dz), Math.abs(dz)]].filter((q) => q[2] > 0.35).sort((a, b) => b[2] - a[2]);
// the drop of more than `deep` that the explorer is walking towards
export function dropAhead(w, p, dx, dz, deep = TALL) { const l = Math.hypot(dx, dz) || 1; for (const [ux, uz] of ways(dx / l, dz / l)) { const c = look(w, p, ux, uz, { deep }); if (c) return c; } return null; }
// the cliff the explorer is facing
export function cliffAhead(w, p) { for (const [ux, uz] of ways(Math.sin(p.face), Math.cos(p.face))) { const c = look(w, p, ux, uz, { tall: TALL }); if (c) return c; } return null; }
