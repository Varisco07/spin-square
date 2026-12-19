if ("serviceWorker" in navigator && window.isSecureContext) {
  const workers = navigator.serviceWorker;
  const page = document.documentElement.dataset;
  const checkRelease = () => workers.controller?.postMessage("spin-release");
  workers.addEventListener("message", (event) => {
    if (
      event.source !== workers.controller ||
      event.data?.type !== "spin-release"
    )
      return;
    if (event.data.release !== page.release) page.update = "ready";
    else delete page.update;
    page.offline = "ready";
    window.dispatchEvent(new Event("offline-ready"));
  });
  workers.addEventListener("controllerchange", checkRelease);
  workers
    .register("./sw.js", { updateViaCache: "none" })
    .then((registration) => {
      let checking = false;
      const check = async () => {
        if (
          document.hidden ||
          checking ||
          registration.installing ||
          !navigator.onLine
        )
          return;
        checking = true;
        try {
          await registration.update();
        } catch {
          // Keep the installed version available when the connection drops.
        } finally {
          checking = false;
        }
      };
      window.addEventListener("online", check);
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) {
          checkRelease();
          check();
        }
      });
      document.addEventListener("visibilitychange", check);
      setInterval(check, 5 * 60 * 1000);
      if (registration.active) check();
      return workers.ready;
    })
    .then(checkRelease)
    .catch(() => {
      /* Online play remains available with storage disabled. */
    });
}
