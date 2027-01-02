// Shapes for the newer weapons that shoot (holly slingshot, cactus crossbow, ruby pinball, ember mortar, moon bubbler, void lily), what flies out of them, and the other things made from the same rare finds.
import * as THREE from '../lib/three.module.min.js';
import { ball, tube, cone, box, ring } from './models.js';
import { potion } from './wildlife.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, tor = (r, t, n = 16, arc = PI * 2) => new THREE.TorusGeometry(r, t, 6, n, arc), flat = [PI / 2, 0, 0], WHITE = 0xffffff, STEEL = 0xe0e8f2, STEEL2 = 0x8f9cb0, GOLD = 0xffd05a, GOLD2 = 0xc88a24, WOOD = 0xb87a44, WOOD2 = 0x7c4c28;
const grip = (m, c, low) => m.add(box(0.06, 0.09, 0.2), c, { low, at: [0, 0, 0.09], turn: [-0.3, 0, 0] });
// a flower that opens forward, along y: n petals round a heart
const lily = (m, y, r, n, top, low, tilt = 0.75, z = 0.01) => ring(n, (a) => m.add(ball(1), top, { low, at: [sin(a) * r * 0.75, y, z + cos(a) * r * 0.75], turn: [cos(a) * tilt, 0, -sin(a) * tilt], size: [r * 0.42, r, r * 0.42], speck: 0.03 }));
const berry = (m, x, y, z, r = 0.045) => { m.add(ball(1), 0xff4a4a, { low: 0xc02038, at: [x, y, z], size: r, speck: 0.02 }); m.add(ball(0), WHITE, { at: [x - r * 0.3, y + r * 0.4, z - r * 0.75], size: r * 0.25, speck: 0 }); };
const leaf = (m, x, y, z, t) => { for (const k of [-1, 0, 1]) m.add(cone(0.035, 0.12, 4), 0x4ab860, { low: 0x1f7a46, at: [x, y, z], turn: [0, 0, t + k * 0.55], size: [1, 1, 0.35] }); };

export const shotshapes = {
  // ---- the weapons, held like the bolt thrower and pointing up from the hand
  // a forked branch with a red band and a sprig of holly
  hollysling(m) {
    m.add(tube(0.05, 0.055, 0.36, 8), WOOD, { low: WOOD2, at: [0, -0.06, 0], lump: 0.03 }); m.add(tor(0.13, 0.042, 12, PI), WOOD, { low: WOOD2, at: [0, 0.43, 0], turn: [0, 0, PI] }); for (const s of [-1, 1]) { m.add(tube(0.032, 0.042, 0.2, 7), WOOD, { at: [s * 0.13, 0.42, 0] }); m.add(tor(0.042, 0.015, 9), 0xfff4e0, { at: [s * 0.13, 0.57, 0], turn: flat }); m.add(new THREE.CylinderGeometry(0.012, 0.012, 0.27, 5), 0xff6a5a, { at: [s * 0.075, 0.5, -0.11], turn: [1.15, 0, -s * 0.5] }); }
    m.add(box(0.09, 0.05, 0.04), 0x8a4a34, { at: [0, 0.45, -0.22] }); berry(m, 0, 0.48, -0.24, 0.05); leaf(m, 0.05, 0.28, -0.05, -1.1); leaf(m, -0.05, 0.28, -0.05, 1.1); for (const [x, y] of [[-0.03, 0.27], [0.035, 0.28], [0, 0.32]]) berry(m, x, y, -0.07, 0.034); for (const y of [0, 0.06]) m.add(tor(0.056, 0.014, 10), 0xfff4e0, { at: [0, y, 0], turn: flat });
  },
  // a green ribbed cactus for a stock, arms of curved wood, a turquoise over the string, and a pink blossom
  cactusbow(m) {
    m.add(tube(0.075, 0.085, 0.5, 10), 0x6ac86a, { low: 0x2f8a52, at: [0, 0.04, 0] }); ring(7, (a) => { m.add(tube(0.012, 0.012, 0.48, 4), 0xa8f08a, { low: 0x4aa85a, at: [sin(a) * 0.078, 0.05, cos(a) * 0.078] }); for (const y of [0.14, 0.3, 0.46]) m.add(cone(0.01, 0.06, 3), 0xfff4d8, { at: [sin(a) * 0.085, y, cos(a) * 0.085], turn: [cos(a) * 1.5, 0, -sin(a) * 1.5] }); });
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const k = i / 4; m.add(ball(1), 0xd89a5a, { low: 0x8a5232, at: [s * (0.07 + k * 0.26), 0.5 - k * k * 0.17, 0], size: [0.055, 0.032, 0.032], turn: [0, 0, -s * k * 0.95] }); } m.add(new THREE.CylinderGeometry(0.007, 0.007, 0.35, 4), 0xfff4e0, { at: [s * 0.165, 0.26, -0.03], turn: [0, 0, -s * 1.1], speck: 0 }); }
    m.add(tube(0.016, 0.016, 0.44, 5), 0xfff0c8, { at: [0, 0.2, -0.1] }); m.add(cone(0.04, 0.13, 5), 0x8af4e0, { low: 0x2ab0b0, at: [0, 0.63, -0.1] }); m.add(new THREE.OctahedronGeometry(0.055), 0x5ae8d8, { low: 0x1f9aa0, at: [0, 0.17, -0.115] }); ring(6, (a) => m.add(ball(1), 0xff7ab8, { low: 0xe0408a, at: [sin(a) * 0.055, 0.56, cos(a) * 0.055], size: [0.035, 0.018, 0.035] })); grip(m, 0x9a6238, 0x6e4224);
  },
  // a pinball table's bumper on a steel barrel: red and white rings, a spring plunger, and a ruby ball in the mouth
  pinball(m) {
    m.add(box(0.16, 0.26, 0.13), 0x3f5fd0, { low: 0x28388a, at: [0, 0.1, 0] }); for (const s of [-1, 1]) m.add(box(0.012, 0.2, 0.06), GOLD, { at: [s * 0.085, 0.1, -0.01] }); m.add(tube(0.085, 0.085, 0.34, 14), STEEL, { low: STEEL2, at: [0, 0.22, 0.01] }); for (const [y, c, r] of [[0.34, 0xff4a5a, 0.1], [0.41, WHITE, 0.105], [0.48, 0xff4a5a, 0.11]]) m.add(tor(r, 0.03, 16), c, { at: [0, y, 0.01], turn: flat }); m.add(tube(0.135, 0.1, 0.06, 16), GOLD, { low: GOLD2, at: [0, 0.54, 0.01] });
    m.add(ball(2), 0xff3a5a, { low: 0xb0123a, at: [0, 0.61, 0.01], size: 0.095, speck: 0 }); m.add(ball(0), WHITE, { at: [-0.035, 0.68, -0.035], size: 0.022, speck: 0 }); for (let i = 0; i < 4; i++) m.add(tor(0.035, 0.011, 9), STEEL2, { at: [0, -0.05 - i * 0.03, 0], turn: [PI / 2 + 0.15, 0, 0] }); m.add(ball(1), 0xff4a5a, { at: [0, -0.18, 0], size: 0.05 }); ring(5, (a) => m.add(box(0.07, 0.022, 0.014), 0xfff08a, { at: [cos(a) * 0.03, 0.1 + sin(a) * 0.03, -0.072], turn: [0, 0, a], speck: 0 })); grip(m, 0x3a3448, 0x24202e);
  },
  // a squat pot of black glass with glowing cracks, ember buds round its mouth and the fire pearl inside
  embermortar(m) {
    m.add(tube(0.14, 0.11, 0.36, 9), 0x4a3c5a, { low: 0x2a2234, at: [0, 0.16, 0], lump: 0.03 }); m.add(ball(1), 0x4a3c5a, { low: 0x2a2234, at: [0, 0.16, 0], size: [0.13, 0.11, 0.13], lump: 0.05 }); ring(5, (a, i) => { m.add(box(0.014, 0.13, 0.014), 0xffc04a, { low: 0xff5a1c, at: [sin(a) * 0.128, 0.3 + (i % 2) * 0.05, cos(a) * 0.128], turn: [0, a, i % 2 ? 0.5 : -0.4], speck: 0 }); }); m.add(tor(0.145, 0.035, 16), 0xffa83a, { low: 0xd8542a, at: [0, 0.52, 0], turn: flat });
    ring(6, (a) => m.add(cone(0.05, 0.13, 5), 0xffd84a, { low: 0xff5a2a, at: [sin(a) * 0.16, 0.5, cos(a) * 0.16], turn: [cos(a) * 0.55, 0, -sin(a) * 0.55] })); m.add(tube(0.115, 0.115, 0.01, 12), 0xff7a1c, { at: [0, 0.525, 0], speck: 0 }); m.add(ball(2), 0xfff0a0, { low: 0xff7a2a, at: [0, 0.55, 0], size: 0.085, speck: 0 }); m.add(box(0.1, 0.14, 0.1), 0x8a4a34, { low: 0x5a2c24, at: [0, 0.03, 0] }); grip(m, 0x8a4a34, 0x5a2c24);
  },
  // a silver horn that opens into a moon blossom, with a tank of bubbling water on top
  moonbubbler(m) {
    m.add(tube(0.06, 0.07, 0.3, 10), 0xf0f4ff, { low: 0x98a4d8, at: [0, 0.04, 0.01] }); m.add(tube(0.13, 0.055, 0.2, 12), 0xf0f4ff, { low: 0xa8b0e0, at: [0, 0.33, 0.01] }); lily(m, 0.53, 0.15, 6, 0xe8d8ff, 0x9a8af0, 0.8); m.add(tor(0.1, 0.022, 16), 0xfff4b0, { at: [0, 0.54, 0.01], turn: flat }); m.add(ball(2), 0xd8fbff, { low: 0x8ad8ff, at: [0, 0.6, 0.01], size: 0.085, speck: 0 }); m.add(ball(0), WHITE, { at: [-0.03, 0.66, -0.04], size: 0.02, speck: 0 });
    m.add(ball(2), 0xb8f0ff, { low: 0x5a9af0, at: [0, 0.22, -0.15], size: [0.095, 0.11, 0.095], speck: 0 }); m.add(tube(0.035, 0.035, 0.05, 8), GOLD, { at: [0, 0.32, -0.15] }); for (const [x, y, r] of [[0.03, 0.2, 0.022], [-0.035, 0.24, 0.018], [0.01, 0.27, 0.014]]) m.add(ball(1), WHITE, { at: [x, y, -0.235], size: r, speck: 0 }); m.add(tor(0.07, 0.016, 12), GOLD, { at: [0, 0.1, 0.01], turn: flat }); grip(m, 0x6a5ad8, 0x3f34a0);
  },
  // a coral flower of the alien worlds on a stem of old machine parts; in it, the dark with a ring of stars
  voidlily(m) {
    m.add(tube(0.05, 0.065, 0.34, 9), 0x7a86b8, { low: 0x3a4470, at: [0, 0.02, 0.01] }); for (const y of [0.1, 0.2, 0.3]) m.add(tor(0.062, 0.016, 12), 0x8affd8, { at: [0, y, 0.01], turn: flat, speck: 0 }); ring(3, (a) => { for (let i = 0; i < 4; i++) { const k = i / 3, r = 0.06 + sin(k * PI) * 0.06; m.add(ball(1), 0x9a7af0, { low: 0x5ad0e0, at: [sin(a + k) * r, 0.12 + k * 0.26, 0.01 + cos(a + k) * r], size: 0.032 - k * 0.01 }); } });
    lily(m, 0.48, 0.2, 7, 0xff8ab0, 0xc03a9a, 0.85); lily(m, 0.5, 0.13, 5, 0xffc0d8, 0xff6ab0, 0.6); m.add(ball(2), 0x2a1450, { low: 0x140830, at: [0, 0.57, 0.01], size: 0.105, speck: 0 }); m.add(tor(0.125, 0.014, 18), 0xe0a8ff, { at: [0, 0.58, 0.01], turn: [PI / 2 + 0.25, 0.2, 0], speck: 0 }); ring(5, (a) => m.add(ball(0), 0xfff6c0, { at: [sin(a) * 0.125, 0.585, 0.01 + cos(a) * 0.125], size: 0.02, speck: 0 })); grip(m, 0x4a3a78, 0x2c2250);
  },
  // ---- what flies out of them, along z
  hollyshot(m) { berry(m, 0, 0, 0, 0.075); m.add(cone(0.035, 0.1, 4), 0x4ab860, { at: [0, 0.03, -0.05], turn: [-1.2, 0, 0], size: [1, 1, 0.4] }); },
  thornarrow(m) { m.add(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6), 0xfff0c8, { low: 0xd8b87a, turn: flat }); m.add(cone(0.05, 0.17, 5), 0x8af4e0, { low: 0x2ab0b0, at: [0, 0, 0.21], turn: flat }); for (let i = 0; i < 3; i++) { const a = (i * PI * 2) / 3; m.add(box(0.012, 0.075, 0.12), 0xff7ab8, { at: [sin(a) * 0.04, cos(a) * 0.04, -0.2], turn: [0, 0, -a] }); } },
  rubyball(m) { m.add(ball(2), 0xff3a5a, { low: 0xa0103a, size: 0.12, speck: 0 }); m.add(tor(0.122, 0.014, 16), 0xffd0d8, { turn: [0.6, 0.4, 0], speck: 0 }); m.add(ball(0), WHITE, { at: [-0.04, 0.085, 0.05], size: 0.026, speck: 0 }); for (const [z, r] of [[-0.18, 0.06], [-0.3, 0.035]]) m.add(ball(0), 0xff9aa8, { at: [0, 0, z], size: r, speck: 0 }); },
  emberbomb(m) { m.add(ball(1), 0x4a3c5a, { low: 0x2a2234, size: 0.17, lump: 0.08 }); ring(6, (a) => m.add(box(0.022, 0.16, 0.022), 0xffc04a, { low: 0xff5a1c, at: [sin(a) * 0.15, 0, cos(a) * 0.15], turn: [0, a, 0.5], speck: 0 })); for (const [x, y, z, r] of [[0, 0.05, -0.2, 0.1], [0.04, 0, -0.33, 0.07], [-0.03, 0.04, -0.43, 0.045]]) m.add(ball(0), 0xffe45a, { low: 0xff6a1c, at: [x, y, z], size: r, speck: 0 }); },
  moonbubble(m) { m.add(ball(2), 0xe8fcff, { low: 0x8ac8ff, size: 0.2, speck: 0 }); m.add(ball(1), WHITE, { at: [-0.07, 0.12, 0.11], size: [0.045, 0.03, 0.03], speck: 0 }); m.add(tor(0.2, 0.012, 18), 0xffc8f8, { turn: [0.5, 0.5, 0], speck: 0 }); m.add(ball(1), 0xd8f6ff, { at: [0.1, -0.06, -0.24], size: 0.055, speck: 0 }); },
  voidorb(m) { m.add(ball(2), 0x3a1a70, { low: 0x140830, size: 0.16, speck: 0 }); m.add(tor(0.21, 0.02, 20), 0xe0a8ff, { turn: [PI / 2 + 0.35, 0, 0], speck: 0 }); m.add(tor(0.2, 0.012, 18), 0xff8ab0, { turn: [0.3, 0.9, 0], speck: 0 }); ring(4, (a) => m.add(ball(0), 0xfff6c0, { at: [sin(a) * 0.21, cos(a) * 0.07, cos(a) * 0.2], size: 0.026, speck: 0 })); },
  // ---- the other things
  // one potion from five flowers
  bloomelixir: potion(0xffe08a, 0xff6ab0, (m) => { ring(5, (a, i) => m.add(ball(1), [0xff4a4a, 0xff8ad0, 0xff8a2a, 0xc8b8ff, 0x8affd8][i], { at: [sin(a) * 0.055, 0.175 + cos(a) * 0.055, 0.155], size: [0.034, 0.034, 0.016], speck: 0 })); m.add(ball(1), WHITE, { at: [0, 0.175, 0.172], size: [0.026, 0.026, 0.012], speck: 0 }); }),
  // a fire pearl and a star pearl either side of a ruby, on a silk cord
  pearlpendant(m) { m.add(tor(0.2, 0.016, 24), 0xf4ecff, { low: 0xc8b0f0, at: [0, 0.31, 0] }); m.add(tor(0.075, 0.02, 14), GOLD, { low: GOLD2, at: [0, 0.1, 0.01] }); m.add(new THREE.OctahedronGeometry(0.075), 0xff3a5a, { low: 0xa0103a, at: [0, 0.1, 0.02], speck: 0.03 }); m.add(ball(2), 0xffe88a, { low: 0xff6a1c, at: [-0.13, 0.16, 0.01], size: 0.065, speck: 0 }); m.add(ball(2), 0xf4faff, { low: 0x7ad8f0, at: [0.13, 0.16, 0.01], size: 0.065, speck: 0 }); for (const s of [-1, 1]) m.add(ball(0), WHITE, { at: [s * 0.13 - 0.02, 0.19, 0.065], size: 0.014, speck: 0 }); },
  // a band of sand scales with a turquoise and a little topaz sight
  bracer(m) { m.add(new THREE.CylinderGeometry(0.17, 0.14, 0.34, 14, 1, true), 0xd89a5a, { low: 0x8a5232, at: [0, 0.2, 0] }); m.add(new THREE.CylinderGeometry(0.145, 0.12, 0.33, 14), 0x4a2c20, { at: [0, 0.2, 0] }); for (const [y, r] of [[0.05, 0.145], [0.36, 0.172]]) m.add(tor(r, 0.022, 18), GOLD, { low: GOLD2, at: [0, y, 0], turn: flat }); for (const y of [0.12, 0.2, 0.28]) for (const a of [-0.9, -0.45, 0.45, 0.9, PI]) m.add(ball(1), 0xf4c888, { low: 0xc88a4a, at: [sin(a) * (0.13 + y * 0.1), y, cos(a) * (0.13 + y * 0.1)], size: [0.045, 0.05, 0.022], turn: [0, a, 0] }); m.add(new THREE.OctahedronGeometry(0.085), 0x5ae8d8, { low: 0x1f9aa0, at: [0, 0.19, 0.15], size: [1, 1.3, 0.5] }); m.add(tor(0.035, 0.012, 10), GOLD, { at: [0, 0.37, 0.16] }); m.add(ball(1), 0xffb04a, { at: [0, 0.37, 0.16], size: 0.022, speck: 0 }); },
};
