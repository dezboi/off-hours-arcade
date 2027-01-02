// Screens, controls, score display and the main loop.
import { Game, FIRE_CD } from './sim.js';
import { Bot } from './bot.js';
import { View } from './render.js';
import { Scene } from './scenes.js';
import { LAST, EXTEND } from './levels.js';
import * as A from './audio.js';
import { Thumb } from './thumb.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
const store = { get(k) { try { return localStorage.getItem('mcw.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mcw.' + k, v); } catch { /* not saved */ } } };
const touch = matchMedia('(pointer: coarse)').matches || Q.has('touch'); document.body.classList.toggle('touch', touch);
const lvl = (n) => Math.max(1, Math.min(LAST, Math.round(+n) || 1));
let best = +store.get('best') || 0, reached = lvl(store.get('reached')), mode = 'title', paused = false, game = null, bot = null, view = null, scene = null, after = null;
for (const k of ['music', 'sfx']) A.sound[k] = (store.get(k) ?? '1') === '1';

// ---------------------------------------------------------------- layout
const wide = () => innerWidth > innerHeight;
function resize() {
  const land = wide(), short = land && innerHeight < 500, st = $('safe').getBoundingClientRect(), cs = getComputedStyle($('safe')), sb = parseFloat(cs.paddingBottom) || 0, sl = parseFloat(cs.paddingLeft) || 0, sr = parseFloat(cs.paddingRight) || 0;
  document.body.classList.toggle('land', land); document.body.classList.toggle('short', short);
  const extra = !short && mode === 'play' && (game?.superMode || game?.w.boss) ? 48 : 0;
  view.insets = { top: short ? 2 : 58 + st.height - sb + extra, bottom: touch && !land ? 168 + sb : 4, left: short ? 140 + sl : touch && land ? 150 + sl : 0, right: short ? 118 + sr : touch && land ? 130 + sr : 0 };
  if (game) { game.turn(land); view.resize(innerWidth, innerHeight, game.w.map); }
}

// ---------------------------------------------------------------- keys and touch
const keys = new Set(), HOLD = 130; // a push just before landing still jumps
let jumpBy = 0, dropBy = 0, thumb = null; const pad = { x: 0, up: false, down: false, fire: false }, tap = { fire: false, jump: false, super: false, wave: false };
const any = (...k) => k.some((c) => keys.has(c));
function inputs() {
  if (thumb) push(thumb.wait(performance.now())); const drop = performance.now() < dropBy; if (drop && game.state === 'play' && game.p.on > 0) dropBy = 0;
  if (performance.now() < jumpBy) { tap.jump = true; if (game.state === 'play' && (game.p.on >= 0 || game.p.ride)) jumpBy = 0; }
  const i = { x: any('ArrowRight', 'KeyD') - any('ArrowLeft', 'KeyA') || pad.x, jump: any('ArrowUp', 'KeyW') || tap.jump, drop, fire: any('Space') || pad.fire || tap.fire, super: tap.super, wave: tap.wave };
  tap.fire = tap.jump = tap.super = tap.wave = false; return i;
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  const go = e.code === 'Enter' || e.code === 'Space', onButton = document.activeElement?.tagName === 'BUTTON' && !document.activeElement.closest('.hidden');
  if (e.code === 'KeyM') flip('music'); else if (e.code === 'KeyN') flip('sfx');
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(!paused); else if (mode === 'scene') endScene(); }
  else if (mode === 'scene') { if (go) endScene(); }
  else if (go && onButton && (mode !== 'play' || paused || game.state === 'continue')) document.activeElement.click();
  else if (go && mode === 'title') begin(1);
  else if (go && mode === 'end' && endT > 0.8) title();
  else if (go && mode === 'play' && paused) pause(false);
  else if (go && game.state === 'continue') { if (game.st > 0.7) coin(); }
  else { keys.add(e.code); if (e.code === 'Space') tap.fire = true; if (e.code === 'ArrowUp' || e.code === 'KeyW') tap.jump = true; if (e.code === 'ArrowDown' || e.code === 'KeyS') dropBy = performance.now() + HOLD; if (e.code === 'KeyQ') tap.super = true; if (e.code === 'KeyE') tap.wave = true; }
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space' && document.activeElement?.tagName === 'BUTTON') e.preventDefault(); });
const letGo = () => { keys.clear(); Object.assign(pad, { x: 0, up: false, down: false, fire: false }); pid = null; thumb = null; jumpBy = dropBy = 0; centre(); lit(); };
addEventListener('blur', letGo);
// the stick: one push up is one jump, one push down is one drop (thumb.js decides what counts as a push)
const P = $('pad'), lit = () => { P.querySelector('.l').classList.toggle('on', pad.x < 0); P.querySelector('.r').classList.toggle('on', pad.x > 0); P.querySelector('.u').classList.toggle('on', pad.up); P.querySelector('.d').classList.toggle('on', pad.down); };
const knob = P.querySelector('i'), centre = () => { knob.style.transform = ''; };
const push = (way) => { if (!way) return; if (way > 0) { jumpBy = performance.now() + HOLD; dropBy = 0; } else { dropBy = performance.now() + HOLD; jumpBy = 0; } pad.up = thumb.up; pad.down = thumb.down; lit(); };
let pid = null;
const feel = (e, how) => { const r = P.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height / 2 - e.clientY; if (how === 'press') thumb = new Thumb(r.width, parseFloat(getComputedStyle(P).getPropertyValue('--a')) || 46); push(thumb[how](x, y, performance.now())); pad.x = thumb.x; pad.up = thumb.up; pad.down = thumb.down; lit(); const far = Math.hypot(x, y), k = Math.min(1, (r.width * 0.3) / (far || 1)); knob.style.transform = `translate(${x * k}px,${-y * k}px)`; };
P.addEventListener('pointerdown', (e) => { if (pid !== null) return; pid = e.pointerId; try { P.setPointerCapture(pid); } catch { /* fine */ } feel(e, 'press'); e.preventDefault(); });
P.addEventListener('pointermove', (e) => { if (e.pointerId === pid && thumb) feel(e, 'move'); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) P.addEventListener(t, (e) => { if (e.pointerId === pid) { pid = null; thumb = null; pad.x = 0; pad.up = pad.down = false; centre(); lit(); } });
const bl = $('blow');
bl.addEventListener('pointerdown', (e) => { try { bl.setPointerCapture(e.pointerId); } catch { /* fine */ } pad.fire = tap.fire = true; bl.classList.add('on'); e.preventDefault(); });
for (const t of ['pointerup', 'pointercancel']) bl.addEventListener(t, () => { pad.fire = false; bl.classList.remove('on'); });
// one tap is Super Fire, two quick taps the Super Fire Wave
let lastTap = -1e9;
$('super').addEventListener('pointerdown', (e) => { if (e.timeStamp - lastTap < 340) { tap.wave = true; lastTap = -1e9; } else { tap.super = true; lastTap = e.timeStamp; } e.preventDefault(); });
addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());

// ---------------------------------------------------------------- screens
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
function demo() { game = new Game({ land: wide(), level: Q.has('level') && !demo.n ? lvl(Q.get('level')) : 1 + Math.floor(Math.random() * 99) }); demo.n = 1; bot = new Bot(game); view.wipe(); resize(); }
function title() {
  mode = 'title'; paused = false; A.setTune(null); for (const s of ['end', 'cont', 'pause', 'hud', 'controls', 'scene']) show(s, false);
  demo(); show('title'); eggs(); $('best').textContent = best ? `BEST ${best.toLocaleString()}` : ''; show('resumeAt', reached > 1); $('resumeAt').textContent = `LEVEL ${reached}`;
}
function begin(level) {
  A.unlockAudio(); document.activeElement?.blur(); letGo(); show('title', false); const from = Q.has('level') ? lvl(Q.get('level')) : level;
  if (from === 1) playScene('intro', () => start(1)); else start(from);
}
function start(level) {
  mode = 'play'; bot = null; paused = false; shown = {}; view.wipe();
  game = new Game({ land: wide(), level, superMode: Q.has('super') || superOn || (level > 1 && store.get('super') === '1') }); if (Q.has('unbroken')) { game.unbroken = true; game.enter(level); }
  for (const k of ['title', 'end', 'cont']) show(k, false); show('hud'); show('controls', touch); resize(); eggs();
}
// the two specks in the top corners: Super Mode on the left, extra sparks on the right
let superOn = store.get('superOn') === '1';
function eggs() { const on = mode === 'title' || mode === 'play'; show('egg1', on); show('egg2', on); const s = mode === 'play' ? game.superMode : superOn; for (const [k, v] of [['egg1', s], ['egg2', view.fest]]) { $(k).classList.toggle('on', v); $(k).setAttribute('aria-pressed', v); } }
$('egg1').onclick = () => {
  $('egg1').blur(); const on = !(mode === 'play' ? game.superMode : superOn); superOn = on; store.set('superOn', on ? '1' : '0');
  if (mode === 'play') { game.superMode = on; store.set('super', on ? '1' : '0'); if (on) banner('SUPER MODE!', touch ? 'TAP SUPER FIRE · DOUBLE TAP FOR THE WAVE' : 'Q: SUPER FIRE · E: SUPER FIRE WAVE', 'fire'); }
  eggs();
};
$('egg2').onclick = () => { $('egg2').blur(); view.fest = !view.fest; store.set('fest', view.fest ? '1' : '0'); eggs(); };
function playScene(name, then) { mode = 'scene'; eggs(); after = then; for (const s of ['hud', 'controls', 'title']) show(s, false); show('scene'); scene = new Scene(view, name); scene.sound = (t) => A.play({ type: t }); $('line').textContent = ''; A.setTune('story'); }
function endScene() { if (!scene) return; scene.end(); scene = null; show('scene', false); view.theme = null; const f = after; after = null; f(); }
function pause(p) { if (mode !== 'play' || (game.state === 'continue' && p)) return; paused = p; letGo(); show('pause', p); p ? A.suspendAudio() : A.resumeAudio(); }
function flip(k) { A.unlockAudio(); if (paused) A.suspendAudio(); A.setSound(k, !A.sound[k]); store.set(k, A.sound[k] ? '1' : '0'); switches(); }
function switches() { for (const b of document.querySelectorAll('[data-sound]')) { const on = A.sound[b.dataset.sound]; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); const t = b.querySelector('b'); if (t) t.textContent = on ? 'ON' : 'OFF'; } }
function coin() { game.insertCoin(); show('cont', false); letGo(); document.activeElement?.blur(); }
let endT = 0;
function finish(won) {
  mode = 'end'; eggs(); endT = 0; A.setTune(null); const s = game.score, nb = s > best; if (nb) { best = s; store.set('best', s); }
  if (won) { reached = 1; store.set('reached', 1); store.set('super', '0'); }
  $('endhead').textContent = won ? (game.superMode ? 'THE FAMILY IS SAVED!' : 'CHARLIE IS SAVED!') : 'GAME OVER'; $('endtext').textContent = won ? (game.superMode ? 'You finished in Super Mode.' : 'Morgan’s parents are still out there. Finish in Super Mode to find them.') : `You reached level ${game.level}.`;
  $('final').textContent = s.toLocaleString(); $('newbest').textContent = nb && s ? 'NEW BEST' : ''; $('coins').textContent = game.credits ? `${game.credits} coin${game.credits > 1 ? 's' : ''} used` : ''; show('cont', false); show('hud', false); show('controls', false); show('end');
}
$('play').onclick = () => begin(1); $('resumeAt').onclick = () => begin(reached); $('skip').onclick = endScene;
$('pbtn').onclick = () => { pause(!paused); $('pbtn').blur(); }; $('resume').onclick = () => pause(false); $('quit').onclick = () => { A.resumeAudio(); title(); }; $('coin').onclick = coin; $('again').onclick = title;
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => { flip(b.dataset.sound); b.blur(); }; switches();
// phones keep a hidden page's sound playing, so go quiet when hidden
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); A.suspendAudio(); } else if (!paused) A.resumeAudio(); });
addEventListener('pagehide', () => A.suspendAudio()); addEventListener('pageshow', () => { if (!paused && !document.hidden) A.resumeAudio(); });

// ---------------------------------------------------------------- score display
$('word').innerHTML = [...EXTEND].map((c) => `<i>${c}</i>`).join(''); const slots = [...$('word').children];
let shown = {}; const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() {
  const w = game.w, p = game.p; put('score', game.score.toLocaleString()); put('lives', '♥'.repeat(Math.min(6, Math.max(0, p.lives))) + (p.lives > 6 ? '+' + (p.lives - 6) : '')); put('where', w.map.secret ? 'SECRET ROOM' : 'LEVEL ' + game.level);
  const word = game.word.map(Number).join(''); if (shown.word !== word) { shown.word = word; game.word.forEach((v, i) => slots[i].classList.toggle('got', v)); }
  const sup = game.superMode, boss = !!w.boss; if (shown.sup !== sup || shown.boss !== boss) { shown.sup = sup; shown.boss = boss; show('super', sup); show('bossbar', boss); document.body.classList.toggle('super', sup); resize(); }
  if (sup) { $('super').firstElementChild.style.transform = `scaleX(${1 - p.fireCd / FIRE_CD})`; put('wavetip', w.waveUsed ? 'WAVE USED' : touch ? 'DOUBLE TAP: WAVE' : 'Q · WAVE: E'); }
  if (boss) $('bossfill').style.width = (100 * w.boss.hp) / w.boss.max + '%';
}
function banner(big, small = '', cls = '') { const b = $('banner'); $('big').textContent = big; $('small').textContent = small; b.className = cls; void b.offsetWidth; b.classList.add('show'); }
const pops = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'pop'; $('pops').append(d); return d; }); let pi = 0;
function popup(x, y, text, big) { const d = pops[pi++ % pops.length], [a, b] = view.toScreen(x, y); d.textContent = text; d.style.left = Math.max(30, Math.min(innerWidth - 30, a)) + 'px'; d.style.top = b + 'px'; d.className = 'pop' + (big ? ' big' : ''); void d.offsetWidth; d.classList.add('rise'); }
const ITEM = { long: 'LONGER BUBBLES', quick: 'FASTER BUBBLES', rapid: 'RAPID BUBBLES', shoes: 'FASTER FEET', freeze: 'FREEZE!', quake: 'ALL POPPED!', shield: 'CAN’T TOUCH ME!' };

function handle(e) {
  view.react(e); if (mode !== 'play') return; A.play(e);
  switch (e.type) {
    case 'stage': banner(e.boss ? 'HARRUMPH' : `LEVEL ${e.level}`, e.boss ? 'BLOW BUBBLES. POP THE FIRE, WATER AND LIGHTNING CLOSE BY.' : e.level === 1 ? 'READY?' : '', e.boss ? 'red long' : ''); if (e.level > reached || Q.has('level')) { reached = Math.max(reached, e.level); store.set('reached', reached); } store.set('super', game.superMode ? '1' : '0'); break;
    case 'points': popup(e.x, e.y, e.pts.toLocaleString(), e.big || e.pts >= 2000); break;
    case 'item': popup(e.x, e.y + 0.8, ITEM[e.kind], true); break;
    case 'life': popup(e.x, e.y + 1.2, '1UP', true); break;
    case 'extend': banner('EXTEND!', 'EXTRA LIFE · ON TO THE NEXT LEVEL', 'gold'); break;
    case 'hurry': banner('HURRY UP!', '', 'red'); break; case 'chaser': banner('RUN!', 'NOTHING CAN HURT IT', 'red'); break;
    case 'waffle': banner('SUPER MODE!', touch ? 'TAP SUPER FIRE · DOUBLE TAP FOR THE WAVE' : 'Q: SUPER FIRE · E: SUPER FIRE WAVE', 'fire long'); store.set('super', '1'); eggs(); break;
    case 'wave': banner('SUPER FIRE WAVE', '', 'fire'); break; case 'warp': banner('WARP!', 'TO LEVEL 70', 'gold'); break;
    case 'bossTrap': banner('POP IT!', 'TOUCH THE BUBBLE', 'gold'); break;
    case 'continue': show('cont'); letGo(); break; case 'over': finish(false); break;
    case 'won': { const g = game; setTimeout(() => { if (mode === 'play' && game === g) playScene(g.superMode ? 'superEnding' : 'ending', () => finish(true)); }, 1400); break; }
  }
}

// ---------------------------------------------------------------- the loop
let last = 0, acc = 0, slow = 0, frames = 0, demoT = 0; const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0, dt = Math.min(0.05, raw); last = now; tune(raw);
  if (scene) { const s = scene.update(dt); if ($('line').textContent !== s) $('line').textContent = s; A.tickMusic(false); if (scene.done) endScene(); return; }
  if (!paused) {
    acc = Math.min(acc + dt, 0.07);
    while (acc >= STEP && !scene) { acc -= STEP; game.update(STEP, bot ? bot.think(STEP) : inputs()); for (const e of game.events.splice(0)) handle(e); }
    if (scene) return; endT += dt; if (mode === 'title') { demoT += dt; if (demoT > 24 || ['continue', 'won', 'over'].includes(game.state)) { demoT = 0; demo(); } } view.draw(game, dt);
  }
  if (mode === 'play') {
    hud(); if (game.state === 'continue') put('count', String(Math.max(0, Math.ceil(10 - game.st))));
    A.setTune(game.w.map.secret ? 'secret' : game.w.boss ? 'boss' : ['walk', 'crystal', 'jolly', 'deep'][game.w.map.theme % 4]); if (!paused) A.tickMusic(game.w.hurry);
  }
}
// if the phone can't keep up, draw fewer pixels, then drop the shadows
function tune(raw) {
  if (raw <= 0 || raw > 0.25 || paused) return; frames++; slow += raw > 0.024 ? 1 : 0;
  if (frames >= 120) { if (slow > 60) { if (view.pr > 1) { view.pr = Math.max(1, view.pr - 0.5); view.resize(innerWidth, innerHeight, view.fit); } else if (view.r.shadowMap.enabled) { view.sun.castShadow = false; view.r.shadowMap.enabled = false; view.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } } frames = slow = 0; }
}
async function boot() {
  await Promise.race([document.fonts.load('40px "Lilita One"', 'EXTND').catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
  try { view = new View($('game')); } catch { show('nogl'); return; }
  view.fest = store.get('fest') === '1';
  title(); addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  if (Q.has('test')) window.mcw = { get game() { return game; }, view, Bot, start, playScene, get scene() { return scene; }, get mode() { return mode; }, auto() { bot = new Bot(game); } };
  requestAnimationFrame(frame);
}
boot();
