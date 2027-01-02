import * as THREE from 'three';

export function makeCanvasTex(w, h, draw, { linear = false, repeatX = 1, repeatY = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.anisotropy = 4;
  return t;
}

export function makeBrushedMat(base = '#dce2ea', roughness = 0.2, metalness = 0.94) {
  const map = makeCanvasTex(256, 128, (ctx, w, h) => {
    const gr = ctx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#94a3b8'); gr.addColorStop(0.28, '#f8fafc');
    gr.addColorStop(0.55, base); gr.addColorStop(0.84, '#f1f5f9'); gr.addColorStop(1, '#64748b');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)';
      ctx.fillRect(0, Math.random() * h, w, 1);
    }
  });
  const bumpMap = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 360; i++) {
      const v = 98 + Math.floor(Math.random() * 60);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, Math.random() * h, w, 1);
    }
  }, { linear: true });
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.008, roughness, metalness });
}

export function makeLaserEpoxyTex(lines = ['DEVICE'], sub = '') {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#262b34'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    ctx.fillStyle = '#1b1f27';
    ctx.beginPath(); ctx.arc(40, 42, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 40, 42, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e5e7eb'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 36px "JetBrains Mono", monospace';
    lines.forEach((l, i) => ctx.fillText(l, w / 2, 108 + i * 42));
    if (sub) {
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(sub, w / 2, h - 34);
    }
  });
}

export function makeFerriteTex() {
  const map = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, h * 0.45, w, h * 0.22);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(113,63,18,0.10)';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  const bumpMap = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const v = 90 + Math.floor(Math.random() * 76);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, { linear: true });
  return { map, bumpMap };
}

export function makeStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1628);
  const panels = [
    [0, 6, 4, 12, 4, 0xfff8eb],
    [-6, 3, -4, 6, 6, 0x38bdf8],
    [6, 3, -4, 6, 6, 0xfca5a5],
    [0, -4, 6, 10, 4, 0xfef08a],
  ];
  panels.forEach(([x, y, z, pw, ph, col]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(pw, ph),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z); m.lookAt(0, 0, 0);
    envScene.add(m);
  });
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt;
}
