// The New Game page, which is also what the mirror at home shows: how the explorer looks (the user's design, 2026-12-29).
// The choices are in selves.js. Nothing here may speak of gender: the bodies are shown as pictures, named only for screen readers as the first and the second.
import { CLOTHES, PARTS, LOOK, NAMES } from './items.js';
import { BODIES, SKINS, HAIRS, TINTS, EYES, BEARDS, DYES, LONGEST, named, anyone } from './selves.js';

const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const TABS = { body: 'Body', hair: 'Hair', face: 'Face', clothes: 'Clothes' }, TITLE = { hat: 'Hat', neck: 'Scarf', top: 'Top', legs: 'Trousers, shorts and skirts', feet: 'Shoes' };
export class Maker {
  constructor(stage, sfx) {
    this.stage = stage; this.sfx = sfx; this.t = 0; this.turn = 0.35; const spin = $('stand'); let id = null, x = 0;
    spin.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; x = e.clientX; try { spin.setPointerCapture(id); } catch {} });
    spin.addEventListener('pointermove', (e) => { if (e.pointerId === id) { this.turn += (e.clientX - x) * 0.012; x = e.clientX; } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) spin.addEventListener(n, (e) => { if (e.pointerId === id) id = null; });
    for (const [b, d] of [['spinl', -1], ['spinr', 1]]) $(b).onclick = () => { this.goal = (this.goal ?? this.turn) + d * (Math.PI / 4); this.sfx('tap'); }; spin.addEventListener('pointerdown', () => (this.goal = undefined));
    $('chance').onclick = () => { const { name } = this.self; Object.assign(this, anyone(this.has)); this.self.name = name; this.sfx('pick'); this.fill(); }; $('made').onclick = () => this.end({ self: this.self, look: this.look }); $('unmade').onclick = () => this.end(null);
  }
  // Opens the page. `now` is who the player is already, at the mirror; for a new game there is nobody yet, and it starts from someone picked by chance. Answers with { self, look }, or null if the player went back.
  open(now, has = (id) => !CLOTHES[id].cost) {
    this.has = has; Object.assign(this, now ? { self: { ...now.self, dye: { ...now.self.dye } }, look: { ...now.look } } : anyone(has)); this.tab = 'body'; this.turn = 0.35; this.goal = undefined; $('makerhead').textContent = now ? 'Mirror' : 'New game'; $('made').textContent = now ? 'Done' : 'Begin'; $('unmade').textContent = now ? 'Cancel' : 'Back'; $('maker').classList.remove('hidden'); this.fill(); $('made').focus({ preventScroll: true });
    return new Promise((ok) => (this.done = ok));
  }
  end(v) { if (!this.done) return; const ok = this.done; this.done = null; $('maker').classList.add('hidden'); this.heads = null; ok(v); }
  draw(dt) { this.t += dt; if (this.goal !== undefined) { this.turn += (this.goal - this.turn) * (1 - Math.exp(-dt * 10)); } this.stage.showroom($('stand').getBoundingClientRect(), this.look, this.self, this.turn, this.t); }
  // the pictures are kept while the page is open
  head(self, look, back) { const m = (this.heads ??= new Map()), k = JSON.stringify([self.skin, self.hair, self.tint, self.eyes, self.beard, back]); if (!m.has(k)) m.set(k, this.stage.headshot(look, self, back)); return m.get(k); }
  row(name, cls, list) { const d = el('div', cls); d.setAttribute('role', 'group'); d.setAttribute('aria-label', name); d.append(...list); return [el('h3', '', name), d]; }
  choice(cls, name, on, pick) { const b = el('button', cls + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-label', name); b.title = name; b.setAttribute('aria-pressed', on); b.onclick = () => { pick(); this.sfx('tap'); const all = [...$('choices').querySelectorAll('button')], i = all.indexOf(b); this.fill(); $('choices').querySelectorAll('button')[i]?.focus({ preventScroll: true }); }; return b; }
  pictured(name, src, on, pick) { const b = this.choice('slot', name, on, pick), i = el('img'); i.src = src; i.alt = ''; i.draggable = false; b.append(i); return b; }
  colors(name, list, now, pick) { return this.row(name, 'swatches', Object.entries(list).map(([k, [said, c]]) => { const b = this.choice('swatch', said, now === k, () => pick(k)); b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); return b; })); }
  // the name is optional. Enter puts the keyboard away
  namer() { const d = el('label', 'namer'), i = el('input'); i.type = 'text'; i.id = 'myname'; i.maxLength = LONGEST; i.value = this.self.name; i.placeholder = 'Your name, if you like'; i.autocomplete = 'off'; i.spellcheck = false; i.enterKeyHint = 'done'; i.oninput = () => (this.self.name = named(i.value)); i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); }; d.append(el('span', '', 'Name'), i); return d; }
  fill() {
    const { self, look, stage } = this, box = $('choices'), at = box.dataset.tab === this.tab ? box.scrollTop : 0, tabs = $('makertabs'); box.dataset.tab = this.tab; box.replaceChildren(); const bare = { ...LOOK, hat: 'nohat' };
    tabs.replaceChildren(...Object.entries(TABS).map(([k, name]) => { const b = el('button', '', name); b.type = 'button'; b.setAttribute('aria-pressed', this.tab === k); b.onclick = () => { this.tab = k; this.sfx('tap'); this.fill(); tabs.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }; return b; }));
    const set = (k) => (v) => { self[k] = v; };
    if (this.tab === 'body') box.append(this.namer(), ...this.row('Body', 'grid bodies', Object.keys(BODIES).map((k) => this.pictured(BODIES[k], stage.portrait(look, { ...self, body: k }), self.body === k, () => set('body')(k)))), ...this.colors('Skin', SKINS, self.skin, set('skin')));
    else if (this.tab === 'hair') { box.append(...this.colors('Hair color', TINTS, self.tint, set('tint')), ...this.row('Hair style', 'grid', Object.keys(HAIRS).map((k) => this.pictured(HAIRS[k], this.head({ ...self, hair: k, beard: 'none' }, bare, true), self.hair === k, () => set('hair')(k))))); if (look.hat !== 'nohat') box.append(el('p', '', 'A hat hides part of the hair. You can take it off under Clothes.')); }
    else if (this.tab === 'face') box.append(...this.colors('Eyes', EYES, self.eyes, set('eyes')), ...this.row('Facial hair', 'grid', Object.keys(BEARDS).map((k) => this.pictured(BEARDS[k], this.head({ ...self, beard: k }, bare, false), self.beard === k, () => set('beard')(k)))));
    else for (const part of ['top', 'legs', 'feet', 'hat', 'neck']) { const own = Object.keys(CLOTHES).filter((id) => CLOTHES[id].part === part && this.has(id)); box.append(...this.row(TITLE[part] || PARTS[part], 'grid', own.map((id) => this.pictured(NAMES[id].name, stage.icon(id, CLOTHES[id].dye && self.dye[part], self.skin), look[part] === id, () => { look[part] = id; })))); if (CLOTHES[look[part]].dye) { const [, d] = this.colors(`${NAMES[look[part]].name} color`, DYES, self.dye[part], (k) => { self.dye[part] = k; }); box.append(d); } }
    box.scrollTop = at;
  }
}
