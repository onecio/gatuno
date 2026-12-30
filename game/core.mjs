'use strict';
const Heist=(()=>{
const defs=[
["Dois de mim",["##M##","##A##","..F..",".#.#.","a.S.."]],
["Por um bigode",["..a##",".####","F.SAM",".#.##","...##"]],
["Passo em falso",["#...a#","#x##.#","#S#.F.","#.#x#.","#.A.M#"]],
["Um gato a mais",["###M###","###B###","#..F..#","#.#.#.#","a..S.A.","##.###b"]],
["Na ponta das patas",["##M##..","##B##x.","..F..A.","y#.#.#b",".#.###.","a..S..."]],
["O beco dobrado",["M##..Fa","B##x###","..#o#..","#.#.#.b","o.A.S.."]],
["Sumiço duplo",["..a#.#M",".##.F#B","x#o#...",".#.#y#.",".S.A.#o","##.##.b"]],
["A hora azul",["##M#..c","##C#x##","a..B.##","##x#o..","F..S.#.",".##A##y","..o...b"]],
["A última Lua",["c..#M#o","##y#C#.","b#B#..x",".A..#.#","x#.#F..","...S##.","o##..ya"]]
];
let ids='abc', D=[[1,0],[-1,0],[0,1],[0,-1],[0,0]];
function stage(k,levels=defs){let [name,rows]=levels[k],w=rows[0].length,h=rows.length;
 if(rows.some(r=>r.length!=w))throw Error('map '+k)
 let s=rows.join(''),pads=[...ids].filter(c=>s.includes(c));
 return {k,name,rows,w,h,s,pads,moon:s.indexOf('M'),start:s.indexOf('S'),fish:s.indexOf('F'),warp:[s.indexOf('o'),s.lastIndexOf('o')]}}
const init=L=>({path:[L.start],rs:[],fish:false,total:0,won:false});
const ticks=q=>q.path.length-1;
const here=q=>q.path[q.path.length-1];
const record=(q,c)=>q.rs.find(r=>r.id===c.toLowerCase());
function gate(q,c,t=ticks(q)+1){let r=record(q,c);return !!r&&t>=r.path.length-1}
function hazard(c,t){return c==='x'&&t%2===1||c==='y'&&t%2===0}
function near(L,p,d){let x=p%L.w+d[0],y=Math.floor(p/L.w)+d[1];return x<0||y<0||x>=L.w||y>=L.h?-1:y*L.w+x}
function target(L,q,c){return ids.includes(c)&&!record(q,c)}
function check(L,q,i,t){
 let c=L.s[i];if(!c||c==='#')return 'wall';
 if('ABC'.includes(c)&&!gate(q,c,t))return record(q,c)?'early':'key'+c.toLowerCase();
 if(hazard(c,t))return 'laser';
 if(c==='M'&&(!L.pads.every(id=>gate(q,id,t))))return q.rs.length<L.pads.length?'locked':'soon';
 return ''
}
const land=(L,p,raw)=>{
 if(raw===p)return raw
 if(L.s[raw]==='o')return L.warp[1-L.warp.indexOf(raw)]
 const spring='><v^'.indexOf(L.s[raw])
 return spring<0?raw:near(L,near(L,raw,D[spring]),D[spring])
}
function move(L,q,di){
 if(q.won)return {error:'done'};
 let p=here(q),to=near(L,p,D[di]),t=ticks(q)+1;
 let error=di===4?'':check(L,q,to,t);
 if(error)return {error};
 let i=land(L,p,to),c=L.s[i],take=c==='F'&&!q.fish;
 let a={path:[...q.path,i],rs:q.rs,fish:q.fish||take,total:q.total+1,won:c==='M'};
 let save=target(L,q,c);
 if(save){a.rs=[...q.rs,{id:c,path:a.path}];a.path=[L.start]}
 return {state:a,from:p,to:i,raw:to,save:save?c:null,take,di,warp:to!==i}
}
function search(L,q){
 let p=here(q),t0=ticks(q),limit=Math.max(0,...q.rs.map(r=>r.path.length-1));
 let queue=[{p,dirs:[],fish:q.fish}],seen=new Set,options=[],found=new Set;
 for(let z=0;z<queue.length;z++){
   const e=queue[z],t=t0+e.dirs.length,key=e.p+':'+Math.min(t,limit)+':'+(t%2)+':'+e.fish;
   if(seen.has(key))continue;seen.add(key);
   let c=L.s[e.p];
   if(e.dirs.length&&(target(L,q,c)||c==='M')){
    let label=c+e.fish;if(!found.has(label)){found.add(label);options.push(e)}continue
   }
   for(let d of [4,0,1,2,3]){
    let raw=near(L,e.p,D[d]);if(d!==4&&check(L,q,raw,t+1))continue;
    let i=land(L,e.p,raw);
    queue.push({p:i,dirs:[...e.dirs,d],fish:e.fish||i===L.fish})
   }
 }
 return options
}
function solve(L,q,need=true){
 if(q.won)return !need||q.fish?[]:null;
 let best=null;
 for(const o of search(L,q)){
  if(best&&best.length<=o.dirs.length)continue;
  let s=q;for(let d of o.dirs)s=move(L,s,d).state;
  let tail=solve(L,s,need);
  if(tail!==null&&(!best||best.length>tail.length+o.dirs.length))best=o.dirs.concat(tail)
 }
 return best
}
return {defs,stage,init,gate,record,here,ticks,near,check,move,solve,ids,D,hazard}
})();
export default Heist;
