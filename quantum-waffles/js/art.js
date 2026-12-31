// The drawings (cut from Mark's own sheets), and the ink-and-wash helpers that draw everything else to match them.
export const INK = '#1d1a20', TALL = 88; // Frankie's height in world units
export const art = {};
const NAMES = ['cutaway', 'ship-land', 'ship-fly', 'frankie-torso', 'frankie-arm', 'frankie-thigh', 'frankie-shin', 'frankie-pistol', 'vance', 'zeke', 'sterling', 'bolt', 'lyra', 'sparks', 'soldier', 'brute', 'flyer', 'wing'];
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
function tint(img, color, a) { const c = canvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
export async function loadArt(step) {
  let n = 0;
  await Promise.all(NAMES.map((k) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { art[k] = i; step(++n / NAMES.length); ok(); }; i.onerror = () => no(new Error('Could not load ' + k)); i.src = `art/${k}.webp`; })));
  for (const k of ['frankie-arm', 'frankie-thigh', 'frankie-shin', 'soldier', 'brute', 'wing']) art[k + '-far'] = tint(art[k], '#1c1a26', .42);
  for (const k of ['frankie-torso', 'soldier', 'brute', 'flyer']) art[k + '-hit'] = tint(art[k], '#fff4d8', .75);
}

// Steady "random" numbers, so a drawing looks the same every time it is made.
export function dice(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function ink(g, w = 2.2, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
export function box(g, x, y, w, h, fill, r = 0, line = 2) { g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); if (line) ink(g, line); }
export function hatch(g, x, y, w, h, gap = 5, a = .28, slope = .5) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.beginPath();
  for (let i = -h * slope; i < w; i += gap) { g.moveTo(x + i, y + h); g.lineTo(x + i + h * slope, y); }
  g.globalAlpha *= a; ink(g, .9); g.restore();
}

/* Frankie is a paper puppet: body, arm, thigh and shin, each turned about its own joint. */
const P = { torso: [44.4, 296.4], arm: [25.8, 23.7], thigh: [34.5, 22.4], shin: [32.3, 18.1] };
const part = (g, k, p, a, x, y) => { g.save(); g.translate(x, y); g.rotate(a); g.drawImage(art[k], -p[0], -p[1]); g.restore(); };
function leg(g, t, k, far) { g.save(); g.rotate(t); part(g, 'frankie-shin' + far, P.shin, k, -4.8, 99.1); g.drawImage(art['frankie-thigh' + far], -P.thigh[0], -P.thigh[1]); g.restore(); }
const drop = (t, k) => 99.1 * Math.cos(t) + 164 * Math.cos(t + k);
// pose: legs [near thigh, near knee, far thigh, far knee], arm and far (turns; 0 hangs down), aim (angle or null), tool, lean
export function frankie(g, x, y, face, pose, scale = TALL / 560) {
  const [a, b, c, d] = pose.legs, hip = pose.sit ? pose.sit / scale : Math.max(drop(a, b), drop(c, d)) + 1;
  g.save(); g.translate(x, y); g.scale(face * scale, scale); g.translate(0, -hip); g.rotate(pose.lean || 0);
  const ax = -26.3, ay = -174.4, aim = pose.aim !== null && pose.aim !== undefined, turn = aim ? pose.aim - 1.41 : pose.arm;
  part(g, 'frankie-arm-far', P.arm, pose.far, ax + 26, ay + 2);
  g.save(); g.translate(16, 2); leg(g, c, d, '-far'); g.restore(); leg(g, a, b, '');
  g.drawImage(art['frankie-torso' + (pose.hit ? '-hit' : '')], -P.torso[0], -P.torso[1]);
  if (aim || pose.tool) {
    const h = turn + 1.41, hx = ax + Math.cos(h) * 178, hy = ay + Math.sin(h) * 178; g.save(); g.translate(hx, hy); g.rotate(pose.tool ? turn + 1.2 : pose.aim);
    if (aim) g.drawImage(art['frankie-pistol'], -30, -62); else pick(g);
    g.restore();
  }
  part(g, 'frankie-arm', P.arm, turn, ax, ay); g.restore();
}
function pick(g) { // a miner's pick
  g.beginPath(); g.roundRect(-8, -150, 16, 200, 6); g.fillStyle = '#8a5a34'; g.fill(); ink(g, 6);
  g.beginPath(); g.moveTo(-92, -118); g.quadraticCurveTo(0, -196, 96, -112); g.quadraticCurveTo(0, -150, -92, -118); g.closePath(); g.fillStyle = '#c9ced0'; g.fill(); ink(g, 6);
}
export const stand = (t) => ({ legs: [.05, .02, -.1, .06], arm: Math.sin(t * 2) * .03, far: -.06, aim: null });
export function walk(p, run = 1) { const s = Math.sin(p), c = Math.cos(p); return { legs: [-s * .55 * run, Math.max(0, c) * .95 * run + .05, s * .55 * run, Math.max(0, -c) * .95 * run + .05], arm: s * .5 * run, far: -s * .5 * run, aim: null, lean: .04 * run }; }
export const sitting = () => ({ legs: [-1.42, 1.4, -1.36, 1.34], arm: -.75, far: -.8, aim: null, sit: 47 });

/* Everyone else is one cutout; walkers swing the part below the hip. */
export function cutout(g, k, x, y, tall, face = 1, t = 0) { const i = art[k], s = tall / i.height, b = 1 + Math.sin(t * 1.7) * .006; g.save(); g.translate(x, y); g.scale(face * s, s * b); g.drawImage(i, -i.width / 2, -i.height); g.restore(); }
export function walker(g, k, x, y, tall, face, hip, mid, swing, { hit = false, lean = 0 } = {}) {
  const i = art[k], s = tall / i.height, hy = i.height * hip, h = i.height - hy, w = i.width;
  g.save(); g.translate(x, y - Math.abs(Math.cos(swing)) * tall * .012); g.scale(face * s, s); g.rotate(lean); g.translate(-mid, -i.height);
  for (const [src, a] of [[art[k + '-far'], -1], [i, 1]]) { g.save(); g.translate(mid, hy); g.rotate(Math.sin(swing) * .34 * a); g.drawImage(src, 0, hy - 14, w, h + 14, -mid, -14, w, h + 14); g.restore(); }
  g.drawImage(art[k + (hit ? '-hit' : '')], 0, 0, w, hy + 4, 0, 0, w, hy + 4); g.restore();
}
export function winged(g, x, y, tall, face, t, hit) {
  const i = art.flyer, s = tall / i.height, flap = Math.sin(t * 9); g.save(); g.translate(x, y); g.scale(face * s, s); g.rotate(.18); g.translate(-i.width * .62, -i.height);
  for (const [k, a] of [['wing-far', -.25], ['wing', 0]]) { g.save(); g.translate(98, 96); g.rotate(.5 + flap * .45 + a); g.scale(1, .82 + flap * .14); g.drawImage(art[k], -98, -96); g.restore(); }
  g.beginPath(); g.moveTo(92, 226); g.quadraticCurveTo(100, 300 + flap * 24, 106, 330 + flap * 30); g.quadraticCurveTo(114, 290, 120, 226); g.fillStyle = '#ffd36b'; g.fill(); ink(g, 3, '#e07a3a');
  g.drawImage(art[hit ? 'flyer-hit' : 'flyer'], 0, 0); g.restore();
}

/* Lettering drawn in the scene. */
export const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif", HEAD = "'Oswald', 'Arial Narrow', sans-serif";
export function text(g, s, x, y, size, { color = INK, align = 'center', font = FONT, halo = null } = {}) { g.font = `600 ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; if (halo) { g.lineJoin = 'round'; g.strokeStyle = halo; g.lineWidth = size * .28; g.strokeText(s, x, y); } g.fillStyle = color; g.fillText(s, x, y); }
// A comic balloon, in screen pixels, with its tail at x, y.
export function balloon(g, who, words, x, y, W, safeTop = 60) {
  const wide = Math.min(300, W - 32), size = 17; g.font = `600 ${size}px ${FONT}`; const lines = []; let line = '';
  for (const w of words.split(' ')) { const n = line ? line + ' ' + w : w; if (g.measureText(n).width > wide - 28) { lines.push(line); line = w; } else line = n; } lines.push(line);
  const w = Math.max(...lines.map((l) => g.measureText(l).width), 96) + 28, h = lines.length * 20 + 38, bx = Math.max(12, Math.min(W - w - 12, x - w / 2)), by = Math.max(safeTop, y - h - 18), tx = Math.max(bx + 20, Math.min(bx + w - 20, x));
  g.beginPath(); g.moveTo(tx - 9, by + h - 2); g.lineTo(x, Math.max(by + h + 6, y)); g.lineTo(tx + 9, by + h - 2); g.fillStyle = '#fdf7e6'; g.fill(); ink(g, 2.5);
  g.beginPath(); g.roundRect(bx, by, w, h, 14); g.fill(); ink(g, 2.5); g.beginPath(); g.moveTo(tx - 8, by + h - 3); g.lineTo(tx + 8, by + h - 3); g.lineWidth = 5; g.strokeStyle = '#fdf7e6'; g.stroke();
  text(g, who, bx + 14, by + 17, 14, { align: 'left', color: '#a83f2c' }); lines.forEach((l, i) => text(g, l, bx + 14, by + 38 + i * 20, size, { align: 'left' }));
}
