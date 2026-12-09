import { DetailMorph } from './living-motion/morph.js?v=2';
import { captureLayout } from './living-motion/layout.js';
import { SurfaceMorph } from './surface-morph.js?v=2';
import { queryText, writeQuery } from './query.js';
import { upgradeSelects } from './controls.js?v=3';
import { S, QUICK, SAFE, PAGE, rebuildExclude, unique, isFav, toggleFav, save } from './state.js';
import { fetchAc, fetchPosts, filterPosts, isVideo, videoSrcs } from './api.js?v=3';
import { buildPlayer } from './player.js?v=4';

export const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function toast(m) {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2000);
}

export function syncTog() {
  $('tVid').classList.toggle('on', S.video);
  $('tTrad').classList.toggle('on', S.trad);
  $('tVid').querySelector('.ms').classList.toggle('f', S.video);
  $('tTrad').querySelector('.ms').classList.toggle('f', S.trad);
  $('seg').dataset.a = S.video && S.trad ? 'both' : S.trad ? '1' : S.video ? '0' : 'none';
  $('tVid').setAttribute('aria-pressed', String(S.video));
  $('tTrad').setAttribute('aria-pressed', String(S.trad));
}

export function hint() {
  const p = [];
  if (S.video) p.push('видео');
  if (S.trad) p.push('традиц.');
  if (S.noAI) p.push('без AI');
  if (S.rating) p.push(S.rating);
  if (S.minScore) p.push('score≥' + S.minScore);
  if (S.type !== 'all') p.push(S.type);
  $('hint').textContent = p.length ? 'Фильтры: ' + p.join(' · ') : '';
}

export function renderQ(doSearch) {
  const finishLayout=captureLayout($('qtags'));
  $('qtags').innerHTML = QUICK.map(q => {
    const on = S.tags.includes(q.t) || (q.t === 'video' && S.video);
    return `<button type="button" class="qt rp${on ? ' on' : ''}" data-t="${q.t}" data-layout-key="${q.t}">${q.l}</button>`;
  }).join('');
  finishLayout();
  $('qtags').querySelectorAll('.qt').forEach(b => {
    b.onclick = () => {
      const t = b.dataset.t;
      if (t === 'video') {
        S.video = !S.video; syncTog(); save(); hint(); doSearch(true); renderQ(doSearch); return;
      }
      const i = S.tags.indexOf(t);
      if (i >= 0) S.tags.splice(i, 1); else S.tags.push(t);
      $('q').value = queryText();
      renderChips(doSearch); renderQ(doSearch); doSearch(true);
    };
  });
}

export function renderChips(doSearch) {
  const el = $('chips');
  el.innerHTML = '';
  S.tags.forEach(t => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'chip inc rp';
    c.textContent = t; c.insertAdjacentHTML('beforeend', '<span class="ms x">close</span>');
    c.onclick = () => {
      S.tags = S.tags.filter(x => x !== t);
      $('q').value = queryText();
      renderChips(doSearch); renderQ(doSearch); doSearch(true);
    };
    el.appendChild(c);
  });
  S.exclude.filter(t => !SAFE.includes(t)).forEach(t => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'chip exc rp';
    c.textContent = '−' + t; c.insertAdjacentHTML('beforeend', '<span class="ms x">close</span>');
    c.onclick = () => {
      S.exclude = S.exclude.filter(x => x !== t);
      S.customBL = S.customBL.filter(x => x !== t);
      S.manualExclude = S.manualExclude.filter(x => x !== t);
      $('q').value = queryText();
      renderChips(doSearch); doSearch(true);
    };
    el.appendChild(c);
  });
}

export function closeAc() {
  $('ac').classList.remove('open');
  S.ac = []; S.acI = -1;
}

export function renderAc() {
  const dd = $('ac');
  if (!S.ac.length) { closeAc(); return; }
  dd.innerHTML = S.ac.map((it, i) => {
    const m = it.label.match(/\(([^)]+)\)/);
    return `<div class="aci" data-i="${i}"><span>${it.isEx ? '−' : ''}${esc(it.value)}</span><span class="c">${m ? esc(m[1]) : ''}</span></div>`;
  }).join('');
  dd.querySelectorAll('.aci').forEach(el => {
    el.onclick = () => selAc(S.ac[+el.dataset.i]);
  });
  dd.classList.add('open');
}

export function hlAc() {
  $('ac').querySelectorAll('.aci').forEach((el, i) => el.classList.toggle('act', i === S.acI));
}

export function selAc(it) {
  const inp = $('q');
  const parts = inp.value.split(/\s+/);
  parts[parts.length - 1] = (it.isEx ? '-' : '') + it.value;
  inp.value = parts.join(' ') + ' ';
  closeAc();
  inp.focus();
}

let searchEpoch = 0;
let controller = null, pendingPage = null;
const seenIds = new Set();
const setFooter = (mode, message = '') => {
  const lm = $('lm'), status = $('st'), button = $('more');
  lm.hidden = !['ready', 'loading'].includes(mode);
  status.hidden = !message;
  status.textContent = message;
  $('feedFooter').toggleAttribute('data-error', !!message && mode === 'ready');
  button.disabled = mode === 'loading';
  $('moreLabel').textContent = mode === 'loading' ? 'Загрузка…' : 'Ещё';
};
// A pending prefetch is shared by the next load, rather than requested twice.
function requestPage(page, epoch) {
  if (pendingPage?.page === page && pendingPage.epoch === epoch) return pendingPage.promise;
  const promise = fetchPosts(page, { signal: controller.signal });
  pendingPage = {page, epoch, promise};
  promise.catch(() => { if (pendingPage?.promise === promise) pendingPage = null; });
  return promise;
}
export async function doSearch(reset) {
  if (!reset && (S.loading || !S.more)) return;
  if (reset) {
    writeQuery(); searchEpoch++;
    controller?.abort(); pendingPage = null;
    controller = new AbortController(); seenIds.clear();
    S.page = 0; S.posts = []; S.more = true;
    $('grid').replaceChildren();
    window.scrollTo({top:0, behavior:'instant'});
  }
  if (!controller) controller = new AbortController();
  const epoch = searchEpoch;
  S.loading = true;
  setFooter('loading');
  let advanced = false;
  try {
    const posts = await requestPage(S.page, epoch);
    if (epoch !== searchEpoch) return;
    pendingPage = null;
    if (!posts) { S.more = false; setFooter('end', 'Нужен API-ключ'); return; }
    if (!posts.length) { S.more = false; setFooter('end', S.posts.length ? '' : 'Ничего не найдено'); return; }
    const fresh = filterPosts(posts).filter(p => {
      const id = String(p.id);
      if (seenIds.has(id)) return false;
      seenIds.add(id); return true;
    });
    S.posts.push(...fresh);
    S.page++;
    renderGrid(fresh);
    advanced = fresh.length > 0;
    S.more = posts.length >= PAGE;
    setFooter(S.more ? 'ready' : 'end', !S.more && !S.posts.length ? 'Ничего не найдено' : '');
    if (S.more) requestPage(S.page, epoch).catch(() => {});
  } catch (err) {
    if (epoch !== searchEpoch || err.name === 'AbortError') return;
    pendingPage = null;
    setFooter('ready', err.message);
  } finally {
    if (epoch === searchEpoch) {
      S.loading = false;
      if (advanced) document.dispatchEvent(new Event('feed:updated'));
    }
  }
}

function renderGrid(posts) {
  const frag = document.createDocumentFragment();
  posts.forEach((p, i) => {
    const idx = S.posts.length - posts.length + i;
    const card = document.createElement('div');
    card.className = 'card' + (isFav(p.id) ? ' isfav' : '');
    card.innerHTML =
      `<img src="${esc(p.preview_url || p.sample_url || '')}" alt="" width="256" height="256" loading="${idx < 8 ? 'eager' : 'lazy'}" decoding="async" fetchpriority="${idx < 4 ? 'high' : 'auto'}" referrerpolicy="no-referrer">` +
      '<span class="ms fav">favorite</span>' +
      (isVideo(p) ? '<div class="bd"><span class="ms" style="font-size:12px">play_circle</span></div>' : '') +
      `<div class="sc"><span class="ms" style="font-size:10px">star</span>${p.score || 0}</div>`;
    const img = card.querySelector('img');
    const ready = () => img.classList.add('is-ready');
    img.addEventListener('load', ready, {once:true});
    img.addEventListener('error', () => img.classList.add('is-error'), {once:true});
    if (img.complete && img.naturalWidth) ready();
    let lastTap = 0;
    card.onclick = () => {
      const now = Date.now();
      if (now - lastTap < 280) {
        const on = toggleFav(p);
        card.classList.toggle('isfav', on);
        toast(on ? 'В избранное' : 'Убрано');
        lastTap = 0;
        return;
      }
      lastTap = now;
      setTimeout(() => { if (lastTap && Date.now() - lastTap >= 270) openLb(idx); }, 290);
    };
    frag.appendChild(card);
  });
  $('grid').appendChild(frag);
}

let zScale = 1, zTx = 0, zTy = 0;
let detailMotion;

export function openLb(idx, source = null) {
  if(detailMotion && !detailMotion.target && $('lb').classList.contains('open')) return;
  S.idx = idx;
  const p = S.posts[idx];
  if (!p) return;
  zScale = 1; zTx = 0; zTy = 0;
  const box = $('lbc');
  box.querySelector('.md3p')?.dispose?.();
  box.replaceChildren();

  $('lbHeart').querySelector('.ms').classList.toggle('f', isFav(p.id));
  $('lbHeart').onclick = () => {
    const on = toggleFav(p);
    $('lbHeart').querySelector('.ms').classList.toggle('f', on);
    const cards = $('grid').children;
    if (cards[idx]) cards[idx].classList.toggle('isfav', on);
    toast(on ? 'В избранное' : 'Убрано');
  };
  $('lbExt').onclick = () => window.open('https://rule34.xxx/index.php?page=post&s=view&id=' + p.id, '_blank');
  $('lbDl').onclick = () => {
    const a = document.createElement('a');
    const url = isVideo(p) ? videoSrcs(p)[0] : (p.file_url || p.sample_url); if (!url) return; a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.click();
  };
  $('lbCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(p.tags || ''); toast('Теги скопированы'); }
    catch (e) { toast('Не удалось'); }
  };
  $('lbShare').onclick = async () => {
    const url = 'https://rule34.xxx/index.php?page=post&s=view&id=' + p.id;
    if (navigator.share) { try { await navigator.share({ title: 'R34 #' + p.id, url }); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(url); toast('Ссылка скопирована'); } catch (e) {} }
  };

  if (isVideo(p)) {
    try {
      const player = buildPlayer(videoSrcs(p), {
        onSwipe: dir => { if (dir > 0) $('lbN').click(); else $('lbP').click(); },
        postId: p.id
      });
      box.appendChild(player);
    } catch (err) {
      console.error(err);
      const fallback = document.createElement('div');
      fallback.style.cssText = 'color:#fff;text-align:center;padding:24px';
      fallback.innerHTML = '<p style="margin-bottom:12px">Плеер не загрузился</p>';
      const a = document.createElement('a');
      a.href = 'https://rule34.xxx/index.php?page=post&s=view&id=' + p.id;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'Открыть пост';
      a.style.cssText = 'color:#D0BCFF';
      fallback.appendChild(a);
      box.appendChild(fallback);
    }
  } else {
    const zw = document.createElement('div');
    zw.className = 'zw';
    const img = document.createElement('img');
    img.src = p.file_url || p.sample_url;
    img.referrerPolicy = 'no-referrer';
    zw.appendChild(img);
    box.appendChild(zw);
    const apply = () => { img.style.transform = `translate(${zTx}px,${zTy}px) scale(${zScale})`; };
    let mode = null, startDist = 0, startScale = 1, startX = 0, startY = 0, t0x = 0, t0y = 0;
    zw.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        mode = 'zoom';
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        startDist = Math.hypot(dx, dy); startScale = zScale;
      } else if (e.touches.length === 1) {
        mode = zScale > 1.05 ? 'pan' : 'swipe';
        startX = e.touches[0].clientX; startY = e.touches[0].clientY;
        t0x = zTx; t0y = zTy;
      }
    }, { passive: true });
    zw.addEventListener('touchmove', e => {
      if (mode === 'zoom' && e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        zScale = Math.min(4, Math.max(1, startScale * (Math.hypot(dx, dy) / startDist)));
        apply();
      } else if (mode === 'pan' && e.touches.length === 1) {
        zTx = t0x + (e.touches[0].clientX - startX);
        zTy = t0y + (e.touches[0].clientY - startY);
        apply();
      }
    }, { passive: true });
    zw.addEventListener('touchend', e => {
      if (mode === 'swipe' && e.changedTouches.length >= 1) {
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dy) > 80 && Math.abs(dy) > Math.abs(dx) * 1.2) { closeLb(); mode = null; return; }
        if (Math.abs(dx) > 70) { if (dx < 0) $('lbN').click(); else $('lbP').click(); }
      }
      if (zScale <= 1.05) { zScale = 1; zTx = 0; zTy = 0; apply(); }
      mode = null;
    }, { passive: true });
    let lastTap = 0;
    img.onclick = () => {
      const now = Date.now();
      if (now - lastTap < 280) {
        const on = toggleFav(p);
        $('lbHeart').querySelector('.ms').classList.toggle('f', on);
        toast(on ? 'В избранное' : 'Убрано');
        lastTap = 0;
      } else lastTap = now;
    };
  }

  $('lbi').textContent = `ID ${p.id} · ★ ${p.score || 0} · ${(p.tags || '').split(' ').slice(0, 6).join(' ')}`;
  const panel=$('lb');
  detailMotion ??= new DetailMorph(panel);
  if(!panel.classList.contains('open')) { document.body.style.overflow = 'hidden'; detailMotion.open(source || $('grid').children[idx]); }
  else if(detailMotion.target===0) detailMotion.open(source || $('grid').children[idx]);
}

export function closeLb() {
  if(!detailMotion?.target)return;
  const box=$('lbc');box.querySelector('video')?.pause();
  detailMotion.close(()=>{
    document.body.style.overflow='';
    box.querySelector('.md3p')?.dispose?.();
    box.replaceChildren();
  });
}

let sheetMotion;
export function openSheet(mode) {
  const body = $('sBody');
  if (mode === 'filters') {
    $('sTitle').textContent = 'Фильтры';
    body.innerHTML =
      `<div class="sec"><h3>Рейтинг</h3><div class="fld"><select id="fRating">
        <option value="">Любой</option>
        <option value="explicit"${S.rating === 'explicit' ? ' selected' : ''}>Explicit</option>
        <option value="questionable"${S.rating === 'questionable' ? ' selected' : ''}>Questionable</option>
        <option value="safe"${S.rating === 'safe' ? ' selected' : ''}>Safe</option>
      </select></div></div>
      <div class="sec"><h3>Мин. score: <span id="scVal">${S.minScore}</span></h3>
      <input type="range" id="fScore" min="0" max="500" step="10" value="${S.minScore}" style="width:100%"></div>
      <div class="sec"><h3>Тип</h3><div class="fld"><select id="fType">
        <option value="all"${S.type === 'all' ? ' selected' : ''}>Все</option>
        <option value="video"${S.type === 'video' ? ' selected' : ''}>Видео</option>
        <option value="gif"${S.type === 'gif' ? ' selected' : ''}>GIF</option>
        <option value="static"${S.type === 'static' ? ' selected' : ''}>Статика</option>
      </select></div></div>
      <div class="sec"><h3>Сортировка</h3><div class="fld"><select id="fSort">
        <option value="id"${S.sort === 'id' ? ' selected' : ''}>Новые</option>
        <option value="score"${S.sort === 'score' ? ' selected' : ''}>Score</option>
        <option value="random"${S.sort === 'random' ? ' selected' : ''}>Случайно</option>
      </select></div></div>
      <div class="sec"><h3>Переключатели</h3>
        <div class="row"><label for="fAI">Без AI</label><label class="sw2"><input type="checkbox" role="switch" aria-label="Без AI" id="fAI"${S.noAI ? ' checked' : ''}><span class="sl"></span></label></div>
        <div class="row"><label for="fTrad">Традиционное</label><label class="sw2"><input type="checkbox" role="switch" aria-label="Традиционное" id="fTrad"${S.trad ? ' checked' : ''}><span class="sl"></span></label></div>
        <div class="row"><label for="fVid">Только видео</label><label class="sw2"><input type="checkbox" role="switch" aria-label="Только видео" id="fVid"${S.video ? ' checked' : ''}><span class="sl"></span></label></div>
      </div>
      <div class="sec"><h3>Чёрный список</h3><div class="fld"><textarea id="fBL" placeholder="tag1 tag2">${esc(S.customBL.join(' '))}</textarea></div></div>
      <div class="sec"><h3>Тема</h3><div class="fld"><select id="fTheme">
        <option value="auto"${S.theme === 'auto' ? ' selected' : ''}>Авто</option>
        <option value="light"${S.theme === 'light' ? ' selected' : ''}>Светлая</option>
        <option value="dark"${S.theme === 'dark' ? ' selected' : ''}>Тёмная</option>
        <option value="oled"${S.theme === 'oled' ? ' selected' : ''}>OLED</option>
      </select></div></div>`;
    $('fScore').oninput = function () { $('scVal').textContent = this.value; };
  } else if (mode === 'tags') {
    $('sTitle').textContent = 'Теги';
    body.innerHTML =
      `<div class="sec"><h3>Включённые</h3><div class="tl" id="incL"></div></div>
      <div class="sec"><h3>Исключённые</h3><div class="tl" id="excL"></div></div>
      <div class="sec"><h3>Персонаж</h3><div class="fld"><input id="charQ" placeholder="имя..."></div>
      <button type="button" class="btn bf rp" id="charGo" style="width:100%"><span class="ms" style="font-size:18px">person_search</span> Найти</button></div>`;
    const inc = $('incL'), exc = $('excL');
    inc.innerHTML = S.tags.length ? '' : '<span style="opacity:.5;font-size:.85rem">пусто</span>';
    S.tags.forEach(t => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'chip inc rp';
      c.textContent = t; c.insertAdjacentHTML('beforeend', '<span class="ms x">close</span>');
      c.onclick = () => { S.tags = S.tags.filter(x => x !== t); $('q').value = queryText(); renderChips(doSearch); openSheet('tags'); };
      inc.appendChild(c);
    });
    S.exclude.filter(t => !SAFE.includes(t)).forEach(t => {
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'chip exc rp';
      c.textContent = '−' + t; c.insertAdjacentHTML('beforeend', '<span class="ms x">close</span>');
      c.onclick = () => { S.exclude = S.exclude.filter(x => x !== t); S.manualExclude = S.manualExclude.filter(x => x !== t); $('q').value = queryText(); renderChips(doSearch); openSheet('tags'); };
      exc.appendChild(c);
    });
    $('charGo').onclick = () => {
      const n = $('charQ').value.trim().toLowerCase().replace(/\s+/g, '_');
      if (!n) return;
      if (!S.tags.includes(n)) S.tags.push(n);
      $('q').value = queryText();
      renderChips(doSearch); closeSheet(); doSearch(true);
    };
  } else if (mode === 'key') {
    $('sTitle').textContent = 'API-ключ';
    body.innerHTML =
      `<div class="sec"><h3>Одной строкой</h3><div class="fld"><textarea id="keyPaste" placeholder="&api_key=...&user_id=..."></textarea></div>
      <button type="button" class="btn bf rp" id="parseK" style="width:100%;margin-bottom:12px"><span class="ms" style="font-size:18px">content_paste_go</span> Распарсить</button></div>
      <div class="sec"><h3>Вручную</h3>
      <div class="fld"><label>User ID</label><input id="uid" value="${esc(S.uid)}" autocomplete="off"></div>
      <div class="fld"><label>API Key</label><input type="password" id="key" value="${esc(S.key)}" autocomplete="off"></div>
      <div class="fld"><label>CORS Proxy</label><input id="cors" value="${esc(S.cors)}" placeholder="пусто или https://api.allorigins.win/raw?url="></div></div>`;
    $('parseK').onclick = () => {
      const raw = $('keyPaste').value.trim();
      if (!raw) return;
      try {
        let str = raw;
        if (!str.includes('?') && !str.includes('api_key')) str = '&' + str;
        if (!str.includes('?')) str = '?' + str.replace(/^&/, '');
        const pr = new URLSearchParams(str.includes('?') ? str.split('?')[1] : str);
        const k = pr.get('api_key') || pr.get('apikey') || '';
        const u = pr.get('user_id') || pr.get('userid') || '';
        if (k) { $('key').value = k; S.key = k; }
        if (u) { $('uid').value = u; S.uid = u; }
        if (k || u) { save(); toast('Ключ сохранён'); $('keyPaste').value = ''; }
        else toast('Не найдено');
      } catch (e) { toast(e.message); }
    };
  } else if (mode === 'favs') {
    $('sTitle').textContent = 'Избранное';
    const ids = (S.folders[S.curFolder] && S.folders[S.curFolder].ids) || [];
    const items = ids.map(id => S.favs[id]).filter(Boolean);
    const folderOpts = Object.keys(S.folders).map(k =>
      `<option value="${esc(k)}"${k === S.curFolder ? ' selected' : ''}>${esc(S.folders[k].name)} (${S.folders[k].ids.length})</option>`
    ).join('');
    let cardsHtml = items.map(p =>
      `<div class="card" data-id="${p.id}"><img src="${esc(p.preview || '')}" loading="lazy" referrerpolicy="no-referrer"><span class="ms fav" style="opacity:1">favorite</span></div>`
    ).join('');
    if (!items.length) cardsHtml = '<span style="opacity:.5">Пусто</span>';
    body.innerHTML =
      `<div class="sec"><h3>Папка</h3><div class="fld"><select id="fFolder">${folderOpts}</select></div>
      <div class="row"><input id="newFold" placeholder="Новая папка" style="flex:1;padding:8px;border-radius:8px;border:1px solid var(--out);background:var(--s);color:var(--on)">
      <button type="button" class="btn bt rp" id="addFold">+</button></div></div>
      <div class="sec"><h3>${items.length} постов</h3><div class="grid" style="padding:0">${cardsHtml}</div></div>
      <div class="sec">
      <button type="button" class="btn bt rp" id="expFav" style="width:100%;margin-bottom:8px"><span class="ms" style="font-size:18px">download</span> Экспорт JSON</button>
      <button type="button" class="btn bt rp" id="impFav" style="width:100%"><span class="ms" style="font-size:18px">upload</span> Импорт JSON</button>
      <input type="file" id="impFile" accept="application/json" style="display:none"></div>`;
    $('fFolder').onchange = function () { S.curFolder = this.value; openSheet('favs'); };
    $('addFold').onclick = () => {
      const n = $('newFold').value.trim();
      if (!n) return;
      const k = 'f_' + Date.now();
      S.folders[k] = { name: n, ids: [] };
      S.curFolder = k; save(); openSheet('favs');
    };
    body.querySelectorAll('.card[data-id]').forEach(c => {
      c.onclick = () => {
        const id = +c.dataset.id;
        const fp = S.favs[id];
        if (!fp) return;
        S.posts = [{ id: fp.id, preview_url: fp.preview, sample_url: fp.sample, file_url: fp.file, tags: fp.tags, score: fp.score }];
        openLb(0, c); closeSheet();
      };
    });
    $('expFav').onclick = () => {
      const data = JSON.stringify({ favs: S.favs, folders: S.folders }, null, 2);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = 'r34-favs.json'; a.click(); toast('Экспорт');
    };
    $('impFav').onclick = () => $('impFile').click();
    $('impFile').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (d.favs) Object.assign(S.favs, d.favs);
        if (d.folders) Object.assign(S.folders, d.folders);
        save(); toast('Импорт'); openSheet('favs');
      } catch (err) { toast('Ошибка файла'); }
    };
  }
  upgradeSelects(body);
  sheetMotion ??= new SurfaceMorph($('sheet'), $('scrim'), closeSheet);
  sheetMotion.open($({filters:'btnFilt',tags:'btnTags',key:'btnKey',favs:'btnFavs'}[mode]));
}

export function closeSheet() {
  sheetMotion?.close();
}
