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
  fbL.innerHTML = '<svg viewBox="0 0 24 24"><path class="a3" d="M11 6 L5 12 L11 18"/><path class="a2" d="M17 6 L11 12 L17 18"/><path class="a1" d="M23 6 L17 12 L23 18"/></svg><span class="fb-t">-10с</span>';
  const fbR = el('div', 'md3p-gfb R');
  fbR.innerHTML = '<svg viewBox="0 0 24 24"><path class="a1" d="M1 6 L7 12 L1 18"/><path class="a2" d="M7 6 L13 12 L7 18"/><path class="a3" d="M13 6 L19 12 L13 18"/></svg><span class="fb-t">+10с</span>';

  const center = el('div', 'md3p-cm');
  center.innerHTML = '<svg viewBox="0 0 24 24"><path class="cl" d="M8 5v14l11-7z"/></svg>';

  const overlay = el('div', 'md3p-ov');
  const prog = el('div', 'md3p-prog');
  const curEl = el('span', 'md3p-time', '0:00');
  const bar = document.createElement('input');
  bar.type = 'range'; bar.min = '0'; bar.max = '100'; bar.value = '0'; bar.step = '0.1';
  const durEl = el('span', 'md3p-time', '0:00');
  prog.append(curEl, bar, durEl);

  const btns = el('div', 'md3p-btns');
  const playBtn = el('button', 'md3p-btn md3p-play');
  playBtn.type = 'button';
  playBtn.innerHTML = '<svg viewBox="0 0 24 24"><path class="pl" d="M8 5v14l11-7z"/></svg>';

  const volWrap = el('div', 'md3p-vw');
  const muteBtn = el('button', 'md3p-btn md3p-vol');
  muteBtn.type = 'button';
  muteBtn.innerHTML = '<svg viewBox="0 0 24 24"><path class="vs" d="M3 9v6h4l5 5V4L7 9H3z"/><path class="vw vw1" d="M16 8a5 5 0 010 8"/><path class="vw vw2" d="M19 5a9 9 0 010 14"/><path class="vsl" d="M3 3l18 18"/></svg>';
  const volSlide = el('div', 'md3p-vs');
  const vol = document.createElement('input');
  vol.type = 'range'; vol.min = '0'; vol.max = '1'; vol.value = '0'; vol.step = '0.01';
  volSlide.appendChild(vol);
  volWrap.append(muteBtn, volSlide);

  const spdBtn = el('button', 'md3p-spd', '1x');
  spdBtn.type = 'button';

  const fsBtn = el('button', 'md3p-btn');
  fsBtn.type = 'button';
  fsBtn.style.marginLeft = 'auto';
  fsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';

  const pipBtn = el('button', 'md3p-btn');
  pipBtn.type = 'button';
  pipBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><rect x="12" y="11" width="8" height="6" rx="1"/></svg>';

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
  let si = 2, hideT = null, playPromise = null;
  let lastTap = 0, tapCount = 0, tapDir = null, tapT = null;
  let revealed = false;
  let loadTimer = null;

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
    if (!video.paused) hideT = setTimeout(() => wrap.classList.remove('active'), 2800);
  }

  function reveal() {
    if (revealed) return;
    revealed = true;
    clearTimeout(loadTimer);
    loader.style.display = 'none';
    const vw = video.videoWidth || 16;
    const vh = video.videoHeight || 9;
    const maxH = Math.min(window.innerHeight - 110, Math.round((wrap.clientWidth || 320) * (vh / vw)));
    const target = Math.max(200, maxH || 200);
    wrap.style.minHeight = wrap.offsetHeight + 'px';
    void wrap.offsetHeight;
    wrap.style.minHeight = target + 'px';
    wrap.classList.add('is-ready');
    setTimeout(() => { wrap.style.minHeight = ''; }, 600);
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
    srcIdx++;
    if (srcIdx < sources.length) {
      loader.style.display = '';
      errBox.style.display = 'none';
      setSrc(sources[srcIdx]);
      armTimeout();
      tryPlay();
      return;
    }
    showError(reason || 'CDN не отвечает (ERR_TIMED_OUT). Открой на rule34.');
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
    if (path) path.setAttribute('d', playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
    center.classList.toggle('playing', playing);
    const cp = center.querySelector('path');
    if (cp) cp.setAttribute('d', playing ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M8 5v14l11-7z');
    if (revealed) {
      center.classList.add('show');
      setTimeout(() => center.classList.remove('show'), 450);
    }
  }

  function volIcon(v) {
    muteBtn.classList.remove('muted', 'low');
    if (v === 0 || video.muted) muteBtn.classList.add('muted');
    else if (v < 0.5) muteBtn.classList.add('low');
    muteBtn.classList.add('shake');
    setTimeout(() => muteBtn.classList.remove('shake'), 450);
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
      playPromise = video.play();
      if (playPromise) playPromise.catch(() => {});
    } else video.pause();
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

  function tryPlay() {
    video.muted = true;
    const p = video.play();
    if (p) p.catch(() => wrap.classList.add('active'));
  }

  playBtn.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  video.addEventListener('play', () => setPlayIcon(true));
  video.addEventListener('pause', () => {
    setPlayIcon(false);
    wrap.classList.add('active');
    clearTimeout(hideT);
  });
  video.addEventListener('loadedmetadata', () => {
    durEl.textContent = fmt(video.duration);
    reveal();
  });
  video.addEventListener('loadeddata', reveal);
  video.addEventListener('canplay', () => { reveal(); tryPlay(); });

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

  bar.addEventListener('input', e => {
    if (!video.duration) return;
    video.currentTime = (parseFloat(e.target.value) / 100) * video.duration;
    bar.style.backgroundSize = e.target.value + '% 100%';
    showUI();
  });

  vol.addEventListener('input', e => {
    const v = parseFloat(e.target.value);
    video.volume = v;
    video.muted = v === 0;
    vol.style.backgroundSize = (v * 100) + '% 100%';
    volIcon(v);
    showUI();
  });

  muteBtn.addEventListener('click', e => {
    e.stopPropagation();
    video.muted = !video.muted;
    if (video.muted) {
      vol.value = '0';
      vol.style.backgroundSize = '0% 100%';
    } else {
      const v = video.volume || 1;
      vol.value = String(v);
      vol.style.backgroundSize = (v * 100) + '% 100%';
    }
    volIcon(parseFloat(vol.value));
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
      tryPlay();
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

  video.muted = true;
  video.volume = 0;
  vol.value = '0';
  vol.style.backgroundSize = '0% 100%';
  volIcon(0);
  setPlayIcon(false);

  if (!sources.length) {
    showError('Нет URL видео');
  } else {
    setSrc(sources[0]);
    armTimeout();
    tryPlay();
  }

  showUI();
  return wrap;
}
