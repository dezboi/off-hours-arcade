// Hearts, messages, pointers and the pack.
import { RES, TREASURE, WEAPON, DIGGER, WORN, OTHER, FOOD, ORDERS, POWER, RARE, NAMES, RECIPES, STACK, SLOTS } from './items.js';
import { THEMES, WORLDS, themeOf } from './themes.js';
import { awake } from './kaiwan.js';
import { FLOORS, LEVELS, floorOf, levelsOf } from './rooms.js';
const $ = (id) => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export class UI {
  constructor(game, stage, sfx, voyage) { Object.assign(this, { g: game, stage, sfx, voyage, tab: 'pack', feed: new Map(), hp: '' }); for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.note = null; this.fill(); sfx('tap'); }; }
  // which page of the pack to show; the ones used at a spot in the house have a heading in place of the tabs
  open(tab) { const at = { store: 'Storage chest', pantry: 'Pantry', mail: 'Mailbox', shop: 'The secret store' }[tab] || (tab === 'make' && this.g.bench ? 'Workbench' : ''); if (tab) this.tab = tab; else if (!['pack', 'make', 'treasure'].includes(this.tab)) this.tab = 'pack'; $('packhead').textContent = at; $('packhead').classList.toggle('hidden', !at); for (const b of document.querySelectorAll('[data-tab]')) b.classList.toggle('hidden', !!at); this.note = null; $('packbody').scrollTop = 0; }
  pic(id, cls = '') { const i = el('img', cls); i.src = this.stage.icon(id); i.alt = ''; i.draggable = false; return i; }
  // small lines that say what was just picked up
  got(id, n = 1) { let f = this.feed.get(id); if (!f) { const row = el('div', TREASURE[id] || WEAPON[id] ? 'big' : ''); row.append(this.pic(id), el('span')); $('feed').prepend(row); f = { row, n: 0 }; this.feed.set(id, f); while ($('feed').children.length > 5) $('feed').lastChild.remove(); } f.n += n; f.row.lastChild.textContent = f.n > 1 ? `${NAMES[id].name} ×${f.n}` : NAMES[id].name; clearTimeout(f.end); f.end = setTimeout(() => { f.row.remove(); this.feed.delete(id); }, 3200); }
  hud() {
    const s = this.g.s, k = s.hp + '/' + s.most; if (k !== this.hp) { this.hp = k; const h = $('hearts'); h.replaceChildren(...Array.from({ length: s.most }, (_, i) => { const o = el('i'), f = el('b'); f.style.width = Math.max(0, Math.min(1, s.hp - i)) * 100 + '%'; o.append(f); return o; })); h.setAttribute('aria-label', `${s.hp} of ${s.most} hearts`); h.classList.toggle('low', s.hp <= 1); }
    const t = s.items.tonic || 0; if (t !== this.tonics) { this.tonics = t; $('tonic').classList.toggle('hidden', !t); if (t) { if (!$('tonic').querySelector('img')) $('tonic').prepend(this.pic('tonic')); $('tonicn').textContent = t; } }
    const p = Object.keys(this.g.power).join(); if (p !== this.powers) { this.powers = p; $('powers').replaceChildren(...Object.keys(this.g.power).map((id) => { const d = el('div'); d.append(this.pic(id), el('u')); d.dataset.id = id; return d; })); } for (const d of $('powers').children) d.lastChild.style.width = (this.g.power[d.dataset.id] / POWER[d.dataset.id].time) * 100 + '%';
    if (this.held !== s.weapon) { this.held = s.weapon; $('hit').replaceChildren(this.pic(s.weapon)); } if (this.dig !== s.digger) { this.dig = s.digger; $('dig').replaceChildren(this.pic(s.digger)); }
    const ready = RECIPES.filter((r) => r.make !== 'tonic' && this.g.knows(r) && this.g.can(r)).length; if (ready !== this.ready) { this.ready = ready; $('pbtn').classList.toggle('new', ready > 0); }
    if (!$('remote').firstChild) $('remote').append(this.pic('remote')); this.button();
    if (this.g.house) { this.boss(); for (const id of ['tobag', 'tofind', 'toportal']) $(id).classList.add('hidden'); this.over(); return; }
    const bag = s.bags.filter((b) => this.g.theme !== 'skyscraper' || floorOf(b.z) === floorOf(this.g.p.z)).reduce((a, b) => (!a || this.far(b) < this.far(a) ? b : a), null); this.point('tobag', bag, 'bag'); this.point('tofind', this.g.has('finder') ? this.g.treasureNear() : null, 'finder');
    const door = this.g.portalNear(); this.point('toportal', door, door?.leads === 'back' ? 'oldportal' : 'portal'); if (this.g.thing) this.over(this.g.thing); else this.sign(door); this.boss();
  }
  // Kaiwan's strength, across the top
  boss() { const g = this.g, on = !g.house && awake(g); if (on !== this.fight) { this.fight = on; $('boss').classList.toggle('hidden', !on); } if (on) $('bossbar').style.width = Math.max(0, g.boss.hp / g.boss.kind.hp) * 100 + '%'; }
  // the button that picks fruit, or uses what is close by at home
  button() { const g = this.g, id = g.house ? g.near && 'use' : g.thing ? 'use' : g.ripe && g.ripe.gives, key = id || ''; if (key === this.using) return; this.using = key; const b = $('use'); b.classList.toggle('hidden', !key); if (!key) return; const hand = key === 'use'; b.setAttribute('aria-label', hand ? 'Use this' : 'Pick the ' + NAMES[key].name.toLowerCase()); b.replaceChildren(...(hand ? [] : [this.pic(key)]), el('span', '', hand ? 'Use' : 'Pick')); b.classList.toggle('word', hand); }
  // the name of what can be used at home
  over(u = this.g.near) { const e = $('sign'); e.classList.toggle('hidden', !u); if (!u) return; if (this.signs !== u.label) { this.signs = u.label; e.textContent = u.label; e.classList.add('back'); } const [x, y] = this.stage.spotOn(u.x, u.level === undefined ? u.y + 0.5 : (u.level - 1) * 3 + u.y + 0.5, u.z), w = e.offsetWidth / 2 + 8; e.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`; }
  // the words over a portal: where it goes is never in doubt
  sign(o) {
    const e = $('sign'), on = !!o && this.far(o) < 9 && !this.g.down; e.classList.toggle('hidden', !on); if (!on) return; const back = o.leads === 'back', what = back ? 'Back to ' + themeOf(this.g.back.world, this.g.back.seed).mine : 'A completely new world'; if (this.signs !== what) { this.signs = what; e.textContent = what; e.classList.toggle('back', back); }
    const [x, y] = this.stage.spotOn(o.x, o.y + 3.45, o.z), w = e.offsetWidth / 2 + 8; e.style.transform = `translate(${Math.max(w, Math.min(innerWidth - w, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`;
  }
  // the buttons in the elevator, the top floor at the top as in the building itself
  floors(go) {
    const g = this.g, now = floorOf(g.p.z), all = levelsOf(g.seed), box = $('floorlist'), rows = []; for (let r = Math.ceil(FLOORS / 4) - 1; r >= 0; r--) for (let c = 1; c <= 4; c++) { const f = r * 4 + c, T = LEVELS[all[f - 1]], b = el('button', 'floor' + (f === now ? ' now' : '')); b.type = 'button'; b.append(el('b', '', f), el('span', '', T.short)); const bag = g.s.bags.some((o) => floorOf(o.z) === f); if (bag) b.append(this.pic('bag')); b.setAttribute('aria-label', `Floor ${f}, ${T.name}${f === now ? ', you are here' : ''}${bag ? ', the things you dropped are here' : ''}`); b.disabled = f === now; b.onclick = () => go(f); rows.push(b); }
    box.replaceChildren(...rows); $('floornow').textContent = `You are on floor ${now}, ${LEVELS[all[now - 1]].name[0].toLowerCase() + LEVELS[all[now - 1]].name.slice(1)}.`;
    return () => { const b = box.querySelector('.now'); box.scrollTop = b.offsetTop - box.offsetTop - box.clientHeight / 2 + b.offsetHeight / 2; };
  }
  far(o) { return Math.hypot(o.x - this.g.p.x, o.z - this.g.p.z); }
  // an arrow at the edge of the screen for something out of sight
  point(id, o, pic) {
    const e = $(id); if (!o) { e.classList.add('hidden'); return; } const [x, y] = this.stage.spotOn(o.x, o.y + 0.5, o.z), w = innerWidth, h = innerHeight, L = 34, T = 92, B = h - 200, seen = x > 10 && x < w - 10 && y > 50 && y < h - 30; e.classList.toggle('hidden', seen); if (seen) return;
    if (e.dataset.pic !== pic) { e.dataset.pic = pic; e.replaceChildren(this.pic(pic), el('s')); } const cx = w / 2, cy = h / 2, dx = x - cx, dy = y - cy, k = Math.min((cx - L) / Math.abs(dx || 1e-6), (dy > 0 ? B - cy : cy - T) / Math.abs(dy || 1e-6)); e.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px)`; e.lastChild.style.transform = `rotate(${Math.atan2(dy, dx)}rad) translateX(27px)`;
  }
  // one thing that can be paid for with coins
  offer(o, what, verb, coins, pay, sold = false) { const row = el('div', 'recipe' + (sold ? ' done' : '')), mid = el('div'), b = el('button', 'go small alt'); mid.append(el('strong', '', NAMES[o.id].name + (o.n > 1 ? ' ×' + o.n : '')), el('p', '', what)); b.type = 'button'; if (sold) b.textContent = 'Sold'; else { b.append(this.pic('coin'), String(o.cost)); b.setAttribute('aria-label', `${verb}, ${o.cost} coins`); } b.disabled = sold || coins < o.cost; b.onclick = pay; row.append(this.pic(o.id), mid, b); return row; }
  trades(box) {
    const g = this.g, s = g.s;
    const goods = Object.keys(TREASURE).filter((id) => id !== 'coin' && s.treasure[id]); box.append(el('h3', '', 'Trade treasure for coins')); if (!goods.length) box.append(el('p', 'none-yet', 'No treasure to trade yet. Your collection keeps a record of each kind you find, even after you trade it.')); for (const id of goods) { const row = el('div', 'recipe'), mid = el('div'), b = el('button', 'go small alt'); mid.append(el('strong', '', NAMES[id].name), el('p', '', `You have ${s.treasure[id]}`)); b.type = 'button'; b.append('Trade for ', this.pic('coin'), String(TREASURE[id].worth)); b.onclick = () => { g.trade(id); this.sfx('got'); this.fill(); }; row.append(this.pic(id), mid, b); box.append(row); }
  }
  // ---- the pack
  tile(id, n, on, tap) { const b = el('button', 'slot' + (on ? ' on' : '')); b.type = 'button'; b.append(this.pic(id)); if (n > 1) b.append(el('b', '', n)); b.setAttribute('aria-label', NAMES[id].name + (n > 1 ? ', ' + n : '') + (on ? ', in use' : '')); b.onclick = tap; return b; }
  say(id, text, act) { this.note = { id, text, act }; this.fill(); }
  fill() {
    const g = this.g, s = g.s, box = $('packbody'), old = box.scrollTop; for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === this.tab); box.replaceChildren();
    if (this.tab === 'pack') {
      const grid = (list) => { const d = el('div', 'grid'); d.append(...list); return d; }, why = (id) => (WEAPON[id] ? `Takes ${WEAPON[id].hurt} off a monster each hit` : DIGGER[id] ? `Digs in ${DIGGER[id].digs} ${DIGGER[id].digs === 1 ? 'strike' : 'strikes'}` : NAMES[id].does || NAMES[id].from);
      box.append(el('h3', '', 'Weapons and tools'), grid(s.gear.map((id) => this.tile(id, 1, id === s.weapon || id === s.digger || WORN[id], () => { g.wield(id); this.sfx('tap'); this.say(id, why(id) + (WORN[id] ? '. Always on.' : '. In use.')); }))));
      const slots = []; for (const id of [...Object.keys(OTHER), ...Object.keys(FOOD), ...Object.keys(RES)]) for (let n = s.items[id] || 0; n > 0; n -= STACK) slots.push(this.tile(id, Math.min(n, STACK), false, () => this.say(id, why(id), id === 'tonic' && s.hp < s.most ? ['Drink', () => { g.drink(); this.note = s.items.tonic ? this.note : null; this.fill(); }] : id === 'litcandle' && !g.T.boss ? ['Hold it up', () => this.voyage()] : FOOD[id] && s.hp < s.most ? ['Eat', () => { g.eat(id); if (!s.items[id] || s.hp >= s.most) this.note = s.items[id] ? { id, text: why(id) } : null; this.fill(); }] : null)));
      const used = slots.length; while (slots.length < SLOTS) slots.push(el('div', 'slot')); box.append(el('h3', '', `Pack, ${used} of ${SLOTS} spaces used`), grid(slots));
    } else if (this.tab === 'store' || this.tab === 'pantry') {
      const food = this.tab === 'pantry', kinds = food ? Object.keys(FOOD) : ['tonic', ...Object.keys(RES)], st = s.home.store, grid = (list, from, move) => { const d = el('div', 'grid'), out = []; for (const id of kinds) if (from[id]) out.push(this.tile(id, from[id], false, () => { move(id); this.sfx('stow'); this.fill(); })); d.append(...out); return out.length ? d : el('p', 'none-yet', list); }, all = kinds.filter((id) => s.items[id] && id !== 'tonic');
      box.append(el('p', '', food ? 'Tap food to move it between the pantry and your pack.' : 'Tap things to move them between the chest and your pack. The workbench can use what is stored here.'), el('h3', '', food ? 'In the pantry' : 'In the chest'), grid(food ? 'Nothing here yet' : 'Empty', st, (id) => { if (!g.fetch(id, st[id])) this.sfx('nodig'); }), el('h3', '', 'In your pack'), grid(food ? 'No food in your pack' : 'No resources in your pack', s.items, (id) => g.stash(id, 1e9)));
      if (all.length) { const b = el('button', 'go small all', food ? 'Put all the food away' : 'Put all resources away'); b.type = 'button'; b.onclick = () => { for (const id of all) g.stash(id, 1e9); this.sfx('stow'); this.fill(); }; box.append(b); }
    } else if (this.tab === 'mail') {
      const coins = s.treasure.coin || 0, purse = el('p', 'purse'); purse.append(this.pic('coin'), `${coins} old ${coins === 1 ? 'coin' : 'coins'}`); box.append(purse, el('p', '', 'Send for things here. They will be by the front door after you have been out and come home again.'));
      const due = Object.entries(s.home.orders); if (due.length) { const d = el('p', 'need'); for (const [id, n] of due) { const c = el('span', 'ok'); c.append(this.pic(id), `${NAMES[id].name} ×${n}`); d.append(c); } box.append(el('h3', '', 'On the way'), d); }
      box.append(el('h3', '', 'Send for')); for (const o of ORDERS) { if (o.world && !s.been.includes(o.world)) continue; box.append(this.offer(o, FOOD[o.id] ? FOOD[o.id].does.split('.')[0] + (FOOD[o.id].heals % 1 ? '.5 hearts' : '') : 'For building', 'Send for this', coins, () => { if (g.order(o)) { this.sfx('order'); this.fill(); } })); }
      this.trades(box);
    } else if (this.tab === 'shop') {
      const coins = s.treasure.coin || 0, purse = el('p', 'purse'); purse.append(this.pic('coin'), `${coins} old ${coins === 1 ? 'coin' : 'coins'}`); box.append(purse, el('h3', '', 'Rare things for sale')); for (const o of RARE) box.append(this.offer(o, o.id === 'candle' ? 'Nobody knows what it is for' : NAMES[o.id].does || 'A gem from ' + THEMES[NAMES[o.id].world].to, 'Buy this', coins, () => { if (g.buy(o.id) && this.tab === 'shop') this.fill(); }, g.sold(o.id)));
      this.trades(box);
    } else if (this.tab === 'make') {
      const known = RECIPES.filter((r) => g.knows(r)); if (RECIPES.some((r) => r.world && !s.been.includes(r.world))) box.append(el('h3', '', 'Other worlds hold things that make more')); for (const r of known.sort((a, b) => g.owned(a) - g.owned(b))) { const row = el('div', 'recipe' + (g.owned(r) ? ' done' : '')), mid = el('div'), need = el('p', 'need'); mid.append(el('strong', '', NAMES[r.make].name), el('p', '', r.does)); if (!g.owned(r)) { for (const [id, n] of Object.entries(g.cost(r))) { const have = g.stock(id), c = el('span', have >= n ? 'ok' : ''); c.append(this.pic(id), `${Math.min(have, 999)}/${n}`); c.title = NAMES[id].name; need.append(c); } mid.append(need); } const b = el('button', 'go small', g.owned(r) ? 'Made' : 'Make'); b.type = 'button'; b.disabled = !g.can(r); b.onclick = () => { if (g.make(r.make)) this.fill(); }; row.append(this.pic(r.make), mid, b); box.append(row); }
    } else {
      const kinds = Object.keys(TREASURE), have = kinds.filter((k) => s.known.includes(k)).length, groups = WORLDS.map((t) => [t, kinds.filter((k) => (TREASURE[k].world || 'plain') === t)]); box.append(el('h3', '', `${have} of ${kinds.length} kinds found`)); for (const [t, list] of groups) { const d = el('div', 'grid wide'); box.append(el('h3', '', s.been.includes(t) ? THEMES[t].title : 'A world you haven’t seen yet'), d); for (const id of list) { const n = s.treasure[id] || 0, seen = n || s.known.includes(id), c = el('div', 'slot named' + (seen ? '' : ' none')); c.append(this.pic(id)); if (n > 1) c.append(el('b', '', n)); c.append(el('span', '', !seen ? '?' : NAMES[id].name + (n ? '' : ' (traded)'))); d.append(c); } }
    }
    const f = $('packnote'); f.replaceChildren(); if (this.note && this.tab === 'pack') { const t = el('div'); t.append(el('strong', '', NAMES[this.note.id].name), el('p', '', this.note.text)); f.append(this.pic(this.note.id), t); if (this.note.act) { const b = el('button', 'go small', this.note.act[0]); b.type = 'button'; b.onclick = this.note.act[1]; f.append(b); } } f.classList.toggle('hidden', !f.children.length); box.scrollTop = old;
  }
}
