import * as THREE from 'three';

export function makeCanvasTex(w, h, draw, { repeatX = 1, repeatY = 1, linear = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.anisotropy = 8;
  return t;
}

/** Realistic PCB solder mask + routed copper traces + vias + auto-fit silkscreen + bump map */
export function makePcbPair(baseHex = '#1565c0', label = 'SENSOR', sub = '', {
  traceHex = 'rgba(255,255,255,0.14)',
  pinLabels = [],
  edgeBorder = true,
  extraDraw = null,
  w = 768,
  h = 384,
} = {}) {
  const drawTraces = (ctx, isBump) => {
    ctx.fillStyle = isBump ? '#404040' : baseHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle fiberglass weave micro-texture
    ctx.strokeStyle = isBump ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 16) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Routed PCB copper traces with 45-degree bends
    ctx.strokeStyle = isBump ? '#b8b8b8' : traceHex;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const seedRows = [0.16, 0.28, 0.42, 0.58, 0.72, 0.84];
    seedRows.forEach((fy, idx) => {
      const y = h * fy;
      const jog = (idx % 2 === 0 ? 1 : -1) * 26;
      ctx.beginPath();
      ctx.moveTo(w * 0.08, y);
      ctx.lineTo(w * (0.28 + idx * 0.03), y);
      ctx.lineTo(w * (0.34 + idx * 0.03), y + jog);
      ctx.lineTo(w * (0.72 - idx * 0.02), y + jog);
      ctx.lineTo(w * (0.78 - idx * 0.02), y);
      ctx.lineTo(w * 0.92, y);
      ctx.stroke();

      // Tiny via pads along traces
      if (!isBump) {
        [0.18, 0.82].forEach((vx) => {
          ctx.fillStyle = '#d4af37';
          ctx.beginPath(); ctx.arc(w * vx, y, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#18181b';
          ctx.beginPath(); ctx.arc(w * vx, y, 3, 0, Math.PI * 2); ctx.fill();
        });
      }
    });

    if (edgeBorder && !isBump) {
      ctx.strokeStyle = 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);
    }

    if (!isBump) {
      if (extraDraw) extraDraw(ctx, w, h);

      if (label) {
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        let fs = Math.round(h * 0.14);
        do {
          ctx.font = `800 ${fs}px "JetBrains Mono", monospace`;
          fs -= 2;
        } while (fs > 18 && ctx.measureText(label).width > w * 0.78);
        ctx.fillText(label, w / 2, sub ? h * 0.43 : h * 0.5);
      }

      if (sub) {
        ctx.fillStyle = 'rgba(241,245,249,0.88)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.round(h * 0.072)}px "JetBrains Mono", monospace`;
        ctx.fillText(sub, w / 2, h * 0.62);
      }

      if (pinLabels.length) {
        ctx.fillStyle = '#fef9c3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(h * 0.068)}px "JetBrains Mono", monospace`;
        pinLabels.forEach((pl) => {
          ctx.fillText(pl.t, pl.x * w, pl.y * h);
        });
      }
    }
  };

  return {
    map: makeCanvasTex(w, h, (ctx) => drawTraces(ctx, false)),
    bumpMap: makeCanvasTex(w, h, (ctx) => drawTraces(ctx, true), { linear: true }),
  };
}

export function makePcbTex(baseHex = '#1565c0', label = 'SENSOR', sub = '') {
  return makePcbPair(baseHex, label, sub).map;
}

/** Fine radial/linear brushed aluminum texture + bump map */
export function makeBrushedMetalPair({ base = '#d8dee6', repeatX = 1, repeatY = 1 } = {}) {
  const draw = (ctx, w, h, isBump) => {
    ctx.fillStyle = isBump ? '#808080' : base;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = Math.sin(y * 1.7) * 0.5 + Math.random() * 0.5;
      ctx.fillStyle = isBump
        ? `rgba(${v > 0.5 ? 220 : 60},${v > 0.5 ? 220 : 60},${v > 0.5 ? 220 : 60},0.22)`
        : `rgba(${v > 0.5 ? 255 : 70},${v > 0.5 ? 255 : 75},${v > 0.5 ? 255 : 85},0.16)`;
      ctx.fillRect(0, y, w, 1.5);
    }
  };
  return {
    map: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, false), { repeatX, repeatY }),
    bumpMap: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, true), { repeatX, repeatY, linear: true }),
  };
}

/** Ultrasonic transducer recessed perforated mesh face + bump map */
export function makeTransducerMeshPair() {
  const draw = (ctx, w, h, isBump) => {
    ctx.fillStyle = isBump ? '#181818' : '#141923';
    ctx.fillRect(0, 0, w, h);
    const step = 16;
    for (let y = 8; y < h; y += step) {
      const off = ((y / step) % 2) * (step / 2);
      for (let x = 8; x < w; x += step) {
        if (!isBump) {
          ctx.fillStyle = '#070a10';
          ctx.beginPath(); ctx.arc(x + off, y, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#3b4859';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(x + off, y, 6.2, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = '#000000';
          ctx.beginPath(); ctx.arc(x + off, y, 5.4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#dddddd';
          ctx.lineWidth = 2.2;
          ctx.beginPath(); ctx.arc(x + off, y, 6.4, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    // Outer soft vignette ring
    const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, isBump ? 'rgba(200,200,200,0.45)' : 'rgba(15,23,42,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  return {
    map: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, false)),
    bumpMap: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, true), { linear: true }),
  };
}

export function makeTransducerMeshTex() {
  return makeTransducerMeshPair().map;
}

/** Authentic 100-mesh interwoven stainless steel cloth for MQ-2 gas dome */
export function makeStainlessWeavePair() {
  const draw = (ctx, w, h, isBump) => {
    ctx.fillStyle = isBump ? '#1a1a1a' : '#26303d';
    ctx.fillRect(0, 0, w, h);
    const step = 16;
    for (let i = 0; i < w; i += step) {
      // Vertical strand
      const gv = ctx.createLinearGradient(i, 0, i + 8, 0);
      gv.addColorStop(0, isBump ? '#505050' : '#475569');
      gv.addColorStop(0.5, isBump ? '#ffffff' : '#e2e8f0');
      gv.addColorStop(1, isBump ? '#505050' : '#475569');
      ctx.fillStyle = gv;
      ctx.fillRect(i, 0, 7, h);
    }
    for (let j = 0; j < h; j += step) {
      // Horizontal strand with alternating weave highlight
      const gh = ctx.createLinearGradient(0, j, 0, j + 8);
      gh.addColorStop(0, isBump ? '#606060' : '#64748b');
      gh.addColorStop(0.5, isBump ? '#f2f2f2' : '#cbd5e1');
      gh.addColorStop(1, isBump ? '#606060' : '#64748b');
      ctx.fillStyle = gh;
      ctx.fillRect(0, j, w, 7);
    }
  };
  return {
    map: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, false), { repeatX: 4, repeatY: 2 }),
    bumpMap: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, true), { repeatX: 4, repeatY: 2, linear: true }),
  };
}

export function makeWireMeshTex() {
  return makeStainlessWeavePair().map;
}

/** Realistic GL5528 CdS photoresistor face — creamy silver disc with brick-red serpentine track */
export function makeLdrFaceTex() {
  return makeCanvasTex(512, 512, (ctx, w, h) => {
    // Pale silver-white ceramic backing
    const bg = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 250);
    bg.addColorStop(0, '#f4f4f6');
    bg.addColorStop(0.84, '#dcdfe6');
    bg.addColorStop(1, '#c2410c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle orange-amber outer epoxy ring
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 24;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 232, 0, Math.PI * 2); ctx.stroke();

    // Two silver metallized side lead tabs
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(36, 90, 44, h - 180);
    ctx.fillRect(w - 80, 90, 44, h - 180);

    // Crisp brick-red / maroon serpentine CdS conductive track (matches real GL5528 photo!)
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const xs = [124, 178, 232, 286, 340, 394];
    xs.forEach((x, i) => {
      const yTop = 108;
      const yBot = h - 108;
      if (i === 0) {
        ctx.moveTo(x, yBot);
        ctx.lineTo(x, yTop);
      } else if (i % 2 === 1) {
        ctx.lineTo(x, yTop);
        ctx.lineTo(x, yBot);
      } else {
        ctx.lineTo(x, yBot);
        ctx.lineTo(x, yTop);
      }
    });
    ctx.stroke();

    // Inner bright copper/red highlight along track crest
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 9;
    ctx.stroke();
  });
}

/** Realistic organic granulated soil texture + bump map */
export function makeSoilPair(wetness = 0.4) {
  const draw = (ctx, w, h, isBump) => {
    const l = Math.round(34 - wetness * 21);
    ctx.fillStyle = isBump ? '#6a6a6a' : `hsl(25, 46%, ${l}%)`;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 1.2 + Math.random() * 5.2;
      if (isBump) {
        const g = 50 + Math.round(Math.random() * 180);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
      } else {
        const delta = Math.random() * 15 - 7.5;
        const isPebble = Math.random() > 0.96;
        ctx.fillStyle = isPebble
          ? `hsl(30, 14%, ${l + 18}%)`
          : `hsl(${22 + Math.random() * 10}, 44%, ${Math.max(5, l + delta)}%)`;
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  };
  return {
    map: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, false)),
    bumpMap: makeCanvasTex(256, 256, (ctx, w, h) => draw(ctx, w, h, true), { linear: true }),
  };
}

export function makeSoilTex(wetness = 0.4) {
  return makeSoilPair(wetness).map;
}

export function makeGrilleTex() {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#334155';
    for (let y = 26; y < h - 22; y += 34) {
      for (let x = 24; x < w - 20; x += 34) {
        ctx.fillRect(x, y, 22, 22);
      }
    }
  });
}

/** Laser-etched IC top marking texture */
export function makeIcLabelTex(line1 = 'LM393', line2 = 'TI 4K') {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);
    // Subtle pin-1 dimple
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath(); ctx.arc(28, 30, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillText(line1, w / 2 + 8, line2 ? h * 0.42 : h * 0.52);
    if (line2) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(line2, w / 2 + 8, h * 0.72);
    }
  });
}

export function makeStudioEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#fff7ed');
  g.addColorStop(0.28, '#e0f2fe');
  g.addColorStop(0.48, '#64748b');
  g.addColorStop(0.62, '#1e293b');
  g.addColorStop(1, '#090d16');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
  // Crisp softbox specular cards so metal cans & solder mask glint realistically!
  ctx.fillStyle = '#ffffff'; ctx.fillRect(42, 22, 130, 44);
  ctx.fillStyle = '#bae6fd'; ctx.fillRect(300, 34, 140, 38);
  ctx.fillStyle = '#fef3c7'; ctx.fillRect(190, 92, 90, 24);
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  return rt;
}

export function addPinHotspot(parent, pos, pinObj, colorHex = '#fde047') {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 16), mat);
  dot.position.set(pos[0], pos[1], pos[2]);
  dot.userData = { pin: pinObj, baseScale: 1, mat };
  parent.add(dot);
  return dot;
}
