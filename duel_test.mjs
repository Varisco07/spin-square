import assert from 'node:assert/strict';
import {update,view,place} from './match.mjs';
const a={token:'a',avatar:1,name:'Daniel'},b={token:'b',avatar:3,name:'Nico'};
for(const limit of [5,10,20]){
 const r=update(null,{...a,action:'create',limit},100);
 const act=(who,action,data={},now=100)=>update(r,{...who,action,...data},now);
 assert.throws(()=>act(b,'pick',{used:0,row:0}));
 act(b,'join');
 assert.throws(()=>act({...a,token:'c'},'join'));
 act(a,'ready',{ready:true});assert.equal(r.start,0);
 act(b,'ready',{ready:true});assert.equal(r.start,3600);
 assert.equal(view(r,'a',200).reels,null);
 assert.throws(()=>act(a,'pick',{used:0,round:1,row:0}));
 const old=r.draws;
 for(let used=0;used<limit;used++){
  const v=view(r,'a',4000);
  assert(!('draws' in v||'token' in v.players[1]));
  assert.deepEqual(v.reels,view(r,'b',4000).reels);
  assert.throws(()=>act(a,'pick',{used,round:1,row:3},4000));
  for(const p of [a,b])act(p,'pick',{used,round:1,row:1,points:p===a?99999999:0},4000);
  assert.throws(()=>act(a,'pick',{used,round:1,row:1},4000));
 }
 assert.equal(r.players[0].points,r.players[1].points);
 assert(view(r,'b',5000).done);
 act(a,'again',{round:1},5000);assert.equal(r.round,1);
 act(b,'again',{round:1},5000);assert.equal(r.round,2);
 assert.notDeepEqual(old,r.draws);
 act(a,'sync',{},22000);assert.equal(r.players[1].online,false);
 act(b,'sync',{},23000);assert.equal(r.players[1].online,true);
 assert.throws(()=>act(a,'sync',{},250000));
}
for(const [limit,points] of [[1,100],[2,1350]]){
 const p={used:0,points:0,combo:0},r={limit,draws:[[0,0,0],[0,0,0]]};
 for(let i=0;i<limit;i++)place(p,r,0);
 assert.equal(p.points,points);
}
console.log('1v1 OK · 5/10/20, tie, replay, partial boards, validation, reconnect, expiry')
