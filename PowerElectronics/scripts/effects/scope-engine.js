/** Shared DPR-aware Dark-CRT Oscilloscope & Harmonic Spectrum Drawing Helpers */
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
  ctx.strokeStyle = 'rgba(56,189,248,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 0; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  return { ctx, w, h };
}

export function drawTrace(ctx, pts, color, lw = 2.4, dashed = false) {
  if (!pts.length) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.beginPath();
  pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.restore();
}

export function drawZeroLine(ctx, w, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(226,232,240,0.32)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  ctx.restore();
}

export function drawLegend(ctx, items, x = 10, y = 16) {
  ctx.font = '800 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  let cx = x;
  items.forEach(([label, col]) => {
    ctx.fillStyle = col;
    ctx.fillRect(cx, y - 7, 10, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(label, cx + 14, y);
    cx += ctx.measureText(label).width + 28;
  });
}

/** Discrete Fourier magnitudes (1st..maxH harmonic) for an array of uniform samples over 1 period */
export function computeFft(samples, maxH = 15) {
  const N = samples.length;
  const mags = [];
  for (let k = 1; k <= maxH; k++) {
    let re = 0, im = 0;
    for (let n = 0; n < N; n++) {
      const ang = (2 * Math.PI * k * n) / N;
      re += samples[n] * Math.cos(ang);
      im -= samples[n] * Math.sin(ang);
    }
    mags.push((2 / N) * Math.hypot(re, im));
  }
  const v1 = mags[0] || 1e-6;
  const thd = Math.sqrt(mags.slice(1).reduce((s, m) => s + m * m, 0)) / v1 * 100;
  return { mags, v1, thd };
}

export function drawFftBars(ctx, w, h, mags, maxH = 15, color = '#38bdf8') {
  const padL = 24, padB = 22, padT = 22;
  const bw = (w - padL - 12) / maxH;
  const maxVal = Math.max(0.1, ...mags);
  ctx.font = '700 9px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  mags.forEach((m, i) => {
    const bh = (m / maxVal) * (h - padB - padT);
    const x = padL + i * bw + 2;
    ctx.fillStyle = i === 0 ? '#4ade80' : color;
    ctx.fillRect(x, h - padB - bh, Math.max(4, bw - 5), bh);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(String(i + 1), x + Math.max(4, bw - 5) / 2, h - 8);
  });
}

/** Shared animation loop wrapper with prefers-reduced-motion & clean cancellation */
export function startAnim(renderFn, addCleanup) {
  let dead = false;
  let rafId = 0;
  let t = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const loop = () => {
    if (dead) return;
    if (!reduced) t += 0.028;
    renderFn(t, reduced);
    rafId = requestAnimationFrame(loop);
  };
  loop();
  addCleanup(() => { dead = true; cancelAnimationFrame(rafId); });
}
