// Reads one thumb on the stick. x, y are pixels from the stick's middle (y up), t is in milliseconds.
// Sideways is simply which side the thumb is on. Up (jump) and down (drop) each need a deliberate push: either the
// thumb goes straight to the top or bottom of the stick, or it pushes that way from wherever it is resting. The resting
// point follows slow drift, so a thumb creeping up or down never does it by accident. One push is one jump or drop.
// M&CW and POP PALOOZA each carry a copy of this file; keep them the same.
export const PUSH = 40;       // how far past the resting point counts as a push, in pixels
const SETTLE = 500;           // how slowly the resting point follows the thumb, in milliseconds
const BACK = 14;              // how far the thumb must come back before it can push again
const DWELL = 90;             // sliding slowly to the top or bottom counts once the thumb has stayed this long
const STEEP = 1.3;            // a drop must point more down than sideways, so running never drops you

// one direction; y here is how far the thumb is that way
class Push {
  constructor(arm, steep) { this.arm = arm; this.steep = steep; this.lift(); }
  lift() { this.on = this.spent = false; this.since = null; }
  straight(x, y) { return Math.abs(x) < this.arm / 2 + 3 && y > this.arm / 2; }
  press(x, y, t) { this.rest = this.last = this.peak = y; this.t = t; this.since = null; this.on = this.spent = this.straight(x, y); return this.on; }
  move(x, y, t) {
    this.rest += (this.last - this.rest) * (1 - Math.exp(-(t - this.t) / SETTLE)); this.last = y; this.t = t;
    if (y < this.rest) this.rest = y;
    if (this.on) { this.peak = Math.max(this.peak, y); if (y < this.peak - BACK) { this.on = false; this.rest = y; this.since = null; } return false; }
    // a slow trip back to the middle isn't a second push: the thumb must leave the top or bottom first
    if (!this.straight(x, y)) { this.since = null; this.spent = false; } else if (!this.spent) this.since ??= t;
    // measured from the middle at least, so letting the stick come back from the other side is never a push
    return y - Math.max(0, this.rest) > PUSH && Math.abs(x) <= y * this.steep && this.go();
  }
  wait(t) { return !this.on && this.since !== null && t - this.since > DWELL && this.go(); }
  go() { this.on = this.spent = true; this.peak = this.last; return true; }
}

export class Thumb {
  constructor(size, arm) { this.half = size / 2; this.x = 0; this.u = new Push(arm, Infinity); this.d = new Push(arm, STEEP); }
  get up() { return this.u.on; }
  get down() { return this.d.on; }
  side(x) { return Math.abs(x) > this.half * 0.27 ? Math.sign(x) : 0; }
  // each returns 1 to jump, -1 to drop, 0 for neither
  press(x, y, t) { this.x = this.side(x); return this.u.press(x, y, t) - this.d.press(x, -y, t); }
  move(x, y, t) { this.x = this.side(x); return this.u.move(x, y, t) - this.d.move(x, -y, t); }
  wait(t) { return this.u.wait(t) - this.d.wait(t); } // called while the thumb is still, too
  lift() { this.x = 0; this.u.lift(); this.d.lift(); }
}
