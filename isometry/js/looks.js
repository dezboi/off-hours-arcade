// The colours of the ground and the plants and rocks of the newer worlds, for chunk.js. (The plain and the mountains are written out there.)
import { hash, noise, fbm, smooth, clamp } from './noise.js';
import { FLOORING } from './rooms.js';
import { K } from './kinds.js';
import { LAVA } from './land.js';
import { sortOf } from './themes.js';
import { YARD, BED, ROAD, WALK, PAVE, PATH, DRIVE, FLOOR, ROOF } from './town.js';
const rgb = (n) => [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = (...l) => l.map(rgb), k = (words) => words.split(' ').map((w) => { if (!(w in K)) throw new Error('no plant called ' + w); return K[w]; });
// how close a place is to water in the desert: 1 beside it, 0 far off
function lush(land, x, z) { const rx = Math.floor(x / 64), rz = Math.floor(z / 64); let g = 0; for (const [a, b, r] of land.square(rx, rz).pools) g = Math.max(g, smooth(r + 6, r + 1.5, Math.hypot(x - rx * 64 - a, z - rz * 64 - b) + noise(land.seed + 9, x * 0.3, z * 0.3) * 1.4)); return g; }

// ground: its colour at a place. big: trees and large things, in groups that change from place to place. crowd: how thick they stand [least, more in the woods].
// odd: rocks among them and how often. low: bushes and small things with their chances. bloom: flowers. tuft: grasses and how often. wet: what floats, and what stands at the edge.
const DUNE = C(0xf2c877, 0xf7dc9a, 0xeaa765, 0xf0b98c), OASIS = C(0x7cc45a, 0xa8d45e);
const desert = {
  path: rgb(0xe0b070), bank: rgb(0xd8c07a), soil: rgb(0xc08850), bed: rgb(0x6fae94), deep: rgb(0x1f7a8a), rock: C(0xd98a55, 0xc97548, 0xe6a066), bands: 0.34, lip: rgb(0xe8a860), stone: rgb(0xdcb48a),
  ground(land, x, z, y) { const s = land.seed, a = noise(s + 11, x * 0.03, z * 0.03), b = noise(s + 12, x * 0.045, z * 0.045), r = Math.sin(x * 1.25 + z * 0.75 + noise(s + 10, x * 0.11, z * 0.11) * 6); const sand = mix(mix(mix(DUNE[0], DUNE[1], smooth(-0.2, 0.6, a)), b > 0 ? DUNE[2] : DUNE[3], smooth(0.1, 0.7, Math.abs(b)) * 0.75), y >= 5 ? DUNE[2] : DUNE[1], 0.25 + 0.16 * r), g = lush(land, x, z); return g ? mix(sand, a > 0 ? OASIS[0] : OASIS[1], g * 0.9) : sand; },
  sort: (land, x, z) => (lush(land, x, z) > 0.35 ? 'oasis' : 'dry'),
  dry: { crowd: [0.3, 0.75], big: [k('saguaro bloomcactus acacia sandrock'), k('saguaro ocotillo bloomcactus deadtree'), k('acacia agave ocotillo saguaro'), k('hoodoo redrock saguaro agave')], odd: [0.24, k('sandrock redrock hoodoo redrock ribs sandrock')], open: [0.85, k('redrock sandrock ribs agave hoodoo barrelcactus barrelcactus')], low: [[0.05, k('barrelcactus pricklypear aloe pricklypear')], [0.09, k('drybush tumbleweed')], [0.13, k('sandstones')], [0.15, k('barrelcactus')]], bloom: k('desertstar desertmallow desertstar'), tuft: [0.2, k('desertgrass')] },
  oasis: { crowd: [0.5, 0.9], big: [k('datepalm palm datepalm palm'), k('palm datepalm palm acacia')], odd: [0.08, k('sandrock redrock')], open: [0.9, k('sandrock datepalm')], low: [[0.14, k('fern flowerbush aloe bush')], [0.18, k('pebbles')]], bloom: k('desertmallow poppy desertstar'), tuft: [0.7, k('grass tallgrass desertgrass')] },
  wet: [k('lilyflower lily'), k('reeds cattail')], pebble: K.sandstones,
};
const ASH = C(0x72586e, 0x8a6670, 0x5c4a6a, 0xa8604e), MOSS = C(0x8fae4a, 0xc2a23e), GLOW = rgb(0xff8a3a);
const volcano = {
  path: rgb(0x8d7a80), bank: rgb(0xa89a62), soil: rgb(0x4a3a40), bed: rgb(0x4f9a94), deep: rgb(0x2a7a80), rock: C(0x5a4c58, 0x4a404e, 0x6e5660), bands: 0.2, lip: rgb(0x8a5a50), stone: rgb(0x8f8490), crust: rgb(0x3f3540),
  ground(land, x, z, y) { const s = land.seed, a = noise(s + 11, x * 0.04, z * 0.04), b = noise(s + 12, x * 0.05, z * 0.05), m = noise(s + 18, x * 0.045, z * 0.045); const ash = mix(mix(ASH[0], ASH[1], smooth(-0.2, 0.6, a)), b > 0 ? ASH[2] : ASH[3], smooth(0.1, 0.7, Math.abs(b)) * 0.8); return mix(ash, a > 0 ? MOSS[0] : MOSS[1], smooth(-0.16, 0.26, m - Math.max(0, y - 5) * 0.1) * 0.9); },
  sort: (land, x, z, y, near) => (near.some((q) => q.kind === LAVA) ? 'shore' : y >= 7 ? 'peak' : 'low'),
  low: { crowd: [0.5, 0.98], big: [k('flametree emberpine flametree ashtree'), k('emberpine ashtree flametree basalt'), k('flametree dragonpalm flametree emberpine'), k('dragonpalm emberpine basalt flametree')], odd: [0.2, k('basalt lavarock obsidianshard ashlog basalt lavarock')], open: [0.86, k('lavarock basalt obsidianshard smokevent sulphurbloom ashlog')], low: [[0.08, k('emberbush cinderbush emberbush firefern')], [0.13, k('firefern firefern cinders')], [0.17, k('cinders')], [0.19, k('smokevent')]], bloom: k('fireflower ashbell fireflower'), tuft: [0.5, k('redgrass')] },
  peak: { crowd: [0.28, 0.6], big: [k('ashtree basalt emberpine lavarock')], odd: [0.6, k('basalt obsidianshard lavarock basalt')], open: [0.76, k('basalt basalt obsidianshard smokevent lavarock')], low: [[0.06, k('cinderbush firefern')], [0.17, k('cinders')], [0.19, k('sulphurbloom')]], bloom: k('ashbell'), tuft: [0.14, k('redgrass')] },
  shore: { crowd: [0, 0], big: [k('basalt')], odd: [1, k('basalt')], open: [2, k('basalt')], low: [[0.05, k('lavarock')], [0.16, k('cinders')], [0.2, k('obsidianshard')]], bloom: k('fireflower'), tuft: [0.05, k('redgrass')] },
  wet: [k('lily'), k('reeds')], pebble: K.cinders,
};
const DUST = C(0xb8b4e2, 0xd2cef0, 0x8f8ed6, 0xe0aee0), POOL = rgb(0x8fb8d8), GLADE = rgb(0x62cdbe);
const moon = {
  path: rgb(0xb4b0cc), bank: rgb(0xb4b0cc), soil: rgb(0x7f7aa6), bed: POOL, deep: POOL, rock: C(0x9a95ba, 0x8a84ae, 0xaca6c8), bands: 0.16, lip: rgb(0xe8e6f6), stone: rgb(0xc8c4dc),
  ground(land, x, z, y) { const s = land.seed, a = noise(s + 11, x * 0.035, z * 0.035), b = noise(s + 12, x * 0.05, z * 0.05), g = fbm(s + 13, x * 0.045, z * 0.045, 2); return mix(mix(mix(mix(DUST[0], DUST[1], smooth(-0.2, 0.6, a)), b > 0 ? DUST[2] : DUST[3], smooth(0.1, 0.7, Math.abs(b)) * 0.8), GLADE, smooth(0.04, 0.4, g) * 0.8), DUST[1], smooth(6, 10, y) * 0.7); },
  sort: () => 'all',
  all: { crowd: [0.42, 0.98], big: [k('silvertree bluecrystal silvertree moonspire'), k('lanterntree silvertree puffball lanterntree'), k('pinkcrystal lanterntree bluecrystal silvertree'), k('puffball lanterntree silvertree moonspire')], odd: [0.22, k('moonrock moonboulder moonspire meteorite moonrock')], open: [0.84, k('moonrock moonboulder craterlet meteorite bluecrystal pinkcrystal moonspire craterlet')], low: [[0.08, k('silverbush melonvine glowcap silverbush')], [0.13, k('glowcap moonfern')], [0.18, k('moonstones')]], bloom: k('starflower moonbell starflower moonbell'), tuft: [0.3, k('moongrass moonfern moongrass')] },
  wet: [k('lily'), k('reeds')], pebble: K.moonstones,
};
const CAPS = C(0x9a5ac8, 0xc070d8, 0x5a6ad8, 0x3fae9a), SPIRE = C(0x4ac0a8, 0x8ad890, 0xffa878, 0xff8aa0), PLATE = C(0x7a8cb4, 0x93a6cc, 0x66769e, 0x8a9ab0), LINE = rgb(0x5af0e8);
const aliens = [
  { path: rgb(0xd8a0e0), bank: rgb(0x7ae0b0), soil: rgb(0x5a2f7a), bed: rgb(0x3f9a88), deep: rgb(0x1a5a78), rock: C(0x5f4a9a, 0x7356ac, 0x524088), bands: 0.3, lip: rgb(0xe08af0), stone: rgb(0xb8a0dc),
    ground(land, x, z) { const s = land.seed, a = noise(s + 11, x * 0.04, z * 0.04), b = noise(s + 12, x * 0.05, z * 0.05); return mix(mix(CAPS[0], CAPS[1], smooth(-0.3, 0.6, a)), b > 0 ? CAPS[2] : CAPS[3], smooth(0.1, 0.65, Math.abs(b)) * 0.85); }, sort: () => 'all',
    all: { crowd: [0.36, 1], big: [k('giantcap giantcap2 tendril giantcap'), k('bubbletree giantcap2 giantcap tendril'), k('tendril jellytree bubbletree giantcap2'), k('giantcap2 jellytree giantcap bubbletree')], odd: [0.12, k('sporepod alienrock floatrock sporepod')], open: [0.87, k('sporepod alienrock floatrock eyestalk tendril')], low: [[0.1, k('bubblebush eyestalk sporepod bubblebush')], [0.16, k('glowcap curlfern curlfern')], [0.19, k('alienstones')]], bloom: k('spiralbloom tubeflower spiralbloom'), tuft: [0.55, k('glowgrass')] }, wet: [k('glowpad'), k('tubereed')], pebble: K.alienstones },
  { path: rgb(0xffd0a0), bank: rgb(0xffb0c8), soil: rgb(0x2a7a80), bed: rgb(0xb06ab0), deep: rgb(0x6a2f88), rock: C(0xf08a78, 0xe07088, 0xf8a880), bands: 0.32, lip: rgb(0x6ae0b8), stone: rgb(0xffd8c0),
    ground(land, x, z) { const s = land.seed, a = noise(s + 11, x * 0.04, z * 0.04), b = noise(s + 12, x * 0.05, z * 0.05); return mix(mix(SPIRE[0], SPIRE[1], smooth(-0.3, 0.6, a)), b > 0 ? SPIRE[2] : SPIRE[3], smooth(0.18, 0.65, Math.abs(b)) * 0.8); }, sort: () => 'all',
    all: { crowd: [0.44, 0.98], big: [k('spiretall fantree coraltree spiretall'), k('coraltree fantree jellytree spiretall'), k('fantree spiretall floatrock coraltree'), k('jellytree coraltree fantree spiretall')], odd: [0.22, k('floatrock spiretall alienrock stonering')], open: [0.84, k('floatrock stonering alienrock spiretall pinkcrystal')], low: [[0.09, k('coralbush bubblebush coralbush')], [0.14, k('curlfern spikeball')], [0.18, k('alienstones')]], bloom: k('tubeflower spiralbloom tubeflower'), tuft: [0.45, k('glassgrass')] }, wet: [k('glowpad'), k('tubereed')], pebble: K.alienstones },
  { path: rgb(0xb8c8e4), bank: rgb(0x5a6a94), soil: rgb(0x3a4468), bed: rgb(0x3f7a50), deep: rgb(0x1f5a3a), rock: C(0x56648e, 0x4a5680, 0x64749e), bands: 0.12, lip: rgb(0x5af0e8), stone: rgb(0xaebcd8), square: true,
    ground(land, x, z) { const s = land.seed, a = noise(s + 11, x * 0.05, z * 0.05), g = smooth(0.12, 0.42, fbm(s + 13, x * 0.045, z * 0.045, 2)), u = Math.floor(x), v = Math.floor(z), line = u % 9 === 0 || v % 8 === 0 ? 0.3 : 0; return mix(mix(mix(PLATE[0], PLATE[1], smooth(-0.3, 0.5, a)), a > 0 ? PLATE[3] : PLATE[2], 0.4), g > 0.2 ? SPIRE[0] : LINE, g > 0.2 ? g * 0.85 : line); }, sort: () => 'all',
    all: { crowd: [0.42, 0.98], big: [k('pylon wiretree dome wiretree'), k('wiretree jellytree pylon wiretree'), k('wiretree coraltree wiretree tendril'), k('dome antenna wiretree pylon')], odd: [0.34, k('cubestack pipes antenna dome coil cubestack')], open: [0.84, k('cubestack pipes coil antenna dome lightpost lightpost')], low: [[0.05, k('coil bubblebush')], [0.1, k('coralbush bubblebush')], [0.15, k('scrap')], [0.17, k('lightpost')]], bloom: k('tubeflower spiralbloom'), tuft: [0.22, k('glassgrass glowgrass')] }, wet: [k('glowpad'), k('tubereed')], pebble: K.scrap },
];
// The city and the suburbs. `tone` is the colour of one whole tile of road, paving or lawn; plants grow only on the soft ground between.
const PARK = C(0x62c04a, 0x8ed24e, 0x46b060, 0xb2d65a), LAWN = C(0x7ed052, 0x6cc24a), ASPHALT = C(0x767b92, 0x8a90a4), FLAG = C(0xe6dfcf, 0xdcd4c2), TILES = C(0xf0cfa4, 0xe4b98c), GRAVEL = rgb(0xf0dca8), DRIVES = C(0xd2cbc0, 0xc8c0b4), EARTH = C(0x9a6644, 0x855538), BRICK = rgb(0xc8644a), TERRACE = C(0xd08c62, 0xcdbb9c);
const town = (city) => ({
  path: GRAVEL, bank: rgb(0xe0d49a), soil: rgb(0x9a6a42), bed: rgb(0x5f9a86), deep: rgb(0x1f6d86), rock: C(0xa8744c, 0x9a6844, 0xb58254), bands: 0.25, lip: rgb(0x4a9a48), stone: rgb(0xe6dfcf), square: true, kerb: rgb(0xf6f0e0), coping: rgb(0xf4ead4),
  ground(land, x, z) { const s = land.seed, a = noise(s + 11, x * 0.05, z * 0.05), b = noise(s + 12, x * 0.07, z * 0.07); return mix(mix(PARK[0], PARK[1], smooth(-0.2, 0.6, a)), b > 0 ? PARK[2] : PARK[3], smooth(0.12, 0.7, Math.abs(b)) * 0.8); },
  tone(land, t, x, z) { const odd = (x + z) & 1; switch (t.surf) { case ROAD: return ASPHALT[city ? 0 : 1]; case WALK: return t.shape ? FLAG[1] : FLAG[odd]; case PAVE: case FLOOR: return city ? TILES[odd] : FLAG[odd]; case ROOF: return TILES[odd]; case PATH: return GRAVEL; case DRIVE: return DRIVES[z & 1]; case YARD: return LAWN[(x + 1000) & 1]; case BED: return EARTH[x & 1]; } return null; },
  wall: (t) => (t.surf === ROOF ? BRICK : TERRACE[city ? 0 : 1]),
  sort: (land, x, z, y, near, t) => (t.surf === YARD ? 'yard' : t.surf === BED ? 'patch' : 'park'),
  park: { crowd: [0.34, 0.85], big: city ? [k('planetree oak poplar birch'), k('blossom planetree maple topiary'), k('goldtree birch planetree oak2'), k('appletree maple blossom topiary')] : [k('oak planetree birch willow'), k('maple oak2 goldtree birch'), k('peachtree appletree blossom oak'), k('poplar planetree maple peachtree')], odd: [0.08, k('boulder mossrock stump log')], open: [0.9, k('topiary rocks topiary log boulder')], low: [[0.07, k('hydrangea rosebush bush berrybush')], [0.11, k('fern roundbush flowerbush')], [0.13, k('pebbles')]], bloom: k('daisy tulip pansy marigold bluebell'), tuft: [0.5, k('grass grass clover')] },
  yard: { crowd: [0.1, 0.42], big: [k('peachtree blossom maple birch'), k('appletree peachtree goldtree topiary')], odd: [0.03, k('rocks')], open: [0.95, k('topiary rosebush')], low: [[0.08, k('hydrangea rosebush berrybush hydrangea')], [0.12, k('roundbush flowerbush')]], bloom: k('tulip pansy marigold sunflower pansy'), tuft: [0.16, k('clover grass')] },
  patch: { crowd: [0, 0], big: [k('peachtree')], odd: [1, k('rocks')], open: [2, k('rocks')], low: [[0.24, k('strawberrypatch')], [0.55, k('cabbage carrots')], [0.72, k('pumpkin')], [0.8, k('sunflower')]], bloom: k('marigold'), tuft: [0, k('grass')] },
  wet: [k('lily lilyflower'), k('reeds cattail')], pebble: K.pebbles,
});
const city = town(true), suburb = town(false);
// Indoors. Floors take their colours from the list in rooms.js; only the yards, gardens and planting beds grow anything.
const FLOORS = Object.values(FLOORING).map(([a, b, how]) => [rgb(a), rgb(b), how]), GLASSY = C(0x4a90c0, 0x5aa4d0, 0x3f80b0), LIT = rgb(0xffe6a0);
const tiled = (t, x, z) => { const f = FLOORS[t.surf - 10]; if (!f) return null; return f[f[2] === 'plank' ? z & 1 : f[2] === 'stripe' ? (x + z) & 1 : ((x >> 1) + (z >> 1)) & 1]; };
const indoors = (base, own) => ({ ...base, square: true, kerb: rgb(0xe8ecf4), sort: (land, x, z, y, near, t) => (t.surf === 1 ? 'yard' : t.surf === 2 ? 'patch' : 'park'), patch: city.patch, wet: [k('lily lilyflower'), k('reeds cattail')], ...own });
const PLOT = C(0x5fc87a, 0x54b870), DECK = C(0x9aa6c6, 0x8f9bbc);
const moonbase = indoors(moon, {
  stone: rgb(0xc8d2ea), coping: rgb(0xffffff), frame: rgb(0xd4dcf0), band: rgb(0x5ac8d8), bed: rgb(0x5aa8a8), deep: rgb(0x2a6a98), soil: rgb(0x9a94b8), bank: rgb(0xb8e0c0), pebble: K.moonstones,
  tone: (land, t, x, z) => (t.surf === 1 ? PLOT[(x + 1000) & 1] : t.surf === 2 ? EARTH[x & 1] : tiled(t, x, z)), wall: (t) => (t.surf === 0 ? moon.rock[0] : DECK[0]),
  park: { crowd: [0.1, 0.3], big: [k('moonrock craterlet moonspire moonboulder')], odd: [0.2, k('moonrock meteorite craterlet')], open: [0.93, k('bluecrystal pinkcrystal moonrock craterlet')], low: [[0.05, k('silverbush glowcap')], [0.1, k('moonstones')]], bloom: k('starflower moonbell'), tuft: [0.12, k('moongrass moonfern')] },
  yard: { crowd: [0.3, 0.7], big: [k('lanterntree blossom silvertree planetree'), k('peachtree lanterntree blossom birch')], odd: [0.04, k('moonrock')], open: [0.9, k('topiary puffball')], low: [[0.1, k('hydrangea glowcap rosebush')], [0.15, k('moonfern flowerbush')]], bloom: k('starflower tulip moonbell pansy'), tuft: [0.4, k('grass moonfern clover')] },
});
const skyscraper = indoors(city, {
  stone: rgb(0xf0dcb8), coping: rgb(0xfff6e2), frame: rgb(0xb07a4a), band: rgb(0x4aa89a), wall: () => rgb(0xd8b890), bed: rgb(0x5ac0d0), deep: rgb(0x2a90c0), bank: rgb(0xe6dfcf),
  tone: (land, t, x, z) => (t.surf === 1 ? LAWN[(x + 1000) & 1] : t.surf === 2 ? EARTH[x & 1] : tiled(t, x, z)),
  park: { ...city.park, crowd: [0.16, 0.45], big: [k('peachtree blossom topiary planetree'), k('blossom topiary peachtree maple')], odd: [0.05, k('rocks topiary')] },
  // the outside, one storey after another: bands of glass, with a light on here and there
  face: (n, x, z, seed) => (n % 3 === 2 ? rgb(0xf4e4c8) : hash(seed, x, z, 60 + n) < 0.16 ? LIT : GLASSY[(x + z + n) % 3]),
});
const CLIFF = C(0xf0cf90, 0xd8a868, 0xb87f5c, 0x8f5f62, 0x6a4a6a);
const saturn = indoors(moon, { stone: rgb(0xe8cc98), coping: rgb(0xffe2a0), frame: rgb(0xb07a4a), band: rgb(0xd8a868), wall: () => rgb(0xb88a70), tone: (land, t, x, z) => tiled(t, x, z), face: (n, x, z, seed) => mix(CLIFF[Math.min(4, Math.floor(n / 2.6 + hash(seed, x, z, 61) * 0.9))], CLIFF[2], hash(seed, x, z, 70 + n) * 0.3) });
export const lookOf = (land) => ({ saturn, city, suburb, moonbase, skyscraper, desert, volcano, moon, alien: aliens[sortOf(land.theme, land.seed)] })[land.theme] || null;

// Plants and rocks on one tile of the newer worlds.
export function scatter(L, land, o) {
  const { h, put, x, z, gx, gz, t, near, big, flat, px, pz, size, tint, wood, sort } = o, seed = land.seed, S = L[L.sort(land, gx + 0.5, gz + 0.5, t.h, near, t)], any = (a, n) => a[Math.floor(h(n) * a.length)], r = h(1);
  if (big && r < clamp(S.crowd[0] + wood * 1.05, S.crowd[0] * 0.3, S.crowd[1])) {
    if (h(9) < S.odd[0]) put(any(S.odd[1], 10), px, pz, t.h, size, tint); else { const m = S.big[clamp(Math.floor((sort + 0.7) / (1.4 / S.big.length) + (h(7) - 0.5) * 0.9), 0, S.big.length - 1)], q = h(8); put(q < 0.42 ? m[0] : q < 0.68 ? m[1] : q < 0.88 ? m[2] : m[3], px, pz, t.h, size, tint); } return;
  }
  if (big && r > S.open[0]) { put(any(S.open[1], 10), px, pz, t.h, size, tint); return; }
  const s = h(11), sx = x + 0.2 + h(12) * 0.6, sz = z + 0.2 + h(13) * 0.6; let was = 0; for (const [upto, list] of S.low) { if (s >= was && s < upto + (was ? 0 : Math.max(0, wood) * 0.08)) { const n = any(list, 14); if (flat || !SOLID.has(n)) put(n, sx, sz, t.h, 0.75 + h(15) * 0.5, tint); break; } was = upto; }
  if (o.bloom > 0.05 && h(16) < smooth(0.02, 0.6, o.bloom) * 0.9) { const f = S.bloom[clamp(Math.floor((noise(seed + 16, gx * 0.045, gz * 0.045) + 0.6) / 1.2 * S.bloom.length + (h(17) - 0.5)), 0, S.bloom.length - 1)]; put(f, x + 0.15 + h(18) * 0.7, z + 0.15 + h(19) * 0.7, t.h, 0.8 + h(20) * 0.45); if (h(21) < 0.5) put(f, x + 0.15 + h(22) * 0.7, z + 0.15 + h(23) * 0.7, t.h, 0.75 + h(24) * 0.4); }
  if (h(25) < S.tuft[0]) put(any(S.tuft[1], 30), x + 0.12 + h(33) * 0.76, z + 0.12 + h(36) * 0.76, t.h, 0.75 + h(39) * 0.6, 0.88 + h(42) * 0.24);
}
import { KINDS } from './kinds.js';
const SOLID = new Set(KINDS.map((q, i) => (q.r ? i : -1)).filter((i) => i >= 0));
