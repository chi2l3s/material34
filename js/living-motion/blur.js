import {clamp,physics,reduced} from './tokens.js';
let serial=0;const ns='http://www.w3.org/2000/svg';
export function directionalBlur(element){
  const svg=document.createElementNS(ns,'svg'), filter=document.createElementNS(ns,'filter'), blur=document.createElementNS(ns,'feGaussianBlur');
  const id=`living-velocity-${++serial}`;svg.setAttribute('class','morph-def');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.setAttribute('aria-hidden','true');
  for(const [k,v] of Object.entries({id,x:'-20%',y:'-20%',width:'140%',height:'140%','color-interpolation-filters':'sRGB'}))filter.setAttribute(k,v);
  blur.setAttribute('stdDeviation','0 0');filter.append(blur);svg.append(filter);document.body.append(svg);
  let enabled=false;
  return {draw(vx,vy){const x=clamp(Math.abs(vx)/850,0,physics.blurLimit),y=clamp(Math.abs(vy)/850,0,physics.blurLimit);if(reduced.matches||Math.max(x,y)<.13){this.clear();return}blur.setAttribute('stdDeviation',`${x.toFixed(2)} ${y.toFixed(2)}`);if(!enabled){element.style.filter=`url(#${id})`;enabled=true}},clear(){if(enabled){element.style.removeProperty('filter');enabled=false}blur.setAttribute('stdDeviation','0 0')},dispose(){this.clear();svg.remove()}};
}
