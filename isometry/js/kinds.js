// Every kind of plant, rock and log. `r` is how much room it takes up (0 = walk through it), `cast` whether it throws a shadow,
// `top` how high it is if it can be jumped over, `fruit` what can be picked from it.
const list = {
  oak: { r: 0.3, cast: 1 }, oak2: { r: 0.3, cast: 1 }, birch: { r: 0.22, cast: 1 }, pine: { r: 0.28, cast: 1 }, pine2: { r: 0.28, cast: 1 }, fir: { r: 0.26, cast: 1 }, poplar: { r: 0.25, cast: 1 }, maple: { r: 0.28, cast: 1 }, goldtree: { r: 0.28, cast: 1 },
  blossom: { r: 0.28, cast: 1 }, appletree: { r: 0.28, fruit: 'apple', cast: 1 }, willow: { r: 0.32, cast: 1 }, deadtree: { r: 0.24, cast: 1 },
  bush: { r: 0.3, top: 0.72, cast: 1 }, roundbush: { r: 0.3, top: 0.75, cast: 1 }, berrybush: { r: 0.3, fruit: 'berries', top: 0.75, cast: 1 }, flowerbush: { r: 0.3, top: 0.75, cast: 1 }, fern: { r: 0 },
  boulder: { r: 0.55, top: 0.95, cast: 1 }, rocks: { r: 0.5, top: 0.75, cast: 1 }, mossrock: { r: 0.5, top: 0.75, cast: 1 }, slab: { r: 0.5, top: 0.6, cast: 1 }, pebbles: { r: 0 },
  log: { r: 0.3, top: 0.5, half: 0.65, cast: 1 }, mossylog: { r: 0.3, top: 0.5, half: 0.65, cast: 1 }, birchlog: { r: 0.24, top: 0.45, half: 0.6, cast: 1 }, hollowlog: { r: 0.36, top: 0.6, half: 0.55, cast: 1 }, stump: { r: 0.32, top: 0.5, cast: 1 },
  grass: { r: 0, small: 1 }, tallgrass: { r: 0, small: 1 }, clover: { r: 0, small: 1 }, reeds: { r: 0 }, cattail: { r: 0 }, lily: { r: 0 }, lilyflower: { r: 0 },
  daisy: { r: 0, small: 1 }, poppy: { r: 0, small: 1 }, bluebell: { r: 0, small: 1 }, tulip: { r: 0, small: 1 }, sunflower: { r: 0 }, lavender: { r: 0, small: 1 }, redcap: { r: 0 }, browncap: { r: 0 },
  // the mountains
  snowpine: { r: 0.28, cast: 1 }, snowfir: { r: 0.26, cast: 1 }, larch: { r: 0.24, cast: 1 }, rowan: { r: 0.26, fruit: 'rowanberries', cast: 1 }, windpine: { r: 0.3, cast: 1 }, juniper: { r: 0.3, fruit: 'juniperberries', top: 0.75, cast: 1 }, rhodo: { r: 0.3, top: 0.75, cast: 1 }, heather: { r: 0, small: 1 }, edelweiss: { r: 0, small: 1 }, gentian: { r: 0, small: 1 },
  alpgrass: { r: 0, small: 1 }, cushion: { r: 0, small: 1 }, crag: { r: 0.5, cast: 1 }, greyrocks: { r: 0.5, top: 0.75, cast: 1 }, snowrock: { r: 0.5, top: 0.8, cast: 1 }, icecrystal: { r: 0.35, top: 1, cast: 1 }, snowmound: { r: 0 }, cairn: { r: 0.3, top: 1, cast: 1 }, snowlog: { r: 0.3, top: 0.55, half: 0.65, cast: 1 }, scree: { r: 0 }, holly: { r: 0.3, top: 0.75, cast: 1 }, frostbush: { r: 0.3, top: 0.75, cast: 1 }, crocus: { r: 0, small: 1 },
};
// the same plants once their fruit has been picked; kept at the end so the others keep their numbers
for (const [name, o] of Object.entries(list)) if (o.fruit) list[name + 'Bare'] = { ...o, fruit: undefined, of: name };
export const KINDS = Object.entries(list).map(([name, o]) => ({ name, ...o }));
export const K = Object.fromEntries(KINDS.map((k, i) => [k.name, i]));
