// The floating stick, as in the other arcade games: it appears wherever the thumb lands, and follows when the thumb goes
// past its rim. x, y are the thumb's place on the screen in pixels, with y going up; t is in milliseconds.
// Sideways runs. A push up is one jump, a push down is one drop. While running, the stick slowly levels itself with the
// thumb, so a thumb creeping up or down never jumps or drops by accident.
// M&CW and POP PALOOZA each carry a copy of this file; keep them the same.
export const RIM = 46;        // how far the knob goes from the middle, in pixels
export const PUSH = 36;       // how far up or down counts as a push
const SIDE = 10;              // how far sideways starts a run
const LEVEL = 400;            // how slowly the stick levels itself while running, in milliseconds
const BACK = 14, ARM = 15;    // a push ends when the thumb comes back this far, and another can start this near the middle
const AGAIN = 22;             // or after another flick this big without coming all the way back
const STEEP = 1.3;            // a drop must point more down than sideways, so starting to run never drops you
const clamp = (v, m) => Math.max(-m, Math.min(m, v));

export class Thumb {
  constructor(x, y, t) { this.ox = this.fx = this.rx = x; this.oy = this.fy = y; this.t = t; this.x = this.on = this.spent = this.kx = this.ky = 0; }
  get up() { return this.on > 0; }
  get down() { return this.on < 0; }
  // returns 1 to jump, -1 to drop, 0 for neither. ox, oy is then the middle of the stick, and kx, ky where the knob is
  move(x, y, t) {
    const k = 1 - Math.exp(-(t - this.t) / LEVEL); this.t = t;
    this.rx += (this.fx - this.rx) * k;                                 // where the thumb has been lately, sideways
    if (this.x && !this.on) this.oy += (this.fy - this.oy) * k;
    this.fx = x; this.fy = y;
    const v = y - this.oy, side = Math.abs(x - this.rx);
    this.kx = clamp(x - this.ox, RIM); this.ox = x - this.kx; this.x = Math.abs(this.kx) > SIDE ? Math.sign(this.kx) : 0;
    this.ky = clamp(v, RIM); this.oy = y - this.ky;
    if (this.on) { const h = this.ky * this.on; this.peak = Math.max(this.peak, h); if (h < this.peak - BACK) { this.spent = this.on; this.on = 0; this.low = h; } return 0; }
    if (this.spent) { const h = this.ky * this.spent; this.low = Math.min(this.low, h); if (h < ARM) this.spent = 0; else return h - this.low > AGAIN ? this.go(this.spent) : 0; }
    if (v > PUSH) return this.go(1);
    if (v < -PUSH && side <= -v * STEEP) return this.go(-1);
    return 0;
  }
  go(way) { this.on = way; this.spent = 0; this.peak = Math.abs(this.ky); return way; }
}
