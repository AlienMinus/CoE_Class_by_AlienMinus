/**
 * Ambient animated PCB circuit-trace canvas background.
 * Color smoothly shifts whenever the presentation enters a new era.
 */
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

export function startPcbCanvas(canvas) {
  if (!canvas) return { setAccent: () => {} };
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let traces = [];
  let pulses = [];
  let currentColor = hexToRgb('#e31c58');
  let targetColor = hexToRgb('#e31c58');

  function buildTraces() {
    traces = [];
    pulses = [];
    const step = Math.max(68, Math.min(110, Math.round(width / 15)));
    const count = Math.min(26, Math.max(12, Math.round((width * height) / 55000)));

    for (let i = 0; i < count; i++) {
      let x = Math.round((Math.random() * width) / step) * step;
      let y = Math.round((Math.random() * height) / step) * step;
      const pts = [{ x, y }];
      const segments = 3 + Math.floor(Math.random() * 4);
      let dirX = Math.random() > 0.5 ? 1 : -1;
      let dirY = 0;

      for (let s = 0; s < segments; s++) {
        const len = (1 + Math.floor(Math.random() * 3)) * step;
        if (s % 2 === 1) {
          // 45-degree PCB chamfer bend
          const diag = Math.round(step * 0.45);
          dirY = Math.random() > 0.5 ? 1 : -1;
          x += dirX * diag;
          y += dirY * diag;
          pts.push({ x, y });
          x += dirX * len;
          pts.push({ x, y });
        } else {
          x += dirX * len;
          pts.push({ x, y });
        }
      }

      traces.push(pts);
      pulses.push({
        traceIndex: i,
        progress: Math.random(),
        speed: 0.08 + Math.random() * 0.14
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildTraces();
  }

  function samplePoint(pts, t) {
    const totalSegs = pts.length - 1;
    if (totalSegs <= 0) return pts[0];
    const scaled = t * totalSegs;
    const idx = Math.min(Math.floor(scaled), totalSegs - 1);
    const localT = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return { x: a.x + (b.x - a.x) * localT, y: a.y + (b.y - a.y) * localT };
  }

  let lastTime = performance.now();

  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Smooth RGB interpolation
    currentColor.r += (targetColor.r - currentColor.r) * 0.035;
    currentColor.g += (targetColor.g - currentColor.g) * 0.035;
    currentColor.b += (targetColor.b - currentColor.b) * 0.035;
    const cr = Math.round(currentColor.r);
    const cg = Math.round(currentColor.g);
    const cb = Math.round(currentColor.b);

    ctx.clearRect(0, 0, width, height);

    // Subtle solder-pad dot grid
    const grid = 48;
    ctx.fillStyle = 'rgba(212, 163, 89, 0.065)';
    for (let x = grid / 2; x < width; x += grid) {
      for (let y = grid / 2; y < height; y += grid) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // PCB copper trace paths
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.14)`;
    traces.forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Terminal solder pads
      const end = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, 3, 0, Math.PI * 2);
      ctx.arc(end.x, end.y, 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(212, 163, 89, 0.22)';
      ctx.stroke();
      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, 0.14)`;
    });

    // Traveling glowing signal pulses
    if (!reducedMotion) {
      pulses.forEach((p) => {
        p.progress += p.speed * dt;
        if (p.progress > 1) p.progress -= 1;
        const pts = traces[p.traceIndex];
        const pos = samplePoint(pts, p.progress);
        const grad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 18);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.72)`);
        grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 18, 0, Math.PI * 2);
        ctx.fill();
      });
      window.requestAnimationFrame(render);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  render(performance.now());

  return {
    setAccent(hex) {
      if (hex) targetColor = hexToRgb(hex);
    }
  };
}
