import {spring} from './spring.js';
import {clamp,mix,smooth,physics} from './tokens.js';
import {directionalBlur} from './blur.js';
const bounds=el=>{const r=el?.getBoundingClientRect();return r&&r.width>0&&r.height>0?r:null};
// Clip a single fixed-size destination shell; the content is never scaled.
export class DetailMorph {
  constructor(panel){this.panel=panel;this.p=0;this.target=0;this.blur=directionalBlur(panel);this.key={};this.anchor=null;this.onEnd=null;}
  open(anchor){
    if(this.target===1)return;
    if(this.p===0){this.anchor=anchor;this.start=bounds(anchor);this.anchor?.setAttribute('data-detail-source','');}
    this.target=1;this.panel.classList.add('open');this.panel.dataset.detailMotion='';this.panel.inert=true;
    this.run();
  }
  close(done){if(this.target===0)return false;this.target=0;this.onEnd=done;this.panel.inert=true;const r=bounds(this.anchor);if(r)this.start=r;this.panel.dataset.detailMotion='';this.run();return true;}
  run(){const panel=this.panel;
    const paint=(p,v,done)=>{this.p=clamp(p);const t=this.p;const W=innerWidth,H=innerHeight,a=this.start;const left=a?clamp(a.left,0,W-1):W*.45,top=a?clamp(a.top,0,H-1):H*.45,right=a?clamp(W-a.right,0,W-1):W*.45,bottom=a?clamp(H-a.bottom,0,H-1):H*.45;
      if(!done){panel.style.clipPath=`inset(${top*(1-t)}px ${right*(1-t)}px ${bottom*(1-t)}px ${left*(1-t)}px round ${20*(1-t)}px)`;panel.style.setProperty('--detail-reveal',String(smooth(.12,.85,t)));panel.style.opacity=String(mix(.82,1,t));this.blur.draw(v*(left-right)/2,v*(top-bottom)/2)}
      if(done){panel.style.removeProperty('clip-path');panel.style.removeProperty('--detail-reveal');panel.style.removeProperty('opacity');this.blur.clear();delete panel.dataset.detailMotion;if(this.target){panel.inert=false;}else{panel.classList.remove('open');panel.inert=true;this.anchor?.removeAttribute('data-detail-source');this.anchor=null;this.onEnd?.();this.onEnd=null;}}
    };
    spring(this.key,this.p,this.target,paint,physics.heavy.k,physics.heavy.d);
  }
}
