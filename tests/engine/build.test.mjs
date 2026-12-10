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
  assert.match(xml, /<Permissions>ReadDocument<\/Permissions>/);
});

test('build refuses a non-HTTPS address', () => {
  assert.throws(() => build('http://example.test', fs.mkdtempSync(path.join(os.tmpdir(), 'ep-'))));
});
