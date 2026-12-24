// What a release depends on. A module missing from the offline list would
// otherwise only show up as a blank page for somebody who is offline.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { APP_VERSION } from '../js/version.js';
import { fingerprint } from '../tools/stamp.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const exists = (path) => existsSync(new URL(`../${path}`, import.meta.url));
const sw = read('sw.js');
const listed = [...sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('the version is the same everywhere', () => {
  assert.match(APP_VERSION, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read('package.json')).version, APP_VERSION);
});

test('the offline copy holds every file', () => {
  const inside = (folder) => readdirSync(new URL(`../${folder}`, import.meta.url), { recursive: true }).map((f) => `${folder}/${f.replaceAll('\\', '/')}`);
  const needed = [...inside('js'), ...inside('fonts')].filter((f) => /\.(js|woff2)$/.test(f));
  assert.deepEqual(needed.filter((f) => !listed.includes(f)), [], 'missing from sw.js');
  assert.deepEqual(listed.filter((f) => f !== './' && !exists(f)), [], 'listed but not there');
  for (const { src } of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(listed.includes(src), src);
});

test('publishing copies everything, and stamps the build', () => {
  const workflow = read('.github/workflows/pages.yml');
  const copied = workflow.match(/cp -r (.*?) _site/)[1].split(' ');
  assert.deepEqual([...listed, 'sw.js', 'art/cover.png'].map((f) => f.split('/')[0]).filter((f) => f !== '.' && !copied.includes(f)), []);
  assert.ok(workflow.includes('npm run stamp'));
  assert.match(sw, /const BUILD = 'dev';/);
  assert.match(fingerprint(), /^[0-9a-f]{12}$/);
});

test('the picture shown when the link is shared exists', () => {
  assert.ok(exists(read('index.html').match(/og:image" content="https:\/\/[^/]+\/[^/]+\/([^"]+)"/)[1]));
});
