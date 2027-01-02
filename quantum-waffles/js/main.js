// Starts the game, moves between the four views, and runs the menus.
import { THREE, paint, scrap } from './kit.js';
import { stage } from './stage.js';
import { loadPeople } from './people.js';
import { loadBeasts } from './beasts.js';
import { Planet, save } from './planet.js';
import { Ship } from './ship.js';
import { Space, titleScene } from './space.js';
import { Diner } from './diner.js';
import { GOODS, MEALS, SUPER, KIT, WORLDS } from './levels.js';
import { input, readInput, clearHits, letGo } from './input.js';
import { wake, play, engine, soundOn, setSound, music, playing } from './audio.js';
const $ = (id) => document.getElementById(id), cv = $('game'), over = $('over'), g = over.getContext('2d'), KEY = 'quantum-waffles-v2', SCENES = { planet: Planet, ship: Ship, space: Space, diner: Diner };
let W = 0, H = 0, dpr = 1, mode = 'loading', jolt = 0, last = 0, clock = 0, veil = 0, going = null, toastFor = 0;
const fresh = JSON.stringify(save), show = (id, v) => $(id).classList.toggle('hidden', !v);
function size() { W = innerWidth; H = innerHeight; dpr = Math.min(3, devicePixelRatio || 1); over.width = Math.round(W * dpr); over.height = Math.round(H * dpr); stage.size(W, H, dpr); }
let glOK = true; try { stage.start(cv); addEventListener('resize', size); size(); } catch (e) { glOK = false; console.error(e); }

export const game = {
  scene: null, place: '',
  go(name, opt = {}) { if (going) return; going = { name, opt, t: 0, len: opt.slow ? .9 : .28 }; },
  enter(name, opt) { this.scene?.leave?.(); this.scene = new SCENES[name](this, name === 'planet' ? opt.from : opt); this.place = name; letGo(); document.body.dataset.place = name; opt.then?.(); this.hud(); this.keep(); $('jump').classList.toggle('hidden', name === 'space' && !save.has.warpcoil); $('fire').classList.toggle('hidden', name === 'ship' || name === 'diner'); if (name !== 'space') engine(0); },
  shake(n) { jolt = Math.max(jolt, n); },
  toast(s, small) { $('toast').textContent = s; $('toast').classList.add('on'); toastFor = small ? 1.1 : 3; },
  keep() { try { localStorage.setItem(KEY, JSON.stringify({ save, place: this.place })); } catch {} },
  hud() { $('health').innerHTML = Array.from({ length: Math.max(save.max, save.hp) }, (_, i) => `<i class="${i < save.hp ? '' : 'gone'}"></i>`).join(''); $('health').setAttribute('aria-label', `Health ${save.hp} of ${save.max}`); $('cash').textContent = '$' + save.cash; $('haul').innerHTML = Object.keys(GOODS).filter((k) => save.goods[k]).map((k) => `<span><b style="background:${GOODS[k].color}"></b>${save.goods[k]}</span>`).join(''); $('perks').innerHTML = [...MEALS, SUPER].filter((m) => save.buff[m.id] > 0).map((m) => `<span>${m === SUPER ? 'Superposition' : m.name.split(' ').pop()} ${Math.ceil(save.buff[m.id] / 60)} min</span>`).join('') + (save.kits ? `<span>Kits ${save.kits}</span>` : ''); },
  card(title, words, then) { mode = 'card'; letGo(); $('cardhead').textContent = title; $('cardtext').textContent = words; show('card', true); this.after = then; $('cardok').focus({ preventScroll: true }); },
  // The menu at the counter, and what each dish does.
  order() {
    mode = 'counter'; letGo(); $('have').textContent = '$' + save.cash; $('meals').innerHTML = MEALS.map((m) => `<button type="button" data-meal="${m.id}" ${save.cash < m.price ? 'disabled' : ''}><b>${m.name}</b><em>$${m.price}</em><small>${m.does}${save.buff[m.id] > 0 ? ` <i>(${Math.ceil(save.buff[m.id] / 60)} min left)</i>` : ''}</small></button>`).join(''); $('short').textContent = save.cash < Math.min(...MEALS.map((m) => m.price)) ? 'Short of money? The terminal by the door buys ore.' : ''; show('counter', true);
  },
  // The Supply Trading Terminal: sells the haul, sells kits.
  trade() {
    mode = 'trade'; letGo(); const list = Object.keys(GOODS).filter((k) => save.goods[k]), total = list.reduce((n, k) => n + save.goods[k] * GOODS[k].price, 0);
    $('sells').innerHTML = list.length ? list.map((k) => `<li><b style="background:${GOODS[k].color}"></b>${GOODS[k].name} × ${save.goods[k]}<button type="button" data-sell="${k}">Sell $${save.goods[k] * GOODS[k].price}</button></li>`).join('') : '<li class="none">Nothing to sell yet. Go and mine something.</li>';
    $('sell').textContent = `Sell it all for $${total}`; show('sell', list.length > 1); $('purse').textContent = '$' + save.cash; $('kit').innerHTML = `<b>${KIT.name}</b><em>$${KIT.price}</em><small>${KIT.does} You have ${save.kits} of 3.</small>`; $('kit').disabled = save.cash < KIT.price || save.kits >= 3; show('trade', true);
  },
  jukebox(l) { const i = l.track ?? 0, first = !(save.tracks ||= []).includes(i); if (playing()) { music(-1); this.toast('The jukebox goes quiet.', true); return; } now = i; music(i); if (first) { save.tracks.push(i); this.toast(`Track ${i + 1} unlocked. Play it anywhere from the menu.`); } if (save.hp < save.max) { save.hp++; this.hud(); } this.keep(); },
  fed(m) { save.been.fed = true; save.hp = save.max; save.buff[m.id] = 600; play('found'); this.hud(); this.keep(); this.toast(`${m.name}: ${m.does.replace('Heals. ', '')}`); },
};
const sold = () => { play('coin'); game.hud(); game.keep(); game.trade(); };
$('sell').onclick = () => { for (const k in GOODS) { save.cash += (save.goods[k] || 0) * GOODS[k].price; save.goods[k] = 0; } sold(); };
$('sells').onclick = (e) => { const k = e.target.dataset.sell; if (!k) return; save.cash += save.goods[k] * GOODS[k].price; save.goods[k] = 0; sold(); };
$('kit').onclick = () => { if (save.cash < KIT.price || save.kits >= 3) return; save.cash -= KIT.price; save.kits++; sold(); };
$('done').onclick = () => { show('trade', false); mode = 'play'; };
$('meals').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; const m = MEALS.find((x) => x.id === b.dataset.meal); if (save.cash < m.price) return; save.cash -= m.price; game.hud(); show('counter', false); mode = 'play'; game.scene.serve(m); };
$('leave').onclick = () => { show('counter', false); mode = 'play'; };
$('cardok').onclick = () => { show('card', false); mode = 'play'; };
const pause = () => { if (mode !== 'play') return; mode = 'pause'; letGo(); engine(0); $('sound').textContent = soundOn() ? 'Sound: on' : 'Sound: off'; $('again').textContent = 'Start over'; tapes(); show('pause', true); }, resume = () => { show('pause', false); mode = 'play'; };
const tapes = () => { const t = save.tracks || []; show('tune', t.length > 0); $('tune').textContent = playing() ? `Music: track ${now + 1}` : 'Music: off'; }; let now = -1;
$('tune').onclick = () => { const t = [-1, ...(save.tracks || [])], i = t.indexOf(playing() ? now : -1); now = t[(i + 1) % t.length]; music(now); tapes(); };
$('menu').onclick = pause; $('resume').onclick = resume; $('sound').onclick = () => { setSound(!soundOn()); $('sound').textContent = soundOn() ? 'Sound: on' : 'Sound: off'; };
$('again').onclick = () => { if ($('again').textContent === 'Start over') { $('again').textContent = 'Sure? Tap again to lose your progress'; return; } wipe(); show('pause', false); begin(); };
addEventListener('keydown', (e) => { if (e.code !== 'Escape') return; if (mode === 'play') pause(); else if (mode === 'pause') resume(); else if (mode === 'counter') $('leave').click(); else if (mode === 'trade') $('done').click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(); game.scene && game.keep(); } });
for (const t of ['pointerdown', 'keydown']) addEventListener(t, wake, true);
function wipe() { music(-1); const f = JSON.parse(fresh); for (const k in save) delete save[k]; Object.assign(save, f); }
function begin(place = 'ship', opt = {}) { mode = 'play'; show('title', false); show('hud', true); going = null; game.enter(place, opt); veil = 1; $('goal').textContent = ''; }
$('start').onclick = () => { wipe(); begin(); };
$('cont').onclick = () => { const p = stored.place; begin(p === 'space' ? 'space' : p === 'diner' && save.world !== null && WORLDS[save.world].diner ? 'diner' : p === 'planet' && save.world !== null ? 'planet' : 'ship'); };
let stored = null; try { stored = JSON.parse(localStorage.getItem(KEY)); if (stored && stored.save && 'cash' in stored.save) Object.assign(save, stored.save); else stored = null; } catch { stored = null; }

let label = null, goal = null;
// If the phone can't keep up, draw with fewer dots, then without cast shadows.
let slow = 0, count = 0;
function pace(raw) { if (raw > .25 || mode !== 'play') return; slow += raw; if (++count < 90) return; const mean = slow / count; slow = count = 0; if (mean < .023) return; if (stage.quality > .55) { stage.quality -= .2; stage.size(W, H, dpr); } else stage.plain = true; }
function frame(now) {
  requestAnimationFrame(frame); pace((now - last) / 1000 || 0); const dt = Math.min(.034, (now - last) / 1000 || 0); last = now; clock += dt; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  if (mode === 'title') { titleScene(W, H, clock); return; }
  if (mode === 'loading' || !game.scene) return;
  if (mode === 'play') {
    readInput();
    if (going) { going.t += dt; veil = Math.min(1, going.t / going.len); if (going.t >= going.len) { const q = going; going = null; game.enter(q.name, q.opt); veil = 1; } } else { veil = Math.max(0, veil - dt * 3.2); const n = dt > .02 ? 2 : 1, s = game.scene; for (let i = 0; i < n && game.scene === s && !going && mode === 'play'; i++) { s.update(dt / n); clearHits(); } }
    clearHits(); if (toastFor > 0 && (toastFor -= dt) <= 0) $('toast').classList.remove('on');
  }
  const s = game.scene, p = s.prompt || ''; if (p !== label) { label = p; $('act').classList.toggle('off', !p); $('actword').textContent = p; } const q = s.goal(); if (q !== goal) { goal = q; $('goal').textContent = q; }
  jolt = Math.max(0, jolt - dt * 26); cv.style.transform = jolt ? `translate(${(Math.random() - .5) * jolt}px, ${(Math.random() - .5) * jolt}px)` : ''; s.draw(g, W, H, mode === 'play' ? dt : 0);
  if (veil > 0) { const r = Math.hypot(W, H) * .56 * (1 - veil); g.fillStyle = '#0d0a09'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(W / 2 + Math.max(0, r), H * stage.mid); g.arc(W / 2, H * stage.mid, Math.max(0, r), 0, Math.PI * 2); g.fill('evenodd'); }
}
if (glOK) requestAnimationFrame(frame);
try {
  if (!glOK) throw new Error('no WebGL');
  const bar = (v) => { $('bar').style.width = v * 100 + '%'; }, load = new THREE.TextureLoader();
  await Promise.all([loadPeople(bar), loadBeasts(), ...['hull', 'panels'].map((k) => load.loadAsync(`art/${k}.webp`).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; stage[k] = t; })), document.fonts ? Promise.all([document.fonts.load("600 20px 'Oswald'"), document.fonts.load("600 20px 'Barlow Condensed'")]).catch(() => {}) : 0]);
  show('loading', false); show('title', true); show('cont', !!stored); $('start').textContent = stored ? 'New game' : 'Start'; mode = 'title';
} catch (e) { $('loadtext').textContent = glOK ? 'The pictures did not load. Check the connection and open the page again.' : 'This browser could not start 3D graphics, which the game needs. Try another browser, or close other tabs and open the page again.'; console.error(e); }
if (location.hash === '#test') Object.assign(window, { game, save, input, begin, stage, still: () => { veil = 0; } });
