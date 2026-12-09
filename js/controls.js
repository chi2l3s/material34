// Custom menu buttons backed by the original select value for compatibility.
// Hidden selects are not interactive; buttons retain keyboard semantics.
let active;
function close(focus = false) {
  if (!active) return;
  const {root, trigger} = active; active = null;
  root.classList.remove('open'); trigger.setAttribute('aria-expanded','false');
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
    const list = document.createElement('div'); list.className = 'glass-options'; list.setAttribute('role','listbox'); list.setAttribute('aria-label',heading); list.id = `${select.id}-options`; trigger.setAttribute('aria-controls',list.id);
    const options = [...select.options].map((opt,i) => {
      const b = document.createElement('button'); b.type='button'; b.className='glass-option'; b.setAttribute('role','option'); b.tabIndex=-1;
      const label = document.createElement('span'); label.textContent=opt.textContent;
      const mark=document.createElement('span'); mark.className='ms menu-check'; mark.textContent='check'; b.append(label,mark); b.disabled=opt.disabled;
      b.onclick=()=>{select.selectedIndex=i; sync(); close(true); select.dispatchEvent(new Event('change',{bubbles:true}));}; list.append(b); return b;
    });
    function sync(){text.textContent=select.selectedOptions[0]?.textContent || ''; trigger.setAttribute('aria-label',`${heading}: ${text.textContent}`); options.forEach((b,i)=>b.setAttribute('aria-selected',String(i===select.selectedIndex)));}
    function open(){close(); active={root,trigger}; root.classList.add('open'); trigger.setAttribute('aria-expanded','true'); (options[select.selectedIndex] || options[0])?.focus();}
    trigger.onclick=()=>active?.root===root?close(true):open();
    trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open();}};
    root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}else if(e.key==='Tab'){close();}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&active?.root===root){e.preventDefault(); const usable=options.filter(b=>!b.disabled); const i=usable.indexOf(document.activeElement); const next=e.key==='Home'?0:e.key==='End'?usable.length-1:(i+(e.key==='ArrowDown'?1:-1)+usable.length)%usable.length; usable[next]?.focus();}});
    select.addEventListener('change',sync); root.append(trigger,list); select.after(root); sync();
  }
}
