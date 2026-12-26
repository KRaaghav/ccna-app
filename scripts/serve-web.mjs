// Serves the finished web app on this computer: npm run web:app, then open
// http://localhost:4173. Only this computer can reach it.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist');
// Set BASE_URL to try a build made for a folder. NO_HEADERS=1 acts like GitHub Pages, which can't send them.
const base = process.env.BASE_URL ?? '';
const port = Number(process.env.PORT ?? 4173);
if (!existsSync(join(root, 'index.html'))) {
  console.error('No web build found. Run: npm run web:build');
  process.exit(1);
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };
createServer((req, res) => {
  try {
    const asked = decodeURIComponent(req.url.split('?')[0]);
    const path = normalize(asked.startsWith(base) ? asked.slice(base.length) || '/' : '/missing');
    let file = join(root, path);
    if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
    const body = readFileSync(file);
    const head = {
      'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
      ...(process.env.NO_HEADERS ? {} : { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }),
      'Cache-Control': path.startsWith('/_expo/static/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'Accept-Ranges': 'bytes',
    };
    // Browsers ask for sound files in pieces.
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    if (range) {
      const from = Number(range[1]);
      const to = range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
      res.writeHead(206, { ...head, 'Content-Range': `bytes ${from}-${to}/${body.length}`, 'Content-Length': to - from + 1 });
      res.end(body.subarray(from, to + 1));
      return;
    }
    res.writeHead(200, { ...head, 'Content-Length': body.length });
    res.end(body);
  } catch {
    res.writeHead(500);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log(`Uplink is running at http://localhost:${port}`));
