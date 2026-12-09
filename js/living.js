// A single demand-driven physical interaction loop; no per-card listeners.
const PRESS = 'button:not(:disabled), .qt, .chip, .aci, .logo, .card, .glass-option';
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function initLiving() {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const states=new Map(), pointers=new Map();
  const dragClicks=new WeakSet();
  let raf=0,last=0;
  function wake(){if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}}
  function tick(now){
    raf=0;
    const dt=clamp((now-last)/1000,.001,.04);last=now;
    for(const [el,s] of states){
      if(!el.isConnected){states.delete(el);continue;}
      let moving=false;
      for(let i=0;i<4;i++){
        for(let left=dt;left>0;){const h=Math.min(left,1/120);left-=h;s.v[i]+=(s.k*(s.to[i]-s.x[i])-s.d*s.v[i])*h;s.x[i]+=s.v[i]*h;}
        if(Math.abs(s.to[i]-s.x[i])<.001&&Math.abs(s.v[i])<.02){s.x[i]=s.to[i];s.v[i]=0;}else moving=true;
      }
      if(reduced.matches||(!s.held&&!moving)){
        for(const name of ['--live-x','--live-y','--live-s','--live-r'])el.style.removeProperty(name);
        el.removeAttribute('data-living');el.removeAttribute('data-held');states.delete(el);continue;
      }
      el.style.setProperty('--live-x',`${s.x[0].toFixed(3)}px`);el.style.setProperty('--live-y',`${s.x[1].toFixed(3)}px`);
      el.style.setProperty('--live-s',s.x[2].toFixed(4));el.style.setProperty('--live-r',`${s.x[3].toFixed(3)}deg`);
    }
    if([...states.values()].some(s=>s.x.some((x,i)=>Math.abs(x-s.to[i])>.001||Math.abs(s.v[i])>.02)))raf=requestAnimationFrame(tick);
  }
  function press(e,el){
    if([...pointers.values()].some(p=>p.el===el))return;
    const r=el.getBoundingClientRect();const large=el.matches('.card');
    const s=states.get(el)||{x:[0,0,1,0],v:[0,0,0,0]};
    Object.assign(s,{to:[0,0,large ? .975 : .94,0],held:true,k:420,d:36});states.set(el,s);
    el.setAttribute('data-living','');el.setAttribute('data-held','');
    pointers.set(e.pointerId,{el,s,x:e.clientX,y:e.clientY,r,large});wake();
  }
  function release(id,cancel=false){
    const p=pointers.get(id);if(!p)return;pointers.delete(id);
    if(p.input){
      const {el,input}=p;el.removeAttribute('data-dragging');el.style.removeProperty('--thumb-x');el.style.removeProperty('--thumb-s');
      if(!cancel&&p.drag){
        dragClicks.add(input);
        const next=p.pos>=.5;
        if(input.checked!==next){input.checked=next;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));}
        setTimeout(()=>dragClicks.delete(input),400);
      }
      return;
    }
    p.s.held=false;p.s.to=[0,0,1,0];p.s.k=290;p.s.d=27;p.el.removeAttribute('data-held');wake();
  }
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const input=e.target.closest('.sw2 input[type=checkbox]');
    if(input&&!input.disabled){const el=input.closest('.sw2');const r=el.getBoundingClientRect();pointers.set(e.pointerId,{el,input,x:e.clientX,y:e.clientY,r,pos:input.checked?1:0,drag:false});return;}
    if(reduced.matches)return;
    const el=e.target.closest(PRESS);if(el&&!el.closest('[inert]')&&!el.matches(':disabled'))press(e,el);
  },{passive:true});
  window.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(p.input){
      if(!p.drag&&Math.abs(dx)>5&&Math.abs(dx)>Math.abs(dy)){p.drag=true;p.el.setAttribute('data-dragging','');try{p.input.setPointerCapture(e.pointerId);}catch{}}
      if(!p.drag)return;
      const travel=p.r.width-32;p.pos=clamp((e.clientX-p.r.left-16)/Math.max(1,travel),0,1);
      p.el.style.setProperty('--thumb-x',`${p.pos*travel}px`);p.el.style.setProperty('--thumb-s','.94');return;
    }
    const limit=p.large?4:9;
    p.s.to=[limit*Math.tanh(dx/42),limit*Math.tanh(dy/42),p.large ? .965 : .925,clamp(dx*.035,-2,2)];wake();
  },{passive:true});
  window.addEventListener('pointerup',e=>release(e.pointerId),{passive:true});
  window.addEventListener('pointercancel',e=>release(e.pointerId,true),{passive:true});
  window.addEventListener('blur',()=>{for(const id of pointers.keys())release(id,true);});
  document.addEventListener('click',e=>{
    const input=e.target.closest('.sw2 input[type=checkbox]');
    if(input&&dragClicks.has(input)){dragClicks.delete(input);e.preventDefault();e.stopImmediatePropagation();}
  },true);
  // Keep the source, then measure the panel after the app has built its content.
  document.addEventListener('click',e=>{
    const trigger=e.target.closest('#btnFilt,#btnTags,#btnKey,#btnFavs');
    if(trigger) panelAnchor=trigger;
  },true);
  reduced.addEventListener('change',()=>{if(reduced.matches){for(const id of pointers.keys())release(id,true);wake();}});
}

let panelAnchor=null;
export function preparePanelOrigin(sheet){
  if(sheet.classList.contains('open'))return;
  const trigger=panelAnchor;panelAnchor=null;
  if(!trigger?.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches){sheet.removeAttribute('data-origin');return;}
  const a=trigger.getBoundingClientRect();
  const w=sheet.offsetWidth,h=sheet.offsetHeight;if(!w||!h)return;
  const cs=getComputedStyle(sheet);const right=parseFloat(cs.right)||0,bottom=parseFloat(cs.bottom)||0;
  const left=innerWidth-right-w,top=innerHeight-bottom-h;
  sheet.style.transition='none';
  sheet.style.setProperty('--origin-x',`${a.left+a.width/2-left-w/2}px`);
  sheet.style.setProperty('--origin-y',`${a.top+a.height/2-top-h/2}px`);
  sheet.style.setProperty('--origin-sx',String(clamp(a.width/w,.08,.28)));
  sheet.style.setProperty('--origin-sy',String(clamp(a.height/h,.05,.22)));
  sheet.setAttribute('data-origin','');
  void sheet.offsetWidth;
  sheet.style.removeProperty('transition');
  void sheet.offsetWidth;
}
