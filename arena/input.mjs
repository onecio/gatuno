// Keyboard taps are independent. Only the unplayed part of a long pointer
// gesture is discarded when a spring, a portal or an echo changes the route.
export class InputQueue {
  #items=[]
  clear(){this.#items.length=0}
  get length(){return this.#items.length}
  add(d,n=1,keyboard=false){
    if(!keyboard)this.clear()
    const gesture=Symbol()
    for(let i=0;i<n&&this.length<8;i++)this.#items.push({d,gesture})
  }
  take(){return this.#items.shift()}
  stop(gesture){while(this.#items[0]?.gesture===gesture&&this.length)this.#items.shift()}
}
