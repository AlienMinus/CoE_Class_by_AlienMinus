/**
 * Slide entrance animation helpers: numeric counters and SVG stroke-length setup.
 */
export function runSlideAnimations(slideEl) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Measure SVG paths dynamically so stroke-draw always matches exact path length
  slideEl.querySelectorAll('.pcb-trace-draw').forEach((path, idx) => {
    try {
      if (typeof path.getTotalLength === 'function') {
        const len = Math.ceil(path.getTotalLength());
        path.style.setProperty('--trace-len', `${len}`);
        if (!path.style.getPropertyValue('--trace-delay')) {
          path.style.setProperty('--trace-delay', String(idx % 6));
        }
      }
    } catch {
      // Non-renderable SVG element fallback
    }
  });

  // Animated number counters: <span data-count-to="16" data-suffix=" GB">0</span>
  slideEl.querySelectorAll('[data-count-to]').forEach((el) => {
    const target = parseFloat(el.getAttribute('data-count-to') || '0');
    const prefix = el.getAttribute('data-prefix') || '';
    const suffix = el.getAttribute('data-suffix') || '';
    const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);

    const format = (val) => {
      const formatted = val.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
      return `${prefix}${formatted}${suffix}`;
    };

    if (reducedMotion) {
      el.textContent = format(target);
      return;
    }

    const duration = 950;
    const start = performance.now();

    function tick(now) {
      const t = Math.min((now - start) / duration, 1);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      el.textContent = format(target * eased);
      if (t < 1) {
        requestAnimationFrame(tick);
      }
    }

    el.textContent = format(0);
    window.setTimeout(() => requestAnimationFrame(tick), 160);
  });
}
