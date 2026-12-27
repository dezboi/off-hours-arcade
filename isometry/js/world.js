// Keeps the land around the player loaded, and answers "how high is the ground here?" and "is something in the way?"
import { C, DEEP, floorAt } from './land.js';
import { KINDS } from './kinds.js';

const key = (a, b) => a + ',' + b;
export class World {
  constructor(view, makeWorker) { this.view = view; this.makeWorker = makeWorker; this.map = new Map(); this.asked = new Map(); this.inbox = []; this.seed = null; }
  open(seed) {
    this.view.clear(); this.map.clear(); this.asked.clear(); this.inbox = []; this.seed = seed | 0;
    if (!this.worker) { this.worker = this.makeWorker(); this.worker.onmessage = ({ data }) => { if (data.ready !== undefined) { if (data.ready === this.seed) this.ready?.(data.start); } else if (data.seed === this.seed) this.inbox.push(data); }; this.worker.onerror = (e) => this.fail?.(e); }
    return new Promise((ok) => { this.ready = ok; this.worker.postMessage({ seed: this.seed }); });
  }
  // Ask for what is near, nearest first, a few at a time; take in at most one finished chunk a frame.
  update(x, z, all = false) {
    const r = this.view.reach + 7, cx = Math.floor(x / C), cz = Math.floor(z / C), n = Math.ceil(r / C) + 1, want = [];
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
      const u = cx + a, v = cz + b, d = Math.hypot(Math.max(0, Math.abs((u + 0.5) * C - x) - C / 2), Math.max(0, Math.abs((v + 0.5) * C - z) - C / 2));
      if (d < r && !this.map.has(key(u, v)) && !this.asked.has(key(u, v))) want.push([d, u, v]);
    }
    want.sort((p, q) => p[0] - q[0]); for (const [, u, v] of want) { if (this.asked.size >= (all ? 99 : 4)) break; this.asked.set(key(u, v), 1); this.worker.postMessage({ cx: u, cz: v }); }
    for (let k = all ? 6 : 1; k > 0 && this.inbox.length; k--) this.take(this.inbox.shift());
    if (!this.inbox.length) for (const [id, c] of this.map) if (Math.hypot((c.cx + 0.5) * C - x, (c.cz + 0.5) * C - z) > r + C * 1.8) { this.view.drop(id); this.map.delete(id); break; }
    return want.length + this.asked.size + this.inbox.length;
  }
  take(c) {
    const id = key(c.cx, c.cz); this.asked.delete(id); if (this.map.has(id)) return; this.view.add(c); const solid = [];
    for (let i = 0; i < c.inst.length; i += 7) { const k = KINDS[c.inst[i]]; if (!k.r) continue; const x = c.inst[i + 1], z = c.inst[i + 3], s = c.inst[i + 5], t = c.inst[i + 4]; if (k.half) for (const e of [-1, 0, 1]) solid.push(x + Math.cos(t) * k.half * e * s, z - Math.sin(t) * k.half * e * s, k.r * s); else solid.push(x, z, k.r * s); }
    this.map.set(id, { cx: c.cx, cz: c.cz, h: c.h, shape: c.shape, kind: c.kind, solid });
  }
  tile(x, z) { const u = Math.floor(x), v = Math.floor(z), cx = Math.floor(u / C), cz = Math.floor(v / C), c = this.map.get(key(cx, cz)); if (!c) return null; const i = (v - cz * C) * C + u - cx * C; return { h: c.h[i], shape: c.shape[i], kind: c.kind[i] }; }
  floor(x, z) { const t = this.tile(x, z); return t ? floorAt(t, x - Math.floor(x), z - Math.floor(z)) : null; }
  // ground the player may not enter: too deep, not loaded yet
  shut(x, z) { const t = this.tile(x, z); return !t || t.kind === DEEP; }
  // push a circle out of any trees and rocks
  clear(p, r) {
    const cx = Math.floor(p.x / C), cz = Math.floor(p.z / C); let hit = false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const c = this.map.get(key(cx + a, cz + b)); if (!c) continue; const s = c.solid;
      for (let i = 0; i < s.length; i += 3) { const dx = p.x - s[i], dz = p.z - s[i + 1], m = r + s[i + 2], d2 = dx * dx + dz * dz; if (d2 < m * m && d2 > 1e-9) { const d = Math.sqrt(d2), k = (m - d) / d; p.x += dx * k; p.z += dz * k; hit = true; } }
    }
    return hit;
  }
}
