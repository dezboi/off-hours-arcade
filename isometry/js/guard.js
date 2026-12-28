// The tougher monsters that turn up now and then (the user's design, 2026-12-28). Everything they do is shown first, and after it they are slow for a moment, which is when to hit back.
// The five in the wild worlds are further down. The first was the moon-base's security robot: it draws a red line along the floor, holds still, and then fires along it. Up close it pounds the ground. After either it has to cool down, which is when to hit back.
import { BUILT } from './land.js';

const LOCK = 1.15, HOLD = 0.6, FAR = 11, angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// how far a beam gets from here before a wall or a ledge stops it. `rise`: how much it climbs with each tile
export function reach(world, x, z, y, dir, far, rise = 0) { const s = Math.sin(dir), c = Math.cos(dir); for (let d = 0.2; d < far; d += 0.2) { const u = x + s * d, v = z + c * d, t = world.tile(u, v), h = world.floor(u, v); if (!t || t.kind === BUILT || h === null || h > y + rise * d) return d; } return far; }
export function guard(game, b, { dir, d, near, dt, roam, bite }) {
  const p = game.p, turn = (k) => (b.face += angle(dir - b.face) * Math.min(1, dt * k)); b.sight = null;
  if (near && !b.woke) { b.woke = true; b.angry = true; b.wait = 1.1; game.say('alert', b); }
  if (WILD[b.name]) { WILD[b.name](game, b, { dir, d, near, dt, roam, bite, turn }); return; }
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

// ---- the wild worlds
const still = (game, b, dt) => game.go(b, 0, 0, dt), rnd = (a, b) => a + Math.random() * (b - a);
const tired = (game, b, dt) => { if (b.mood !== 'tired') return false; b.squash *= 0.9; still(game, b, dt); if (b.mt < 0) b.mood = 'roam'; return true; };
const walk = (game, b, dir, v, dt) => { game.go(b, Math.sin(dir) * v, Math.cos(dir) * v, dt); b.pace = v; };
// pound the ground: `r` is how far it reaches
const pound = (game, b, dt, bite, time, r, rest, then) => { if (b.mood !== 'pound') return false; b.tell = 1 - b.mt / time; b.squash = -0.16 * b.tell; still(game, b, dt); if (b.mt < 0) { b.squash = 0.22; bite(r); game.say('pound', b); then?.(); b.mood = 'tired'; b.mt = rest; } return true; };
const open = (game, b, dir, d) => reach(game.world, b.x, b.z, b.y + 0.75, dir, d) >= d - 0.3;
// a shot that flies level: `up` is how high it starts, and `life` is how long it lasts
const dart = (game, b, dir, fast, up, life, look) => game.shots.push({ n: game.id++, x: b.x + Math.sin(dir) * 0.6, z: b.z + Math.cos(dir) * 0.6, y: b.y + up, vx: Math.sin(dir) * fast, vz: Math.cos(dir) * fast, vy: 0, flat: true, hurt: 0.75, look, age: 3 - life });

const WILD = {
  // Paws the ground, then a long charge in a straight line. Running into something leaves it dazed.
  greatboar(game, b, { dir, d, near, dt, roam, bite, turn }) {
    if (tired(game, b, dt)) return;
    if (b.mood === 'paw') { b.tell = 1 - b.mt / 0.95; if (b.tell < 0.75) turn(8); still(game, b, dt); b.sight = { dir: b.face, len: reach(game.world, b.x, b.z, b.y + 0.75, b.face, 9) }; if (b.mt < 0) { b.sight = null; b.mood = 'charge'; b.mt = 1.35; b.dir = b.face; game.say('charge', b); } return; }
    if (b.mood === 'charge') { b.pace = 8.6; const ok = game.go(b, Math.sin(b.dir) * 8.6, Math.cos(b.dir) * 8.6, dt); if (bite(0.4)) b.mt = Math.min(b.mt, 0.12); if (!ok) { game.say('bonk', b); b.mood = 'tired'; b.dazed = b.mt = 2.4; b.squash = 0.25; } else if (b.mt < 0) { b.mood = 'tired'; b.mt = 1.3; } return; }
    if (!near) { roam(0.9); return; }
    b.wait = (b.wait ?? 1) - dt; walk(game, b, dir, d > 1.2 ? 1.8 : 0, dt); if (b.wait < 0 && d < 8.5) { b.mood = 'paw'; b.mt = 0.95; b.wait = rnd(0.7, 1.4); game.say('snort', b); }
  },
  // Slow and huge. Lobs three boulders of ice side by side, and pounds a wide circle that chills.
  frostgiant(game, b, { dir, d, near, dt, roam, bite, turn }) {
    if (tired(game, b, dt) || pound(game, b, dt, bite, 1, 1.75, 1.5)) return;
    if (b.mood === 'lob') { b.tell = 1 - b.mt / 0.85; turn(8); still(game, b, dt); if (b.mt < 0) { b.face = dir; for (const s of [-1.7, 0, 1.7]) game.throwAt(b, d, s, 1); b.mood = 'tired'; b.mt = 1; } return; }
    if (!near) { roam(0.7); return; }
    b.wait = (b.wait ?? 1) - dt; walk(game, b, dir, d > 1.4 ? 1.35 : 0, dt); if (d < 2) { b.mood = 'pound'; b.mt = 1; } else if (b.wait < 0 && d > 2.6) { b.mood = 'lob'; b.mt = 0.85; b.wait = rnd(2, 3.2); }
  },
  // Under the sand it can't be hit, and only the ripples show where it is. It bursts out where the explorer stands, snaps for a while, and goes back down.
  sandworm(game, b, { dir, d, near, dt, roam, bite, turn }) {
    b.rest = Math.max(0, (b.rest || 0) - dt);
    if (b.mood === 'dive') { b.up = -1.5 * (1 - b.mt / 0.5); still(game, b, dt); if (b.mt < 0) { b.mood = 'rouse'; b.rest = 1.4; } return; }
    if (b.mood === 'snap') {
      b.out -= dt; still(game, b, dt); turn(b.lunge > 0 ? 2 : 6); b.up += (0 - b.up) * Math.min(1, dt * 16);
      if (b.lunge > 0) { b.lunge -= dt; b.tell = 1 - b.lunge / 0.5; if (b.lunge <= 0) { b.lunge = 0; b.gulp = 0.25; bite(1.05); game.say('gulp', b); b.wait = 0.75; } } else { b.gulp = Math.max(0, (b.gulp || 0) - dt); b.wait -= dt; if (b.out < 0) { b.mood = 'dive'; b.mt = 0.5; game.say('dive', b); } else if (b.wait < 0 && d < 2.4) b.lunge = 0.5; } return;
    }
    if (b.mood !== 'rouse') { b.mood = 'rouse'; b.up = -1.5; b.mt = 0; b.erupt = 0; } b.up = -1.5; if ((b.stir = (b.stir || 0) - dt) < 0) { b.stir = b.erupt ? 0.09 : 0.22; game.say('ripple', b); }
    if (b.erupt > 0) { b.erupt -= dt; b.tell = 1 - b.erupt / 0.8; still(game, b, dt); if (b.erupt <= 0) { b.mood = 'snap'; b.out = 3.4; b.wait = 0.8; b.lunge = b.tell = 0; b.face = dir; bite(0.75); game.say('erupt', b); } return; }
    if (!near) { roam(1.2); return; }
    if (d > 0.5) walk(game, b, dir, 3.3, dt); else still(game, b, dt); if (d < 0.8 && !b.rest) b.erupt = 0.8;
  },
  // Breathes a long flame that it holds for a moment, and spits lava from further off.
  firedrake(game, b, { dir, d, near, dt, roam, bite, turn }) {
    if (tired(game, b, dt)) return;
    if (b.mood === 'inhale') { b.tell = 1 - b.mt / 0.95; if (b.tell < 0.7) turn(7); still(game, b, dt); b.sight = { dir: b.face, len: reach(game.world, b.x, b.z, b.y + 0.75, b.face, 4.2) }; if (b.mt < 0) { b.sight = null; b.mood = 'breath'; b.mt = 1.15; b.aim = b.face; game.say('flames', b); } return; }
    if (b.mood === 'breath') {
      const k = Math.min(1, (1.15 - b.mt) / 0.3), far = reach(game.world, b.x, b.z, b.y + 0.75, b.aim, 4.2) * k; b.face = b.aim; still(game, b, dt); b.far = far; if (d < far + 0.3 && Math.abs(angle(dir - b.aim)) < 0.34 + 0.25 / Math.max(0.6, d) && Math.abs(game.p.y - b.y) < 1.1) game.hurt(1, b.x, b.z, true);
      if ((b.puff = (b.puff || 0) - dt) < 0) { b.puff = 0.045; const r = rnd(0.9, Math.max(1, far)), a = b.aim + rnd(-0.3, 0.3); game.say('flame', { x: b.x + Math.sin(a) * r, y: b.y + 0.55, z: b.z + Math.cos(a) * r, r }); } if (b.mt < 0) { b.mood = 'tired'; b.mt = 1.5; b.wait = rnd(1, 2); } return;
    }
    if (b.mood === 'lob') { b.tell = 1 - b.mt / 0.6; turn(8); still(game, b, dt); if (b.mt < 0) { game.throwAt(b, d, 0, 1); b.mood = 'tired'; b.mt = 0.6; } return; }
    if (!near) { roam(1); return; }
    b.wait = (b.wait ?? 1) - dt; walk(game, b, dir, d > 1.9 ? 1.9 : 0, dt); if (b.wait < 0 && d < 3.8) { b.mood = 'inhale'; b.mt = 0.95; } else if (b.wait < 0 && d < 10 && open(game, b, dir, d)) { b.mood = 'lob'; b.mt = 0.6; b.wait = rnd(1.4, 2.4); }
  },
  // Its pound sends a ring of crystals along the ground, low enough to jump over. From further off it throws three at once.
  crystalgolem(game, b, { dir, d, near, dt, roam, bite, turn }) {
    if (tired(game, b, dt) || pound(game, b, dt, bite, 0.95, 1.3, 1.5, () => { for (let i = 0; i < 10; i++) dart(game, b, dir + (i * Math.PI) / 5, 5.4, 0.3, 0.95, 'crystalshard'); })) return;
    if (b.mood === 'lob') { b.tell = 1 - b.mt / 0.8; turn(8); still(game, b, dt); if (b.mt < 0) { for (const s of [-0.24, 0, 0.24]) dart(game, b, dir + s, 7.5, 0.6, 1.4, 'crystalshard'); game.say('volley', b); b.mood = 'tired'; b.mt = 0.9; } return; }
    if (!near) { roam(0.8); return; }
    b.wait = (b.wait ?? 1) - dt; walk(game, b, dir, d > 1.4 ? 1.5 : 0, dt); if (d < 2.2) { b.mood = 'pound'; b.mt = 0.95; } else if (b.wait < 0 && d < 9 && open(game, b, dir, d)) { b.mood = 'lob'; b.mt = 0.8; b.wait = rnd(1.8, 3); }
  },
};
