import { Land } from './land.js';
import { buildChunk, buffers } from './chunk.js';
let land = null;
onmessage = ({ data: m }) => {
  if (m.seed !== undefined) { land = new Land(m.seed); postMessage({ ready: m.seed, start: land.start() }); return; }
  const c = buildChunk(land, m.cx, m.cz); c.seed = land.seed; postMessage(c, buffers(c));
};
