export const config = {
  levels: [
    [11, 7],
    [5, 6],
    [1, 5],
  ],
  lives: 3,
  dailyLength: 5,
  // Stable symbol IDs preserve saved boards. Each row is [points per line, draw weight].
  symbols: [
    [100, 26],
    [300, 12],
    [120, 21], // Star
    [150, 17], // Clover
    [110, 24],
    [200, 14],
    [500, 7],
  ],
  unlockOrder: [0, 1, 3, 2, 6, 4, 5],
  min: 5,
  groupFactor: 2,
  extraFactor: 0.5,
  cap: 4,
  combo: [1, 2, 3, 5, 10],
  order: [1, 0, 2],
};
export const types = (n) => config.levels.find(([k]) => n >= k)[1];
export const tripleValue = (id) => config.symbols[id][0];
export const pool = (n) => config.unlockOrder.slice(0, types(n));
export function distribution(n) {
  const ids = pool(n);
  const total = ids.reduce((sum, id) => sum + config.symbols[id][1], 0);
  return ids.map((id) => ({
    id,
    points: tripleValue(id),
    weight: config.symbols[id][1],
    chance: config.symbols[id][1] / total,
  }));
}
export function drawSymbol(g) {
  const options = distribution(g.n);
  let ticket = draw(
    g,
    options.reduce((sum, s) => sum + s.weight, 0),
  );
  for (const { id, weight } of options) if ((ticket -= weight) < 0) return id;
}
export const lines = [
  "012",
  "345",
  "678",
  "036",
  "147",
  "258",
  "048",
  "246",
].map((s) => [...s].map(Number));
export function evaluate(b) {
  let matches = lines.filter((l) => l.every((i) => b[i] === b[l[0]]));
  let group = [];
  for (let s of new Set(b)) {
    let ids = b.flatMap((v, i) => (v === s ? [i] : []));
    if (ids.length >= config.min) group = ids;
  }
  const linePoints = matches.map((ids) => tripleValue(b[ids[0]]));
  const groupPoints = group.length
    ? tripleValue(b[group[0]]) *
      (config.groupFactor + (group.length - config.min) * config.extraFactor)
    : 0;
  const base = linePoints.reduce((sum, value) => sum + value, groupPoints);
  let count = matches.length + Number(!!group.length),
    mult = Math.min(config.cap, count);
  return {
    matches,
    linePoints,
    groupPoints,
    group,
    count,
    mult,
    base,
    points: base * mult,
    perfect: group.length === 9,
  };
}
// Mulberry32 with rejection sampling
export function draw(g, n) {
  let x;
  do {
    let z = (g.state = (g.state + 0x6d2b79f5) >>> 0);
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    x = (z ^ (z >>> 14)) >>> 0;
  } while (x >= 4294967296 - (4294967296 % n));
  return x % n;
}
export const stats = () => ({
  record: 0,
  games: 0,
  total: 0,
  max: 0,
  long: 0,
  triples: 0,
  groups: 0,
  perfect: 0,
});
export function start(seed, s) {
  s.games++;
  return {
    seed,
    state: seed,
    n: 1,
    lives: config.lives,
    score: 0,
    rows: [],
    phase: "ready",
    wins: 0,
    max: 0,
    best: 0,
    initial: s.record,
  };
}
export function spin(g) {
  if (g.phase !== "ready") return false;
  g.reels = Array.from({ length: 9 }, () => drawSymbol(g));
  g.phase = "rolling";
  return true;
}
export function stop(g) {
  if (g.phase === "rolling") g.phase = "choose";
}
export function pick(g, i) {
  if (g.phase !== "choose" || ![0, 1, 2].includes(i)) return false;
  g.rows[config.order[g.rows.filter(Boolean).length]] = g.reels.slice(
    i * 3,
    i * 3 + 3,
  );
  g.phase = g.rows.filter(Boolean).length === 3 ? "full" : "ready";
  return true;
}
export function settle(g, s) {
  if (g.phase !== "full") return;
  let r = scoreFor(g, g.rows.flat());
  g.bestCombo = Math.max(g.bestCombo ?? (g.arcade && g.longest ? config.combo[Math.min(g.longest - 1, config.combo.length - 1)] : 0), r.points ? r.combo : 0);
  g.streak = r.points ? (g.streak || 0) + 1 : 0;
  g.longest = Math.max(g.longest || 0, g.streak);
  g.lines = (g.lines || 0) + r.matches.length;
  g.groups = (g.groups || 0) + Number(!!r.group.length);
  if (g.rounds) g.rounds[g.n - 1] = r.points;
  g.score += r.points;
  if (r.points) g.wins++;
  else if (!g.mode) g.lives--;
  if (r.perfect && !g.mode) g.lives++;
  r.record = g.score > s.record;
  s.record = Math.max(s.record, g.score);
  g.best = Math.max(g.best, r.count);
  g.max = Math.max(g.max, r.points);
  s.max = Math.max(s.max, g.max);
  s.total++;
  s.long = Math.max(s.long, g.n);
  s.triples += r.matches.length;
  s.groups += Number(!!r.group.length);
  s.perfect += Number(r.perfect);
  g.result = r;
  g.phase = "result";
}
export function next(g) {
  if (g.phase !== "result") return;
  if (!g.lives || (g.limit && g.n >= g.limit)) {
    g.phase = "over";
    return;
  }
  g.n++;
  g.rows = [];
  g.reels = null;
  g.result = null;
  g.phase = "ready";
}

// Arcade-only reel edits. Marked symbols retain their original identity.
export const wild = 18,
  mark = 20;
export function arcadeRun(seed, s) {
  return {
    ...start(seed, s),
    arcade: true,
    charges: { wild: 1, reroll: 1, swap: 1, life: 1, double: 1 },
  };
}
export function usePower(g, p, a, b) {
  if (!g.arcade || g.phase !== "choose" || g.charges[p] !== 1) return false;
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < 9;
  if (p === "reroll") g.phase = "ready";
  else if (p === "life") g.lives++;
  else if (!valid(a)) return false;
  else if (p === "swap") {
    if (!valid(b) || g.reels[a] === g.reels[b]) return false;
    [g.reels[a], g.reels[b]] = [g.reels[b], g.reels[a]];
  } else if (p === "wild") {
    if (g.reels[a] >= mark) return false;
    g.reels[a] = wild;
  } else if (p === "double") {
    if (g.reels[a] === wild) return false;
    g.reels[a] += mark;
  } else return false;
  g.charges[p] = 0;
  return true;
}
export function targetFor(g) {
  if (!g.arcade || !g.missions) return null;
  const order = [2,1,3,6,0,4,5];
  return order[(g.n - 1) % types(g.n)];
}
export function scoreFor(g, cells) {
  const normalized = cells.map((v) => (v >= mark ? v - mark : v));
  let r;
  if (normalized.includes(wild)) {
    for (const symbol of pool(g.n)) {
      const candidate = evaluate(
        normalized.map((v) => (v === wild ? symbol : v)),
      );
      if (!r || candidate.points > r.points)
        r = { ...candidate, substitute: symbol };
    }
  } else r = evaluate(normalized);
  const target = targetFor(g);
  if (target !== null) {
    const ids = normalized.flatMap((id,i) => id === target ? [i] : []);
    if (ids.length >= 3) r.collected = ids;
  }
  r.normal = r.points;
  r.combo =
    g.arcade && r.points
      ? config.combo[Math.min(g.streak || 0, config.combo.length - 1)]
      : 1;
  r.double = cells.some((v) => v >= mark) ? 2 : 1;
  r.points *= r.combo * r.double;
  if (r.collected) r.points += 400;
  if (g.mode === "blitz" && g.sprint) {
    r.points *= 2;
    r.sprint = true;
  }
  if ((g.arcade || g.mode) && r.matches.some(line =>
    line.every(i => normalized[i] === 6))) {
    r.jackpot = true;
    r.points += 777;
  }
  return r;
}
