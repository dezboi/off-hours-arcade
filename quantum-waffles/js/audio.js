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
  mine: () => { hiss(2600, .05, .25); tone(900 + Math.random() * 300, 500, .06, { type: 'triangle', vol: .12 }); }, pick: () => { tone(740, 760, .07, { type: 'triangle' }); tone(1110, 1120, .1, { type: 'triangle', at: .06 }); },
  coin: () => [0, 1, 2, 3].forEach((i) => tone(880 + i * 220, 890 + i * 220, .09, { type: 'triangle', at: i * .06 })), bell: () => { tone(2100, 2090, .8, { type: 'sine', vol: .2 }); tone(4250, 4240, .5, { type: 'sine', vol: .07 }); },
  found: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f * 1.01, .35, { type: 'triangle', at: i * .11 })), door: () => hiss(420, .3, .25), talk: () => tone(420, 360, .05, { type: 'triangle', vol: .1 }),
  flip: () => { tone(90, 420, 1.1, { type: 'sine', vol: .3 }); tone(180, 840, 1.1, { type: 'triangle', vol: .07 }); }, boom: () => { hiss(260, .5, .5, 'lowpass'); tone(130, 40, .4, { vol: .12 }); }, down: () => [330, 262, 208].forEach((f, i) => tone(f, f * .97, .3, { type: 'triangle', at: i * .16 })),
};
export function play(n) { if (ac && ac.state === 'running' && on) SOUNDS[n](); }
