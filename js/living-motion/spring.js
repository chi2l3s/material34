import {requestFrame,cancelFrame} from './scheduler.js';
import {reduced,physics} from './tokens.js';
const jobs=new Map();let frame=0;
function tick(now){
  frame=0;
  for(const [key,j] of [...jobs]){
    if(jobs.get(key)!==j)continue;
    if(key instanceof Node&&!key.isConnected){jobs.delete(key);continue}
    let dt=Math.min(.04,Math.max(.001,(now-j.time)/1000));j.time=now;
    while(dt>0){const h=Math.min(dt,1/120);dt-=h;j.v+=(j.k*(j.to-j.x)-j.d*j.v)*h;j.x+=j.v*h}
    if(reduced.matches||(Math.abs(j.to-j.x)<.001&&Math.abs(j.v)<.015)){
      jobs.delete(key);j.draw(j.to,0,true);
    }else j.draw(j.x,j.v,false);
  }
  if(jobs.size&&!frame)frame=requestFrame(tick);
}
export function spring(key,from,to,draw,k=physics.medium.k,d=physics.medium.d){
  if(reduced.matches){stopSpring(key);draw(to,0,true);return}
  const old=jobs.get(key);jobs.set(key,{x:old?.x??from,v:old?.v??0,to,draw,k,d,time:performance.now()});
  if(!frame)frame=requestFrame(tick);
}
export function stopSpring(key){jobs.delete(key);if(!jobs.size&&frame){cancelFrame(frame);frame=0}}
reduced.addEventListener('change',()=>{if(reduced.matches&&jobs.size){cancelFrame(frame);frame=0;for(const [key,j] of [...jobs]){if(jobs.get(key)!==j)continue;jobs.delete(key);j.draw(j.to,0,true)}}});
