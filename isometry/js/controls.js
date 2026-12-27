// A thumb stick that appears under the left thumb, turn buttons for the right thumb, and the keyboard.
const REACH = 52, DEAD = 7;
export class Controls {
  constructor(el, onTurn, onMenu) {
    this.x = 0; this.y = 0; this.keys = new Set(); this.id = null; this.on = false; const { zone, base, knob, left, right } = el; this.el = el;
    const show = (e) => { const dx = e.clientX - this.ox, dy = e.clientY - this.oy, d = Math.hypot(dx, dy), k = d > REACH ? REACH / d : 1; knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; if (d > REACH * 1.5) { this.ox += dx * (1 - (REACH * 1.5) / d); this.oy += dy * (1 - (REACH * 1.5) / d); base.style.left = this.ox + 'px'; base.style.top = this.oy + 'px'; } const p = Math.max(0, Math.min(1, (d - DEAD) / (REACH - DEAD))); this.x = d ? (dx / d) * p : 0; this.y = d ? (dy / d) * p : 0; };
    zone.addEventListener('pointerdown', (e) => { if (this.id !== null || !this.on || e.button) return; this.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch {} this.ox = e.clientX; this.oy = e.clientY; base.style.left = this.ox + 'px'; base.style.top = this.oy + 'px'; base.classList.add('held'); show(e); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) show(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, (e) => { if (e.pointerId === this.id) this.letGo(); });
    for (const [b, d] of [[left, -1], [right, 1]]) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (this.on) onTurn(d); }); }
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if (/^arrow/.test(k)) e.preventDefault(); if (!e.repeat) { if (this.on && k === 'q') onTurn(-1); if (this.on && k === 'e') onTurn(1); if (k === 'escape' || k === 'p') onMenu(); } this.keys.add(k); });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => { this.keys.clear(); this.letGo(); });
    addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  letGo() { this.id = null; this.x = this.y = 0; this.el.base.classList.remove('held'); this.el.base.style.left = this.el.base.style.top = ''; this.el.knob.style.transform = ''; }
  // which way on screen: x right, y down
  read() {
    const k = (...n) => n.some((c) => this.keys.has(c)); let x = this.x, y = this.y; const a = (k('d', 'arrowright') ? 1 : 0) - (k('a', 'arrowleft') ? 1 : 0), b = (k('s', 'arrowdown') ? 1 : 0) - (k('w', 'arrowup') ? 1 : 0);
    if (a || b) { const l = Math.hypot(a, b); x = a / l; y = b / l; } return [x, y];
  }
}
