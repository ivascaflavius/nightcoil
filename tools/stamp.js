// stamp.js
// Writes a fingerprint of every file the game uses into sw.js. Browsers only
// notice an update when sw.js itself changes. Run it with `npm run stamp`.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => new URL(`../${path}`, import.meta.url);

export function fingerprint() {
  const sw = readFileSync(at('sw.js'), 'utf8');
  const files = [...sw.match(/FILES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
  const sum = createHash('sha256').update(sw.replace(/const BUILD = '[^']*'/, ''));
  for (const file of files) {
    const bytes = readFileSync(at(file));
    // The same on Windows, where git may give text files other line endings.
    sum.update(file).update(/\.(png|woff2)$/.test(file) ? bytes : bytes.toString('utf8').replaceAll('\r\n', '\n'));
  }
  return sum.digest('hex').slice(0, 12);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const build = fingerprint();
  writeFileSync(at('sw.js'), readFileSync(at('sw.js'), 'utf8').replace(/const BUILD = '[^']*'/, `const BUILD = '${build}'`));
  console.log(`Build ${build}`);
}
