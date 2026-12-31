// Out on the ground: walking, jumping, mining and fighting. Scrolls sideways and up and down.
import { CELL, WORLDS, GOODS, ARTIFACTS } from './levels.js';
import { art, frankie, stand, walk, walker, winged, text, box, ink, hatch, HEAD, INK, dice } from './art.js';
import { Terrain, backdrop } from './terrain.js';
import { input } from './input.js';
import { play } from './audio.js';
export const GRAVITY = 900, JUMP = 432, HALF = 11, HIGH = 80;
const terrains = new Map();
export const save = { world: 0, cash: 0, goods: {}, hp: 5, max: 5, has: {}, ate: {}, taken: {}, beaten: {}, been: {} };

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
    if (!terrains.has(this.id)) terrains.set(this.id, new Terrain(l)); this.ground = terrains.get(this.id);
    this.shipX = l.ship * CELL; this.shipY = l.top[l.ship] * CELL; this.dinerX = l.diner * CELL; this.dinerY = l.diner ? l.top[l.diner] * CELL : 0;
    const x = from === 'diner' ? this.dinerX : this.shipX + 34; this.p = { x, y: l.top[Math.floor(x / CELL)] * CELL, vx: 0, vy: 0, half: HALF, high: HIGH, floor: true, face: 1, t: 0, phase: 0, cool: 0, safe: 0, aim: 0, shot: 0, jumps: 0, coyote: 0, wish: 0, down: 0 };
    this.ore = l.ore.map(([cx, cy, kind], i) => ({ id: `${this.id}o${i}`, x: (cx + .5) * CELL, y: l.floor(cx, cy), kind, left: kind === 'red' ? 2 : 3, work: 0, seed: i })).filter((o) => !save.taken[o.id]);
    this.crates = l.crates.map(([cx, cy], i) => ({ id: `${this.id}c${i}`, x: (cx + .5) * CELL, y: l.floor(cx, cy) })).filter((o) => !save.taken[o.id]);
    this.finds = l.artifacts.map(([cx, cy, kind]) => ({ x: (cx + .5) * CELL, y: l.floor(cx, cy), kind })).filter((o) => !save.has[o.kind]);
    this.foes = l.foes.map(([kind, cx, cy], i) => { const y = kind === 'flyer' ? cy * CELL : l.floor(cx, cy); return { id: `${this.id}f${i}`, kind, x: (cx + .5) * CELL, y, hx: (cx + .5) * CELL, hy: y, vx: 0, vy: 0, half: kind === 'brute' ? 24 : 13, high: kind === 'brute' ? 104 : 84, hp: { soldier: 3, flyer: 2, brute: 9 }[kind], face: -1, t: i * 1.3, wait: 1, hurt: 0, wind: 0 }; }).filter((f) => !save.beaten[f.id]);
    this.shots = []; this.bits = []; this.loot = []; this.cam = { x: this.p.x, y: this.p.y - 50 }; this.t = 0; this.back = null; this.prompt = null; this.dark = 0;
  }
  under(x, y) { const c = Math.floor(x / CELL); return c >= 0 && c < this.l.w && y / CELL > this.l.top[c] + 1; }
  near() {
    const p = this.p, close = (o, r = 34) => Math.abs(o.x - p.x) < r && Math.abs(o.y - p.y) < 40; if (!p.floor) return null; let o;
    if (o = this.finds.find((f) => close(f))) return ['TAKE', () => this.take(o)];
    if (o = this.crates.find((f) => close(f))) return ['OPEN', () => this.open(o)];
    if (o = this.ore.find((f) => close(f))) return ['MINE', null, o];
    if (Math.abs(p.x - this.shipX) < 60 && Math.abs(p.y - this.shipY) < 30) return ['BOARD', () => { play('door'); this.g.go('ship', { at: 'airlock' }); }];
    if (this.dinerX && Math.abs(p.x - this.dinerX) < 40 && Math.abs(p.y - this.dinerY) < 30) return ['ENTER', () => { play('door'); this.g.go('diner'); }];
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
    const tx = p.x + p.face * 34, ty = p.y - 46 + (input.y > .6 && !p.thin && !p.vx ? 90 : 0) + Math.max(-50, Math.min(90, p.vy * .14)); this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 4.5); this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 6);
    this.dark += ((this.under(p.x, p.y - 40) ? 1 : 0) - this.dark) * Math.min(1, dt * 3);
  }
  goal() {
    if (!this.dinerX) return !save.been[1] ? (Object.values(save.goods).some(Boolean) ? 'Board the ship, sit at the wheel and fly up' : 'Mine what you can, then fly to World 2') : 'Fly back to World 2 for the diner';
    if (!save.ate.breakfast) return 'Find the diner: sell your haul and order breakfast'; if (!save.has.jump) return 'There is an artifact deep under the mesa'; if (!save.has.ray) return 'Another artifact lies high above the mesa'; return 'Two artifacts found. Lunch and dinner next?';
  }
  draw(g, W, H, zoom, dpr, mid) {
    const l = this.l, L = l.look, p = this.p, z = zoom, ground = l.top[l.ship] * CELL, half = W / 2 / z; const cx = Math.max(half - 40, Math.min(l.w * CELL - half + 40, this.cam.x)), cy = this.cam.y; if (!this.back || this.backZ !== z) { this.back = backdrop(l, z * dpr); this.backZ = z; }
    this.back.behind(g, W, H, cx, cy, z, ground, this.t, WORLDS[1 - this.id]);
    g.save(); g.translate(W / 2, H * mid); g.scale(z, z); g.translate(-cx, -cy); const x0 = cx - half, x1 = cx + half, y0 = cy - H * mid / z, y1 = cy + H * (1 - mid) / z, on = (x, r = 60) => x > x0 - r && x < x1 + r;
    if (on(this.shipX, 330)) { g.drawImage(art['ship-land'], this.shipX - 290, this.shipY - 283, 580, 285); box(g, this.shipX - 22, this.shipY - 128, 44, 74, '#d49a58', 9, 2.4); g.beginPath(); g.arc(this.shipX, this.shipY - 92, 9, 0, 7); g.moveTo(this.shipX - 9, this.shipY - 92); g.lineTo(this.shipX + 9, this.shipY - 92); ink(g, 1.8); g.beginPath(); for (const s of [-15, 15]) { g.moveTo(this.shipX + s, this.shipY - 54); g.lineTo(this.shipX + s, this.shipY); } for (let y = 8; y < 54; y += 10) { g.moveTo(this.shipX - 15, this.shipY - y); g.lineTo(this.shipX + 15, this.shipY - y); } ink(g, 2.6); }
    if (this.dinerX && on(this.dinerX, 260)) diner(g, this.dinerX, this.dinerY, this.t);
    for (const [cx, cy, s] of l.signs) { const x = cx * CELL, y = l.floor(cx, cy); if (!on(x)) continue; box(g, x - 3, y - 66, 6, 66, '#7a5236'); g.beginPath(); g.moveTo(x - 36, y - 80); g.lineTo(x + 28, y - 80); g.lineTo(x + 44, y - 67); g.lineTo(x + 28, y - 54); g.lineTo(x - 36, y - 54); g.closePath(); g.fillStyle = '#f0dcae'; g.fill(); ink(g, 2.2); text(g, s, x, y - 66.5, 18, { font: HEAD }); }
    this.ground.draw(g, x0, y0, x1, y1, Math.min(2.2, Math.max(1, z * dpr)));
    for (const o of this.ore) if (on(o.x)) crystal(g, o.x, o.y, o, this.t); for (const o of this.crates) if (on(o.x)) crate(g, o.x, o.y); for (const o of this.finds) if (on(o.x)) relic(g, o.x, o.y, o.kind, this.t);
    for (const o of this.loot) nugget(g, o.x, o.y - 6 + Math.sin(this.t * 5 + o.x) * 1.5, o.kind);
    for (const f of this.foes) if (on(f.x, 90)) { const hit = f.hurt > 0, y = f.y - (f.step || 0) * -1; if (f.kind === 'flyer') winged(g, f.x, f.y + 6, 92, f.face, f.t, hit); else { if (f.kind === 'soldier') walker(g, 'soldier', f.x, y + 2, 92, f.face, .625, 84, f.vx ? f.phase : 0, { hit }); else walker(g, 'brute', f.x, y + 2, 116, f.face, .675, 100, f.vx ? f.phase : 0, { hit, lean: f.wind > 0 ? -.16 + (.6 - f.wind) * .1 : f.wait > .8 ? .2 : 0 }); if (f.wind > 0) text(g, '!', f.x, f.y - f.high - 24, 28, { font: HEAD, color: '#e2503c', halo: '#fdf7e6' }); } }
    let pose; if (!p.floor) pose = { legs: p.vy < 0 ? [-.9, 1.2, .25, .5] : [-.45, .5, .3, .5], arm: -.7, far: .6, aim: null }; else if (Math.abs(p.vx) > 12) pose = walk(p.phase * (save.ate.dinner ? .92 : 1)); else pose = stand(p.t);
    if (this.mining) { const s = (p.swing || 0) % 1; pose.tool = true; pose.arm = s < .7 ? -2.3 + s * .3 : -1.0; pose.lean = s < .7 ? -.04 : .12; } else if (p.shot > 0) pose.aim = p.aim;
    if (!(p.safe > 0 && !this.over && Math.floor(p.safe * 14) % 2)) frankie(g, p.x, p.y + (p.step || 0) + 1, p.face, pose);
    if (this.mining) { const o = this.mining, k = o.work / .8; box(g, o.x - 20, o.y - 52, 40, 7, '#fdf7e6', 3, 1.8); g.fillStyle = GOODS[o.kind].color; g.fillRect(o.x - 18, o.y - 50, 36 * k, 3.2); }
    for (const s of this.shots) { const a = Math.atan2(s.vy, s.vx); g.save(); g.translate(s.x, s.y); g.rotate(a); if (s.mine) { for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(-i * 9, 0, 3, 8 - i * 1.6, 0, 0, 7); ink(g, 3.6, '#0e4a52'); ink(g, 2, save.has.ray ? '#ffe08a' : '#8ff0ea'); } } else { g.beginPath(); g.ellipse(0, 0, 9, 4, 0, 0, 7); g.fillStyle = '#ffb35c'; g.fill(); ink(g, 1.8, '#8c2f22'); } g.restore(); }
    for (const b of this.bits) { g.globalAlpha = Math.min(1, b.t * 3); g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
    if (this.dark > .02) { const sx = (p.x - cx) * z + W / 2, sy = (p.y - 46 - cy) * z + H * mid, q = g.createRadialGradient(sx, sy, 50 * z, sx, sy, 270 * z); q.addColorStop(0, 'rgba(12,8,20,0)'); q.addColorStop(1, `rgba(12,8,20,${.72 * this.dark})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  }
}
export function crystal(g, x, y, o, t) {
  const c = GOODS[o.kind].color, r = dice(o.seed * 9 + 3), n = 2 + o.left; g.save(); g.translate(x, y);
  if (o.kind === 'copper') { g.beginPath(); g.moveTo(-22, 2); g.lineTo(-17, -15); g.lineTo(-4, -23); g.lineTo(12, -19); g.lineTo(22, 2); g.closePath(); g.fillStyle = '#7d5a48'; g.fill(); ink(g, 2.4); for (let i = 0; i < n * 2; i++) { g.beginPath(); g.ellipse(-13 + r() * 26, -4 - r() * 12, 3 + r() * 3, 2 + r() * 2, r(), 0, 7); g.fillStyle = c; g.fill(); ink(g, 1.3); } }
  else for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .36 + r() * .1, h = 24 + r() * 18; g.save(); g.translate((i - (n - 1) / 2) * 8, 2); g.rotate(a); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-7, -h * .7); g.lineTo(0, -h); g.lineTo(6, -h * .72); g.lineTo(5, 0); g.closePath(); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(-6, -1); g.lineTo(-7, -h * .7); g.lineTo(0, -h); g.lineTo(-1, -1); g.fillStyle = '#ffffff66'; g.fill(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-7, -h * .7); g.lineTo(0, -h); g.lineTo(6, -h * .72); g.lineTo(5, 0); g.moveTo(0, -h); g.lineTo(-1, 0); ink(g, 1.9); g.restore(); }
  const s = (t * .7 + o.seed * .37) % 1; if (s < .3) { const k = Math.sin(s / .3 * 3.14) * 6; g.beginPath(); g.moveTo(7 - k, -26); g.lineTo(7 + k, -26); g.moveTo(7, -26 - k); g.lineTo(7, -26 + k); ink(g, 1.8, '#fff8dd'); } g.restore();
}
function crate(g, x, y) { box(g, x - 17, y - 28, 34, 28, '#b98a52'); hatch(g, x - 17, y - 28, 34, 28); g.beginPath(); g.moveTo(x - 17, y - 20); g.lineTo(x + 17, y - 20); g.moveTo(x - 17, y - 8); g.lineTo(x + 17, y - 8); g.moveTo(x - 12, y - 28); g.lineTo(x - 12, y); g.moveTo(x + 12, y - 28); g.lineTo(x + 12, y); ink(g, 1.5); }
export function nugget(g, x, y, kind) { g.beginPath(); if (kind === 'supplies') g.roundRect(x - 6, y - 7, 12, 13, 3); else { g.moveTo(x, y - 8); g.lineTo(x + 7, y - 1); g.lineTo(x + 3, y + 6); g.lineTo(x - 4, y + 6); g.lineTo(x - 7, y - 1); g.closePath(); } g.fillStyle = GOODS[kind].color; g.fill(); ink(g, 1.8); g.beginPath(); g.moveTo(x - 3, y - 2); g.lineTo(x + 1, y - 5); ink(g, 1.3, '#fff8dd'); }
function relic(g, x, y, kind, t) {
  box(g, x - 16, y - 16, 32, 16, '#cdb98c', 2); hatch(g, x - 16, y - 16, 32, 16); const h = y - 42 + Math.sin(t * 2) * 3, c = kind === 'jump' ? '#7fe3e0' : '#ffd36b'; const q = g.createRadialGradient(x, h, 2, x, h, 46); q.addColorStop(0, c + 'cc'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - 46, h - 46, 92, 92);
  g.save(); g.translate(x, h); g.beginPath(); g.moveTo(0, -17); g.lineTo(13, 0); g.lineTo(0, 17); g.lineTo(-13, 0); g.closePath(); g.fillStyle = '#3a4046'; g.fill(); ink(g, 2.4); g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fillStyle = c; g.fill(); ink(g, 1.4); for (let i = 0; i < 2; i++) { g.save(); g.rotate(t * (i ? 1 : -1) * .8 + i); g.beginPath(); g.ellipse(0, 0, 25, 8, 0, 0, 7); ink(g, 1.6, c); g.restore(); } g.restore();
}
export function diner(g, x, y, t) { // the outside of a diner
  const w = 340, h = 122, l = x - w / 2, top = y - h; g.save(); box(g, l + 8, y - 10, w - 16, 11, '#6f6a70');
  const q = g.createLinearGradient(0, top, 0, y); q.addColorStop(0, '#eef1ec'); q.addColorStop(.45, '#aebbbd'); q.addColorStop(.55, '#dfe6e2'); q.addColorStop(1, '#8d9a9f'); g.beginPath(); g.roundRect(l, top, w, h - 8, [44, 44, 12, 12]); g.fillStyle = q; g.fill(); ink(g, 3); box(g, l + 3, top + 77, w - 6, 13, '#c2432f', 0, 2); g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(l + 5, top + 95 + i * 5); g.lineTo(l + w - 5, top + 95 + i * 5); } ink(g, 1.2);
  for (let i = 0; i < 6; i++) { if (i === 2 || i === 3) continue; const a = l + 22 + i * 51 + (i > 3 ? 4 : 0); box(g, a, top + 26, 42, 42, '#ffdf8e', 6, 2.4); g.beginPath(); g.moveTo(a + 6, top + 52); g.lineTo(a + 24, top + 30); g.moveTo(a + 14, top + 56); g.lineTo(a + 34, top + 32); ink(g, 2, '#fff6d6'); g.fillStyle = '#7a3a35'; g.fillRect(a + 1, top + 58, 40, 9); }
  box(g, x - 25, y - 92, 50, 84, '#c2432f', 6, 2.6); box(g, x - 17, y - 84, 34, 40, '#ffdf8e', 14, 2); box(g, x + 11, y - 40, 5, 12, '#e8d9a8', 2, 1.4); box(g, x - 32, y - 8, 64, 8, '#a9a3a0', 0, 2);
  const lit = Math.sin(t * 9) > -.96; box(g, x - 78, top - 58, 156, 44, '#26323a', 10, 3); g.beginPath(); for (const s of [-50, 50]) { g.moveTo(x + s, top - 14); g.lineTo(x + s, top + 2); } ink(g, 5); if (lit) { g.shadowColor = '#5ff0e4'; g.shadowBlur = 16; } text(g, 'DINER', x, top - 35, 36, { font: HEAD, color: lit ? '#b8fff6' : '#4d7a7a' }); g.shadowBlur = 0; g.beginPath(); g.roundRect(x - 73, top - 53, 146, 34, 7); ink(g, 2, lit ? '#ff8a6a' : '#7a443a'); g.restore();
}
