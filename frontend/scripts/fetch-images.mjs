// Downloads the illustrative Unsplash photos (free licence) used by the v1.3.0 design into public/images/.
// Runs before dev/build; never fails the build — the UI falls back to the SVG Seoul scene when a file is missing.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images');
const PHOTOS = {
  'seoul-night.jpg': '1532649097480-b67d52743b69', // hero, CTA band, auth art
  'hanok.jpg': '1785413239069-6bf02abd178c', // about section / school fallback
};
const url = (id) => `https://images.unsplash.com/photo-${id}?w=2400&q=72&auto=format&fit=crop&fm=jpg`;

mkdirSync(OUT, { recursive: true });
for (const [file, id] of Object.entries(PHOTOS)) {
  const target = join(OUT, file);
  if (existsSync(target)) continue;
  try {
    const res = await fetch(url(id), { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    writeFileSync(target, Buffer.from(await res.arrayBuffer()));
    console.log(`[images] ${file} downloaded`);
  } catch (e) {
    console.warn(`[images] ${file} skipped (${e.message}) — SVG fallback will be used`);
  }
}
