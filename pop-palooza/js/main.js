// Screens, controls, score display and the main loop.
import { Game, HOLD_MAX } from './sim.js';
import { Bot } from './bot.js';
import { View } from './render.js';
import { LEVELS, STAGES, WORD, BOSSES } from './levels.js';
import * as A from './audio.js';
import { Thumb } from './thumb.js';

const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem('pop-palooza.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('pop-palooza.' + k, v); } catch { /* not saved */ } } };
const Q = new URLSearchParams(location.search);
const touch = matchMedia('(pointer: coarse)').matches || Q.has('touch');
document.body.classList.toggle('touch', touch);
let best = +store.get('best') || 0, reached = clampLevel(+store.get('reached') || 1), pick = clampLevel(+Q.get('level') || reached), players = 1;
if (Q.has('level')) reached = Math.max(reached, pick);
let mode = 'title', paused = false, game = null, bots = [], view = null;
for (const k of ['music', 'sfx']) A.sound[k] = (store.get(k) ?? (store.get('mute') === '1' ? '0' : '1')) === '1'; // 'mute' is the old single switch
function clampLevel(n) { return Math.max(1, Math.min(10, Math.round(n) || 1)); }

// ---------------------------------------------------------------- layout
const wide = () => innerWidth > innerHeight;
function resize() {
  const land = wide(), short = innerHeight < 500, st = $('safe').getBoundingClientRect(), up = touch && !land;
  document.body.classList.toggle('land', land); document.body.classList.toggle('short', short);
  const sb = parseFloat(getComputedStyle($('safe')).paddingBottom) || 0;
  view.insets = { top: (short ? 8 : 58) + st.height - sb, bottom: (up ? 176 : 0) + 40 + sb, side: touch && land ? 88 : 0 };
  if (game) { game.turn(land); view.resize(innerWidth, innerHeight, game.w.map); }
  $('word').style.bottom = (up ? 176 : 6) + sb + 'px';
}

// ---------------------------------------------------------------- keys and touch
const keys = new Set(), pad = { x: 0, up: false, down: false, beam: false };
let thumb = null;
const any = (...k) => k.some((c) => keys.has(c));
function inputs() {
  if (thumb?.wait(performance.now())) read();
  if (players === 2) return [
    { x: any('KeyD') - any('KeyA'), jump: any('KeyW'), down: any('KeyS'), beam: any('Space', 'KeyF') },
    { x: any('ArrowRight') - any('ArrowLeft'), jump: any('ArrowUp'), down: any('ArrowDown'), beam: any('Enter', 'NumpadEnter', 'ShiftRight', 'Slash') }];
  return [{ x: any('ArrowRight', 'KeyD') - any('ArrowLeft', 'KeyA') || pad.x, jump: any('ArrowUp', 'KeyW', 'KeyZ') || pad.up, down: any('ArrowDown', 'KeyS') || pad.down, beam: any('Space', 'KeyX', 'ShiftLeft', 'ShiftRight') || pad.beam }];
}
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  const go = e.code === 'Enter' || e.code === 'Space';
  if (e.code === 'KeyM') flip('music');
  else if (e.code === 'KeyN') flip('sfx');
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(!paused); }
  else if (go && document.activeElement?.tagName === 'BUTTON' && !document.activeElement.closest('.hidden') && (mode !== 'play' || paused || game.state === 'continue')) return; // the button handles it
  else if (go && mode === 'title') start(1);
  else if (go && mode === 'end' && endT > 0.8) title();
  else if (go && mode === 'play' && paused) pause(false);
  else if (go && game.state === 'continue' && game.st > 0.7) coin();
  else keys.add(e.code);
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => { keys.clear(); letGo(); });

// left thumb: a stick that stays put, left and right to move, up to jump, down to drop (thumb.js decides what counts as
// a push). A thumb that lands well off the stick brings the stick to it. right thumb: the vacuum.
const stick = $('stick'), nub = stick.querySelector('i');
let sid = null, sx = 0, sy = 0;
const lit = () => { for (const [k, on] of [['l', pad.x < 0], ['r', pad.x > 0], ['u', pad.up], ['d', pad.down]]) stick.querySelector('.' + k).classList.toggle('on', on); };
const read = () => { pad.x = thumb?.x || 0; pad.up = !!thumb?.up; pad.down = !!thumb?.down; lit(); };
function feel(e, how) {
  const x = e.clientX - sx, y = sy - e.clientY, R = stick.offsetWidth;
  if (how === 'press') thumb = new Thumb(R, 46);
  thumb[how](x, y, performance.now()); read();
  const k = Math.min(1, (R * 0.3) / (Math.hypot(x, y) || 1)); nub.style.transform = `translate(${x * k}px,${-y * k}px)`;
}
function letGo() { sid = null; thumb = null; pad.beam = false; $('vac').classList.remove('on'); rest(); }
function rest() { read(); nub.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; }
$('zone').addEventListener('pointerdown', (e) => {
  if (sid !== null) return;
  sid = e.pointerId; try { $('zone').setPointerCapture(sid); } catch { /* fine */ }
  const r = stick.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2;
  if (Math.hypot(e.clientX - sx, e.clientY - sy) > r.width / 2 + 14) { sx = e.clientX; sy = e.clientY; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; }
  stick.classList.add('on'); feel(e, 'press'); e.preventDefault();
});
$('zone').addEventListener('pointermove', (e) => { if (e.pointerId === sid && thumb) feel(e, 'move'); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('zone').addEventListener(t, (e) => { if (e.pointerId === sid) { sid = null; thumb = null; rest(); } });
{
  const b = $('vac');
  b.addEventListener('pointerdown', (e) => { try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } pad.beam = true; b.classList.add('on'); e.preventDefault(); });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { pad.beam = false; b.classList.remove('on'); });
}
addEventListener('contextmenu', (e) => e.preventDefault());

// ---------------------------------------------------------------- screens
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
function demo() {
  players = 1;
  const l = Q.has('level') && !demo.n ? pick : 1 + Math.floor(Math.random() * 10);
  demo.n = 1;
  game = new Game({ land: wide(), level: l, stage: 1 + Math.floor(Math.random() * 3) }); game.setState('play');
  bots = [new Bot(game)]; view.map = null; resize();
}
function title() {
  mode = 'title'; paused = false; A.beam(false); A.setTune(null);
  demo(); for (const s of ['end', 'cont', 'pause', 'hud', 'word', 'bossbar', 'controls']) show(s, false);
  show('title'); picker(); $('best').textContent = best ? `BEST ${best.toLocaleString()}` : '';
}
function picker() {
  $('pick').classList.toggle('hidden', reached < 2);
  $('place').textContent = `${pick} · ${LEVELS[pick - 1].name}`; $('prev').disabled = pick <= 1; $('nextl').disabled = pick >= reached;
}
function start(n) {
  A.unlockAudio(); document.activeElement?.blur(); keys.clear();
  players = n; bots = []; mode = 'play'; paused = false;
  game = new Game({ land: wide(), players: n, level: pick, stage: Math.max(1, Math.min(STAGES, +Q.get('stage') || 1)) });
  view.map = null; resize();
  show('title', false); show('end', false); show('hud'); show('word'); show('controls', touch); show('p2', n === 2);
  shown = {};
}
function pause(p) {
  if (mode !== 'play' || game.state === 'continue' && p) return;
  paused = p; show('pause', p); A.beam(false); p ? A.suspendAudio() : A.resumeAudio();
}
// music and game sounds switch off separately, in the corner or on the pause screen
function flip(k) { A.unlockAudio(); if (paused) A.suspendAudio(); A.setSound(k, !A.sound[k]); store.set(k, A.sound[k] ? '1' : '0'); switches(); }
function switches() {
  for (const b of document.querySelectorAll('[data-sound]')) {
    const on = A.sound[b.dataset.sound];
    b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on);
    const t = b.querySelector('b'); if (t) t.textContent = on ? 'ON' : 'OFF';
  }
}
function coin() { game.insertCoin(); show('cont', false); keys.clear(); }
let endT = 0;
function finish(won) {
  mode = 'end'; endT = 0; A.beam(false); A.setTune(null);
  const s = game.score, nb = s > best; if (nb) { best = s; store.set('best', best); }
  $('endhead').textContent = won ? 'WORLD SAVED!' : 'GAME OVER';
  $('endtext').textContent = won ? 'All ten places are clean.' : `You reached ${LEVELS[game.level - 1].name}, stage ${game.stage}.`;
  $('final').textContent = s.toLocaleString(); $('newbest').textContent = nb && s ? 'NEW BEST' : '';
  $('coins').textContent = game.credits ? `${game.credits} extra credit${game.credits > 1 ? 's' : ''} used` : '';
  show('cont', false); show('end'); show('controls', false); show('bossbar', false);
}
$('one').onclick = () => start(1); $('two').onclick = () => start(2); show('two', !touch);
$('prev').onclick = () => { pick = clampLevel(pick - 1); picker(); }; $('nextl').onclick = () => { pick = Math.min(reached, pick + 1); picker(); };
$('pbtn').onclick = () => { pause(!paused); $('pbtn').blur(); };
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = () => { flip(b.dataset.sound); b.blur(); };
$('resume').onclick = () => pause(false); $('quit').onclick = () => { A.resumeAudio(); title(); };
$('coin').onclick = coin; $('again').onclick = title;
switches();
// phones keep a hidden page's sound playing, so go quiet when hidden
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); A.suspendAudio(); } else if (!paused) A.resumeAudio(); });
addEventListener('pagehide', () => A.suspendAudio());

// ---------------------------------------------------------------- score display
$('word').innerHTML = [...WORD].map((c, i) => `<i${i === 3 ? ' class="gap"' : ''}>${c}</i>`).join('');
const slots = [...$('word').children];
$('route').innerHTML = LEVELS.map(() => '<i></i>').join('');
let shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() {
  const w = game.w, t = Math.max(0, Math.ceil(w.time));
  game.players.forEach((p, i) => { put('s' + (i + 1), p.score.toLocaleString()); put('l' + (i + 1), p.out ? 'OUT' : '♥'.repeat(Math.min(5, Math.max(0, p.lives))) + (p.lives > 5 ? '+' + (p.lives - 5) : '')); const up = ['range', 'power', 'speed'].map((k) => p[k]); put('u' + (i + 1), ['BEAM', 'POWER', 'SPEED'].map((n, k) => (up[k] ? `${n} ${up[k]}` : '')).filter(Boolean).join(' · ')); });
  put('where', w.bonus ? 'BONUS LEVEL' : `${LEVELS[game.level - 1].name} ${game.level}-${game.stage}`);
  put('time', w.vampire ? 'RUN!' : String(t)); $('time').classList.toggle('red', w.hurry);
  const word = game.word.map((v) => +v).join('');
  if (shown.word !== word) { shown.word = word; game.word.forEach((v, i) => slots[i].classList.toggle('got', v)); }
  const b = w.boss; show('bossbar', !!b);
  if (b) { put('bossname', BOSSES[b.kind].name); $('bossfill').style.width = (100 * b.hp) / b.max + '%'; }
  const p = game.players[0], n = p.load.length; put('vacn', n ? String(n) : ''); $('vac').style.setProperty('--h', n ? Math.min(1, p.hold / HOLD_MAX) : 0);
}
function banner(big, small = '', cls = '', route = 0) {
  const b = $('banner'); $('big').textContent = big; $('small').textContent = small;
  b.className = cls; void b.offsetWidth; b.classList.add('show');
  $('route').classList.toggle('hidden', !route); [...$('route').children].forEach((d, i) => { d.className = i + 1 < route ? 'done' : i + 1 === route ? 'now' : ''; });
}
const pops = Array.from({ length: 14 }, () => { const d = document.createElement('div'); d.className = 'pop'; $('pops').append(d); return d; }); let pi = 0;
function popup(x, y, text, cls = '') { const d = pops[pi++ % pops.length], [a, b] = view.toScreen(x, y); d.textContent = text; d.style.left = a + 'px'; d.style.top = b + 'px'; d.className = 'pop ' + cls; void d.offsetWidth; d.classList.add('go'); }

function handle(e) {
  view.react(e);
  if (mode !== 'play') return;
  A.play(e);
  const name = LEVELS[game.level - 1].name;
  switch (e.type) {
    case 'stage':
      if (e.newLevel) { banner(name, 'LET’S CLEAN UP!', 'level', game.level); A.shout(); if (game.level > reached) { reached = pick = game.level; store.set('reached', reached); } }
      else if (e.boss) banner(BOSSES[game.boss.kind].name, `STAGE ${game.level}-${game.stage}`, 'red');
      else banner(`STAGE ${game.level}-${game.stage}`, name);
      if (e.newLevel && e.boss) $('small').textContent = 'LET’S CLEAN UP! · ' + BOSSES[game.boss.kind].name;
      break;
    case 'clear': banner('CLEAN!', `TIME BONUS ${e.bonus.toLocaleString()}`, 'gold'); break;
    case 'points': popup(e.x, e.y, e.pts.toLocaleString(), e.pts >= 2000 ? 'big' : ''); break;
    case 'power': popup(e.x, e.y + 1, { range: 'LONGER BEAM!', power: 'MORE POWER', speed: 'FASTER' }[e.kind], 'big'); break;
    case 'life': popup(e.x, e.y + 1, '1UP', 'big'); break;
    case 'letter': popup(e.x, e.y, e.slot >= 0 ? e.letter : '500', 'big'); break;
    case 'warn': popup(e.p.x, e.p.y + 2.2, 'LET GO!', 'red'); break;
    case 'hurry': banner('HURRY UP!', '', 'red'); break;
    case 'vampire': banner('THE VAMPIRE IS HERE', 'NOTHING CAN HURT IT', 'red'); break;
    case 'bonus': banner('POP PALOOZA!', 'GRAB EVERYTHING BEFORE TIME RUNS OUT', 'gold'); break;
    case 'bonusEnd': banner(e.perfect ? 'PERFECT!' : 'BONUS OVER', e.perfect ? '10,000 POINTS' : '', e.perfect ? 'gold' : ''); break;
    case 'continue': A.beam(false); show('cont'); break;
    case 'coin': banner('GO!', ''); break;
    case 'won': case 'over': finish(e.type === 'won'); break;
  }
}

// ---------------------------------------------------------------- the loop
let last = 0, acc = 0, slow = 0, frames = 0, demoT = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0; last = now;
  const dt = Math.min(0.05, raw);
  tune(raw);
  if (!paused) {
    acc = Math.min(acc + dt, 0.07);
    while (acc >= STEP) {
      acc -= STEP;
      game.update(STEP, mode === 'play' ? inputs() : bots.map((b) => b.think(STEP)));
      const ev = game.events.splice(0); for (const e of ev) handle(e);
    }
    endT += dt;
    if (mode !== 'play') { demoT += dt; if (mode === 'title' && (demoT > 26 || !['play', 'clear', 'intro'].includes(game.state))) { demoT = 0; demo(); } }
    view.draw(game, dt);
  }
  if (mode === 'play') {
    hud();
    if (game.state === 'continue') put('count', String(Math.max(0, Math.ceil(10 - game.st))));
    const on = game.players.find((p) => p.beam && !p.dead);
    A.beam(!!on && !paused, on?.load.length);
    A.setTune(game.w.bonus ? 11 : game.w.boss ? 'boss' : game.level);
    if (!paused) A.tickMusic(game.w.hurry);
  }
}
// if the phone can't keep up, draw fewer pixels, then drop the shadows
function tune(raw) {
  if (raw <= 0 || raw > 0.25 || paused) return;
  frames++; slow += raw > 0.024 ? 1 : 0;
  if (frames >= 120) { if (slow > 60) { if (view.pr > 1) { view.pr = Math.max(1, view.pr - 0.5); view.resize(innerWidth, innerHeight, game.w.map); } else if (view.r.shadowMap.enabled) { view.sun.castShadow = false; view.r.shadowMap.enabled = false; view.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } } frames = slow = 0; }
}
async function boot() {
  await Promise.race([document.fonts.load('40px Bungee', 'POALZ').catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
  try { view = new View($('game')); } catch { $('nogl').classList.remove('hidden'); return; }
  title();
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
  if (Q.has('test')) window.pop = { get game() { return game; }, view, Bot, start, get mode() { return mode; } };
  requestAnimationFrame(frame);
}
boot();
