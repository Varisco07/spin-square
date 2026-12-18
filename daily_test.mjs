import assert from "node:assert/strict";
import { dailyState, openDaily, finishDaily } from "./daily.mjs";
import { spin, stop, pick, settle, next } from "./engine.mjs";
let d = dailyState();
for (let i = 10; i < 20; i++) {
  const date = "2026-09-" + i;
  const g = openDaily(d, date),
    other = openDaily(dailyState(), date);
  assert.equal(g.n, 1);
  for (let n = 1; n <= 5; n++) {
    for (let j = 0; j < 3; j++) {
      for (let a of [g, other]) {
        spin(a);
        stop(a);
      }
      assert.deepEqual(g.reels, other.reels);
      assert.deepEqual(openDaily(structuredClone(d), date), g);
      pick(g, 0);
      pick(other, 2);
    }
    for (let a of [g, other]) {
      a.rows = [
        [0, 0, 0],
        [1, 1, 1],
        [2, 2, 2],
      ];
      settle(a, a === g ? d.s : dailyState().s);
      next(a);
    }
  }
  assert.equal(g.phase, "over");
  assert.equal(g.n, 5);
  assert.equal(g.lives, 3);
  assert.equal(
    g.rounds.reduce((sum, v) => sum + v, 0),
    g.score,
  );
  finishDaily(d);
  finishDaily(d);
  assert.equal(openDaily(d, date).phase, "over");
  assert.equal(d.s.games, i - 9);
  assert.equal(d.history.length, Math.min(7, i - 9));
}
assert.equal(openDaily(d, "2026-09-10"), null);
let losses = openDaily(d, "2026-09-20");
for (let j = 0; j < 3; j++) {
  losses.rows = [
    [0, 1, 2],
    [1, 2, 3],
    [3, 0, 1],
  ];
  losses.phase = "full";
  settle(losses, d.s);
  next(losses);
}
assert.equal(losses.phase, "over");
assert.equal(losses.n, 3);
console.log("Daily seeds, saves, limits and history OK");
