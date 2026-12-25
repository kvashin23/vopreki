import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';
import { PHOTO_GALLERIES } from '../src/gallery-data.js';
import { D } from '../src/data.js';
import { pages } from '../src/render.js';
import { assetVersions } from '../src/asset-versions.js';

const versions = await assetVersions(p => readFile(new URL('../' + p, import.meta.url)), webcrypto);
const output = pages(versions);

test('all archive photos exist and have dimensions for stable, uncropped layouts', async () => {
  assert.deepEqual(Object.keys(PHOTO_GALLERIES).sort(), ['football', 'gym', 'swim', 'tennis']);
  const paths = Object.values(PHOTO_GALLERIES).flat().map(p => p.src);
  assert.equal(paths.length, 44);
  assert.equal(new Set(paths).size, paths.length);
  for (const photo of Object.values(PHOTO_GALLERIES).flat()) {
    assert.ok(photo.width > 0 && photo.height > 0);
    await access(new URL('../assets/img/uploads/' + photo.src, import.meta.url));
  }
});

test('direction galleries follow coaches and include every supplied photo once', () => {
  for (const [dir, photos] of Object.entries(PHOTO_GALLERIES)) {
    const html = output.find(p => p.path === `${dir}/index.html`).html;
    const start = html.indexOf('id="photos"');
    assert.ok(start > html.indexOf('id="coaches"'));
    assert.ok(start < html.indexOf('id="contacts"'));
    assert.equal((html.match(/class="photo-item"/g) || []).length, photos.length);
    for (const photo of photos) assert.equal(html.split(photo.src).length - 1, 1);
    assert.ok(html.includes('href="#photos"'));
  }
  const padel = output.find(p => p.path === 'padel/index.html').html;
  assert.ok(!padel.includes('id="photos"'));
  assert.equal((padel.match(/class="gal-item /g) || []).length, D.padel.gal.length);
});

test('tennis uses the supplied Lada photo in both coach card and dialog', () => {
  const html = output.find(p => p.path === 'tennis/index.html').html;
  assert.equal((html.match(/<img src="[^"]*2026\/11\/tennis\/coach-lada-\d+\.webp/g) || []).length, 2);
  assert.equal(D.padel.coaches.find(c => c.n === 'Лада Пилипенко').i, '2026/10/padel/lada-card.jpg');
});
