// The build embeds a release-specific manifest in sw.js. Safari can detect a
// changed worker by checking the main script alone.
const scope = self.registration.scope;
const prefix = "spin-square:" + scope + ":";
const version = prefix + self.release;
const absolute = (name) => new URL(name, scope).href;
const entry = absolute(self.resources[0]);
const pages = [scope, absolute("index.html"), absolute("play.html")];
const urls = self.resources.map(absolute);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      // A partial deployment or network failure must leave the old game usable.
      await cache.addAll(
        urls.map(
          (url, i) =>
            new Request(url, {
              cache: "reload",
              integrity: self.integrity[i] || "",
            }),
        ),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      }
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "spin-release")
    event.source?.postMessage({ type: "spin-release", release: self.release });
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  let key = url.href;
  if (event.request.mode === "navigate") {
    url.search = "";
    key = pages.includes(url.href) ? entry : url.href;
  }
  if (!urls.includes(key)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(key)) || fetch(event.request)),
  );
});
