// The rules: what is carried, digging, fighting, monsters, creatures, treasure, campfires and coming back.
// Nothing here draws. It tells the rest of the game what happened through `say`.
import { DEEP, LAVA, BUILT } from './land.js';
import { FIRE, CHEST, GLINT, PORTAL, BOUNCE, JUMP, LIFT, STAIR, BOOK, LADDER, COUNTER, SPOT } from './spots.js';
import { themeOf, sortOf } from './themes.js';
import { hash } from './noise.js';
import { hug, cliffAhead, dropAhead } from './cliffs.js';
import { isIndoor, inStore } from './rooms.js';
import { isTown } from './town.js';
import { isWild } from './sites.js';
import { GEMS, FITTINGS, price } from './arms.js';
import { fitted, suits, volley, might, landed, ail, steer, hop, leave, pooling } from './powers.js';
import { guard, reach } from './guard.js';
import { arena, duel, echo, awake, KAIWAN } from './kaiwan.js';
import { fresh, sane } from './selves.js';
import { GIFT, STACK, SLOTS, RES, TREASURE, WEAPON, DIGGER, WORN, POWER, FOOD, RECIPES, RARE, NAMES, SNACKS, CLOTHES, LOOK, HOMEWARE, ROOMFUL, MOVES, PLANS, STALLS, PRIZES, SEARCH, LOOT, PLANNED, GIFTS, COOKING, TOOL, POTION, LESSONS, MINERALS, GEMMED, FISHING, pick } from './items.js';

const KICK = {}, fists = (w) => ({ hurt: Math.max(1, Math.round((w.hurt / w.time) * 0.78) / 4), reach: 1.05, arc: 1.3, time: 0.17, shove: 3 }); // iron fists are as strong as the weapon that was put away, and a little more
const AROUND = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 2.4, -2.4, 2.8, -2.8, Math.PI]; // where fishing looks, off to each side of straight ahead
const wet = (t) => t && t.kind && t.kind !== BUILT; // water or lava, not a building
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2;
// hp: hearts it can take, hurt: hearts it takes off you, r: its size, like: the monster it moves like
export const MONSTER = {
  slime: { hp: 3, hurt: 0.5, r: 0.36, drop: { gel: 1 } }, bramble: { hp: 4, hurt: 1, r: 0.4, drop: { thorn: 3, root: 1 } }, beetle: { hp: 6, hurt: 1, r: 0.48, big: 1, drop: { shell: 1 } }, wasp: { hp: 2, hurt: 0.5, r: 0.28, fly: 1.0, drop: { stinger: 1 } },
  frostslime: { hp: 5, hurt: 0.5, r: 0.38, like: 'slime', chill: 2.5, drop: { frostgel: 1 } }, rockling: { hp: 8, hurt: 1, r: 0.46, like: 'beetle', big: 1, drop: { core: 1, flint: 1 } }, icebat: { hp: 4, hurt: 0.75, r: 0.28, fly: 1.1, like: 'wasp', drop: { fang: 1 } }, yeti: { hp: 11, hurt: 1.5, r: 0.55, big: 1, drop: { fur: 1 } },
  // desert
  scorpion: { hp: 8, hurt: 1, r: 0.46, like: 'beetle', big: 1, drop: { sting: 1 } }, cactling: { hp: 6, hurt: 1, r: 0.36, like: 'bramble', drop: { spine: 3 } }, vulture: { hp: 4, hurt: 0.75, r: 0.32, fly: 1.4, like: 'wasp', drop: { plume: 1 } }, sandspitter: { hp: 9, hurt: 1.25, r: 0.5, like: 'yeti', shot: 'sandball', big: 1, drop: { scale: 1 } },
  // volcanic lands. fire: the ember ward stops it
  magmaslime: { hp: 6, hurt: 1, r: 0.38, like: 'slime', fire: 1, drop: { magmagel: 1 } }, cinderback: { hp: 10, hurt: 1.25, r: 0.48, like: 'beetle', big: 1, drop: { plate: 1, obsidian: 1 } }, emberling: { hp: 4, hurt: 0.75, r: 0.26, fly: 1, like: 'wasp', fire: 1, drop: { ember: 1 } }, lavagolem: { hp: 14, hurt: 1.5, r: 0.58, like: 'yeti', shot: 'lavaball', fire: 1, big: 1, drop: { moltencore: 1 } },
  // the city
  sludge: { hp: 7, hurt: 0.75, r: 0.4, like: 'slime', drop: { sludgegel: 1 } }, conehead: { hp: 7, hurt: 1, r: 0.36, like: 'bramble', drop: { conetip: 1 } }, snapbin: { hp: 10, hurt: 1.25, r: 0.5, like: 'beetle', big: 1, drop: { hinge: 1, bolts: 1 } }, bulbug: { hp: 4, hurt: 0.75, r: 0.28, fly: 1.1, like: 'wasp', drop: { filament: 1 } }, hydrant: { hp: 13, hurt: 1.25, r: 0.52, like: 'yeti', shot: 'waterball', big: 1, drop: { valve: 1 } },
  // the suburbs
  soapling: { hp: 5, hurt: 0.5, r: 0.38, like: 'slime', drop: { suds: 1 } }, gnome: { hp: 6, hurt: 1, r: 0.32, like: 'bramble', drop: { gnomehat: 1 } }, mower: { hp: 9, hurt: 1.25, r: 0.48, like: 'beetle', big: 1, drop: { blade: 1 } }, paperbat: { hp: 4, hurt: 0.75, r: 0.27, fly: 1.1, like: 'wasp', drop: { newsprint: 1 } }, hosesnake: { hp: 10, hurt: 1, r: 0.5, like: 'yeti', shot: 'waterball', big: 1, drop: { hosecoil: 1 } },
  // the moon-base
  labjelly: { hp: 6, hurt: 0.75, r: 0.38, like: 'slime', drop: { labgel: 1 } }, sproutling: { hp: 7, hurt: 1, r: 0.34, like: 'bramble', drop: { vine: 1 } }, loaderbot: { hp: 10, hurt: 1.25, r: 0.48, like: 'beetle', big: 1, drop: { servo: 1 } }, zapfly: { hp: 4, hurt: 0.75, r: 0.27, fly: 1.1, like: 'wasp', drop: { sparkjar: 1 } }, vacuumbot: { hp: 13, hurt: 1.25, r: 0.52, like: 'yeti', shot: 'dustball', big: 1, drop: { airfilter: 1 } },
  // the security robot. mid: moves by the rules in guard.js, can't be knocked about, and `loot` is exactly what it leaves
  guardbot: { hp: 26, hurt: 1.5, r: 0.58, mid: 1, big: 1, fade: 0.8, drop: {}, loot: { coin: 6, titanium: 3, opal: 1, heart: 1, scrap: 1 } },
  // the wild worlds, one tougher monster in each
  greatboar: { hp: 18, hurt: 1, r: 0.62, mid: 1, big: 1, fade: 0.8, drop: {}, loot: { coin: 4, copper: 3, amber: 1, heart: 1, scrap: 1 } }, frostgiant: { hp: 28, hurt: 1.5, r: 0.66, mid: 1, big: 1, fade: 0.8, chill: 2, shot: 'iceboulder', drop: {}, loot: { coin: 5, iron: 3, crystal: 1, heart: 1, scrap: 1 } }, sandworm: { hp: 24, hurt: 1.5, r: 0.55, mid: 1, big: 1, fade: 0.8, drop: {}, loot: { coin: 5, gold: 3, turquoise: 1, heart: 1, scrap: 1 } },
  firedrake: { hp: 30, hurt: 1.5, r: 0.66, mid: 1, big: 1, fade: 0.8, fire: 1, shot: 'lavaball', drop: {}, loot: { coin: 6, obsidian: 3, firegem: 1, heart: 1, scrap: 1 } }, crystalgolem: { hp: 32, hurt: 1.5, r: 0.64, mid: 1, big: 1, fade: 0.8, drop: {}, loot: { coin: 6, moonsilver: 3, starstone: 1, heart: 1, scrap: 1 } },
  // the skyscraper
  inkblot: { hp: 6, hurt: 0.75, r: 0.38, like: 'slime', drop: { inkpot: 1 } }, stapler: { hp: 7, hurt: 1, r: 0.38, like: 'bramble', drop: { staples: 1 } }, trolley: { hp: 9, hurt: 1.25, r: 0.46, like: 'beetle', big: 1, drop: { caster: 1 } }, paperplane: { hp: 4, hurt: 0.75, r: 0.27, fly: 1.1, like: 'wasp', drop: { crispfold: 1 } }, brewer: { hp: 13, hurt: 1.25, r: 0.5, like: 'yeti', shot: 'coffeeball', big: 1, drop: { coffeebeans: 1 } },
  // moon
  dustling: { hp: 6, hurt: 0.75, r: 0.38, like: 'slime', drop: { stardust: 1 } }, mooncrab: { hp: 10, hurt: 1.25, r: 0.5, like: 'beetle', big: 1, drop: { claw: 1 } }, craterworm: { hp: 9, hurt: 1.25, r: 0.4, like: 'bramble', drop: { silk: 1 } }, starmite: { hp: 4, hurt: 0.75, r: 0.27, fly: 1.1, like: 'wasp', drop: { glimmer: 1 } },
  // alien worlds
  blob: { hp: 7, hurt: 0.75, r: 0.4, like: 'slime', drop: { goo: 1 } }, snapper: { hp: 9, hurt: 1.25, r: 0.4, like: 'bramble', drop: { sap: 1 } }, drone: { hp: 6, hurt: 1, r: 0.3, fly: 1.2, like: 'wasp', drop: { circuit: 1 } }, stalker: { hp: 13, hurt: 1.5, r: 0.5, like: 'yeti', shot: 'plasmaball', big: 1, drop: { lens: 1 } },
  // the prison planet of Saturn. boss: moves by the rules in kaiwan.js. fade: how long his fall takes
  kaiwan: { hp: 480, hurt: 1.5, r: 0.95, boss: 1, big: 1, fade: 2.6, drop: {} },
};
export const like = (b) => b.kind.like || b.name;
export const CREATURE = {
  rabbit: { fast: 4.6, slow: 1.6, shy: 3.2, r: 0.2, hop: 1 }, deer: { fast: 6, slow: 1.1, shy: 5, r: 0.35 }, fox: { fast: 5, slow: 1.4, shy: 3.6, r: 0.25 }, hedgehog: { fast: 0.9, slow: 0.5, shy: 1.6, r: 0.18 }, bird: { fast: 5, slow: 0.9, shy: 2.6, r: 0.12, hop: 1, flies: 1 },
  frog: { fast: 3.6, slow: 1.3, shy: 2.2, r: 0.15, hop: 1, damp: 1 }, duck: { fast: 2.4, slow: 0.7, shy: 2.6, r: 0.22, swim: 1 }, butterfly: { fast: 2.4, slow: 0.9, shy: 1.2, r: 0.05, air: 0.8 }, butterfly2: { fast: 2.4, slow: 0.9, shy: 1.2, r: 0.05, air: 0.7 },
  goat: { fast: 5.4, slow: 1.2, shy: 3.4, r: 0.28, climb: 2.2 }, marmot: { fast: 3.4, slow: 0.8, shy: 3, r: 0.18 }, snowhare: { fast: 5, slow: 1.6, shy: 3.6, r: 0.2, hop: 1 }, ptarmigan: { fast: 4.6, slow: 0.8, shy: 2.4, r: 0.14, hop: 1, flies: 1 }, yak: { fast: 2.6, slow: 0.6, shy: 2, r: 0.48 }, snowfox: { fast: 5.2, slow: 1.4, shy: 4, r: 0.25 },
  camel: { fast: 3.6, slow: 0.7, shy: 2, r: 0.45 }, meerkat: { fast: 4, slow: 1, shy: 3.6, r: 0.16 }, jerboa: { fast: 5.2, slow: 1.8, shy: 3.2, r: 0.14, hop: 1 }, fennec: { fast: 5.2, slow: 1.5, shy: 3.8, r: 0.2 }, tortoise: { fast: 0.7, slow: 0.4, shy: 1.6, r: 0.26 }, roadrunner: { fast: 6.4, slow: 1.8, shy: 3.6, r: 0.2 },
  salamander: { fast: 3.8, slow: 1, shy: 2.4, r: 0.2 }, firefinch: { fast: 5, slow: 0.9, shy: 2.6, r: 0.12, hop: 1, flies: 1 }, cinderhare: { fast: 5, slow: 1.6, shy: 3.4, r: 0.2, hop: 1 }, lavasnail: { fast: 0.5, slow: 0.3, shy: 1.4, r: 0.22 }, armadillo: { fast: 3.2, slow: 0.8, shy: 2.6, r: 0.24 }, embermoth: { fast: 2.4, slow: 0.9, shy: 1.2, r: 0.05, air: 0.9 },
  pigeon: { fast: 4.6, slow: 0.8, shy: 2.2, r: 0.14, flies: 1 }, robin: { fast: 5, slow: 0.9, shy: 2.6, r: 0.12, hop: 1, flies: 1 }, alleycat: { fast: 5.4, slow: 1.2, shy: 3.2, r: 0.2 }, housecat: { fast: 4.6, slow: 1, shy: 2, r: 0.2 }, dog: { fast: 4.8, slow: 1.5, shy: 1.4, r: 0.28 }, corgi: { fast: 4, slow: 1.4, shy: 1.4, r: 0.25 }, squirrel: { fast: 5.2, slow: 1.6, shy: 3, r: 0.13, hop: 1 }, raccoon: { fast: 3.6, slow: 0.9, shy: 2.8, r: 0.22 },
  moonrabbit: { fast: 4.6, slow: 1.7, shy: 3, r: 0.2, hop: 2.6 }, mooncalf: { fast: 2.4, slow: 0.6, shy: 2, r: 0.42 }, stardrifter: { fast: 1.4, slow: 0.5, shy: 1.6, r: 0.2, air: 1.3 }, dustmouse: { fast: 4, slow: 1.2, shy: 2.8, r: 0.14 }, glowmoth: { fast: 2.2, slow: 0.8, shy: 1.2, r: 0.05, air: 0.8 },
  labmouse: { fast: 4.4, slow: 1.3, shy: 2.6, r: 0.12 }, helperbot: { fast: 2.6, slow: 1.1, shy: 1.2, r: 0.2 }, spacecat: { fast: 4.6, slow: 1, shy: 2.2, r: 0.2 }, spacehen: { fast: 3.4, slow: 0.8, shy: 2.2, r: 0.16, hop: 1 }, jellyfloat: { fast: 1.2, slow: 0.4, shy: 1.4, r: 0.15, air: 1.2 },
  poodle: { fast: 4.6, slow: 1.2, shy: 1.6, r: 0.22 }, parrot: { fast: 5, slow: 0.7, shy: 2.4, r: 0.13, hop: 1, flies: 1 }, penguin: { fast: 2, slow: 0.7, shy: 2, r: 0.18 }, robovac: { fast: 1.6, slow: 0.9, shy: 1, r: 0.24 }, hamster: { fast: 3.8, slow: 1.4, shy: 2.6, r: 0.24 },
  puffer: { fast: 1.6, slow: 0.6, shy: 1.8, r: 0.24, air: 1.2 }, hopper: { fast: 4.6, slow: 1.6, shy: 3.2, r: 0.2, hop: 2 }, grazer: { fast: 3.6, slow: 0.7, shy: 2.8, r: 0.4 }, scuttler: { fast: 4.4, slow: 1.3, shy: 2.8, r: 0.2 }, glider: { fast: 3.2, slow: 1.4, shy: 2, r: 0.2, air: 1.6 }, eel: { fast: 2.6, slow: 0.9, shy: 2.4, r: 0.2, swim: 1 },
};
// the animals of the wild worlds that will share some fruit, and what they are called
export const FRIENDS = { rabbit: 'rabbit', deer: 'deer', fox: 'fox', goat: 'goat', marmot: 'marmot', snowhare: 'snow hare', yak: 'yak', snowfox: 'snow fox', camel: 'camel', meerkat: 'meerkat', jerboa: 'jerboa', fennec: 'fennec', roadrunner: 'roadrunner', salamander: 'salamander', cinderhare: 'cinder hare', armadillo: 'armadillo', moonrabbit: 'moon rabbit', mooncalf: 'moon calf', dustmouse: 'dust mouse' };
const FRUIT = Object.keys(FOOD).filter((id) => FOOD[id].from.startsWith('Picked')), SHY = 75; // SHY: seconds before another animal comes for fruit
const GROW = 600;                                    // seconds before picked fruit has grown back
const PATCH = { cabbage: 3, carrots: 3, tomatoes: 3 }; // what the vegetable patch at home gives
const REGROW = 1200;                                  // and before a felled tree has
const SAFE = 7;                                       // monsters keep this far from a lit campfire

// What belongs to one world and stays there: what was dug and opened, the lit campfires, dropped bags, and `link`, the portal to the other kept world.
export const blankPlace = () => ({ dug: [], opened: [], fires: [], safe: null, safeId: null, bags: [], link: null, picked: {}, felled: {}, broken: [] });
// `clothes`: what has been bought, `look`: what is worn on each part, `base`: the last free thing worn there, `self`: the body, hair and so on (selves.js). `home.goods`: things for the home that wait to be put down, `home.set`: where the others stand.
// `moves`: the abilities that have been learned, `move`: the one in use. `scraps`: how many scraps of each plan have been found. `brews`: the potions that have been learned. `fit`: the gem and the upgrade in each weapon, such as { sword: { gem: 'ruby', part: 'silkwrap' } }.
// `been`: every kind of world seen so far. `trail`: the places seen this time round, which new portals leave out (see `nextPlace` in themes.js).
// The life of the player: what is carried, together with the place they are in now.
export const blank = () => ({ hp: 5, most: 5, items: {}, treasure: {}, gear: ['sword', 'shovel'], weapon: 'sword', digger: 'shovel', kills: 0, time: 0, known: [], won: 0, unhurt: false, been: ['plain'], trail: [], clothes: [], look: { ...LOOK }, base: { ...LOOK }, self: fresh(), moves: [], move: null, scraps: {}, brews: [], fit: {}, unfound: false, pearl: 0, home: { store: {}, orders: {}, parcel: {}, goods: {}, set: [] }, ...blankPlace() });
export const placeOf = (s) => Object.fromEntries(Object.keys(blankPlace()).map((k) => [k, s[k]]));

export class Game {
  constructor(world, p, say, seen = () => false) { Object.assign(this, { world, p, say, seen, s: blank(), rubble: new Set(), at: null, beasts: [], drops: [], spots: new Map(), id: 1, wide: 1 }); // `wide` is over 1 while the view is zoomed out: monsters then start further off, still out of sight
    world.arrived = (c) => this.arrive(c); world.gone = (c) => this.leave(c); world.felled = (id) => id in this.s.felled; world.broken = (id) => this.rubble.has(id); world.spent = (id) => this.done.has(id); world.picked = (id) => this.s.time - (this.s.picked[id] ?? -1e9) < GROW; }
  // a new or loaded game, or another world; `s` is the saved part, `at` the world: its seed, kind, and whether another world is kept (`back`)
  begin(s, start, at = {}) {
    Object.assign(this, { seed: at.seed || 0, theme: at.theme || 'plain', T: themeOf(at.theme || 'plain', at.seed || 0), shield: 0, toast: 0, back: at.back || null, hold: null, warp: null, chill: 0, shots: [], pools: [], s, beasts: [], drops: [], spots: new Map(), act: null, power: {}, safeT: 0, down: 0, next: 22, calm: 0, t: 0, rooms: isIndoor(at.theme), town: isTown(at.theme), held: 0, edge: 0, kicked: false, dugSet: new Set(s.dug), done: new Set(s.opened), rubble: new Set(s.broken), wild: isWild(at.theme || 'plain') }); this.combo = 0; this.heat = 0; this.before = {}; Object.assign(this, { charging: 0, sent: null, midT: null, pet: null, find: null, boss: null, waves: [], marks: [], fled: 0, thing: null, cliff: null, tree: null, rock: null, water: null, fed: 0, hot: null, brink: 0, told: 0, options: [] });
    if (start) s.safe ??= { x: start.x, z: start.z, y: start.y }; Object.assign(this.p, { quick: 1, slow: 1, lock: false });
  }
  // ---- places on the map
  arrive(c) { for (let i = 0; i < c.spots.length; i += SPOT) { const [type, x, z, y, tx, tz, ty] = c.spots.slice(i, i + SPOT), id = x + ',' + z; if (type === GLINT && this.done.has(id)) continue; const o = { id, type, x: x + 0.5, z: z + 0.5, y, on: type === FIRE ? this.s.fires.includes(id) : this.done.has(id), to: { x: tx + 0.5, z: tz + 0.5, y: ty } }; if (type === PORTAL) o.leads = this.leads(id); this.spots.set(id, o); this.say('spot', o); } }
  // the portal that joins the two kept worlds leads back, and every other one leads to a completely new world
  leads(id) { return this.back && (this.T.boss || id === this.s.link) ? 'back' : 'new'; }
  leave(c) { for (const [id, o] of this.spots) if (Math.floor(o.x / 16) === c.cx && Math.floor(o.z / 16) === c.cz) { this.spots.delete(id); this.say('unspot', o); } }
  nearFire(x, z, r = SAFE) { for (const o of this.spots.values()) if (o.type === FIRE && o.on && Math.hypot(o.x - x, o.z - z) < r) return o; return null; }

  // ---- the pack
  slots() { let n = 0; for (const k in this.s.items) n += Math.ceil(this.s.items[k] / STACK); return n; }
  has(id) { return this.s.gear.includes(id); }
  // Puts things in the pack and returns how many did not fit.
  give(id, n = 1) {
    if (POWER[id]) { this.boost(id); return 0; } if (MOVES[id]) { this.learn(id); return 0; } if (id === 'scrap') { this.piece(); return 0; } if (id === 'page') { this.study(); return 0; } if (TREASURE[id]) { this.s.treasure[id] = (this.s.treasure[id] || 0) + n; if (!this.s.known.includes(id)) this.s.known.push(id); return 0; }
    if (WEAPON[id] || DIGGER[id] || WORN[id] || TOOL[id]) { if (!this.has(id)) this.s.gear.push(id); return 0; }
    const have = this.s.items[id] || 0, room = (SLOTS - this.slots()) * STACK + (have % STACK ? STACK - (have % STACK) : 0), take = Math.min(n, room); if (take) this.s.items[id] = have + take; return n - take;
  }
  boost(id, time = POWER[id].time) { if (id === 'heart') this.heal(1); else this.power[id] = Math.max(time, this.power[id] || 0); }
  stride() { return this.has('skates') ? 1.4 : this.has('striders') ? 1.28 : this.has('boots') ? 1.15 : 1; }
  heal(n) { const was = this.s.hp; this.s.hp = Math.min(this.s.most, this.s.hp + n); if (this.s.hp > was) this.say('heal'); }
  owned(r) { return FITTINGS[r.make] ? false : r.make === 'litcandle' ? !!this.s.items.litcandle : r.make === 'charm' ? this.s.most >= 10 : !POTION[r.make] && this.has(r.make); }
  // Things are only made at home: potions at the alchemy table, everything else at the workbench. `at` is where the player is standing: 'bench', 'brew', or 'stove'
  station(r) { return POTION[r.make] ? 'brew' : 'bench'; }
  enough(r) { return !this.owned(r) && Object.entries(r.need).every(([id, n]) => this.stock(id) >= n); }
  can(r) { return this.at === this.station(r) && this.enough(r) && (!(POTION[r.make] || FITTINGS[r.make]) || r.make === 'charm' || (this.s.items[r.make] || 0) % STACK > 0 || this.slots() < SLOTS); }
  make(id) {
    const r = RECIPES.find((q) => q.make === id); if (!r || !this.can(r)) return false; for (const [k, n] of Object.entries(r.need)) { const own = Math.min(n, this.s.items[k] || 0); this.less(this.s.items, k, own); this.less(this.s.home.store, k, n - own); }
    if (id === 'charm') { this.s.most++; this.s.hp = this.s.most; } else { this.give(id); if (WEAPON[id] && !(WEAPON[id].chops && WEAPON[id].hurt < WEAPON[this.s.weapon].hurt)) this.s.weapon = id; if (DIGGER[id]) this.s.digger = id; } this.say('made', id); return true;
  }
  // a recipe can stay out of sight until something has been bought
  knows(r) { return (!r.world || this.s.been.includes(r.world)) && (!r.worlds || r.worlds.every((w) => this.s.been.includes(w))) && (!r.after || !!this.s.items[r.after] || this.owned(r)) && (!PLANS[r.make] || this.s.scraps[r.make] >= PLANS[r.make] || this.owned(r)) && (!POTION[r.make]?.learned || this.s.brews.includes(r.make)); }
  // the secret menu behind the bookshelf upstairs at home: coins, a switch for being invincible, and Durendal
  secret(what) { const s = this.s; if (what === 'coins') this.give('coin', GIFT); else if (what === 'unhurt') s.unhurt = !s.unhurt; else if (what === 'durendal') { this.give('durendal'); this.wield('durendal'); } }
  // the secret store
  sold(id) { return id === 'charm' ? this.s.most >= 10 : id === 'candle' && !!(this.s.items.candle || this.s.items.litcandle); }
  buy(id) { const s = this.s, o = RARE.find((q) => q.id === id); if (!o || this.sold(id) || (s.treasure.coin || 0) < o.cost) return false; if (id === 'charm') { s.most++; s.hp = s.most; } else if (this.give(id)) { this.say('full'); return false; } this.less(s.treasure, 'coin', o.cost); this.say('bought', id); return true; }
  // ---- the skyscraper's stores and vending machines
  pays(cost) { const s = this.s; if ((s.treasure.coin || 0) < cost) return false; this.less(s.treasure, 'coin', cost); return true; }
  snack(id) { const o = SNACKS.find((q) => q.id === id); if (!o || (this.s.treasure.coin || 0) < o.cost) return false; if (this.give(id)) { this.say('full'); return false; } this.pays(o.cost); this.say('vended', id); return true; }
  owns(id) { return !CLOTHES[id].cost || this.s.clothes.includes(id); }
  // new clothes are put on at once
  clothe(id) { if (!CLOTHES[id] || this.owns(id) || !this.pays(CLOTHES[id].cost)) return false; const k = CLOTHES[id].part; this.before[k] = this.s.look[k]; this.s.clothes.push(id); this.say('bought', id); this.wear(id); return true; }
  wear(id) { if (!CLOTHES[id] || !this.owns(id)) return false; this.s.look[CLOTHES[id].part] = id; if (!CLOTHES[id].cost) this.s.base[CLOTHES[id].part] = id; this.say('dressed', id); return true; }
  // taking a thing off puts back what was worn there before it was bought, or else the first outfit
  takeOff(id) { const k = CLOTHES[id]?.part, was = this.before[k]; if (!k || this.s.look[k] !== id || id === this.s.base[k]) return false; return this.wear(was && was !== id && this.owns(was) ? was : this.s.base[k]); }
  // someone new to look at, from the New Game page or the mirror
  become({ self, look }) { this.s.self = sane(self); for (const id of Object.values(look)) if (CLOTHES[id] && this.owns(id)) { this.s.look[CLOTHES[id].part] = id; if (!CLOTHES[id].cost) this.s.base[CLOTHES[id].part] = id; } this.before = {}; this.say('dressed'); }
  // a store takes back clothes that were bought, for the full price
  giveBack(id) { const s = this.s, i = s.clothes.indexOf(id); if (i < 0) return false; this.takeOff(id); s.clothes.splice(i, 1); this.give('coin', CLOTHES[id].cost); this.say('returned', id); return true; }
  get crowd() { const h = this.s.home; return h.set.length + Object.values(h.goods).reduce((a, n) => a + n, 0); }
  furnish(id) { const h = this.s.home; if (!HOMEWARE[id] || this.crowd >= ROOMFUL || !this.pays(HOMEWARE[id].cost)) return false; h.goods[id] = (h.goods[id] || 0) + 1; this.say('bought', id); return true; }
  // at home: put a thing down in front of the explorer, turn it, or take it up again
  setDown(id) { const h = this.s.home, at = h.goods[id] && this.house && this.house.space(HOMEWARE[id].half, this.p, h.set); if (!at) return false; this.less(h.goods, id, 1); h.set.push({ id, ...at }); this.say('set', id); return true; }
  spin(o) { const h = this.s.home, turn = (o.turn + 1) % 4; if (!h.set.includes(o) || !this.house.fits(HOMEWARE[o.id].half, { ...o, turn }, this.p, h.set.filter((q) => q !== o))) return false; o.turn = turn; this.say('set', o.id); return true; }
  takeUp(o) { const h = this.s.home, i = h.set.indexOf(o); if (i < 0) return false; h.set.splice(i, 1); h.goods[o.id] = (h.goods[o.id] || 0) + 1; this.say('set', o.id); return true; }
  // ---- gems and upgrades in weapons, worked at the bench
  arm(id = this.s.weapon) { const w = fitted(WEAPON[id], this.s.fit[id]); return w.shoots && this.has('bracer') ? { ...w, hurt: w.hurt * 1.25 } : w; }
  holds(id) { return Object.values(this.s.fit).some((o) => o.gem === id || o.part === id); }
  takes(weapon, id) { return !!WEAPON[weapon] && this.has(weapon) && (!!GEMS[id] || suits(id, WEAPON[weapon])); }
  // sets a gem or an upgrade in a weapon; whatever was there before comes out
  fit(weapon, id) {
    if (this.at !== 'bench' || !this.takes(weapon, id) || !this.stock(id)) return false; const slot = GEMS[id] ? 'gem' : 'part'; if (this.s.fit[weapon]?.[slot] === id) return false;
    this.less(this.s.items[id] ? this.s.items : this.s.home.store, id, 1); this.unfit(weapon, slot, true); (this.s.fit[weapon] ??= {})[slot] = id; this.say('fitted', { weapon, id }); return true;
  }
  // back into the pack, or into the chest if that is full
  unfit(weapon, slot, quiet = false) {
    const o = this.s.fit[weapon], id = o?.[slot]; if (!id || this.at !== 'bench') return false; delete o[slot]; if (!Object.keys(o).length) delete this.s.fit[weapon]; if (this.give(id)) this.s.home.store[id] = (this.s.home.store[id] || 0) + 1; if (!quiet) this.say('unfitted', { weapon, id }); return true;
  }
  // spare materials for coins. At home, what is in the chest can be sold as well
  spare(id) { return this.house ? this.stock(id) : this.s.items[id] || 0; }
  sell(id, times = 1) {
    const o = RES[id] && price(id); if (!o) return 0; const n = Math.min(times, Math.floor(this.spare(id) / o.n)); if (!n) return 0; const own = Math.min(n * o.n, this.s.items[id] || 0); this.less(this.s.items, id, own); this.less(this.s.home.store, id, n * o.n - own); this.give('coin', n * o.coins); return n * o.coins;
  }
  // ---- abilities, and plans on scraps of paper
  learn(id) { const s = this.s; if (!MOVES[id] || s.moves.includes(id)) return false; s.moves.push(id); s.move ??= id; this.say('learnt', id); return true; }
  practise(id) { if (id && !this.s.moves.includes(id)) return; this.s.move = id; this.edge = 0; }
  // the weapon whose plan is being pieced together, if there is one left. The city and the suburbs each have a plan of their own, which comes first there
  get plan() { return [...(PLANNED[this.theme] || []), ...Object.keys(PLANS)].find((k) => (this.s.scraps[k] || 0) < PLANS[k] && !this.has(k)); }
  piece() { const k = this.plan; if (!k) return; const n = (this.s.scraps[k] = (this.s.scraps[k] || 0) + 1); this.say('scrap', { id: k, n, most: PLANS[k] }); }
  // potion scrolls: each teaches the next potion. Is there still one to learn, with the scrolls already lying about?
  get lessons() { return LESSONS.filter((k) => !this.s.brews.includes(k) && (!POTION[k].world || this.s.been.includes(POTION[k].world))); }
  get lesson() { return this.lessons[0]; }
  get curious() { return this.lessons.length > this.drops.filter((o) => o.id === 'page').length; }
  study() { const k = this.lesson; if (!k) { this.give('coin', 5); return; } this.s.brews.push(k); this.say('brewlearnt', k); }
  // ---- the city: stores and carts, the arcade, the fountain, and searching bins
  // most stores have only one scrap to sell; `u` is the store. A second one is remembered as the next tile along
  scrapsAt(u) { const [x, z] = u.id.split(',').map(Number); return Array.from({ length: STALLS[u.shop]?.scraps || 1 }, (_, i) => x + i + ',' + z).filter((id) => !this.done.has(id)); }
  gone(id, u) { return MOVES[id] ? this.s.moves.includes(id) : id === 'scrap' ? !this.plan || !this.scrapsAt(u).length : id === 'page' && (!this.lesson || !this.scrapsAt(u).length); }
  // what a store or a trader sells. A trader has a scrap or a potion scroll, whichever there is still a use for, or else one of them by chance
  goods(u) { const all = STALLS[u.shop]?.goods || []; if (!u.shop?.startsWith('trader_')) return all; const [x, z] = u.id.split(',').map(Number), not = !this.plan ? 'scrap' : !this.lesson ? 'page' : hash(this.seed, x, z, 433) < 0.5 ? 'scrap' : 'page'; return all.filter((o) => o.id !== not); }
  shop(u, id) {
    const o = this.goods(u).find((q) => q.id === id), s = this.s; if (!o || this.gone(id, u) || (s.treasure.coin || 0) < o.cost) return false; const left = this.give(id, o.n); if (left) { if (left < o.n) this.less(s.items, id, o.n - left); this.say('full'); return false; }
    this.pays(o.cost); if (id === 'scrap' || id === 'page') this.finish({ id: this.scrapsAt(u)[0] }); this.say('sold', o); return true;
  }
  finish(u) { this.done.add(u.id); this.s.opened.push(u.id); }
  // one coin, one go. Being lucky often gives a second chance
  play() { if (!this.pays(1)) return null; let k = pick(PRIZES); if (k === 'none' && this.power.lucky && rnd() < 0.5) k = pick(PRIZES); if (k === 'none') { this.say('lost'); return { id: null }; } const n = k.startsWith('coin') ? +k.slice(4) : 1, id = n > 1 ? 'coin' : k; if (this.give(id, n)) this.say('full'); this.say('prize', { id, n }); return { id, n }; }
  wish(u) { if (this.power.lucky > 5) { this.say('wished', false); return false; } if (!this.pays(1)) { this.say('nocoin'); return false; } this.boost('lucky'); this.say('wished', u); return true; }
  // each one can be searched once. Now and then something is hiding in it
  // is there still a use for another scrap, with those already lying about?
  get wanting() { const k = this.plan; return !!k && PLANS[k] - (this.s.scraps[k] || 0) > this.drops.filter((o) => o.id === 'scrap').length; }
  search(u) {
    const S = SEARCH[u.name], s = this.s, p = this.p; if (!S || this.done.has(u.id) || this.down || this.act) return false; this.finish(u); this.thing = null; p.face = Math.atan2(u.x - p.x, u.z - p.z); this.say('search', u); if (u.name === 'claypot') this.world.smash(u, 'potshards'); const books = Object.keys(MOVES).filter((k) => !MOVES[k].lesson && !s.moves.includes(k) && !this.drops.some((o) => o.id === k));
    if (S.lurk && rnd() < S.lurk && !this.nearFire(u.x, u.z)) { const way = Math.atan2(p.x - u.x, p.z - u.z); for (const a of [2.4, -2.4, 1.6, -1.6, Math.PI, 0.8, -0.8]) { const x = u.x + Math.sin(way + a) * (u.r + 1), z = u.z + Math.cos(way + a) * (u.r + 1), t = this.world.tile(x, z); if (!t || t.kind || Math.abs(this.world.floor(x, z) - u.y0) > 0.5) continue; const b = this.add(S.who, x, z, true); b.angry = true; b.wait = 0.8; b.mt = 0.6; this.say('lurk', b); this.spill('coin', 1, u.x, u.z, u.y0, u.r + 1.1, 0.7); return true; } }
    if (S.loot) { let any = false; for (let i = 0; i < S.finds; i++) { let k = pick(S.loot); if (k === 'none' && this.power.lucky) k = pick(S.loot); if ((k === 'scrap' && !this.wanting) || (k === 'page' && !this.curious)) k = 'coin1'; if (k === 'none') continue; any = true; this.spill(...(k.startsWith('coin') ? ['coin', +k.slice(4)] : [k, 1]), u.x, u.z, u.y0, u.r + 0.9, 0.6); } if (!any) this.say('empty', u); return true; }
    for (let i = 0; i < S.finds; i++) { let id = pick(this.power.lucky ? { ...LOOT, scrap: 6, book: 1.5, pocketwatch: 1.5 } : LOOT); if (id === 'book') id = books.length ? books.splice(Math.floor(rnd(books.length)), 1)[0] : 'coin'; if (id === 'scrap' && !this.wanting) id = 'coin'; this.spill(id, 1, u.x, u.z, u.y0, u.r + 1.1, 0.7); } return true;
  }
  // ---- the moon-base: the telescope brings luck, and a console finds treasure
  gaze(u) { if (this.down || this.act) return false; this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); this.boost('lucky'); this.say('gaze', u); return true; }
  scan(u) { if (this.down || this.act) return false; this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); if (!this.treasureNear()) { this.say('noscan', u); return false; } this.boost('scan'); this.say('scanned', u); return true; }
  // ---- the suburbs: birdbaths, barbecues, rides, and the dog
  tip(u) {
    if (this.down || this.act) return false; if (!this.pays(1)) { this.say('nocoin'); return false; } let k = pick(GIFTS); if (k === 'none' && this.power.lucky) k = pick(GIFTS); this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); this.say('tipped', u);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(0.6), b = this.add('robin', u.x + Math.sin(a) * 0.5, u.z + Math.cos(a) * 0.5, false); if (b) { b.up = 0.7; b.mood = 'flee'; b.mt = 2.4; b.dir = a; } }
    if (k !== 'none') this.spill(...(k.startsWith('coin') ? ['coin', +k.slice(4)] : [k, 1]), u.x, u.z, u.y0, u.r + 1.1, 0.7); return k;
  }
  // everything that could be cooked now: what it becomes, and what it is made from. At the stove at home, what is in the pantry counts too
  larder(id) { return (this.s.items[id] || 0) + (this.at === 'stove' ? this.s.home.store[id] || 0 : 0); }
  get menu() { return Object.entries(COOKING).flatMap(([id, o]) => o.from.filter((k) => this.larder(k) >= o.n).map((k) => ({ id, from: k, n: o.n }))); }
  cook(id, from) { const o = COOKING[id], s = this.s; if (!o?.from.includes(from) || this.larder(from) < o.n) return false; const own = Math.min(o.n, s.items[from] || 0), was = s.items[from]; this.less(s.items, from, own); if (this.give(id)) { s.items[from] = was; this.say('full'); return false; } this.less(s.home.store, from, o.n - own); this.say('cooked', id); return true; }
  // On a ride the explorer's own place is the middle of it, and `act.at` is where they are drawn: their feet if `act.stand`, or else their seat. `act.k` is how far the moving part has turned.
  ride(u) {
    const p = this.p; if (this.down || this.act || this.warp || p.air || p.leap) return false; const s = Math.sin(u.turn), c = Math.cos(u.turn), x = (p.x - u.x) * c - (p.z - u.z) * s, z = (p.x - u.x) * s + (p.z - u.z) * c;
    p.seat = { x: p.x, y: p.y, z: p.z }; Object.assign(p, { x: u.x, z: u.z, y: u.y0, vx: 0, vz: 0, kx: 0, kz: 0, pace: 0 }); this.act = { kind: 'rest', ride: u.name, u, t: 0, free: false, side: x < 0 ? -1 : 1, way: z < 0 ? -1 : 1, from: Math.atan2(x, z), k: 0, beat: 0 }; this.world.ride(u, true); this.say('settle', u); this.riding(0); return true;
  }
  riding(dt) {
    const a = this.act, u = a.u, p = this.p, s = Math.sin(u.turn), c = Math.cos(u.turn), t = a.t, at = (x, y, z) => (a.at = { x: u.x + x * c + z * s, y: u.y0 + y, z: u.z - x * s + z * c }), beat = (n, what) => { if (n !== a.beat) { a.beat = n; this.say(what, a); } }; a.stand = false;
    if (a.ride === 'swings') { a.k = Math.min(0.85, t * 0.2) * Math.sin(t * 2.7); at(a.side * 0.45, 1.7 - Math.cos(a.k) * 1.3, a.way * Math.sin(a.k) * 1.3); p.face = u.turn + (a.way < 0 ? Math.PI : 0); beat(Math.floor((t * 2.7) / Math.PI), 'creak'); }
    else if (a.ride === 'seesaw') { a.k = 0.2 * Math.cos(t * 2.8); at(a.side * 0.86, 0.45 + Math.sin(a.k) * a.side * 0.86, 0); p.face = Math.atan2(-a.side * c, a.side * s); beat(Math.floor((t * 2.8) / Math.PI), 'creak'); }
    else if (a.ride === 'roundabout') { a.k += Math.min(3.4, t * 0.9) * dt; const q = a.from + a.k; at(Math.sin(q) * 0.5, 0.29, Math.cos(q) * 0.5); p.face = u.turn + q; beat(Math.floor(a.k / Math.PI), 'whirl'); }
    else if (a.ride === 'paddlingpool') { a.stand = true; a.k = Math.abs(Math.sin(t * 4)); at(0, 0.1 + a.k * 0.45, 0); p.face = u.turn + t * 0.7; beat(Math.floor((t * 4) / Math.PI), 'splish'); }
    else { // up the ladder of the slide, and down
      p.face = Math.atan2(-c, s); if (t < 0.9) { a.stand = true; at(1.12 - 0.4 * (t / 0.9) ** 3, t / 0.9, 0); beat(Math.floor(t * 4.5), 'rung'); } else { const k = Math.max(0, t - 1.15) / 0.75, x = 0.45 - 1.55 * Math.min(1, k * k); at(x, 0.64 + (x + 0.33) * 0.573, 0); if (t > 1.15) beat(99, 'whee');
        if (k >= 1) { at(-1.55, 0, 0); const q = { ...a.at }; if (!this.world.shut(q.x, q.z) && !this.world.tile(q.x, q.z).kind && Math.abs(this.world.floor(q.x, q.z) - u.y0) < 0.3 && !this.world.clear({ ...q }, 0.27)) p.seat = q; this.rise(); this.say('land', p); } } }
  }
  // The dog: out of its house, it follows the explorer about. Every so often it runs to something buried and jumps up and down there.
  call(u) {
    if (this.down || this.act) return false; if (this.pet) { this.say('onedog'); return false; } for (const a of [0, 0.5, -0.5, 1, -1, 2, -2, Math.PI]) { const x = u.x + Math.sin(u.turn + a) * (u.r + 0.4), z = u.z + Math.cos(u.turn + a) * (u.r + 0.4), t = this.world.tile(x, z); if (!t || t.kind || Math.abs(this.world.floor(x, z) - u.y0) > 0.5) continue;
      const b = this.add(hash(this.seed, Math.floor(u.x), Math.floor(u.z), 431) < 0.35 ? 'corgi' : 'dog', x, z, false); Object.assign(b, { face: u.turn + a, mood: 'pet', kind: { ...b.kind, climb: 3.2, damp: 1 }, pet: { mode: 'heel', t: 0, wait: 5, left: 4, lost: 0, told: new Set() } }); this.pet = b; this.s.picked[u.id] = Math.round(this.s.time); this.boost('dog'); this.thing = null; this.say('dog', b); return true; }
    return false;
  }
  // back to the explorer's side, if it was left behind
  fetchDog(b) { const p = this.p; let to = [p.x, p.z]; for (let k = 0; k < 8; k++) { const a = p.face + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.7, x = p.x + Math.sin(a) * 1.3, z = p.z + Math.cos(a) * 1.3, t = this.world.tile(x, z); if (t && !t.kind && Math.abs(this.world.floor(x, z) - p.y) < 0.6 && this.world.soil(x, z) !== 3) { to = [x, z]; break; } } [b.x, b.z] = to; b.y = this.world.floor(...to) ?? p.y; b.kx = b.kz = 0; Object.assign(b.pet, { mode: 'heel', lost: 0 }); b.age = 0; this.find = null; }
  // can something as big as a dog, or the explorer behind it, run straight from here to there?
  straight(b, x, z) { const w = this.world, d = Math.hypot(x - b.x, z - b.z), n = Math.ceil(d / 0.35); let h = b.y; for (let i = 1; i <= n; i++) { const q = { x: b.x + ((x - b.x) * i) / n, z: b.z + ((z - b.z) * i) / n, y: 0 }, t = w.tile(q.x, q.z); if (!t || t.kind) return false; q.y = w.floor(q.x, q.z); if (Math.abs(q.y - h) > 0.5 || w.clear(q, 0.27)) return false; h = q.y; } return true; }
  // something to sniff out: a patch that glints, if there is one close by, or else a find of the dog's own
  scent(b, near = 11) {
    const p = this.p; for (const o of this.spots.values()) if (o.type === GLINT && !b.pet.told.has(o.id) && Math.hypot(o.x - p.x, o.z - p.z) < near && this.straight(b, o.x, o.z)) return o;
    for (let k = 0; k < 70; k++) { const a = rnd(TAU), d = rnd(2, 8), x = Math.floor(p.x + Math.sin(a) * d) + 0.5, z = Math.floor(p.z + Math.cos(a) * d) + 0.5, id = Math.floor(x) + ',' + Math.floor(z); if (this.world.soil(x, z) || this.spots.has(id) || this.dugSet.has(id) || !this.straight(b, x, z)) continue; return { id, type: GLINT, x, z, y: this.world.floor(x, z), on: false, pup: 1 }; } return null;
  }
  tag(b, x, z, d, dt) {
    const q = b.pet; q.t += dt; b.nose = 0; b.pace = 0; if (!this.power.dog) { this.pet = this.find = null; b.pet = null; b.kind = CREATURE[b.name]; b.up = 0; b.mood = 'flee'; b.mt = 2.4; b.dir = Math.atan2(-x, -z); this.say('dogoff', b); return; }
    const run = (tx, tz, v, near) => { const u = tx - b.x, w = tz - b.z, r = Math.hypot(u, w); if (r <= near) { this.go(b, 0, 0, dt); q.lost = 0; return true; } const was = [b.x, b.z], a = Math.atan2(u, w) + (q.lost > 0.3 ? (Math.floor(q.t * 1.3) % 2 ? 1.1 : -1.1) : 0), go = Math.min(v, r / dt); this.go(b, Math.sin(a) * go, Math.cos(a) * go, dt); b.pace = v; q.lost = Math.hypot(b.x - was[0], b.z - was[1]) < v * dt * 0.35 ? q.lost + dt : Math.max(0, q.lost - dt * 0.5); return false; }, home = (wait) => { q.mode = 'heel'; q.wait = wait; b.up = 0; this.find = null; };
    if (q.mode === 'heel') {
      b.up *= Math.exp(-dt * 12); if (d < 0.75) { const a = this.p.face + (Math.floor(q.t / 1.2) % 2 ? 1.9 : -1.9); run(this.p.x + Math.sin(a) * 1.3, this.p.z + Math.cos(a) * 1.3, 2.6, 0.1); } else if (run(this.p.x, this.p.z, d > 5 ? 8 : d > 2.4 ? 5.6 : 2.6, 1.35)) b.face += angle(Math.atan2(x, z) - b.face) * Math.min(1, dt * 6); if (q.lost > 1.6 && d > 3) { this.fetchDog(b); return; }
      if ((q.wait -= dt) < 0 && q.left > 0 && d < 5 && !this.p.air) { const o = this.scent(b); if (!o) { q.wait = 1.5; return; } const r = Math.hypot(o.x - b.x, o.z - b.z) || 1; Object.assign(q, { mode: 'sniff', o, tx: o.x - ((o.x - b.x) / r) * Math.min(r, 0.75), tz: o.z - ((o.z - b.z) / r) * Math.min(r, 0.75), end: q.t + 6, nose: 0, lost: 0 }); this.say('sniff', b); }
    } else if (q.mode === 'sniff') {
      b.nose = 1; if (q.t > q.end || d > 14 || (!q.o.pup && !this.spots.has(q.o.id))) { home(3); return; } if (!run(q.tx, q.tz, 3.4, 0.2)) return; b.face += angle(Math.atan2(q.o.x - b.x, q.o.z - b.z) - b.face) * Math.min(1, dt * 9); if ((q.nose += dt) < 0.8) return;
      const o = q.o; if (o.pup) { if (this.world.soil(o.x, o.z) || this.spots.has(o.id)) { home(1); return; } this.spots.set(o.id, o); this.say('spot', o); } q.told.add(o.id); q.left--; Object.assign(q, { mode: 'point', jump: 0, beat: 0 }); this.find = o; this.say('dogfind', { b, o, first: true });
    } else { // jumping for joy, until it is dug up
      this.go(b, 0, 0, dt); if (this.spots.get(q.o.id) !== q.o) { b.up = 0; this.say('dogglad', b); home(rnd(9, 14)); return; } q.jump += dt; if (q.jump > 24 || d > 15) { home(rnd(6, 9)); return; }
      const c = q.jump % 4.2; b.up = c < 1.9 ? Math.abs(Math.sin((c * Math.PI) / 0.475)) * 0.62 : 0; b.face += angle(Math.atan2(x, z) - b.face) * Math.min(1, dt * 8); const n = Math.floor(q.jump / 4.2); if (n > q.beat) { q.beat = n; this.say('dogfind', { b, o: q.o, first: false }); }
    }
  }
  // ---- the wild worlds
  // An animal that shares some fruit runs ahead to something buried, waits for the explorer on the way, and jumps up and down there until it is dug up.
  friend() { if (!this.wild || this.pet || this.fed > this.t || !this.treat) return null; let best = null, r = 4.8; for (const b of this.beasts) { if (b.bad || b.dead || !FRIENDS[b.name] || Math.abs(b.y - this.p.y) > 1.2) continue; const d = Math.hypot(b.x - this.p.x, b.z - this.p.z); if (d < r) { r = d; best = { use: { what: 'offer', verb: 'Share', b }, d, x: b.x, z: b.z, y: b.y + 0.7 + b.r, label: `Share fruit with the ${FRIENDS[b.name]}` }; } } return best; }
  // the fruit it gets: whatever heals least, and there is most of
  get treat() { const it = this.s.items; return FRUIT.filter((k) => it[k]).sort((a, b) => FOOD[a].heals - FOOD[b].heals || it[b] - it[a])[0]; }
  offer(b) {
    const id = this.treat, p = this.p; if (!id || this.down || this.act || this.pet || b.dead || !this.beasts.includes(b)) return false; b.pet = { guide: 1, mode: 'eat', t: 0, lost: 0, told: new Set() }; let o = null; for (const far of [16, 9]) o ??= this.scent(b, far); if (!o) { b.pet = null; this.fed = this.t + 6; this.say('nohunch', b); return false; }
    this.less(this.s.items, id, 1); p.face = Math.atan2(b.x - p.x, b.z - p.z); Object.assign(b, { mood: 'pet', up: 0, kind: { ...b.kind, climb: 3.2, damp: 1 } }); b.pet.o = o; this.pet = b; this.fed = this.t + SHY; this.thing = null; this.say('shared', { b, id }); return true;
  }
  guide(b, x, z, d, dt) {
    const q = b.pet, o = q.o; q.t += dt; b.pace = 0; b.nose = 0; const look = () => { this.go(b, 0, 0, dt); b.face += angle(Math.atan2(x, z) - b.face) * Math.min(1, dt * 8); }, off = (glad) => { this.pet = this.find = null; b.pet = null; b.kind = CREATURE[b.name]; b.up = 0; b.mood = 'flee'; b.mt = 2.4; b.dir = Math.atan2(-x, -z); this.say(glad ? 'friendglad' : 'friendoff', b); };
    if (d > 22 || q.t > 90 || (q.mode !== 'point' && !o.pup && !this.spots.has(o.id))) { off(false); return; }
    if (q.mode === 'eat') { look(); b.nose = 1; if (q.t > 1.3) { q.mode = 'lead'; this.say('friend', b); } return; }
    if (q.mode === 'lead') {
      const u = o.x - b.x, w = o.z - b.z, r = Math.hypot(u, w); if (d > 5.5 && r > 1) { look(); b.up = Math.abs(Math.sin(q.t * 5)) * 0.12; return; } b.up = 0;
      if (r > 0.8) { const was = [b.x, b.z], a = Math.atan2(u, w) + (q.lost > 0.3 ? (Math.floor(q.t * 1.3) % 2 ? 1.1 : -1.1) : 0), v = Math.min(3.7, r / dt); this.go(b, Math.sin(a) * v, Math.cos(a) * v, dt); b.pace = v; q.lost = Math.hypot(b.x - was[0], b.z - was[1]) < v * dt * 0.35 ? q.lost + dt : Math.max(0, q.lost - dt * 0.5); if (q.lost < 4) return; }
      if (o.pup && !this.spots.has(o.id)) { if (this.world.soil(o.x, o.z)) { off(false); return; } this.spots.set(o.id, o); this.say('spot', o); } Object.assign(q, { mode: 'point', jump: 0, beat: 0 }); this.find = o; this.say('dogfind', { b, o, first: true }); return;
    }
    if (this.spots.get(o.id) !== o) { off(true); return; } look(); q.jump += dt; const c = q.jump % 4.2; b.up = c < 1.9 ? Math.abs(Math.sin((c * Math.PI) / 0.475)) * 0.5 : 0; const n = Math.floor(q.jump / 4.2); if (n > q.beat) { q.beat = n; this.say('dogfind', { b, o, first: false }); }
  }
  // a stone on a cairn, for a short spell of luck
  stack(u) { if (this.down || this.act) return false; if (this.power.lucky > 5) { this.say('wished', false); return false; } if (!this.s.items.flint) { this.say('nostone'); return false; } this.less(this.s.items, 'flint', 1); this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); this.boost('lucky', 45); this.say('stacked', u); return true; }
  // The scroll in a desert ruin teaches Stone skin. Another one teaches a potion, or is worth some coins
  read(u) { if (this.down || this.act || this.done.has(u.id)) return false; this.finish(u); this.thing = null; this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); this.say('read', u); if (!this.s.moves.includes('stoneskin')) this.learn('stoneskin'); else this.spill(...(this.curious ? ['page', 1] : ['coin', 5]), u.x, u.z, u.y0, u.r + 0.9, 0.9); return true; }
  get temperable() { return !WEAPON[this.s.weapon].shoots && this.s.move !== 'ironfists'; }
  // The old forge: for a few minutes the weapon that was heated hits harder and sets monsters alight. Only one that is swung can be heated
  temper(u) { if (this.down || this.act) return false; const id = this.s.weapon; if (!this.temperable) { this.say('noheat'); return false; } this.p.face = Math.atan2(u.x - this.p.x, u.z - this.p.z); this.hot = id; this.boost('heated'); this.say('heated', u); return true; }
  // ---- the pickaxe, the iron pick and the star drill, and rocks
  // the one that breaks a rock in the fewest blows; between equals, the one in use for digging
  breaker() { let best = null, n = 0; for (const id of [this.s.digger, ...this.s.gear]) { const b = (DIGGER[id] || TOOL[id])?.breaks; if (b && !(best && n <= b)) { best = id; n = b; } } return best; }
  rockNear() { const p = this.p, cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16); let best = null, r = 0.8; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of this.world.map.get(cx + a + ',' + (cz + b))?.rocks || []) { if (t.gone) continue; const d = Math.hypot(t.x - p.x, t.z - p.z) - t.r; if (d < r && Math.abs(t.y - p.y) < 0.8) { r = d; best = t; } } if (best) best.d = r; return best; }
  mine() { const id = this.breaker(), t = id && this.rockNear(); if (t) this.attack(id, t); }
  crack(t, w) {
    if (t.gone || Math.hypot(t.x - this.p.x, t.z - this.p.z) - t.r > 1.2) return; t.cuts = (t.cuts || 0) + 1; this.say('crack', t); if (t.cuts < w.breaks) return; this.rubble.add(t.id); this.s.broken.push(t.id); this.world.smash(t, t.left); this.say('broken', t);
    const M = { ...MINERALS[t.left] }, gem = Object.keys(M)[1]; if (GEMMED[t.rock]) M[gem] *= 5; if (this.power.lucky) { M[gem] *= 2; M.heartquartz *= 2; } const id = pick(M); this.spill(id, id === gem || id === 'heartquartz' ? 1 : 2 + (rnd() < 0.35 ? 1 : 0), t.x, t.z, t.y, 1.2, 0.5);
  }
  // ---- fishing: any water or lava close by, whatever is ahead first, and then all the way round. The ground may drop away to it, but not rise or have a wall in between
  bites(hot) { return FISHING[hot ? 'lava' : FISHING[this.theme] ? this.theme : this.theme + sortOf(this.theme, this.seed)]; }
  waterNear() {
    const p = this.p, w = this.world; if (p.air) return null;
    for (const a of AROUND) {
      const s = Math.sin(p.face + a), c = Math.cos(p.face + a), far = Math.abs(a) < 0.9 ? 3.6 : 1.8; let first = 0, last = 0, h = 0, hot = false;
      for (let d = 0.4; d < (first ? first + 1.4 : far); d += 0.2) {
        const t = w.tile(p.x + s * d, p.z + c * d); if (!t || t.kind === BUILT || t.h - p.y > 1.1) break; if (!wet(t)) { if (first) break; continue; } if (first && (t.h !== h || (t.kind === LAVA) !== hot)) break;
        if (d < 0.8) continue; if (!first) { if (p.y - t.h > 4.2) break; first = d; h = t.h; hot = t.kind === LAVA; } last = d;
      }
      if (first && this.bites(hot)) { const d = first + Math.round((last - first) / 0.4) * 0.2; return { x: p.x + s * d, z: p.z + c * d, y: h - 0.13, hot, verb: 'Fish', label: hot ? 'Fish in the lava' : '' }; }
    } return null;
  }
  cast() { const at = this.water, p = this.p, rod = this.has('rod'), tackle = this.has('tackle'); if (!at || this.down || this.act || this.warp || p.air || p.leap) return false; if (!rod || !tackle) { this.say('norod', { rod, tackle }); return false; } p.face = Math.atan2(at.x - p.x, at.z - p.z); this.act = { kind: 'fish', t: 0, at, bite: rnd(2.2, 6), free: false }; this.say('cast', at); return true; }
  // the button while the line is out: too soon and it comes back empty
  reel() {
    const a = this.act; if (a?.kind !== 'fish' || a.t < 0.6) return false; this.act = null; if (!a.on) { this.say('reeled', a.at); return false; } const T = this.T, table = { ...this.bites(a.at.hot) }; if (this.power.lucky) for (const k in table) if (k === 'goldscale' || k === 'treasure' || TREASURE[k]) table[k] *= 2;
    let id = pick(table), n = 1; if (id === 'treasure') id = pick(T.treasure); else if (id === 'extra') id = pick(T.extra); else if (id.startsWith('coin')) { n = +id.slice(4); id = 'coin'; } if (this.give(id, n)) { this.spill(id, n, this.p.x, this.p.z, this.p.y); this.say('full'); } this.say('caught', { id, n, at: a.at }); return true;
  }
  fishing(dt, len) {
    const a = this.act; if (len < 0.2) a.free = true; else if (a.free && len > 0.45) { this.act = null; this.say('reeled', a.at); return; } a.on = a.t > a.bite && a.t < a.bite + 1.5; if (a.on && !a.rung) { a.rung = true; this.say('bite', a.at); } if (a.t > a.bite + 1.5) { a.bite = a.t + rnd(2, 5); a.rung = false; this.say('slipped', a.at); }
    this.thing = { reel: 1, x: a.at.x, z: a.at.z, y: a.at.y + 0.5, label: a.on ? 'A bite! Reel it in' : '' };
  }
  // ---- resting on the furniture: hearts come back until the explorer moves, jumps, or is hit
  rest(u) {
    const p = this.p; if (this.down || this.act || this.warp || p.air || p.leap) return false; const s = Math.sin(u.turn), c = Math.cos(u.turn), side = u.wide ? ((p.x - u.x) * c - (p.z - u.z) * s < 0 ? -u.wide : u.wide) : 0;
    p.seat = { x: p.x, y: p.y, z: p.z }; Object.assign(p, { x: u.x + c * side, z: u.z - s * side, y: u.y0, vx: 0, vz: 0, kx: 0, kz: 0, pace: 0, face: u.turn + (u.turned ? Math.PI / 2 : 0) - (u.inward ? Math.sign(side) * (Math.PI / 2) : 0) }); this.act = { kind: 'rest', pose: u.pose, t: 0, free: false }; this.heat = 0; this.say('settle', u); return true;
  }
  rise() { const p = this.p; const a = this.act; if (a?.kind !== 'rest') return; if (a.ride) this.world.ride(a.u, false); this.act = null; Object.assign(p, p.seat); p.seat = null; this.thing = null; this.heat = 0; }
  resting(dt, len) {
    const a = this.act, p = this.p, s = this.s; a.t += dt; if (len < 0.2) a.free = true; else if (a.free && a.t > 0.25 && len > 0.35) { this.rise(); return; } if (a.ride) { this.riding(dt); if (!this.act) return; } else if ((this.heat += dt) > (a.pose === 'bathe' ? 0.5 : 1)) { this.heat = 0; if (s.hp < s.most) { this.heal(0.5); if (s.hp >= s.most) this.say('rested'); } }
    this.next = Math.max(this.next, 3); this.thing = { up: 1, x: p.x, z: p.z, y: p.y + 1.1, label: a.ride ? '' : s.hp < s.most ? 'Resting…' : 'Fully rested' }; this.ripe = this.cliff = this.tree = this.rock = this.water = null; this.offers(); this.live(dt); this.fling(dt); pooling(this, dt); // nothing new comes along meanwhile
  }
  // the furniture that can be used from here, nearest first, but never through a wall
  furniture() { return this.furnished()[0] || null; }
  furnished() {
    const p = this.p, cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16); const all = [], r = 0.6; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const u of this.world.map.get(cx + a + ',' + (cz + b))?.uses || []) {
      if (Math.abs(u.y0 - p.y) > (u.front ? 2.2 : 0.6) || u.gone || ((u.what === 'search' || u.what === 'read') && this.done.has(u.id)) || (u.what === 'call' && (this.pet || u.id in this.s.picked))) continue; const x = p.x - u.x, z = p.z - u.z, s = Math.sin(u.turn), c = Math.cos(u.turn), k = Math.max(-u.half, Math.min(u.half, x * c - z * s)), d = Math.hypot(x - c * k, z + s * k) - u.r; if (d < r && this.world.tile(p.x - (x - c * k) / 2, p.z - (z + s * k) / 2)?.kind !== BUILT) all.push({ use: u, d, x: u.x, z: u.z, y: u.y0 + u.y, label: u.label });
    } return all.sort((a, b) => a.d - b.d);
  }
  // Everything the green button could do here, the usual one first. The others get buttons of their own (`choices` in ui.js), so a spot never hides one thing behind another.
  // `id` stays the same while the player stands there. Of several things with the same name, only the nearest counts.
  offers(things = this.thing ? [this.thing] : [], fruits = []) {
    const all = [], p = this.p, add = (o) => { if (!all.some((q) => q.id === o.id)) all.push(o); }, thing = (t) => add({ id: 'thing:' + (t.up ? 'up' : t.reel ? 'reel' : t.label), kind: 'thing', t, label: t.label }), fruit = ({ f }) => add({ id: 'pick:' + f.gives, kind: 'pick', f, pic: f.gives });
    if (!this.thing && fruits.length) fruit(fruits[0]); things.forEach(thing); fruits.forEach(fruit); if (this.cliff) add({ id: 'climb', kind: 'climb', pic: 'pcad' });
    const wood = this.tree && { id: 'chop', kind: 'chop', pic: this.axe() }, stone = this.rock && { id: 'mine', kind: 'mine', pic: this.breaker() }; for (const o of wood && stone && this.rock.d < Math.hypot(this.tree.x - p.x, this.tree.z - p.z) - this.tree.r ? [stone, wood] : [wood, stone]) if (o) add(o);
    if (this.water) add({ id: 'fish', kind: 'fish', pic: 'rod', verb: this.water.verb, label: this.water.label }); this.options = all;
  }
  // the odd book, the ladder behind it, and the counter
  thingNear() { return this.thingsNear()[0] || null; }
  thingsNear() { const p = this.p; let best = null, r = 1.5; for (const o of this.spots.values()) if (o.type >= BOOK && o.type <= COUNTER) { const x = o.x + 0.5, d = Math.hypot(x - p.x, o.z - p.z); if (d < (o.type === COUNTER ? 1.9 : r) && Math.abs(o.y - p.y) < 0.6) { r = d; best = { o, x, z: o.z, y: o.y + 1.5, label: o.type === COUNTER ? 'The secret store' : o.type === LADDER ? 'Climb back down' : o.on ? 'Climb the secret ladder' : 'An odd book' }; } } return [best, ...this.furnished(), this.campfire(), this.friend()].filter(Boolean); }
  // a lit campfire cooks, whenever there is something to cook
  campfire() { const p = this.p; for (const o of this.spots.values()) { if (o.type !== FIRE || !o.on || Math.abs(o.y - p.y) > 0.6) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < 1.35 && this.menu.length) return { use: { what: 'cook', verb: 'Cook', name: 'camp', x: o.x, z: o.z, y0: o.y }, d: d - 0.4, x: o.x, z: o.z, y: o.y + 1.1, label: 'Campfire' }; } return null; }
  pull(o) { o.on = true; this.done.add(o.id); this.s.opened.push(o.id); this.say('secret', o); }
  // for making things, what is in the storage chest at home counts too
  stock(id) { return (this.s.items[id] || 0) + (this.s.home.store[id] || 0); }
  less(list, id, n) { if (n && !((list[id] -= n) > 0)) delete list[id]; }
  // ---- home: putting things away, sending for things, eating
  stash(id, n = STACK) { const s = this.s; n = Math.min(n, s.items[id] || 0); if (!n) return; this.less(s.items, id, n); s.home.store[id] = (s.home.store[id] || 0) + n; }
  fetch(id, n = STACK) { const st = this.s.home.store; n = Math.min(n, st[id] || 0); const left = this.give(id, n); this.less(st, id, n - left); return !left; }
  order(o) { const s = this.s; if ((s.treasure.coin || 0) < o.cost) return false; this.less(s.treasure, 'coin', o.cost); s.home.orders[o.id] = (s.home.orders[o.id] || 0) + o.n; return true; }
  trade(id, times = 1) { const s = this.s, n = id === 'coin' ? 0 : Math.min(times, s.treasure[id] || 0); if (!n) return 0; this.less(s.treasure, id, n); this.give('coin', n * TREASURE[id].worth); return n * TREASURE[id].worth; }
  // whatever was sent for is on the doorstep the next time the player comes home
  deliver() { const h = this.s.home; for (const [id, n] of Object.entries(h.orders)) h.parcel[id] = (h.parcel[id] || 0) + n; h.orders = {}; }
  unwrap() { const h = this.s.home, got = {}; for (const [id, n] of Object.entries(h.parcel)) { const left = this.give(id, n); if (n - left) got[id] = n - left; if (left) h.parcel[id] = left; else delete h.parcel[id]; } return got; }
  eat(id, list = this.s.items) { if (!FOOD[id] || !list[id] || this.s.hp >= this.s.most || this.down) return false; this.less(list, id, 1); this.heal(FOOD[id].heals); this.say('eat', id); return true; }
  // the little remote: a moment to press it, and being hit interrupts
  remote() { this.rise(); if (this.act?.kind === 'fish') this.reel(); if (awake(this)) { this.say('noremote'); return; } if (this.down || this.act || this.warp || this.p.air || this.p.leap) return; this.act = { kind: 'remote', t: 0, time: 0.6 }; this.say('press'); }
  // ---- at home, where nothing can hurt you: `house` is set while the player is there
  indoors(dt, dx, dz) {
    const p = this.p, s = this.s, a = this.act; this.t += dt; s.time += dt; p.floats = false; p.pull = 1; p.spring = 1; p.quick = this.stride(); p.slow = a ? 0.001 : 1; p.lock = !!a; this.house.goods = s.home.set; p.move(this.house, dx, dz, dt, (w, q) => w !== 'step' && this.say(w, q)); this.house.settle(p); for (const d of this.house.swing(p, dt)) this.say('door', d);
    if (a && (a.t += dt) >= a.time) { this.act = null; this.say('remote'); } this.near = a ? null : this.house.near(p, Object.keys(s.home.parcel).length > 0, s.home.set, this.grown); this.options = (a ? [] : this.house.nears(p, Object.keys(s.home.parcel).length > 0, s.home.set, this.grown)).map((u) => ({ id: 'home:' + u.id + u.label, kind: 'home', u, label: u.label })).filter((o, i, all) => all.findIndex((q) => q.id === o.id) === i);
    if (this.house.byFire(p)) { this.heat += dt; if (this.heat > 0.7) { this.heat = 0; if (s.hp < s.most) this.heal(0.5); } } else this.heat = 0;
  }
  sleep() { this.s.hp = this.s.most; }
  jump() { this.rise(); if (this.act?.kind === 'fish') this.reel(); if (this.down || this.warp || this.act?.kind === 'dig' || this.act?.kind === 'remote') return; if (this.p.hop()) this.say('hop', this.p); }
  // fruit
  fruitNear() { return this.fruitsNear()[0]?.f || null; }
  fruitsNear() { const p = this.p, cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16), all = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const f of this.world.map.get(cx + a + ',' + (cz + b))?.fruit || []) { if (f.bare || f.gone) continue; const d = Math.hypot(f.x - p.x, f.z - p.z) - f.r; if (d < 0.95 && Math.abs(f.y - p.y) < 0.8) all.push({ f, d }); } return all.sort((a, b) => a.d - b.d); }
  pick(f = this.ripe) { // everything ripe on that tile is picked together, as the save remembers tiles
    if (!f || f.bare || this.down || this.act) return; this.s.picked[f.id] = Math.round(this.s.time); this.p.face = Math.atan2(f.x - this.p.x, f.z - this.p.z);
    for (const q of this.world.map.get(f.chunk)?.fruit || [f]) if (q.id === f.id && !q.bare && !q.gone) { this.world.strip(q, true); this.spill(q.gives, (2 + Math.floor(rnd(q.gives === 'apple' ? 2 : 3))) * (this.has('gloves') ? 2 : 1), q.x, q.z, q.y, 1.5, q.tall ? 1.3 : 0.5); }
    this.ripe = null; this.say('pick', f);
  }
  // the vegetable patch behind the home. What the pack has no room for goes to the pantry
  get grown() { const t = this.s.home.reaped; return t === undefined || this.s.time - t >= GROW; }
  reap() { if (!this.grown) return null; const h = this.s.home, got = {}; h.reaped = Math.round(this.s.time); for (const [id, n] of Object.entries(PATCH)) { got[id] = n * (this.has('gloves') ? 2 : 1); const left = this.give(id, got[id]); if (left) h.store[id] = (h.store[id] || 0) + left; } return got; }
  // ---- cliffs and trees
  // Walking on over a cliff: down the rope, if there is one. Jumping off still works, and the gliding cloak needs no rope.
  ledge(dt, dx, dz) {
    const p = this.p, c = !p.air && !p.leap && !this.act && Math.hypot(dx, dz) > 0.5 ? dropAhead(this.world, p, dx, dz, p.floats ? 99 : this.has('rope') ? undefined : p.reach) : null; if (!c) { this.brink = 0; return; } this.brink += dt;
    if (this.has('rope')) { if (this.brink > 0.14 || Math.abs(c.ex - p.x) + Math.abs(c.ez - p.z) < 0.42) { this.brink = 0; p.scale(hug(c, (...a) => this.world.probe(...a))); this.say('rope', c); } } else if (this.brink > 0.7 && !(this.told > this.t)) { this.told = this.t + 60; this.say('toodeep'); }
  }
  climb() { const c = this.cliff; if (!c || this.down || this.act || this.warp || this.p.air || this.p.leap) return; this.cliff = null; this.p.scale(hug(c, (...a) => this.world.probe(...a))); this.say('pcad', c); }
  axe() { let best = null; for (const id of this.s.gear) if (WEAPON[id]?.chops && !(best && WEAPON[best].chops <= WEAPON[id].chops)) best = id; return best; }
  treeNear() { const p = this.p, cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16); let best = null, r = 0.8; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of this.world.map.get(cx + a + ',' + (cz + b))?.trees || []) { if (t.cut) continue; const d = Math.hypot(t.x - p.x, t.z - p.z) - t.r; if (d < r && Math.abs(t.y - p.y) < 0.8) { r = d; best = t; } } return best; }
  chop() { const id = this.axe(), t = id && this.treeNear(); if (t) this.attack(id, t); }
  blow(t, w) { if (t.cut || Math.hypot(t.x - this.p.x, t.z - this.p.z) - t.r > 1.2) return; t.cuts = (t.cuts || 0) + 1; this.say('chop', t); if (t.cuts < w.chops) return; this.s.felled[t.id] = Math.round(this.s.time); this.world.fell(t, true); this.say('felled', t); this.spill('wood', 3 + Math.floor(rnd(3)), t.x, t.z, t.y, 1.5, 0.6); }
  regrow() { const s = this.s; for (const c of this.world.map.values()) for (const t of c.trees) if (t.cut && s.time - s.felled[t.id] >= REGROW && Math.hypot(t.x - this.p.x, t.z - this.p.z) > 14) { delete s.felled[t.id]; this.world.fell(t, false); } for (const [id, t] of Object.entries(s.picked)) if (s.time - t >= GROW) delete s.picked[id]; for (const c of this.world.map.values()) for (const f of c.fruit) if (f.bare && !(f.id in s.picked)) this.world.strip(f, false); }
  wield(id) { if (!this.has(id)) return; if (WEAPON[id]) this.s.weapon = id; if (DIGGER[id]) this.s.digger = id; }
  drink(id = 'tonic') { const o = POTION[id]; if (!o || !this.s.items[id] || this.down || id === 'charm' || (!o.gives && !o.frost && this.s.hp >= this.s.most)) return false; if (o.gives === 'heated') { if (!this.temperable) { this.say('noheat'); return false; } this.hot = this.s.weapon; } this.less(this.s.items, id, 1); if (o.fill) this.heal(this.s.most); if (o.gives) this.boost(o.gives, o.time); else if (o.frost) this.freeze(o.frost, o.time); else this.heal(id === 'petaltea' ? 5 : 3); this.say('drink', id); return true; }
  // everything close by stands still for a while. Kaiwan is too strong for it, and the tougher monsters shake it off sooner
  freeze(r, time) { for (const b of this.beasts) if (b.bad && !b.dead && !b.kind.boss && b.mood !== 'rouse' && Math.hypot(b.x - this.p.x, b.z - this.p.z) - b.r < r) { b.ice = b.kind.mid ? time / 2 : time; b.kx = b.kz = 0; b.sight = null; b.tell = 0; } this.say('frozen', r); }
  // something hops out onto the ground to be picked up
  spill(id, n, x, z, y, far = 1.1, up = 0.3) { for (; n > 0; n--) { let a = rnd(TAU), d = rnd(0.5, far), tx = x, tz = z; for (let k = 0; k < 8; k++, a += 0.8) { const u = x + Math.sin(a) * d, v = z + Math.cos(a) * d, h = this.world.floor(u, v); if (h !== null && !this.world.shut(u, v) && Math.abs(h - y) < 0.6) { tx = u; tz = v; break; } } this.drops.push({ n: this.id++, id, x, z, y: y + up, sx: x, sz: z, sy: y + up, tx, tz, t: 0, age: 0 }); } }

  // ---- buttons
  // `tree` is what an axe is swung at. An axe in the hand goes for the nearest one when there is nothing to fight.
  attack(id = this.s.weapon, tree = null) {
    this.rise(); if (this.act?.kind === 'fish') { this.reel(); return; } if (this.down || this.act || this.warp || this.p.leap) return; const move = tree ? null : this.s.move; let w = WEAPON[id] ? this.arm(id) : TOOL[id] || DIGGER[id], spin = false; if (move === 'flyingkick' && this.p.air && !this.kicked) { this.kick(w); return; } if (move === 'groundpound' && this.p.air) { this.act = { kind: 'pound', t: 0, w }; this.p.vy = Math.max(this.p.vy, 2.5); this.say('plunge', this.p); return; }
    if (move === 'ironfists') { w = fists(WEAPON[id] || w); id = 'ironfists'; } if (move === 'spinstrike' && this.held > 0.55 && (this.nearest(2.6) || !(w.shoots || (w.chops && this.treeNear())))) { spin = true; this.held = 0; w = { ...w, hurt: w.hurt * 1.5, reach: (w.shoots ? 1.2 : w.reach) + 0.35, arc: 4, time: 0.5, shove: w.shove + 3 }; } else if (w.shoots) { this.shoot(id, w); return; }
    this.combo = (this.combo + 1) % 2; const b = tree || this.nearest(w.reach + 1.1) || (tree = w.chops ? this.treeNear() : null); if (b) this.p.face = Math.atan2(b.x - this.p.x, b.z - this.p.z); this.act = { kind: 'swing', t: 0, time: w.time, w, id, tree, spin, side: this.combo, hit: new Set(), land: false }; this.say(spin ? 'spin' : 'swing', id);
  }
  // the attack button, each moment: `held` is how long it has been down
  press(on, dt) {
    const was = this.held; this.held = on ? was + dt : 0; if (this.s.move !== 'chargedshot' || !WEAPON[this.s.weapon].shoots || WEAPON[this.s.weapon].stream || this.down || this.warp || this.p.leap || this.act?.kind === 'rest') { this.charging = 0; if (on) this.attack(); return; }
    // the charged shot: one shot at once, and then the button held down gathers strength for the next
    if (on) { if (!was) this.attack(); else if (!this.act && this.charging < 1) { if (!this.charging) this.say('charging', this.p); this.charging = Math.min(1, this.charging + dt / 0.8); if (this.charging === 1) this.say('charged', this.p); } return; }
    const full = this.charging >= 1; this.charging = 0; if (full && !this.act) { const w = this.arm(); this.shoot(this.s.weapon, { ...w, charged: 1, hurt: w.hurt * 3.5, shove: w.shove * 1.6, reach: w.reach * 1.25, ...(w.splash && { splash: w.splash * 1.4 }), ...(w.beam && { beam: w.beam * 2.4 }), ...(w.chain && { chain: w.chain + 2 }) }); }
  }
  // feet first at the nearest monster, or straight ahead
  kick(w) { const p = this.p, b = this.nearest(4.6, 2.8); if (b) p.face = Math.atan2(b.x - p.x, b.z - p.z); this.kicked = true; p.vy = Math.max(p.vy, 1.5); this.act = { kind: 'kick', t: 0, time: 0.45, w, b, hit: new Set() }; this.say('kick', p); }
  // the nearest monster in plain sight, for things that shoot. One that is still hiding is left alone
  aim(r, over = false) { const p = this.p; let best = null; for (const b of this.beasts) { if (!b.bad || b.dead || b.mood === 'rouse' || Math.abs(b.y - p.y) > 2.6) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d - b.r >= r || (b.mood === 'hide' && d > 2.5)) continue; let open = true; for (let k = 0.5; k < d && open; k += 0.5) { const x = p.x + ((b.x - p.x) * k) / d, z = p.z + ((b.z - p.z) * k) / d; open = this.world.tile(x, z)?.kind !== BUILT && this.world.floor(x, z) < Math.max(p.y, b.y) + (over ? 2.2 : 0.7); } if (open) { r = d - b.r; best = b; } } return best; }
  shoot(id, w) { const p = this.p, b = this.aim(w.reach, w.lob); if (b) p.face = Math.atan2(b.x - p.x, b.z - p.z); this.act = { kind: 'shoot', t: 0, time: w.time, w, id, b, land: false }; }
  // a beam of light, there at once: everything along it is hit
  ray(w, b, turn = 0) {
    const p = this.p, face = p.face + turn, s = Math.sin(face), c = Math.cos(face), y = p.y + 0.66, d = b ? Math.max(0.8, Math.hypot(b.x - p.x, b.z - p.z)) : 1, rise = b && Math.abs(b.y + b.up - p.y) > 0.5 ? (b.y + b.up + 0.5 - y) / d : 0, len = reach(this.world, p.x, p.z, y, face, w.reach, rise); this.say('ray', { a: [p.x + s * 0.7 - c * 0.12, y + 0.08, p.z + c * 0.7 + s * 0.12], b: [p.x + s * len, y + rise * len, p.z + c * len], wide: Math.min(w.beam, 0.3), mine: true, charged: w.charged });
    for (const o of [...this.beasts]) { if (!o.bad || o.dead || o.mood === 'rouse') continue; const u = o.x - p.x, v = o.z - p.z, on = u * s + v * c, h = y + rise * on - o.y - o.up; if (on > 0 && on - o.r < len && Math.abs(u * c - v * s) < o.r + w.beam + 0.1 && h > -0.4 && h < (o.kind.boss ? 3.5 : 1.7)) this.land(o, w, s, c); }
  }
  // lightning: into the nearest monster, and on from there to others close by
  storm(w, b) {
    const p = this.p, s = Math.sin(p.face), c = Math.cos(p.face), pts = [[p.x + s * 0.7 - c * 0.12, p.y + 1.05, p.z + c * 0.7 + s * 0.12]], mid = (o) => [o.x, o.y + o.up + (o.kind.mid || o.kind.boss ? 0.9 : 0.45), o.z]; if (!b) { const len = reach(this.world, p.x, p.z, p.y + 0.7, p.face, 4); pts.push([p.x + s * len, p.y + 0.5, p.z + c * len]); this.say('storm', { pts, charged: w.charged }); return; }
    const hit = [b], jumps = w.chain + (w.fan ? 2 : 0); for (let o = b; hit.length <= jumps; ) { let next = null, r = w.seek ? 6.5 : 4.2; for (const q of this.beasts) { if (!q.bad || q.dead || q.mood === 'rouse' || q.mood === 'hide' || hit.includes(q) || Math.abs(q.y - o.y) > 2) continue; const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < r) { r = d; next = q; } } if (!next) break; hit.push(next); o = next; }
    pts.push(...hit.map(mid)); this.say('storm', { pts, charged: w.charged }); let from = p; hit.forEach((o, i) => { const x = o.x - from.x, z = o.z - from.z; from = { x: o.x, z: o.z }; this.land(o, w, x, z, w.hurt * 0.8 ** i); });
  }
  loose(a) { const p = this.p, b = a.b && !a.b.dead ? a.b : null; if (b) p.face = Math.atan2(b.x - p.x, b.z - p.z); const out = volley(a.w, rnd); if (a.w.beam) { for (const f of out) this.ray({ ...a.w, hurt: f.hurt }, b, f.turn); return; } if (a.w.chain) { this.storm(a.w, b); return; } const y = p.y + 0.62, d = b ? Math.max(0.6, Math.hypot(b.x - p.x, b.z - p.z) - 0.55) : 1, vy = b ? ((b.y + b.up + 0.3 - y) / d) * a.w.fast : 0; let q; if (a.w.lob) { const far = b ? Math.max(0.8, Math.hypot(b.x - p.x, b.z - p.z) - 0.55) : 4, T = 0.55 + far * 0.065, to = b ? b.y + b.up + 0.3 : p.y; for (const f of out) { const s = Math.sin(p.face + f.turn), c = Math.cos(p.face + f.turn), fast = far / T; q = { n: this.id++, mine: { ...a.w, hurt: f.hurt, fast }, x: p.x + s * 0.55, z: p.z + c * 0.55, y, vx: s * fast, vz: c * fast, vy: (to - y) / T + 7 * T, look: a.w.shoots, age: 0 }; this.shots.push(q); } this.say('loose', q); return; } const level = a.w.through && b && Math.abs(b.y + b.up - p.y) < 0.5; for (const f of out) { const s = Math.sin(p.face + f.turn), c = Math.cos(p.face + f.turn); q = { n: this.id++, mine: { ...a.w, hurt: f.hurt }, x: p.x + s * 0.55, z: p.z + c * 0.55, y, vx: s * a.w.fast, vz: c * a.w.fast, vy: level ? 0 : vy, flat: true, look: a.w.shoots, age: 0 }; this.shots.push(q); } this.say('loose', q); }
  // a blow lands on a monster: how hard, which way it is knocked, and how long it reels
  // `plain` is the blow a gem passes on to another monster: its strength is worked out already and it sets off nothing more. `quiet` is a splash, which a gem doesn't spread any further
  land(b, w, x, z, n = w.hurt, shove = w.shove, reel = 0.28) {
    if (b.dead) return; if (w.plain) { b.hp -= n; b.flash = 0.16; b.angry = true; if (!b.kind.boss) { const d = Math.hypot(x, z) || 1, k = b.kind.mid ? 0.25 : 1; b.kx = (x / d) * shove * k; b.kz = (z / d) * shove * k; if (k === 1) { b.mood = 'reel'; b.mt = 0.2; } } this.say('hit', { b, n }); if (b.hp <= 0) this.slay(b); return; }
    n = might(this, b, w, n, rnd); const hot = this.power.heated && this.act?.kind === 'swing' && this.act.id === this.hot && !b.kind.boss; if (hot) n += 1; if (this.power.might) n *= 2; if (this.s.move === 'keenedge' && ++this.edge % 3 === 0) { n *= 2; this.say('keen', b); } b.hp -= n; b.flash = 0.16; b.angry = true; if ((w.burn || hot) && !b.kind.fire) b.burn = Math.max(w.burn || 0, hot ? 3 : 0);
    if (b.kind.mid) { const d = Math.hypot(x, z) || 1; b.kx = (x / d) * shove * 0.25; b.kz = (z / d) * shove * 0.25; if (w.cold) b.cold = w.cold; } else if (!b.kind.boss) { const d = Math.hypot(x, z) || 1; b.kx = (x / d) * shove; b.kz = (z / d) * shove; b.mood = 'reel'; b.mt = reel; if (w.cold) b.cold = w.cold; } this.say('hit', { b, n }); landed(this, b, w, n, (o, m, u, v) => this.land(o, { plain: 1 }, u, v, m, 3), rnd); if (b.hp <= 0) this.slay(b);
  }
  nearest(r, tall = 1.8) { let best = null; for (const b of this.beasts) if (b.bad && !b.dead && b.mood !== 'rouse') { const d = Math.hypot(b.x - this.p.x, b.z - this.p.z) - b.r; if (d < r && Math.abs(b.y - this.p.y) < tall) { r = d; best = b; } } return best; }
  // the tile that would be dug from here
  target() {
    const p = this.p; if (p.air) return null; let why = 1;
    for (const d of [0.75, 0.4, 1.05]) { const x = p.x + Math.sin(p.face) * d, z = p.z + Math.cos(p.face) * d, s = this.world.soil(x, z), h = this.world.floor(x, z); if (h === null || Math.abs(h - p.y) > 0.45) continue; if (!s) return { x: Math.floor(x), z: Math.floor(z), y: h }; if (d === 0.75) why = s; }
    this.why = why; return null;
  }
  dig() { this.rise(); if (this.act?.kind === 'fish') this.reel(); if (this.down || this.act || this.warp || this.p.leap) return; const at = this.target(); if (!at) { this.say('nodig', this.why); return; } const d = DIGGER[this.s.digger]; this.p.face = Math.atan2(at.x + 0.5 - this.p.x, at.z + 0.5 - this.p.z); this.act = { kind: 'dig', t: 0, time: 0.4, left: d.digs, at, land: false }; }
  finishDig(at) {
    const w = this.world, id = at.x + ',' + at.z, x = at.x + 0.5, z = at.z + 0.5, luck = DIGGER[this.s.digger].luck + (this.power.lucky ? 0.25 : 0), spot = this.spots.get(id); this.s.dug.push(id); this.dugSet.add(id); w.dig(x, z); this.say('dug', { x, z, y: at.y });
    if (spot?.type === GLINT) {
      this.spots.delete(id); this.say('unspot', spot); this.say('found'); const T = this.T; if (spot.pup) { this.spill(pick(T.treasure), 1, x, z, at.y); this.spill(T.ore, rnd() < 0.5 ? 2 : 1, x, z, at.y); if (rnd() < 0.15 + luck / 2) this.spill(T.gem, 1, x, z, at.y); return; } this.done.add(id); this.s.opened.push(id); this.spill(pick(T.treasure), 1, x, z, at.y); if (rnd() < 0.55 + luck) this.spill(T.gem, 1, x, z, at.y); if (T.rare && rnd() < T.rare[1] * (1 + luck)) this.spill(T.rare[0], 1, x, z, at.y); this.spill(T.ore, rnd() < 0.5 ? 2 : 1, x, z, at.y);
      if (rnd() < 0.12 && !this.has('spear')) this.spill('spear', 1, x, z, at.y); return;
    }
    let damp = 0, wood = 0; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (wet(w.tile(x + a, z + b))) damp = 1; const c = w.map.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)); if (c) for (let i = 0; i < c.solid.length; i += 4) if (Math.hypot(c.solid[i] - x, c.solid[i + 1] - z) < 4) wood++;
    if (rnd() > 0.68 + luck) return; // nothing but earth
    const id2 = pick({ ...this.T.dig({ wood, damp, y: at.y, luck }), coin: 3 + luck * 6, heart: 4, swift: 1, might: 1, guard: 0.7 }); this.spill(id2, RES[id2] && id2 !== this.T.gem && rnd() < 0.25 + luck ? 2 : 1, x, z, at.y, 0.8);
  }

  // ---- each moment
  update(dt, dx, dz) {
    const p = this.p, s = this.s; this.t += dt; s.time += dt; if ((this.grow = (this.grow || 0) - dt) < 0) { this.grow = 5; this.regrow(); } this.safeT = Math.max(0, this.safeT - dt); for (const k in this.power) if ((this.power[k] -= dt) <= 0) { delete this.power[k]; this.say('faded', k); }
    if (this.down) { this.down += dt; p.lock = true; p.slow = 0; p.leap = null; p.move(this.world, 0, 0, dt); this.live(dt); if (this.down > 2.1) this.wake(); return; }
    if (this.warp) { // between the two rings of a jump portal
      const j = this.warp; j.t += dt; if (!j.done && j.t > 0.28) { j.done = true; p.put(j.to.x, j.to.z, this.world.floor(j.to.x, j.to.z) ?? j.to.y, p.face); p.jump = false; this.say('jumped', j.to); } if (j.t > 0.55) this.warp = null; this.live(dt); return;
    }
    if (this.act?.kind === 'rest') { this.resting(dt, Math.hypot(dx, dz)); return; }
    p.pull = this.T.yards ? (this.world.tile(p.x, p.z)?.surf ? 1 : this.T.yards) : this.T.pull || 1; p.wades = this.has('wellies'); p.floats = this.has('cloak') && this.act?.kind !== 'pound'; p.spring = this.power.bouncy ? 1.5 : this.has('moonboots') ? 1.36 : 1; this.shield = Math.max(0, this.shield - dt); this.chill = Math.max(0, this.chill - dt); p.quick = this.stride() * (this.power.swift ? 1.35 : 1) * (this.chill ? 0.6 : 1); p.slow = this.act ? (['swing', 'shoot', 'kick', 'pound'].includes(this.act.kind) ? 0.5 : 0.001) : 1; p.lock = !!this.act;
    if (this.act?.kind === 'dig' && Math.hypot(dx, dz) > 0.6 && this.act.t > 0.12 && this.act.land) this.act = null; // walking off stops the digging
    const line = p.leap?.line; p.move(this.world, dx, dz, dt, (w, q) => this.say(w, q)); if (line && !p.leap) this.hold = [...this.spots.values()].find((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.25) || null; this.ledge(dt, dx, dz); // a climb never ends by going straight through a portal
    if (!p.air) this.kicked = false; this.acting(dt); if (this.rooms) this.slide(); if (this.has('medipack')) { if (s.hp >= s.most) this.mend = 0; else if ((this.mend = (this.mend || 0) + dt) > 12) { this.mend = 0; this.heal(0.5); } } if (this.power.mend && (this.glad = (this.glad || 0) + dt) > 4) { this.glad = 0; if (s.hp < s.most) this.heal(0.5); } this.singe(dt); this.touch(dt); this.live(dt); this.fling(dt); pooling(this, dt); if (this.T.boss) arena(this, dt); else this.spawn(dt); if (this.act?.kind === 'fish') { this.fishing(dt, Math.hypot(dx, dz)); this.ripe = this.cliff = this.tree = this.rock = this.water = null; this.offers(); return; } const idle = !this.down && !p.leap, things = idle ? this.thingsNear() : [], fruits = idle ? this.fruitsNear() : []; this.thing = things[0] || null; this.ripe = fruits[0]?.f || null; if (this.ripe && this.thing?.use && Math.hypot(this.ripe.x - p.x, this.ripe.z - p.z) - this.ripe.r < this.thing.d) this.thing = null;
    this.cliff = this.down || p.air || p.leap || !this.has('pcad') ? null : cliffAhead(this.world, p); this.tree = this.down || p.leap || !this.axe() ? null : this.treeNear(); this.rock = this.down || p.leap || !this.breaker() ? null : this.rockNear();
    this.water = idle ? this.waterNear() : null; this.offers(things, fruits);
  }
  // doors that slide open for whoever is close: only the sound of them is made here
  slide() { const p = this.p, cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const d of this.world.map.get(cx + a + ',' + (cz + b))?.doors || []) { const r = Math.hypot(d.x - p.x, d.z - p.z); if (d.open ? r > 2.3 : r < 1.9) { d.open = !d.open; this.say('slide', d); } } }
  // pressed right up against lava
  singe(dt) { const p = this.p; if (this.T.ore !== 'obsidian' || p.leap || this.has('ward')) return; let x = 0, z = 0, n = 0; for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, u = p.x + Math.sin(a) * 0.31, v = p.z + Math.cos(a) * 0.31; if (this.world.tile(u, v)?.kind === LAVA) { x += u; z += v; n++; } } if (!n) { this.toast = 0; return; } if ((this.toast += dt) > 0.12) { this.toast = 0; if (this.hurt(0.5, x / n, z / n, true)) this.say('singe', p); } }
  acting(dt) {
    const a = this.act; if (!a) return; const p = this.p; a.t += dt;
    if (a.kind === 'swing') {
      const k = a.t / a.time; if (a.tree && !a.land && k > 0.45) { a.land = true; if (a.tree.rock) this.crack(a.tree, a.w); else this.blow(a.tree, a.w); } if (k > 0.25 && k < 0.75) for (const b of this.beasts) {
        if (!b.bad || b.dead || a.hit.has(b) || b.mood === 'rouse') continue; const x = b.x - p.x, z = b.z - p.z, d = Math.hypot(x, z); if (d - b.r > a.w.reach || Math.abs(b.y - p.y) > 1.5 || (d > 0.5 && Math.abs(angle(Math.atan2(x, z) - p.face)) > a.w.arc)) continue;
        a.hit.add(b); const palm = this.s.move === 'openpalm' && !a.tree; if (palm) this.say('palm', b); this.land(b, a.w, x, z, a.w.hurt, palm ? a.w.shove * 1.6 + 12 : a.w.shove, palm ? 0.6 : 0.28);
      }
      if (a.t >= a.time) this.act = null;
    } else if (a.kind === 'shoot') { if (!a.land && a.t > a.time * 0.2) { a.land = true; this.loose(a); } if (a.t >= a.time) this.act = null;
    } else if (a.kind === 'kick') { // carried along through the air until something is hit, or the ground is
      if (!a.hit.size) { const b = a.b && !a.b.dead && a.b; if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z); p.face = Math.atan2(b.x - p.x, b.z - p.z); p.vy = Math.max(-14, Math.min(4, (b.y + b.up + 0.2 - p.y) / Math.max(0.05, (d - 0.5) / 10))); } p.kx = Math.sin(p.face) * 10; p.kz = Math.cos(p.face) * 10; } for (const b of this.beasts) { if (!b.bad || b.dead || a.hit.has(b) || b.mood === 'rouse' || Math.abs(b.y + b.up - p.y) > 1.6) continue; const x = b.x - p.x, z = b.z - p.z; if (Math.hypot(x, z) - b.r > 0.75) continue; if (!a.hit.size) { p.kx = p.kz = 0; p.vy = 3.4; } a.hit.add(b); this.land(b, KICK, x, z, Math.max(2, a.w.hurt * 1.5), 13, 0.45); }
      if (a.t >= a.time || (a.t > 0.1 && !p.air)) { this.act = null; if (!a.hit.size) { p.kx *= 0.3; p.kz *= 0.3; } }
    } else if (a.kind === 'pound') { // straight down, and everything close by is thrown back
      if (p.air && !a.land) { if (a.t > 0.12) p.vy = -19; } else if (!a.land) { a.land = a.t; this.say('thump', p); for (const b of [...this.beasts]) { const x = b.x - p.x, z = b.z - p.z; if (!b.bad || b.dead || b.mood === 'rouse' || Math.hypot(x, z) - b.r > 2.2 || Math.abs(b.y - p.y) > 1.3) continue; this.land(b, KICK, x, z, Math.max(2, a.w.hurt * 1.25), 12, 0.6); } } else if (a.t > a.land + 0.22) this.act = null; if (a.t > 4) this.act = null;
    } else if (a.kind === 'fish') { /* `fishing` sees to it */ } else if (a.kind === 'remote') { if (a.t >= a.time) { this.act = null; this.say('remote'); }
    } else {
      if (!a.land && a.t > a.time * 0.55) { a.land = true; a.left--; this.say('strike', a.at); if (a.left <= 0) this.finishDig(a.at); }
      if (a.t >= a.time) { if (a.left > 0) { a.t = 0; a.land = false; } else this.act = null; }
    }
  }
  // Kaiwan falls, and the game is won
  win(b) { const s = this.s; b.dead = 0.001; b.mood = 'fallen'; s.kills++; s.won++; s.opened.push(KAIWAN); this.done.add(KAIWAN); this.waves = []; this.marks = []; this.shots = []; this.pools = []; this.safeT = 6; s.hp = s.most; this.say('won', b); }
  slay(b) { if (b.kind.boss) return this.win(b); b.dead = 0.001; this.s.kills++; this.say('slain', b); for (const [id, n] of Object.entries(b.kind.loot || {})) if (id !== 'scrap' || this.wanting) this.spill(id, n, b.x, b.z, b.y, 1.6); for (const [id, n] of Object.entries(b.kind.drop)) if (n > 1 ? rnd() < n / (n + 1) : rnd() < 0.9 || id !== 'root') this.spill(id, 1 + (rnd() < 0.2 ? 1 : 0), b.x, b.z, b.y); const lucky = this.power.lucky; if (rnd() < (lucky ? 0.3 : 0.2)) this.spill('heart', 1, b.x, b.z, b.y); else if (rnd() < 0.05) this.spill(pick({ swift: 1, might: 1, guard: 1 }), 1, b.x, b.z, b.y); if (rnd() < (lucky ? 0.35 : 0.08)) this.spill('coin', 1, b.x, b.z, b.y); }
  hurt(n, x, z, fire = false) {
    const p = this.p, s = this.s; if (s.unhurt || this.safeT > 0 || this.down || this.warp || p.leap?.line || this.power.guard || (fire && this.has('ward'))) return false; this.rise(); if (this.has('belt') && !this.shield) { this.shield = 10; this.safeT = 0.8; this.say('shield', p); return false; } if (s.move === 'stoneskin') n *= 0.5; n *= this.has('armour') ? 1 / 3 : this.has('vest') ? 0.5 : 1; s.hp = Math.max(0, Math.round((s.hp - n) * 4) / 4); this.safeT = 1; const d = Math.hypot(p.x - x, p.z - z) || 1; p.kx = ((p.x - x) / d) * 6; p.kz = ((p.z - z) / d) * 6; this.act = null; this.say('ouch', n); if (s.hp <= 0) { if (this.has('pearlpendant') && s.time >= s.pearl) { s.hp = s.most / 2; s.pearl = s.time + 300; this.safeT = 2; this.say('pearled', p); } else this.fall(); } return true;
  }
  // down: loose resources stay here in a bag; everything else is kept
  fall() { const p = this.p, s = this.s, lost = {}; for (const k in s.items) if (RES[k]) { lost[k] = s.items[k]; delete s.items[k]; } if (Object.keys(lost).length) s.bags.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2), items: lost }); this.down = 0.001; this.act = null; this.power = {}; this.say('fall', lost); }
  wake() { const s = this.s; s.hp = s.most; this.down = 0; this.safeT = 3; this.next = 12; for (const b of this.beasts) this.say('away', b); this.beasts = []; this.shots = []; this.pools = []; Object.assign(this, { pet: null, find: null, boss: null, waves: [], marks: [] }); this.gather(); this.p.put(s.safe.x, s.safe.z, s.safe.y, Math.PI / 4); this.say('wake', s.safe); }
  // leaving a place: treasure and gear still lying about comes along
  gather() { for (const o of this.drops) if (!RES[o.id] && !POWER[o.id]) this.give(o.id); this.drops = []; }
  // things the player walks up to
  touch(dt) {
    const p = this.p, s = this.s; if (this.hold && !(Math.hypot(this.hold.x - p.x, this.hold.z - p.z) < (this.hold.r || 1.25))) this.hold = null;
    for (const o of this.spots.values()) {
      const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > 3 || Math.abs(o.y - p.y) > 0.6 || p.leap) continue;
      if (o.type === BOUNCE && d < 0.6) { this.act = null; p.throw(o.to.x, o.to.z, this.world.floor(o.to.x, o.to.z) ?? o.to.y); this.say('bounce', o); return; }
      if (o.type === JUMP && d < 0.55 && !this.hold && this.world.tile(o.to.x, o.to.z)) { this.act = null; this.hold = o.to; this.warp = { t: 0, from: o, to: o.to }; this.say('jump', o); return; }
      if (o.type === PORTAL && d < 0.6 && !this.hold) { this.hold = o; this.say('portal', o); return; }
      if ((o.type === STAIR || o.type === LIFT) && d < 0.62 && !this.hold && !this.act) { this.hold = { x: o.x, z: o.z, r: 2 }; this.say(o.type === LIFT ? 'lift' : 'stairs', o); return; }
      if (o.type === FIRE && d < 2.3) { if (!o.on) { o.on = true; s.fires.push(o.id); this.say('lit', o); } const a = Math.atan2(p.x - o.x, p.z - o.z); if (s.safeId !== o.id) { s.safeId = o.id; s.safe = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: p.y, a }; this.say('safe', o); } this.heat += dt; if (this.heat > 0.7) { this.heat = 0; if (s.hp < s.most) this.heal(0.5); } }
      if (o.type === CHEST && !o.on && d < 1.05) { o.on = true; this.done.add(o.id); s.opened.push(o.id); this.say('open', o); const T = this.T; this.spill(pick(T.treasure), 1, o.x, o.z, o.y); this.spill(T.ore, 1 + Math.floor(rnd(3)), o.x, o.z, o.y); this.spill(pick(T.extra), 2, o.x, o.z, o.y); const w = ['spear', 'hammer'].filter((g) => !this.has(g) && !this.drops.some((q) => q.id === g)); if (w.length && rnd() < 0.3) this.spill(w[Math.floor(rnd(w.length))], 1, o.x, o.z, o.y); else if (rnd() < 0.25) this.spill(pick({ swift: 1, might: 1, guard: 1 }), 1, o.x, o.z, o.y); }
    }
    for (let i = s.bags.length - 1; i >= 0; i--) { const b = s.bags[i]; if (Math.hypot(b.x - p.x, b.z - p.z) < 0.9 && Math.abs(b.y - p.y) < 1) { const left = {}; for (const k in b.items) { const n = this.give(k, b.items[k]); if (n) left[k] = n; } if (Object.keys(left).length) { if (!this.full) this.say('full'); this.full = 2; b.items = left; } else { s.bags.splice(i, 1); this.say('bag', b); } } }
    this.full = Math.max(0, (this.full || 0) - dt);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const o = this.drops[i]; o.age += dt; if (o.t < 1) { o.t = Math.min(1, o.t + dt * 2.4); const k = o.t; o.x = o.sx + (o.tx - o.sx) * k; o.z = o.sz + (o.tz - o.sz) * k; const g = this.world.floor(o.x, o.z) ?? o.sy; o.y = o.sy + (g + 0.2 - o.sy) * k + Math.sin(k * Math.PI) * 0.9; continue; }
      const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z), pull = this.has('magnet') ? 4.4 : 1.9; if (o.age > 180 || d > 45) { this.drops.splice(i, 1); continue; }
      if (d < pull && Math.abs(o.y - p.y) < 1.4 && !(o.stay > this.t)) { const v = Math.min(d, dt * (3 + (pull - d) * 6)); o.x += (x / (d || 1)) * v; o.z += (z / (d || 1)) * v; o.y += (p.y + 0.4 - o.y) * Math.min(1, dt * 8); if (d < 0.45) { if (this.give(o.id, o.id === 'coin' && this.has('goldbadge') ? 2 : 1)) { o.stay = this.t + 2; if (!this.full) this.say('full'); this.full = 2; } else { this.drops.splice(i, 1); this.say('got', o.id); } } }
    }
  }

  // ---- monsters and creatures
  // the same strength everywhere, however far the player goes: this is a cozy game (the user's decision, 2026-12-28)
  add(name, x, z, bad) { const kind = bad ? MONSTER[name] : CREATURE[name], y = this.world.floor(x, z); if (y === null) return null; const b = { n: this.id++, name, kind, bad, x, z, y, r: kind.r, face: rnd(TAU), hp: bad ? kind.hp : 1, mood: like({ name, kind }) === 'bramble' ? 'hide' : 'roam', mt: rnd(1, 3), dir: rnd(TAU), kx: 0, kz: 0, vx: 0, vz: 0, up: 0, squash: 0, age: 0, flash: 0, dead: 0 }; this.beasts.push(b); this.say('come', b); return b; }
  // an open place out of sight, `near` to `far` tiles away
  place(near, far, ok, hidden = true) { for (let k = 0; k < 14; k++) { const a = rnd(TAU), d = rnd(near, far), x = this.p.x + Math.sin(a) * d, z = this.p.z + Math.cos(a) * d, t = this.world.tile(x, z); if (!t || t.shape || t.kind === BUILT || t.kind >= DEEP && ok !== 'swim' || (hidden && this.seen(x, z)) || this.world.soil(x, z) === 3) continue; if (ok === 'swim' ? t.kind < 2 : t.kind) continue; if (ok === 'damp') { let w = 0; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (wet(this.world.tile(x + i, z + j))) w = 1; if (!w) continue; } return [x, z]; } return null; }
  fits(name, x, z) { return !this.T.yards || !!this.world.tile(x, z)?.surf === (name !== 'moonrabbit') || (name !== 'moonrabbit' && this.T.outside.includes(name)); } // what needs air stays inside the moon-base
  spawn(dt) {
    if (this.rooms && inStore(this.theme, this.p.z)) return; // nothing gets into the secret store
    let bad = 0, good = 0; for (const b of this.beasts) if (!b.dead) b.bad ? bad++ : good++; const p = this.p;
    if (this.T.mid) { // a tougher one now and then, never two at once. One that was left behind without a fight comes back sooner
      this.midT ??= rnd(60, 140) + (this.wild ? Math.max(0, 420 - this.s.time) : 0); if (this.sent && !this.beasts.includes(this.sent)) { if (!this.sent.dead) this.midT = Math.min(this.midT, 25); this.sent = null; }
      if (!this.sent && (this.midT -= dt) <= 0) { this.midT = 2; const name = pick(this.T.mid), at = bad < 4 && !this.nearFire(p.x, p.z, SAFE + 3) && this.place(9, 18 * this.wide, ''); if (at && !this.nearFire(...at, SAFE + 2) && this.fits(name, ...at)) { this.sent = this.add(name, ...at, true); this.midT = rnd(200, 360); } }
    }
    if ((this.next -= dt) <= 0) { this.next = rnd(6, 13); if (bad < 3 && !this.nearFire(p.x, p.z, SAFE + 3)) { const at = this.place(9, 21 * this.wide, ''); if (at && !this.nearFire(...at, SAFE + 2)) { const name = pick(this.T.monsters); if (!this.fits(name, ...at)) { this.next = 0.5; return; } this.add(name, ...at, true); if (like({ name, kind: MONSTER[name] }) === 'slime' && rnd() < 0.4) { const u = at[0] + 1, v = at[1] + 0.6; if (!this.world.shut(u, v) && !this.world.tile(u, v).kind) this.add(name, u, v, true); } } } }
    if ((this.calm -= dt) <= 0) { const first = this.t < 1.5; this.calm = good < 5 ? 0.25 : 2; if (good < 9) { const name = pick(this.T.creatures), k = CREATURE[name], at = this.place(first ? 4 : 9, 20 * this.wide, k.swim ? 'swim' : k.damp ? 'damp' : '', !first); if (at && this.fits(name, ...at) && Math.hypot(at[0] - p.x, at[1] - p.z) < 24 * this.wide) this.add(name, ...at, false); } }
  }
  open(b, x, z) { const w = this.world, t = w.tile(x, z); if (!t || t.kind === BUILT) return false; if (this.rooms) { const d = w.door(x, z); if (d && !w.door(b.x, b.z) && Math.hypot(d.x - this.p.x, d.z - this.p.z) > 2.6) return false; } if (b.kind.fly || b.kind.air) return true; if (b.kind.swim) return t.kind > 0 && Math.abs(w.floor(x, z) - b.y) < 0.2; if (t.kind >= DEEP || (!b.bad && t.kind && !b.kind.damp)) return false; const h = w.floor(x, z); const c = b.kind.climb; return h - b.y <= (c || 0.5) && b.y - h < (c || (b.bad ? 2.2 : 1.2)); }
  go(b, vx, vz, dt) {
    const mx = (vx + b.kx) * dt, mz = (vz + b.kz) * dt, g = b.r * 0.8, f = Math.exp(-dt * 6); b.kx *= f; b.kz *= f; let ok = true;
    if (mx) { if (this.open(b, b.x + mx + Math.sign(mx) * g, b.z)) b.x += mx; else ok = false; } if (mz) { if (this.open(b, b.x, b.z + mz + Math.sign(mz) * g)) b.z += mz; else ok = false; }
    if (!b.kind.fly && !b.kind.air) { const was = [b.x, b.z]; if (this.world.clear(b, b.r * 0.8) && !this.open(b, b.x, b.z)) [b.x, b.z] = was; } const h = this.world.floor(b.x, b.z); if (h !== null) b.y += Math.max(-dt * 9, Math.min(dt * 7, h - b.y)); if (Math.hypot(vx, vz) > 0.05) b.face += angle(Math.atan2(vx, vz) - b.face) * Math.min(1, dt * 9); return ok;
  }
  live(dt) {
    const p = this.p;
    for (let i = this.beasts.length - 1; i >= 0; i--) {
      const b = this.beasts[i]; b.age += dt; b.flash = Math.max(0, b.flash - dt); const x = p.x - b.x, z = p.z - b.z, d = Math.hypot(x, z);
      if (b.pet && !b.pet.guide && (d > 13 || !this.world.tile(b.x, b.z))) { this.fetchDog(b); continue; } if (b.dead) { b.dead += dt; this.go(b, 0, 0, dt); if (b.dead > (b.kind.fade || 0.45)) { this.say('away', b); this.beasts.splice(i, 1); } continue; } if ((d > 30 * this.wide && !b.kind.boss) || this.world.tile(b.x, b.z) === null) { this.say('away', b); this.beasts.splice(i, 1); continue; }
      if (b.cold) b.cold = Math.max(0, b.cold - dt); if (b.burn) { const was = Math.ceil(b.burn); b.burn = Math.max(0, b.burn - dt); if (Math.ceil(b.burn) < was) { b.hp -= 1; b.flash = 0.1; if (b.hp <= 0) { this.slay(b); continue; } } } const still = !ail(b, dt); if (b.burst) { b.burst = 0; this.say('popped', b); } if (b.hp <= 0) { this.slay(b); continue; } if (still) { b.pace = 0; b.kx = b.kz = 0; this.go(b, 0, 0, dt); continue; } const own = b.cold ? dt * 0.45 : dt; b.mt -= own; if (b.bad) this.menace(b, x, z, d, own); else if (b.pet?.guide) this.guide(b, x, z, d, dt); else if (b.pet) this.tag(b, x, z, d, dt); else this.wander(b, x, z, d, dt);
      for (const o of this.beasts) if (o !== b && o.bad && b.bad && !o.dead) { const u = b.x - o.x, v = b.z - o.z, m = b.r + o.r, q = Math.hypot(u, v); if (q < m && q > 0.001) { b.kx += (u / q) * dt * 14; b.kz += (v / q) * dt * 14; } }
    }
  }
  wander(b, x, z, d, dt) {
    if (d < 5 && this.wild && FRIENDS[b.name] && !this.pet && !this.down && this.fed <= this.t && this.treat) { b.mood = 'rest'; b.mt = 0.6; b.pace = 0; b.dir = Math.atan2(x, z); b.face += angle(b.dir - b.face) * Math.min(1, dt * 6); this.go(b, 0, 0, dt); return; } // it has smelled the fruit, and waits
    const k = b.kind; if (d < k.shy && b.mood !== 'flee') { b.mood = 'flee'; b.mt = rnd(1.4, 2.4); b.dir = Math.atan2(-x, -z) + rnd(-0.5, 0.5); this.say('startle', b); } if (b.mt < 0) { b.mood = b.mood === 'roam' ? 'rest' : 'roam'; b.mt = b.mood === 'rest' ? rnd(1.2, 4) : rnd(0.8, 2.6); b.dir += rnd(-1.4, 1.4); }
    const v = b.mood === 'flee' ? k.fast : b.mood === 'roam' ? k.slow : 0; if (k.air) b.dir += rnd(-5, 5) * dt; b.pace = v; if (!this.go(b, Math.sin(b.dir) * v, Math.cos(b.dir) * v, dt) && v) b.dir += rnd(0.6, 2.2); if (k.flies) b.up += ((b.mood === 'flee' ? 2.6 : 0) - b.up) * Math.min(1, dt * 3);
  }
  menace(b, x, z, d, dt) {
    if (b.kind.boss) { duel(this, b, x, z, d, dt); echo(this, b, dt); return; }
    const k = b.kind, dir = Math.atan2(x, z), fire = this.nearFire(b.x, b.z), near = this.down === 0 && (!this.power.hidden || b.angry) && d < (b.angry ? 13 : this.has('slippers') ? 5 : 8.5) && Math.abs(b.y - this.p.y) < 3.2 && !this.nearFire(this.p.x, this.p.z, SAFE - 1.5), bite = (r) => d < r + b.r && Math.abs(b.y - this.p.y) < 1 && this.hurt(k.hurt, b.x, b.z, !!k.fire) && (k.chill && (this.chill = k.chill), true), name = like(b); let v = 0; b.pace = 0; b.tell = 0; b.sight = null;
    if (b.mood === 'reel') { this.go(b, 0, 0, dt); if (b.mt < 0) { b.mood = 'roam'; b.mt = 0.2; } return; }
    if (fire) { const a = Math.atan2(b.x - fire.x, b.z - fire.z); b.mood = 'roam'; this.go(b, Math.sin(a) * 2.4, Math.cos(a) * 2.4, dt); b.pace = 2; return; }
    const roam = (s) => { if (b.mt < 0) { b.mt = rnd(1, 3); b.dir += rnd(-1.6, 1.6); b.idle = rnd() < 0.4; } v = b.idle ? 0 : s; if (!this.go(b, Math.sin(b.dir) * v, Math.cos(b.dir) * v, dt)) b.dir += 1.7; b.pace = v; };
    if (k.mid) { guard(this, b, { dir, d, near, dt, roam, bite }); return; }
    if (name === 'slime') { // squash, then hop
      b.hop = (b.hop || rnd(0.6)) + dt; const c = 1.05, h = b.hop % c; if (h < 0.5) { b.squash = Math.sin((h / 0.5) * Math.PI) * 0.3; b.up = 0; if (near) b.dir = dir; else if (b.mt < 0) { b.mt = 2; b.dir += rnd(-1.5, 1.5); } this.go(b, 0, 0, dt); b.face += angle(b.dir - b.face) * Math.min(1, dt * 8); if (near) b.tell = h / 0.5; } else { const q = (h - 0.5) / 0.55; b.up = Math.sin(q * Math.PI) * 0.55; b.squash = -0.16; const s = near ? 3.4 : 1.6; if (!this.go(b, Math.sin(b.dir) * s, Math.cos(b.dir) * s, dt) && !near) b.dir += 1.2; if (near) bite(0.32); }
    } else if (name === 'bramble') { // looks like a bush until you come close
      if (b.mood === 'hide') { if (d < 3.4 && this.down === 0 && near || b.angry) { b.mood = 'chase'; b.angry = true; b.mt = 0.35; this.say('rise', b); } this.go(b, 0, 0, dt); return; }
      if (b.mood === 'swell') { b.tell = 1 - b.mt / 0.55; b.squash = -0.25 * b.tell; this.go(b, 0, 0, dt); if (b.mt < 0) { bite(1.05); this.say('burst', b); b.mood = 'tired'; b.mt = 0.9; b.squash = 0.3; } return; } if (b.mood === 'tired') { b.squash *= 0.9; this.go(b, 0, 0, dt); if (b.mt < 0) b.mood = 'chase'; return; }
      if (near) { if (d < 1.25) { b.mood = 'swell'; b.mt = 0.55; } v = 1.75; this.go(b, Math.sin(dir) * v, Math.cos(dir) * v, dt); b.pace = v; } else roam(0.8);
    } else if (name === 'beetle') { // paws the ground, then charges in a straight line
      if (b.mood === 'paw') { b.tell = 1 - b.mt / 0.7; b.face += angle(dir - b.face) * Math.min(1, dt * 7); this.go(b, 0, 0, dt); if (b.mt < 0) { b.mood = 'charge'; b.mt = 0.85; b.dir = b.face; this.say('charge', b); } return; }
      if (b.mood === 'charge') { b.pace = 7; const ok = this.go(b, Math.sin(b.dir) * 7, Math.cos(b.dir) * 7, dt); if (bite(0.35)) b.mt = 0; if (!ok || b.mt < 0) { b.mood = 'tired'; b.mt = 1.3; } return; } if (b.mood === 'tired') { this.go(b, 0, 0, dt); if (b.mt < 0) { b.mood = 'roam'; b.mt = 0; } return; }
      if (near) { v = 1.6; this.go(b, Math.sin(dir) * v, Math.cos(dir) * v, dt); b.pace = v; b.wait = (b.wait ?? 0.5) - dt; if (d < 5.5 && b.wait < 0) { b.mood = 'paw'; b.mt = 0.7; b.wait = 0.6; } } else roam(0.9);
    } else if (name === 'yeti') { // throws snow from afar, and pounds the ground up close
      if (b.mood === 'lob') { b.tell = 1 - b.mt / 0.6; b.face += angle(dir - b.face) * Math.min(1, dt * 8); this.go(b, 0, 0, dt); if (b.mt < 0) { this.throwAt(b, d); b.mood = 'tired'; b.mt = 0.5; } return; }
      if (b.mood === 'pound') { b.tell = 1 - b.mt / 0.75; b.squash = -0.18 * b.tell; this.go(b, 0, 0, dt); if (b.mt < 0) { b.squash = 0.25; bite(1.35); this.say('pound', b); b.mood = 'tired'; b.mt = 1.1; } return; } if (b.mood === 'tired') { b.squash *= 0.9; this.go(b, 0, 0, dt); if (b.mt < 0) b.mood = 'roam'; return; }
      if (near) { v = d > 1.1 ? 1.9 : 0; this.go(b, Math.sin(dir) * v, Math.cos(dir) * v, dt); b.pace = v; b.wait = (b.wait ?? 1) - dt; if (d < 1.6) { b.mood = 'pound'; b.mt = 0.75; } else if (d > 3 && b.wait < 0) { b.mood = 'lob'; b.mt = 0.6; b.wait = rnd(2.2, 3.4); } } else roam(0.7);
    } else { // wasp: circles, then darts in
      if (b.mood === 'aim') { b.tell = 1 - b.mt / 0.45; b.face += angle(dir - b.face) * Math.min(1, dt * 10); this.go(b, -Math.sin(dir) * 0.8, -Math.cos(dir) * 0.8, dt); b.face = dir; b.up += (k.fly * 0.8 - b.up) * dt * 5; if (b.mt < 0) { b.mood = 'dart'; b.mt = 0.5; b.dir = dir; this.say('dart', b); } return; }
      if (b.mood === 'dart') { b.pace = 8; b.up += (0.45 - b.up) * Math.min(1, dt * 9); this.go(b, Math.sin(b.dir) * 7.6, Math.cos(b.dir) * 7.6, dt); bite(0.35); if (b.mt < 0) { b.mood = 'roam'; b.wait = rnd(1.4, 2.4); } return; }
      b.up += (k.fly + Math.sin(b.age * 3) * 0.12 - b.up) * Math.min(1, dt * 4); if (near) { const a = dir + (d > 3 ? 0.35 : 1.5) * (b.n % 2 ? 1 : -1), s = d < 1.8 ? -2 : 2.8; this.go(b, Math.sin(a) * s, Math.cos(a) * s, dt); b.face = dir; b.pace = s; b.wait = (b.wait ?? 1.2) - dt; if (b.wait < 0 && d < 4.5) { b.mood = 'aim'; b.mt = 0.45; } } else roam(1.4);
    }
  }
  // snowballs: thrown at where the player is standing, so moving aside is enough
  throwAt(b, d, side = 0, hurt = 0.75) { const tx = this.p.x - Math.cos(b.face) * side, tz = this.p.z + Math.sin(b.face) * side, T = 0.35 + d * 0.085, y = b.y + 1.1; this.shots.push({ n: this.id++, x: b.x + Math.sin(b.face) * 0.5, z: b.z + Math.cos(b.face) * 0.5, y, vx: (tx - b.x) / T, vz: (tz - b.z) / T, vy: (this.p.y + 0.4 - y) / T + 7 * T, hurt, look: b.kind.shot || 'snowball', fire: !!b.kind.fire, age: 0 }); this.say('throw', b); }
  fling(dt) { const p = this.p; for (let i = this.shots.length - 1; i >= 0; i--) { const q = this.shots[i]; q.age += dt; steer(this, q, dt); q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (!q.flat) q.vy -= 14 * dt; const h = this.world.floor(q.x, q.z); if (q.mine) { const b = this.beasts.find((o) => o.bad && !o.dead && o.mood !== 'rouse' && Math.hypot(q.x - o.x, q.z - o.z) < o.r + (q.mine.charged ? 0.45 : 0.22) * (q.mine.big || 1) && !q.hit?.has(o) && q.y > o.y + o.up - 0.3 && q.y < o.y + o.up + (o.kind.boss ? 3.5 : 1.4)); if (b) { if (q.mine.through) (q.hit ??= new Set()).add(b); this.land(b, q.mine, q.vx, q.vz); if (hop(this, q, b)) continue; if (q.mine.splash) { const w = { ...q.mine, quiet: 1 }; this.say('soak', q); for (const o of this.beasts) if (o !== b && o.bad && !o.dead && o.mood !== 'rouse' && Math.hypot(o.x - b.x, o.z - b.z) < q.mine.splash + o.r && Math.abs(o.y - b.y) < 1.5) this.land(o, w, o.x - b.x, o.z - b.z, w.hurt / 2, w.shove / 2); } } if ((b && !q.mine.through) || h === null || (this.world.tile(q.x, q.z)?.kind === BUILT && q.y < h + 2.4) || q.y < h || q.age > (q.mine.lob ? 4 : (q.mine.reach + (q.mine.through || q.mine.spray ? 0.6 : 2)) / q.mine.fast)) { this.shots.splice(i, 1); if (!b && q.mine.lob && h !== null) this.blast(q); else if (!b && !q.mine.through) this.say('clink', q); if (q.mine.pool && h !== null) leave(this, q, b ? b.y : h); } continue; } const hit = Math.hypot(q.x - p.x, q.z - p.z) < 0.5 && q.y > p.y - 0.2 && q.y < p.y + 1.3; if (hit) { if (this.has('umbrella') && !this.down) this.say('shield', p); else this.hurt(q.hurt, q.x - q.vx, q.z - q.vz, q.fire); } if (hit || h === null || (this.world.tile(q.x, q.z)?.kind === BUILT && q.y < h + 2.4) || q.y < h || q.age > 3) { this.shots.splice(i, 1); this.say('splat', q); } } }
  // a lobbed shot that comes down beside a monster still reaches it
  blast(q) { this.say('soak', q); const w = { ...q.mine, quiet: 1 }; for (const o of [...this.beasts]) if (o.bad && !o.dead && o.mood !== 'rouse' && Math.hypot(o.x - q.x, o.z - q.z) < w.splash + o.r && Math.abs(o.y - q.y) < 1.5) this.land(o, w, o.x - q.x, o.z - q.z, w.hurt / 2, w.shove / 2); }
  // the nearest portal, for the pointer and the sign over it
  portalNear(r = 32) { let best = null; for (const o of this.spots.values()) if (o.type === PORTAL) { const d = Math.hypot(o.x - this.p.x, o.z - this.p.z); if (d < r) { r = d; best = o; } } return best; }
  // the treasure finder can be turned off and on again in the pack; `unfound` is true while it is off
  get finds() { return this.has('finder') && !this.s.unfound; }
  // where the finder should point: the nearest chest or glint nearby
  treasureNear() { let best = null, r = 1e9; for (const o of this.spots.values()) if (o.type === GLINT || (o.type === CHEST && !o.on)) { const d = Math.hypot(o.x - this.p.x, o.z - this.p.z); if (d < r) { r = d; best = o; } } return best; }
}
