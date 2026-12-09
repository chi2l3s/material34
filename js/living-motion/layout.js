import {spring,stopSpring} from './spring.js';
import {clamp,reduced} from './tokens.js';
import {requestFrame} from './scheduler.js';
const keys=new WeakMap();
function snapshot(root,selector){return new Map([...root.querySelectorAll(selector)].map(el=>[el.dataset.layoutKey,el.getBoundingClientRect()]));}
function play(root,selector,before){
  if(reduced.matches)return;
  const moves=[];
  for(const el of root.querySelectorAll(selector)){
    const a=before.get(el.dataset.layoutKey);if(!a)continue;const b=el.getBoundingClientRect(),dx=a.left-b.left,dy=a.top-b.top;
    if(Math.hypot(dx,dy)>=1)moves.push({el,dx,dy});
  }
  for(const {el,dx,dy} of moves){
    const key=keys.get(el)||{};keys.set(el,key);stopSpring(key);
    spring(key,1,0,(p,v,done)=>{if(!el.isConnected){stopSpring(key);return}el.style.setProperty('--layout-x',`${dx*clamp(p)}px`);el.style.setProperty('--layout-y',`${dy*clamp(p)}px`);if(done){el.style.removeProperty('--layout-x');el.style.removeProperty('--layout-y')}},320,31);
  }
}
// FLIP for small chrome groups only; never animate infinite-feed layout.
export function captureLayout(root,selector='[data-layout-key]'){const before=snapshot(root,selector);return ()=>play(root,selector,before)}
export function watchResponsiveLayout(root,selector='[data-layout-key]'){
  if(!root||!window.ResizeObserver)return;
  let prev=snapshot(root,selector),pending=false;
  const refresh=()=>{if(pending)return;pending=true;requestFrame(()=>{pending=false;const next=snapshot(root,selector);prev=next;})};
  // Refresh on content/scroll without playing an animation.
  new MutationObserver(refresh).observe(root,{childList:true,subtree:true});root.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',()=>{const before=prev;prev=snapshot(root,selector);play(root,selector,before);},{passive:true});
}
