import {randomInt,randomBytes} from 'node:crypto';
import {config, distribution,scoreFor} from './engine.mjs';
export const secret=()=>randomBytes(24).toString('hex');
export function check(ok,msg='Azione non valida'){
 if(!ok) throw Object.assign(new Error(msg),{status:400});
}
const blank=()=>Array(9).fill(null);
function reset(p){
 Object.assign(p,{ready:false,used:0,points:0,combo:0,best:null,board:blank(),again:false});
}
function player(q,now){
 check(typeof q.name==='string' && /^[\p{L}\p{M}\d _.-]{1,14}$/u.test(q.name.trim()),'Usa da 1 a 14 lettere o numeri per il nome');
 check([0,1,2,3,6].includes(q.avatar));
 const p={name:q.name.trim(),avatar:q.avatar,token:q.token,seen:now,online:true};
 reset(p);return p;
}
function start(r,now){
 r.round++;r.start=now+3500;
 r.players.forEach(reset);
 r.draws=Array.from({length:r.limit},(_,i)=>{
  const choices=distribution(1+Math.floor(i/3));
  return blank().map(()=>{
   let t=randomInt(choices.reduce((s,c)=>s+c.weight,0));
   return choices.find(c=>(t-=c.weight)<0).id;
  });
 });
}
export function place(p,r,row){
 check(Number.isInteger(row)&&row>=0&&row<=2&&p.used<r.limit);
 if(p.used%3===0)p.board=blank();
 p.board.splice(3*config.order[p.used%3],3,...r.draws[p.used].slice(row*3,row*3+3));
 p.used++;
 if(p.used%3===0||p.used===r.limit){
  // Empty slots must never match each other, even for group bonuses.
  const s=scoreFor({mode:'friends'},p.board.map((v,i)=>v??-1-i));
  p.points+=s.points;p.combo=Math.max(p.combo,s.mult);
  if(!p.best||p.best.points<s.points)p.best={board:p.board.slice(),points:s.points};
 }
}
const finished=r=>r.players.every(p=>p.used===r.limit);
export function update(r,q,now=Date.now()){
 const {action,token}=q;
 if(action==='create'){
  check(!r||r.expires<=now,'Occupata');
  check([5,10,20].includes(q.limit));
  r={players:[player(q,now)],limit:q.limit,round:0,start:0,rev:0};
 }else{
  check(r&&r.expires>now,'Lobby inesistente o scaduta');
  if(action==='join'){
   check(r.players.length===1&&!r.start,'Lobby piena');
   r.players.push(player(q,now));
  }
  const p=r.players.find(p=>p.token===token);
  check(p&&!p.left,'Sessione scaduta');
  if(action==='leave'){
   if(!r.start&&p===r.players[1]){r.players.pop();r.players[0].ready=false}
   else {p.left=true;p.online=false;r.closed=true}
  }else{
   const before=JSON.stringify(r.players.map(x=>x.online));
   p.seen=now;
   for(const x of r.players){
    x.online=!x.left&&now-x.seen<15000;
    if(!x.online){x.ready=false;x.again=false}
    if(now-x.seen>120000)r.closed=true;
   }
   if(action==='sync'&&before===JSON.stringify(r.players.map(x=>x.online))&&!r.closed){
    r.expires=now+180000;return r;
   }
   if(action!=='sync'){
    check(!r.closed,'Lobby chiusa');
    if(action==='ready'){
     check(!r.start);p.ready=!!q.ready;
     if(r.players.length===2&&r.players.every(x=>x.ready&&x.online))start(r,now);
    }else if(action==='pick'){
     check(r.start&&now>=r.start&&q.round===r.round&&q.used===p.used,'Mossa scaduta');
     place(p,r,q.row);
    }else if(action==='again'){
     check(finished(r)&&q.round===r.round);
     p.again=true;
     if(r.players.every(x=>x.again&&x.online))start(r,now);
    }else check(action==='join');
   }
  }
 }
 if(!r.closed)r.expires=now+180000;
 r.rev++;return r;
}
export function view(r,token,now=Date.now()){
 const me=r.players.findIndex(x=>x.token===token);
 check(me>=0&&!r.players[me].left,'Sessione scaduta');
 const {round,start,limit,rev,closed}=r;
 const players=r.players.map(({token,seen,...rest})=>rest);
 return {round,start,limit,rev,closed,players,me,now,done:finished(r),
 reels:start&&now>=start?r.draws[players[me].used]:null};
}
