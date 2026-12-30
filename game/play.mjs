import Heist from './core.mjs'
import Art from './art.mjs'
import {board} from './daily.mjs'
import {league} from './league.mjs'
export function mount(edition=null){
const levels=edition?.levels||Heist.defs,end=levels.length-1;
const prefix=edition?'gt-v3-':location.hostname==='onecio.github.io'?'gt-v2-':'gt4-';
const $=s=>document.getElementById(s), H=Heist, A=Art, canvas=$('board'),c=canvas.getContext('2d'),city=$('city'),bg=city.getContext('2d'),fx=$('spark'),fxc=fx.getContext('2d');
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>',num=i=>('0'+i).slice(-2),colors={a:'azul',b:'rosa',c:'laranja'};
const music=new Audio('fuga.mp3');music.loop=true;music.volume=.32;music.preload='auto';
const src=new Audio('miau.mp3');src.preload='auto';
const clips={tap:[.51,.18,.36],step:[1.52,.18,.52],meow:[2,.65,.32],fish:[2.93,.79,.38],lock:[6,.29,.50],rewind:[8.03,2.55,.27],bonk:[10.97,.34,.37],coins:[12.96,1.2,.52],button:[15.98,.16,.35],mau:[17.99,.55,.28]};
let ac,buf,primed=false,ready=false,loading=false;
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(prefix+k))??d}catch{return d}},write=(k,d)=>{try{localStorage.setItem(prefix+k,JSON.stringify(d))}catch{}};
let sound=!!read('sound',true),bests=read('scores',[]),last=+read('last',edition?9:0)||0;
if(!Array.isArray(bests))bests=[];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
function labelSound(){$('audioBtn').innerHTML=icon(sound?'snd':'off');$('audioBtn').setAttribute('aria-label',sound?'Desligar som':'Ligar som');$('audioBtn').setAttribute('aria-pressed',String(sound))}
labelSound()
function setSound(){
 if(!sound||document.hidden)return;primed=true;
 if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{}}
 if(ac?.state==='suspended')ac.resume().catch(()=>{});
 if(ac&&!ready&&!loading){loading=true;fetch('miau.mp3').then(v=>v.arrayBuffer()).then(b=>ac.decodeAudioData(b)).then(b=>{buf=b;ready=true}).catch(()=>{}).finally(()=>{loading=false})}
 if(music.paused)music.play().catch(()=>{});
}
function play(name,rate=1){
 if(!sound||!primed||document.hidden)return;
 let [at,dur,gain]=clips[name];
 if(buf&&ac){
 let s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;s.connect(g);g.connect(ac.destination);s.playbackRate.value=rate;g.gain.setValueAtTime(gain,ac.currentTime);g.gain.setValueAtTime(gain,ac.currentTime+.8*dur/rate);g.gain.linearRampToValueAtTime(0,ac.currentTime+dur/rate);s.start(0,at,dur);
 }else{let e=src.cloneNode();e.currentTime=at;e.volume=gain;e.playbackRate=rate;e.play().catch(()=>{});setTimeout(()=>{e.pause();e.removeAttribute('src')},dur/rate*1000)}
}
$('audioBtn').onclick=()=>{sound=!sound;write('sound',sound);labelSound();if(sound){setSound();play('mau')}else{music.pause();if(ac)ac.suspend().catch(()=>{})}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)music.pause();else if(primed)setSound()});
for(let i=0;i<53;i++){let b=document.createElement('b'),s=(i%4)*.8+.9;b.style='left:'+((i*13.73)%97)+'%;top:'+((i*63.9)%84)+'%;height:'+s+'px;width:'+s+'px;animation-delay:-'+(i*.57)+'s';$('dust').appendChild(b)}
let l,q,par,playing=false,history=[],dir=1,display,hot=[],hint=-1,anim=null,freeze=0,burst=null,queue=[],dialogType='',task=null,nextAt=0,message='',messageUntil=0,startHold=0,showEnding=0,cool=false,conf=[],wonDelay=0;
let w=0,h=0,dpi=1,lastBg=0,currentTap=null,mousePos=null;
const mod=$('modal'),panel=$('panel');
function score(k){return bests[k]||{}}
function medals(k){let s=score(k);return (s.done?1:0)+(s.fish?1:0)+(s.perfect?1:0)}
function nDone(){return bests.filter(s=>s?.done).length}
function maxUnlocked(k=last){
 let first=edition&&k>=9?9:0,i=first
 while(i<first+8&&score(i).done)i++
 return i
}
function totalMedals(){return levels.reduce((n,_,i)=>n+medals(i),0)}
function home(){
 comp.released();
 close();playing=false;queue=[];conf=[];fxc.clearRect(0,0,fx.width,fx.height);
 $('homeScreen').hidden=false;$('game').hidden=true;$('blackout').hidden=true;showEnding=0;
 $('start').querySelector('span').textContent=nDone()===levels.length?'Jogar de novo':nDone()>0?'Continuar':edition?'Eclipse':'Jogar';
 extra?.refresh()
}
function close(){if(mod.open)mod.close();dialogType='';if(playing&&!q.won)canvas.focus({preventScroll:true})}
function modal(type,html){queue=[];hot=[];dialogType=type;
 panel.innerHTML=html;if(!mod.open)mod.showModal();mod.scrollTop=0;
 let cl=$('close');if(cl)cl.onclick=()=>{play('button');if(playing&&q.won)won();else close()};}
function head(title,home=false){return '<div class="top"><span class="eyebrow">'+title+'</span><button id="close" aria-label="Fechar" class="tool">'+icon('close')+'</button></div>'}
function showLevels(){
 setSound();play('button');let s='';
 for(let k=0;k<levels.length;k++){
 if(edition&&k%9===0)s+='<div class="chapter">'+(k?'02 &nbsp; Corrida do eclipse':'01 &nbsp; O roubo da Lua')+'</div>'
 let locked=k>maxUnlocked(k),a=score(k),i=['moon','fish','time'];
 s+='<button class="cell '+((playing?l.k:maxUnlocked())===k?'sel':'')+'" data-i="'+k+'" '+(locked?'disabled':'')+' aria-label="Fase '+(k+1)+' '+levels[k][0]+(locked?', bloqueada':', '+medals(k)+' de 3')+'"><b>'+num(k+1)+'</b><i>'+(locked?icon('lock'):i.map((v,j)=>'<span class="'+([a.done,a.fish,a.perfect][j]?'':'dim')+'">'+icon(v)+'</span>').join(''))+'</i></button>'
 }
 modal('map',head(edition?'18 telhados':'Nove telhados')+'<h2>Plano de fuga</h2><p>'+nDone()+' de '+levels.length+' luas &nbsp; · &nbsp; '+totalMedals()+' de '+levels.length*3+' medalhas</p><div id="grid">'+s+'</div><button id="goHome" class="plain">'+icon('home')+' Início</button>');
 panel.querySelectorAll('[data-i]').forEach(e=>e.onclick=()=>start(+e.dataset.i));$('goHome').onclick=home
}
function how(){
 setSound();play('button');
 let row=(ico,co,s)=>'<div class="howline"><span style="color:'+co+'">'+icon(ico)+'</span><span>'+s+'</span></div>';
 modal('how',head('Manual do gatuno')+'<h2>O truque do tempo</h2>'+row('paw','#69ecff','Toque num piso em linha reta ou use as setas. Alcance a pata colorida para gravar seu caminho.')+row('undo','#b39eff','O tempo volta. Seu eco refaz os passos e fica na pata, abrindo a trava da mesma cor.')+row('pause','#fbf0d4','Cada jogada sua move os ecos. Toque no gato ou em Esperar para dar um passo sem sair do lugar.')+row('moon','#ffe297','Com todas as travas abertas, pegue a Lua. Evite entrar no vermelho. Os redemoinhos são portais.')+row('fish','#ffbc52','Ganhe medalhas por terminar, pegar o peixe e igualar a meta de passos com o peixe.')+(edition?row('time','#56e9de','Setas duplas são trampolins. Pise nelas para saltar sobre o vazio. No duelo, leve o peixe até a Lua antes do rival.'):'')+'<button class="primary" id="ok">'+(playing?'Voltar ao jogo':'Começar')+'</button>');
 $('ok').onclick=()=>{if(playing)close();else start(maxUnlocked())}
}
mod.addEventListener('cancel',e=>{e.preventDefault();if(dialogType==='win'){if(l.k===-1)home();else showLevels()}else if(playing&&q.won)won();else close()});
mod.addEventListener('click',e=>{if(e.target!==mod)return;let r=mod.getBoundingClientRect();if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;if(playing&&q.won)won();else close()})
function notice(a='',duration=1900,color='notice'){
 message=a;messageUntil=performance.now()+duration;$('prompt').className=a?color:'';$('prompt').textContent=a||promptText()
}
function promptText(){
 let order=[5,6].includes(l.k)?['b','a']:l.pads,goal=order.find(id=>!H.record(q,id)),wait=0;for(let r of q.rs)wait=Math.max(wait,r.path.length-1-H.ticks(q));
 if(q.won)return 'Lua no bolso!';
 if(l.k===-1){
  if(!q.rs.length && q.total<3)return 'Pise nas patas coloridas para gravar os ecos. Pegue o peixe e a Lua.'
  if(goal)return 'Grave um eco em cada pata. Cada um abre a trava da sua cor.'
  if(wait>1)return 'Os ecos estão a caminho. Mova o gato ou use Esperar.'
  if(!q.fish)return 'Pegue o peixe antes de chegar à Lua para pontuar.'
  return 'Tudo pronto. A Lua é sua!'
 }
 if(l.k===9&&!q.rs.length)return 'Vá até a pata azul. Seu eco vai abrir a trava da Lua.'
 if(l.k===9&&q.path.length===1)return 'Pise na seta turquesa à direita e salte sobre o vão.'
 if(l.k===10&&!q.rs.length)return 'Use o trampolim da direita para chegar ao peixe.'
 if(l.k===0&&!q.rs.length)return 'Toque na pata azul ou use as setas para chegar até ela.';
 if(l.k===0&&wait>0)return 'Agora vá até a Lua. Seu eco pisa na pata por você.';
 if(l.k===1&&q.rs.length&&wait>1)return 'Faltam '+wait+' passos pro eco chegar. Use Esperar.';
 if(l.k===2&&!q.rs.length)return 'Vermelho bloqueia a entrada. Espere para abrir passagem.';
 if(l.k===5&&H.record(q,'b')&&!H.record(q,'a'))return 'Entre no redemoinho roxo e saia do outro lado.';
 if(goal)return 'Alcance a pata '+colors[goal]+'. Grave um eco para cada trava.';
 if(wait>1)return 'Os ecos repetem seus passos. Caminhe ou use Esperar.';
 if(!q.fish)return 'Caminho livre! Leve o peixe e pegue a Lua.';
 return 'Peixe no bolso. Pegue a Lua!'
}
function update(){
 let wait=q.rs.some(r=>H.ticks(q)<r.path.length-1);
 $('echoes').innerHTML=icon('paw')+q.rs.length+'/'+l.pads.length+' '+(l.pads.length>1?'ecos':'eco');
 $('moves').innerHTML=icon('time')+q.total+' / '+par;
 $('moves').title='Passos dados / meta com o peixe';
 $('fishStat').innerHTML=icon('fish')+(q.fish?'1/1':'0/1');$('fishStat').style.opacity=q.fish?'1':'.72';
 $('undoBtn').disabled=!history.length;$('waitBtn').classList.toggle('need',wait&&l.k===1&&H.ticks(q)<5);
 if(!message)notice();
}
function size(){
 if(!playing)return;
 dpi=Math.min(2.25,window.devicePixelRatio||1);
 for(let [e,k] of [[canvas,c],[city,bg],[fx,fxc]]){
  let r=e.getBoundingClientRect();e.width=Math.round(r.width*dpi);e.height=Math.round(r.height*dpi);k.setTransform(dpi,0,0,dpi,0,0);
  if(e===canvas){w=r.width;h=r.height}
 }
 display=A.layout(l,w,h);lastBg=-1e5
}
window.addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(()=>{if(playing)size()}).observe($('well'))
function start(k,again=false){
 const daily=k===-1;
 if(!daily)k=Math.max(0,Math.min(maxUnlocked(k),k));
 setSound();if(!again)play(k===0?'meow':'button');else play('lock',.84);
 close();l=daily?board(comp.day()):(edition?.stage||H.stage)(k);q=H.init(l);history=[];par=daily?l.par:H.solve(l,q).length;
 playing=true;hot=[];hint=-1;dir=1;freeze=0;queue=[];anim=null;burst=null;wonDelay=0;conf=[];showEnding=0;message='';nextAt=0;cool=false;task=null;
 $('blackout').hidden=true;$('ripple').hidden=true;
 $('homeScreen').hidden=true;$('game').hidden=false;
 $('levelName').textContent=l.name;$('level').textContent='Telhado '+num(k+1)+' / '+num(levels.length);
 if(!daily){last=k;write('last',k)}
 comp.prepare(l);
 size();update();canvas.focus({preventScroll:true})
}
function undo(){
 if(!history.length||!playing||q.won)return;
 let a=history.pop();q=a.q;dir=a.dir;queue=[];freeze=0;anim=null;hint=-1;hot=[];burst=null;task=null;nextAt=0;$('ripple').hidden=true;message='';update();play('button',.85)
}
function hintMe(){
 if(!playing||q.won||freeze)return;
 if(l.k===-1){comp.openRanking(l.day);return}
 queue=[];let solution=H.solve(l,q)||H.solve(l,q,false);
 if(!solution)return notice('Desfaça o último passo ou reinicie este telhado.');
 let d=solution[0];hint=H.near(l,H.here(q),H.D[d]);
 notice(d===4?'Use Esperar uma vez. O tempo avança sem mover o gato.':'Dê um passo para '+['a direita.','a esquerda.','baixo.','cima.'][d],3200);play('button')
}
function feedback(error){
 let a={wall:'Escolha um piso vizinho ou em linha reta.',laser:'Feixe vermelho! Use Esperar e tente de novo.',early:'Seu eco ainda está a caminho. Use Esperar.',locked:'Grave um eco em cada pata antes de pegar a Lua.',soon:'O último eco está a caminho. Use Esperar.'};
 let m=error.startsWith('key')?'Ative a pata '+colors[error.slice(-1)]+' para abrir a trava.':a[error]||a.wall;
 notice(m,1800,'warning');play('bonk');queue=[];if(!reduce)canvas.animate([{transform:'translateX(0)'},{transform:'translateX(-3px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:145})
}
function ask(ds,append=false){
 if(!playing||q.won||mod.open||freeze)return;
 if(!append)queue=[];for(let d of ds)if(queue.length<8)queue.push(d);
 if(nextAt<=performance.now())advance(performance.now());
}
function advance(now){
 if(!queue.length||freeze||q.won||mod.open)return;
 let d=queue.shift(),r=H.move(l,q,d);
 if(r.error){feedback(r.error);return}
 history.push({q,dir,d});if(d<2)dir=d===1?-1:1;
 hot=[];hint=-1;message='';notice();let dur=reduce?50:155;anim={start:now,dur,k:0};nextAt=now+dur+15;
 let st=r.state;
 if(r.save){
  q={...q,path:st.rs.at(-1).path,total:st.total,fish:st.fish};queue=[];
  freeze=now+(reduce?340:900);task={state:st,id:r.save,at:r.to,start:now+dur};
  play('rewind',1.85);notice('O tempo voltou. Seu eco vai repetir a rota.',1650);
 }else{
  q=st;if(r.warp)queue=[];
  if(r.take){play('fish');burst={i:r.to,time:now+75,color:'#ffd047'};notice('Peixe capturado!',1050)}
  else if(r.warp)play('rewind',2.65);
  else if(q.rs.some(item=>item.path.length-1===H.ticks(q))){play('lock');notice('Trava aberta pelo seu eco!',1100)}
  else play(d===4?'button':'step',.94+((q.total*3)%7)*.034);
  if(q.won){
   queue=[];if(l.k===-1){comp.finish(q,history.map(h=>h.d))}else{
   let old=score(l.k);extra?.beforeWin();let perfect=q.total<=par&&q.fish;
   bests[l.k]={done:true,fish:old.fish||q.fish,perfect:old.perfect||perfect,record:q.fish?Math.min(q.total,old.record??1e6):old.record};
   write('scores',bests);write('last',Math.min(end,l.k+1));last=Math.min(end,l.k+1);}
   wonDelay=now+680;burst={i:r.to,time:now+80,color:'#efef75'};play('coins');notice('Lua no bolso!',1200);confetti(now)
  }
 }
 update()
}
function confetti(t){
 if(reduce)return;
 for(let i=0;i<105;i++)conf.push({start:t,x:innerWidth*.5,y:innerHeight*.42,vx:(Math.random()-.5)*Math.min(950,innerWidth*1.5),vy:-Math.random()*450-62,col:['#fff0b1','#eee771','#61f2ff','#ff84b2'][i%4],w:4+Math.random()*5})
}
function won(){
 if(l.k===-1)return comp.victory();
 let full=l.k===end,perfect=q.fish&&q.total<=par,points=totalMedals();
 let medal=(id,txt,flag)=>'<div class="'+(flag?'':'dim')+'"><span class="starOn">'+icon(id)+'</span>'+txt+'</div>';
 let msg=full?(edition?'Eclipse conquistado! '+nDone()+' de 18 luas e '+points+' de 54 medalhas.':'Você juntou as nove luas e acordou o maior gato do universo. '+points+' de 27 medalhas.'):perfect?'Rota perfeita! Você trouxe a Lua e o peixe em '+q.total+' passos.':'Você usou '+q.total+' passos. '+(q.fish?'A meta com o peixe é '+par+'.':'O peixe ainda está no telhado.');
 modal('win','<div class="eyebrow">'+(full?'O segredo do céu':'Telhado '+num(l.k+1)+' / '+num(levels.length))+'</div><h2>'+(full?'O céu era um gato!':perfect?'Golpe perfeito!':'Lua no bolso!')+'</h2><p>'+msg+'</p>'+(extra?.unlock()||'')+'<div class="badges">'+medal('moon','Lua',true)+medal('fish','Peixe',q.fish)+medal('time','Meta de '+par,perfect)+'</div><div class="pair"><button id="retry" class="plain">'+icon('reset')+' Repetir</button><button class="primary" id="next">'+(full?'Ver fases':'Próxima fase')+'</button></div><button class="link duelo" id="duelo">Desafiar no WhatsApp</button><button class="link" id="copy">Copiar desafio</button><button class="link" id="bye">Início</button><div id="copyMsg" role="status"></div>');
 if($('equip'))$('equip').onclick=()=>extra.equip()
 $('duelo').onclick=()=>comp.invite();
 $('retry').onclick=()=>start(l.k,true);$('next').onclick=()=>full?showLevels():start(l.k+1);$('bye').onclick=home;
 $('copy').onclick=async()=>{let s=(edition?'GATUNO 3.0 • Corrida do eclipse':'GATUNO • O roubo da Lua')+'\nTelhado '+num(l.k+1)+' em '+q.total+' passos. '+(q.fish?'🐈‍⬛ 🐟 🌙':'🐈‍⬛ 🌙')+'\n'+(perfect?'Fiz a rota perfeita. Você também consegue?':'Consegue pegar a Lua e o peixe em '+par+' passos?');if(edition)s+='\n'+location.origin+location.pathname;try{await navigator.clipboard.writeText(s);$('copy').textContent='Copiado!'}catch{$('copyMsg').style='white-space:pre-line;user-select:text;margin-top:16px';$('copyMsg').textContent=s}}
}
function onCanvas(e){let r=canvas.getBoundingClientRect();return display.at(e.clientX-r.left,e.clientY-r.top)}
function straight(i){
 let p=H.here(q);if(i===p)return[4];if(i<0||l.s[i]==='#')return[];
 let dx=i%l.w-p%l.w,dy=Math.floor(i/l.w)-Math.floor(p/l.w);if(dx*dy!==0)return[];
 let d=dx?(dx>0?0:1):(dy>0?2:3);
 return Array(Math.max(Math.abs(dx),Math.abs(dy))).fill(d);
}
function tap(i){let ds=straight(i);if(ds.length)ask(ds);else if(i>=0&&l.s[i]!=='#'){
 let p=H.here(q),mx=i%l.w-p%l.w,my=Math.floor(i/l.w)-Math.floor(p/l.w);
 let a=mx>0?0:1,b=my>0?2:3;
 for(let d of (Math.abs(mx)>=Math.abs(my)?[a,b]:[b,a])){if(!H.check(l,q,H.near(l,p,H.D[d]),H.ticks(q)+1)){ask([d]);return}}
 feedback('wall')
 }else feedback('wall')}
canvas.addEventListener('pointerdown',e=>{if(!playing||q.won)return;canvas.setPointerCapture(e.pointerId);currentTap={x:e.clientX,y:e.clientY,i:onCanvas(e)};e.preventDefault()})
canvas.addEventListener('pointerup',e=>{
 if(!currentTap||!playing||q.won)return;
 let dx=e.clientX-currentTap.x,dy=e.clientY-currentTap.y,i=currentTap.i;currentTap=null;
 if(Math.hypot(dx,dy)>maxD())ask([Math.abs(dx)>Math.abs(dy)?(dx>0?0:1):(dy>0?2:3)],true);else tap(i);
})
function maxD(){return Math.max(18,display.z*.35)}
canvas.addEventListener('pointercancel',()=>currentTap=null)
canvas.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!playing||q.won||currentTap||!display)return;let i=onCanvas(e);hot=[];
 let p=H.here(q);for(let d of straight(i)){let n=H.near(l,p,H.D[d]);if(n<0||l.s[n]==='#')break;hot.push(n);p=n}
});canvas.addEventListener('pointerleave',()=>hot=[])
$('undoBtn').onclick=undo;$('waitBtn').onclick=()=>ask([4],true);$('hintBtn').onclick=hintMe;$('resetBtn').onclick=()=>start(l.k,true);
$('levels').onclick=showLevels;$('back').onclick=()=>l.k===-1?comp.menu():showLevels();$('start').onclick=()=>start(nDone()===levels.length?0:Math.min(last,maxUnlocked()));$('how').onclick=how;
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||$('race')?.open)return;
 let k=e.key.toLowerCase();if(mod.open){if(k==='enter'&&dialogType==='win'&&document.activeElement===mod&&$('next')){e.preventDefault();$('next').click()}return}
 if(!playing){if((k==='enter'||k===' ')&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();$('start').click()}return}
 if(q.won)return;
 if((k===' '||k==='enter')&&document.activeElement?.tagName==='BUTTON'&&!['waitBtn','undoBtn'].includes(document.activeElement.id))return;
 let keys={arrowright:0,d:0,arrowleft:1,a:1,arrowdown:2,s:2,arrowup:3,w:3,' ':4};
 if(k in keys){e.preventDefault();if(!e.repeat||!queue.length)ask([keys[k]],true)}
 else if(k==='z'||k==='backspace'){e.preventDefault();undo()}
 else if(k==='h'||k==='?')hintMe();else if(k==='r')start(l.k,true);else if(k==='escape'){if(l.k===-1)comp.menu();else showLevels()}
})
function frame(now){
 requestAnimationFrame(frame);if(!playing||document.hidden)return;
 if(now-lastBg>600){A.skyline(bg,city.width/dpi,city.height/dpi,reduce?0:now/1000);lastBg=now}
 if(conf.length){fxc.clearRect(0,0,fx.width,fx.height);for(let p of conf){let t=(now-p.start)*.001;fxc.fillStyle=p.col;fxc.fillRect(p.x+p.vx*t,p.y+p.vy*t+t*t*660,p.w,p.w*1.3*Math.sin(10*t))}if(now-conf[0].start>2200){conf=[];fxc.clearRect(0,0,fx.width,fx.height)}}
 if(mod.open)return;
 if(wonDelay&&now>wonDelay){wonDelay=0;if(l.k===end){showEnding=now+(reduce?1300:2980);$('blackout').hidden=false;play('meow',.72)}else won()}
 if(showEnding&&now>showEnding){$('blackout').hidden=true;showEnding=0;won()}
 if(task&&now>=freeze){q=task.state;task=null;freeze=0;anim=null;dir=1;$('ripple').hidden=true;message='';update()}
 if(task&&now>task.start&&$('ripple').hidden){$('ripple').textContent='ECO '+num(q.rs.length+1)+' GRAVADO';$('ripple').style.color=A.col[task.id];$('ripple').hidden=false}
 if(queue.length&&now>=nextAt)advance(now);
 if(anim){anim.k=Math.min(1,(now-anim.start)/anim.dur);if(anim.k>=1)anim=null}
 if(message&&now>=messageUntil)notice();
 if(burst){burst.frac=Math.max(0,(now-burst.time)/640);if(burst.frac>=1)burst=null}
 let rewind=task&&now>task.start?{color:A.col[task.id],at:task.at,p:(now-task.start)/(freeze-task.start)}:null;
 display=A.drawBoard(c,w,h,l,q,reduce?2.36:now/1000,{hot,hint,dir,anim,burst,rewind,skin:extra?.skin()})
}
const comp=league({$,icon,read,write,setSound,play,modal,head,home,start,close,
   isOpen:()=>mod.open?dialogType:'',running:()=>playing, getStage:()=>l, say:notice, restore:moves=>{
    for(const d of moves){history.push({q,dir,d});q=H.move(l,q,d).state}
    comp.finish(q,moves);update();won()
   }})
const extra=edition?.create({$,icon,read,write,setSound,play,modal,head,close,nDone,home,start,reduce})
home();comp.init();extra?.init();requestAnimationFrame(frame);
}
