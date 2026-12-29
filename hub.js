// Translate the regular Sunday time without implying that a stream is confirmed.
function usualSunday(now) {
  const eastern = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', hourCycle: 'h23'
  });
  const parts = date => Object.fromEntries(eastern.formatToParts(date).map(p => [p.type, +p.value]));
  const { year, month, day, hour } = parts(now);
  const date = new Date(Date.UTC(year, month - 1, day, 16));
  const days = (7 - date.getUTCDay()) % 7;
  date.setUTCDate(day + (days === 0 && hour >= 12 ? 7 : days));
  date.setUTCHours(16 + 11 - parts(date).hour);
  return date;
}
function showLocalTime() {
  const label = document.getElementById('local');
  const format = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
  });
  label.textContent = 'Your time · ' + format.format(usualSunday(new Date()));
  label.hidden = false;
}
if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
  showLocalTime();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) showLocalTime(); });
}

// Posters work without JavaScript. Load a single muted excerpt on demand.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  const stop = () => active?.reset();

  for (const cover of document.querySelectorAll('[data-clip]')) {
    const video = document.createElement('video');
    video.muted = video.defaultMuted = true;
    video.playsInline = true;
    video.preload = 'none';
    video.disablePictureInPicture = true;
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;
    const button = document.createElement('button');
    button.type = 'button';
    const label = document.createElement('span');
    label.className = 'action';
    const progress = document.createElement('span');
    progress.className = 'progress';
    button.append(label, progress);
    cover.append(video, button);
    let run = 0;
    let timer;
    let automatic = false;
    let pointerIntent = false;
    let holdTimer;
    let held = false;
    let unavailable = false;
    const item = { reset, cover };

    function describe(text) {
      label.textContent = text;
      button.setAttribute('aria-label', text + ' · ' + cover.dataset.game);
    }
    function reset() {
      ++run;
      clearTimeout(holdTimer);
      clearTimeout(timer);
      video.pause();
      if (video.readyState >= 1) video.currentTime = 0;
      cover.classList.remove('playing');
      progress.style.transform = 'scaleX(0)';
      if (active === item) active = null;
      automatic = false;
      describe('Preview');
    }
    function fail() {
      if (unavailable) return;
      reset();
      unavailable = true;
      const notice = document.createElement('span');
      notice.className = 'failed';
      notice.setAttribute('role', 'status');
      notice.textContent = 'Preview unavailable';
      button.replaceWith(notice);
      video.remove();
    }
    async function start(auto) {
      if (unavailable || document.hidden || active === item) return;
      if (auto && (reduced.matches || navigator.connection?.saveData)) return;
      stop();
      active = item;
      automatic = auto;
      const id = ++run;
      describe('Loading…');
      if (!video.hasAttribute('src')) video.src = cover.dataset.clip;
      timer = setTimeout(() => { if (run === id) reset(); }, 10000);
      try {
        await video.play();
        if (run !== id) return;
        clearTimeout(timer);
        cover.classList.add('playing');
        describe('Stop preview');
      } catch (error) {
        if (run !== id) return;
        if (error.name === 'NotAllowedError' || error.name === 'AbortError') reset();
        else fail();
      }
    }

    describe('Preview');
    video.addEventListener('error', fail, { once:true });
    video.addEventListener('ended', reset);
    video.addEventListener('timeupdate', () => {
      if (active === item && video.duration) {
        progress.style.transform = 'scaleX(' + video.currentTime / video.duration + ')';
      }
    });
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !event.buttons) start(true);
    });
    button.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse' && automatic) reset();
    });
    button.addEventListener('pointerdown', event => {
      pointerIntent = true;
      held = false;
      if (event.pointerType !== 'touch' || !event.isPrimary || active === item) return;
      // Let vertical scrolling win. A brief hold also starts the clip.
      holdTimer = setTimeout(() => {
        if (!reduced.matches && !navigator.connection?.saveData) {
          held = true;
          start(false);
        }
      }, 180);
    });
    button.addEventListener('pointerup', () => {
      clearTimeout(holdTimer);
      pointerIntent = false;
    });
    button.addEventListener('pointercancel', () => {
      clearTimeout(holdTimer);
      pointerIntent = false;
      if (held) reset();
      held = false;
    });
    button.addEventListener('focus', () => {
      if (!pointerIntent && button.matches(':focus-visible')) start(true);
    });
    button.addEventListener('blur', reset);
    button.addEventListener('click', event => {
      if (held && event.detail > 0) { held = false; return; }
      if (active === item) reset();
      else start(false);
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting && active === item) reset();
      });
      observer.observe(cover);
    }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') stop(); });
  document.addEventListener('pointerdown', e => {
    if (active && !active.cover.contains(e.target)) stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  reduced.addEventListener?.('change', stop);
})();
