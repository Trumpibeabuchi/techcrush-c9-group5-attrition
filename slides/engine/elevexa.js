/* ==========================================================================
   Elevexa AI — Slide Engine
   Keys:  → / Space / PageDown  next step     ← / PageUp  back
          N notes · O overview · F fullscreen · H hide chrome · B blackout
          Home / End  first / last slide
   Episode API:
          Deck.on('slideId', { enter(slide), leave(slide), step(n, dir, slide) })
          Deck.later(fn, ms)       timeout auto-cancelled when the slide is left
          Deck.type(el, text, cps) typewriter (Promise), cancelled on leave
          Deck.confetti(x, y)      burst at stage coordinates
          Deck.next() / Deck.prev() / Deck.go(index, step)
   ========================================================================== */
(function () {
  const W = 1920, H = 1080;

  const ICONS = {
    chat: '<path d="M21 12a8.5 8.5 0 0 1-12.3 7.6L3.5 21l1.4-4.9A8.5 8.5 0 1 1 21 12z"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.2 3.6-7 8-7s8 2.8 8 7"/>',
    spark: '<path d="M12 2.5l2.3 7.2 7.2 2.3-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    blocks: '<rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><rect x="8" y="3" width="8" height="8" rx="1.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    play: '<path d="M7 4.5v15l12.5-7.5z"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    terminal: '<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M6.5 9.5l3 2.5-3 2.5M12 15h5"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
    extensions: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" transform="rotate(14 17.25 6.75)"/>',
    bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
  };

  const Deck = window.Deck = {
    slides: [], i: 0, step: 0, hooks: {}, timers: [], typeToken: 0,

    on(id, hooks) { this.hooks[id] = Object.assign(this.hooks[id] || {}, hooks); },

    later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; },
    wait(ms) { return new Promise(r => this.later(r, ms)); },
    clearTimers() { this.timers.forEach(clearTimeout); this.timers = []; this.typeToken++; },

    type(el, text, cps = 55) {
      const token = this.typeToken;
      el.textContent = '';
      el.classList.add('caret');
      return new Promise(resolve => {
        let n = 0;
        const tick = () => {
          if (token !== this.typeToken) return resolve(false);
          n = Math.min(text.length, n + Math.max(1, Math.round(cps / 30)));
          el.textContent = text.slice(0, n);
          if (n >= text.length) { el.classList.remove('caret'); return resolve(true); }
          this.later(tick, 1000 / 30);
        };
        tick();
      });
    },

    confetti(x, y, count = 46) {
      const colors = ['#2E6BFF', '#8A3DFF', '#E8408F', '#FF8A3D', '#3CC8FF', '#2FD39A', '#FFD34D'];
      for (let k = 0; k < count; k++) {
        const b = document.createElement('i');
        b.className = 'confetti-bit';
        b.style.left = x + 'px'; b.style.top = y + 'px';
        b.style.background = colors[k % colors.length];
        this.stage.appendChild(b);
        const a = Math.random() * Math.PI * 2, v = 220 + Math.random() * 420;
        const dx = Math.cos(a) * v, dy = Math.sin(a) * v - 260;
        b.animate([
          { transform: 'translate(-50%,-50%) rotate(0) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 520}px)) rotate(${Math.random() * 900 - 450}deg) scale(.6)`, opacity: 0 }
        ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
      }
    },

    /* Point in stage coordinates for an element's centre */
    centerOf(el) {
      const r = el.getBoundingClientRect(), s = this.stage.getBoundingClientRect(), k = s.width / W;
      return { x: (r.left - s.left + r.width / 2) / k, y: (r.top - s.top + r.height / 2) / k };
    },

    maxStep(slide) {
      if (slide.dataset.steps) return +slide.dataset.steps;
      let m = 0;
      slide.querySelectorAll('[data-step]').forEach(e => { m = Math.max(m, +e.dataset.step || 0); });
      return m;
    },

    go(index, step = 0, dir = 1) {
      index = Math.max(0, Math.min(this.slides.length - 1, index));
      const prev = this.slides[this.i], next = this.slides[index];
      if (prev !== next || !this.started) {
        if (prev && this.started) {
          this.clearTimers();
          this.hooks[prev.id]?.leave?.(prev);
        }
        this.slides.forEach((s, k) => {
          s.classList.toggle('active', k === index);
          s.classList.toggle('past', k < index);
        });
        this.i = index;
        this.stage.dataset.accent = next.dataset.accent || '';
        this.started = true;
        this.hooks[next.id]?.enter?.(next);
      }
      this.setStep(Math.min(step, next.maxStep), dir);
      history.replaceState(null, '', '#' + (index + 1));
    },

    setStep(n, dir = 1) {
      const slide = this.slides[this.i];
      this.step = n;
      slide.querySelectorAll('[data-step]').forEach(e => e.classList.toggle('in', +e.dataset.step <= n));
      for (let k = 1; k <= slide.maxStep; k++) slide.classList.toggle('s' + k, k <= n);
      this.hooks[slide.id]?.step?.(n, dir, slide);
      this.renderChrome();
    },

    next() {
      const s = this.slides[this.i];
      if (this.step < s.maxStep) this.setStep(this.step + 1, 1);
      else if (this.i < this.slides.length - 1) this.go(this.i + 1, 0, 1);
    },
    prev() {
      if (this.step > 0) this.setStep(this.step - 1, -1);
      else if (this.i > 0) this.go(this.i - 1, this.slides[this.i - 1].maxStep, -1);
    },

    renderChrome() {
      const s = this.slides[this.i], total = this.slides.length;
      const frac = (this.i + (s.maxStep ? this.step / (s.maxStep + 1) : 0)) / Math.max(1, total - 1);
      this.el.progress.style.width = Math.min(100, frac * 100) + '%';
      this.el.counter.innerHTML = `<b>${String(this.i + 1).padStart(2, '0')}</b> / ${String(total).padStart(2, '0')}`;
      this.el.dots.innerHTML = s.maxStep ? Array.from({ length: s.maxStep + 1 }, (_, k) => `<i class="${k <= this.step ? 'on' : ''}"></i>`).join('') : '';
      // notes
      const notes = s.querySelector('.notes');
      this.el.notes.innerHTML = `<h4>${this.i + 1}. ${s.dataset.title || ''}</h4>` + (notes ? notes.innerHTML : '<p>No notes.</p>') +
        '<div class="keys">→ next · ← back · N notes · O overview · F fullscreen · H hide UI · B blackout</div>';
      this.el.notes.querySelectorAll('li').forEach(li => {
        li.classList.toggle('now', li.dataset.for !== undefined && +li.dataset.for === this.step);
      });
      this.el.overview.querySelectorAll('button').forEach((b, k) => b.classList.toggle('cur', k === this.i));
    },

    fit() {
      const vw = window.visualViewport?.width || innerWidth, vh = window.visualViewport?.height || innerHeight;
      const scale = Math.min(vw / W, vh / H);
      this.stage.style.setProperty('--scale', scale);
    },

    init() {
      this.stage = document.querySelector('.stage');

      // Icon sprite
      const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      sprite.setAttribute('style', 'display:none');
      sprite.innerHTML = Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('');
      document.body.prepend(sprite);

      // Background
      const bg = document.createElement('div');
      bg.className = 'bg';
      bg.innerHTML = '<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="grid"></div>';
      this.stage.prepend(bg);

      this.slides = [...this.stage.querySelectorAll(':scope > .slide')];
      this.slides.forEach(s => { s.maxStep = this.maxStep(s); });

      // Chrome
      const logo = this.stage.dataset.logo || '../assets/logo.png';
      const chrome = document.createElement('div');
      chrome.className = 'chrome';
      chrome.innerHTML = `<div class="progress"></div><div class="brandmark"><img src="${logo}" alt="Elevexa AI"></div><div class="stepdots"></div><div class="counter"></div>`;
      this.stage.appendChild(chrome);

      const notes = document.createElement('div'); notes.className = 'notes-panel'; document.body.appendChild(notes);
      const overview = document.createElement('div'); overview.className = 'overview'; document.body.appendChild(overview);
      overview.innerHTML = this.slides.map((s, k) => `<button data-k="${k}"><small>${String(k + 1).padStart(2, '0')}</small>${s.dataset.title || 'Slide'}</button>`).join('');
      overview.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        overview.classList.remove('show'); this.go(+b.dataset.k, 0);
      });
      const black = document.createElement('div'); black.className = 'blackout'; document.body.appendChild(black);
      const hint = document.createElement('div'); hint.className = 'start-hint';
      hint.textContent = '→ / Space to advance · N for notes · O for overview · F for fullscreen';
      document.body.appendChild(hint);
      setTimeout(() => { hint.style.opacity = 0; }, 3500);

      this.el = {
        progress: chrome.querySelector('.progress'), counter: chrome.querySelector('.counter'),
        dots: chrome.querySelector('.stepdots'), notes, overview, black
      };

      this.fit();
      addEventListener('resize', () => this.fit());

      addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const t = e.target;
        if (t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && t.type !== 'range'))) return;
        if (t && t.type === 'range' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) return;
        const k = e.key;
        if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); this.next(); }
        else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); this.prev(); }
        else if (k === 'Home') this.go(0, 0);
        else if (k === 'End') this.go(this.slides.length - 1, 0);
        else if (k === 'n' || k === 'N') notes.classList.toggle('show');
        else if (k === 'o' || k === 'O') overview.classList.toggle('show');
        else if (k === 'b' || k === 'B' || k === '.') black.classList.toggle('show');
        else if (k === 'h' || k === 'H') document.body.classList.toggle('clean');
        else if (k === 'f' || k === 'F') {
          if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.();
        }
        else if (k === 'Escape') { overview.classList.remove('show'); black.classList.remove('show'); }
      });

      // After a mouse click, drop focus so Space/Enter never re-trigger a button
      document.addEventListener('click', () => {
        const a = document.activeElement;
        if (a && a !== document.body && a.type !== 'range') a.blur();
      });

      this.initTouch(hint);

      // #5 opens slide 5; #5.3 opens slide 5 at build step 3
      const [hs, hstep] = location.hash.slice(1).split('.').map(n => parseInt(n, 10));
      this.go(Number.isFinite(hs) ? hs - 1 : 0, 0);
      if (Number.isFinite(hstep)) for (let k = 0; k < hstep; k++) this.next();
    },

    /* Phones & tablets: tap / swipe to navigate, on-screen buttons, rotate hint */
    initTouch(hint) {
      const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
      if (!touch) return;
      document.body.classList.add('touch');
      hint.textContent = 'Tap → next · Tap left edge ← back · Swipe works too';

      const nav = document.createElement('div');
      nav.className = 'touch-nav';
      nav.innerHTML = '<button data-a="prev" aria-label="Previous">‹</button><button data-a="full" aria-label="Fullscreen">⛶</button><button data-a="next" aria-label="Next">›</button>';
      document.body.appendChild(nav);
      nav.addEventListener('click', e => {
        e.stopPropagation();
        const a = e.target.closest('button')?.dataset.a;
        if (a === 'next') this.next();
        else if (a === 'prev') this.prev();
        else if (a === 'full') this.landscape(true);
      });

      const rotate = document.createElement('div');
      rotate.className = 'rotate-hint';
      rotate.innerHTML = '<span>📱↻</span> Rotate your phone for the full view<button aria-label="Dismiss">✕</button>';
      document.body.appendChild(rotate);
      rotate.querySelector('button').addEventListener('click', e => { e.stopPropagation(); rotate.classList.add('gone'); });
      rotate.addEventListener('click', e => { e.stopPropagation(); this.landscape(true); });

      // Taps on buttons, cards, links and inputs keep their own behaviour; anywhere else navigates
      const INTERACTIVE = 'button, a, input, label, select, textarea, .flip, .node, .notes-panel, .overview, .touch-nav, .rotate-hint';
      let x0 = 0, y0 = 0, t0 = 0, moved = false;
      this.stage.addEventListener('touchstart', e => {
        const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); moved = false;
      }, { passive: true });
      this.stage.addEventListener('touchmove', () => { moved = true; }, { passive: true });
      this.stage.addEventListener('touchend', e => {
        const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
        if (moved && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { dx < 0 ? this.next() : this.prev(); return; }
        if (moved || Date.now() - t0 > 600 || e.target.closest(INTERACTIVE)) return;
        e.preventDefault(); // stop the synthetic click from re-firing
        t.clientX < innerWidth * .3 ? this.prev() : this.next();
      });

      // Mobile browser bars change the visible height
      window.visualViewport?.addEventListener('resize', () => this.fit());
      addEventListener('orientationchange', () => setTimeout(() => this.fit(), 300));
    },

    landscape(full) {
      const el = document.documentElement;
      const lock = () => screen.orientation?.lock?.('landscape').catch(() => {});
      if (full && !document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().then(lock).catch(() => {});
      else lock();
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Deck.init());
  else Deck.init();
})();
