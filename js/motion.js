// A single on-demand spring scheduler. Stops when all animations settle.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const jobs = new Map();
let frame = 0;
function tick(now) {
  frame = 0;
  for (const [key, j] of jobs) {
    const dt = Math.min(.032, Math.max(.001, (now - j.time) / 1000)); j.time = now;
    for (let t = dt; t > 0;) { const step = Math.min(t, 1 / 120); t -= step; j.v += ((j.to - j.x) * j.k - j.v * j.d) * step; j.x += j.v * step; }
    if (reduced.matches || (Math.abs(j.to - j.x) < .001 && Math.abs(j.v) < .015)) { j.draw(j.to); jobs.delete(key); }
    else j.draw(j.x);
  }
  if (jobs.size) frame = requestAnimationFrame(tick);
}
export function spring(key, from, to, draw, k = 360, d = 25) {
  if (reduced.matches) { jobs.delete(key); draw(to); return; }
  const old = jobs.get(key); jobs.set(key, { x: old?.x ?? from, v: old?.v ?? 0, to, draw, k, d, time: performance.now() });
  if (!frame) frame = requestAnimationFrame(tick);
}
export function stopSpring(key) { jobs.delete(key); }
const ns = 'http://www.w3.org/2000/svg';
const paths = {
 search:'M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15ZM16 16l5 5',
 arrow_forward:'M4 12h16M13 5l7 7-7 7', arrow_upward:'M12 20V4M5 11l7-7 7 7',
 close:'M6 6l12 12M18 6 6 18', expand_more:'M5 9l7 7 7-7', chevron_left:'M15 5l-7 7 7 7', chevron_right:'M9 5l7 7-7 7',
 favorite:'M12 20C9 17 3 13 3 8a4.8 4.8 0 0 1 9-2 4.8 4.8 0 0 1 9 2c0 5-6 9-9 12Z',
 videocam:'M3 6h12v12H3zM15 10l6-4v12l-6-4', shield:'M12 3 4 6v6c0 5 5 8 8 9 3-1 8-4 8-9V6Z',
 tune:'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h2m4 0h10M10 3v6M15 9v6M6 15v6',
 label:'M3 4h9l9 8-9 8H3Z', key:'M14 4a5 5 0 1 1-3 9L4 20H2v-3l8-8a5 5 0 0 1 4-5Z',
 share:'M8 12l8-5M8 12l8 5M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM22 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', upload:'M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5',
 content_copy:'M8 8h13v13H8zM16 8V3H3v13h5', open_in_new:'M13 3h8v8m0-8L10 14M10 3H3v18h18v-7',
 play_circle:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM10 8l6 4-6 4Z', star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
 person_search:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM3 20v-2a6 6 0 0 1 6-5h2M19 19l3 3M17 20a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z', content_paste_go:'M8 4H4v17h16v-5M8 2h8v5H8zM12 12h9m-4-4 4 4-4 4', add:'M12 4v16M4 12h16', delete:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7', check:'m4 12 5 5L20 6', settings:'M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'
};
const labels={go:'Поиск',btnFavs:'Избранное',btnFilt:'Фильтры',btnTags:'Теги',btnKey:'Настройки API',sClose:'Закрыть панель',lbShare:'Поделиться',lbDl:'Скачать',lbCopy:'Копировать',lbHeart:'Избранное',lbExt:'Открыть',lbX:'Закрыть',lbP:'Назад',lbN:'Вперёд',top:'Наверх'};
function decorate(el) {
 if (el.classList.contains('has-svg')) return;
 const name=el.textContent.trim(); if (!paths[name]) return;
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','ui-icon');svg.setAttribute('data-icon',name);svg.setAttribute('aria-hidden','true');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');
 const path=document.createElementNS(ns,'path');path.setAttribute('d',paths[name]);svg.append(path);el.replaceChildren(svg);el.classList.add('has-svg');
}
export function initMotion() {
  document.querySelectorAll('.ms').forEach(decorate);
  for (const [id,label] of Object.entries(labels)) document.getElementById(id)?.setAttribute('aria-label',label);
  const root=document.body;
  const heartStates=new WeakMap();
  const heartDraw=(el)=>{const path=el.querySelector('svg[data-icon="favorite"] path');if(!path)return;const next=el.classList.contains('f')||el.closest('.card')?.classList.contains('isfav')?1:0;const prev=heartStates.get(path)??0;if(prev===next)return;heartStates.set(path,next);spring(path,prev,next,t=>{const a=Math.max(0,Math.min(1,t));path.setAttribute('d',`M12 ${20+a}C${9-a} 17 3 13 3 8a${4.8+a*.2} ${4.8+a*.2} 0 0 1 9 -2 ${4.8+a*.2} ${4.8+a*.2} 0 0 1 9 2c0 5 ${-6+a} 9 -9 ${12+a}Z`);},340,23);};
  new MutationObserver(records=>{for(const r of records){if(r.target.matches('.ms.has-svg'))heartDraw(r.target);else if(r.target.matches('.card')){const el=r.target.querySelector('.fav');if(el)heartDraw(el);}}}).observe(root,{attributes:true,attributeFilter:['class'],subtree:true});
  new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1){if(n.matches('.ms'))decorate(n);n.querySelectorAll('.ms').forEach(decorate);}}).observe(root,{childList:true,subtree:true});
  const seg=document.getElementById('seg');const pill=seg.querySelector('.pill');let x=0, w=1;
  const update=()=>{const state=seg.dataset.a;const nx=state==='1'?1:0;const nw=state==='both'?2.06:1;const draw=()=>{pill.style.transform=`translateX(${x*100}%) translateX(${x*4}px) scaleX(${w})`;};spring(pill,x,nx,v=>{x=v;draw()});spring(seg,w,nw,v=>{w=v;draw()});};
  pill.style.transition='opacity .22s';pill.style.transformOrigin='left center';new MutationObserver(update).observe(seg,{attributes:true,attributeFilter:['data-a']});update();
  // Press/release is interruptible and reversible, not a queued animation.
  const active=new Map();const selector='.ib,.dab,.segb,.btn,.qt,.chip,.lbt button,.md3p-btn';
  function release(e){const el=active.get(e.pointerId);if(!el)return;active.delete(e.pointerId);spring(el,.9,1,v=>{el.style.scale=v===1?'':String(v)},440,28);}
  root.addEventListener('pointerdown',e=>{const el=e.target.closest(selector);if(!el||el.disabled||reduced.matches)return;active.set(e.pointerId,el);spring(el,1,.91,v=>el.style.scale=String(v),520,33);},{passive:true});
  window.addEventListener('pointerup',release,{passive:true});window.addEventListener('pointercancel',release,{passive:true});window.addEventListener('blur',()=>{for(const [pointerId] of active)release({pointerId})});
}
// Real SVG path interpolation: two matching polygons, each with four vertices.
const playShapes=[[8,5,16,9,16,15,8,19,16,9,20,12,16,15,16,9],[6,5,10,5,10,19,6,19,14,5,18,5,18,19,14,19]];
const playProgress=new WeakMap();
export function morphPlay(path,playing){if(!path)return;const to=playing?1:0,from=playProgress.get(path)??0;spring(path,from,to,t=>{t=Math.max(0,Math.min(1,t));playProgress.set(path,t);const v=playShapes[0].map((n,i)=>n+(playShapes[1][i]-n)*t);path.setAttribute('d',`M${v[0]} ${v[1]}L${v[2]} ${v[3]}L${v[4]} ${v[5]}L${v[6]} ${v[7]}ZM${v[8]} ${v[9]}L${v[10]} ${v[11]}L${v[12]} ${v[13]}L${v[14]} ${v[15]}Z`);},340,29);}
