// Lettering, boxes and speech balloons, drawn flat on top of the 3D picture.
const INK = '#1d1a20';
export function ink(g, w = 2.2, c = INK) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
export function box(g, x, y, w, h, fill, r = 0, line = 2) { g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); if (line) ink(g, line); }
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
