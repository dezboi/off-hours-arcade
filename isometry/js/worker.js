import { Land } from './land.js';
import { buildChunk, buffers } from './chunk.js';
let land = null;
onmessage = ({ data: m }) => {
  if (m.seed !== undefined) { land = new Land(m.seed); for (const d of m.dug || []) land.dug.add(d); postMessage({ ready: m.seed, start: land.start() }); return; }
  if (m.dig) land.dug.add(m.dig);
  const c = buildChunk(land, m.cx, m.cz); c.seed = land.seed; c.redo = !!m.redo; postMessage(c, buffers(c));
};
