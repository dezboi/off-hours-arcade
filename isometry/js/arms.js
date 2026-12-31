// Gems, upgrades and the three weapons that go with them: what each one is, does and costs. Only facts; powers.js has the rules, armshapes.js the shapes. It imports nothing, so items.js can use it.
// A weapon holds one gem and one upgrade. Both can be taken out again and are never used up.
// name comes from the gem itself. does: shown at the workbench. The rest is read by `fitted` and `landed` in powers.js.
export const GEMS = {
  amber: { does: 'Now and then a hit does triple', triple: 0.15 },
  crystal: { does: 'Slows monsters down', cold: 2.5 },
  turquoise: { does: 'Reaches further, and shots fly further', far: 1.25 },
  firegem: { does: 'Sets monsters alight', burn: 3 },
  ruby: { does: 'Beating a monster gives back a bit of heart', sip: 0.25 },
  marble: { does: 'The hit bounces on to a second monster', bounce: 3.2 },
  opal: { does: 'Hits harder the fewer hearts you have left', grit: 0.8 },
  topaz: { does: 'Beaten monsters drop old coins', coins: 0.5 },
  starstone: { does: 'Hits burst into sparks that hurt monsters close by', sparks: 1.7 },
  voidgem: { does: 'Pulls nearby monsters into the hit', pull: 2.8 },
};
// fits: 'shoots' goes on weapons that shoot, 'swings' on the others. worlds: all of these must have been visited before the recipe shows
export const FITTINGS = {
  scope: { name: 'Seeking scope', does: 'Shots curve toward monsters', fits: 'shoots', seek: 1, beam: 'a wider beam', chain: 'its lightning jumps much further', worlds: ['desert', 'alien'], need: { desertglass: 3, plume: 2, lens: 1 } },
  loader: { name: 'Quick loader', does: 'Shoots faster', fits: 'shoots', time: 0.7, worlds: ['skyscraper', 'moonbase'], need: { staples: 2, paperclip: 2, servo: 1, caster: 1, coffeebeans: 1 } },
  barbs: { name: 'Barbed tips', does: 'The wound keeps hurting', fits: 'shoots', wound: 4, worlds: ['desert', 'moon'], need: { sting: 2, stinger: 3, spine: 3, claw: 1 } },
  nozzle: { name: 'Triple nozzle', does: 'Three shots in a fan', fits: 'shoots', fan: 3, beam: 'three beams', chain: 'its lightning jumps to two more monsters', worlds: ['city', 'moonbase'], need: { conetip: 3, valve: 1, airfilter: 1 } },
  sticky: { name: 'Sticky shot', does: 'Glues monsters to the spot', fits: 'shoots', stick: 1.6, worlds: ['city', 'moonbase', 'alien'], need: { sludgegel: 3, labgel: 2, goo: 2 } },
  powercoil: { name: 'Power coil', does: 'Bigger, stronger shots', fits: 'shoots', hurt: 1.4, big: 1.5, worlds: ['city', 'volcano', 'moon'], need: { filament: 3, moltencore: 1, glimmer: 2 } },
  heavygrip: { name: 'Heavy grip', does: 'Knocks monsters much further', fits: 'swings', shove: 1.8, worlds: ['volcano', 'desert'], need: { plate: 2, scale: 3, shell: 4 } },
  silkwrap: { name: 'Silk wrap', does: 'Swings faster', fits: 'swings', time: 0.75, worlds: ['moon', 'suburb', 'skyscraper', 'moonbase'], need: { silk: 2, newsprint: 3, crispfold: 2, vine: 2 } },
};
// The same fields as WEAPON in items.js, and: spray: how many bits fly out at once, and `wide` how far they spread; through: a shot isn't stopped by the first monster
export const ARMS = {
  seedscatterer: { name: 'Seed scatterer', hurt: 1.2, reach: 4.6, arc: 0.5, time: 0.75, shove: 5, shoots: 'seedshot', fast: 13, spray: 6, wide: 0.34 },
  flamesprayer: { name: 'Flame sprayer', hurt: 0.9, reach: 3.8, arc: 0.5, time: 0.16, shove: 1, shoots: 'flamepuff', fast: 9, burn: 2, through: 1, wide: 0.1 },
  cometcannon: { name: 'Comet cannon', hurt: 9, reach: 10, arc: 0.5, time: 1.1, shove: 13, shoots: 'comet', fast: 7.5, splash: 2.6, cold: 3 },
};
// scraps: how many make up the plan, all found in `world`
export const ARMPLANS = {
  seedscatterer: { world: 'suburb', scraps: 4, need: { seeds: 8, gnomehat: 3, blade: 2, wood: 4 }, does: 'Six seeds at once, best up close' },
  flamesprayer: { world: 'volcano', scraps: 5, need: { gold: 6, magmagel: 4, ember: 3, sulphur: 4 }, does: 'A short stream of fire that goes through monsters and sets them alight' },
  cometcannon: { world: 'moon', scraps: 6, need: { moonsilver: 8, moonice: 6, stardust: 6, frostgel: 4 }, does: '9 hearts a hit, slow and heavy, with a huge icy burst' },
};
// What spare materials sell for in old coins: gems and the two rarest finds one at a time, everything else in bundles. The shard of Saturn's ring is never sold.
export const BUNDLE = 5, KEEP = ['ringshard'], GEMPRICE = 3, DEAR = ['heartquartz', 'goldscale', 'firepearl', 'starpearl'];
export const price = (id) => (KEEP.includes(id) ? null : GEMS[id] || DEAR.includes(id) ? { n: 1, coins: GEMPRICE } : { n: BUNDLE, coins: 1 });
