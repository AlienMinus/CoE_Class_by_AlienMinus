/**
 * Pointer-tracked 3D tilt, dynamic glare, drag-orbit & 360° spin controller
 * for real Raspberry Pi product showcase cards.
 */
export function wire3DShowcases(slideEl) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stages = slideEl.querySelectorAll('.product-3d-stage');

  stages.forEach((stage) => {
    const spinBtn = stage.closest('.showcase-3d')?.querySelector('[data-spin-3d]') ||
                    stage.querySelector('[data-spin-3d]');

    if (spinBtn) {
      spinBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (reducedMotion) return;
        stage.classList.remove('is-idle', 'is-spinning');
        void stage.offsetWidth; // Force animation restart
        stage.classList.add('is-spinning');
        window.setTimeout(() => {
          stage.classList.remove('is-spinning');
          stage.classList.add('is-idle');
        }, 1280);
      });
    }

    if (reducedMotion) return;

    let rafId = null;
    let targetRx = 0;
    let targetRy = 0;
    let curRx = 0;
    let curRy = 0;
    let hovering = false;

    function tick() {
      curRx += (targetRx - curRx) * 0.14;
      curRy += (targetRy - curRy) * 0.14;
      stage.style.setProperty('--rx', `${curRx.toFixed(2)}deg`);
      stage.style.setProperty('--ry', `${curRy.toFixed(2)}deg`);
      stage.style.setProperty('--shadow-x', `${(-curRy * 1.4).toFixed(1)}px`);
      stage.style.setProperty('--shadow-y', `${(26 + curRx * 1.1).toFixed(1)}px`);

      if (hovering || Math.abs(targetRx - curRx) > 0.08 || Math.abs(targetRy - curRy) > 0.08) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
        if (!hovering && !stage.classList.contains('is-spinning')) {
          stage.classList.add('is-idle');
        }
      }
    }

    function ensureLoop() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    stage.addEventListener('pointerenter', () => {
      hovering = true;
      stage.classList.remove('is-idle');
      stage.style.setProperty('--glare-op', '1');
      ensureLoop();
    });

    stage.addEventListener('pointermove', (e) => {
      const rect = stage.getBoundingClientRect();
      const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);

      const maxTilt = parseFloat(stage.getAttribute('data-max-tilt') || '16');
      targetRy = (px - 0.5) * 2 * maxTilt;
      targetRx = -(py - 0.5) * 2 * maxTilt;

      stage.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      stage.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      ensureLoop();
    });

    stage.addEventListener('pointerleave', () => {
      hovering = false;
      targetRx = 0;
      targetRy = 0;
      stage.style.setProperty('--glare-op', '0');
      ensureLoop();
    });
  });

  // Also add subtle 3D hover tilt to cards with [data-tilt-card]
  if (!reducedMotion) {
    slideEl.querySelectorAll('[data-tilt-card]').forEach((card) => {
      card.style.transition = 'transform 220ms ease-out, border-color 200ms ease, box-shadow 220ms ease';
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-py * 12).toFixed(1)}deg) rotateY(${(px * 12).toFixed(1)}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }
}
