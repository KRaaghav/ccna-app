// Lets the web app open offline, and adds the two headers the browser database
// needs, for hosts that can't set them.
// The next two lines are filled in by scripts/finish-web.mjs.
const CACHE = 'uplink-1fbd0609cba7';
const FILES = ["/ccna-app/","/ccna-app/_expo/static/js/web/+not-found-a61b369dd87fc646680a8638a6723bfc.js","/ccna-app/_expo/static/js/web/[id]-1f036ccef693e7707b8f71baa5344971.js","/ccna-app/_expo/static/js/web/[id]-897e97419a22114b638fb4cd8dcf59eb.js","/ccna-app/_expo/static/js/web/[id]-9e808deefa2417f9b1a2e52b2ff8d860.js","/ccna-app/_expo/static/js/web/[id]-ab2c9a57873b93eccaecc70c2415e35b.js","/ccna-app/_expo/static/js/web/[id]-d282b8d1cf13a130a60d044e6df7177f.js","/ccna-app/_expo/static/js/web/[tool]-8cab4d19cd93aba8b6bd101cd94374e7.js","/ccna-app/_expo/static/js/web/__common-c5dfc5b0065b0f23b25c4dc6da9f1ef0.js","/ccna-app/_expo/static/js/web/__expo-metro-runtime-6e3724ee93cf01d4fc4eda69f1d718fc.js","/ccna-app/_expo/static/js/web/_layout-179dded14dbb451ae93fbd538d30385f.js","/ccna-app/_expo/static/js/web/_layout-ca582c4af2952ae8025e19ec2512f60a.js","/ccna-app/_expo/static/js/web/about-37c49e4b4b53ba708d6168362749a163.js","/ccna-app/_expo/static/js/web/account-00e3fbaf5f79a2a3c26d8af860029985.js","/ccna-app/_expo/static/js/web/ai-practice-108bd1adf596afb5602e0f7bfb88b644.js","/ccna-app/_expo/static/js/web/badges-17f7e896453fa5c4de8fd110d185030a.js","/ccna-app/_expo/static/js/web/cards-41248cc2d6e59c7a44aefc44e1d85f19.js","/ccna-app/_expo/static/js/web/entry-24898cc5942388c5c1db6a1e1336b6b8.js","/ccna-app/_expo/static/js/web/flashcards-06195a51b65e2b9a470e18d21c5e23c4.js","/ccna-app/_expo/static/js/web/index-06f45bccce7fd19f00b5845d6d34cd81.js","/ccna-app/_expo/static/js/web/index-a718b486e5fb475534da515bb64abb88.js","/ccna-app/_expo/static/js/web/index-f3bb1abdfe905a277be4ab8af3a1e259.js","/ccna-app/_expo/static/js/web/lab-e6b5991b4e99841df85f43ea6a0c6973.js","/ccna-app/_expo/static/js/web/lanterns-f42c5f57a4d2dc02bdb7b6282d6cc876.js","/ccna-app/_expo/static/js/web/locker-b668730d963d343d447f3c437ce1b16a.js","/ccna-app/_expo/static/js/web/onboarding-412b7683b231ba1a7076ddaae4a1e257.js","/ccna-app/_expo/static/js/web/plan-9b3c939981156cc0ef877bebb265e94d.js","/ccna-app/_expo/static/js/web/pomodoro-4f692b6a77a39880aa6e42da49e93d99.js","/ccna-app/_expo/static/js/web/port-rush-eb698c837a4211e36013b6c75e4b3d1c.js","/ccna-app/_expo/static/js/web/practice-5fd9a98201ebecc49add58d8e01735c0.js","/ccna-app/_expo/static/js/web/privacy-cc8657147a2f85e0a2b312daa2ca69e3.js","/ccna-app/_expo/static/js/web/progress-7d294fb0293959afccd00b90abaf4113.js","/ccna-app/_expo/static/js/web/quiet-0d7eac3a016f5337fd7e2a05eb2d3785.js","/ccna-app/_expo/static/js/web/quiz-7d9762a2ffbd042cc3a38f32da594830.js","/ccna-app/_expo/static/js/web/search-b697c59036174313e3b2f3ee23084805.js","/ccna-app/_expo/static/js/web/settings-0b96c9c46ecb89e4e225f11a4d4f81cf.js","/ccna-app/_expo/static/js/web/simulator-2ecb26ff40869e4ae7f4a44170828ba6.js","/ccna-app/_expo/static/js/web/subnet-743913a80a057fb050b23dfdc40d743e.js","/ccna-app/_expo/static/js/web/tickets-25b52237bce454d53ca955abb350ea2d.js","/ccna-app/_expo/static/js/web/tutor-f41a18d0134bcf2c918d57aa9a69b0ab.js","/ccna-app/_expo/static/js/web/worker-cfe07cb94f41b9cb7fa7176638deccef.js","/ccna-app/_expo/static/js/web/zen-f67d201db6c3efd1c0ade06c2356504d.js","/ccna-app/apple-touch-icon.png","/ccna-app/assets/assets/icon.813910dee993ebfd25a378ba914a0969.png","/ccna-app/assets/assets/sounds/day.512feb821bdb1537d9b8bef2055d4cbc.m4a","/ccna-app/assets/assets/sounds/night.ee73cc602b80552e44e004af65440e87.m4a","/ccna-app/assets/assets/sounds/rain.859eb09d9f6c5993fbe9b07b34f5cb4f.wav","/ccna-app/assets/assets/sounds/train.ff3a94e4210375801b974d7c9f354580.wav","/ccna-app/assets/node_modules/@expo-google-fonts/overpass/400Regular/Overpass_400Regular.f12412089a292979ac7fce3bb517d1c7.ttf","/ccna-app/assets/node_modules/@expo-google-fonts/overpass/600SemiBold/Overpass_600SemiBold.34c3c130283a9a49931266343be59ca2.ttf","/ccna-app/assets/node_modules/@expo-google-fonts/overpass/700Bold/Overpass_700Bold.0743220b62f43500f742be472f5630ca.ttf","/ccna-app/assets/node_modules/@expo-google-fonts/overpass/900Black/Overpass_900Black.509858d59dc11bcdbbb0ffd24835a451.ttf","/ccna-app/assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","/ccna-app/assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","/ccna-app/assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","/ccna-app/assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","/ccna-app/assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/ccna-app/assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","/ccna-app/assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","/ccna-app/assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","/ccna-app/assets/node_modules/expo-sqlite/web/wa-sqlite/wa-sqlite.5e61fe84c4a4f49e0b1a33661b45c791.wasm","/ccna-app/favicon.ico","/ccna-app/icon-192.png","/ccna-app/icon-512.png","/ccna-app/manifest.json"];
// The folder the app lives in, such as /ccna-app/ on GitHub Pages.
const HOME = new URL('./', location.href).pathname;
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
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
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
            'Cross-Origin-Embedder-Policy': 'require-corp',
          },
        });
      })(),
    );
    return;
  }
  const page = e.request.mode === 'navigate';
  const key = page ? HOME : e.request;
  // Files under these folders have their contents in their name, so a saved copy never goes stale.
  const inside = url.pathname.slice(HOME.length);
  const fixed = inside.startsWith('_expo/static/') || inside.startsWith('assets/');
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(key);
      if (fixed && saved) return isolate(saved);
      try {
        // The app has one page, so every address inside it gets that page. Some hosts would answer 404.
        const fresh = await fetch(page ? HOME : e.request);
        if (fresh.ok) await cache.put(key, fresh.clone());
        return isolate(fresh);
      } catch (err) {
        if (saved) return isolate(saved);
        throw err;
      }
    })(),
  );
});
