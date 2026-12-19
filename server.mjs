import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomInt} from 'node:crypto';
import {update,check,view,secret} from './match.mjs';
const env=process.env, db=env.FIREBASE_DATABASE_URL, local=!db;
if(local&&env.NODE_ENV==='production')throw Error('Missing FIREBASE_DATABASE_URL');
if(db&&!/^https:\/\/[a-z\d.-]+\.(firebaseio\.com|firebasedatabase\.app)\/?$/.test(db))throw Error('Invalid database URL');
if(local){
 const setup=await fetch('http://127.0.0.1:9011/.settings/rules.json?ns=demo-spin-square',{
  method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},
  body:await readFile(new URL('./database.rules.json',import.meta.url))
 });
 if(!setup.ok)throw Error('Local Firebase rules not applied');
}
let credential,until=0;
async function auth(){
 if(local)return 'owner';
 if(Date.now()>until){
  const res=await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{headers:{'Metadata-Flavor':'Google'},signal:AbortSignal.timeout(3000)});
  const data=await res.json();
  if(!data.access_token)throw Error('Firebase credentials unavailable');
  credential=data.access_token;until=Date.now()+1000*(data.expires_in-90);
 }
 return credential;
}
async function request(path,options={},params={}){
 const url=new URL('/spinSquare/rooms'+path+'.json',db||'http://127.0.0.1:9011');
 if(local)url.searchParams.set('ns','demo-spin-square');
 for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 const res=await fetch(url,{signal:AbortSignal.timeout(6500),...options,headers:{Authorization:'Bearer '+await auth(),...options.headers}});
 if(!res.ok&&res.status!==412)throw Error('Firebase '+res.status);
 return res;
}
async function transact(code,fn){
 for(let attempt=0;attempt<12;attempt++){
  const res=await request('/'+code,{headers:{'X-Firebase-ETag':'true'}});
  const old=await res.json();
  const r=fn(old?JSON.parse(old.state):null);
  if(r===undefined)return;
  const write=await request('/'+code,{method:'PUT',headers:{'if-match':res.headers.get('etag'),'Content-Type':'application/json'},
   body:JSON.stringify(r?{expires:r.expires,rev:r.rev,state:JSON.stringify(r)}:null)});
  await write.text();
  if(write.ok)return r;
 }
 throw Error('Too many concurrent writes');
}
// Subscribe only to the revision. The private state never leaves the server.
async function wait(code,rev,signal){
 const res=await request('/'+code+'/rev',{headers:{Accept:'text/event-stream'},signal});
 let buffer='';
 for await(const chunk of res.body){
  buffer+=Buffer.from(chunk).toString();
  while(buffer.includes('\n')){
   const i=buffer.indexOf('\n'),line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);
   if(line.startsWith('data:')){
    const event=JSON.parse(line.slice(5));
    if(event&&event.data!==rev)return;
   }
  }
 }
}
async function clean(){
 const res=await request('',{},{orderBy:'"expires"',endAt:Date.now(),limitToFirst:100});
 for(const code of Object.keys(await res.json()||{}))
  await transact(code,r=>r&&r.expires<=Date.now()?null:undefined);
}
await clean();
setInterval(()=>clean().catch(e=>console.warn(e.message)),60000).unref();
const mime={html:'text/html',js:'application/javascript',css:'text/css',woff2:'font/woff2',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json'};
const rates=new Map();
setInterval(()=>rates.clear(),60000).unref();
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET'){
   const f=path==='/'?'index.html':path.slice(1);
   if(!/^(index\.html|privacy\.html|play\.html|game\.min\.(js|css)|install\.js|sw\.js|manifest\.webmanifest|a\/[\w.-]+\.(woff2|webp|png))$/.test(f))return res.writeHead(404).end();
   const bytes=await readFile(new URL('./'+f,import.meta.url));
   res.writeHead(200,{'Content-Type':mime[f.split('.').pop()]});return res.end(bytes);
  }
  res.setHeader('Content-Type','application/json');
  check(path==='/api/duel'&&req.method==='POST'&&req.headers['content-type']==='application/json');
  let body='';req.setEncoding('utf8');
  for await(const part of req){body+=part;check(body.length<=1024)}
  const q=JSON.parse(body);
  check(q&&typeof q.action==='string');
  const fresh=['create','join'].includes(q.action);
  const ip=(env.TRUST_PROXY?req.headers['x-forwarded-for']?.split(',').at(-1):null)||req.socket.remoteAddress;
  const key=ip+fresh;
  rates.set(key,(rates.get(key)||0)+1);
  check(rates.get(key)<=(fresh?30:600),'Troppe richieste. Riprova tra un minuto');
  if(fresh)q.token=secret();
  check(typeof q.token==='string'&&/^[a-f0-9]{48}$/.test(q.token));
  if(q.action!=='create')check(typeof q.code==='string'&&/^\d{5}$/.test(q.code),'Servono 5 cifre');
  let r;
  for(let i=0;i<12;i++){
   if(q.action==='create')q.code=String(randomInt(10000,100000));
   try{
    r=await transact(q.code,old=>update(old,q));break;
   }catch(e){if(e.message!=='Occupata'||i===11)throw e}
  }
  if(q.action==='leave')return res.end('{}');
  if(q.action==='sync'&&q.rev===r.rev&&!r.closed&&(!r.start||Date.now()>=r.start)){
   const controller=new AbortController();
   res.once('close',()=>controller.abort());
   const timeout=setTimeout(()=>controller.abort(),5000);
   try{await wait(q.code,r.rev,controller.signal)}
   catch(e){if(!controller.signal.aborted)throw e}
   finally{clearTimeout(timeout)}
   if(res.destroyed)return;
   const data=await (await request('/'+q.code)).json();
   check(data,'Lobby inesistente o scaduta');r=JSON.parse(data.state);
  }
  res.end(JSON.stringify({...view(r,q.token),code:q.code,token:fresh?q.token:undefined}));
 }catch(e){
  if(!e.status)console.warn(e.message);
  res.writeHead(e.status||503).end(JSON.stringify({error:e.status?e.message:'Servizio non disponibile'}));
 }
}).listen(Number(env.PORT||8731),env.HOST||(local?'127.0.0.1':'0.0.0.0'),()=>console.log('Spin Square',env.PORT||8731,local?'emulator':'Firebase'));

