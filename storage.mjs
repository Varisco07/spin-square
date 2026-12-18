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
      reduce: matchMedia("(prefers-reduced-motion:reduce)").matches,
    },
    tutorial: true,
    g: null,
  };
}
export function load() {
  try {
    return JSON.parse(localStorage.getItem(key)) || fresh();
  } catch {
    return fresh();
  }
}
let warned = false;
export function save(db) {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    if (!warned) {
      warned = true;
      alert("Salvataggio non disponibile / Saving unavailable");
    }
  }
}
