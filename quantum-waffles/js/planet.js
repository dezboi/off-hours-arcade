// Out on the ground: walking, jumping, mining and fighting. Scrolls sideways and up and down. Moves are worked out on a flat plane; everything seen is a 3D model.
import { CELL, WORLDS, GOODS, ARTIFACTS } from './levels.js';
import { text, box, HEAD } from './art.js';
import { THREE, Bits, build, scrap, GLOW } from './kit.js';
import { stage, lights } from './stage.js';
import { world } from './terrain.js';
import { shipModel, AXIS } from './shipmodel.js';
import { mineral, crate, nugget, relic, post, dinerOutside, pile } from './props.js';
import { Person, pistol, pickaxe, stand, walk, leap } from './people.js';
import { input } from './input.js';
import { play } from './audio.js';
export const GRAVITY = 900, JUMP = 432, HALF = 11, HIGH = 80;
const sets = new Map(), INK = '#1d1a20', RIGHT = 1.2;
export const save = { world: 0, cash: 0, goods: {}, hp: 5, max: 5, has: {}, ate: {}, taken: {}, beaten: {}, been: {} };

// The set: ground, ranges, ship and diner are built once per world and kept. People and loose things are built on each visit.
export function setting(id) {
  let s = sets.get(id); if (s) return s; const l = WORLDS[id], dx = l.diner * CELL; s = { scene: new THREE.Scene(), land: world(l, WORLDS[1 - id]), x: l.ship * CELL, y: l.top[l.ship] * CELL }; const S = s.scene; S.add(s.land); S.background = s.land.sky; S.fog = new THREE.Fog(l.look.sky[2], 2200, 17500); s.light = lights(S);
  s.ship = shipModel(stage.hull, { gear: true }); s.ship.position.set(s.x, -s.y + AXIS, -200); S.add(s.ship); if (dx) { s.diner = dinerOutside(); s.diner.position.set(dx, -l.top[l.diner] * CELL, -178); S.add(s.diner); }
  for (const [cx, cy, words] of l.signs) { const p = post(words); p.position.set(cx * CELL, -l.floor(cx, cy), -44); S.add(p); } s.lamp = new THREE.PointLight('#ffd9a0', 0, 620, .55); S.add(s.lamp); sets.set(id, s); return s;
}
// Moves a body through the grid. Small steps are climbed without a jump.
export function move(l, b, dt, down) {
  const hit = (x, y) => { for (let cy = Math.floor((y - b.high + 1) / CELL); cy <= Math.floor((y - 1) / CELL); cy++) for (let cx = Math.floor((x - b.half) / CELL); cx <= Math.floor((x + b.half) / CELL); cx++) if (l.at(cx, cy) === 1) return true; return false; };
  const nx = b.x + b.vx * dt; b.wall = false;
  if (!hit(nx, b.y)) b.x = nx; else if (b.floor && !hit(nx, b.y - CELL)) { b.x = nx; b.y -= CELL; b.step = (b.step || 0) + CELL; } else { b.wall = true; b.vx = 0; }
  const was = b.floor; b.vy = Math.min(640, b.vy + GRAVITY * dt * (b.lift || 1)); let ny = b.y + b.vy * dt; b.floor = false; b.thin = false;
  if (b.vy < 0) { if (hit(b.x, ny)) { b.vy = 0; ny = b.y; } } else {
    const r0 = Math.floor((b.y - .01) / CELL) + 1, r1 = Math.floor(ny / CELL);
    out: for (let r = r0; r <= r1; r++) for (let cx = Math.floor((b.x - b.half) / CELL); cx <= Math.floor((b.x + b.half) / CELL); cx++) { const c = l.at(cx, r); if (c === 1 || (c === 2 && !down)) { ny = r * CELL; b.vy = 0; b.floor = true; b.thin = c === 2; break out; } }
    if (!b.floor && was && b.vy < 60 && !down) for (let cx = Math.floor((b.x - b.half) / CELL); cx <= Math.floor((b.x + b.half) / CELL); cx++) if (l.at(cx, Math.round(b.y / CELL) + 1) && !hit(b.x, b.y + CELL)) { ny = Math.round(b.y / CELL) * CELL + CELL; b.floor = true; b.vy = 0; b.step = (b.step || 0) - CELL; b.thin = l.at(cx, Math.round(b.y / CELL) + 1) === 2; break; }
  }
  b.y = ny; b.step = (b.step || 0) * Math.exp(-dt * 16);
}

export class Planet {
  constructor(game, from = 'ship') {
    this.g = game; this.id = save.world; const l = this.l = WORLDS[this.id]; save.been[this.id] = true;
     this.shipX = l.ship * CELL; this.shipY = l.top[l.ship] * CELL; this.dinerX = l.diner * CELL; this.dinerY = l.diner ? l.top[l.diner] * CELL : 0;
    const x = from === 'diner' ? this.dinerX : this.shipX + 60; this.p = { x, y: l.top[Math.floor(x / CELL)] * CELL, vx: 0, vy: 0, half: HALF, high: HIGH, floor: true, face: 1, t: 0, phase: 0, cool: 0, safe: 0, aim: 0, shot: 0, jumps: 0, coyote: 0, wish: 0, down: 0 };
    this.ore = l.ore.map(([cx, cy, kind], i) => ({ id: `${this.id}o${i}`, x: (cx + .5) * CELL, y: l.floor(cx, cy), kind, left: kind === 'red' ? 2 : 3, work: 0, seed: i })).filter((o) => !save.taken[o.id]);
    this.crates = l.crates.map(([cx, cy], i) => ({ id: `${this.id}c${i}`, x: (cx + .5) * CELL, y: l.floor(cx, cy) })).filter((o) => !save.taken[o.id]);
    this.finds = l.artifacts.map(([cx, cy, kind]) => ({ x: (cx + .5) * CELL, y: l.floor(cx, cy), kind })).filter((o) => !save.has[o.kind]);
    this.foes = l.foes.map(([kind, cx, cy], i) => { const y = kind === 'flyer' ? cy * CELL : l.floor(cx, cy); return { id: `${this.id}f${i}`, kind, x: (cx + .5) * CELL, y, hx: (cx + .5) * CELL, hy: y, vx: 0, vy: 0, half: kind === 'brute' ? 24 : 13, high: kind === 'brute' ? 104 : 84, hp: { soldier: 3, flyer: 2, brute: 9 }[kind], face: -1, t: i * 1.3, wait: 1, hurt: 0, wind: 0 }; }).filter((f) => !save.beaten[f.id]);
    this.shots = []; this.bits = []; this.loot = []; this.cam = { x: this.p.x, y: this.p.y - 50 }; this.t = 0; this.prompt = null; this.dark = 0; this.stage();
  }
  under(x, y) { const c = Math.floor(x / CELL); return c >= 0 && c < this.l.w && y / CELL > this.l.top[c] + 1; }
  near() {
    const p = this.p, close = (o, r = 34) => Math.abs(o.x - p.x) < r && Math.abs(o.y - p.y) < 40; if (!p.floor) return null; let o;
    if (o = this.finds.find((f) => close(f))) return ['TAKE', () => this.take(o)];
    if (o = this.crates.find((f) => close(f))) return ['OPEN', () => this.open(o)];
    if (o = this.ore.find((f) => close(f))) return ['MINE', null, o];
    if (Math.abs(p.x - this.shipX) < 70 && Math.abs(p.y - this.shipY) < 30) return ['BOARD', () => { play('door'); this.g.go('ship', { at: 'airlock' }); }];
    if (this.dinerX && Math.abs(p.x - this.dinerX) < 55 && Math.abs(p.y - this.dinerY) < 30) return ['ENTER', () => { play('door'); this.g.go('diner'); }];
    return null;
  }
  take(o) { this.finds.splice(this.finds.indexOf(o), 1); save.has[o.kind] = true; play('found'); this.burst(o.x, o.y - 40, '#7fe3e0', 26); this.g.card(ARTIFACTS[o.kind].name, ARTIFACTS[o.kind].does); this.g.keep(); }
  open(o) { this.crates.splice(this.crates.indexOf(o), 1); save.taken[o.id] = true; play('hit'); this.burst(o.x, o.y - 14, '#c9a56a', 12); this.drop('supplies', o.x, o.y - 24, 2); }
  drop(kind, x, y, n = 1) { for (let i = 0; i < n; i++) this.loot.push({ kind, x, y, vx: (Math.random() - .5) * 130, vy: -170 - Math.random() * 90, half: 6, high: 12, t: 0 }); }
  burst(x, y, color, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 40 + Math.random() * 130; this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t: .5 + Math.random() * .4, color, r: 1.5 + Math.random() * 3 }); } }
  hurt(n, from) {
    const p = this.p; if (p.safe > 0 || this.over) return; save.hp -= n; p.safe = 1.3; p.vx = Math.sign(p.x - from || 1) * 190; p.vy = -170; p.floor = false; play('hurt'); this.g.shake(7); this.g.hud();
    if (save.hp <= 0) { save.hp = 0; this.over = true; play('down'); this.g.toast('Out of health. The crew brings Frankie back aboard.'); this.g.go('ship', { at: 'bunk', slow: true, then: () => { save.hp = Math.max(3, save.max - 2); this.g.hud(); } }); }
  }
  hitFoe(f, n, dir) {
    f.hp -= n; f.hurt = .14; f.wait = Math.max(f.wait, .3); play('hit'); this.burst(f.x, f.y - f.high * .6, '#ffe6a0', 6); if (f.kind !== 'brute') f.x += dir * 5;
    if (f.hp <= 0) { this.foes.splice(this.foes.indexOf(f), 1); save.beaten[f.id] = true; play('boom'); this.burst(f.x, f.y - f.high / 2, INK, 16); this.burst(f.x, f.y - f.high / 2, '#ffcf7a', 18); this.drop(f.kind === 'brute' ? 'red' : 'supplies', f.x, f.y - 40, f.kind === 'brute' ? 2 : 1); this.g.keep(); }
  }
  update(dt) {
    const p = this.p, l = this.l; this.t += dt; p.t += dt; for (const k of ['cool', 'safe', 'shot', 'wish', 'coyote', 'down']) p[k] = Math.max(0, p[k] - dt);
    const spot = this.near(), mining = spot && spot[2] && input.act; this.prompt = spot ? (spot[2] ? 'HOLD: MINE' : spot[0]) : null; this.spot = spot; if (this.over) return this.rest(dt);
    if (spot && spot[1] && input.hit.act) { spot[1](); if (this.g.scene !== this) return; }
    // walking and jumping
    const fast = (save.ate.dinner ? 205 : 168), want = mining ? 0 : Math.abs(input.x) > .2 ? Math.sign(input.x) * Math.min(1, Math.abs(input.x) * 1.35) * fast : 0; p.vx += (want - p.vx) * Math.min(1, dt * (p.floor ? 14 : 7)); if (Math.abs(p.vx) < 3 && !want) p.vx = 0; if (want) p.face = Math.sign(want);
    if (input.hit.jump) p.wish = .13; if (p.floor) { p.coyote = .1; p.jumps = 0; }
    if (p.wish > 0) { if (p.floor && p.thin && input.y > .55) { p.down = .22; p.wish = 0; p.floor = false; } else if (p.coyote > 0) { p.vy = -JUMP; p.floor = false; p.coyote = p.wish = 0; play('jump'); } else if (save.has.jump && !p.jumps && input.hit.jump) { p.vy = -JUMP * .96; p.jumps = 1; p.wish = 0; play('jump2'); this.burst(p.x, p.y, '#ffd36b', 12); } }
    if (p.floor && p.thin && input.y > .8 && Math.abs(input.x) < .5) { p.hold = (p.hold || 0) + dt; if (p.hold > .22) { p.down = .22; p.hold = 0; } } else p.hold = 0;
    p.lift = p.vy < 0 && !input.jump ? 1.9 : 1; const fell = p.vy, air = !p.floor; move(l, p, dt, p.down > 0); if (p.floor && air && fell > 200) { play('land'); this.burst(p.x, p.y, l.look.turf, 5); }
    p.phase += Math.abs(p.vx) * dt * .062;
    // mining
    this.mining = mining ? spot[2] : null;
    if (mining) { const o = spot[2], quick = save.ate.lunch ? 2 : 1; p.face = Math.sign(o.x - p.x) || p.face; o.work += dt * quick; p.swing = ((p.swing || 0) + dt * 2.6 * quick); if (Math.floor(p.swing) !== p.beat) { p.beat = Math.floor(p.swing); play('mine'); this.burst(o.x, o.y - 14, GOODS[o.kind].color, 5); } if (o.work >= .8) { o.work = 0; o.left--; this.drop(o.kind, o.x, o.y - 26); if (!o.left) { this.ore.splice(this.ore.indexOf(o), 1); save.taken[o.id] = true; } } }
    // the ray pistol finds its own aim
    if (input.fire && p.cool <= 0 && !mining) {
      let best = null, far = 330; for (const f of this.foes) { const dx = f.x - p.x, dy = f.y - f.high * .55 - (p.y - 56), d = Math.hypot(dx, dy); if (d < far && dx * p.face > -10 && Math.abs(dy) < Math.abs(dx) * 1.7 + 40 && this.clear(p.x, p.y - 56, f.x, f.y - f.high * .55)) { best = [dx, dy]; far = d; } }
      p.aim = best ? Math.atan2(best[1], Math.max(8, best[0] * p.face)) : input.y < -.6 ? -.8 : 0; p.shot = .45; p.cool = .27; const c = Math.cos(p.aim) * p.face, s = Math.sin(p.aim); this.shots.push({ x: p.x + c * 36, y: p.y - 58 + s * 36, vx: c * 520, vy: s * 520, mine: true, t: .8 }); play('ray');
    }
    for (const f of [...this.foes]) this.think(f, dt);
    this.rest(dt);
  }
  clear(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12); for (let i = 1; i < n; i++) if (this.l.at(Math.floor((x0 + (x1 - x0) * i / n) / CELL), Math.floor((y0 + (y1 - y0) * i / n) / CELL)) === 1) return false; return true; }
  think(f, dt) {
    const p = this.p, dx = p.x - f.x, dy = p.y - f.y, near = Math.abs(dx); f.t += dt; f.hurt = Math.max(0, f.hurt - dt); f.wait -= dt; if (near > 620 || Math.abs(dy) > 520) return;
    const sees = near < 300 && Math.abs(dy) < 110 && this.clear(f.x, f.y - 60, p.x, p.y - 50);
    if (f.kind === 'soldier') {
      if (f.wind > 0) { f.wind -= dt; f.vx = 0; if (f.wind <= 0) { const a = Math.atan2(p.y - 48 - (f.y - 50), dx); this.shots.push({ x: f.x + f.face * 34, y: f.y - 50, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, t: 2.4 }); play('bolt'); f.wait = 1.5; } }
      else if (sees) { f.face = Math.sign(dx) || 1; f.vx = near > 170 ? f.face * 45 : 0; if (f.wait <= 0) f.wind = .55; } else { if (f.wait <= 0) { f.face = f.x > f.hx ? -1 : 1; f.wait = 2.2; } f.vx = f.wait > .8 ? f.face * 36 : 0; }
      this.careful(f, dt);
    } else if (f.kind === 'brute') {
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
    this.shots = this.shots.filter((s) => { s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (l.at(Math.floor(s.x / CELL), Math.floor(s.y / CELL)) === 1) { this.burst(s.x, s.y, s.mine ? '#8ff0ea' : '#ffb36b', 5); return false; } if (s.mine) { const f = this.foes.find((f) => Math.abs(s.x - f.x) < f.half + 9 && s.y > f.y - f.high && s.y < f.y); if (f) { this.hitFoe(f, save.has.ray ? 2 : 1, Math.sign(s.vx)); return false; } } else if (Math.abs(s.x - p.x) < 15 && s.y > p.y - 82 && s.y < p.y) { this.hurt(1, s.x - s.vx); return false; } return s.t > 0; });
    this.loot = this.loot.filter((o) => { o.t += dt; const dx = p.x - o.x, dy = p.y - 40 - o.y, d = Math.hypot(dx, dy); if (o.t > .45 && d < 90) { o.x += dx / d * 340 * dt; o.y += dy / d * 340 * dt; if (d < 20) { save.goods[o.kind] = (save.goods[o.kind] || 0) + 1; play('pick'); this.g.toast(`${GOODS[o.kind].name} +1`, true); this.g.hud(); this.g.keep(); return false; } } else { move(l, o, dt, false); if (o.floor) o.vx *= Math.exp(-dt * 8); } return true; });
    this.bits = this.bits.filter((b) => { b.t -= dt; b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t > 0; });
    const tx = p.x + p.face * 60, ty = p.y - 62 + (input.y > .6 && !p.thin && !p.vx ? 150 : 0) + Math.max(-50, Math.min(90, p.vy * .14)); this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 4.5); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
    this.dark += ((this.under(p.x, p.y - 40) ? 1 : 0) - this.dark) * Math.min(1, dt * 3);
  }
  goal() {
    if (!this.dinerX) return !save.been[1] ? (Object.values(save.goods).some(Boolean) ? 'Board the ship, sit at the wheel and fly up' : 'Mine what you can, then fly to World 2') : 'Fly back to World 2 for the diner';
    if (!save.ate.breakfast) return 'Find the diner: sell your haul and order breakfast'; if (!save.has.jump) return 'There is an artifact deep under the mesa'; if (!save.has.ray) return 'Another artifact lies high above the mesa'; return 'Two artifacts found. Lunch and dinner next?';
  }
  stage() {
    const l = this.l, s = setting(this.id); s.ship.visible = true;
    this.set = s; if (s.loose) { s.scene.remove(s.loose); scrap(s.loose); } const G = s.loose = new THREE.Group(); s.scene.add(G); this.keepers = [0, 1, 2, 3, 4, 5].map(() => pile(null, G)); this.dust = new Bits(G);
    this.who = new Person('frankie'); G.add(this.who.group); this.gun = pistol(); this.pick = pickaxe(); for (const q of [this.gun, this.pick]) { this.who.bones[4].add(q); q.position.set(0, -17, 0); q.rotation.x = Math.PI / 2; }
  }
  draw(g, W, H, dt) {
    const l = this.l, p = this.p, s = this.set, half = stage.vw / 2, edge = Math.max(0, 1 - this.dark), cx = Math.max(half - 60, Math.min(l.w * CELL - half + 60, this.cam.x)), cy = this.cam.y;
    stage.look(cx, cy, { lift: .2 }); s.light.dim(this.dark * .6); s.light.follow(cx, cy); s.scene.background = s.land.sky; s.scene.backgroundIntensity = 1 - this.dark * .85; s.lamp.intensity = this.dark * 20; s.lamp.position.set(p.x + p.face * 18, -p.y + 92, 120);
    s.land.moon.position.set(cx + 1500 + (cx - l.w * CELL / 2) * -.05, 4300 - l.top[l.ship] * CELL, -15500); s.land.moon.rotation.y = this.t * .012; if (s.diner) s.diner.lamp.material.color.setScalar(Math.sin(this.t * 9) > -.96 ? 1 : .35);
    const [ore, crates, finds, loot, foes, shots] = this.keepers, put = (m, o, z = 0, y = 0) => m.position.set(o.x, -o.y + y, z);
    ore(this.ore, (o) => { const m = mineral(o); m.left = o.left; return m; }, (m, o) => { put(m, o, -30); m.position.x += this.mining === o ? Math.sin(this.t * 60) * .8 : 0; const k = .7 + .3 * o.left / (o.kind === 'red' ? 2 : 3); m.scale.setScalar(k * 1.15); });
    crates(this.crates, crate, (m, o) => put(m, o, -26)); finds(this.finds, (o) => relic(o.kind), (m, o) => { put(m, o, -30); m.core.position.y = 50 + Math.sin(this.t * 2) * 3; m.core.rotation.y = this.t * .8; m.rings[0].rotation.set(1.3, this.t * .9, 0); m.rings[1].rotation.set(1.8, -this.t * .7, .4); });
    loot(this.loot, (o) => nugget(o.kind), (m, o) => { put(m, o, 6, 8 + Math.sin(this.t * 5 + o.x) * 1.5); m.rotation.y = this.t * 3 + o.x; });
    foes(this.foes, (f) => { const m = new Person(f.kind, f.kind === 'brute' ? 1.28 : 1.04); m.yaw = f.face * RIGHT; m.group.who = m; return m.group; }, (o, f) => {
      const m = o.who; let q, y = f.step || 0; if (f.kind === 'flyer') { const flap = Math.sin(f.t * 11); q = { legs: [.35 + flap * .05, .5, .55, .7], arm: f.dive > 0 ? -1.5 : -.4, far: f.dive > 0 ? -1.5 : .2, lean: f.dive > 0 ? .7 : .28 }; m.wings[0].rotation.y = .25 + flap * .5; m.wings[1].rotation.y = -.25 - flap * .5; m.flames.scale.y = .8 + Math.random() * .5; y = -6; }
      else if (f.wind > 0) q = f.kind === 'brute' ? { ...stand(f.t), arm: -2.7, far: -2.7, lean: -.2, quick: 9 } : { ...stand(f.t), arm: -1.45, fore: -.05, far: -1.15, farfore: -.5 }; else if (f.kind === 'brute' && f.wait > .75) q = { ...stand(f.t), arm: -.8, far: -.8, lean: .45, quick: 34 }; else { q = f.vx ? walk(f.phase * .8, f.kind === 'brute' ? .8 : .8) : stand(f.t); if (f.kind === 'soldier') Object.assign(q, { arm: -.62, fore: -.62, far: -.85, farfore: -.8 }); }
      m.set(q, dt); m.face(f.face * RIGHT, dt); m.flash(f.hurt > 0); put(o, { x: f.x, y: f.y + y }, 0); if (m.gun) m.gun.rotation.x = Math.PI / 2 + (f.wind > 0 ? 0 : .2);
      if (f.wind > 0) { const [sx, sy] = stage.spot(f.x, f.y - f.high * (f.kind === 'brute' ? 1.15 : 1) - 22); text(g, '!', sx, sy, 30, { font: HEAD, color: '#e2503c', halo: '#fdf7e6' }); }
    });
    shots(this.shots, (q) => build((b) => { if (q.mine) for (let i = 0; i < 3; i++) b.ring(save.has.ray ? '#ffe08a' : '#8ff0ea', 0, 0, -i * 10, 9 - i * 2, 1.7); else b.ball('#ffb35c', 0, 0, 0, 5, { s: [1, 1, 2] }); }, { line: null, material: GLOW, shadow: false }), (m, q) => { put(m, q, 12); m.lookAt(q.x + q.vx, -q.y - q.vy, 12); });
    this.dust.show(this.bits);
    let pose; if (!p.floor) pose = leap(p.vy < 0); else if (Math.abs(p.vx) > 12) pose = walk(p.phase * (save.ate.dinner ? .92 : 1)); else pose = stand(p.t); const aim = p.shot > 0 && !this.mining, who = this.who;
    if (this.mining) { const a = (p.swing || 0) % 1; pose.arm = a < .7 ? -2.5 + a * .3 : -.95; pose.fore = a < .7 ? -.6 : -.15; pose.far = pose.arm * .8; pose.lean = a < .7 ? -.05 : .2; pose.quick = 30; } else if (aim) { pose.arm = -Math.PI / 2 + p.aim - (pose.lean || 0); pose.fore = 0; pose.quick = 40; pose.nod = p.aim * .4; }
    who.set(pose, dt); who.face(p.face * (aim || this.mining ? 1.5 : RIGHT), dt); who.group.position.set(p.x, -(p.y + (p.step || 0)), 0); who.group.visible = !(p.safe > 0 && !this.over && Math.floor(p.safe * 14) % 2); this.gun.visible = aim; this.pick.visible = !!this.mining;
    stage.render(s.scene);
    if (this.mining) { const o = this.mining, k = o.work / .8, [x, y] = stage.spot((o.x + p.x) / 2, p.y - 150); box(g, x - 26, y, 52, 9, '#fdf7e6', 4, 2); g.fillStyle = GOODS[o.kind].color; g.fillRect(x - 23.5, y + 2.5, 47 * k, 4); }
  }
}
