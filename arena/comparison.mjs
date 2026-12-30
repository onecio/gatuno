import {key,post} from './client.mjs'
import A from '../game/art.mjs'
import H from '../game/core.mjs'

const c=document.querySelector('canvas'),ctx=c.getContext('2d')
const l=H.stage(0)
let q=H.init(l)
for(const d of [1,1,3])q=H.move(l,q,d).state
A.skyline(ctx,760,392,1)
ctx.save()
ctx.translate(439,210);ctx.rotate(-.12);ctx.translate(-261,-215)
const layer=document.createElement('canvas');layer.width=522;layer.height=430
A.drawBoard(layer.getContext('2d'),522,430,l,q,2.7,{})
ctx.drawImage(layer,0,0)
ctx.restore()
A.pen(ctx);A.cat(126,355,184,1,1)
const report=document.getElementById('report')
const cards=[...document.querySelectorAll('article')]
let id=key(),volatile=false,updating=false
try{
 const prior=localStorage.getItem('gatuno-favorite')
 if(/^[a-f0-9]{32}$/.test(prior))id=prior
 else localStorage.setItem('gatuno-favorite',id)
}catch{volatile=true}
for(const [i,card] of cards.entries()){
 const copy=card.querySelector('.copy')
 copy.insertAdjacentHTML('beforeend',`<button aria-pressed="false" aria-label="Votar na versão ${i+1}.0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-9 7 8 -1 12 7c4-8 21 0 0 14Z"/></svg><span>Minha favorita</span></button><div class="results"><span><i></i></span><b>—</b></div>`)
 copy.querySelector('button').onclick=()=>update(i+1)
}
async function update(edition){
 if(updating)return
 updating=true
 for(const el of cards)el.querySelector('button').disabled=true
 try{
   const {totals,choice}=await post({op:'vote',key:id,edition})
   const total=totals.reduce((a,b)=>a+b,0)
   for(const [i,el] of cards.entries()){
     const picked=choice===i+1,n=totals[i],fraction=total?n/total*100:0
     el.toggleAttribute('data-choice',picked)
     el.querySelector('button').setAttribute('aria-pressed',picked)
     el.querySelector('button span').textContent=picked?'Minha escolha':'Minha favorita'
     el.querySelector('.results i').style.width=fraction+'%'
     el.querySelector('.results b').textContent=n+(n===1?' voto':' votos')+' · '+Math.round(fraction)+'%'
   }
   report.textContent=(choice?'Você escolheu a '+choice+'.0. ':'')+(total===0?'Seja a primeira pessoa a votar.':total===1?'1 voto registrado.':total+' votos registrados.')+(volatile?' Seu voto vale nesta sessão.':' Vale um voto por navegador.')
 }catch{
   report.textContent=edition?'Não foi possível confirmar seu voto. Tente de novo.':'A votação está indisponível agora. As três edições continuam acessíveis.'
 }finally{
   updating=false
   for(const el of cards)el.querySelector('button').disabled=false
 }
}
update()
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
window.addEventListener('pageshow',e=>{if(e.persisted)update()})
