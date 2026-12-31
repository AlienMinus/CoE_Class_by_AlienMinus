/**
 * Subtle ambient PCB circuit trace animation for the presentation background.
 */
export function startCircuitCanvas(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = null;
  let width = 0, height = 0;

  const nodes = Array.from({ length: 24 }, (_, i) => ({
    x: (i * 0.618033) % 1,
    y: ((i * 0.381966) + 0.1) % 1,
    dx: (i % 2 === 0 ? 1 : -1) * (0.008 + (i % 5) * 0.003),
    phase: i * 0.9
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    // Subtle PCB grid
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.04)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }

    // Glowing trace pulses
    nodes.forEach((n, idx) => {
      const px = ((n.x + (reduced ? 0 : t * n.dx)) % 1 + 1) % 1 * width;
      const py = n.y * height;
      const len = 70 + (idx % 4) * 35;
      const alpha = 0.08 + 0.08 * Math.sin(t * 1.4 + n.phase);

      ctx.strokeStyle = idx % 3 === 0 ? `rgba(34, 197, 94, ${alpha})` : `rgba(6, 182, 212, ${alpha})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px - len, py);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = idx % 3 === 0 ? `rgba(34, 197, 94, ${alpha * 2.4})` : `rgba(6, 182, 212, ${alpha * 2.4})`;
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    });

    if (!reduced) rafId = requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}
