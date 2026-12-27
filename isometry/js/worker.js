import { Land } from './land.js';
import { buildChunk, buffers } from './chunk.js';
let land = null, run = 0;
onmessage = ({ data: m }) => {
  if (m.seed !== undefined) { run = m.run; land = new Land(m.seed, m.theme, m.door); for (const d of m.dug || []) land.dug.add(d); postMessage({ ready: run, start: land.start() }); return; }
  if (m.dig) land.dug.add(m.dig);
  const c = buildChunk(land, m.cx, m.cz); c.run = run; c.redo = !!m.redo; postMessage(c, buffers(c));
};
