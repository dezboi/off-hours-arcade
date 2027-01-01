// The test ride: draws what rules.js decides, and reads the thumb or the keys.
import * as THREE from '../lib/three.module.min.js';
import { SIGNS, COLORS, shape } from './signs.js';
import { SIGNS_OUT, FIRST } from './streets.js';
import { Sight, Kid, Creature, steady } from './rules.js';
import { scenery, rider, view, dim } from './scenery.js';
const $ = (i) => document.getElementById(i), canvas = $('c'), gl = new THREE.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1400), TILT = 0.72, S = Math.SQRT1_2, BIG = 2.6 / 12; // the signs are drawn well over life size, like the kid
scene.background = new THREE.Color(0x20242c); scene.add(new THREE.HemisphereLight(0xe3ebff, 0x95886f, 1.7)); const sun = new THREE.DirectionalLight(0xffe9c9, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.25; scene.add(sun, sun.target);
const sight = new Sight(), figs = []; let kid, it, peek = false, on = false, cx, cz;
const begin = () => { kid = new Kid(); it = new Creature(); cx = kid.x; cz = kid.z; for (const f of figs) f.o = 0; };
function figure(s, live) { const m = new THREE.Mesh(shape(SIGNS.find((q) => q.id === s.id)), new THREE.MeshStandardMaterial({ color: COLORS[s.color], roughness: 0.5, transparent: true })); m.scale.setScalar(BIG); m.castShadow = m.receiveShadow = true; m.position.set(s.x, 0.05, s.z); m.rotation.y = -(live ? s.a : s.a + Math.PI); scene.add(m); figs.push({ m, s, live, o: 0 }); }

// Thumb: put it down anywhere and push the way to go. Keys: left and right steer, up pedals, down brakes, space looks back.
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let back = false;
canvas.addEventListener('pointerdown', (e) => { if (stick.id !== null) return; canvas.setPointerCapture(e.pointerId); Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; $('stick').firstChild.style.transform = ''; });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== stick.id) return; const x = e.clientX - stick.x, y = e.clientY - stick.y, l = Math.hypot(x, y), k = l > 50 ? 50 / l : 1; stick.dx = x * k / 50; stick.dy = y * k / 50; $('stick').firstChild.style.transform = `translate(${x * k}px,${y * k}px)`; });
const drop = (e) => { if (e && e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dy = 0; $('stick').style.display = 'none'; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, drop);
$('back').addEventListener('pointerdown', (e) => { back = true; e.target.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('back').addEventListener(t, () => { back = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (/^Arrow|^ $/.test(e.key)) { e.preventDefault(); keys.add(e.key); } }); addEventListener('keyup', (e) => { keys.delete(e.key); if (e.key === ' ') e.preventDefault(); });
const quiet = () => { keys.clear(); back = false; drop(); }; addEventListener('blur', quiet); document.addEventListener('visibilitychange', quiet);
$('again').onclick = (e) => { begin(); e.currentTarget.blur(); }; $('peek').onclick = (e) => { peek = !peek; e.currentTarget.setAttribute('aria-pressed', peek); e.currentTarget.blur(); };
function wish() {
  const o = { back: back || keys.has(' '), go: 0, want: kid.h }, l = Math.hypot(stick.dx, stick.dy);
  if (l > 0.18) { const r = stick.dx, u = -stick.dy / Math.sin(TILT); o.want = steady(kid, Math.atan2(-r * S - u * S, r * S - u * S)); o.go = Math.min(1, 0.35 + l * 0.7); } // the thumb points on the screen; this turns it into a way on the ground
  else if (keys.size) { const t = keys.has('ArrowRight') - keys.has('ArrowLeft'); o.want = kid.h + t * (0.3 + 0.35 * !!kid.v); o.go = keys.has('ArrowUp') ? 1 : keys.has('ArrowDown') ? 0 : t ? 0.4 : 0; }
  return o;
}

function live(dt) { kid.step(dt, wish(), it.seen ? [...SIGNS_OUT, it] : SIGNS_OUT); sight.aim(kid.x, kid.z, kid.h + kid.look); it.step(dt, kid, sight); }
const bike = rider(); let last = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!on || document.hidden) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, px = Math.min(devicePixelRatio, 2); if (canvas.width !== Math.floor(w * px) || canvas.height !== Math.floor(h * px)) { gl.setPixelRatio(px); gl.setSize(w, h, false); }
  live(dt); const a = kid.h + kid.look;
  view.rays.value.image.data.set(sight.sweep()); view.rays.value.needsUpdate = true; view.eye.value.set(kid.x, kid.z, a); bike.pose(kid);
  for (const f of figs) { if (f.live) { f.m.position.set(it.x, 0.05, it.z); f.m.rotation.y = -it.a; } const seen = f.live ? it.seen && sight.figure(it.x, it.z) : sight.figure(f.s.x, f.s.z), to = seen ? 1 : f.live && peek ? 0.35 : 0; f.o += Math.max(-dt * 5, Math.min(dt * 7, to - f.o)); f.m.visible = f.o > 0.01; f.m.material.opacity = f.o; f.m.material.depthWrite = f.o > 0.5; f.m.castShadow = f.o > 0.6; }
  const tall = Math.max(104, 66 * h / w), wide = tall * w / h, lead = Math.min(17, wide * 0.25), k = Math.min(1, dt * 2.6); cx += (kid.x + Math.cos(a) * lead - cx) * k; cz += (kid.z + Math.sin(a) * lead - cz) * k;
  cam.left = -wide / 2; cam.right = wide / 2; cam.top = tall / 2; cam.bottom = -tall / 2; cam.updateProjectionMatrix(); cam.position.set(cx + Math.cos(TILT) * S * 600, Math.sin(TILT) * 600, cz + Math.cos(TILT) * S * 600); cam.lookAt(cx, 0, cz);
  const R = Math.max(tall, wide) * 0.78, q = sun.shadow.camera; sun.target.position.set(cx, 0, cz); sun.position.set(cx + 150, 230, cz + 55); q.left = q.bottom = -R; q.right = q.top = R; q.far = 600; q.updateProjectionMatrix(); gl.render(scene, cam);
}
begin(); scenery(scene); scene.add(bike); requestAnimationFrame(frame);
const todo = [...new Set([FIRST, ...SIGNS_OUT].map((s) => s.id))], total = todo.length; // mold the figures one at a time, so the page can say how it is going
const next = () => { const id = todo.shift(); if (id) { shape(SIGNS.find((s) => s.id === id)); $('note').textContent = `Setting out the signs… ${total - todo.length} of ${total}`; setTimeout(next, 20); return; }
  for (const s of SIGNS_OUT) figure(s); figure(FIRST, true); on = true; $('note').textContent = matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to ride. Hold Look back to check behind you.' : 'Arrow keys to steer and pedal. Hold the space bar to look back.'; setTimeout(() => { $('note').style.opacity = 0; }, 9000); window.ride = { get kid() { return kid; }, get it() { return it; }, skip(until, most = 40) { for (let t = 0; t < most; t += 1 / 60) { live(1 / 60); if (until(kid, it)) { cx = kid.x; cz = kid.z; return t; } } return -1; } }; };
setTimeout(next, 30);
