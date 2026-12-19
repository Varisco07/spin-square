import assert from "node:assert/strict";
import {arcadeRun,scoreFor,usePower,settle,spin,stop,start,stats,next,wild,mark} from "./engine.mjs";
import {progress,equip,earn,restoreTheme} from "./progress.mjs";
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
  assert(unlock ? [4,5,6].includes(state.theme) : state.theme === 0);
  const unlocked = state.theme;
  assert.equal(state.owned.includes(unlock ? unlocked : 4), unlock);
  assert.deepEqual(earn(state, run), []);
  if (unlock) {
    assert(equip(state, 0));
    assert(equip(state, unlocked));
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
const random = Math.random;
for(const [i,expected] of [4,4,5,6,4].entries()) {
  Math.random = () => [0,.9,.5,.99,.1][i];
  const run = arcadeRun(i,stats());
  run.phase = "full";
  run.rows = i===1 ? [[1,1,1],[2,2,2],[0,2,1]] :
    i===2 ? [[0,0,0],[0,0,0],[0,0,0]] : [[1,1,1],[2,2,2],[0,0,0]];
  settle(run,stats());
  earn(path,run);
  earn(path,run);
  assert.equal(path.theme,expected);
}
Math.random = random;
assert.deepEqual(path.owned,[0,4,5,6]);
restoreTheme(path);
assert.equal(path.theme,0);
assert(equip(path,5));
path.theme = 6;
restoreTheme(path);
assert.equal(path.theme,5);
console.log("Arcade missions and both new themes OK")
