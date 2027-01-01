// The test ride: draws what rules.js decides, and reads the thumb or the keys.
import * as THREE from '../lib/three.module.min.js';
import { SIGNS, COLORS, shape } from './signs.js';
import { toy } from './toys.js';
import { SIGNS_OUT, TOYS, FIRST, STOPS, STORE, TOLD, MADE_UP, build, real } from './streets.js';
import { Sight, Kid, Creature, Ball, Errand, steady } from './rules.js';
import { Crowd, Neighbors } from './people.js';
import { Warning } from './sound.js';
import { SAMPLES } from './samples.js';
import { lookUp, whereAmI } from './osm.js';
import { scenery, rider, someone, chairs, view, dim } from './scenery.js';
const $ = (i) => document.getElementById(i), canvas = $('c'), gl = new THREE.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1400), TILT = 0.72, S = Math.SQRT1_2, BIG = 2.6 / 12; // the signs are drawn well over life size, like the kid
scene.background = new THREE.Color(0x20242c); scene.add(new THREE.HemisphereLight(0xe3ebff, 0x95886f, 1.7)); const sun = new THREE.DirectionalLight(0xffe9c9, 2.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.25; scene.add(sun, sun.target);
const sight = new Sight(), figs = []; let town = null, crowd, nb, folk = [], others = [], toys = [], firm = [], ending = 0, waiting = true, errand, kid, it, peek = false, on = false, cx, cz;
const begin = () => { clearTimeout(ending); ending = 0; $('over').className = ''; errand = new Errand(STOPS); nb = new Neighbors(); others.forEach((o, i) => { const g = nb.groups[o.i]; o.g = g; o.p = g.who[o.j]; o.o = 0; o.m.take(o.p); }); kid = new Kid(); it = new Creature(Math.floor(Math.random() * 30)); cx = kid.x; cz = kid.z; for (const f of figs) f.o = 0; for (const b of toys) Object.assign(b, { x: b.s.x, z: b.s.z, vx: 0, vz: 0 }); };
function figure(s, live) { const m = new THREE.Mesh(shape(SIGNS.find((q) => q.id === s.id)), new THREE.MeshStandardMaterial({ color: COLORS[s.color], roughness: 0.5, transparent: true })); m.scale.setScalar(BIG); m.castShadow = m.receiveShadow = true; m.position.set(s.x, 0.05, s.z); m.rotation.y = -(live ? s.a : s.a + Math.PI); town.add(m); figs.push({ m, s, live, o: 0 }); }
function lay(b) { const m = new THREE.Mesh(toy(b.s.id, b.s.look), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, transparent: true })); m.scale.setScalar(BIG); m.castShadow = m.receiveShadow = true; m.rotation.y = -b.s.a; m.position.set(b.x, 0.05, b.z); town.add(m); if (b.step) { m.geometry = m.geometry.clone().translate(0, -5, 0); m.position.y = 5 * BIG; } figs.push({ m, s: b.s, b, o: 0 }); }
const axle = new THREE.Vector3(), balls = new Map(); // the balls the neighbors' children throw

// Thumb: put it down anywhere and push the way to go; two fingers zoom. Keys: the arrows (or W A S D) go that way on the screen, space looks back, + and - zoom.
const keys = new Set(), stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let back = false, pedaling = false;
const fingers = new Map(); let gap = 0, zoom = 1; try { zoom = +localStorage.getItem('ride-zoom') || 1; } catch { /* no storage here */ }
const zoomTo = (z) => { zoom = Math.max(0.8, Math.min(3, z)); try { localStorage.setItem('ride-zoom', zoom); } catch { /* no storage here */ } };
$('in').onclick = (e) => { zoomTo(zoom * 1.25); e.currentTarget.blur(); }; $('out').onclick = (e) => { zoomTo(zoom / 1.25); e.currentTarget.blur(); }; canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
const apart = () => { const [p, q] = [...fingers.values()]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
addEventListener('pointerdown', () => window.focus()); // on a page inside another page the keys only arrive once this one has been touched
canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { drop(); gap = apart(); return; } if (stick.id !== null) return; canvas.setPointerCapture(e.pointerId); Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; $('stick').firstChild.style.transform = ''; });
canvas.addEventListener('pointermove', (e) => { if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const g = apart(); if (gap) zoomTo(zoom * g / gap); gap = g; return; } if (e.pointerId !== stick.id) return; const x = e.clientX - stick.x, y = e.clientY - stick.y, l = Math.hypot(x, y), k = l > 50 ? 50 / l : 1; stick.dx = x * k / 50; stick.dy = y * k / 50; $('stick').firstChild.style.transform = `translate(${x * k}px,${y * k}px)`; });
const drop = (e) => { if (e) fingers.delete(e.pointerId); if (e && e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dy = 0; $('stick').style.display = 'none'; }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, drop);
$('back').addEventListener('pointerdown', (e) => { back = true; e.target.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('back').addEventListener(t, () => { back = false; }); addEventListener('contextmenu', (e) => e.preventDefault());
const KEY = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'back' };
addEventListener('keydown', (e) => { if (/INPUT|SELECT/.test(e.target.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (KEY[e.code]) { e.preventDefault(); keys.add(KEY[e.code]); } if (e.key === '+' || e.key === '=') zoomTo(zoom * 1.25); if (e.key === '-') zoomTo(zoom / 1.25); }); addEventListener('keyup', (e) => { keys.delete(KEY[e.code]); if (e.code === 'Space') e.preventDefault(); });
const quiet = () => { keys.clear(); fingers.clear(); back = false; drop(); }; addEventListener('blur', quiet); document.addEventListener('visibilitychange', quiet);
$('again').onclick = (e) => { e.currentTarget.blur(); tell(); }; $('peek').onclick = (e) => { peek = !peek; e.currentTarget.setAttribute('aria-pressed', peek); e.currentTarget.blur(); };
function wish() {
  const o = { back: back || keys.has('back'), go: 0, want: kid.h }, kx = keys.has('right') - keys.has('left'), ky = keys.has('down') - keys.has('up'), byKey = !!(kx || ky), dx = byKey ? kx : stick.dx, dy = byKey ? ky * (kx ? 0.66 : 1) : stick.dy, l = Math.hypot(dx, dy);
  if (l > 0.18) { const r = dx, u = -dy / Math.sin(TILT); o.want = steady(kid, Math.atan2(-r * S - u * S, r * S - u * S), byKey && !(kx && ky)); o.go = Math.min(1, 0.35 + l * 0.7); } // the thumb points on the screen; this turns it into a way on the ground
  pedaling = o.go > 0 && kid.v > 1; return o;
}

// The ride ends: one flash, with what was behind you in it, then a slow fade to black. Only ever one flash, and none for people who ask for less motion.
function end() { quiet(); $('said').textContent = 'The ride ends here.'; $('retry').textContent = 'Ride again'; const d = Math.hypot(it.x - kid.x, it.z - kid.z) || 1; it.x = kid.x + (it.x - kid.x) / d * 4.5; it.z = kid.z + (it.z - kid.z) / d * 4.5; it.a = Math.atan2(kid.z - it.z, kid.x - it.x);
  warning.sting(); $('over').className = 'flash'; ending = setTimeout(() => { $('over').className = 'dark'; ending = setTimeout(() => { $('over').className = 'dark done'; $('retry').focus(); }, 2500); }, 750); }
function home() { quiet(); $('said').textContent = 'You made it home.'; $('retry').textContent = 'Ride again'; $('over').className = 'home done'; ending = setTimeout(() => $('retry').focus(), 1200); }
$('retry').onclick = (e) => { e.currentTarget.blur(); if (!waiting) { tell(); return; } waiting = false; $('pick').hidden = true; warning.start(); $('over').className = ''; if (!hinted) { hinted = true; $('note').style.opacity = 1; setTimeout(() => { $('note').style.opacity = 0; }, 9000); } };
// Each ride opens with the kid being told the errand. Nothing moves until the button is pressed.
function tell() { begin(); quiet(); warning.hush(); waiting = true; $('pick').hidden = false; $('said').textContent = TOLD; $('retry').textContent = 'Start riding'; $('over').className = 'home done'; $('retry').focus(); }
function live(dt) { if (waiting) { sight.aim(kid.x, kid.z, kid.h); it.seen = sight.figure(it.x, it.z); errand.look(kid); return; } if (it.caught) { if (!ending) end(); return; } if (errand.done) { if (!ending) home(); return; } errand.step(kid); kid.goal = errand.stop; crowd.step(dt, kid); kid.step(dt, wish(), [...firm, ...crowd.blocks, ...nb.blocks, ...(it.seen ? [it] : [])]); for (const b of toys) if (b.step) b.rolled = (b.rolled || 0) + b.step(dt, kid); sight.aim(kid.x, kid.z, kid.h + kid.look); nb.step(dt, kid, sight, it, errand.i > 0); it.company = nb.company; it.step(dt, kid, sight); }
// The arrow lies on the ground ahead of the kid and points straight at the next stop, which has a ring and a marker over it. Neither is ever dimmed.
const gold = new THREE.MeshBasicMaterial({ color: 0xffd02e }), ink = new THREE.MeshBasicMaterial({ color: 0x17181a }), arrow = new THREE.Group(), mark = new THREE.Group(), drop3 = new THREE.Group();
{ const p = (k) => new THREE.ShapeGeometry(new THREE.Shape([[2.6 + k * 1.5, 0], [-0.4 - k * 0.3, 2.3 + k * 1.3], [-0.4 - k * 0.3, 0.85 + k], [-2.6 - k, 0.85 + k], [-2.6 - k, -0.85 - k], [-0.4 - k * 0.3, -0.85 - k], [-0.4 - k * 0.3, -2.3 - k * 1.3]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2); const a = new THREE.Mesh(p(0.4), ink), b = new THREE.Mesh(p(0), gold); b.position.y = 0.1; arrow.add(a, b);
  const r = new THREE.Mesh(new THREE.RingGeometry(8.2, 9.6, 40).rotateX(-Math.PI / 2), gold); r.position.y = 0.3; const c = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.4, 4).rotateX(Math.PI), gold), e = new THREE.Mesh(new THREE.ConeGeometry(3.1, 5.6, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0x17181a, side: THREE.BackSide })); drop3.add(c, e); mark.add(r, drop3); scene.add(arrow, mark); }
const warning = new Warning(), sayIt = () => { $('sound').textContent = warning.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', !warning.on); }; sayIt(); $('sound').onclick = (e) => { warning.toggle(); sayIt(); e.currentTarget.blur(); };
let hinted = false; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let told = '';
function guide(now) { const s = errand.stop; arrow.visible = !!s && !it.caught && errand.far > 24; mark.visible = !!s; const say = s ? `To ${s.name}: ${Math.max(10, Math.round(errand.far / 10) * 10)} ft` : ''; if (say !== told) $('goal').textContent = told = say.replace('To home', 'Home'); told = say; if (!s) return;
  arrow.position.set(kid.x + Math.cos(errand.way) * 9.5, 0.4, kid.z + Math.sin(errand.way) * 9.5); arrow.rotation.y = -errand.way; mark.position.set(s.x, 0, s.z); drop3.position.y = 11 + (calm ? 0 : Math.sin(now / 300)); }
const bike = rider(); let last = 0, near = zoom;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!on || document.hidden) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, px = Math.min(devicePixelRatio, 2); if (canvas.width !== Math.floor(w * px) || canvas.height !== Math.floor(h * px)) { gl.setPixelRatio(px); gl.setSize(w, h, false); }
  live(dt); const a = kid.h + kid.look;
  view.rays.value.image.data.set(sight.sweep()); view.rays.value.needsUpdate = true; view.eye.value.set(kid.x, kid.z, a); bike.pose(kid); guide(now); const riding = !waiting && !it.caught && !errand.done; warning.squeak(kid.rolled, riding && pedaling); warning.chain(kid.v, riding && pedaling); if (riding) warning.step(dt, it, Math.hypot(it.x - kid.x, it.z - kid.z));
  for (const o of others) { const to = o.g.here && sight.figure(o.p.x, o.p.z) ? 1 : 0; o.o += Math.max(-dt * 5, Math.min(dt * 7, to - o.o)); o.skin.opacity = o.o; o.skin.depthWrite = o.o > 0.5; if (o.o > 0.01) { o.p.up = o.g.kind === 'catch' && o.g.here; o.m.pose(); } o.m.visible = o.o > 0.01; if (o.shade !== o.o > 0.6) { o.shade = o.o > 0.6; o.m.traverse((q) => { q.castShadow = o.shade; }); } }
  for (const g of nb.groups) if (g.ball) { const b = balls.get(nb.groups.indexOf(g)); b.o += Math.max(-dt * 5, Math.min(dt * 7, (sight.figure(g.ball.x, g.ball.z) ? 1 : 0) - b.o)); b.m.position.set(g.ball.x, g.ball.y + 5 * BIG, g.ball.z); b.m.material.opacity = b.o; b.m.visible = b.o > 0.01; }
  for (const p of folk) p.pose(); warning.street(waiting || it.caught || errand.done ? 1e9 : nb.far(kid)); warning.store(waiting || it.caught || errand.done ? 1e9 : Math.hypot(STORE.front.x - kid.x, STORE.front.z - kid.z));
  for (const f of figs) { if (f.live) { f.m.position.set(it.x, 0.05, it.z); f.m.rotation.y = -it.a; } if (f.b?.rolled) { const b = f.b; f.m.position.x = b.x; f.m.position.z = b.z; if (b.vx || b.vz) f.m.rotateOnWorldAxis(axle.set(b.vz, 0, -b.vx).normalize(), b.rolled / (5 * BIG)); b.rolled = 0; } else if (f.b) { f.m.position.x = f.b.x; f.m.position.z = f.b.z; }
    const seen = f.live ? it.caught || it.seen && sight.figure(it.x, it.z) : sight.figure(f.b?.x ?? f.s.x, f.b?.z ?? f.s.z), to = seen ? 1 : f.live && peek ? 0.35 : 0; f.o += Math.max(-dt * 5, Math.min(dt * 7, to - f.o)); f.m.visible = f.o > 0.01; f.m.material.opacity = f.o; f.m.material.depthWrite = f.o > 0.5; f.m.castShadow = f.o > 0.6; }
  near += (zoom - near) * Math.min(1, dt * 9); const tall = Math.max(104, 66 * h / w) / near, wide = tall * w / h, lead = Math.min(17, wide * 0.25), k = Math.min(1, dt * 2.6); cx += (kid.x + Math.cos(a) * lead - cx) * k; cz += (kid.z + Math.sin(a) * lead - cz) * k;
  cam.left = -wide / 2; cam.right = wide / 2; cam.top = tall / 2; cam.bottom = -tall / 2; cam.updateProjectionMatrix(); cam.position.set(cx + Math.cos(TILT) * S * 600, Math.sin(TILT) * 600, cz + Math.cos(TILT) * S * 600); cam.lookAt(cx, 0, cz);
  const R = Math.max(tall, wide) * 0.78, q = sun.shadow.camera; sun.target.position.set(cx, 0, cz); sun.position.set(cx + 150, 230, cz + 55); q.left = q.bottom = -R; q.right = q.top = R; q.far = 600; q.updateProjectionMatrix(); gl.render(scene, cam);
}
// Sets the whole neighborhood out again, for other streets.
function setOut() {
  if (town) { scene.remove(town); town.traverse((o) => { if (o.userData.own) o.geometry?.dispose(); o.material?.dispose(); }); } town = new THREE.Group(); scenery(town); town.traverse((o) => { o.userData.own = true; }); scene.add(town); figs.length = 0; crowd = new Crowd(); folk = crowd.all.map((p) => { const m = someone(p); town.add(m); m.traverse((o) => { o.userData.own = true; }); return m; });
  nb = new Neighbors(); balls.clear(); others = nb.groups.flatMap((g, i) => g.who.map((p, j) => { const skin = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0 }), m = someone(p, skin); m.visible = false; town.add(m); m.traverse((o) => { o.userData.own = true; }); return { i, j, g, p, m, skin, o: 0 }; }));
  nb.groups.forEach((g, i) => { if (!g.ball) return; const m = new THREE.Mesh(toy('ball', i).clone().translate(0, -5, 0), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, transparent: true })); m.scale.setScalar(BIG); m.castShadow = true; m.userData.own = true; town.add(m); balls.set(i, { m, o: 0 }); }); chairs(town, nb.groups.filter((g) => g.kind === 'porch').flatMap((g) => g.who)); town.children.at(-1).userData.own = true;
  toys = TOYS.map((s) => (s.id === 'ball' ? new Ball(s) : { s, x: s.x, z: s.z })); firm = [...SIGNS_OUT, ...TOYS.filter((t) => t.id === 'tricycle')]; for (const s of SIGNS_OUT) figure(s); for (const b of toys) lay(b); figure(FIRST, true); $('credit').hidden = !real;
}
// Where to ride: the made-up streets, a saved real place, the streets around a ZIP code, or the streets around the player.
const where = $('where'), zip = $('zip'), SAVED = 'ride-my-streets', HERE = 'off-hour-studios.com/bike', WHY = { boxed: `Looking up streets only works on the website: ${HERE}`, place: 'This page is not allowed to see your location. Turn location on for your browser, or enter a ZIP code.', spot: 'Your device could not work out where you are. Enter a ZIP code instead.', zip: 'There is no such US ZIP code. It should look like 60634 or 60634-1234.', offline: 'Could not reach the map service. Check your connection and try again.', busy: 'The map service is busy. Try again in a minute.', few: 'There are not enough streets around there to ride.' }; let chosen = 'made', current = MADE_UP;
where.innerHTML = `<option value="made">Made-up streets</option>${SAMPLES.map((s, i) => `<option value="${i}">${s.name}</option>`).join('')}<option value="zip">A ZIP code</option><option value="mine">Where I am now</option>`;
async function ride(at) {
  const busy = (b) => { for (const o of [$('retry'), where, zip, $('find')]) o.disabled = b; }, tag = at === 'zip' ? zip.value.replace(/\D/g, '').slice(0, 5) : at; let map = at === 'made' ? MADE_UP : SAMPLES[at]?.map, trouble = ''; busy(true);
  if (at === 'mine' || at === 'zip') {
    $('said').textContent = 'Looking up the streets…';
    try { if (self !== top) throw new Error('boxed'); const p = at === 'mine' ? await whereAmI() : (await import('./zips.js')).findZip(zip.value); if (!p) throw new Error('zip'); map = await lookUp(...p, build); try { localStorage.setItem(SAVED, JSON.stringify({ tag, map })); } catch { /* no room */ } }
    catch (e) { trouble = WHY[e.message] ?? WHY.offline; try { const old = JSON.parse(localStorage.getItem(SAVED)); if (old?.tag === tag && build(old.map)) { map = old.map; trouble = ''; } } catch { /* none kept */ } } // last time's streets still work with no connection
  }
  if (map && build(map)) { chosen = at; current = map; } else { trouble ||= WHY.few; build(current); if (at !== 'zip') where.value = chosen; if (trouble === WHY.place || trouble === WHY.spot) where.value = 'zip'; }
  busy(false); $('byzip').hidden = where.value !== 'zip'; setOut(); tell(); if (trouble) $('said').textContent = trouble;
}
where.onchange = () => { $('byzip').hidden = where.value !== 'zip'; if (where.value === 'zip') zip.focus(); else ride(where.value); };
$('byzip').onsubmit = (e) => { e.preventDefault(); zip.blur(); ride('zip'); };
scene.add(bike); requestAnimationFrame(frame);
const todo = [...new Set(['chaser', 'runner', 'diamond', 'aframe', 'greeter'])], total = todo.length + 1; // mold the figures one at a time, so the page can say how it is going
const next = () => { const id = todo.shift(); if (id) { shape(SIGNS.find((s) => s.id === id)); $('note').textContent = `Setting out the signs… ${total - todo.length} of ${total}`; setTimeout(next, 20); return; }
  setOut(); begin(); on = true; $('note').textContent = matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to ride. Hold Look back to check behind you. Pinch to zoom.' : 'Ride with the arrow keys. Hold the space bar to look back. Press + or - to zoom.'; $('note').style.opacity = 0; tell(); window.ride = { get kid() { return kid; }, get it() { return it; }, get toys() { return toys; }, get errand() { return errand; }, get crowd() { return crowd; }, get store() { return STORE; }, get nb() { return nb; }, skip(until, most = 40) { for (let t = 0; t < most; t += 1 / 60) { live(1 / 60); if (until(kid, it)) { cx = kid.x; cz = kid.z; return t; } } return -1; } }; };
setTimeout(next, 30);
