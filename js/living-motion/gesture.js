import {spring} from './spring.js';
import {clamp,physics,reduced} from './tokens.js';
// Native range inputs keep browser keyboard, pointer capture and accessibility semantics.
// A separate decorative value bubble is drawn only while dragging ordinary form sliders.
export function initFluidControls(){
  const active=new Map();
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0||reduced.matches)return;
    const input=e.target.closest('input[type=range]');if(!input||input.disabled||input.closest('.md3p'))return;
    const bubble=document.createElement('output');bubble.className='fluid-value';bubble.setAttribute('aria-hidden','true');document.body.append(bubble);
    const s={input,bubble,x:e.clientX,time:performance.now(),velocity:0,scale:0};active.set(e.pointerId,s);
    input.dataset.fluidDrag='';paint(s);spring(bubble,0,1,(v)=>{s.scale=v;paint(s)},physics.light.k,physics.light.d);
  },{passive:true});
  function paint(s){const {input,bubble}=s;if(!input.isConnected){bubble.remove();return}const r=input.getBoundingClientRect(),min=Number(input.min||0),max=Number(input.max||100),p=clamp((Number(input.value)-min)/Math.max(.00001,max-min));bubble.textContent=input.value;bubble.style.left=`${r.left+10+p*Math.max(0,r.width-20)}px`;bubble.style.top=`${r.top-8}px`;bubble.style.setProperty('--value-scale',String(clamp(s.scale)));if(input.hasAttribute('data-fluid-drag'))input.style.setProperty('--range-stretch',String(1+clamp(Math.abs(s.velocity)*.0004,0,.3)));}
  window.addEventListener('pointermove',e=>{const s=active.get(e.pointerId);if(!s)return;const now=performance.now();s.velocity=(e.clientX-s.x)/Math.max(1,now-s.time)*1000;s.x=e.clientX;s.time=now;paint(s)},{passive:true});
  document.addEventListener('input',e=>{for(const s of active.values())if(s.input===e.target)paint(s)});
  function release(id){const s=active.get(id);if(!s)return;active.delete(id);delete s.input.dataset.fluidDrag;s.input.style.removeProperty('--range-stretch');spring(s.bubble,s.scale,0,(p,v,done)=>{s.scale=p;paint(s);if(done)s.bubble.remove()},physics.medium.k,physics.medium.d)}
  window.addEventListener('pointerup',e=>release(e.pointerId),{passive:true});window.addEventListener('pointercancel',e=>release(e.pointerId),{passive:true});window.addEventListener('blur',()=>{for(const id of active.keys())release(id)});window.addEventListener('resize',()=>{for(const id of active.keys())release(id)});
}
