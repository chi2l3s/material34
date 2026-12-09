export const physics=Object.freeze({
  light:{k:390,d:31}, medium:{k:320,d:30}, heavy:{k:245,d:30},
  glass:{k:320,d:29}, release:{k:290,d:27}, blurLimit:3.2
});
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
export const reduced=matchMedia('(prefers-reduced-motion: reduce)');
