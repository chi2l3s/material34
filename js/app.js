import { initLivingMotion } from './living-motion/index.js?v=2';
import { readQuery, queryText } from './query.js';
import { initRefraction } from "./refraction.js?v=5";
import { initMotion } from './motion.js?v=5';
import { initLiving } from './living.js?v=6';
import { S, load, save, rebuildExclude, unique } from './state.js';
import { fetchAc } from './api.js?v=3';
import {
  $, toast, syncTog, hint, renderQ, renderChips,
  closeAc, renderAc, hlAc, selAc, doSearch,
  openLb, closeLb, openSheet, closeSheet
} from './ui.js?v=7';

load();
const restored = readQuery();
$('q').value = queryText();
initMotion();
initLiving();
initRefraction();
initLivingMotion();

let acT, acSeq = 0;
$('q').addEventListener('input', () => {
  clearTimeout(acT);
  const seq = ++acSeq;
  const last = ($('q').value.split(/\s+/).pop() || '');
  const qq = last.replace(/^-/, '');
  if (qq.length < 2) { closeAc(); return; }
  acT = setTimeout(async () => {
    try {
      const results = await fetchAc(qq, last.charAt(0) === '-');
      if (seq !== acSeq) return;
      S.ac = results;
      S.acI = -1;
      renderAc();
    } catch (e) { if (seq === acSeq) closeAc(); }
  }, 130);
});

$('q').addEventListener('keydown', e => {
  if (!$('ac').classList.contains('open')) {
    if (e.key === 'Enter') { e.preventDefault(); $('go').click(); }
    return;
  }
  if (e.key === 'ArrowDown') { e.preventDefault(); S.acI = Math.min(S.acI + 1, S.ac.length - 1); hlAc(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); S.acI = Math.max(S.acI - 1, 0); hlAc(); }
  else if (e.key === 'Enter') { e.preventDefault(); if (S.acI >= 0) selAc(S.ac[S.acI]); else $('go').click(); }
  else if (e.key === 'Escape') closeAc();
});

document.addEventListener('click', e => { if (!e.target.closest('.sw')) closeAc(); });

$('go').onclick = () => {
  const parts = $('q').value.trim().split(/\s+/).filter(Boolean);
  const inc = [], exc = [];
  parts.forEach(p => p.charAt(0) === '-' ? exc.push(p.slice(1).toLowerCase()) : inc.push(p.toLowerCase()));
  S.tags = unique(inc);
  S.manualExclude = unique(exc.filter(Boolean));
  rebuildExclude();
  renderChips(doSearch); renderQ(doSearch); closeAc(); doSearch(true);
};

$('tVid').onclick = () => { S.video = !S.video; syncTog(); save(); hint(); renderQ(doSearch); doSearch(true); };
$('tTrad').onclick = () => { S.trad = !S.trad; rebuildExclude(); syncTog(); save(); renderChips(doSearch); hint(); doSearch(true); };

$('lbX').onclick = closeLb;
$('lbP').onclick = () => { if (S.idx > 0) openLb(S.idx - 1); };
$('lbN').onclick = () => { if (S.idx < S.posts.length - 1) openLb(S.idx + 1); };

document.addEventListener('keydown', e => {
  if (!$('lb').classList.contains('open')) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') $('lbP').click();
  if (e.key === 'ArrowRight') $('lbN').click();
  if (e.key === ' ') {
    e.preventDefault();
    const v = $('lbc').querySelector('video');
    if (v) v.paused ? v.play() : v.pause();
  }
});

$('scrim').onclick = closeSheet;
$('sClose').onclick = closeSheet;

$('sOk').onclick = () => {
  if ($('fRating')) {
    S.rating = $('fRating').value;
    S.minScore = +$('fScore').value;
    S.type = $('fType').value;
    S.sort = $('fSort').value;
    S.noAI = $('fAI').checked;
    S.trad = $('fTrad').checked;
    S.video = $('fVid').checked;
    S.customBL = ($('fBL').value || '').trim().split(/\s+/).filter(Boolean);
    S.theme = $('fTheme').value;
    document.documentElement.setAttribute('data-theme', S.theme);
    rebuildExclude(); syncTog(); hint(); renderQ(doSearch);
  }
  if ($('uid')) {
    S.uid = $('uid').value.trim();
    S.key = $('key').value.trim();
    S.cors = $('cors').value.trim();
  }
  save(); closeSheet(); doSearch(true);
};

$('sReset').onclick = () => {
  S.tags = []; S.manualExclude = []; S.video = false; S.trad = false; S.noAI = false;
  S.rating = ''; S.minScore = 0; S.type = 'all'; S.sort = 'id'; S.customBL = [];
  rebuildExclude(); $('q').value = '';
  syncTog(); hint(); renderChips(doSearch); renderQ(doSearch); save(); closeSheet(); doSearch(true);
};

$('btnFilt').onclick = () => openSheet('filters');
$('btnTags').onclick = () => openSheet('tags');
$('btnKey').onclick = () => openSheet('key');
$('btnFavs').onclick = () => openSheet('favs');
$('more').onclick = () => doSearch(false);
$('logo').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

let scrollFrame = 0;
window.addEventListener('scroll', () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    $('bar').classList.toggle('sc', window.scrollY > 8);
    $('top').classList.toggle('show', window.scrollY > 500);
  });
}, {passive:true});
// Trigger only near the stable footer; avoid polling layout on every scroll.
if ('IntersectionObserver' in window) {
  const footer = $('feedFooter');
  let near = false, autoBusy = false;
  async function loadNear() {
    if (autoBusy || S.loading || !S.more || $('lm').hidden || !S.uid || !S.key) return;
    if (footer.getBoundingClientRect().top > innerHeight + 800) return;
    autoBusy = true;
    try { await doSearch(false); }
    finally { autoBusy = false; }
  }
  const observer = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) loadNear();
  }, {rootMargin:'0px 0px 800px 0px'});
  observer.observe(footer);
  // Recheck after a successful append, not after errors or empty filtered pages.
  document.addEventListener('feed:updated', () => requestAnimationFrame(loadNear));
}

$('top').onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

syncTog();
hint();
renderQ(doSearch);
renderChips(doSearch);

if (restored && S.key && S.uid) doSearch(true);
if (!S.key || !S.uid) {
  setTimeout(() => { openSheet('key'); toast('Вставь свой API-ключ'); }, 300);
}
