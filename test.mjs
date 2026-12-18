import assert from "node:assert/strict";
import {
  stats,
  start,
  spin,
  stop,
  pick,
  settle,
  next,
  evaluate,
  types,
  draw,
  lines,
} from "./engine.mjs";
for (let l of lines)
  assert.deepEqual(
    evaluate(Array.from({ length: 9 }, (_, i) => (l.includes(i) ? 0 : i + 1)))
      .matches,
    [l],
  );
for (let n = 5; n <= 9; n++) {
  let r = evaluate(Array.from({ length: 9 }, (_, i) => (i < n ? 0 : i)));
  assert.equal(r.base - 100 * r.matches.length, 200 + (n - 5) * 50);
}
for (let [b, m, p] of [
  ["012123301", 0, 0],
  ["000123231", 1, 100],
  ["000111232", 2, 400],
  ["010111213", 3, 1200],
  ["000000000", 4, 4800],
]) {
  let r = evaluate([...b]);
  assert.equal(r.mult, m);
  assert.equal(r.points, p);
}
assert.deepEqual([1, 4, 5, 10, 11, 100].map(types), [4, 4, 5, 5, 6, 6]);
let s = stats(),
  g = start(23, s);
for (let b of ["000000000", "012123301", "012123301", "012123301", "012123301"]) {
  for (let i of [1, 0, 2]) {
    assert(spin(g));
    assert(!spin(g));
    assert(!pick(g, 0));
    let copy = JSON.parse(JSON.stringify(g));
    assert.equal(draw(copy, 6), draw(g, 6));
    assert.deepEqual(copy.reels, g.reels);
    stop(g);
    assert(!spin(g));
    g.reels = [...b];
    assert(pick(g, i));
    assert(!pick(g, i));
  }
  settle(g, s);
  if (b === "000000000") assert.equal(g.lives, 4);
  settle(g, s);
  if (b === "000000000") assert.equal(g.lives, 4);
  next(g);
}
assert.equal(s.record, 4800);
assert.equal(s.total, 5);
assert.equal(g.phase, "over");
assert.equal(g.lives, 0);
for (let n of [4, 5, 6]) {
  let bins = Array(n).fill(0);
  for (let i = 0; i < 600000; i++) bins[draw(g, n)]++;
  assert(bins.every((x) => Math.abs(x - 600000 / n) < 1500));
}
for (let smart of [false, true]) {
  let runs = [],
    freq = [0, 0, 0, 0, 0],
    t = stats();
  for (let i = 0; i < 10000; i++) {
    let a = start(Math.imul(i, 2654435761) >>> 0, t),
      rng = { state: i };
    while (a.lives) {
      for (let j = 0; j < 3; j++) {
        spin(a);
        stop(a);
        let values = [0, 1, 2].map((k) => {
          let q = structuredClone(a);
          pick(q, k);
          if (j === 2) return evaluate(q.rows.flat()).points;
          let cells = Array.from(
            { length: 9 },
            (_, h) => q.rows[Math.floor(h / 3)]?.[h % 3],
          );
          return lines.reduce((v, l) => {
            let seen = l.map((h) => cells[h]).filter((x) => x != null);
            return (
              v + (new Set(seen).size === 1 ? types(a.n) ** seen.length : 0)
            );
          }, 0);
        });
        pick(a, smart ? values.indexOf(Math.max(...values)) : draw(rng, 3));
      }
      settle(a, t);
      freq[a.result.mult]++;
      next(a);
    }
    runs.push(a.score);
  }
  runs.sort((x, y) => x - y);
  console.log({
    smart,
    meanSquares: t.total / runs.length,
    meanScore: runs.reduce((x, y) => x + y) / runs.length,
    p50: runs[5000],
    p90: runs[9000],
    freq,
    perfect: t.perfect,
  });
}
