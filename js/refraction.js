/* Resolution-aware convex glass. No scene capture, network or animation loop. */
const NS = 'http://www.w3.org/2000/svg';
const XLINK = 'http://www.w3.org/1999/xlink';
const SELECTOR = '.bar,.dock-i,.fab,.toast,.md3p-ov,.md3p-cm,.lbn,.md3p-gfb';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const make = (name, attrs = {}) => {
  const node = document.createElementNS(NS, name);
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
};

/* Rounded-box signed distance, with an outward normal at each pixel. */
export function lensMap(width, height, radius, bevel, depth, ior = 1.48) {
  const ratio = Math.min(1, Math.sqrt(240000 / (width * height)));
  const w = Math.max(2, Math.ceil(width * ratio));
  const h = Math.max(2, Math.ceil(height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  const data = ctx.createImageData(w,h);
  const hw = width/2, hh = height/2;
  const r = clamp(radius, 0, Math.min(hw,hh));
  const scale = Math.max(1, depth * 2.2);
  // A convex circular bevel. Snell's law maps the surface normal to a ray angle.
  // The center stays optically flat; edge rays sample toward the center.
  for (let y=0, p=0; y<h; y++) {
    const py = (y+.5)*height/h-hh;
    for (let x=0; x<w; x++,p+=4) {
      const px = (x+.5)*width/w-hw;
      const qx = Math.abs(px)-hw+r, qy = Math.abs(py)-hh+r;
      const ax = Math.max(0,qx), ay = Math.max(0,qy);
      const len = Math.hypot(ax,ay);
      const sd = len + Math.min(Math.max(qx,qy),0)-r;
      const t = clamp(1+sd/bevel,0,1);
      let dx=0,dy=0;
      if (t>0 && sd<=1) {
        let nx,ny;
        if (len>1e-6) { nx=ax/len*Math.sign(px); ny=ay/len*Math.sign(py); }
        else if(qx>qy) { nx=Math.sign(px); ny=0; }
        else { nx=0; ny=Math.sign(py); }
        const theta = Math.asin(Math.min(.97,t));
        const ray = theta - Math.asin(Math.sin(theta)/ior);
        const offset = Math.min(depth,depth*Math.tan(ray)*1.5);
        dx=-nx*offset; dy=-ny*offset;
      }
      data.data[p]=Math.round(255*clamp(.5+dx/scale,0,1));
      data.data[p+1]=Math.round(255*clamp(.5+dy/scale,0,1));
      data.data[p+2]=128; data.data[p+3]=255;
    }
  }
  ctx.putImageData(data,0,0);
  return {url:canvas.toDataURL('image/png'),scale,w,h};
}

export function initRefraction() {
  const ua = navigator.userAgent;
  // CSS.supports alone also returns true in engines that cannot displace backdrops.
  const chromium = !!(window.chrome || navigator.userAgentData?.brands?.some(b=>/Chrom/i.test(b.brand))) && !/CriOS|FxiOS/i.test(ua);
  if (!chromium || !CSS.supports('backdrop-filter','url(#glass-probe)') || !window.ResizeObserver) return;
  const preference = matchMedia('(prefers-reduced-transparency: reduce)');
  const svg = make('svg', {width:0,height:0,'aria-hidden':'true',focusable:'false'});
  svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none;overflow:hidden';
  const defs = make('defs'); svg.append(defs); document.body.prepend(svg);
  let serial=0, frame=0;
  const entries = new Map(), pending = new Set(), cache = new Map();
  const schedule = el => { pending.add(el); if(!frame) frame=requestAnimationFrame(flush); };
  const resize = new ResizeObserver(items=>{ for(const item of items) schedule(item.target); });
  function flush() {
    frame=0;
    for (const el of pending) {
      const item=entries.get(el);
      if(!item || !el.isConnected) continue;
      const w=el.offsetWidth,h=el.offsetHeight;
      if(!w||!h) continue;
      const cs=getComputedStyle(el);
      const raw=cs.borderTopLeftRadius;
      const radius=clamp(parseFloat(raw)||0,0,raw.includes('%')?10000:Math.min(w,h)/2);
      const r=raw.includes('%')?Math.min(w,h)*radius/100:radius;
      const bevel=Math.max(2,Math.min(19,h*.28,w*.28,Math.max(3,r*.85)));
      const depth=Math.min(19,bevel*1.12);
      const key=[w,h,r.toFixed(2),bevel.toFixed(2)].join(':');
      if(item.key===key) continue;
      try {
        let map=cache.get(key);
        if(!map) { map=lensMap(w,h,r,bevel,depth); cache.set(key,map); if(cache.size>24) cache.delete(cache.keys().next().value); }
        const f=make('filter',{id:item.id,x:0,y:0,width:w,height:h,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
        const img=make('feImage',{x:0,y:0,width:w,height:h,preserveAspectRatio:'none',result:'lens'});
        img.setAttribute('href',map.url); img.setAttributeNS(XLINK,'xlink:href',map.url);
        f.append(img,make('feDisplacementMap',{in:'SourceGraphic',in2:'lens',scale:map.scale,'data-base-scale':map.scale,xChannelSelector:'R',yChannelSelector:'G'}));
        if(item.filter) item.filter.replaceWith(f); else defs.append(f);
        item.filter=f; item.key=key;
        el.style.setProperty('--glass-lens',`url("#${item.id}")`);
        el.setAttribute('data-glass-lens','');
      } catch(e) { el.removeAttribute('data-glass-lens'); console.warn('Glass fallback:',e); }
    }
    pending.clear();
  }
  function attach(el) {
    if(entries.has(el))return;
    entries.set(el,{id:`glass-lens-${++serial}`,key:'',filter:null});
    resize.observe(el); schedule(el);
  }
  function detach(el) {
    const item=entries.get(el); if(!item)return;
    resize.unobserve(el); item.filter?.remove(); pending.delete(el); entries.delete(el);
    el.removeAttribute('data-glass-lens'); el.style.removeProperty('--glass-lens');
  }
  function visit(node,fn) {
    if(node.nodeType!==1)return;
    if(node.matches(SELECTOR))fn(node);
    node.querySelectorAll(SELECTOR).forEach(fn);
  }
  const observer=new MutationObserver(records=>{
    for(const record of records) {
      for(const node of record.removedNodes) visit(node,el=>{if(!el.isConnected)detach(el)});
      for(const node of record.addedNodes) visit(node,el=>{if(el.isConnected)attach(el)});
    }
  });
  function sync() {
    document.documentElement.toggleAttribute('data-refraction',!preference.matches);
    if(preference.matches) {
      observer.disconnect(); for(const el of [...entries.keys()])detach(el);
      cache.clear(); if(frame)cancelAnimationFrame(frame);frame=0;
    } else {
      document.querySelectorAll(SELECTOR).forEach(attach);
      observer.observe(document.body,{childList:true,subtree:true});
    }
  }
  preference.addEventListener('change',sync); sync();
}
