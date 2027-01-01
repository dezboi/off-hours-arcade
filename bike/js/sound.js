// The warning: two low notes of our own (a falling pair, B flat then E), bowed on real strings. They play only while the creature is
// on the move, and come quicker and louder as it gets closer. When it stops, or is seen, they stop.
import { STRINGS } from './strings.js';
const HEAR = 95; // how far off, in feet, it can first be heard
export const pace = (far) => { const k = Math.max(0, Math.min(1, (HEAR - far) / (HEAR - 9))); return { gap: 1.25 - 1.03 * k ** 0.8, loud: 0.1 + 0.9 * k ** 1.5 }; }; // seconds from note to note, and how loud

// A little room around the notes.
function room(ctx, out) { const into = ctx.createGain(), wet = ctx.createGain(), r = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.6), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; } r.buffer = b; wet.gain.value = 0.22; into.connect(out); into.connect(r).connect(wet).connect(out); return into; }
// Gets the recordings ready to play.
export async function tune(ctx) { const out = {}; await Promise.all(Object.entries(STRINGS).map(async ([k, v]) => { const d = Uint8Array.from(atob(v), (c) => c.charCodeAt(0)).buffer; out[k] = await new Promise((ok, no) => { ctx.decodeAudioData(d, ok, no); }); })); return out; }
// One bowed note, n counting from the start of the approach. Slow notes are long bows; quick ones are short, and take turns so no two in a row are the same.
export function bow(ctx, into, notes, n, when, long, loud) {
  const s = ctx.createBufferSource(), v = ctx.createGain(), soft = ctx.createBiquadFilter(), k = n % 2 ? 'E' : 'B'; s.buffer = notes[k + (long > 0.55 ? 'long' : 1 + (n >> 1) % 2)]; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.008;
  soft.type = 'lowpass'; soft.frequency.value = 900 + 5000 * loud; v.gain.setValueAtTime(loud * (0.94 + Math.random() * 0.12), when); v.gain.setValueAtTime(loud, when + long); v.gain.setTargetAtTime(0, when + long, 0.07); s.connect(soft).connect(v).connect(into); s.start(when); s.stop(when + long + 0.5);
}

export class Warning {
  constructor() { this.on = true; this.next = 0; this.n = 0; this.idle = 9; this.last = 0; try { this.on = localStorage.getItem('ride-sound') !== 'off'; } catch { /* no storage here */ } const hush = () => this.ctx?.suspend(); document.addEventListener('visibilitychange', () => (document.hidden ? hush() : this.wake())); addEventListener('pagehide', hush); addEventListener('pageshow', () => this.wake()); }
  wake() { if (this.ctx && this.on && !document.hidden) this.ctx.resume(); } // phones only allow sound after a touch
  start() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.all = this.ctx.createGain(); const cap = this.ctx.createDynamicsCompressor(); this.all.connect(cap).connect(this.ctx.destination); this.into = room(this.ctx, this.all); tune(this.ctx).then((n) => { this.notes = n; }, () => {}); } this.wake(); }
  toggle() { this.on = !this.on; try { localStorage.setItem('ride-sound', this.on ? 'on' : 'off'); } catch { /* no storage here */ } if (this.on) this.start(); else this.ctx?.suspend(); return this.on; }
  // One dry wheel: the same soft two-part chirp every eighth time it comes round, only while the kid is pedaling.
  squeak(rolled, pedaling) { const turn = Math.floor(rolled / 76); if (turn === this.turn) return; this.turn = turn; if (!turn || !pedaling || !this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + 0.01; for (const [at, f, long, g] of [[0, 1750, 0.11, 0.016], [0.16, 2150, 0.07, 0.009]]) { const o = c.createOscillator(), v = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f * 1.22, t + at + long * 0.6); o.frequency.exponentialRampToValueAtTime(f * 1.08, t + at + long); v.gain.setValueAtTime(0, t + at); v.gain.linearRampToValueAtTime(g, t + at + 0.015); v.gain.linearRampToValueAtTime(0, t + at + long); o.connect(v).connect(this.all); o.start(t + at); o.stop(t + at + long); } }
  step(dt, it, far) { // called every frame
    this.idle = it.moves !== this.last && it.phase === 'stalking' ? 0 : this.idle + dt; this.last = it.moves; if (this.idle > 0.25 || far > HEAR) { this.n = 0; return; } if (!this.notes || !this.on) return;
    const t = this.ctx.currentTime; if (t < this.next) return; const { gap, loud } = pace(far); bow(this.ctx, this.into, this.notes, this.n, t + 0.01, gap * (this.n % 2 ? 1.15 : 0.9), loud); this.next = t + gap * (this.n % 2 ? 1.25 : 0.75); this.n++; }
}
