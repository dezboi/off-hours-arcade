// The worlds, laid out from Mark's survey sheets: a grid of 24-unit cells.
// 0 open, 1 rock, 2 ledge you can jump up through, 3 stairs and sloping decks (as a ledge, but walked up without a jump).
export const CELL = 24;

class Level {
  constructor(w, h, line) {
    this.w = w; this.h = h; this.top = []; this.decks = []; this.flights = []; this.spans = []; this.cells = new Uint8Array(w * h); this.back = new Uint8Array(w * h);
    for (let x = 0, k = 0; x < w; x++) {
      while (k < line.length - 2 && x >= line[k + 1][0]) k++;
      const [ax, ay] = line[k], [bx, by] = line[k + 1], t = bx === ax ? 0 : Math.min(1, (x - ax) / (bx - ax));
      this.top[x] = Math.round(ay + (by - ay) * t);
      for (let y = this.top[x]; y < h; y++) this.cells[y * w + x] = this.back[y * w + x] = 1;
    }
  }
  at(x, y) { return x < 0 || x >= this.w || y >= this.h ? 1 : y < 0 ? 0 : this.cells[y * this.w + x]; }
  put(x, y, v) { if (x > 0 && y >= 0 && x < this.w - 1 && y < this.h - 1) this.cells[y * this.w + x] = v; }
  // A room with a rounded roof: open from its roof down to, not including, the floor row.
  room(x0, x1, roof, floor, bend = 5) {
    const c = (x0 + x1) / 2, r = (x1 - x0) / 2 || 1;
    for (let x = x0; x <= x1; x++) for (let y = Math.round(roof + bend * ((x - c) / r) ** 2); y < floor; y++) this.put(x, y, 0);
  }
  carve(x0, x1, y0, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.put(x, y, 0); }
  // Open to the sky behind as well as in front, such as a canyon.
  gorge(x0, x1, y1) { for (let x = x0; x <= x1; x++) for (let y = 0; y <= y1; y++) { this.put(x, y, 0); this.back[y * this.w + x] = 0; } }
  // Stairs from one cell to another, one step to a cell.
  stair(x0, y0, x1, y1, style = 'stone') { this.flights.push({ x0, y0, x1, y1, style }); const n = Math.abs(x1 - x0), a = Math.sign(x1 - x0), b = Math.sign(y1 - y0); for (let i = 0; i <= n; i++) this.put(x0 + a * i, y0 + b * i, 3); }
  // A passage whose floor slopes from one height to another.
  slope(x0, y0, x1, y1, tall) { for (let x = x0; x <= x1; x++) { const f = Math.round(y0 + (y1 - y0) * (x - x0) / (x1 - x0)); for (let y = f - tall; y < f; y++) this.put(x, y, 0); } }
  // A flat deck hung across a gap.
  bridge(x0, x1, y, style) { this.spans.push({ x0, x1, y, style }); for (let x = x0; x <= x1; x++) if (!this.at(x, y)) this.put(x, y, 3); }
  ledge(x0, x1, y, style = 'rock') { this.decks.push({ x0, x1, y, style }); for (let x = x0; x <= x1; x++) this.put(x, y, 2); }
  rock(x0, x1, y0, y1) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.put(x, y, 1); }
  // The first floor at or below a cell, in units.
  floor(x, y) { while (y < this.h && !this.at(x, y)) y++; return y * CELL; }
}


/* Sector 01, from the four Verdant Frontier sheets. Left to right: landing zone, spore grove, canyon with the bridge, ruin arch, Station 14.
   Below: upper cavern, ore veins, toxic spore cavern, and the tunnel to the vault. */
function verdant() {
  const l = new Level(236, 112, [[0, 20], [4, 22], [6, 40], [228, 40], [230, 28], [236, 24]]);
  l.gorge(94, 139, 83); l.gorge(104, 112, 97);                      // the canyon, and the crevasse in its floor
  l.rock(94, 97, 58, 59); l.rock(94, 99, 72, 74); l.rock(136, 139, 57, 59); l.rock(130, 139, 70, 73); l.rock(92, 95, 40, 43); l.rock(138, 141, 40, 43);
  l.bridge(96, 137, 40, 'rope');
  l.ledge(95, 98, 44); l.ledge(98, 101, 48); l.ledge(95, 99, 52); l.ledge(100, 103, 64); l.ledge(99, 102, 78); // rock ledges down the west wall
  l.stair(139, 41, 126, 54); l.ledge(122, 126, 55, 'stone'); l.ledge(127, 138, 56, 'stone'); l.stair(128, 57, 140, 69); l.stair(130, 71, 118, 83); // ancient stone stairs, east wall
  l.bridge(104, 112, 84, 'rope');                                              // the lower rope bridge
  l.ledge(104, 106, 95); l.ledge(110, 112, 92); l.ledge(104, 106, 89); l.ledge(108, 110, 86);
  l.room(54, 93, 47, 56, 3); l.carve(80, 93, 49, 55); l.carve(64, 69, 40, 48); // upper cavern, under the scaffold
  for (const [x0, x1, y] of [[64, 69, 40], [64, 66, 53], [67, 69, 50], [64, 66, 47], [67, 69, 44]]) l.ledge(x0, x1, y, 'wood');
  l.ledge(94, 102, 56, 'wood');                                               // timber deck and turntable
  l.room(52, 93, 61, 70, 3); l.carve(80, 93, 63, 69); l.carve(60, 76, 70, 72); for (const x of [62, 66, 70, 74]) l.ledge(x, x + 1, 70); l.carve(54, 58, 56, 61); l.ledge(54, 58, 56, 'wood'); l.ledge(54, 56, 67); l.ledge(56, 58, 64); l.ledge(54, 56, 61); l.ledge(56, 58, 59); // spring and pool
  l.room(68, 93, 75, 84, 3); l.carve(82, 93, 77, 83); l.carve(86, 89, 70, 76); l.ledge(86, 89, 70, 'wood'); l.ledge(82, 86, 81); l.ledge(86, 89, 78); l.ledge(83, 86, 75); l.ledge(86, 89, 73); // toxic spore cavern
  l.room(140, 178, 46, 56, 3); l.room(140, 178, 60, 70, 3); l.carve(164, 168, 56, 62); l.ledge(164, 168, 56, 'wood'); l.ledge(164, 166, 67); l.ledge(166, 168, 64); l.ledge(164, 166, 61); l.ledge(166, 168, 59);
  l.slope(139, 84, 151, 92, 9); l.carve(140, 160, 83, 83); l.carve(151, 161, 83, 91);   // access tunnel to the vault
  l.carve(162, 165, 82, 91); l.carve(166, 190, 82, 97); for (let i = 0; i < 6; i++) l.rock(166, 166 + i, 92 + i, 92 + i); // gear hall, down its steps
  l.carve(191, 192, 87, 97); l.room(193, 221, 74, 98, 11); l.rock(202, 212, 97, 97); l.rock(204, 210, 96, 96); // the sanctum and its dais
  l.carve(186, 214, 103, 108); l.carve(216, 220, 98, 108); l.carve(212, 216, 103, 108); l.ledge(216, 220, 98, 'metal'); l.ledge(216, 218, 106); l.ledge(218, 220, 103); l.ledge(216, 218, 101); // gear pit
  for (const [a, b, y] of [[79, 81, 37], [84, 86, 34], [79, 81, 31], [84, 86, 28], [78, 81, 25], [84, 86, 22], [79, 81, 19]]) l.ledge(a, b, y, 'shelf'); l.ledge(75, 90, 16, 'none'); // the giant mushroom's shelves and cap
  return Object.assign(l, {
    id: 'verdant', orbit: { x: 0, y: 0, r: 900 }, name: 'VERDANT FRONTIER', sector: 'SECTOR 01', ship: 33, diner: 189, station: 'STATION 14', signs: [], canyon: [94, 139, 83],
    look: { sky: ['#35506f', '#8fa9ad', '#f4e2bd'], stars: true, moons: [[-1100, 3900, 420, '#f7ecd0'], [900, 4700, 180, '#efe2c6']], far: '#cba08d', mid: '#c4785a', near: '#b0603f', rock: '#a4603f', deep: '#33282a', back: '#4b3633', turf: '#cf8f55', cap: '#d9a06a', body: '#c2744b', band: '#8f9a5a', plain: '#a9925a' },
    ore: [[86, 54, 'aether'], [75, 54, 'aether'], [90, 68, 'aether'], [80, 68, 'aether'], [92, 82, 'aether'], [146, 54, 'aether'], [172, 54, 'aether'], [150, 68, 'aether'], [176, 68, 'aether'], [108, 95, 'aether'], [192, 107, 'aether'], [72, 38, 'spore'], [90, 38, 'spore'], [82, 14, 'spore'], [87, 14, 'spore'], [70, 82, 'spore'], [78, 82, 'spore'], [146, 82, 'spore'], [214, 38, 'aether']],
    crates: [[12, 38], [56, 54], [158, 54], [206, 107], [222, 38]],
    foes: [['korg', 82, 54], ['korg', 160, 68], ['korg', 128, 82], ['korg', 148, 38], ['korg', 180, 96, 12]],
    vents: [['spore', 76, 84], ['spore', 81, 84], ['spore', 146, 88]], pool: [60, 76, 70, 73, '#5fb7b0'], glow: [[66, 52, '#ffc46b'], [72, 68, '#8fe0d8'], [90, 66, '#b48cff'], [76, 80, '#c8d85c'], [160, 53, '#ffc46b'], [158, 67, '#b48cff'], [152, 88, '#ffc46b'], [178, 90, '#ffd08a'], [207, 90, '#a9c4ff'], [200, 106, '#ffb060']],
    relics: [[207, 95, 'phase'], [80, 14, 'harness'], [54, 68, 'visor']], gates: [{ id: 'portal', x: 161, y0: 82, y1: 91, plate: 157 }, { id: 'sanctum', x: 192, y0: 86, y1: 97, levers: [178, 184] }],
    rubble: [{ id: 'r1', x0: 170, x1: 172, y0: 60, y1: 69 }], warp: { gate: 'portal', a: [155, 40], b: [164, 92] },
    goal: (s) => (!s.been.fed ? 'Station 14, the space diner, is across the rope bridge' : !s.open.portal ? 'Climb down the canyon. The buried vault is past the crevasse' : !s.has.phase ? 'The relic is in the domed sanctum. Pull both levers' : ''),
  });
}

export const WORLDS = [verdant()];
// Goods: names from the sheets, prices are placeholders.
export const GOODS = { aether: { name: 'Aetherium Ore', price: 12, color: '#9a78e6', tip: '#f0dcff', warm: '#f2b56a' }, spore: { name: 'Glow-Spores', price: 6, color: '#ffb84a', plant: true }, supplies: { name: 'Supplies', price: 8, color: '#9aa594' } };
export const ARTIFACTS = {
  harness: { name: 'GYRO-STABILIZER HARNESS', does: 'Tap JUMP again in the air for a second jump. Keep it held to glide down slowly.' },
  visor: { name: 'HAZARD VISOR & REBREATHER', does: 'Toxic gas no longer hurts Frankie.' },
  phase: { name: 'PHASE-SHIFT RELIC', does: 'Tap JUMP in the air, once more after any second jump, to phase forward. Nothing can touch Frankie while phasing. The Chubby Bullet flies faster too.' } };
export const MEALS = [{ id: 'waffles', name: 'Quantum Waffles', price: 20, does: 'Heals. For 10 minutes, health comes back 50% faster and jumps are higher.' }, { id: 'coffee', name: 'Rocket-Fuel Coffee', price: 15, does: 'For 10 minutes, walk and mine 25% faster.' }, { id: 'pie', name: 'Nebula Berry Pie', price: 25, does: 'For 10 minutes, hits do not knock Frankie back and the ray pistol does 20% more damage.' }];
export const KIT = { name: 'Expedition kit', price: 18, does: 'Used by itself when Frankie runs out of health.' };
