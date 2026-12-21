/* لعبة كوكو للحروف الهجائية — الصفحة من الشبكة أولاً ليصل التحديث فوراً، والصوت من الكاش أولاً، وتعمل بلا إنترنت بعد أول فتح */
/* عند تغيير ملفات الصوت: ارفع AUDIO_V هنا وفي index.html. وعند كل نشر: ارفع رقم CACHE */
const PREFIX = "koko-huroof-";
const CACHE = PREFIX + "v16";
const AUDIO_V = "?v=16";
const PAGE = "./index.html";
const PAGE_TIMEOUT = 4000;
const ASSETS = [
  PAGE,
  "./audio-core.js" + AUDIO_V,
  "./audio-names.js" + AUDIO_V,
  "./audio-g0.js" + AUDIO_V,
  "./audio-g1.js" + AUDIO_V,
  "./audio-g2.js" + AUDIO_V,
  "./audio-g3.js" + AUDIO_V,
  "./manifest.webmanifest",
  "./icon.svg"
];
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  /* نحذف نسخ هذه اللعبة القديمة فقط، لا كاش المشاريع الأخرى على النطاق نفسه */
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
async function save(key, res) {
  try { await (await caches.open(CACHE)).put(key, res); } catch (err) {}
}
/* الشبكة أولاً، وإن تأخرت أو انقطعت فالنسخة المحفوظة */
async function page(e) {
  const cached = await (await caches.open(CACHE)).match(PAGE);
  /* no-cache: نتجاوز كاش المتصفح (١٠ دقائق على GitHub Pages) ونسأل الخادم عن الأحدث */
  const net = fetch(e.request, { cache: "no-cache" }).then((res) => {
    if (res.ok) e.waitUntil(save(PAGE, res.clone()));
    return res;
  });
  e.waitUntil(net.catch(() => {})); /* نكمل حفظ النسخة الجديدة حتى لو سبقتها المهلة */
  if (!cached) return net;
  const late = new Promise((r) => setTimeout(() => r(cached), PAGE_TIMEOUT));
  return Promise.race([net.then((res) => (res.ok ? res : cached)).catch(() => cached), late]);
}
/* الكاش أولاً؛ وعند الفشل يصل الخطأ للصفحة فتعيد المحاولة، بدل إرجاع HTML مكان ملف صوت */
async function asset(e) {
  const hit = await (await caches.open(CACHE)).match(e.request);
  if (hit) return hit;
  const res = await fetch(e.request);
  if (res.ok) e.waitUntil(save(e.request, res.clone()));
  return res;
}
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(e.request.mode === "navigate" ? page(e) : asset(e));
});
