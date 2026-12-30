import {handle} from '../game/server.mjs'
import H from '../game/core.mjs'
import {stage,maps,cats} from './chapter.mjs'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),v=>alphabet[v%32]).join('')
const TTL=20*60*1000
const origins=['https://onecio.github.io','https://gatuno-lua-9.ifba-5457.chatgpt.site']
const fail=(error,status=400)=>{throw Object.assign(new Error(error),{status})}
async function identity(key,category){
 if(typeof key!=='string'||!/^[0-9a-f]{32}$/.test(key))fail('Sessão inválida.',401)
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(category+'/'+key))
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
}
async function vote(db,msg){
 const voter=await identity(msg.key,'favorite')
 if(msg.edition!==undefined){
   if(![1,2,3].includes(msg.edition))fail('Escolha uma das três edições.')
   await db.prepare('INSERT INTO gatuno_favorites(voter,edition) VALUES(?,?) ON CONFLICT(voter) DO UPDATE SET edition=excluded.edition').bind(voter,msg.edition).run()
 }
 const {results}=await db.prepare('SELECT edition,COUNT(*) n,MAX(voter=?) mine FROM gatuno_favorites GROUP BY edition').bind(voter).all()
 const totals=[0,0,0]
 for(const x of results)totals[x.edition-1]=x.n
 return {totals,choice:results.find(x=>x.mine)?.edition||null}
}
function fresh(){
 return {ready:false,seq:0,moves:[],pos:null,fish:false,paws:0,again:false}
}
const member=(id,skin)=>({id,skin:Number.isInteger(skin)&&cats[skin]?skin:0,points:0,...fresh()})
const ended=(s,now)=>s.start>0&&now>=s.start+120000
function snapshot(s,who,now){
 return {code:s.code,round:s.round,k:s.k,you:who,start:s.start,finish:s.finish,now,
  result:s.result??(ended(s,now)?'clock':null),quit:s.quit,
  players:s.players.map(({id,moves,...p},i)=>({...p,steps:moves.length,...(i===who?{moves}:{})}))}
}
function record(s,p,who,msg,now){
 if(!s.start||now<s.start)fail('Aguarde a largada.',409)
 if(!Number.isSafeInteger(msg.seq)||msg.seq<=p.seq)return
 const moves=msg.moves
 if(!Array.isArray(moves)||moves.length>180)fail('Reinicie a rota após 180 passos.',422)
 // Recheck the full route, including waits. A reset or undo may shorten it.
 const l=stage(s.k)
 let q=H.init(l)
 for(const d of moves){
   if(!Number.isInteger(d)||d<0||d>4)fail('Direção inválida.',422)
   let r=H.move(l,q,d)
   if(r.error)fail('Rota inválida.',422)
   q=r.state
 }
 if(q.won&&!q.fish)fail('Pegue o peixe antes da Lua.',422)
 if(now-s.start<Math.max(0,moves.length-1)*60)fail('Passos muito rápidos.',409)
 Object.assign(p,{seq:msg.seq,moves,pos:H.here(q),fish:q.fish,paws:q.rs.length})
 if(q.won){s.result=who;s.finish=now;p.points++}
}
function apply(s,id,msg,now){
 let i=s.players.findIndex(p=>p.id===id)
 if(i<0){
  if(msg.op!=='join')fail('Entre com o convite da sala.',403)
  if(s.quit!=null)fail('A sala já fechou.',410)
  if(s.players.length===2)fail('Esta sala já tem dois jogadores.',409)
  s.players.push(member(id,msg.skin))
  return 1
 }
 const p=s.players[i]
 if(s.quit!=null||msg.op==='join'||msg.op==='poll')return i
 if(msg.op==='quit'){s.quit=i;return i}
 if(msg.round!==s.round)return i
 if(s.result==null&&ended(s,now))s.result='clock'
 if(msg.op==='ready'&&s.start===0){
   p.ready=true
   if(s.players.length===2&&s.players.every(p=>p.ready))s.start=now+4000
 }else if(msg.op==='play'&&s.result==null)record(s,p,i,msg,now)
 else if(msg.op==='again'&&s.result!=null){
   p.again=true
   if(s.players.every(p=>p.again)){
     s.round++
     s.k=maps[(maps.indexOf(s.k)+1)%maps.length]
     s.start=now+4000;s.finish=0;s.result=null
     for(const a of s.players)Object.assign(a,fresh(),{ready:true})
   }
 }
 return i
}
async function arena(db,msg,now){
 const id=await identity(msg.key,'duel')
 if(msg.op==='create'){
   await db.prepare('DELETE FROM gatuno_rooms WHERE expires<=?').bind(now).run()
   const s={code:code(),players:[member(id,msg.skin)],round:1,k:maps[0],start:0,result:null,finish:0,quit:null}
   await db.prepare('INSERT INTO gatuno_rooms(code,rev,expires,state) VALUES(?,1,?,?)').bind(s.code,now+TTL,JSON.stringify(s)).run()
   return snapshot(s,0,now)
 }
 if(!['join','poll','ready','play','again','quit'].includes(msg.op)||typeof msg.code!=='string'||!/^[A-HJ-NP-Z2-9]{6}$/.test(msg.code))fail('Confira as seis letras ou números do código.')
 // A conflicting update must re-read the accepted winner before modifying the room.
 for(let attempt=0;attempt<5;attempt++){
   const row=await db.prepare('SELECT state,rev FROM gatuno_rooms WHERE code=? AND expires>?').bind(msg.code,now).first()
   if(!row)fail('Sala inexistente ou expirada. Crie outra.',410)
   const s=JSON.parse(row.state),who=apply(s,id,msg,now)
   const state=JSON.stringify(s)
   if(state===row.state)return snapshot(s,who,now)
   const r=await db.prepare('UPDATE gatuno_rooms SET state=?,rev=rev+1,expires=? WHERE code=? AND rev=?').bind(state,now+TTL,s.code,row.rev).run()
   if(r.meta.changes===1)return snapshot(s,who,now)
 }
 fail('A sala está sincronizando.',503)
}
async function daily(db,msg,now){
 const u=new URL('https://gatuno.local/api/daily')
 if(typeof msg.d==='string')u.searchParams.set('d',msg.d)
 if(typeof msg.r==='string')u.searchParams.set('r',msg.r)
 return handle(new Request(u,{method:msg.run?'POST':'GET',headers:{'X-Gatuno-Player':String(msg.key),'Content-Type':'application/json'},body:msg.run?JSON.stringify(msg.run):undefined}),db,now)
}
export async function serve(request,db,now=Date.now()){
 const origin=request.headers.get('origin')
 const headers={'Cache-Control':'private, no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'}
 if(origin&&!origins.includes(origin)&&origin!==new URL(request.url).origin)
   return Response.json({error:'Origem não autorizada.'},{status:403,headers})
 if(origin)headers['Access-Control-Allow-Origin']=origin
 try{
   if(request.method!=='POST')fail('Use POST.',405)
   if(+request.headers.get('content-length')>4096)fail('Envio grande demais.',413)
   const raw=await request.text()
   if(raw.length>4096)fail('Envio grande demais.',413)
   let m
   try{m=JSON.parse(raw)}catch{fail('Envio inválido.')}
   if(!m||typeof m.op!=='string')fail('Ação ausente.')
   if(m.op==='daily'){
     const r=await daily(db,m,now)
     return new Response(r.body,{status:r.status,headers:{...headers,'Content-Type':'application/json'}})
   }
   return Response.json(await(m.op==='vote'?vote(db,m):arena(db,m,now)),{headers})
 }catch(e){
   const status=e.status||503
   return Response.json({error:e.status?e.message:'Serviço temporariamente indisponível.'},{headers,status})
 }
}
