// Inside the ship: a 3D cutaway with two decks to walk and a ladder between them. On the ground, the real world stands outside it.
import { balloon } from './art.js';
import { THREE, scrap } from './kit.js';
import { stage, lights } from './stage.js';
import { cabin, F } from './cabin.js';
import { starfield } from './space.js';
import { Person, stand, walk, leap, sitting } from './people.js';
import { save, setting } from './planet.js';
import { WORLDS, ARTIFACTS, SUPER } from './levels.js';
import { input } from './input.js';
import { play } from './audio.js';
const UP = 386 * F, LOW = 562 * F, LADDER = 908 * F, SEAT = 1118 * F, ENDS = { [UP]: [574 * F, 1126 * F], [LOW]: [574 * F, 1236 * F] }, FOOT = 749 * F, DOOR = 647 * F, GALLEY = 830 * F, RIGHT = 1.2;
// What the crew say is only there to explain the game; it is all placeholder wording.
const here = () => (save.world === null ? null : WORLDS[save.world]);
const CREW = [
  { k: 'vance', name: 'DR. VANCE', x: 669 * F, deck: UP, says: () => 'Halfway between two worlds, down changes. Whatever planet you are nearer to is the floor.' },
  { k: 'lyra', name: 'PRINCESS LYRA', x: 790 * F, deck: UP, says: () => 'Every diner serves waffles, coffee and pie. Each does something different for you, for ten minutes.' },
  { k: 'sterling', name: 'CAPT. STERLING', x: 1026 * F, deck: UP, says: () => "The pilot's seat is just ahead. Sit down and she will fly any way you steer." },
  { k: 'zeke', name: 'PROF. THORNE', x: 606 * F, deck: LOW, face: -1, says: () => { const n = Object.keys(ARTIFACTS).filter((k) => save.has[k]); return n.length ? `Working so far: ${n.map((k) => ARTIFACTS[k].name.toLowerCase()).join(', ')}.` : 'Each world has a vault, and each vault has a relic. They start working the moment you pick them up.'; } },
  { k: 'sparks', name: "SPARKS O'MALLEY", x: 786 * F, deck: LOW, desk: true, says: () => (here() ? `I hear ${here().station} from here. Go right from where we landed.` : 'Every world out here has a diner on the air.') },
  { k: 'bolt', name: 'BOLT-7', x: 981 * F, deck: LOW, says: () => 'TO MINE: STAND BY ORE AND HOLD THE BUTTON. TO DROP THROUGH A LEDGE: HOLD DOWN. TO TAKE STAIRS: HOLD UP OR DOWN AS YOU WALK.' },
];
const cabins = []; let deep = null;
export class Ship {
  constructor(game, { at = 'bunk' } = {}) {
    this.g = game; const s = { bunk: [985 * F, UP], airlock: [655 * F, LOW], seat: [1088 * F, UP] }[at]; this.p = { x: s[0], y: s[1], face: 1, vx: 0, vy: 0, phase: 0, t: 0, climb: false }; this.cam = { x: s[0], y: s[1] - 60 }; this.t = 0; this.talk = null; this.landed = save.world !== null; this.stage();
  }
  spots() {
    const p = this.p, list = CREW.map((c) => [Math.abs(c.x - p.x), c.deck, 'TALK', () => { play('talk'); this.talk = this.talk === c ? null : c; }]);
    list.push([Math.abs(SEAT - p.x) * .7, UP, 'FLY', () => { play('door'); this.g.go('space', { launch: this.landed }); }], [Math.abs(985 * F - p.x), UP, 'REST', () => { save.hp = save.max; this.g.hud(); play('found'); this.g.toast('Rested. Health is full.'); this.g.keep(); }]);
    if (save.has.griddle) list.push([Math.abs(GALLEY - p.x), UP, 'COOK', () => { if ((save.goods.supplies || 0) < SUPER.cost) { play('hit'); this.g.toast(`The griddle-stone wants ${SUPER.cost} supplies.`); return; } save.goods.supplies -= SUPER.cost; save.buff.super = 600; save.hp = Math.ceil(save.max * 1.75); play('found'); this.g.hud(); this.g.keep(); this.g.toast(`${SUPER.name}. ${SUPER.does}`); }]);
    if (this.landed) list.push([Math.abs(DOOR - p.x) * .7, LOW, 'GO OUT', () => { play('door'); this.g.go('planet'); }]);
    return list.filter((s) => s[0] < 32 && s[1] === p.y).sort((a, b) => a[0] - b[0])[0];
  }
  update(dt) {
    const p = this.p; this.t += dt; p.t += dt; const spot = p.climb || p.air ? null : this.spots(); this.prompt = spot ? spot[2] : null; if (spot && input.hit.act) { spot[3](); if (this.g.scene !== this) return; }
    if (this.talk && (Math.abs(this.talk.x - p.x) > 80 || this.talk.deck !== p.y)) this.talk = null;
    if (p.climb) { p.vy = input.y * 130; p.y = Math.max(UP, Math.min(LOW, p.y + p.vy * dt)); p.x += (LADDER - p.x) * Math.min(1, dt * 14); p.phase += Math.abs(p.vy) * dt * .09; if ((p.y === UP && input.y <= 0) || (p.y === LOW && input.y >= 0)) p.climb = false; }
    else {
      const w = Math.abs(input.x) > .2 ? input.x * 168 : 0; p.vx += (w - p.vx) * Math.min(1, dt * 12); if (w) p.face = Math.sign(w); const deck = p.deck || p.y, [a, b] = ENDS[deck]; p.x = Math.max(a, Math.min(b, p.x + p.vx * dt)); p.phase += Math.abs(p.vx) * dt * .062;
      if (input.hit.jump && !p.air) { p.deck = p.y; p.air = true; p.vy = -290; play('jump'); } if (p.air) { p.vy += 900 * dt; p.y += p.vy * dt; if (p.y >= p.deck) { p.y = p.deck; p.deck = 0; p.air = false; } }
      if (!p.air && Math.abs(p.x - LADDER) < 26 && Math.abs(input.y) > .55 && Math.abs(input.y) > Math.abs(input.x) && ((p.y === UP && input.y > 0) || (p.y === LOW && input.y < 0))) p.climb = true;
    }
    this.cam.x += (p.x + p.face * 50 - this.cam.x) * Math.min(1, dt * 4); this.cam.y += (p.y - 60 - this.cam.y) * Math.min(1, dt * 5);
  }
  goal() { return this.landed && !save.been[here().id] ? 'Take the ladder down and go out through the airlock' : 'Look around, or take the wheel'; }
  stage() {
    const w = save.world, l = this.landed ? setting(w) : null; this.set = l; if (l) { l.ship.visible = false; if (l.loose) { l.scene.remove(l.loose); l.loose = null; } l.lamp.intensity = 0; this.scene = l.scene; this.ox = l.x - DOOR; this.oy = l.y - FOOT; } else { deep ||= (() => { const s = new THREE.Scene(), stars = starfield(); s.background = new THREE.Color('#0f1a2b'); s.add(stars); return { scene: s, stars, light: lights(s, { sky: '#b9cbe6', ground: '#5a4a52', a: 1.2, b: 1.5 }) }; })(); Object.assign(this, deep); this.ox = this.oy = 0; }
    const G = this.group = cabins[+this.landed] ||= cabin(this.landed), H = this.live = new THREE.Group(); G.position.set(this.ox, -this.oy, 0); H.position.copy(G.position); this.scene.add(G, H); this.crew = CREW.map((c) => { const q = new Person(c.k); q.yaw = (c.face || 1) * .55; q.group.position.set(c.x, -c.deck, -24); H.add(q.group); return q; }); this.who = new Person('frankie'); H.add(this.who.group); if (!l) { this.flame = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(32, 170, 14), new THREE.MeshBasicMaterial({ color: '#ffd76f' })); m.rotation.z = Math.PI / 2; m.position.set(0, -[308, 395, 482][i] * F, -34); H.add(m); return m; }); }
  }
  leave() { this.scene.remove(this.group, this.live); scrap(this.live); if (this.set) this.set.ship.visible = true; }
  draw(g, W, H, dt) {
    const p = this.p, half = stage.vw / 2, a = 40, b = 1420, cx = half * 2 > b - a ? (a + b) / 2 : Math.max(a + half, Math.min(b - half, this.cam.x)), x = cx + this.ox, y = this.cam.y + this.oy; stage.look(x, y, { lift: .12 });
    if (this.set) { const s = this.set; s.light.dim(0); s.light.follow(x, y); s.scene.backgroundIntensity = 1; s.land.heaven.follow(x); } else { this.stars.position.x = -((this.t * 60) % 9000) + 3000; this.light.follow(x, y); this.flame.forEach((m, i) => { const k = 1 + Math.sin(this.t * 37 + i * 2) * .16; m.scale.set(1, k, 1); m.position.x = (106 - 85 * k) * F + 10; }); }
    this.group.glow.intensity = 3 + Math.sin(this.t * 3) * .9; this.group.core.children[0].material.color.setScalar(.88 + Math.sin(this.t * 3) * .12);
    this.crew.forEach((q, i) => { const c = CREW[i], me = this.talk === c, near = Math.abs(c.x - p.x) < 110 && Math.abs(c.deck - p.y) < 20, dir = near ? Math.sign(p.x - c.x) || 1 : (c.face || 1); q.set({ ...stand(this.t + i * 1.7), ...(c.k === 'vance' ? { arm: -.5, fore: -1.1 } : c.k === 'zeke' ? { arm: -.4, fore: -.9 } : {}), ...(me ? { far: -.7 + Math.sin(this.t * 5) * .15, farfore: -1.0, nod: Math.sin(this.t * 6) * .05 } : {}) }, dt); q.face(near ? dir * .95 : dir * .55, dt); });
    const who = this.who, seat = !p.climb && !p.air && p.y === UP && p.x > SEAT - 12 && Math.abs(p.vx) < 10; let pose; if (p.climb) { const s = Math.sin(p.phase); pose = { legs: [-.75 + s * .4, 1.1, -.75 - s * .4, 1.1], arm: -2.5 + s * .4, far: -2.5 - s * .4, fore: -.4, farfore: -.4, quick: 30 }; } else pose = p.air ? leap(p.vy < 0) : seat ? sitting(37) : Math.abs(p.vx) > 10 ? walk(p.phase) : stand(p.t);
    who.set(pose, dt); who.face(p.climb ? Math.PI : seat ? 1.45 : p.face * RIGHT, dt); this.z = (this.z || 0) + ((p.climb ? -30 : seat ? 0 : 8) - (this.z || 0)) * Math.min(1, dt * 12); who.group.position.set(p.x, -p.y, this.z);
    stage.render(this.scene); if (this.talk) { const c = this.talk, [sx, sy] = stage.spot(c.x + this.ox, c.deck + this.oy - 100, -24); balloon(g, c.name, c.says(), sx, sy, W, 92); }
  }
}
