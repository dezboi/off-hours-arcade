// Screens, the main loop, turning the view, saving, and keeping it smooth.
import { View } from './view.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import * as save from './save.js';
import { Game, blank } from './game.js';
import { Stage } from './stage.js';
import { UI } from './ui.js';
import { play as sfx, unlock, hush, unhush, setSound, sound } from './audio.js';
import { TREASURE, WEAPON, POWER, NAMES } from './items.js';

const $ = (id) => document.getElementById(id), show = (id, on) => $(id).classList.toggle('hidden', !on), QUARTER = Math.PI / 2, args = new URLSearchParams(location.search);
let view; try { view = new View($('game')); } catch (e) { console.error(e); show('nogl', true); throw e; }
const world = new World(view, () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })), p = new Player();
const g = { p, seed: 0, turn: 0, yaw: Math.PI / 4, seconds: 0, state: 'title' };
world.fail = (e) => { console.error(e.message || e); show('loading', false); show('nogl', true); };

const turn = (d) => { if (g.state !== 'play') return; g.turn += d; };
const controls = new Controls({ zone: $('zone'), base: $('stick'), knob: $('knob'), left: $('tl'), right: $('tr'), hit: $('hit'), dig: $('dig') }, turn, () => { if (g.state === 'play') menu(); else if (g.state === 'pack') shut(); else if (g.state === 'menu' && $('ask').classList.contains('hidden')) resume(); }, (k) => { if (k === 'tab' || k === 'i' || k === 'b') { if (g.state === 'play') openPack(); else if (g.state === 'pack') shut(); } else if (k === 'r' && g.state === 'play') game.drink(); });

let toastT = 0; const toast = (t) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); };
// a yes or no question on the page itself
const ask = (head, text, yes) => new Promise((ok) => { $('askhead').textContent = head; $('asktext').textContent = text; $('yes').textContent = yes; show('ask', true); $('no').focus({ preventScroll: true }); const end = (v) => { show('ask', false); $('yes').onclick = $('no').onclick = null; ok(v); }; $('yes').onclick = () => end(true); $('no').onclick = () => end(false); });

const keep = () => { if (!g.live) return false; g.dirty = 0; return save.store(save.pack(g)); };
const newSeed = () => { try { return crypto.getRandomValues(new Int32Array(1))[0] & 0x7fffffff; } catch { return Math.floor(Math.random() * 2 ** 31); } };

// ---- what happens in the game, seen and heard
const POP = { slime: 0x5fe0a0, bramble: 0x7a9a4a, beetle: 0x6a7af0, wasp: 0xffc928 };
const on = {
  come: (b) => stage.come(b), away: (b) => stage.away(b), spot: (o) => stage.spot(o), unspot: (o) => stage.unspot(o),
  step: (q) => dust('step', q), wade: (q) => { dust('wade', q); sfx('wade'); }, splash: (q) => { dust('splash', q); sfx('splash'); }, land: (q) => { dust('land', q); sfx('land'); },
  swing: () => sfx('swing'), hit: ({ b }) => { sfx('hit'); view.burst(b.x, b.y + 0.4 + b.up, b.z, POP[b.name], 5, 2, 0.07, 1.8); view.shake = 0.1; }, slain: (b) => { sfx('slain'); view.burst(b.x, b.y + 0.3 + b.up, b.z, POP[b.name], 14, 2.6, 0.12, 2.4); },
  strike: (a) => { sfx('strike'); view.burst(a.x + 0.5, a.y, a.z + 0.5, 0x9a6a42, 7, 1.5, 0.08, 2.4); }, dug: (a) => { sfx('dug'); view.burst(a.x, a.y, a.z, 0x8a5a36, 10, 1.8, 0.1, 2.6); }, nodig: (why) => { sfx('nodig'); toast(why === 2 ? 'Already dug here' : why === 3 ? 'Something is in the way' : 'The ground is too firm to dig here'); }, found: () => { sfx('found'); toast('Buried treasure!'); },
  got: (id) => { sfx(POWER[id] && id !== 'heart' ? 'power' : TREASURE[id] || WEAPON[id] ? 'prize' : 'got'); if (id !== 'heart') ui.got(id); if (POWER[id]?.does) toast(NAMES[id].name + ': ' + POWER[id].does.toLowerCase()); if (WEAPON[id]) toast(NAMES[id].name + ' found. Open your pack to use it.'); }, full: () => toast('Your pack is full'), heal: () => { sfx('heal'); view.burst(p.x, p.y + 0.6, p.z, 0xff7a94, 5, 0.8, 0.06, 2.4); }, drink: () => {}, faded: () => {},
  ouch: () => { sfx('ouch'); view.shake = 0.35; $('hud').classList.remove('hurt'); void $('hud').offsetWidth; $('hud').classList.add('hurt'); }, open: () => sfx('open'), lit: (o) => { sfx('lit'); view.burst(o.x, o.y + 0.3, o.z, 0xffb03c, 14, 1.6, 0.09, 3.2); }, safe: () => { toast('Safe spot: you’ll wake here if you fall'); keep(); }, bag: () => { sfx('prize'); toast('You got your things back'); }, made: (id) => { sfx('made'); keep(); },
  rise: (b) => { sfx('rise'); view.burst(b.x, b.y, b.z, 0x7a9a4a, 8, 1.6, 0.08, 2); }, burst: (b) => { sfx('burst'); view.burst(b.x, b.y + 0.4, b.z, 0xffc0d8, 12, 4.4, 0.07, 1); }, charge: () => sfx('charge'), dart: () => sfx('dart'), startle: () => {},
  fall: (lost) => { sfx('fall'); $('veiltext').textContent = Object.keys(lost).length ? 'You fell. Your loose resources are waiting where you dropped them.' : 'You fell.'; setTimeout(() => $('veil').classList.add('on'), 900); },
  wake: async () => { g.state = 'loading'; controls.on = false; controls.letGo(); let n = 0; while (world.update(p.x, p.z, true) > 0 && n++ < 1500) await new Promise((r) => setTimeout(r, 8)); p.y = world.floor(p.x, p.z) ?? p.y; world.clear(p, 0.27); await new Promise((r) => setTimeout(r, 900)); $('veil').classList.remove('on'); if (g.live) { play(); keep(); } },
};
const game = new Game(world, p, (what, a) => on[what]?.(a), (x, z) => view.sees(x, z, 0.5)), stage = new Stage(view, game), ui = new UI(game, stage, sfx); view.stage = stage;
function openPack() { g.state = 'pack'; controls.on = false; controls.letGo(); ui.note = null; ui.fill(); show('pack', true); sfx('tap'); }
function shut() { show('pack', false); play(); keep(); }

async function enter(s) {
  g.state = 'loading'; g.live = false; show('title', false); show('menu', false); show('hud', false); show('loading', true); controls.on = false;
  g.seed = s ? s.seed : args.has('seed') ? +args.get('seed') | 0 : newSeed(); g.turn = s ? s.turn : 0; g.yaw = Math.PI / 4 + g.turn * QUARTER; g.seconds = s ? s.seconds : 0; p.walked = s ? s.walked : 0; stage.wipe(); g.life = s ? s.life : blank(); game.begin(g.life, { x: 0, y: 0, z: 0 }); const lost = !s || !s.life.safe;
  $('veil').classList.remove('on'); await stage.warm(); const start = await world.open(g.seed, g.life.dug); if (lost) g.life.safe = { x: start.x, z: start.z, y: start.y }; const at = s ? s.player : start; p.put(at.x, at.z, at.y, s ? at.face : Math.PI * 0.25);
  let tries = 0; while (world.update(p.x, p.z, true) > 0 && tries++ < 1500) await new Promise((r) => setTimeout(r, 8));
  // if the saved spot can't be stood on, go back to the start
  if (world.shut(p.x, p.z)) { p.put(start.x, start.z, start.y); while (world.update(p.x, p.z, true) > 0 && tries++ < 3000) await new Promise((r) => setTimeout(r, 8)); }
  p.y = world.floor(p.x, p.z) ?? p.y; world.clear(p, 0.27); ui.hud(); view.r.compile(view.scene, view.cam); view.draw(p, g.yaw, 0.016, false);
  show('loading', false); show('hud', true); g.live = true; play(); keep();
}
function play() { g.state = 'play'; controls.on = true; controls.letGo(); last = 0; pace.reset(); }
function menu() { g.state = 'menu'; controls.on = false; controls.letGo(); keep(); $('stats').textContent = `${Math.round(p.walked).toLocaleString()} steps walked · ${g.life.kills.toLocaleString()} ${g.life.kills === 1 ? 'monster' : 'monsters'} beaten`; show('menu', true); }
function resume() { show('menu', false); play(); }
function title() { g.state = 'title'; g.live = false; controls.on = false; for (const id of ['menu', 'pack', 'hud', 'ask', 'loading']) show(id, false); show('title', true); const s = save.load(); show('cont', !!s); $('fresh').classList.toggle('alt', !!s); $('when').textContent = s && s.saved ? 'Saved ' + new Date(s.saved).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : ''; }

$('cont').onclick = () => { const s = save.load(); if (s) enter(s); else title(); };
$('fresh').onclick = async () => { if (!save.load() || (await ask('Start a new world?', 'Your saved game in this browser will be replaced. Export it first if you want to keep it.', 'Start new'))) enter(null); };
$('pbtn').onclick = openPack; $('unpack').onclick = shut; $('tonic').onclick = () => { if (g.state === 'play' && !game.drink()) toast('Your hearts are already full'); };
$('mbtn').onclick = menu; $('resume').onclick = resume; $('quit').onclick = () => { keep(); title(); };
$('save').onclick = () => toast(keep() ? 'Saved in this browser' : 'This browser would not save. Use Export save instead.');
$('export').onclick = () => { keep(); toast('Save file: ' + save.exportFile(save.pack(g))); };
$('import').onclick = $('import2').onclick = () => { $('file').value = ''; $('file').click(); };
$('file').onchange = async () => {
  const f = $('file').files[0]; if (!f) return; const s = f.size < 5e6 ? save.parse(await f.text()) : null;
  if (!s) return toast('That isn’t an Isometry save file'); if (s.version > save.VERSION) return toast('That save is from a newer version. Reload the page and try again.');
  if ((g.live || save.load()) && !(await ask('Load this save?', 'It replaces the game saved in this browser.', 'Load it'))) return; await enter(s); toast('Save loaded');
};
const smooth = { on: args.has('fps') || (() => { try { return localStorage.getItem('isometry.fps') === '1'; } catch { return false; } })() };
const showFps = () => { show('fps', smooth.on); $('meter').textContent = smooth.on ? 'Hide smoothness' : 'Show smoothness'; }; showFps();
$('meter').onclick = () => { smooth.on = !smooth.on; try { localStorage.setItem('isometry.fps', smooth.on ? '1' : '0'); } catch {} showFps(); };

const quiet = () => ($('noise').textContent = sound.on ? 'Turn sounds off' : 'Turn sounds on'); try { sound.on = localStorage.getItem('isometry.quiet') !== '1'; } catch {} quiet();
$('noise').onclick = () => { setSound(!sound.on); unlock(); try { localStorage.setItem('isometry.quiet', sound.on ? '0' : '1'); } catch {} quiet(); sfx('tap'); };
for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, unlock, true);

// ---- effects underfoot
const dust = (what, p) => { if (what === 'step') view.burst(p.x, p.y, p.z, 0xe4dcb0, 1, 0.4, 0.05, 0.7); else if (what === 'land') view.burst(p.x, p.y, p.z, 0xe8ddb8, 8, 1.7, 0.09, 1.1); else view.burst(p.x, p.y + 0.25, p.z, 0xe6fbff, what === 'wade' ? 3 : 10, what === 'wade' ? 0.9 : 1.9, what === 'wade' ? 0.05 : 0.08, what === 'wade' ? 1.5 : 2.6); };

// ---- smoothness: measure every frame, and trade detail for speed only if it helps
const pace = {
  t: [], hold: 3, from: null, fixed: false, reset() { this.t = []; this.hold = 2; },
  tick(ms) {
    if (this.hold > 0) { this.hold -= ms / 1000; return; } this.t.push(ms); if (this.t.length < 150) return;
    const s = [...this.t].sort((a, b) => a - b), mid = s[75], avg = s.reduce((a, b) => a + b) / 150, bad = s[147]; this.t = []; this.now = { fps: 1000 / avg, bad };
    if (smooth.on) $('fps').textContent = `${Math.round(1000 / avg)} fps · slowest 2% ${Math.round(bad)} ms · detail ${4 - view.quality}/4`;
    if (this.fixed) return;
    if (this.from !== null) { const helped = mid < this.from * 0.88; if (!helped) { view.setQuality(view.quality - 1); this.fixed = true; } this.from = null; this.hold = 1; return; }
    if (mid > 19.5 && view.quality < 3) { this.from = mid; view.setQuality(view.quality + 1); this.hold = 1; }
  },
};

const behind = () => { // is higher ground between the player and the viewer?
  const y = p.y + 0.7, sx = Math.sin(g.yaw), sz = Math.cos(g.yaw), up = Math.SQRT1_2; for (let d = 0.4; d < 9; d += 0.35) { const h = world.floor(p.x + sx * d, p.z + sz * d); if (h !== null && h > y + d * up) return true; } return false; };

let last = 0;
function frame(now) {
  requestAnimationFrame(frame); if (g.state === 'title' || g.state === 'loading') return; const raw = last ? now - last : 16.7; last = now; const dt = Math.min(0.05, raw / 1000);
  if (g.state === 'play') {
    pace.tick(raw); g.seconds += dt; const [sx, sy] = controls.read(), c = Math.cos(g.yaw), s = Math.sin(g.yaw); if (controls.want('hit')) game.attack(); if (controls.want('dig') && !game.act) game.dig(); game.update(dt, sx * c + sy * s, -sx * s + sy * c); ui.hud();
    const want = Math.PI / 4 + g.turn * QUARTER; g.yaw += (want - g.yaw) * (1 - Math.exp(-dt * 11)); if (Math.abs(want - g.yaw) < 0.0005) g.yaw = want; if (g.state === 'play') world.update(p.x, p.z); g.dirty = (g.dirty || 0) + dt; if (g.dirty > 5) keep();
  }
  view.draw(p, g.yaw, g.state === 'play' ? dt : 0, behind(), g.yaw !== Math.PI / 4 + g.turn * QUARTER);
}
const size = () => view.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
document.addEventListener('visibilitychange', () => { last = 0; pace.reset(); if (document.hidden) { hush(); if (g.state === 'play') menu(); else keep(); } else unhush(); }); addEventListener('pagehide', () => { hush(); keep(); });
title(); requestAnimationFrame(frame);
if (args.has('test')) window.iso = { game, stage, ui, g, p, world, view, controls, enter, turn, pace, save };
