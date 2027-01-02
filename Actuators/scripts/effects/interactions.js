import { initRotarySlide } from './interactions-rotary.js';
import { initPowerSlide } from './interactions-power.js';

export function initSlideInteractions(slide, root, router, ctx) {
  root.querySelectorAll('[data-goto]').forEach((b) => {
    b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10)));
  });
  if (initRotarySlide(slide, root, router, ctx)) return;
  initPowerSlide(slide, root, router, ctx);
}
