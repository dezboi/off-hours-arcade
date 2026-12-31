// Out on the ground: walking, jumping, mining and fighting. Scrolls sideways and up and down. Moves are worked out on a flat plane; everything seen is a 3D model.
import { CELL, WORLDS, GOODS, ARTIFACTS } from './levels.js';
import { text, box, HEAD } from './art.js';
import { THREE, Bits, build, scrap, GLOW } from './kit.js';
import { stage, lights } from './stage.js';
import { world } from './terrain.js';
import { shipModel, AXIS } from './shipmodel.js';
import { mineral, crate, nugget, relic, dinerOutside, pile, rubble, lever, plate, vent } from './props.js';
import { dress, sunburst, STYLE, X, Y } from './scenery.js';
import { Person, pistol, pickaxe, raydrill, lantern, stand, walk, leap } from './people.js';
import { input } from './input.js';
import { play } from './audio.js';
export const GRAVITY = 900, JUMP = 432, HALF = 11, HIGH = 80;
const sets = new Map(), INK = '#1d1a20', RIGHT = 1.2;
export const save = { world: 0, cash: 0, goods: {}, hp: 5, max: 5, has: {}, buff: {}, open: {}, taken: {}, beaten: {}, been: {}, kits: 0 };
export const buffed = (k) => (save.buff[k] || 0) > 0;
// Who you meet: how big, how tough, and how they fight.
export const FOES = { korg: { model: 'brute', scale: 1.28, half: 24, high: 104, hp: 7, act: 'smash', drop: 'aether', gems: 2 } };

// Doors and loose boulders are solid until they are opened. The rock itself is always modelled with them open.
const fill = (l, g, v) => { for (let x = g.x0 ?? g.x; x <= (g.x1 ?? g.x); x++) for (let y = g.y0; y <= g.y1; y++) l.put(x, y, v); };
export const key = (l, g) => `${l.id}-${g.id}`;
// The set: ground, ranges, ship and diner are built once per world and kept. People and loose things are built on each visit.
export function setting(id) {
  let s = sets.get(id); if (s) return s; const l = WORLDS[id]; for (const g of [...(l.gates || []), ...(l.rubble || [])]) fill(l, g, 0); s = { scene: new THREE.Scene(), land: world(l), x: l.ship * CELL, y: l.top[l.ship] * CELL }; const S = s.scene; S.add(s.land, dress(l)); S.background = s.land.sky; S.fog = new THREE.Fog(l.look.sky[2], 2200, 17500); s.light = lights(S, l.look.light);
  if (l.ship) { s.ship = shipModel(stage.hull, { gear: true }); s.ship.position.set(s.x, -s.y + AXIS, -200); S.add(s.ship); } if (l.diner) { s.diner = dinerOutside(l); s.diner.position.set(l.diner * CELL, -l.top[l.diner] * CELL, -178); S.add(s.diner); }
  s.lamp = new THREE.PointLight('#ffd9a0', 0, 620, .55); s.glow = new THREE.PointLight('#ffd9a0', 0, 700, .5); S.add(s.lamp, s.glow); sets.set(id, s); return s;
}
// Moves a body through the grid. Small steps are climbed without a jump. want: -1 to take a stair up, 1 to take one down.
export function move(l, b, dt, down, want = 0) {
  const hit = (x, y) => { for (let cy = Math.floor((y - b.high + 1) / CELL); cy <= Math.floor((y - 1) / CELL); cy++) for (let cx = Math.floor((x - b.half) / CELL); cx <= Math.floor((x + b.half) / CELL); cx++) if (l.at(cx, cy) === 1) return true; return false; };
  const nx = b.x + b.vx * dt, on = b.floor ? l.at(Math.floor(b.x / CELL), Math.round(b.y / CELL)) : 0; b.wall = false;
  if (!hit(nx, b.y)) b.x = nx; else if (b.floor && !hit(nx, b.y - CELL)) { b.x = nx; b.y -= CELL; b.step = (b.step || 0) + CELL; } else { b.wall = true; b.vx = 0; }
  if (b.floor && b.vx) { const c = Math.floor(b.x / CELL), r = Math.round(b.y / CELL), up = l.at(c, r - 1) === 3, low = l.at(c, r + 1) === 3; if (up && want < 1 && (on === 3 || want < 0 || !l.at(c, r)) && !hit(b.x, b.y - CELL)) { b.y -= CELL; b.step = (b.step || 0) + CELL; } else if (low && want > 0 && l.at(c, r) !== 1) { b.y += CELL; b.step = (b.step || 0) - CELL; } }
  const was = b.floor; b.vy = Math.min(640, b.vy + GRAVITY * dt * (b.lift ?? 1)); let ny = b.y + b.vy * dt; b.floor = false; b.thin = false;
  if (b.vy < 0) { if (hit(b.x, ny)) { b.vy = 0; ny = b.y; } } else {
    const r0 = Math.floor((b.y - .01) / CELL) + 1, r1 = Math.floor(ny / CELL);
    out: for (let r = r0; r <= r1; r++) for (let cx = Math.floor((b.x - b.half) / CELL); cx <= Math.floor((b.x + b.half) / CELL); cx++) { const c = l.at(cx, r); if (c === 1 || (c > 1 && !down)) { ny = r * CELL; b.vy = 0; b.floor = true; b.thin = c > 1; break out; } }
    if (!b.floor && was && b.vy < 60 && !down) for (let cx = Math.floor((b.x - b.half) / CELL); cx <= Math.floor((b.x + b.half) / CELL); cx++) if (l.at(cx, Math.round(b.y / CELL) + 1) && !hit(b.x, b.y + CELL)) { ny = Math.round(b.y / CELL) * CELL + CELL; b.floor = true; b.vy = 0; b.step = (b.step || 0) - CELL; b.thin = l.at(cx, Math.round(b.y / CELL) + 1) > 1; break; }
  }
  b.y = ny; b.step = (b.step || 0) * Math.exp(-dt * 16);
}

// How the ground breathes: seconds on, seconds off, and what comes out.
const VENT = { spore: { beat: [2.4, 2.8], hurt: 1, stop: 'visor', colors: ['#e2cf55', '#c9d86a', '#f1e39a'] } };
export class Planet {
  constructor(game, from = 'ship') {
    this.g = game; this.id = save.world; const l = this.l = WORLDS[this.id], I = l.id; save.been[I] = true; setting(this.id);
    this.shipX = l.ship * CELL; this.shipY = l.top[l.ship] * CELL; this.dinerX = l.diner * CELL; this.dinerY = l.diner ? l.top[l.diner] * CELL : 0;
    const spot = Array.isArray(from) ? from : from === 'diner' ? [l.diner, l.top[l.diner]] : l.ship ? [l.ship + 2.5, l.top[l.ship]] : l.start; this.p = { x: spot[0] * CELL, y: spot[1] * CELL, vx: 0, vy: 0, half: HALF, high: HIGH, floor: true, face: 1, t: 0, phase: 0, cool: 0, safe: 0, aim: 0, shot: 0, jumps: 0, coyote: 0, wish: 0, down: 0, dash: 0, calm: 0, heal: 0 };
    const at = (cx, cy) => ({ x: (cx + .5) * CELL, y: l.floor(cx, cy) });
    this.ore = l.ore.map(([cx, cy, kind], i) => ({ id: `${I}o${i}`, ...at(cx, cy), kind, left: GOODS[kind].plant ? 1 : 3, work: 0, seed: i })).filter((o) => !save.taken[o.id]);
    this.crates = l.crates.map(([cx, cy], i) => ({ id: `${I}c${i}`, ...at(cx, cy) })).filter((o) => !save.taken[o.id]);
    this.finds = l.relics.map(([cx, cy, kind]) => ({ ...at(cx, cy), kind })).filter((o) => !save.has[o.kind]);
    this.gates = l.gates.map((g) => ({ ...g, id: g.id, open: !!save.open[key(l, g)], lift: save.open[key(l, g)] ? 1 : 0, x: g.x, pulled: 0 })); for (const g of this.gates) fill(l, g, g.open ? 0 : 1);
    this.switches = []; for (const g of this.gates) for (const cx of g.levers || []) this.switches.push({ ...at(cx, g.y1 - 1), gate: g, on: g.open, arm: g.open ? 1 : 0 });
    this.rubble = l.rubble.map((g) => ({ ...g, x: (g.x0 + g.x1 + 1) / 2 * CELL, y: (g.y1 + 1) * CELL, half: (g.x1 - g.x0 + 1) / 2 * CELL, work: 0 })); for (const g of this.rubble) fill(l, g, save.taken[key(l, g)] ? 0 : 1); this.rubble = this.rubble.filter((g) => !save.taken[key(l, g)]);
    this.vents = l.vents.map(([kind, cx, cy, tall = 5], i) => ({ kind, x: (cx + .5) * CELL, y: cy * CELL, tall: tall * CELL, t: i * 1.7, on: false }));
    this.foes = l.foes.map(([kind, cx, cy, hp], i) => { const F = FOES[kind], y = F.act === 'fly' ? cy * CELL : l.floor(cx, cy); return { ...F, id: `${I}f${i}`, kind, x: (cx + .5) * CELL, y, hx: (cx + .5) * CELL, hy: y, vx: 0, vy: 0, hp: hp || F.hp, face: -1, t: i * 1.3, wait: 1, hurt: 0, wind: 0 }; }).filter((f) => !save.beaten[f.id]);
    this.shots = []; this.bits = []; this.loot = []; this.cam = { x: this.p.x, y: this.p.y - 50 }; this.t = 0; this.prompt = null; this.dark = this.under(this.p.x, this.p.y - 40) ? 1 : 0; this.stage();
  }
  under(x, y) { const c = Math.floor(x / CELL), r = Math.floor(y / CELL), l = this.l; return !!l.inside || (c >= 0 && c < l.w && !!l.back[r * l.w + c]); }
  near() {
    const p = this.p, l = this.l, close = (o, r = 34) => Math.abs(o.x - p.x) < r && Math.abs(o.y - p.y) < 40; if (!p.floor) return null; let o;
    if (o = this.finds.find((f) => close(f))) return ['TAKE', () => this.take(o)];
    if (o = this.crates.find((f) => close(f))) return ['OPEN', () => this.open(o)];
    if (o = this.switches.find((f) => !f.on && close(f))) return ['PULL', () => { o.on = true; play('lever'); if (this.switches.every((q) => q.gate !== o.gate || q.on)) this.unlock(o.gate); else this.g.toast('Something heavy shifts. There is another lever.'); }];
    if (o = this.ore.find((f) => close(f))) return GOODS[o.kind].plant ? ['HARVEST', () => { this.ore.splice(this.ore.indexOf(o), 1); save.taken[o.id] = true; this.burst(o.x, o.y - 24, GOODS[o.kind].color, 14); this.drop(o.kind, o.x, o.y - 26, 2); }] : ['HOLD: MINE', null, o];
    if (o = this.rubble.find((f) => Math.abs(f.x - p.x) < f.half + 36 && Math.abs(f.y - p.y) < 30)) return ['HOLD: SMASH', null, o];
    if (l.warp) for (const [a, b] of [[l.warp.a, l.warp.b], [l.warp.b, l.warp.a]]) if (Math.abs((a[0] + .5) * CELL - p.x) < 44 && Math.abs(a[1] * CELL - p.y) < 30) return ['ENTER', () => { if (!save.open[`${l.id}-${l.warp.gate}`]) { play('hit'); this.g.toast('The sunburst door is sealed. It must open from the other side.'); return; } play('door'); this.g.go('planet', { from: [b[0] + .5, b[1]] }); }];
    if (l.ship && Math.abs(p.x - this.shipX) < 70 && Math.abs(p.y - this.shipY) < 30) return ['BOARD', () => { play('door'); this.g.go('ship', { at: 'airlock' }); }];
    if (this.dinerX && Math.abs(p.x - this.dinerX) < 55 && Math.abs(p.y - this.dinerY) < 30) return ['ENTER', () => { play('door'); this.g.go('diner'); }];
    return null;
  }
  unlock(g) { g.open = true; save.open[key(this.l, g)] = true; fill(this.l, g, 0); play('gate'); this.g.shake(6); this.g.toast('The door grinds open.'); this.g.keep(); }
  take(o) { this.finds.splice(this.finds.indexOf(o), 1); save.has[o.kind] = true; play('found'); this.burst(o.x, o.y - 40, '#b9b4ff', 26); this.g.card(ARTIFACTS[o.kind].name, ARTIFACTS[o.kind].does); this.g.keep(); }
  open(o) { this.crates.splice(this.crates.indexOf(o), 1); save.taken[o.id] = true; play('hit'); this.burst(o.x, o.y - 14, '#a4aba0', 12); this.drop('supplies', o.x, o.y - 24, 2); }
  drop(kind, x, y, n = 1) { for (let i = 0; i < n; i++) this.loot.push({ kind, x, y, vx: (Math.random() - .5) * 130, vy: -170 - Math.random() * 90, half: 6, high: 12, t: 0 }); }
  burst(x, y, color, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 40 + Math.random() * 130; this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: .5 + Math.random() * .4, color, r: 1.5 + Math.random() * 3 }); } }
  hurt(n, from) {
    const p = this.p; if (p.safe > 0 || this.over) return; save.hp -= n; p.safe = 1.3; p.calm = 0; if (!buffed('pie')) { p.vx = Math.sign(p.x - from || 1) * 190; p.vy = -170; p.floor = false; } play('hurt'); this.g.shake(7); this.g.hud();
    if (save.hp <= 0 && save.kits > 0) { save.kits--; save.hp = save.max; p.safe = 2.5; play('found'); this.g.toast('An expedition kit patched Frankie up.'); this.g.hud(); } else if (save.hp <= 0) { save.hp = 0; this.over = true; play('down'); this.g.toast('Out of health. The crew brings Frankie back aboard.'); this.g.go('ship', { at: 'bunk', slow: true, then: () => { save.hp = Math.max(3, save.max - 2); this.g.hud(); } }); }
  }
  hitFoe(f, n, dir) {
    f.hp -= n; f.hurt = .14; f.wait = Math.max(f.wait, .3); play('hit'); this.burst(f.x, f.y - f.high * .6, '#ffe6a0', 6); if (f.face !== undefined && f.act !== 'smash' && f.act !== 'turret') f.x += dir * 5;
    if (f.hp <= 0) { this.foes.splice(this.foes.indexOf(f), 1); save.beaten[f.id] = true; play('boom'); this.burst(f.x, f.y - f.high / 2, INK, 16); this.burst(f.x, f.y - f.high / 2, '#ffcf7a', 18); this.drop(f.drop || 'supplies', f.x, f.y - 40, f.gems || 1); this.g.keep(); }
  }
  update(dt) {
    const p = this.p, l = this.l; this.t += dt; p.t += dt; for (const k of ['cool', 'safe', 'shot', 'wish', 'coyote', 'down', 'dash']) p[k] = Math.max(0, p[k] - dt);
    const spot = this.near(), mining = spot && spot[2] && input.act; this.prompt = spot ? spot[0] : null; this.spot = spot; if (this.over) return this.rest(dt);
    if (spot && spot[1] && input.hit.act) { spot[1](); if (this.g.scene !== this) return; }
    // walking and jumping
    this.mend(dt); const fast = 168 * (buffed('coffee') ? 1.25 : 1), want = mining ? 0 : Math.abs(input.x) > .2 ? Math.sign(input.x) * Math.min(1, Math.abs(input.x) * 1.35) * fast : 0; p.vx += (want - p.vx) * Math.min(1, dt * (p.floor ? 14 : 7)); if (Math.abs(p.vx) < 3 && !want) p.vx = 0; if (want && !p.dash) p.face = Math.sign(want); const jump = JUMP * (buffed('waffles') ? 1.12 : 1);
    if (input.hit.jump) p.wish = .13; if (p.floor) { p.coyote = .1; p.jumps = p.dashed = 0; }
    if (p.wish > 0) { if (p.floor && p.thin && input.y > .55) { p.down = .22; p.wish = 0; p.floor = false; } else if (p.coyote > 0) { p.vy = -jump; p.floor = false; p.coyote = p.wish = 0; play('jump'); } else if (save.has.harness && !p.jumps && input.hit.jump) { p.jumps = 1; p.vy = -jump * .92; p.wish = 0; play('jump2'); this.burst(p.x, p.y, '#ffd36b', 10); } else if (save.has.phase && !p.dashed && input.hit.jump) { p.dashed = 1; p.wish = 0; p.dash = .24; p.safe = Math.max(p.safe, .34); p.phasing = .34; play('phase'); this.burst(p.x, p.y - 40, '#b9b4ff', 16); } }
    if (p.floor && p.thin && input.y > .8 && Math.abs(input.x) < .5) { p.hold = (p.hold || 0) + dt; if (p.hold > .22) { p.down = .22; p.hold = 0; } } else p.hold = 0;
    p.lift = p.dash > 0 ? 0 : p.vy < 0 && !input.jump ? 1.9 : 1; if (p.dash > 0) { p.vx = p.face * 620; p.vy = 0; if (Math.random() < .6) this.burst(p.x, p.y - 20 - Math.random() * 50, '#c9c4ff', 1); } p.phasing = Math.max(0, (p.phasing || 0) - dt); if (save.has.harness && input.jump && p.vy > 95 && !p.floor && !p.dash) { p.vy = 95; p.lift = 0; p.glide = true; } else p.glide = false; const fell = p.vy, air = !p.floor; move(l, p, dt, p.down > 0, input.y < -.35 ? -1 : input.y > .35 ? 1 : 0); this.mechanics(dt); if (p.floor && air && fell > 200) { play('land'); this.burst(p.x, p.y, l.look.turf, 5); }
    p.phase += Math.abs(p.vx) * dt * .062;
    // mining
    this.mining = mining ? spot[2] : null;
    if (mining) {
      const o = spot[2], quick = buffed('coffee') ? 1.25 : 1, smash = !o.kind; p.face = Math.sign(o.x - p.x) || p.face; o.work += dt * quick; p.swing = (p.swing || 0) + dt * (smash ? 1.7 : 5) * quick; const c = smash ? '#c4a283' : GOODS[o.kind].color; o.full = smash ? 2.4 : .8;
      if (Math.floor(p.swing) !== p.beat) { p.beat = Math.floor(p.swing); play(smash ? 'boom' : 'drill'); this.burst(smash ? o.x - Math.sign(o.x - p.x) * o.half : o.x, o.y - (smash ? 60 : 16), c, smash ? 12 : 4); if (smash) this.g.shake(5); }
      if (o.work >= o.full) { if (smash) { this.rubble.splice(this.rubble.indexOf(o), 1); save.taken[key(l, o)] = true; fill(l, o, 0); play('boom'); this.g.shake(10); for (let i = 0; i < 5; i++) this.burst(o.x + (i - 2) * 14, o.y - 30 - i * 26, i % 2 ? '#a4603f' : '#6d5f55', 12); this.g.keep(); } else { o.work = 0; o.left--; this.drop(o.kind, o.x, o.y - 26); if (!o.left) { this.ore.splice(this.ore.indexOf(o), 1); save.taken[o.id] = true; } } }
    }
    // the ray pistol finds its own aim
    if (input.fire && p.cool <= 0 && !mining) {
      let best = null, far = 330; for (const f of this.foes) { const dx = f.x - p.x, dy = f.y - f.high * .55 - (p.y - 56), d = Math.hypot(dx, dy); if (d < far && dx * p.face > -10 && Math.abs(dy) < Math.abs(dx) * 1.7 + 40 && this.clear(p.x, p.y - 56, f.x, f.y - f.high * .55)) { best = [dx, dy]; far = d; } }
      p.aim = best ? Math.atan2(best[1], Math.max(8, best[0] * p.face)) : input.y < -.6 ? -.8 : 0; p.shot = .45; p.cool = .27; const c = Math.cos(p.aim) * p.face, s = Math.sin(p.aim); this.shots.push({ x: p.x + c * 36, y: p.y - 58 + s * 36, vx: c * 520, vy: s * 520, mine: true, t: .8 }); play('ray');
    }
    for (const f of [...this.foes]) this.think(f, dt);
    this.rest(dt);
  }
  // Health comes back slowly once Frankie has been left alone for a while. Meals wear off.
  mend(dt) { const p = this.p; p.calm += dt; if (save.hp < save.max && p.calm > 6) { p.heal += dt * (buffed('waffles') ? 1.5 : 1); if (p.heal > 15) { p.heal = 0; save.hp++; this.g.hud(); } } for (const k in save.buff) if (save.buff[k] > 0) { const m = Math.ceil(save.buff[k] / 60); save.buff[k] = Math.max(0, save.buff[k] - dt); if (Math.ceil(save.buff[k] / 60) !== m) this.g.hud(); } }
  // Plates, doors and gas vents.
  mechanics(dt) {
    const p = this.p; for (const g of this.gates) { if (g.open) g.lift = Math.min(1, g.lift + dt * .8); else if (g.plate && p.floor && Math.abs((g.plate + .5) * CELL - p.x) < 34 && Math.abs((g.y1 + 1) * CELL - p.y) < 30) this.unlock(g); } for (const s of this.switches) s.arm += ((s.on ? 1 : 0) - s.arm) * Math.min(1, dt * 9);
    for (const v of this.vents) { v.t += dt; const [on, off] = VENT[v.kind].beat, u = v.t % (on + off); v.on = u > off; v.warn = u > off - .7; if (Math.abs(v.x - p.x) > 900) continue; const V = VENT[v.kind]; if (V.stop && save.has[V.stop]) V.hurt = 0; if (Math.random() < dt * (v.on ? 34 : v.warn ? 8 : 2)) this.bits.push({ x: v.x + (Math.random() - .5) * 26, y: v.y - 8, z: (Math.random() - .5) * 26 - 6, vx: (Math.random() - .5) * 26, vy: v.on ? -v.tall * 1.1 : -50, g: v.on ? 40 : 0, t: v.on ? .9 : .7, color: V.colors[Math.random() * 3 | 0], r: v.on ? 8 + Math.random() * 11 : 3 }); if (v.on && V.hurt && Math.abs(v.x - p.x) < 28 && p.y > v.y - v.tall && p.y - 60 < v.y) this.hurt(V.hurt, v.x); }
  }
  clear(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12); for (let i = 1; i < n; i++) if (this.l.at(Math.floor((x0 + (x1 - x0) * i / n) / CELL), Math.floor((y0 + (y1 - y0) * i / n) / CELL)) === 1) return false; return true; }
  think(f, dt) {
    const p = this.p, dx = p.x - f.x, dy = p.y - f.y, near = Math.abs(dx); f.t += dt; f.hurt = Math.max(0, f.hurt - dt); f.wait -= dt; if (near > 620 || Math.abs(dy) > 520) return;
    const sees = near < (f.far || 300) && Math.abs(dy) < 110 && this.clear(f.x, f.y - 60, p.x, p.y - 50);
    if (f.act === 'shoot') {
      if (f.wind > 0) { f.wind -= dt; f.vx = 0; if (f.wind <= 0) { const a = Math.atan2(p.y - 48 - (f.y - 50), dx); this.shots.push({ x: f.x + f.face * 34, y: f.y - 50, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, t: 2.4 }); play('bolt'); f.wait = 1.5; } }
      else if (sees) { f.face = Math.sign(dx) || 1; f.vx = near > 170 ? f.face * 45 : 0; if (f.wait <= 0) f.wind = .55; } else { if (f.wait <= 0) { f.face = f.x > f.hx ? -1 : 1; f.wait = 2.2; } f.vx = f.wait > .8 ? f.face * 36 : 0; }
      this.careful(f, dt);
    } else if (f.act === 'smash') {
      if (f.wind > 0) { f.wind -= dt; f.vx = 0; if (f.wind <= 0) { this.g.shake(8); play('boom'); this.burst(f.x + f.face * 44, f.y - 6, this.l.look.turf, 16); if (dx * f.face > -10 && near < 82 && Math.abs(dy) < 60) this.hurt(2, f.x); f.wait = 1.1; } }
      else if (near < 340 && Math.abs(dy) < 130) { if (f.wait < .7) f.face = Math.sign(dx) || 1; if (near < 64 && f.wait <= 0) f.wind = .6; else f.vx = near > 50 && f.wait < .6 ? f.face * 74 : 0; } else f.vx = 0;
      this.careful(f, dt);
    } else {
      if (f.dive > 0) { f.dive -= dt; } else { const tx = sees ? p.x - Math.sign(dx || 1) * 130 : f.hx + Math.sin(f.t * .7) * 80, ty = sees ? Math.min(f.hy + 60, p.y - 100) : f.hy; f.vx += (Math.max(-120, Math.min(120, (tx - f.x) * 1.6)) - f.vx) * dt * 3; f.vy += (Math.max(-110, Math.min(110, (ty + Math.sin(f.t * 2.4) * 14 - f.y) * 2)) - f.vy) * dt * 3; f.face = Math.sign(sees ? dx : f.vx) || 1; if (sees && f.wait <= 0) { const d = Math.hypot(dx, dy + 10) || 1; f.vx = dx / d * 270; f.vy = (dy + 10) / d * 270; f.dive = Math.min(1, d / 270 + .15); f.wait = 2.6; } }
      const nx = f.x + f.vx * dt, ny = f.y + f.vy * dt; if (this.l.at(Math.floor(nx / CELL), Math.floor((ny - 40) / CELL)) !== 1 && this.l.at(Math.floor(nx / CELL), Math.floor(ny / CELL)) !== 1) { f.x = nx; f.y = ny; } else { f.dive = 0; f.vx *= -.4; f.vy = -60; f.y -= 30 * dt; }
    }
    if (near < f.half + 14 && dy > -70 && dy < f.high - 14) this.hurt(1, f.x);
  }
  careful(f, dt) { const cx = Math.floor((f.x + Math.sign(f.vx) * (f.half + 6)) / CELL), cy = Math.round(f.y / CELL); if (f.floor && f.vx && !this.l.at(cx, cy) && !this.l.at(cx, cy + 1) && !this.l.at(cx, cy - 1)) f.vx = 0; f.phase = (f.phase || 0) + Math.abs(f.vx) * dt * .09; move(this.l, f, dt, false); }
  rest(dt) {
    const p = this.p, l = this.l;
    this.shots = this.shots.filter((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (l.at(Math.floor(s.x / CELL), Math.floor(s.y / CELL)) === 1) { this.burst(s.x, s.y, s.mine ? '#8ff0ea' : '#ffb36b', 5); return false; } if (s.mine) { const f = this.foes.find((f) => Math.abs(s.x - f.x) < f.half + 9 && s.y > f.y - f.high && s.y < f.y); if (f) { this.hitFoe(f, buffed('pie') ? 1.2 : 1, Math.sign(s.vx)); return false; } } else if (Math.abs(s.x - p.x) < 15 && s.y > p.y - 82 && s.y < p.y) { this.hurt(1, s.x - s.vx); return false; } return s.t > 0; });
    this.loot = this.loot.filter((o) => { o.t += dt; const dx = p.x - o.x, dy = p.y - 40 - o.y, d = Math.hypot(dx, dy); if (o.t > .45 && d < 90) { o.x += dx / d * 340 * dt; o.y += dy / d * 340 * dt; if (d < 20) { play('pick'); if (GOODS[o.kind].plant && save.hp < save.max) { save.hp++; this.g.toast(`${GOODS[o.kind].name}: health +1`, true); } else { save.goods[o.kind] = (save.goods[o.kind] || 0) + 1; this.g.toast(`${GOODS[o.kind].name} +1`, true); } this.g.hud(); this.g.keep(); return false; } } else { move(l, o, dt, false); if (o.floor) o.vx *= Math.exp(-dt * 8); } return true; });
    this.bits = this.bits.filter((b) => { b.t -= dt; b.vy += (b.g ?? 300) * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; });
    const tx = p.x + p.face * 60, ty = p.y - 62 + (input.y > .6 && !p.thin && !p.vx ? 150 : 0) + Math.max(-50, Math.min(90, p.vy * .14)); this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 4.5); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
    this.dark += ((this.under(p.x, p.y - 40) ? 1 : 0) - this.dark) * Math.min(1, dt * 3);
  }
  goal() { return this.l.goal(save) || 'Fill the hold, or take the ship to another world'; }
  stage() {
    const l = this.l, s = setting(this.id), T = STYLE[l.style || 'stone']; if (s.ship) s.ship.visible = true;
    this.set = s; if (s.loose) { s.scene.remove(s.loose); scrap(s.loose); } const G = s.loose = new THREE.Group(); s.scene.add(G); this.keepers = [0, 1, 2, 3, 4, 5, 6].map(() => pile(null, G)); this.dust = new Bits(G);
    for (const g of this.gates) { const h = (g.y1 - g.y0 + 1) * CELL; g.m = build((b) => { b.box(T.face, 0, h / 2, -26, 30, h + 6, 160); for (let i = 0; i < 5; i++) b.box(T.trim, 0, h * (i + .5) / 5, 55, 20, h * .09, 3); }); g.disc = sunburst(62, T); g.disc.position.set(X(g.x + .5), Y(g.y1 + 1) + 138, -58); G.add(g.m, g.disc); if (g.plate) { g.pm = plate(T.face); g.pm.position.set(X(g.plate + .5), Y(g.y1 + 1), 0); G.add(g.pm); } }
    if (l.warp) { this.seal = sunburst(74, T); this.seal.position.set(X(l.warp.a[0] + .5), Y(l.warp.a[1]) + 84, -72); G.add(this.seal, build((b) => { b.box('#3a2f33', X(l.warp.a[0] + .5), Y(l.warp.a[1]) + 100, -86, 152, 204, 6); })); } for (const q of this.switches) { q.m = lever(); q.m.position.set(q.x, -q.y, -34); G.add(q.m); } for (const v of this.vents) { const m = vent(v.kind); m.position.set(v.x, -v.y, -6); G.add(m); }
    this.who = new Person('frankie'); G.add(this.who.group); this.gun = pistol(); this.pick = pickaxe(); this.drill = raydrill(); for (const q of [this.gun, this.pick, this.drill]) { this.who.bones[4].add(q); q.position.set(0, -17, 0); q.rotation.x = Math.PI / 2; } this.belt = lantern(); this.who.bones[0].add(this.belt); this.belt.position.set(-9, 0, 3);
    this.beam = build((b) => { b.tube('#ffd27a', 0, .5, 0, 1.6, 1, {}, 2.6, 8); b.ball('#fff3c8', 0, 1, 0, 1, { s: [7, .16, 7] }); }, { line: null, material: GLOW, shadow: false }); G.add(this.beam);
  }
  draw(g, W, H, dt) {
    const l = this.l, p = this.p, s = this.set, half = stage.vw / 2, edge = Math.max(0, 1 - this.dark), cx = Math.max(half - 60, Math.min(l.w * CELL - half + 60, this.cam.x)), cy = this.cam.y;
    stage.look(cx, cy, { lift: .2 }); s.light.dim(this.dark * .6); s.light.follow(cx, cy); s.scene.background = s.land.sky; s.scene.backgroundIntensity = 1 - this.dark * .85; s.lamp.intensity = this.dark * 20; s.lamp.position.set(p.x + p.face * 18, -p.y + 92, 120);
    s.land.heaven.follow(cx); s.glow.intensity = 0; let far = 800; for (const [gx, gy, c, k = 9] of l.glow || []) { const d = Math.hypot(X(gx + .5) - p.x, Y(gy + .5) + p.y); if (d < far) { far = d; s.glow.color.set(c); s.glow.position.set(X(gx + .5), Y(gy), 40); s.glow.intensity = this.dark * k * Math.min(1, (800 - d) / 300); } }
    if (s.diner) s.diner.lamp.material.color.setScalar(Math.sin(this.t * 9) > -.96 ? 1 : .35);
    const [ore, crates, finds, loot, foes, shots, rocks] = this.keepers, put = (m, o, z = 0, y = 0) => m.position.set(o.x, -o.y + y, z);
    ore(this.ore, (o) => { const m = mineral(o); m.left = o.left; return m; }, (m, o) => { put(m, o, -30); m.position.x += this.mining === o ? Math.sin(this.t * 60) * .8 : 0; const k = .7 + .3 * o.left / (GOODS[o.kind].plant ? 1 : 3); m.scale.setScalar(k * 1.15); });
    crates(this.crates, crate, (m, o) => put(m, o, -26)); finds(this.finds, (o) => relic(o.kind), (m, o) => { put(m, o, -30); m.core.rotation.y = m.rings ? 0 : this.t; m.core.position.y = 62 + Math.sin(this.t * 2) * 3; m.rings?.forEach((q, i) => q.rotation.set(.5 + i * 1.05 + this.t * .3, this.t * (.7 - i * .4), i * .7)); });
    rocks(this.rubble, (o) => rubble(o.half * 2, (o.y1 - o.y0 + 1) * CELL, l.look.rock, 7), (m, o) => { put(m, o); if (this.mining === o) m.position.x += Math.sin(this.t * 50) * 1.2; });
    if (this.seal) this.seal.rotation.z = save.open[`${l.id}-${l.warp.gate}`] ? this.t * .25 : 0;
    for (const q of this.gates) { const h = (q.y1 - q.y0 + 1) * CELL, e = q.lift * q.lift * (3 - 2 * q.lift); q.m.position.set(X(q.x + .5), Y(q.y1 + 1) + e * (h + 8), 0); q.m.visible = e < 1; q.disc.rotation.z = e * 2.6; if (q.pm) q.pm.position.y = Y(q.y1 + 1) - (q.open ? 5 : 0); } for (const q of this.switches) q.m.arm.rotation.z = .6 - q.arm * 1.2;
    loot(this.loot, (o) => nugget(o.kind), (m, o) => { put(m, o, 6, 8 + Math.sin(this.t * 5 + o.x) * 1.5); m.rotation.y = this.t * 3 + o.x; });
    foes(this.foes, (f) => { const m = new Person(f.model, f.scale); m.yaw = f.face * RIGHT; m.group.who = m; return m.group; }, (o, f) => {
      const m = o.who; let q, y = f.step || 0; if (f.act === 'fly') { const flap = Math.sin(f.t * 11); q = { legs: [.35 + flap * .05, .5, .55, .7], arm: f.dive > 0 ? -1.5 : -.4, far: f.dive > 0 ? -1.5 : .2, lean: f.dive > 0 ? .7 : .28 }; m.wings[0].rotation.y = .25 + flap * .5; m.wings[1].rotation.y = -.25 - flap * .5; m.flames.scale.y = .8 + Math.random() * .5; y = -6; }
      else if (f.wind > 0) q = f.act === 'smash' ? { ...stand(f.t), arm: -2.7, far: -2.7, lean: -.2, quick: 9 } : { ...stand(f.t), arm: -1.45, fore: -.05, far: -1.15, farfore: -.5 }; else if (f.act === 'smash' && f.wait > .75) q = { ...stand(f.t), arm: -.8, far: -.8, lean: .45, quick: 34 }; else { q = f.vx ? walk(f.phase * .8, f.act === 'smash' ? .8 : .8) : stand(f.t); if (f.act === 'shoot') Object.assign(q, { arm: -.62, fore: -.62, far: -.85, farfore: -.8 }); }
      m.set(q, dt); m.face(f.face * RIGHT, dt); m.flash(f.hurt > 0); put(o, { x: f.x, y: f.y + y }, 0); if (m.gun) m.gun.rotation.x = Math.PI / 2 + (f.wind > 0 ? 0 : .2);
      if (f.wind > 0) { const [sx, sy] = stage.spot(f.x, f.y - f.high * (f.act === 'smash' ? 1.15 : 1) - 22); text(g, '!', sx, sy, 30, { font: HEAD, color: '#e2503c', halo: '#fdf7e6' }); }
    });
    shots(this.shots, (q) => build((b) => { if (q.mine) for (let i = 0; i < 3; i++) b.ring('#8ff0ea', 0, 0, -i * 10, 9 - i * 2, 1.7); else b.ball('#ffb35c', 0, 0, 0, 5, { s: [1, 1, 2] }); }, { line: null, material: GLOW, shadow: false }), (m, q) => { put(m, q, 12); m.lookAt(q.x + q.vx, -q.y - q.vy, 12); });
    this.dust.show(this.bits);
    let pose; if (p.glide) pose = { legs: [-.3, .5, .2, .6], arm: -1.2, far: -1.2, wide: 1.1, lean: .15 }; else if (!p.floor) pose = leap(p.vy < 0); else if (Math.abs(p.vx) > 12) pose = walk(p.phase * 1); else pose = stand(p.t); const aim = p.shot > 0 && !this.mining, who = this.who;
    const drill = this.mining && this.mining.kind; if (drill) { pose.arm = -1.1 + Math.sin(this.t * 40) * .02; pose.fore = -.12; pose.far = -.95; pose.farfore = -.5; pose.lean = .1; pose.quick = 30; } else if (this.mining) { const a = (p.swing || 0) % 1; pose.arm = a < .7 ? -2.5 + a * .3 : -.95; pose.fore = a < .7 ? -.6 : -.15; pose.far = pose.arm * .8; pose.lean = a < .7 ? -.05 : .2; pose.quick = 30; } else if (aim) { pose.arm = -Math.PI / 2 + p.aim - (pose.lean || 0); pose.fore = 0; pose.quick = 40; pose.nod = p.aim * .4; }
    who.set(pose, dt); who.face(p.face * (aim || this.mining ? 1.5 : RIGHT), dt); who.group.position.set(p.x, -(p.y + (p.step || 0)), 0); who.group.visible = !(p.safe > 0 && !this.over && !(p.phasing > 0) && Math.floor(p.safe * 14) % 2); this.gun.visible = aim; this.pick.visible = !!this.mining && !drill; this.drill.visible = !!drill; this.belt.visible = this.dark > .4; this.beam.visible = !!drill; who.body.material = p.phasing > 0 ? (this.ghost ||= new THREE.MeshBasicMaterial({ color: '#cfcaff', transparent: true, opacity: .6 })) : who.d.mat;
    if (drill) { who.group.updateMatrixWorld(true); const a = this.drill.localToWorld(new THREE.Vector3(0, 0, 20)), o = this.mining, b = new THREE.Vector3(o.x, -o.y + 16, -22), d = b.clone().sub(a); this.beam.position.copy(a); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); this.beam.scale.set(1 + Math.sin(this.t * 70) * .3, d.length(), 1); }
    stage.render(s.scene);
    if (this.mining) { const o = this.mining, k = o.work / (o.full || .8), [x, y] = stage.spot((o.x + p.x) / 2, p.y - 150); box(g, x - 26, y, 52, 9, '#fdf7e6', 4, 2); g.fillStyle = o.kind ? GOODS[o.kind].color : '#d2a06a'; g.fillRect(x - 23.5, y + 2.5, 47 * k, 4); }
    for (const f of l.flights) for (const [cx, cy, up] of [f.y0 < f.y1 ? [f.x0, f.y0 - 1, 0] : [f.x1, f.y1 - 1, 0], f.y0 < f.y1 ? [f.x1, f.y1 + 1, 1] : [f.x0, f.y0 + 1, 1]]) if (p.floor && Math.abs(X(cx + .5) - p.x) < 70 && Math.abs(cy * CELL - p.y) < 30) { const [x, y] = stage.spot(X(cx + .5), p.y - 128 + Math.sin(this.t * 5) * 4); text(g, up ? '\u25b2' : '\u25bc', x, y, 20, { color: '#ffe2a6', halo: '#1d1a20' }); }
  }
}
