import {relay} from './relay.mjs'
import {Peer} from 'peerjs'
import {start,spin,stop,pick,next,stats,settle} from './engine.mjs'

const random = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1
const prefix = 'spinsquare-v2-'
function replay(seed, rows){
  const s=stats(),g={...start(seed,s),mode:'friends',limit:5}
  for(const i of rows){
    spin(g);stop(g);pick(g,Number(i))
    if(g.phase==='full'){settle(g,s);next(g)}
  }
  return g.score
}

export function openRoom(code,update,fail){
  const me=code?1:0
  let peer,channel,stopped=false,connected=false,retries=0
  let round=0,seed,ready=[false,false],points=[null,null],again=[false,false]
  let backup, fallbackTimer
  let timeout=setTimeout(()=>end(408),27000)
  function backupPath(){
    if(stopped||connected||backup)return
    backup=relay(code,me,link=>{
      if(stopped||connected)return false
      channel=link
      link.receive=receive
      if(!me){
        connected=true
        send({action:'welcome',seed,ready:ready[0]})
        publish()
      }
      return true
    },end)
  }
  function hostReady(){
    if(round||stopped)return
    clearTimeout(timeout)
    reset(random())
    backupPath()
    publish()
  }
  function close(){
    stopped=true
    clearTimeout(fallbackTimer)
    backup?.close()
    clearTimeout(timeout)
    peer?.destroy()
  }
  function end(reason){
    if(stopped)return
    close()
    if(points.every(Number.isFinite))publish(true)
    else fail(reason)
  }
  function publish(closed=false){
    update({code,me,round,players:connected?2:1,ready,points,again,closed,
      seed:ready.every(Boolean)?seed:null,finished:points.map(Number.isFinite)})
  }
  function send(message){
    if(channel?.open)channel.send(message)
  }
  function reset(value){
    round++
    seed=value
    ready=[round>1,round>1]
    points=[null,null]
    again=[false,false]
  }
  function apply(i,msg){
    if(msg.round!==round)return
    if(msg.action==='ready'&&!ready[i])ready[i]=true
    else if(msg.action==='finish'&&ready.every(Boolean)&&points[i]===null&&
      typeof msg.rows==='string'&&/^[012]{15}$/.test(msg.rows))
      points[i]=replay(seed,msg.rows)
    else if(msg.action==='again'&&points.every(Number.isFinite))again[i]=true
    else return
    if(!me&&again.every(Boolean)){
      reset(random())
      send({action:'restart',round,seed})
    }
    publish()
  }
  function receive(msg){
    if(stopped||!msg||typeof msg!=='object')return
    if(msg.action==='full'&&!connected)return end(409)
    if(me&&Number.isInteger(msg.seed)&&msg.seed>0&&msg.seed<=0xffffffff){
      if(msg.action==='welcome'&&!connected){
        clearTimeout(timeout)
        connected=true
        reset(msg.seed)
        ready[0]=msg.ready===true
        return publish()
      }
      if(msg.action==='restart'&&again.every(Boolean)&&msg.round===round+1){
        reset(msg.seed)
        return publish()
      }
    }
    if(connected)apply(1-me,msg)
  }
  function attach(c){
    c.on('open',()=>{
      if(stopped)return c.close()
      if(channel&&channel!==c){
        c.send({action:'full'})
        setTimeout(()=>c.close(),500)
        return
      }
      if(me){
        backup?.stop()
        clearTimeout(fallbackTimer)
      }else backup?.stop()
      channel=c
      if(!me){
        connected=true
        send({action:'welcome',seed,ready:ready[0]})
        publish()
      }
    })
    c.on('data',msg=>{if(channel===c)receive(msg)})
    c.on('close',()=>{if(channel===c)end(410)})
    c.on('error',()=>{if(channel===c)end(410)})
  }
  function init(){
    if(!me)code=String(100000+random()%900000)
    const p=peer=new Peer(prefix+(me?'guest-'+crypto.randomUUID():code),typeof LOCAL_PEER !== 'undefined' && LOCAL_PEER ? {host:'127.0.0.1',port:9011,secure:false,config:{iceServers:[]}} : {secure:true})
    p.on('open',()=>{
      if(stopped||p!==peer||round)return
      if(me)attach(p.connect(prefix+code,{reliable:true,serialization:'json'}))
      else hostReady()
    })
    p.on('connection',c=>{
      if(me||!c.peer.startsWith(prefix+"guest-")||c.serialization!=='json')c.close()
      else attach(c)
    })
    p.on('error',e=>{
      if(stopped||p!==peer||connected)return
      if(e.type==='unavailable-id'&&!me&&retries++<5){
        p.destroy();init()
      }else if(me)backupPath()
      else hostReady()
    })
    p.on('disconnected',()=>{
      if(!stopped&&!connected&&p===peer&&!p.destroyed){if(me)backupPath();else hostReady()}
    })
  }
  init()
  fallbackTimer=setTimeout(me?backupPath:hostReady,5000)
  return {close,act(action,rows){
    if(stopped)return
    const msg={action,round,rows:action==='finish'?rows.join(''):undefined}
    send(msg)
    apply(me,msg)
  }}
}
