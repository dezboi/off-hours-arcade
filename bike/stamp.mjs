// Gives every script of the game an address that changes when its contents do, so a browser can never mix old files with new ones.
// Run `node bike/stamp.mjs` after changing anything in js/ or lib/. test.mjs fails if it was forgotten.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const at = (p) => new URL(p, import.meta.url), page = at('./index.html'), old = readFileSync(page, 'utf8');
const files = ['js', 'lib'].flatMap((d) => readdirSync(at(`./${d}/`)).filter((f) => f.endsWith('.js')).sort().map((f) => `./${d}/${f}`));
const map = JSON.stringify({ imports: Object.fromEntries(files.map((f) => [f, `${f}?v=${createHash('sha256').update(readFileSync(at(f))).digest('hex').slice(0, 8)}`])) });
const now = old.replace(/<script type="importmap">.*?<\/script>/s, () => `<script type="importmap">${map}</script>`); if (!now.includes(map)) throw new Error('index.html has no import map');
if (process.argv.includes('--check')) { if (now !== old) { console.error('Run node bike/stamp.mjs'); process.exit(1); } } else if (now !== old) writeFileSync(page, now);
