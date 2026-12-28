// The security robot, a tougher monster that turns up now and then (the user's design, 2026-12-28). Everything it does is shown first:
// it draws a red line along the floor, holds still, and then fires along it. Up close it pounds the ground. After either it has to cool down, which is when to hit back.
import { BUILT } from './land.js';

const LOCK = 1.15, HOLD = 0.6, FAR = 11, angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// how far a beam gets from here before a wall or a ledge stops it. `rise`: how much it climbs with each tile
export function reach(world, x, z, y, dir, far, rise = 0) { const s = Math.sin(dir), c = Math.cos(dir); for (let d = 0.2; d < far; d += 0.2) { const u = x + s * d, v = z + c * d, t = world.tile(u, v), h = world.floor(u, v); if (!t || t.kind === BUILT || h === null || h > y + rise * d) return d; } return far; }
export function guard(game, b, { dir, d, near, dt, roam, bite }) {
  const p = game.p, turn = (k) => (b.face += angle(dir - b.face) * Math.min(1, dt * k)); b.sight = null;
  if (near && !b.woke) { b.woke = true; b.angry = true; b.wait = 1.1; game.say('alert', b); }
  if (b.mood === 'lock') { // the line follows the explorer at first, and then stays where it is
    b.tell = Math.min(1, 1 - b.mt / LOCK); if (b.tell < HOLD) { turn(9); b.aim = b.face; } b.face = b.aim; game.go(b, 0, 0, dt); b.sight = { dir: b.aim, len: reach(game.world, b.x, b.z, b.y + 0.75, b.aim, FAR) };
    if (b.mt < 0) {
      const { len } = b.sight, s = Math.sin(b.aim), c = Math.cos(b.aim), x = p.x - b.x, z = p.z - b.z, on = x * s + z * c, off = Math.abs(x * c - z * s), up = p.y - b.y; b.sight = null; game.say('zap', { a: [b.x + s * 0.4, b.y + 1.2, b.z + c * 0.4], b: [b.x + s * len, b.y + 0.35, b.z + c * len], wide: 0.17, mine: false });
      if (on > 0 && on < len + 0.3 && off < 0.5 && up > -0.8 && up < 0.6) game.hurt(b.kind.hurt, b.x, b.z); b.mood = 'tired'; b.mt = 1.5; b.wait = 1.4 + Math.random() * 1.4;
    } return;
  }
  if (b.mood === 'pound') { b.tell = 1 - b.mt / 0.8; b.squash = -0.16 * b.tell; game.go(b, 0, 0, dt); if (b.mt < 0) { b.squash = 0.22; bite(1.45); game.say('pound', b); b.mood = 'tired'; b.mt = 1.3; } return; }
  if (b.mood === 'tired') { b.squash *= 0.9; game.go(b, 0, 0, dt); if (b.mt < 0) b.mood = 'roam'; return; }
  if (!near) { roam(0.9); return; }
  const v = d > 1.3 ? 1.5 : 0; game.go(b, Math.sin(dir) * v, Math.cos(dir) * v, dt); b.pace = v; b.wait = (b.wait ?? 1) - dt;
  if (d < 1.75) { b.mood = 'pound'; b.mt = 0.8; } else if (b.wait < 0 && d < FAR - 1 && reach(game.world, b.x, b.z, b.y + 0.75, dir, d) >= d - 0.3) { b.mood = 'lock'; b.mt = LOCK; game.say('lock', b); }
}
