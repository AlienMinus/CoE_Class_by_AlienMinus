/**
 * Slide loader, fragment cache, hash sync, and animated slide router.
 */
const slideCache = new Map();

async function fetchSlide(path) {
  if (slideCache.has(path)) {
    return slideCache.get(path);
  }
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}: HTTP ${response.status}`);
  }
  const text = await response.text();
  slideCache.set(path, text);
  return text;
}

export function createRouter({ slides, host, store, onSlideEnter, onError }) {
  function parseHashIndex() {
    const match = window.location.hash.match(/slide=(\d+)/i);
    if (!match) return 0;
    const idx = parseInt(match[1], 10) - 1;
    if (Number.isNaN(idx)) return 0;
    return Math.min(Math.max(idx, 0), slides.length - 1);
  }

  function preloadNeighbors(index) {
    const targets = [index - 1, index + 1, index + 2];
    targets.forEach((i) => {
      if (i >= 0 && i < slides.length) {
        fetchSlide(slides[i].file).catch(() => {});
      }
    });
  }

  async function goTo(targetIndex, { updateHash = true, force = false } = {}) {
    const state = store.get();
    const clamped = Math.min(Math.max(targetIndex, 0), slides.length - 1);

    if (!force && (state.isTransitioning || clamped === state.currentIndex)) {
      return;
    }

    const direction = clamped >= state.currentIndex ? 'forward' : 'backward';
    const meta = slides[clamped];

    store.update({ isTransitioning: true, direction });

    let html;
    try {
      html = await fetchSlide(meta.file);
    } catch (err) {
      store.update({ isTransitioning: false });
      onError?.(err);
      return;
    }

    const temp = document.createElement('div');
    temp.innerHTML = html.trim();
    const nextEl = temp.firstElementChild;
    if (!nextEl) {
      store.update({ isTransitioning: false });
      return;
    }

    const prevEl = host.querySelector('.slide');

    document.body.setAttribute('data-era', meta.era);

    if (prevEl && !force) {
      prevEl.classList.remove('is-active', 'is-entering-forward', 'is-entering-backward');
      prevEl.classList.add(direction === 'forward' ? 'is-leaving-forward' : 'is-leaving-backward');
      prevEl.setAttribute('aria-hidden', 'true');
    } else if (prevEl) {
      prevEl.remove();
    }

    nextEl.classList.add(
      'slide',
      direction === 'forward' ? 'is-entering-forward' : 'is-entering-backward'
    );
    host.appendChild(nextEl);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        nextEl.classList.add('is-active');
        onSlideEnter?.(nextEl, meta, clamped);
      });
    });

    store.update({ currentIndex: clamped });

    if (updateHash) {
      const targetHash = `#slide=${clamped + 1}`;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }

    const leaveDuration = force ? 20 : 460;
    window.setTimeout(() => {
      if (prevEl && prevEl.isConnected) {
        prevEl.remove();
      }
      nextEl.classList.remove('is-entering-forward', 'is-entering-backward');
      store.update({ isTransitioning: false });
    }, leaveDuration);

    preloadNeighbors(clamped);
  }

  return {
    goTo,
    parseHashIndex,
    next: () => goTo(store.get().currentIndex + 1),
    prev: () => goTo(store.get().currentIndex - 1)
  };
}
