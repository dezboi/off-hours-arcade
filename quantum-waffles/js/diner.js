// Inside the diner. The person behind the counter hasn't been designed yet, so a bell does the job for now.
import { frankie, stand, walk, sitting, text, box, ink, hatch, FONT, HEAD, INK } from './art.js';
import { WORLDS, MEALS } from './levels.js';
import { globe } from './terrain.js';
import { save } from './planet.js';
import { input } from './input.js';
import { play } from './audio.js';
const FLOOR = 240, WIDE = 700, BELL = 372, STOOLS = [250, 310, 434, 494];
export class Diner {
  constructor(game) { this.g = game; this.p = { x: 80, y: FLOOR, face: 1, vx: 0, phase: 0, t: 0 }; this.cam = 130; this.t = 0; this.meal = null; }
  serve(m) { this.meal = { ...m, t: 0 }; this.p.x = STOOLS[2]; this.p.face = 1; this.p.vx = 0; play('bell'); }
  update(dt) {
    const p = this.p; this.t += dt; p.t += dt;
    if (this.meal) { this.meal.t += dt; this.prompt = null; if (this.meal.t > 3.4) { const m = this.meal; this.meal = null; this.g.fed(m); } }
    else {
      const w = Math.abs(input.x) > .2 ? input.x * 160 : 0; p.vx += (w - p.vx) * Math.min(1, dt * 12); if (w) p.face = Math.sign(w); p.x = Math.max(40, Math.min(WIDE - 50, p.x + p.vx * dt)); p.phase += Math.abs(p.vx) * dt * .062;
      if (input.hit.jump && !p.air) { p.air = true; p.vy = -330; play('jump'); } if (p.air) { p.vy += 900 * dt; p.y += p.vy * dt; if (p.y >= FLOOR) { p.y = FLOOR; p.air = false; } }
      const bell = p.x > 220 && p.x < 540, door = p.x < 100; this.prompt = bell ? 'RING BELL' : door ? 'GO OUT' : null; if (input.hit.act) { if (bell) { play('bell'); this.g.counter(); } else if (door) { play('door'); this.g.go('planet', { from: 'diner' }); return; } }
    }
    this.cam += (p.x + p.face * 30 - this.cam) * Math.min(1, dt * 4);
  }
  goal() { return save.ate.breakfast ? 'Lunch and dinner are on the menu too' : 'Ring the bell to sell your haul and order'; }
  draw(g, W, H, zoom, dpr, mid) {
    const z = zoom * 1.1, half = W / 2 / z, cx = half * 2 > WIDE ? WIDE / 2 : Math.max(half, Math.min(WIDE - half, this.cam)), cy = 150, L = WORLDS[1].look, p = this.p; g.fillStyle = '#2a1c22'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H * mid); g.scale(z, z); g.translate(-cx, -cy); const deep = (k) => (cx - WIDE / 2) * k; // far things slide less, for depth
    box(g, -400, -40, WIDE + 800, 250, '#e9d3a2', 0, 0); hatch(g, -400, -40, WIDE + 800, 40, 7, .2); g.fillStyle = '#4f8f8a'; g.fillRect(-400, 128, WIDE + 800, 84); g.beginPath(); for (let x = -400; x < WIDE + 400; x += 22) { g.moveTo(x, 130); g.lineTo(x, 212); } g.moveTo(-400, 128); g.lineTo(WIDE + 400, 128); ink(g, 1.2);
    for (const x of [130, 566]) { const a = x + deep(.12); g.save(); g.beginPath(); g.roundRect(a - 56, 30, 112, 82, 12); const q = g.createLinearGradient(0, 30, 0, 112); L.sky.forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fill(); g.save(); g.clip(); globe(g, a + 20 + deep(.2), 56, 15, WORLDS[0].look, 3); g.beginPath(); g.moveTo(a - 60, 112); const o = deep(.25); for (let i = -80; i < 90; i += 28) { g.lineTo(a + i + o, 86); g.lineTo(a + i + 12 + o, 74); } g.lineTo(a + 70, 112); g.fillStyle = L.mid; g.fill(); ink(g, 1.6); g.restore(); g.beginPath(); g.roundRect(a - 56, 30, 112, 82, 12); ink(g, 8); ink(g, 4, '#d5dcda'); g.restore(); }
    // the menu board
    const mx = 348 + deep(.1); box(g, mx - 116, 16, 232, 98, '#26323a', 8, 3); text(g, 'TODAY', mx, 32, 15, { font: HEAD, color: '#ff9a78' }); MEALS.forEach((m, i) => { const y = 53 + i * 22; text(g, m.name.toUpperCase(), mx - 102, y, 17, { align: 'left', color: '#fdf0cf' }); text(g, `$${m.price}`, mx + 102, y, 17, { align: 'right', color: '#8ff0ea' }); if (save.ate[m.id]) { g.beginPath(); g.moveTo(mx + 58, y); g.lineTo(mx + 63, y + 5); g.lineTo(mx + 72, y - 6); ink(g, 2.4, '#ffd36b'); } });
    // back counter, pie case and coffee
    box(g, 214 + deep(.06), 140, 300, 62, '#c9d2d0', 4, 2.4); hatch(g, 214 + deep(.06), 166, 300, 36); const bx = 262 + deep(.06); box(g, bx - 24, 120, 48, 22, '#dff1ee', 8, 2); for (const i of [-11, 10]) { g.beginPath(); g.moveTo(bx + i - 9, 139); g.lineTo(bx + i, 129); g.lineTo(bx + i + 9, 139); g.closePath(); g.fillStyle = '#d98a4a'; g.fill(); ink(g, 1.4); } box(g, bx + 180, 112, 22, 30, '#aab4b6', 4, 2); box(g, bx + 210, 118, 20, 24, '#aab4b6', 4, 2);
    // floor
    const fy = 206; g.fillStyle = '#f3e6c6'; g.fillRect(-400, fy, WIDE + 800, 400); g.save(); g.beginPath(); g.rect(-400, fy, WIDE + 800, 400); g.clip(); for (let r = 0; r < 9; r++) { const y0 = fy + 16 * (1.5 ** r - 1) / .5 * .6, y1 = fy + 16 * (1.5 ** (r + 1) - 1) / .5 * .6, s0 = 1 + (y0 - fy) / 70, s1 = 1 + (y1 - fy) / 70; for (let i = -24; i < 24; i++) if ((i + r) & 1) { const f = (u, s) => cx + (u * 30 - (cx - 350)) * s; g.beginPath(); g.moveTo(f(i, s0), y0); g.lineTo(f(i + 1, s0), y0); g.lineTo(f(i + 1, s1), y1); g.lineTo(f(i, s1), y1); g.closePath(); g.fillStyle = '#b8402f'; g.fill(); } } g.restore(); g.beginPath(); g.moveTo(-400, fy); g.lineTo(WIDE + 400, fy); ink(g, 2.4);
    // door and jukebox
    box(g, 32, 92, 56, 120, '#c2432f', 6, 3); box(g, 42, 102, 36, 50, '#ffdf8e', 14, 2.2); text(g, 'OUT', 60, 82, 15, { font: HEAD }); const hue = Math.sin(this.t * 2) * 25; g.beginPath(); g.moveTo(596, 226); g.lineTo(596, 158); g.arc(626, 158, 30, Math.PI, 0); g.lineTo(656, 226); g.closePath(); g.fillStyle = '#8c4a2e'; g.fill(); ink(g, 3); g.beginPath(); g.arc(626, 158, 21, Math.PI, 0); ink(g, 7); ink(g, 4, `hsl(${40 + hue},95%,66%)`); box(g, 608, 164, 36, 22, '#ffdf8e', 3, 2); box(g, 606, 194, 40, 26, '#5b2f22', 3, 2); hatch(g, 606, 194, 40, 26, 4, .8);
    // counter, stools, bell
    box(g, 206, 182, 340, 46, '#c2432f', 6, 3); hatch(g, 206, 204, 340, 24); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(208, 196 + i * 6); g.lineTo(544, 196 + i * 6); ink(g, 1.6, '#f0dfc0'); } box(g, 196, 172, 360, 13, '#e4eae7', 5, 2.8);
    g.beginPath(); g.arc(BELL, 168, 10, Math.PI, 0); g.closePath(); g.fillStyle = '#ffd36b'; g.fill(); ink(g, 2); box(g, BELL - 13, 167, 26, 5, '#5b4a3a', 2, 1.6); g.beginPath(); g.arc(BELL, 156, 2.4, 0, 7); ink(g, 1.8);
    for (const s of STOOLS) { box(g, s - 3, 208, 6, 28, '#aab4b6', 0, 2); box(g, s - 14, 234, 28, 6, '#8d9a9f', 3, 2); box(g, s - 17, 199, 34, 10, '#4f8f8a', 5, 2.4); }
    if (this.meal) this.plate(g, STOOLS[2] + 34, 171, this.meal);
    const pose = this.meal ? sitting() : p.air ? { legs: [-.9, 1.2, .25, .5], arm: -.7, far: .6, aim: null } : Math.abs(p.vx) > 10 ? walk(p.phase) : stand(p.t); if (this.meal) { const b = Math.sin(this.meal.t * 6); pose.arm = -1.3 - Math.max(0, b) * .7; pose.sit = 45; } frankie(g, p.x, this.meal ? FLOOR + 1 : p.y, p.face, pose);
    for (const x of [-40, 210, 470, 730]) { const a = x - deep(.35) + 20; box(g, a - 52, 292, 104, 260, '#7a2d28', 14, 3); hatch(g, a - 50, 310, 100, 200, 8, .3); } g.restore();
  }
  plate(g, x, y, m) {
    const left = Math.max(0, 1 - Math.max(0, m.t - .6) / 2.6); g.beginPath(); g.ellipse(x, y, 25, 5.5, 0, 0, 7); g.fillStyle = '#fdf7e6'; g.fill(); ink(g, 2); if (left > .05) { g.save(); g.beginPath(); g.rect(x - 24 + 46 * (1 - left), y - 40, 60, 50); g.clip();
      if (m.id === 'breakfast') for (let i = 0; i < 3; i++) { box(g, x - 17, y - 8 - i * 7, 34, 7, '#e2a44c', 2, 1.8); g.beginPath(); for (let k = -12; k <= 12; k += 6) { g.moveTo(x + k, y - 7 - i * 7); g.lineTo(x + k, y - 2 - i * 7); } ink(g, 1.2, '#96571f'); }
      else { box(g, x - 16, y - 12, 32, 9, '#b9683a', 5, 1.8); if (m.id === 'lunch') box(g, x - 17, y - 19, 34, 9, '#e2a44c', 5, 1.8); else for (const k of [-9, 0, 9]) { g.beginPath(); g.arc(x + k, y - 15, 5, 0, 7); g.fillStyle = '#7fae5a'; g.fill(); ink(g, 1.4); } } g.restore(); }
    for (let i = 0; i < 3; i++) { g.beginPath(); const a = x - 10 + i * 10; g.moveTo(a, y - 32); for (let k = 0; k < 5; k++) g.lineTo(a + Math.sin(k + this.t * 4 + i) * 4, y - 32 - k * 5); g.globalAlpha = .6; ink(g, 1.6, '#fff8e4'); g.globalAlpha = 1; }
  }
}
