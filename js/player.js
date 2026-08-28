export function buildPlayer(src, { onSwipe } = {}) {
    const wrap = document.createElement('div');
    wrap.className = 'md3p active';
    wrap.innerHTML =
        '<video playsinline preload="auto"></video>' +
        '<div class="md3p-sr L" data-rl></div><div class="md3p-sr R" data-rr></div>' +
        '<div class="md3p-gfb L" data-rw><svg viewBox="0 0 24 24">' +
        '<path class="a3" d="M 11 6 L 5 12 L 11 18"></path>' +
        '<path class="a2" d="M 17 6 L 11 12 L 17 18"></path>' +
        '<path class="a1" d="M 23 6 L 17 12 L 23 18"></path></svg><span data-rwt>-10с</span></div>' +
        '<div class="md3p-gfb R" data-fw><svg viewBox="0 0 24 24">' +
        '<path class="a1" d="M 1 6 L 7 12 L 1 18"></path>' +
        '<path class="a2" d="M 7 6 L 13 12 L 7 18"></path>' +
        '<path class="a3" d="M 13 6 L 19 12 L 13 18"></path></svg><span data-fwt>+10с</span></div>' +
        '<div class="md3p-cm" data-cm><svg viewBox="0 0 24 24">' +
        '<path class="cl" d="M 8 7 L 13 10 L 13 14 L 8 17 Z"></path>' +
        '<path class="cr" d="M 13 10 L 17 12.5 L 17 12.5 L 13 14 Z"></path></svg></div>' +
        '<div class="md3p-ov">' +
        '<div class="md3p-prog"><span class="md3p-time" data-cur>0:00</span>' +
        '<input type="range" data-bar min="0" max="100" value="0" step="0.1">' +
        '<span class="md3p-time" data-dur>0:00</span></div>' +
        '<div class="md3p-btns">' +
        '<button type="button" class="md3p-btn md3p-play" data-play>' +
        '<svg viewBox="0 0 24 24"><path class="pl"></path><path class="pr"></path></svg></button>' +
        '<div class="md3p-vw"><button type="button" class="md3p-btn md3p-vol" data-mute>' +
        '<svg viewBox="0 0 24 24">' +
        '<path class="vs" d="M 4 9 L 4 15 L 8 15 L 13 20 L 13 4 L 8 9 Z"></path>' +
        '<path class="vw vw1" d="M 16 8 Q 18.5 12 16 16"></path>' +
        '<path class="vw vw2" d="M 18.5 5 Q 22.5 12 18.5 19"></path>' +
        '<path class="vsl" d="M 3 3 L 21 21"></path></svg></button>' +
        '<div class="md3p-vs"><input type="range" data-vol min="0" max="1" value="1" step="0.01"></div></div>' +
        '<button type="button" class="md3p-spd" data-spd>1x</button>' +
        '<button type="button" class="md3p-btn" data-fs style="margin-left:auto">' +
        '<span class="ms" style="font-size:22px">fullscreen</span></button>' +
        '<button type="button" class="md3p-btn" data-pip">' +
        '<span class="ms" style="font-size:22px">picture_in_picture_alt</span></button>' +
        '</div></div>';

    const video = wrap.querySelector('video');
    video.src = src;
    const $ = (s) => wrap.querySelector(s);
    const playBtn = $('[data-play]');
    const bar = $('[data-bar]');
    const cur = $('[data-cur]');
    const dur = $('[data-dur]');
    const muteBtn = $('[data-mute]');
    const vol = $('[data-vol]');
    const spd = $('[data-spd]');
    const fsBtn = $('[data-fs]');
    const pipBtn = $('[data-pip]');
    const cm = $('[data-cm]');
    const rw = $('[data-rw]');
    const fw = $('[data-fw]');
    const rwt = $('[data-rwt]');
    const fwt = $('[data-fwt]');
    const rl = $('[data-rl]');
    const rr = $('[data-rr]');
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    let si = 2, hideT, playPromise = null;
    let lastTap = 0, tapCount = 0, tapDir = null, tapT;

    const fmt = (t) => {
        if (!t || isNaN(t)) return '0:00';
        const m = Math.floor(t / 60), s = Math.floor(t % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
    };

    const showUI = () => {
        wrap.classList.add('active');
        clearTimeout(hideT);
        if (!video.paused) hideT = setTimeout(() => wrap.classList.remove('active'), 2500);
    };

    const centerAnim = (playing) => {
        cm.classList.toggle('playing', playing);
        cm.classList.add('show');
        setTimeout(() => cm.classList.remove('show'), 500);
    };

    const volIcon = (v) => {
        muteBtn.classList.remove('muted', 'low');
        if (v === 0 || video.muted) muteBtn.classList.add('muted');
        else if (v < 0.5) muteBtn.classList.add('low');
        muteBtn.classList.add('shake');
        setTimeout(() => muteBtn.classList.remove('shake'), 500);
    };

    const showFb = (el, side) => {
        el.classList.add('show');
        setTimeout(() => el.classList.remove('show'), 500);
        const c = document.createElement('div');
        c.className = 'md3p-rc';
        side.appendChild(c);
        setTimeout(() => c.remove(), 500);
    };

    const toggle = () => {
        if (video.paused) {
            playPromise = video.play();
            if (playPromise) playPromise.catch(e => { if (e.name !== 'AbortError') console.log(e); });
        } else if (playPromise) {
            playPromise.then(() => video.pause()).catch(() => { });
        } else video.pause();
        showUI();
    };

    const seekSide = (dir) => {
        const now = Date.now();
        if (tapDir !== dir) { tapCount = 0; tapDir = dir; }
        if (now - lastTap < 400) tapCount++;
        else tapCount = 1;
        lastTap = now;
        const sec = tapCount * 10;
        if (dir === 'L') {
            video.currentTime = Math.max(0, video.currentTime - 10);
            rwt.textContent = '-' + sec + 'с';
            showFb(rw, rl);
        } else {
            video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
            fwt.textContent = '+' + sec + 'с';
            showFb(fw, rr);
        }
        clearTimeout(tapT);
        tapT = setTimeout(() => { tapCount = 0; tapDir = null; }, 500);
    };

    if (playBtn) playBtn.onclick = e => { e.stopPropagation(); toggle(); };
    video.addEventListener('play', () => { if (playBtn) playBtn.classList.add('playing'); centerAnim(true); });
    video.addEventListener('pause', () => {
        if (playBtn) playBtn.classList.remove('playing');
        centerAnim(false);
        wrap.classList.add('active');
        clearTimeout(hideT);
    });
    video.addEventListener('loadedmetadata', () => { if (dur) dur.textContent = fmt(video.duration); });
    video.addEventListener('timeupdate', () => {
        if (!video.duration || !bar) return;
        const p = (video.currentTime / video.duration) * 100;
        bar.value = p;
        bar.style.backgroundSize = p + '% 100%';
        if (cur) cur.textContent = fmt(video.currentTime);
    });
    if (bar) bar.oninput = e => {
        if (!video.duration) return;
        video.currentTime = (e.target.value / 100) * video.duration;
        bar.style.backgroundSize = e.target.value + '% 100%';
        showUI();
    };
    if (vol) vol.oninput = e => {
        const v = parseFloat(e.target.value);
        video.volume = v;
        video.muted = v === 0;
        vol.style.backgroundSize = (v * 100) + '% 100%';
        volIcon(v);
        showUI();
    };
    if (muteBtn) muteBtn.onclick = e => {
        e.stopPropagation();
        video.muted = !video.muted;
        if (video.muted) { if (vol) { vol.value = 0; vol.style.backgroundSize = '0% 100%'; } }
        else if (vol) { vol.value = video.volume || 1; vol.style.backgroundSize = ((video.volume || 1) * 100) + '% 100%'; }
        volIcon(vol ? +vol.value : 0);
        showUI();
    };
    if (spd) spd.onclick = e => {
        e.stopPropagation();
        si = (si + 1) % speeds.length;
        video.playbackRate = speeds[si];
        spd.textContent = speeds[si] + 'x';
        showUI();
    };
    if (fsBtn) fsBtn.onclick = e => {
        e.stopPropagation();
        if (document.fullscreenElement) document.exitFullscreen();
        else wrap.requestFullscreen().catch(() => { });
        showUI();
    };
    if (pipBtn) pipBtn.onclick = e => {
        e.stopPropagation();
        if (document.pictureInPictureElement) document.exitPictureInPicture();
        else if (video.requestPictureInPicture) video.requestPictureInPicture().catch(() => { });
        showUI();
    };

    video.addEventListener('click', e => {
        const rect = video.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const w = rect.width;
        if (x < w * 0.35) seekSide('L');
        else if (x > w * 0.65) seekSide('R');
        else { showUI(); toggle(); }
    });

    wrap.addEventListener('mousemove', showUI);
    wrap.addEventListener('touchstart', showUI, { passive: true });

    let ttx = 0;
    wrap.addEventListener('touchstart', e => {
        if (e.touches.length === 1) ttx = e.touches[0].clientX;
    }, { passive: true });
    wrap.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - ttx;
        if (Math.abs(dx) > 70 && onSwipe) onSwipe(dx < 0 ? 1 : -1);
    }, { passive: true });

    video.muted = true;
    vol.value = 0;
    vol.style.backgroundSize = '0% 100%';
    volIcon(0);
    video.play().catch(() => { });
    showUI();
    return wrap;
}
