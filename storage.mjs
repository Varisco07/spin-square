import { progress } from "./progress.mjs";
import { dailyState } from "./daily.mjs";
import { stats } from "./engine.mjs";
const key = "spin-square-v1";
export function fresh() {
  return {
    s: stats(),
    p: {
      lang: 0,
      music: false,
      sound: true,
      vibe: true,
      left: false,
      reduce: matchMedia("(prefers-reduced-motion:reduce)").matches,
    },
    tutorial: true,
    daily: dailyState(),
    arcade: { g: null, s: stats() },
    progress: progress(),
    g: null,
  };
}
let snapshot = null;
export function load() {
  try {
    snapshot = localStorage.getItem(key);
    const data = JSON.parse(snapshot);
    if (!data || !data.s || !data.p) return fresh();
    const defaults = fresh();
    return {
      ...defaults,
      ...data,
      s: { ...defaults.s, ...data.s },
      p: { ...defaults.p, ...data.p },
    };
  } catch {
    return fresh();
  }
}
let warned = false;
export function save(db) {
  try {
    if (outdated()) {
      reloadLatest();
      return;
    }
    const value = JSON.stringify(db);
    localStorage.setItem(key, value);
    snapshot = value;
  } catch {
    if (!warned) {
      warned = true;
      alert("Salvataggio non disponibile / Saving unavailable");
    }
  }
}

// A background tab must not roll back a newer game on its next input.
function outdated() {
  try {
    return localStorage.getItem(key) !== snapshot;
  } catch {
    return false;
  }
}
for (const type of ["click", "pointerdown", "keydown"]) {
  window.addEventListener(
    type,
    (event) => {
      if (!outdated()) return;
      event.stopImmediatePropagation();
      event.preventDefault();
      reloadLatest();
    },
    true,
  );
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && outdated()) reloadLatest();
});

let refreshing = false;
function reloadLatest() {
  if (refreshing) return;
  refreshing = true;
  location.reload();
}
