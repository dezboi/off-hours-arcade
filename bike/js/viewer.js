// A page for looking at the disguises. It is not the game.
import * as THREE from '../lib/three.module.min.js';
import { SIGNS, COLORS, shape } from './signs.js';
const $ = (i) => document.getElementById(i), canvas = $('c'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const gl = new THREE.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000), ROAD = 0x62656b;
// A plain sky to shine in the plastic.
{ const s = new THREE.Scene(), b = (c, p, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(z, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: z > 50 ? THREE.BackSide : THREE.FrontSide })); m.position.set(...p); s.add(m); };
  b([0.5, 0.55, 0.62], [0, 0, 0], 90); b([9, 8.5, 7.5], [34, 42, 12], 9); b([0.18, 0.17, 0.16], [0, -75, 0], 70); scene.environment = new THREE.PMREMGenerator(gl).fromScene(s, 0.02).texture; scene.environmentIntensity = 0.45; }
const sun = new THREE.DirectionalLight(0xfff1dc, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.08; scene.add(sun, sun.target, new THREE.HemisphereLight(0xdfe9ff, 0x8d8172, 1.5));
const flat = (c) => new THREE.MeshLambertMaterial({ color: c }), slab = (c, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(c)); m.position.set(x, y - h / 2, z); m.receiveShadow = m.castShadow = true; return m; };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), flat(0x5d6066)); ground.receiveShadow = true; scene.add(ground); scene.background = new THREE.Color(ROAD);
const street = new THREE.Group(); scene.add(street); // curb, sidewalk and lawn behind the figure
street.add(slab(0xb9b6ae, 2400, 5, 6, 0, 5, -21)); for (let i = -14; i < 15; i++) street.add(slab(0xcbc8bf, 47, 5, 47, i * 48, 4.8, -48)); street.add(slab(0x6aa544, 2400, 6, 900, 0, 6, -522)); 
for (let i = -8; i < 9; i++) street.add(slab(0xe8dfc4, 60, 0.3, 4, i * 120, 0.3, 120));

const paint = SIGNS.map((s) => s.color), figs = []; let now = 0, view = 'close', turn = 0, tilt = 0.6155, zoom = 1, dirty = true;
try { const p = JSON.parse(localStorage.getItem('disguise-colors')); if (p?.length === 8 && p.every((c) => c in COLORS)) paint.splice(0, 8, ...p); } catch { /* no storage here */ }
function fig(i) {
  if (figs[i]) return figs[i]; const g = shape(SIGNS[i]), m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: COLORS[paint[i]], roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 })); m.castShadow = m.receiveShadow = true; scene.add(m); return (figs[i] = m);
}
$('paint').innerHTML = Object.entries(COLORS).map(([n, c]) => `<button id="p-${n}" data-c="${n}" aria-label="${n}" style="--c:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
function show() {
  $('name').textContent = view === 'all' ? 'All eight' : SIGNS[now].name;
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.v === view); for (const b of $('paint').children) b.setAttribute('aria-pressed', view !== 'all' && b.dataset.c === paint[now]);
  $('paint').style.display = view === 'all' ? 'none' : ''; $('prev').style.visibility = $('next').style.visibility = view === 'all' ? 'hidden' : 'visible'; fig(now); dirty = true;
}
function frame() {
  requestAnimationFrame(frame); const w = canvas.clientWidth, h = canvas.clientHeight, px = Math.min(devicePixelRatio, 2); if (!w || !h) return;
  if (canvas.width !== Math.floor(w * px) || canvas.height !== Math.floor(h * px)) { gl.setPixelRatio(px); gl.setSize(w, h, false); dirty = true; }
  if (!dirty) return; dirty = false;
  const all = view === 'all', low = document.querySelector('section').offsetHeight + 14, H = h - low, a = w / H, cols = a > 1.3 ? 4 : 2, rows = 8 / cols, right = [Math.SQRT1_2, -Math.SQRT1_2], back = [-Math.SQRT1_2, -Math.SQRT1_2], DX = 44, DZ = 62;
  figs.forEach((m, i) => { m.visible = all || i === now; m.rotation.y = turn; const c = i % cols - (cols - 1) / 2, r = (rows - 1) / 2 - Math.floor(i / cols); m.position.set(all ? c * DX * right[0] + r * DZ * back[0] : 0, 0, all ? c * DX * right[1] + r * DZ * back[1] : 0); });
  street.visible = !all; const s = (all ? Math.max(rows * DZ * 0.62 + 22, cols * DX / a) : view === 'game' ? 260 : Math.max(46, 46 / a)) / zoom;
  cam.left = -s * a / 2; cam.right = s * a / 2; cam.top = s / 2; cam.bottom = s / 2 - s * h / H; // the panel covers the bottom of the picture
  cam.updateProjectionMatrix();
  const y = 15.5, d = 700; cam.position.set(Math.cos(tilt) * Math.SQRT1_2 * d, y + Math.sin(tilt) * d, Math.cos(tilt) * Math.SQRT1_2 * d); cam.lookAt(0, y, 0);
  const R = all ? 190 : 75, k = sun.shadow.camera; sun.position.set(190, 300, 70); k.left = k.bottom = -R; k.right = k.top = R; k.near = 50; k.far = 800; k.updateProjectionMatrix(); gl.render(scene, cam);
}
// Drag to turn and tip, pinch or scroll to zoom, arrow keys to step.
const pts = new Map(); let gap = 0; const zoomTo = (z) => { zoom = Math.max(0.6, Math.min(4, z)); dirty = true; };
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; spin = false; });
canvas.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [q, r] = [...pts.values()], g = Math.hypot(q[0] - r[0], q[1] - r[1]); if (gap) zoomTo(zoom * g / gap); gap = g; } else { turn += dx * 0.011; tilt = Math.max(0.12, Math.min(1.35, tilt + dy * 0.006)); dirty = true; } });
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { pts.delete(e.pointerId); gap = 0; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomTo(zoom * Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
const step = (n) => { now = (now + n + 8) % 8; if (view === 'all') view = 'close'; show(); }; $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
$('views').onclick = (e) => { const v = e.target.dataset.v; if (!v) return; view = v; zoom = 1; tilt = 0.6155; turn = 0; show(); };
$('paint').onclick = (e) => { const c = e.target.dataset.c; if (!c) return; paint[now] = c; fig(now).material.color.set(COLORS[c]); try { localStorage.setItem('disguise-colors', JSON.stringify(paint)); } catch { /* no storage here */ } show(); };
let spin = !still, i = 0; // one slow look around at the start, until touched
const rest = () => { if (i < 8) { fig(i++); dirty = true; $('wait').textContent = `Molding the plastic… ${i} of 8`; setTimeout(rest, 30); } else { $('wait').textContent = 'Drag to turn. Pinch to zoom.'; window.ready = true; } };
setTimeout(() => { show(); frame(); setTimeout(rest, 60); }, 30);
if (spin) { let t0 = 0; const go = (t) => { t0 ||= t; if (!spin) return; if (t - t0 < 7000) { if (view !== 'all') { const q = (t - t0) / 7000; turn = Math.PI * 2 * q * q * (3 - 2 * q); dirty = true; } requestAnimationFrame(go); } else { turn = 0; spin = false; dirty = true; } }; requestAnimationFrame(go); }
