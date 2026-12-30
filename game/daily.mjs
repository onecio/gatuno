import deck from './deck.json' with {type:'json'}
import H from './core.mjs'
const DAY=86400000, origin=Date.parse('2026-12-28T00:00:00Z')
const clock=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'})
export function dayAt(now=Date.now()){
 const v=Object.fromEntries(clock.formatToParts(now).map(x=>[x.type,x.value]))
 return v.year+'-'+v.month+'-'+v.day
}
export const add=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*DAY).toISOString().slice(0,10)
export const valid=day=>typeof day==='string'&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&add(day,0)===day
export function board(day){
 if(!valid(day))throw Error('invalid date')
 const index=((Date.parse(day)-origin)/DAY%deck.length+deck.length)%deck.length
 const [rows,par]=deck[index],s=rows.join('')
 return {k:-1,name:'Golpe do dia',rows,w:rows[0].length,h:rows.length,s,par,day,
 pads:[...H.ids].filter(c=>s.includes(c)),moon:s.indexOf('M'),start:s.indexOf('S'),fish:s.indexOf('F'),warp:[s.indexOf('o'),s.lastIndexOf('o')]}
}
export function verify(day,moves){
 if(!Array.isArray(moves)||!moves.length||moves.length>256)return null
 const l=board(day)
 let q=H.init(l)
 for(const d of moves){
  if(!Number.isInteger(d)||d<0||d>4)return null
  const r=H.move(l,q,d)
  if(r.error)return null
  q=r.state
 }
 if(!q.won||!q.fish)return null
 return {steps:q.total,points:Math.max(10,100-3*Math.max(0,q.total-l.par))}
}
// Generated names keep phone numbers and arbitrary text out of the leaderboard.
const first='Nina Zeca Bento Mimo Joca Faísca Nala Mel Frida Cacau Chico Dengo Pingo Biscoito Amora Ozzy Fubá Tico Churros Tuca Nino Luma Pipoca Téo Balu Sombra Caju Sushi Pipa Mingau Nori Bibi'.split(' ')
const last='Lunar Solar Turbo Neon Flash Furtivo Ninja Azul Sideral Veloz Estelar Dourado Rebelde Cósmico Coral Astral Ligeiro Pirata Raio Eclipse Noturno Malandro Roxo Cometa Mistério Relâmpago Pixel Relíquia Travesso Radar Jazz Zen'.split(' ')
export function nickname(code){
 if(!Number.isInteger(code)||code<0||code>=92160)return null
 return first[code%32]+' '+last[Math.floor(code/32)%32]+' '+(10+Math.floor(code/1024))
}
