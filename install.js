if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      document.documentElement.dataset.offline = "ready";
      window.dispatchEvent(new Event("offline-ready"));
    })
    .catch(() => {
      /* Online play remains available with storage disabled. */
    });
}
