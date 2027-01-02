import { initAnalogSlide } from './interactions-analog.js';
import { initDigitalSlide } from './interactions-digital.js';
import { initMpmcSlide } from './interactions-mpmc.js';

export function initSlideInteractions(slide, root, router, ctx) {
  root.querySelectorAll('[data-goto]').forEach((b) => {
    b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10)));
  });
  if (initAnalogSlide(slide, root, router, ctx)) return;
  if (initDigitalSlide(slide, root, router, ctx)) return;
  initMpmcSlide(slide, root, router, ctx);
}
