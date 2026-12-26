// All sound and music is made here, note by note.
let ctx = null, master, music, sfx, musicOut, sfxOut, noise;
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

export function play(e) {
  if (!ctx || ctx.state !== 'running') return;
  switch (e.type) {
    case 'jump': tone('square', 280, 640, 0.13, 0.05); break;
    case 'land': tone('triangle', 150, 80, 0.06, 0.08); break;
    case 'ride': tone('sine', 240, 420, 0.12, 0.16); break;
    case 'blow': tone('sine', 220, 760, 0.12, 0.2); hiss(700, 1800, 2, 0.1, 0.1); break;
    case 'trap': tone('sine', 900, 380, 0.12, 0.2); tone('sine', 500, 1000, 0.14, 0.14, 0.08); break;
    case 'catch': tone('sine', 700, 1300, 0.09, 0.16); break;
    case 'pop': tone('sine', e.full ? 700 : 900, e.full ? 1800 : 1500, 0.05, 0.16); hiss(3000, 5000, 1, 0.04, 0.12); break;
    case 'popfoe': { const f = 523 * 2 ** (Math.min(8, e.n - 1) / 6); arp([f, f * 1.26, f * 1.5], 'square', 0.045, 0.1, 0.06); break; }
    case 'turned': tone('triangle', 500, 240, 0.08, 0.12); break;
    case 'food': arp([988, 1319], 'square', 0.055, 0.09, 0.05); break;
    case 'appear': arp([1047, 1319, 1568], 'sine', 0.06, 0.14, 0.08); break;
    case 'item': arp([523, 659, 784, 1047], 'square', 0.055, 0.12, 0.06); break;
    case 'letter': arp([784, 988, 1319, 1568], 'triangle', 0.06, 0.18, 0.13); break;
    case 'extend': arp([523, 659, 784, 1047, 1319, 1568, 2093], 'square', 0.08, 0.22, 0.08); break;
    case 'life': arp([659, 784, 1319, 1047, 1175, 1568], 'square', 0.08, 0.13, 0.07); break;
    case 'escape': case 'angry': tone('sawtooth', 180, 420, 0.22, 0.1); tone('sawtooth', 260, 560, 0.2, 0.08, 0.12); break;
    case 'tele': tone('square', e.boss ? 90 : 330, e.boss ? 260 : 520, e.boss ? 0.6 : 0.16, 0.05); break;
    case 'shot': if (e.kind === 'laser') tone('sawtooth', 1500, 240, 0.16, 0.06); else if (e.kind === 'fireball') hiss(900, 200, 1, 0.24, 0.16); else tone('triangle', 420, 240, 0.1, 0.08); break;
    case 'smash': hiss(6000, 3000, 2, 0.18, 0.2); arp([2093, 1760, 2637], 'triangle', 0.03, 0.08, 0.05); break;
    case 'element': if (e.kind === 'fire') hiss(300, 1600, 0.8, 0.6, 0.4); else if (e.kind === 'water') { hiss(900, 400, 0.7, 1.4, 0.32); tone('sine', 300, 700, 0.4, 0.1); } else { hiss(6000, 300, 0.5, 0.45, 0.4); tone('sawtooth', 1200, 60, 0.35, 0.12); } break;
    case 'superfire': hiss(400, 2400, 0.7, 0.55, 0.6); tone('sawtooth', 120, 60, 0.5, 0.2); break;
    case 'wave': hiss(200, 3500, 0.6, 1.1, 0.7); tone('sine', 60, 240, 0.9, 0.5); arp([392, 523, 659, 784, 1047], 'square', 0.06, 0.25, 0.06); break;
    case 'die': arp([660, 622, 523, 440, 330, 220], 'square', 0.09, 0.13, 0.08); break;
    case 'revive': arp([330, 440, 660], 'triangle', 0.07, 0.14, 0.14); break;
    case 'wrap': tone('sine', 700, 260, 0.2, 0.1); break;
    case 'hurry': arp([880, 880, 880, 1175], 'square', 0.13, 0.1, 0.08); break;
    case 'chaser': [130.8, 155.6, 185, 220].forEach((f) => tone('sawtooth', f * 1.02, f * 0.94, 1.5, 0.07)); break;
    case 'clear': arp([523, 659, 784, 1047, 784, 1047], 'square', 0.09, 0.15, 0.07); break;
    case 'scroll': tone('sine', 200, 640, 1.3, 0.12); hiss(300, 900, 0.8, 1.3, 0.1); break;
    case 'door': case 'warp': arp([330, 415, 494, 659, 831, 988, 1319], 'sine', 0.07, 0.3, 0.13); break;
    case 'waffle': arp([523, 659, 784, 1047, 1319, 1568, 2093, 2637], 'triangle', 0.09, 0.45, 0.13); break;
    case 'stomp': tone('sine', 120, 35, 0.32, 0.5); hiss(400, 90, 0.8, 0.25, 0.3); break;
    case 'roll': hiss(200, 700, 1, 0.9, 0.3); break;
    case 'bossHit': tone('sawtooth', e.n > 2 ? 260 : 340, 80, e.n > 2 ? 0.35 : 0.12, e.n > 2 ? 0.2 : 0.09); break;
    case 'bossTrap': tone('sine', 200, 1200, 0.7, 0.3); hiss(3000, 200, 0.6, 0.8, 0.4); break;
    case 'bossDead': hiss(3000, 60, 0.5, 1.3, 0.6, 0, sfx, 'lowpass'); tone('sine', 110, 28, 1.1, 0.6); break;
    case 'coin': arp([988, 1319], 'square', 0.08, 0.35, 0.1); break;
    case 'won': arp([523, 523, 523, 659, 784, 659, 784, 1047, 1319, 1568], 'square', 0.13, 0.26, 0.09); break;
    case 'over': arp([392, 330, 262, 196], 'triangle', 0.24, 0.36, 0.2); break;
  }
}

// ---------------------------------------------------------------- tunes, all written for this game
// mel: "note:eighths" (r is a rest). roots: one bass note for every eight eighths.
const T = {
  walk: { bpm: 132, wave: 'square', oom: 1, swing: 0.12, mel: 'G4:1 r:1 B4:1 D5:1 r:1 E5:2 D5:1 C5:2 A4:1 C5:1 E5:3 r:1 F#5:1 E5:1 D5:1 A4:1 C5:2 B4:1 A4:1 B4:3 G4:1 D4:2 r:2 E4:1 G4:1 C5:2 B4:1 C5:1 E5:2 D5:1 B4:1 G4:2 F#4:1 G4:1 B4:2 A4:1 C5:1 E5:1 G5:1 F#5:2 D5:2 G5:3 D5:1 G4:2 r:2', roots: 'G2 C3 D3 G2 C3 G2 D3 G2' },
  crystal: { bpm: 118, wave: 'triangle', arp: 1, mel: 'A4:1 E5:1 r:1 C5:1 D5:1 E5:3 G5:2 F5:1 E5:1 C5:4 F4:1 C5:1 r:1 A4:1 B4:1 C5:3 D5:2 B4:1 G#4:1 E4:4 A4:1 C5:1 E5:1 A5:1 G5:2 E5:2 F5:1 E5:1 D5:1 F5:1 E5:2 C5:2 D5:1 F5:1 A5:2 G#5:2 E5:2 A5:3 E5:1 A4:2 r:2', roots: 'A2 F2 F2 E2 A2 D3 E2 A2' },
  deep: { bpm: 126, wave: 'sawtooth', drive: 1, mel: 'D4:2 F4:1 A4:1 r:1 G4:1 F4:1 E4:1 F4:2 D4:2 C4:2 D4:2 D4:2 F4:1 A4:1 r:1 C5:1 A4:1 G4:1 A4:6 r:2 A#4:2 A4:1 G4:1 r:1 F4:1 G4:2 A4:2 G4:1 F4:1 E4:2 C4:2 F4:1 E4:1 F4:1 G4:1 A4:1 C5:1 A4:1 G4:1 E4:1 F4:1 D4:4 r:2', roots: 'D2 A#2 D2 A2 G2 A2 A#2 D2' },
  jolly: { bpm: 144, wave: 'square', clave: 1, mel: 'C5:1 r:1 G4:1 C5:1 E5:1 r:1 D5:1 C5:1 A4:2 C5:1 A4:1 F4:2 A4:2 B4:1 r:1 G4:1 B4:1 D5:1 r:1 F5:1 D5:1 E5:3 C5:1 G4:2 r:2 E5:1 r:1 C5:1 E5:1 G5:1 r:1 F5:1 E5:1 D5:2 F5:1 D5:1 A4:2 C5:2 B4:1 D5:1 G5:1 F5:1 E5:1 D5:1 B4:1 D5:1 C5:3 G4:1 C5:2 r:2', roots: 'C3 F2 G2 C3 C3 F2 G2 C3' },
  boss: { bpm: 160, wave: 'sawtooth', drive: 1, mel: 'E4:1 r:1 E4:1 F4:1 E4:1 D#4:1 E4:2 B4:2 A#4:1 A4:1 G4:2 F4:2 E4:1 r:1 E4:1 F4:1 G4:1 F4:1 G4:2 A4:1 G4:1 F4:1 D#4:1 E4:4 C5:2 B4:1 A4:1 B4:2 E4:2 A4:1 C5:1 E5:2 D#5:2 B4:2 E5:1 D5:1 C5:1 B4:1 A#4:1 A4:1 G4:1 F4:1 E4:4 r:4', roots: 'E2 G2 E2 B2 C3 A2 B2 E2' },
  secret: { bpm: 92, wave: 'sine', bell: 1, arp: 1, mel: 'E5:2 G5:2 B5:3 A5:1 G5:2 E5:2 D5:4 C5:2 E5:2 G5:3 F#5:1 E5:6 r:2', roots: 'C3 G2 A2 E2' },
  story: { bpm: 104, wave: 'triangle', oom: 1, swing: 0.14, mel: 'G4:2 B4:1 D5:1 G5:3 E5:1 D5:2 B4:1 G4:1 A4:4 C5:2 B4:1 A4:1 B4:3 G4:1 A4:2 F#4:2 G4:4', roots: 'G2 D3 C3 G2' },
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
