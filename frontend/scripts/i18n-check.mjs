// Checks that ko.json and en.json have exactly the keys of vi.json (source language) and the same {placeholders}/<tags>.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'messages');
const load = (l) => JSON.parse(readFileSync(join(dir, `${l}.json`), 'utf8'));
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, String(v)]]));
const tokens = (s) => [...s.matchAll(/\{(\w+)[,}]|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort().join(',');

const vi = new Map(flat(load('vi')));
let problems = 0;
for (const l of ['ko', 'en']) {
  const other = new Map(flat(load(l)));
  for (const k of vi.keys()) if (!other.has(k)) { console.error(`[${l}] missing: ${k}`); problems++; }
  for (const k of other.keys()) if (!vi.has(k)) { console.error(`[${l}] extra: ${k}`); problems++; }
  for (const [k, v] of vi) if (other.has(k) && tokens(v) !== tokens(other.get(k))) { console.error(`[${l}] placeholders differ: ${k}`); problems++; }
}
if (problems) { console.error(`${problems} problem(s)`); process.exit(1); }
console.log(`i18n OK — ${vi.size} keys × 3 languages`);
