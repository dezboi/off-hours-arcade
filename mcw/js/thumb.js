// Reads one thumb on the pad. x, y are pixels from the pad's middle (y up), t is in milliseconds.
// Sideways is simply which side the thumb is on. A jump is either a press on the up arrow itself, or a push up from
// wherever the thumb is resting. The resting point follows slow drift, so a thumb creeping upward never jumps by accident.
export const PUSH = 40;       // how far above the resting point counts as a push, in pixels
const SETTLE = 500;           // how slowly the resting point follows the thumb, in milliseconds
const DOWN = 14;              // how far the thumb must come back before it can jump again
const DWELL = 90;             // sliding slowly on to the up arrow counts once the thumb has stayed this long

export class Thumb {
  constructor(size, arm) { this.half = size / 2; this.arm = arm; this.x = 0; this.up = false; this.on = null; }
  onArrow(x, y) { return Math.abs(x) < this.arm / 2 + 3 && y > this.arm / 2; }
  side(x) { return Math.abs(x) > this.half * 0.27 ? Math.sign(x) : 0; }
  // each returns true when Morgan should jump
  press(x, y, t) { this.rest = this.last = this.peak = y; this.t = t; this.on = null; this.x = this.side(x); this.up = this.onArrow(x, y); return this.up; }
  move(x, y, t) {
    this.rest += (this.last - this.rest) * (1 - Math.exp(-(t - this.t) / SETTLE)); this.last = y; this.t = t; this.x = this.side(x);
    if (y < this.rest) this.rest = y;
    if (this.up) { this.peak = Math.max(this.peak, y); if (y < this.peak - DOWN) { this.up = false; this.rest = y; this.on = null; } return false; }
    if (this.onArrow(x, y)) this.on ??= t; else this.on = null;
    return y - this.rest > PUSH && this.jump(y);
  }
  // called while the thumb is still, too
  wait(t) { return !this.up && this.on !== null && t - this.on > DWELL && this.jump(this.last); }
  jump(y) { this.up = true; this.peak = y; return true; }
  lift() { this.x = 0; this.up = false; this.on = null; }
}
