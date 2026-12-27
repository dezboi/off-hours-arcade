// The saved game: kept in this browser, and written to or read from a file to move it to another machine.
const KEY = 'isometry.save'; export const VERSION = 1;
const num = (v) => typeof v === 'number' && Number.isFinite(v);
// Returns a clean save, or null if this isn't one.
export function check(o) {
  if (!o || typeof o !== 'object' || o.game !== 'isometry' || !num(o.version) || !Number.isInteger(o.seed)) return null; const p = o.player;
  if (!p || ![p.x, p.y, p.z, p.face].every(num) || Math.abs(p.x) > 1e6 || Math.abs(p.z) > 1e6) return null;
  return { game: 'isometry', version: o.version, saved: num(o.saved) ? o.saved : 0, seed: o.seed | 0, world: 'plain', turn: num(o.turn) ? ((Math.round(o.turn) % 4) + 4) % 4 : 0, walked: num(o.walked) ? Math.max(0, o.walked) : 0, seconds: num(o.seconds) ? Math.max(0, o.seconds) : 0, player: { x: p.x, y: p.y, z: p.z, face: p.face } };
}
export const pack = (g) => ({ game: 'isometry', version: VERSION, saved: Date.now(), seed: g.seed, world: 'plain', turn: ((g.turn % 4) + 4) % 4, walked: Math.round(g.p.walked), seconds: Math.round(g.seconds), player: { x: +g.p.x.toFixed(3), y: +g.p.y.toFixed(3), z: +g.p.z.toFixed(3), face: +g.p.face.toFixed(3) } });
export const parse = (text) => { try { return check(JSON.parse(text)); } catch { return null; } };
export const load = () => { try { return parse(localStorage.getItem(KEY)); } catch { return null; } };
export const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export function exportFile(s) {
  const d = new Date(s.saved), two = (n) => String(n).padStart(2, '0'), name = `isometry-save-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return name;
}
