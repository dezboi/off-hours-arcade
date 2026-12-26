// The ten places, who lives there, and how each stage's platforms are laid out.
export const WORD = 'POPPALOOZA';      // shown as POP PALOOZA
export const STAGES = 5;               // stages in each level: four of monsters, then the boss
export const ramp = (stage) => stage * 2 - 1; // how hard each stage is: 1, 3, 5, 7
export const FH = 3.1;                 // height of one floor
export const PLAT = 0.42;              // platform thickness

export const LEVELS = [
  { id: 'moscow', name: 'MOSCOW', enemies: ['spitter'], boss: 'turkey' },
  { id: 'egypt', name: 'EGYPT', enemies: ['mummy'], boss: 'genie' },
  { id: 'paris', name: 'PARIS', enemies: ['robot'], boss: 'flybot' },
  { id: 'newyork', name: 'NEW YORK CITY', enemies: ['pumpkin', 'zombie', 'octopus'], boss: 'bigoctopus' },
  { id: 'rio', name: 'RIO DE JANEIRO', enemies: ['firemonster'], boss: 'dragon' },
  { id: 'antarctica', name: 'ANTARCTICA', enemies: ['snowman', 'yeti'], boss: 'bigsnowman' },
  { id: 'australia', name: 'AUSTRALIA', enemies: ['plant', 'caveman', 'mudman'], boss: 'twohead' },
  { id: 'japan', name: 'JAPAN', enemies: ['yurei', 'kappa', 'skeleton'], boss: 'daruma' },
  { id: 'space', name: 'OUTER SPACE', enemies: ['grey', 'spaceman'], boss: 'alienbot' },
  { id: 'moon', name: 'THE MOON', enemies: ['spitter', 'mummy', 'robot', 'pumpkin', 'zombie', 'octopus', 'firemonster', 'snowman', 'yeti', 'plant', 'caveman', 'mudman', 'yurei', 'kappa', 'skeleton', 'grey', 'spaceman'], boss: 'scientist' },
];

// Every fourth stage is a boss (4 and 8). The Moon's last stage is the final showdown.
export const isBoss = (level, stage) => stage === STAGES;

// speed: walking speed. suck: seconds of beam needed. atk: what it does. cd: seconds between attacks.
export const KINDS = {
  spitter: { speed: 1.7, suck: 0.55, atk: 'bolt', shot: 'fire', v: 5.5, cd: 3.4 },
  mummy: { speed: 1.2, suck: 0.65, atk: 'charge', cd: 3.2 },
  robot: { speed: 1.9, suck: 0.65, atk: 'bolt', shot: 'laser', v: 8, cd: 3.2 },
  pumpkin: { speed: 1.8, suck: 0.6, atk: 'lob', shot: 'pumpkin', cd: 3.4 },
  zombie: { speed: 1.0, suck: 0.95, atk: 'charge', cd: 5 },
  octopus: { speed: 2.0, suck: 0.55, atk: 'lob', shot: 'ink', cd: 3 },
  firemonster: { speed: 2.0, suck: 0.65, atk: 'trail', shot: 'flame', cd: 1.9 },
  snowman: { speed: 1.5, suck: 0.65, atk: 'lob', shot: 'snow', cd: 2.6 },
  yeti: { speed: 1.9, suck: 0.9, atk: 'charge', cd: 3 },
  plant: { speed: 0.8, suck: 0.75, atk: 'lob', shot: 'seed', cd: 2.2 },
  caveman: { speed: 2.1, suck: 0.65, atk: 'bolt', shot: 'bone', v: 6.5, cd: 3 },
  mudman: { speed: 1.4, suck: 0.65, atk: 'hide', cd: 5 },
  yurei: { speed: 1.8, suck: 0.55, atk: 'hide', cd: 4.4 },
  kappa: { speed: 2.3, suck: 0.65, atk: 'bolt', shot: 'water', v: 6.5, cd: 2.9 },
  skeleton: { speed: 2.1, suck: 0.6, atk: 'lob', shot: 'bone', cd: 2.6 },
  grey: { speed: 2.4, suck: 0.6, atk: 'bolt', shot: 'plasma', v: 7, cd: 2.8 },
  spaceman: { speed: 1.8, suck: 0.75, atk: 'burst', shot: 'laser', v: 8.5, cd: 3.4 },
};

export const BOSSES = {
  turkey: { name: 'BALLOON TURKEY', hp: 7 }, genie: { name: 'GIANT GENIE', hp: 8 },
  flybot: { name: 'FLYING ROBOT', hp: 9 }, bigoctopus: { name: 'GIANT OCTOPUS', hp: 10 },
  dragon: { name: 'FIRE DRAGON', hp: 10 }, bigsnowman: { name: 'GIANT SNOWMAN', hp: 11 },
  twohead: { name: 'TWO-HEADED PLANT', hp: 11 }, daruma: { name: 'DARUMA STACK', hp: 12 },
  alienbot: { name: 'ALIEN ROBOT', hp: 12 }, scientist: { name: 'THE MAD SCIENTIST', hp: 14 },
};

export function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Four floors on a wide screen, five on a tall one. Floor 0 is solid; every floor above has gaps.
export function makeLayout(level, stage, land) {
  const r = rng(level * 1013 + stage * 97 + (land ? 5 : 0));
  const W = land ? 20 : 11.4, n = land ? 4 : 5, half = W / 2;
  const floors = [{ segs: [[-half, half]], gaps: [] }], blocks = [];
  let last = [];
  for (let f = 1; f < n; f++) {
    let gaps = null;
    for (let tries = 0; tries < 60 && !gaps; tries++) {
      const count = land ? 1 + Math.floor(r() * 2.4) : (r() < 0.45 ? 2 : 1);
      const g = [];
      for (let i = 0; i < count; i++) {
        const w = 2.1 + r() * (land ? 1.1 : 0.5);
        const edge = r();
        const x = edge < 0.18 ? -half : edge > 0.82 ? half - w : -half + 2.2 + r() * (W - 4.4 - w);
        g.push([x, x + w]);
      }
      g.sort((a, b) => a[0] - b[0]);
      const spaced = g.every((a, i) => !i || a[0] - g[i - 1][1] >= 2.2);
      const clear = g.every((a) => last.every((b) => a[0] > b[1] - 0.4 || a[1] < b[0] + 0.4));
      if (spaced && (clear || tries > 45)) gaps = g;
    }
    gaps ??= [[-1.2, 1.2]];
    const segs = [];
    let x = -half;
    for (const [a, b] of gaps) { if (a - x > 0.3) segs.push([x, a]); x = b; }
    if (half - x > 0.3) segs.push([x, half]);
    floors.push({ segs, gaps });
    last = gaps;
  }
  // low walls, which you hop over just by walking into them; enemies turn back at them and balls bounce off them
  if (stage > 1 && !isBoss(level, stage)) {
    const want = Math.min(land ? 3 : 2, Math.floor((ramp(stage) + level) / 4));
    for (let i = 0; i < want; i++) {
      const f = 1 + Math.floor(r() * (n - 1));
      const long = floors[f].segs.filter((s) => s[1] - s[0] > 5.6);
      if (!long.length || blocks.some((b) => b.f === f)) continue;
      const s = long[Math.floor(r() * long.length)];
      blocks.push({ f, x: s[0] + 2.6 + r() * (s[1] - s[0] - 5.2), w: 0.8, h: 0.95 });
    }
  }
  return { land, W, n, half, H: n * FH, floors, blocks };
}
