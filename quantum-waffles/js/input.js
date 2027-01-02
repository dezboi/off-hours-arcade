// One set of controls for a phone (a thumb pad and buttons) and a keyboard.
export const input = { x: 0, y: 0, jump: false, fire: false, act: false, hit: {}, touch: matchMedia('(pointer: coarse)').matches };
const $ = (id) => document.getElementById(id), keys = new Set(), pad = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, held = {};
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyJ: 'fire', KeyX: 'fire', KeyE: 'act', Enter: 'act', KeyC: 'act' };
const press = (n) => { if (!held[n]) input.hit[n] = true; held[n] = (held[n] || 0) + 1; }, lift = (n) => { held[n] = Math.max(0, (held[n] || 0) - 1); };
addEventListener('keydown', (e) => {
  const n = KEYS[e.code]; if (!n || e.metaKey || e.ctrlKey) return;
  if (e.target.closest && e.target.closest('.screen:not(.hidden)')) return; // menus keep their own keys
  e.preventDefault(); if (keys.has(e.code)) return; keys.add(e.code); press(n); document.body.classList.add('keys');
});
addEventListener('keyup', (e) => { if (keys.delete(e.code)) lift(KEYS[e.code]); });
export function letGo() { keys.clear(); for (const n in held) held[n] = 0; input.hit = {}; pad.id = null; pad.dx = pad.dy = 0; $('stick').classList.remove('on'); for (const b of document.querySelectorAll('#acts .down')) b.classList.remove('down'); }
addEventListener('blur', letGo);

const zone = $('zone'), stick = $('stick'), knob = $('knob'), REACH = 44;
zone.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || pad.id !== null) return;
  document.body.classList.remove('keys'); pad.id = e.pointerId; pad.x = e.clientX; pad.y = e.clientY; pad.dx = pad.dy = 0;
  try { zone.setPointerCapture(e.pointerId); } catch {}
  stick.style.left = pad.x + 'px'; stick.style.top = pad.y + 'px'; knob.style.transform = ''; stick.classList.add('on');
});
zone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pad.id) return;
  let dx = e.clientX - pad.x, dy = e.clientY - pad.y; const d = Math.hypot(dx, dy);
  if (d > REACH) { dx *= REACH / d; dy *= REACH / d; }
  pad.dx = dx / REACH; pad.dy = dy / REACH; knob.style.transform = `translate(${dx}px,${dy}px)`;
});
for (const t of ['pointerup', 'pointercancel']) zone.addEventListener(t, (e) => { if (e.pointerId !== pad.id) return; pad.id = null; pad.dx = pad.dy = 0; stick.classList.remove('on'); });
for (const n of ['jump', 'fire', 'act']) {
  const b = $(n), ids = new Set();
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (ids.has(e.pointerId)) return; ids.add(e.pointerId); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('down'); press(n); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, (e) => { if (!ids.delete(e.pointerId)) return; lift(n); if (!ids.size) b.classList.remove('down'); });
}
addEventListener('contextmenu', (e) => e.preventDefault());
export function readInput() {
  const on = (n) => (held[n] ? 1 : 0), dead = (v) => (Math.abs(v) < .22 ? 0 : v);
  input.x = on('right') - on('left') || dead(pad.dx); input.y = on('down') - on('up') || dead(pad.dy);
  input.jump = !!held.jump; input.fire = !!held.fire; input.act = !!held.act;
}
export const clearHits = () => { input.hit = {}; };
