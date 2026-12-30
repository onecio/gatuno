import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir,copyFileSync as copy,cpSync} from 'node:fs'
import {rolldown} from 'rolldown'

const gh='https://onecio.github.io/gatuno/'
const files=['grotesk.ttf','texto.ttf','titulo.ttf','fuga.mp3','miau.mp3','noite.png','icon.svg','style.css','fontes.txt']
const assets=['eclipse.webp','eclipse.css']
const load=f=>read(f,'utf8')
const directory=p=>mkdir(p,{recursive:true})
const switcher=`<a class="switchEdition" href="${gh}" aria-label="Comparar as versões">‹ &nbsp; Edições</a>
<style>.switchEdition{position:absolute;top:calc(var(--y) + env(safe-area-inset-top));left:var(--x);border-radius:40px;background:#0b1233c9;border:1px solid #839cd660;color:#fcf3cc;font: .91rem Grotesk,system-ui;text-decoration:none;z-index:3;padding:10px 15px}.switchEdition:hover{background:#233569}@media(max-height:575px) and (orientation:landscape){.switchEdition{left:auto;top:auto;right:15px;bottom:13px}}</style>`
async function bundle(entry,file){
 const build=await rolldown({input:entry})
 try{await build.write({file,format:'iife',codeSplitting:false,minify:false})}finally{await build.close()}
}
function html(version){
 const v3=version===3,name=v3?'Corrida do eclipse':'A liga dos telhados',photo=v3?assets[0]:'noite.png'
 let board=load('game/board.html')
 if(v3)board=board.slice(0,board.indexOf('<div class="hero">'))+load('arena/hero.html')+board.slice(board.indexOf('</section>'))
 const desc=v3?'Convide um amigo para o duelo, encare 18 telhados e desbloqueie cinco gatos. Quem leva a Lua primeiro?':'Desafie os amigos no ranking diário de GATUNO.'
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>GATUNO ${version}.0 • ${name}</title>
<meta name="theme-color" content="#090e29"><meta name="description" content="${desc}">
<meta property="og:title" content="GATUNO ${version}.0 • ${name}"><meta property="og:description" content="${desc}">
<meta property="og:image" content="${gh}gatuni_${version}.0/${photo}"><meta property="og:locale" content="pt_BR">
<link rel="icon" href="icon.svg"><link rel="stylesheet" href="style.css">${v3?'<link rel="stylesheet" href="eclipse.css">':''}
<link rel="preload" href="${photo}" as="image"></head>
<body>${board.replace('<section id="homeScreen">','<section id="homeScreen">'+switcher)}
<script src="${v3?'arena':'league'}.js"></script></body></html>`
}
if(process.argv.includes('--site')){
 write('public/arena.html',html(3))
 await bundle('arena/main.mjs','public/arena.js')
}else{
 directory('docs')
 write('docs/.nojekyll','')
 cpSync('classico','docs/gatuni_1.0',{recursive:true})
 write('docs/gatuni_1.0/index.html',load('classico/index.html').replace('<section id="homeScreen">','<section id="homeScreen">'+switcher).replace('GATUNO •','GATUNO 1.0 •'))
 for(const v of [2,3]){
   const dest='docs/gatuni_'+v+'.0/'
   directory(dest)
   for(const f of [...files,...(v===3?assets:[])])copy('public/'+f,dest+f)
   write(dest+'index.html',html(v))
   await bundle(v===3?'arena/main.mjs':'arena/menu.mjs',dest+(v===3?'arena':'league')+'.js')
 }
 copy('arena/comparison.html','docs/index.html')
 await bundle('arena/comparison.mjs','docs/comparison.js')
}
