// Lets the web app open offline, and adds the two headers the browser database
// needs, for hosts that can't set them.
// The next two lines are filled in by scripts/finish-web.mjs.
const CACHE = 'uplink-dev';
const FILES = /*FILES*/ [];
// Saved in small groups; a file that fails is fetched again when it's needed.
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      for (let i = 0; i < FILES.length; i += 8) await Promise.all(FILES.slice(i, i + 8).map((f) => cache.add(f).catch(() => {})));
    }),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())),
);
const isolate = (r) => {
  if (r.status === 0 || r.type === 'opaque') return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'credentialless');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
};
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Browsers ask for sound in pieces, so cut them out of the saved copy.
  const range = /^bytes=(\d+)-(\d*)$/.exec(e.request.headers.get('range') ?? '');
  if (e.request.headers.has('range')) {
    e.respondWith(
      (async () => {
        const whole = range && (await (await caches.open(CACHE)).match(url.pathname));
        if (!whole) return fetch(e.request);
        const body = await whole.arrayBuffer();
        const from = Number(range[1]);
        const to = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1);
        if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.byteLength}` } });
        return new Response(body.slice(from, to + 1), {
          status: 206,
          headers: {
            'Content-Type': whole.headers.get('Content-Type') ?? 'audio/mp4',
            'Content-Range': `bytes ${from}-${to}/${body.byteLength}`,
            'Content-Length': String(to - from + 1),
            'Accept-Ranges': 'bytes',
            'Cross-Origin-Embedder-Policy': 'credentialless',
          },
        });
      })(),
    );
    return;
  }
  const page = e.request.mode === 'navigate';
  const key = page ? '/' : e.request;
  // Files under these folders have their contents in their name, so a saved copy never goes stale.
  const fixed = url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/');
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(key);
      if (fixed && saved) return isolate(saved);
      try {
        const fresh = await fetch(e.request);
        if (fresh.ok) await cache.put(key, fresh.clone());
        return isolate(fresh);
      } catch (err) {
        if (saved) return isolate(saved);
        throw err;
      }
    })(),
  );
});
