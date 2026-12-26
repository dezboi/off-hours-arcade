// A simple player: it runs the demo behind the title screen and plays the tests.
import { FH } from './levels.js';
const graphs = new WeakMap();
// how the ledges connect: up through the one above, across a gap, or off the edge
function graph(m) {
  if (graphs.has(m)) return graphs.get(m);
  const N = m.floors.flatMap((F, f) => F.segs.map((s) => ({ f, a: s[0], b: s[1], to: [] })));
  const under = (x, f) => { for (let k = f - 1; k >= 0; k--) { const n = N.find((q) => q.f === k && x > q.a && x < q.b); if (n) return n; } for (let k = m.n - 1; k >= 0; k--) { const n = N.find((q) => q.f === k && x > q.a && x < q.b); if (n) return n; } return null; };
  for (const n of N) {
    for (const o of N) {
      if (o === n) continue;
      if (o.f === n.f + 1) { const a = Math.max(n.a, o.a), b = Math.min(n.b, o.b); if (b - a > 0.3) n.to.push({ o, how: 'up', x: (a + b) / 2, a: a + 0.2, b: b - 0.2 }); else if (a - b < 2) n.to.push({ o, how: 'leap', x: o.a > n.b - 0.4 ? n.b - 0.25 : n.a + 0.25, d: o.a > n.b - 0.4 ? 1 : -1 }); }
      if (o.f === n.f) { const g = o.a > n.b ? o.a - n.b : n.a - o.b; if (g <= 3) n.to.push({ o, how: 'leap', x: o.a > n.b ? n.b - 0.2 : n.a + 0.2, d: o.a > n.b ? 1 : -1 }); }
    }
    for (const d of [-1, 1]) { const x = d < 0 ? n.a - 0.5 : n.b + 0.5; if (Math.abs(x) < m.half) { const o = under(x, n.f); if (o && o !== n) n.to.push({ o, how: 'off', x: d < 0 ? n.a - 0.6 : n.b + 0.6, d }); } }
  }
  graphs.set(m, N); return N;
}
export class Bot {
  constructor(g) { this.g = g; this.stuck = 0; this.hold = 0; this.t = 0; }
  think(dt) {
    const g = this.g, w = g.w, p = g.p, out = { x: 0, jump: false, fire: false };
    if (p.dead || !['play', 'clear'].includes(g.state)) return out;
    this.t += dt;
    const N = graph(w.map), at = (x, y) => { const f = Math.max(0, Math.floor((y + 0.3) / FH)); for (let k = f; k >= 0; k--) { const n = N.find((q) => q.f === k && x > q.a - 0.4 && x < q.b + 0.4); if (n) return n; } return N[0]; };
    const foes = w.enemies.filter((e) => e.state === 'free'), full = w.bubbles.filter((b) => b.foe), dist = (o) => Math.abs(o.x - p.x) + Math.abs(o.y - p.y) * 2.2;
    const near = (a) => a.slice().sort((q, r) => dist(q) - dist(r))[0];
    const threat = foes.concat(w.shots).find((e) => Math.abs(e.x - p.x) < 1.7 && Math.abs(e.y - p.y) < 1.1);
    const caught = near(full), foe = near(foes);
    const boss = w.boss;
    let goal = caught && (!foe || dist(caught) < dist(foe) + 6) ? { x: caught.x, y: caught.y - 0.5, touch: 1 } : foe;
    if (boss) goal = boss.state === 'caught' ? { x: boss.x, y: boss.y - 1.3, touch: 1 } : near(w.bubbles.filter((b) => b.element).map((b) => ({ x: b.x, y: b.y - 0.5, touch: 1 }))) || { x: boss.x, y: boss.y };
    if (w.waffle) goal = { x: 0, y: FH, touch: 1 }; else if (w.door) goal = { x: w.door.x, y: w.door.y, touch: 1 };
    else if (!goal || g.state === 'clear') goal = near(w.foods) && { ...near(w.foods), touch: 1 };
    // fire at anything level with us
    const mark = foes.concat(boss && boss.state !== 'caught' ? [{ x: boss.x, y: boss.y - 0.5 }] : []).find((e) => Math.abs(e.y - p.y) < (boss ? 1.6 : 0.8) && Math.abs(e.x - p.x) < (p.long ? 5.6 : 3.8) && (e.x - p.x) * p.face > 0);
    if (mark) out.fire = true;
    if (!goal) return out;
    const here = at(p.x, p.y), there = at(goal.x, goal.y), dx = goal.x - p.x;
    if (here === there || (goal.touch && Math.abs(dx) < 0.6 && goal.y > p.y && goal.y < p.y + 2.9)) {
      out.x = Math.abs(dx) > 0.15 ? Math.sign(dx) : 0;
      if (!goal.touch) { if (Math.abs(dx) < 2.2) { out.x = p.face === Math.sign(dx) ? 0 : Math.sign(dx); } }
      if (goal.touch && goal.y > p.y + 0.6 && Math.abs(dx) < 1) this.hold = 0.2;
    } else {
      // shortest way there
      const from = new Map([[here, null]]), q = [here];
      while (q.length && !from.has(there)) { const n = q.shift(); for (const e of n.to) if (!from.has(e.o)) { from.set(e.o, [n, e]); q.push(e.o); } }
      let step = null; for (let n = there; from.get(n); n = from.get(n)[0]) step = from.get(n)[1];
      if (!step) { out.x = Math.sin(this.t * 0.6) > 0 ? 1 : -1; if (Math.sin(this.t * 3) > 0.9) this.hold = 0.2; }
      else if (step.how === 'up') { const x = Math.max(step.a, Math.min(step.b, p.x)); out.x = Math.abs(x - p.x) > 0.12 ? Math.sign(x - p.x) : 0; if (!out.x && p.on >= 0) this.hold = 0.12; }
      else if (step.how === 'leap') { if (p.on < 0) out.x = step.d; else { out.x = Math.sign(step.x - p.x); if (Math.abs(step.x - p.x) < 0.2) { this.hold = 0.12; out.x = step.d; } } }
      else out.x = p.on >= 0 ? step.d : Math.abs(step.x - p.x) > 0.1 ? Math.sign(step.x - p.x) : 0;
    }
    if (threat && !(mark && p.cool < 0.05) && p.on >= 0 && !goal.touch) { if (p.face === Math.sign(threat.x - p.x)) out.fire = true; else out.x = Math.sign(threat.x - p.x) * 1; }
    // wedged? shake loose
    this.stuck = Math.abs(p.x - (this.lx ?? 0)) < 0.02 && Math.abs(p.y - (this.ly ?? 0)) < 0.02 ? this.stuck + dt : 0; this.lx = p.x; this.ly = p.y;
    if (this.stuck > 2.5) { this.away = 0.8; this.ad = Math.random() < 0.5 ? -1 : 1; this.stuck = 0; this.hold = 0.1; }
    if (this.away > 0) { this.away -= dt; out.x = this.ad; }
    this.hold -= dt; out.jump = this.hold > 0;
    return out;
  }
}
