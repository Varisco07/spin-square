import { start, stats, config } from "./engine.mjs";

export const today = () => new Date().toISOString().slice(0, 10);
export function daySeed(date) {
  // Bijective 32-bit mix of the UTC day. Independent of device locale and play history.
  let day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  day = Math.imul(day ^ (day >>> 16), 0x7feb352d);
  day = Math.imul(day ^ (day >>> 15), 0x846ca68b);
  return (day ^ (day >>> 16)) >>> 0;
}
export function dailyState() {
  return { s: stats(), g: null, history: [] };
}
export function openDaily(daily, date) {
  if (daily.g?.date === date) return daily.g;
  if (daily.g?.date > date) return null;
  const run = start(daySeed(date), daily.s);
  run.date = date;
  run.rounds = [];
  run.limit = config.dailyLength;
  daily.g = run;
  return run;
}
export function finishDaily(daily) {
  const run = daily.g;
  if (
    run?.phase !== "over" ||
    daily.history.some((entry) => entry.date === run.date)
  )
    return;
  daily.history.unshift({ date: run.date, score: run.score, n: run.n });
  daily.history.length = Math.min(7, daily.history.length);
}
