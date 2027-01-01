// The people at the corner store: where they are and where they are going. Nothing here is drawn. Places are feet along the lot (u) and back from the middle of the street (v).
import { STORE, inLot } from './streets.js';
const { hypot, atan2, max, min } = Math, DOOR = [0, 71];
// way: places walked to in turn and then back again; null in the way means a wait, out of sight if it is at the door. Without a way they stand where they are and face look.
const FOLK = [
  { look: 0, way: [[-37, 54], [-24, 50], [-5, 62], DOOR], wait: 7 }, { look: 1, way: [[35, 54], [22, 49], [4, 62], DOOR], wait: 9, cart: true, start: 2 },
  { look: 2, way: [[-31, 15], [-29, 40], [-7, 61], DOOR], wait: 8, start: 1 }, { look: 3, way: [[-33, 14], [-31, 42], [-9, 64], DOOR], wait: 8, start: 1, small: true },
  { look: 4, way: [[-50, 14.5], [50, 14.5]], wait: 2 }, { look: 5, way: [[31, 15], [29, 38], [6, 60], DOOR], wait: 12, start: 3 },
  { look: 6, at: [-19, 65], to: [-14.5, 66] }, { look: 7, at: [-14.5, 66], to: [-19, 65] }, { look: 8, at: [17, 66.5], to: [10, 40] }, { look: 9, at: [44, 53], to: [47, 56] }];
export class Crowd {
  constructor() { this.all = STORE ? FOLK.map((f) => { const p = { f, i: f.start ?? 0, dir: 1, rest: 0, step: 0, going: false, inside: false }; [p.u, p.v] = f.at ?? f.way[p.i]; if (f.at) p.h = atan2(f.to[1] - p.v, f.to[0] - p.u); else p.h = 0; this.place(p); return p; }) : []; }
  place(p) { Object.assign(p, STORE.at(p.u, p.v)); p.a = STORE.turn(p.h); }
  step(dt, kid) {
    for (const p of this.all) { const { f } = p; if (!f.way) continue; if (p.rest > 0) { p.rest -= dt; p.going = false; continue; } p.inside = false;
      const [tu, tv] = f.way[p.i], d = hypot(tu - p.u, tv - p.v); if (d < 0.6) { if (p.i === 0 && p.dir < 0 || p.i === f.way.length - 1 && p.dir > 0) { p.dir *= -1; p.rest = f.wait; p.inside = f.way[p.i] === DOOR; } p.i = max(0, min(f.way.length - 1, p.i + p.dir)); continue; }
      const du = (tu - p.u) / d, dv = (tv - p.v) / d, X = STORE.at(p.u + du * 4, p.v + dv * 4); if (hypot(X.x - kid.x, X.z - kid.z) < 5) { p.going = false; continue; } // lets the bicycle by
      const s = min(d, 4.6 * dt); p.u += du * s; p.v += dv * s; p.step += s; p.going = true; p.h = atan2(dv, du); this.place(p); }
  }
  get blocks() { return this.all.filter((p) => !p.inside); }
}
export { inLot };
