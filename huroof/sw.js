/* لعبة كوكو للحروف الهجائية — كاش أولاً مع تحديث في الخلفية، عمل بلا إنترنت بعد أول فتح */
const CACHE = "koko-huroof-v13";
const ASSETS = [
  "./",
  "./index.html",
  "./audio-core.js",
  "./audio-names.js",
  "./audio-g0.js",
  "./audio-g1.js",
  "./audio-g2.js",
  "./audio-g3.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./og.svg"
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      const refresh = fetch(e.request)
        .then((res) => {
          if (res.ok) { /* لا نحفظ رد فشل في الكاش */
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => hit || caches.match("./index.html"));
      /* كاش أولاً: لا تعلق على شبكة ضعيفة، والتحديث يصل في الخلفية */
      return hit || refresh;
    })
  );
});
