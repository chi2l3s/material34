import {spring} from './spring.js';
import {clamp,physics} from './tokens.js';
let state=0;
// One matte surface: the lower edge of the search field becomes the list.
export function flowSearch(expanded){
  const list=document.getElementById('ac'), root=list?.closest('.sw');if(!list||!root)return;
  root.dataset.searchFlow='';
  if(expanded){list.classList.add('open');list.inert=false;list.style.visibility='visible';root.dataset.searchExpanded='';}
  else{list.classList.remove('open');list.inert=true;list.style.visibility='visible'}
  const max=Math.min(list.scrollHeight+2,innerHeight*.45), to=expanded?max:0;
  spring(list,state,to,(h,v,done)=>{
    state=Math.max(0,h);list.style.setProperty('--ac-height',`${state}px`);
    root.style.setProperty('--search-progress',String(clamp(state/42)));
    list.style.setProperty('--ac-reveal',String(clamp(state/36)));
    if(done){if(!expanded){delete root.dataset.searchExpanded;list.style.visibility='hidden'}else list.style.visibility='visible';}
  },physics.medium.k,physics.medium.d);
}
