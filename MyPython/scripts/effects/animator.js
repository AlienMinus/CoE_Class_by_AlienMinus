export function runSlideAnimations(slideEl) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  slideEl.querySelectorAll('[data-count-to]').forEach((el) => {
    const target = parseFloat(el.getAttribute('data-count-to') || '0');
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const fmt = (v) => `${prefix}${Math.round(v).toLocaleString()}${suffix}`;
    if (reduced) { el.textContent = fmt(target); return; }
    const start = performance.now();
    function tick(now) {
      const t = Math.min((now - start) / 850, 1);
      el.textContent = fmt(target * (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)));
      if (t < 1) requestAnimationFrame(tick);
    }
    el.textContent = fmt(0);
    setTimeout(() => requestAnimationFrame(tick), 140);
  });
}
