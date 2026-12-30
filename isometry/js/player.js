// How the explorer moves: walking, wading, going up slopes and stairs, dropping off ledges.
import { STEP } from './land.js';
const WALK = 4.6, WADE = 2.7, GIRTH = 0.27;
export const DROP = 3.2;                              // the furthest the explorer will drop
const LEAP = 7.2, PULL = 22;                          // how hard a jump pushes off, and how fast things fall: just enough for a ledge one step high
export class Player {
  constructor() { Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, face: 0, pace: 0, stride: 0, air: false, wet: false, jump: true, walked: 0, kx: 0, kz: 0, quick: 1, slow: 1, pull: 1 }); }
  put(x, z, y, face = 0) { Object.assign(this, { x, y, z, vx: 0, vy: 0, vz: 0, face, pace: 0, air: false, jump: true, kx: 0, kz: 0, leap: null, seat: null }); }
  // the furthest drop that can be stepped off
  get reach() { return this.floats ? 99 : this.pull < 1 ? DROP * 2 : DROP; }
  // can the edge of the body move to here from the height it is at?
  free(w, x, z) { if (w.shut(x, z)) return false; const h = w.floor(x, z); return h - this.y <= (this.air ? 0.3 : STEP) && (this.air ? this.from : this.y) - h <= this.reach; }
  // how many corners of the body are clear of walls there
  fits(w, x, z) { let n = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) if (this.free(w, x + a * GIRTH * 0.7, z + b * GIRTH * 0.7)) n++; return n; }
  // too narrow a gap to stand in: pushed out by one thing, straight back into another
  tight(w, x, z) { const q = { x, z, y: this.y, air: this.air }; for (let k = 0; k < 2; k++) if (!w.clear(q, GIRTH)) return false; const a = q.x, b = q.z; w.clear(q, GIRTH); return Math.hypot(q.x - a, q.z - b) > 0.05; }
  hop() { if (this.air || this.leap) return false; this.air = this.hopped = true; this.from = this.y; this.vy = (this.wet ? LEAP * 0.86 : LEAP) * (this.spring || 1) * (this.pull < 1 ? Math.sqrt(this.pull) * 1.35 : 1); return true; }
  // `pull` is how strong gravity is: less than 1 on the moon, where jumps go nearly twice as high and hang in the air, and longer drops are safe
  // dx, dz: which way to go in the world, up to length 1
  // thrown through the air to a set place
  throw(x, z, y) { this.leap = { t: 0, sx: this.x, sz: this.z, sy: this.y, x, z, y, up: Math.max(1.4, y - this.y + 1.5), time: 0.85 }; this.air = true; this.vx = this.vz = this.vy = this.kx = this.kz = 0; this.face = Math.atan2(x - this.x, z - this.z); }
  // up or down a cliff on a line: `c` comes from cliffs.js. The steps are out to the rock, along it, and off at the other end.
  scale(c) {
    const [hx, hz] = c.hang, h = c.top - c.low, L = c.land, path = c.up ? [[hx, this.y, hz, 0.15], [hx, this.y, hz, 0.3], [hx, this.y + 0.25, hz, 0.15], [hx, c.top - 0.1, hz, h / 6], [L.x, L.y, L.z, 0.3]] : [[hx, c.top, hz, 0.35], [hx, L.y + 0.1, hz, h / 5.5], [L.x, L.y, L.z, 0.2]];
    this.leap = { line: c.up ? 'pcad' : 'rope', c, t: 0, path, step: 0, k: 0, from: [this.x, this.y, this.z], turn: Math.atan2(-c.out[0], -c.out[1]) }; this.air = true; this.hopped = false; this.from = this.y; this.pace = 0; this.vx = this.vz = this.vy = this.kx = this.kz = 0;
  }
  climb(dt, fx) {
    const l = this.leap; l.t += dt; l.k += dt; while (l.step < l.path.length && l.k >= l.path[l.step][3]) { l.k -= l.path[l.step][3]; l.from = l.path[l.step++]; }
    if (l.step >= l.path.length) { const e = l.path.at(-1); this.x = e[0]; this.y = e[1]; this.z = e[2]; this.leap = null; this.air = false; fx?.('land', this); return; }
    const e = l.path[l.step], k = l.k / e[3]; this.x = l.from[0] + (e[0] - l.from[0]) * k; this.y = l.from[1] + (e[1] - l.from[1]) * k; this.z = l.from[2] + (e[2] - l.from[2]) * k; const d = l.turn - this.face; this.face += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);
  }
  move(w, dx, dz, dt, fx) {
    if (this.leap?.line) { this.climb(dt, fx); return; }
    if (this.leap) { const l = this.leap, k = (l.t = Math.min(1, l.t + dt / l.time)); this.x = l.sx + (l.x - l.sx) * k; this.z = l.sz + (l.z - l.sz) * k; this.y = l.sy + (l.y - l.sy) * k + (l.up - Math.max(0, l.y - l.sy) * 0.5) * 4 * k * (1 - k); if (k === 1) { this.leap = null; this.air = false; this.y = l.y; fx?.('land', this); } return; }
    const len = Math.hypot(dx, dz), t = w.tile(this.x, this.z); if (!t) return; this.wet = t.kind > 0 && !this.air;
    const top = (this.wet && !this.wades ? WADE : WALK) * this.quick * this.slow, k = 1 - Math.exp(-dt * (len > 0.05 ? 13 : 17)); this.vx += (dx * top - this.vx) * k; this.vz += (dz * top - this.vz) * k;
    const steps = Math.max(1, Math.ceil((Math.hypot(this.vx + this.kx, this.vz + this.kz) * dt) / 0.12)), ox = this.x, oz = this.z;
    for (let i = 0; i < steps; i++) {
      const mx = ((this.vx + this.kx) * dt) / steps, mz = ((this.vz + this.kz) * dt) / steps, was = [this.x, this.z];
      if (mx) { const e = this.x + mx + Math.sign(mx) * GIRTH; if (this.free(w, e, this.z - GIRTH * 0.7) && this.free(w, e, this.z + GIRTH * 0.7) && this.free(w, e, this.z) && this.free(w, this.x + mx, this.z)) this.x += mx; else this.vx *= 0.5; }
      if (mz) { const e = this.z + mz + Math.sign(mz) * GIRTH; if (this.free(w, this.x - GIRTH * 0.7, e) && this.free(w, this.x + GIRTH * 0.7, e) && this.free(w, this.x, e) && this.free(w, this.x, this.z + mz)) this.z += mz; else this.vz *= 0.5; }
      const here = [this.x, this.z]; w.clear(this, GIRTH); if (this.x === here[0] && this.z === here[1]) continue; if (!this.free(w, this.x, this.z) || (this.tight(w, this.x, this.z) && !this.tight(w, ...was))) [this.x, this.z] = was;
      else { const n = this.fits(w, ...was); if (this.fits(w, this.x, this.z) < n) { if (this.fits(w, was[0], this.z) >= n) this.x = was[0]; else if (this.fits(w, this.x, was[1]) >= n) this.z = was[1]; else [this.x, this.z] = was; } } // never pushed into a wall by a piece of furniture, and wedged there
    }
    const fade = Math.exp(-dt * 7); this.kx *= fade; this.kz *= fade; const went = Math.hypot(this.x - ox, this.z - oz), g = w.floor(this.x, this.z), speed = went / dt; this.walked += went;
    if (this.air || g < this.y - 0.42) { if (!this.air) { this.air = true; this.from = this.y; this.vy = 1.6; } this.vy = Math.max(this.floats ? -4.5 : -30, this.vy - PULL * this.pull * dt); this.y += this.vy * dt; if (this.y <= g && this.vy <= 0) { this.y = g; this.air = this.hopped = false; this.vy = 0; const wet = w.tile(this.x, this.z).kind; fx?.(wet ? 'splash' : 'land', this); } }
    else this.y += (g - this.y) * (1 - Math.exp(-dt * 20));
    this.pace += (Math.min(1, speed / (WALK * 0.85)) - this.pace) * Math.min(1, dt * 12); const before = Math.floor(this.stride / Math.PI); this.stride += went * 3.1; if (!this.air && Math.floor(this.stride / Math.PI) !== before && this.pace > 0.3) fx?.(this.wet ? 'wade' : 'step', this);
    if (len > 0.08 && !this.lock) { let d = Math.atan2(dx, dz) - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * (1 - Math.exp(-dt * 14)); }
  }
}
