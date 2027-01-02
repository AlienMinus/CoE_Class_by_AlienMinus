/** Shared DPR-aware Dark-CRT Oscilloscope & Animation Helpers */
export function prepCanvas(canvas) {
  if (!canvas) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 520;
  const h = canvas.clientHeight || 180;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#06101c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(168,85,247,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  return { ctx, w, h };
}

export function drawTrace(ctx, pts, color, lw = 2.4, dashed = false) {
  if (!pts || !pts.length) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.restore();
}

export function drawLabel(ctx, text, x, y, color = '#e2e8f0', align = 'left', size = 10) {
  ctx.save();
  ctx.font = `700 ${size}px "JetBrains Mono", monospace`;
  ctx.fillStyle = color; ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function startAnim(renderFn, addCleanup) {
  let dead = false, rafId = 0, t = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const loop = () => {
    if (dead) return;
    if (!reduced) t += 0.03;
    renderFn(t, reduced);
    rafId = requestAnimationFrame(loop);
  };
  loop();
  addCleanup(() => { dead = true; cancelAnimationFrame(rafId); });
}
