import http from 'node:http'
import {randomInt} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {start,spin,stop,pick,next,stats,settle} from './engine.mjs'

const rooms=new Map(), limits=new Map()
const ttl=30*60*1000
setInterval(()=>{
  for(const [code,r] of rooms) if(Date.now()-r.active>ttl) rooms.delete(code)
  limits.clear()
},60000).unref()
function score(seed,rows){
  if(!Array.isArray(rows)||rows.length!==15) throw 400
  const s=stats(),g={...start(seed,s),mode:'friends',limit:5}
  for(const i of rows){
    spin(g);stop(g)
    if(!pick(g,i)) throw 400
    if(g.phase==='full'){settle(g,s);next(g)}
  }
  return g.score
}
function reset(r){
  r.round++
  r.seed=randomInt(1,2**32)
  r.ready=[false,false]
  r.points=[null,null]
  r.again=[false,false]
}
function room({action,code,token,round,rows}){
  if(typeof token!=='string'||!/^([a-f0-9]{32})$/.test(token))throw 400
  let r=rooms.get(code)
  if(action==='create'){
    if(rooms.size>=5000)throw 429
    do code=String(randomInt(100000,1000000));while(rooms.has(code))
    r={people:[token],round:0};reset(r);rooms.set(code,r)
  }
  if(!r||Date.now()-r.active>ttl)throw 404
  if(action==='join'&&!r.people.includes(token)){
    if(r.people.length===2)throw 409
    r.people.push(token)
  }
  const me=r.people.indexOf(token)
  if(me<0)throw 403
  r.active=Date.now()
  if(action==='leave'){
    if(r.points.every(Number.isFinite))r.closed=true
    else rooms.delete(code)
    return {}
  }
  if(round===r.round){
    if(action==='ready')r.ready[me]=true
    if(action==='finish'&&r.ready.every(Boolean)&&r.points[me]===null)
      r.points[me]=score(r.seed,rows)
    if(action==='again'&&!r.closed&&r.points.every(Number.isFinite)){
      r.again[me]=true
      if(r.again.every(Boolean)){reset(r);r.ready=[true,true]}
    }
  }
  const playing=r.ready.every(Boolean),done=r.points.every(Number.isFinite)
  return {code,me,closed:r.closed,round:r.round,players:r.people.length,ready:r.ready,
    seed:playing?r.seed:null,finished:r.points.map(Number.isFinite),
    points:r.points.map((p,i)=>done||i===me?p:null),again:r.again}
}
const mime={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'}
http.createServer(async(req,res)=>{
  try{
    const path=req.url.split('?')[0]
    if(path==='/api/room'){
      res.setHeader('Cache-Control','no-store')
      res.setHeader('Content-Type','application/json')
      if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw 400
      let raw=''
      for await(const chunk of req){raw+=chunk;if(raw.length>1024)throw 413}
      const data=JSON.parse(raw)
      if(['create','join'].includes(data.action)){
        const key=req.socket.remoteAddress
        limits.set(key,(limits.get(key)||0)+1)
        if(limits.get(key)>120)throw 429
      }
      return res.end(JSON.stringify(room(data)))
    }
    const file=path==='/'?'index.html':path.slice(1)
    if(!/^(index\.html|play\.html|privacy\.html|manifest\.webmanifest|sw\.js|install\.js|game\.min\.(js|css)|a\/[\w.-]+\.(webp|png|woff2))$/.test(file))throw 404
    const bytes=await readFile(new URL(file,import.meta.url))
    res.setHeader('Content-Type',mime[file.split('.').pop()])
    res.end(bytes)
  }catch(e){res.writeHead(typeof e==='number'?e:400);res.end('{}')}
}).listen(process.env.PORT||8080)
