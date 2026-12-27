// What makes each kind of world its own: its names, what lives there, and what can be found. Colours and plants are in chunk.js and view.js.
export const THEMES = {
  plain: {
    title: 'The plain', load: 'Growing the plain…', mine: 'your plain', to: 'the plain', sky: 0x9fd6e8, light: [0xdff3ff, 0x9a8f62, 1.55, 0xfff0d0, 2.35],
    monsters: { slime: 5, bramble: 3, beetle: 2, wasp: 2.5 }, creatures: { rabbit: 4, deer: 2, fox: 1.6, hedgehog: 2, bird: 4, frog: 3, duck: 4, butterfly: 3, butterfly2: 3 },
    treasure: { coin: 30, ring: 14, comb: 12, bell: 12, egg: 10, cup: 7, brooch: 6, idol: 5, mask: 3, crown: 1 }, ore: 'copper', gem: 'amber', extra: { flint: 2, clay: 2, root: 2, amber: 1 },
    dig: (o) => ({ root: 10 + Math.min(o.wood, 6) * 7, clay: o.damp ? 46 : 8, flint: 24, copper: o.y >= 4 ? 24 : 9, amber: 1.5 + o.luck * 8 }),
  },
  mountain: {
    title: 'The mountains', load: 'Raising the mountains…', mine: 'your mountains', to: 'the mountains', sky: 0xc9dff0, light: [0xeaf4ff, 0x8d8a96, 1.6, 0xfff3e0, 2.3],
    monsters: { frostslime: 4, rockling: 3.5, icebat: 3, yeti: 2 }, creatures: { goat: 4, marmot: 4, snowhare: 3, ptarmigan: 3, yak: 2, snowfox: 1.6, butterfly2: 1.5 },
    treasure: { coin: 22, horn: 16, bear: 14, globe: 12, pearl: 8, necklace: 5, sundisc: 2 }, ore: 'iron', gem: 'crystal', extra: { flint: 2, iron: 2, copper: 1, crystal: 1 },
    dig: (o) => ({ iron: 26, flint: 18, root: 6 + Math.min(o.wood, 6) * 5, copper: 9, crystal: (o.y >= 8 ? 6 : 2) + o.luck * 8 }),
  },
};
// which kinds of world a new portal can open onto from here
export const others = (theme) => Object.keys(THEMES).filter((t) => t !== theme);
