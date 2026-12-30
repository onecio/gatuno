import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import H from '../game/core.mjs'
import {handle} from '../game/server.mjs'
import {dayAt,board,valid,add,verify,nickname} from '../game/daily.mjs'
import deck from '../game/deck.json' with {type:'json'}
const day='2026-12-30',noon=d=>Date.parse(d+'T12:00:00-03:00')
function replay(l,steps){
 let q=H.init(l)
 for(const d of steps){const next=H.move(l,q,d);assert.ok(!next.error,next.error);q=next.state}
 return q
}
const route=l=>H.solve(l,H.init(l))
test('preserva as nove fases originais e suas metas',()=>{
  const steps=H.defs.map((_,i)=>{let l=H.stage(i),a=route(l),q=replay(l,a);assert.ok(q.won&&q.fish);return a.length})
  assert.deepEqual(steps,[6,13,18,14,14,23,25,30,34])
})
test('512 tabuleiros resolvíveis e diferentes, com o peixe, sem excesso de passos',()=>{
 let used=new Set
 for(let i=0;i<deck.length;i++){
   let d=add(day,i),l=board(d),moves=route(l)
   assert.ok(moves,d);assert.equal(moves.length,l.par)
   assert.deepEqual(verify(d,moves),{steps:l.par,points:100})
   assert.equal(verify(d,moves.slice(0,-1)),null)
   used.add(l.s)
 }
 assert.equal(used.size,512)
})
test('Brasília, virada de ano e data inválida',()=>{
 assert.equal(dayAt(Date.parse('2027-01-01T02:59:59Z')),'2026-12-31')
 assert.equal(dayAt(Date.parse('2027-01-01T03:00:00Z')),'2027-01-01')
 assert.equal(valid('2026-02-29'),false)
 assert.equal(nickname(-1),null);assert.equal(nickname(92160),null)
 for(let n=0;n<92160;n+=33)assert.ok(!nickname(n).includes('undefined'))
})
const makeDB=()=>{
 let conn=new DatabaseSync(':memory:')
 conn.exec(readFileSync(new URL('../drizzle/0001_runs.sql',import.meta.url),'utf8'))
 return {prepare(sql){const stmt=conn.prepare(sql);return {bind(...args){
 const val=sql.includes('?1')?[Object.fromEntries(args.map((x,i)=>['?'+(i+1),x]))]:args
 return {run:()=>stmt.run(...val),all:()=>({results:stmt.all(...val)})}
 }}},batch:q=>q.map(v=>v.all()),conn}
}
const call=async(db,id,d,body,params='')=>{
 const resp=await handle(new Request('https://example.net/api/daily'+params,{method:body?'POST':'GET',headers:{'X-Gatuno-Player':id.repeat(32),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),db,noon(d))
 return {status:resp.status,...await resp.json()}
}
test('três jogadores, recorde, empate, regressão, duelo, sequência e janela móvel',async()=>{
 const db=makeDB(),l=board(day),moves=route(l)
 const send=(who,alias,extra)=>call(db,who,day,{day,moves:[...moves.slice(0,-1),...Array(extra).fill(4),moves.at(-1)],alias,steps:1,points:999})
 const empty=await call(db,'a',day);assert.equal(empty.daily.count,0)
 const a=await send('a',1,2);assert.equal(a.status,200);assert.equal(a.daily.me.steps,l.par+2)
 const first=a.daily.me.id
 const b=await send('b',2,0);assert.equal(b.daily.me.place,1)
 const c=await send('c',3,0);assert.deepEqual(c.daily.entries.map(e=>e.place),[1,1,3])
 const a2=await send('a',1,0);assert.equal(a2.daily.me.points,100);assert.equal(a2.daily.count,3)
 assert.notEqual(a2.daily.me.id,first)
 await send('a',1,2);await send('a',1,0)
 assert.equal(db.conn.prepare('SELECT count(*) n FROM gatuno_runs').get().n,4)
 const duel=await call(db,'b',day,null,'?d='+day+'&r='+first)
 assert.equal(duel.rival.steps,l.par+2);assert.equal(duel.rival.mine,0)
 assert.ok(!JSON.stringify(duel).includes('player'))
 const next=add(day,1)
 const tomorrow=await call(db,'b',next,{day:next,moves:route(board(next)),alias:2})
 assert.equal(tomorrow.streak,2);assert.equal(tomorrow.weekly.me.points,200)
 assert.equal(tomorrow.daily.count,1)
 assert.equal((await call(db,'b',add(day,7))).weekly.me.points,100)
 assert.equal((await call(db,'b',add(day,8))).weekly.count,0)
 assert.equal((await call(db,'b',add(day,31),null,'?d='+day)).status,410)
 assert.equal((await call(db,'a',next,{alias:1,day,moves})).status,409)
 assert.equal((await call(db,'g',day,{alias:1,day,moves})).status,401)
 db.conn.close()
})
test('placar descarta placar forjado, jogada impossível, partida incompleta, apelido livre e falta de peixe',async()=>{
 const db=makeDB(),l=board(day),moves=route(l)
 for(const value of [null,'abc',[],[0],[...moves,1],[6,...moves],['4',...moves],Array(257).fill(4),[0.5],moves.slice(1)]){
   const a=await call(db,'d',day,{day,moves:value,alias:1,steps:1,points:100})
   assert.equal(a.status,422,JSON.stringify(value))
 }
 assert.equal((await call(db,'a',day,{day,moves,alias:'qualquer texto'})).status,422)
 let d=day
 for(let i=0;i<deck.length;i++){
   let x=board(d),m=H.solve(x,H.init(x),false)
   if(!replay(x,m).fish){assert.equal((await call(db,'a',d,{day:d,moves:m,alias:7})).status,422);break}
   d=add(d,1)
 }
 assert.equal((await call(db,'a',day)).daily.count,0)
 db.conn.close()
})
