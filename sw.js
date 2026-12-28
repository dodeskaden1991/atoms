// Atmos service worker - минимален и безопасен.
// - Навигациите (HTML страниците) винаги са от мрежата; ако няма връзка -> offline.html.
// - Статичните файлове (css/js/картинки) са "първо мрежа, после кеш", така че обновяванията на сайта се виждат веднага.
// - НЕ пипа: Firebase, gstatic, аудио потока (друг адрес), заявки с Range, не-GET заявки.
const VERSION = "v2";                       // смени го (v2, v3 ...), ако искаш да изчистиш кеша
const CACHE = "atmos-cache-" + VERSION;
const OFFLINE_URL = "offline.html";
const PRECACHE = [OFFLINE_URL, "ico.png", "icons/icon-192.png"];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // всеки файл отделно - един липсващ не бива да чупи инсталирането
    await Promise.allSettled(PRECACHE.map(u => cache.add(new Request(u, { cache: "reload" }))));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("atmos-cache-") && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

function shouldHandle(req) {
  if (req.method !== "GET") return false;
  if (req.headers.has("range")) return false;                    // аудио/видео
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return false;         // Firebase, потокът и др. не се пипат
  if (url.pathname.endsWith("/sw.js")) return false;
  if (url.pathname.includes("/.well-known/")) return false;
  return true;
}

async function handleNavigation(req) {
  try {
    return await fetch(req);
  } catch (_) {
    const cache = await caches.open(CACHE);
    return (await cache.match(OFFLINE_URL)) ||
      new Response("Няма връзка с интернет.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

async function handleAsset(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    const type = res.headers.get("content-type") || "";
    // Кешираме само успешни не-HTML отговори (за да не запишем случайно страница за проверка/грешка)
    if (res.ok && res.type === "basic" && !type.includes("text/html")) {
      cache.put(req, res.clone());
    }
    return res;
  } catch (err) {
    const cached = await cache.match(req);
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (!shouldHandle(req)) return;
  event.respondWith(req.mode === "navigate" ? handleNavigation(req) : handleAsset(req));
});

// ---------------------------------------------------------------- Известия (Web Push)
// Сървърът (atmos-push.py) праща JSON: { title, body, tag, renotify, url }. Текст на съобщения НЯМА.
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = {}; }
  const title = String(data.title || "Atmos").slice(0, 80);
  const options = {
    body: String(data.body || "").slice(0, 200),
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    tag: String(data.tag || "atmos"),
    renotify: !!data.renotify,
    data: { url: String(data.url || "./") }
  };
  // Браузърът изисква всяко push събитие да покаже известие
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "./";
  let target;
  try { target = new URL(raw, self.registration.scope).href; } catch (_) { target = self.registration.scope; }
  // само адреси в нашия сайт
  if (!target.startsWith(self.registration.scope)) target = self.registration.scope;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope) && "focus" in c) {
        await c.focus();
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
