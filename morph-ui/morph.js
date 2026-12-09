// A single surface, interruptible spring, no runtime dependencies.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix = (a,b,t) => a+(b-a)*t;
let sequence=0;
export class MorphMenu {
  constructor(trigger, surface, {width=360, gap=12, radius=26}={}) {
    this.trigger=trigger; this.surface=surface; this.width=width; this.gap=gap; this.radius=radius;
    this.content=surface.querySelector('[data-morph-content]');
    this.glyph=surface.querySelector('[data-morph-glyph]');
    if(!this.content || !this.glyph) throw new Error('Morph surface requires content and glyph');
    this.id=++sequence; this.p=0; this.v=0; this.target=0; this.raf=0; this.last=0; this.abort=new AbortController();
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    this.scrim=document.createElement('div'); this.scrim.className='morph-scrim'; this.scrim.hidden=true; document.body.append(this.scrim,surface);
    surface.hidden=true; surface.inert=true; surface.setAttribute('role','dialog'); surface.setAttribute('aria-modal','true');
    if(!surface.id) surface.id=`morph-menu-${this.id}`;
    trigger.setAttribute('aria-controls',surface.id); trigger.setAttribute('aria-expanded','false'); trigger.setAttribute('aria-haspopup','dialog');
    // Directional blur is applied only during animation, to the moving surface.
    const ns='http://www.w3.org/2000/svg'; this.svg=document.createElementNS(ns,'svg');
    this.svg.setAttribute('width','0');this.svg.setAttribute('height','0');this.svg.setAttribute('aria-hidden','true');this.svg.classList.add('morph-filter-def');
    const filter=document.createElementNS(ns,'filter'); filter.id=`morph-blur-${this.id}`;
    for(const [k,v] of Object.entries({x:'-30%',y:'-30%',width:'160%',height:'160%','color-interpolation-filters':'sRGB'}))filter.setAttribute(k,v);
    this.blur=document.createElementNS(ns,'feGaussianBlur');this.blur.setAttribute('stdDeviation','0 0');filter.append(this.blur);this.svg.append(filter);document.body.append(this.svg);
    const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:this.abort.signal});
    on(trigger,'click',()=>this.toggle()); on(this.scrim,'click',()=>this.close());
    on(surface,'click',e=>{if(e.target.closest('[data-morph-close]'))this.close()});
    on(document,'keydown',e=>{if(e.key==='Escape'&&this.target){e.preventDefault();this.close()}if(e.key==='Tab'&&this.target&&this.p>=.99)this.trap(e)});
    on(window,'resize',()=>{if(this.target||this.p>0){this.measure();this.paint();}});
    on(window,'scroll',()=>{if(this.target||this.p>0){this.measure();this.paint();} });
    on(this.reduced,'change',()=>{if(this.reduced.matches && (this.target||this.p>0||this.raf)){this.finish()}});
  }
  measure(){
    const r=this.trigger.getBoundingClientRect();const viewW=document.documentElement.clientWidth,viewH=window.innerHeight;
    const cs=getComputedStyle(this.trigger); const corner=parseFloat(cs.borderTopLeftRadius)||Math.min(r.width,r.height)/2;
    const width=Math.max(1,Math.min(this.width,viewW-this.gap*2));
    this.content.style.width=`${Math.max(1,width-2)}px`;this.content.style.maxHeight=`${Math.max(1,viewH-this.gap*2-2)}px`;
    const height=Math.min(this.content.offsetHeight+2,viewH-this.gap*2);
    const x=clamp(r.left+r.width/2-width/2,this.gap,Math.max(this.gap,viewW-width-this.gap));
    const above=r.top-this.gap-height, below=r.bottom+this.gap;
    const y=above>=this.gap?above:below+height<=viewH-this.gap?below:clamp(r.top+r.height/2-height/2,this.gap,Math.max(this.gap,viewH-height-this.gap));
    this.from={x:r.left,y:r.top,w:r.width,h:r.height,r:corner};this.to={x,y,w:width,h:height,r:this.radius};
  }
  toggle(){this.target?this.close():this.open()}
  open(){
    if(this.target===1)return;
    if(this.p===0&&!this.raf){this.surface.hidden=false;this.scrim.hidden=false;this.measure();this.trigger.dataset.morphSource='';this.paint();}
    this.target=1;this.trigger.setAttribute('aria-expanded','true');this.surface.inert=false;
    this.scrim.style.pointerEvents='auto';this.wake();
  }
  close(){if(!this.target)return;this.target=0;this.surface.inert=true;this.trigger.setAttribute('aria-expanded','false');this.wake();}
  wake(){if(this.reduced.matches){this.finish();return}if(!this.raf){this.last=performance.now();this.raf=requestAnimationFrame(t=>this.tick(t))}}
  tick(now){this.raf=0;let dt=clamp((now-this.last)/1000,.001,.04);this.last=now;
    // Semi-implicit integration with bounded substeps; retain velocity on reversal.
    while(dt>0){const h=Math.min(dt,1/120);dt-=h;this.v+=(300*(this.target-this.p)-30*this.v)*h;this.p+=this.v*h;}
    if(Math.abs(this.target-this.p)<.0015&&Math.abs(this.v)<.025){this.finish();return}
    this.paint();this.raf=requestAnimationFrame(t=>this.tick(t));
  }
  paint(){if(!this.from||!this.to)return;
    const a=this.from,b=this.to,t=clamp(this.p);const {style}=this.surface;
    // No layout reads per frame. Menu content keeps its final dimensions.
    const w=mix(a.w,b.w,t),h=mix(a.h,b.h,t),x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
    style.width=`${w}px`;style.height=`${h}px`;style.transform=`translate3d(${x}px,${y}px,0)`;style.borderRadius=`${Math.min(w/2,h/2,mix(a.r,b.r,t))}px`;
    style.setProperty('--morph-fill',`${t*100}%`);
    this.content.style.opacity=String(smooth(.26,.88,t));
    this.content.style.transform=`translate3d(0,${mix(9,0,smooth(.25,1,t))}px,0)`;
    this.glyph.style.opacity=String(1-smooth(.06,.48,t));this.glyph.style.transform=`translate(-50%,-50%) scale(${mix(1,.72,t)})`;
    this.scrim.style.opacity=String(smooth(0,1,t)*.35);
    const speed=this.v; const dx=(b.x+b.w/2-a.x-a.w/2)*speed/60,dy=(b.y+b.h/2-a.y-a.h/2)*speed/60;
    const blurX=clamp(Math.abs(dx)*.18+Math.abs(b.w-a.w)*Math.abs(speed)/450,0,3.2);
    const blurY=clamp(Math.abs(dy)*.18+Math.abs(b.h-a.h)*Math.abs(speed)/450,0,3.2);
    if(Math.max(blurX,blurY)>.12&&!this.reduced.matches){this.blur.setAttribute('stdDeviation',`${blurX.toFixed(2)} ${blurY.toFixed(2)}`);style.filter=`url(#${this.blur.parentNode.id})`;}
    else{style.filter='none';this.blur.setAttribute('stdDeviation','0 0')}
  }
  finish(){cancelAnimationFrame(this.raf);this.raf=0;this.p=this.target;this.v=0;this.paint();this.surface.style.filter='none';
    if(!this.target){this.surface.hidden=true;this.scrim.hidden=true;this.scrim.style.pointerEvents='none';delete this.trigger.dataset.morphSource;this.trigger.focus({preventScroll:true});}
    else{this.surface.inert=false;this.surface.querySelector('[data-morph-close],button,input,[tabindex="0"]')?.focus({preventScroll:true});}
  }
  trap(e){const nodes=[...this.surface.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length);if(!nodes.length)return;const first=nodes[0],last=nodes.at(-1),active=document.activeElement;if(e.shiftKey&&(active===first||!this.surface.contains(active))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(active===last||!this.surface.contains(active))){e.preventDefault();first.focus()}}
  destroy(){this.target=0;this.finish();this.abort.abort();this.scrim.remove();this.svg.remove();}
}
