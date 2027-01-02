// Toys left lying about: the user's list so far (2027-01-01) is a ball, a tricycle and a red whiffle bat. Sizes are in inches, like the signs.
import * as THREE from '../lib/three.module.min.js';
import { limb, egg, block, disc, cut, mold, join } from './mold.js';
const paint = (parts) => { const g = join(parts.map((p) => p[0])), c = []; for (const [q, color] of parts) { const k = new THREE.Color(color), n = (q.index ? q.index : q.attributes.position).count; for (let i = 0; i < n; i++) c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
const BALLS = [0xd8322a, 0x2b74d6, 0xf3c21b, 0xe9609c];
function ball(i) { const r = 5; return paint([[mold([egg([0, r, 0], [r, r, r], 0), cut(disc([0, r, 0], 1, r + 1, 0.25, 0.2), 0.1)], 0.4), BALLS[i % 4]], [mold([disc([0, r, 0], 1, r - 0.1, 0.9, 0.3, 0)], 0.35), 0xf4f1e8]]); }
function bat() { return paint([[mold([limb([-2, 1.35, 0], [13, 1.45, 0], 1.25, 1.4, 0), limb([-14, 0.9, 0], [-2, 1.3, 0], 0.62, 1.2, 0.4), egg([-15, 0.95, 0], [0.7, 1, 1], 0.2)], 0.35), 0xd3211c]]); }
function tricycle(i) {
  const main = [0xd3211c, 0x2466c4, 0x2f9c8f][i % 3], tire = [], hub = []; for (const [x, z, r] of [[9, 0, 5.6], [-8, 6, 3.6], [-8, -6, 3.6]]) { tire.push(mold([disc([x, r, z], 2, r, 0.95, 0.5, 0), cut(disc([x, r, z], 2, r - 1.5, 2, 0.1), 0)], 0.35)); hub.push(mold([disc([x, r, z], 2, r - 1.3, 0.55, 0.3, 0), disc([x, r, z], 2, 1, 1.3, 0.3, 0.1)], 0.35)); }
  const frame = mold([limb([9, 5.6, 1.5], [7.4, 14, 1], 0.6, 0.6, 0), limb([9, 5.6, -1.5], [7.4, 14, -1], 0.6, 0.6, 0.1), limb([7.4, 13.4, 0], [6.3, 19, 0], 0.9, 0.7, 0.4), limb([6.3, 19, -5.5], [6.3, 19, 5.5], 0.6, 0.6, 0.3), limb([7.2, 13, 0], [-3.5, 8.2, 0], 1.1, 1.1, 0.4), limb([-3.5, 8.2, 0], [-8, 4.4, 0], 1, 0.9, 0.4), limb([-8, 3.8, -6], [-8, 3.8, 6], 0.7, 0.7, 0.3), block([-8.5, 4.9, 0], [2.4, 0.45, 4.6], 0.3, 0.3), limb([9, 5.6, -3.2], [9, 5.6, 3.2], 0.45, 0.45, 0.1)], 0.45);
  const dark = mold([egg([-2.6, 10.6, 0], [3.6, 1.1, 2.9], 0), limb([6.3, 19, 4.6], [6.3, 19, 7], 0.95, 0.95, 0), limb([6.3, 19, -4.6], [6.3, 19, -7], 0.95, 0.95, 0), block([9, 7.5, 3.9], [1.5, 0.5, 1.1], 0.3, 0), block([9, 3.7, -3.9], [1.5, 0.5, 1.1], 0.3, 0)], 0.4);
  return paint([[frame, main], ...tire.map((t) => [t, 0x25272c]), ...hub.map((t) => [t, 0xf1ede2]), [dark, 0x2e3138]]);
}
const KINDS = { ball, bat, tricycle }, made = new Map();
export const toy = (id, look = 0) => { const n = look % { ball: 4, bat: 1, tricycle: 3 }[id], k = id + n; if (!made.has(k)) made.set(k, KINDS[id](n)); return made.get(k); };
