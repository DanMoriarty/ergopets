// Build the ErgoPets website into dist-site/: the pages in site/ plus the
// add-in's own pet engine, sprite renderer and art under lib/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function buildSite(out = path.join(ROOT, 'dist-site')) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'site'), out, { recursive: true });
  for (const f of ['engine/yard.js', 'render/sprites.js', 'assets/pets.json', 'assets/scene-day.png', 'assets/scene-night.png']) {
    fs.cpSync(path.join(ROOT, 'src', f), path.join(out, 'lib', f));
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Built ${buildSite()}`);
