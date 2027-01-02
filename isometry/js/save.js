// The saved game: kept in this browser, and written to or read from a file to move it to another machine.
const KEY = 'isometry.save'; export const VERSION = 8;
import { blank, blankPlace } from './game.js';
import { THEMES, TRAIL } from './themes.js';
import { WIDE, LONG, inTheWay } from './house.js';
import { sane } from './selves.js';
import { GEMS } from './arms.js';
import { suits } from './powers.js';
import { RES, OTHER, FOOD, TREASURE, WEAPON, DIGGER, WORN, STACK, SLOTS, PURSE, CLOTHES, HOMEWARE, ROOMFUL, MOVES, PLANS, TOOL, LESSONS } from './items.js';
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const counts = (o, ...lists) => tally(o, STACK * SLOTS, lists), tally = (o, most, lists) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, n]) => lists.some((l) => Object.hasOwn(l, k)) && Number.isInteger(n) && n > 0).map(([k, n]) => [k, Math.min(n, most)]));
const tiles = (a) => (Array.isArray(a) ? [...new Set(a.filter((t) => typeof t === 'string' && /^-?\d{1,7},-?\d{1,7}$/.test(t)))] : []);
const spot = (o) => o && [o.x, o.y, o.z].every(num);
// What the player carries and has done. Saves from step 1 have none of this and start fresh.
function carried(q) {
  const s = blank(); if (!q || typeof q !== 'object') return s; s.most = num(q.most) ? Math.max(5, Math.min(10, Math.round(q.most))) : 5; s.hp = num(q.hp) && q.hp > 0 ? Math.min(s.most, q.hp) : s.most; s.items = counts(q.items, RES, OTHER, FOOD); delete s.items.charm; s.treasure = tally(q.treasure, PURSE, [TREASURE]);
  if (Array.isArray(q.gear)) s.gear = [...new Set([...s.gear, ...q.gear.filter((g) => typeof g === 'string' && [WEAPON, DIGGER, WORN, TOOL].some((l) => Object.hasOwn(l, g)))])]; if (WEAPON[q.weapon] && s.gear.includes(q.weapon)) s.weapon = q.weapon; if (DIGGER[q.digger] && s.gear.includes(q.digger)) s.digger = q.digger;
  s.known = [...new Set([...(Array.isArray(q.known) ? q.known.filter((k) => typeof k === 'string' && Object.hasOwn(TREASURE, k)) : []), ...Object.keys(s.treasure)])]; s.time = num(q.time) ? Math.max(0, q.time) : 0; for (const k of ['store', 'orders', 'parcel']) { s.home[k] = counts(q.home?.[k], RES, OTHER, FOOD); delete s.home[k].charm; }
  if (Array.isArray(q.clothes)) s.clothes = [...new Set(q.clothes.filter((k) => typeof k === 'string' && Object.hasOwn(CLOTHES, k) && CLOTHES[k].cost))]; for (const k in s.look) { const c = q.look?.[k]; if (typeof c === 'string' && Object.hasOwn(CLOTHES, c) && CLOTHES[c].part === k && (!CLOTHES[c].cost || s.clothes.includes(c))) s.look[k] = c; const b = q.base?.[k] ?? s.look[k]; if (typeof b === 'string' && Object.hasOwn(CLOTHES, b) && CLOTHES[b].part === k && !CLOTHES[b].cost) s.base[k] = b; } s.self = sane(q.self);
  if (Array.isArray(q.moves)) s.moves = [...new Set(q.moves.filter((k) => typeof k === 'string' && Object.hasOwn(MOVES, k)))]; if (s.moves.includes(q.move)) s.move = q.move; if (Array.isArray(q.brews)) s.brews = LESSONS.filter((k) => q.brews.includes(k)); for (const [k, most] of Object.entries(PLANS)) { const n = q.scraps?.[k]; if (Number.isInteger(n) && n > 0) s.scraps[k] = Math.min(n, most); }
  for (const id of s.gear) { const o = q.fit?.[id]; if (!WEAPON[id] || !o || typeof o !== 'object') continue; const f = {}; if (typeof o.gem === 'string' && Object.hasOwn(GEMS, o.gem)) f.gem = o.gem; if (typeof o.part === 'string' && Object.hasOwn(OTHER, o.part) && suits(o.part, WEAPON[id])) f.part = o.part; if (f.gem || f.part) s.fit[id] = f; }
  if (num(q.home?.reaped)) s.home.reaped = Math.min(s.time, q.home.reaped);
  s.home.set = (Array.isArray(q.home?.set) ? q.home.set : []).filter((o) => o && typeof o.id === 'string' && Object.hasOwn(HOMEWARE, o.id) && [0, 1, 2].includes(o.level) && [0, 1, 2, 3].includes(o.turn) && num(o.x) && num(o.z) && o.x > 0 && o.x < WIDE && o.z > 0 && o.z < LONG).slice(0, ROOMFUL).map((o) => ({ id: o.id, level: o.level, x: o.x, z: o.z, turn: o.turn }));
  // the alchemy table came later: whatever stood in its place is waiting to be put down again
  const back = s.home.set.filter(inTheWay); s.home.set = s.home.set.filter((o) => !back.includes(o));
  let room = ROOMFUL - s.home.set.length; for (const [k, n] of Object.entries(tally(q.home?.goods, ROOMFUL, [HOMEWARE]))) { const m = Math.min(n, room); if (m) s.home.goods[k] = m; room -= m; } for (const o of back) if (room-- > 0) s.home.goods[o.id] = (s.home.goods[o.id] || 0) + 1;
  // `trail`: older saves have none, so it starts from the kinds of world they have seen. They don't say which alien world that was
  s.unfound = q.unfound === true; s.pearl = num(q.pearl) ? Math.max(0, Math.min(s.time + 300, q.pearl)) : 0; s.unhurt = q.unhurt === true; s.won = num(q.won) ? Math.max(0, Math.round(q.won)) : 0; s.kills = num(q.kills) ? Math.max(0, Math.round(q.kills)) : 0; if (Array.isArray(q.been)) s.been = [...new Set(['plain', ...q.been.filter(theme)])]; s.trail = [...new Set(Array.isArray(q.trail) ? q.trail.filter((k) => TRAIL.includes(k)) : s.been.filter((k) => k !== 'alien').map((k) => k + ':0').filter((k) => TRAIL.includes(k)))]; return Object.assign(s, placed(q));
}
// What belongs to one world.
function placed(q) {
  const s = blankPlace(); s.dug = tiles(q.dug); s.opened = tiles(q.opened); s.fires = tiles(q.fires); s.broken = tiles(q.broken); s.link = tiles([q.link])[0] || null; if (q.picked && typeof q.picked === 'object') for (const k of tiles(Object.keys(q.picked))) if (num(q.picked[k])) s.picked[k] = q.picked[k]; if (q.felled && typeof q.felled === 'object') for (const k of tiles(Object.keys(q.felled))) if (num(q.felled[k])) s.felled[k] = q.felled[k]; if (spot(q.safe)) { s.safe = { x: q.safe.x, y: q.safe.y, z: q.safe.z }; if (s.fires.includes(q.safeId)) s.safeId = q.safeId; }
  s.bags = (Array.isArray(q.bags) ? q.bags : []).filter(spot).map((b) => ({ x: b.x, y: b.y, z: b.z, items: counts(b.items, RES) })).filter((b) => Object.keys(b.items).length); return s;
}
const theme = (t) => typeof t === 'string' && Object.hasOwn(THEMES, t), at = (p) => p && [p.x, p.y, p.z, p.face].every(num) && Math.abs(p.x) <= 1e6 && Math.abs(p.z) <= 1e6;
// the other world, waiting where it was left
const other = (b) => (b && typeof b === 'object' && Number.isInteger(b.seed) && theme(b.world) && at(b.player) ? { seed: b.seed | 0, world: b.world, door: !!b.door, player: { x: b.player.x, y: b.player.y, z: b.player.z, face: b.player.face }, place: placed(b.place && typeof b.place === 'object' ? b.place : {}) } : null);
// Returns a clean save, or null if this isn't one.
export function check(o) {
  if (!o || typeof o !== 'object' || o.game !== 'isometry' || !num(o.version) || !Number.isInteger(o.seed)) return null; const p = o.player;
  if (!at(p) || (o.version >= 3 && !theme(o.world))) return null;
  return { game: 'isometry', version: o.version, saved: num(o.saved) ? o.saved : 0, seed: o.seed | 0, world: theme(o.world) ? o.world : 'plain', door: !!o.door, turn: num(o.turn) ? ((Math.round(o.turn) % 4) + 4) % 4 : 0, walked: num(o.walked) ? Math.max(0, o.walked) : 0, seconds: num(o.seconds) ? Math.max(0, o.seconds) : 0, player: { x: p.x, y: p.y, z: p.z, face: p.face }, life: carried(o.life), back: other(o.back), kept: other(o.kept), home: o.home && [o.home.x, o.home.z, o.home.face].every(num) && [0, 1, 2].includes(o.home.level) ? { x: o.home.x, z: o.home.z, level: o.home.level, face: o.home.face } : null };
}
const here = (q, p = q.seat || q) => ({ x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), face: +q.face.toFixed(3) });
// `kept` is the older of the two kept worlds while the player is on the prison planet, which is not one of them
// `g.out` is where the player stands in the world outside while they are at home
export const pack = (g) => ({ game: 'isometry', version: VERSION, saved: Date.now(), seed: g.seed, world: g.theme || 'plain', door: !!g.door, turn: ((g.turn % 4) + 4) % 4, walked: Math.round(g.p.walked), seconds: Math.round(g.seconds), player: here(g.out || g.p), life: { ...g.life, time: Math.round(g.life.time) }, back: g.back || null, kept: g.kept || null, home: g.out ? { x: +g.p.x.toFixed(3), z: +g.p.z.toFixed(3), level: g.house.level, face: +g.p.face.toFixed(3) } : null });
export const parse = (text) => { try { return check(JSON.parse(text)); } catch { return null; } };
export const load = () => { try { return parse(localStorage.getItem(KEY)); } catch { return null; } };
export const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export function exportFile(s) {
  const d = new Date(s.saved), two = (n) => String(n).padStart(2, '0'), name = `nowhere-save-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return name;
}
