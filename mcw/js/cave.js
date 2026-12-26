// Builds one room of the Cave in rock: platforms, walls, roof, ground and holes, and the cavern behind them.
import * as THREE from '../lib/three.module.min.js';
import { S, B, BX, C, K, merge, litMaterial } from './kit.js';
import { FH, PLAT, THEMES, rng } from './levels.js';

export const rockMat = litMaterial({ roughness: 0.92 }, 0);
export const trimMat = litMaterial({ roughness: 0.4 }, 0.55);   // edges: these catch the light of fire and bubbles
const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
const FRONT = 0.62, BACK = -1.5, ZM = (FRONT + BACK) / 2, ZD = FRONT - BACK;

export function buildRoom(map) {
  const T = THEMES[map.theme], r = rng(map.level * 57 + 3), rock = [], trim = [], under = [], over = [], h = map.half;
  const tone = () => mix(T.rock, r() < 0.5 ? 0x000000 : 0xffffff, r() * 0.13);
  // a run of rock from a to b with its top at y, one lump at a time
  const run = (out, edge, a, b, y, tall, top, drip) => {
    for (let x = a; x < b - 0.01; x += 1) {
      const w = Math.min(1, b - x), j = Math.round(r() * 3) * 0.03;
      out.push(B(tone(), [x + w / 2, y - tall / 2 - 0.03, ZM], [w + 0.03, tall - 0.04 + j, ZD - 0.08 - (Math.round(r() * 2) * 0.03)], { b: 0.1 }));
      if (top) out.push(BX(mix(T.top, 0x000000, r() * 0.16), [x + w / 2, y - 0.045, ZM], [w, 0.09, ZD]));
      if (drip && r() < 0.5) out.push(K(tone(), [x + r() * w, y - tall - 0.1 - r() * 0.06, r() * -0.9], [0.1 + Math.round(r() * 2) * 0.03, 0.25 + Math.round(r() * 3) * 0.06], { n: 6, r: [Math.PI, 0, 0] }));
    }
    if (edge) { const e = 0.055; trim.push(BX(T.top, [(a + b) / 2, y - e / 2, FRONT], [b - a + e, e, e], { g: 0.3 }), BX(T.top, [(a + b) / 2, y - tall, FRONT - 0.03], [b - a, e * 0.6, e], { g: 0.07 }), ...[a, b].filter((x) => Math.abs(x) < h - 0.01).flatMap((x) => [BX(T.top, [x, y - e / 2, ZM], [e, e, ZD], { g: 0.3 }), BX(T.top, [x, y - tall / 2, FRONT], [e, tall, e], { g: 0.2 })])); }
  };
  map.floors.forEach((F, f) => { for (const [a, b] of F.segs) run(rock, true, a, b, f * FH, f ? PLAT : 0.55, true, f > 0); });
  // the roof has the same holes as the ground
  for (const [a, b] of map.floors[0].segs) { run(rock, false, a, b, map.H + 0.55, 0.55, false, true); trim.push(BX(T.top, [(a + b) / 2, map.H, FRONT], [b - a, 0.045, 0.045], { g: 0.12 })); }
  // thick walls either side, and rock carrying on to the edge of the screen
  for (const s of [-1, 1]) {
    for (let y = -0.55; y < map.H + 0.55; y += 0.92) {
      rock.push(B(tone(), [s * (h + 0.42 + r() * 0.03), y + 0.46, ZM], [0.84, 0.94, ZD - 0.02], { b: 0.14 }));
      for (let x = 1.7; x < 15; x += 1.9) rock.push(B(mix(tone(), T.deep, Math.min(0.75, 0.2 + x * 0.05)), [s * (h + x), y + 0.46 + r() * 0.4, ZM - 0.2 - r() * 0.35], [2, 1.2, ZD], { b: 0.25 }));
    }
    trim.push(BX(T.top, [s * h, map.H / 2, FRONT], [0.05, map.H, 0.05], { g: 0.14 }));
    // a few glowing stones set into the walls
    for (let i = 0; i < 5; i++) rock.push(K(r() < 0.6 ? T.glow : T.glow2, [s * (h + 0.3 + r() * 0.5), r() * map.H, FRONT - 0.03], [0.1 + Math.round(r() * 2) * 0.03, 0.3 + Math.round(r() * 3) * 0.06], { n: 5, r: [0.7, 0, s * (0.5 + r())], g: 0.9 }));
  }
  // below the ground and above the roof, with shafts where the holes are
  const lumps = (out, y0, dir) => { for (let k = 0; k < 7; k++) for (let x = -h - 14; x < h + 14; x += 1.8) { const y = y0 + dir * (0.6 + k * 1.2), cx = x + 0.9; if (k < 2 && map.floors[0].gaps.some((g) => cx > g[0] - 0.85 && cx < g[1] + 0.85)) continue; out.push(B(mix(tone(), T.deep, Math.min(0.92, 0.3 + k * 0.13)), [cx + (k % 2) * 0.3, y, ZM - 0.15 - r() * 0.3], [1.9, 1.3, ZD], { b: 0.25 })); } };
  lumps(under, -0.5, -1); lumps(over, map.H + 0.5, 1);
  const g = new THREE.Group(), add = (list, mat, cast) => { const m = new THREE.Mesh(merge(list), mat); m.receiveShadow = true; m.castShadow = !!cast; g.add(m); return m; };
  add(rock, rockMat, true); add(trim, trimMat); g.userData.under = add(under, rockMat); g.userData.over = add(over, rockMat);
  g.userData.free = () => g.traverse((o) => o.geometry?.dispose());
  return g;
}

// The cavern behind: a rough back wall, spikes of rock, and whatever glows in these ten rooms.
export function buildBack(theme, W, H) {
  const T = THEMES[theme], r = rng(theme * 991 + 5), g = new THREE.Group(), w = W + 34, tall = H + 26, list = [], dark = (k) => mix(T.rock, T.deep, k);
  const P = new THREE.PlaneGeometry(w, tall, 56, 44), p = P.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = Math.sin(x * 0.7 + theme) * Math.cos(y * 0.6) + Math.sin(x * 1.9 + y * 1.3) * 0.5 + (r() - 0.5) * 0.9; p.setZ(i, n * 0.9); c.set(dark(0.62 - n * 0.1)).toArray(col, i * 3); }
  const flat = P.toNonIndexed(); P.setAttribute('color', new THREE.BufferAttribute(col, 3)); const Q = P.toNonIndexed(); Q.computeVertexNormals(); Q.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(Q.attributes.position.count), 1)); flat.dispose();
  const wall = new THREE.Mesh(Q, rockMat); wall.position.set(0, H / 2, -7.5); g.add(wall);
  for (let i = 0; i < 26; i++) { // stalactites and stalagmites
    const x = (r() - 0.5) * (W + 16), up = r() < 0.5, L = 2 + r() * 4.5, z = -3.4 - r() * 2.6;
    list.push(K(dark(0.35 + r() * 0.25), [x, up ? H + 0.8 - L / 2 : L / 2 - 0.8, z], [0.4 + r() * 0.5, L], { n: 7, r: [up ? Math.PI : 0, r() * 3, 0] }));
  }
  const spots = Array.from({ length: 20 }, () => [(r() - 0.5) * (W + 8), r() * H, -4.4 - r() * 1.4]);
  spots.forEach(([x, y, z], i) => {
    const a = mix(i % 3 ? T.glow : T.glow2, T.deep, 0.3), gl = 0.32;
    switch (T.name) {
      case 'moss': case 'swamp': for (let k = 0; k < 6; k++) list.push(C(dark(0.2), [x + k * 0.16, y + 1 - r(), z], [0.025, 0.02, 1.6 + r() * 1.6], { n: 5 })), list.push(S(a, [x + k * 0.16, y - r() * 0.9, z + 0.1], 0.07, { n: 6, g: gl * 2 })); break;
      case 'mushroom': { const k = 0.4 + r() * 0.7; list.push(C(0xe8d8e0, [x, y, z], [0.1 * k, 0.16 * k, 0.9 * k]), S(a, [x, y + 0.5 * k, z], [0.55 * k, 0.32 * k, 0.55 * k], { g: gl })); for (let j = 0; j < 4; j++) list.push(S(0xffffff, [x + Math.sin(j * 1.6) * 0.32 * k, y + 0.7 * k, z + Math.cos(j * 1.6) * 0.32 * k], 0.07 * k, { g: 0.5, n: 6 })); break; }
      case 'lava': if (i < 6) list.push(B(mix(a, T.deep, 0.45), [x, H * 0.5, -6.6], [0.3 + r() * 0.5, H + 6, 0.3], { g: 0.35, b: 0.12 })); else for (let k = 0; k < 4; k++) list.push(S(mix(a, T.deep, 0.25), [x + (r() - 0.5) * 1.4, y + (r() - 0.5) * 1.4, z - 0.8], 0.06 + r() * 0.1, { n: 6, g: gl })); break;
      case 'coral': for (let k = 0; k < 5; k++) list.push(C(a, [x + (k - 2) * 0.17, y + 0.3, z], [0.05, 0.08, 0.9 + r() * 0.6], { n: 6, r: [0, 0, -(k - 2) * 0.28], g: gl })), list.push(S(a, [x + (k - 2) * 0.36, y + 0.85, z], 0.1, { n: 6, g: gl * 1.6 })); break;
      case 'bone': list.push(C(0xd8d0bc, [x, y, z], [0.09, 0.09, 1.1], { r: [0, 0, r() * 3] }), S(a, [x, y, z + 0.4], 0.1, { g: 1, n: 6 })); break;
      case 'quill': for (let k = 0; k < 7; k++) list.push(K(k % 2 ? 0x3a2630 : a, [x + (k - 3) * 0.13, y + 0.4, z], [0.06, 1.5 + r()], { n: 5, r: [0, 0, -(k - 3) * 0.17], g: k % 2 ? 0 : gl })); break;
      default: for (let k = 0; k < 5; k++) { const L = 0.6 + r() * 1.2; list.push(K(a, [x + (k - 2) * 0.24, y + L * 0.3, z + r() * 0.3], [0.16 + r() * 0.08, L], { n: 6, r: [0.2, 0, -(k - 2) * 0.3], g: gl })); }
    }
  });
  g.add(new THREE.Mesh(merge(list), rockMat));
  g.userData.free = () => g.traverse((o) => o.geometry?.dispose());
  return g;
}
