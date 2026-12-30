import {add,dayAt,valid,verify,nickname} from './daily.mjs'
const json=(obj,status=200)=>Response.json(obj,{status,headers:{
 'Cache-Control':'private, no-store, max-age=0','Vary':'X-Gatuno-Player','X-Content-Type-Options':'nosniff'
}})
const reject=(message,status=400)=>json({error:message},status)
async function identify(request){
 const key=request.headers.get('X-Gatuno-Player')
 if(!key||!/^[a-f0-9]{32}$/.test(key))return null
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('gatuno-2/'+key))
 return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')
}
const byDay=`WITH best AS (
 SELECT player, MIN(steps) steps FROM gatuno_runs WHERE day=?1 GROUP BY player
), ranks AS (
 SELECT t.id,t.player,t.alias,t.steps,t.points,t.created, RANK() OVER(ORDER BY t.steps) place,
 COUNT(*) OVER() participants FROM gatuno_runs t JOIN best b
 ON t.player=b.player AND t.steps=b.steps WHERE t.day=?1
)
SELECT id,alias,steps,points,place,participants,player=?2 mine FROM ranks
WHERE place<=25 OR player=?2 ORDER BY mine DESC,place,created,id LIMIT 26`
const byWeek=`WITH grouped AS (
 SELECT player,day,MAX(points) score FROM gatuno_runs WHERE day BETWEEN ?1 AND ?2 GROUP BY player,day
), total AS (
 SELECT player, SUM(score) points, COUNT(*) days,MAX(day) lastday FROM grouped GROUP BY player
), ranks AS (
 SELECT player,points,days,RANK() OVER(ORDER BY points DESC) place,COUNT(*) OVER() participants,
 (SELECT alias FROM gatuno_runs t WHERE t.day=total.lastday AND t.player=total.player ORDER BY steps LIMIT 1) alias
 FROM total
)
SELECT alias,points,days,place,participants,player=?3 mine FROM ranks WHERE place<=25 OR player=?3
ORDER BY mine DESC,place,alias LIMIT 26`
function standings(rows){
 const all=rows.map(x=>({...x,mine:!!x.mine})).sort((a,b)=>a.place-b.place)
 return {entries:all.slice(0,25),me:all.find(r=>r.mine)||null,count:all[0]?.participants||0}
}
export async function handle(request,db,now=Date.now()){
 const url=new URL(request.url),today=dayAt(now),player=await identify(request)
 const cutoff=add(today,-30)
 let day=url.searchParams.get('d')||today,id=url.searchParams.get('r')||''
 if(request.method==='POST'){
   if(!player)return reject('Identificação do jogador ausente.',401)
   if(request.headers.get('Sec-Fetch-Site')==='cross-site'||!/^application\/json\b/i.test(request.headers.get('content-type')||''))return reject('Envio inválido.',403)
   if(Number(request.headers.get('content-length'))>4096)return reject('Partida grande demais.',413)
   let run
   try{
     const raw=await request.text()
     if(raw.length>4096)return reject('Partida grande demais.',413)
     run=JSON.parse(raw)
   }catch{return reject('Não consegui ler a partida.')}
   if(run?.day!==today)return reject('Virou o dia em Brasília. O placar dessa partida fechou.',409)
   const alias=nickname(run.alias),result=verify(today,run.moves)
   if(!alias||!result)return reject('Para pontuar, termine a partida com o peixe e até 256 passos.',422)
   day=today
   // Immutable personal bests preserve the original target of an invitation even after improvements.
   await db.prepare(`INSERT INTO gatuno_runs(id,day,player,alias,steps,points,created)
     SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE NOT EXISTS(
       SELECT 1 FROM gatuno_runs WHERE day=?2 AND player=?3 AND steps<=?5
     ) ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(),today,player,alias,result.steps,result.points,now).run()
 }else if(request.method!=='GET')return reject('Método indisponível.',405)
 if(!valid(day)||day>today||day<cutoff)return reject('Convite vencido ou inválido. Jogue o desafio de hoje.',410)
 const results=await db.batch([
   db.prepare(byDay).bind(day,player||'-'),
   db.prepare(byWeek).bind(add(today,-6),today,player||'-'),
   db.prepare('SELECT DISTINCT day FROM gatuno_runs WHERE player=? AND day<=? ORDER BY day DESC LIMIT 512').bind(player||'-',today),
   db.prepare('SELECT id,alias,steps,player=? mine FROM gatuno_runs WHERE day=? AND id=?').bind(player||'-',day,id.length===36?id:'-')
 ])
 const [daily,weekly,dates,targets]=results.map(r=>r.results)
 const played=new Set(dates.map(t=>t.day))
 let streak=0
 const anchor=played.has(today)?today:add(today,-1)
 while(played.has(add(anchor,-streak)))streak++
 return json({today,day,now,daily:standings(daily),weekly:standings(weekly),streak,
   week:Array.from({length:7},(_,i)=>played.has(add(today,i-6))),
   rival:targets[0]||null})
}
