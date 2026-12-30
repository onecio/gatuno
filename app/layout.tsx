import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "GATUNO • O roubo da Lua",
  description: "Um gato, nove telhados e um golpe novo por dia. Desafie seus amigos a roubar a Lua em menos passos.",
  icons: {icon: "/icon.svg"},
  openGraph: { title: "GATUNO • Você consegue roubar a Lua?", description: "Jogue com seu próprio passado. Pegue o peixe e a Lua em menos passos.", images: [{url: "https://gatuno-lua-9.ifba-5457.chatgpt.site/noite.png",width:1672,height:941,alt:"Gatuno nos telhados ao luar"}],locale:"pt_BR",type:"website" }
};
export const viewport = {width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#090e29"}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="pt-BR"><head><link rel="stylesheet" href="/style.css"/><link rel="preload" href="/noite.png" as="image"/></head><body>{children}</body></html>
}
