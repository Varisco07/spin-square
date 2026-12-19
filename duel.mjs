export function makeDuel({render,home,img,cell,symbolImage,celebrate}){
 const $=s=>document.querySelector(s), key='spin.duel',base=location.href.split('#')[0];
 let session,state,timer,watch,generation=0,pending=false,offset=0,lastWin=0;
 const btn=(id,label,c='small')=>'<button id="'+id+'" class="'+c+'">'+label+'</button>';
 const board=(cells,row=-1)=>'<div class="board"><div class="grid">'+cells.map((v,i)=>cell(v,Math.floor(i/3)===row?'targetRow':'')).join('')+'</div></div>';
 const note=text=>{if($('#duelNote'))$('#duelNote').textContent=text};
 function page(html){
  render(html+'<small id="duelNote" role="status"></small>'+btn('back','Torna alla home'),'panel duel');
  $('#back').onclick=exit;
 }
 function stop(){
  generation++;clearTimeout(timer);watch?.abort();pending=false;
 }
 function forget(){
  stop();session=null;state=null;lastWin=0;sessionStorage.removeItem(key);
  if(location.hash.startsWith('#room='))history.replaceState(null,'',base);
 }
 function exit(){
  if(state?.start&&!state.done&&!state.closed&&!confirm('Abbandonare la sfida?'))return;
  if(session)send('leave',{}).catch(()=>{});
  forget();home();
 }
 async function send(action,data,signal){
  const res=await fetch('/api/duel',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({...session,...data,action}),signal:signal||AbortSignal.timeout(10000),keepalive:action==='leave'});
  if(res.status===404||res.status===405)throw Error('Apri il gioco dal server 1v1 per giocare online');
  const r=await res.json();
  if(!res.ok)throw Object.assign(Error(r.error),{invalid:res.status===400});
  return r;
 }
 function menu(code=''){
  if(typeof DUEL_ORIGIN!=='undefined'&&DUEL_ORIGIN&&location.origin!==DUEL_ORIGIN){
   location.assign(DUEL_ORIGIN+'/#room='+code);return;
  }
  if(location.protocol==='file:'){
   page('<h1>Sfida amici</h1><p>Per il multiplayer avvia il server locale e apri il gioco nel browser.</p><a href="http://127.0.0.1:8731/#room=">Apri Spin Square 1v1</a>');return;
  }
  let avatar=1,limit=10;
  page('<small>ONLINE · 1 VS 1</small><h1>Sfida amici</h1>'+
   '<input id="nick" aria-label="Nickname" placeholder="Nickname" maxlength="14" autocomplete="off">'+
   '<div class="picks">'+[0,1,2,3,6].map(i=>'<button data-avatar="'+i+'" aria-label="Avatar '+i+'" aria-pressed="'+(i===avatar)+'">'+img(i)+'</button>').join('')+'</div>'+
   '<small>Spin a testa</small><div class="picks">'+[5,10,20].map(i=>'<button data-limit="'+i+'" aria-pressed="'+(i===limit)+'">'+i+'</button>').join('')+'</div>'+
   btn('create','Crea lobby','cta')+'<div class="joinLine"><input id="roomCode" inputmode="numeric" placeholder="Codice" maxlength="5" aria-label="Codice lobby">'+btn('join','Entra in lobby','blue')+'</div>'+
   '<p>Stessi spin, scegli tu le righe. Alla fine valgono anche i tris e i gruppi già completati nel quadrato parziale.</p>');
  $('#roomCode').value=code;
  $('#nick').value=sessionStorage.getItem('spin.nick')||'';
  document.querySelectorAll('.picks button').forEach(b=>b.onclick=()=>{
   if(b.dataset.avatar)avatar=+b.dataset.avatar;else limit=+b.dataset.limit;
   for(const x of b.parentNode.children)x.setAttribute('aria-pressed',String(x===b));
  });
  const go=action=>{
   const name=$('#nick').value.trim(),code=$('#roomCode').value;
   if(!name)return note('Scegli un nickname');
   if(action==='join'&&!/^\d{5}$/.test(code))return note('Inserisci le 5 cifre della lobby');
   sessionStorage.setItem('spin.nick',name);
   act(action,{name,avatar,limit,code});
  };
  $('#create').onclick=()=>go('create');$('#join').onclick=()=>go('join');
 }
 async function act(action,data={}){
  if(pending)return;
  stop();pending=true;
  const gen=generation;
  try{
   const sent=Date.now(),r=await send(action,data);
   if(gen!==generation)return;
   if(r.token){
    session={token:r.token,code:r.code};sessionStorage.setItem(key,JSON.stringify(session));
    history.replaceState(null,'',base+'#room='+r.code);
   }
   offset=r.now-(sent+Date.now())/2;
   accept(r);
  }catch(e){if(gen===generation)note(e.invalid?e.message:'Server 1v1 non raggiungibile. Riprova.')}
  finally{if(gen===generation){pending=false;if(session)queue()}}
 }
 function queue(ms=0){
  clearTimeout(timer);
  if(state?.closed)return;
  const left=state?.start-Date.now()-offset;
  timer=setTimeout(sync,left>0?Math.min(left+35,1300):ms);
 }
 async function sync(){
  const gen=generation;
  watch=new AbortController();
  const controller=watch,timeout=setTimeout(()=>controller.abort(),12500);
  try{
   const left=state?.start-Date.now()-offset;
   const fast=!state||left>0||(state.start&&!state.done&&!state.reels&&state.players[state.me].used<state.limit);
   const sent=Date.now();
   const r=await send('sync',{rev:fast?-1:state.rev},controller.signal);
   if(gen!==generation)return;
   if(fast)offset=r.now-(sent+Date.now())/2;
   if($('#duelNote')?.textContent.startsWith('Riconnessione'))note('');
   accept(r);queue(60);
  }catch(e){
   if(gen!==generation)return;
   if(e.invalid&&!e.message.startsWith('Troppe')){
    forget();menu();note(e.message);return;
   }
   note('Riconnessione in corso…');queue(1800);
  }finally{clearTimeout(timeout)}
 }
 async function share(link){
  const value=link?base+'#room='+state.code:state.code;
  try{
   if(link&&navigator.share)return await navigator.share({title:'Spin Square',url:value});
   await navigator.clipboard.writeText(value);note('Copiato!');
  }catch(e){
   if(e.name!=='AbortError')prompt('Copia e invia al tuo amico',value);
  }
 }
 function accept(r){
  const previous=state;state=r;
  const {players,me,limit,round,start,done,closed,reels}=r;
  const p=players[me],other=players[1-me];
  if(previous?.rev===r.rev&&!!previous.reels===!!reels&&(!start||previous.now>=start&&r.now>=start))return;
  const card=(x,i)=>{
   if(!x)return '<div class="fighter waiting">In attesa…</div>';
   const name=img(x.avatar)+'<strong>'+x.name+'</strong>'+(i===me?' · Tu':'');
   let detail;
   if(!start)detail='<span class="'+(x.ready?'green':'waiting')+'">'+(x.ready?'PRONTO':'In attesa')+'</span>';
   else detail='<b>'+x.points+'</b>'+(done?'<span>Combo ×'+x.combo+'</span>'+board(x.best.board)+'<small>'+x.best.points+' pt</small>':'<span>'+ (limit-x.used)+' spin rimasti</span>');
   return '<div class="fighter">'+name+detail+(!x.online?'<span class="waiting">Offline</span>':'')+'</div>';
  };
  const vs='<div class="duo">'+card(players[0],0)+'<em>VS</em>'+card(players[1],1)+'</div>';
  if(closed&&!done)return page('<h1>Lobby chiusa</h1><p>L’altro giocatore ha lasciato la sfida o è rimasto offline.</p>');
  if(!start){
   page('<small>LOBBY · '+limit+' SPIN A TESTA</small><h1 id="pin">'+r.code+'</h1><div class="joinLine">'+btn('copy','Copia codice')+btn('shareRoom','Condividi link')+'</div>'+vs+
    btn('ready',p.ready?'Annulla pronto':'PRONTO','cta')+'<p>La sfida parte quando siete entrambi pronti.</p>');
   $('#copy').onclick=()=>share(false);$('#shareRoom').onclick=()=>share(true);
   $('#ready').onclick=()=>act('ready',{ready:!p.ready});return;
  }
  if(done){
   const diff=p.points-other.points;
   page('<h1>'+(diff===0?'Pareggio':diff>0?'🏆 Hai vinto!':'Ha vinto '+other.name)+'</h1><small>Migliori quadrati · '+Math.abs(diff)+' punti di scarto</small>'+vs+
    (closed?'<p>Lobby chiusa</p>':p.again?'<p>In attesa della conferma…</p>':btn('again',other.again?'Accetta rivincita':'Rivincita','cta')));
   if($('#again'))$('#again').onclick=()=>act('again',{round});
   if(diff>0&&lastWin!==round){lastWin=round;celebrate($('.duel h1'))}
   return;
  }
  if(r.now<start){
   page(vs+'<h1 id="countdown"></h1>');
   const counter=$('#countdown');
   function tick(){
    if(!counter.isConnected)return;
    const left=start-Date.now()-offset;
    counter.textContent=left<480?'VIA!':Math.min(3,Math.ceil((left-480)/1000));
    if(left>0)setTimeout(tick,55);
   }
   tick();return;
  }
  if(p.used===limit)return page(vs+'<p>Hai finito! Stai guardando '+other.name+'</p>'+board(other.board));
  if(!reels)return;
  const dest=[1,0,2][p.used%3];
  const choices=[0,1,2].map(i=>'<button data-row="'+i+'" aria-label="Riga '+(i+1)+'">'+reels.slice(3*i,3*i+3).map(v=>symbolImage(v)).join('')+'</button>').join('');
  page(vs+board(p.used%3?p.board:Array(9).fill(null),dest)+'<small>Spin '+(p.used+1)+' / '+limit+' · Scegli una riga</small><div class="duelRows">'+choices+'</div>');
  document.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>act('pick',{row:+b.dataset.row,round,used:p.used}));
  if(p.used!==previous?.players[me].used&&!document.body.classList.contains('reduce'))
   $('.duelRows').animate([{transform:'translateY(-8px)',opacity:.5},{transform:'none',opacity:1}],{duration:170});
 }
 return {menu,init(){
  const match=/^#room=(\d{5})?$/.exec(location.hash);
  try{session=JSON.parse(sessionStorage.getItem(key))}catch{}
  if(session&&(!match||session.code===match[1])){page('<p>Riconnessione…</p>');sync();return true}
  session=null;
  if(match){menu(match[1]);return true}
  return false;
 }};
}
