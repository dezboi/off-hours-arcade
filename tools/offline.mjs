// Writes each game's sw.js (offline play), listing every file the game needs.
// Run it after adding, renaming or removing a file in a game:  node tools/offline.mjs
// With --check it changes nothing and fails if a list is out of date.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url)), check = process.argv.includes('--check');
const template = readFileSync(join(root, 'tools/sw-template.js'), 'utf8');
const skip = /(^|\/)\.|(^|\/)(sw\.js|index\.html|package\.json|(test|stamp)\.mjs|art\/(icon-idea|splash-stars)\.jpg|[^/]*LICENSE|OFL[^/]*|README\.md)$/;
let stale = 0;
for (const g of readdirSync(root).filter((d) => existsSync(join(root, d, 'icon.svg'))).sort()) {
  const files = readdirSync(join(root, g), { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(join(root, g).length + 1).replaceAll('\\', '/')).filter((f) => !skip.test(f)).sort();
  const out = template.replace('/*FILES*/', () => ['./', ...files].map((f) => `\n  '${f}',`).join('') + '\n')
  const path = join(root, g, 'sw.js');
  if (existsSync(path) && readFileSync(path, 'utf8') === out) continue;
  if (check) { stale++; console.error(`${g}/sw.js is out of date: run node tools/offline.mjs`); } else { writeFileSync(path, out); console.log(`Wrote ${g}/sw.js (${files.length + 1} files)`); }
}
process.exit(stale ? 1 : 0);
