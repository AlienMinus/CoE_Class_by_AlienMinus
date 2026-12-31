const slideCache = new Map();

async function fetchSlide(path) {
  if (slideCache.has(path)) return slideCache.get(path);
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  const text = await res.text();
  slideCache.set(path, text);
  return text;
}

export function createRouter({ slides, host, store, onSlideEnter, onError }) {
  function parseHashIndex() {
    const m = window.location.hash.match(/slide=(\d+)/i);
    if (!m) return 0;
    const idx = parseInt(m[1], 10) - 1;
    return Number.isNaN(idx) ? 0 : Math.min(Math.max(idx, 0), slides.length - 1);
  }

  function preloadNeighbors(i) {
    [i - 1, i + 1, i + 2].forEach((n) => {
      if (n >= 0 && n < slides.length) fetchSlide(slides[n].file).catch(() => {});
    });
  }

  async function goTo(targetIndex, { updateHash = true, force = false } = {}) {
    const state = store.get();
    const clamped = Math.min(Math.max(targetIndex, 0), slides.length - 1);
    if (!force && (state.isTransitioning || clamped === state.currentIndex)) return;

    const direction = clamped >= state.currentIndex ? 'forward' : 'backward';
    const meta = slides[clamped];
    store.update({ isTransitioning: true, direction });

    let html;
    try { html = await fetchSlide(meta.file); }
    catch (err) { store.update({ isTransitioning: false }); onError?.(err); return; }

    const temp = document.createElement('div');
    temp.innerHTML = html.trim();
    const nextEl = temp.firstElementChild;
    if (!nextEl) { store.update({ isTransitioning: false }); return; }

    const prevEl = host.querySelector('.slide');
    document.body.setAttribute('data-era', meta.era);

    if (prevEl && !force) {
      prevEl.classList.remove('is-active', 'is-entering-forward', 'is-entering-backward');
      prevEl.classList.add(direction === 'forward' ? 'is-leaving-forward' : 'is-leaving-backward');
      prevEl.setAttribute('aria-hidden', 'true');
    } else if (prevEl) {
      prevEl.remove();
    }

    nextEl.classList.add('slide', direction === 'forward' ? 'is-entering-forward' : 'is-entering-backward');
    host.appendChild(nextEl);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        nextEl.classList.add('is-active');
        onSlideEnter?.(nextEl, meta, clamped);
      });
    });

    store.update({ currentIndex: clamped });
    if (updateHash) {
      const hash = `#slide=${clamped + 1}`;
      if (window.location.hash !== hash) history.replaceState(null, '', hash);
    }

    window.setTimeout(() => {
      if (prevEl && prevEl.isConnected) prevEl.remove();
      nextEl.classList.remove('is-entering-forward', 'is-entering-backward');
      store.update({ isTransitioning: false });
    }, force ? 20 : 440);

    preloadNeighbors(clamped);
  }

  return { goTo, parseHashIndex, next: () => goTo(store.get().currentIndex + 1), prev: () => goTo(store.get().currentIndex - 1) };
}
