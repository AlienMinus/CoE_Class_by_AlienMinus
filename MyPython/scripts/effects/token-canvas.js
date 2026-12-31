export function startTokenCanvas(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tokens = ['def', 'class', 'pd.df', 'np.dot', 'async', 'yield', 'requests', 'bs4', 'json', 'try:', 'with', '[]', '{}'];
  let rafId = null, w = 0, h = 0;

  const items = Array.from({ length: 24 }, (_, i) => ({
    x: (i * 0.618033) % 1,
    y: (i * 0.381966) % 1,
    vy: 0.007 + (i % 5) * 0.0028,
    text: tokens[i % tokens.length],
    col: i % 3 === 0 ? 'rgba(250,204,21,' : i % 3 === 1 ? 'rgba(59,130,246,' : 'rgba(20,184,166,',
    a: 0.055 + (i % 4) * 0.022
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, w, h);
    ctx.font = '600 12px "JetBrains Mono", monospace';
    items.forEach((p) => {
      const py = ((p.y - (reduced ? 0 : t * p.vy)) % 1 + 1) % 1 * h;
      ctx.fillStyle = `${p.col}${p.a})`;
      ctx.fillText(p.text, p.x * w, py);
    });
    if (!reduced) rafId = requestAnimationFrame(draw);
  }
  resize(); window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', resize); };
}
