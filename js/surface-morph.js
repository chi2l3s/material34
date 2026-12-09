import {requestFrame,cancelFrame} from './living-motion/scheduler.js';
// Shared surface motion. Geometry is measured at endpoints; contents keep final size.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const ns='http://www.w3.org/2000/svg';
const svgNode=(name,attrs)=>{const node=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);return node};
const bounds=el=>{const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return {x:r.left,y:r.top,w:r.width,h:r.height,r:Math.min(r.width/2,r.height/2,parseFloat(cs.borderTopLeftRadius)||0)}};
export class SurfaceMorph {
  constructor(panel,scrim,close){
    this.panel=panel;this.scrim=scrim;this.onClose=close;this.content=panel.querySelector('.morph-inner');this.glyph=panel.querySelector('.morph-glyph');
    this.p=0;this.v=0;this.target=0;this.raf=0;this.resizeFrame=0;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const svg=svgNode('svg',{width:0,height:0,'aria-hidden':'true',class:'morph-def'});
    const filter=svgNode('filter',{id:'panel-motion-blur',x:'-30%',y:'-30%',width:'160%',height:'160%','color-interpolation-filters':'sRGB'});
    this.blur=svgNode('feGaussianBlur',{stdDeviation:'0 0'});filter.append(this.blur);svg.append(filter);document.body.append(svg);
    document.addEventListener('keydown',e=>{
      if(!this.target||document.querySelector('.lb.open'))return;
      if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();this.onClose();}
      if(e.key==='Tab'&&this.p>=.99)this.trap(e);
    });
    const resize=()=>{if(!this.raf)return;if(!this.resizeFrame)this.resizeFrame=requestFrame(()=>{this.resizeFrame=0;this.measure();this.paint()})};
    window.addEventListener('resize',resize,{passive:true});window.visualViewport?.addEventListener('resize',resize,{passive:true});
    this.reduced.addEventListener('change',()=>{if(this.reduced.matches&&(this.target||this.raf))this.finish()});
  }
  measure(){
    // Briefly restore native final layout synchronously, with no intermediate paint.
    const s=this.panel.style;const scroll=this.panel.querySelector('.sbod').scrollTop;
    this.panel.removeAttribute('data-morphing');
    for(const k of ['width','height','transform','border-radius','filter','--morph-progress','--morph-fill'])s.removeProperty(k);
    this.content.style.removeProperty('width');this.content.style.removeProperty('height');
    this.panel.classList.add('open');
    this.to=bounds(this.panel);
    const a=this.anchor?.isConnected?bounds(this.anchor):null;
    if(a&&a.w&&a.h)this.from=a;
    else this.from={x:this.to.x+this.to.w/2-22,y:this.to.y+this.to.h-54,w:44,h:44,r:22};
    this.panel.setAttribute('data-morphing','');
    this.content.style.width=`${Math.max(1,this.to.w-2)}px`;this.content.style.height=`${Math.max(1,this.to.h-2)}px`;
    this.panel.querySelector('.sbod').scrollTop=scroll;
  }
  open(anchor){
    if(this.target===1){return;}
    if(!this.raf&&this.p===0){
      this.anchor=anchor;this.previousFocus=document.activeElement;
      this.glyph.replaceChildren();const icon=anchor?.querySelector('.ms,svg');if(icon)this.glyph.append(icon.cloneNode(true));
      if(anchor){const cs=getComputedStyle(anchor);this.panel.style.setProperty('--morph-source-color',cs.backgroundColor);this.glyph.style.color=cs.color;anchor.setAttribute('aria-controls',this.panel.id);}
      this.measure();this.anchor?.setAttribute('data-morph-source','');
    }
    this.target=1;this.panel.inert=true;this.anchor?.setAttribute('aria-expanded','true');this.scrim.classList.add('open');this.scrim.dataset.morphScrim='';this.panel.classList.add('open');this.paint();this.wake();
  }
  close(){if(!this.target)return;if(!this.raf){this.measure();this.paint();}this.target=0;this.panel.inert=true;this.anchor?.setAttribute('aria-expanded','false');
    if(this.anchor?.isConnected){const a=bounds(this.anchor);if(a.w&&a.h)this.from=a;}
    this.wake();}
  wake(){if(this.reduced.matches){this.finish();return}if(!this.raf){this.last=performance.now();this.raf=requestFrame(t=>this.tick(t))}}
  tick(now){this.raf=0;let dt=clamp((now-this.last)/1000,.001,.04);this.last=now;
    while(dt>0){const h=Math.min(dt,1/120);dt-=h;this.v+=(300*(this.target-this.p)-30*this.v)*h;this.p+=this.v*h;}
    if(Math.abs(this.target-this.p)<.0015&&Math.abs(this.v)<.025){this.finish();return}
    this.paint();this.raf=requestFrame(t=>this.tick(t));
  }
  paint(){if(!this.from||!this.to)return;const a=this.from,b=this.to,t=clamp(this.p),s=this.panel.style;
    const w=mix(a.w,b.w,t),h=mix(a.h,b.h,t),x=mix(a.x,b.x,t),y=mix(a.y,b.y,t);
    s.width=`${w}px`;s.height=`${h}px`;s.transform=`translate3d(${x}px,${y}px,0)`;s.borderRadius=`${Math.min(w/2,h/2,mix(a.r,b.r,t))}px`;
    s.setProperty('--morph-progress',String(smooth(.23,.89,t)));s.setProperty('--morph-fill',`${t*100}%`);
    this.glyph.style.opacity=String(1-smooth(.06,.48,t));this.glyph.style.transform=`translate(-50%,-50%) scale(${mix(1,.8,t)})`;
    this.scrim.style.opacity=String(smooth(0,1,t));
    const v=Math.abs(this.v),dx=Math.abs(b.x+b.w/2-a.x-a.w/2),dy=Math.abs(b.y+b.h/2-a.y-a.h/2);
    const bx=clamp((dx/60*.18+Math.abs(b.w-a.w)/450)*v,0,3.2),by=clamp((dy/60*.18+Math.abs(b.h-a.h)/450)*v,0,3.2);
    if(Math.max(bx,by)>.12&&!this.reduced.matches){this.blur.setAttribute('stdDeviation',`${bx.toFixed(2)} ${by.toFixed(2)}`);s.filter='url(#panel-motion-blur)';}
    else{s.filter='none';this.blur.setAttribute('stdDeviation','0 0');}
  }
  finish(){cancelFrame(this.raf);this.raf=0;this.p=this.target;this.v=0;this.paint();
    if(!this.target){
      this.panel.classList.remove('open');this.panel.inert=true;this.scrim.classList.remove('open');delete this.scrim.dataset.morphScrim;this.scrim.style.removeProperty('opacity');
      this.anchor?.removeAttribute('data-morph-source');
      this.resetGeometry();
      if(!document.querySelector('.lb.open'))(this.anchor||this.previousFocus)?.focus?.({preventScroll:true});
    }else{
      this.resetGeometry();this.panel.inert=false;
      this.panel.querySelector('#sClose,button')?.focus({preventScroll:true});
    }
  }
  resetGeometry(){this.panel.removeAttribute('data-morphing');for(const k of ['width','height','transform','border-radius','filter','--morph-progress','--morph-fill'])this.panel.style.removeProperty(k);this.content.style.removeProperty('width');this.content.style.removeProperty('height');}
  trap(e){const nodes=[...this.panel.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');if(!nodes.length)return;const first=nodes[0],last=nodes.at(-1),active=document.activeElement;if(e.shiftKey&&(active===first||!this.panel.contains(active))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(active===last||!this.panel.contains(active))){e.preventDefault();first.focus()}}
}
