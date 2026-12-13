import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const source = new URL('../', import.meta.url);
const output = new URL('dist/', source);
const assets = [
  'index.html', 'styles.css', 'app.js', 'training.js', 'cards.js', 'cards-linux.js', 'cards-networks.js',
  'cards-docker.js', 'cards-git.js', 'cards-databases.js',
  'manifest.webmanifest', 'icons/cards-192.png', 'icons/cards-512.png',
  'icons/cards-180.png', 'icons/topics.png',
  'fonts/onest-cyrillic-wght-normal.woff2', 'fonts/onest-latin-wght-normal.woff2',
];
const hash = createHash('sha256');
const worker = await readFile(new URL('sw.js', source), 'utf8');
hash.update(worker);
await mkdir(new URL('icons/', output), { recursive: true });
await mkdir(new URL('fonts/', output), { recursive: true });
await writeFile(new URL('fonts/LICENSE', output), await readFile(new URL('fonts/LICENSE', source)));

for (const path of assets) {
  const data = await readFile(new URL(path, source));
  hash.update(path).update(data);
  await writeFile(new URL(path, output), data);
}

const version = hash.digest('hex').slice(0, 16);
const compiledWorker = worker
  .replace('__BUILD_VERSION__', version)
  .replace("'__BUILD_ASSETS__'", JSON.stringify(assets));
await writeFile(new URL('sw.js', output), compiledWorker);
console.log(`LearnCards → dist/ (${version})`);
