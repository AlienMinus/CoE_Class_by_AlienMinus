/**
 * Keyboard, touch-swipe, wheel, HUD, overview modal, notes drawer & autoplay controls.
 */
export function wireControls({ slides, store, router }) {
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const homeBtn = document.getElementById('brand-home-btn');
  const autoplayBtn = document.getElementById('autoplay-btn');
  const notesBtn = document.getElementById('notes-btn');
  const notesCloseBtn = document.getElementById('notes-close-btn');
  const notesDrawer = document.getElementById('notes-drawer');
  const overviewBtn = document.getElementById('overview-btn');
  const overviewCloseBtn = document.getElementById('overview-close-btn');
  const overviewModal = document.getElementById('overview-modal');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const keyboardHint = document.getElementById('keyboard-hint');

  let autoplayTimer = null;

  function markInteracted() {
    if (!store.get().hasInteracted) {
      store.update({ hasInteracted: true });
      keyboardHint?.classList.add('is-hidden');
    }
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
    store.update({ autoplay: false });
    autoplayBtn?.setAttribute('aria-pressed', 'false');
  }

  function toggleAutoplay() {
    if (store.get().autoplay) {
      stopAutoplay();
      return;
    }
    store.update({ autoplay: true });
    autoplayBtn?.setAttribute('aria-pressed', 'true');
    autoplayTimer = window.setInterval(() => {
      const { currentIndex, totalSlides } = store.get();
      const next = (currentIndex + 1) % totalSlides;
      router.goTo(next);
    }, 7500);
  }

  function setOverview(open) {
    store.update({ overviewOpen: open });
    if (!overviewModal) return;
    overviewModal.hidden = !open;
    overviewBtn?.setAttribute('aria-expanded', String(open));
    if (open) {
      overviewModal.querySelector('.overview-card.is-current')?.focus();
    }
  }

  function setNotes(open) {
    store.update({ notesOpen: open });
    if (!notesDrawer) return;
    notesDrawer.hidden = !open;
    notesBtn?.setAttribute('aria-pressed', String(open));
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Button listeners
  prevBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.prev(); });
  nextBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.next(); });
  homeBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.goTo(0); });
  autoplayBtn?.addEventListener('click', () => { markInteracted(); toggleAutoplay(); });
  notesBtn?.addEventListener('click', () => setNotes(!store.get().notesOpen));
  notesCloseBtn?.addEventListener('click', () => setNotes(false));
  overviewBtn?.addEventListener('click', () => setOverview(!store.get().overviewOpen));
  overviewCloseBtn?.addEventListener('click', () => setOverview(false));
  fullscreenBtn?.addEventListener('click', toggleFullscreen);

  overviewModal?.querySelector('[data-close-overview]')?.addEventListener('click', () => {
    setOverview(false);
  });

  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn?.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const target = e.target;
    if (target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
      return;
    }

    const { overviewOpen } = store.get();

    if (e.key === 'Escape') {
      if (overviewOpen) setOverview(false);
      else if (store.get().notesOpen) setNotes(false);
      return;
    }

    if (overviewOpen && (e.key === 'o' || e.key === 'O')) {
      e.preventDefault();
      setOverview(false);
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
        e.preventDefault();
        markInteracted();
        stopAutoplay();
        router.next();
        break;
      case ' ':
        // Allow Space to click focused buttons naturally
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        markInteracted();
        stopAutoplay();
        router.next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        markInteracted();
        stopAutoplay();
        router.prev();
        break;
      case 'Home':
        e.preventDefault();
        markInteracted();
        stopAutoplay();
        router.goTo(0);
        break;
      case 'End':
        e.preventDefault();
        markInteracted();
        stopAutoplay();
        router.goTo(slides.length - 1);
        break;
      case 'o':
      case 'O':
        e.preventDefault();
        markInteracted();
        setOverview(!overviewOpen);
        break;
      case 'n':
      case 'N':
        e.preventDefault();
        markInteracted();
        setNotes(!store.get().notesOpen);
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'a':
      case 'A':
        e.preventDefault();
        toggleAutoplay();
        break;
      default:
        break;
    }
  });

  // Touch swipe gestures
  let touchStartX = 0;
  let touchStartY = 0;
  document.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (store.get().overviewOpen) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      markInteracted();
      stopAutoplay();
      if (dx < 0) router.next();
      else router.prev();
    }
  }, { passive: true });

  // Hash navigation (browser back/forward)
  window.addEventListener('hashchange', () => {
    const idx = router.parseHashIndex();
    if (idx !== store.get().currentIndex) {
      router.goTo(idx, { updateHash: false });
    }
  });

  // Allow slide buttons like [data-goto="0"] to navigate directly
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-goto]');
    if (!btn) return;
    const raw = btn.getAttribute('data-goto');
    if (raw === 'next') {
      markInteracted();
      stopAutoplay();
      router.next();
      return;
    }
    const targetIdx = parseInt(raw, 10);
    if (!Number.isNaN(targetIdx)) {
      markInteracted();
      stopAutoplay();
      setOverview(false);
      router.goTo(targetIdx);
    }
  });

  return { setOverview, setNotes, stopAutoplay };
}
