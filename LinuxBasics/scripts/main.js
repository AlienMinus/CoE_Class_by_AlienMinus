import { SLIDES } from './data/slides.config.js';
import { createStore } from './core/state.js';
import { createRouter } from './core/router.js';
import { wireControls } from './core/controls.js';
import { startMatrixCanvas } from './effects/matrix-canvas.js';
import { runSlideAnimations } from './effects/animator.js';
import { wireSlideInteractions } from './effects/interactions.js';

const pad = (n) => String(n).padStart(2, '0');

function bootstrap() {
  const host = document.getElementById('slide-host');
  const counter = document.getElementById('slide-counter');
  const eraBadge = document.getElementById('era-badge');
  const progressFill = document.getElementById('progress-fill');
  const progressBar = document.querySelector('.progress-rail');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const rail = document.getElementById('timeline-rail');
  const grid = document.getElementById('overview-grid');
  const notesTitle = document.getElementById('notes-title');
  const notesContent = document.getElementById('notes-content');
  const srAnnouncer = document.getElementById('sr-announcer');
  const errorBanner = document.getElementById('error-banner');

  const store = createStore(SLIDES.length);
  const canvas = startMatrixCanvas(document.getElementById('matrix-canvas'));

  function syncHud(idx) {
    const meta = SLIDES[idx];
    const num = idx + 1;
    const total = SLIDES.length;
    if (counter) counter.textContent = `${pad(num)} / ${pad(total)}`;
    if (eraBadge) eraBadge.textContent = meta.yearLabel;
    if (progressFill) progressFill.style.width = `${(num / total) * 100}%`;
    progressBar?.setAttribute('aria-valuenow', String(num));
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === total - 1;
    rail?.querySelectorAll('.timeline-dot').forEach((d, i) => d.classList.toggle('is-active', i === idx));
    grid?.querySelectorAll('.overview-card').forEach((c, i) => c.classList.toggle('is-current', i === idx));
    if (notesTitle) notesTitle.textContent = `${pad(num)} · ${meta.title}`;
    if (notesContent) notesContent.textContent = meta.notes;
    if (srAnnouncer) srAnnouncer.textContent = `Slide ${num} of ${total}: ${meta.title}`;
    canvas.setAccent(meta.accent);
  }

  const router = createRouter({
    slides: SLIDES,
    host,
    store,
    onSlideEnter(el, meta, idx) {
      syncHud(idx);
      runSlideAnimations(el);
      wireSlideInteractions(el, meta);
    },
    onError(err) {
      console.error(err);
      if (errorBanner) errorBanner.hidden = false;
    }
  });

  const controls = wireControls({ slides: SLIDES, store, router });

  if (rail) {
    rail.innerHTML = SLIDES.map((s, i) =>
      `<button type="button" class="timeline-dot" data-index="${i}" data-tooltip="${pad(i + 1)}. ${s.title}" aria-label="Slide ${i + 1}: ${s.title}"></button>`
    ).join('');
    rail.addEventListener('click', (e) => {
      const d = e.target.closest?.('.timeline-dot');
      if (d) { controls.stopAutoplay(); router.goTo(parseInt(d.dataset.index, 10)); }
    });
  }

  if (grid) {
    grid.innerHTML = SLIDES.map((s, i) =>
      `<button type="button" class="overview-card" data-index="${i}" style="--card-accent:${s.accent}">
        <div class="overview-card-top"><span>${pad(i + 1)}</span><span>${s.yearLabel}</span></div>
        <div class="overview-card-title">${s.title}</div>
        <div class="overview-card-sub">${s.subtitle}</div>
      </button>`
    ).join('');
    grid.addEventListener('click', (e) => {
      const c = e.target.closest?.('.overview-card');
      if (c) { controls.stopAutoplay(); controls.setOverview(false); router.goTo(parseInt(c.dataset.index, 10)); }
    });
  }

  router.goTo(router.parseHashIndex(), { updateHash: false, force: true });
}

bootstrap();
