// Repeatable randomness: the same seed always gives the same world.
export const hash = (seed, x, z, k = 0) => {
  let h = seed ^ Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(k, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// smooth noise, about -1 to 1
export function noise(seed, x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  const g = (a, b, dx, dz) => { const t = hash(seed, a, b) * 6.2831853; return Math.cos(t) * dx + Math.sin(t) * dz; };
  const a = g(i, j, u, v), b = g(i + 1, j, u - 1, v), c = g(i, j + 1, u, v - 1), d = g(i + 1, j + 1, u - 1, v - 1), s = fade(u), t = fade(v);
  return (a + (b - a) * s + (c + (d - c) * s - a - (b - a) * s) * t) * 1.5;
}
export const fbm = (seed, x, z, n = 3) => { let s = 0, a = 1, t = 0; for (let k = 0; k < n; k++) { s += a * noise(seed + k * 101, x, z); t += a; a *= 0.5; x *= 2.03; z *= 2.03; } return s / t; };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
