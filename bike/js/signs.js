// The eight disguises, from the user's drawings (2027-01-01). Each is one solid color, as if molded from plastic, lettering included.
// No brand names, and numbers 1 and 8 have a face, pose and base of our own.
import { limb, egg, block, disc, cut, ball, mold, join, panel, box, words, lines, put } from './mold.js';
const { cos, sin, PI } = Math, mirror = (f) => [f(1), f(-1)];

// A head. c is its middle, r its size [deep, tall, wide]. Features sit on its surface, at turn (left/right) and lift (up/down) in degrees.
function head(c, r, { eyes = true, smile = false, brows = false, ears = true, nose = 1, brow = 20 } = {}) {
  const on = (turn, lift, out = 0) => { const t = turn * PI / 180, l = lift * PI / 180, d = [cos(l) * cos(t), sin(l), cos(l) * sin(t)], k = 1 / Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]) + out; return d.map((v, i) => c[i] + v * k); };
  const s = [egg(c, r, 0), egg([c[0] + r[0] * 0.2, c[1] - r[1] * 0.55, c[2]], [r[0] * 0.68, r[1] * 0.5, r[2] * 0.62], 1.5)];
  if (nose) s.push(egg(on(0, -10, 0.1), [0.75 * nose, 0.6 * nose, 0.55 * nose], 0.7));
  if (ears) s.push(...mirror((m) => egg([c[0] - 0.3, c[1] - 0.5, c[2] + m * r[2]], [0.85, 1.15, 0.6], 0.35)), ...mirror((m) => cut(egg([c[0] - 0.1, c[1] - 0.5, c[2] + m * (r[2] + 0.55)], [0.42, 0.65, 0.35], 0), 0.2)));
  if (eyes) s.push(...mirror((m) => cut(egg(on(m * 27, 5), [0.42, 0.72, 0.42], 0), 0.12)));
  if (brows) s.push(...mirror((m) => limb(on(m * 17, brow + 3), on(m * 27, brow + 4), 0.24, 0.24, 0.15)), ...mirror((m) => limb(on(m * 27, brow + 4), on(m * 38, brow - 1), 0.24, 0.18, 0.15)));
  if (smile) for (let i = -4; i < 4; i++) { const p = (j) => on(j * 8.5, -37 + j * j * 0.95); s.push(cut(limb(p(i), p(i + 1), 0.27), 0.1)); }
  return mold(s, 0.23);
}
const plaque = (w, h, face, at, text, size, o = {}) => { const g = join([panel(box(w, h), 1.2, 0.7), words(text, size, o).translate(0, 0, 0.5)]); return put(g, face, at, o); };
const foot = (a, b, r = 1.35) => limb(a, b, r, r * 0.92, 0.7);

function runner() { // 1. A kid at full tilt, both arms pumping, on a long oval base.
  const z = 2.1;
  return [head([2.6, 27.6, 0], [4.1, 4.3, 3.7], { brows: false }), mold([
    limb([1.9, 24.6, 0], [1.2, 22.5, 0], 1.7, 2, 0.5), limb([0.9, 20.6, 0], [-0.9, 14.6, 0], 3.9, 3.5, 1.2, 0.86), limb([-1, 13.4, 0], [-1.2, 12.4, 0], 3.5, 3.4, 0.25, 0.9),
    limb([0.9, 21.9, 3.3], [-5.4, 20.6, 4.3], 1.7, 1.45, 0.7), limb([-5.4, 20.6, 4.3], [-5.6, 16.6, 4.6], 1.35, 1.15, 0.5), egg([-5.4, 15.7, 4.6], [1.45, 1.5, 1.2], 0.3),
    limb([0.9, 21.6, -3.3], [4.9, 17.6, -4.3], 1.7, 1.5, 0.7), limb([4.9, 17.6, -4.3], [8.9, 20.5, -3.6], 1.35, 1.15, 0.5), egg([9.6, 21.1, -3.6], [1.5, 1.5, 1.2], 0.3),
    limb([-0.4, 12.4, z], [4, 9.9, z], 2.6, 2.3, 0.6), limb([3.8, 10, z], [6, 8.8, z], 1.8, 1.55, 0.2), limb([6, 8.8, z], [5.2, 3.4, z], 1.55, 1.3, 0.5), foot([5, 2.7, z], [8.2, 2.5, z]),
    limb([-1.6, 12.2, -z], [-4.4, 8.9, -z], 2.6, 2.2, 0.6), limb([-4.2, 9.1, -z], [-5.4, 7.4, -z], 1.75, 1.5, 0.2), limb([-5.4, 7.4, -z], [-9.3, 4.7, -z], 1.5, 1.25, 0.5), foot([-9.7, 4.3, -z], [-8.3, 2.3, -z], 1.25),
    limb([-6.4, 0.95, 0], [6.4, 0.95, 0], 4.9, 4.9, 0.3),
  ].map((s, i, a) => (i === a.length - 1 ? slab(-6.2, 6.2, 4.9, 1.6) : s))),
  plaque(3, 1.5, 'left', [0.5, 17.6, 3.1], 'SLOW!', 1.9, { roll: -0.06, wide: 0.8, fat: 0.11 }), plaque(3, 1.5, 'right', [0.5, 17.6, -3.1], 'SLOW!', 1.9, { roll: 0.06, wide: 0.8, fat: 0.11 })];
}
function slab(x1, x2, r, high, k = 0.3) { // a long flat base with round ends
  return { k, lo: [x1 - r, 0, -r], hi: [x2 + r, high, r], d(x, y, z) { const q = Math.max(x1, Math.min(x2, x)), a = Math.hypot(x - q, z) - r + 0.45, b = Math.abs(y - high / 2) - high / 2 + 0.45; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.45; } };
}
function chaser() { // 2. Blank face, both hands out, a soccer ball at the toe.
  const arm = (m) => [limb([-0.5, 22, m * 3.1], [4, 20, m * 4.5], 1.65, 1.4, 0.7), limb([4, 20, m * 4.5], [8, 20.9, m * 4.1], 1.35, 1.05, 0.5), egg([8.7, 21.1, m * 4], [1.3, 1.25, 0.65], 0.4),
    ...[0, 1, 2, 3].map((i) => limb([9.3, 20.5 + i * 0.5, m * 4], [10.9 - Math.abs(i - 1.6) * 0.3, 20 + i * 0.85, m * 3.6], 0.36, 0.3, 0.15)), limb([8.5, 21.8, m * 3.7], [9.2, 23.1, m * 3.2], 0.42, 0.34, 0.25)];
  return [head([1.3, 27.7, 0], [3.7, 4, 3.2], { eyes: false, ears: false, nose: 0.8 }), mold([
    limb([0.6, 24.6, 0], [-0.4, 22.8, 0], 1.6, 1.9, 0.5), limb([-0.7, 21, 0], [-2.9, 15.2, 0], 3.7, 3.7, 1.2, 0.86), ...arm(1), ...arm(-1),
    limb([-1.5, 13.6, 1.8], [2.4, 9, 1.7], 2.6, 1.85, 0.7), limb([2.4, 9, 1.7], [2.3, 3.5, 1.3], 1.8, 1.25, 0.6), foot([2, 2.4, 1.2], [4.5, 2.1, 1.2], 1.15),
    limb([-4, 13.2, -1.8], [-7, 7.9, -1.8], 2.5, 1.75, 0.7), limb([-7, 7.9, -1.8], [-11, 6.6, -1.8], 1.7, 1.2, 0.6), foot([-11.2, 6.1, -1.8], [-9.9, 3.4, -1.8], 1.15),
    block([5.5, 0.7, 0], [5.2, 0.7, 2.2], 0.5, 0.2), block([2, 0.7, 0], [1.8, 0.7, 9.5], 0.5, 0.2)]), mold([ball([9.1, 4.5, 0], 3.35)], 0.17),
  ...mirror((m) => put(join([panel(box(3, 2.5), 1.2, 0.7), words('SLOW!', 1.15, { wide: 0.95, fat: 0.11 }).translate(0, 1.45, 0.5), words('KIDS AT', 0.95, { wide: 0.85, fat: 0.11 }).translate(0, -0.05, 0.5), words('PLAY', 1.05, { fat: 0.11 }).translate(0, -1.5, 0.5)]), m > 0 ? 'left' : 'right', [-1.8, 18, m * 3.15], { roll: -m * 0.2 }))];
}
function walker() { // 3. A kid walking a dog.
  const d = 2.2, B = 2.1;
  return [head([-6.5, 29, 0], [4.4, 4.5, 4.1]), mold([
    limb([-7, 25.5, 0], [-7.4, 23.4, 0], 1.7, 2, 0.5), limb([-7.6, 21.6, 0], [-8, 15.6, 0], 3.6, 3.5, 1.2), limb([-8, 14.4, 0], [-8.1, 13.4, 0], 3.5, 3.4, 0.25),
    limb([-7.2, 22.3, 3.4], [-2.4, 19.6, 4.1], 1.65, 1.35, 0.7), limb([-2.4, 19.6, 4.1], [1.1, 17, 3.4], 1.3, 1.05, 0.5), egg([1.6, 16.7, 3.3], [1.4, 1.35, 1.15], 0.3),
    limb([-8, 22.3, -3.4], [-12.2, 18.6, -4.2], 1.65, 1.35, 0.7), limb([-12.2, 18.6, -4.2], [-14, 15.4, -4], 1.3, 1.05, 0.5), egg([-14.2, 14.7, -4], [1.2, 1.5, 1], 0.3),
    limb([-7.2, 13.2, 1.9], [-4, 8.6, 1.5], 2.35, 1.85, 0.6), limb([-4, 8.6, 1.5], [-3.3, 4.6, 1], 1.8, 1.45, 0.5), foot([-3.2, 3.2, 1], [-0.5, 3, 1], 1.2),
    limb([-8.8, 13.2, -1.9], [-11.6, 8.6, -1.5], 2.35, 1.85, 0.6), limb([-11.6, 8.6, -1.5], [-14.6, 5, -1], 1.75, 1.35, 0.5), foot([-14.9, 4.2, -1], [-12.9, 2.9, -1], 1.2),
    block([0, B / 2, 0], [17, B / 2, 3.9], 0.5, 0.2), block([-3, B / 2, 0], [2.4, B / 2, 9.75], 0.5, 0.2)]),
  mold([limb([11, 7.5, d], [5.6, 7.4, d], 2, 1.75, 0), limb([11.6, 8, d], [12.9, 10.4, d], 1.45, 1.3, 0.8), egg([13.4, 11.2, d], [1.9, 1.8, 1.75], 0.5), egg([15.3, 10.4, d], [1.35, 0.95, 1], 0.5), egg([16.4, 10.9, d], [0.42, 0.38, 0.45], 0.1),
    ...mirror((m) => limb([12.7, 12.3, d + m * 1.5], [12.5, 10, d + m * 2], 0.7, 0.95, 0.15, 0.75)), ...mirror((m) => cut(egg([14.9, 11.8, d + m * 0.85], [0.32, 0.4, 0.3], 0), 0.1)),
    ...mirror((m) => limb([11.9, 6.9, d + m * 0.95], [12.3, 2.7, d + m * 1], 0.95, 0.68, 0.4)), ...mirror((m) => egg([12.7, 2.5, d + m * 1], [0.95, 0.6, 0.7], 0.2)), ...mirror((m) => limb([5.2, 7, d + m * 0.9], [4.5, 2.7, d + m * 1], 1.25, 0.65, 0.4)), ...mirror((m) => egg([5, 2.5, d + m * 1], [0.95, 0.6, 0.7], 0.2)),
    limb([4.3, 8.2, d], [3.2, 9.8, d], 0.7, 0.5, 0.5), limb([3.2, 9.8, d], [3.7, 11.8, d], 0.5, 0.35, 0.3)], 0.27),
  mold([limb([1.7, 16.7, 3.3], [11.9, 9.7, d + 0.2], 0.36, 0.36, 0), ...Array.from({ length: 16 }, (_, i) => { const p = (j) => { const a = j * PI / 8; return [12.2 + cos(a) * 1.5 * 0.9, 9.1 + cos(a) * -1.5 * 0.42, d + sin(a) * 1.5]; }; return limb(p(i), p(i + 1), 0.33, 0.33, 0.1); })], 0.2),
  plaque(3, 1.55, 'left', [-7.8, 18.5, 3.3], 'SLOW!', 1.9, { wide: 0.8, fat: 0.11 }), plaque(3, 1.55, 'right', [-7.8, 18.5, -3.3], 'SLOW!', 1.9, { wide: 0.8, fat: 0.11 }), plaque(2.7, 1.45, 'front', [-4.5, 18.5, 0], 'SLOW!', 1.7, { wide: 0.8, fat: 0.11 })];
}
const eight = (a, h = a) => { const t = a * 0.414; return [[-a, -t], [-t, -h], [t, -h], [a, -t], [a, t], [t, h], [-t, h], [-a, t]]; };
function holder() { // 4. A kid holding an eight-sided sign up to the nose.
  const X = 7.6, Y = 19.2, rim = (a) => { const p = eight(a); return p.map((q, i) => [q, p[(i + 1) % 8]]); };
  return [head([0, 28.6, 0], [4.3, 4.4, 4.2], { smile: true, brows: true, brow: 24 }), mold([
    limb([0, 25.3, 0], [0, 23.4, 0], 1.7, 2, 0.5), limb([0, 21.2, 0], [0, 16.6, 0], 3.7, 3.7, 1.2), limb([0, 15, 0], [0, 14.3, 0], 3.6, 3.5, 0.25),
    ...mirror((m) => [limb([0, 22, m * 3.6], [1.2, 18.6, m * 6.7], 1.8, 1.6, 0.7), limb([1.2, 18.6, m * 6.7], [6.2, 18.3, m * 8.6], 1.5, 1.15, 0.5), egg([7.6, 18.4, m * 8.8], [1.9, 1.5, 1.1], 0.4), limb([6.3, 19.2, m * 8.6], [6.6, 20.6, m * 7.8], 0.6, 0.5, 0.3),
      limb([0, 13.8, m * 1.7], [0.2, 8.6, m * 2.9], 2.5, 2, 0.7), limb([0.2, 8.6, m * 2.9], [0, 4, m * 3.4], 1.95, 1.75, 0.4), foot([0, 2.7, m * 3.4], [2.9, 2.5, m * 3.6], 1.5)]).flat(),
    block([0, 0.9, 0], [9.25, 0.9, 10], 0.55, 0.2)]),
  put(join([panel(eight(8.9), 2, 0.8), lines(rim(7.7), 0.32, 0.2).translate(0, 0, 0.95), words('SLOW', 4, { wide: 0.92, fat: 0.12, deep: 0.45 }).translate(0, 0, 0.85), panel([[-4, 7.6], [4, 7.6], [2.3, 11.1], [-2.3, 11.1]], 1.7, 0.9, [0, 9.95, 1.7, 0.55])]), 'front', [X, Y, 0])];
}
function scooter() { // 5. A kid on a scooter.
  const top = [8.5, 22], low = [11.2, 7], lean = -Math.atan2(top[0] - low[0], -(top[1] - low[1])) + PI, wheel = (x) => [disc([x, 3.2, 0], 2, 3.2, 1.05, 0.5, 0), cut(disc([x, 3.2, 1.15], 2, 2.1, 0.35, 0.2), 0.1), cut(disc([x, 3.2, -1.15], 2, 2.1, 0.35, 0.2), 0.1), disc([x, 3.2, 0], 2, 0.75, 1.15, 0.2, 0.1)];
  const fender = (x, a, b) => Array.from({ length: 7 }, (_, i) => { const p = (j) => { const t = (a + (b - a) * j / 7) * PI / 180; return [x + cos(t) * 4, 3.2 + sin(t) * 4, 0]; }; return [limb([...p(i).slice(0, 2), -0.9], [...p(i + 1).slice(0, 2), -0.9], 0.45, 0.45, 0.1), limb([...p(i).slice(0, 2), 0.9], [...p(i + 1).slice(0, 2), 0.9], 0.45, 0.45, 0.1), limb(p(i), p(i + 1), 0.5, 0.5, 0.3)]; }).flat();
  return [head([-0.3, 28.2, 0], [4.1, 4.3, 4], {}), mold([
    limb([-0.8, 25, 0], [-1, 23.2, 0], 1.7, 2, 0.5), limb([-1, 21.3, 0], [-1.9, 17, 0], 3.4, 3.5, 1.2), limb([-2, 15, 0], [-2.1, 14.2, 0], 3.3, 3.2, 0.25),
    ...mirror((m) => [limb([-0.6, 22, m * 3.3], [3.8, 20.9, m * 6.4], 1.65, 1.35, 0.7), limb([3.8, 20.9, m * 6.4], [7.6, 21.8, m * 5.6], 1.3, 1.05, 0.5), egg([8.4, 22, m * 5.4], [1.3, 1.3, 1.35], 0.3)]).flat(),
    limb([-1, 14, 1.8], [2, 10.2, 1.7], 2.3, 1.8, 0.6), limb([2, 10.2, 1.7], [2.6, 6.8, 1.4], 1.75, 1.4, 0.5), foot([2.6, 5.4, 1.4], [5, 5.2, 1.4], 1.2), limb([-3.2, 14, -1.8], [-5, 10.2, -1.7], 2.3, 1.8, 0.6), limb([-5, 10.2, -1.7], [-7.2, 6.6, -1.4], 1.75, 1.35, 0.5), foot([-7.3, 5.6, -1.4], [-4.6, 5.2, -1.4], 1.2),
    block([-2.2, 3, 0], [10.2, 1.3, 2.9], 0.6, 0.3), block([-6.8, 1.3, 0], [1.8, 1.3, 9.2], 0.5, 0.5), cut(block([-6.8, 2.5, 7.6], [2.5, 1, 3.6], 0.3), 0.8), cut(block([-6.8, 2.5, -7.6], [2.5, 1, 3.6], 0.3), 0.8),
    limb([...low, 0], [...top, 0], 1.25, 1.1, 0.5), limb([8, 3.6, 0], [10.8, 7.2, 0], 1.5, 1.5, 0.8), limb([...top, -7.2], [...top, 7.2], 0.7, 0.7, 0.3), ...mirror((m) => disc([...top, m * 7.3], 2, 0.95, 0.25, 0.15, 0.1)), ...fender(11.8, 150, 20), ...fender(-11.8, 165, 20)]),
  mold(wheel(11.8), 0.25), mold(wheel(-11.8), 0.25),
  put(join([panel(box(1.15, 4.6), 1, 0.6), ...[...'SLOW!'].map((c, i) => words(c, 1.25, { fat: 0.12, wide: 0.95 }).translate(0, 3.5 - i * 1.75, 0.4))]), 'front', [(top[0] + low[0]) / 2 + 1.05, 15, 0], { lean: -0.178 }),
  ...mirror((m) => plaque(2.8, 1.5, m > 0 ? 'left' : 'right', [-1.5, 18.6, m * 3.2], 'SLOW!', 1.75, { wide: 0.8, fat: 0.11 })), plaque(2.8, 1.5, 'front', [1.7, 18.6, 0], 'SLOW!', 1.75, { wide: 0.8, fat: 0.11 })];
}
function diamond() { // 6. A diamond sign on a cross-shaped stand.
  const c = 22.2, D = 10.9, d = [[0, -D], [D, 0], [0, D], [-D, 0]], r = D - 1.5, e = [[0, -r], [r, 0], [0, r], [-r, 0]], side = () => [lines(e.map((p, i) => [p, e[(i + 1) % 4]]), 0.25, 0.15).translate(0, 0, 0.95),
    words('SLOW!', 2, { wide: 0.95, fat: 0.115, deep: 0.5 }).translate(0, 3.5, 0.9), words('CHILDREN', 1.7, { wide: 0.88, fat: 0.115, deep: 0.5 }).translate(0, 0.75, 0.9), words('AT PLAY', 1.7, { wide: 0.9, fat: 0.115, deep: 0.5 }).translate(0, -1.8, 0.9),
    lines([[[0.1, -4.9], [-0.35, -6.2]], [[0, -4.9], [-1.1, -5.3], [-1.5, -4.7]], [[0.2, -4.9], [1, -5.5], [1.5, -5.1]], [[-0.35, -6.2], [-1.1, -6.7], [-0.9, -7.5]], [[-0.35, -6.2], [0.5, -6.8], [1.3, -6.7]], [[0.3, -3.95], [0.32, -3.95]]], 0.27).translate(0, 0, 0.9)];
  return [put(join([panel(d, 2.2, 1.6), ...side()]), 'front', [0, c, 0]), put(join(side()), 'back', [0, c, 0]), put(panel([[-4.6, 5], [4.6, 5], [2.5, 11.8], [-2.5, 11.8]], 1.5, 1, [0, 10.4, 1.8, 0.6]), 'front', [0, c, 0]),
    mold([limb([0, 2, 0], [0, 14, 0], 2, 1.5, 0), ...[[1, 0], [0, 1]].flatMap(([x, z]) => [-1, 1].map((m) => limb([0, 1.5, 0], [x * m * (x ? 8 : 0), 1, z * m * 8.8], 1.9, 1.2, 0.5))), cut(block([0, -2, 0], [14, 2, 14], 0.1), 0.05), egg([0, 2.3, 0], [3, 1.9, 3], 1.5)])];
}
function aframe() { // 7. A folding sign, the same on both faces.
  const W = 5.9, L = 24.2, t = Math.atan2(7.3, 23.6), face = () => join([panel([[-5.9, 0], [-3.7, 0], [-3, 1.2], [3, 1.2], [3.7, 0], [5.9, 0], [5.1, 12], [4.7, L], [-4.7, L], [-5.1, 12]], 0.9, 0.5, [0, 21.3, 2.5, 1.1], 0.2),
    put(disc2(5.7), 'left', [0, 14, 0.35]), words('SLOW', 2.9, { wide: 0.88, fat: 0.13, deep: 0.45 }).translate(0, 14, 0.75), words('KIDS AT', 1.75, { wide: 0.85, fat: 0.12 }).translate(0, 6.1, 0.35), words('PLAY', 2.4, { wide: 1.02, fat: 0.13 }).translate(0, 3.1, 0.35)]);
  const leg = (f) => { const g = face(); g.rotateX(-t); g.translate(0, 0, 7.5); g.rotateY(f * PI / 2); return g; };
  return [leg(1), leg(-1), mold([limb([0, 23.5, -4.5], [0, 23.5, 4.5], 0.95, 0.95, 0), ...mirror((m) => limb([-4.4, 10.2, m * 4.5], [4.4, 10.2, m * 4.5], 0.28, 0.28, 0.1))], 0.25)];
}
function disc2(r) { return panel(Array.from({ length: 40 }, (_, i) => [cos(i * PI / 20) * r, sin(i * PI / 20) * r]), 1, 0.4); }
function greeter() { // 8. A smiling kid with one hand up, on a round base.
  const H = 3;
  return [head([0, 27.4, 0], [4.2, 4.5, 4.3], { smile: true, brows: true, brow: 27 }), mold([
    limb([0, 24, 0], [0, 22.4, 0], 1.7, 2, 0.5), limb([0, 20.4, 0], [0, 15.6, 0], 3.3, 3.4, 1.2), limb([0, 14.4, 0], [0, 13.6, 0], 3.45, 3.4, 0.25),
    limb([0, 21, 3.4], [0.3, 17, 5.3], 1.65, 1.4, 0.7), limb([0.3, 17, 5.3], [0.7, 13.4, 5.2], 1.35, 1.1, 0.5), egg([0.8, 12.5, 5.2], [1.1, 1.5, 0.95], 0.3),
    limb([0, 21, -3.4], [1.4, 18.9, -6.7], 1.65, 1.4, 0.7), limb([1.4, 18.9, -6.7], [2.8, 22.8, -7.5], 1.35, 1.05, 0.5), egg([3, 24.2, -7.6], [0.75, 1.5, 1.45], 0.35), ...[0, 1, 2, 3].map((i) => limb([3, 25, -6.7 - i * 0.62], [3.1, 27 - Math.abs(i - 1.4) * 0.35, -6.2 - i * 0.95], 0.38, 0.34, 0.12)), limb([3, 23.8, -6.5], [3.2, 24.9, -5.4], 0.45, 0.38, 0.25),
    ...mirror((m) => [limb([0, 13, m * 1.7], [0.1, 8.6, m * 2.2], 2.4, 1.95, 0.7), limb([0.1, 8.6, m * 2.2], [0, 5, m * 2.4], 1.9, 1.6, 0.4), foot([0, H + 0.9, m * 2.5], [2.8, H + 0.7, m * 2.9], 1.45)]).flat(),
    disc([0, H / 2, 0], 1, 9, H / 2, 0.8, 0.2), disc([-6, H, 0], 1, 1.3, 0.7, 0.2, 0.1)]),
  plaque(3.3, 1.7, 'front', [2.95, 18, 0], 'SLOW!', 2.1, { wide: 0.82, fat: 0.115 })];
}
export const COLORS = { yellow: 0xf7c600, orange: 0xf46a12, red: 0xd5281f, pink: 0xee5f9a, purple: 0x7d4bc0, blue: 0x1f6fd0, teal: 0x0fa39a, green: 0x5bb52c, white: 0xeceae2 };
export const SIGNS = [
  { id: 'runner', name: 'Running kid', color: 'yellow', tall: 32, make: runner }, { id: 'chaser', name: 'Ball chaser', color: 'orange', tall: 31.5, make: chaser }, { id: 'walker', name: 'Dog walker', color: 'green', tall: 33.5, make: walker }, { id: 'holder', name: 'Sign holder', color: 'red', tall: 33, make: holder },
  { id: 'scooter', name: 'Scooter kid', color: 'blue', tall: 32.5, make: scooter }, { id: 'diamond', name: 'Diamond sign', color: 'orange', tall: 34, make: diamond }, { id: 'aframe', name: 'Folding sign', color: 'yellow', tall: 24.5, make: aframe }, { id: 'greeter', name: 'Smiling kid', color: 'teal', tall: 32, make: greeter },
];
const made = new Map(); // each is molded once, then kept
export const shape = (s) => { if (!made.has(s.id)) made.set(s.id, join(s.make())); return made.get(s.id); };
