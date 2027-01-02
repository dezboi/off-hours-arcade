// The rules of POP PALOOZA. No graphics in here, so node can play it (see test.mjs).
import { LEVELS, STAGES, FH, WORD, KINDS, BOSSES, isBoss, ramp, makeLayout, rng } from './levels.js';

const G = 40, JUMP = 17.2, VAULT = 9.6;
const PIN = 3.2, ROOM = 4; // within PIN of a wall counts as cornered; a boss then keeps ROOM away
export const HOLD_MAX = 6.5, HOLD_WARN = 3.6, BALL_V = 11.5;
// monsters hold fire when they first appear, then wind up in plain sight before every attack
export const HOLD_FIRE = 3, WINDUP = 1, BOSS_WINDUP = 1.1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VALUE = { coin: 200, bill: 500, gem: 1000, ruby: 2000 };
const POWER = ['range', 'power', 'speed'];
let uid = 1;

export class Game {
  constructor({ land = true, players = 1, level = 1, stage = 1, seed = Date.now() } = {}) {
    this.rand = rng(seed | 0);
    this.land = land;
    this.level = level; this.stage = stage;
    this.credits = 0;
    this.word = Array(WORD.length).fill(false);
    this.events = [];
    this.players = [];
    for (let i = 0; i < players; i++) this.players.push(this.newPlayer(i));
    this.saved = null;
    this.t = 0;
    this.beginStage(true);
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  newPlayer(i) {
    return { id: uid++, i, x: 0, y: 0, vx: 0, vy: 0, hw: 0.42, face: 1, on: 0, score: 0, lives: 3, out: false,
      dead: 0, inv: 0, load: [], hold: 0, beam: false, range: 0, power: 0, speed: 0, jumpBuf: 0, coyote: 0, jumpHeld: false, dropBuf: 0, downHeld: false, combo: 0 };
  }
  get boss() { return this.w.boss; }
  get score() { return this.players.reduce((a, p) => a + p.score, 0); }

  // ---------------------------------------------------------------- stages
  beginStage(fresh) {
    const boss = isBoss(this.level, this.stage);
    this.w = this.newWorld(makeLayout(this.level, this.stage, this.land));
    this.w.limit = this.w.time = boss ? 150 : 80;
    if (boss) this.spawnBoss(); else this.spawnWave();
    this.setState('intro');
    for (const p of this.players) this.place(p);
    this.emit('stage', { boss, newLevel: this.stage === 1 || !!fresh });
  }
  newWorld(map) {
    return { map, enemies: [], balls: [], shots: [], items: [], bubbles: [], boss: null, vampire: null, bonus: false, time: 0, limit: 0, nextBubble: 7 + this.rand() * 8, hurry: false };
  }
  setState(s) { this.state = s; this.st = 0; }
  place(p) {
    const h = this.w.map.half;
    Object.assign(p, { x: this.players.length > 1 ? (p.i ? 2 : -2) : (this.w.boss ? -h + 1.4 : 0), y: 0, vx: 0, vy: 0, on: 0, dead: 0, inv: 2.6, load: [], hold: 0, beam: false, jumpBuf: 0, dropBuf: 0 });
    if (this.w.boss && this.players.length > 1) p.x = p.i ? h - 1.4 : -h + 1.4;
    p.face = p.x > 0 ? -1 : 1;
  }
  spawnWave() {
    const { map } = this.w, L = LEVELS[this.level - 1];
    const count = Math.min(map.land ? 10 : 7, 3 + Math.floor(ramp(this.stage) / 2) + Math.floor(this.level / 3) + (map.land ? 1 : 0));
    // the Moon brings a different handful of earlier creatures to each stage, and all of them by the fourth
    const pool = L.id === 'moon' ? [0, 1, 2, 3, 4].slice(0, this.stage === 4 ? 5 : 4).map((i) => L.enemies[(((this.stage - 1) * 4 + i) * 5) % L.enemies.length]) : L.enemies;
    for (let i = 0; i < count; i++) {
      const f = 1 + (i % (map.n - 1)), segs = map.floors[f].segs;
      const s = segs[Math.floor(this.rand() * segs.length)];
      let x = s[0] + 0.6 + this.rand() * Math.max(0, s[1] - s[0] - 1.2);
      for (const b of map.blocks) if (b.f === f && Math.abs(x - b.x) < 1) x = b.x + (x < b.x ? -1.1 : 1.1);
      this.addEnemy(pool[i % pool.length], x, f * FH);
    }
  }
  addEnemy(kind, x, y) {
    const K = KINDS[kind];
    const e = { id: uid++, kind, x, y, vx: 0, vy: 0, hw: 0.42, dir: this.rand() < 0.5 ? -1 : 1, on: -1, state: 'walk', stun: 0, suck: 0, inBeam: false,
      cd: Math.max(HOLD_FIRE, K.cd * (0.6 + this.rand())), tele: 0, charge: 0, hide: 0, burst: 0, hopCd: 1 + this.rand() * 2, fall: null, mad: 1, t: this.rand() * 9 };
    this.w.enemies.push(e);
    return e;
  }

  // ---------------------------------------------------------------- moving things about
  // Platforms can be jumped up through and, by players pushing down, dropped through; low walls are solid.
  move(b, dt, g = G) {
    const { map } = this.w, py = b.y;
    b.wall = 0;
    b.vy = Math.max(-22, b.vy - g * dt);
    b.x += b.vx * dt;
    const lim = map.half - b.hw;
    if (b.x > lim) { b.x = lim; b.wall = 1; }
    if (b.x < -lim) { b.x = -lim; b.wall = -1; }
    for (const k of map.blocks) {
      const base = k.f * FH, dx = b.x - k.x, reach = k.w / 2 + b.hw;
      if (Math.abs(dx) < reach && b.y > base - 0.3 && b.y < base + k.h - 0.12) {
        b.x = k.x + Math.sign(dx || 1) * reach; b.wall = -Math.sign(dx || 1);
      }
    }
    b.y += b.vy * dt;
    b.on = -1;
    if (b.vy <= 0) {
      const foot = b.hw * 0.55;
      for (let f = 0; f < map.n; f++) {
        const top = f * FH;
        if (py >= top - 0.02 && b.y <= top && map.floors[f].segs.some((s) => b.x + foot > s[0] && b.x - foot < s[1])) { b.y = top; b.on = f; }
      }
      for (const k of map.blocks) {
        const top = k.f * FH + k.h;
        if (py >= top - 0.13 && b.y <= top && Math.abs(b.x - k.x) < k.w / 2 + foot) { b.y = top; b.on = k.f; }
      }
      if (b.on >= 0) { b.land = b.vy; b.vy = 0; }
    }
  }
  floorOf(y) { return clamp(Math.floor((y + 0.05) / FH), 0, this.w.map.n - 1); }
  nearest(x, y) {
    let best = null, d = 1e9;
    for (const p of this.players) if (!p.out && !p.dead) { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = p; } }
    return best;
  }

  // ---------------------------------------------------------------- one tick
  update(dt, inputs = []) {
    this.t += dt; this.st += dt;
    const w = this.w;
    if (this.state === 'intro') { if (this.st > 2) this.setState('play'); return; }
    if (this.state === 'continue') { if (this.st > 10) { this.setState('over'); this.emit('over'); } return; }
    if (this.state === 'over' || this.state === 'won') return;

    for (const p of this.players) this.stepPlayer(p, inputs[p.i] || {}, dt);
    if (this.w !== w || (this.state !== 'play' && this.state !== 'clear')) return;
    for (const e of w.enemies) this.stepEnemy(e, dt);
    w.enemies = w.enemies.filter((e) => !e.gone);
    if (w.boss) this.stepBoss(w.boss, dt);
    for (const b of w.balls) this.stepBall(b, dt);
    w.balls = w.balls.filter((b) => !b.gone);
    for (const s of w.shots) this.stepShot(s, dt);
    w.shots = w.shots.filter((s) => !s.gone);
    this.stepItems(dt);
    if (this.w !== w) return;          // the word was finished and the bonus level began
    this.stepClock(dt);
    if (this.w !== w) return;

    if (this.players.every((p) => p.out)) {
      if (w.bonus) this.endBonus(false);
      this.setState('continue'); this.emit('continue');
      return;
    }
    if (this.state === 'play') {
      if (w.bonus) { if (!w.items.length) this.endBonus(true); }
      else if (!w.boss && !w.enemies.length && !w.balls.length && this.players.every((p) => !p.load.length)) {
        this.setState('clear'); w.shots = []; w.vampire = null;
        const bonus = Math.floor(Math.max(0, w.time)) * 50;
        w.timeBonus = bonus;
        for (const p of this.players) if (!p.out) p.score += bonus;
        this.emit('clear', { bonus });
      }
    } else if (this.state === 'clear' && (this.st > 4 || (this.st > 1.6 && !w.items.length && !w.bubbles.length))) this.nextStage();
  }
  nextStage() {
    if (++this.stage > STAGES) {
      this.stage = 1;
      if (++this.level > LEVELS.length) { this.level = LEVELS.length; this.stage = STAGES; this.setState('won'); this.emit('won'); return; }
    }
    this.beginStage();
  }
  insertCoin() {
    if (this.state !== 'continue') return;
    this.credits++;
    for (const p of this.players) { p.out = false; p.lives = 3; this.resetPower(p); this.place(p); }
    if (this.w.time < 30) this.w.time = 30;
    this.w.vampire = null; this.w.shots = []; this.w.hurry = false;
    this.setState('play'); this.emit('coin');
  }

  // ---------------------------------------------------------------- players
  resetPower(p) { p.range = p.power = p.speed = 0; }
  reach(p) { return 3 + p.range * 1.4; }
  cap(p) { return 3 + p.power; }
  stepPlayer(p, inp, dt) {
    if (p.out) return;
    if (p.dead > 0) {
      p.dead -= dt; p.vy -= G * dt; p.y += p.vy * dt; p.x += p.vx * dt;
      if (p.dead <= 0) {
        p.dead = 0;
        if (p.lives <= 0) { p.out = true; this.emit('playerOut', { p }); } else { this.place(p); this.emit('respawn', { x: p.x, y: p.y }); }
      }
      return;
    }
    p.inv = Math.max(0, p.inv - dt);
    const dir = Math.abs(inp.x || 0) > 0.25 ? Math.sign(inp.x) : 0;
    const top = (5.4 + p.speed * 1.1) * (p.beam ? 0.62 : 1);
    if (dir && !(p.beam && p.pulling)) p.face = dir;
    const acc = p.on >= 0 ? 48 : 34;
    p.vx += clamp(dir * top - p.vx, -acc * dt, acc * dt);
    if (inp.jump && !p.jumpHeld) p.jumpBuf = 0.13;
    p.jumpHeld = !!inp.jump;
    p.jumpBuf -= dt;
    p.coyote = p.on >= 0 ? 0.09 : p.coyote - dt;
    if (p.jumpBuf > 0 && p.coyote > 0) { p.vy = JUMP; p.jumpBuf = p.coyote = 0; this.emit('jump', { x: p.x, y: p.y }); }
    // down: drop through the platform to the one below, one push at a time (the bottom is solid, and so are low walls)
    if (inp.down && !p.downHeld) p.dropBuf = 0.13;
    p.downHeld = !!inp.down; p.dropBuf -= dt;
    if (p.dropBuf > 0 && p.on > 0 && p.vy <= 0 && Math.abs(p.y - p.on * FH) < 0.02) { p.y -= 0.06; p.vy = -2; p.on = -1; p.dropBuf = p.coyote = 0; this.emit('dropdown', { x: p.x, y: p.y }); }
    const air = p.on < 0;
    this.move(p, dt);
    // walking into a low wall hops it, so you can get past without jumping up to the next floor
    if (dir && p.on >= 0 && p.wall === dir && Math.abs(p.x) < this.w.map.half - p.hw - 0.01) { p.vy = VAULT; p.on = -1; p.coyote = 0; this.emit('vault', { x: p.x, y: p.y }); }
    if (air && p.on >= 0) this.emit('land', { x: p.x, y: p.y });

    // the vacuum: hold to suck, let go to throw
    const was = p.beam;
    p.beam = !!inp.beam && this.state === 'play' && !this.w.bonus;
    if (p.beam && !was) this.emit('beam', { p });
    p.pulling = false;
    if (p.beam) {
      const R = this.reach(p);
      // anything fired at you is swallowed too; it takes no room in the tank
      for (const s of this.w.shots) {
        const dx = (s.x - p.x) * p.face;
        if (!s.by && dx > -0.2 && dx < R && Math.abs(s.y - p.y - 0.65) < 0.95) { s.by = p; s.pull = 0; }
      }
      for (const e of this.w.enemies) {
        const dx = (e.x - p.x) * p.face, dy = e.y - p.y;
        if (e.state === 'suck' || e.hide > 0 || dx < -0.2 || dx > R || Math.abs(dy) > 0.95) continue;
        e.inBeam = true; e.stun = Math.max(e.stun, 0.8); e.tele = e.charge = e.burst = 0;
        p.pulling = true;
        if (e.state !== 'hop' && dx > 0.8) e.x -= p.face * dt * 0.9;
        if (p.load.length + this.w.enemies.filter((o) => o.state === 'suck' && o.by === p).length < this.cap(p)) e.suck += (dt * (1 + p.power * 0.35)) / KINDS[e.kind].suck;
        if (e.suck >= 1) { e.state = 'suck'; e.by = p; e.pull = 0; this.emit('suck', { e }); }
      }
    }
    if (p.load.length) {
      const old = p.hold;
      p.hold += dt;
      if (old < HOLD_WARN && p.hold >= HOLD_WARN) this.emit('warn', { p });
      if (p.hold > HOLD_MAX) {
        for (const k of p.load) { const e = this.addEnemy(k, clamp(p.x + (this.rand() - 0.5) * 2, -this.w.map.half + 1, this.w.map.half - 1), p.y + 0.2); e.mad = 1.4; e.vy = 9; e.stun = 0.5; }
        p.load = []; p.hold = 0;
        this.emit('escape', { x: p.x, y: p.y });
        this.kill(p, true);
        return;
      }
      if (!p.beam && !this.w.enemies.some((e) => e.state === 'suck' && e.by === p)) this.throwBall(p);
    }
    for (const e of this.w.enemies) if (e.stun <= 0 && e.state !== 'suck' && e.hide <= 0 && Math.abs(e.x - p.x) < 0.72 && Math.abs(e.y - p.y) < 1.05) { this.kill(p); return; }
  }
  throwBall(p) {
    const n = p.load.length, r = Math.min(0.85, 0.5 + n * 0.07);
    this.w.balls.push({ id: uid++, x: clamp(p.x + p.face * 0.3, -this.w.map.half + r, this.w.map.half - r), y: p.y + 0.1, vx: p.face * BALL_V, vy: 2, hw: r, r, kinds: p.load, n, bounces: 0, spin: 0, p, t: 0 });
    p.load = []; p.hold = 0; p.kick = 0.2;
    this.emit('throw', { x: p.x, y: p.y, n });
  }
  kill(p, force) {
    if (p.dead || p.out || (p.inv > 0 && !force) || this.state !== 'play') return;
    p.dead = 0.95; p.lives--; p.vy = 11; p.vx = -p.face * 2; p.beam = false;
    for (const k of p.load) this.addEnemy(k, p.x, p.y + 0.3).stun = 1.4;
    p.load = []; p.hold = 0;
    this.resetPower(p);
    this.emit('die', { x: p.x, y: p.y, p });
  }

  // ---------------------------------------------------------------- monsters
  stepEnemy(e, dt) {
    const K = KINDS[e.kind], { map } = this.w;
    e.t += dt;
    if (e.state === 'suck') {
      const p = e.by;
      e.pull += dt * 5;
      if (p.dead || p.out) { e.state = 'walk'; e.suck = 0; return; }
      e.x += (p.x + p.face * 0.5 - e.x) * Math.min(1, dt * 16); e.y += (p.y + 0.4 - e.y) * Math.min(1, dt * 16);
      if (e.pull >= 1) { e.gone = true; p.load.push(e.kind); if (p.load.length === 1) p.hold = 0; p.score += 100; this.emit('caught', { p, x: p.x, y: p.y }); }
      return;
    }
    if (!e.inBeam) e.suck = Math.max(0, e.suck - dt * 1.5);
    e.inBeam = false;
    if (e.state === 'hop') {
      if (e.stun > 0) { e.stun -= dt; return; }
      const h = e.hop;
      h.t += dt / 0.75;
      const k = Math.min(1, h.t);
      if (k < 0.6) { const q = k / 0.6; e.x = h.x0 + (h.mx - h.x0) * q; e.y = h.y0 + (FH + 0.7) * (1 - (1 - q) ** 2); }
      else { const q = (k - 0.6) / 0.4; e.x = h.mx + (h.x1 - h.mx) * q; e.y = h.y0 + FH + 0.7 * (1 - q * q); }
      if (k >= 1) { e.state = 'walk'; e.y = h.y0 + FH; e.vy = 0; e.hopCd = 2 + this.rand() * 3; }
      return;
    }
    if (e.stun > 0) { e.stun -= dt; e.vx = 0; this.move(e, dt); return; }

    const target = this.nearest(e.x, e.y), scale = (1 + this.level * 0.03 + ramp(this.stage) * 0.02) * e.mad;
    let speed = K.speed * scale;
    e.cd -= dt; e.hopCd -= dt;
    if (e.hide > 0) { e.hide -= dt; speed *= e.kind === 'yurei' ? 1.5 : 0.25; if (e.hide <= 0) this.emit('unhide', { x: e.x, y: e.y }); }
    if (e.charge > 0) { e.charge -= dt; speed *= 2.4; }
    if (e.tele > 0) { e.tele -= dt; speed = 0; if (e.tele <= 0) this.enemyAttack(e, K); }
    else if (e.burst > 0) { speed = 0; e.bt -= dt; if (e.bt <= 0) { e.burst--; e.bt = 0.16; this.shoot(e.x + e.dir * 0.6, e.y + 0.7, e.dir * K.v, 0, K.shot); } }
    else if (e.cd <= 0 && e.on >= 0 && target && this.state === 'play') {
      const same = Math.abs(target.y - e.y) < 1.4;
      if (K.atk === 'trail' || K.atk === 'hide' || same || (K.atk === 'lob' && Math.abs(target.x - e.x) < 6 && target.y < e.y + 1)) {
        if (same) e.dir = Math.sign(target.x - e.x) || e.dir;
        e.tele = K.atk === 'trail' ? 0.12 : WINDUP; e.cd = K.cd * (1 + this.rand() * 0.5);
      } else e.cd = 0.4;
    }
    e.vx = e.on >= 0 || e.vy > 0 ? e.dir * speed : e.vx * 0.9;
    const f = e.on;
    if (f >= 0 && speed) {
      // a gap ahead: fall down it or turn back
      const ahead = e.x + e.dir * (e.hw * 0.7 + 0.1);
      if (f > 0 && !map.floors[f].segs.some((s) => ahead > s[0] && ahead < s[1]) && Math.abs(ahead) < map.half - e.hw) {
        if (e.fall === null) e.fall = this.rand() < (target && target.y < e.y - 1 ? 0.8 : target && target.y > e.y + 1 ? 0.12 : 0.35);
        if (!e.fall) { e.dir *= -1; e.vx = -e.vx; e.fall = null; }
      } else if (f !== e.lastF) { e.fall = null; e.lastF = f; }
      // monsters can only climb where there's a gap overhead
      if (f < map.n - 1 && e.hopCd <= 0 && !e.tele && !e.charge) {
        const gap = map.floors[f + 1].gaps.find((g) => e.x > g[0] + 0.3 && e.x < g[1] - 0.3);
        if (gap && this.rand() < (target && target.y > e.y + 1 ? 0.75 : 0.3)) {
          const sides = [];
          if (gap[0] > -map.half + 1) sides.push(-1);
          if (gap[1] < map.half - 1) sides.push(1);
          const s = sides.includes(e.dir) ? e.dir : sides[0];
          if (s) { e.state = 'hop'; e.dir = s; e.hop = { t: 0, x0: e.x, y0: f * FH, mx: clamp(e.x, gap[0] + 0.45, gap[1] - 0.45), x1: (s < 0 ? gap[0] : gap[1]) + s * 0.6 }; this.emit('hop', e); return; }
        }
        if (gap) e.hopCd = 0.8;
      }
      if (e.on >= 0 && target && this.rand() < dt * 0.25 && Math.abs(target.y - e.y) < 1) e.dir = Math.sign(target.x - e.x) || e.dir;
    }
    this.move(e, dt);
    if (e.wall && e.wall === Math.sign(e.vx)) e.dir = -e.wall;
  }
  enemyAttack(e, K) {
    const up = e.y + 0.7, x = e.x + e.dir * 0.6;
    if (K.atk === 'bolt') this.shoot(x, up, e.dir * K.v, 0, K.shot);
    if (K.atk === 'burst') { e.burst = 3; e.bt = 0; }
    if (K.atk === 'lob') this.shoot(x, e.y + 1.1, e.dir * (3.5 + this.rand() * 2.5), 7.5, K.shot, 17);
    if (K.atk === 'charge') { e.charge = 0.9; this.emit('charge', e); }
    if (K.atk === 'trail') this.shoot(e.x, e.y + 0.3, 0, 0, K.shot, 0, 1.7);
    if (K.atk === 'hide') { e.hide = 1.8; this.emit('hide', { x: e.x, y: e.y, kind: e.kind }); }
  }
  shoot(x, y, vx, vy, type, g = 0, life = 5, r = 0.28, through = false) {
    this.w.shots.push({ id: uid++, x, y, vx, vy, type, g, life, r, through, t: 0, still: !vx && !vy && !g });
    this.emit('shot', { x, y, kind: type });
  }
  stepShot(s, dt) {
    const { map } = this.w, py = s.y;
    if (s.by) { // caught in a vacuum: harmless, and gone in a moment
      const p = s.by, k = Math.min(1, dt * 16);
      s.pull += dt * 6; s.x += (p.x + p.face * 0.6 - s.x) * k; s.y += (p.y + 0.7 - s.y) * k;
      if (s.pull >= 1 || p.dead || p.out) { s.gone = true; this.emit('gulp', { x: s.x, y: s.y, kind: s.type }); }
      return;
    }
    s.t += dt; s.life -= dt; s.vy -= s.g * dt;
    if (s.home) {
      const p = this.nearest(s.x, s.y);
      if (p) { const a = Math.atan2(p.y + 0.7 - s.y, p.x - s.x), v = 4.2; s.vx += (Math.cos(a) * v - s.vx) * dt * 1.6; s.vy += (Math.sin(a) * v - s.vy) * dt * 1.6; }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    let hit = s.life <= 0;
    if (Math.abs(s.x) > map.half - 0.15 || s.y < 0.05 || s.y > map.H + 4) { hit = true; if (s.still) hit = s.life <= 0; }
    if (!s.through && !s.still) {
      if (s.vy < 0) for (let f = 0; f < map.n; f++) if (py >= f * FH && s.y <= f * FH + 0.12 && map.floors[f].segs.some((q) => s.x > q[0] && s.x < q[1])) {
        if (s.type === 'pumpkin' && !s.hop) { s.hop = 1; s.y = f * FH + 0.15; s.vy = 6.5; hit = false; } else hit = true;
      }
      for (const b of map.blocks) if (Math.abs(s.x - b.x) < b.w / 2 && s.y > b.f * FH && s.y < b.f * FH + b.h) hit = true;
    }
    if (hit) { s.gone = true; if (s.life > 0) this.emit('puff', { x: s.x, y: s.y, kind: s.type }); return; }
    for (const p of this.players) if (!p.out && !p.dead && Math.abs(p.x - s.x) < 0.34 + s.r * 0.8 && s.y > p.y - s.r * 0.6 && s.y < p.y + 1.3 + s.r * 0.5) { this.kill(p); if (p.dead) s.gone = true; }
  }

  // ---------------------------------------------------------------- thrown monsters
  stepBall(b, dt) {
    const vx = b.vx, vy0 = b.vy;
    b.t += dt;
    this.move(b, dt, 26);
    b.spin -= (b.vx * dt) / b.r;
    if (b.on >= 0 && vy0 < -5) { b.vy = -vy0 * 0.42; this.emit('thud', { x: b.x, y: b.y }); }
    if (b.wall && b.wall === Math.sign(vx)) {
      if ((b.on === 0 || b.y < 1) && b.bounces >= 1 || b.bounces >= 9) { this.shatter(b); return; }
      b.bounces++; b.vx = -vx; b.sweep = false;
      this.emit('bounce', { x: b.x + b.wall * b.r, y: b.y + b.r });
    }
    const boss = this.w.boss;
    if (boss && !boss.dying && !boss.away) for (const c of boss.parts) if (Math.hypot(c.x - b.x, c.y - b.y - b.r) < c.r + b.r) { this.hitBoss(boss, b); return; }
    for (const e of this.w.enemies) {
      if (e.gone || e.state === 'suck' || e.kind === 'mudman' && e.hide > 0) continue;
      if (Math.abs(e.x - b.x) < b.r + 0.45 && e.y < b.y + b.r * 2 && e.y + 1.1 > b.y) {
        e.gone = true;
        b.chain = (b.chain || 0) + 1;
        const pts = 500 * 2 ** Math.min(6, b.chain - 1);
        b.p.score += pts;
        this.emit('points', { x: e.x, y: e.y + 1, pts });
        if (b.bounces === 0) { // swept up into the ball until its first bounce off a wall
          b.kinds.push(e.kind); b.n++; b.r = b.hw = Math.min(1, b.r + 0.06);
          this.emit('sweep', { x: e.x, y: e.y });
        } else { this.emit('bowl', { x: e.x, y: e.y, kind: e.kind }); this.drop(e.x, e.y + 0.5, 1); }
      }
    }
  }
  shatter(b) {
    b.gone = true;
    b.p.score += 300 * b.n * b.n;
    this.emit('points', { x: b.x, y: b.y + 1.2, pts: 300 * b.n * b.n });
    this.emit('shatter', { x: b.x, y: b.y + b.r, n: b.n });
    for (let i = 0; i < b.n; i++) this.drop(b.x, b.y + 0.7, b.n);
  }
  drop(x, y, n = 1) {
    if (this.w.bonus) return;
    const q = this.rand();
    if (q < 0.17 && !this.w.boss) this.addBubble(x, y);
    const k = q > 0.84 ? this.pickPower() : n >= 4 && q > 0.45 ? 'ruby' : q > 0.6 ? 'gem' : q > 0.38 ? 'bill' : 'coin';
    this.addItem(k, x, y);
  }
  // the longer beam turns up most until someone has one
  pickPower() {
    const need = !this.players.some((p) => p.range) && !this.w.items.some((i) => i.kind === 'range');
    return need && this.rand() < 0.7 ? 'range' : POWER[Math.floor(this.rand() * 3)];
  }
  addItem(kind, x, y, still) {
    const lim = this.w.map.half - 0.6;
    this.w.items.push({ id: uid++, kind, x: clamp(x, -lim, lim), y, vx: still ? 0 : (this.rand() - 0.5) * 9, vy: still ? 0 : 6 + this.rand() * 5, hw: 0.3, still, life: still ? 1e9 : 10, t: this.rand() * 6 });
  }

  // ---------------------------------------------------------------- items, letters, clock
  addBubble(x, y) {
    const missing = this.word.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    const i = this.rand() < 0.85 && missing.length ? missing[Math.floor(this.rand() * missing.length)] : Math.floor(this.rand() * WORD.length);
    this.w.bubbles.push({ id: uid++, letter: WORD[i], x, y, x0: x, vx: (this.rand() - 0.5) * 2, vy: 0.9, t: 0, life: 15 });
    this.emit('bubble', { x, y });
  }
  stepItems(dt) {
    const w = this.w, { map } = w;
    for (const it of w.items) {
      it.t += dt; it.life -= dt;
      if (!it.still) {
        const v = it.vy;
        this.move(it, dt, 24);
        if (it.wall) it.vx *= -0.6;
        if (it.on >= 0) { it.vx *= 0.7; if (v < -4) it.vy = -v * 0.35; }
      }
      if (it.life <= 0) it.gone = true;
      if (it.t > 0.25 || it.still) for (const p of this.players) if (!p.out && !p.dead && !it.gone && Math.abs(p.x - it.x) < 0.8 && it.y > p.y - 0.6 && it.y < p.y + 1.5) this.take(p, it);
    }
    w.items = w.items.filter((i) => !i.gone);
    if (!w.bonus && this.state === 'play') {
      w.nextBubble -= dt;
      if (w.nextBubble <= 0) { w.nextBubble = 14 + this.rand() * 10; this.addBubble((this.rand() - 0.5) * (map.W - 3), 0.8 + this.rand() * FH); }
    }
    for (const b of w.bubbles) {
      b.t += dt; b.life -= dt;
      b.x += (b.vx + Math.sin(b.t * 1.7) * 0.7) * dt; b.y += b.vy * dt;
      if (Math.abs(b.x) > map.half - 0.7) { b.x = Math.sign(b.x) * (map.half - 0.7); b.vx *= -1; }
      if (b.y > map.H - 1.4) b.vy = -0.9;
      if (b.y < 0.8) b.vy = 0.9;
      if (b.life <= 0) { b.gone = true; this.emit('popped', b); }
      for (const p of this.players) if (!b.gone && !p.out && !p.dead && Math.hypot(p.x - b.x, p.y + 0.7 - b.y) < 1.15) {
        b.gone = true;
        const slot = [...WORD].findIndex((c, i) => c === b.letter && !this.word[i]);
        p.score += 500;
        this.emit('letter', { x: b.x, y: b.y, slot, letter: b.letter });
        if (slot >= 0) this.word[slot] = true;
      }
    }
    w.bubbles = w.bubbles.filter((b) => !b.gone);
    if (!w.bonus && this.word.every(Boolean)) this.startBonus();
  }
  take(p, it) {
    it.gone = true;
    if (it.kind in VALUE) { p.score += VALUE[it.kind]; this.emit('points', { x: it.x, y: it.y + 0.6, pts: VALUE[it.kind] }); }
    else if (it.kind === 'life') { p.lives++; this.emit('life', { x: it.x, y: it.y }); return; }
    else { p[it.kind] = Math.min(3, p[it.kind] + 1); p.score += 500; this.emit('power', { x: it.x, y: it.y, kind: it.kind }); return; }
    this.emit('item', { x: it.x, y: it.y, kind: it.kind });
  }
  startBonus() {
    this.word.fill(false);
    this.saved = { w: this.w, state: this.state, st: this.st, at: this.players.map((p) => ({ ...p, load: [...p.load] })) };
    const w = this.w = this.newWorld(makeLayout(11, 1 + Math.floor(this.rand() * 40), this.land));
    w.bonus = true; w.limit = w.time = 25;
    this.fillBonus(w);
    for (const p of this.players) { p.load = []; this.place(p); }
    this.setState('intro');
    this.emit('bonus');
  }
  fillBonus(w) {
    const { map } = w, kinds = ['coin', 'gem', 'bill', 'ruby'];
    for (let f = 0; f < map.n; f++) for (const s of map.floors[f].segs) {
      const n = Math.floor((s[1] - s[0]) / 1.7);
      for (let i = 0; i < n; i++) { const x = s[0] + ((i + 0.5) * (s[1] - s[0])) / n; if (f || Math.abs(x) > 2.6) this.addItem(kinds[(f + i) % 4], x, f * FH + 0.5, true); }
    }
    const top = map.floors[map.n - 1].segs, s = top[Math.floor(this.rand() * top.length)];
    this.addItem('life', (s[0] + s[1]) / 2, (map.n - 1) * FH + 1.7, true);
  }
  endBonus(perfect) {
    const S = this.saved;
    this.saved = null;
    if (perfect) for (const p of this.players) if (!p.out) p.score += 10000;
    this.w = S.w;
    this.players.forEach((p, i) => {
      const o = S.at[i];
      if (p.out) return;
      Object.assign(p, { x: o.x, y: o.y, vx: 0, vy: 0, on: o.on, face: o.face, load: o.load, hold: o.hold * 0.5, dead: 0, inv: 3, beam: false });
    });
    this.w.shots = [];
    this.state = S.state; this.st = S.st;
    this.emit('bonusEnd', { perfect });
  }
  stepClock(dt) {
    const w = this.w;
    if (this.state !== 'play') return;
    w.time -= dt;
    if (!w.hurry && w.time < (w.bonus ? 6 : 12)) { w.hurry = true; this.emit('hurry'); }
    if (w.time <= 0 && !w.vampire) {
      const p = this.nearest(0, 0);
      w.vampire = { id: uid++, x: p && p.x > 0 ? -w.map.half - 1.5 : w.map.half + 1.5, y: w.map.H - 1, dir: 1, t: 0 };
      this.emit('vampire');
    }
    const v = w.vampire;
    if (!v) return;
    v.t += dt;
    const p = this.nearest(v.x, v.y);
    if (!p) return;
    // nothing hurts it, and platforms don't slow it down
    const dx = p.x - v.x, dy = p.y + 0.1 - v.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(4.4, 2.2 + v.t * 0.08);
    v.dir = Math.sign(dx) || v.dir;
    v.x += (dx / d) * sp * dt; v.y += (dy / d) * sp * dt + Math.sin(v.t * 5) * 0.6 * dt;
    if (Math.abs(dx) < 0.75 && Math.abs(dy) < 1 && !(p.inv > 0)) {
      this.kill(p);
      w.vampire = null; w.time = 30; w.hurry = false;
      if (w.bonus) {
        p.dead = 0;
        if (p.lives <= 0) p.out = true;
        this.endBonus(false);
      }
    }
  }

  // ---------------------------------------------------------------- bosses
  spawnBoss() {
    const kind = LEVELS[this.level - 1].boss, B = BOSSES[kind], { map } = this.w;
    const hp = B.hp + (this.level === LEVELS.length ? 2 : 0);
    this.w.boss = { id: uid++, kind, hp, max: hp, x: map.half - 2.6, y: 0, tx: 0, ty: 0, t: 0, cd: HOLD_FIRE, tele: 0, flash: 0, spawn: 1.2, parts: [], dying: 0, away: 0, move: 2, arc: null, dir: -1, trail: [], shotN: 0 };
    this.moveBoss(this.w.boss, 0);
  }
  moveBoss(b, dt) {
    const { map } = this.w, X = map.half - 2, top = map.H - 3.2, t = b.t, rage = 0.7 + 0.3 * (1 - b.hp / b.max), k = b.kind; // speeds up as it weakens
    const ox = b.x;
    b.ph = (b.ph || 0) + dt * rage;
    const h = b.ph;
    if (k === 'turkey') { b.x = Math.cos(h * 0.55) * X; b.y = top * (0.5 + 0.5 * Math.sin(h * 0.42 + 1)); }
    else if (k === 'flybot') { b.x = Math.cos(h * 0.7) * X; b.y = top * (0.5 + 0.5 * Math.cos(h * 0.31)); }
    else if (k === 'alienbot') { b.x = Math.cos(h * 0.5) * X * (0.75 + 0.25 * Math.sin(h * 1.3)); b.y = top * (0.5 + 0.45 * Math.sin(h * 0.75)); }
    else if (k === 'dragon') { b.x = Math.cos(h * 0.6) * X; b.y = 0.6 + (top + 0.8) * (0.5 + 0.5 * Math.sin(h * 0.37 + 1)) + Math.sin(h * 2.4) * 0.5; }
    else if (k === 'genie') {
      b.move -= dt * rage;
      if (b.away > 0) { b.away = Math.max(0, b.away - dt); if (!b.away) { const p = this.nearest(b.tx, b.ty); if (p && Math.abs(p.x - b.tx) < 2.6) b.tx = clamp(p.x + (p.x > 0 ? -2.6 : 2.6), -X, X); b.x = b.tx; b.y = b.ty; this.emit('magic', { x: b.x, y: b.y + 1.5 }); } }
      else if (b.move <= 0) { const p = this.nearest(b.x, b.y); b.move = 6; b.away = 0.9; b.tx = (this.rand() * 2 - 1) * X; b.ty = Math.min(map.n - 2, p && this.rand() < 0.45 ? this.floorOf(p.y) : Math.floor(this.rand() * (map.n - 1))) * FH + 0.2; this.emit('magic', { x: b.x, y: b.y + 1.5 }); }
      b.y += Math.sin(t * 2) * 0.35 * dt;
    } else if (k === 'bigoctopus') { // slides along a floor, then climbs to another
      b.move -= dt * rage;
      if (b.move <= 0) { b.move = 5; b.ty = Math.floor(this.rand() * (map.n - 1)) * FH; }
      b.x = Math.cos(h * 0.6) * X; b.y += (b.ty - b.y) * Math.min(1, dt * 1.6);
    } else if (k === 'twohead') { b.x = 0; b.y = 0; }
    else { // snowman, darumas and the scientist's robot leap from floor to floor
      if (b.arc) {
        b.arc.t += dt / 1.05;
        const q = Math.min(1, b.arc.t);
        b.x = b.arc.x0 + (b.arc.x1 - b.arc.x0) * q; b.y = b.arc.y0 + (b.arc.y1 - b.arc.y0) * q + Math.sin(q * Math.PI) * 2.4;
        if (q >= 1) { b.arc = null; b.move = 2.4; this.emit('stomp', { x: b.x, y: b.y }); }
      } else {
        b.move -= dt * rage;
        const p = this.nearest(b.x, b.y);
        if (b.move <= 0) {
          const f = this.rand() < 0.45 ? 0 : Math.floor(this.rand() * (map.n - 1));
          const s = map.floors[f].segs[Math.floor(this.rand() * map.floors[f].segs.length)];
          const want = p && this.rand() < 0.5 ? p.x : (this.rand() * 2 - 1) * X;
          const a = Math.max(-X, s[0] + 0.8), c = Math.min(X, s[1] - 0.8);
          b.arc = { t: 0, x0: b.x, y0: b.y, x1: a > c ? (s[0] + s[1]) / 2 : clamp(want, a, c), y1: f * FH };
          b.arc.x1 = clamp(b.arc.x1, -X, X);
          // it leaps near you, never right on top of you
          if (p && Math.abs(p.x - b.arc.x1) < 2.4) { const s = b.arc.x1 < p.x || p.x > X - 1 ? -1 : 1, x = p.x + s * 2.4; b.arc.x1 = clamp(Math.abs(x) > X ? p.x - s * 2.4 : x, -X, X); }
        } else if (k === 'scientist' && p && b.move > 0.4) b.x = clamp(b.x + Math.sign(p.x - b.x) * dt * 0.8, -X, X);
      }
    }
    // never pin anyone against a wall: back off far enough to leave the gap open, then drift back slowly
    const lim = b.lim ||= [-map.half, map.half]; // how far left and right it may go just now
    for (const i of [0, 1]) {
      const s = i ? 1 : -1;
      let want = map.half;
      for (const p of this.players) if (!p.out && !p.dead && s * p.x > map.half - PIN && p.y > b.y - 3.4 && p.y < b.y + (k === 'twohead' ? 7.5 : 4.6)) want = Math.min(want, s * p.x - ROOM);
      const now = s * lim[i];
      lim[i] = s * (want < now ? Math.max(want, Math.min(now, s * b.x + 0.3) - dt * 7) : Math.min(want, now + dt * 1.2));
    }
    b.x = clamp(b.x, Math.min(lim[0], 0), Math.max(lim[1], 0));
    if (Math.abs(b.x - ox) > 0.002) b.dir = Math.sign(b.x - ox);
    // where it can be hit, and where it hurts
    const P = b.parts, y = b.y;
    P.length = 0;
    const c = (x, yy, r) => P.push({ x, y: yy, r });
    if (k === 'turkey') { c(b.x, y + 1.1, 0.95); c(b.x, y + 2.9, 0.8); }
    else if (k === 'dragon') {
      b.trail.unshift({ x: b.x, y: b.y + 1 }); if (b.trail.length > 90) b.trail.pop();
      c(b.x, y + 1, 0.85);
      for (let i = 12; i < b.trail.length; i += 13) c(b.trail[i].x, b.trail[i].y, 0.5);
    } else if (k === 'twohead') {
      c(0, 1, 0.9);
      const reach = Math.min(map.half - 1.2, 5.2);
      b.heads = [-1, 1].map((s, i) => ({ x: s * (1.5 + (reach - 1.5) * (0.5 + 0.5 * Math.sin(h * 0.8 + i * 1.9))), y: 1.2 + (FH * 1.5) * (0.5 + 0.5 * Math.sin(h * 1.05 + i * 2.6)) }));
      for (const q of b.heads) { q.x = clamp(q.x, Math.min(lim[0], -0.6), Math.max(lim[1], 0.6)); c(q.x, q.y, 0.85); }
    } else if (k === 'daruma') { const n = Math.max(1, Math.ceil((b.hp / b.max) * 4)); b.stack = n; for (let i = 0; i < n; i++) c(b.x + Math.sin(t * 3 + i) * 0.1 * i, y + 0.55 + i * 0.95, 0.62); }
    else { c(b.x, y + 0.9, 0.95); c(b.x, y + 2.1, 0.85); }
  }
  stepBoss(b, dt) {
    b.t += dt; b.flash = Math.max(0, b.flash - dt);
    if (b.dying) {
      b.dying += dt;
      b.boom = (b.boom || 0) - dt;
      if (b.boom <= 0) { b.boom = 0.14; const c = b.parts[Math.floor(this.rand() * b.parts.length)]; this.emit('boom', { x: c.x + this.rand() - 0.5, y: c.y + this.rand() - 0.5 }); }
      if (b.dying > 2.4) {
        this.w.boss = null;
        for (let i = 0; i < 12; i++) this.addItem(i % 3 === 0 ? 'ruby' : i % 3 === 1 ? 'gem' : 'bill', b.x, b.y + 1.5);
        this.addItem(this.pickPower(), b.x, b.y + 1.5);
        this.emit('bossDead', { x: b.x, y: b.y + 1.5 });
      }
      return;
    }
    this.moveBoss(b, dt);
    if (this.state !== 'play') return;
    // just after a hit it's too dazed to hurt anyone: a chance to slip past
    b.daze = Math.max(0, (b.daze || 0) - dt);
    if (!b.away && !b.daze) for (const p of this.players) if (!p.out && !p.dead) for (const c of b.parts) if (Math.hypot(c.x - p.x, c.y - p.y - 0.65) < c.r * 0.88 + 0.42) { this.kill(p); break; }
    // it keeps calling helpers: they are the ammunition
    b.spawn -= dt;
    const map = this.w.map, cap = map.land ? 3 : 2;
    if (b.spawn <= 0 && this.w.enemies.length < cap) {
      b.spawn = 3.2;
      const pool = LEVELS[this.level - 1].enemies, k = pool[Math.floor(this.rand() * pool.length)];
      const e = this.addEnemy(k, clamp(b.x + (this.rand() - 0.5) * 3, -map.half + 1, map.half - 1), Math.max(b.y, 1) + 1.4);
      e.vy = 6; e.stun = 1.5; this.emit('summon', { x: e.x, y: e.y });
    }
    const rage = 1 + 0.3 * (1 - b.hp / b.max) + this.level * 0.015;
    if (b.tele > 0) { b.tele -= dt; if (b.tele <= 0 && !b.away) this.bossAttack(b); }
    else if ((b.cd -= dt * rage) <= 0 && !b.away) { b.cd = 4.4; b.tele = BOSS_WINDUP; this.emit('bossTele', { x: b.x, y: b.y + 1.5 }); }
  }
  bossAttack(b) {
    const p = this.nearest(b.x, b.y), x = b.x, y = b.y + 1.5, k = b.kind;
    if (!p) return;
    b.shotN++;
    const aim = Math.atan2(p.y + 0.6 - y, p.x - x);
    const ray = (a, v, type, r = 0.3, sx = x, sy = y) => this.shoot(sx, sy, Math.cos(a) * v * 0.85, Math.sin(a) * v * 0.85, type, 0, 6, r, true);
    const fan = (n, spread, v, type, r) => { for (let i = 0; i < n; i++) ray(aim + (i - (n - 1) / 2) * spread, v, type, r); };
    const ring = (n, v, type) => { for (let i = 0; i < n; i++) ray(b.t + (i / n) * Math.PI * 2, v, type); };
    const lobs = (n, type, r = 0.3) => { for (let i = 0; i < n; i++) this.shoot(x, y, ((i - (n - 1) / 2) * 5) / Math.max(1, n - 1) * 2 + Math.sign(p.x - x), 7 + (i % 2) * 2, type, 15, 6, r); };
    if (k === 'turkey') lobs(4, 'egg', 0.34);
    else if (k === 'genie') b.shotN % 2 ? ring(8, 3.6, 'magic') : fan(3, 0.28, 5, 'magic', 0.36);
    else if (k === 'flybot') b.shotN % 2 ? fan(3, 0.2, 7, 'laser') : [-1, 1].forEach((s) => ray(s > 0 ? 0 : Math.PI, 7, 'laser'));
    else if (k === 'bigoctopus') b.shotN % 2 ? fan(3, 0.4, 4.6, 'ink', 0.36) : lobs(4, 'ink', 0.36);
    else if (k === 'dragon') fan(3, 0.2, 5.6, 'fire', 0.36);
    else if (k === 'bigsnowman') lobs(4, 'snow', 0.44);
    else if (k === 'twohead') for (const h of b.heads) { const a = Math.atan2(p.y + 0.6 - h.y, p.x - h.x); ray(a, 4.8, 'seed', 0.28, h.x, h.y); }
    else if (k === 'daruma') b.shotN % 2 ? lobs(3, 'mini', 0.42) : [-1, 1].forEach((s) => this.shoot(x + s, b.y + 0.4, s * 5.5, 0, 'mini', 0, 5, 0.42));
    else if (k === 'alienbot') b.shotN % 2 ? ring(8, 3.8, 'plasma') : fan(3, 0.22, 6.5, 'plasma');
    else {
      const m = b.shotN % 3;
      if (m === 1) fan(3, 0.25, 6.5, 'laser');
      else if (m === 2) for (const s of [-1, 1]) { this.shoot(x + s, y + 1, s * 3, 4, 'missile', 0, 4.2, 0.32, true); this.w.shots.at(-1).home = true; }
      else ring(8, 4, 'plasma');
    }
  }
  hitBoss(b, ball) {
    ball.gone = true;
    b.hp -= ball.n; b.flash = 0.35; b.daze = 1.5;
    ball.p.score += 1000 * ball.n;
    this.emit('points', { x: ball.x, y: ball.y + 1.5, pts: 1000 * ball.n });
    this.emit('shatter', { x: ball.x, y: ball.y + ball.r, n: ball.n });
    this.emit('bossHit', { x: ball.x, y: ball.y, n: ball.n });
    if (this.rand() < 0.5) this.drop(ball.x, ball.y + 0.5, ball.n);
    if (b.hp <= 0) {
      b.hp = 0; b.dying = 0.001; this.w.shots = []; this.w.vampire = null; this.w.time += 20;
      for (const e of this.w.enemies) { e.gone = true; this.emit('bowl', { x: e.x, y: e.y, kind: e.kind }); this.drop(e.x, e.y + 0.5); }
      this.w.enemies = [];
      ball.p.score += 20000;
      this.emit('bossDown', { x: b.x, y: b.y + 1.5 });
    }
  }

  // ---------------------------------------------------------------- the phone was turned
  turn(land) {
    if (land === this.land) return;
    this.land = land;
    for (const w of new Set([this.w, this.saved?.w].filter(Boolean))) {
      const a = w.map, m = makeLayout(w.bonus ? 11 : this.level, this.stage, land), kx = (m.half - 1) / (a.half - 1);
      w.map = m;
      const fix = (o) => {
        const f = clamp(Math.floor((o.y + 0.05) / FH), 0, a.n - 1), over = o.y - f * FH;
        const nf = Math.round((f / (a.n - 1)) * (m.n - 1));
        o.x = clamp(o.x * kx, -m.half + 0.8, m.half - 0.8); o.y = nf * FH + over + 0.05; o.on = -1;
        if (o.state === 'hop') { o.state = 'walk'; o.vy = 0; }
      };
      for (const l of [w.enemies, w.balls, w.bubbles]) l.forEach(fix);
      if (w.bonus) { w.items = []; this.fillBonus(w); } else w.items.forEach(fix);
      w.shots = [];
      if (w.boss) { w.boss.arc = null; w.boss.trail = []; fix(w.boss); this.moveBoss(w.boss, 0); }
      if (w === this.w) for (const p of this.players) { fix(p); p.inv = Math.max(p.inv, 1.5); }
      else this.saved.at.forEach(fix);
    }
    this.emit('turned');
  }
}
