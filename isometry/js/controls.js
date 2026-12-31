// A thumb stick that appears under the left thumb, turn buttons for the right thumb, two fingers or the mouse wheel to zoom, and the keyboard.
const REACH = 52, DEAD = 7, KEYS = { hit: ['j'], dig: ['f', 'k'], jump: [' '], use: ['c', '1', '2', '3', '4', '5', '6', '7', '8', '9'] };
export class Controls {
  constructor(el, onTurn, onMenu, onKey = () => {}, onZoom = () => {}) {
    this.hit = this.dig = this.jump = this.use = false;
    this.choice = 0; /* which of the things on offer the use button means: a place in the list, or an option's id */ this.x = 0; this.y = 0; this.keys = new Set(); this.id = null; this.fingers = new Map(); this.on = false; this.page = false; /* a page of choices is open, so Tab and the arrows are the browser's */ const { zone, base, knob, left, right } = el; this.el = el;
    // Two fingers zoom. A second touch while the thumb is already walking is a slip of the other thumb, not a pinch.
    const apart = () => { const [a, b] = [...this.fingers.values()]; return Math.max(30, Math.hypot(a[0] - b[0], a[1] - b[1])); };
    const show = (e) => { const dx = e.clientX - this.ox, dy = e.clientY - this.oy, d = Math.hypot(dx, dy), k = d > REACH ? REACH / d : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; if (d > REACH * 1.5) { this.ox += dx * (1 - (REACH * 1.5) / d); this.oy += dy * (1 - (REACH * 1.5) / d); base.style.left = this.ox + 'px'; base.style.top = this.oy + 'px'; } const p = Math.max(0, Math.min(1, (d - DEAD) / (REACH - DEAD))); if (p) this.walks = true; this.x = d ? (dx / d) * p : 0; this.y = d ? (dy / d) * p : 0; };
    zone.addEventListener('pointerdown', (e) => { if (!this.on) return; if (e.pointerType === 'mouse') { if (e.button === 2) this.dig = this.digTap = true; else if (!e.button) this.hit = this.hitTap = true; return; } if (this.id !== null && !(this.walks && e.timeStamp - this.since > 300)) { this.fingers.set(this.id, this.last); this.rest(); this.fingers.set(e.pointerId, [e.clientX, e.clientY]); try { zone.setPointerCapture(e.pointerId); } catch {} this.gap = apart(); return; }
      if (this.fingers.size) { if (this.fingers.size < 2) { this.fingers.set(e.pointerId, [e.clientX, e.clientY]); this.gap = apart(); } return; } if (this.id !== null) return; this.id = e.pointerId; this.since = e.timeStamp; this.walks = false; this.last = [e.clientX, e.clientY]; try { zone.setPointerCapture(e.pointerId); } catch {} this.ox = e.clientX; this.oy = e.clientY; base.style.left = this.ox + 'px'; base.style.top = this.oy + 'px'; base.classList.add('held'); show(e); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) { this.last = [e.clientX, e.clientY]; show(e); } else if (this.fingers.has(e.pointerId)) { this.fingers.set(e.pointerId, [e.clientX, e.clientY]); if (this.fingers.size > 1) { const d = apart(); if (this.on) onZoom(d / this.gap); this.gap = d; } } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, (e) => { this.fingers.delete(e.pointerId); if (e.pointerId === this.id) this.rest(); });
    // the wheel, and two fingers on a laptop's trackpad, which the browser reports as a wheel with Ctrl held
    addEventListener('wheel', (e) => { if (!this.on) return; e.preventDefault(); const d = e.deltaY * [1, 33, 400][e.deltaMode], most = e.ctrlKey ? 20 : 150; onZoom(Math.exp(-Math.max(-most, Math.min(most, d)) * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
    for (const [b, d] of [[left, -1], [right, 1]]) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.on) onTurn(d); }); }
    addEventListener('pointerup', (e) => { if (e.pointerType === 'mouse') this.hit = this.dig = false; });
    for (const [b, k] of [[el.hit, 'hit'], [el.dig, 'dig'], [el.jump, 'jump'], [el.use, 'use']]) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (this.on) this[k] = this[k + 'Tap'] = true; try { b.setPointerCapture(e.pointerId); } catch {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => (this[k] = false)); }
    // the buttons for the other things that can be done here. They come and go, so their box does the listening
    el.others.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (this.on) { this.choice = b.dataset.id; this.use = this.useTap = true; } try { el.others.setPointerCapture(e.pointerId); } catch {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.others.addEventListener(n, () => (this.use = false));
    el.use.addEventListener('pointerdown', () => { if (this.on) this.choice = 0; });
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if ((!this.page && (/^arrow/.test(k) || k === 'tab')) || (k === ' ' && this.on)) e.preventDefault(); if (this.on && (k === '+' || k === '=')) onZoom(1.15); if (this.on && (k === '-' || k === '_')) onZoom(1 / 1.15); if (!e.repeat) { if (this.on && k === 'q') onTurn(-1); if (this.on && k === 'e') onTurn(1); if (k === 'escape' || k === 'p') onMenu(); else onKey(k); if (this.on) for (const n in KEYS) if (KEYS[n].includes(k)) { this[n + 'Tap'] = true; if (n === 'use') this.choice = Math.max(1, +k || 1) - 1; } } this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.letGo(); });
    addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  letGo() { for (const n in KEYS) this[n] = this[n + 'Tap'] = false; this.fingers.clear(); this.rest(); }
  // the left thumb lifted
  rest() { this.id = null; this.x = this.y = 0; this.el.base.classList.remove('held'); this.el.base.style.left = this.el.base.style.top = ''; this.el.knob.style.transform = ''; }
  // is a button down, or was it tapped since last asked?
  want(k) { const t = this[k + 'Tap']; this[k + 'Tap'] = false; return t || this[k] || KEYS[k].some((n) => this.keys.has(n)); }
  // which way on screen: x right, y down
  read() {
    const k = (...n) => n.some((c) => this.keys.has(c)); let x = this.x, y = this.y; const a = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0), b = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0);
    if (a || b) { const l = Math.hypot(a, b); x = a / l; y = b / l; } return [x, y];
  }
}
