import { SLIDES } from './data/slides.config.js';
import { createStore } from './core/state.js';
import { createRouter } from './core/router.js';
import { wireControls } from './core/controls.js';
import { startTokenCanvas } from './effects/token-canvas.js';
import { runSlideAnimations } from './effects/animator.js';
import { wireSlideInteractions } from './effects/interactions.js';

function boot() {
  const host = document.getElementById('slide-host');
  const progressFill = document.getElementById('progress-fill');
  const progressRail = document.querySelector('.progress-rail');
  const counterEl = document.getElementById('slide-counter');
  const eraBadgeEl = document.getElementById('era-badge');
  const notesTitleEl = document.getElementById('notes-title');
  const notesContentEl = document.getElementById('notes-content');
  const timelineRail = document.getElementById('timeline-rail');
  const overviewGrid = document.getElementById('overview-grid');
  const srAnnouncer = document.getElementById('sr-announcer');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const errorBanner = document.getElementById('error-banner');

  const store = createStore(SLIDES.length);
  startTokenCanvas(document.getElementById('token-canvas'));

  const PUBLIC_COUNT = 2; // Only Slide 01 (Prologue) & Slide 02 (3D Train); all other lessons live inside the train!

  if (timelineRail) {
    timelineRail.innerHTML = SLIDES.slice(0, PUBLIC_COUNT).map((s, i) =>
      `<button type="button" class="timeline-dot" data-slide-idx="${i}" aria-label="Slide ${i + 1}: ${s.title}" title="${i + 1}. ${s.title}"></button>`
    ).join('');
  }
  if (overviewGrid) {
    overviewGrid.innerHTML = SLIDES.slice(0, PUBLIC_COUNT).map((s, i) => `
      <button type="button" class="overview-card" data-slide-idx="${i}">
        <span class="overview-card-num">${String(i + 1).padStart(2, '0')} · ${s.badge}</span>
        <span class="overview-card-title">${s.title}</span>
      </button>
    `).join('');
  }

  function syncHud(meta, idx) {
    const insideTrain = idx >= PUBLIC_COUNT;
    const num = String(idx + 1).padStart(2, '0');
    if (counterEl) counterEl.textContent = insideTrain ? 'IN TRAIN' : `${num} / 0${PUBLIC_COUNT}`;
    if (eraBadgeEl) eraBadgeEl.textContent = meta.badge;
    if (notesTitleEl) notesTitleEl.textContent = meta.title;
    if (notesContentEl) notesContentEl.textContent = meta.notes || '';
    if (progressFill) progressFill.style.width = insideTrain ? '100%' : `${((idx + 1) / PUBLIC_COUNT) * 100}%`;
    progressRail?.setAttribute('aria-valuenow', String(Math.min(idx + 1, PUBLIC_COUNT)));
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === SLIDES.length - 1;
    if (srAnnouncer) srAnnouncer.textContent = insideTrain ? `Inside train compartment: ${meta.title}` : `Slide ${idx + 1} of ${PUBLIC_COUNT}: ${meta.title}`;
    timelineRail?.querySelectorAll('.timeline-dot').forEach((d, i) => d.classList.toggle('is-active', i === (insideTrain ? 1 : idx)));
    overviewGrid?.querySelectorAll('.overview-card').forEach((c, i) => c.classList.toggle('is-current', i === (insideTrain ? 1 : idx)));
  }

  const router = createRouter({
    slides: SLIDES,
    host,
    store,
    onSlideEnter(el, meta, idx) {
      syncHud(meta, idx);
      runSlideAnimations(el);
      wireSlideInteractions(el, router);
    },
    onError() { if (errorBanner) errorBanner.hidden = false; }
  });

  const { setOverview } = wireControls({ slides: SLIDES, store, router });

  timelineRail?.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-slide-idx]');
    if (dot) router.goTo(parseInt(dot.dataset.slideIdx, 10));
  });
  overviewGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-slide-idx]');
    if (card) { setOverview(false); router.goTo(parseInt(card.dataset.slideIdx, 10)); }
  });

  router.goTo(router.parseHashIndex(), { force: true });
}

document.addEventListener('DOMContentLoaded', boot);
