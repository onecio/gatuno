// Offline content authoring. Every board in the deck has a tested all-fish route.
import H from './core.mjs'
import { writeFileSync } from 'node:fs'
let seed=1120241
function sample(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n}
const pool=H.defs.slice(1).map(d=>d[1]).concat([
 ['..a#...','.#.#.#.','F..S..b','.#.#.#.','...A.#.','###B##.','###M###'],
 ['##M##','##B##','..A..','.###.','.F.x.','.#.#.','a.S.b'],
 ['a...##','.##o##','.#.F.M','..S#BA','.#.#.b','o..x..'],
 ['###M###','#..B..#','#x#.#.#','...F...','.#.A.#.','a#.S.#b'],
 ['o..#M##','.#.#B##','a#.FA..','##.##x.','...S..b','o#.##..'],
 ['.a.#.b.','.#.#.#.','..ASB..','.#.#.#.','..xFy..','###.###','###M###'],
 ['..a#..b','.#.#x#.','..FS...','#A###B#','...M...'],
 ['..x.M..','.#.#B#.','a#.F.#.','..#A#..','..#S#.b','o..#..o'],
 ['#..M..#','.#.A.#.','a#x#.#b','...B...','.##.##.','..FS...'],
 ['a...#M#','.##.#B#','.x.F.A.','.#.#.#.','o..S..b','#...#.o'],
 ['aM#..b','.BA.#.','.#F.S.','...#..'],
 ['.#..a#.','..#.#..','..FS...','#.#.#.#','o.A.B.b','###M##o']
])
const stage=rows=>{
 const s=rows.join(''),w=rows[0].length
 return {rows,w,h:rows.length,s,pads:[...H.ids].filter(c=>s.includes(c)),moon:s.indexOf('M'),start:s.indexOf('S'),fish:s.indexOf('F'),warp:[s.indexOf('o'),s.lastIndexOf('o')]}
}
function transform(r,a){if(a&1)r=r.slice().reverse();if(a&2)r=r.map(v=>[...v].reverse().join(''));if(a&4)r=Array.from(r[0],(_,i)=>r.map(x=>x[i]).join(''));return r}
const deck=[],seen=new Set()
let last=-1
for(let z=0;deck.length<512&&z<24000;z++){
 let m=z%pool.length
 if(last===m)continue
 let rows=transform(pool[m],sample(97)%8),s=[...rows.join('')],w=rows[0].length
 s[s.indexOf('F')]='.'
 const pick=()=>{let t=s.map((c,i)=>c==='.'?i:-1).filter(i=>i>=0);return t[sample(t.length)]}
 s[pick()]='F'
 if(sample(173)%3===0)s[pick()]=sample(11)%2?'x':'y'
 const l=stage(rows.map((_,i)=>s.slice(i*w,(i+1)*w).join('')))
 if(seen.has(l.s))continue
 let q=H.init(l),d=H.solve(l,q)
 if(!d||d.length<11||d.length>37)continue
 for(const v of d)q=H.move(l,q,v).state
 if(!q.won||!q.fish)throw Error('invalid board')
 seen.add(l.s);last=m;deck.push([l.rows,d.length])
}
if(deck.length!==512)throw Error('not enough boards')
writeFileSync(new URL('./deck.json',import.meta.url),JSON.stringify(deck))
console.log(deck.length,'tabuleiros distintos verificados')
