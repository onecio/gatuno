import {InputQueue} from './input.mjs'
import H from '../game/core.mjs'
import A from '../game/art.mjs'
import {stage,cats} from './chapter.mjs'
import {post,key,server} from './client.mjs'
import qr from '../vendor/qrcode.mjs'

const valid=s=>/^[A-HJ-NP-Z2-9]{6}$/.test(s)
const base=()=>location.origin+location.pathname
const invite=code=>base()+'?sala='+code
const share=s=>'https://wa.me/?text='+encodeURIComponent(s)
const getToken=code=>{try{return sessionStorage.getItem('gt-room-'+code)}catch{return null}}
function drawQR(el,url){
 const q=qr(0,'M')
 q.addData(url,'Byte');q.make()
 const n=q.getModuleCount()
 el.width=el.height=(n+8)*6
 const g=el.getContext('2d')
 g.fillStyle='white';g.fillRect(0,0,el.width,el.height)
 g.fillStyle='#0b1038'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))g.fillRect(24+6*j,24+6*i,6,6)
}

export function duel({$,icon,skin,portrait,play,setSound,reduce}){
 const dlg=document.createElement('dialog')
 dlg.id='race';dlg.setAttribute('aria-label','Duelo ao vivo')
 $('app').appendChild(dlg)
 const controls=`<button class="tool" id="exitRace" aria-label="Sair do duelo">${icon('close')}</button>`
 let version=0,token,state=null,page='',pending='',timer,busy=false,offset=0,retry=0,
   l,q,moves,seq,turn,dir=1,grid,feedback='',until=0,auto=new InputQueue(),anim=0,next=0,clockTick=-1
 const now=()=>Date.now()+offset
 const self=()=>state.players[state.you]
 const enemy=()=>state.players[1-state.you]
 const message=(s,ms=1800)=>{feedback=s;until=performance.now()+ms}
 const text=(id,s)=>{if($(id)&&$(id).textContent!==s)$(id).textContent=s}
 function leave(){
   if(state&&state.quit==null)post({key:token,code:state.code,op:'quit'}).catch(()=>{})
   clearTimeout(timer);version++;busy=false;state=null;page='';auto.clear();pending=''
   if(location.search.includes('sala='))history.replaceState(null,'',location.pathname)
   dlg.close();dlg.innerHTML=''
 }
 dlg.addEventListener('cancel',e=>{e.preventDefault();leave()})
 function paint(name,html){
   if(page===name)return false
   page=name
   dlg.classList.toggle('fullscreen',name.startsWith('race'))
   dlg.innerHTML=html
   if(!dlg.open)dlg.showModal()
   dlg.scrollTop=0
   $('exitRace').onclick=leave
   return true
 }
 function form(code='',err=''){
   page=''
   paint('form',`<div class="lounge">
     <div class="cut"><b>GATUNO &nbsp; / &nbsp; 1 × 1</b>${controls}</div>
     <h2>${code?'Aceita o duelo?':'Duelo ao vivo'}</h2>
     <div class="vs"><canvas id="one"></canvas><b>VS</b><canvas id="two"></canvas></div>
     <p>Grave os ecos nas patas coloridas.<br>Vence quem pegar o peixe e a Lua primeiro.</p>
     ${code?'':'<button class="primary wide" id="host">'+icon('time')+'Criar sala</button>'}
     <form id="connect"><label for="code">${code?'Código do convite':'Ou entre com o código de um amigo'}</label>
     <div><input maxlength="6" id="code" value="${code}" placeholder="ABC123" autocapitalize="characters" autocomplete="off" spellcheck="false" required><button class="plain" id="join">Entrar</button></div></form>
     <div id="lobbyNote" role="status"></div>
     ${code?'<button id="another" class="soft">Criar outra sala</button>':''}
   </div>`)
   portrait($('one'),skin());portrait($('two'),skin()===1?0:1,-1)
   text('lobbyNote',err)
   if($('host'))$('host').onclick=()=>enter('create','')
   if($('another'))$('another').onclick=()=>form()
   $('code').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')
   $('connect').onsubmit=e=>{
     e.preventDefault()
     const c=$('code').value.toUpperCase()
     if(!valid(c))return text('lobbyNote','Confira o código de seis caracteres.')
     enter('join',c)
   }
 }
 async function enter(op,code){
   if(busy)return
   const v=++version
   busy=true;state=null;pending='';retry=0;turn=0;seq=0
   setSound();play('button');text('lobbyNote','Conectando…')
   token=(code&&getToken(code))||key()
   const sent=Date.now()
   try{
     const data=await post({key:token,skin:skin(),code,op})
     if(v!==version)return
     try{sessionStorage.setItem('gt-room-'+data.code,token)}catch{}
     history.replaceState(null,'',invite(data.code))
     offset=data.now-(sent+Date.now())/2
     busy=false
     show(data);schedule()
   }catch(e){
     if(v!==version)return
     busy=false
     text('lobbyNote',e.status?e.message:'Não consegui conectar. Confira a internet e tente de novo.')
     if(!e.status&&location.hostname==='onecio.github.io'){
       const a=document.createElement('a')
       a.href=server+'/arena.html'+(code?'?sala='+code:'');a.textContent='Abrir na conexão alternativa'
       $('lobbyNote').append(document.createElement('br'),a)
     }
   }
 }
 function schedule(wait){
   clearTimeout(timer)
   if(!state||busy||state.quit!=null)return
   const active=state.start&&state.result==null
   const changed=active&&seq>self().seq
   timer=setTimeout(sync,wait??(pending||changed?20:document.hidden?2200:active?470:1100))
 }
 function action(op){pending=op;schedule(0)}
 async function sync(){
   if(!state||busy)return
   const v=version
   const op=pending||((state.start&&state.result==null&&seq>self().seq)?'play':'poll')
   const msg={op,key:token,round:state.round,code:state.code,...(op==='play'?{seq,moves:[...moves]}:{})}
   busy=true;pending=''
   const sent=Date.now()
   try{
     const data=await post(msg)
     if(v!==version)return
     const elapsed=Date.now()-sent
     if(elapsed<1600&&(!state.start||state.start>now()))offset=data.now-(sent+Date.now())/2
     retry=0;busy=false;show(data);schedule()
   }catch(e){
     if(v!==version)return
     busy=false
     if([400,401,403,410].includes(e.status)){
       state=null;history.replaceState(null,'',location.pathname);form('',e.message);return
     }
     if(e.status===422){restore(self());message(e.message)}
     if(op==='ready'||op==='again')pending=op
     retry++
     text('lobbyNote','Reconectando…')
     schedule(Math.min(5000,400*retry))
   }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(0)})
 function show(data){
   state=data
   const me=self(),them=enemy(),k=state.round
   if(data.quit!=null&&data.result==null){
     paint('ended',`<div class="lounge"><div class="cut"><b>Sala ${state.code}</b>${controls}</div><h2>Sala encerrada</h2><p>Um jogador saiu do telhado.</p><button class="primary" id="newRoom">Novo duelo</button></div>`)
     $('newRoom').onclick=()=>{leave();form()};return
   }
   if(data.result!=null)return result()
   if(!them){
     if(paint('wait',`<div class="lounge"><div class="cut"><b>CHAME UM AMIGO</b>${controls}</div>
       <h2>Seu código</h2><div class="ticket"><canvas id="qr" aria-label="QR Code do convite"></canvas><div><strong>${data.code}</strong><small>Válido por 20 minutos</small></div></div>
       <div class="send"><a href="${share('🐈‍⬛ Uma Lua para dois. Duelo no GATUNO? Entre na sala '+data.code+' e aperte Pronto. '+invite(data.code))}" rel="noopener noreferrer" target="_blank">${icon('wa')}WhatsApp</a>
       <button id="copyRoom" class="plain" aria-label="Copiar link">${icon('copyIcon')}</button></div><div id="copied"></div>
       <div class="pulse" id="lobbyNote" role="status"></div></div>`)){
       drawQR($('qr'),invite(data.code))
       $('copyRoom').onclick=async()=>{
         try{await navigator.clipboard.writeText(invite(data.code));text('copied','Link copiado!')}
         catch{text('copied',invite(data.code))}
       }
     }
     text('lobbyNote','Aguardando seu rival…');return
   }
   if(!data.start){
     if(paint('ready',`<div class="lounge"><div class="cut"><b>SALA ${data.code}</b>${controls}</div>
       <h2>Rival na área!</h2><div class="vs"><canvas id="one"></canvas><b>VS</b><canvas id="two"></canvas></div>
       <strong>${cats[me.skin].name} (você) × ${cats[them.skin].name}</strong>
       <p>Pise na pata azul. Quando o tempo voltar, use a seta turquesa para saltar. Leve o peixe até a Lua antes do rival.</p>
       <button class="primary wide" id="ready">Pronto!</button>
       <div id="lobbyNote" role="status"></div></div>`)){
       portrait($('one'),me.skin);portrait($('two'),them.skin,-1);play('mau')
       $('ready').onclick=()=>{$('ready').disabled=true;play('lock');action('ready')}
     }
     $('ready').disabled=me.ready
     text('ready',me.ready?'Tudo pronto!':'Pronto!')
     text('lobbyNote',me.ready?'Aguardando o outro jogador…':them.ready?'Rival pronto. Sua vez!':'A corrida começa quando ambos confirmarem.')
     return
   }
   if(turn!==k){
     turn=k;l=stage(data.k);restore(me);clockTick=-1;board()
   }
 }
 function restore(me){
   q=H.init(l);moves=[...me.moves];seq=me.seq;dir=1;next=0;anim=0;auto.clear();until=0
   for(const d of moves)q=H.move(l,q,d).state
 }
 function result(){
   const draw=state.result==='clock',win=state.result===state.you,ms=state.finish-state.start
   const me=self(),them=enemy(),time=(ms/1000).toFixed(2).replace('.',',')+' s'
   const outcome=draw?'Tempo esgotado':win?'Lua no bolso!':'Foi por pouco!'
   const phrase=draw?'Ninguém levou a Lua em dois minutos.':(win?'Você venceu':'Seu rival venceu')+' em '+time+' com '+state.players[state.result].steps+' passos.'
   const url=base()
   if(paint('end'+turn,`<div class="lounge finish"><div class="cut"><b>RODADA ${state.round} &nbsp; / &nbsp; ${stage(state.k).name}</b>${controls}</div>
     <h2>${outcome}</h2><div class="vs"><canvas id="one"></canvas><b>${me.points} × ${them.points}</b><canvas id="two"></canvas></div>
     <strong>Você &nbsp; × &nbsp; Rival</strong><p>${phrase}</p>
     <button class="primary wide" id="again">${icon('reset')}Revanche</button>
     <div id="lobbyNote" role="status"></div>
     <div class="send"><a target="_blank" rel="noopener noreferrer" href="${share('🌙 GATUNO 3.0 — '+(win?'Roubei a Lua em '+time+'! ':'')+'Placar '+me.points+' × '+them.points+'. Quem me desafia? '+url)}">${icon('wa')}Compartilhar placar</a></div>
     <button id="out" class="soft">Voltar ao início</button></div>`)){
     portrait($('one'),me.skin);portrait($('two'),them.skin,-1)
     play(win?'coins':'mau')
     $('again').onclick=()=>{$('again').disabled=true;action('again')}
     $('out').onclick=leave
   }
   const quit=state.quit!=null
   $('again').disabled=me.again||quit
   text('lobbyNote',quit?'Sala encerrada.':me.again?'Esperando a resposta do rival…':them.again?'Rival pediu revanche!':'Nova fase, mesmo placar.')
 }
 function board(){
   paint('race'+turn,`<div class="track">
     <div class="cut"><div><b>RODADA ${turn} &nbsp; / &nbsp; ${state.code}</b><strong>${l.name}</strong></div>
     <time id="raceClock"></time>${controls}</div>
     <div class="scores"><div><canvas id="myCat"></canvas><span>Você · ${self().points}</span><strong id="mine"></strong></div><div><canvas id="otherCat"></canvas><span>Rival · ${enemy().points}</span><strong id="other"></strong></div></div>
     <div id="raceWell"><canvas tabindex="0" role="application" id="liveBoard" aria-label="Use as setas, toque ou deslize para mover"></canvas><strong id="go"></strong></div>
     <div id="raceMsg" role="status"></div>
     <div class="pads"><button id="raceUndo">${icon('undo')}Desfazer</button><button id="raceWait">${icon('pause')}Esperar</button><button id="raceReset">${icon('reset')}Reiniciar</button></div>
   </div>`)
   portrait($('myCat'),self().skin);portrait($('otherCat'),enemy().skin,-1)
   const cv=$('liveBoard')
   cv.focus({preventScroll:true})
   let tap=null
   cv.onpointerdown=e=>{if(enabled()){tap=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}}
   cv.onpointercancel=()=>tap=null
   cv.onpointerup=e=>{
     if(!tap||!grid)return
     const dx=e.clientX-tap[0],dy=e.clientY-tap[1];tap=null
     if(Math.hypot(dx,dy)>Math.max(18,grid.z*.35))return input(Math.abs(dx)>Math.abs(dy)?dx>0?0:1:dy>0?2:3)
     const r=cv.getBoundingClientRect(),i=grid.at(e.clientX-r.left,e.clientY-r.top)
     if(i<0||l.s[i]==='#')return message('Escolha um telhado vizinho.')
     const p=H.here(q),x=i%l.w-p%l.w,y=Math.floor(i/l.w)-Math.floor(p/l.w)
     if(x*y)return message('Toque em linha reta ou deslize o dedo.')
     input(x?x>0?0:1:y?y>0?2:3:4,Math.max(1,Math.abs(x+y)))
   }
   $('raceUndo').onclick=()=>reset(true)
   $('raceWait').onclick=()=>input(4)
   $('raceReset').onclick=()=>reset(false)
   const v=version
   function frame(t){
     if(v!==version||$('liveBoard')!==cv)return
     requestAnimationFrame(frame)
     const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight,c=cv.getContext('2d')
     if(!w||!h)return
     if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){
       cv.width=Math.round(w*d);cv.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)
     }
     if(auto.length&&t>=next&&enabled())step(auto.take(),t)
     const them=enemy(),elapsed=now()-state.start,left=Math.max(0,Math.ceil((120000-elapsed)/1000))
     const remain=Math.ceil(-elapsed/1000)
     if(remain>=0&&clockTick!==remain){play(remain?'button':'coins',1.3);clockTick=remain}
     $('go').hidden=elapsed>=520
     text('go',remain>0?String(remain):'Já!')
     text('raceClock',elapsed<0?'2:00':Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
     const stats=(n,f,p)=>n+(n===1?' passo · ':' passos · ')+p+'/'+l.pads.length+' '+(f?'🐟':'○')
     text('mine',stats(moves.length,q.fish,q.rs.length));text('other',stats(them.steps,them.fish,them.paws))
     text('raceMsg',retry?'Reconectando…':q.won||!left?'Confirmando o resultado…':t<until?feedback:goal())
     grid=A.drawBoard(c,w,h,l,q,reduce?2:t*.001,{dir,skin:self().skin,rival:them.pos,anim:!reduce&&anim&&t<anim+103?{k:(t-anim)/103}:null})
   }
   requestAnimationFrame(frame)
 }
 function goal(){
   if(!q.rs.length&&l.k===9)return 'Vá duas casas à esquerda até a pata azul.'
   if(!q.fish&&l.k===9&&H.here(q)===l.start)return 'Salte na seta à direita e vire à esquerda para pegar o peixe.'
   if(q.rs.length<l.pads.length)return 'Grave os ecos nas patas. O círculo rosa mostra o rival.'
   if(!q.fish)return 'Pegue o peixe antes da Lua.'
   return 'Corra para a Lua! Use Esperar se a trava estiver fechada.'
 }
 function enabled(){return state&&state.start&&now()>=state.start&&now()<state.start+120000&&state.result==null&&!q.won}
 function input(d,n=1,keyboard=false){
   if(!enabled())return
   auto.add(d,n,keyboard)
   if(performance.now()>=next)step(auto.take(),performance.now())
 }
 function reset(undo){
   if(!enabled()||!moves.length)return
   moves=undo?moves.slice(0,-1):[];q=H.init(l);auto.clear();anim=0;until=0
   for(const d of moves)q=H.move(l,q,d).state
   seq++;play('button');schedule(0)
 }
 function step({d,gesture},t){
   if(moves.length>=180){auto.clear();return message('Limite de passos. Reinicie a rota.')}
   const r=H.move(l,q,d)
   if(r.error||r.state.won&&!r.state.fish){
     play('bonk');auto.clear()
     return message(r.error?({wall:'Sem piso. Tente outra direção.',laser:'Feixe vermelho! Espere um turno.',early:'Seu eco está a caminho. Use Esperar.',soon:'Espere o último eco.'}[r.error]||'Pise nas patas para abrir as travas.'):'Falta o peixe! Volte e pegue-o.')
   }
   if(d<2)dir=d?-1:1
   q=r.state;moves.push(d);seq++;anim=t;next=t+117;until=0
   if(r.save||r.warp)auto.stop(gesture)
   if(r.save){play('rewind',2.6);message('Eco gravado! Você voltou ao início.',650)}
   else play(r.take?'fish':r.warp?'mau':d===4?'button':'step')
   schedule(q.won?0:35)
 }
 const keys={arrowleft:1,arrowright:0,arrowup:3,arrowdown:2,w:3,a:1,s:2,d:0,' ':4}
 dlg.onkeydown=e=>{
   if(!page.startsWith('race')||e.ctrlKey||e.metaKey||e.altKey)return
   const k=e.key.toLowerCase()
   if(k in keys){e.preventDefault();if(!e.repeat||!auto.length)input(keys[k],1,true)}
   else if(k==='z'||k==='r'){e.preventDefault();reset(k==='z')}
 }
 $('live').onclick=()=>{setSound();play('button');form()}
 const params=new URLSearchParams(location.search),code=params.get('sala')?.toUpperCase()
 if(code&&!params.has('d')){
   if(valid(code)){form(code);if(getToken(code))enter('join',code)}
   else form('','Este convite é inválido. Confira o código.')
 }
}
