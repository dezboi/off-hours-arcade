// Screens, the main loop, turning the view, saving, and keeping it smooth.
import { View } from './view.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import * as save from './save.js';
import { Game, FRIENDS, blank, blankPlace, placeOf } from './game.js';
import { THEMES, themeOf, seedOf, nextPlace, placeId, mark } from './themes.js';
import { Stage } from './stage.js';
import { doorAt } from './spots.js';
import { UI } from './ui.js';
import { Maker } from './maker.js';
import { HERO } from './selves.js';
import { House } from './house.js';
import { HomeStage } from './homestage.js';
import { play as sfx, unlock, hush, unhush, setSound, sound } from './audio.js';
import { TREASURE, WEAPON, POWER, NAMES, HOMEWARE, CLOTHES, MOVES, STALLS } from './items.js';
import { BOOK, LADDER } from './spots.js';
import { isIndoor, floorOf, floorZ, levelsOf, LEVELS, inStore } from './rooms.js';

const $ = (id) => document.getElementById(id), show = (id, on) => $(id).classList.toggle('hidden', !on), QUARTER = Math.PI / 2, args = new URLSearchParams(location.search);
let view; try { view = new View($('game')); } catch (e) { console.error(e); show('nogl', true); throw e; }
const world = new World(view, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })), p = new Player();
const g = { p, seed: 0, theme: 'plain', door: false, back: null, kept: null, turn: 0, yaw: Math.PI / 4, zoom: 1, seconds: 0, state: 'title' };
const FAR = 0.65, NEAR = 2; try { const z = +localStorage.getItem('isometry.zoom'); if (z >= FAR && z <= NEAR) g.zoom = view.zoom = z; } catch {} // how far out and in the view can zoom
world.fail = (e) => { console.error(e.message || e); show('loading', false); show('nogl', true); };

const turn = (d) => { if (g.state !== 'play') return; g.turn += d; };
const controls = new Controls({ zone: $('zone'), base: $('stick'), knob: $('knob'), left: $('tl'), right: $('tr'), hit: $('hit'), dig: $('dig'), jump: $('jump'), use: $('use'), others: $('others') }, turn, () => { if (g.state === 'play') menu(); else if (g.state === 'pack') shut(); else if (g.state === 'ask') $('no').click(); else if (g.state === 'floors') $('nofloor').click(); else if (g.state === 'won') $('onward').click(); else if (g.state === 'maker') $('unmade').click(); else if (g.state === 'guide') $('noguide').click(); else if (g.state === 'menu' && $('ask').classList.contains('hidden')) resume(); }, (k) => { if (k === 'tab' || k === 'i' || k === 'b') { if (g.state === 'play') openPack(); else if (g.state === 'pack') shut(); } else if (k === 'r' && g.state === 'play') game.drink(); else if (k === 'h' && g.state === 'play') game.remote(); }, (k) => { g.zoom = Math.max(FAR, Math.min(NEAR, g.zoom * k)); });

let toastT = 0; const toast = (t) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); };
// a yes or no question on the page itself
const ask = (head, text, yes) => new Promise((ok) => { $('askhead').textContent = head; $('asktext').textContent = text; $('yes').textContent = yes; show('ask', true); $('no').focus({ preventScroll: true }); const end = (v) => { show('ask', false); $('yes').onclick = $('no').onclick = null; ok(v); }; $('yes').onclick = () => end(true); $('no').onclick = () => end(false); });

const keep = () => { if (!g.live) return false; g.dirty = 0; try { localStorage.setItem('isometry.zoom', g.zoom.toFixed(3)); } catch {} return save.store(save.pack(g)); };
const here = () => themeOf(g.theme, g.seed), there = () => themeOf(g.back.world, g.back.seed); // the world the player is in, and the other one that is kept
const newSeed = () => { try { return crypto.getRandomValues(new Int32Array(1))[0] & 0x7fffffff; } catch { return Math.floor(Math.random() * 2 ** 31); } };

// ---- what happens in the game, seen and heard
const POP = { kaiwan: 0xffd86a, sludge: 0xb0d84a, conehead: 0xff8a3a, snapbin: 0x4ab08a, bulbug: 0xfff08a, hydrant: 0xff5a4a, soapling: 0xd8f4ff, gnome: 0xff5a4a, mower: 0xff6a4a, paperbat: 0xf8f4e8, hosesnake: 0x5ad06a, slime: 0x5fe0a0, bramble: 0x7a9a4a, beetle: 0x6a7af0, wasp: 0xffc928, frostslime: 0x9fe0ff, rockling: 0xa9a3b2, icebat: 0x7f96f5, yeti: 0xffffff,
  labjelly: 0xd07aff, sproutling: 0x7ade5a, loaderbot: 0xffc83a, zapfly: 0x8af4ff, vacuumbot: 0xff8a6a, guardbot: 0x7a94ff, inkblot: 0x5a6af0, stapler: 0xff6a6a, trolley: 0x7ad8e8, paperplane: 0xffffff, brewer: 0xa8683a,
  scorpion: 0xf0a040, cactling: 0x7ad06a, vulture: 0x7a5468, sandspitter: 0xeab868, magmaslime: 0xffa03a, cinderback: 0xff8a3a, emberling: 0xffd84a, lavagolem: 0xff7a2a, dustling: 0xe0e0ff, mooncrab: 0x9ac0f0, craterworm: 0xffa8d8, starmite: 0xfff2a0, blob: 0xb0ff6a, snapper: 0xff5aa8, drone: 0xc8d4ec, stalker: 0x8a9aff,
  greatboar: 0x9a6640, frostgiant: 0x9fdcff, sandworm: 0xe0a868, firedrake: 0xff6a2a, crystalgolem: 0x9ab8ff };
// what is said when a tougher monster has seen the explorer
const BEWARE = { guardbot: 'A security robot! Step off the red line before it fires.', greatboar: 'A great boar! Step off the red line before it charges.', frostgiant: 'A frost giant! Keep moving when it throws.', sandworm: 'A sandworm! Move away when the ground shakes.', firedrake: 'A fire drake! Step off the red line before it breathes.', crystalgolem: 'A crystal golem! Jump over the crystals.' };
const SHOT = { ray: 0x8af4ff, bolt: 0xffe08a, waterjet: 0x9ae4ff, ringshot: 0xffe0a0, dustball: 0xc8bcd8, coffeeball: 0xa8683a, waterball: 0x9ae4ff, snowball: 0xffffff, sandball: 0xf4cc88, lavaball: 0xff8a2a, plasmaball: 0x8afff0, iceboulder: 0xc8f0ff, crystalshard: 0xb8c8ff, seedshot: 0xf0c860, flamepuff: 0xff9a2a, comet: 0xc8f4ff, hollyshot: 0xff5a5a, thornarrow: 0xa8f08a, rubyball: 0xff5a7a, emberbomb: 0xffa03a, moonbubble: 0xd8f6ff, voidorb: 0xd89aff };
const rubbleHue = (t) => ({ icecrystal: 0xb8ecff, bluecrystal: 0x7ab8ff, pinkcrystal: 0xff9ad8, obsidianshard: 0x8a6ad0, meteorite: 0xa07ad8 }[t.rock] || { pebbles: 0xb4b0a8, scree: 0xa8b0c0, sandstones: 0xe0a060, cinders: 0x6a5a64, moonstones: 0xc4c0e0, alienstones: 0xb48ae0 }[t.left]); // the chips that fly off a rock
const on = {
  come: (b) => stage.come(b), away: (b) => stage.away(b), spot: (o) => stage.spot(o), unspot: (o) => stage.unspot(o),
  step: (q) => dust('step', q), wade: (q) => { dust('wade', q); sfx('wade'); }, splash: (q) => { dust('splash', q); sfx('splash'); }, land: (q) => { dust('land', q); sfx('land'); },
  swing: () => sfx('swing'), hit: ({ b }) => { sfx('hit'); view.burst(b.x, b.y + 0.4 + b.up, b.z, POP[b.name], 5, 2, 0.07, 1.8); view.shake = 0.1; }, slain: (b) => { sfx('slain'); view.burst(b.x, b.y + 0.3 + b.up, b.z, POP[b.name], 14, 2.6, 0.12, 2.4); },
  strike: (a) => { sfx('strike'); view.burst(a.x + 0.5, a.y, a.z + 0.5, 0x9a6a42, 7, 1.5, 0.08, 2.4); }, dug: (a) => { sfx('dug'); view.burst(a.x, a.y, a.z, 0x8a5a36, 10, 1.8, 0.1, 2.6); }, nodig: (why) => { sfx('nodig'); toast(why === 2 ? 'Already dug here' : why === 3 ? 'Something is in the way' : isIndoor(g.theme) ? 'You can only dig in soil or moon dust here' : 'The ground is too firm to dig here'); }, found: () => { sfx('found'); toast('Buried treasure!'); },
  got: (id) => { sfx(POWER[id] && id !== 'heart' ? 'power' : TREASURE[id] || WEAPON[id] ? 'prize' : 'got'); if (id !== 'heart') ui.got(id); if (POWER[id]?.does) toast(NAMES[id].name + ': ' + POWER[id].does.toLowerCase()); if (WEAPON[id]) toast(NAMES[id].name + ' found. Open your pack to use it.'); }, full: () => toast('Your pack is full'), heal: () => { sfx('heal'); view.burst(p.x, p.y + 0.6, p.z, 0xff7a94, 5, 0.8, 0.06, 2.4); }, drink: () => { sfx('drink'); view.burst(p.x, p.y + 0.7, p.z, 0xe8c8ff, 9, 1, 0.07, 2.6); ui.hud(); }, faded: () => {},
  ouch: () => { sfx('ouch'); view.shake = 0.35; $('hud').classList.remove('hurt'); void $('hud').offsetWidth; $('hud').classList.add('hurt'); }, open: () => sfx('open'), lit: (o) => { sfx('lit'); view.burst(o.x, o.y + 0.3, o.z, 0xffb03c, 14, 1.6, 0.09, 3.2); }, safe: () => { if (performance.now() > (g.told || 0)) toast('Safe spot: you’ll wake here if you fall'); keep(); }, bag: () => { sfx('prize'); toast('You got your things back'); }, made: (id) => { if (id === 'litcandle') { voyage(); return; } sfx('made'); keep(); },
  secret: (o) => { sfx('secret'); view.shake = 0.25; toast('The shelf sinks into the floor. There is a ladder behind it!'); keep(); }, bought: (id) => { sfx('bought'); if (id === 'candle') { shut(); toast('A new recipe has appeared under Make'); } if (id === 'charm') toast('You have one more heart, for good'); if (HOMEWARE[id]) toast(NAMES[id].name + ': sent to your home'); keep(); },
  vended: (id) => { sfx('vended'); ui.got(id); keep(); }, dressed: () => { view.me.dress(g.life.look, g.life.self); sfx('stow'); keep(); }, settle: () => sfx('sit'), rested: () => toast('Rested, with full hearts'), set: () => { sfx('setdown'); home.goods.match(g.life.home.set); keep(); }, noremote: () => { sfx('nodig'); toast('The remote does nothing while Kaiwan is awake'); },
  sold: (o) => { if (!MOVES[o.id] && o.id !== 'scrap' && o.id !== 'page') { sfx('vended'); ui.got(o.id, o.n); } else sfx('bought'); keep(); }, learnt: (id) => { sfx('learnt'); toast(`You learned ${MOVES[id].name}. ${MOVES[id].how}${g.life.move === id ? '' : ' Pick it in your pack.'}`); keep(); },
  returned: (id) => { sfx('vended'); toast(`${NAMES[id].name} returned: ${CLOTHES[id].cost} coins back`); keep(); },
  scrap: ({ id, n, most }) => { sfx(n < most ? 'scrap' : 'learnt'); toast(n < most ? `A scrap of a plan: ${n} of ${most}` : `The plan is whole! ${NAMES[id].name}: make it at the workbench at home`); keep(); }, brewlearnt: (id) => { sfx('learnt'); toast(`You learned the ${NAMES[id].name}. Mix it at the alchemy table at home.`); keep(); },
  search: (u) => { sfx({ letterbox: 'flap', claypot: 'smash' }[u.name] || 'search'); view.burst(u.x, u.y0 + (u.name === 'sandpit' ? 0.2 : 0.7), u.z, { crates: 0xd8a868, sandpit: 0xf4d890, letterbox: 0xffffff, claypot: 0xd88a58, hollowlog: 0x9a7048, ribs: 0xf4e6c8, meteorite: 0x8a7a9a, crashedprobe: 0xc8d4ec }[u.name] || 0xc8d0b8, 9, 1.5, 0.08, 2.4); keep(); }, lurk: (b) => { sfx('rise'); view.shake = 0.2; view.burst(b.x, b.y + 0.3, b.z, POP[b.name], 12, 2, 0.1, 2.4); toast('Something was hiding in there!'); },
  wished: (u) => { if (!u) { sfx('nodig'); toast('You already have a lucky wish'); return; } sfx('wish'); view.burst(u.x, u.y0 + 0.7, u.z, 0xffe45a, 14, 1.8, 0.08, 3.4); view.burst(u.x, u.y0 + 0.5, u.z, 0xbdf0ff, 12, 1.6, 0.09, 3); toast('A lucky wish: better finds for a while'); keep(); }, nocoin: () => { sfx('nodig'); toast('You need an old coin for that'); },
  prize: ({ id, n }) => { sfx('win'); ui.got(id, n); keep(); }, lost: () => { sfx('lose'); keep(); },
  kick: () => sfx('kick'), spin: () => sfx('spin'), palm: (b) => { sfx('palm'); view.burst(b.x, b.y + 0.5 + b.up, b.z, 0xffffff, 8, 3.4, 0.08, 1); }, keen: (b) => { sfx('keen'); view.burst(b.x, b.y + 0.7 + b.up, b.z, 0xffe45a, 10, 2.8, 0.08, 2); }, loose: (q) => { sfx({ waterjet: 'jet', seedshot: 'scatter', flamepuff: 'puff', comet: 'comet', hollyshot: 'sling', thornarrow: 'twang', rubyball: 'plunger', emberbomb: 'lob', moonbubble: 'blub', voidorb: 'orb' }[q?.look] || 'loose'); if (q?.mine.charged) { sfx('bigshot'); view.shake = 0.2; } }, soak: (q) => { if (q.look === 'emberbomb') { sfx('boom'); view.shake = 0.25; view.burst(q.x, q.y + 0.2, q.z, 0xffe45a, 14, 3.6, 0.12, 3); view.burst(q.x, q.y + 0.2, q.z, 0xff6a1c, 18, 2.8, 0.15, 2.6); return; } if (q.look === 'comet') { sfx('iceburst'); view.shake = 0.35; view.burst(q.x, q.y, q.z, 0xffffff, 16, 4.6, 0.13, 2.6); view.burst(q.x, q.y, q.z, 0x7ac8f8, 24, 3.6, 0.16, 3); return; } sfx('soak'); view.burst(q.x, q.y, q.z, 0x9ae4ff, 16, 3.2, 0.1, 2.4); },
  // the moon-base
  ray: (q) => { sfx(q.charged ? 'bigray' : 'ray'); stage.beams.fire(q); view.burst(...q.b, 0x8af4ff, q.charged ? 12 : 6, 1.8, 0.07, 1.6); if (q.charged) view.shake = 0.2; }, charging: () => sfx('charging'), charged: () => sfx('charged'), gaze: () => { sfx('gaze'); keep(); },
  scanned: (u) => { sfx('scan'); view.burst(u.x, u.y0 + 1.1, u.z, 0x5af0a8, 10, 1.4, 0.07, 2.4); toast('Treasure scan: the pointer shows the nearest treasure'); }, noscan: () => { sfx('nodig'); toast('The scan finds no treasure close by'); },
  alert: (b) => { sfx('alert'); view.burst(b.x, b.y + 1.6, b.z, 0xff4a4a, 8, 1.6, 0.09, 1.6); toast(BEWARE[b.name]); }, lock: () => sfx('lock'), zap: (q) => { sfx('zap'); stage.beams.fire(q); view.shake = 0.15; view.burst(...q.b, 0xff6a5a, 8, 2, 0.08, 1.6); },
  // gems, upgrades and the two potions of the moon
  fitted: ({ weapon, id }) => { sfx('fitted'); toast(`${NAMES[id].name}: in your ${NAMES[weapon].name.toLowerCase()}`); keep(); }, unfitted: () => { sfx('stow'); keep(); }, triple: (b) => { sfx('keen'); view.burst(b.x, b.y + 0.8 + b.up, b.z, 0xffb02a, 12, 3.2, 0.1, 2.4); },
  sparks: (b) => view.burst(b.x, b.y + 0.6 + b.up, b.z, 0xfff6a0, 12, 4.4, 0.07, 1.6), bounced: ({ b, o }) => { for (let i = 1; i <= 4; i++) view.burst(b.x + ((o.x - b.x) * i) / 4, b.y + 0.7 + b.up + ((o.y - b.y) * i) / 4, b.z + ((o.z - b.z) * i) / 4, 0x8af0a8, 2, 0.5, 0.08, 0.6); }, drawn: (b) => view.burst(b.x, b.y + 0.6 + b.up, b.z, 0x9a5aff, 8, 0.6, 0.12, 0.8),
  frozen: (r) => { sfx('iceburst'); view.shake = 0.15; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; view.burst(p.x + Math.sin(a) * r * 0.5, p.y + 0.4, p.z + Math.cos(a) * r * 0.5, i % 2 ? 0xffffff : 0x9adcff, 3, 1.4, 0.11, 2); } },
  // what the newer shooting weapons do
  sprang: (q) => { sfx('boing'); view.burst(q.x, q.y, q.z, 0xffd0d8, 7, 2.2, 0.07, 1.2); }, pooled: (o) => { sfx(o.look === 'fire' ? 'singe' : 'whirlpool'); if (o.look === 'void') view.burst(o.x, o.y + 0.5, o.z, 0xd89aff, 16, 2.4, 0.1, 1); }, bubbled: () => sfx('blub'), popped: (b) => { sfx('pop'); view.burst(b.x, b.y + 1, b.z, 0xd8f6ff, 14, 2.6, 0.08, 1.4); }, pearled: () => { sfx('wish'); view.burst(p.x, p.y + 0.8, p.z, 0xffb04a, 16, 2.4, 0.1, 2.8); view.burst(p.x, p.y + 0.8, p.z, 0xa8ecff, 16, 2, 0.1, 3.2); toast('The pearl pendant saved you! It needs five minutes to glow again.'); keep(); },
  // the suburbs
  empty: () => toast('Nothing in this one'), tipped: (u) => { sfx('tip'); view.burst(u.x, u.y0 + 0.65, u.z, 0xbdf0ff, 9, 1.4, 0.07, 2.6); keep(); }, cooked: (id) => { sfx('sizzle'); ui.got(id); const u = ui.stall; if (u) view.burst(u.x, u.y0 + 0.8, u.z, 0xf0f0f4, 12, 0.7, 0.13, 3); keep(); },
  creak: () => sfx('creak'), whirl: () => sfx('whirl'), rung: () => sfx('step'), whee: () => sfx('whee'), splish: (a) => { sfx('splish'); view.burst(a.u.x, a.u.y0 + 0.3, a.u.z, 0xc8f4ff, 9, 1.7, 0.08, 2.6); },
  plunge: () => sfx('kick'), thump: (q) => { sfx('pound'); view.shake = 0.4; view.burst(q.x, q.y + 0.1, q.z, here().dust || 0xf0e4c8, 24, 5, 0.13, 1.8); },
  dog: (b) => { sfx('bark'); view.burst(b.x, b.y + 0.3, b.z, 0xffffff, 6, 1.2, 0.07, 1.6); toast('A friendly dog! It will sniff things out for you.'); }, onedog: () => { sfx('nodig'); toast('You already have a dog with you'); }, sniff: () => sfx('sniff'), dogglad: () => sfx('bark'), dogoff: () => { sfx('bark'); toast('The dog ran off to play'); },
  dogfind: ({ b, o, first }) => { sfx('dogfind'); view.burst(o.x, o.y + 0.35, o.z, 0xffe45a, first ? 16 : 8, 2, 0.09, 3.2); if (first) { setTimeout(() => sfx(b.pet?.guide ? 'friend' : 'bark'), 750); toast(b.pet?.guide ? `The ${FRIENDS[b.name]} found something! Dig where it jumps.` : 'Your dog found something!'); } }, clink: (q) => { sfx('clink'); view.burst(q.x, q.y, q.z, SHOT[q.look], 4, 1.2, 0.05, 1.4); },
  // the wild worlds
  crack: (t) => { sfx('crack'); view.shake = 0.08; view.burst(t.x + (p.x - t.x) * 0.5, t.y + 0.45, t.z + (p.z - t.z) * 0.5, 0xfff0c0, 4, 2.4, 0.05, 1.6); view.burst(t.x, t.y + 0.5, t.z, rubbleHue(t), 6, 1.8, 0.09, 2.2); }, broken: (t) => { sfx('broken'); view.shake = 0.2; view.burst(t.x, t.y + 0.3, t.z, rubbleHue(t), 22, 2.8, 0.13, 2.8); keep(); },
  norod: ({ rod, tackle }) => { sfx('nodig'); toast(`To fish you need ${rod ? 'fishing tackle' : tackle ? 'a fishing rod' : 'a fishing rod and tackle'}. Make ${rod || tackle ? 'it' : 'them'} at the workbench at home.`); },
  cast: (q) => { sfx('cast'); setTimeout(() => { if (game.act?.at === q) { sfx('plop'); view.burst(q.x, q.y + 0.1, q.z, q.hot ? 0xff9a2a : 0xc8f4ff, 5, 0.8, 0.05, 1.8); } }, 420); }, bite: (q) => { sfx('bite'); view.burst(q.x, q.y + 0.1, q.z, q.hot ? 0xffc83a : 0xe6fbff, 10, 1.3, 0.07, 2.8); }, slipped: () => sfx('slipped'), reeled: () => sfx('reeled'), caught: ({ id, n, at }) => { sfx('caught'); view.burst(at.x, at.y + 0.1, at.z, at.hot ? 0xff9a2a : 0xc8f4ff, 12, 1.5, 0.08, 3.2); if (id !== 'scrap' && id !== 'page') ui.got(id, n); keep(); },
  shared: ({ b, id }) => { sfx('eat'); view.burst(b.x, b.y + 0.4, b.z, 0xff9ac0, 6, 0.9, 0.07, 2.4); toast(`The ${FRIENDS[b.name]} likes the ${NAMES[id].name.toLowerCase()}`); }, friend: (b) => { sfx('friend'); view.burst(b.x, b.y + 0.4, b.z, 0xffe45a, 6, 1.1, 0.07, 2.2); toast(`The ${FRIENDS[b.name]} knows where something is buried. Follow it!`); }, nohunch: (b) => { sfx('nodig'); toast(`The ${FRIENDS[b.name]} isn’t hungry. Nothing is buried close by.`); }, friendglad: () => sfx('friend'), friendoff: (b) => toast(`The ${FRIENDS[b.name]} went back to its own day`),
  stacked: (u) => { sfx('stacked'); view.burst(u.x, u.y0 + 0.9, u.z, 0xffe45a, 14, 1.6, 0.08, 2.8); toast('A stone for luck: better finds for a while'); keep(); }, nostone: () => { sfx('nodig'); toast('You need a flint to add'); }, read: (u) => { sfx('scrap'); view.burst(u.x, u.y0 + 0.9, u.z, 0xffe9a8, 10, 1.2, 0.07, 2.6); keep(); },
  heated: (u) => { sfx('heated'); view.burst(u.x, u.y0 + 0.9, u.z, 0xff9a2a, 18, 2.2, 0.08, 3.4); toast('Your weapon glows. It burns monsters for a few minutes.'); keep(); }, noheat: () => { sfx('nodig'); toast('Only a weapon that you swing can be heated. Pick one in your pack.'); },
  storm: (q) => { sfx(q.charged ? 'bigstorm' : 'storm'); stage.beams.storm(q); for (const a of q.pts.slice(1)) view.burst(...a, 0xc8b8ff, q.charged ? 10 : 6, 2, 0.07, 1.6); if (q.charged) view.shake = 0.2; },
  snort: (b) => { sfx('snort'); view.burst(b.x, b.y + 0.1, b.z, here().dust || 0xe4dcb0, 8, 1.8, 0.1, 1.4); }, bonk: (b) => { sfx('bonk'); view.shake = 0.35; view.burst(b.x + Math.sin(b.dir) * 0.7, b.y + 0.8, b.z + Math.cos(b.dir) * 0.7, 0xffe45a, 14, 2.4, 0.09, 2.4); }, ripple: (b) => { if (b.erupt > 0) { view.shake = Math.max(view.shake || 0, 0.12); if (!b.rung) { b.rung = true; sfx('ripple'); } } else b.rung = false; view.burst(b.x + (Math.random() - 0.5) * 0.7, b.y + 0.05, b.z + (Math.random() - 0.5) * 0.7, 0xf4cc88, b.erupt > 0 ? 4 : 3, b.erupt > 0 ? 1.8 : 0.8, 0.12, b.erupt > 0 ? 2.8 : 1.4); },
  erupt: (b) => { sfx('erupt'); view.shake = 0.45; view.burst(b.x, b.y + 0.1, b.z, 0xf4cc88, 26, 3.6, 0.15, 3.6); }, dive: (b) => { sfx('dive'); view.burst(b.x, b.y + 0.1, b.z, 0xf4cc88, 14, 2, 0.13, 2.2); }, gulp: () => sfx('gulp'), flames: () => sfx('flames'), flame: (q) => { view.burst(q.x, q.y, q.z, q.r < 1.8 ? 0xffe45a : q.r < 3 ? 0xff9a2a : 0xff5a1c, 2, 0.7, 0.13 + q.r * 0.02, 1.2); },
  rouse: (b) => { sfx('rouse'); view.shake = 0.5; view.burst(b.x, b.y + 1.6, b.z, 0x8a84b4, 26, 4, 0.12, 3); }, roar: (b) => { sfx('roar'); view.shake = 0.5; view.burst(b.x, b.y + 2, b.z, 0xd8a8ff, 24, 4.4, 0.12, 2.4); }, slam: (b) => { sfx('slam'); view.shake = 0.55; view.burst(b.x, b.y + 0.1, b.z, 0xffe0a0, 22, 4.6, 0.14, 2); }, volley: () => sfx('volley'), call: () => sfx('call'), shard: (m) => { sfx('shard'); view.shake = Math.max(view.shake || 0, 0.15); view.burst(m.x, m.y + 0.1, m.z, 0xffc87a, 9, 2.6, 0.1, 2.2); },
  won: (b) => { sfx('won'); view.shake = 1; for (const [c, n] of [[0xffd86a, 30], [0xd8a8ff, 30], [0xffffff, 24]]) view.burst(b.x, b.y + 1.6, b.z, c, n, 5.5, 0.15, 4); keep(); setTimeout(ending, 3600); },
  singe: (q) => { sfx('singe'); view.burst(q.x, q.y + 0.2, q.z, 0xff9a2a, 9, 1.4, 0.08, 2.6); }, shield: (q) => { sfx('shield'); view.burst(q.x, q.y + 0.6, q.z, 0x7afff0, 14, 2.4, 0.07, 1.4); },
  rise: (b) => { sfx('rise'); view.burst(b.x, b.y, b.z, POP[b.name], 8, 1.6, 0.08, 2); }, burst: (b) => { sfx('burst'); view.burst(b.x, b.y + 0.4, b.z, b.name === 'bramble' ? 0xffc0d8 : POP[b.name], 12, 4.4, 0.07, 1); }, charge: () => sfx('charge'), dart: () => sfx('dart'), startle: () => {},
  bounce: (o) => { sfx('bounce'); view.burst(o.x, o.y + 0.3, o.z, 0xffb07a, 8, 2, 0.09, 2); const m = stage.spots.get(o.id); if (m) m.userData.hit = 1; }, jump: (o) => { sfx('jump'); view.burst(o.x, o.y + 0.4, o.z, 0x9ffcff, 16, 1.6, 0.08, 4); }, jumped: (o) => { sfx('jumped'); view.burst(o.x, o.y + 0.4, o.z, 0x9ffcff, 16, 1.8, 0.08, 3.4); }, portal: (o) => reach(o), slide: () => sfx('slide'), stairs: (o) => climb(o), lift: (o) => ride(o),
  rope: () => sfx('rope'), pcad: () => { sfx('pcad'); setTimeout(() => sfx('piton'), 300); }, toodeep: () => toast('Too far to drop. A rope would get you down.'),
  chop: (t) => { sfx('chop'); view.shake = 0.06; view.burst(t.x, t.y + 0.5, t.z, 0xe8c08a, 6, 1.7, 0.07, 2); view.burst(t.x, t.y + 1.7 * t.size, t.z, 0x7ac05a, 3, 1.2, 0.08, 0.4); }, felled: (t) => { sfx('felled'); stage.gear.fell(t, p.face); },
  hop: () => sfx('hop'), pick: (f) => { sfx('pick'); view.burst(f.x, f.y + (f.tall ? 1.5 : 0.6), f.z, 0x6cc644, 8, 1.4, 0.07, 1.4); }, eat: () => sfx('eat'), press: () => sfx('press'), door: (d) => sfx(d.open ? 'dooropen' : 'doorshut'), remote: () => (g.out ? leave() : goHome()),
  pound: (b) => { sfx('pound'); view.shake = 0.3; view.burst(b.x, b.y + 0.1, b.z, here().dust || 0xf0f6ff, 16, 3.6, 0.12, 1.8); }, throw: () => sfx('throw'), splat: (q) => { sfx('splat'); view.burst(q.x, q.y, q.z, SHOT[q.look], 8, 1.6, 0.08, 1.6); },
  fall: (lost) => { sfx('fall'); $('veiltext').textContent = Object.keys(lost).length ? `You fell. Your loose resources are waiting where you dropped them${tower() ? `, on floor ${floorOf(p.z)}` : ''}.` : 'You fell.'; setTimeout(() => $('veil').classList.add('on'), 900); },
  wake: async () => { g.state = 'loading'; controls.on = false; controls.letGo(); let n = 0; while (world.update(p.x, p.z, true) > 0 && n++ < 1500) await new Promise((r) => setTimeout(r, 8)); p.y = world.floor(p.x, p.z) ?? p.y; world.clear(p, 0.27); await new Promise((r) => setTimeout(r, 900)); $('veil').classList.remove('on'); if (g.live) { play(); keep(); } },
};
const game = new Game(world, p, (what, a) => on[what]?.(a), (x, z) => view.sees(x, z, 0.5)), stage = new Stage(view, game), ui = new UI(game, stage, sfx, () => voyage(), (to) => hop(to)), house = new House(), maker = new Maker(stage, sfx), home = new HomeStage(view, stage, house); view.stage = stage; Object.assign(g, { house, out: null });
function openPack(tab) { ui.open(tab); g.state = 'pack'; controls.on = false; controls.letGo(); ui.note = null; ui.fill(); show('pack', true); sfx('tap'); }
function shut() { game.at = null; show('pack', false); play(); keep(); }

// ---- home, in a bubble universe of its own. The world outside stays just as it was, with the player's place in it kept in `g.out`.
function indoors(at) { house.shutDoors(); house.level = at.level; game.house = house; game.near = null; p.put(at.x, at.z, 0, at.face); house.settle(p); p.y = house.floor(p.x, p.z); house.clear(p, 0.27); home.come(); $('hud').classList.add('athome'); ui.hud(); }
function outdoors() { game.house = game.near = null; home.go(); view.setTheme(g.theme, g.seed); $('hud').classList.remove('athome'); }
async function through(words, change) { g.state = 'loading'; controls.on = false; controls.letGo(); sfx('home'); $('veiltext').textContent = words; $('veil').classList.add('on', 'gate', 'cosy'); await new Promise((r) => setTimeout(r, 480)); change(); view.draw(p, g.yaw, 0.016); await new Promise((r) => setTimeout(r, 200)); $('veil').classList.remove('on'); setTimeout(() => $('veil').classList.remove('gate', 'cosy'), 500); play(); keep(); }
const goHome = () => through('Home…', () => { game.gather(); g.out = { x: p.x, y: p.y, z: p.z, face: p.face }; game.deliver(); indoors({ x: 3, z: 7.75, level: 1, face: Math.PI }); toast(Object.keys(g.life.home.parcel).length ? 'Home. A parcel is waiting by the front door.' : Object.keys(g.life.home.goods).length ? 'Home. Open your pack to put down what you bought.' : 'Home'); });
const leave = () => through(`Back to ${here().mine}…`, () => { const o = g.out; g.out = null; outdoors(); p.put(o.x, o.z, o.y, o.face); game.safeT = 2; });
// what to do with one of the things on offer: its place in the list, or its id. Nothing happens if it has gone, rather than something else
function use(which = 0) {
  const o = typeof which === 'string' ? game.options.find((q) => q.id === which) : game.options[which]; if (!o) return;
  if (!g.out) { if (o.kind === 'pick') return game.pick(o.f); if (o.kind === 'climb') return game.climb(); if (o.kind === 'chop' || o.kind === 'mine') { game[o.kind](); g.sawing = o.kind; return; } controls.letGo(); if (o.kind === 'fish') return game.cast(); const t = o.t; if (t.up) return game.rise(); if (t.reel) return game.reel(); if (t.use) { const u = t.use; if (u.what === 'rest') game.rest(u); else if (u.what === 'search') game.search(u); else if (u.what === 'wish') game.wish(u); else if (u.what === 'ride') game.ride(u); else if (u.what === 'tip') game.tip(u); else if (u.what === 'offer') game.offer(u.b); else if (u.what === 'stack') game.stack(u); else if (u.what === 'read') game.read(u); else if (u.what === 'temper') game.temper(u); else if (u.what === 'gaze') { if (game.gaze(u)) openPack('scope'); } else if (u.what === 'scan') game.scan(u); else if (u.what === 'call') { if (game.call(u)) keep(); } else { ui.first = u.home; ui.stall = u.shop || u.what === 'cook' ? u : null; openPack(STALLS[u.shop]?.parts || STALLS[u.shop]?.wear ? 'mall' : u.what); } return; } if (t.o.type === BOOK && !t.o.on) game.pull(t.o); else if (t.o.type === BOOK || t.o.type === LADDER) travel(t.o.to.x, t.o.to.z, t.o.to.y, 'stairs', 160); else openPack('shop'); return; }
  const u = o.u; controls.letGo();
  if (u.id === 'bench' || u.id === 'brew') { game.at = u.id; openPack('make'); } else if (u.id === 'cook') { game.at = 'stove'; ui.stall = null; openPack('cook'); } else if (u.id === 'bed') rest(); else if (u.id === 'mirror') mirror(); else if (u.id === 'patch') { const got = game.reap(); if (got) { sfx('pick'); for (const [id, n] of Object.entries(got)) ui.got(id, n); keep(); } } else if (u.id === 'parcel') { const got = game.unwrap(); sfx('unwrap'); for (const [id, n] of Object.entries(got)) ui.got(id, n); if (Object.keys(g.life.home.parcel).length) toast('Your pack is full. The rest can wait here.'); keep(); } else { if (u.id === 'own') { ui.own = u.o; ui.stuck = false; } openPack(u.id); }
}
async function rest() { g.state = 'loading'; controls.on = false; controls.letGo(); sfx('sleep'); $('veiltext').textContent = 'Sleeping…'; $('veil').classList.add('on'); await new Promise((r) => setTimeout(r, 1500)); game.sleep(); ui.hud(); $('veil').classList.remove('on'); play(); keep(); toast('You wake up rested, with full hearts'); }

// ---- the skyscraper: stairs to the next floor, and an elevator to any of them
const tower = () => g.theme === 'skyscraper', level = (z = p.z) => { if (inStore(g.theme, z)) return 'The secret store'; const f = floorOf(z); return `Floor ${f} · ${LEVELS[levelsOf(g.seed)[f - 1]].name}`; };
async function travel(x, z, y, sound, wait) {
  g.state = 'loading'; controls.on = false; controls.letGo(); sfx(sound); $('veiltext').textContent = level(z); $('veil').classList.add('on', 'gate', 'ride'); await new Promise((r) => setTimeout(r, 460));
  game.gather(); for (const b of game.beasts) game.say('away', b); Object.assign(game, { beasts: [], shots: [], pools: [], next: 8, calm: 0, act: null }); p.put(x, z, y, p.face); let n = 0; while (world.update(p.x, p.z, true) > 0 && n++ < 1500) await new Promise((r) => setTimeout(r, 8));
  p.y = world.floor(p.x, p.z) ?? p.y; game.hold = { x, z, r: 1.6 }; view.draw(p, g.yaw, 0.016); await new Promise((r) => setTimeout(r, wait)); $('veil').classList.remove('on'); setTimeout(() => $('veil').classList.remove('gate', 'ride'), 500); game.safeT = 1.5; play(); keep(); toast(level());
}
const middle = (o) => { const c = [...game.spots.values()].filter((q) => q.type === o.type && Math.hypot(q.x - o.x, q.z - o.z) < 1.5); return { x: c.reduce((s, q) => s + q.x, 0) / c.length, z: c.reduce((s, q) => s + q.z, 0) / c.length, r: 1.6 }; };
function climb(o) { if (g.state !== 'play') return; const m = middle(o); travel(o.to.x + m.x - o.x, o.to.z + m.z - o.z, o.to.y, 'stairs', 120); }
function ride(o) {
  if (g.state !== 'play') return; const m = middle(o); game.hold = m; g.state = 'floors'; controls.on = false; controls.letGo(); sfx('tap'); const end = () => show('floors', false);
  const aim = ui.floors((f) => { end(); travel(m.x, m.z + floorZ(f) - floorZ(floorOf(m.z)), p.y, 'lift', 420); }); $('nofloor').onclick = () => { end(); play(); }; show('floors', true); aim(); $('nofloor').focus({ preventScroll: true });
}

// this world as it is being left, with the player's place in it, even from home
const left = () => { const o = g.out || p; return { seed: g.seed, world: g.theme, door: g.door, player: { x: +o.x.toFixed(3), y: +o.y.toFixed(3), z: +o.z.toFixed(3), face: +o.face.toFixed(3) }, place: placeOf(g.life) }; };

// ---- the prison planet of Saturn. The lit candle goes there from anywhere. It is not one of the two worlds: `g.back` is the world the player left, and `g.kept` the older one.
async function voyage() {
  if (here().boss || g.state === 'loading') return; game.rise(); game.at = null; show('pack', false); const life = g.life; g.live = false; game.gather(); g.kept = g.back; g.back = left();
  Object.assign(life, blankPlace()); Object.assign(g, { seed: 1, theme: 'saturn', door: true }); await pass('candle', THEMES.saturn.load, null, () => { if (g.out) { g.out = null; outdoors(); } }); toast('The prison planet of Saturn');
}
// what was dropped here comes along: into the pack, or to the front door at home if the pack is full
const gleanings = (life) => { for (const b of life.bags) for (const [id, n] of Object.entries(b.items)) { const over = game.give(id, n); if (over) life.home.parcel[id] = (life.home.parcel[id] || 0) + over; } };
// Back through the stone doorway. Whatever was dropped there comes along: into the pack, or to the front door at home if the pack is full.
async function homeward() {
  const life = g.life, to = g.back; g.live = false; game.gather(); gleanings(life);
  Object.assign(life, blankPlace(), to.place); Object.assign(g, { seed: to.seed, theme: to.world, door: to.door, back: g.kept, kept: null }); await pass('portal', `Back to ${here().mine}…`, to.player); toast(`Back in ${here().mine}`);
}
function ending() {
  if (!g.live) return; if (g.state !== 'play') { setTimeout(ending, 500); return; } g.state = 'won'; controls.on = false; controls.letGo(); const m = Math.round(g.seconds / 60), h = Math.floor(m / 60); $('wonstats').textContent = called + `${h ? `${h} ${h === 1 ? 'hour' : 'hours'} and ` : ''}${m % 60} ${m % 60 === 1 ? 'minute' : 'minutes'} played · ${Math.round(p.walked).toLocaleString()} steps walked · ${g.life.kills.toLocaleString()} ${g.life.kills === 1 ? 'monster' : 'monsters'} beaten`; show('won', true); $('onward').focus({ preventScroll: true });
}
$('onward').onclick = () => { show('won', false); play(); keep(); toast(`The stone doorway leads back to ${g.back ? there().mine : 'another world'}`); };

// ---- portals
// Only two worlds are kept. Going back swaps them. Going somewhere new keeps this one and lets the other go, so ask first.
const askNew = (staying, lost) => { const kind = themeOf(lost.world, lost.seed).mine, was = staying.startsWith(kind + ',') ? kind.replace('your', 'your other') : kind; return ask('Enter a completely new world?', `Only two worlds are kept: ${staying}, and the new one. ${was[0].toUpperCase() + was.slice(1)} will be lost for good${lost.place.bags?.length ? ', along with the resources you dropped there' : ''}. Everything you carry comes with you.`, 'Go through'); };
async function reach(o) {
  if (g.state !== 'play') return; controls.on = false; controls.letGo(); if (here().boss && g.back) return homeward();
  if (o.leads === 'new' && g.back) {
    g.state = 'ask'; if (!(await askNew(`${here().mine}, where you are now`, g.back))) { play(); return; }
  }
  await cross(o);
}
async function cross(o) {
  g.live = false; game.gather(); const p2 = { x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), face: +(p.face + Math.PI).toFixed(3) }, life = g.life, from = { seed: g.seed, world: g.theme, door: g.door, player: p2, place: placeOf(life) }; let to = null;
  if (o.leads === 'back') { to = g.back; Object.assign(life, blankPlace(), to.place); } else { const { world, sort } = nextPlace(life.trail, g.theme); from.place.link = o.id; to = { seed: seedOf(world, sort, newSeed), world, door: true }; mark(life.trail, placeId(world, to.seed)); Object.assign(life, blankPlace()); if (!life.been.includes(world)) life.been.push(world); }
  g.back = from; g.seed = to.seed; g.theme = to.world; g.door = to.door; await pass('portal', o.leads === 'back' ? `Back to ${here().mine}…` : here().load, to.player || null); toast(o.leads === 'back' ? `Back in ${here().mine}` : `${here().title}. The stone doorway leads back.`);
}
// From the secret menu at home: a new world of the kind that was picked, or the prison planet. The same two worlds are kept as with a portal; from the prison planet, the one left for it stays.
async function hop({ world, sort }) {
  if (g.state !== 'pack') return; if (world === 'saturn') return voyage(); const off = here().boss, lost = off ? g.kept : g.back;
  if (lost) { g.state = 'ask'; const yes = await askNew(off ? `${there().mine}, which you left for the prison planet` : `${here().mine}, where you are now`, lost); g.state = 'pack'; if (!yes) return; }
  show('pack', false); const life = g.life; g.live = false; game.gather(); if (off) { gleanings(life); g.kept = null; } else g.back = left();
  Object.assign(life, blankPlace()); if (!life.been.includes(world)) life.been.push(world); Object.assign(g, { seed: seedOf(world, sort, newSeed), theme: world, door: true }); mark(life.trail, placeId(world, g.seed));
  await pass('portal', here().load, null, () => { if (g.out) { g.out = null; outdoors(); } }); toast(`${here().title}. The stone doorway leads back.`);
}
// behind a veil, open the world that `g` now names
async function pass(sound, words, at, change) { g.state = 'loading'; controls.on = false; controls.letGo(); sfx(sound); $('veiltext').textContent = words; $('veil').classList.add('on', 'gate'); await new Promise((r) => setTimeout(r, 520)); change?.(); await settle(at); await new Promise((r) => setTimeout(r, 250)); $('veil').classList.remove('on'); setTimeout(() => $('veil').classList.remove('gate'), 500); g.told = performance.now() + 4000; begun(); }
const begun = () => { g.live = true; play(); keep(); };
// Open the world that `g` names and stand the player in it: at `at`, or at its start.
async function settle(at) {
  stage.wipe(); game.begin(g.life, null, { seed: g.seed, theme: g.theme, back: g.back }); view.setTheme(g.theme, g.seed);
  const start = await world.open(g.seed, g.life.dug, g.theme, g.door); g.life.safe ??= { x: start.x, z: start.z, y: start.y }; if (g.door) g.life.link ??= doorAt(start).join(','); const to = at || start; p.put(to.x, to.z, to.y, at ? at.face : Math.PI * 0.25);
  let tries = 0; const load = async () => { while (world.update(p.x, p.z, true) > 0 && tries++ < 3000) await new Promise((r) => setTimeout(r, 8)); }; await load();
  if (world.shut(p.x, p.z)) { p.put(start.x, start.z, start.y); await load(); } // a saved spot that can't be stood on
  p.y = world.floor(p.x, p.z) ?? p.y; world.clear(p, 0.27); game.hold = [...game.spots.values()].find((o) => Math.hypot(o.x - p.x, o.z - p.z) < 1.25) || null; ui.hud(); view.r.compile(view.scene, view.cam); view.draw(p, g.yaw, 0.016);
}

async function enter(s, who) {
  g.state = 'loading'; g.live = false; show('title', false); show('menu', false); show('hud', false); show('loading', true); controls.on = false;
  g.seed = s ? s.seed : args.has('seed') ? +args.get('seed') | 0 : newSeed(); g.theme = s ? s.world : THEMES[args.get('world')] ? args.get('world') : 'plain'; g.door = !!s?.door; g.back = s?.back || null; g.kept = s?.kept || null; g.turn = s ? s.turn : 0; g.yaw = Math.PI / 4 + g.turn * QUARTER; g.seconds = s ? s.seconds : 0; p.walked = s ? s.walked : 0; g.life = s ? s.life : blank(); if (who) { g.life.self = who.self; Object.assign(g.life.look, who.look); Object.assign(g.life.base, who.look); } if (!THEMES[g.theme].secret && !g.life.been.includes(g.theme)) g.life.been.push(g.theme); for (const [t, n] of [...(g.kept ? [[g.kept.world, g.kept.seed]] : []), ...(g.back ? [[g.back.world, g.back.seed]] : []), [g.theme, g.seed]]) if (!g.life.trail.includes(placeId(t, n))) mark(g.life.trail, placeId(t, n));
  $('loading').textContent = here().load; $('veil').classList.remove('on'); view.me.dress(g.life.look, g.life.self); await stage.warm(home); g.out = null; outdoors(); await settle(s?.player || null); if (s?.home) { g.out = { x: p.x, y: p.y, z: p.z, face: p.face }; indoors(s.home); } show('loading', false); show('hud', true); begun();
}
function play() { g.state = 'play'; game.held = game.charging = 0; controls.on = true; controls.letGo(); last = 0; pace.reset(); }
const called = HERO + ' · ';
function menu() { g.state = 'menu'; controls.on = false; controls.letGo(); keep(); $('where').textContent = g.out ? 'Home' : tower() ? inStore(g.theme, p.z) ? 'The secret store' : `The skyscraper, floor ${floorOf(p.z)}` : here().title; $('stats').textContent = called + (g.back ? `Also kept: ${there().mine} · ` : '') + `${Math.round(p.walked).toLocaleString()} steps walked · ${g.life.kills.toLocaleString()} ${g.life.kills === 1 ? 'monster' : 'monsters'} beaten${g.life.won ? ' · Kaiwan defeated' : ''}`; show('menu', true); }
function resume() { show('menu', false); play(); }
function title() { g.state = 'title'; g.live = false; controls.on = false; for (const id of ['menu', 'pack', 'hud', 'ask', 'floors', 'won', 'loading']) show(id, false); show('title', true); const s = save.load(); show('cont', !!s); $('fresh').classList.toggle('alt', !!s); $('when').textContent = s && s.saved ? called + 'saved ' + new Date(s.saved).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''; }

$('cont').onclick = () => { const s = save.load(); if (s) enter(s); else title(); };
$('fresh').onclick = async () => { if (!save.load() || (await ask('Start a new world?', 'Your saved game in this browser will be replaced. Export it first if you want to keep it.', 'Start new'))) create(); };
// a new game starts with how the explorer looks. The checks in test mode go straight in, unless they ask for the page with ?maker
async function create() { if (args.has('test') && !args.has('maker')) return enter(null); show('title', false); g.state = 'maker'; controls.page = true; const who = await maker.open(null); controls.page = false; if (who) enter(null, who); else title(); }
// the mirror at home: the same page, for who the player is now
async function mirror() { g.state = 'maker'; controls.on = false; controls.letGo(); sfx('tap'); show('hud', false); controls.page = true; const who = await maker.open({ self: g.life.self, look: g.life.look }, (id) => game.owns(id)); controls.page = false; show('hud', true); if (who) game.become(who); play(); }
$('pbtn').onclick = () => openPack(); $('remote').onclick = () => { if (g.state === 'play') game.remote(); }; $('unpack').onclick = shut; $('tonic').onclick = () => { if (g.state === 'play' && !game.drink()) toast('Your hearts are already full'); };
// the guide opens over the paused game, so nothing is lost by reading it; it stays at the same place until the game is closed
$('toguide').onclick = (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const f = $('guidepage'); if (!f.src) { f.onload = () => f.contentWindow.addEventListener('keydown', (k) => { if (k.key === 'Escape') $('noguide').click(); }); f.src = 'guide.html'; } g.state = 'guide'; show('guide', true); $('noguide').focus({ preventScroll: true }); };
$('noguide').onclick = () => { show('guide', false); g.state = 'menu'; $('toguide').focus({ preventScroll: true }); };
$('mbtn').onclick = menu; $('resume').onclick = resume; $('quit').onclick = () => { keep(); title(); };
$('save').onclick = () => toast(keep() ? 'Saved in this browser' : 'This browser would not save. Use Export save instead.');
$('export').onclick = () => { keep(); toast('Save file: ' + save.exportFile(save.pack(g))); };
$('import').onclick = $('import2').onclick = () => { $('file').value = ''; $('file').click(); };
$('file').onchange = async () => {
  const f = $('file').files[0]; if (!f) return; const s = f.size < 5e6 ? save.parse(await f.text()) : null;
  if (!s) return toast('That isn’t a save file from this game'); if (s.version > save.VERSION) return toast('That save is from a newer version. Reload the page and try again.');
  if ((g.live || save.load()) && !(await ask('Load this save?', 'It replaces the game saved in this browser.', 'Load it'))) return; await enter(s); toast('Save loaded');
};
const smooth = { on: args.has('fps') || (() => { try { return localStorage.getItem('isometry.fps') === '1'; } catch { return false; } })() };
const showFps = () => { show('fps', smooth.on); $('meter').textContent = smooth.on ? 'Hide smoothness' : 'Show smoothness'; }; showFps();
$('meter').onclick = () => { smooth.on = !smooth.on; try { localStorage.setItem('isometry.fps', smooth.on ? '1' : '0'); } catch {} showFps(); };

const quiet = () => ($('noise').textContent = sound.on ? 'Turn sounds off' : 'Turn sounds on'); try { sound.on = localStorage.getItem('isometry.quiet') !== '1'; } catch {} quiet();
$('noise').onclick = () => { setSound(!sound.on); unlock(); try { localStorage.setItem('isometry.quiet', sound.on ? '0' : '1'); } catch {} quiet(); sfx('tap'); };
for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, unlock, true);

// ---- effects underfoot
const dust = (what, p) => { if (what === 'step') view.burst(p.x, p.y, p.z, here().dust || 0xe4dcb0, 1, 0.4, 0.05, 0.7); else if (what === 'land') view.burst(p.x, p.y, p.z, here().dust || 0xe8ddb8, 8, 1.7, 0.09, 1.1); else view.burst(p.x, p.y + 0.25, p.z, here().water?.[2] || 0xe6fbff, what === 'wade' ? 3 : 10, what === 'wade' ? 0.9 : 1.9, what === 'wade' ? 0.05 : 0.08, what === 'wade' ? 1.5 : 2.6); };

// ---- smoothness: measure every frame, and trade detail for speed only if it helps
const pace = {
  t: [], hold: 3, from: null, fixed: false, low: 9, reset() { this.t = []; this.hold = 2; },
  // the view has come to rest at another zoom: detail given up while zoomed out is tried again once closer in
  zoomed() { this.reset(); if (this.low < 0.95 && g.zoom > this.low * 1.15) { this.low = 9; this.fixed = false; this.from = null; if (view.quality) view.setQuality(0); } },
  tick(ms) {
    if (this.hold > 0) { this.hold -= ms / 1000; return; } this.t.push(ms); if (this.t.length < 150) return;
    const s = [...this.t].sort((a, b) => a - b), mid = s[75], avg = s.reduce((a, b) => a + b) / 150, bad = s[147]; this.t = []; this.now = { fps: 1000 / avg, bad };
    if (smooth.on) $('fps').textContent = `${Math.round(1000 / avg)} fps · slowest 2% ${Math.round(bad)} ms · detail ${4 - view.quality}/4`;
    if (this.fixed) return;
    if (this.from !== null) { const helped = mid < this.from * 0.88; if (!helped) { view.setQuality(view.quality - 1); this.fixed = true; } this.from = null; this.hold = 1; return; }
    if (mid > 19.5 && view.quality < 3) { this.from = mid; this.low = Math.min(this.low, g.zoom); view.setQuality(view.quality + 1); this.hold = 1; }
  },
};

let last = 0;
function frame(now) {
  requestAnimationFrame(frame); if (g.state === 'title' || g.state === 'loading') return; const raw = last ? now - last : 16.7; last = now; const dt = Math.min(0.05, raw / 1000); if (g.state === 'maker') { maker.draw(dt); return; }
  if (g.state === 'play') {
    pace.tick(raw); g.seconds += dt; const [sx, sy] = controls.read(), c = Math.cos(g.yaw), s = Math.sin(g.yaw); const hit = controls.want('hit'), dig = controls.want('dig'), use1 = controls.want('use'); if (controls.want('jump')) game.jump(); if (g.out) { if (use1 && !g.using) use(controls.choice); game.indoors(dt, sx * c + sy * s, -sx * s + sy * c); } else { game.press(hit, dt); if (dig && !game.act) game.dig(); if (!use1) g.sawing = false; if (use1 && !g.using) use(controls.choice); else if (g.sawing && !game.act) game[g.sawing](); game.update(dt, sx * c + sy * s, -sx * s + sy * c); } g.using = use1; ui.hud();
    const want = Math.PI / 4 + g.turn * QUARTER; g.yaw += (want - g.yaw) * (1 - Math.exp(-dt * 11)); if (Math.abs(want - g.yaw) < 0.0005) g.yaw = want; ui.compass(g.yaw, p.face);
    if (view.zoom !== g.zoom) { const z = view.zoom * (g.zoom / view.zoom) ** (1 - Math.exp(-dt * 14)), there = Math.abs(z / g.zoom - 1) < 0.002; view.setZoom(there ? g.zoom : z); if (there) pace.zoomed(); } game.wide = Math.max(1, 1 / view.zoom);
    if (g.state === 'play' && !g.out) world.update(p.x, p.z); g.dirty = (g.dirty || 0) + dt; if (g.dirty > 5) keep();
  }
  view.draw(p, g.yaw, g.state === 'play' ? dt : 0, g.yaw !== Math.PI / 4 + g.turn * QUARTER);
}
const size = () => view.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
document.addEventListener('visibilitychange', () => { last = 0; pace.reset(); if (document.hidden) { hush(); if (g.state === 'play') menu(); else keep(); } else unhush(); }); addEventListener('pagehide', () => { hush(); keep(); });
title(); requestAnimationFrame(frame);
if (args.has('test')) window.iso = { maker, voyage, homeward, travel, home, house, use, goHome, leave, game, stage, ui, g, p, world, view, controls, enter, turn, pace, save };
