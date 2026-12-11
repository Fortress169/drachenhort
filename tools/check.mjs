// Prüft vor dem Veröffentlichen: Versionen gleich? Alle Dateien im Service-Worker-Cache?
// Aufruf: node tools/check.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const swVersion = sw.match(/const VERSION = '([^']+)'/)[1];
const appVersion = readFileSync(join(root, 'js/config/version.js'), 'utf8').match(/VERSION = '([^']+)'/)[1];
let ok = true;
if (swVersion !== appVersion) { console.error(`✗ Version: sw.js ${swVersion} ≠ version.js ${appVersion}`); ok = false; }

const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean));
const walk = (dir) => readdirSync(join(root, dir)).flatMap((f) => {
  const p = dir ? `${dir}/${f}` : f;
  return statSync(join(root, p)).isDirectory() ? walk(p) : [p];
});
const shipped = ['index.html', 'manifest.json', ...walk('css'), ...walk('js'), ...walk('icons'), ...walk('assets')];
for (const f of shipped) if (!listed.has(f)) { console.error(`✗ Fehlt im SW-Cache: ${f}`); ok = false; }
for (const f of listed) if (!shipped.includes(f)) { console.error(`✗ Im SW-Cache, aber nicht vorhanden: ${f}`); ok = false; }
console.log(ok ? `✓ Alles in Ordnung (Version ${appVersion}, ${listed.size} Dateien)` : '✗ Probleme gefunden');
process.exit(ok ? 0 : 1);
