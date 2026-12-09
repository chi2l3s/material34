import { morphPlay, stopSpring } from './motion.js?v=5';
export function buildPlayer(srcOrList, { onSwipe, postId } = {}) {
  const sources = Array.isArray(srcOrList)
    ? srcOrList.filter(Boolean)
    : [srcOrList].filter(Boolean);
  let srcIdx = 0;
  let currentSrc = sources[0] || '';

  const wrap = document.createElement('div');
  wrap.className = 'md3p active';

  const video = document.createElement('video');
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.playsInline = true;
  video.preload = 'metadata';
  video.controls = false;
  video.setAttribute('referrerpolicy', 'no-referrer');
  video.referrerPolicy = 'no-referrer';

  const loader = document.createElement('div');
  loader.className = 'md3p-load';
  loader.innerHTML =
    '<div class="md3p-load-ring"><svg viewBox="0 0 48 48">' +
    '<circle class="track" cx="24" cy="24" r="20"/>' +
    '<circle class="arc" cx="24" cy="24" r="20"/></svg></div>' +
    '<div class="md3p-load-dots"><span></span><span></span><span></span></div>' +
    '<div class="md3p-load-label">Loading</div>';

  const sideL = el('div', 'md3p-sr L');
  const sideR = el('div', 'md3p-sr R');

  const fbL = el('div', 'md3p-gfb L');
  fbL.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="11 6 5 12 11 18"/><polyline points="17 6 11 12 17 18"/></svg><span class="fb-t">-10с</span>';
  const fbR = el('div', 'md3p-gfb R');
  fbR.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 6 13 12 7 18"/><polyline points="13 6 19 12 13 18"/></svg><span class="fb-t">+10с</span>';

  const center = el('div', 'md3p-cm');
  center.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';

  const overlay = el('div', 'md3p-ov');
  const prog = el('div', 'md3p-prog');
  const curEl = el('span', 'md3p-time', '0:00');
  const bar = document.createElement('input');
  bar.setAttribute('aria-label', 'Позиция видео'); bar.type = 'range'; bar.min = '0'; bar.max = '100'; bar.value = '0'; bar.step = '0.1';
  const durEl = el('span', 'md3p-time', '0:00');
  prog.append(curEl, bar, durEl);

  const btns = el('div', 'md3p-btns');

  const playBtn = el('button', 'md3p-btn md3p-play');
  playBtn.type = 'button';
  playBtn.setAttribute('aria-label', 'Play');
  playBtn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';

  const volWrap = el('div', 'md3p-vw');
  const muteBtn = el('button', 'md3p-btn md3p-vol muted');
  muteBtn.type = 'button';
  muteBtn.setAttribute('aria-label', 'Volume');
  muteBtn.innerHTML =
    '<svg class="ico-on" viewBox="0 0 24 24"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1-3.29-2.5-4.03v8.05c1.5-.74 2.5-2.26 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>' +
    '<svg class="ico-off" viewBox="0 0 24 24"><path fill="currentColor" d="M16.5 12c0-1.77-1-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>';

  const volSlide = el('div', 'md3p-vs');
  const vol = document.createElement('input');
  vol.setAttribute('aria-label', 'Громкость');
  vol.type = 'range';
  vol.min = '0';
  vol.max = '1';
  vol.value = '1';
  vol.step = '0.01';
  volSlide.appendChild(vol);
  volWrap.append(muteBtn, volSlide);

  const spdBtn = el('button', 'md3p-spd', '1x');
  spdBtn.type = 'button';

  const fsBtn = el('button', 'md3p-btn');
  fsBtn.type = 'button';
  fsBtn.style.marginLeft = 'auto';
  fsBtn.setAttribute('aria-label', 'Fullscreen');
  fsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';

  const pipBtn = el('button', 'md3p-btn');
  pipBtn.type = 'button';
  pipBtn.setAttribute('aria-label', 'PiP');
  pipBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><rect x="12" y="11" width="8" height="6" rx="1"/></svg>';

  // Use Lucide for non-morph media controls, retaining the original local fallback.
  if (window.lucide?.createIcons) {
    fsBtn.innerHTML = '<i data-lucide="maximize"></i>';
    pipBtn.innerHTML = '<i data-lucide="picture-in-picture-2"></i>';
    muteBtn.innerHTML = '<i data-lucide="volume-2" class="ico-on"></i><i data-lucide="volume-x" class="ico-off"></i>';
    fbL.querySelector('svg').outerHTML = '<i data-lucide="chevrons-left"></i>';
    fbR.querySelector('svg').outerHTML = '<i data-lucide="chevrons-right"></i>';
    queueMicrotask(() => window.lucide.createIcons({attrs:{'stroke-width':1.8,'aria-hidden':'true'}}));
  }
  btns.append(playBtn, volWrap, spdBtn, fsBtn, pipBtn);
  overlay.append(prog, btns);

  const errBox = el('div', 'md3p-err');
  errBox.style.cssText = 'display:none;position:absolute;inset:0;z-index:12;background:rgba(0,0,0,.82);color:#fff;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center';
  const errText = document.createElement('div');
  errText.style.cssText = 'font-size:14px;opacity:.9;max-width:280px;line-height:1.4';
  errText.textContent = 'Видео не загрузилось (таймаут CDN)';
  const openPost = el('button', 'md3p-spd', 'Открыть пост на rule34');
  openPost.type = 'button';
  openPost.style.padding = '10px 18px';
  const openFile = el('button', 'md3p-spd', 'Прямая ссылка на файл');
  openFile.type = 'button';
  openFile.style.padding = '10px 18px';
  const retryBtn = el('button', 'md3p-spd', 'Повторить');
  retryBtn.type = 'button';
  retryBtn.style.padding = '10px 18px';
  errBox.append(errText, openPost, openFile, retryBtn);

  wrap.append(video, loader, sideL, sideR, fbL, fbR, center, overlay, errBox);

  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
  let si = 2, hideT = null;
  let lastTap = 0, tapCount = 0, tapDir = null, tapT = null;
  let revealed = false;
  let loadTimer = null;
  let userUnmuted = false;
  let lastVol = 1, disposed = false, centerT = null;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function fmt(t) {
    if (!t || isNaN(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function showUI() {
    wrap.classList.add('active');
    clearTimeout(hideT);
    if (!video.paused) hideT = setTimeout(() => wrap.classList.remove('active'), 3200);
  }

  function reveal() {
    if (revealed || disposed) return;
    revealed = true;
    clearTimeout(loadTimer);
    loader.style.display = 'none';
    wrap.classList.add('is-ready');
  }

  function showError(msg) {
    clearTimeout(loadTimer);
    loader.style.display = 'none';
    if (msg) errText.textContent = msg;
    errBox.style.display = 'flex';
    wrap.classList.add('active', 'is-ready');
  }

  function setSrc(url) {
    currentSrc = url;
    video.removeAttribute('src');
    while (video.firstChild) video.removeChild(video.firstChild);
    const s = document.createElement('source');
    s.src = url;
    if (/\.webm/i.test(url)) s.type = 'video/webm';
    else if (/\.mp4/i.test(url)) s.type = 'video/mp4';
    video.appendChild(s);
    video.load();
  }

  function tryNext(reason) {
    if (disposed) return;
    srcIdx++;
    if (srcIdx < sources.length) {
      loader.style.display = '';
      errBox.style.display = 'none';
      setSrc(sources[srcIdx]);
      armTimeout();
      autoPlayMuted();
      return;
    }
    showError(reason || 'CDN не отвечает. Открой на rule34.');
  }

  function armTimeout() {
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => {
      if (!revealed && video.readyState < 2) {
        tryNext('Таймаут загрузки. Пробую другой URL…');
      }
    }, 12000);
  }

  function setPlayIcon(playing) {
    playBtn.classList.toggle('playing', playing);
    const path = playBtn.querySelector('path');
    morphPlay(path, playing);
    playBtn.setAttribute('aria-label', playing ? 'Пауза' : 'Воспроизведение');
    const cp = center.querySelector('path');
    morphPlay(cp, playing);
    if (revealed) {
      center.classList.add('show');
      clearTimeout(centerT);
      centerT = setTimeout(() => center.classList.remove('show'), 450);
    }
  }

  function syncVolUI() {
    const muted = video.muted || video.volume === 0;
    muteBtn.classList.toggle('muted', muted);
    const v = muted ? 0 : video.volume;
    vol.value = String(v);
    vol.style.backgroundSize = (v * 100) + '% 100%';
  }

  function unmute() {
    userUnmuted = true;
    video.muted = false;
    if (!video.volume || video.volume < 0.05) video.volume = lastVol || 1;
    lastVol = video.volume;
    syncVolUI();
  }

  function mute() {
    if (video.volume > 0) lastVol = video.volume;
    video.muted = true;
    syncVolUI();
  }

  function showFb(side, text) {
    const box = side === 'L' ? fbL : fbR;
    const host = side === 'L' ? sideL : sideR;
    box.querySelector('.fb-t').textContent = text;
    box.classList.add('show');
    setTimeout(() => box.classList.remove('show'), 500);
    const rip = document.createElement('div');
    rip.className = 'md3p-rc';
    host.appendChild(rip);
    setTimeout(() => rip.remove(), 500);
  }

  function toggle() {
    if (!revealed) return;
    if (video.paused) {
      if (!userUnmuted) unmute();
      const p = video.play();
      if (p) p.catch(() => {});
    } else {
      video.pause();
    }
    showUI();
  }

  function seekSide(dir) {
    if (!revealed) return;
    const now = Date.now();
    if (tapDir !== dir) { tapCount = 0; tapDir = dir; }
    if (now - lastTap < 400) tapCount++;
    else tapCount = 1;
    lastTap = now;
    const sec = tapCount * 10;
    if (dir === 'L') {
      video.currentTime = Math.max(0, video.currentTime - 10);
      showFb('L', '-' + sec + 'с');
    } else {
      video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      showFb('R', '+' + sec + 'с');
    }
    clearTimeout(tapT);
    tapT = setTimeout(() => { tapCount = 0; tapDir = null; }, 500);
    showUI();
  }

  function autoPlayMuted() {
    if (userUnmuted) {
      const p = video.play();
      if (p) p.catch(() => wrap.classList.add('active'));
      return;
    }
    video.muted = true;
    const p = video.play();
    if (p) p.catch(() => wrap.classList.add('active'));
    syncVolUI();
  }

  playBtn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  video.addEventListener('play', () => { if (!disposed) setPlayIcon(true); });
  video.addEventListener('pause', () => {
    if (disposed) return;
    setPlayIcon(false);
    wrap.classList.add('active');
    clearTimeout(hideT);
  });
  video.addEventListener('loadedmetadata', () => {
    durEl.textContent = fmt(video.duration);
    reveal();
  });
  video.addEventListener('loadeddata', reveal);
  video.addEventListener('canplay', () => {
    if (disposed) return;
    reveal();
    if (video.paused) autoPlayMuted();
  });

  video.addEventListener('timeupdate', () => {
    if (!video.duration) return;
    const p = (video.currentTime / video.duration) * 100;
    bar.value = String(p);
    bar.style.backgroundSize = p + '% 100%';
    curEl.textContent = fmt(video.currentTime);
  });

  video.addEventListener('error', () => {
    tryNext('Ошибка файла, пробую другой источник…');
  });

  video.addEventListener('volumechange', syncVolUI);

  bar.addEventListener('input', e => {
    if (!video.duration) return;
    video.currentTime = (parseFloat(e.target.value) / 100) * video.duration;
    bar.style.backgroundSize = e.target.value + '% 100%';
    showUI();
  });

  vol.addEventListener('input', e => {
    const v = parseFloat(e.target.value);
    video.volume = v;
    lastVol = v > 0 ? v : lastVol;
    video.muted = v === 0;
    userUnmuted = v > 0;
    vol.style.backgroundSize = (v * 100) + '% 100%';
    syncVolUI();
    showUI();
  });

  muteBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (video.muted || video.volume === 0) unmute();
    else mute();
    showUI();
  });

  spdBtn.addEventListener('click', e => {
    e.stopPropagation();
    si = (si + 1) % speeds.length;
    video.playbackRate = speeds[si];
    spdBtn.textContent = speeds[si] + 'x';
    showUI();
  });

  fsBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else (wrap.requestFullscreen || wrap.webkitRequestFullscreen || (() => {})).call(wrap);
    showUI();
  });

  pipBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {});
    else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(() => {});
    showUI();
  });

  openPost.addEventListener('click', e => {
    e.stopPropagation();
    const id = postId || '';
    window.open(
      id
        ? 'https://rule34.xxx/index.php?page=post&s=view&id=' + id
        : (currentSrc || 'https://rule34.xxx'),
      '_blank',
      'noopener'
    );
  });

  openFile.addEventListener('click', e => {
    e.stopPropagation();
    if (currentSrc) window.open(currentSrc, '_blank', 'noopener');
  });

  retryBtn.addEventListener('click', e => {
    e.stopPropagation();
    srcIdx = 0;
    revealed = false;
    errBox.style.display = 'none';
    loader.style.display = '';
    wrap.classList.remove('is-ready');
    if (sources[0]) {
      setSrc(sources[0]);
      armTimeout();
      autoPlayMuted();
    }
  });

  video.addEventListener('click', e => {
    if (!revealed) return;
    const rect = video.getBoundingClientRect();
    const x = (e.clientX || 0) - rect.left;
    const w = rect.width || 1;
    if (x < w * 0.3) seekSide('L');
    else if (x > w * 0.7) seekSide('R');
    else toggle();
  });

  wrap.addEventListener('mousemove', showUI);
  wrap.addEventListener('touchstart', showUI, { passive: true });

  let ttx = 0;
  wrap.addEventListener('touchstart', e => {
    if (e.touches.length === 1) ttx = e.touches[0].clientX;
  }, { passive: true });
  wrap.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - ttx;
    if (Math.abs(dx) > 80 && typeof onSwipe === 'function') onSwipe(dx < 0 ? 1 : -1);
  }, { passive: true });

  video.volume = 1;
  video.muted = true;
  lastVol = 1;
  userUnmuted = false;
  syncVolUI();
  setPlayIcon(false);

  if (!sources.length) {
    showError('Нет URL видео');
  } else {
    setSrc(sources[0]);
    armTimeout();
    autoPlayMuted();
  }

  showUI();
  wrap.dispose = () => {
    if (disposed) return;
    disposed = true;
    [hideT, tapT, loadTimer, centerT].forEach(clearTimeout);
    stopSpring(playBtn.querySelector('path')); stopSpring(center.querySelector('path'));
    video.pause(); video.removeAttribute('src'); video.replaceChildren(); video.load();
  };
  return wrap;
}
