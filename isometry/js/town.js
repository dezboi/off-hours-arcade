// The city and the suburbs: streets, blocks of stores or houses, parks, and streets that climb where one block stands higher than the next.
// Everything is worked out from the world's number alone, so streets run on from one square of land into the next.
// Each square of 64 x 64 holds nine blocks. A `cell` is one block with the street on its near two sides; all of a cell is level, and the
// streets slope up or down at the far end of the cell to meet the next one.
import { hash, noise, clamp } from './noise.js';
const R = 64, SHALLOW = 2, DEEP = 3, PERCH = 3;     // the same as in land.js
export const KERB = 0.12, WIDE = 6;                  // how far the road sits below the pavement; how wide a street is, pavements and all
// what the ground is made of. GRASS, YARD and BED can be dug.
export const GRASS = 0, YARD = 1, BED = 2, ROAD = 3, WALK = 4, PAVE = 5, PATH = 6, DRIVE = 7, FLOOR = 8, ROOF = 9;
export const soft = (surf) => surf <= BED;
export const isTown = (theme) => theme === 'city' || theme === 'suburb';

// stores by how wide they are; and the big buildings
export const STORES = { 4: ['books', 'toys', 'pizza', 'music', 'pets', 'candy', 'cafe', 'hats', 'shoes', 'fish', 'bikes', 'tools'], 5: ['bakery', 'flowers', 'clocks', 'icecream', 'arcade', 'grocer', 'postoffice', 'bank'] };
export const CIVIC = { city: ['townhall', 'museum', 'cinema', 'library'], suburb: ['school', 'firestation'] }, CORNER = ['cornershop', 'diner', 'laundry'];
export const HOMES = ['house1', 'house2', 'house3', 'house4', 'house5', 'house6', 'house7', 'house8'];
// what the nine blocks of a square are, dealt out in a different order each time
const DECK = { city: ['stores', 'stores', 'stores', 'stores', 'park', 'park', 'plaza', 'civic', 'roof'], suburb: ['homes', 'homes', 'homes', 'homes', 'homes', 'park', 'play', 'civic', 'hill'] };
const CARS = ['carred', 'carblue', 'cargreen', 'caryellow', 'carcream', 'van'];

const WIDER = new Set(['sandpit', 'roundabout', 'paddlingpool', 'slide', 'swings', 'seesaw', 'washline', 'hopscotch', 'doghouse']); // things that take more than one tile

// where a cell's street begins
const from = (seed, c, axis) => { const r = Math.floor(c / 3), k = c - r * 3; return r * R - 3 + (k ? k * 21 + (k === 2 ? 1 : 0) + Math.floor(hash(seed, c, axis, 81) * 3) - 1 : 0); };
const levelOf = (seed, theme, i, j) => { const n = noise(seed + 1, i * 0.37 + 0.3, j * 0.37 + 0.6) + 0.35 * noise(seed + 2, i * 0.9 + 0.2, j * 0.9 + 0.4); return clamp(Math.floor(theme === 'city' ? 2.6 + 2.7 * n : 2.4 + 2.2 * n), 0, 6); };
const typeOf = (seed, theme, i, j) => { const rx = Math.floor(i / 3), rz = Math.floor(j / 3), at = (j - rz * 3) * 3 + i - rx * 3, d = DECK[theme].map((t, k) => [hash(seed, rx * 9 + k, rz, 83), t]).sort((a, b) => a[0] - b[0]).map((e) => e[1]); if (!rx && !rz) { const p = d.indexOf('park'); [d[4], d[p]] = [d[p], d[4]]; } return d[at]; };

export function makeTown(seed, rx, rz, theme) {
  const N = R * R, city = theme === 'city', h = new Float32Array(N), shape = new Uint8Array(N), kind = new Uint8Array(N), keep = new Uint8Array(N), surf = new Uint8Array(N), built = new Uint8Array(N), things = [], pools = [], perches = [];
  const xs = [], zs = []; for (let k = 0; k < 5; k++) { xs.push(from(seed, rx * 3 + k, 1) - rx * R); zs.push(from(seed, rz * 3 + k, 2) - rz * R); }
  const inside = (x, z) => x >= 0 && z >= 0 && x < R && z < R, at = (x, z) => Math.floor(z) * R + Math.floor(x);
  const put = (name, x, z, turn = 0, size = 1, tint = 1, claim = true) => { if (!inside(x, z)) return; things.push([name, x, z, turn, size, tint]); if (claim) keep[at(x, z)] = 1; };
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const i = rx * 3 + a, j = rz * 3 + b, X = xs[a], Z = zs[b], U = xs[a + 1] - X, V = zs[b + 1] - Z, L = levelOf(seed, theme, i, j); let n = 0; const roll = () => hash(seed, i * 977 + n++, j, 84), any = (list) => list[Math.floor(roll() * list.length)];
    // the two streets, climbing or falling at their far ends
    const ends = [levelOf(seed, theme, i, j + 1) - L, levelOf(seed, theme, i + 1, j) - L];
    for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) {
      const x = X + u, z = Z + v; if (!inside(x, z)) continue; const k = z * R + x; h[k] = L; if (u >= WIDE && v >= WIDE) continue; keep[k] = 1;
      const down = u < WIDE && v >= WIDE, along = v < WIDE && u >= WIDE, side = down ? u : along ? v : (u === 0 || u === WIDE - 1) && (v === 0 || v === WIDE - 1) ? 0 : 2, road = side > 0 && side < WIDE - 1; surf[k] = road ? ROAD : WALK;
      const rise = down ? ends[0] : along ? ends[1] : 0, q = (down ? v - V : u - U) + Math.abs(rise) * 2;
      if (rise && q >= 0) { h[k] = rise > 0 ? L + q * 0.5 : L - (q + 1) * 0.5; shape[k] = 1 + (down ? 1 : 0) + (rise < 0 ? 2 : 0) + (road ? 0 : 4); keep[k] = 2; }
      if (road) h[k] -= KERB;
    }
    streets(a, b, i, j, X, Z, U, V, ends, roll, any);
    if (a < 3 && b < 3) block(typeOf(seed, theme, i, j), X + WIDE, Z + WIDE, U - WIDE, V - WIDE, L, roll, any, !rx && !rz && a === 1 && b === 1);
  }
  return { h, shape, kind, keep, surf, built, things, under: null, pools, perches };

  // ---- lines on the road, lamps, trees, parked cars. Both streets of a cell are laid out the same way, `s` across and `t` along.
  function streets(a, b, i, j, X, Z, U, V, ends, roll, any) {
    put('manhole', X + 2.2, Z + 3.6, 0, 1, 1, false); const post = city ? 'trafficlight' : 'stoppost'; put(post, X + 5.35, Z + 5.35, Math.PI / 4); if (city) put(post, X + 0.65, Z + 0.65, -Math.PI * 0.75); else put('nameposts', X + 0.6, Z + 0.6, roll() * 3);
    for (const [len, end, spin, on] of [[V, ends[0], 0, (s, t) => [X + s, Z + t]], [U, ends[1], Math.PI / 2, (s, t) => [X + t, Z + s]]]) {
      const last = len - Math.abs(end) * 2, lay = (name, s, t, turn = 0, size = 1, claim = true) => { const [x, z] = on(s, t); put(name, x, z, turn, size, 1, claim); };
      lay('zebra', 3, 6.55, spin, 1, false); if (!end) lay('zebra', 3, len - 0.6, spin, 1, false); for (let t = 8.4; t < last - 1.2; t += 1.8) lay('dash', 3, t, spin, 1, false);
      for (const s of [0, 1]) {
        const x = s ? 5.3 : 0.7, face = spin ? (s ? 0 : Math.PI) : s ? Math.PI / 2 : -Math.PI / 2; // facing the shops or houses
        for (let t = 8 + Math.floor(roll() * 2); t < last - 1; t += 3 + Math.floor(roll() * 2)) {
          const r = roll(), back = face + Math.PI, y = t + 0.5; if (r < 0.26) lay('streetlamp', x, y, back); else if (r < 0.6) lay(city ? 'streettree' : any(['streettree', 'streetcherry', 'streettree']), x, y, roll() * 6, 0.9 + roll() * 0.25); else if (r < 0.66) lay('hydrantpost', x, y, back); else if (r < 0.73) lay('postbox', x, y, face); else if (r < 0.8) lay('litterbin', x, y, face);
          else if (r < 0.86) lay(city ? 'parkingmeter' : 'streetlamp', x, y, city ? face : back); else if (r < 0.9) lay(city ? 'phonebox' : 'postbox', x, y, face); else if (r < 0.95) lay('busstop', x, y, back); else lay('bench', x, y, back);
        }
        if (roll() < (city ? 0.75 : 0.4) && last > 13) { const t = 9.6 + roll() * (last - 12.4), name = city && roll() < 0.25 ? 'taxi' : !city && roll() < 0.18 ? 'icecreamvan' : any(CARS); lay(name, s ? 4.3 : 1.7, t, spin + (s ? -1 : 1) * Math.PI / 2, 1, false); }
        if (city && roll() < 0.14) for (let k = 0; k < 3; k++) lay('roadcone', s ? 4.5 : 1.5, 8 + k * 0.8, roll() * 6, 1, false);
      }
    }
  }

  // ---- one block. bx, bz: its corner; A, B: its size; `flip` turns the whole plan a quarter round.
  function block(type, bx, bz, W, D, L, roll, any, home) {
    const flip = roll() < 0.5, A = flip ? D : W, B = flip ? W : D, on = (a, b) => (flip ? [bx + b, bz + a] : [bx + a, bz + b]);
    // directions: 0 faces the b = 0 side, 1 the far side, 2 the a = 0 side, 3 the far a side
    const face = (d) => (flip ? [-Math.PI / 2, Math.PI / 2, Math.PI, 0] : [Math.PI, 0, -Math.PI / 2, Math.PI / 2])[d];
    const area = (a0, b0, a1, b1, s, k = 0) => { for (let a = Math.max(0, a0); a < Math.min(A, a1); a++) for (let b = Math.max(0, b0); b < Math.min(B, b1); b++) { const [x, z] = on(a, b), i = z * R + x; surf[i] = s; keep[i] = k; } };
    const add = (name, a, b, turn = 0, size = 1, claim = true) => { const [x, z] = on(a, b); put(name, x, z, turn, size, 1, claim); if (WIDER.has(name)) for (const u of [-0.7, 0, 0.7]) for (const v of [-0.7, 0, 0.7]) { const p = Math.floor(z + v), q = Math.floor(x + u); if (p >= bz && q >= bx && p < bz + D && q < bx + W) keep[p * R + q] = 1; } };
    const build = (name, a, b, w, d, dir) => { area(a, b, a + w, b + d, FLOOR, 1); for (let p = a; p < a + w; p++) for (let q = b; q < b + d; q++) { const [x, z] = on(p, q); built[z * R + x] = 1; } add(name, a + w / 2, b + d / 2, face(dir)); };
    // a pond with a soft edge; `r` across
    const pond = (ca, cb, r) => { const [cx, cz] = on(ca, cb); pools.push([cx, cz, r]); for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const w = Math.atan2(z - cz, x - cx), d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz) - r * (0.88 + 0.16 * Math.sin(w * 2 + ca) + 0.09 * Math.sin(w * 3 + cb)); if (d < 0 && x >= bx + 1 && z >= bz + 1 && x < bx + W - 1 && z < bz + D - 1) kind[z * R + x] = d < -1.4 ? DEEP : SHALLOW; } };
    // raised ground with a chest on it, a springy thing to reach it by
    const perch = (ca, cb, top) => { const [x, z] = on(ca, cb), [px, pz] = on(ca, cb - 3), [tx, tz] = on(ca, cb - 1); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const i = (z + b) * R + x + a; h[i] = L + PERCH; surf[i] = top; keep[i] = 1; } keep[pz * R + px] = 1; perches.push({ x, z, pad: [px, pz], top: [tx, tz], lo: L }); };
    // a row of stores with their fronts to the street
    const used = new Set(), row = (b, dir, upto = A) => { let a = roll() < 0.5 ? 0 : 1; while (a + 4 <= upto) { let w = roll() < 0.42 ? 5 : 4; if (a + w > upto) w = 4; const list = STORES[w].filter((s) => !used.has(s)), s = any(list.length ? list : STORES[w]); used.add(s); build(s, a, b, w, 4, dir); a += w + (roll() < 0.4 ? 1 : 0); } };
    const apron = (b) => { for (let a = 1; a < A - 1; a += 2 + Math.floor(roll() * 3)) { const r = roll(); if (r < 0.5) add(any(['planter', 'planter', 'tomatopot', 'cafetable', 'litterbin', 'bikerack', 'flowercart']), a + 0.5, b + 0.5, 0); } };

    if (type === 'stores' || type === 'roof') {
      area(0, 0, A, B, PAVE); row(1, 0); apron(0);
      if (type === 'stores') { row(B - 5, 1, A - 1); apron(B - 1); area(2, 6, A - 2, B - 6, GRASS); for (const b of [5, B - 6]) for (let a = 1; a < A - 1; a += 3 + Math.floor(roll() * 3)) if (roll() < 0.55) add(any(['dumpster', 'crates', 'crates', 'tomatopot', 'litterbin']), a + 0.5, b + 0.5, face(b === 5 ? 1 : 0)); }
      else { area(1, 6, A - 1, B - 1, GRASS); perch(Math.floor(A / 2), B - 4, ROOF); for (const a of [1.5, A - 1.5]) add(any(['crates', 'tomatopot', 'bench']), a, 5.5, face(1)); }
      return;
    }
    if (type === 'plaza') {
      area(0, 0, A, B, PAVE); const ca = A / 2, cb = B / 2; for (const [a, b] of [[1, 1], [A - 5, 1], [1, B - 5], [A - 5, B - 5]]) area(a, b, a + 4, b + 4, GRASS);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const [x, z] = on(Math.floor(ca) + a, Math.floor(cb) + b); keep[z * R + x] = 1; } add('fountain', Math.floor(ca) + 0.5, Math.floor(cb) + 0.5);
      add('newsstand', ca, 0.8, face(0)); add('hotdogcart', ca, B - 0.8, face(1)); add(any(['statue', 'phonebox', 'flowercart']), 0.7, cb, face(2)); add('cafetable', A - 0.8, cb - 1); add('cafetable', A - 0.8, cb + 1); return;
    }
    if (type === 'civic') {
      const w = city ? 9 : 8, d = 5, a = Math.floor((A - w) / 2); area(0, 0, A, B, city ? GRASS : YARD); area(a + Math.floor(w / 2) - 1, 0, a + Math.floor(w / 2) + 2, 5, PATH, 1); build(any(CIVIC[theme]), a, 5, w, d, 0); for (const s of [-1, 1]) { add(city ? 'statue' : 'flagpole', a + w / 2 + s * 3, 3.5, face(0)); add('bench', a + w / 2 + s * 2.4, 1.5, face(s > 0 ? 2 : 3)); }
      if (!city) { build(any(CORNER), a + 1, B - 4, 5, 4, 1); area(a, B - 4, a + 1, B, PAVE); area(a + 6, B - 4, a + 8, B, DRIVE, 1); } else area(0, B - 1, A, B, PATH, 1); return;
    }
    if (type === 'homes') {
      area(0, 0, A, B, YARD); const half = Math.floor(A / 2);
      for (const [a0, w] of [[0, half], [half, A - half]]) for (const far of [0, 1]) {
        const lot = (a, b) => [a0 + a, far ? B - b : b], mine = (name, a, b, dir = 0, size = 1, claim = true) => { const [p, q] = lot(a, b); add(name, p, q, face(far ? [1, 0, 2, 3][dir] : dir), size, claim); }, strip = (a, b, c, d, s, k = 0) => (far ? area(a0 + a, B - d, a0 + c, B - b, s, k) : area(a0 + a, b, a0 + c, d, s, k));
        const wall = any(['fence', 'fence', 'hedge', null]);
        if (roll() < 0.16) { // no house here: a kitchen garden
          strip(1, 2, w - 1, 6, BED); mine('scarecrow', 3.5, 1.5); mine('wateringcan', 1.5, 1.4); if (wall) for (let a = 0; a < w; a++) if (a !== 3) mine(wall, a + 0.5, 0.5, 0); continue;
        }
        const side = w > 7 ? 1 : 0; strip(side + 5, 0, side + 7, 6, DRIVE, 1); strip(side + 2, 0, side + 3, 2, PATH, 1); if (far) build(any(HOMES), a0 + side, B - 6, 5, 4, 1); else build(any(HOMES), a0 + side, 2, 5, 4, 0);
        if (roll() < 0.6) { const [p, q] = lot(side + 6, 2 + roll() * 2), t = face(2); add(any(CARS), p, q, t + (roll() < 0.5 ? Math.PI : 0), 1, false); }
        mine('letterbox', side + 3.4, 0.5); if (wall) for (let a = 0; a < side + 5; a++) if (a !== side + 2 && a !== side + 3) mine(wall, a + 0.5, 0.45, 0);
        if (roll() < 0.6) mine(any(['gardengnome', 'flamingo', 'birdbath', 'flamingo', 'gardengnome']), side + (roll() < 0.5 ? 0.6 : 4.4), 1.4, 0);
        const yard = B / 2 - 6; if (yard >= (far ? 1.5 : 1)) { const toys = any([['swings'], ['barbecue', 'cafetable'], ['washline'], ['doghouse', 'birdbath'], ['paddlingpool'], ['barbecue', 'gardengnome']]); toys.forEach((t, k) => mine(t, side + 1.5 + k * 2.4, 6.6 + Math.min(0.5, yard / 3), 1)); }
      } return;
    }
    // the green blocks: a park, a playground, or a lookout hill
    area(0, 0, A, B, GRASS); const p = home ? 1 : Math.floor(A * 0.3);
    if (type === 'hill') { perch(Math.floor(A / 2), B - 5, GRASS); add('bench', 3.5, 3.5, face(0)); add('bench', A - 3.5, 3.5, face(0)); area(0, 1, A, 2, PATH, 1); return; }
    area(p, 0, p + 2, B, PATH, 1); area(p + 2, Math.floor(B / 2), A, Math.floor(B / 2) + 1, PATH, 1);
    if (home) { add('statue', A - 2.5, 2.5, face(1)); add('bench', p + 2.6, 3.5, face(3)); add('bench', p + 2.6, B - 3.5, face(3)); return; }
    if (type === 'play') { add('swings', p + 5, 2.6, face(1)); add('slide', A - 2.6, 3.6, face(1)); add('roundabout', p + 4.5, B - 3, 0); add('seesaw', A - 2.8, B - 3, face(0)); add('sandpit', p + 5, B / 2 - 2.2, 0, 1, false); add('hopscotch', p + 1, B / 2, face(1), 1, false); for (const b of [2.5, B - 2.5]) add('bench', p - 0.6, b, face(3)); return; }
    const w = A - p - 2; pond(p + 2 + w / 2 + 0.4, B * 0.24 + 0.2, Math.min(w / 2 - 0.4, B * 0.22)); add('gazebo', p + 2 + w / 2, B * 0.76 + 0.5, face(0)); for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1], [0, 0]]) { const [x, z] = on(Math.floor(p + 2 + w / 2) + a, Math.floor(B * 0.76 + 0.5) + b); keep[z * R + x] = 1; }
    for (const b of [2.5, B - 2.5]) add('bench', p - 0.6, b, face(3)); add('streetlamp', p + 2.5, B / 2 - 0.6, face(2)); if (roll() < 0.6) add(city ? 'icecreamcart' : 'birdbath', p + 2.6, B - 2.5, face(2));
  }
}
