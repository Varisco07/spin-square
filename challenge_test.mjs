import assert from "node:assert/strict";
import { start, spin, stop, pick, settle, next, stats, scoreFor, wild } from "./engine.mjs";
import { parseInvite, invite } from "./challenge.mjs";

for (const seed of [0, 123, 4294967295]) {
  const code = invite(seed, 0);
  assert.deepEqual(parseInvite(code), {seed,target:0});
  assert.deepEqual(parseInvite("https://example.com/#"+code), parseInvite(code));
  assert.equal(parseInvite(invite(seed)).target,null);
}
for (const bad of ["","SS1-ZZZZZZZ","SS1-1--1","not a code"]) assert.equal(parseInvite(bad),null);
const game = mode => ({...start(100,stats()),mode,limit:5});
const a=game("friends"), b=game("friends");
for (let n=0;n<5;n++) {
  for(let i=0;i<3;i++) {
    for(const g of [a,b]) {spin(g);stop(g);pick(g,g===a?0:1)}
    assert.deepEqual(a.reels,b.reels);
  }
  for(const g of [a,b]) {settle(g,stats());next(g)}
}
assert.equal(a.phase,"over");
assert.equal(b.phase,"over");
const seven=[6,6,6,0,1,2,2,3,1];
assert.equal(scoreFor(a,seven).points,1277);
assert.equal(scoreFor({},seven).points,500);
assert.equal(scoreFor(a,[wild,...seven.slice(1)]).jackpot,undefined);
assert.equal(scoreFor({...game("blitz"),sprint:true},seven).points,1777);
assert.equal(scoreFor(a,Array(9).fill(6)).points,24777);
console.log("Challenge codes, 15 identical spins, 777 and sprint OK");
