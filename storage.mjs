import { progress, themes, migrateWorlds } from "./progress.mjs";
import { dailyState } from "./daily.mjs";
import { stats } from "./engine.mjs";
const key = "spin-square-v1";
const mirror = key + "-recovery";
function persist(value) {
  localStorage.setItem(key, value);
  snapshot = value;
  try {
    localStorage.setItem(mirror, value);
  } catch {
    localStorage.removeItem(mirror);
  }
}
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
    let data;
    try {
      data = JSON.parse(snapshot);
    } catch {
      data = null;
    }
    if (snapshot && (!data?.p || !data?.s)) {
      data = JSON.parse(localStorage.getItem(mirror));
      if (data?.s && data?.p) persist(JSON.stringify(data));
    }
    if (!data || !data.s || !data.p) return fresh();
    const defaults = fresh();
    if (!data.arcade?.s) delete data.arcade;
    if (!data.daily?.s) delete data.daily;
    if (
      !Array.isArray(data.progress?.owned) || !data.progress.owned.includes(data.progress.theme) ||
      !Number.isInteger(data.progress.theme) || !themes[data.progress.theme]
    )
      delete data.progress;
    if (data.progress) migrateWorlds(data.progress);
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
    persist(value);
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

// Validate imported saves before the user confirms a replacement.
export function readBackup(text) {
  const { version, data: d } = JSON.parse(text);
  function check(ok) {
    if (!ok) throw Error("Invalid Spin Square save");
  }
  const nat = (v) => Number.isSafeInteger(v) && v >= 0;
  const day = (v) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);
  function inspect(v, depth = 0) {
    check(depth < 14);
    if (v === null || typeof v === "boolean" || nat(v)) return;
    if (typeof v === "string") {
      check(
        day(v) ||
          ["ready", "rolling", "choose", "full", "result", "over"].includes(v),
      );
      return;
    }
    check(typeof v === "object");
    for (const [k, val] of Object.entries(v)) {
      check(!["__proto__", "prototype", "constructor"].includes(k));
      inspect(val, depth + 1);
    }
  }
  check(version === 1 && d?.p && d.progress && d.daily && d.arcade);
  inspect(d);
  check(
    d.p.constructor === Object &&
      [0, 1].includes(d.p.lang) &&
      typeof d.tutorial === "boolean",
  );
  check(Object.values(d.p).every((v) => [0, 1, true, false].includes(v)));
  const pr = d.progress;
  check(
    nat(pr.balance) &&
      nat(pr.theme) &&
      Array.isArray(pr.owned) &&
      pr.owned.includes(pr.theme) &&
      pr.owned.every((i) => nat(i) && i < themes.length) &&
      pr.values?.constructor === Object,
  );
  check(
    Array.isArray(d.daily.history) &&
      d.daily.history.every((h) => day(h.date) && nat(h.score) && nat(h.n)),
  );
  for (const mode of [d, d.arcade, d.daily]) {
    check(Object.keys(stats()).every((k) => nat(mode.s[k])));
    const run = mode.g;
    if (run === null) continue;
    check(
      ["ready", "rolling", "choose", "full", "result", "over"].includes(
        run.phase,
      ),
    );
    check(
      ["state", "seed", "score", "lives", "n", "best", "max", "wins"].every(
        (k) => nat(run[k]),
      ) && run.n > 0,
    );
    const symbols = (arr, n) =>
      Array.isArray(arr) &&
      arr.length === n &&
      arr.every(
        (i) =>
          nat(i) &&
          (i < 7 || (mode === d.arcade && (i === 18 || (i >= 20 && i <= 26)))),
      );
    check(
      Array.isArray(run.rows) &&
        run.rows.length <= 3 &&
        run.rows.every((row) => row === null || symbols(row, 3)),
    );
    check(run.reels == null ? run.phase === "ready" : symbols(run.reels, 9));
    const placed = run.rows.filter(Boolean).length;
    check(!placed || run.rows[1]);
    check(placed < 2 || run.rows[0]);
    check((placed === 3) === ["full", "result", "over"].includes(run.phase));
    check(
      !!run.arcade === (mode === d.arcade) && !!run.date === (mode === d.daily),
    );
    if (run.arcade)
      check(
        ["wild", "life", "swap", "double", "reroll"].every((k) =>
          [0, 1].includes(run.charges[k]),
        ),
      );
    if (run.date)
      check(
        day(run.date) &&
          run.limit === 5 &&
          Array.isArray(run.rounds) &&
          run.rounds.every(nat),
      );
    const result = (r) =>
      nat(r.points) &&
      Array.isArray(r.matches) &&
      r.matches.every(
        (line) =>
          Array.isArray(line) &&
          line.length === 3 &&
          line.every((i) => nat(i) && i < 9),
      ) &&
      Array.isArray(r.group) &&
      r.group.every((i) => nat(i) && i < 9);
    if (["result", "over"].includes(run.phase)) check(result(run.result));
    for (const sq of [run.lastSquare, run.bestSquare])
      if (sq) check(symbols(sq.cells, 9) && result(sq.result));
  }
  migrateWorlds(d.progress);
  return d;
}
export function restoreBackup(data) {
  if (outdated()) return reloadLatest();
  persist(JSON.stringify(data));
  reloadLatest();
}
