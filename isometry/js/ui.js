// Hearts, messages, pointers and the pack.
import { RES, TREASURE, WEAPON, DIGGER, WORN, OTHER, POWER, NAMES, RECIPES, STACK, SLOTS } from './items.js';
import { THEMES } from './themes.js';
const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class UI {
  constructor(game, stage, sfx) { Object.assign(this, { g: game, stage, sfx, tab: 'pack', feed: new Map(), hp: '' }); for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.note = null; this.fill(); sfx('tap'); }; }
  pic(id, cls = '') { const i = el('img', cls); i.src = this.stage.icon(id); i.alt = ''; i.draggable = false; return i; }
  // small lines that say what was just picked up
  got(id, n = 1) { let f = this.feed.get(id); if (!f) { const row = el('div', TREASURE[id] || WEAPON[id] ? 'big' : ''); row.append(this.pic(id), el('span')); $('feed').prepend(row); f = { row, n: 0 }; this.feed.set(id, f); while ($('feed').children.length > 5) $('feed').lastChild.remove(); } f.n += n; f.row.lastChild.textContent = f.n > 1 ? `${NAMES[id].name} ×${f.n}` : NAMES[id].name; clearTimeout(f.end); f.end = setTimeout(() => { f.row.remove(); this.feed.delete(id); }, 3200); }
  hud() {
    const s = this.g.s, k = s.hp + '/' + s.most; if (k !== this.hp) { this.hp = k; const h = $('hearts'); h.replaceChildren(...Array.from({ length: s.most }, (_, i) => { const o = el('i'), f = el('b'); f.style.width = Math.max(0, Math.min(1, s.hp - i)) * 100 + '%'; o.append(f); return o; })); h.setAttribute('aria-label', `${s.hp} of ${s.most} hearts`); h.classList.toggle('low', s.hp <= 1); }
    const t = s.items.tonic || 0; if (t !== this.tonics) { this.tonics = t; $('tonic').classList.toggle('hidden', !t); if (t) { if (!$('tonic').querySelector('img')) $('tonic').prepend(this.pic('tonic')); $('tonicn').textContent = t; } }
    const p = Object.keys(this.g.power).join(); if (p !== this.powers) { this.powers = p; $('powers').replaceChildren(...Object.keys(this.g.power).map((id) => { const d = el('div'); d.append(this.pic(id), el('u')); d.dataset.id = id; return d; })); } for (const d of $('powers').children) d.lastChild.style.width = (this.g.power[d.dataset.id] / POWER[d.dataset.id].time) * 100 + '%';
    if (this.held !== s.weapon) { this.held = s.weapon; $('hit').replaceChildren(this.pic(s.weapon)); } if (this.dig !== s.digger) { this.dig = s.digger; $('dig').replaceChildren(this.pic(s.digger)); }
    const ready = RECIPES.filter((r) => r.make !== 'tonic' && this.g.can(r)).length; if (ready !== this.ready) { this.ready = ready; $('pbtn').classList.toggle('new', ready > 0); }
    const bag = s.bags.reduce((a, b) => (!a || this.far(b) < this.far(a) ? b : a), null); this.point('tobag', bag, 'bag'); this.point('tofind', this.g.has('finder') ? this.g.treasureNear() : null, 'finder');
    const door = this.g.portalNear(); this.point('toportal', door, door?.leads === 'back' ? 'oldportal' : 'portal'); this.sign(door);
  }
  // the words over a portal: where it goes is never in doubt
  sign(o) {
    const e = $('sign'), on = !!o && this.far(o) < 9 && !this.g.down; e.classList.toggle('hidden', !on); if (!on) return; const back = o.leads === 'back', what = back ? 'Back to ' + THEMES[this.g.back.world].mine : 'A completely new world'; if (this.signs !== what) { this.signs = what; e.textContent = what; e.classList.toggle('back', back); }
    const [x, y] = this.stage.spotOn(o.x, o.y + 3.45, o.z), w = e.offsetWidth / 2 + 8; e.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`;
  }
  far(o) { return Math.hypot(o.x - this.g.p.x, o.z - this.g.p.z); }
  // an arrow at the edge of the screen for something out of sight
  point(id, o, pic) {
    const e = $(id); if (!o) { e.classList.add('hidden'); return; } const [x, y] = this.stage.spotOn(o.x, o.y + 0.5, o.z), w = innerWidth, h = innerHeight, L = 34, T = 92, B = h - 200, seen = x > 10 && x < w - 10 && y > 50 && y < h - 30; e.classList.toggle('hidden', seen); if (seen) return;
    if (e.dataset.pic !== pic) { e.dataset.pic = pic; e.replaceChildren(this.pic(pic), el('s')); } const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - L) / Math.abs(dx || 1e-6), (dy > 0 ? B - cy : cy - T) / Math.abs(dy || 1e-6)); e.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px)`; e.lastChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad) translateX(27px)`;
  }
  // ---- the pack
  tile(id, n, on, tap) { const b = el('button', 'slot' + (on ? ' on' : '')); b.type = 'button'; b.append(this.pic(id)); if (n > 1) b.append(el('b', '', n)); b.setAttribute('aria-label', NAMES[id].name + (n > 1 ? ', ' + n : '') + (on ? ', in use' : '')); b.onclick = tap; return b; }
  say(id, text, act) { this.note = { id, text, act }; this.fill(); }
  fill() {
    const g = this.g, s = g.s, box = $('packbody'), old = box.scrollTop; for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === this.tab); box.replaceChildren();
    if (this.tab === 'pack') {
      const grid = (list) => { const d = el('div', 'grid'); d.append(...list); return d; }, why = (id) => (WEAPON[id] ? `Takes ${WEAPON[id].hurt} off a monster each hit` : DIGGER[id] ? `Digs in ${DIGGER[id].digs} ${DIGGER[id].digs === 1 ? 'strike' : 'strikes'}` : NAMES[id].does || NAMES[id].from);
      box.append(el('h3', '', 'Weapons and tools'), grid(s.gear.map((id) => this.tile(id, 1, id === s.weapon || id === s.digger || WORN[id], () => { g.wield(id); this.sfx('tap'); this.say(id, why(id) + (WORN[id] ? '. Always on.' : '. In use.')); }))));
      const slots = []; for (const id of [...Object.keys(OTHER), ...Object.keys(RES)]) for (let n = s.items[id] || 0; n > 0; n -= STACK) slots.push(this.tile(id, Math.min(n, STACK), false, () => this.say(id, why(id), id === 'tonic' && s.hp < s.most ? ['Drink', () => { g.drink(); this.note = s.items.tonic ? this.note : null; this.fill(); }] : null)));
      const used = slots.length; while (slots.length < SLOTS) slots.push(el('div', 'slot')); box.append(el('h3', '', `Pack, ${used} of ${SLOTS} spaces used`), grid(slots));
    } else if (this.tab === 'make') {
      const known = RECIPES.filter((r) => !r.world || s.been.includes(r.world)); if (known.length < RECIPES.length) box.append(el('h3', '', 'Other worlds hold things that make more')); for (const r of known.sort((a, b) => g.owned(a) - g.owned(b))) { const row = el('div', 'recipe' + (g.owned(r) ? ' done' : '')), mid = el('div'), need = el('p', 'need'); mid.append(el('strong', '', NAMES[r.make].name), el('p', '', r.does)); if (!g.owned(r)) { for (const [id, n] of Object.entries(g.cost(r))) { const have = s.items[id] || 0, c = el('span', have >= n ? 'ok' : ''); c.append(this.pic(id), `${Math.min(have, 999)}/${n}`); c.title = NAMES[id].name; need.append(c); } mid.append(need); } const b = el('button', 'go small', g.owned(r) ? 'Made' : 'Make'); b.type = 'button'; b.disabled = !g.can(r); b.onclick = () => { if (g.make(r.make)) this.fill(); }; row.append(this.pic(r.make), mid, b); box.append(row); }
    } else {
      const kinds = Object.keys(TREASURE), have = kinds.filter((k) => s.treasure[k]).length, groups = Object.keys(THEMES).map((t) => [t, kinds.filter((k) => (TREASURE[k].world || 'plain') === t)]); box.append(el('h3', '', `${have} of ${kinds.length} kinds found`)); for (const [t, list] of groups) { const d = el('div', 'grid wide'); box.append(el('h3', '', s.been.includes(t) ? THEMES[t].title : 'A world you haven’t seen yet'), d); for (const id of list) { const n = s.treasure[id] || 0, c = el('div', 'slot named' + (n ? '' : ' none')); c.append(this.pic(id)); if (n > 1) c.append(el('b', '', n)); c.append(el('span', '', n ? NAMES[id].name : '?')); d.append(c); } }
    }
    const f = $('packnote'); f.replaceChildren(); if (this.note && this.tab === 'pack') { const t = el('div'); t.append(el('strong', '', NAMES[this.note.id].name), el('p', '', this.note.text)); f.append(this.pic(this.note.id), t); if (this.note.act) { const b = el('button', 'go small', this.note.act[0]); b.type = 'button'; b.onclick = this.note.act[1]; f.append(b); } } f.classList.toggle('hidden', !f.children.length); box.scrollTop = old;
  }
}
