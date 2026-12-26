// All sound is made here except the one shout, "Let's clean up!" (audio/lets-clean-up.mp3).
let ctx = null, master, music, sfx, musicOut, sfxOut, noise, voice = null, beamNode = null;
export const sound = { music: true, sfx: true, tune: null };

export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain(); music = ctx.createGain(); sfx = ctx.createGain(); musicOut = ctx.createGain(); sfxOut = ctx.createGain();
      music.gain.value = 0.3; sfx.gain.value = 0.8; master.gain.value = 0.8;
      musicOut.gain.value = +sound.music; sfxOut.gain.value = +sound.sfx; // the two on/off switches
      music.connect(musicOut).connect(master); sfx.connect(sfxOut).connect(master); master.connect(comp).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      fetch(new URL('../audio/lets-clean-up.mp3', import.meta.url)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { voice = b; if (shoutAt && ctx.currentTime - shoutAt < 2) shout(); }).catch(() => {});
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  } catch { ctx = null; }
}
export const suspendAudio = () => ctx?.suspend();
export const resumeAudio = () => ctx?.resume();
export function setSound(k, on) { // k is 'music' or 'sfx'
  sound[k] = on;
  if (ctx) (k === 'music' ? musicOut : sfxOut).gain.setTargetAtTime(+on, ctx.currentTime, 0.02);
}

let shoutAt = 0;
export function shout() {
  if (!ctx) return;
  if (!voice) { shoutAt = ctx.currentTime || 0.001; return; }
  shoutAt = 0;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = voice; g.gain.value = 1.5; s.connect(g).connect(sfxOut); s.start();
  if (!sound.sfx) return; // nothing to make room for
  music.gain.setTargetAtTime(0.08, ctx.currentTime, 0.05); music.gain.setTargetAtTime(0.3, ctx.currentTime + voice.duration, 0.3);
}

function tone(type, a, b, time, gain, delay = 0, out = sfx) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(a, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(b, t + time);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(out); o.start(t); o.stop(t + time + 0.02);
}
function hiss(f0, f1, q, time, gain, delay = 0, out = sfx, type = 'bandpass') {
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + time);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + time); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + time + 0.02);
}
const arp = (n, type, step, len, gain) => n.forEach((f, i) => tone(type, f, f, len, gain, i * step));

// the vacuum's motor runs while the beam is on
export function beam(on, load = 0) {
  if (!ctx) return;
  if (on && !beamNode) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.6; g.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = 130; og.gain.value = 0.16;
    s.connect(f).connect(g); o.connect(og).connect(g); g.connect(sfx); s.start(); o.start(); beamNode = { s, f, g, o };
    g.gain.setTargetAtTime(0.16, ctx.currentTime, 0.04); f.frequency.setTargetAtTime(1500, ctx.currentTime, 0.2);
  }
  if (on) beamNode.o.frequency.setTargetAtTime(150 + load * 38, ctx.currentTime, 0.1);
  if (!on && beamNode) { const b = beamNode; beamNode = null; b.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); b.f.frequency.setTargetAtTime(300, ctx.currentTime, 0.06); b.s.stop(ctx.currentTime + 0.3); b.o.stop(ctx.currentTime + 0.3); }
}
export function play(e) {
  if (!ctx || ctx.state !== 'running') return;
  switch (e.type) {
    case 'jump': tone('square', 260, 620, 0.14, 0.06); break;
    case 'vault': tone('square', 240, 400, 0.09, 0.04); break;
    case 'land': tone('triangle', 150, 80, 0.06, 0.08); break;
    case 'suck': tone('sine', 300, 1500, 0.2, 0.14); hiss(500, 3000, 2, 0.2, 0.18); break;
    case 'gulp': tone('sine', 380, 1100, 0.08, 0.16); break;
    case 'caught': tone('sine', 700, 160, 0.13, 0.25); tone('square', 520, 780, 0.08, 0.06, 0.06); break;
    case 'warn': arp([880, 660, 880, 660], 'square', 0.09, 0.07, 0.07); break;
    case 'throw': tone('sine', 180, 520, 0.14, 0.3); hiss(1800, 400, 1, 0.16, 0.25); break;
    case 'bounce': tone('sine', 420, 170, 0.12, 0.28); tone('triangle', 840, 420, 0.06, 0.1); break;
    case 'thud': tone('sine', 190, 90, 0.09, 0.22); break;
    case 'sweep': tone('square', 500, 1100, 0.1, 0.07); tone('square', 750, 1500, 0.12, 0.05, 0.05); break;
    case 'bowl': tone('sawtooth', 500, 90, 0.18, 0.12); hiss(2600, 500, 1, 0.14, 0.2); break;
    case 'shatter': hiss(5000, 600, 0.6, 0.6, 0.4); [1568, 2093, 2637, 3136].forEach((f, i) => tone('triangle', f, f * 0.7, 0.22, 0.09, i * 0.035)); tone('sine', 150, 45, 0.3, 0.4); break;
    case 'escape': hiss(300, 2500, 1, 0.35, 0.4); break;
    case 'die': arp([660, 555, 440, 330, 220], 'square', 0.08, 0.12, 0.09); break;
    case 'item': arp([988, 1319], 'square', 0.06, 0.1, 0.05); break;
    case 'power': arp([523, 659, 784, 1047], 'square', 0.055, 0.12, 0.06); break;
    case 'life': arp([659, 784, 1319, 1047, 1175, 1568], 'square', 0.08, 0.13, 0.07); break;
    case 'letter': tone('sine', 400, 1800, 0.09, 0.2); arp([784, 988, 1319], 'triangle', 0.07, 0.18, 0.13); break;
    case 'popped': tone('sine', 500, 1500, 0.06, 0.12); break;
    case 'shot': if (e.kind === 'laser' || e.kind === 'plasma') tone('sawtooth', 1200, 200, 0.14, 0.05); else if (e.kind === 'fire' || e.kind === 'flame') hiss(900, 200, 1, 0.24, 0.14); else tone('triangle', 420, 240, 0.1, 0.07); break;
    case 'charge': tone('sawtooth', 110, 230, 0.25, 0.09); break;
    case 'magic': arp([523, 740, 1047, 1480], 'sine', 0.04, 0.2, 0.09); break;
    case 'stomp': tone('sine', 120, 35, 0.32, 0.5); hiss(400, 90, 0.8, 0.25, 0.3); break;
    case 'bossTele': tone('sawtooth', 90, 260, 0.5, 0.07); break;
    case 'bossHit': tone('sawtooth', 220, 60, 0.3, 0.2); break;
    case 'boom': hiss(900, 80, 0.7, 0.35, 0.32, 0, sfx, 'lowpass'); break;
    case 'bossDead': hiss(3000, 60, 0.5, 1.3, 0.6, 0, sfx, 'lowpass'); tone('sine', 110, 28, 1.1, 0.6); break;
    case 'hurry': arp([880, 880, 880, 1175], 'square', 0.13, 0.1, 0.08); break;
    case 'vampire': [130.8, 155.6, 185, 220].forEach((f) => tone('sawtooth', f * 1.02, f * 0.94, 1.6, 0.07)); break;
    case 'clear': arp([523, 659, 784, 1047, 784, 1047], 'square', 0.1, 0.16, 0.08); break;
    case 'bonus': arp([523, 659, 784, 1047, 1319, 1568, 2093], 'square', 0.07, 0.2, 0.08); break;
    case 'coin': arp([988, 1319], 'square', 0.08, 0.35, 0.1); break;
    case 'won': arp([523, 523, 523, 659, 784, 659, 784, 1047, 1319, 1568], 'square', 0.13, 0.26, 0.09); break;
    case 'over': arp([392, 330, 262, 196], 'triangle', 0.24, 0.36, 0.2); break;
  }
}

// ---------------------------------------------------------------- a tune for each place
// mel: "note:eighths" (r is a rest). roots: one bass note for every eight eighths.
// Paris is Offenbach's can-can (1858) and Japan is the folk song Sakura Sakura; the rest were written for the game.
const T = {
  1: { bpm: 142, wave: 'square', oom: 1, mel: 'A4:2 C5:1 E5:1 D5:2 C5:2 B4:1 C5:1 D5:1 B4:1 A4:4 E5:2 G5:1 E5:1 F5:2 E5:2 D5:1 E5:1 F5:1 D5:1 E5:4 E5:1 E5:1 F5:1 E5:1 D5:2 D5:2 D5:1 D5:1 E5:1 D5:1 C5:2 C5:2 B4:1 C5:1 D5:1 E5:1 G#4:2 B4:2 A4:4 A4:2 r:2', roots: 'A2 E2 A2 E2 D3 A2 E2 A2' },
  2: { bpm: 116, wave: 'sawtooth', mel: 'E4:2 F4:1 G#4:1 A4:3 G#4:1 F4:1 G#4:1 F4:1 E4:1 E4:4 B4:2 C5:1 B4:1 A4:2 G#4:2 A4:1 G#4:1 F4:1 G#4:1 E4:4 E5:3 D5:1 C5:1 B4:1 A4:1 G#4:1 A4:2 B4:1 C5:1 B4:4 F4:1 G#4:1 A4:1 B4:1 A4:1 G#4:1 F4:1 D4:1 E4:6 r:2', roots: 'E2 E2 E2 E2 A2 E2 F2 E2' },
  3: { bpm: 168, wave: 'square', oom: 1, mel: 'C5:4 D5:1 F5:1 E5:1 D5:1 G5:2 G5:2 G5:1 A5:1 E5:1 F5:1 D5:2 D5:2 D5:1 F5:1 E5:1 D5:1 C5:1 C6:1 B5:1 A5:1 G5:1 F5:1 E5:1 D5:1 C5:4 D5:1 F5:1 E5:1 D5:1 G5:2 G5:2 G5:1 A5:1 E5:1 F5:1 D5:2 D5:2 D5:1 F5:1 E5:1 D5:1 C5:1 G5:1 D5:1 E5:1 C5:2 r:2', roots: 'C3 G2 G2 C3 C3 G2 G2 C3' },
  4: { bpm: 126, wave: 'triangle', swing: 0.16, mel: 'G4:2 A#4:1 C5:2 C#5:1 C5:1 A#4:1 G4:3 r:1 F4:2 G4:2 A#4:2 C5:1 D#5:2 C5:1 A#4:1 G4:1 F4:2 D4:2 F4:4 C5:2 D#5:1 F5:2 F#5:1 F5:1 D#5:1 C5:3 r:1 A#4:2 C5:2 D5:1 C5:1 A#4:1 G4:1 F4:1 D4:1 F4:1 F#4:1 G4:5 r:3', roots: 'G2 G2 C3 G2 C3 C3 D3 G2' },
  5: { bpm: 132, wave: 'triangle', clave: 1, mel: 'E5:1 r:1 E5:1 D5:2 C5:1 D5:2 r:1 B4:1 r:1 G4:2 A4:1 B4:2 D5:1 r:1 D5:1 C5:2 A4:1 C5:2 r:1 B4:1 r:1 C5:1 D5:4 G5:1 r:1 G5:1 F5:2 E5:1 F5:2 r:1 D5:1 r:1 B4:2 D5:1 F5:2 E5:1 D5:1 C5:1 B4:2 A4:1 B4:2 C5:5 r:3', roots: 'C3 G2 A2 G2 C3 G2 F2 C3' },
  6: { bpm: 112, wave: 'sine', bell: 1, mel: 'E5:1 B5:1 G5:1 E5:1 F#5:2 B4:2 D5:1 A5:1 F#5:1 D5:1 E5:4 C5:1 G5:1 E5:1 C5:1 D5:2 G4:2 B4:1 F#5:1 D#5:1 B4:1 E5:4 G5:2 F#5:1 E5:1 B5:4 A5:2 G5:1 F#5:1 D5:4 E5:1 G5:1 C6:1 B5:1 A5:2 F#5:2 G5:2 F#5:2 E5:4', roots: 'E2 D3 C3 B2 E2 D3 C3 E2' },
  7: { bpm: 128, wave: 'sawtooth', drone: 1, mel: 'D4:1 D4:1 A4:2 G4:1 A4:1 C5:2 A4:2 G4:1 F4:1 G4:4 D4:1 D4:1 A4:2 C5:1 D5:1 C5:2 A4:1 G4:1 F4:1 G4:1 D4:4 D5:2 D5:1 F5:1 D5:2 C5:2 A4:1 C5:1 A4:1 G4:1 A4:4 C5:1 A4:1 G4:1 F4:1 G4:1 A4:1 F4:1 E4:1 D4:6 r:2', roots: 'D2 G2 D2 D2 D2 A2 C3 D2' },
  8: { bpm: 104, wave: 'triangle', bell: 1, mel: 'A4:2 A4:2 B4:4 A4:2 A4:2 B4:4 A4:2 B4:2 C5:2 B4:2 A4:2 B4:1 A4:1 F4:4 E4:2 C4:2 E4:2 F4:2 E4:2 E4:1 C4:1 B3:4 A4:2 B4:2 C5:2 B4:2 A4:2 B4:1 A4:1 F4:4', roots: 'A2 A2 F2 D3 A2 E2 F2 D3' },
  9: { bpm: 124, wave: 'square', arp: 1, mel: 'C5:1 G5:1 D#5:1 C5:1 A#4:1 C5:1 D#5:1 G5:1 G#5:3 G5:1 D#5:4 A#4:1 F5:1 D5:1 A#4:1 G4:1 A#4:1 D5:1 F5:1 G5:3 F5:1 D5:4 C5:2 D#5:2 G5:2 A#5:2 G#5:2 G5:2 D#5:2 C5:2 D5:1 D#5:1 F5:1 D5:1 A#4:2 D5:2 C5:6 r:2', roots: 'C2 G#2 A#2 G2 C2 G#2 A#2 C2' },
  10: { bpm: 96, wave: 'sine', bell: 1, arp: 1, mel: 'F#5:3 E5:1 C#5:4 A4:2 C#5:2 E5:4 D5:3 C#5:1 B4:4 E5:2 D5:2 C#5:4 F#5:3 G#5:1 A5:4 G#5:2 E5:2 C#5:4 D5:2 E5:2 F#5:2 E5:2 C#5:6 r:2', roots: 'F#2 A2 D3 E2 F#2 C#3 D3 F#2' },
  11: { bpm: 176, wave: 'square', oom: 1, mel: 'C5:1 E5:1 G5:1 E5:1 A5:2 G5:2 F5:1 A5:1 G5:1 F5:1 E5:4 D5:1 F5:1 A5:1 F5:1 B5:2 A5:2 G5:1 F5:1 E5:1 D5:1 C5:4', roots: 'C3 F2 G2 C3' },
  boss: { bpm: 164, wave: 'sawtooth', drive: 1, mel: 'E4:1 E4:1 G4:1 E4:1 A#4:2 A4:2 E4:1 E4:1 G4:1 A4:1 G4:1 E4:1 D4:2 E4:1 E4:1 G4:1 E4:1 B4:2 A#4:2 A4:1 G4:1 F#4:1 D#4:1 E4:4 G4:1 G4:1 A#4:1 G4:1 C5:2 B4:2 G4:1 A#4:1 C5:1 C#5:1 D5:1 C#5:1 A#4:2 E5:1 D5:1 B4:1 G4:1 F#4:1 A4:1 C5:1 D#5:1 E5:6 r:2', roots: 'E2 E2 E2 B2 G2 G2 A2 E2' },
};
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return m ? 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) - 9) / 12 + (+m[3] - 4)) : 0; };
for (const t of Object.values(T)) {
  t.roots = t.roots.split(' ').map(hz); t.len = t.roots.length * 8; t.at = {};
  let p = 0; for (const n of t.mel.split(' ')) { const [a, d] = n.split(':'); if (a !== 'r') t.at[p] = [hz(a), +d]; p += +d; }
  if (p !== t.len) console.warn('tune length', p, t.len);
}
export const tuneLengths = Object.entries(T).map(([k, t]) => [k, t.mel.split(' ').reduce((a, n) => a + +n.split(':')[1], 0), t.len]);
let step = 0, next = 0;
export function setTune(k) { if (sound.tune === k) return; sound.tune = k; step = 0; if (ctx) next = ctx.currentTime + 0.1; }
export function tickMusic(hurry) {
  if (!ctx || ctx.state !== 'running' || sound.tune === null) return;
  const t = T[sound.tune], e = 30 / t.bpm / (hurry ? 1.28 : 1);
  if (next < ctx.currentTime - 0.3) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.16) {
    const s = step % t.len, at = next - ctx.currentTime + (s % 2 ? (t.swing || 0) * e : 0), r = t.roots[Math.floor(s / 8)], b = s % 8;
    const n = t.at[s];
    if (n) { const d = Math.max(0.08, n[1] * e * (t.bell ? 1.5 : 0.92)); tone(t.wave, n[0], n[0], d, t.wave === 'sine' ? 0.34 : t.wave === 'triangle' ? 0.34 : 0.14, at, music); if (t.bell) tone('sine', n[0] * 2, n[0] * 2, d * 0.5, 0.1, at, music); else tone('triangle', n[0] / 2, n[0] / 2, d, 0.12, at, music); }
    if (t.oom) { if (b % 2 === 0) tone('triangle', b % 4 ? r * 2 : r, b % 4 ? r * 2 : r, e * 1.3, 0.38, at, music); if (b % 2) for (const q of [2, 3]) tone('square', r * q, r * q, e * 0.5, 0.035, at, music); }
    else if (t.drone) { if (b === 0) { tone('sawtooth', r, r * 1.004, e * 8, 0.16, at, music); tone('sawtooth', r * 1.5, r * 1.5, e * 8, 0.07, at, music); } if ([0, 3, 6].includes(b)) tone('triangle', r, r, e, 0.3, at, music); }
    else if (t.drive) tone('sawtooth', b % 4 === 3 ? r * 2 : r, b % 4 === 3 ? r * 2 : r, e * 0.8, 0.17, at, music);
    else if (t.clave) { if ([0, 3, 4, 7].includes(b)) tone('triangle', b > 3 ? r * 1.5 : r, b > 3 ? r * 1.5 : r, e * 1.2, 0.4, at, music); }
    else if ([0, 3, 4, 6].includes(b)) tone('triangle', b === 6 ? r * 1.5 : r, b === 6 ? r * 1.5 : r, e * 1.6, 0.36, at, music);
    if (t.arp) { const q = r * 4 * [1, 1.5, 2, 1.5][s % 4]; tone('square', q, q, e * 0.5, 0.028, at, music); }
    if (b % 4 === 0) tone('sine', 140, 42, 0.12, t.bell ? 0.2 : 0.5, at, music);
    if (b % 4 === 2 && !t.bell) hiss(1800, 900, 0.8, 0.09, 0.22, at, music);
    if (b % 2 || t.clave) hiss(8000, 7000, 1, 0.03, t.bell ? 0.05 : 0.11, at, music, 'highpass');
    if (t.clave && [0, 3, 6, 10, 12].includes(s % 16)) tone('square', 1700, 1500, 0.04, 0.05, at, music);
    step++; next += e;
  }
}
