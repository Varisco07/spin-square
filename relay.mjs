import Paho from 'paho-mqtt'
// Short-lived second path for networks where ICE cannot establish a data channel.
// Only encrypted game events, never saves, account data or chat.
const bytes=new TextEncoder()
const b64=data=>btoa(String.fromCharCode(...new Uint8Array(data)))
export function relay(code,guest,accept,failed){
  const id=crypto.randomUUID()
  let key,url,stream,closed=false,other,hello,attempts=0,seq=0,received=0
  let outgoing=Promise.resolve(),incoming=Promise.resolve()
  const pending=new Map(),buffer=new Map()
  function stop(){
    closed=true;try{stream?.disconnect()}catch{};clearInterval(hello)
    for(const timer of pending.values())clearTimeout(timer)
    pending.clear()
  }
  async function post(packet){
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes.encode(JSON.stringify({from:id,...packet})))
    if(stream.isConnected())stream.send(url,b64(iv)+b64(data),0,false)
  }
  function send(packet){
    outgoing=outgoing.then(()=>{if(!closed)return post(packet)}).catch(()=>{})
  }
  const link={
    open:true,
    close(){if(!closed&&other)post({to:other,bye:true}).catch(()=>{}).finally(stop);else stop()},
    send(msg){
      const n=++seq
      function deliver(retry){
        if(closed)return
        if(retry>3){stop();failed(410);return}
        send({to:other,n,msg})
        pending.set(n,setTimeout(()=>deliver(retry+1),4000))
      }
      deliver(0)
    }
  }
  async function read(text){
    if(closed||typeof text!=='string'||text.length>1800)return
    const binary=Uint8Array.from(atob(text),c=>c.charCodeAt(0))
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:binary.slice(0,12)},key,binary.slice(12))
    const p=JSON.parse(new TextDecoder().decode(data))
    if(closed||p.from===id||typeof p.from!=='string'||p.from.length!==36)return
    if(!guest&&p.hello){
      if(other&&other!==p.from)return send({to:p.from,full:true})
      if(!other){
        other=p.from
        if(!accept(link))return stop()
      }
      return
    }
    if(p.to!==id)return
    if(guest&&!other){
      if(p.full){stop();failed(409);return}
      if(p.msg?.action!=='welcome'||p.n!==1)return
      other=p.from
      clearInterval(hello)
      if(!accept(link))return stop()
    }
    if(!other||p.from!==other)return
    if(p.bye){stop();failed(410);return}
    if(p.ack){clearTimeout(pending.get(p.ack));pending.delete(p.ack);return}
    if(!Number.isSafeInteger(p.n)||p.n<1||p.n>received+10)return
    send({to:other,ack:p.n})
    if(p.n<=received)return
    buffer.set(p.n,p.msg)
    while(buffer.has(received+1)){
      const message=buffer.get(++received)
      buffer.delete(received)
      link.receive(message)
    }
  }
  async function connect(){
    const base=await crypto.subtle.importKey('raw',bytes.encode(code),'PBKDF2',false,['deriveBits'])
    const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes.encode('spin-square-duel-2'),iterations:180000},base,512))
    key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt'])
    const topic='ssq-'+Array.from(bits.slice(32,48),x=>x.toString(16).padStart(2,'0')).join('')
    url='spinsquare/v2/'+topic
    if(closed)return
    stream=new Paho.Client('wss://broker.emqx.io:8084/mqtt','sq'+id.replaceAll('-','').slice(0,20))
    stream.onMessageArrived=e=>{
      if(!e.retained&&e.payloadBytes.length<1800)
        incoming=incoming.then(()=>read(e.payloadString)).catch(()=>{})
    }
    const announce=()=>{
      if(!other&&!closed&&stream.isConnected()&&attempts++<6)send({hello:true})
    }
    stream.onConnected=()=>{
      if(closed){stop();return}
      stream.subscribe(url,{qos:0,onSuccess:()=>{
        if(guest&&!other&&!closed){
          clearInterval(hello)
          announce()
          hello=setInterval(announce,3300)
        }
      }})
    }
    stream.connect({useSSL:true,mqttVersion:4,cleanSession:true,keepAliveInterval:18,timeout:10,reconnect:true})
  }
  connect().catch(stop)
  return {stop,close:link.close}
}
