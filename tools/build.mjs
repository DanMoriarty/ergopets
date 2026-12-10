// Build a deployable copy of the add-in.
//   node tools/build.mjs https://your-host.example/ergopets
// Copies src/ to dist/ and writes dist/manifest.xml pointing at that address.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function build(base, out = path.join(ROOT, 'dist')) {
  if (!/^https:\/\/[^\s"<>]+$/.test(base)) throw new Error('Give the HTTPS address the files will be hosted at, e.g. https://example.com/ergopets');
  base = base.replace(/\/+$/, '');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'src'), out, { recursive: true });
  const xml = fs.readFileSync(path.join(ROOT, 'manifest.template.xml'), 'utf8').replaceAll('{{BASE}}', base);
  fs.writeFileSync(path.join(out, 'manifest.xml'), xml);
  return { out, base };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const base = process.argv[2] || process.env.BASE_URL;
  if (!base) { console.error('Usage: node tools/build.mjs https://your-host.example/ergopets'); process.exit(1); }
  const r = build(base);
  console.log(`Built ${r.out} for ${r.base}`);
}
