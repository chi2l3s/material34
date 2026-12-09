import {flexGlass} from './glass.js';
import {spring} from './spring.js';
import {clamp,physics,reduced} from './tokens.js';
import {requestFrame} from './scheduler.js';
const states=new WeakMap();
export function initDock(){
  const dock=document.querySelector('.dock-i'), group=dock?.querySelector('.seg');if(!group)return;
  const buttons=[...group.querySelectorAll('.segb')];let compact=0,desired=0,anchor=scrollY,lastY=scrollY,queued=false;
  for(const b of buttons){const s={p:0,velocity:0,drag:0};states.set(b,s);b.dataset.fluidSegment='';
    const sync=()=>{spring(b,s.p,b.classList.contains('on')?1:0,(p,v)=>{s.p=p;s.velocity=v;paint(b,s)},physics.glass.k,physics.glass.d)};
    new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['class']});sync();
  }
  function updateCompact(next){if(desired===next)return;desired=next;spring(dock,compact,next,(p)=>{compact=clamp(p);dock.style.setProperty('--dock-compact',String(compact));},physics.heavy.k,physics.heavy.d)}
  window.addEventListener('scroll',()=>{if(queued)return;queued=true;requestFrame(()=>{queued=false;const y=Math.max(0,scrollY);if(y<120){anchor=y;updateCompact(0)}else{if(Math.sign(y-lastY)!==Math.sign(lastY-anchor))anchor=lastY;if(y-anchor>70)updateCompact(1);if(y-anchor< -48)updateCompact(0)}lastY=y;})},{passive:true});
  dock.addEventListener('focusin',()=>updateCompact(0));dock.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')updateCompact(0)});
  let drag=null;
  dock.addEventListener('pointerdown',e=>{if(e.button!==0||reduced.matches)return;const b=e.target.closest('.segb');if(!b)return;drag={id:e.pointerId,x:e.clientX,b};flexGlass(dock,.6);});
  window.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;const s=states.get(drag.b);s.drag=clamp(dx*.002,-.16,.16);flexGlass(dock,clamp(.6+Math.abs(dx)/110));paint(drag.b,s);for(const b of buttons)if(b!==drag.b)b.style.setProperty('--dock-neighbor',`${clamp(dx*.025,-2,2)}px`)},{passive:true});
  function release(e){if(!drag||e&&drag.id!==e.pointerId)return;const b=drag.b,s=states.get(b);drag=null;flexGlass(dock,0);const key={};spring(key,s.drag,0,p=>{s.drag=p;paint(b,s)},360,30);for(const n of buttons)n.style.removeProperty('--dock-neighbor')}
  window.addEventListener('pointerup',release,{passive:true});window.addEventListener('pointercancel',release,{passive:true});window.addEventListener('blur',()=>release());
}
function paint(b,s){const p=clamp(s.p),stretch=clamp(clamp(Math.abs(s.velocity)*.025,0,.16)+Math.abs(s.drag),0,b.parentElement.dataset.a==='both'?.035:.14);b.style.setProperty('--seg-p',String(p));b.style.setProperty('--seg-stretch',String(1+stretch));b.style.setProperty('--seg-skew',`${s.drag*14}deg`);b.style.setProperty('--seg-lens',String(clamp(stretch*4)));}
