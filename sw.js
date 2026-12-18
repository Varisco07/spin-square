importScripts("./cache-list.js");
const prefix = "spin-square:" + self.registration.scope + ":";
const version = prefix + self.release;
const entry = new URL("index.html", self.registration.scope).href;
const urls = self.resources.map(
  (name) => new URL(name, self.registration.scope).href,
);

// Activate a new release only after every file is cached and older tabs close.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(urls.map((url) => new Request(url, { cache: "reload" }))),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.search && event.request.mode !== "navigate") return;
  url.search = "";
  const key = url.href === self.registration.scope ? entry : url.href;
  if (!urls.includes(key)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(key)) || fetch(event.request)),
  );
});
