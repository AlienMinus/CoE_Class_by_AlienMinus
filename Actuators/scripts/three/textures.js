import * as THREE from 'three';

export function makeCanvasTex(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function makeBrushedMat(hex = '#d1d5db', rough = 0.22, metal = 0.92) {
  const map = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = hex; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, w, 1);
    }
  });
  return new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: metal });
}

export function makeLabelTex(bg, fg, title, sub = '') {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(title, w / 2, sub ? 56 : 74);
    if (sub) { ctx.font = '700 20px "JetBrains Mono", monospace'; ctx.fillText(sub, w / 2, 92); }
  });
}
