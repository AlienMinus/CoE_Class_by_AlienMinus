import { SLIDES } from './data/slides.config.js';
import { createStore } from './core/state.js';
import { createRouter } from './core/router.js';
import { wireControls } from './core/controls.js';
import { startPcbCanvas } from './effects/pcb-canvas.js';
import { runSlideAnimations } from './effects/animator.js';
import { wireSlideInteractions } from './effects/interactions.js';

function pad(n) {
  return String(n).padStart(2, '0');
}

function buildTimeline(rail, slides, onJump) {
  if (!rail) return;
  rail.innerHTML = slides
    .map(
      (s, i) => `
        <button
          type="button"
          class="timeline-dot"
          data-index="${i}"
          data-tooltip="${pad(i + 1)}. ${s.title}"
          aria-label="Go to slide ${i + 1}: ${s.title}"
        ></button>
      `
    )
    .join('');

  rail.addEventListener('click', (e) => {
    const dot = e.target.closest?.('.timeline-dot');
    if (!dot) return;
    onJump(parseInt(dot.getAttribute('data-index'), 10));
  });
}

function buildOverviewGrid(grid, slides, onJump) {
  if (!grid) return;
  grid.innerHTML = slides
    .map(
      (s, i) => `
        <button
          type="button"
          class="overview-card"
          data-index="${i}"
          style="--card-accent: ${s.accent}"
        >
          <div class="overview-card-top">
            <span>${pad(i + 1)}</span>
            <span>${s.yearLabel}</span>
          </div>
          <div class="overview-card-title">${s.title}</div>
          <div class="overview-card-sub">${s.subtitle}</div>
        </button>
      `
    )
    .join('');

  grid.addEventListener('click', (e) => {
    const card = e.target.closest?.('.overview-card');
    if (!card) return;
    onJump(parseInt(card.getAttribute('data-index'), 10));
  });
}

function bootstrap() {
  const host = document.getElementById('slide-host');
  const counter = document.getElementById('slide-counter');
  const eraBadge = document.getElementById('era-badge');
  const progressFill = document.getElementById('progress-fill');
  const progressBar = document.querySelector('.progress-rail');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const timelineRail = document.getElementById('timeline-rail');
  const overviewGrid = document.getElementById('overview-grid');
  const notesTitle = document.getElementById('notes-title');
  const notesContent = document.getElementById('notes-content');
  const srAnnouncer = document.getElementById('sr-announcer');
  const errorBanner = document.getElementById('error-banner');

  const store = createStore(SLIDES.length);
  const pcbCanvas = startPcbCanvas(document.getElementById('pcb-canvas'));

  function syncHud(index) {
    const meta = SLIDES[index];
    const num = index + 1;
    const total = SLIDES.length;

    if (counter) counter.textContent = `${pad(num)} / ${pad(total)}`;
    if (eraBadge) eraBadge.textContent = meta.yearLabel;
    if (progressFill) progressFill.style.width = `${(num / total) * 100}%`;
    progressBar?.setAttribute('aria-valuenow', String(num));

    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === total - 1;

    timelineRail?.querySelectorAll('.timeline-dot').forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.setAttribute('aria-current', i === index ? 'step' : 'false');
    });

    overviewGrid?.querySelectorAll('.overview-card').forEach((card, i) => {
      card.classList.toggle('is-current', i === index);
    });

    if (notesTitle) notesTitle.textContent = `${pad(num)} · ${meta.title}`;
    if (notesContent) notesContent.textContent = meta.notes;
    if (srAnnouncer) srAnnouncer.textContent = `Slide ${num} of ${total}: ${meta.title}`;

    pcbCanvas.setAccent(meta.accent);
  }

  const router = createRouter({
    slides: SLIDES,
    host,
    store,
    onSlideEnter(slideEl, meta, index) {
      syncHud(index);
      runSlideAnimations(slideEl);
      wireSlideInteractions(slideEl, meta);
    },
    onError(err) {
      console.error(err);
      if (errorBanner) errorBanner.hidden = false;
    }
  });

  const controls = wireControls({ slides: SLIDES, store, router });

  buildTimeline(timelineRail, SLIDES, (idx) => {
    controls.stopAutoplay();
    router.goTo(idx);
  });

  buildOverviewGrid(overviewGrid, SLIDES, (idx) => {
    controls.stopAutoplay();
    controls.setOverview(false);
    router.goTo(idx);
  });

  const initialIndex = router.parseHashIndex();
  router.goTo(initialIndex, { updateHash: false, force: true });
}

bootstrap();
