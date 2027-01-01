// The warning: two low cello notes of our own (a falling pair, B flat then E), made in code. They play only while the creature is
// on the move, and come quicker and louder as it gets closer. When it stops, or is seen, they stop.
const NOTES = [116.54, 82.41], HEAR = 95; // pitches; how far off, in feet, it can first be heard
export const pace = (far) => { const k = Math.max(0, Math.min(1, (HEAR - far) / (HEAR - 9))); return { gap: 1.25 - 1.03 * k ** 0.8, loud: 0.1 + 0.9 * k ** 1.5 }; }; // seconds from note to note, and how loud

// The room and the wooden body every note goes through.
export function body(ctx, out) {
  const into = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), room = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.6), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; }
  let at = into; for (const [f, q, g] of [[190, 2.2, 5], [420, 2.5, 5], [950, 1.6, 3], [2600, 1.2, -7]]) { const p = ctx.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = f; p.Q.value = q; p.gain.value = g; at.connect(p); at = p; }
  const low = ctx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 55; at.connect(low); room.buffer = b; dry.gain.value = 0.8; wet.gain.value = 0.35; low.connect(dry).connect(out); low.connect(room).connect(wet).connect(out); return into;
}
let grit = null;
export function bow(ctx, into, hz, when, long, loud) { // one bowed note
  const amp = ctx.createGain(), tone = ctx.createBiquadFilter(), sway = ctx.createOscillator(), deep = ctx.createGain(), end = when + long, bite = Math.min(0.09, long * 0.3);
  amp.gain.setValueAtTime(0, when); amp.gain.linearRampToValueAtTime(loud * 0.34, when + bite); amp.gain.linearRampToValueAtTime(loud * 0.26, when + long * 0.7); amp.gain.linearRampToValueAtTime(0, end);
  tone.type = 'lowpass'; tone.Q.value = 0.8; tone.frequency.setValueAtTime(500, when); tone.frequency.linearRampToValueAtTime(900 + 1500 * loud, when + bite); tone.frequency.linearRampToValueAtTime(600, end);
  sway.frequency.value = 5.3; deep.gain.setValueAtTime(0, when); deep.gain.linearRampToValueAtTime(hz * 0.006, when + Math.min(0.5, long)); sway.connect(deep); sway.start(when); sway.stop(end);
  for (const [t, g] of [[-5, 0.6], [4, 0.5]]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = t; deep.connect(o.frequency); v.gain.value = g; o.connect(v).connect(tone); o.start(when); o.stop(end); }
  if (grit?.sampleRate !== ctx.sampleRate) { grit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = grit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } // the hair of the bow on the string
  const h = ctx.createBufferSource(), hb = ctx.createBiquadFilter(), hv = ctx.createGain(); h.buffer = grit; h.loop = true; hb.type = 'bandpass'; hb.frequency.value = 1500; hb.Q.value = 0.7; hv.gain.setValueAtTime(0.16, when); hv.gain.linearRampToValueAtTime(0.03, when + bite * 2); h.connect(hb).connect(hv).connect(amp); h.start(when); h.stop(end); tone.connect(amp).connect(into);
}

export class Warning {
  constructor() { this.on = true; this.next = 0; this.n = 0; this.idle = 9; this.last = 0; try { this.on = localStorage.getItem('ride-sound') !== 'off'; } catch { /* no storage here */ } const hush = () => this.ctx?.suspend(); document.addEventListener('visibilitychange', () => (document.hidden ? hush() : this.wake())); addEventListener('pagehide', hush); addEventListener('pageshow', () => this.wake()); }
  wake() { if (this.ctx && this.on && !document.hidden) this.ctx.resume(); } // phones only allow sound after a touch
  start() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.all = this.ctx.createGain(); const cap = this.ctx.createDynamicsCompressor(); this.all.connect(cap).connect(this.ctx.destination); this.into = body(this.ctx, this.all); } this.wake(); }
  toggle() { this.on = !this.on; try { localStorage.setItem('ride-sound', this.on ? 'on' : 'off'); } catch { /* no storage here */ } if (this.on) this.start(); else this.ctx?.suspend(); return this.on; }
  // One dry wheel: a thin chirp each time it comes round, only while the kid is pedaling.
  squeak(rolled, pedaling) { const turn = Math.floor(rolled / 9.5); if (turn === this.turn) return; this.turn = turn; if (!pedaling || !this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime + 0.01; for (const [at, f, long, g] of [[0, 1750, 0.11, 0.05], [0.16, 2150, 0.07, 0.028]]) { const o = c.createOscillator(), v = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f * 1.22, t + at + long * 0.6); o.frequency.exponentialRampToValueAtTime(f * 1.08, t + at + long); v.gain.setValueAtTime(0, t + at); v.gain.linearRampToValueAtTime(g, t + at + 0.015); v.gain.linearRampToValueAtTime(0, t + at + long); o.connect(v).connect(this.all); o.start(t + at); o.stop(t + at + long); } }
  step(dt, it, far) { // called every frame
    this.idle = it.moves !== this.last && it.phase === 'stalking' ? 0 : this.idle + dt; this.last = it.moves; if (this.idle > 0.25 || far > HEAR) { this.n = 0; return; } if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime; if (t < this.next) return; const { gap, loud } = pace(far); bow(this.ctx, this.into, NOTES[this.n % 2], t + 0.01, gap * (this.n % 2 ? 1.15 : 0.9), loud); this.next = t + gap * (this.n % 2 ? 1.25 : 0.75); this.n++; }
}
