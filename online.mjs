export function duel({render,bind,button,t,item,home,legacy,startGame}){
  const $=s=>document.querySelector(s)
  let session, timer, version=0
  const getCode=s=>/(?:^|#room=)([0-9]{6})$/.exec(s.trim())?.[1]
  function clear(){
    version++
    clearTimeout(timer)
    session=null
    if(getCode(location.hash))history.replaceState(null,'',location.href.split('#')[0])
  }
  async function send(s,action){
    const c=new AbortController(),timeout=setTimeout(()=>c.abort(),12000)
    try{
      const res=await fetch('/api/room',{method:'POST',signal:c.signal,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,code:s.code,round:s.round,token:s.token,rows:action==='finish'?s.rows:undefined})})
      if(!res.ok)throw res.status
      return await res.json()
    }finally{clearTimeout(timeout)}
  }
  function leave(){
    if(session?.round)send(session,'leave').catch(()=>{})
    clear();home()
  }
  function menu(){
    clear()
    render('<h1>Online · 1 vs 1</h1><p>'+t('5 quadrati, stessi rulli. Vince chi fa più punti.|5 squares, same reels. Highest score wins.')+'</p>'+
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
    const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    session={token,code,rows:[]}
    render('<h1>'+t('Connessione…|Connecting…')+'</h1>'+button('back'))
    bind({back:menu})
    sync(code?'join':'create')
  }
  async function sync(action='status'){
    clearTimeout(timer)
    const s=session, id=++version
    try{
      const state=await send(s,action)
      if(id!==version)return
      const snapshot=JSON.stringify(state)
      s.code=state.code;s.round=state.round
      if(state.seed!==null&&!state.finished[state.me]){
        s.rows=[]
        s.last=''
        return startGame(state.seed)
      }
      if(snapshot!==s.last){
        s.last=snapshot
        show(state)
      }
      timer=setTimeout(()=>sync(),1250)
    }catch(error){
      if(id!==version)return
      const message=error===409?'Lobby piena|Room full':error===404&&s.round?'Lobby chiusa o scaduta|Room closed or expired':error===404&&s.code?'Codice non trovato|Code not found':error===429?'Riprova tra un minuto|Try again in one minute':'Server online non disponibile|Online server unavailable'
      s.last=''
      render('<h1>'+t(message)+'</h1>'+([404,409].includes(error)?'':button('retry','Riprova|Retry','cta'))+button('back','menu'))
      bind({retry:()=>sync(action),back:leave})
    }
  }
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
  return {menu,leave,active:()=>!!session,open:()=>{const c=getCode(location.hash);if(c)connect(c);return !!c},
    pick:i=>session?.rows.push(i),finish:()=>{
      render('<h1>'+t('Verifica punteggio…|Checking score…')+'</h1>')
      sync('finish')
    }}
}
