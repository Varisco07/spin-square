export const config = {
  levels: [
    [11, 6],
    [5, 5],
    [1, 4],
  ],
  lives: 3,
  dailyLength: 5,
  triple: 100,
  min: 5,
  group: 200,
  extra: 50,
  cap: 4,
  order: [1, 0, 2],
};
export const types = (n) => config.levels.find(([k]) => n >= k)[1];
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
  let base =
    matches.length * config.triple +
    (group.length
      ? config.group + (group.length - config.min) * config.extra
      : 0);
  let count = matches.length + Number(!!group.length),
    mult = Math.min(config.cap, count);
  return {
    matches,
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
  g.reels = Array.from({ length: 9 }, () => draw(g, types(g.n)));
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
  let r = evaluate(g.rows.flat());
  if (g.rounds) g.rounds[g.n - 1] = r.points;
  g.score += r.points;
  if (r.points) g.wins++;
  else g.lives--;
  if (r.perfect) g.lives++;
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
