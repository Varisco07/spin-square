import {openRoom} from './peer-room.mjs'
export function duel({render,bind,button,t,item,home,idle,legacy,startGame}){
  const $=s=>document.querySelector(s)
  let session
  const getCode=s=>/(?:^|#room=)([0-9]{6})$/.exec(s.trim())?.[1]
  function clear(){
    session?.room?.close()
    session=null
    if(getCode(location.hash))history.replaceState(null,'',location.href.split('#')[0])
  }
  function leave(){
    clear();home()
  }
  function menu(){
    clear()
    render('<h1>Online · 1 vs 1</h1><p>'+t('5 quadrati, stessi rulli. Vince chi fa più punti. Tenete aperto il gioco.|5 squares, same reels. Highest score wins. Keep the game open.')+'</p>'+
      button('create','Crea lobby|Create room','cta')+
      '<form id="joinForm"><input required inputmode="numeric" autocomplete="off" id="code" placeholder="'+t('Codice a 6 cifre|6-digit code')+'" aria-label="Room code">'+button('join','Entra|Join','small')+'</form><small role="alert" id="err"></small>'+
      button('legacy','Sfida offline|Offline challenge','small')+button('back'))
    bind({create:()=>connect(),legacy,back:home})
    $('#joinForm').onsubmit=e=>{
      e.preventDefault()
      const code=getCode($('#code').value)
      if(code)connect(code)
      else $('#err').textContent=t('Inserisci sei cifre.|Enter six digits.')
    }
  }
  function connect(code){
    clear()
    const current=session={rows:[],playing:false}
    render('<h1>'+t('Connessione…|Connecting…')+'</h1>'+button('back'))
    bind({back:menu})
    function fail(reason){
      if(session!==current)return
      current.error=reason
      if(!current.playing||idle())lost()
    }
    try{
      current.room=openRoom(code,state=>{
        if(session!==current)return
        if(state.seed!==null&&!state.finished[state.me]){
          if(current.playing)return
          current.playing=true
          current.rows=[]
          return startGame(state.seed)
        }
        show(state)
      }, fail)
    }catch{fail(408)}
  }
  function lost(){
    const reason=session?.error
    if(!reason)return false
    const message=reason===409?'Lobby piena|Room full':reason===404?'Codice non trovato|Code not found':reason===410?'Avversario disconnesso|Opponent disconnected':'Connessione non riuscita|Connection failed'
    render('<h1>'+t(message)+'</h1>'+button('retry','Torna alla lobby|Back to lobby','cta')+button('back','menu'))
    bind({retry:menu,back:leave})
    return true
  }
  function sync(action){session.room.act(action,session.rows)}
  function show(r){
    const i=r.me,j=1-i
    let body=''
    if(!r.seed){
      const label=k=>k>=r.players?t('In attesa…|Waiting…'):r.ready[k]?t('Pronto|Ready'):t('In lobby|In room')
      body='<h1>Lobby · '+r.players+'/2</h1><div class="invite"><input readonly id="roomCode" value="'+r.code+'" aria-label="Room code">'+
        button('copy','Copia codice|Copy code','small')+button('link','Condividi link|Share link','small')+'</div><small id="msg" role="status"></small>'+
        '<div class="item">'+t('Tu|You')+'<b>'+label(i)+'</b></div><div class="item">'+t('Avversario|Opponent')+'<b>'+label(j)+'</b></div>'+
        (r.ready[i]?'<p>'+t('Aspetta il tuo avversario|Waiting for your opponent')+'</p>':button('ready','Sono pronto|Ready','cta'))
    }else if(!r.finished[j]){
      body='<h1>'+t('Hai finito!|Finished!')+'</h1>'+item('score',r.points[i])+'<p>'+t('Il tuo avversario sta ancora giocando…|Your opponent is still playing…')+'</p>'
    }else{
      const diff=r.points[i]-r.points[j]
      body='<h1>'+t(diff===0?'Pareggio|Draw':diff>0?'Hai vinto!|You win!':'Hai perso|You lost')+'</h1>'+
        item('Tu|You',r.points[i])+item('Avversario|Opponent',r.points[j])+
        (r.closed?t('Avversario uscito|Opponent left'):r.again[i]?'<p>'+t('Rivincita richiesta…|Rematch requested…')+'</p>':button('again',r.again[j]?'Accetta rivincita|Accept rematch':'Rivincita|Rematch','cta'))
    }
    render(body+button('leave','Esci|Leave','small'))
    async function share(link){
      const text=link?location.href.split('#')[0]+'#room='+r.code:r.code
      try{
        if(link&&navigator.share)return await navigator.share({title:'Spin Square',url:text})
        await navigator.clipboard.writeText(text)
        if($('#msg'))$('#msg').textContent=t('Copiato!|Copied!')
      }catch(e){
        const field=$('#roomCode')
        if(field&&e.name!=='AbortError'){field.value=text;field.select();field.onblur=()=>field.value=r.code}
      }
    }
    bind({leave,copy:()=>share(false),link:()=>share(true),ready:()=>sync('ready'),again:()=>sync('again')})
  }
  return {menu,leave,lost,active:()=>!!session,open:()=>{const c=getCode(location.hash);if(c)connect(c);return !!c},
    pick:i=>session?.rows.push(i),finish:()=>{
      session.playing=false
      if(lost())return
      render('<h1>'+t('Verifica punteggio…|Checking score…')+'</h1>')
      sync('finish')
    }}
}
