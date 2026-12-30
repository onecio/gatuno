import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import H from '../game/core.mjs'
import {act,stage} from '../arena/chapter.mjs'
import {serve} from '../arena/server.mjs'
import {dayAt,board} from '../game/daily.mjs'

const pages='https://onecio.github.io'
function fixtures(){
 const conn=new DatabaseSync(':memory:')
 for(const name of ['0001_runs','0002_arena'])conn.exec(readFileSync(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf8'))
 const db={prepare(sql){return {bind(...args){
   const stmt=conn.prepare(sql),a=sql.includes('?1')?[Object.fromEntries(args.map((x,i)=>['?'+(i+1),x]))]:args
   return {first:()=>stmt.get(...a),run:()=>({meta:stmt.run(...a)}),all:()=>({results:stmt.all(...a)})}
 }}},batch:q=>q.map(v=>v.all())}
 let t=Date.parse('2026-12-30T17:02:40Z'),code
 async function send(client,op,extra={},origin=pages){
   const r=await serve(new Request('https://example.test/api/arena',{method:'POST',headers:{origin},
    body:JSON.stringify({code,op,key:client.repeat(32),round:1,...extra})}),db,t)
   if(origin===pages)assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin)
   const data=await r.json()
   if(op==='create')code=data.code
   return {...data,status:r.status}
 }
 return {send,pass:ms=>{t+=ms},conn}
}
const solve=l=>H.solve(l,H.init(l))
test('Capítulo 2 • nove rotas com peixe e trampolins seguros',()=>{
 const names=new Set()
 for(let k=9;k<18;k++){
   const l=stage(k)
   names.add(l.s)
   for(let [i,c] of [...l.s].entries()){
     const d='><v^'.indexOf(c)
     if(d<0)continue
     const gap=H.near(l,i,H.D[d]),land=H.near(l,gap,H.D[d])
     assert.equal(l.s[gap],'#')
     assert.ok('.SF'.includes(l.s[land]))
   }
   let q=H.init(l)
   for(const d of solve(l))q=H.move(l,q,d).state
   assert.ok(q.won&&q.fish)
 }
 assert.equal(names.size,9)
 assert.equal(act.length,9)
})
test('Convites, segurança das sessões, corrida, colisão de resultados e revanche',async()=>{
 const {send,pass}=fixtures()
 let host=await send('a','create',{skin:1})
 assert.equal(host.you,0)
 assert.equal(host.code.length,6)
 assert.equal((await send('b','poll')).status,403)
 assert.equal((await send('b','join')).you,1)
 assert.equal((await send('b','join')).you,1)
 assert.equal((await send('c','join')).status,409)
 const ready=await Promise.all([send('a','ready'),send('b','ready')])
 let s=await send('a','poll')
 assert.equal(s.start-s.now,4000)
 assert.equal((await send('b','play',{seq:1,moves:[1]})).status,409)
 pass(4500)
 assert.equal((await send('b','play',{seq:1,moves:[-1]})).status,422)
 assert.equal((await send('b','play',{seq:1,moves:[3]})).status,422)
 const moves=solve(stage(s.k))
 await send('a','play',{seq:2,moves:moves.slice(0,2)})
 await send('a','play',{seq:1,moves:[]})
 let b=await send('b','poll')
 assert.equal(b.players[0].paws,1)
 assert.ok(!('moves' in b.players[0]||'id' in b.players[0]))
 assert.equal(b.players[0].skin,1)
 pass(2500)
 const [end1,end2]=await Promise.all(['a','b'].map(id=>send(id,'play',{seq:3,moves})))
 assert.equal(end1.result,end2.result)
 assert.equal(end1.players.reduce((n,p)=>n+p.points,0),1)
 assert.equal(end1.players[end1.result].fish,true)
 await send('b','again')
 let next=await send('a','again')
 assert.equal(next.round,2)
 assert.notEqual(next.k,s.k)
 assert.equal(next.result,null)
 assert.equal((await send('a','play',{seq:4,moves})).players[0].steps,0)
 pass(124500)
 assert.equal((await send('b','poll')).result,'clock')
 assert.equal((await send('a','quit')).quit,0)
 assert.equal((await send('b','poll')).quit,0)
 pass(1200001)
 assert.equal((await send('b','poll')).status,410)
})
test('Voto substituível por navegador, origem recusada e placar diário via Pages',async()=>{
 const {send}=fixtures()
 assert.equal((await send('a','vote',{},'https://not-allowed.example')).status,403)
 assert.equal((await send('a','vote',{edition:4})).status,400)
 await send('a','vote',{edition:2})
 await send('b','vote',{edition:1})
 assert.deepEqual((await send('a','vote',{edition:3})).totals,[1,0,1])
 const {today}=await send('c','daily')
 assert.equal(today,dayAt(Date.parse('2026-12-30T17:02:40Z')))
 const result=await send('c','daily',{run:{day:today,alias:1,moves:solve(board(today))}})
 assert.equal(result.daily.me.points,100)
})

import {InputQueue} from '../arena/input.mjs'
test('comandos rápidos continuam na ordem após um eco ou salto',()=>{
 const input=new InputQueue()
 let l=stage(9),q=H.init(l)
 for(const d of [1,1,0,1,3,3])input.add(d,1,true)
 while(input.length){
   const {d,gesture}=input.take(),r=H.move(l,q,d)
   if(r.save||r.warp)input.stop(gesture)
   q=r.state
 }
 assert.equal(q.total,6)
 assert.ok(q.won&&q.fish)
 input.add(3,4)
 input.add(1,1,true)
 input.stop(input.take().gesture)
 assert.equal(input.length,1)
 assert.equal(input.take().d,1)
})
