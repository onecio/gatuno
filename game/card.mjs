import qr from '../vendor/qrcode.mjs'
export function paintCard(c,photo,link,day,mark){
 const g=c.getContext('2d'),blue='#090e29',cream='#fff3ce',lime='#dffc45'
 const text=(s,x,y,sz,col,width,font='Grotesk',align='center')=>{
   g.font=sz+'px '+font;g.textAlign=align;g.fillStyle=col
   g.fillText(s,x,y,width)
 }
 c.width=1080;c.height=1920
 g.fillStyle=blue;g.fillRect(0,0,1080,1920)
 const w=photo.width,h=photo.height,sw=h*1.053
 g.drawImage(photo,w-sw,0,sw,h,0,0,1080,1026)
 let fade=g.createLinearGradient(0,723,0,1026)
 fade.addColorStop(0,'rgba(9,14,41,0)');fade.addColorStop(1,blue);g.fillStyle=fade;g.fillRect(0,720,1080,310)
 g.save();g.translate(535,1083);g.rotate(-.081)
 text('GATUNO',0,15,315,'#303684',890,'Poster')
 text('GATUNO',0,0,315,cream,890,'Poster')
 text('O  R O U B O  D A  L U A',0,79,58,lime,815)
 g.restore()
 const dd=day?day.slice(8)+'/'+day.slice(5,7):''
 text(mark?mark.alias.toUpperCase()+'   /   '+dd:dd?'DESAFIO DIÁRIO   /   '+dd:'UM NOVO DESAFIO POR DIA',540,1285,45,'#8feeff',930)
 text(mark?mark.steps+' PASSOS':'PEIXE + LUA',540,1439,163,cream,946,'Poster')
 text(mark?(mark.perfect?'Consegue a rota perfeita?':'Você consegue bater essa marca?'):'Em quantos passos você consegue?',540,1514,50,lime,965)
 const q=qr(0,'M');q.addData(link,'Byte');q.make()
 const n=q.getModuleCount(),z=Math.floor(321/(n+8)),size=(n+8)*z
 const x=143+Math.floor((321-size)/2),y=1547+Math.floor((321-size)/2)
 g.fillStyle='#ffffff';g.fillRect(x,y,size,size);g.fillStyle=blue
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))g.fillRect(x+(j+4)*z,y+(i+4)*z,z,z)
 text('SUA VEZ.',506,1680,92,cream,459,'Poster','left')
 text('Leia o QR Code',506,1747,43,'#cad8ff',454,'Grotesk','left')
 text('e aceite o duelo.',506,1799,43,'#cad8ff',454,'Grotesk','left')
}
export async function saveCard(link,day,mark){
 const photo=new Image();photo.src='/noite.png'
 await Promise.all([photo.decode(),document.fonts.load('92px Poster'),document.fonts.load('43px Grotesk')])
 const canvas=document.createElement('canvas')
 paintCard(canvas,photo,link,day,mark)
 const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
 if(!blob)throw Error('imagem indisponível')
 const a=document.createElement('a');a.download='Gatuno-'+day+'.png';a.href=URL.createObjectURL(blob)
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),45000)
}
