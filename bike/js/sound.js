// The warning: one low note, over and over at an even beat, bowed on real strings. It plays only while the creature is
// on the move, and comes quicker and louder as it gets closer. When it stops, or is seen, it stops.
import { STRINGS, SQUEAK, CHAIN, STING } from './strings.js';
import { MARKET } from './market.js';
import { PLAY } from './play.js';
import { YARD, BELL } from './school.js';
import { PAPER } from './paper.js';
import { FLAT, PUMP, SLIP, WORK, READY } from './fix.js';
const NOTE = 'E'; // which of the recorded notes it is: E, or B for the B flat above it
const HEAR = 95; // how far off, in feet, it can first be heard
export const pace = (far) => { const k = Math.max(0, Math.min(1, (HEAR - far) / (HEAR - 9))); return { gap: 1.25 - 1.03 * k ** 0.8, loud: 0.1 + 0.9 * k ** 1.5 }; }; // seconds from note to note, and how loud

// A little room around the notes.
function room(ctx, out) { const into = ctx.createGain(), wet = ctx.createGain(), r = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.6), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; } r.buffer = b; wet.gain.value = 0.22; into.connect(out); into.connect(r).connect(wet).connect(out); return into; }
// Gets the recordings ready to play.
export async function tune(ctx) { const out = {}; await Promise.all(Object.entries({ ...STRINGS, squeak: SQUEAK, chain: CHAIN, sting: STING, market: MARKET, play: PLAY, school: YARD, bell: BELL, paper: PAPER, flat: FLAT, stroke: PUMP, slip: SLIP, work: WORK, ready: READY }).map(async ([k, v]) => { const d = Uint8Array.from(atob(v), (c) => c.charCodeAt(0)).buffer; out[k] = await new Promise((ok, no) => { ctx.decodeAudioData(d, ok, no); }); })); return out; }
// One bowed note, n counting from the start of the approach. Slow notes are long bows; quick ones are short, and take turns so no two in a row are the same.
export function bow(ctx, into, notes, n, when, long, loud, note = NOTE) {
  const s = ctx.createBufferSource(), v = ctx.createGain(), soft = ctx.createBiquadFilter(); s.buffer = notes[note + (long > 0.55 ? 'long' : 1 + n % 2)]; s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.008;
  soft.type = 'lowpass'; soft.frequency.value = 900 + 5000 * loud; v.gain.setValueAtTime(loud * (0.94 + Math.random() * 0.12), when); v.gain.setValueAtTime(loud, when + long); v.gain.setTargetAtTime(0, when + long, 0.07); s.connect(soft).connect(v).connect(into); s.start(when); s.stop(when + long + 0.5);
}

// How much of the store can be heard from so many feet off: nothing past 260, everything by the door.
export const near = (far) => Math.max(0, Math.min(1, (260 - far) / 225)) ** 1.8;
export class Warning {
  constructor() { this.on = true; this.next = 0; this.n = 0; this.idle = 9; this.last = 0; try { this.on = localStorage.getItem('ride-sound') !== 'off'; } catch { /* no storage here */ } const hush = () => this.ctx?.suspend(); document.addEventListener('visibilitychange', () => (document.hidden ? hush() : this.wake())); addEventListener('pagehide', hush); addEventListener('pageshow', () => this.wake()); }
  wake() { if (this.ctx && this.on && !document.hidden) this.ctx.resume(); } // phones only allow sound after a touch
  start() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; this.ctx = new C(); this.all = this.ctx.createGain(); const cap = this.ctx.createDynamicsCompressor(); this.all.connect(cap).connect(this.ctx.destination); this.into = room(this.ctx, this.all); tune(this.ctx).then((n) => { this.notes = n; }, () => {}); } this.wake(); }
  toggle() { this.on = !this.on; try { localStorage.setItem('ride-sound', this.on ? 'on' : 'off'); } catch { /* no storage here */ } if (this.on) this.start(); else this.ctx?.suspend(); return this.on; }
  // The orchestra, all at once, with the flash. It starts at its first real sound, since mp3 adds a sliver of silence. Going back to the start cuts it short.
  sting() { if (!this.notes || !this.on) return; const c = this.ctx, b = this.notes.sting, d = b.getChannelData(0); let i = 0; while (i < d.length - 1 && Math.abs(d[i]) < 0.03) i++; const s = c.createBufferSource(), g = this.hit = c.createGain(); s.buffer = b; s.connect(g).connect(this.all); s.start(0, Math.max(0, i / b.sampleRate - 0.003)); }
  hush() { this.hit?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08); this.hit = null; }
  // Children playing, heard from up to 190 feet. Nothing when there are none: the quiet is the clue.
  street(far) {
    if (!this.notes) return; const c = this.ctx, k = Math.max(0, Math.min(1, (190 - far) / 160)) ** 1.6; if (!this.yard) { const s = c.createBufferSource(), f = this.air = c.createBiquadFilter(), g = this.yard = c.createGain(); s.buffer = this.notes.play; s.loop = true; s.loopStart = 0.15; s.loopEnd = 39.15; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0; s.connect(f).connect(g).connect(this.all); s.start(0, 0.15 + Math.random() * 39); } // from a different place each time
    this.yard.gain.setTargetAtTime(k * 0.076, c.currentTime, 0.3); this.air.frequency.setTargetAtTime(900 + 4500 * k, c.currentTime, 0.3);
  }
  // The store (people, checkouts and carts) or the school (a yard full of children), muffled at first and clearer as the kid gets near. Its going quiet on the way home is the point.
  store(far, kind = 'store') {
    if (!this.notes) return; const c = this.ctx, k = near(far); if (this.kind !== kind) { const old = this.source; if (old) { this.shop.gain.cancelScheduledValues(c.currentTime); old.stop(); } this.kind = kind; const s = this.source = c.createBufferSource(), f = this.door = c.createBiquadFilter(), g = this.shop = c.createGain(); s.buffer = this.notes[kind === 'school' ? 'school' : 'market']; s.loop = true; s.loopStart = 0.15; s.loopEnd = 16.15; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; s.connect(f).connect(g).connect(this.all); s.start(0, 0.15); }
    this.shop.gain.setTargetAtTime(k * 0.12, c.currentTime, 0.25); this.door.frequency.setTargetAtTime(500 + 5500 * k, c.currentTime, 0.25);
  }
  // The school bell, once, as the kid gets there. No echo: it is outdoors.
  ring() { if (!this.notes || !this.on) return; const s = this.ctx.createBufferSource(), v = this.hit = this.ctx.createGain(); s.buffer = this.notes.bell; v.gain.value = 0.14; s.connect(v).connect(this.all); s.start(); }
  // One sound, once: a paper landing on a doorstep, or something about the bicycle.
  slap() { this.once('paper', 0.3); }
  once(name, loud) { if (!this.notes || !this.on) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.notes[name]; v.gain.value = loud; s.connect(v).connect(this.all); s.start(); }
  // The chain: runs on under everything while the kid pedals, quicker with the bike, and dies away when they coast or stop.
  chain(v, pedaling) {
    if (!this.notes) return; const c = this.ctx; if (!this.links) { const s = this.links = c.createBufferSource(), g = this.run = c.createGain(); s.buffer = this.notes.chain; s.loop = true; s.loopStart = 0.15; s.loopEnd = 4.95; g.gain.value = 0; s.connect(g).connect(this.all); s.start(0, 0.15); }
    this.links.playbackRate.setTargetAtTime(0.85 + 0.18 * Math.min(1, v / 22), c.currentTime, 0.15); if (pedaling !== this.turning) { this.turning = pedaling; this.run.gain.setTargetAtTime(pedaling ? 0.026 : 0, c.currentTime, pedaling ? 0.06 : 0.12); }
  }
  // One dry wheel: the same soft squeak every eighth time it comes round, only while the kid is pedaling.
  squeak(rolled, pedaling) { const turn = Math.floor(rolled / 76); if (turn === this.turn) return; this.turn = turn; if (!turn || !pedaling || !this.notes || !this.on) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.notes.squeak; v.gain.value = 0.045; s.connect(v).connect(this.into); s.start(); }
  step(dt, it, far) { // called every frame
    this.idle = it.moves !== this.last && it.phase === 'stalking' ? 0 : this.idle + dt; this.last = it.moves; if (this.idle > 0.25 || far > HEAR) { this.n = 0; return; } if (!this.notes || !this.on) return;
    // Each note is set a moment ahead, so the beat stays even on a slow screen.
    const t = this.ctx.currentTime; if (t < this.next - 0.06) return; const { gap, loud } = pace(far), when = Math.max(t + 0.01, this.next); bow(this.ctx, this.into, this.notes, this.n, when, gap * 0.95, loud); this.next = when + gap; this.n++; }
}
