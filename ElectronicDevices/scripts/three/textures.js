import * as THREE from 'three';

export function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function makeBrushedMat(colorHex = '#d1d5db', roughness = 0.22, metalness = 0.92) {
  const map = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const a = 0.04 + (Math.sin(y * 0.7) * 0.5 + 0.5) * 0.08;
      ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 0.8})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness, metalness });
}

export function makeLaserEpoxyTex(lines = ['2N2222A'], footer = 'E · B · C') {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#20242c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 73) % w, (i * 41) % h, 2, 2);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    lines.forEach((l, i) => ctx.fillText(l, w / 2, 98 + i * 38));
    ctx.fillStyle = '#fdba74';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(footer, w / 2, h - 34);
  });
}

export function makeWaferTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w * 0.4, h * 0.38, 12, w / 2, h / 2, w * 0.52);
    g.addColorStop(0, '#60a5fa');
    g.addColorStop(0.5, '#1e3a8a');
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(186,230,253,0.45)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= w; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (let x = 4; x < w; x += 32) {
      for (let y = 4; y < h; y += 32) {
        ctx.fillStyle = ((x + y) / 32) % 3 === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(167,139,250,0.22)';
        ctx.fillRect(x, y, 24, 24);
      }
    }
  });
}
