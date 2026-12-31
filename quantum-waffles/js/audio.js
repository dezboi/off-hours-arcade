// All sounds are made on the spot; there are no sound files.
let ac = null, out = null, noise = null, hum = null; let on = true;
try { on = localStorage.getItem('quantum-waffles-sound') !== 'off'; } catch {}
export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); hum = ac.createGain(); s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 170; hum.gain.value = 0; s.connect(f).connect(hum).connect(out); s.start();
  }
  if (!document.hidden && ac.state !== 'running') ac.resume().catch(() => {});
}
export const soundOn = () => on;
export function setSound(v) { on = v; try { localStorage.setItem('quantum-waffles-sound', v ? 'on' : 'off'); } catch {} if (out) out.gain.value = v ? .5 : 0; }
const hush = () => { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); };
document.addEventListener('visibilitychange', () => (document.hidden ? hush() : ac && wake())); addEventListener('pagehide', hush); addEventListener('pageshow', () => ac && wake());
export function engine(v) { if (hum) hum.gain.setTargetAtTime(v, ac.currentTime, .12); }
function tone(from, to, t, { type = 'square', vol = .16, at = 0 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(from, n); o.frequency.exponentialRampToValueAtTime(to, n + t);
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g).connect(out); o.start(n); o.stop(n + t);
}
function hiss(freq, t, vol = .3, type = 'bandpass') {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime; s.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f).connect(g).connect(out); s.start(n, Math.random() * .5, t);
}
const SOUNDS = {
  jump: () => tone(220, 440, .14, { type: 'triangle', vol: .2 }), jump2: () => { tone(330, 760, .2, { type: 'triangle', vol: .2 }); hiss(900, .2, .12); },
  land: () => hiss(200, .09, .3, 'lowpass'), ray: () => { tone(1300, 240, .2, { type: 'sawtooth', vol: .09 }); tone(1900, 500, .14, { type: 'sine', vol: .1 }); },
  bolt: () => tone(500, 160, .22, { type: 'sawtooth', vol: .07 }), hit: () => { hiss(700, .1, .3); tone(300, 90, .12); }, hurt: () => { tone(240, 70, .28, { type: 'sawtooth', vol: .14 }); hiss(300, .15, .3); },
  drill: () => { tone(180 + Math.random() * 40, 230, .1, { type: 'sawtooth', vol: .06 }); hiss(3200, .07, .16); }, lever: () => { hiss(500, .08, .4); tone(160, 90, .16, { vol: .12 }); }, gate: () => { hiss(140, 1.4, .6, 'lowpass'); tone(60, 48, 1.3, { type: 'sawtooth', vol: .1 }); [392, 587].forEach((f, i) => tone(f, f, .5, { type: 'triangle', vol: .1, at: .9 + i * .14 })); }, phase: () => { tone(300, 1500, .24, { type: 'sine', vol: .2 }); tone(1500, 500, .3, { type: 'triangle', vol: .08, at: .08 }); },
  mine: () => { hiss(2600, .05, .25); tone(900 + Math.random() * 300, 500, .06, { type: 'triangle', vol: .12 }); }, pick: () => { tone(740, 760, .07, { type: 'triangle' }); tone(1110, 1120, .1, { type: 'triangle', at: .06 }); },
  coin: () => [0, 1, 2, 3].forEach((i) => tone(880 + i * 220, 890 + i * 220, .09, { type: 'triangle', at: i * .06 })), bell: () => { tone(2100, 2090, .8, { type: 'sine', vol: .2 }); tone(4250, 4240, .5, { type: 'sine', vol: .07 }); },
  found: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f * 1.01, .35, { type: 'triangle', at: i * .11 })), door: () => hiss(420, .3, .25), talk: () => tone(420, 360, .05, { type: 'triangle', vol: .1 }),
  flip: () => { tone(90, 420, 1.1, { type: 'sine', vol: .3 }); tone(180, 840, 1.1, { type: 'triangle', vol: .07 }); }, boom: () => { hiss(260, .5, .5, 'lowpass'); tone(130, 40, .4, { vol: .12 }); }, down: () => [330, 262, 208].forEach((f, i) => tone(f, f * .97, .3, { type: 'triangle', at: i * .16 })),
};
export function play(n) { if (ac && ac.state === 'running' && on) SOUNDS[n](); }

/* The jukebox. Each tune is a short band part played by the same oscillators as the sounds: bass, chords and a lead, in swing time. */
const N = (s) => s.split(' ').map((q) => (q === '.' ? 0 : 440 * 2 ** ((+q - 69) / 12)));
const TUNES = [
  { bpm: 132, bass: N('43 . 47 . 50 . 52 . 48 . 52 . 55 . 52 . 43 . 47 . 50 . 47 . 50 . 54 . 45 . 42 .'), chord: [[59, 62, 67], [60, 64, 67], [59, 62, 67], [60, 62, 66]], lead: N('. . 74 . 76 74 71 . . . 72 . 74 76 79 . 78 . 74 . 71 . 67 . 69 . 72 . 66 . . .') },
  { bpm: 96, bass: N('41 . . . 48 . . . 46 . . . 41 . . . 38 . . . 45 . . . 43 . . . 48 . . .'), chord: [[57, 60, 65], [58, 62, 65], [57, 62, 65], [58, 60, 64]], lead: N('72 . . 77 . . 76 . 74 . . . 70 . . . 69 . . 74 . . 72 . 70 . 67 . 72 . . .') },
  { bpm: 152, bass: N('40 . 40 . 43 . 45 . 40 . 40 . 47 . 45 . 45 . 45 . 48 . 50 . 47 . 45 . 43 . 42 .'), chord: [[55, 59, 64], [55, 59, 62], [57, 60, 64], [57, 59, 63]], lead: N('76 . 76 79 . 76 . 74 76 . . . 71 . 74 . 81 . 81 79 . 76 . 72 71 . 74 . 75 . . .') },
  { bpm: 112, bass: N('36 . 43 . 40 . 43 . 41 . 48 . 45 . 48 . 38 . 45 . 41 . 45 . 43 . 47 . 50 . 47 .'), chord: [[60, 64, 67], [60, 65, 69], [62, 65, 69], [59, 65, 67]], lead: N('79 . . 76 . 72 . 76 81 . . 77 . . 72 . 77 . . 74 . 69 . 74 79 . 83 . 81 79 . .') },
];
let tune = -1, beat = 0, when = 0, band = null, timer = 0;
export const playing = () => tune >= 0;
export function music(i) {
  tune = i; beat = 0; if (!ac) return; clearInterval(timer); if (band) { band.gain.setTargetAtTime(0, ac.currentTime, .08); band = null; } if (i < 0) return; band = ac.createGain(); band.gain.value = .34; band.connect(out); when = ac.currentTime + .1; timer = setInterval(fill, 90);
}
function fill() {
  if (tune < 0 || !band || ac.state !== 'running') return; const T = TUNES[tune], q = 60 / T.bpm / 2, note = (f, at, len, type, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(band); o.start(at); o.stop(at + len + .02); };
  if (when < ac.currentTime) when = ac.currentTime + .05; while (when < ac.currentTime + .3) { const s = beat % 32, at = when + (s % 2 ? q * .3 : 0); if (T.bass[s]) note(T.bass[s], at, q * 1.7, 'triangle', .5); if (s % 4 === 2) for (const m of T.chord[s >> 3]) note(440 * 2 ** ((m - 69) / 12), at, q * .8, 'triangle', .13); if (T.lead[s] && beat % 64 >= 0) note(T.lead[s], at, q * 1.5, beat % 64 < 32 ? 'square' : 'sawtooth', .07); if (s % 2 === 0) { const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(s % 4 ? .1 : .05, at); g.gain.exponentialRampToValueAtTime(.001, at + .06); n.connect(f).connect(g).connect(band); n.start(at, Math.random() * .5, .08); } beat++; when += q; }
}
