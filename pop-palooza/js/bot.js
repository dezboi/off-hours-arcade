// A simple player: it runs the demo behind the title screen and plays the tests.
import { FH } from './levels.js';
export class Bot {
  constructor(g, i = 0) { this.g = g; this.i = i; this.jump = 0; this.stuck = 0; }
  think(dt) {
    const { g } = this, p = g.players[this.i], w = g.w, out = { x: 0, jump: false, beam: false };
    if (!p || p.dead || p.out || g.state === 'intro') return out;
    this.jump -= dt;
    const hop = () => { if (p.on >= 0 && this.jump <= 0) { this.jump = 0.35; } };
    const boss = w.boss && !w.boss.dying ? w.boss : null;
    const same = (o) => Math.abs(o.y - p.y) < 0.9;
    let goal = null;
    const foes = w.enemies.filter((e) => e.state !== 'suck' && e.hide <= 0);
    if (p.load.length) {
      // face the boss (or the crowd) and let go
      const mark = boss ? boss.parts.find((c) => Math.abs(c.y - p.y - 0.6) < c.r + 0.5) : { x: p.x + p.face };
      const want = mark && Math.sign(mark.x - p.x);
      if (mark && want === p.face) return out;
      out.beam = p.hold < 5;
      if (mark) { out.x = want; out.beam = false; if (p.beam && p.pulling) return out; }
      else goal = boss;
    } else if (w.items.length && (w.bonus || !foes.length)) goal = w.items.slice().sort((a, b) => dist(a, p) - dist(b, p))[0];
    else if (foes.length) goal = foes.slice().sort((a, b) => dist(a, p) - dist(b, p))[0];
    else if (w.bubbles.length) goal = w.bubbles[0];
    if (!goal) return out;
    const dx = goal.x - p.x;
    if (same(goal) || (w.items.includes(goal) && goal.y > p.y - 0.5 && goal.y < p.y + 1.5)) {
      out.x = Math.sign(dx);
      if (foes.includes(goal) && Math.abs(dx) < g.reach(p) - 0.2) {
        if (p.face === Math.sign(dx)) { out.beam = true; out.x = 0; } else out.x = Math.sign(dx) * 0.5;
      }
      if (p.vx === 0 && Math.abs(dx) > 1 && out.x && p.wall) hop();
      if (Math.abs(dx) < 0.2) out.x = 0;
    } else if (goal.y > p.y + 0.9) { out.x = Math.abs(dx) > 1.5 ? Math.sign(dx) : 0; hop(); }
    else {
      const f = Math.round(p.y / FH), gaps = w.map.floors[f]?.gaps || [];
      if (p.on > 0 && gaps.length) {
        const c = gaps.map((q) => (q[0] + q[1]) / 2).sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0];
        out.x = Math.sign(c - p.x);
        if (p.wall) hop();
      }
    }
    // hop over shots and anything about to touch us
    for (const s of w.shots) if (Math.abs(s.x - p.x) < 2 && s.y > p.y - 0.3 && s.y < p.y + 1.4 && (s.still ? out.x === Math.sign(s.x - p.x) : Math.sign(p.x - s.x) === Math.sign(s.vx))) hop();
    if (boss) for (const c of boss.parts) if (Math.hypot(c.x - p.x, c.y - p.y - 0.6) < c.r + 1.7) { out.x = Math.sign(p.x - c.x) || 1; out.beam = out.beam && p.load.length > 0; if (Math.abs(p.x) > w.map.half - 1.2) { out.x = -Math.sign(p.x); hop(); } }
    out.jump = this.jump > 0.1;
    return out;
  }
}
const dist = (a, p) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) * 2.5;
