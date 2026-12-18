if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((registration) => {
      const notify = () => {
        if (!registration.waiting || !navigator.serviceWorker.controller)
          return;
        document.documentElement.dataset.update = "ready";
        window.dispatchEvent(new Event("offline-ready"));
      };
      notify();
      const watch = () =>
        registration.installing?.addEventListener("statechange", notify);
      watch();
      registration.addEventListener("updatefound", watch);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && navigator.onLine)
          registration.update().catch(() => {});
      });
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      document.documentElement.dataset.offline = "ready";
      window.dispatchEvent(new Event("offline-ready"));
    })
    .catch(() => {
      /* Online play remains available with storage disabled. */
    });
}
