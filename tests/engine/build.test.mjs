// The build writes a manifest whose every URL points at a file that exists.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from '../../tools/build.mjs';

test('manifest URLs all resolve to built files', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ergopets-'));
  const base = 'https://example.test/ergopets';
  build(base, out);
  const xml = fs.readFileSync(path.join(out, 'manifest.xml'), 'utf8');
  assert.ok(!xml.includes('{{BASE}}'));
  const urls = [...xml.matchAll(/"(https:\/\/example\.test\/ergopets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(urls.length >= 6);
  for (const u of urls) assert.ok(fs.existsSync(path.join(out, u.slice(base.length))), `missing ${u}`);
  assert.match(xml, /<Permissions>ReadWriteDocument<\/Permissions>/); // required for Excel events
});

test('build refuses a non-HTTPS address', () => {
  assert.throws(() => build('http://example.test', fs.mkdtempSync(path.join(os.tmpdir(), 'ep-'))));
});

test('the committed localhost manifest is current and its files exist in src/', async () => {
  const { writeManifest } = await import('../../tools/build.mjs');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ep-')), 'm.xml');
  writeManifest('https://localhost:3000', tmp);
  const committed = fs.readFileSync(new URL('../../manifest.xml', import.meta.url), 'utf8');
  assert.equal(committed, fs.readFileSync(tmp, 'utf8'), 'run `npm run manifest` to refresh manifest.xml');
  const src = new URL('../../src/', import.meta.url).pathname;
  for (const m of committed.matchAll(/"https:\/\/localhost:3000\/([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(src, m[1])), `missing src/${m[1]}`);
  }
});
