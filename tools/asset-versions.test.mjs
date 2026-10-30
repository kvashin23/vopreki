import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto, createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { assetVersions, VERSIONED_ASSETS } from '../src/asset-versions.js';
import { pages } from '../src/render.js';

const encode = text => new TextEncoder().encode(text);

test('versions are deterministic SHA-256 hashes and change only with file contents', async () => {
  const files = { 'assets/css/style.css': 'body { color: red; }', 'assets/js/main.js': 'console.log("test");' };
  const read = path => encode(files[path]);
  const first = await assetVersions(read, webcrypto);
  assert.deepEqual(await assetVersions(read, webcrypto), first);
  for (const path of VERSIONED_ASSETS) {
    assert.equal(first[path], createHash('sha256').update(files[path]).digest('hex').slice(0, 16));
  }
  files['assets/css/style.css'] += '\nbody { color: blue; }';
  const changed = await assetVersions(read, webcrypto);
  assert.notEqual(changed['assets/css/style.css'], first['assets/css/style.css']);
  assert.equal(changed['assets/js/main.js'], first['assets/js/main.js']);
  files['assets/js/main.js'] += '\nconsole.log("updated");';
  const updated = await assetVersions(read, webcrypto);
  assert.notEqual(updated['assets/js/main.js'], changed['assets/js/main.js']);
  assert.equal(updated['assets/css/style.css'], changed['assets/css/style.css']);
});

test('every rendered page loads the matching asset version, including nested pages and 404', async () => {
  const versions = await assetVersions(path => readFile(new URL('../' + path, import.meta.url)), webcrypto);
  const output = pages(versions).filter(p => p.html.includes('<link rel="stylesheet"'));
  assert.ok(output.some(p => p.path === '404.html'));
  assert.ok(output.some(p => p.path.split('/').length === 3));
  for (const { path, html } of output) {
    for (const asset of VERSIONED_ASSETS) {
      assert.ok(html.includes(`${asset}?v=${versions[asset]}"`), `${path}: versioned ${asset}`);
      assert.ok(!html.includes(`${asset}"`), `${path}: no unversioned ${asset}`);
    }
  }
});

test('rendering without asset versions fails instead of silently generating stale URLs', () => {
  assert.throws(() => pages(), /Не задана версия/);
  assert.throws(() => pages({ 'assets/css/style.css': '0123456789abcdef' }), /main\.js/);
});
