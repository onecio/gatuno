import {endpoint} from '../arena/client.mjs'
import {board,dayAt,valid,add,nickname,verify} from './daily.mjs'
const clean=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const short=d=>d.slice(8)+'/'+d.slice(5,7)
const random=()=>Math.floor(Math.random()*92160)
const shareUrl=(day,id='')=>{
 const u=new URL(location.pathname,location.origin)
 u.searchParams.set('d',day)
 if(id)u.searchParams.set('r',id)
 return u.href
}
const wa=text=>'https://wa.me/?text='+encodeURIComponent(text)
const range=n=>Array.from({length:n},(_,i)=>i)
export function league({$,icon,read,write,setSound,play,modal,head,home,start,close,isOpen,running,getStage,say,restore}){
 let player=read('device','')
 if(!/^[a-f0-9]{32}$/.test(player)){
   player=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
   write('device',player)
 }
 let alias=read('name',null)
 if(!nickname(alias)){alias=random();write('name',alias)}
 const params=new URL(location.href).searchParams,initial=params.get('d')
 let currentCard=null,day=dayAt(),rival=null,snapshot=null,result=null,serverBias=0,submitted=false,seq=0,posting=false,error='',completed=false
 const today=()=>dayAt(Date.now()+serverBias)
 const clickable=(id,fn)=>{if($(id))$(id).onclick=fn}
 const show=(mode,html)=>{modal(mode,'<div class="league">'+html+'</div>');tick()}
 const button=(id,txt,style='plain',symbol='')=>'<button id="'+id+'" class="'+style+'">'+(symbol?icon(symbol):'')+txt+'</button>'
 const newGoal=()=>{day=today();rival=null;snapshot=null;result=null;submitted=false;error=''}
 const banner=()=>'<div class="target">'+icon('time')+'<span>'+clean(rival.alias)+'<b>'+rival.steps+' passos</b></span></div>'
 function tick(){
   if(!$('dayLabel'))return
   const d=today(),end=Date.parse(add(d,1)+'T03:00:00Z'),sec=Math.max(0,Math.ceil((end-Date.now()-serverBias)/1000))
   const remain=[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(n=>String(n).padStart(2,'0')).join(':')
   $('dayLabel').textContent=(read('wonDay','')===d?'Concluído · ':'Vira em ')+remain
   if($('resetTime'))$('resetTime').textContent=remain
   if($('todayState')&&day!==d)$('todayState').textContent='O dia virou. O treino continua disponível.'
 }
 async function request(d,id,run){
   const u=new URL('/api/daily',location.origin);u.searchParams.set('d',d);if(id)u.searchParams.set('r',id)
   const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),9000)
   try{
     const r=location.hostname==='onecio.github.io'
       ?await fetch(endpoint(),{method:'POST',body:JSON.stringify({op:'daily',key:player,d,r:id,run}),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:ac.signal})
       :await fetch(u,{headers:{'X-Gatuno-Player':player,...(run?{'Content-Type':'application/json'}:{})},
       method:run?'POST':'GET',body:run?JSON.stringify(run):undefined,cache:'no-store',signal:ac.signal})
     const data=await r.json()
     if(!r.ok||!data.daily)throw Object.assign(new Error(data.error||'Ranking indisponível.'),{code:r.status})
     serverBias=data.now-Date.now()
     if(data.day===data.today&&data.daily.me)write('wonDay',data.day)
     return data
   }finally{clearTimeout(timer)}
 }
 function released(){
   seq++
   if(completed&&params.has('d'))window.history.replaceState(null,'',location.pathname)
   newGoal()
 }
 function init(){
   completed=true;tick();setInterval(tick,1000)
   $('dailyBtn').onclick=()=>{newGoal();openDay()}
   $('rankBtn').onclick=()=>{newGoal();openRanking(today())}
   if(params.has('d')){
      if(initial==='hoje')return openDay('',false)
      if(valid(initial)&&initial<=today()&&initial>=add(today(),-30)){
        day=initial
        openDay(params.get('r')||'',false)
      }else invalid()
   }
 }
 function invalid(){
   show('expired',head('Convite')+'<h2>Esse golpe já passou</h2><p>Os convites duram 30 dias. Um novo telhado já espera por você.</p>'+button('now','Desafio de hoje','primary','calendar'))
   clickable('now',()=>{newGoal();openDay()})
 }
 function startDaily(){seq++;start(-1)}
 function invite(){
   const link=shareUrl(today())
   window.open(wa('🐈‍⬛ Aposto que você não consegue roubar a Lua em menos passos que eu. Pegue o peixe e me mande seu resultado!\n'+link),'_blank','noopener,noreferrer')
 }
 function shareBlock(mark,d=day){
   const tag=mark?.id?mark:null,link=shareUrl(d,tag?.id)
   currentCard={link,d,tag:tag?{...tag,perfect:tag.steps===board(d).par}:null}
   const text=tag?'🐈‍⬛ GATUNO • '+short(d)+'\n'+tag.alias+' roubou a Lua e o peixe em '+tag.steps+' passos. '+(tag.steps===board(d).par?'É a rota perfeita. Você também consegue?':'Consegue fazer melhor?')+'\n'+link:
    '🐈‍⬛ GATUNO • '+short(d)+'\nUma Lua, um peixe e um gato que volta no tempo. Quem resolve em menos passos?\n'+link
   return '<div class="send"><a class="wa" aria-label="Desafiar pelo WhatsApp" target="_blank" rel="noreferrer noopener" href="'+clean(wa(text))+'">'+icon('wa')+'Desafiar pelo WhatsApp</a><button class="plain" id="copyDuel" data-link="'+clean(link)+'" title="Copiar link" aria-label="Copiar link">'+icon('copyIcon')+'</button></div><button id="cardBtn">Baixar cartão para o Status</button><div id="feedback" role="status"></div>'
 }
 function copyAction(){
   const card=currentCard
   clickable('cardBtn',async()=>{
      let btn=$('cardBtn');btn.disabled=true;btn.textContent='Preparando cartão…'
      try{
       const {saveCard}=await import('./card.mjs')
       await saveCard(card.link,card.d,card.tag)
       btn.textContent='Baixar novamente'
      }catch{btn.textContent='Tentar baixar novamente'}
      btn.disabled=false
   })
   clickable('copyDuel',async()=>{
   const link=$('copyDuel').dataset.link,box=$('feedback')
   try{await navigator.clipboard.writeText(link);box.textContent='Link copiado!'}catch{box.innerHTML='<input readonly aria-label="Link do desafio" value="'+clean(link)+'">';box.firstElementChild.select()}
 })}
 function weekLine(s){
   if(!s)return ''
   const days=s.week.map((yes,i)=>{
     let d=add(s.today,i-6),lab=['D','S','T','Q','Q','S','S'][new Date(d).getUTCDay()]
     return '<i class="'+(yes?'lit ':'')+(i===6?'latest':'')+'" title="'+short(d)+(yes?' · concluído':'')+'">'+(yes?icon('paw'):lab)+'</i>'
   }).join('')
   return '<div class="week"><strong>'+icon('fire')+s.streak+(s.streak===1?' dia':' dias')+'</strong><div>'+days+'</div></div>'
 }
 function pregame(s,fail=false,missing=false){
   const l=board(day),past=day!==today(),rec=s?.daily?.me
   let html=head(past?'Arquivo · '+short(day):'Desafio diário · '+short(day))+
     '<h2>'+(rival?'Duelo no telhado':past?'Viagem no tempo':'O golpe do dia')+'</h2>'
   if(rival)html+=banner()
   else if(rec)html+='<div class="own">'+icon('cup')+' Recorde · '+rec.steps+' passos · '+rec.place+'º lugar</div>'
   html+='<div class="mission">'+icon('fish')+'<div>Leve o peixe até a Lua.<small>Pise '+(l.pads.length>1?'nas patas coloridas':'na pata azul')+' para criar '+l.pads.length+(l.pads.length===1?' eco.':' ecos.')+' Quem usar menos passos vence.</small></div></div>'
   if(missing)html+='<p class="small">Marca não encontrada. O tabuleiro está disponível.</p>'
   if(fail)html+='<p class="small">O placar está fora do ar. Você pode jogar e tentar enviar no fim.</p>'
   html+=weekLine(s)
   html+='<div class="dActions">'+button('take',rival?'Aceitar duelo':past?'Jogar de novo':rec?'Melhorar marca':'Jogar agora','primary','paw')+button('seeRank','Ranking','plain','cup')+'</div>'+
   '<p class="small" id="todayState">'+(past?'Duelo de outro dia. O resultado vale só para você.':'Próxima Lua em <b id="resetTime"></b> · horário de Brasília')+'</p>'+shareBlock(rec)
   const pending=read('pending',null)
   const unsent=!past&&pending?.day===day&&verify(day,pending.moves)
   if(unsent&&(!rec||rec.steps>unsent.steps))html+=button('prev','Recuperar rota de '+unsent.steps+' passos','link')
   if(past)html+=button('now','Jogar o desafio de hoje','link')
   show('brief',html);copyAction()
   clickable('prev',()=>{startDaily();restore(pending.moves)})
   clickable('take',startDaily);clickable('seeRank',()=>openRanking(day));clickable('now',()=>{newGoal();openDay()})
 }
 async function openDay(id='',sound=true){
   if(sound){setSound();play('button')}
   const n=++seq
   if(id)show('brief',head('Convite · '+short(day))+'<h2>Duelo no telhado</h2><p>Conferindo a marca do rival…</p>')
   else pregame(snapshot)
   try{
     const data=await request(day,id)
     if(n!==seq||isOpen()!=='brief')return
     snapshot=data;rival=data.rival
     pregame(data,false,!!id&&!rival)
   }catch(e){
     if(n!==seq||isOpen()!=='brief')return
     if(e.code===410)return invalid()
     pregame(null,true,!!id)
   }
 }
 function prepare(l){
   const active=l.k===-1
   $('hintBtn').innerHTML=active?icon('cup')+'Ranking':icon('info')+'Dica'
   $('hintBtn').title=active?'Ranking do dia':'Ver próximo passo (H)'
   $('back').innerHTML=icon(active?'home':'map')
   $('back').title=active?'Menu do desafio':'Escolher fase';$('back').setAttribute('aria-label',$('back').title)
   $('rivalBar').hidden=!active||!rival
   if(!active)return
   result=null;submitted=false;error=''
   $('levelName').textContent=rival?'Duelo no telhado':'O golpe do dia'
   $('level').textContent=(day===today()?'Desafio diário':'Revanche')+' · '+short(day)
   if(rival)$('rivalBar').textContent=rival.alias+' · '+rival.steps+' passos'
 }
 function menu(){
   show('gameMenu',head('Desafio · '+short(day))+'<h2>Fuga planejada?</h2>'+button('resume','Continuar','primary','paw')+'<div class="pair">'+button('score','Ranking','plain','cup')+button('leave','Início','plain','home')+'</div>')
   clickable('resume',close);clickable('score',()=>openRanking(day));clickable('leave',home)
 }
 function finish(q,moves){
   result={day,moves,fish:q.fish,steps:q.total,par:getStage().par}
   submitted=false;error=''
   if(q.fish&&day===today()&&moves.length<=256){
     const prev=read('pending',null)
     if(prev?.day!==day||!verify(day,prev.moves)||moves.length<=prev.moves.length)write('pending',{day,moves})
   }
 }
 async function submit(){
   if(!result||posting)return
   const current=result
   posting=true;error=''
   const btn=$('submit')
   if(btn){btn.textContent='Validando a rota…';btn.disabled=true}
   try{
     const data=await request(current.day,rival?.id,{day:current.day,moves:current.moves,alias})
     if(current!==result)return
     snapshot=data;submitted=true;play('coins');if((read('pending',null)?.moves?.length??0)>=data.daily.me.steps)write('pending',null)
   }catch(e){if(current===result)error=e.code?e.message:'Conexão interrompida. Sua rota está salva. Tente de novo.'}
   finally{
     posting=false
     if(isOpen()==='win'&&result===current)victory()
   }
 }
 function victory(){
   if(!result)return
   const r=result,me=snapshot?.daily?.me,past=r.day!==today(),can=r.fish&&r.steps<=256&&!past
   const diff=rival?rival.steps-r.steps:0
   let title=!r.fish?'Faltou o peixe!':rival?(diff>0?'Você venceu!':diff===0?'Empate!':'Quase lá!'):r.steps===r.par?'Golpe perfeito!':'Lua no bolso!'
   let desc=r.steps+' passos · meta de '+r.par
   if(rival&&r.fish)desc=clean(rival.alias)+' fez '+rival.steps+'. Você fez '+r.steps+'.'
   let html=head('Desafio · '+short(r.day))+'<h2>'+title+'</h2><p>'+desc+'</p>'
   if(!r.fish)html+='<p>Leve o peixe junto para entrar no ranking.</p>'
   else if(past)html+='<p>O placar deste dia já fechou. A revanche continua valendo entre vocês.</p>'
   else if(r.steps>256)html+='<p>Complete em até 256 movimentos para pontuar.</p>'
   if(can&&!submitted){
     html+='<div class="identity"><div><small>Seu apelido</small><b id="chosen">'+clean(nickname(alias))+'</b></div><button class="tool" id="reroll" aria-label="Sortear outro apelido" title="Sortear outro apelido">'+icon('dice')+'</button></div>'+
     button('submit',posting?'Validando…':me?'Conferir minha marca':'Entrar no ranking','primary full','cup')+
     '<p class="small">O placar mostra seu apelido e seu resultado. Vale a melhor rota deste navegador.</p>'
   }
   if(error)html+='<p role="alert">'+clean(error)+'</p>'
   if(can&&submitted&&me){
     html+='<div class="own">'+icon('cup')+me.place+'º lugar · '+me.steps+' passos · '+me.points+' pts</div><p class="small">'+clean(me.alias)+(me.steps<r.steps?' · Mantida sua melhor marca.':' · Rota confirmada!')+'</p>'+weekLine(snapshot)
   }
   html+='<div class="dActions">'+button('retryDaily',rival?'Revanche':'Repetir',can?'plain':'primary','reset')+button('seeRank','Ranking','plain','cup')+'</div>'
   if(can&&!submitted&&!me)html+='<p class="small">Entre no ranking para incluir sua marca no convite.</p>'
   html+=shareBlock(me)+button('leave','Voltar ao início','link')
   show('win',html);clickable('close',home)
   if(posting&&$('submit'))$('submit').disabled=true
   clickable('reroll',()=>{alias=random();write('name',alias);$('chosen').textContent=nickname(alias);play('button')})
   clickable('submit',submit);clickable('retryDaily',()=>start(-1,true));clickable('seeRank',()=>openRanking(day));clickable('leave',home);copyAction()
 }
 function list(s,weekly=false){
   const b=weekly?s.weekly:s.daily
   const row=r=>'<li class="'+(r.mine?'mine':'')+'"><strong>'+r.place+'º</strong><span>'+clean(r.alias)+(r.mine?' <em>você</em>':'')+'</span><b>'+ (weekly?r.points+' pts':r.steps+' passos')+'</b></li>'
   let html=head('Classificação')+'<h2>Ranking</h2><div class="tabs"><button id="dayTab" aria-pressed="'+!weekly+'">'+short(s.day)+'</button><button id="weekTab" aria-pressed="'+weekly+'">Últimos 7 dias</button></div>'
   if(b.entries.length){
     html+='<ol class="ranks">'+b.entries.map(row).join('')+'</ol>'
     if(b.me&&!b.entries.some(r=>r.mine))html+='<ol class="ranks me">'+row(b.me)+'</ol>'
   }else html+='<div class="empty">'+icon('cup')+'<b>O pódio está livre.</b>Seja a primeira pessoa a registrar uma rota.</div>'
   html+='<p class="small">'+(weekly?'Sua melhor rota de cada dia vale até 100 pontos. Cada passo extra custa 3, com mínimo de 10 por dia.':'Menos passos vence. É preciso pegar o peixe. Empates dividem a posição.')+(b.count>25?' As 25 primeiras marcas estão na lista.':'')+'</p>'
   html+=weekLine(s)
   if(running())html+=button('return',result?'Ver resultado':'Continuar','primary','paw')
   else html+=button('take',rival?'Aceitar duelo':'Jogar o desafio','primary','paw')
   html+=shareBlock(s.daily.me)
   show('ranking',html);copyAction()
   clickable('dayTab',()=>list(s));clickable('weekTab',()=>list(s,true))
   clickable('take',startDaily);clickable('return',()=>result?victory():close())
 }
 async function openRanking(d){
   setSound();play('button')
   const n=++seq
   show('ranking',head('Classificação')+'<h2>Ranking</h2><p>Conferindo as rotas…</p>')
   try{
     const s=await request(d,rival?.id)
     if(seq!==n||isOpen()!=='ranking')return
     snapshot=s;list(s)
   }catch{
     if(seq!==n||isOpen()!=='ranking')return
     show('ranking',head('Classificação')+'<h2>Sem conexão</h2><p>Não consegui consultar o ranking agora.</p>'+button('refresh','Tentar novamente','primary'))
     clickable('refresh',()=>openRanking(d))
   }
 }
 return {init,day:()=>day,prepare,menu,finish,victory,openRanking,invite,released}
}
