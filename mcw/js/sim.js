// The rules. Nothing here draws or makes a sound: it moves things and lists what happened in `events`.
import { FH, LAST, EXTEND, KINDS, makeLayout, secretLayout, roster, rng } from './levels.js';

export const G = 26, JUMP = 12.1, RUN = 4.5, HW = 0.34, TALL = 0.95, BR = 0.56;
export const HURRY = 45, CHASE = 65, LIFE = 14, FIRE_CD = 5, BOSS_HP = 60;
export const FOODS = [['cherry', 500], ['orange', 700], ['melon', 1000], ['burger', 2000], ['cake', 4000], ['sundae', 8000]];
export const ITEMS = ['long', 'quick', 'rapid', 'shoes', 'freeze', 'quake', 'shield'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sgn = (v) => (v < 0 ? -1 : 1), hyp = Math.hypot;

export class Game {
  constructor({ land = true, level = 1, seed = (Math.random() * 1e9) | 0, superMode = false } = {}) {
    this.r = rng(seed); this.land = land; this.level = level; this.id = 1; this.events = [];
    this.unbroken = level === 1;      // no life lost since the very first room
    this.superMode = superMode; this.credits = 0; this.score = 0; this.nextLife = 50000;
    this.word = Array(6).fill(false);
    this.p = { id: this.id++, x: 0, y: 0, vx: 0, vy: 0, face: 1, on: 0, lives: 3, inv: 0, dead: 0, cool: 0, ride: null, fireCd: 0, hw: HW, long: 0, quick: 0, rapid: 0, shoes: 0, shield: 0, puff: 0 };
    this.enter(level);
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  setState(s) { this.state = s; this.st = 0; }

  // ---------------------------------------------------------------- rooms
  enter(level, from = null) {
    this.level = level; this.prev = from;
    this.w = this.room(makeLayout(level, this.land));
    const kinds = roster(level);
    this.w.enemies = kinds.map((k, i) => this.makeEnemy(k, i, kinds.length));
    if (level === LAST) this.makeBoss();
    if ([20, 30, 40].includes(level) && this.unbroken) this.w.door = { id: this.id++, ...this.spot(0.72), kind: 'secret' };
    if (level === 50 && this.unbroken) this.w.door = { id: this.id++, ...this.spot(0.72), kind: 'warp' };
    if (from) { this.setState('scroll'); this.p.from = [this.p.x, this.p.y]; this.p.ride = null; this.emit('scroll'); } else this.arrive();
  }
  room(map) { return { map, enemies: [], bubbles: [], shots: [], foods: [], flames: [], streams: [], bolts: [], waves: [], chaser: null, boss: null, door: null, waffle: null, t: 0, hurry: false, freeze: 0, waveUsed: false, nextItem: 7 + this.r() * 6, items: 0, nextLetter: 14 + this.r() * 14, nextElement: 6, combos: 0 }; }
  arrive() {
    const p = this.p; Object.assign(p, { x: this.w.map.start.x, y: 0, vx: 0, vy: 0, on: 0, face: 1, ride: null, dead: 0, inv: 1.5, cool: 0 });
    this.setState('intro'); this.emit('stage', { level: this.level, boss: !!this.w.boss });
  }
  // a place to stand: v picks how far up
  spot(v, clear = 1) {
    const m = this.w.map, up = m.floors.map((f, i) => [i, f.segs]).filter(([i, s]) => i > 0 && s.length);
    if (!up.length) return { x: 0, y: 0 };
    const [f, segs] = up[clamp(Math.floor(v * up.length), 0, up.length - 1)], s = segs[Math.floor(this.r() * segs.length)];
    const pad = Math.min(clear, (s[1] - s[0]) / 2);
    return { x: s[0] + pad + this.r() * (s[1] - s[0] - pad * 2), y: f * FH };
  }
  makeEnemy(kind, i, n) {
    const K = KINDS[kind], at = this.spot(n < 2 ? 0.7 : 0.3 + (0.69 * (i + this.r() * 0.5)) / n), pace = 1 + Math.min(0.5, this.level * 0.006);
    const a = this.r() * 6.28;
    return { id: this.id++, kind, x: at.x, y: at.y + (K.fly ? 0.5 : 0), vx: 0, vy: 0, dir: this.r() < 0.5 ? -1 : 1, on: Math.round(at.y / FH), hw: 0.36, pace, state: 'free', angry: false, mad: false, t: this.r() * 9, turn: 1 + this.r() * 2, cd: 2 + this.r() * 3, tele: 0, dx: Math.cos(a) < 0 ? -0.7 : 0.7, dy: Math.sin(a) < 0 ? -0.7 : 0.7 };
  }
  makeBoss() { this.w.boss = { id: this.id++, x: this.w.map.half - 2.2, y: this.w.map.H * 0.55, vx: -2.4, vy: 1.6, r: 1.25, hp: BOSS_HP, max: BOSS_HP, dir: -1, state: 'roam', t: 0, cd: 2.5, tele: 0, hurt: 0, kind: 0, act: 0 }; }

  // turning the phone: same room, other shape. Everyone keeps roughly the same place.
  turn(land) {
    if (land === this.land) return;
    const old = this.w.map; this.land = land; this.prev = null;
    const m = (this.w.map = old.secret ? secretLayout(land, this.level) : makeLayout(this.level, land)), w = this.w;
    const move = (o, stand) => {
      o.x = clamp((o.x / old.half) * m.half, -m.half + 0.6, m.half - 0.6);
      if (!stand) { o.y = clamp((o.y / old.H) * m.H, 0.2, m.H - 1); return; }
      let f = clamp(Math.round((o.y / old.H) * m.n), 0, m.n - 1); while (f > 0 && !m.floors[f].segs.length) f--;
      const s = m.floors[f].segs.slice().sort((a, b) => out(a, o.x) - out(b, o.x))[0];
      o.x = clamp(o.x, s[0] + 0.5, s[1] - 0.5); o.y = f * FH; o.vy = 0; o.on = f;
    };
    const out = (s, x) => Math.max(s[0] - x, x - s[1], 0);
    this.p.ride = null; move(this.p, true); this.p.inv = Math.max(this.p.inv, 1.5);
    for (const e of w.enemies) move(e, !KINDS[e.kind].fly && e.state === 'free');
    for (const b of w.bubbles) { move(b); if (b.foe) { b.foe.x = b.x; b.foe.y = b.y; } }
    for (const o of w.foods) move(o, true);
    if (w.door) move(w.door, true); if (w.waffle) Object.assign(w.waffle, { x: 0, y: FH + 1 }); if (w.boss) move(w.boss); if (w.chaser) move(w.chaser);
    w.shots = []; w.flames = []; w.streams = []; w.bolts = [];
    if (this.state === 'scroll') this.arrive();
  }

  // ---------------------------------------------------------------- moving about
  over(f, x, hw) { const F = this.w.map.floors[f]; return !!F && F.segs.some((s) => x + hw * 0.7 > s[0] && x - hw * 0.7 < s[1]); }
  // falling, landing on platforms from above, and wrapping from the holes in the floor to the roof
  body(b, dt, g = G) {
    const m = this.w.map, y0 = b.y;
    b.hit = false;
    b.x += b.vx * dt;
    if (Math.abs(b.x) > m.half - b.hw) { b.x = sgn(b.x) * (m.half - b.hw); b.hit = true; }
    if (b.on >= 0 && b.vy <= 0 && !this.over(b.on, b.x, b.hw)) b.on = -1;
    if (b.on >= 0 && b.vy <= 0) { b.y = b.on * FH; b.vy = 0; return; }
    b.on = -1; b.vy = Math.max(b.vy - g * dt, -10); b.y += b.vy * dt;
    if (b.vy > 0 && b.y > m.H - TALL) { b.y = m.H - TALL; b.vy = 0; }
    if (b.vy <= 0) for (let f = m.n - 1; f >= 0; f--) { const top = f * FH; if (y0 >= top - 0.001 && b.y <= top && this.over(f, b.x, b.hw)) { b.y = top; b.fell = -b.vy; b.vy = 0; b.on = f; break; } }
    if (b.y < -1.5) { b.y = m.H + 0.2; b.wrapped = true; }
  }

  // ---------------------------------------------------------------- every tick
  update(dt, inp = {}) {
    this.st += dt;
    const w = this.w, p = this.p;
    this.combo = this.combo || null;
    switch (this.state) {
      case 'scroll': {
        const k = Math.min(1, this.st / 1.5), e = k * k * (3 - 2 * k);
        p.x = p.from[0] + (w.map.start.x - p.from[0]) * e; p.y = p.from[1] + (1.2 - p.from[1]) * e;
        if (k >= 1) { this.prev = null; this.arrive(); }
        return;
      }
      case 'intro': if (this.st > 1.3) this.setState('play'); return;
      case 'continue': if (this.st > 10) { this.setState('over'); this.emit('over'); } return;
      case 'over': case 'won': return;
    }
    w.t += dt; w.freeze = Math.max(0, w.freeze - dt);
    this.player(dt, inp);
    if (this.w !== w) return;            // went through a doorway
    this.bubbles(dt); this.attacks(dt);
    if (this.state === 'play') {
      if (!w.freeze) for (const e of w.enemies) this.enemy(e, dt);
      this.dying(dt);
      if (w.boss) this.boss(w.boss, dt);
      if (!w.map.secret) { this.shots(dt); this.pressure(dt); this.arrivals(dt); }
      this.touch();
    }
    this.food(dt); this.doors();
    if (this.w !== w || this.state !== 'play' && this.state !== 'clear') return;
    if (this.state === 'play' && !w.map.secret && !w.boss && !w.enemies.length && !p.dead) this.cleared();
    if (this.state === 'clear' && (this.st > 7 || (this.st > 2.2 && !w.foods.length))) this.next();
  }
  cleared(quick = false) {
    const w = this.w;
    this.setState('clear'); w.chaser = null; w.shots = []; w.flames = []; w.door = null;
    // bubbles still drifting about turn into fruit
    if (!quick) for (const b of w.bubbles) if (b.solid) w.foods.push(this.drop('berry', 300, b.x, b.y, 0, 2));
    w.bubbles = []; this.p.ride = null; this.emit('clear', { extend: quick });
  }
  next(to = this.level + 1) { this.enter(Math.min(LAST, to), this.w.map); }

  // ---------------------------------------------------------------- Morgan
  player(dt, inp) {
    const p = this.p, w = this.w;
    p.inv = Math.max(0, p.inv - dt); p.cool -= dt; p.puff = Math.max(0, p.puff - dt); p.shield = Math.max(0, p.shield - dt); p.fireCd = Math.max(0, p.fireCd - dt);
    if (p.dead) {
      p.dead -= dt; p.vy -= G * 0.6 * dt; p.y = Math.max(-3, p.y + p.vy * dt);
      if (p.dead <= 0) { p.dead = 0; if (p.lives <= 0) { p.dead = 0.0001; this.setState('continue'); this.emit('continue'); } else this.revive(); }
      return;
    }
    const x = inp.x || 0, run = RUN * (p.shoes ? 1.35 : 1);
    if (x) p.face = sgn(x);
    p.vx += clamp(x * run - p.vx, -40 * dt, 40 * dt);
    if (p.ride) {
      const b = p.ride;
      if (!w.bubbles.includes(b) || Math.abs(b.x - p.x) > 0.62 + HW * 0.4) { p.ride = null; p.on = -1; p.vy = 0; }
      else { p.x = clamp(p.x + (p.vx + b.vx) * dt, -w.map.half + HW, w.map.half - HW); p.y = b.y + 0.48; p.vy = 0; p.on = -1; }
    }
    const y0 = p.y;
    if (inp.jump && (p.on >= 0 || p.ride)) { p.vy = JUMP; p.on = -1; if (p.ride) p.ride.dip = 0.3; p.ride = null; this.emit('jump'); }
    // down: drop through the ledge to the one below (the ground is solid)
    else if (inp.drop && p.on > 0) { p.y -= 0.06; p.vy = -2; p.on = -1; this.emit('dropdown'); }
    if (!p.ride) {
      const air = p.on < 0; this.body(p, dt); if (air && p.on >= 0 && p.fell > 5) this.emit('land', { x: p.x, y: p.y });
      if (p.wrapped) { p.wrapped = false; this.emit('wrap'); }
      // coming down on an empty bubble: ride it
      if (p.vy < 0) for (const b of w.bubbles) if (b.solid && !b.foe && !b.cargo && !b.letter && !b.element && Math.abs(b.x - p.x) < 0.7 && y0 >= b.y + 0.3 && p.y <= b.y + 0.5) { p.ride = b; p.y = b.y + 0.48; p.vy = 0; this.emit('ride'); break; }
    }
    if (inp.fire && p.cool <= 0 && w.bubbles.filter((b) => !b.letter && !b.element).length < 22) {
      p.cool = p.rapid ? 0.16 : 0.3; p.puff = 0.2;
      w.bubbles.push({ id: this.id++, x: clamp(p.x + p.face * 0.3, -w.map.half + BR, w.map.half - BR), y: p.y + 0.5, x0: p.x, dir: p.face, v: p.quick ? 16 : 11, range: p.long ? 5.6 : 3.4, solid: false, t: 0, life: LIFE, vx: 0, vy: 0, touch: 0, foe: null });
      this.emit('blow', { x: p.x, y: p.y });
    }
    if (this.superMode && inp.super && p.fireCd <= 0) this.superFire();
    if (this.superMode && inp.wave && !w.waveUsed) this.superWave();
  }
  revive() {
    const p = this.p, w = this.w;
    Object.assign(p, { x: w.map.start.x, y: 0, vx: 0, vy: 0, on: 0, face: 1, inv: 3, ride: null, dead: 0 });
    w.t = 0; w.hurry = false; w.chaser = null; w.shots = []; for (const e of w.enemies) { e.mad = false; e.angry = false; }
    this.emit('revive');
  }
  hurt() {
    const p = this.p;
    if (p.inv > 0 || p.dead || p.shield > 0 || this.state !== 'play') return;
    p.lives--; p.dead = 1.7; p.vy = 7; p.on = -1; p.ride = null; this.unbroken = false;
    Object.assign(p, { long: 0, quick: 0, rapid: 0, shoes: 0 });
    if (this.w.door) this.w.door = null;
    this.w.chaser = null; for (const e of this.w.enemies) { e.angry = false; e.mad = false; }
    this.emit('die', { x: p.x, y: p.y });
  }
  insertCoin() {
    if (this.state !== 'continue') return;
    this.credits++; this.p.lives = 3; this.p.dead = 0; this.setState('play'); this.revive(); this.emit('coin');
  }
  add(pts, x, y, big) {
    this.score += pts; if (x !== undefined) this.emit('points', { pts, x, y, big });
    if (this.score >= this.nextLife) { this.nextLife += this.nextLife < 100000 ? 100000 : 200000; this.oneUp(); }
  }
  oneUp() { this.p.lives++; this.emit('life', { x: this.p.x, y: this.p.y }); }

  // ---------------------------------------------------------------- Super Mode's two weapons
  superFire() {
    const p = this.p, m = this.w.map; p.fireCd = FIRE_CD; p.puff = 0.5;
    const to = p.face * m.half; this.w.bolts.push({ id: this.id++, kind: 'super', x: p.x, y: p.y + 0.5, dir: p.face, to, t: 0, len: 0.55, high: 0.75, group: this.group(), hit: false }); this.emit('superfire', { x: p.x, y: p.y });
  }
  superWave() {
    const p = this.p; this.w.waveUsed = true;
    this.w.waves.push({ id: this.id++, x: p.x, y: p.y + 0.5, r: 0.4, group: this.group(), hit: false }); this.emit('wave', { x: p.x, y: p.y });
  }

  // ---------------------------------------------------------------- bubbles
  bubbles(dt) {
    const w = this.w, m = w.map, p = this.p, roof = m.H - 0.95;
    for (const b of w.bubbles) {
      b.t += dt; b.dip = Math.max(0, (b.dip || 0) - dt);
      if (b.pop > 0) { b.pop -= dt; if (b.pop <= 0) b.gone = true; continue; }
      if (!b.solid) {
        // still being blown: anything in the way is caught
        const px = b.x; b.x += b.dir * b.v * dt;
        const edge = m.half - BR; if (Math.abs(b.x) > edge) { b.x = sgn(b.x) * edge; b.solid = true; }
        if (Math.abs(b.x - b.x0) >= b.range) b.solid = true;
        const lo = Math.min(px, b.x) - 0.62, hi = Math.max(px, b.x) + 0.62;
        const e = w.enemies.find((q) => q.state === 'free' && q.x > lo && q.x < hi && Math.abs(q.y + 0.45 - b.y) < 0.85);
        if (e) { this.trap(b, e); continue; }
        const s = w.shots.find((q) => q.x > lo - 0.1 && q.x < hi + 0.1 && Math.abs(q.y - b.y) < 0.75);
        if (s) { w.shots.splice(w.shots.indexOf(s), 1); b.cargo = s.kind; b.solid = true; b.life = 8; this.emit('catch', { x: b.x, y: b.y }); }
        if (w.boss && w.boss.state !== 'caught' && hyp(w.boss.x - b.x, w.boss.y - b.y) < w.boss.r + 0.4) { this.hitBoss(1); this.pop(b); }
        continue;
      }
      // floating: up, carried by the air, then loitering under the roof
      const f = clamp(Math.floor(b.y / FH), 0, m.n), g = m.gather.reduce((a, v) => (Math.abs(v - b.x) < Math.abs(a - b.x) ? v : a), m.gather[0]);
      const at = b.y > roof - 1.2, load = p.ride === b, lid = load ? Math.min(roof, m.H - TALL - 0.55) : roof;
      let ax = at ? clamp((g + Math.sin(b.id * 2.4) * 0.5 - b.x) * 0.9, -0.9, 0.9) : m.cur[f] || 0;
      let ay = b.letter || b.element ? 1.0 : load ? 0.95 : 1.35; if (b.dip) ay -= 3;
      if (b.y > lid) ay = -0.8; else if (lid - b.y < 0.25) ay = (lid - b.y) * 3 + Math.sin(b.t * 2 + b.id) * 0.15;
      for (const o of w.bubbles) if (o !== b && o.solid) { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy); if (d < 0.98) { const q = (0.98 - d) * 5; ax += (d ? dx / d : 1) * q; ay += (d ? dy / d : 0) * q * 0.7; } }
      b.vx += (ax - b.vx) * Math.min(1, dt * 6); b.vy += (ay - b.vy) * Math.min(1, dt * 6);
      b.x = clamp(b.x + b.vx * dt, -m.half + BR, m.half - BR); b.y += b.vy * dt;
      if (!w.freeze || !b.foe) b.life -= dt;
      if (b.foe) {
        b.foe.x = b.x; b.foe.y = b.y - 0.45;
        if (b.life <= 0) { // out it comes, cross
          const e = b.foe; e.state = 'free'; e.angry = true; e.vy = 0; e.on = -1; e.cd = 1.5; e.tele = 0; b.gone = true; this.emit('escape', { x: b.x, y: b.y });
        }
      } else if (b.life <= 0) { b.gone = true; this.emit('fade', { x: b.x, y: b.y }); }
      if (p.dead || b.gone) continue;
      // touching pops it (standing on an empty one is a ride instead)
      const cx = clamp(b.x, p.x - HW, p.x + HW), cy = clamp(b.y, p.y, p.y + TALL), near = hyp(b.x - cx, b.y - cy) < BR * 0.9;
      if (near && p.ride !== b) {
        const special = b.foe || b.letter || b.element || b.cargo;
        b.touch += dt; if (special || (b.touch > 0.1 && !(p.vy < 0 && p.y > b.y)) || p.vy > 1) this.pop(b);
      } else b.touch = 0;
    }
    if (w.bubbles.some((b) => b.gone)) w.bubbles = w.bubbles.filter((b) => !b.gone);
  }
  trap(b, e) {
    b.solid = true; b.foe = e; b.x = clamp(e.x, -this.w.map.half + BR, this.w.map.half - BR); b.y = e.y + 0.45; b.max = b.life = Math.max(5.5, 9.5 - this.level * 0.04);
    e.state = 'caught'; e.tele = 0; this.emit('trap', { x: b.x, y: b.y });
  }
  group() { return { n: 0 }; }
  // popping one pops the ones touching it, so a cluster goes together
  pop(b, group = this.group()) {
    if (b.pop || b.gone) return;
    b.pop = 0.06;
    const w = this.w; this.emit('pop', { x: b.x, y: b.y, full: !!b.foe });
    if (b.foe) this.defeat(b.foe, group, b.x);
    if (b.cargo) this.add(100, b.x, b.y);
    if (b.letter) this.collect(b); if (b.element) this.element(b);
    if (!b.foe && !b.cargo && !b.letter && !b.element) this.score += 10;
    for (const o of w.bubbles) if (o !== b && o.solid && !o.pop && !o.gone && !o.letter && !o.element && o !== this.p.ride && hyp(o.x - b.x, o.y - b.y) < 1.2) this.pop(o, group);
  }
  defeat(e, group, fromX = this.p.x) {
    if (e.state === 'dying') return;
    group.n++; const n = group.n; e.state = 'dying'; e.group = group; e.rank = n; e.t = 0;
    e.vx = (sgn(e.x - fromX) || 1) * (3 + this.r() * 4); e.vy = 8 + this.r() * 3; e.on = -1; e.wait = 0.45 + this.r() * 0.3;
    this.add(1000 * 2 ** Math.min(6, n - 1), e.x, e.y + 0.5, n > 1); this.emit('popfoe', { x: e.x, y: e.y, n, kind: e.kind });
    if (n >= 2) this.w.nextLetter = Math.min(this.w.nextLetter, 1.2);
  }
  // beaten enemies tumble, and become food where they land
  dying(dt) {
    const w = this.w; let done = false;
    for (const e of w.enemies) if (e.state === 'dying') {
      e.t += dt; const m = w.map;
      if (e.t < e.wait) { e.vy -= G * 0.7 * dt; e.x += e.vx * dt; e.y += e.vy * dt; if (Math.abs(e.x) > m.half - 0.4) { e.x = sgn(e.x) * (m.half - 0.4); e.vx *= -1; } if (e.y > m.H - 1) { e.y = m.H - 1; e.vy = -1; } if (e.y < 0) { e.y = 0; e.vy = 4; } e.on = -1; continue; }
      this.body(e, dt, G * 0.8); if (e.hit) e.vx *= -0.8;
      if (e.on >= 0 || e.t > 4) { if (e.t > 4 && e.on < 0) e.y = Math.max(0, e.y); e.gone = done = true; const tier = clamp(e.group.n - 1 + (this.level > 50 ? 1 : 0), 0, 5), [kind, pts] = FOODS[tier]; w.foods.push(this.drop(kind, pts, e.x, e.y)); this.emit('turned', { x: e.x, y: e.y }); }
    }
    if (done) w.enemies = w.enemies.filter((e) => !e.gone);
  }

  // ---------------------------------------------------------------- food, magic items, letters, special bubbles
  drop(kind, pts, x, y, vx = 0, vy = 3) { return { id: this.id++, kind, pts, x: clamp(x, -this.w.map.half + 0.4, this.w.map.half - 0.4), y: Math.max(0, y), vx, vy, on: -1, hw: 0.3, t: 0, life: 11 }; }
  food(dt) {
    const w = this.w, p = this.p;
    for (const o of w.foods) {
      o.t += dt; if (this.state === 'play') o.life -= dt; if (o.kind !== 'item') this.body(o, dt); else this.body(o, dt);
      if (o.life <= 0) { o.gone = true; continue; }
      if (!p.dead && o.t > 0.25 && Math.abs(o.x - p.x) < 0.72 && o.y < p.y + 1 && o.y + 0.7 > p.y) { o.gone = true; if (o.item) this.magic(o); else { this.add(o.pts, o.x, o.y + 0.5); this.emit('food', { x: o.x, y: o.y, kind: o.kind }); } }
    }
    if (w.foods.some((o) => o.gone)) w.foods = w.foods.filter((o) => !o.gone);
  }
  magic(o) {
    const p = this.p, w = this.w; this.add(500);
    this.emit('item', { kind: o.item, x: o.x, y: o.y });
    if (o.item === 'freeze') w.freeze = 7;
    else if (o.item === 'shield') p.shield = 9;
    else if (o.item === 'quake') { const g = this.group(); for (const e of w.enemies) this.defeat(e, g); for (const b of w.bubbles) if (b.foe) b.gone = true; if (w.boss) this.hitBoss(6); }
    else p[o.item] = 1;
  }
  arrivals(dt) {
    const w = this.w, m = w.map, lvl = this.level;
    if ((w.nextItem -= dt) < 0) {
      w.nextItem = 22; if (w.items++ < 2) {
        const p = this.p, want = ITEMS.filter((k) => !p[k] && !(m.boss && k === 'freeze') && !(k === 'quake' && this.r() < 0.6) && !(k === 'shield' && this.r() < 0.4)), kind = want[Math.floor(this.r() * want.length)] || 'shield';
        const at = this.spot(m.nest && w.items === 1 ? 0.99 : this.r()); const o = this.drop(kind, 500, at.x, at.y + 0.6, 0, 0); o.item = kind; w.foods.push(o); this.emit('appear', { x: at.x, y: at.y });
      }
    }
    const rise = (o) => { const gaps = m.floors[0].gaps, g = gaps.length ? gaps[Math.floor(this.r() * gaps.length)] : null, x = g ? (g[0] + g[1]) / 2 : (this.r() - 0.5) * (m.W - 2); w.bubbles.push({ id: this.id++, x, y: g ? -0.8 : 0.6, solid: true, t: 0, life: 24, vx: 0, vy: 0, touch: 0, foe: null, ...o }); };
    if (!w.boss && (w.nextLetter -= dt) < 0) {
      w.nextLetter = 24 + this.r() * 12;
      const miss = [0, 1, 2, 3, 4, 5].filter((i) => !this.word[i]), i = this.r() < 0.6 && miss.length ? miss[Math.floor(this.r() * miss.length)] : Math.floor(this.r() * 6);
      rise({ letter: EXTEND[i], slot: i });
    }
    if (m.element && (w.nextElement -= dt) < 0) {
      w.nextElement = w.boss ? 3.6 : Math.max(7, 13 - lvl * 0.05);
      if (w.bubbles.filter((b) => b.element).length < (w.boss ? 5 : 3)) rise({ element: m.element === 'all' ? ['fire', 'lightning', 'water'][Math.floor(this.r() * 3)] : m.element });
    }
  }
  collect(b) {
    if (this.word[b.slot]) this.add(500, b.x, b.y); else { this.word[b.slot] = true; this.add(1000); }
    this.emit('letter', { x: b.x, y: b.y, letter: b.letter });
    if (this.word.every(Boolean)) { // an extra life, and straight on to the next room
      this.word.fill(false); this.oneUp(); this.emit('extend'); this.w.enemies = []; this.cleared(true);
    }
  }
  element(b) {
    const w = this.w, group = this.group(); this.emit('element', { kind: b.element, x: b.x, y: b.y });
    if (w.boss && w.boss.state !== 'caught' && hyp(w.boss.x - b.x, w.boss.y - b.y) < 3.4) this.hitBoss(5);
    if (b.element === 'fire') w.flames.push({ id: this.id++, x: b.x, y: b.y, vx: 0, vy: 0, on: -1, hw: 0.3, t: 0, spread: 0, group, boss: false });
    if (b.element === 'water') w.streams.push({ id: this.id++, x: b.x, y: b.y, vx: 0, vy: 0, on: -1, hw: 0.2, dir: this.p.face, t: 0, trail: [], group });
    if (b.element === 'lightning') w.bolts.push({ id: this.id++, kind: 'zap', x: b.x, y: b.y, dir: this.p.face, to: this.p.face * w.map.half, t: 0, len: 0.4, high: 0.7, group });
  }
  attacks(dt) {
    const w = this.w, m = w.map, B = w.boss && w.boss.state !== 'caught' ? w.boss : null;
    const strike = (o, test, dmg) => {
      for (const e of w.enemies) if (e.state !== 'dying' && test(e.x, e.y + 0.45, 0.45)) { for (const b of w.bubbles) if (b.foe === e) { b.foe = null; b.gone = true; } this.defeat(e, o.group, o.x); }
      if (B && !o.hit && test(B.x, B.y, B.r)) { o.hit = true; this.hitBoss(dmg); }
      if (!o.keep) w.shots = w.shots.filter((s) => !test(s.x, s.y, 0.2));
    };
    for (const f of w.flames) { f.t += dt; this.body(f, dt); if (f.on >= 0) f.spread = Math.min(2.6, f.spread + dt * 5); strike(f, (x, y, r) => Math.abs(x - f.x) < f.spread + 0.3 + r && y - r < f.y + 0.9 && y + r > f.y && (f.on < 0 || this.over(f.on, x, r)), 5); if (f.t > 3.4) f.gone = true; }
    for (const s of w.streams) {
      s.t += dt; s.vx = s.on >= 0 ? s.dir * 6 : 0; const y0 = s.y; this.body(s, dt); if (s.hit) s.dir *= -1; if (s.wrapped) { s.gone = true; }
      if (Math.abs(s.y - y0) > 3) s.gone = true;
      s.trail.unshift([s.x, s.y]); if (s.trail.length > 46) s.trail.pop();
      strike(s, (x, y, r) => s.trail.some((q, i) => i % 4 === 0 && hyp(q[0] - x, q[1] + 0.4 - y) < r + 0.35), 5); if (s.t > 4.5 || (s.on === 0 && s.t > 2.5)) s.gone = true;
    }
    for (const b of w.bolts) { b.t += dt; const reach = Math.min(1, b.t / 0.16), end = b.x + (b.to - b.x) * reach; strike(b, (x, y, r) => x + r > Math.min(b.x, end) && x - r < Math.max(b.x, end) && Math.abs(y - b.y) < b.high + r * 0.4, b.kind === 'super' ? 8 : 5); if (b.t > b.len) b.gone = true; }
    for (const v of w.waves) { v.r += dt * 15; strike(v, (x, y, r) => hyp(x - v.x, y - v.y) < v.r + r, 15); if (v.r > hyp(m.W, m.H)) v.gone = true; }
    for (const k of ['flames', 'streams', 'bolts', 'waves']) if (w[k].some((o) => o.gone)) w[k] = w[k].filter((o) => !o.gone);
  }

  // ---------------------------------------------------------------- enemies
  pressure(dt) {
    const w = this.w, free = w.enemies.filter((e) => e.state !== 'dying');
    if (w.boss || this.p.dead) return;
    if (free.length === 1 && !free[0].mad) { free[0].mad = true; if (roster(this.level).length > 1) this.emit('angry', { x: free[0].x, y: free[0].y }); }
    if (w.t > HURRY && !w.hurry) { w.hurry = true; this.emit('hurry'); }
    if (w.hurry) for (const e of w.enemies) e.angry = true;
    if (w.t > CHASE && !w.chaser) { w.chaser = { id: this.id++, x: -sgn(this.p.x) * (w.map.half - 1), y: w.map.H - 1, vx: 0, vy: 0, t: 0, go: 0, dir: 1 }; this.emit('chaser'); }
    const c = w.chaser;
    if (c) { // short dashes, straight across or straight up and down, with a stop between
      c.t += dt; c.go -= dt; const p = this.p;
      if (c.go < -0.34) { const dx = p.x - c.x, dy = p.y + 0.5 - c.y, v = Math.min(5.5, 3 + (w.t - CHASE) * 0.05); c.go = 0.36; const across = Math.abs(dx) > Math.abs(dy); c.vx = across ? sgn(dx) * v : 0; c.vy = across ? 0 : sgn(dy) * v; if (across) c.dir = sgn(dx); }
      if (c.go > 0) { c.x += c.vx * dt; c.y += c.vy * dt; }
    }
  }
  enemy(e, dt) {
    if (e.state !== 'free') return;
    const K = KINDS[e.kind], m = this.w.map, p = this.p, cross = e.angry || e.mad, v = K.speed * e.pace * (cross ? 1.65 : 1);
    e.t += dt; e.cd -= dt * (cross ? 1.4 : 1);
    if (K.fly === 1) { // bats bounce round the room
      e.vx = e.dx * v; e.vy = e.dy * v; e.x += e.vx * dt; e.y += e.vy * dt;
      if (Math.abs(e.x) > m.half - 0.45) { e.x = sgn(e.x) * (m.half - 0.45); e.dx = -sgn(e.x) * 0.7; } if (e.y < 0.05) { e.y = 0.05; e.dy = 0.7; } if (e.y > m.H - 1) { e.y = m.H - 1; e.dy = -0.7; }
      e.dir = sgn(e.dx); return;
    }
    if (K.fly === 2) { // wisps drift after you
      const dx = p.x - e.x, dy = p.y - e.y, d = hyp(dx, dy) || 1, wob = Math.sin(e.t * 1.7) * 0.9;
      e.vx += ((dx / d - (dy / d) * wob) * v - e.vx) * dt * 1.5; e.vy += ((dy / d + (dx / d) * wob) * v - e.vy) * dt * 1.5;
      e.x = clamp(e.x + e.vx * dt, -m.half + 0.4, m.half - 0.4); e.y = clamp(e.y + e.vy * dt, 0, m.H - 1); e.dir = sgn(dx); return;
    }
    if (e.tele > 0) { e.tele -= dt; e.vx = 0; this.body(e, dt); if (e.tele <= 0) this.shoot(e); return; }
    if (e.on >= 0) {
      e.vx = e.dir * v; e.turn -= dt;
      const ahead = this.over(e.on, e.x + e.dir * 0.5, 0.05), below = p.y < e.y - 0.8, above = p.y > e.y + 0.8;
      if (!ahead) {
        if (below || (e.on === 0 && above && this.r() < 0.4)) { /* step off */ } else if (this.r() < 0.35 || e.kind === 'frog') { e.vy = 7.5; e.on = -1; } else { e.dir *= -1; e.vx = 0; }
      }
      if (e.hit) e.dir = -sgn(e.x);
      if (e.on >= 0 && e.turn <= 0) {
        e.turn = (K.hop ? 0.7 : 1.3) + this.r() * 1.6 / (cross ? 1.6 : 1);
        if (above && e.on + 1 < m.n && this.over(e.on + 1, e.x, 0.05)) { e.vy = JUMP * 0.97; e.on = -1; e.vx = 0; }
        else if (this.r() < 0.55) e.dir = sgn(p.x - e.x);
        else if (K.hop) { e.vy = 6 + this.r() * 5; e.on = -1; }
      }
      if (K.shot && e.on >= 0 && e.cd <= 0 && this.w.t > 2.5 && Math.abs(p.y - e.y) < (K.shot === 'bottle' ? 3 : 1.2) && !p.dead) { e.dir = sgn(p.x - e.x); e.tele = 0.55; e.cd = K.cd * (0.8 + this.r() * 0.6) * (1 - this.level * 0.003); this.emit('tele', { x: e.x, y: e.y }); }
    }
    this.body(e, dt);
  }
  shoot(e) { const k = KINDS[e.kind].shot, d = e.dir, x = e.x + d * 0.4, y = e.y + 0.5; this.fling(k, x, y, d * { rock: 4.2, bottle: 4, fireball: 6, laser: 10 }[k], { bottle: 6.5, rock: 1 }[k] || 0); }
  fling(kind, x, y, vx, vy = 0, r = 0.2) { this.w.shots.push({ id: this.id++, kind, x, y, vx, vy, r, t: 0, bounces: 0 }); this.emit('shot', { kind, x, y }); }
  shots(dt) {
    const w = this.w, m = w.map; if (w.freeze) return;
    for (const s of w.shots) {
      s.t += dt; const y0 = s.y; s.x += s.vx * dt;
      if (s.kind === 'rock' || s.kind === 'bottle') {
        s.vy -= 16 * dt; s.y += s.vy * dt;
        if (s.vy < 0) for (let f = m.n - 1; f >= 0; f--) { const top = f * FH + s.r; if (y0 >= top - 0.001 && s.y <= top && this.over(f, s.x, 0.1)) { s.y = top; if (s.kind === 'bottle') { s.gone = true; this.emit('smash', { x: s.x, y: s.y }); } else s.vy = s.vy < -5 ? 2.4 : 0; break; } }
      } else s.y += s.vy * dt;
      if (Math.abs(s.x) > m.half - s.r) { if (s.kind === 'rock' && s.bounces++ < 1) { s.x = sgn(s.x) * (m.half - s.r); s.vx *= -1; } else { s.gone = true; this.emit('fizz', { x: s.x, y: s.y, kind: s.kind }); } }
      if (s.t > 7 || s.y < -1 || s.y > m.H + 1) s.gone = true;
    }
    w.shots = w.shots.filter((s) => !s.gone);
  }
  touch() {
    const p = this.p, w = this.w; if (p.dead || p.inv > 0) return;
    const near = (x, y, r) => { const cx = clamp(x, p.x - HW * 0.8, p.x + HW * 0.8), cy = clamp(y, p.y + 0.08, p.y + TALL - 0.1); return hyp(x - cx, y - cy) < r; };
    if (p.shield > 0) { const g = (p.sg ??= this.group()); for (const e of w.enemies) if (e.state === 'free' && near(e.x, e.y + 0.42, 0.45)) this.defeat(e, g); return; }
    p.sg = null;
    if (w.enemies.some((e) => e.state === 'free' && near(e.x, e.y + 0.42, 0.33)) || w.shots.some((s) => near(s.x, s.y, s.r)) || (w.chaser && near(w.chaser.x, w.chaser.y, 0.42)) || (w.boss && w.boss.state !== 'caught' && near(w.boss.x, w.boss.y, w.boss.r * 0.82))) this.hurt();
  }

  // ---------------------------------------------------------------- doorways
  doors() {
    const p = this.p, w = this.w;
    if (p.dead) return;
    if (w.door && Math.abs(w.door.x - p.x) < 0.5 && Math.abs(w.door.y - p.y) < 0.9 && p.on >= 0) {
      const d = w.door; w.door = null; this.emit('door', { kind: d.kind });
      if (d.kind === 'warp') { this.emit('warp'); this.next(70); return; }
      if (d.kind === 'secret') { this.saved = { w, x: p.x, y: p.y, on: p.on }; w.shots = []; this.w = this.room(secretLayout(this.land, this.level)); this.w.waffle = { id: this.id++, x: 0, y: FH + 1, t: 0 }; Object.assign(p, { x: this.w.map.start.x, y: 0, vy: 0, on: 0, ride: null, face: 1 }); return; }
    }
    if (w.map.secret) {
      if (w.waffle) { w.waffle.t += 1 / 60; if (hyp(w.waffle.x - p.x, w.waffle.y - p.y - 0.5) < 1) { w.waffle = null; w.left = 3.2; const again = this.superMode; this.superMode = true; p.fireCd = 0; this.add(10000, p.x, p.y + 1, true); this.emit('waffle', { again }); } }
      else if ((w.left -= 1 / 60) <= 0) { // back to where the doorway was
        const s = this.saved; this.saved = null; this.w = s.w; if (s.w.map.land !== this.land) { this.land = s.w.map.land; Object.assign(p, s); delete p.w; this.turn(!this.land); } else Object.assign(p, { x: s.x, y: s.y, on: s.on, vy: 0, ride: null });
        p.inv = 2.5; this.emit('back');
      }
    }
  }

  // ---------------------------------------------------------------- Harrumph
  hitBoss(n) {
    const b = this.w.boss; if (!b || b.state === 'caught') return;
    b.hp = Math.max(0, b.hp - n); b.hurt = 0.25; this.add(n * 100); this.emit('bossHit', { x: b.x, y: b.y, n });
    if (b.hp <= 0) { b.state = 'caught'; b.t = 0; this.w.shots = []; this.emit('bossTrap', { x: b.x, y: b.y }); }
  }
  boss(b, dt) {
    const m = this.w.map, p = this.p, rage = 1 - b.hp / b.max, sp = 1 + rage * 0.6;
    b.t += dt; b.hurt = Math.max(0, b.hurt - dt);
    if (b.state === 'caught') { // one last bubble: touch it to finish
      b.y += (Math.min(m.H * 0.45, FH + 1.2) + Math.sin(b.t * 2) * 0.2 - b.y) * dt * 1.2; b.x += (0 - b.x) * dt * 0.8;
      if (!p.dead && hyp(b.x - p.x, b.y - p.y - 0.5) < b.r + 0.55) { this.add(100000, b.x, b.y, true); this.emit('bossDead', { x: b.x, y: b.y }); this.w.boss = null; this.setState('won'); this.emit('won', { superMode: this.superMode }); }
      return;
    }
    const bounce = () => { let hit = false; if (Math.abs(b.x) > m.half - b.r) { b.x = sgn(b.x) * (m.half - b.r); b.vx = -sgn(b.x) * Math.abs(b.vx); hit = true; } if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); hit = true; } if (b.y > m.H - b.r) { b.y = m.H - b.r; b.vy = -Math.abs(b.vy); hit = true; } return hit; };
    if (this.w.freeze) return;
    if (b.state === 'roam') {
      b.x += b.vx * sp * dt; b.y += b.vy * sp * dt; bounce(); b.dir = sgn(p.x - b.x); b.cd -= dt * sp;
      if (b.cd <= 0 && !p.dead) { b.state = 'tele'; b.tele = 0.8; b.kind = this.r() < 0.4 ? 'roll' : 'quills'; this.emit('tele', { x: b.x, y: b.y, boss: true }); }
    } else if (b.state === 'tele') {
      b.tele -= dt;
      if (b.tele <= 0) {
        const a = Math.atan2(p.y + 0.5 - b.y, p.x - b.x);
        if (b.kind === 'quills') { const n = 3 + Math.round(rage * 4); for (let i = 0; i < n; i++) { const q = a + (i - (n - 1) / 2) * 0.3; this.fling('quill', b.x + Math.cos(q), b.y + Math.sin(q), Math.cos(q) * 5.2, Math.sin(q) * 5.2, 0.17); } b.state = 'roam'; b.cd = 2.6; }
        else { b.state = 'roll'; b.act = 2.6; const v = 6 + rage * 2; b.vx = sgn(Math.cos(a)) * Math.max(0.5, Math.abs(Math.cos(a))) * v; b.vy = Math.sin(a) * v; this.emit('roll', {}); }
      }
    } else if (b.state === 'roll') { b.act -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (bounce()) this.emit('stomp', { x: b.x, y: b.y }); if (b.act <= 0) { b.state = 'roam'; b.cd = 2.2; b.vx = sgn(b.vx) * 2.4; b.vy = (sgn(b.vy) || 1) * 1.6; } }
  }
}
