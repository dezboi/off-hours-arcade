// What makes each kind of world its own: its names, what lives there, and what can be found. Colours and plants are in looks.js.
// mid: tougher monsters that turn up only now and then, one at a time.
// yards: how strong gravity is outside, on the dust between the rooms, and outside: what can live there. air: what drifts about: colour, how fast it rises, how thick, how big. water: shallow, deep, foam. dust: what feet kick up.
export const THEMES = {
  plain: {
    title: 'The plain', load: 'Growing the plain…', mine: 'your plain', to: 'the plain', sky: 0x9fd6e8, light: [0xdff3ff, 0x9a8f62, 1.55, 0xfff0d0, 2.35],
    monsters: { slime: 5, bramble: 3, beetle: 2, wasp: 2.5 }, mid: { greatboar: 1 }, creatures: { rabbit: 4, deer: 2, fox: 1.6, hedgehog: 2, bird: 4, frog: 3, duck: 4, butterfly: 3, butterfly2: 3 },
    treasure: { coin: 30, ring: 14, comb: 12, bell: 12, egg: 10, cup: 7, brooch: 6, idol: 5, mask: 3, crown: 1 }, ore: 'copper', gem: 'amber', extra: { flint: 2, clay: 2, root: 2, amber: 1 },
    dig: (o) => ({ root: 10 + Math.min(o.wood, 6) * 7, clay: o.damp ? 46 : 8, flint: 24, copper: o.y >= 4 ? 24 : 9, amber: 1.5 + o.luck * 8 }),
  },
  mountain: {
    title: 'The mountains', load: 'Raising the mountains…', mine: 'your mountains', to: 'the mountains', sky: 0xc9dff0, light: [0xeaf4ff, 0x8d8a96, 1.6, 0xfff3e0, 2.3],
    monsters: { frostslime: 4, rockling: 3.5, icebat: 3, yeti: 2 }, mid: { frostgiant: 1 }, creatures: { goat: 4, marmot: 4, snowhare: 3, ptarmigan: 3, yak: 2, snowfox: 1.6, butterfly2: 1.5 },
    treasure: { coin: 22, horn: 16, bear: 14, globe: 12, pearl: 8, necklace: 5, sundisc: 2 }, ore: 'iron', gem: 'crystal', extra: { flint: 2, iron: 2, copper: 1, crystal: 1 },
    dig: (o) => ({ iron: 26, flint: 18, root: 6 + Math.min(o.wood, 6) * 5, copper: 9, crystal: (o.y >= 8 ? 6 : 2) + o.luck * 8 }),
  },
  desert: {
    title: 'The desert', load: 'Heaping up the desert…', mine: 'your desert', to: 'the desert', sky: 0xffe2a8, light: [0xfff1d6, 0xb88a5a, 1.5, 0xffe9c0, 2.5], dust: 0xf4d9a0, air: { c: [1, 0.86, 0.58], rise: 0.05, much: 0.45, size: 0.09, wind: 3 },
    monsters: { scorpion: 3.5, cactling: 3, vulture: 3, sandspitter: 2 }, mid: { sandworm: 1 }, creatures: { camel: 2, meerkat: 4, jerboa: 4, fennec: 2, tortoise: 2.5, roadrunner: 3, frog: 1.5, butterfly: 2 },
    treasure: { coin: 22, scarab: 16, urn: 14, lamp: 12, sandcat: 8, amulet: 5, goldmask: 2 }, ore: 'gold', gem: 'turquoise', extra: { desertglass: 2, gold: 2, flint: 1, turquoise: 1 },
    dig: (o) => ({ gold: o.y >= 4 ? 26 : 16, desertglass: 26, flint: 12, clay: o.damp ? 40 : 3, turquoise: 2.5 + o.luck * 8 }),
  },
  volcano: {
    title: 'The volcanic lands', load: 'Heating up the volcanic lands…', mine: 'your volcanic lands', to: 'the volcanic lands', sky: 0x5a3a48, light: [0xffe0d0, 0x8a4a48, 1.6, 0xffdfb8, 2.2], dust: 0x8a7a80, air: { c: [1, 0.55, 0.2], rise: 1.1, much: 0.9, size: 0.09, wind: 0.5 },
    monsters: { magmaslime: 4, cinderback: 3, emberling: 3, lavagolem: 2 }, mid: { firedrake: 1 }, creatures: { salamander: 4, firefinch: 4, cinderhare: 3, lavasnail: 3, armadillo: 2.5, embermoth: 3 },
    treasure: { coin: 22, lavalamp: 16, blackmirror: 14, fireidol: 12, rosebrooch: 8, dragonegg: 5, phoenix: 2 }, ore: 'obsidian', gem: 'firegem', extra: { sulphur: 2, obsidian: 2, iron: 1, firegem: 1 },
    dig: (o) => ({ obsidian: 26, sulphur: 24, iron: 8, flint: 8, firegem: (o.y >= 7 ? 5 : 2) + o.luck * 8 }),
  },
  moon: {
    title: 'The moon', pull: 0.42, load: 'Stamping out the craters…', mine: 'your moon', to: 'the moon', sky: 0x2a2a58, light: [0xe4e6ff, 0x6a62a0, 1.45, 0xffffff, 2.5], dust: 0xdcdcf4, air: { c: [0.8, 0.9, 1], rise: 0.12, much: 0.5, size: 0.07, wind: 0.1 },
    monsters: { dustling: 4, mooncrab: 3, craterworm: 3, starmite: 3 }, mid: { crystalgolem: 1 }, creatures: { moonrabbit: 4, mooncalf: 2, stardrifter: 3, dustmouse: 4, glowmoth: 3 },
    treasure: { coin: 20, moonlantern: 16, littleflag: 14, meteor: 12, starchart: 8, moonpearl: 5, tiara: 2 }, ore: 'moonsilver', gem: 'starstone', rare: ['ringshard', 0.06], extra: { moonice: 2, moonsilver: 2, flint: 1, starstone: 1 },
    dig: (o) => ({ moonsilver: 26, moonice: 26, flint: 10, starstone: 2.5 + o.luck * 8 }),
  },
  city: {
    title: 'The city', load: 'Laying out the streets…', mine: 'your city', to: 'the city', sky: 0xa8d8f0, light: [0xe8f4ff, 0x9a90a0, 1.55, 0xfff0d8, 2.35], dust: 0xe0dcd4,
    monsters: { sludge: 4, conehead: 3, snapbin: 2.5, bulbug: 3, hydrant: 2 }, creatures: { pigeon: 5, alleycat: 3, dog: 2.5, squirrel: 3, raccoon: 2, duck: 3, butterfly2: 1.5 },
    treasure: { coin: 22, tramtoken: 16, pocketwatch: 14, operaglasses: 12, goldrecord: 8, trophy: 5, citykey: 2 }, ore: 'steel', gem: 'ruby', extra: { bolts: 2, steel: 2, copper: 1, ruby: 1 },
    dig: (o) => ({ steel: 26, bolts: 24, root: 8 + Math.min(o.wood, 6) * 3, clay: o.damp ? 30 : 4, ruby: 2.5 + o.luck * 8 }),
  },
  suburb: {
    title: 'The suburbs', load: 'Mowing the lawns…', mine: 'your suburbs', to: 'the suburbs', sky: 0xa4e0f4, light: [0xe4f6ff, 0x94a070, 1.6, 0xfff2d4, 2.35],
    monsters: { soapling: 4, gnome: 3.5, mower: 2.5, paperbat: 3, hosesnake: 2 }, creatures: { corgi: 3, housecat: 3, robin: 4, squirrel: 3, rabbit: 3, hedgehog: 2, duck: 3, butterfly: 3, butterfly2: 3 },
    treasure: { coin: 22, rubberduck: 16, toyrobot: 14, musicbox: 12, modeltrain: 8, piggybank: 5, goldflamingo: 2 }, ore: 'brass', gem: 'marble', extra: { seeds: 2, brass: 2, copper: 1, marble: 1 },
    dig: (o) => ({ brass: 24, seeds: 26, root: 10 + Math.min(o.wood, 6) * 4, clay: o.damp ? 30 : 4, marble: 2.5 + o.luck * 8 }),
  },
  moonbase: {
    title: 'The moon-base', load: 'Filling the moon-base with air…', mine: 'your moon-base', to: 'the moon-base', yards: 0.42, outside: ['moonrabbit', 'helperbot', 'spacecat', 'loaderbot', 'vacuumbot', 'zapfly'], sky: 0x2a2a58, light: [0xf0f2ff, 0x8a88b0, 1.6, 0xfff6ec, 2.2], dust: 0xdcdcf4, water: [0x5ad8e8, 0x2a6ab8, 0xf4ffff],
    monsters: { labjelly: 4, sproutling: 3, loaderbot: 2.5, zapfly: 3, vacuumbot: 2 }, mid: { guardbot: 1 }, creatures: { labmouse: 4, helperbot: 4, spacecat: 3, spacehen: 3, jellyfloat: 2.5, moonrabbit: 2, duck: 2 },
    treasure: { coin: 20, missionpatch: 16, tinrocket: 14, astrowatch: 12, goldvisor: 8, robotheart: 5, goldfootprint: 2 }, ore: 'titanium', gem: 'opal', extra: { fuse: 2, titanium: 2, moonice: 1, opal: 1 },
    dig: (o) => ({ titanium: 26, fuse: 22, root: 6 + Math.min(o.wood, 6) * 3, moonice: 8, opal: 2.5 + o.luck * 8 }),
  },
  skyscraper: {
    title: 'The skyscraper', load: 'Stacking up the skyscraper…', mine: 'your skyscraper', to: 'the skyscraper', sky: 0x8ecaf0, light: [0xf0f6ff, 0xa89a98, 1.6, 0xfff0d8, 2.2], dust: 0xf0e8dc, water: [0x5adcf0, 0x2a88d0, 0xffffff],
    monsters: { inkblot: 4, stapler: 3, trolley: 2.5, paperplane: 3, brewer: 2 }, creatures: { poodle: 3, parrot: 3, penguin: 3, robovac: 3.5, hamster: 3, housecat: 2, duck: 2, butterfly2: 1.5 },
    treasure: { coin: 22, paperweight: 16, fountainpen: 14, chessknight: 12, perfume: 8, goldmug: 5, penthousekey: 2 }, ore: 'chrome', gem: 'topaz', extra: { paperclip: 2, chrome: 2, copper: 1, topaz: 1 },
    dig: (o) => ({ chrome: 24, paperclip: 24, root: 8 + Math.min(o.wood, 6) * 3, clay: o.damp ? 26 : 4, topaz: 2.5 + o.luck * 8 }),
  },
  // Not one of the worlds that portals lead to: only the lit candle goes there
  saturn: {
    title: 'The prison planet of Saturn', secret: true, boss: true, load: 'The candle burns…', mine: 'the prison planet', to: 'the prison planet', sky: 0x2a1f52, light: [0xffe8c8, 0x5a4a90, 1.6, 0xffe2b0, 2.4], dust: 0xe8cc98, air: { c: [1, 0.9, 0.7], rise: 0.08, much: 0.8, size: 0.07, wind: 0.5 },
    monsters: {}, creatures: {}, treasure: { coin: 1 }, ore: 'flint', gem: 'amber', extra: { flint: 1 }, dig: () => ({ flint: 1 }),
  },
  alien: {
    title: 'The alien world', load: 'Finding an alien world…', mine: 'your alien world', to: 'the alien world',
    monsters: { blob: 4, snapper: 3, drone: 3, stalker: 2 }, creatures: { puffer: 3, hopper: 4, grazer: 2, scuttler: 4, glider: 3, eel: 3 },
    treasure: { coin: 18, puzzlecube: 16, oddkey: 14, spiralshell: 12, hologram: 8, thirdeye: 5, starengine: 2 }, ore: 'alloy', gem: 'voidgem', extra: { circuit: 2, alloy: 2, copper: 1, voidgem: 1 },
    dig: (o) => ({ alloy: 26, circuit: 18, root: 4 + Math.min(o.wood, 6) * 3, copper: 8, voidgem: 2.5 + o.luck * 8 }),
    // alien worlds come in several sorts, and the world's number says which
    sorts: [
      { title: 'The alien world of giant caps', sky: 0x7a4ab8, light: [0xf0e0ff, 0x6a4a90, 1.6, 0xffe6f4, 2.15], dust: 0xd8a8f0, water: [0x7af0c0, 0x1a7a90, 0xf0fff0], air: { c: [0.75, 1, 0.8], rise: 0.35, much: 0.8, size: 0.1, wind: 0.4 } },
      { title: 'The alien world of crystal spires', sky: 0x3fb0b8, light: [0xe4fff8, 0x3a7a88, 1.6, 0xfff0d8, 2.2], dust: 0xffc8a0, water: [0xff9ad0, 0x9a3aa8, 0xfff0ff], air: { c: [1, 0.85, 1], rise: -0.3, much: 0.6, size: 0.08, wind: 0.6 } },
      { title: 'The alien world of old machines', sky: 0x31406e, light: [0xdce8ff, 0x4a5486, 1.6, 0xfff4e4, 2.2], dust: 0xb0c4e0, water: [0x9af03a, 0x2a8a3a, 0xf6ffd0], air: { c: [0.5, 1, 1], rise: 0.6, much: 0.45, size: 0.07, wind: 0.1 }, monsters: { blob: 2, snapper: 1.5, drone: 5, stalker: 3 } },
    ],
  },
};
export const sortOf = (theme, seed) => (THEMES[theme].sorts ? (seed >>> 0) % THEMES[theme].sorts.length : 0);
// everything about one world, once its number is known
const known = new Map();
export function themeOf(theme, seed = 0) { const T = THEMES[theme]; if (!T.sorts) return T; const k = theme + sortOf(theme, seed); if (!known.has(k)) known.set(k, { ...T, ...T.sorts[sortOf(theme, seed)] }); return known.get(k); }
// Which kinds of world a new portal can open onto from here: any but this one.
export const WORLDS = Object.keys(THEMES).filter((t) => !THEMES[t].secret);
export const others = (theme) => WORLDS.filter((t) => t !== theme);
// Everywhere the secret menu can send the player, each sort of alien world by its own name, and Saturn last. pic: the picture beside the name.
export const PLACES = [...WORLDS, 'saturn'].flatMap((world) => (THEMES[world].sorts || [THEMES[world]]).map((T, sort) => ({ world, sort, title: T.title, pic: world === 'saturn' ? 'ringshard' : THEMES[world].sorts ? ['alloy', 'voidgem', 'circuit'][sort] : THEMES[world].gem })));
// Each place's name in `trail`, the list of places seen this time round, the latest last.
export const placeId = (world, seed) => world + ':' + sortOf(world, seed);
const ALL = PLACES.filter((q) => q.world !== 'saturn'), idOf = (q) => q.world + ':' + q.sort;
export const TRAIL = ALL.map(idOf);
export const mark = (trail, id) => { if (!TRAIL.includes(id)) return; const i = trail.indexOf(id); if (i >= 0) trail.splice(i, 1); trail.push(id); };
// Where a new portal leads: by chance, but only to places not seen yet, until every one has been seen (the user wants to get to them all, 2026-12-29).
// Then it starts over, still leaving out the last few. If all that is left is of the kind the player is in, the place seen longest ago fills in.
export function nextPlace(trail, theme, roll = Math.random) {
  const kinds = others(theme), can = ALL.filter((q) => kinds.includes(q.world)), fresh = () => can.filter((q) => !trail.includes(idOf(q)));
  if (TRAIL.every((id) => trail.includes(id))) trail.splice(0, trail.length - 4);
  const pool = fresh(); return pool.length ? pool[Math.floor(roll() * pool.length)] : can.reduce((a, b) => (trail.indexOf(idOf(b)) < trail.indexOf(idOf(a)) ? b : a));
}
// a number for a new world of one sort: `roll` gives any number
export const seedOf = (theme, sort, roll) => { let s; do s = roll(); while (sortOf(theme, s) !== sort); return s; };
