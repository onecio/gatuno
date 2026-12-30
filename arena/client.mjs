export const server='https://gatuno-lua-9.ifba-5457.chatgpt.site'
export const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
export function endpoint(){
 return (location.hostname==='onecio.github.io'?server:location.origin)+'/api/arena'
}
export async function post(msg){
 const ctl=new AbortController(),time=setTimeout(()=>ctl.abort(),6500)
 try{
   const r=await fetch(endpoint(),{method:'POST',body:JSON.stringify(msg),signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
   const o=await r.json()
   if(!r.ok)throw Object.assign(new Error(o.error||'Conexão interrompida.'),{status:r.status})
   return o
 }finally{clearTimeout(time)}
}
