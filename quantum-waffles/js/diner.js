// Inside the diner. The person behind the counter hasn't been designed yet, so a bell does the job for now.
import { THREE, INK, paint, Build, build, inkLine, picture, drawn, dice, GLOW, HEAD, FONT } from './kit.js';
import { WORLDS, MEALS } from './levels.js';
import { crag, globe, skyTexture } from './terrain.js';
import { stage, lights } from './stage.js';
import { Person, stand, walk, leap, sitting } from './people.js';
import { save } from './planet.js';
import { input } from './input.js';
import { play } from './audio.js';
const FLOOR = 240, WIDE = 1080, BELL = 560, STOOLS = [390, 475, 645, 730], RIGHT = 1.2; // the floor is at 240 so jumps read downward as on the ground
let room = null;
export class Diner {
  constructor(game) { this.g = game; this.p = { x: 110, y: FLOOR, face: 1, vx: 0, phase: 0, t: 0 }; this.cam = 200; this.t = 0; this.meal = null; this.stage(); }
  serve(m) { this.meal = { ...m, t: 0 }; this.p.x = STOOLS[2]; this.p.face = 1; this.p.vx = 0; play('bell'); }
  update(dt) {
    const p = this.p; this.t += dt; p.t += dt;
    if (this.meal) { this.meal.t += dt; this.prompt = null; if (this.meal.t > 3.4) { const m = this.meal; this.meal = null; this.g.fed(m); } }
    else {
      const w = Math.abs(input.x) > .2 ? input.x * 168 : 0; p.vx += (w - p.vx) * Math.min(1, dt * 12); if (w) p.face = Math.sign(w); p.x = Math.max(50, Math.min(WIDE - 60, p.x + p.vx * dt)); p.phase += Math.abs(p.vx) * dt * .062;
      if (input.hit.jump && !p.air) { p.air = true; p.vy = -330; play('jump'); } if (p.air) { p.vy += 900 * dt; p.y += p.vy * dt; if (p.y >= FLOOR) { p.y = FLOOR; p.air = false; } }
      const bell = p.x > 340 && p.x < 780, door = p.x < 150; this.prompt = bell ? 'RING BELL' : door ? 'GO OUT' : null; if (input.hit.act) { if (bell) { play('bell'); this.g.counter(); } else if (door) { play('door'); this.g.go('planet', { from: 'diner' }); return; } }
    }
    this.cam += (p.x + p.face * 50 - this.cam) * Math.min(1, dt * 4);
  }
  goal() { return save.ate.breakfast ? 'Lunch and dinner are on the menu too' : 'Ring the bell to sell your haul and order'; }
  stage() {
    if (room) { Object.assign(this, room); return; }
    const S = this.scene = new THREE.Scene(), L = WORLDS[1].look, r = dice(31); S.background = skyTexture(L.sky); this.light = lights(S, { sky: '#fff0d8', ground: '#a0604a', a: 1.45, b: 1.5, from: [-260, 330, 900], reach: 760 });
    // outside the windows: three ranges and the other world
    for (const [z, gap, w, h, c, cap, line] of [[-1100, 190, 170, 360, L.near, L.mid, 2], [-2600, 480, 420, 900, L.mid, L.far, 4], [-6000, 1200, 1000, 2100, L.far, '#e8b89a', 8]]) { const b = new Build(), side = 900 - z; for (let x = -side; x < WIDE + side; x += gap * (.6 + r() * .9)) crag(b, x, -300, z, w * (.5 + r() * .8), 280 + h * (.25 + r() * .7), w * .7, c, cap, r); S.add(b.model({ line: inkLine(line), shadow: false })); }
    const moon = globe(WORLDS[0].look, 620, 9); moon.position.set(2400, 2100, -9000); S.add(moon);
    const WALL = -205, TOP = 300, wall = new THREE.Shape([[-700, 0], [WIDE + 700, 0], [WIDE + 700, TOP], [-700, TOP]].map((q) => new THREE.Vector2(...q))), hole = (x, y, w, h, q) => { const p = new THREE.Path(), a = w / 2 - q, b = h / 2 - q; p.absarc(x + a, y + b, q, 0, Math.PI / 2); p.absarc(x - a, y + b, q, Math.PI / 2, Math.PI); p.absarc(x - a, y - b, q, Math.PI, Math.PI * 1.5); p.absarc(x + a, y - b, q, Math.PI * 1.5, Math.PI * 2); p.closePath(); return p; }, WIN = [[258, 164, 172, 118], [868, 164, 172, 118], [-190, 164, 172, 118], [1330, 164, 172, 118]]; for (const w of WIN) wall.holes.push(hole(...w, 22));
    S.add(build((b) => {
      b.add(new THREE.ExtrudeGeometry(wall, { depth: 14, bevelEnabled: false }), '#ecd7a8', 0, 0, WALL - 14); for (const [x, y, w, h] of WIN) { const s = new THREE.Shape(hole(x, y, w + 18, h + 18, 28).getPoints(6)); s.holes.push(hole(x, y, w - 2, h - 2, 21)); b.add(new THREE.ExtrudeGeometry(s, { depth: 10, bevelEnabled: false }), '#d5dcda', 0, 0, WALL); b.box('#d5dcda', x, y, WALL + 4, 6, h, 6); }
      b.box('#4f8f8a', WIDE / 2, 42, WALL + 2, WIDE + 1400, 84, 5); b.box('#d5dcda', WIDE / 2, 86, WALL + 5, WIDE + 1400, 6, 10); for (let x = -600; x < WIDE + 600; x += 36) b.box('#3f7a76', x, 42, WALL + 5, 3, 80, 1.4); b.box('#c2432f', WIDE / 2, TOP - 12, WALL + 6, WIDE + 1400, 26, 12); b.box('#f4e6c4', WIDE / 2, TOP + 6, -60, WIDE + 1400, 12, 320); b.box('#c9d2d2', WIDE / 2, TOP + 36, 96, WIDE + 1400, 60, 12); b.box('#c2432f', WIDE / 2, TOP + 28, 103, WIDE + 1400, 16, 4); b.box('#241b22', WIDE / 2, TOP + 566, 90, WIDE + 1400, 1000, 10);
      // ceiling lamps
      for (const x of [170, 372, 752, 960]) { b.rod('#5b4a3a', [x, TOP, -70], [x, 254, -70], 1.6); b.spin('#c2432f', [[25, -16], [20, -4], [8, 5], [0, 8]], x, 250, -70); b.ball('#ffe9a8', x, 236, -70, 9); }
      // door out
      b.soft('#8c2f26', 104, 88, WALL + 6, 104, 176, 12, 10); b.soft('#c2432f', 104, 86, WALL + 13, 86, 164, 8, 8); b.soft('#ffdf8e', 104, 118, WALL + 18, 56, 70, 3, 26); b.soft('#e8d9a8', 136, 80, WALL + 22, 7, 30, 7, 3);
      // back counter with a pie case, coffee machine and cups
      b.box('#c9d2d0', BELL, 40, -178, 440, 80, 46); b.box('#e8ece8', BELL, 83, -176, 452, 7, 54); for (let i = 0; i < 7; i++) { b.box('#aeb9b8', 377 + i * 61, 40, -154, 54, 64, 2); b.box('#8d9a9f', 377 + i * 61, 62, -152, 20, 4, 3); }
      for (const y of [92, 112]) { b.tube('#d5dcda', 415, y, -172, 34, 3, {}, 34, 22); for (const [x, z] of [[-12, 6], [13, -2]]) { b.tube('#d98a4a', 415 + x, y + 5, -172 + z, 13, 6, {}, 11, 16); b.tube('#a93d34', 415 + x, y + 9, -172 + z, 10, 1.5); } } b.ball('#dff1ee', 415, 131, -172, 5); b.soft('#aab4b6', 690, 116, -176, 74, 60, 40, 8); b.box('#4a5560', 690, 128, -155, 52, 16, 3); for (const x of [674, 706]) { b.tube('#8d9a9f', x, 104, -150, 4, 8); b.tube('#fdf7e6', x, 91, -150, 7, 10); } for (let i = 0; i < 6; i++) b.tube('#fdf7e6', 485 + (i % 3) * 21, 93 + (i > 2 ? 13 : 0), -170, 8, 12, {}, 9);
      // the counter
      b.box('#c2432f', BELL, 27, -78, 470, 54, 44); for (const y of [14, 27, 40]) b.box('#e8d6b4', BELL, y, -55, 472, 4, 2); for (const s of [-1, 1]) b.tube('#c2432f', BELL + s * 235, 27, -78, 22, 54); b.box('#e4eae7', BELL, 57, -78, 480, 7, 56); for (const s of [-1, 1]) b.tube('#e4eae7', BELL + s * 240, 57, -78, 28, 7, {}, 28, 20); b.box('#aab4b6', BELL, 57, -49.4, 480, 3, 1.4);
      b.tube('#5b4a3a', BELL, 62, -66, 15, 4); b.ball('#ffd36b', BELL, 64, -66, 12, { s: [1, .85, 1] }); b.tube('#ffd36b', BELL, 76, -66, 2.4, 4); for (const x of [430, 700]) { b.box('#aab4b6', x, 68, -74, 12, 16, 9); b.box('#fdf7e6', x, 70, -74, 9, 16, 6); b.tube('#c2432f', x + 17, 67, -74, 4, 14); b.tube('#ffd36b', x + 27, 67, -74, 4, 14); }
      for (const x of STOOLS) { b.tube('#8d9a9f', x, 2, -22, 17, 4); b.tube('#aab4b6', x, 17, -22, 4, 30); b.tube('#d5dcda', x, 31, -22, 17, 4); b.tube('#4f8f8a', x, 36, -22, 17, 7, {}, 15); }
      // jukebox
      b.at(985, 0, -172, () => { b.soft('#8c4a2e', 0, 74, 0, 96, 148, 50, 44); b.soft('#5b2f22', 0, 46, 24, 72, 78, 8, 6); for (let i = 0; i < 7; i++) b.box('#c98a4a', -27 + i * 9, 46, 29, 3, 66, 2); b.box('#ffdf8e', 0, 104, 26, 62, 26, 6); for (let i = 0; i < 5; i++) b.box('#8c4a2e', -22 + i * 11, 104, 30, 1.6, 20, 1); });
    }));
    this.arc = build((b) => b.at(985, 104, -144, () => { b.ring('#ffffff', 0, 4, 0, 40, 4.5, {}, Math.PI); for (const s of [-1, 1]) b.rod('#ffffff', [s * 40, 4, 0], [s * 40, -96, 0], 4.5); }), { line: inkLine(1.4), material: new THREE.MeshBasicMaterial(), shadow: false }); S.add(this.arc);
    const out = picture(drawn(256, 96, (g) => { g.fillStyle = '#26323a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffdf8e'; g.font = `600 70px ${HEAD}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OUT', 128, 53); }), 58, 22, false); out.position.set(104, 196, WALL + 12); S.add(out);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(WIDE + 1400, 504), paint({ map: drawn(128, 128, (g) => { g.fillStyle = '#f3e6c6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b8402f'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); g.strokeStyle = '#1d1a20'; g.lineWidth = 2; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: new THREE.Vector2((WIDE + 1400) / 72, 504 / 72) }) }, .15)); floor.rotation.x = -Math.PI / 2; floor.position.set(WIDE / 2, 0, 50); floor.receiveShadow = true; S.add(floor);
    S.add(build((b) => { b.box('#c9d2d2', WIDE / 2, -22, 300, WIDE + 1400, 44, 10); b.box('#c2432f', WIDE / 2, -22, 306, WIDE + 1400, 14, 3); b.box('#241b22', WIDE / 2, -900, 296, WIDE + 1400, 1716, 10); }, { shadow: false }));
    S.add(build((b) => { for (const x of [-60, 330, 790, 1180]) { b.soft('#8c2f26', x, 14, 250, 150, 44, 22, 16); b.box('#e8d6b4', x, 24, 262, 120, 5, 2); } }, { line: inkLine(1.4) })); // booths between us and the room
    this.board(); for (const [x, k] of [[170, 1.2], [560, 1.6], [960, 1.2]]) { const l = new THREE.PointLight('#ffe2a8', k, 520, .5); l.position.set(x, 210, 20); S.add(l); }
    this.who = new Person('frankie'); S.add(this.who.group); this.dish = new THREE.Group(); this.dish.position.set(STOOLS[2] + 6, 61, -64); S.add(this.dish); room = { scene: S, light: this.light, arc: this.arc, who: this.who, dish: this.dish };
  }
  board() { const key = JSON.stringify(save.ate); if (this.scene.key === key) return; this.scene.key = key; if (this.scene.menu) this.scene.remove(this.scene.menu); const t = drawn(1024, 480, (g) => { g.fillStyle = '#26323a'; g.fillRect(0, 0, 1024, 480); g.strokeStyle = '#d5dcda'; g.lineWidth = 16; g.strokeRect(8, 8, 1008, 464); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#ff9a78'; g.font = `600 64px ${HEAD}`; g.fillText('TODAY', 512, 78); MEALS.forEach((m, i) => { const y = 180 + i * 98; g.font = `600 80px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#fdf0cf'; g.fillText(m.name.toUpperCase(), 70, y); g.textAlign = 'right'; g.fillStyle = '#8ff0ea'; g.fillText(`$${m.price}`, 954, y); if (save.ate[m.id]) { g.strokeStyle = '#ffd36b'; g.lineWidth = 12; g.beginPath(); g.moveTo(690, y); g.lineTo(712, y + 22); g.lineTo(752, y - 26); g.stroke(); } }); }); const m = this.scene.menu = picture(t, 268, 126, false); m.position.set(BELL, 208, -194); this.scene.add(m); }
  plate(m) { // the meal, one bite smaller each time
    const left = Math.max(0, 1 - Math.max(0, m.t - .6) / 2.6), n = Math.ceil(left * 6); if (this.bites === n) return; this.bites = n; this.dish.clear(); this.dish.add(build((b) => { b.tube('#fdf7e6', 0, 1.5, 0, 14, 3, {}, 21, 24); if (!n) return; const w = 26 * n / 6, x = 13 - w / 2;
      if (m.id === 'breakfast') for (let i = 0; i < 3; i++) { b.box('#e2a44c', x, 6 + i * 5.4, 0, w, 4.6, 24); for (let k = -1; k <= 1; k++) { b.box('#b87426', x, 8.6 + i * 5.4, k * 7, w, .8, 1.6); if (Math.abs(k * 7) < w / 2) b.box('#b87426', x + k * 7, 8.6 + i * 5.4, 0, 1.6, .8, 24); } } else { b.box('#b9683a', x, 7, 0, w, 6, 18); if (m.id === 'lunch') b.box('#e2a44c', x, 13, 0, w, 6, 20); else for (const k of [-6, 0, 6]) b.ball('#7fae5a', x, 12, k, 4, {}, 8); }
      if (m.id === 'breakfast' && n > 2) b.box('#fff0a8', x, 21, 0, 7, 4, 7); }, { line: inkLine(.8) })); }
  draw(g, W, H, dt) {
    const p = this.p, half = stage.vw / 2, a = -10, b = WIDE + 10, cx = half * 2 > b - a ? (a + b) / 2 : Math.max(a + half, Math.min(b - half, this.cam)), tall = stage.vh; stage.look(cx, tall > 700 ? -70 : -100, { lift: .1, wide: Math.min(1, 640 / tall + .28) }); this.light.follow(cx, 0); this.board();
    const hue = (this.t * 40) % 360; this.arc.children[0].material.color.setHSL(hue / 360, .85, .64);
    let pose = this.meal ? sitting(41) : p.air ? leap(p.vy < 0) : Math.abs(p.vx) > 10 ? walk(p.phase) : stand(p.t); if (this.meal) { const u = Math.max(0, Math.sin(this.meal.t * 6)); pose = { ...pose, legs: [-1.35, 1.35, -1.32, 1.3], arm: -.95 - u * .5, fore: -.7 - u * .9, nod: .12, quick: 30 }; this.plate(this.meal); } this.dish.visible = !!this.meal; if (!this.meal) this.bites = -1;
    this.who.set(pose, dt); this.who.face(this.meal ? 2.55 : p.face * RIGHT, dt); this.who.group.position.set(p.x, FLOOR - p.y, this.meal ? -20 : 12); stage.render(this.scene);
  }
}
