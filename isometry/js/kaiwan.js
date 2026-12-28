// The last fight: Kaiwan, on the prison planet of Saturn. How he wakes, moves and strikes. Nothing here draws; the shapes are in endshapes.js and endstage.js.
// Every blow is shown beforehand (`tell`), and he rests after the heavy ones, which is when to hit back. He gets quicker as his strength runs down.
export const ARENA = { x: 32.5, z: 16.5, r: 13 }, KAIWAN = '32,16'; // where he is held, and the name his defeat is saved under
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), REACH = 1.05; // REACH: how wide a falling shard hits
export const awake = (g) => !!g.boss && !g.boss.dead && g.boss.mood !== 'bound';

const wave = (g, b, speed = 6.2) => g.waves.push({ x: b.x, z: b.z, y: b.y, r: 1.2, speed, hit: false });
function lull(b, t) { b.mood = 'stalk'; b.wait = t; }
function rest(b, t) { b.mood = 'tired'; b.mt = t; }

// what goes on in the arena each moment, besides Kaiwan himself
export function arena(g, dt) {
  const p = g.p, out = Math.hypot(p.x - ARENA.x, p.z - ARENA.z);
  if (!g.boss && !g.done.has(KAIWAN)) { const b = g.add('kaiwan', ARENA.x, ARENA.z, true); if (b) { Object.assign(b, { mood: 'bound', face: 0, phase: 0, was: '' }); g.boss = b; } }
  for (let i = g.waves.length - 1; i >= 0; i--) { // rings that run out along the ground: jump over them
    const w = g.waves[i], d = Math.hypot(p.x - w.x, p.z - w.z); w.r += w.speed * dt; if (!w.hit && Math.abs(d - w.r) < 0.32 && p.y < w.y + 0.35) w.hit = g.hurt(1, w.x, w.z); if (w.r > 15) g.waves.splice(i, 1);
  }
  for (let i = g.marks.length - 1; i >= 0; i--) { const m = g.marks[i]; if ((m.t += dt) < m.fuse) continue; g.marks.splice(i, 1); g.say('shard', m); if (Math.hypot(p.x - m.x, p.z - m.z) < REACH && p.y < m.y + 1) g.hurt(1.5, m.x, m.z); }
  // whoever runs from the arena finds him back in his place, as strong as before
  if (awake(g) && out > ARENA.r + 3) { if ((g.fled = (g.fled || 0) + dt) > 4) calm(g); } else g.fled = 0;
}
export function calm(g) { const b = g.boss; if (!b || b.dead) return; Object.assign(b, { x: ARENA.x, z: ARENA.z, hp: b.kind.hp, mood: 'bound', angry: false, phase: 0, was: '', face: 0, squash: 0, tell: 0, burn: 0, cold: 0, kx: 0, kz: 0 }); g.waves = []; g.marks = []; g.fled = 0; }

// x, z, d: which way and how far the player is
export function duel(g, b, x, z, d, dt) {
  const p = g.p, dir = Math.atan2(x, z), full = b.kind.hp, phase = b.hp > full * 0.66 ? 0 : b.hp > full * 0.33 ? 1 : 2, haste = 1 - phase * 0.14;
  const face = (k) => { b.face += angle(dir - b.face) * Math.min(1, dt * k); }, bite = (r, n) => d < r + b.r && p.y < b.y + 1.2 && g.hurt(n, b.x, b.z);
  const go = (v, a) => { const ok = g.go(b, Math.sin(a) * v, Math.cos(a) * v, dt), u = b.x - ARENA.x, w = b.z - ARENA.z, far = Math.hypot(u, w), most = ARENA.r - 1.7; if (far > most) { b.x = ARENA.x + (u / far) * most; b.z = ARENA.z + (w / far) * most; return false; } return ok; };
  b.pace = 0; b.tell = 0; if (g.down) return;
  switch (b.mood) {
    case 'bound': if (b.angry || Math.hypot(p.x - ARENA.x, p.z - ARENA.z) < 9.5) { b.angry = true; b.mood = 'rouse'; b.mt = 1.9; g.say('rouse', b); } return;
    case 'rouse': b.tell = Math.max(0, b.mt / 1.9); face(3); if (b.mt < 0) lull(b, 0.5); return;
    case 'roar': b.tell = 1 - b.mt / 1.3; if (b.mt < 0) { wave(g, b, 5.4); g.say('slam', b); lull(b, 0.9); } return;
    case 'tired': b.squash *= Math.exp(-dt * 5); if (b.mt < 0) lull(b, rnd(0.5, 0.9) * haste); return;
    case 'slam': // both fists on the ground: stand clear, then jump the ring
      b.tell = 1 - b.mt / (0.95 * haste); b.squash = -0.14 * b.tell; if (b.tell < 0.6) face(5);
      if (b.mt < 0) { b.squash = 0.2; bite(1.5, 2); wave(g, b); if (phase) b.again = 0.6; g.say('slam', b); rest(b, 1.7 * haste); } return;
    case 'aim': // shards of his ring, thrown in a fan
      b.tell = 1 - b.mt / (0.75 * haste); face(7);
      if (b.mt < 0) { const n = 3 + phase * 2; for (let i = 0; i < n; i++) { const a = b.face + (i - (n - 1) / 2) * 0.3; g.shots.push({ n: g.id++, x: b.x + Math.sin(a) * 1.2, z: b.z + Math.cos(a) * 1.2, y: b.y + 0.75, vx: Math.sin(a) * 7.4, vz: Math.cos(a) * 7.4, vy: 0, flat: true, hurt: 1.5, look: 'ringshot', age: 0 }); } g.say('volley', b); rest(b, 0.9 * haste); } return;
    case 'paw': b.tell = 1 - b.mt / (0.85 * haste); if (b.tell < 0.75) face(8); if (b.mt < 0) { b.mood = 'charge'; b.mt = 1.15; b.dir = b.face; g.say('charge', b); } return;
    case 'charge': { b.pace = 9; const ok = go(9.6, b.dir); if (bite(0.35, 2)) b.mt = 0; if (!ok || b.mt < 0) { if (!ok) g.say('slam', b); rest(b, 1.6 * haste); } return; }
    case 'call': // shards from the sky; the ground shows where
      b.tell = 1 - b.mt / 0.8; if (b.mt < 0) { const n = 5 + phase * 3; for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = i ? rnd(1.6, 5.5) : 0, u = p.x + Math.sin(a) * r, v = p.z + Math.cos(a) * r; if (Math.hypot(u - ARENA.x, v - ARENA.z) < ARENA.r - 0.3) g.marks.push({ n: g.id++, x: u, z: v, y: b.y, t: 0, fuse: 1.15 + i * 0.13 }); } g.say('call', b); rest(b, 1.1 * haste); } return;
  }
  if (phase > b.phase) { b.phase = phase; b.mood = 'roar'; b.mt = 1.3; g.say('roar', b); return; }
  face(4); const v = d > 2.1 ? 1.9 + phase * 0.35 : 0; if (v) { go(v, dir); b.pace = v; } if ((b.wait -= dt) > 0) return;
  const all = (d < 3.4 ? ['slam', 'slam', 'aim'] : ['aim', 'paw', 'paw']).concat(phase ? ['call'] : []).filter((q) => q !== b.was), next = all[Math.floor(Math.random() * all.length)] || 'slam'; b.was = next; b.mood = next; b.mt = { slam: 0.95 * haste, aim: 0.75 * haste, paw: 0.85 * haste, call: 0.8 }[next];
}
// the second ring of a slam, once he has lost some strength
export function echo(g, b, dt) { if (b.again && (b.again -= dt) <= 0) { b.again = 0; wave(g, b, 6.8); g.say('slam', b); } }
