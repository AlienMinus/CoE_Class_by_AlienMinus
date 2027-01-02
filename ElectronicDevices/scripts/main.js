import { SLIDES } from './data/ed.data.js';
import { initSlideInteractions } from './effects/interactions.js';

const viewport = document.getElementById('stage-viewport');
const counterEl = document.getElementById('slide-counter');
const catBadge = document.getElementById('cat-badge');
const progFill = document.getElementById('progress-fill');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const ovModal = document.getElementById('overview-modal');
const ovGrid = document.getElementById('ov-grid');
const notesDrawer = document.getElementById('notes-drawer');
const notesTitle = document.getElementById('notes-title');
const notesBody = document.getElementById('notes-body');
const copyToast = document.getElementById('copy-toast');
const rail = document.querySelector('.progress-rail');

let curIdx = 0;
let cleanups = [];
const addCleanup = (fn) => cleanups.push(fn);
const clearCleanups = () => { while (cleanups.length) { try { cleanups.pop()(); } catch {} } };

let toastTimer = null;
function showToast(msg = 'Done!') {
  copyToast.textContent = msg;
  copyToast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => copyToast.classList.add('hidden'), 1500);
}

const router = { goTo: (idx) => goTo(idx) };

async function goTo(idx) {
  const clamped = Math.max(0, Math.min(SLIDES.length - 1, idx));
  curIdx = clamped;
  const slide = SLIDES[curIdx];
  clearCleanups();

  counterEl.textContent = `${String(curIdx + 1).padStart(2, '0')} / ${String(SLIDES.length).padStart(2, '0')}`;
  catBadge.textContent = slide.cat;
  progFill.style.width = `${((curIdx + 1) / SLIDES.length) * 100}%`;
  rail?.setAttribute('aria-valuenow', String(curIdx + 1));
  prevBtn.disabled = curIdx === 0;
  nextBtn.disabled = curIdx === SLIDES.length - 1;
  notesTitle.textContent = `${String(curIdx + 1).padStart(2, '0')} · ${slide.title}`;
  notesBody.textContent = slide.notes;

  ovGrid.querySelectorAll('.ov-item').forEach((it, i) => it.classList.toggle('is-cur', i === curIdx));
  history.replaceState(null, '', `#${curIdx + 1}`);

  try {
    const res = await fetch(slide.file, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    viewport.innerHTML = await res.text();
    initSlideInteractions(slide, viewport, router, { onToast: showToast, addCleanup });
  } catch (err) {
    viewport.innerHTML = `<div class="mono" style="padding:24px;color:#c2410c;">Failed to load ${slide.file} (${err?.message || 'error'}).</div>`;
  }
}

ovGrid.innerHTML = SLIDES.map((s, i) => `
  <button type="button" class="ov-item" data-ov="${i}">
    <span class="ov-num">SLIDE ${String(i + 1).padStart(2, '0')}</span>
    <div class="ov-title">${s.title}</div>
    <span class="ov-tag">${s.cat}</span>
  </button>
`).join('');
ovGrid.querySelectorAll('[data-ov]').forEach((b) => b.addEventListener('click', () => {
  ovModal.classList.add('hidden');
  goTo(parseInt(b.dataset.ov, 10));
}));

prevBtn.addEventListener('click', () => goTo(curIdx - 1));
nextBtn.addEventListener('click', () => goTo(curIdx + 1));
document.getElementById('overview-btn').addEventListener('click', () => ovModal.classList.toggle('hidden'));
document.getElementById('ov-close').addEventListener('click', () => ovModal.classList.add('hidden'));
ovModal.addEventListener('click', (e) => { if (e.target === ovModal) ovModal.classList.add('hidden'); });
document.getElementById('notes-btn').addEventListener('click', () => notesDrawer.classList.toggle('hidden'));
document.getElementById('notes-close').addEventListener('click', () => notesDrawer.classList.add('hidden'));
document.getElementById('fullscreen-btn').addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
});

document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key === 'ArrowRight') goTo(curIdx + 1);
  else if (e.key === 'ArrowLeft') goTo(curIdx - 1);
  else if (e.key.toLowerCase() === 'o') ovModal.classList.toggle('hidden');
  else if (e.key.toLowerCase() === 'n') notesDrawer.classList.toggle('hidden');
  else if (e.key.toLowerCase() === 'f') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  } else if (e.key === 'Escape') {
    ovModal.classList.add('hidden');
  }
});

const startHash = parseInt(location.hash.replace('#', ''), 10);
goTo(Number.isFinite(startHash) ? startHash - 1 : 0);
