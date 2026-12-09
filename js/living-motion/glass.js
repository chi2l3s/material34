import {spring} from './spring.js';
import {clamp,physics} from './tokens.js';
const states=new WeakMap();
// Adjust only the existing optical displacement; never regenerate a map during animation.
export function flexGlass(element,target){
  let s=states.get(element);if(!s){s={value:0,key:{}};states.set(element,s)}
  spring(s.key,s.value,clamp(target),(p,v,done)=>{
    s.value=clamp(p);const id=element.style.getPropertyValue('--glass-lens').match(/#([\w-]+)/)?.[1];
    const map=id&&document.getElementById(id)?.querySelector('feDisplacementMap');if(!map)return;
    const base=Number(map.dataset.baseScale);if(Number.isFinite(base)&&base>0)map.setAttribute('scale',String(base*(1+s.value*.12)));
  },physics.glass.k,physics.glass.d);
}
