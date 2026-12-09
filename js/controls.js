import { spring, stopSpring } from './motion.js?v=4';
// Custom menu buttons backed by the original select value for compatibility.
// Hidden selects are not interactive; buttons retain keyboard semantics.
let active;
// The list is an extension of the trigger surface, not a second popup.
function flowOptions(root, list, expanded) {
  const start=list.getBoundingClientRect().height;
  root.classList.toggle('open', expanded);
  list.inert=!expanded;
  list.style.setProperty('transition','none');
  list.style.setProperty('visibility','visible');
  list.style.setProperty('overflow','hidden');
  list.style.setProperty('max-height',`${start}px`);
  list.style.setProperty('opacity','1');
  const end=expanded?Math.min(290,list.scrollHeight):0;
  // Padding is kept in the list's normal CSS; clipping is the animated boundary.
  spring(list,start,end,h=>{
    if(!list.isConnected){stopSpring(list);return;}
    list.style.setProperty('max-height',`${Math.max(0,Math.min(290,h))}px`);
    list.style.setProperty('opacity',String(Math.min(1,Math.max(0,h/34))));
    if(h===end){for(const p of ['transition','visibility','overflow','max-height','opacity'])list.style.removeProperty(p);}
  },340,34);
}
function close(focus = false) {
  if (!active) return;
  const {root, trigger, list} = active; active = null;
  flowOptions(root,list,false); trigger.setAttribute('aria-expanded','false');
  if (focus && trigger.isConnected) trigger.focus();
}
document.addEventListener('pointerdown', e => { if(active && !active.root.contains(e.target)) close(); });
export function upgradeSelects(scope) {
  if(active && !active.root.isConnected) close();
  for (const select of scope.querySelectorAll('select:not([data-upgraded])')) {
    select.dataset.upgraded = '1'; select.hidden = true; select.tabIndex = -1;
    const root = document.createElement('div'); root.className = 'glass-menu';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'glass-trigger rp'; trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-expanded','false');
    const heading = select.closest('.sec')?.querySelector('h3')?.textContent || 'Выбор';
    const text = document.createElement('span'); const arrow = document.createElement('span'); arrow.className = 'ms'; arrow.textContent = 'expand_more'; trigger.append(text,arrow);
    const list = document.createElement('div'); list.className = 'glass-options'; list.inert=true; list.setAttribute('role','listbox'); list.setAttribute('aria-label',heading); list.id = `${select.id}-options`; trigger.setAttribute('aria-controls',list.id);
    const options = [...select.options].map((opt,i) => {
      const b = document.createElement('button'); b.type='button'; b.className='glass-option'; b.setAttribute('role','option'); b.tabIndex=-1;
      const label = document.createElement('span'); label.textContent=opt.textContent;
      const mark=document.createElement('span'); mark.className='ms menu-check'; mark.textContent='check'; b.append(label,mark); b.disabled=opt.disabled;
      b.onclick=()=>{select.selectedIndex=i; sync(); close(true); select.dispatchEvent(new Event('change',{bubbles:true}));}; list.append(b); return b;
    });
    function sync(){text.textContent=select.selectedOptions[0]?.textContent || ''; trigger.setAttribute('aria-label',`${heading}: ${text.textContent}`); options.forEach((b,i)=>b.setAttribute('aria-selected',String(i===select.selectedIndex)));}
    function open(){close(); active={root,trigger,list}; flowOptions(root,list,true); trigger.setAttribute('aria-expanded','true'); (options[select.selectedIndex] || options[0])?.focus();}
    trigger.onclick=()=>active?.root===root?close(true):open();
    trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open();}};
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}else if(e.key==='Tab'){close();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&active?.root===root){e.preventDefault(); const usable=options.filter(b=>!b.disabled); const i=usable.indexOf(document.activeElement); const next=e.key==='Home'?0:e.key==='End'?usable.length-1:(i+(e.key==='ArrowDown'?1:-1)+usable.length)%usable.length; usable[next]?.focus();}});
    select.addEventListener('change',sync); root.append(trigger,list); select.after(root); sync();
  }
}
