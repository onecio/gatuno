import shell from "../game/board.html?raw";
import Game from "./Game";
export default function Page(){
  return <><div id="scene" dangerouslySetInnerHTML={{__html:shell}}/><Game/></>
}
