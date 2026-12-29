// Who the explorer is: the choices on the New Game page and at the mirror at home (the user's design, 2026-12-29).
// The page never speaks of gender: the two bodies are shown as pictures, and everything else goes with either. explorer.js draws it all.
import { CLOTHES, PARTS, LOOK } from './items.js';
// '' is the figure from before there was a choice. Older saves keep it until a body is picked.
export const BODIES = { one: 'First body', two: 'Second body' };
export const SKINS = { ivory: ['Ivory', 0xfadcc2], peach: ['Peach', 0xf2c5a0], sand: ['Sand', 0xe9b48c], honey: ['Honey', 0xd99a66], amber: ['Amber', 0xc07f4e], chestnut: ['Chestnut', 0x9a5f3a], umber: ['Umber', 0x74452c], ebony: ['Ebony', 0x4e2f22] };
export const HAIRS = { short: 'Short', cropped: 'Cropped', curly: 'Curly', afro: 'Afro', bob: 'Bob', long: 'Long', ponytail: 'Ponytail', bun: 'Bun', braids: 'Braids', locs: 'Locs', mohawk: 'Mohawk', none: 'No hair' };
export const TINTS = { black: ['Black', 0x2a2230], darkbrown: ['Dark brown', 0x46291e], brown: ['Brown', 0x6a3b26], auburn: ['Auburn', 0x94401f], ginger: ['Ginger', 0xd0682a], blond: ['Blond', 0xe8bc5a], gray: ['Gray', 0x9a98a4], white: ['White', 0xf2eee8], pink: ['Pink', 0xf07ab4], purple: ['Purple', 0x8a56cc], blue: ['Blue', 0x3f86dc], green: ['Green', 0x46a860] };
export const EYES = { dark: ['Dark', 0x2a2030], brown: ['Brown', 0x7a4322], hazel: ['Hazel', 0xa8822e], green: ['Green', 0x3a9a4c], blue: ['Blue', 0x2f84dc], gray: ['Gray', 0x7f92a6] };
export const BEARDS = { none: 'None', mustache: 'Mustache', goatee: 'Goatee', short: 'Short beard', full: 'Full beard' };
export const DYES = { white: ['White', 0xf4f0e8], black: ['Black', 0x3a3646], gray: ['Gray', 0x8f95a4], brown: ['Brown', 0x8a5a38], red: ['Red', 0xdc4238], orange: ['Orange', 0xf58a32], yellow: ['Yellow', 0xf8cc3a], green: ['Green', 0x55ac4a], teal: ['Teal', 0x2aa89e], blue: ['Blue', 0x3a78d0], purple: ['Purple', 0x7e54be], pink: ['Pink', 0xf080b0] };
// `dye` is the color of the plain clothes on each part that has some
export const SELF = { name: '', body: '', skin: 'sand', hair: 'short', tint: 'brown', eyes: 'dark', beard: 'none', dye: { hat: 'yellow', top: 'teal', legs: 'blue', feet: 'brown' } };
// a name may be left out. Longer ones are cut, and so is anything that isn't a letter, a mark or the like
export const LONGEST = 16, named = (t) => (typeof t === 'string' ? [...t.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, LONGEST).join('').trim() : '');
const LISTS = { body: BODIES, skin: SKINS, hair: HAIRS, tint: TINTS, eyes: EYES, beard: BEARDS };
export const fresh = () => ({ ...SELF, dye: { ...SELF.dye } });
// a clean copy of what a save says, with anything unknown left as it was before there was a choice
export function sane(q) {
  const s = fresh(); if (!q || typeof q !== 'object') return s; const good = (list, v) => typeof v === 'string' && Object.hasOwn(list, v);
  s.name = named(q.name); for (const k in LISTS) if (good(LISTS[k], q[k])) s[k] = q[k]; for (const k in s.dye) if (good(DYES, q.dye?.[k])) s.dye[k] = q.dye[k]; return s;
}
// Someone new, by chance: { self, look }. `has` says which clothes may be used.
export function anyone(has = (id) => !CLOTHES[id].cost, rnd = Math.random) {
  const any = (o) => { const k = Object.keys(o); return k[Math.floor(rnd() * k.length)]; }, self = fresh(), look = { ...LOOK };
  for (const k in LISTS) self[k] = any(LISTS[k]); if (rnd() < 0.55) self.beard = 'none'; if (rnd() < 0.6) self.tint = any(Object.fromEntries(Object.entries(TINTS).slice(0, 6)));
  for (const k in self.dye) self.dye[k] = any(DYES); for (const k in PARTS) look[k] = any(Object.fromEntries(Object.entries(CLOTHES).filter(([id, c]) => c.part === k && has(id)))); return { self, look };
}
