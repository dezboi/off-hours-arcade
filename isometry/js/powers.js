// What gems and upgrades do to a weapon and to what it hits. `g` is the game, `w` a weapon as `fitted` hands it over, `b` a monster.
import { GEMS, FITTINGS } from './arms.js';

export const suits = (part, w) => !!FITTINGS[part] && (FITTINGS[part].fits === 'shoots') === !!w.shoots && !(FITTINGS[part].seek && ((w.seek && !w.beam) || w.lob)); // a weapon that already seeks, or throws in a curve, has no use for a scope
// a weapon with its gem and upgrade worked in. The one in items.js is never changed
export function fitted(w, fit) {
  const G = GEMS[fit?.gem], F = suits(fit?.part, w) ? FITTINGS[fit.part] : null; if (!G && !F) return w; const o = { ...w };
  if (G) { for (const k of ['triple', 'sip', 'bounce', 'grit', 'coins', 'sparks', 'pull']) if (G[k]) o[k] = G[k]; for (const k of ['cold', 'burn']) if (G[k]) o[k] = Math.max(o[k] || 0, G[k]); if (G.far) o.reach *= G.far; }
  if (F) { for (const k of ['hurt', 'time', 'shove']) if (F[k]) o[k] *= F[k]; for (const k of ['seek', 'wound', 'fan', 'stick', 'big']) if (F[k]) o[k] = F[k]; if (F.big && o.splash) o.splash *= 1.2; if (F.big && o.beam) o.beam *= 1.8; if (F.seek && o.beam) o.beam += 0.35; }
  return o;
}
// the ways a shot flies out, as turns from straight ahead, and how hard each bit hits. A fan's three share out a bit more than one shot's strength
export function volley(w, dice = Math.random) {
  const out = [], fan = w.fan || 1, bits = w.spray || 1, share = fan > 1 ? 0.7 : 1;
  for (let f = 0; f < fan; f++) for (let i = 0; i < bits; i++) out.push({ turn: (f - (fan - 1) / 2) * 0.3 + (bits > 1 ? (i / (bits - 1) - 0.5) * 2 * w.wide : w.wide ? (dice() - 0.5) * 2 * w.wide : 0), hurt: w.hurt * share }); return out;
}
// how hard a blow really is
export function might(g, b, w, n, dice = Math.random) { if (w.grit) n *= 1 + w.grit * (1 - g.s.hp / g.s.most); if (w.triple && dice() < w.triple) { n *= 3; g.say('triple', b); } return n; }
// Everything else a blow does, once its strength has come off. `hit(o, n, x, z)` lands a plain blow on another monster, one that sets off nothing more.
export function landed(g, b, w, n, hit, dice = Math.random) {
  const firm = b.kind.boss || b.kind.mid, near = (r) => g.beasts.filter((o) => o !== b && o.bad && !o.dead && o.mood !== 'rouse' && Math.abs(o.y - b.y) < 1.5 && Math.hypot(o.x - b.x, o.z - b.z) - o.r < r);
  if (w.wound) { b.wound = w.wound; b.sore = Math.max(b.sore || 0, w.hurt * 0.2); } if (w.stick && !firm && !b.stuck && !b.free) b.stuck = w.stick;
  if (w.float && !firm && !b.bubble && !b.free && b.hp > 0) { b.bubble = b.held = w.float; b.pop = w.pop * (w.charged ? 2 : 1); b.low = b.up; b.sight = null; b.tell = 0; g.say('bubbled', b); }
  if (!w.quiet) burst(g, b, w, n, hit, near);
  if (b.hp <= 0 && !b.dead) { if (w.sip) g.heal(w.sip); if (w.coins && dice() < w.coins) g.spill('coin', 1 + Math.floor(dice() * 2), b.x, b.z, b.y); }
}
function burst(g, b, w, n, hit, near) {
  if (w.pull) g.say('drawn', b); if (w.pull) for (const o of near(w.pull)) if (!o.kind.boss && !o.kind.mid) { const x = b.x - o.x, z = b.z - o.z, d = Math.hypot(x, z) || 1, v = Math.min(7, d * 5); o.kx = (x / d) * v; o.kz = (z / d) * v; o.mood = 'reel'; o.mt = 0.2; }
  if (w.sparks) { const list = near(w.sparks); g.say('sparks', b); for (const o of list) hit(o, n * 0.35, o.x - b.x, o.z - b.z); }
  if (w.bounce) { const o = near(w.bounce).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (o) { g.say('bounced', { b, o }); hit(o, n * 0.5, o.x - b.x, o.z - b.z); } }
}
// The wound, the glue and the ice, each moment. Says how much of its own time a monster gets: none while it is stuck or frozen. One that has just come unstuck can't be glued again for a second
export function ail(b, dt) { if (b.wound > 0) { const was = Math.ceil(b.wound * 2); b.wound = Math.max(0, b.wound - dt); if (Math.ceil(b.wound * 2) < was) { b.hp -= b.sore / 2; b.flash = 0.08; } if (!b.wound) b.sore = 0; } if (b.ice > 0) { b.ice = Math.max(0, b.ice - dt); return 0; }
  if (b.bubble > 0) { b.bubble = Math.max(0, b.bubble - dt); b.up = b.low + Math.sin(Math.min(1, (b.held - b.bubble) * 2.5, b.bubble * 5) * Math.PI / 2) * 1.1; if (!b.bubble) { b.up = b.low; b.free = 1; b.hp -= b.pop; b.flash = 0.16; b.burst = 1; } return 0; }
  if (b.stuck > 0) { b.stuck = Math.max(0, b.stuck - dt); if (!b.stuck) b.free = 1; return 0; } if (b.free) b.free = Math.max(0, b.free - dt); return 1; }
// a shot from a scoped weapon turns toward the nearest monster ahead of it, and keeps its speed
export function steer(g, q, dt) {
  if (!q.mine?.seek) return; const v = Math.hypot(q.vx, q.vz); if (!v) return; let best = null, far = 5;
  for (const b of g.beasts) { if (!b.bad || b.dead || b.mood === 'rouse' || b.mood === 'hide' || q.hit?.has(b)) continue; const x = b.x - q.x, z = b.z - q.z, d = Math.hypot(x, z); if (d < far && (x * q.vx + z * q.vz) / (d * v || 1) > 0.35) { far = d; best = b; } }
  if (!best) return; const now = Math.atan2(q.vx, q.vz), to = Math.atan2(best.x - q.x, best.z - q.z), gap = Math.atan2(Math.sin(to - now), Math.cos(to - now)), a = now + Math.max(-6 * dt, Math.min(6 * dt, gap)); q.vx = Math.sin(a) * v; q.vz = Math.cos(a) * v; q.vy += ((best.y + best.up + 0.4 - q.y) / Math.max(0.15, far / v) - q.vy) * Math.min(1, dt * 8);
}
// A shot springs on to the nearest monster it hasn't hit yet, a little weaker each time. Says whether there was one
export function hop(g, q, b) {
  if (!q.mine.hop || (q.hops || 0) >= q.mine.hop) return false; (q.hit ??= new Set()).add(b); let next = null, r = 5;
  for (const o of g.beasts) { if (!o.bad || o.dead || o.mood === 'rouse' || o.mood === 'hide' || q.hit.has(o) || Math.abs(o.y - b.y) > 1.6) continue; const d = Math.hypot(o.x - q.x, o.z - q.z); if (d < r) { r = d; next = o; } }
  if (!next) return false; const v = q.mine.fast, d = Math.max(0.3, r); q.hops = (q.hops || 0) + 1; q.age = 0; q.mine.hurt *= 0.85; q.vx = ((next.x - q.x) / d) * v; q.vz = ((next.z - q.z) / d) * v; q.vy = ((next.y + next.up + 0.4 - q.y) / d) * v; g.say('sprang', q); return true;
}
// What a shot leaves on the ground where it ends, never more than three at a time
export function leave(g, q, y) { const o = q.mine.pool, k = q.mine.charged ? 2 : 1; g.pools.push({ ...o, n: g.id++, x: q.x, z: q.z, y, r: o.r * (k > 1 ? 1.3 : 1), hurt: o.hurt * k, t: 0, beat: 0 }); if (g.pools.length > 3) g.pools.shift(); g.say('pooled', g.pools.at(-1)); }
// Each moment of those: twice a second they hurt whatever stands in them, and a whirl draws monsters to its middle
export function pooling(g, dt) {
  for (const o of [...g.pools]) {
    o.t += dt; o.beat += dt; const now = o.beat >= 0.5; if (now) o.beat -= 0.5;
    for (const b of [...g.beasts]) {
      if (!b.bad || b.dead || b.mood === 'rouse' || Math.abs(b.y - o.y) > 1.3) continue; const x = o.x - b.x, z = o.z - b.z, d = Math.hypot(x, z); if (d - b.r > o.r) continue;
      if (o.pull && !b.kind.boss && !b.kind.mid && d > b.r) { const v = Math.min(5, d * 6); b.kx = (x / d) * v; b.kz = (z / d) * v; b.mood = 'reel'; b.mt = Math.max(b.mt, 0.12); }
      if (now) { b.hp -= o.hurt; b.flash = 0.1; b.angry = true; if (o.look === 'fire' && !b.kind.fire) b.burn = Math.max(b.burn || 0, 1); if (b.hp <= 0) g.slay(b); }
    }
  }
  g.pools = g.pools.filter((o) => o.t < o.time);
}
