// Everything that can be found, carried, made or worn. Each new world adds its own things here.
export const STACK = 99, SLOTS = 60;                  // how many of one thing fit in a slot, and how many slots the pack has
// loose resources: these are what drops when the player falls
export const RES = {
  root: { name: 'Tough root', from: 'Dug up, mostly under the woods' }, clay: { name: 'River clay', from: 'Dug up near water' }, flint: { name: 'Flint', from: 'Dug up in open grass' },
  copper: { name: 'Copper nugget', from: 'Dug up on high ground, and in chests' }, amber: { name: 'Amber', from: 'Buried where the ground glints' },
  gel: { name: 'Slime gel', from: 'Slimes' }, thorn: { name: 'Bramble thorn', from: 'Brambles' }, shell: { name: 'Beetle shell', from: 'Horned beetles' }, stinger: { name: 'Wasp stinger', from: 'Wasps' },
  iron: { name: 'Iron ore', from: 'Dug up in the mountains, and in chests there', world: 'mountain' }, crystal: { name: 'Ice crystal', from: 'Buried where mountain ground glints', world: 'mountain' }, frostgel: { name: 'Frost gel', from: 'Frost slimes in the mountains', world: 'mountain' },
  core: { name: 'Stone heart', from: 'Rocklings in the mountains', world: 'mountain' }, fang: { name: 'Ice fang', from: 'Ice bats in the mountains', world: 'mountain' }, fur: { name: 'Shaggy fur', from: 'Yetis in the mountains', world: 'mountain' },
};
// worth: how many old coins it can be traded for
export const TREASURE = {
  coin: { worth: 1, name: 'Old coin' }, ring: { worth: 3, name: 'Silver ring' }, cup: { worth: 4, name: 'Golden cup' }, comb: { worth: 2, name: 'Pearl comb' }, brooch: { worth: 5, name: 'Ruby brooch' }, bell: { worth: 2, name: 'Bronze bell' },
  mask: { worth: 8, name: 'Jade mask' }, egg: { worth: 3, name: 'Painted egg' }, crown: { worth: 20, name: 'Lost crown' }, idol: { worth: 5, name: 'Stone owl' },
  horn: { worth: 3, name: 'Silver horn', world: 'mountain' }, bear: { worth: 3, name: 'Carved bear', world: 'mountain' }, globe: { worth: 4, name: 'Snow globe', world: 'mountain' }, pearl: { worth: 5, name: 'Ice pearl', world: 'mountain' }, necklace: { worth: 7, name: 'Sapphire necklace', world: 'mountain' }, sundisc: { worth: 15, name: 'Sun disc', world: 'mountain' },
};
// hurt: hearts taken off a monster; reach and arc: how far and how wide; time: seconds a swing takes; shove: how far it knocks them
export const WEAPON = {
  sword: { name: 'Simple sword', hurt: 1, reach: 1.25, arc: 1.35, time: 0.34, shove: 5 }, flintsword: { name: 'Flint-edged sword', hurt: 1.5, reach: 1.25, arc: 1.35, time: 0.34, shove: 5 },
  coppersword: { name: 'Copper sword', hurt: 2, reach: 1.35, arc: 1.4, time: 0.33, shove: 6 }, amberblade: { name: 'Amber blade', hurt: 3, reach: 1.5, arc: 1.5, time: 0.3, shove: 6 },
  spear: { name: 'Old spear', hurt: 1.5, reach: 2.1, arc: 0.55, time: 0.36, shove: 5 }, hammer: { name: 'Stone hammer', hurt: 2.5, reach: 1.25, arc: 1.7, time: 0.58, shove: 11 },
  ironsword: { name: 'Iron sword', hurt: 2.5, reach: 1.4, arc: 1.4, time: 0.32, shove: 7 }, frostblade: { name: 'Frost blade', hurt: 3.5, reach: 1.5, arc: 1.5, time: 0.3, shove: 5, cold: 2.5 },
};
export const DIGGER = { shovel: { name: 'Shovel-pick', digs: 3, luck: 0 }, copperspade: { name: 'Copper shovel-pick', digs: 2, luck: 0.12 }, amberspade: { name: 'Amber shovel-pick', digs: 1, luck: 0.25 }, ironpick: { name: 'Iron pick', digs: 1, luck: 0.38 } };
export const WORN = { vest: { name: 'Shell vest', does: 'Hits hurt half as much' }, boots: { name: 'Springy boots', does: 'Walk faster' }, finder: { name: 'Treasure finder', does: 'Points to the nearest treasure' }, armour: { name: 'Iron armour', does: 'Hits hurt a third as much' }, cloak: { name: 'Gliding cloak', does: 'Float down from any height' } };
export const OTHER = { tonic: { name: 'Root tonic', does: 'Heals three hearts' }, charm: { name: 'Heart charm', does: 'One more heart, for good' } };
// food: heals: hearts it gives back
export const FOOD = {
  apple: { name: 'Apple', heals: 1, from: 'Picked from apple trees' }, berries: { name: 'Red berries', heals: 0.5, from: 'Picked from berry bushes' }, rowanberries: { name: 'Rowan berries', heals: 0.5, from: 'Picked from rowan trees in the mountains' }, juniperberries: { name: 'Juniper berries', heals: 0.5, from: 'Picked from juniper bushes in the mountains' },
  bread: { name: 'Fresh loaf', heals: 1.5, from: 'Delivered to your home' }, cheese: { name: 'Wheel of cheese', heals: 2, from: 'Delivered to your home' }, stew: { name: 'Hearty stew', heals: 4, from: 'Delivered to your home' }, pie: { name: 'Fruit pie', heals: 5, from: 'Delivered to your home' },
};
for (const f of Object.values(FOOD)) f.does = `Gives back ${f.heals === 0.5 ? 'half a heart' : f.heals === 1 ? 'one heart' : f.heals + ' hearts'}. ${f.from}`;
// what can be sent for from the mailbox at home: how many come, and the cost in old coins
export const ORDERS = [
  { id: 'bread', n: 2, cost: 2 }, { id: 'cheese', n: 1, cost: 2 }, { id: 'stew', n: 1, cost: 4 }, { id: 'pie', n: 1, cost: 5 },
  { id: 'root', n: 8, cost: 3 }, { id: 'flint', n: 8, cost: 3 }, { id: 'clay', n: 8, cost: 3 }, { id: 'copper', n: 6, cost: 5 }, { id: 'amber', n: 1, cost: 8 }, { id: 'iron', n: 4, cost: 7, world: 'mountain' }, { id: 'crystal', n: 1, cost: 11, world: 'mountain' },
];
export const POWER = { swift: { name: 'Swift feather', does: 'Faster for a while', time: 20 }, might: { name: 'Mighty berry', does: 'Hits twice as hard for a while', time: 20 }, guard: { name: 'Guard stone', does: 'Nothing can hurt you for a while', time: 12 }, heart: { name: 'Heart' } };
export const NAMES = Object.assign({}, RES, TREASURE, WEAPON, DIGGER, WORN, OTHER, FOOD, POWER);

const hearts = (n) => `${n} ${n === 1 ? 'heart' : 'hearts'} a hit`;
export const RECIPES = [
  { make: 'tonic', need: { root: 2, gel: 1 }, does: OTHER.tonic.does }, { make: 'charm', need: { amber: 1, gel: 4, flint: 3 }, does: OTHER.charm.does },
  { make: 'flintsword', need: { flint: 4, root: 3 }, does: hearts(1.5) }, { make: 'coppersword', need: { copper: 6, clay: 4, root: 2 }, does: hearts(2) }, { make: 'amberblade', need: { amber: 3, copper: 8, stinger: 3 }, does: hearts(3) + ', longer reach' },
  { make: 'copperspade', need: { copper: 4, root: 4 }, does: 'Digs in two strikes and finds more' }, { make: 'amberspade', need: { amber: 2, copper: 6, thorn: 3 }, does: 'Digs in one strike and finds much more' },
  { make: 'vest', need: { shell: 4, thorn: 3, root: 3 }, does: WORN.vest.does }, { make: 'boots', need: { gel: 6, root: 3 }, does: WORN.boots.does }, { make: 'finder', need: { amber: 1, copper: 3, clay: 3 }, does: WORN.finder.does },
  { make: 'ironsword', world: 'mountain', need: { iron: 6, fang: 2, root: 2 }, does: hearts(2.5) }, { make: 'frostblade', world: 'mountain', need: { crystal: 3, iron: 8, frostgel: 4 }, does: hearts(3.5) + ', and slows monsters' },
  { make: 'ironpick', world: 'mountain', need: { iron: 5, core: 2, root: 3 }, does: 'Digs in one strike and finds the most of all' }, { make: 'armour', world: 'mountain', need: { iron: 8, fur: 3, core: 1 }, does: WORN.armour.does }, { make: 'cloak', world: 'mountain', need: { fur: 4, fang: 3, crystal: 1 }, does: WORN.cloak.does },
];
export const pick = (table, r = Math.random()) => { let t = 0; for (const v of Object.values(table)) t += v; r *= t; for (const [k, v] of Object.entries(table)) if ((r -= v) < 0) return k; return Object.keys(table)[0]; };
