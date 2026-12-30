import {mount} from '../game/play.mjs'
import A from '../game/art.mjs'
import {levels,stage,cats} from './chapter.mjs'
import {duel} from './duel.mjs'

function portrait(el,id,dir=1){
 const g=el.getContext('2d')
 el.width=228;el.height=210
 A.pen(g);A.cat(114+dir*10,192,179,1,dir,null,0,false,id)
}
function create(env){
 const {$,icon,read,write,setSound,play,modal,head,close,nDone}=env
 let prior=0,latest=0
 const skin=()=>{const i=read('skin',0);return Number.isInteger(i)&&cats[i]?.need<=nDone()?i:0}
 function refresh(){
   const id=skin()
   $('crewName').textContent=cats[id].name
   $('crewCount').textContent=cats.filter(c=>nDone()>=c.need).length+'/5 gatos'
   portrait($('profile'),id)
 }
 function select(id){
   write('skin',id)
   play('meow',1+id*.12)
   refresh()
 }
 function wardrobe(){
   setSound();play('button')
   const count=nDone()
   modal('crew',head('Bando do eclipse')+`<h2>Escolha seu gato</h2><p>Cada nova Lua na história conta. Todos os gatos correm na mesma velocidade.</p>
   <div class="wardrobe">${cats.map(({name,need,trait},i)=>{
     const locked=count<need
     return `<button data-cat="${i}" aria-pressed="${i===skin()}" ${locked?'disabled':''}><canvas aria-hidden="true"></canvas><span>${name}<small>${locked?'Conquiste '+need+(need===1?' Lua':' luas'):trait}</small></span>${locked?icon('lock'):i===skin()?icon('paw'):'Usar'}</button>`
   }).join('')}</div>`)
   document.querySelectorAll('[data-cat]').forEach(b=>{
     const i=Number(b.dataset.cat)
     portrait(b.querySelector('canvas'),i)
     b.onclick=()=>{if(nDone()>=cats[i].need){select(i);close()}}
   })
 }
 return {
   skin,refresh,
   beforeWin(){prior=nDone()},
   unlock(){
     latest=cats.findIndex(c=>c.need>prior&&c.need<=nDone())
     return latest>0?`<button id="equip">${icon('paw')} ${cats[latest].name} chegou! Usar agora</button>`:''
   },
   equip(){if(latest>0){select(latest);$('equip').textContent=cats[latest].name+' entrou no bando!';$('equip').disabled=true}},
   init(){
     $('crew').onclick=wardrobe
     duel({...env,skin,portrait})
   }
 }
}
mount({levels,stage,create})
