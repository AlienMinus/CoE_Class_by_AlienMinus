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
    } else if (st.mode === 'i2s') {
      // 3-wire digital audio bus: SCK (bit clock), WS (L/R frame), SD (24-bit PCM data)
      const railH = amp * 0.24;
      const ySck = mid - amp * 0.72;
      const yWs  = mid;
      const ySd  = mid + amp * 0.72;
      plot('#38bdf8', (x) => ySck + (Math.sin(x * 0.22 + phase * 2.8) > 0 ? -railH : railH), 2.0);
      plot('#fbbf24', (x) => yWs  + (Math.sin(x * 0.022 + phase * 0.56) > 0 ? -railH : railH), 2.2);
      plot('#4ade80', (x) => {
        const bit = Math.floor((x + phase * 18) / 14);
        const hi = ((Math.sin(bit * 1.7) + Math.cos(bit * 3.1)) > 0);
        return ySd + (hi ? -railH : railH);
      }, 2.1);
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7dd3fc'; ctx.fillText('SCK (Bit Clk)', 10, ySck - railH - 5);
      ctx.fillStyle = '#fde047'; ctx.fillText('WS (L / R Word)', 10, yWs - railH - 5);
      ctx.fillStyle = '#86efac'; ctx.fillText('SD (24-bit PCM)', 10, ySd - railH - 5);
    } else if (st.mode === 'sound') {
      const lvl = Math.max(0.06, st.level || 0.1);
      plot('#a855f7', (x) => {
        const env = Math.sin((x / w) * Math.PI);
        return mid - Math.sin(x * 0.16 + phase * 2.5) * amp * lvl * env;
      }, 2.4);
    } else if (st.mode === 'ecg') {
      if (st.leadOff) {
        // Disconnected electrode: flat noisy baseline
        plot('#fb7185', (x) => mid + Math.sin(x * 0.35 + phase * 3.1) * 4.5 + Math.cos(x * 0.11 - phase * 1.9) * 3.0, 2.2);
      } else {
        const bpm = st.bpm || 72;
        const periodPx = Math.max(85, Math.min(260, (60 / bpm) * 165));
        const scroll = phase * (bpm / 14);
        const gauss = (u, mu, sig, a) => a * Math.exp(-((u - mu) * (u - mu)) / (2 * sig * sig));
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 7;
        plot('#4ade80', (x) => {
          const u = (((x + scroll) % periodPx) + periodPx) % periodPx / periodPx;
          // Authentic P-Q-R-S-T electrocardiogram wave!
          const v =
            gauss(u, 0.18, 0.032, 0.18) +   // P wave
            gauss(u, 0.31, 0.014, -0.18) +  // Q dip
            gauss(u, 0.34, 0.013, 1.05) +   // R spike
            gauss(u, 0.37, 0.015, -0.32) +  // S dip
            gauss(u, 0.56, 0.052, 0.30);    // T wave
          return mid + amp * 0.22 - v * amp * 1.05;
        }, 2.6);
        ctx.shadowBlur = 0;
      }
    } else if (st.mode === 'piezo') {
      const impulse = Math.max(0.02, st.impulse || 0.02);
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = impulse > 0.15 ? 6 : 0;
      plot('#fbbf24', (x) => {
        const u = x / w;
        const env = u < 0.15 ? 0 : Math.exp(-(u - 0.15) * 5.2);
        return mid - Math.sin((u - 0.15) * 44 - phase * 1.4) * amp * impulse * env;
      }, 2.6);
      ctx.shadowBlur = 0;
    }

    rafId = requestAnimationFrame(draw);
  };
  rafId = requestAnimationFrame(draw);

  return () => { dead = true; cancelAnimationFrame(rafId); };
}
