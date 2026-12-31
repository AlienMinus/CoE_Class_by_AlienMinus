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
    if (autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; }
    store.update({ autoplay: false });
    autoplayBtn?.setAttribute('aria-pressed', 'false');
  }
  function toggleAutoplay() {
    if (store.get().autoplay) return stopAutoplay();
    store.update({ autoplay: true });
    autoplayBtn?.setAttribute('aria-pressed', 'true');
    autoplayTimer = setInterval(() => {
      const { currentIndex, totalSlides } = store.get();
      router.goTo((currentIndex + 1) % totalSlides);
    }, 8000);
  }
  function setOverview(open) {
    store.update({ overviewOpen: open });
    if (!overviewModal) return;
    overviewModal.hidden = !open;
    overviewBtn?.setAttribute('aria-expanded', String(open));
    if (open) overviewModal.querySelector('.overview-card.is-current')?.focus();
  }
  function setNotes(open) {
    store.update({ notesOpen: open });
    if (!notesDrawer) return;
    notesDrawer.hidden = !open;
    notesBtn?.setAttribute('aria-pressed', String(open));
  }
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  prevBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.prev(); });
  nextBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.next(); });
  homeBtn?.addEventListener('click', () => { markInteracted(); stopAutoplay(); router.goTo(0); });
  autoplayBtn?.addEventListener('click', () => { markInteracted(); toggleAutoplay(); });
  notesBtn?.addEventListener('click', () => setNotes(!store.get().notesOpen));
  notesCloseBtn?.addEventListener('click', () => setNotes(false));
  overviewBtn?.addEventListener('click', () => setOverview(!store.get().overviewOpen));
  overviewCloseBtn?.addEventListener('click', () => setOverview(false));
  fullscreenBtn?.addEventListener('click', toggleFullscreen);
  overviewModal?.querySelector('[data-close-overview]')?.addEventListener('click', () => setOverview(false));

  document.addEventListener('fullscreenchange', () => {
    fullscreenBtn?.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  });

  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;

    const { overviewOpen } = store.get();
    if (e.key === 'Escape') {
      if (overviewOpen) setOverview(false);
      else if (store.get().notesOpen) setNotes(false);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); markInteracted(); stopAutoplay(); router.next(); }
    else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); markInteracted(); stopAutoplay(); router.next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); markInteracted(); stopAutoplay(); router.prev(); }
    else if (e.key === 'Home') { e.preventDefault(); markInteracted(); stopAutoplay(); router.goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); markInteracted(); stopAutoplay(); router.goTo(slides.length - 1); }
    else if (e.key === 'o' || e.key === 'O') { e.preventDefault(); setOverview(!overviewOpen); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setNotes(!store.get().notesOpen); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFullscreen(); }
    else if (e.key === 'a' || e.key === 'A') { e.preventDefault(); toggleAutoplay(); }
  });

  let sx = 0, sy = 0;
  document.addEventListener('touchstart', (e) => { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (store.get().overviewOpen) return;
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      markInteracted(); stopAutoplay(); dx < 0 ? router.next() : router.prev();
    }
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    const idx = router.parseHashIndex();
    if (idx !== store.get().currentIndex) router.goTo(idx, { updateHash: false });
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-goto]');
    if (!btn) return;
    const raw = btn.getAttribute('data-goto');
    markInteracted(); stopAutoplay(); setOverview(false);
    if (raw === 'next') router.next();
    else { const idx = parseInt(raw, 10); if (!Number.isNaN(idx)) router.goTo(idx); }
  });

  return { setOverview, setNotes, stopAutoplay };
}
