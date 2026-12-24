// Runs after the web build. Lists every file for the service worker, so the
// whole app is saved for offline use on the first visit, and stamps it with a
// version so a new build replaces the old copy.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
const skip = ['sw.js', '_headers', '_redirects', 'metadata.json', 'index.html'];
const files = readdirSync(root, { recursive: true })
  .map((f) => f.split('\\').join('/'))
  .filter((f) => !skip.includes(f) && !f.endsWith('.map') && statSync(join(root, f)).isFile())
  .sort();
const version = createHash('sha256').update(readFileSync(join(root, 'index.html'))).update(files.join()).digest('hex').slice(0, 12);
const sw = join(root, 'sw.js');
const text = readFileSync(sw, 'utf8').replace("'uplink-dev'", `'uplink-${version}'`).replace('/*FILES*/ []', JSON.stringify(['/', ...files.map((f) => `/${f}`)]));
if (!text.includes(version)) throw new Error('sw.js was not stamped');
writeFileSync(sw, text);
console.log(`Saved ${files.length} files for offline use, version ${version}`);
