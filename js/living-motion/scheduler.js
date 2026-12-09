// A shared, demand-driven animation frame queue. Work scheduled in a frame runs next frame.
let frame=0, serial=0;
const queue=new Map();
function flush(now){
  frame=0;const batch=[...queue];
  for(const [id,fn] of batch){if(!queue.delete(id))continue;try{fn(now)}catch(e){console.error('Motion frame:',e)}}
  if(queue.size&&!frame)frame=requestAnimationFrame(flush);
}
export function requestFrame(fn){const id=++serial;queue.set(id,fn);if(!frame)frame=requestAnimationFrame(flush);return id}
export function cancelFrame(id){queue.delete(id);if(!queue.size&&frame){cancelAnimationFrame(frame);frame=0}}
