// The worlds, laid out from Mark's survey sheets: a grid of 24-unit cells.
// 0 open, 1 rock, 2 ledge you can jump up through, 3 stairs and sloping decks (as a ledge, but walked up without a jump), 4 built floors and walls.
export const CELL = 24;

class Level {
  constructor(w, h, line) {
    this.w = w; this.h = h; this.top = []; this.decks = []; this.flights = []; this.spans = []; this.blocks = []; this.cells = new Uint8Array(w * h); this.back = new Uint8Array(w * h);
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
  make(x0, x1, y0, y1, style = 'marble') { this.blocks.push({ x0, x1, y0, y1, style }); for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.put(x, y, 4); }
  solid(x, y) { const c = this.at(x, y); return c === 1 || c === 4; }
  land(x) { return this.deckRow ?? this.top[x]; }                               // the row the ship and the diner stand on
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
    foes: [['korg', 82, 54], ['korg', 160, 68], ['korg', 128, 82], ['korg', 148, 38], ['korg', 180, 96, 12], ['iguana', 213, 38, { x0: 199, x1: 224 }], ['wyrm', 158, 54, { x0: 142, x1: 177 }]],
    vents: [['spore', 76, 84], ['spore', 81, 84], ['spore', 146, 88]], pool: [60, 76, 70, 73, '#5fb7b0'], glow: [[66, 52, '#ffc46b'], [72, 68, '#8fe0d8'], [90, 66, '#b48cff'], [76, 80, '#c8d85c'], [160, 53, '#ffc46b'], [158, 67, '#b48cff'], [152, 88, '#ffc46b'], [178, 90, '#ffd08a'], [207, 90, '#a9c4ff'], [200, 106, '#ffb060']],
    relics: [[207, 95, 'phase'], [80, 14, 'harness'], [54, 68, 'visor']], gates: [{ id: 'portal', x: 161, y0: 82, y1: 91, plate: 157 }, { id: 'sanctum', x: 192, y0: 86, y1: 97, levers: [178, 184] }],
    rubble: [{ id: 'r1', x0: 170, x1: 172, y0: 60, y1: 69 }], warp: { gate: 'portal', a: [155, 40], b: [164, 92] },
    goal: (s) => (!s.been.fed ? 'Station 14, the space diner, is across the rope bridge' : !s.open.portal ? 'Climb down the canyon. The buried vault is past the crevasse' : !s.has.phase ? 'The relic is in the domed sanctum. Pull both levers' : ''),
  });
}

/* Sector 04, from the Cryo-Glacier IX sheets: landing pad, glacier ridge with an ice arch through it, crevasse and bridge, monolith, The Frosted Griddle.
   Below: heated walkway, nitrogen station, crystal cave, ice tunnels to the steam-valve door and the cryo-sanctum. */
function cryo() {
  const l = new Level(280, 114, [[0, 20], [4, 22], [6, 40], [50, 40], [62, 28], [69, 28], [77, 20], [88, 20], [92, 27], [95, 40], [272, 40], [274, 28], [280, 24]]);
  l.gorge(102, 148, 83); l.gorge(114, 126, 97); l.carve(54, 95, 35, 39);
  l.rock(98, 104, 40, 43); l.rock(146, 150, 40, 43); l.bridge(104, 146, 40, 'rope');
  l.ledge(103, 106, 44, 'icerock'); l.ledge(106, 109, 48, 'icerock'); l.ledge(102, 105, 52, 'icerock');
  l.room(60, 101, 46, 56, 3); l.carve(88, 101, 48, 55); l.ledge(102, 113, 56, 'metal');       // upper ice cave, walkway out over the crevasse
  l.ledge(104, 107, 60, 'icerock'); l.ledge(102, 105, 64, 'icerock'); l.ledge(103, 106, 67, 'icerock');
  l.room(58, 101, 60, 70, 3); l.carve(88, 101, 62, 69); l.ledge(102, 106, 70, 'icerock'); l.ledge(107, 110, 74, 'icerock'); l.ledge(103, 106, 78, 'icerock'); // nitrogen station
  l.bridge(114, 126, 84, 'metal'); l.ledge(114, 116, 95, 'icerock'); l.ledge(124, 126, 92, 'icerock'); l.ledge(114, 116, 89, 'icerock'); l.ledge(123, 125, 86, 'icerock');
  l.stair(148, 41, 135, 54, 'ice'); l.ledge(130, 135, 55, 'icerock'); l.ledge(136, 148, 56, 'icerock'); l.stair(137, 57, 149, 69, 'ice'); l.rock(139, 148, 70, 73); l.stair(139, 71, 127, 83, 'ice');
  l.room(149, 188, 46, 56, 3); l.room(149, 188, 60, 70, 3); l.carve(174, 178, 56, 62); l.ledge(174, 178, 56, 'metal'); l.ledge(174, 176, 67, 'icerock'); l.ledge(176, 178, 64, 'icerock'); l.ledge(174, 176, 61, 'icerock'); l.ledge(176, 178, 59, 'icerock'); l.ledge(157, 165, 52, 'metal');
  l.slope(188, 70, 206, 84, 9); l.carve(206, 214, 76, 83);                                                    // ice tunnel to the steam-valve door
  const vault = buried(l, 0, 0);
  return Object.assign(l, {
    id: 'cryo', name: 'CRYO-GLACIER IX', sector: 'SECTOR 04', orbit: { x: 760, y: -6300, r: 1150 }, ship: 30, diner: 222, station: 'STATION 04-B', nick: 'THE FROSTED GRIDDLE', style: 'ice', track: 1, bare: [[215, 271, 72, 110]],
    look: { sky: ['#0b1130', '#24436e', '#8cc0d6'], stars: true, aurora: true, galaxy: true, snow: true, ice: true, spike: '#dff4ff', light: { sky: '#cfe6fb', ground: '#5f86ac', sun: '#eaf3ff' }, moons: [[1000, 4500, 260, '#c9d2dc', '#a9b6c4']], far: '#a9cfe2', mid: '#92c3dc', near: '#7fb2cf', rock: '#8cc4e4', deep: '#3a6494', back: '#3f7099', turf: '#f4fbff', cap: '#ffffff', body: '#a8d3e6', band: '#eefaff', plain: '#dcedf5', trim: '#4f9fc4', steel: '#c9b48a' },
    ore: [[66, 26, 'quartz'], [83, 18, 'quartz'], [72, 54, 'quartz'], [80, 54, 'quartz'], [94, 54, 'quartz'], [96, 68, 'quartz'], [86, 68, 'quartz'], [64, 68, 'nitro'], [74, 68, 'nitro'], [160, 54, 'quartz'], [184, 54, 'quartz'], [156, 68, 'quartz'], [168, 68, 'quartz'], [184, 68, 'nitro'], [119, 95, 'quartz'], [240, 107, 'nitro'], [180, 38, 'quartz'], [252, 38, 'quartz']],
    crates: [[12, 38], [80, 18], [62, 54], [161, 50], [234, 84], [264, 38]],
    foes: [['trooper', 86, 54], ['trooper', 90, 68], ['trooper', 166, 54], ['trooper', 162, 68], ['trooper', 226, 96], ['trooper', 233, 84], ['saber', 190, 38, { x0: 172, x1: 213 }], ['saber', 138, 82, { x0: 128, x1: 146 }]],
    vents: [], icicles: [[68, 47], [76, 46], [84, 46], [70, 61], [80, 60], [156, 47], [170, 46], [182, 47], [158, 61], [172, 61], [58, 35], [72, 35], [86, 35], [210, 76]],
    winds: [{ x0: 106, x1: 134, y0: 42, y1: 54, vx: 230, vy: -40 }, { x0: 150, x1: 170, y0: 30, y1: 40, vx: -150, t: 3 }], glyphs: [[88, 18]],
    glow: [[70, 52, '#ffb066'], [94, 52, '#ffb066'], [68, 66, '#8fdcff'], [96, 66, '#8fdcff'], [160, 52, '#8fdcff'], [170, 66, '#9fd0ff'], [205, 80, '#ffb066'], [226, 90, '#ffc98a'], [257, 90, '#a9e4ff'], [250, 106, '#ff9a5a']],
    relics: [[257, 95, 'thermal'], [86, 18, 'cling'], [115, 93, 'compressor'], [186, 54, 'beacon']], gates: [{ id: 'valve', x: 214, y0: 76, y1: 83, levers: [208], turn: true }, { id: 'sanctum', x: 242, y0: 87, y1: 97, levers: [237], turn: true }],
    rubble: [{ id: 'r1', x0: 180, x1: 182, y0: 60, y1: 69 }], warp: { gate: 'valve', a: [166, 40], b: [216, 84] },
    vault,
    goal: (s) => (!s.open['cryo-valve'] ? 'Down the crevasse, right through the caves: a steam valve opens the vault' : !s.has.thermal ? 'The thruster relic is under the dome' : ''),
  });
}
/* Sector 07, from the Vulcanus-B sheets: heat-shielded pad, obsidian ridge, magma river under a steel catwalk, foundry ruins, The Magma Grill.
   Below: catwalk cavern with an ore lift, crumbling stones over the magma stream, the foundry and its vault. */
function vulcan() {
  const l = new Level(286, 116, [[0, 20], [4, 22], [6, 40], [52, 40], [64, 28], [72, 28], [82, 18], [90, 18], [90, 24], [94, 30], [97, 40], [278, 40], [280, 28], [286, 24]]);
  l.gorge(104, 152, 81); l.gorge(114, 143, 87); l.carve(70, 97, 35, 39); l.rock(70, 71, 35, 39); l.carve(56, 97, 35, 39);
  l.rock(100, 106, 40, 43); l.rock(150, 154, 40, 43); l.bridge(106, 150, 40, 'metal');
  l.room(56, 103, 46, 56, 3); l.carve(90, 103, 48, 55); l.ledge(104, 108, 56, 'metal'); l.ledge(106, 109, 44); l.ledge(109, 112, 48); l.ledge(105, 108, 52);
  l.room(56, 103, 62, 72, 3); l.carve(90, 103, 64, 71); l.carve(74, 78, 56, 71);                                        // ore level, and the lift shaft between
  l.ledge(104, 107, 72); l.ledge(107, 110, 76); l.ledge(104, 106, 79);
  l.ledge(118, 120, 82); l.ledge(127, 130, 82, 'metal'); l.ledge(136, 139, 82, 'metal');
  l.stair(152, 41, 139, 54, 'metal'); l.ledge(134, 139, 55, 'metal'); l.ledge(140, 152, 56, 'metal'); l.stair(141, 57, 153, 69, 'metal'); l.rock(143, 152, 70, 72); l.stair(143, 71, 134, 80, 'metal');
  l.room(153, 192, 46, 56, 3); l.room(153, 186, 60, 70, 3); l.carve(188, 192, 56, 60); l.carve(186, 192, 60, 69); l.ledge(188, 192, 56, 'metal'); l.ledge(190, 192, 67); l.ledge(188, 190, 64); l.ledge(190, 192, 61); l.ledge(188, 190, 59);
  l.carve(144, 172, 74, 81); l.rock(143, 152, 72, 73);                                                                 // the foundry gateway
  l.carve(173, 208, 74, 81); l.carve(177, 208, 74, 97); l.rock(173, 176, 82, 97); l.ledge(177, 190, 82, 'metal'); l.ledge(195, 208, 82, 'metal'); l.ledge(177, 181, 94, 'metal'); l.ledge(181, 185, 90, 'metal'); l.ledge(177, 180, 86, 'metal'); l.ledge(198, 204, 90, 'metal'); l.ledge(203, 207, 94, 'metal'); l.ledge(204, 208, 86, 'metal'); l.carve(187, 193, 98, 99);
  l.carve(209, 210, 87, 97); l.room(211, 239, 74, 98, 11); l.rock(220, 230, 97, 97); l.rock(222, 228, 96, 96);
  l.carve(204, 230, 103, 108); l.carve(233, 237, 98, 108); l.carve(230, 234, 103, 108); l.ledge(233, 237, 98, 'metal'); l.ledge(233, 235, 106, 'metal'); l.ledge(235, 237, 103, 'metal'); l.ledge(233, 235, 101, 'metal');
  return Object.assign(l, {
    id: 'vulcan', name: 'VULCANUS-B', sector: 'SECTOR 07', orbit: { x: 7300, y: -8700, r: 1000 }, ship: 30, diner: 228, station: 'STATION 07-B', nick: 'THE MAGMA GRILL', badge: ['MAGMA', 'GRILL'], style: 'basalt', track: 2, bare: [[173, 239, 73, 112]],
    look: { sky: ['#1c1013', '#5e2c24', '#cf6c3f'], stars: true, moons: [[1100, 4300, 1500, '#dcae7e', '#c08a5e', '#e8c49a']], volcano: true, crack: '#ff7a2c', far: '#6a4340', mid: '#513436', near: '#41292c', rock: '#4a3b40', deep: '#1d1518', back: '#2c1f22', turf: '#6a595c', cap: '#5a4446', body: '#4a3032', band: '#ff7a2c', plain: '#3c2b2e', trim: '#d8642c', spike: '#3a2b30', light: { sky: '#e8c0a8', ground: '#8a3a22', sun: '#ffd9b0' } },
    ore: [[68, 26, 'ignis'], [86, 16, 'ignis'], [64, 54, 'ignis'], [86, 54, 'ignis'], [98, 54, 'ignis'], [62, 70, 'diamond'], [86, 70, 'ignis'], [96, 70, 'ignis'], [166, 54, 'ignis'], [182, 54, 'ignis'], [160, 68, 'ignis'], [178, 68, 'diamond'], [184, 68, 'diamond'], [156, 80, 'ignis'], [199, 96, 'ignis'], [208, 107, 'diamond'], [172, 38, 'ignis'], [262, 38, 'ignis']],
    crates: [[12, 38], [84, 16], [58, 54], [190, 54], [207, 84], [220, 107]],
    foes: [['turret', 92, 54], ['turret', 172, 54], ['turret', 170, 68], ['turret', 164, 38], ['turret', 164, 80], ['turret', 200, 80], ['turret', 204, 96], ['wyrm', 90, 70, { x0: 79, x1: 102 }]],
    lava: [[114, 143, 83], [187, 193, 98]], vents: [['lava', 123, 84, 7], ['lava', 133, 84, 7], ['steam', 176, 70, 8], ['steam', 188, 40, 6], ['lava', 190, 98, 6]], crumbles: [[114, 116, 82], [122, 125, 82], [132, 134, 82], [141, 143, 82], [191, 194, 82]],
    lifts: [{ x0: 74, x1: 78, y0: 56, y1: 72, kind: 'cage' }], glyphs: [[88, 16]],
    glow: [[66, 52, '#ff9a4a'], [96, 52, '#ffb066'], [66, 68, '#ff7a3a'], [96, 68, '#ff8a4a'], [170, 52, '#ff9a4a'], [170, 66, '#ff6a4a'], [158, 78, '#ff9a4a'], [190, 92, '#ff8a3a', 14], [225, 90, '#ffc07a'], [216, 106, '#ff8a4a']],
    relics: [[225, 95, 'heat'], [180, 68, 'borer'], [102, 70, 'buckler'], [200, 88, 'capacitor']], gates: [{ id: 'gateway', x: 172, y0: 74, y1: 81, levers: [168], turn: true }, { id: 'vault', x: 210, y0: 87, y1: 97, levers: [180, 206] }],
    rubble: [{ id: 'r1', x0: 81, x1: 83, y0: 62, y1: 71 }], warp: { gate: 'gateway', a: [176, 40], b: [174, 82] },
    vault: { hall: [173, 209, 74, 98], dome: [211, 239, 74, 98, 11], floors: [[194, 210, 98], [177, 186, 98], [211, 232, 98], [171, 176, 82]] },
    goal: (s) => (!s.open['vulcan-gateway'] ? 'Cross the magma river on the stepping stones to the foundry gateway' : !s.has.heat ? 'Pull both levers in the foundry to reach the relic' : ''),
  });
}
// The buried vault three worlds share: gate, gear hall with its stairs, domed sanctum, pit below. dx, dy move it.
function buried(l, dx, dy, steps = 'metal') {
  const c = (a, b, d, e) => l.carve(a + dx, b + dx, d + dy, e + dy), k = (a, b, d, e) => l.rock(a + dx, b + dx, d + dy, e + dy), g = (a, b, y) => l.ledge(a + dx, b + dx, y + dy, steps);
  c(215, 240, 74, 83); c(218, 240, 74, 97); k(215, 217, 84, 97); l.stair(218 + dx, 85 + dy, 230 + dx, 97 + dy, steps); g(232, 236, 94); g(236, 240, 90); g(229, 235, 86);
  c(241, 242, 87, 97); l.room(243 + dx, 271 + dx, 74 + dy, 98 + dy, 11); k(252, 262, 97, 97); k(254, 260, 96, 96);
  c(236, 262, 103, 108); c(265, 269, 98, 108); c(262, 266, 103, 108); g(265, 269, 98); g(265, 267, 106); g(267, 269, 103); g(265, 267, 101);
  return { hall: [215 + dx, 241 + dx, 74 + dy, 98 + dy], dome: [243 + dx, 271 + dx, 74 + dy, 98 + dy, 11], floors: [[218 + dx, 242 + dx, 98 + dy], [243 + dx, 264 + dx, 98 + dy], [214 + dx, 217 + dx, 84 + dy]] };
}
/* Sector 09, from the six Aetheria sheets, in one tall world. Above: the cloud city, with its gondola, sky-dock, civic spire (lobby, barracks, refinery, observatory),
   the Chubby Bullet's pad and the Cloud-Nine Diner. Far below: storm wastes, mining cavern, gale canyon with two bridges, bunker and storm-shrine. */
function aetheria() {
  const l = new Level(276, 224, [[0, 128], [4, 130], [6, 150], [270, 150], [272, 138], [276, 132]]), C = 'city'; l.deckRow = 64; l.gorge(112, 150, 195);
  l.make(36, 226, 64, 66, C);
  // the civic spire
  l.make(104, 105, 24, 46, C); l.make(104, 105, 51, 58, C); l.make(145, 146, 24, 58, C);
  l.make(106, 117, 51, 51, C); l.make(123, 139, 51, 51, C); l.make(106, 126, 40, 40, C); l.make(132, 139, 40, 40, C); l.make(106, 113, 28, 28, C); l.make(119, 139, 28, 28, C);
  l.stair(111, 63, 122, 52, 'marble'); l.stair(136, 50, 127, 41, 'metal'); l.stair(108, 39, 118, 29, 'metal'); l.ledge(127, 135, 58, 'marble');
  l.make(56, 67, 51, 53, C); l.bridge(68, 103, 51, 'metal'); l.ledge(52, 55, 55, 'metal'); l.ledge(50, 53, 59, 'metal'); l.ledge(78, 82, 47, 'metal'); l.ledge(84, 88, 43, 'metal'); l.ledge(90, 95, 39, 'metal');
  // the wastes
  l.room(52, 111, 156, 166, 3); l.carve(98, 111, 158, 165); l.carve(88, 92, 150, 158); l.bridge(112, 150, 166, 'rope');
  l.room(52, 111, 170, 180, 3); l.carve(98, 111, 172, 179); l.carve(60, 64, 166, 172); l.ledge(60, 64, 166, 'wood'); l.ledge(60, 62, 177, 'wood'); l.ledge(62, 64, 174, 'wood'); l.ledge(60, 62, 171, 'wood'); l.ledge(62, 64, 169, 'wood');
  l.bridge(112, 150, 180, 'rope'); l.ledge(112, 115, 192); l.ledge(115, 118, 188); l.ledge(112, 115, 184); l.ledge(147, 150, 192); l.ledge(144, 147, 188); l.ledge(147, 150, 184);
  l.room(151, 182, 156, 166, 3); l.carve(151, 160, 158, 165); l.carve(166, 170, 150, 158); l.ledge(166, 168, 162, 'wood'); l.ledge(168, 170, 158, 'wood'); l.ledge(166, 168, 154, 'wood'); l.ledge(166, 170, 150, 'wood');
  l.room(151, 196, 170, 180, 3); l.carve(151, 160, 172, 179); l.slope(196, 180, 203, 194, 9); l.carve(202, 210, 185, 193); l.stair(192, 181, 203, 192, 'stone'); l.carve(188, 203, 176, 180);
  l.put(203, 193, 0); const vault = buried(l, -4, 110, 'metal');
  return Object.assign(l, {
    id: 'aetheria', name: 'AETHERIA', sector: 'SECTOR 09', orbit: { x: 8400, y: -1600, r: 1200 }, ship: 168, diner: 197, station: 'STATION 09-C', nick: 'CLOUD-NINE DINER', badge: ['CLOUD-NINE', 'DINER'], style: 'stone', track: 3, bare: [[210, 270, 182, 222]], vault,
    look: { sky: ['#5f86b4', '#a9c4d6', '#f6e3c2'], stars: false, storm: 88, moons: [[-1400, 4300, 300, '#f4ead6']], far: '#a9a7a4', mid: '#8f8a85', near: '#7d766f', rock: '#a08a72', deep: '#3a3436', back: '#4f4642', turf: '#c4ab86', cap: '#c9b594', body: '#9fb6c4', band: '#e6dcc8', plain: '#a89678', trim: '#3f8f9a', spike: '#6a5c50' },
    ore: [[70, 164, 'gold'], [80, 164, 'gold'], [104, 164, 'gold'], [72, 178, 'cloud'], [86, 178, 'cloud'], [96, 178, 'cloud'], [106, 178, 'gold'], [156, 164, 'gold'], [178, 164, 'gold'], [158, 178, 'gold'], [186, 178, 'gold'], [130, 194, 'gold'], [136, 194, 'cloud'], [98, 148, 'gold'], [240, 148, 'gold'], [240, 217, 'cloud'], [118, 38, 'cloud'], [134, 38, 'cloud']],
    crates: [[42, 62], [92, 37], [110, 49], [136, 26], [108, 148], [54, 164], [172, 178], [250, 148]],
    foes: [['guard', 76, 58], ['guard', 92, 45], ['guard', 118, 47], ['guard', 122, 36], ['guard', 70, 144], ['guard', 130, 160], ['guard', 132, 174], ['guard', 172, 174], ['guard', 222, 190], ['guard', 230, 202], ['manta', 58, 48, { roam: 420 }], ['manta', 33, 106, { roam: 270 }]],
    vents: [['bolt', 98, 64, 7], ['bolt', 46, 64, 7], ['gas', 76, 180, 7], ['gas', 90, 180, 7], ['gas', 144, 150, 0]].slice(0, 4), winds: [{ x0: 112, x1: 151, y0: 156, y1: 166, vx: -190, color: '#e8dcc4' }, { x0: 112, x1: 151, y0: 170, y1: 180, vx: 190, t: 3, color: '#e8dcc4' }, { x0: 118, x1: 144, y0: 182, y1: 196, vx: 40, vy: -420, t: 1.5, color: '#e8dcc4' }],
    lifts: [{ x0: 28, x1: 35, y0: 64, y1: 150, kind: 'gondola', speed: 300 }, { x0: 140, x1: 144, y0: 28, y1: 64, stops: [28, 40, 51, 64], kind: 'brass', speed: 210 }, { x0: 88, x1: 92, y0: 150, y1: 166, kind: 'cage' }], glyphs: [[60, 49]],
    glow: [[66, 162, '#ffc46b'], [100, 162, '#ffc46b'], [82, 176, '#dfeeff'], [104, 176, '#ffcf6a'], [158, 162, '#ffcf6a'], [176, 162, '#ffcf6a'], [170, 176, '#ffb066'], [198, 186, '#ffc46b'], [222, 200, '#ffd08a'], [253, 200, '#b9f0e4'], [246, 216, '#ffb060']],
    relics: [[253, 205, 'aero'], [130, 26, 'warpcoil'], [170, 178, 'tesla'], [56, 178, 'sifter']], gates: [{ id: 'turbine', x: 210, y0: 186, y1: 193, levers: [206], turn: true }, { id: 'sanctum', x: 238, y0: 197, y1: 207, levers: [226, 234] }],
    rubble: [{ id: 'r1', x0: 66, x1: 68, y0: 170, y1: 179 }], warp: { gate: 'turbine', a: [224, 150], b: [212, 194] },
    goal: (s) => (!s.open['aetheria-turbine'] ? 'Ride the gondola at the west end of the city down to the storm wastes' : !s.has.aero ? 'Pull both levers in the storm-shrine to reach the relic' : ''),
  });
}
/* Sector 12, from the Celestia sheets: marble pad, upper terrace garden, waterfall bridge, laser grid, mirror-maze garden, The Starlight Terrace, the way to the palace.
   Below: aqueduct colonnade, starlight grotto, mirror-prism corridor, lower channels, and the sunburst gate that wants the Diplomatic Seal. */
function celestia() {
  const l = new Level(284, 114, [[0, 18], [4, 20], [6, 40], [60, 40], [60, 30], [89, 30], [89, 40], [278, 40], [280, 26], [284, 20]]), M = 'marble';
  l.stair(59, 31, 51, 39, M); l.stair(89, 31, 97, 39, M); l.gorge(102, 148, 83); l.gorge(114, 126, 97); l.rock(98, 104, 40, 43); l.rock(146, 150, 40, 43); l.bridge(104, 146, 40, M);
  l.stair(104, 41, 117, 54, M); l.ledge(118, 124, 55, M); l.ledge(102, 117, 56, M); l.bridge(125, 148, 56, M);
  l.room(58, 101, 46, 56, 1); l.room(54, 101, 60, 70, 3); l.carve(88, 101, 62, 69); l.stair(116, 57, 104, 69, M); l.rock(102, 112, 70, 73); l.stair(112, 71, 124, 83, M);
  for (const x of [114, 119, 124]) l.ledge(x, x + 2, 84, M); l.ledge(114, 116, 95, M); l.ledge(124, 126, 92, M); l.ledge(114, 116, 89, M);
  l.room(149, 186, 46, 56, 1); l.room(149, 188, 60, 70, 3); l.carve(149, 158, 62, 69); l.carve(189, 200, 62, 69); l.carve(166, 170, 56, 62); l.ledge(166, 170, 56, M); l.ledge(166, 168, 67, M); l.ledge(168, 170, 64, M); l.ledge(166, 168, 61, M); l.ledge(168, 170, 59, M);
  l.ledge(144, 148, 80, M); l.ledge(140, 143, 77, M); l.ledge(145, 148, 74, M); l.ledge(141, 148, 70, M); // up from the channels to the prism corridor
  l.room(149, 188, 75, 84, 2); l.carve(149, 158, 77, 83); l.carve(187, 214, 76, 83); const vault = buried(l, 0, 0, M);
  return Object.assign(l, {
    id: 'celestia', name: 'CELESTIA', sector: 'SECTOR 12', orbit: { x: 4300, y: 4100, r: 1100 }, ship: 30, diner: 202, station: 'STATION 12-R', nick: 'THE STARLIGHT TERRACE', badge: ['STARLIGHT', 'TERRACE'], style: M, track: 0, bare: [[215, 271, 72, 112], [58, 101, 44, 56], [149, 214, 44, 56], [149, 214, 74, 84]], vault,
    look: { sky: ['#7e86c4', '#d9a9c9', '#fbe0b8'], stars: true, moons: [[-1500, 4500, 380, '#f0b98a', '#e6cfa6', '#d99a78'], [1300, 4700, 170, '#dfe2ee'], [1750, 4200, 110, '#cfd6e6']], far: '#c6b0d0', mid: '#c9a9b0', near: '#b79a90', rock: '#d3bfa4', deep: '#5a4a5e', back: '#6f5f74', turf: '#d9cf9a', cap: '#c9c08a', body: '#d9b6cf', band: '#f2dfb4', plain: '#b9b27a', trim: '#c9a24a', steel: '#c9cdd8', spike: '#8a7a90' },
    ore: [[72, 54, 'star'], [92, 54, 'star'], [64, 68, 'star'], [76, 68, 'star'], [96, 68, 'star'], [160, 54, 'star'], [180, 54, 'star'], [154, 68, 'star'], [160, 82, 'star'], [178, 82, 'star'], [120, 97, 'star'], [240, 107, 'star'], [68, 28, 'nectar'], [80, 28, 'nectar'], [86, 68, 'nectar'], [166, 38, 'nectar'], [184, 38, 'nectar'], [170, 82, 'nectar'], [244, 38, 'nectar']],
    crates: [[12, 38], [74, 28], [60, 54], [184, 54], [234, 84], [204, 82]],
    foes: [['drone', 78, 24], ['drone', 126, 50], ['drone', 136, 34], ['drone', 82, 64], ['drone', 172, 50], ['drone', 156, 64], ['drone', 168, 79], ['drone', 200, 79], ['drone', 228, 88]],
    vents: [], pool: [114, 126, 88, 98, '#8fd4e6'], falls: [[108, 40, 84], [141, 40, 84]], prisms: [[164, 70, -1, 0], [178, 70, 0, -1]], glyphs: [[84, 28]],
    glow: [[70, 52, '#ffe2a6'], [94, 52, '#ffe2a6'], [68, 66, '#d9c4ff'], [90, 66, '#d9c4ff'], [160, 52, '#ffe2a6'], [160, 66, '#e6dcff'], [180, 66, '#e6dcff'], [160, 80, '#a9e4ee'], [195, 80, '#ffe2a6'], [226, 90, '#ffe2a6'], [257, 90, '#ffd9ee'], [250, 106, '#ffc07a']],
    relics: [[257, 95, 'astrolabe'], [196, 68, 'chrono'], [58, 68, 'monocle']], gates: [{ id: 'grid', x: 158, y0: 30, y1: 39, levers: [153], laser: true }, { id: 'mirror', x: 189, y0: 62, y1: 69, lens: [178, 62] }, { id: 'sunburst', x: 214, y0: 76, y1: 83, need: 'seal' }, { id: 'sanctum', x: 242, y0: 87, y1: 97, levers: [226, 237] }],
    rubble: [{ id: 'r1', x0: 79, x1: 81, y0: 60, y1: 69 }], warp: { gate: 'sunburst', a: [243, 40], b: [216, 84] }, doors: [{ x: 262, y: 40, to: [9, 50], world: 'palace', word: 'TO THE PALACE' }],
    goal: (s) => (!s.has.seal ? 'Princess Lyra\'s palace is east of the diner. Its vault holds the Diplomatic Seal' : !s.open['celestia-sunburst'] ? 'The sunburst gate at the end of the lower aqueduct wants the seal' : !s.has.astrolabe ? 'The astrolabe is under the citadel\'s dome' : ''),
  });
}
/* The Palace of Princess Lyra, from its three sheets, seen in cutaway: royal landing terrace, throne hall, astrolabe observatory, grand staircase and lift,
   royal apartments with their balcony, vault level, energy cellar, terraced gardens. */
function palace() {
  const l = new Level(192, 96, [[0, 50], [138, 50], [152, 50], [152, 53], [166, 53], [166, 56], [186, 56], [188, 46], [192, 42]]), M = 'palace';
  l.make(62, 63, 10, 44, M); l.make(97, 97, 23, 44, M); l.make(135, 136, 22, 30, M); l.make(135, 136, 36, 44, M); l.make(64, 98, 22, 22, M); l.make(118, 134, 22, 22, M); l.make(135, 136, 10, 21, M);
  l.make(111, 113, 36, 36, M); l.make(118, 134, 36, 36, M); l.make(137, 145, 36, 36, M);
  l.stair(98, 49, 110, 37, 'marble'); l.stair(111, 35, 99, 23, 'marble');
  l.carve(60, 117, 52, 61); l.carve(104, 108, 50, 51); l.carve(114, 117, 50, 51); l.stair(108, 51, 98, 61, 'marble'); l.carve(91, 96, 62, 63); l.carve(66, 110, 64, 73); l.stair(91, 63, 101, 73, 'marble');
  return Object.assign(l, {
    id: 'palace', name: 'PALACE OF PRINCESS LYRA', sector: 'SECTOR 12, CELESTIA', dock: 'celestia', ship: 33, diner: 0, station: '', style: 'marble', bare: [[58, 118, 50, 75]],
    look: { sky: ['#20386a', '#7fa3bf', '#f3dcae'], stars: true, galaxy: true, clouds: true, moons: [[-1300, 4200, 210, '#e6cfa6', '#d9b98a', '#c99a78'], [1500, 4700, 160, '#e6ecf2']], far: '#c6b0d0', mid: '#c9a9b0', near: '#b79a90', rock: '#cdb89c', deep: '#5a4a5e', back: '#6f5f74', turf: '#e2d6b4', cap: '#c9c08a', body: '#d9b6cf', band: '#f2dfb4', plain: '#b9b27a', trim: '#c9a24a' },
    ore: [[146, 48, 'nectar'], [158, 51, 'nectar'], [172, 54, 'nectar'], [180, 54, 'nectar'], [76, 72, 'star'], [106, 72, 'star']], crates: [[124, 34], [128, 20], [70, 72], [184, 54]], foes: [['drone', 160, 46], ['drone', 174, 48], ['drone', 88, 69]], vents: [], falls: [[151, 50, 56], [165, 53, 60]],
    lifts: [{ x0: 114, x1: 117, y0: 22, y1: 62, stops: [22, 36, 50, 62], kind: 'brass', speed: 200 }], glyphs: [[142, 34]],
    glow: [[74, 58, '#ffe2a6', 14], [92, 58, '#ffe2a6'], [108, 58, '#ffe2a6'], [80, 70, '#ffb066'], [100, 70, '#ffb066']], relics: [[74, 60, 'seal'], [68, 60, 'scepter'], [80, 60, 'crown'], [84, 72, 'griddle']],
    gates: [{ id: 'vault', x: 86, y0: 52, y1: 61, levers: [89], turn: true }], rubble: [], doors: [{ x: 8, y: 50, to: [262, 40], world: 'celestia', word: 'TO THE GARDENS' }],
    goal: (s) => (!s.has.seal ? 'The royal vault is under the throne hall' : 'Take the Diplomatic Seal to the sunburst gate in the lower aqueduct'),
  });
}
export const WORLDS = [verdant(), cryo(), vulcan(), aetheria(), celestia(), palace()];
// Goods: names from the sheets, prices are placeholders.
export const GOODS = {
  aether: { name: 'Aetherium Ore', price: 12, color: '#9a78e6', tip: '#f0dcff', warm: '#f2b56a' }, spore: { name: 'Glow-Spores', price: 6, color: '#ffb84a', plant: true }, supplies: { name: 'Supplies', price: 8, color: '#9aa594' },
  quartz: { name: 'Cryo-Quartz', price: 14, color: '#7fd0ee', tip: '#ecfbff', warm: '#a9e6f6' }, nitro: { name: 'Liquid Nitrogen Core', price: 26, color: '#4fa9e0', look: 'tank', few: true }, ignis: { name: 'Ignis-Ore', price: 14, color: '#ff7a2c', look: 'lump' }, diamond: { name: 'Magma Diamonds', price: 30, color: '#e8453c', tip: '#ffc4b0', warm: '#ff7a5a', few: true },
  gold: { name: 'Solar-Gold Ingots', price: 24, color: '#ffcf3c', tip: '#fff2a8', warm: '#ffb52c' }, cloud: { name: 'Cloud-Gas Canister', price: 16, color: '#bfe0f2', look: 'tank', few: true }, star: { name: 'Starlight Quartz', price: 18, color: '#cdb4f0', tip: '#ffffff', warm: '#f0c4e4' }, nectar: { name: 'Ambrosia Nectar', price: 10, color: '#f29aa8', look: 'flower', plant: true },
};
export const ARTIFACTS = {
  phase: { name: 'PHASE-SHIFT RELIC', does: 'Tap JUMP in the air, once more after any second jump, to phase forward. Nothing can touch Frankie while phasing. The Chubby Bullet flies faster too.' },
  thermal: { name: 'THERMAL THRUSTER RELIC', does: 'Keep JUMP held in the air to fire the thruster and rise. Frankie walks through sub-zero gales, and the ship climbs away faster.' },
  heat: { name: 'HEAT-SHIELDING RELIC', does: 'Lava, plumes and steam no longer hurt. The Chubby Bullet takes one more knock.' },
  aero: { name: 'AERO-REPULSOR RELIC', does: 'Gravity pulls less. Every jump goes higher and falls are softer.' },
  astrolabe: { name: 'CELESTIAL ASTROLABE', does: 'Phasing carries Frankie further, and the ship\'s chart shows how far away each world is.' },
  harness: { name: 'GYRO-STABILIZER HARNESS', does: 'Tap JUMP again in the air for a second jump. Keep it held to glide down slowly.' },
  visor: { name: 'HAZARD VISOR & REBREATHER', does: 'Toxic gas no longer hurts Frankie.' },
  cling: { name: 'ELECTRO-MAGNETIC CLING GAUNTLETS', does: 'Push against a wall in the air to hold on. Up climbs, down slides, JUMP springs away.' },
  compressor: { name: 'SUB-SPACE CARGO COMPRESSOR', does: 'The hold carries 90 instead of 30.' },
  beacon: { name: 'SEISMIC THUMPER BEACON', does: 'Boulders break three times faster.' },
  borer: { name: 'PNEUMATIC CORE-BORER MK. IV', does: 'Mining brings up two pieces at a time.' },
  buckler: { name: 'WRIST DEFLECTOR BUCKLER', does: 'Face a shot and the buckler throws it back. It needs a moment to recharge.' },
  capacitor: { name: 'AETHERIUM HULL SHIELD CAPACITOR', does: 'The Chubby Bullet takes three more knocks from space rocks.' },
  sifter: { name: 'MAGNETIC ORE-SIFTER', does: 'Loose ore flies to Frankie from much further away.' },
  warpcoil: { name: 'QUANTUM WARP-COIL MANIFOLD', does: 'In open space, JUMP warps the ship across to the world its nose points at.' },
  tesla: { name: 'TESLA ARC-CARBINE', does: 'Shots hit twice as hard and arc to a second enemy.' },
  chrono: { name: 'CHRONO-DASH BELT BUCKLE', does: 'Hold DOWN and tap JUMP on solid ground to dash along it. Phasing now goes straight through laser barriers.' },
  monocle: { name: 'RESONANCE TRANSLATOR MONOCLE', does: 'Hidden alien glyphs can now be seen. There is one on every world.' },
  griddle: { name: 'PERPETUAL GRIDDLE-STONE', does: 'The ship\'s galley can now cook Superposition Waffles from 3 supplies: 75% more health and 75% higher jumps.' },
  scepter: { name: 'CELESTIAL SCEPTER', does: 'The royal emblem of Celestia.' }, crown: { name: 'STAR-CROWN RELIC', does: 'Princess Lyra\'s diadem.' },
  seal: { name: 'ROYAL DIPLOMATIC SEAL', does: 'A passport to the citadel. It opens the sunburst gate in the lower aqueduct.' },
};
export const MEALS = [{ id: 'waffles', name: 'Quantum Waffles', price: 20, does: 'Heals. For 10 minutes, health comes back 50% faster and jumps are higher.' }, { id: 'coffee', name: 'Rocket-Fuel Coffee', price: 15, does: 'For 10 minutes, walk and mine 25% faster.' }, { id: 'pie', name: 'Nebula Berry Pie', price: 25, does: 'For 10 minutes, hits do not knock Frankie back and the ray pistol does 20% more damage.' }];
export const SUPER = { id: 'super', name: 'Superposition Waffles', cost: 3, does: 'For 10 minutes, 75% more health and 75% higher jumps.' };
export const KIT = { name: 'Expedition kit', price: 18, does: 'Used by itself when Frankie runs out of health.' };
