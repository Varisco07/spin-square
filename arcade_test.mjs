import assert from "node:assert/strict";
import {arcadeRun,scoreFor,usePower,settle,spin,stop,start,stats,next,wild,mark} from "./engine.mjs";
import {progress,equip,earn} from "./progress.mjs";
const s=stats(),g=arcadeRun(12,s),p=progress(),classic=start(12,stats())
assert(!usePower(g,'life'))
spin(g);spin(classic);stop(g);stop(classic)
assert.deepEqual(g.reels,classic.reels)
assert(!usePower(classic,"wild",0))
assert(usePower(g,"life"));assert.equal(g.lives,4)
assert(usePower(g,"reroll"));assert(spin(g));stop(g)
g.reels=[0,1,2,0,1,2,0,1,2]
assert(usePower(g,"swap",0,1));assert.deepEqual(g.reels.slice(0,3),[1,0,2])
assert(usePower(g,"wild",0));assert(!usePower(g,"double",0))
assert(usePower(g,"double",1));assert.equal(g.reels[1],mark)
for(const power of Object.keys(g.charges))assert(!usePower(g,power,1,2))
assert.equal(scoreFor(g,[wild,mark,0,1,2,3,2,3,1]).points,200)
assert.equal(scoreFor(g,[wild,1,1,1,1,1,1,1,1]).points,14400)
assert.equal(scoreFor(g,[wild,mark+6,6,1,2,3,2,3,1]).points,1000)
for(const combo of [1,2,3,5,10,10]){
 g.phase="full";g.rows=[[0,0,0],[1,2,3],[2,3,1]]
 settle(g,s);earn(p,g);earn(p,g)
 assert.equal(g.result.points,100*combo)
 next(g)
}
assert.equal(p.balance,600);assert(!equip(p,1))
g.phase="full";g.rows=[[0,1,2],[1,2,3],[3,0,1]];settle(g,s)
assert.equal(g.streak,0);assert.equal(g.lives,3)
p.balance=3000;assert(equip(p,1));assert(equip(p,0));assert(equip(p,1));assert.equal(p.balance,500)
console.log("Arcade, combo, progress OK")

// Candy uses scored lines, including a wild and a doubled symbol.
for (const [rows, unlock] of [
  [[[0,0,0],[1,1,1],[2,2,2]], true],
  [[[6,6,6],[6,6,6],[6,6,6]], true],
  [[[wild,0,0],[1,mark+1,1],[2,2,2]], true],
  [[[0,1,2],[0,1,2],[0,1,2]], false],
  [[[0,0,0],[1,1,1],[2,3,2]], false],
]) {
  const state = progress(), score = stats(), run = arcadeRun(10, score);
  state.balance = 999999;
  assert(!equip(state, 4));
  Object.assign(run, {rows, phase:"full"});
  settle(run, score);
  earn(state, run);
  assert.equal(state.theme, unlock ? 4 : 0);
  assert.equal(state.owned.includes(4), unlock);
  assert.deepEqual(earn(state, run), []);
  if (unlock) {
    assert(equip(state, 0));
    assert(equip(state, 4));
  }
}
assert.equal(g.bestCombo, 10);
console.log("Candy unlocks and peak combo OK")

const missionRun = arcadeRun(42,stats());
missionRun.missions = true;
const scattered = [2,0,1,1,3,2,0,2,3];
assert.equal(scoreFor(missionRun,scattered).points,400);
assert.equal(scoreFor({...missionRun,missions:false},scattered).points,0);
assert.equal(scoreFor({...missionRun,n:2},scattered).points,0);
missionRun.phase="full";
missionRun.rows=[scattered.slice(0,3),scattered.slice(3,6),scattered.slice(6)];
settle(missionRun,stats());
assert.equal(missionRun.lives,3);
assert.equal(missionRun.score,400);
const path = progress();
assert(!equip(path,5));
assert(!equip(path,6));
for(const [i,expected] of [4,4,5,6,6].entries()) {
  const run = arcadeRun(i,stats());
  run.phase = "full";
  run.rows = i===1 ? [[1,1,1],[2,2,2],[0,2,1]] :
    i===2 ? [[0,0,0],[0,0,0],[0,0,0]] : [[1,1,1],[2,2,2],[0,0,0]];
  settle(run,stats());
  earn(path,run);
  earn(path,run);
  assert.equal(path.theme,expected);
}
assert.deepEqual(path.owned,[0,4,5,6]);
console.log("Arcade missions and both new themes OK")

// Flat bonuses are awarded after multipliers, including a mission without a line.
{
  const log = stats(), run = arcadeRun(42, log);
  run.missions = true;
  assert.equal(scoreFor(run, [mark+2,2,2,0,1,3,1,3,0]).points, 640);
  run.phase = "full";
  run.rows = [[2,0,2],[1,2,3],[0,3,1]];
  settle(run, log);
  assert.equal(run.result.base, 0);
  assert.equal(run.score, 400);
  assert.equal(run.lives, 3);
  assert.equal(run.streak, 1);
  next(run);
  assert.equal(scoreFor(run, [0,0,0,1,2,3,2,3,1]).points, 200);
  run.phase = "full";
  run.rows = [[2,0,2],[1,2,3],[0,3,1]];
  settle(run, log);
  assert.equal(run.lives, 2);
  assert.equal(run.streak, 0);
  const sevens = [6,6,6,1,2,3,2,3,1];
  assert.equal(scoreFor({mode:"blitz",sprint:true}, sevens).points, 1777);
  assert.equal(scoreFor({date:"2026-12-21"}, sevens).points, 500);
  assert.equal(scoreFor(run, [wild,6,6,...sevens.slice(3)]).points, 500);
}
