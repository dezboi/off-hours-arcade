// Inside the ship: Mark's own cutaway drawing, coloured in, with two decks to walk and a ladder between them.
import { art, frankie, stand, walk, sitting, cutout, balloon, box, ink, hatch, INK } from './art.js';
import { WORLDS } from './levels.js';
import { backdrop } from './terrain.js';
import { stars } from './space.js';
import { save } from './planet.js';
import { input } from './input.js';
import { play } from './audio.js';
const UP = 257, LOW = 373, LADDER = 605, SEAT = 741, ENDS = { [UP]: [382, 748], [LOW]: [390, 684] };
// What the crew say is only there to explain the game; it is all placeholder wording.
const CREW = [
  { k: 'vance', name: 'DR. VANCE', x: 446, deck: UP, tall: 84, says: () => (save.been[1] ? 'Halfway between two worlds, down changes. Whatever planet you are nearer to is the floor.' : 'World 2 is straight up from here. Halfway there, up turns into down.') },
  { k: 'lyra', name: 'PRINCESS LYRA', x: 527, deck: UP, tall: 88, says: () => 'Breakfast, lunch and dinner each do something different for you. Start with breakfast.' },
  { k: 'sterling', name: 'CAPT. STERLING', x: 684, deck: UP, tall: 88, says: () => "The pilot's seat is just ahead. Sit down and she will fly any way you steer." },
  { k: 'zeke', name: 'PROF. THORNE', x: 404, deck: LOW, tall: 84, face: -1, says: () => (save.has.jump || save.has.ray ? `Artifacts working: ${[save.has.jump && 'jump', save.has.ray && 'ray'].filter(Boolean).join(' and ')}. Keep looking for more.` : 'Bring back any artifact you find out there. They start working the moment you pick them up.') },
  { k: 'sparks', name: "SPARKS O'MALLEY", x: 524, deck: LOW, tall: 60, desk: true, says: () => (!save.been[1] ? 'I hear a diner on World 2.' : save.ate.breakfast ? 'Still picking up lunch and dinner from that diner.' : 'The diner on World 2 is far to the right of where we land.') },
  { k: 'bolt', name: 'BOLT-7', x: 654, deck: LOW, tall: 90, says: () => 'TO MINE: STAND BY MINERALS AND HOLD THE BUTTON. TO DROP THROUGH A LEDGE: HOLD DOWN.' },
];
export class Ship {
  constructor(game, { at = 'bunk' } = {}) {
    this.g = game; const s = { bunk: [632, UP], airlock: [436, LOW], seat: [728, UP] }[at]; this.p = { x: s[0], y: s[1], face: 1, vx: 0, vy: 0, phase: 0, t: 0, climb: false }; this.cam = { x: s[0], y: s[1] - 40 }; this.t = 0; this.talk = null; this.landed = save.world !== null; this.look = null;
  }
  spots() {
    const p = this.p, list = CREW.map((c) => [Math.abs(c.x - p.x), c.deck, 'TALK', () => { play('talk'); this.talk = this.talk === c ? null : c; }]);
    list.push([Math.abs(SEAT - p.x) * .7, UP, 'FLY', () => { play('door'); this.g.go('space', { launch: this.landed }); }], [Math.abs(634 - p.x), UP, 'REST', () => { save.hp = save.max; this.g.hud(); play('found'); this.g.toast('Rested. Health is full.'); this.g.keep(); }]);
    if (this.landed) list.push([Math.abs(436 - p.x) * .8, LOW, 'GO OUT', () => { play('door'); this.g.go('planet'); }]);
    return list.filter((s) => s[0] < 24 && s[1] === p.y).sort((a, b) => a[0] - b[0])[0];
  }
  update(dt) {
    const p = this.p; this.t += dt; p.t += dt; const spot = p.climb || p.air ? null : this.spots(); this.prompt = spot ? spot[2] : null; if (spot && input.hit.act) { spot[3](); if (this.g.scene !== this) return; }
    if (this.talk && (Math.abs(this.talk.x - p.x) > 60 || this.talk.deck !== Math.round(p.y))) this.talk = null;
    if (p.climb) { p.vy = input.y * 105; p.y = Math.max(UP, Math.min(LOW, p.y + p.vy * dt)); p.x += (LADDER - p.x) * Math.min(1, dt * 14); p.phase += Math.abs(p.vy) * dt * .09; if ((p.y === UP && input.y <= 0) || (p.y === LOW && input.y >= 0)) p.climb = false; }
    else {
      const w = Math.abs(input.x) > .2 ? input.x * 150 : 0; p.vx += (w - p.vx) * Math.min(1, dt * 12); if (w) p.face = Math.sign(w); const deck = p.deck || p.y, [a, b] = ENDS[deck]; p.x = Math.max(a, Math.min(b, p.x + p.vx * dt)); p.phase += Math.abs(p.vx) * dt * .062;
      if (input.hit.jump && !p.air) { p.deck = p.y; p.air = true; p.vy = -200; play('jump'); } if (p.air) { p.vy += 900 * dt; p.y += p.vy * dt; if (p.y >= p.deck) { p.y = p.deck; p.deck = 0; p.air = false; } }
      if (!p.air && Math.abs(p.x - LADDER) < 20 && Math.abs(input.y) > .55 && Math.abs(input.y) > Math.abs(input.x) && ((p.y === UP && input.y > 0) || (p.y === LOW && input.y < 0))) p.climb = true;
    }
    this.cam.x += (p.x + p.face * 24 - this.cam.x) * Math.min(1, dt * 4); this.cam.y += (p.y - 46 - this.cam.y) * Math.min(1, dt * 5);
  }
  goal() { return this.landed && !save.been[save.world] ? 'Take the ladder down and go out through the airlock' : save.world === 1 && !save.ate.breakfast ? 'Go out and find the diner' : this.landed && save.world === 0 && !save.been[1] ? "Fly to World 2: sit in the pilot's seat" : 'Look around, or take the wheel'; }
  draw(g, W, H, zoom, dpr, mid) {
    const z = zoom * 1.12, p = this.p, half = W / 2 / z, cx = half > 515 ? 515 : Math.max(half - 20, Math.min(1050 - half, this.cam.x)), cy = this.cam.y;
    if (this.landed) { const l = WORLDS[save.world]; if (!this.look || this.lookZ !== z) { this.look = backdrop(l, z * dpr); this.lookZ = z; } this.look.behind(g, W, H, cx, cy, z, 505, this.t, WORLDS[1 - save.world]); const y = (508 - cy) * z + H * mid; g.fillStyle = l.look.rock; g.fillRect(0, y, W, H); g.fillStyle = l.look.turf; g.fillRect(0, y, W, 6 * z); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); ink(g, 2.4 * z); hatch(g, 0, y + 8 * z, W, 40 * z, 9 * z, .4); }
    else { g.fillStyle = '#101b2c'; g.fillRect(0, 0, W, H); stars(g, W, H, this.t * 9 + cx, cy, 0, z); }
    g.save(); g.translate(W / 2, H * mid); g.scale(z, z); g.translate(-cx, -cy);
    if (this.landed) for (const [a, b, c] of [[582, 648, 615], [268, 326, 296]]) { g.beginPath(); g.moveTo(a, 405); g.lineTo(c - 10, 486); g.moveTo(b, 405); g.lineTo(c + 10, 486); ink(g, 13); ink(g, 8, '#b9c3c8'); g.beginPath(); g.moveTo(c - 74, 488); g.quadraticCurveTo(c - 66, 503, c - 50, 503); g.lineTo(c + 50, 503); g.quadraticCurveTo(c + 66, 503, c + 74, 488); ink(g, 10); ink(g, 5, '#b9c3c8'); }
    else { const f = Math.sin(this.t * 30) * 4; for (const y of [207, 262, 320]) { g.beginPath(); g.moveTo(52, y - 14); g.quadraticCurveTo(20, y - 10, 4 - f, y); g.quadraticCurveTo(20, y + 10, 52, y + 14); g.fillStyle = '#ffd76f'; g.fill(); ink(g, 2, '#e07a3a'); } }
    g.drawImage(art.cutaway, 0, 0, 1030, 517); const glow = .16 + Math.sin(this.t * 3) * .08; g.fillStyle = `rgba(255,196,90,${glow})`; g.beginPath(); g.ellipse(273, 263, 52, 34, 0, 0, 7); g.fill();
    for (const c of CREW) { cutout(g, c.k, c.x, c.deck + 2 - (c.desk ? 24 : 0), c.tall, c.face || 1, this.t + c.x); if (c.desk) this.desk(g, c.x, c.deck); }
    const climbing = p.climb; let pose = climbing ? { legs: [-.5 + Math.sin(p.phase) * .4, 1, -.5 - Math.sin(p.phase) * .4, 1], arm: -2.2 + Math.sin(p.phase) * .5, far: -2.2 - Math.sin(p.phase) * .5, aim: null } : p.air ? { legs: [-.5, .8, .2, .4], arm: -.5, far: .4, aim: null } : Math.abs(p.vx) > 10 ? walk(p.phase) : stand(p.t);
    if (!climbing && !p.air && p.x > SEAT - 8 && Math.abs(p.vx) < 10) { pose = sitting(); } frankie(g, p.x, p.y + 2, p.face, pose); g.restore();
    if (this.talk) { const c = this.talk; balloon(g, c.name, c.says(), (c.x - cx) * z + W / 2, (c.deck - c.tall - (c.desk ? 24 : 0) - 4 - cy) * z + H * mid, W, 92); }
  }
  desk(g, x, y) { box(g, x - 27, y - 30, 54, 32, '#8c6a48', 2); hatch(g, x - 27, y - 30, 54, 32, 4); box(g, x - 22, y - 46, 26, 17, '#55706e', 3, 1.8); for (const i of [0, 1]) { g.beginPath(); g.arc(x - 15 + i * 12, y - 37, 3.6, 0, 7); g.fillStyle = '#ffdf8e'; g.fill(); ink(g, 1.2); } g.beginPath(); g.moveTo(x + 14, y - 30); g.lineTo(x + 14, y - 40); ink(g, 2.4); box(g, x + 10, y - 47, 8, 8, INK, 4, 0); }
}
