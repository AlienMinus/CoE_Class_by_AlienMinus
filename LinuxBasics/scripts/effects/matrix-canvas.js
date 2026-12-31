function hexToRgb(hex) {
  const num = parseInt(hex.replace('#', ''), 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function startMatrixCanvas(canvas) {
  if (!canvas) return { setAccent: () => {} };
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let w = 0, h = 0, dpr = 1;
  let cols = [];
  const glyphs = '01/$>|_#-~*';
  const cur = hexToRgb('#22c55e');
  const tgt = hexToRgb('#22c55e');

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const step = 42;
    const count = Math.floor(w / step);
    cols = Array.from({ length: count }, (_, i) => ({
      x: i * step + 16,
      y: Math.random() * h,
      speed: 18 + Math.random() * 28,
      active: Math.random() > 0.45
    }));
  }

  let last = performance.now();
  function render(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    cur.r += (tgt.r - cur.r) * 0.04;
    cur.g += (tgt.g - cur.g) * 0.04;
    cur.b += (tgt.b - cur.b) * 0.04;
    const cr = Math.round(cur.r), cg = Math.round(cur.g), cb = Math.round(cur.b);

    ctx.clearRect(0, 0, w, h);

    // Subtle terminal dot grid
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.08)`;
    for (let x = 24; x < w; x += 42) {
      for (let y = 24; y < h; y += 42) ctx.fillRect(x, y, 1.5, 1.5);
    }

    if (!reduced) {
      ctx.font = '13px "JetBrains Mono", monospace';
      cols.forEach((c, i) => {
        if (!c.active) return;
        c.y += c.speed * dt;
        if (c.y > h + 40) c.y = -20;
        const ch = glyphs[(Math.floor(c.y / 24) + i) % glyphs.length];
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, 0.14)`;
        ctx.fillText(ch, c.x, c.y);
      });
      requestAnimationFrame(render);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  render(performance.now());
  return { setAccent: (hex) => { if (hex) { const c = hexToRgb(hex); tgt.r = c.r; tgt.g = c.g; tgt.b = c.b; } } };
}
