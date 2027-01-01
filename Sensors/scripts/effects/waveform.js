/** Animated dark-CRT oscilloscope renderer for Slide 03 (protocols) & Slide 13 (sound spikes) */
export function startOscilloscope(canvas, getState) {
  const ctx = canvas.getContext('2d');
  let rafId = 0;
  let phase = 0;
  let dead = false;

  const draw = () => {
    if (dead) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 500;
    const h = canvas.clientHeight || 160;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#06101c';
    ctx.fillRect(0, 0, w, h);

    // Subtle oscilloscope graticule grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const st = getState();
    const mid = h / 2;
    const amp = h * 0.34;
    phase += 0.08;

    const plot = (color, fn, lw = 2.6) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const y = fn(x);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    if (st.mode === 'digital') {
      plot('#4ade80', (x) => (Math.sin(x * 0.045 + phase) > 0 ? mid - amp : mid + amp));
    } else if (st.mode === 'analog') {
      plot('#fbbf24', (x) => mid - Math.sin(x * 0.025 + phase * 0.7) * amp * 0.85 - Math.sin(x * 0.06 - phase) * amp * 0.18);
    } else if (st.mode === 'i2c') {
      plot('#38bdf8', (x) => mid - amp * 0.55 + (Math.sin(x * 0.09 + phase * 1.4) > 0 ? -amp * 0.32 : amp * 0.32), 2.2);
      plot('#fbbf24', (x) => mid + amp * 0.55 + (Math.sin(x * 0.042 + phase * 1.4 + 0.8) > 0.15 ? -amp * 0.32 : amp * 0.32), 2.2);
    } else if (st.mode === 'spi') {
      plot('#c084fc', (x) => mid - amp * 0.5 + (Math.sin(x * 0.14 + phase * 2) > 0 ? -amp * 0.3 : amp * 0.3), 2.0);
      plot('#4ade80', (x) => mid + amp * 0.5 + (Math.sin(x * 0.055 + phase * 2) > 0 ? -amp * 0.3 : amp * 0.3), 2.0);
    } else if (st.mode === 'sound') {
      const lvl = Math.max(0.06, st.level || 0.1);
      plot('#a855f7', (x) => {
        const env = Math.sin((x / w) * Math.PI);
        return mid - Math.sin(x * 0.16 + phase * 2.5) * amp * lvl * env;
      }, 2.4);
    }

    rafId = requestAnimationFrame(draw);
  };
  rafId = requestAnimationFrame(draw);

  return () => { dead = true; cancelAnimationFrame(rafId); };
}
