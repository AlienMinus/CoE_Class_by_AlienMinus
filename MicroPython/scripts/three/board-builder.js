import * as THREE from 'three';

/* ==========================================================================
   Procedural Silkscreen, FR-4 PBR Textures & Realistic Keycap Helpers
   ========================================================================== */

const keyTexCache = new Map();

function roundedRectShape(w, d, r) {
  const hw = w / 2;
  const hd = d / 2;
  const cr = Math.min(r, hw * 0.4, hd * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hd);
  shape.lineTo(hw - cr, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
  shape.lineTo(hw, hd - cr);
  shape.quadraticCurveTo(hw, hd, hw - cr, hd);
  shape.lineTo(-hw + cr, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
  shape.lineTo(-hw, -hd + cr);
  shape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);
  return shape;
}

/** Stadium / oval rounded shape for USB-C & micro-USB openings */
function stadiumShape(w, h) {
  const r = h / 2;
  const hw = w / 2 - r;
  const s = new THREE.Shape();
  s.absarc(-hw, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
  s.lineTo(hw, -r);
  s.absarc(hw, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-hw, r);
  return s;
}

/** Authentic chamfered trapezoidal HDMI connector shell shape */
function hdmiShape(w, h) {
  const hw = w / 2;
  const hh = h / 2;
  const ch = h * 0.34;
  const s = new THREE.Shape();
  s.moveTo(-hw, hh);
  s.lineTo(hw, hh);
  s.lineTo(hw, -hh + ch);
  s.lineTo(hw - ch, -hh);
  s.lineTo(-hw + ch, -hh);
  s.lineTo(-hw, -hh + ch);
  s.closePath();
  return s;
}

function makeLabelTexture(title, subtitle, bg = '#151b21', fg = '#f4f7f5', accent = '#d4a359') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle laser-etched chip grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 160; i++) {
    ctx.fillRect((i * 47) % 256, (i * 89) % 256, 3, 2);
  }

  // Pin-1 orientation dot
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(28, 28, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 5;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = fg;
  ctx.font = 'bold 40px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 128, subtitle ? 114 : 128);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(subtitle, 128, 160);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** High-density FR-4 solder-mask + copper traces + matching bump map */
function makePcbTextureSet(spec) {
  const W = 1024;
  const H = 682;

  const colCanvas = document.createElement('canvas');
  colCanvas.width = W;
  colCanvas.height = H;
  const ctx = colCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bctx = bumpCanvas.getContext('2d');

  const baseHex = '#' + spec.pcbColor.toString(16).padStart(6, '0');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, W, H);

  // Woven FR-4 fiberglass micro-grid beneath solder mask
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  bctx.fillStyle = '#3d3d3d';
  for (let y = 0; y < H; y += 8) {
    ctx.fillRect(0, y, W, 2);
    bctx.fillRect(0, y, W, 2);
  }
  for (let x = 0; x < W; x += 8) {
    ctx.fillRect(x, 0, 2, H);
    bctx.fillRect(x, 0, 2, H);
  }

  // Copper ground-plane subtle zones
  ctx.fillStyle = 'rgba(130, 235, 170, 0.05)';
  ctx.fillRect(80, 120, 360, 420);
  ctx.fillRect(480, 140, 320, 380);

  // Deterministic dense 45-degree differential-pair copper traces
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 64; i++) {
    const startX = 48 + Math.floor(rand() * (W - 140));
    const startY = 48 + Math.floor(rand() * (H - 96));
    const seg1 = 35 + Math.floor(rand() * 140);
    const seg2 = 24 + Math.floor(rand() * 90);
    const diag = (rand() > 0.5 ? 1 : -1) * (18 + Math.floor(rand() * 34));
    const pair = rand() > 0.45 ? 2 : 1;

    for (let p = 0; p < pair; p++) {
      const oy = p * 7;
      ctx.strokeStyle = p === 0 ? 'rgba(120, 240, 165, 0.24)' : 'rgba(120, 240, 165, 0.16)';
      ctx.lineWidth = p === 0 ? 3 : 2.2;
      bctx.strokeStyle = '#c8c8c8';
      bctx.lineWidth = 3;

      const drawPath = (c) => {
        c.beginPath();
        c.moveTo(startX, startY + oy);
        c.lineTo(startX + seg1, startY + oy);
        c.lineTo(startX + seg1 + Math.abs(diag), startY + oy + diag);
        c.lineTo(startX + seg1 + Math.abs(diag) + seg2, startY + oy + diag);
        c.stroke();
      };
      drawPath(ctx);
      drawPath(bctx);
    }

    // Gold plated vias at ends
    [
      [startX, startY],
      [startX + seg1 + Math.abs(diag) + seg2, startY + diag]
    ].forEach(([vx, vy]) => {
      if (vx > 24 && vx < W - 24 && vy > 24 && vy < H - 24) {
        ctx.fillStyle = '#dca94f';
        ctx.beginPath();
        ctx.arc(vx, vy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f1715';
        ctx.beginPath();
        ctx.arc(vx, vy, 2.2, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = '#f5f5f5';
        bctx.beginPath();
        bctx.arc(vx, vy, 5.2, 0, Math.PI * 2);
        bctx.fill();
      }
    });
  }

  // Printed gold test-pad clusters & SMD silkscreen outlines
  for (let i = 0; i < 42; i++) {
    const px = 60 + Math.floor(rand() * (W - 120));
    const py = 70 + Math.floor(rand() * (H - 140));
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px - 8, py - 4, 16, 8);
    ctx.fillStyle = '#dca94f';
    ctx.fillRect(px - 7, py - 3, 4, 6);
    ctx.fillRect(px + 3, py - 3, 4, 6);
    bctx.fillStyle = '#e0e0e0';
    bctx.fillRect(px - 7, py - 3, 14, 6);
  }

  // Crisp silkscreen outer border, ticks & markings
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, W - 40, H - 40);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 34px "Space Grotesk", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(spec.name, 78, 178);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`${spec.year}  ·  ${spec.price || ''}  ·  MADE IN UK`, 78, 212);

  // Regulatory CE / FCC silkscreen badges
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(78, H - 110, 56, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText('CE', 92, H - 85);
  ctx.fillText('FC', 152, H - 85);

  // Stylized Raspberry silkscreen emblem
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  const bx = 112;
  const by = 335;
  [[-16, 0], [16, 0], [0, -18], [-12, 22], [12, 22], [0, 38]].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.arc(bx + ox, by + oy, 13, 0, Math.PI * 2);
    ctx.fill();
  });

  // Silkscreen pinout label near top header
  if (spec.gpioPins || spec.form === 'pico' || spec.form === 'zero') {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText('GPIO J8', 240, 108);
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/** Crisp per-key legend texture for real keyboard letter caps */
function makeKeycapTexture(label, { bg = '#ffffff', fg = '#1e293b', isRgb = false, glowColor = '#00e5ff' } = {}) {
  const cacheKey = `${label}|${bg}|${fg}|${isRgb}|${glowColor}`;
  if (keyTexCache.has(cacheKey)) return keyTexCache.get(cacheKey);

  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle sculpted concave keycap dish shading
  const dish = ctx.createRadialGradient(64, 60, 12, 64, 64, 72);
  dish.addColorStop(0, 'rgba(0,0,0,0.03)');
  dish.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = dish;
  ctx.fillRect(6, 6, 116, 116);

  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 120, 120);

  if (isRgb) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 12;
  }

  ctx.fillStyle = isRgb ? glowColor : fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = label.length >= 4 ? 26 : label.length === 3 ? 32 : label.length === 2 ? 38 : 54;
  ctx.font = `700 ${fontSize}px "Space Grotesk", "Inter", sans-serif`;
  ctx.fillText(label, 64, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  keyTexCache.set(cacheKey, tex);
  return tex;
}

const MAT = {
  metal: () => new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 }),
  darkMetal: () => new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 }),
  shield: () => new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.18 }),
  gold: () => new THREE.MeshStandardMaterial({ color: 0xe0aa46, metalness: 0.92, roughness: 0.2 }),
  blackPlastic: () => new THREE.MeshStandardMaterial({ color: 0x111519, metalness: 0.06, roughness: 0.62 }),
  chipResin: () => new THREE.MeshStandardMaterial({ color: 0x14181d, metalness: 0.18, roughness: 0.42 }),
  usb3Blue: () => new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.12, roughness: 0.32 }),
  rcaYellow: () => new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.06, roughness: 0.36 }),
  audioBlue: () => new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.08, roughness: 0.38 }),
  whiteRibbon: () => new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.04, roughness: 0.46 }),
  copperEdge: () => new THREE.MeshStandardMaterial({ color: 0xc48a3e, metalness: 0.82, roughness: 0.28 }),
  smdCap: () => new THREE.MeshStandardMaterial({ color: 0xb6824b, metalness: 0.22, roughness: 0.48 }),
  smdInductor: () => new THREE.MeshStandardMaterial({ color: 0x333942, metalness: 0.35, roughness: 0.45 })
};

/* ==========================================================================
   Main Entry: Build Complete 3D Board Group with Explodable Layers & Callouts
   ========================================================================== */

export function buildBoard3D(spec) {
  const root = new THREE.Group();
  root.name = spec.id;

  const layers = {
    pcb: new THREE.Group(),
    chips: new THREE.Group(),
    ports: new THREE.Group(),
    gpio: new THREE.Group(),
    shields: new THREE.Group()
  };

  Object.entries(layers).forEach(([k, g]) => {
    g.name = `layer-${k}`;
    root.add(g);
  });

  const callouts = [];
  const addCallout = (label, detail, x, y, z, layer = 'chips') => {
    callouts.push({ label, detail, pos: new THREE.Vector3(x, y, z), layer });
  };

  if (spec.form === 'keyboard') {
    buildKeyboardPC(spec, layers, root, addCallout);
  } else if (spec.form === 'arduino') {
    buildArduinoUnoR4(spec, layers, addCallout);
  } else if (spec.form === 'esp32') {
    buildEsp32DevKit(spec, layers, addCallout);
  } else if (spec.form === 'jetson') {
    buildJetsonOrin(spec, layers, addCallout);
  } else if (spec.form === 'beaglebone') {
    buildBeagleBone(spec, layers, addCallout);
  } else if (spec.form === 'pico') {
    buildPicoBoard(spec, layers, addCallout);
  } else if (spec.form === 'zero') {
    buildZeroBoard(spec, layers, addCallout);
  } else if (spec.form === 'sodimm') {
    buildSodimmModule(spec, layers, addCallout);
  } else if (spec.form === 'cm-modern') {
    buildComputeModern(spec, layers, addCallout);
  } else {
    buildClassicSBC(spec, layers, addCallout);
  }

  root.userData = { ...root.userData, spec, layers, callouts };
  return root;
}

/* ---------- Helper: Textured PCB Slab + Gold Holes + Micro SMD Parts ---------- */
function addPcbBase(layers, w, d, h, r, spec, holeOffsets) {
  const shape = roundedRectShape(w, d, r);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  geom.rotateX(Math.PI / 2);

  const pcbMat = new THREE.MeshStandardMaterial({
    color: spec.pcbColor,
    metalness: 0.25,
    roughness: 0.45
  });

  const slab = new THREE.Mesh(geom, pcbMat);
  slab.position.y = h / 2;
  slab.castShadow = true;
  slab.receiveShadow = true;
  layers.pcb.add(slab);

  // High-density top silkscreen + FR-4 copper trace bump map
  const { map, bumpMap } = makePcbTextureSet(spec);
  const topDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.14, d - 0.14),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.028,
      metalness: 0.26,
      roughness: 0.42
    })
  );
  topDecal.rotation.x = -Math.PI / 2;
  topDecal.position.y = h / 2 + 0.028;
  layers.pcb.add(topDecal);

  // Bottom fiberglass face with subtle etched traces
  const botDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.14, d - 0.14),
    new THREE.MeshStandardMaterial({
      color: spec.pcbColor,
      bumpMap,
      bumpScale: 0.02,
      metalness: 0.2,
      roughness: 0.55
    })
  );
  botDecal.rotation.x = Math.PI / 2;
  botDecal.position.y = -h / 2 - 0.028;
  layers.pcb.add(botDecal);

  // Gold-plated mounting holes
  const ringGeom = new THREE.RingGeometry(0.14, 0.26, 22);
  const holeGeom = new THREE.CylinderGeometry(0.135, 0.135, h + 0.068, 16);
  const goldMat = MAT.gold();
  const darkMat = MAT.blackPlastic();
  holeOffsets.forEach(([hx, hz]) => {
    const ring = new THREE.Mesh(ringGeom, goldMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(hx, h / 2 + 0.033, hz);
    layers.pcb.add(ring);

    const inner = new THREE.Mesh(holeGeom, darkMat);
    inner.position.set(hx, 0, hz);
    layers.pcb.add(inner);
  });

  // Scatter subtle real 3D SMD capacitors & inductors for physical micro-detail
  const capGeo = new THREE.BoxGeometry(0.14, 0.07, 0.08);
  const indGeo = new THREE.BoxGeometry(0.28, 0.14, 0.28);
  const capMat = MAT.smdCap();
  const indMat = MAT.smdInductor();
  const capCount = Math.min(20, Math.floor((w * d) / 2.2));
  for (let i = 0; i < capCount; i++) {
    const cx = -w / 2 + 1.05 + ((i * 1.13) % (w - 2.6));
    const cz = -d / 2 + 1.1 + ((i * 0.87) % (d - 2.1));
    if (Math.abs(cx + 0.55) < 0.9 && Math.abs(cz + 0.1) < 0.9) continue;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(cx, h / 2 + 0.06, cz);
    cap.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    layers.chips.add(cap);
  }
  if (w > 6.2) {
    const ind = new THREE.Mesh(indGeo, indMat);
    ind.position.set(-w / 2 + 1.1, h / 2 + 0.095, d / 2 - 1.15);
    layers.chips.add(ind);
  }
}

/* ---------- Helper: Dual-row GPIO Pin Header ---------- */
function addGpioHeader(group, x, y, z, pinCount = 40, unpopulated = false) {
  const cols = pinCount / 2;
  const pitch = 0.21;
  const len = cols * pitch + 0.14;

  if (!unpopulated) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 0.44), MAT.blackPlastic());
    base.position.set(x, y + 0.1, z);
    base.castShadow = true;
    group.add(base);

    const pinGeom = new THREE.BoxGeometry(0.052, 0.64, 0.052);
    const pinMat = MAT.gold();
    for (let i = 0; i < cols; i++) {
      for (let row = 0; row < 2; row++) {
        const pin = new THREE.Mesh(pinGeom, pinMat);
        pin.position.set(
          x - ((cols - 1) * pitch) / 2 + i * pitch,
          y + 0.36,
          z + (row === 0 ? -0.1 : 0.1)
        );
        group.add(pin);
      }
    }
  } else {
    const padGeom = new THREE.RingGeometry(0.045, 0.085, 12);
    const padMat = MAT.gold();
    for (let i = 0; i < cols; i++) {
      for (let row = 0; row < 2; row++) {
        const pad = new THREE.Mesh(padGeom, padMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(
          x - ((cols - 1) * pitch) / 2 + i * pitch,
          y + 0.036,
          z + (row === 0 ? -0.1 : 0.1)
        );
        group.add(pad);
      }
    }
  }
}

/* ---------- Helper: Labeled IC Package ---------- */
function addChip(group, x, y, z, w, h, d, label, sub, isMetal = false) {
  const mat = isMetal
    ? new THREE.MeshStandardMaterial({
        map: makeLabelTexture(label, sub, '#cbd5e1', '#0f172a', '#e31c58'),
        metalness: 0.78,
        roughness: 0.24
      })
    : new THREE.MeshStandardMaterial({
        map: makeLabelTexture(label, sub, '#12161b', '#f1f5f9', '#d4a359'),
        metalness: 0.22,
        roughness: 0.44
      });

  const sideMat = isMetal ? MAT.shield() : MAT.chipResin();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, mat, sideMat, sideMat, sideMat]
  );
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/* ---------- Realistic Multi-Part USB-A Dual Port Stack ---------- */
function addUsbStack(group, x, y, z, isBlue = false) {
  const usb = new THREE.Group();
  usb.position.set(x, y, z);

  // Outer stainless shell with slight stepped bezel lip
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.32, 1.18), MAT.metal());
  body.position.y = 0.66;
  body.castShadow = true;
  usb.add(body);

  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.38, 1.24), MAT.shield());
  lip.position.set(0.7, 0.66, 0);
  usb.add(lip);

  const tongueMat = isBlue ? MAT.usb3Blue() : MAT.blackPlastic();
  const pinMat = MAT.gold();
  const cavMat = MAT.blackPlastic();

  // Upper & lower recessed USB-A openings with tongues & 4 gold contacts
  [0.36, 0.96].forEach((offsetY) => {
    const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.98), cavMat);
    cavity.position.set(0.72, offsetY, 0);
    usb.add(cavity);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.88), tongueMat);
    tongue.position.set(0.73, offsetY + 0.08, 0);
    usb.add(tongue);

    // 4 visible gold contact fingers
    [-0.28, -0.09, 0.09, 0.28].forEach((pz) => {
      const contact = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), pinMat);
      contact.position.set(0.77, offsetY + 0.02, pz);
      usb.add(contact);
    });
  });

  // Top & side stamped ground flange tabs
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.46), MAT.darkMetal());
  tab.position.set(0.1, 1.33, 0);
  usb.add(tab);

  group.add(usb);
}

/* ---------- Realistic Single USB-A Port (Model A / A+) ---------- */
function addSingleUsb(group, x, y, z) {
  const u = new THREE.Group();
  u.position.set(x, y, z);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.6, 1.24), MAT.metal());
  body.position.y = 0.3;
  body.castShadow = true;
  u.add(body);
  const cav = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.98), MAT.blackPlastic());
  cav.position.set(0.64, 0.3, 0);
  u.add(cav);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.88), MAT.blackPlastic());
  tongue.position.set(0.65, 0.36, 0);
  u.add(tongue);
  group.add(u);
}

/* ---------- Realistic RJ45 Ethernet Jack ---------- */
function addEthernet(group, x, y, z) {
  const eth = new THREE.Group();
  eth.position.set(x, y, z);

  const shell = new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.24, 1.38), MAT.metal());
  shell.position.y = 0.62;
  shell.castShadow = true;
  eth.add(shell);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 1.44), MAT.shield());
  bezel.position.set(0.89, 0.62, 0);
  eth.add(bezel);

  // T-shaped recessed RJ45 opening
  const cavMain = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 1.02), MAT.blackPlastic());
  cavMain.position.set(0.88, 0.52, 0);
  eth.add(cavMain);
  const cavTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.52), MAT.blackPlastic());
  cavTop.position.set(0.88, 0.9, 0);
  eth.add(cavTop);

  // 8 gold spring-finger contacts inside cavity
  const pinMat = MAT.gold();
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.035), pinMat);
    p.position.set(0.92, 0.42, -0.35 + i * 0.1);
    p.rotation.z = 0.35;
    eth.add(p);
  }

  // Green & amber link/activity LEDs
  const ledG = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.13, 0.17),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  ledG.position.set(0.95, 0.22, -0.52);
  eth.add(ledG);

  const ledY = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.13, 0.17),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  ledY.position.set(0.95, 0.22, 0.52);
  eth.add(ledY);

  group.add(eth);
}

/* ---------- Realistic Rounded USB-C / micro-USB Port ---------- */
function addOvalUsbPort(group, x, y, z, width = 0.72, height = 0.28, depth = 0.56, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, y + height / 2, z);
  g.rotation.y = rotY;

  const outerGeo = new THREE.ExtrudeGeometry(stadiumShape(width, height), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  outerGeo.translate(0, 0, -depth / 2);
  const shell = new THREE.Mesh(outerGeo, MAT.metal());
  shell.castShadow = true;
  g.add(shell);

  const innerGeo = new THREE.ExtrudeGeometry(stadiumShape(width - 0.12, height - 0.1), {
    depth: 0.08,
    bevelEnabled: false
  });
  innerGeo.translate(0, 0, depth / 2 - 0.04);
  g.add(new THREE.Mesh(innerGeo, MAT.blackPlastic()));

  // Central tongue wafer
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.04, 0.1), MAT.gold());
  tongue.position.set(0, 0, depth / 2 - 0.02);
  g.add(tongue);

  group.add(g);
}

/* ---------- Realistic Chamfered Trapezoidal HDMI / micro-HDMI Port ---------- */
function addHdmiPort(group, x, y, z, width = 1.16, height = 0.44, depth = 0.82) {
  const g = new THREE.Group();
  g.position.set(x, y + height / 2, z);

  const shellGeo = new THREE.ExtrudeGeometry(hdmiShape(width, height), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  shellGeo.translate(0, 0, -depth / 2);
  const shell = new THREE.Mesh(shellGeo, MAT.metal());
  shell.castShadow = true;
  g.add(shell);

  const cavGeo = new THREE.ExtrudeGeometry(hdmiShape(width - 0.16, height - 0.14), {
    depth: 0.1,
    bevelEnabled: false
  });
  cavGeo.translate(0, 0, depth / 2 - 0.06);
  g.add(new THREE.Mesh(cavGeo, MAT.blackPlastic()));

  const strip = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.045, 0.1), MAT.gold());
  strip.position.set(0, 0.02, depth / 2 - 0.03);
  g.add(strip);

  group.add(g);
}

/* ---------- Realistic Yellow RCA Composite Jack ---------- */
function addRcaJack(group, x, y, z) {
  const rca = new THREE.Group();
  rca.position.set(x, y, z);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.88), MAT.rcaYellow());
  body.position.y = 0.36;
  body.castShadow = true;
  rca.add(body);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 24), MAT.metal());
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.42, -0.58);
  rca.add(barrel);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.5, 24), MAT.rcaYellow());
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.42, -0.58);
  rca.add(ring);

  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 16), MAT.blackPlastic());
  bore.rotation.x = Math.PI / 2;
  bore.position.set(0, 0.42, -0.58);
  rca.add(bore);

  group.add(rca);
}

/* ---------- Realistic 3.5mm Audio Jack ---------- */
function addAudioJack(group, x, y, z, isBlue = false, facesNorth = false) {
  const aud = new THREE.Group();
  aud.position.set(x, y, z);
  const dir = facesNorth ? -1 : 1;

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.48, 0.84), isBlue ? MAT.audioBlue() : MAT.blackPlastic());
  box.position.y = 0.24;
  aud.add(box);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 20), isBlue ? MAT.audioBlue() : MAT.metal());
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.26, dir * 0.48);
  aud.add(collar);

  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), MAT.blackPlastic());
  bore.rotation.x = Math.PI / 2;
  bore.position.set(0, 0.26, dir * 0.49);
  aud.add(bore);

  group.add(aud);
}

/* ---------- Realistic Ribbon Connector (CSI / DSI / PCIe 2.0) ---------- */
function addRibbonHeader(group, x, y, z, length = 1.5, isPcie = false) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, length),
    isPcie ? MAT.darkMetal() : MAT.whiteRibbon()
  );
  base.position.y = 0.17;
  g.add(base);

  const latch = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.38, length + 0.08),
    isPcie ? MAT.copperEdge() : MAT.blackPlastic()
  );
  latch.position.set(isPcie ? 0.08 : 0.06, 0.2, 0);
  g.add(latch);

  group.add(g);
}

/* ---------- Classic Full / Compact SBC Builder (Pi 1–5) ---------- */
function buildClassicSBC(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  const isCompact = w < 7.2;

  const holes = isCompact
    ? [[-w / 2 + 0.35, -d / 2 + 0.35], [w / 2 - 0.35, -d / 2 + 0.35], [-w / 2 + 0.35, d / 2 - 0.35], [w / 2 - 0.35, d / 2 - 0.35]]
    : [[-w / 2 + 0.35, -d / 2 + 0.35], [w / 2 - 2.45, -d / 2 + 0.35], [-w / 2 + 0.35, d / 2 - 0.35], [w / 2 - 2.45, d / 2 - 0.35]];

  addPcbBase(layers, w, d, h, r, spec, holes);

  // GPIO Header along top edge
  const gpioX = spec.gpioPins === 26 ? -w / 2 + 1.85 : -w / 2 + 2.95;
  addGpioHeader(layers.gpio, gpioX, top, -d / 2 + 0.42, spec.gpioPins || 40, false);
  addCallout(`${spec.gpioPins || 40}-Pin GPIO`, 'HAT Expansion', gpioX, top + 0.85, -d / 2 + 0.42, 'gpio');

  // Main SoC
  addChip(layers.chips, -0.55, top, -0.1, spec.soc.size, 0.24, spec.soc.size, spec.soc.label, spec.soc.sub, spec.soc.metal);
  addCallout(spec.soc.label, spec.soc.sub, -0.55, top + 0.42, -0.1, 'chips');

  // RAM chip (Pi 4 / Pi 5)
  if (spec.ramLabel && !isCompact && (spec.id.includes('pi4') || spec.id.includes('pi5'))) {
    addChip(layers.chips, 0.72, top, -0.55, 0.92, 0.16, 1.18, 'LPDDR', spec.ramLabel.split(' ')[0], false);
    addCallout('RAM', spec.ramLabel, 0.72, top + 0.3, -0.55, 'chips');
  }

  // RP1 Southbridge (Pi 5) or LAN hub
  if (spec.rp1Chip) {
    addChip(layers.chips, 0.98, top, 0.9, 1.02, 0.18, 1.02, 'RP1', 'I/O', false);
    addCallout('RP1 Chip', 'Custom I/O Southbridge', 0.98, top + 0.35, 0.9, 'chips');
  } else if (spec.lanChip) {
    addChip(layers.chips, 0.95, top, -0.1, 0.82, 0.14, 0.82, spec.lanChip, '', false);
  }

  // Active Cooler heatsink fins (Pi 5 16GB)
  if (spec.coolerFins) {
    const finGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 0.08), MAT.metal());
      fin.position.set(-0.2, top + 0.46, -0.85 + i * 0.24);
      finGroup.add(fin);
    }
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 2.0), MAT.metal());
    basePlate.position.set(-0.2, top + 0.25, 0);
    finGroup.add(basePlate);
    layers.shields.add(finGroup);
    addCallout('Active Cooler', 'Aluminum Fin Stack', -0.2, top + 0.88, 0, 'shields');
  }

  // Wireless RF Shield / Ceramic Antenna
  if (spec.wirelessShield) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.15), MAT.shield());
    sh.position.set(-w / 2 + 1.05, top + 0.12, -d / 2 + 1.55);
    sh.castShadow = true;
    layers.shields.add(sh);
    addCallout('RF Shield', 'Wi-Fi / Bluetooth', -w / 2 + 1.05, top + 0.38, -d / 2 + 1.55, 'shields');
  } else if (spec.ceramicAntenna) {
    const ant = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.24), MAT.whiteRibbon());
    ant.position.set(-w / 2 + 0.65, top + 0.07, -d / 2 + 1.3);
    layers.shields.add(ant);
    addCallout('Wi-Fi / BT', 'Ceramic Antenna', -w / 2 + 0.65, top + 0.3, -d / 2 + 1.3, 'shields');
  }

  if (spec.poeHeader) {
    const poe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.42), MAT.gold());
    poe.position.set(1.75, top + 0.24, -d / 2 + 0.95);
    layers.gpio.add(poe);
  }

  if (spec.pcieHeader) {
    addRibbonHeader(layers.ports, -w / 2 + 0.44, top, 0.15, 1.25, true);
    addCallout('PCIe 2.0', 'M.2 NVMe / AI HAT', -w / 2 + 0.44, top + 0.55, 0.15, 'ports');
  }

  if (spec.powerButton) {
    const btnBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.36), MAT.metal());
    btnBase.position.set(-w / 2 + 0.42, top + 0.09, 1.45);
    layers.ports.add(btnBase);
    const btnCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.12, 16),
      new THREE.MeshBasicMaterial({ color: 0xe31c58 })
    );
    btnCap.position.set(-w / 2 + 0.42, top + 0.22, 1.45);
    layers.ports.add(btnCap);
    addCallout('PWR Btn', 'Soft Power + Wake', -w / 2 + 0.42, top + 0.42, 1.45, 'ports');
  }

  if (spec.rtcHeader) {
    const rtc = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.28), MAT.whiteRibbon());
    rtc.position.set(-w / 2 + 1.45, top + 0.1, d / 2 - 0.55);
    layers.ports.add(rtc);
  }

  // Right-edge Ports
  const edgeX = w / 2 - 0.52;
  if (spec.usbSingle) {
    addSingleUsb(layers.ports, edgeX - 0.1, top, 0.4);
    addCallout('1× USB 2.0', 'No Ethernet', edgeX - 0.1, top + 0.8, 0.4, 'ports');
  } else if (spec.ethernet === 'top') {
    addEthernet(layers.ports, edgeX - 0.08, top, -1.78);
    addUsbStack(layers.ports, edgeX, top, 0.02, true);
    addUsbStack(layers.ports, edgeX, top, 1.65, false);
    addCallout('True GbE', 'Gigabit RJ45', edgeX, top + 1.45, -1.78, 'ports');
    addCallout('2× USB 3.0', '5 Gbps Blue', edgeX, top + 1.5, 0.02, 'ports');
  } else {
    if (spec.usbStacks >= 2) {
      addUsbStack(layers.ports, edgeX, top, -1.75, false);
      addUsbStack(layers.ports, edgeX, top, -0.1, Boolean(spec.usb3));
      addCallout(spec.usb3 ? 'USB 3.0 + 2.0' : '4× USB 2.0', 'Dual Stacked', edgeX, top + 1.52, -0.92, 'ports');
    } else if (spec.usbStacks === 1) {
      addUsbStack(layers.ports, edgeX, top, -0.95, false);
      addCallout('2× USB 2.0', 'Stacked Port', edgeX, top + 1.52, -0.95, 'ports');
    }
    if (spec.ethernet === 'bottom') {
      addEthernet(layers.ports, edgeX - 0.08, top, 1.72);
      addCallout(spec.usb3 ? 'GbE' : '10/100 Eth', 'RJ45 Port', edgeX, top + 1.45, 1.72, 'ports');
    }
  }

  // Bottom-edge Power & Video
  const botZ = d / 2 - 0.25;
  addOvalUsbPort(layers.ports, -w / 2 + 1.0, top, botZ, spec.powerPort === 'usbc' ? 0.72 : 0.56, 0.26, 0.56, 0);
  addCallout(spec.powerPort === 'usbc' ? 'USB-C' : 'micro-USB', '5V Power In', -w / 2 + 1.0, top + 0.45, botZ, 'ports');

  if (spec.hdmi === 'dual-micro') {
    addHdmiPort(layers.ports, -1.4, top, botZ, 0.54, 0.24, 0.56);
    addHdmiPort(layers.ports, -0.2, top, botZ, 0.54, 0.24, 0.56);
    addCallout('2× μHDMI', 'Dual 4K60', -0.8, top + 0.46, botZ, 'ports');
  } else if (spec.hdmi === 'full') {
    addHdmiPort(layers.ports, -0.9, top, botZ - 0.08, 1.16, 0.42, 0.82);
    addCallout('HDMI', 'Full-Size', -0.9, top + 0.64, botZ, 'ports');
  }

  if (spec.rca) {
    addRcaJack(layers.ports, 0.65, top, -d / 2 + 0.45);
    addCallout('RCA Video', 'Composite Out', 0.65, top + 0.96, -d / 2 + 0.2, 'ports');
  }
  if (spec.audio) {
    addAudioJack(layers.ports, spec.rca ? 1.5 : 1.15, top, spec.rca ? -d / 2 + 0.45 : botZ - 0.14, Boolean(spec.rca), Boolean(spec.rca));
  }

  // SD / microSD card slot
  if (spec.sdSlot === 'full') {
    const sd = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 1.8), MAT.metal());
    sd.position.set(-w / 2 - 0.22, -h / 2 - 0.08, 0.2);
    layers.ports.add(sd);
    addCallout('Full SD', 'Boot Storage', -w / 2 - 0.22, 0.2, 0.2, 'ports');
  } else if (spec.sdSlot === 'micro') {
    const msd = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 1.05), MAT.metal());
    msd.position.set(-w / 2 + 0.25, -h / 2 - 0.06, 0);
    layers.ports.add(msd);
  }

  if (spec.csi) {
    addRibbonHeader(layers.ports, spec.id.includes('pi5') ? 0.25 : 0.45, top, 1.35, 1.45, false);
  }
}

/* ---------- Zero / Zero W / Zero 2 W Builder ---------- */
function buildZeroBoard(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.35, -d / 2 + 0.35],
    [w / 2 - 0.35, -d / 2 + 0.35],
    [-w / 2 + 0.35, d / 2 - 0.35],
    [w / 2 - 0.35, d / 2 - 0.35]
  ]);

  addGpioHeader(layers.gpio, 0, top, -d / 2 + 0.42, 40, true);
  addCallout('40-Pin Pads', 'Unpopulated GPIO', 0, top + 0.3, -d / 2 + 0.42, 'gpio');

  addChip(layers.chips, -0.55, top, 0.18, spec.soc.size, 0.18, spec.soc.size, spec.soc.label, spec.soc.sub, false);
  addCallout(spec.soc.label, spec.soc.sub, -0.55, top + 0.36, 0.18, 'chips');

  if (spec.wirelessShield) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.1), MAT.shield());
    sh.position.set(1.25, top + 0.11, 0.2);
    sh.castShadow = true;
    layers.shields.add(sh);
    addCallout('RF Shield', 'Wi-Fi / BT 4.2', 1.25, top + 0.38, 0.2, 'shields');
  } else if (spec.wirelessChip) {
    addChip(layers.chips, 1.25, top, 0.2, 0.65, 0.12, 0.65, 'Wi-Fi', '', false);
    addCallout('Wi-Fi / BT', 'Wireless Chip', 1.25, top + 0.3, 0.2, 'chips');
  }

  // microSD slot
  const msd = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.16, 1.0), MAT.metal());
  msd.position.set(-w / 2 + 0.55, top + 0.08, 0.2);
  layers.ports.add(msd);
  addCallout('microSD', 'OS Slot', -w / 2 + 0.55, top + 0.32, 0.2, 'ports');

  // Realistic mini-HDMI + 2× micro-USB
  addHdmiPort(layers.ports, -1.35, top, d / 2 - 0.2, 0.86, 0.28, 0.56);
  addCallout('mini-HDMI', '1080p Out', -1.35, top + 0.42, d / 2 - 0.15, 'ports');

  addOvalUsbPort(layers.ports, 0.7, top, d / 2 - 0.2, 0.54, 0.22, 0.48, 0);
  addOvalUsbPort(layers.ports, 1.85, top, d / 2 - 0.2, 0.54, 0.22, 0.48, 0);
  addCallout('OTG + PWR', '2× micro-USB', 1.28, top + 0.38, d / 2 - 0.15, 'ports');

  addRibbonHeader(layers.ports, w / 2 - 0.25, top, 0.15, 1.15, false);
}

/* ---------- Pico / Pico W / Pico 2 / Pico 2 W Builder ---------- */
function buildPicoBoard(spec, layers, addCallout) {
  const { w, d, h } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, 0.08, spec, [
    [-w / 2 + 0.26, -d / 2 + 0.26],
    [w / 2 - 0.26, -d / 2 + 0.26],
    [-w / 2 + 0.26, d / 2 - 0.26],
    [w / 2 - 0.26, d / 2 - 0.26]
  ]);

  // Gold castellated edge pads
  const padGeom = new THREE.BoxGeometry(0.14, h + 0.06, 0.22);
  const goldMat = MAT.gold();
  for (let i = 0; i < 18; i++) {
    const px = -w / 2 + 0.55 + i * 0.275;
    [-d / 2 + 0.02, d / 2 - 0.02].forEach((pz) => {
      const pad = new THREE.Mesh(padGeom, goldMat);
      pad.position.set(px, 0, pz);
      layers.gpio.add(pad);
    });
  }
  addCallout('26 GPIO', 'Castellated Pads', -0.4, top + 0.2, -d / 2 + 0.08, 'gpio');

  // Realistic oval micro-USB facing west
  addOvalUsbPort(layers.ports, -w / 2 + 0.18, top, 0, 0.66, 0.26, 0.58, -Math.PI / 2);
  addCallout('micro-USB', 'Data + Power', -w / 2 + 0.18, top + 0.44, 0, 'ports');

  // Tactile BOOTSEL button
  const bootBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.34), MAT.metal());
  bootBase.position.set(-1.35, top + 0.07, -0.35);
  layers.ports.add(bootBase);
  const bootCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 16), MAT.whiteRibbon());
  bootCap.position.set(-1.35, top + 0.18, -0.35);
  layers.ports.add(bootCap);
  addCallout('BOOTSEL', 'USB Flash Mode', -1.35, top + 0.38, -0.35, 'ports');

  // RP2040 / RP2350 Silicon Package
  addChip(layers.chips, 0.15, top, 0, 0.96, 0.16, 0.96, spec.chipLabel, spec.chipSub, false);
  addCallout(spec.chipLabel, spec.chipSub, 0.15, top + 0.36, 0, 'chips');

  if (spec.wirelessShield) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.22, 1.3), MAT.shield());
    sh.position.set(1.75, top + 0.11, 0);
    sh.castShadow = true;
    layers.shields.add(sh);
    addCallout('CYW43439', 'Wi-Fi / BT 5.2', 1.75, top + 0.4, 0, 'shields');
  }
}

/* ---------- Compute Module SODIMM (CM1 / CM3+ / CM4S) ---------- */
function buildSodimmModule(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.3, -d / 2 + 0.3],
    [w / 2 - 0.3, -d / 2 + 0.3]
  ]);

  const fg = new THREE.BoxGeometry(0.11, 0.04, 0.55);
  const gm = MAT.gold();
  for (let i = 0; i < 32; i++) {
    const f = new THREE.Mesh(fg, gm);
    f.position.set(-w / 2 + 0.4 + i * 0.19, top, d / 2 - 0.28);
    layers.gpio.add(f);
  }
  addCallout('200-Pin Edge', 'DDR2-SODIMM', 0, top + 0.22, d / 2 - 0.28, 'gpio');

  addChip(layers.chips, -1.15, top, -0.25, spec.soc.size, 0.2, spec.soc.size, spec.soc.label, spec.soc.sub, spec.soc.metal);
  addCallout(spec.soc.label, spec.soc.sub, -1.15, top + 0.4, -0.25, 'chips');

  addChip(layers.chips, 1.15, top, -0.25, 1.45, 0.16, 1.15, 'eMMC', spec.emmcLabel || 'FLASH', false);
  addCallout('eMMC Flash', spec.emmcLabel || 'Onboard', 1.15, top + 0.34, -0.25, 'chips');
}

/* ---------- Modern Compute Module (CM4 / CM5) ---------- */
function buildComputeModern(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.32, -d / 2 + 0.32],
    [w / 2 - 0.32, -d / 2 + 0.32],
    [-w / 2 + 0.32, d / 2 - 0.32],
    [w / 2 - 0.32, d / 2 - 0.32]
  ]);

  addChip(layers.chips, -0.35, top, -0.1, spec.soc.size, 0.22, spec.soc.size, spec.soc.label, spec.soc.sub, true);
  addCallout(spec.soc.label, spec.soc.sub, -0.35, top + 0.42, -0.1, 'chips');

  addChip(layers.chips, 1.35, top, 0.55, 1.1, 0.16, 0.95, 'eMMC', spec.emmcLabel || 'FLASH', false);
  addCallout('eMMC', spec.emmcLabel || 'Storage', 1.35, top + 0.34, 0.55, 'chips');

  if (spec.rp1Mini) {
    addChip(layers.chips, 1.35, top, -0.75, 0.85, 0.16, 0.85, 'RP1', 'I/O', false);
    addCallout('RP1 I/O', 'Custom Silicon', 1.35, top + 0.34, -0.75, 'chips');
  }
  if (spec.wirelessShield) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.2), MAT.shield());
    sh.position.set(-1.75, top + 0.11, 0.45);
    layers.shields.add(sh);
    addCallout('RF Shield', 'Wi-Fi / BT', -1.75, top + 0.38, 0.45, 'shields');
  }
  [-1.1, 1.1].forEach((cz) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.32), MAT.gold());
    strip.position.set(0, -h / 2 - 0.06, cz);
    layers.gpio.add(strip);
  });
}

/* ---------- Real 70-Key ANSI-Inspired Layout for Keyboard PCs ---------- */
const KEY_ROWS = [
  ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
  ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
  ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", '↵', 'PGU'],
  ['SHF', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '↑', 'END', 'PGD'],
  ['CTL', 'π', 'ALT', ' ', ' ', ' ', ' ', ' ', ' ', 'FN', '←', '↓', '→', 'DEL']
];

/* ---------- All-in-One Keyboard PC (Pi 400 / 500 / 500+) ---------- */
function buildKeyboardPC(spec, layers, root, addCallout) {
  const { w, d, h } = spec.size;
  const r = spec.rgbKeys ? 0.34 : 0.24;

  // True 4-sided tapered trapezoidal lower base tray (matches real Pi 400 / 500 / 500+ wedge!)
  const trayH = 0.56;
  const trayTopY = 0.2;
  const trayBotY = trayTopY - trayH;
  const taperX = 0.36;
  const taperBack = 0.0; // flat vertical rear port face so soldered ports sit 100% flush!
  const taperFront = 0.34;

  const topHalfW = w / 2;
  const botHalfW = w / 2 - taperX;
  const topBackZ = -d / 2;
  const botBackZ = -d / 2 + taperBack;
  const topFrontZ = d / 2;
  const botFrontZ = d / 2 - taperFront;

  const v = [
    [-topHalfW, trayTopY, topBackZ],
    [topHalfW, trayTopY, topBackZ],
    [topHalfW, trayTopY, topFrontZ],
    [-topHalfW, trayTopY, topFrontZ],
    [-botHalfW, trayBotY, botBackZ],
    [botHalfW, trayBotY, botBackZ],
    [botHalfW, trayBotY, botFrontZ],
    [-botHalfW, trayBotY, botFrontZ]
  ];
  const quad = (a, b, c, dd) => [...v[a], ...v[b], ...v[c], ...v[a], ...v[c], ...v[dd]];
  const verts = new Float32Array([
    ...quad(0, 3, 2, 1), // top
    ...quad(4, 5, 6, 7), // bottom
    ...quad(0, 1, 5, 4), // rear port apron (-Z, sloped!)
    ...quad(3, 7, 6, 2), // front palm edge (+Z)
    ...quad(0, 4, 7, 3), // left edge (-X)
    ...quad(1, 2, 6, 5)  // right edge (+X)
  ]);
  const trapGeo = new THREE.BufferGeometry();
  trapGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  trapGeo.computeVertexNormals();

  const base = new THREE.Mesh(
    trapGeo,
    new THREE.MeshStandardMaterial({ color: spec.baseColor, metalness: 0.08, roughness: 0.34 })
  );
  base.castShadow = true;
  base.receiveShadow = true;
  layers.pcb.add(base);

  // Upper sleek rounded white top deck seated squarely over trapezoidal base
  const topGeo = new THREE.ExtrudeGeometry(roundedRectShape(w, d, r), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3
  });
  topGeo.rotateX(Math.PI / 2);
  const topShell = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({ color: spec.chassisColor, metalness: 0.05, roughness: 0.26 })
  );
  topShell.position.y = h * 0.46;
  topShell.castShadow = true;
  topShell.receiveShadow = true;
  layers.shields.add(topShell);

  // Internal elongated green motherboard seated lower inside base tray so ZERO ports clip the top white deck!
  const pcbW = w - 0.72;
  const pcbD = 1.68;
  const pcbY = -0.31;
  const pcbZ = -d / 2 + pcbD / 2 + 0.1;
  const innerSpec = { ...spec, pcbColor: 0x16643a, gpioPins: 40 };
  const innerTex = makePcbTextureSet(innerSpec);

  const innerBoard = new THREE.Group();
  innerBoard.position.set(0, pcbY, pcbZ);
  layers.chips.add(innerBoard);

  const innerPcb = new THREE.Mesh(
    new THREE.BoxGeometry(pcbW, 0.1, pcbD),
    new THREE.MeshStandardMaterial({
      map: innerTex.map,
      bumpMap: innerTex.bumpMap,
      bumpScale: 0.025,
      metalness: 0.24,
      roughness: 0.44
    })
  );
  innerPcb.castShadow = true;
  innerPcb.receiveShadow = true;
  innerBoard.add(innerPcb);

  // Gold mounting holes along inner motherboard
  const mHoleGeo = new THREE.RingGeometry(0.08, 0.15, 16);
  const mHoleMat = MAT.gold();
  [
    [-pcbW / 2 + 0.35, -pcbD / 2 + 0.25],
    [pcbW / 2 - 0.35, -pcbD / 2 + 0.25],
    [-pcbW / 2 + 0.35, pcbD / 2 - 0.25],
    [pcbW / 2 - 0.35, pcbD / 2 - 0.25],
    [0.85, 0.12]
  ].forEach(([hx, hz]) => {
    const hole = new THREE.Mesh(mHoleGeo, mHoleMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(hx, 0.056, hz);
    innerBoard.add(hole);
  });

  // Left side (behind Backspace/Enter = +X): Wireless RF shield + Keyboard ribbon FPC header
  const rfShield = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.72), MAT.shield());
  rfShield.position.set(3.85, 0.13, 0.18);
  innerBoard.add(rfShield);

  const kbdFpc = new THREE.Group();
  kbdFpc.position.set(2.35, 0.12, 0.46);
  kbdFpc.add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.32), MAT.whiteRibbon()));
  const fpcLatch = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.12), MAT.blackPlastic());
  fpcLatch.position.set(0, 0.05, 0.1);
  kbdFpc.add(fpcLatch);
  innerBoard.add(kbdFpc);

  // Center: SoC (BCM2711 / BCM2712) + LPDDR4 RAM + optional RP1 (500/500+)
  const socLabel = spec.id === 'pi400' ? 'BCM2711' : 'BCM2712';
  addChip(innerBoard, -0.05, 0.05, -0.05, 0.96, 0.16, 0.96, socLabel, spec.id === 'pi400' ? '1.8G' : '2.4G', true);
  addChip(innerBoard, -0.1, 0.05, 0.56, 0.85, 0.12, 0.44, 'LPDDR4', spec.stats.ram, false);
  if (spec.id !== 'pi400') {
    addChip(innerBoard, -1.25, 0.05, 0.25, 0.68, 0.13, 0.68, 'RP1', 'I/O', false);
  }

  // Right side (near Ethernet = -X): Magnetics transformer block + optional M.2 NVMe SSD (Pi 500+)
  addChip(innerBoard, -3.95, 0.05, 0.28, 0.72, 0.22, 0.66, 'MAG', 'GbE', false);
  if (spec.id === 'pi500-plus') {
    addChip(innerBoard, 1.35, 0.05, 0.46, 1.85, 0.12, 0.54, 'NVMe SSD', 'M.2', false);
    addCallout('M.2 NVMe', 'Internal SSD Slot', 1.35, 0.34, pcbZ + 0.46, 'chips');
  }
  addCallout(socLabel, 'Internal SoC', -0.05, 0.38, pcbZ - 0.05, 'chips');

  // ONE unified row of straight, horizontal 3D ports soldered directly onto innerBoard's rear edge
  const pcbRearZ = -pcbD / 2;
  const pcbTopY = 0.05;
  const faceZ = pcbRearZ - 0.12; // unified mouth plane facing straight out -Z

  // 1. Horizontal shrouded 40-pin GPIO header (+X, behind Backspace/Enter)
  const gpioBox = new THREE.Group();
  gpioBox.position.set(2.35, pcbTopY + 0.16, pcbRearZ + 0.16);
  const gpioShell = new THREE.Mesh(new THREE.BoxGeometry(2.88, 0.32, 0.56), MAT.blackPlastic());
  gpioShell.castShadow = true;
  gpioBox.add(gpioShell);
  const gpioCav = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.2, 0.12), new THREE.MeshBasicMaterial({ color: 0x050708 }));
  gpioCav.position.z = -0.25;
  gpioBox.add(gpioCav);
  const gPinGeo = new THREE.BoxGeometry(0.032, 0.032, 0.14);
  const gPinMat = MAT.gold();
  for (let i = 0; i < 20; i++) {
    const px = -1.24 + i * 0.13;
    [-0.055, 0.055].forEach((py) => {
      const pin = new THREE.Mesh(gPinGeo, gPinMat);
      pin.position.set(px, py, -0.24);
      gpioBox.add(pin);
    });
  }
  innerBoard.add(gpioBox);
  addCallout('40-Pin GPIO', 'Horizontal Rear', 2.35, pcbY + 0.38, pcbZ + faceZ, 'chips');

  // 2. microSD card reader slot (metal shield + dark mouth)
  const sdSlot = new THREE.Group();
  sdSlot.position.set(0.52, pcbTopY + 0.06, pcbRearZ + 0.22);
  const sdBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.68), MAT.metal());
  sdBody.castShadow = true;
  sdSlot.add(sdBody);
  const sdMouth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0x050708 }));
  sdMouth.position.set(0, -0.01, -0.33);
  sdSlot.add(sdMouth);
  innerBoard.add(sdSlot);

  // 3. Dual micro-HDMI ports (one solid trapezoidal housing each, facing straight -Z)
  [-0.08, -0.62].forEach((hx) => {
    const mh = new THREE.Group();
    mh.position.set(hx, pcbTopY + 0.09, pcbRearZ + 0.18);
    mh.rotation.y = Math.PI;
    const shell = new THREE.Mesh(
      new THREE.ExtrudeGeometry(hdmiShape(0.38, 0.18), { depth: 0.52, bevelEnabled: false }),
      MAT.metal()
    );
    shell.position.z = -0.22;
    shell.castShadow = true;
    mh.add(shell);
    const cav = new THREE.Mesh(
      new THREE.ExtrudeGeometry(hdmiShape(0.27, 0.11), { depth: 0.06, bevelEnabled: false }),
      new THREE.MeshBasicMaterial({ color: 0x050708 })
    );
    cav.position.z = 0.27;
    mh.add(cav);
    innerBoard.add(mh);
  });

  // 4. USB-C power port (one solid stadium housing, facing straight -Z)
  const usbc = new THREE.Group();
  usbc.position.set(-1.18, pcbTopY + 0.09, pcbRearZ + 0.16);
  usbc.rotation.y = Math.PI;
  const ucShell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.46, 0.18), { depth: 0.48, bevelEnabled: false }),
    MAT.metal()
  );
  ucShell.position.z = -0.2;
  ucShell.castShadow = true;
  usbc.add(ucShell);
  const ucCav = new THREE.Mesh(
    new THREE.ExtrudeGeometry(stadiumShape(0.36, 0.11), { depth: 0.06, bevelEnabled: false }),
    new THREE.MeshBasicMaterial({ color: 0x050708 })
  );
  ucCav.position.z = 0.25;
  usbc.add(ucCav);
  const ucTongue = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), MAT.gold());
  ucTongue.position.set(0, 0, 0.27);
  usbc.add(ucTongue);
  innerBoard.add(usbc);
  addCallout('μSD · 2×4K · USB-C', 'Display & Power', -0.45, pcbY + 0.34, pcbZ + faceZ, 'chips');

  // 5. Three unified USB-A ports (2× blue USB 3.0 + 1× USB 2.0)
  const addSolderedUsbA = (xPos, isUsb3) => {
    const u = new THREE.Group();
    u.position.set(xPos, pcbTopY + 0.14, pcbRearZ + 0.28);
    const cage = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.78), MAT.metal());
    cage.castShadow = true;
    u.add(cage);
    const cav = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.19, 0.08), new THREE.MeshBasicMaterial({ color: 0x050708 }));
    cav.position.z = -0.37;
    u.add(cav);
    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.065, 0.1),
      isUsb3 ? MAT.usb3Blue() : MAT.whiteRibbon()
    );
    tongue.position.set(0, 0.04, -0.365);
    u.add(tongue);
    innerBoard.add(u);
  };
  addSolderedUsbA(-1.86, true);
  addSolderedUsbA(-2.56, true);
  addSolderedUsbA(-3.26, false);

  // 6. One unified Gigabit Ethernet RJ45 jack (with recessed mouth & 8 gold contacts)
  const rj = new THREE.Group();
  rj.position.set(-4.0, pcbTopY + 0.2, pcbRearZ + 0.36);
  const rjCage = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.94), MAT.metal());
  rjCage.castShadow = true;
  rj.add(rjCage);
  const rjCav = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0x050708 }));
  rjCav.position.set(0, -0.02, -0.45);
  rj.add(rjCav);
  const rjTab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0x050708 }));
  rjTab.position.set(0, 0.11, -0.45);
  rj.add(rjTab);
  for (let i = 0; i < 8; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.03), MAT.gold());
    pin.position.set(-0.175 + i * 0.05, -0.08, -0.47);
    rj.add(pin);
  }
  innerBoard.add(rj);
  addCallout('2× USB3 · USB2 · GbE', 'Soldered Rear I/O', -2.95, pcbY + 0.42, pcbZ + faceZ, 'chips');

  // Sculpted 3D Keycaps dynamically sized to fill the ENTIRE keyboard deck symmetrically!
  const topPlateY = h * 0.46 + 0.035;
  const rows = KEY_ROWS.length;
  const cols = KEY_ROWS[0].length;
  const padX = 0.34;
  const padZ = 0.34;
  const gridW = w - padX * 2;
  const gridD = d - padZ * 2;
  const pitchX = gridW / cols;
  const pitchZ = gridD / rows;
  const startX = -gridW / 2 + pitchX / 2;
  const startZ = -gridD / 2 + pitchZ / 2;

  const sideKeyMat = new THREE.MeshStandardMaterial({
    color: spec.keyColor,
    metalness: 0.04,
    roughness: 0.24
  });
  const keyHeight = spec.rgbKeys ? 0.14 : 0.13;
  const keyW = pitchX - (spec.rgbKeys ? 0.095 : 0.065);
  const keyD = pitchZ - (spec.rgbKeys ? 0.105 : 0.075);
  const keyY = spec.rgbKeys ? topPlateY + 0.21 : topPlateY + 0.08;
  const rgbLeds = [];

  for (let rIdx = 0; rIdx < rows; rIdx++) {
    for (let c = 0; c < cols; c++) {
      const kx = startX + c * pitchX;
      const kz = startZ + rIdx * pitchZ;
      const legend = KEY_ROWS[rIdx][c];

      // Spacebar spans columns 3..8 (6 keys wide)
      if (rIdx === 4 && c >= 3 && c <= 8) {
        if (c === 5) {
          const sx = startX + 5.5 * pitchX;
          const spaceW = 6 * pitchX - (spec.rgbKeys ? 0.095 : 0.065);
          const spaceTop = new THREE.MeshStandardMaterial({
            map: makeKeycapTexture('SPACE', {
              bg: '#ffffff',
              fg: '#64748b',
              isRgb: spec.rgbKeys,
              glowColor: '#22e584'
            }),
            metalness: 0.04,
            roughness: 0.24
          });
          const space = new THREE.Mesh(
            new THREE.BoxGeometry(spaceW, keyHeight, keyD),
            [sideKeyMat, sideKeyMat, spaceTop, sideKeyMat, sideKeyMat, sideKeyMat]
          );
          space.position.set(sx, keyY, kz);
          space.castShadow = true;
          layers.gpio.add(space);

          if (spec.rgbKeys) {
            const hue = c / cols;
            const ledColor = new THREE.Color().setHSL(hue, 1.0, 0.55);
            const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
            const halo = new THREE.Mesh(new THREE.BoxGeometry(spaceW + 0.07, 0.09, keyD + 0.07), ledMat);
            halo.position.set(sx, topPlateY + 0.075, kz);
            layers.gpio.add(halo);
            rgbLeds.push({ mat: ledMat, phase: hue });
          }
        }
        continue;
      }

      const hue = (c / cols + rIdx * 0.035) % 1;
      const ledColor = new THREE.Color().setHSL(hue, 1.0, 0.55);
      const isBerryKey = legend === 'π';
      const topMat = new THREE.MeshStandardMaterial({
        map: makeKeycapTexture(legend, {
          bg: isBerryKey && !spec.rgbKeys ? '#c51a4a' : '#ffffff',
          fg: isBerryKey ? '#ffffff' : '#1e293b',
          isRgb: spec.rgbKeys,
          glowColor: `#${ledColor.getHexString()}`
        }),
        metalness: 0.04,
        roughness: 0.24
      });

      const key = new THREE.Mesh(
        new THREE.BoxGeometry(keyW, keyHeight, keyD),
        [sideKeyMat, sideKeyMat, topMat, sideKeyMat, sideKeyMat, sideKeyMat]
      );
      key.position.set(kx, keyY, kz);
      key.castShadow = true;
      layers.gpio.add(key);

      if (spec.rgbKeys) {
        const ledMat = new THREE.MeshBasicMaterial({ color: ledColor });
        const halo = new THREE.Mesh(new THREE.BoxGeometry(keyW + 0.07, 0.09, keyD + 0.07), ledMat);
        halo.position.set(kx, topPlateY + 0.075, kz);
        layers.gpio.add(halo);
        rgbLeds.push({ mat: ledMat, phase: hue });
      }
    }
  }

  addCallout(
    spec.rgbKeys ? 'RGB Mech Keys' : '78-Key Deck',
    spec.rgbKeys ? 'Per-Key Backlight' : 'Compact Layout',
    -2.2,
    keyY + 0.4,
    0.35,
    'gpio'
  );

  // Flowing rainbow light-bed plane + perimeter diffuser + 4 RGB PointLights
  if (spec.rgbKeys) {
    const stripCanvas = document.createElement('canvas');
    stripCanvas.width = 512;
    stripCanvas.height = 64;
    const sctx = stripCanvas.getContext('2d');
    const grad = sctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, '#ff2e63');
    grad.addColorStop(0.17, '#ffaa00');
    grad.addColorStop(0.34, '#22ff66');
    grad.addColorStop(0.52, '#00e5ff');
    grad.addColorStop(0.7, '#6c63ff');
    grad.addColorStop(0.86, '#ff47c2');
    grad.addColorStop(1.0, '#ff2e63');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 512, 64);

    const stripTex = new THREE.CanvasTexture(stripCanvas);
    stripTex.colorSpace = THREE.SRGBColorSpace;
    stripTex.wrapS = THREE.RepeatWrapping;
    stripTex.wrapT = THREE.ClampToEdgeWrapping;

    const glowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(gridW + 0.08, gridD + 0.08),
      new THREE.MeshBasicMaterial({ map: stripTex, transparent: true, opacity: 0.85 })
    );
    glowPlane.rotation.x = -Math.PI / 2;
    glowPlane.position.y = topPlateY + 0.015;
    layers.gpio.add(glowPlane);

    // Rounded perimeter RGB diffuser strip hugging the corners cleanly (no sharp corners!)
    const edgeGlowGeo = new THREE.ExtrudeGeometry(roundedRectShape(w + 0.015, d + 0.015, r), {
      depth: 0.042,
      bevelEnabled: false
    });
    edgeGlowGeo.rotateX(Math.PI / 2);
    const edgeGlow = new THREE.Mesh(
      edgeGlowGeo,
      new THREE.MeshBasicMaterial({ map: stripTex, transparent: true, opacity: 0.9 })
    );
    edgeGlow.position.y = trayTopY + 0.025;
    layers.shields.add(edgeGlow);

    const rgbLights = [];
    [-3.3, -1.1, 1.1, 3.3].forEach((lx, i) => {
      const phase = i / 4;
      const pl = new THREE.PointLight(new THREE.Color().setHSL(phase, 1.0, 0.55), 11, 5.5, 1.4);
      pl.position.set(lx, keyY + 0.8, 0);
      layers.gpio.add(pl);
      rgbLights.push({ light: pl, phase });
    });

    root.userData.rgbLeds = rgbLeds;
    root.userData.rgbLights = rgbLights;
    root.userData.rgbTexture = stripTex;
  }

  // Kensington lock cutout sits cleanly flush on the flat vertical rear wall
  const kLock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), MAT.blackPlastic());
  kLock.position.set(-4.48, -0.14, -d / 2 - 0.01);
  layers.pcb.add(kLock);
}

/* ---------- Arduino Uno R4 WiFi Builder ---------- */
function buildArduinoUnoR4(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.42, -d / 2 + 0.42],
    [w / 2 - 0.42, -d / 2 + 0.42],
    [-w / 2 + 0.42, d / 2 - 0.42],
    [w / 2 - 0.42, d / 2 - 0.42]
  ]);

  // Iconic black female header strips along top (Digital) & bottom (Power/Analog)
  const addFemaleHeader = (x, z, len) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.46, 0.34), MAT.blackPlastic());
    strip.position.set(x, top + 0.23, z);
    strip.castShadow = true;
    layers.gpio.add(strip);
    const holes = Math.floor(len / 0.22);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x050708 });
    for (let i = 0; i < holes; i++) {
      const hx = x - len / 2 + 0.16 + i * 0.22;
      const dot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.09), holeMat);
      dot.position.set(hx, top + 0.46, z);
      layers.gpio.add(dot);
    }
  };
  addFemaleHeader(0.6, -d / 2 + 0.36, 4.3);
  addFemaleHeader(0.75, d / 2 - 0.36, 3.8);
  addCallout('5V Headers', 'Digital & Analog Pins', 0.6, top + 0.68, -d / 2 + 0.36, 'gpio');

  // Iconic glowing 12×8 red LED matrix on Uno R4 WiFi (smiley/heart glow)
  const matCanvas = document.createElement('canvas');
  matCanvas.width = 240;
  matCanvas.height = 160;
  const ctx = matCanvas.getContext('2d');
  ctx.fillStyle = '#140c10';
  ctx.fillRect(0, 0, 240, 160);
  const pattern = [
    '001100001100',
    '011110011110',
    '111111111111',
    '111111111111',
    '011111111110',
    '001111111100',
    '000111111000',
    '000011110000'
  ];
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 12; cc++) {
      const on = pattern[rr][cc] === '1';
      ctx.fillStyle = on ? '#ff2a55' : '#2a161c';
      if (on) {
        ctx.shadowColor = '#ff2a55';
        ctx.shadowBlur = 10;
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fillRect(8 + cc * 19, 8 + rr * 19, 13, 13);
    }
  }
  const matTex = new THREE.CanvasTexture(matCanvas);
  matTex.colorSpace = THREE.SRGBColorSpace;
  const matrix = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.42),
    new THREE.MeshBasicMaterial({ map: matTex })
  );
  matrix.rotation.x = -Math.PI / 2;
  matrix.position.set(1.05, top + 0.04, 0.1);
  layers.chips.add(matrix);
  addCallout('12×8 LED Matrix', 'Programmable Red', 1.05, top + 0.36, 0.1, 'chips');

  // RA4M1 Cortex-M4 MCU + ESP32-S3 Wi-Fi module
  addChip(layers.chips, -0.78, top, 0.52, 0.92, 0.16, 0.92, 'RA4M1', '48 MHz', false);
  const wifi = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.0), MAT.shield());
  wifi.position.set(-1.35, top + 0.11, -1.05);
  layers.shields.add(wifi);
  addCallout('ESP32-S3', 'Wi-Fi / BLE Bridge', -1.35, top + 0.36, -1.05, 'shields');

  // Barrel DC power jack + USB-C + Reset button
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.72, 0.92), MAT.blackPlastic());
  barrel.position.set(-w / 2 + 0.35, top + 0.36, 1.38);
  layers.ports.add(barrel);
  addOvalUsbPort(layers.ports, -w / 2 + 0.28, top, -0.7, 0.74, 0.28, 0.62, -Math.PI / 2);
  addCallout('USB-C + DC', '6–24V Barrel In', -w / 2 + 0.3, top + 0.6, 0.4, 'ports');

  const rst = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16), MAT.whiteRibbon());
  rst.position.set(-w / 2 + 0.65, top + 0.08, -1.95);
  layers.ports.add(rst);
}

/* ---------- ESP32-S3 DevKit Builder ---------- */
function buildEsp32DevKit(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.25, -d / 2 + 0.25],
    [w / 2 - 0.25, -d / 2 + 0.25],
    [-w / 2 + 0.25, d / 2 - 0.25],
    [w / 2 - 0.25, d / 2 - 0.25]
  ]);

  // Dual gold pin rows along both sides
  const pinGeo = new THREE.BoxGeometry(0.055, 0.56, 0.055);
  const goldMat = MAT.gold();
  for (let i = 0; i < 18; i++) {
    const px = -w / 2 + 0.55 + i * 0.285;
    [-d / 2 + 0.18, d / 2 - 0.18].forEach((pz) => {
      const p = new THREE.Mesh(pinGeo, goldMat);
      p.position.set(px, -0.14, pz);
      layers.gpio.add(p);
    });
  }
  addCallout('36+ GPIO', 'ADC · Touch · PWM', -0.2, top + 0.24, -d / 2 + 0.18, 'gpio');

  // Large metallic ESP32-S3-WROOM RF shield + PCB meander antenna end
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.26, 1.55), MAT.shield());
  shield.position.set(1.25, top + 0.13, 0);
  shield.castShadow = true;
  layers.shields.add(shield);
  addCallout('ESP32-S3', '240 MHz Wi-Fi/BLE', 1.25, top + 0.44, 0, 'shields');

  // Gold PCB antenna trace at far right end
  const ant = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 1.4), MAT.gold());
  ant.position.set(2.48, top + 0.02, 0);
  layers.pcb.add(ant);

  // Twin USB-C ports at left edge (UART + Native USB)
  addOvalUsbPort(layers.ports, -w / 2 + 0.22, top, -0.62, 0.64, 0.24, 0.52, -Math.PI / 2);
  addOvalUsbPort(layers.ports, -w / 2 + 0.22, top, 0.62, 0.64, 0.24, 0.52, -Math.PI / 2);
  addCallout('Dual USB-C', 'UART + Native OTG', -w / 2 + 0.24, top + 0.46, 0, 'ports');

  // Tactile RST & BOOT buttons + glowing cyan/amber LED
  [-0.95, -0.3].forEach((bx) => {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.22), MAT.metal());
    btn.position.set(bx, top + 0.06, -0.78);
    layers.ports.add(btn);
  });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  led.position.set(-0.55, top + 0.05, 0.65);
  layers.chips.add(led);
}

/* ---------- NVIDIA Jetson Orin Nano Builder ---------- */
function buildJetsonOrin(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.38, -d / 2 + 0.38],
    [w / 2 - 0.38, -d / 2 + 0.38],
    [-w / 2 + 0.38, d / 2 - 0.38],
    [w / 2 - 0.38, d / 2 - 0.38]
  ]);

  // Massive anodized black heatsink + glowing NVIDIA green fan ring
  const hsBase = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.6, 3.25), MAT.blackPlastic());
  hsBase.position.set(-0.45, top + 0.3, -0.2);
  hsBase.castShadow = true;
  layers.shields.add(hsBase);

  for (let i = 0; i < 12; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.72, 0.1), MAT.darkMetal());
    fin.position.set(-0.45, top + 0.74, -1.6 + i * 0.255);
    layers.shields.add(fin);
  }

  const fanRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.15, 28),
    new THREE.MeshBasicMaterial({ color: 0x76b900, side: THREE.DoubleSide })
  );
  fanRing.rotation.x = -Math.PI / 2;
  fanRing.position.set(-0.45, top + 1.12, -0.2);
  layers.shields.add(fanRing);
  addCallout('Orin Nano SOM', '67 TOPS Ampere GPU', -0.45, top + 1.38, -0.2, 'shields');

  // 40-pin GPIO
  addGpioHeader(layers.gpio, -0.45, top, -d / 2 + 0.42, 40, false);
  addCallout('40-Pin GPIO', 'Jetson Header', -0.45, top + 0.72, -d / 2 + 0.42, 'gpio');

  // Right-edge ports: 2× stacked USB 3.2 + GbE + DisplayPort
  const edgeX = w / 2 - 0.55;
  addUsbStack(layers.ports, edgeX, top, -1.75, true);
  addUsbStack(layers.ports, edgeX, top, -0.1, true);
  addEthernet(layers.ports, edgeX - 0.08, top, 1.65);
  addCallout('4× USB3 · GbE', 'Carrier I/O', edgeX, top + 1.48, -0.1, 'ports');

  // Dual barrel + USB-C + DP edge
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.9), MAT.blackPlastic());
  barrel.position.set(-w / 2 + 1.0, top + 0.31, d / 2 - 0.38);
  layers.ports.add(barrel);
  addOvalUsbPort(layers.ports, -0.8, top, d / 2 - 0.25, 0.7, 0.26, 0.55, 0);
  addHdmiPort(layers.ports, 0.75, top, d / 2 - 0.25, 1.05, 0.36, 0.7);
  addCallout('DC · USB-C · DP', '9–19V Power In', -1.8, top + 0.56, d / 2 - 0.3, 'ports');
}

/* ---------- BeagleBone Black Builder ---------- */
function buildBeagleBone(spec, layers, addCallout) {
  const { w, d, h, r } = spec.size;
  const top = h / 2 + 0.025;
  addPcbBase(layers, w, d, h, r, spec, [
    [-w / 2 + 0.85, -d / 2 + 0.8],
    [w / 2 - 0.85, -d / 2 + 0.8],
    [-w / 2 + 0.85, d / 2 - 0.8],
    [w / 2 - 0.85, d / 2 - 0.8]
  ]);

  // Iconic massive dual 46-pin female header blocks (P8 & P9 = 92 pins!)
  [-d / 2 + 0.42, d / 2 - 0.42].forEach((hz) => {
    const hdr = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.48, 0.52), MAT.blackPlastic());
    hdr.position.set(0.35, top + 0.24, hz);
    hdr.castShadow = true;
    layers.gpio.add(hdr);
  });
  addCallout('P8 / P9 (92-Pin)', 'Dual PRU Real-Time', 0.35, top + 0.72, -d / 2 + 0.42, 'gpio');

  // Sitara AM335x SoC + DDR3 RAM
  addChip(layers.chips, 0.3, top, 0, 1.35, 0.2, 1.35, 'AM335x', '1 GHz + 2 PRU', false);
  addCallout('Sitara AM335x', 'ARM A8 + Dual PRU', 0.3, top + 0.38, 0, 'chips');

  // Ethernet RJ45 (facing outward -X) + Barrel Jack + USB-A + mini-HDMI
  const ethWrap = new THREE.Group();
  ethWrap.position.set(-w / 2 + 0.65, top, -0.85);
  ethWrap.rotation.y = Math.PI;
  addEthernet(ethWrap, 0, 0, 0);
  layers.ports.add(ethWrap);
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.86), MAT.blackPlastic());
  barrel.position.set(-w / 2 + 0.62, top + 0.34, 1.1);
  layers.ports.add(barrel);
  addSingleUsb(layers.ports, w / 2 - 0.55, top, -0.6);
  addHdmiPort(layers.ports, w / 2 - 0.45, top, 0.9, 0.76, 0.26, 0.55);
  addCallout('Eth · 5V Barrel', 'Industrial I/O', -w / 2 + 0.65, top + 1.0, 0.15, 'ports');
}
