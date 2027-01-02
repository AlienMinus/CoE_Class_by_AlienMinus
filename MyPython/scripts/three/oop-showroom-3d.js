import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== PROCEDURAL PBR TEXTURES & STUDIO ENV ==================== */
function makeTex(w, h, draw, { rx = 1, ry = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = 4;
  return t;
}

function makeStudioEnv(renderer) {
  try {
    // High-contrast 1024x512 automotive showroom light-box rig (sharp bodyline reflections!)
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#dbeafe');
    g.addColorStop(0.14, '#0f172a');
    g.addColorStop(0.36, '#1e293b');
    g.addColorStop(0.49, '#334155'); // bright studio horizon band
    g.addColorStop(0.51, '#090e1a'); // crisp dark ground cut (classic showroom contrast!)
    g.addColorStop(1.00, '#04070e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);

    // Overhead main LED softbox banks (sweeping liquid reflections on hood/roof/fenders)
    const softbox = (x, y, w, h, color, blur = 18) => {
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur;
      ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore();
    };
    softbox(60, 26, 400, 42, '#ffffff', 24);
    softbox(560, 26, 400, 42, '#ffffff', 24);
    softbox(240, 104, 540, 22, '#f0f9ff', 16);
    // Razor-thin horizon specular light ribbons (cool left, warm right)
    softbox(20, 224, 420, 16, '#bae6fd', 12);
    softbox(580, 224, 420, 16, '#fed7aa', 12);
    softbox(0, 246, 1024, 4, '#ffffff', 6);
    // Subtle dark vertical negative-fill ribs for metallic curvature pop
    ctx.fillStyle = 'rgba(2,6,23,0.45)';
    ctx.fillRect(490, 0, 44, 240);
    ctx.fillRect(10, 130, 30, 90);
    ctx.fillRect(984, 130, 30, 90);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeTurntableTex() {
  return makeTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, '#1e293b'); g.addColorStop(0.55, '#0f172a'); g.addColorStop(0.92, '#070b13'); g.addColorStop(1.0, '#04060b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Subtle concentric brushed concrete rings
    ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1.5;
    for (let r = 40; r < 500; r += 16) { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); }
    // Showroom precision rings & radial ticks
    ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 2.5;
    [160, 290, 420, 486].forEach((r) => { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(56,189,248,0.34)' : 'rgba(56,189,248,0.12)';
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 160, h / 2 + Math.sin(a) * 160);
      ctx.lineTo(w / 2 + Math.cos(a) * 486, h / 2 + Math.sin(a) * 486);
      ctx.stroke();
    }
  });
}

function makeTurntableRoughTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, '#2a2a2a'); g.addColorStop(0.65, '#3f3f3f'); g.addColorStop(1.0, '#6a6a6a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const a = (i * 1.7) % (Math.PI * 2);
      const r = (i * 37) % 245;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 3, 3);
    }
  }, { srgb: false });
}

function makeContactShadowTex() {
  return makeTex(256, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.48);
    g.addColorStop(0.0, 'rgba(0,0,0,0.88)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.52)');
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function makePlateTex(text) {
  return makeTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, 28, h);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5; ctx.strokeRect(2.5, 2.5, w - 5, h - 5);
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 30px "JetBrains Mono", monospace';
    ctx.fillText(text, w / 2 + 12, h / 2 + 1);
  });
}

function makePbrKit() {
  const flakeBump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = 96 + ((i * 37) % 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect((i * 73) % w, (i * 41) % h, 1.5, 1.5);
    }
  }, { rx: 8, ry: 5, srgb: false });

  const flakeRough = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2c2c2c'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = 26 + ((i * 29) % 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect((i * 59) % w, (i * 43) % h, 2, 2);
    }
  }, { rx: 8, ry: 5, srgb: false });

  const carbonDraw = (ctx, w, h, hi, lo) => {
    ctx.fillStyle = lo; ctx.fillRect(0, 0, w, h);
    const cell = 8;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell) + (y / cell)) % 4;
        if (phase < 2) {
          ctx.fillStyle = hi; ctx.fillRect(x, y, cell - 1, cell - 1);
          ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, cell - 1, 2);
        }
      }
    }
  };
  const carbonMap = makeTex(128, 128, (ctx, w, h) => carbonDraw(ctx, w, h, '#283140', '#0a0f18'), { rx: 5, ry: 3 });
  const carbonBump = makeTex(128, 128, (ctx, w, h) => carbonDraw(ctx, w, h, '#cfcfcf', '#383838'), { rx: 5, ry: 3, srgb: false });

  const tireBump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#909090'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#141414';
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 5, h);
    for (let y = 0; y < h; y += 22) {
      ctx.fillRect(0, y, w, 3);
      ctx.fillRect(8, y + 10, 6, 3);
    }
  }, { rx: 4, ry: 4, srgb: false });

  const rotorMap = makeTex(256, 256, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    ctx.fillStyle = '#8b99ab'; ctx.fillRect(0, 0, w, h);
    for (let r = 42; r < 126; r += 3) {
      ctx.strokeStyle = r % 6 === 0 ? '#a8b6c7' : '#64748b'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    // Cross-drilled cooling vents & radial slots
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
      ctx.lineTo(cx + Math.cos(a + 0.16) * 116, cy + Math.sin(a + 0.16) * 116);
      ctx.stroke();
      [70, 90, 108].forEach((r, j) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(cx + Math.cos(a + 0.25 + j * 0.08) * r, cy + Math.sin(a + 0.25 + j * 0.08) * r, 3.2, 0, Math.PI * 2); ctx.fill();
      });
    }
  });

  const aluMap = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#9aa6b6'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = 135 + ((y * 19) % 45);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`; ctx.fillRect(0, y, w, 1.5);
    }
  }, { rx: 2, ry: 2 });

  const radMap = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, y, w, 1.5); }
    for (let x = 0; x < w; x += 10) { ctx.fillStyle = '#1e293b'; ctx.fillRect(x, 0, 2, h); }
  }, { rx: 3, ry: 2 });

  const wrinkleBump = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = 80 + ((i * 47) % 110);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect((i * 31) % w, (i * 53) % h, 2, 2);
    }
  }, { rx: 3, ry: 3, srgb: false });

  const leatherBump = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#909090'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#555555';
    for (let y = 6; y < h; y += 12) {
      for (let x = 6; x < w; x += 12) {
        ctx.beginPath(); ctx.arc(x + ((y / 12) % 2) * 6, y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, { rx: 3, ry: 3, srgb: false });

  const carpetMap = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#161e2c'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      const v = 18 + ((i * 17) % 22);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`; ctx.fillRect((i * 61) % w, (i * 37) % h, 2, 2);
    }
  }, { rx: 4, ry: 4 });

  const grilleTex = makeTex(128, 64, (ctx, w, h) => {
    ctx.fillStyle = '#070a10'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
    for (let y = 0; y <= h; y += 10) {
      for (let x = 0; x <= w; x += 12) ctx.strokeRect(x + ((y / 10) % 2) * 6, y, 9, 7);
    }
  }, { rx: 2, ry: 1 });

  const contactShadow = makeContactShadowTex();
  const wheelShadow = makeContactShadowTex();
  const all = [flakeBump, flakeRough, carbonMap, carbonBump, tireBump, rotorMap, aluMap, radMap, wrinkleBump, leatherBump, carpetMap, grilleTex, contactShadow, wheelShadow];
  return {
    flakeBump, flakeRough, carbonMap, carbonBump, tireBump, rotorMap, aluMap, radMap,
    wrinkleBump, leatherBump, carpetMap, grilleTex, contactShadow, wheelShadow,
    dispose() { all.forEach((t) => t.dispose()); },
  };
}

/* ==================== HOLLOW-CHASSIS HYPER-REALISTIC CAR BUILDER ==================== */
function makeRoundedBoxGeo(w, h, d, r = 0.02, segs = 3) {
  const b = Math.max(0.002, Math.min(r, w * 0.24, h * 0.24, d * 0.24));
  const cw = w - b * 2;
  const ch = h - b * 2;
  const cd = Math.max(0.001, d - b * 2);
  const cr = Math.min(b * 0.6, cw * 0.24, ch * 0.24);
  const hx = cw / 2, hy = ch / 2;
  const s = new THREE.Shape();
  s.moveTo(-hx + cr, -hy);
  s.lineTo(hx - cr, -hy);
  s.quadraticCurveTo(hx, -hy, hx, -hy + cr);
  s.lineTo(hx, hy - cr);
  s.quadraticCurveTo(hx, hy, hx - cr, hy);
  s.lineTo(-hx + cr, hy);
  s.quadraticCurveTo(-hx, hy, -hx, hy - cr);
  s.lineTo(-hx, -hy + cr);
  s.quadraticCurveTo(-hx, -hy, -hx + cr, -hy);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: cd, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: segs, curveSegments: 8,
  });
  g.translate(0, 0, -cd / 2);
  return g;
}

function makeWallSegmentShape(xStart, xEnd, wx, wr, yRear, yFront, isFront) {
  const s = new THREE.Shape();
  if (isFront) {
    // Smoothly sculpted front fender wall w/ swept shoulder & curved arch cutout
    s.moveTo(xStart, 0.24);
    s.lineTo(wx - wr, 0.22);
    s.absarc(wx, 0.30, wr, Math.PI + 0.14, -0.14, true);
    s.lineTo(xEnd - 0.06, 0.22);
    s.quadraticCurveTo(xEnd + 0.09, 0.42, xEnd - 0.03, yFront);
    s.quadraticCurveTo(xStart + 0.56, yFront + 0.14, xStart, yRear);
    s.closePath();
  } else {
    // Smoothly sculpted rear quarter wall w/ sweeping haunch curve & arch cutout
    s.moveTo(xStart + 0.06, 0.26);
    s.lineTo(wx - wr, 0.22);
    s.absarc(wx, 0.30, wr, Math.PI + 0.14, -0.14, true);
    s.lineTo(xEnd, 0.22);
    s.lineTo(xEnd, yFront);
    s.quadraticCurveTo(xStart + 0.88, yFront + 0.04, xStart + 0.44, yRear + 0.02);
    s.quadraticCurveTo(xStart - 0.05, yRear * 0.62, xStart + 0.06, 0.26);
    s.closePath();
  }
  return s;
}

function addStrut(parent, p1, p2, w, h, mat, userData) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  const r = Math.min(w, h) * 0.22;
  const mesh = new THREE.Mesh(makeRoundedBoxGeo(w, len, h, r, 3), mat);
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  if (userData) Object.assign(mesh.userData, userData);
  parent.add(mesh);
  return mesh;
}

function addQuadGlass(parent, bl, br, tr, tl, mat, userData) {
  // Planar quad mesh from 4 corners: bottom-left, bottom-right, top-right, top-left
  const pos = new Float32Array([
    ...bl, ...br, ...tr,
    ...bl, ...tr, ...tl,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  if (userData) Object.assign(mesh.userData, userData);
  parent.add(mesh);
  return mesh;
}

function buildDeepDishWheel(tireMat, alloyMat, rotorMat, caliperMat, darkMat) {
  const wg = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.24, 32), tireMat);
  tire.rotation.x = Math.PI / 2; tire.castShadow = true; wg.add(tire);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.248, 24), darkMat);
  barrel.rotation.x = Math.PI / 2; wg.add(barrel);
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 24), rotorMat);
  rotor.rotation.x = Math.PI / 2; rotor.position.z = 0.04; wg.add(rotor);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.15, 0.09), caliperMat);
  cal.position.set(0.11, 0.06, 0.07); wg.add(cal);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.024, 10, 28), alloyMat);
  lip.position.z = 0.115; wg.add(lip);
  const lipIn = lip.clone(); lipIn.position.z = -0.115; wg.add(lipIn);
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.036, 0.032), alloyMat);
    sp.rotation.z = (i / 5) * Math.PI;
    sp.position.z = 0.105; wg.add(sp);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), alloyMat);
  hub.rotation.x = Math.PI / 2; hub.position.z = 0.11; wg.add(hub);
  // 5 machined chrome lug nuts around center cap
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.025, 6), alloyMat);
    nut.rotation.x = Math.PI / 2; nut.position.set(Math.cos(a) * 0.082, Math.sin(a) * 0.082, 0.112);
    wg.add(nut);
  }
  return wg;
}

function buildEngineBay({ width, wallThick, isEv, blueprint, engMat, chromeMat, trimMat, pbr }) {
  const bay = new THREE.Group();
  const innerW = width - wallThick * 2;
  const matMetal = blueprint ? engMat : new THREE.MeshStandardMaterial({ map: pbr.aluMap, color: 0xdbe4f0, roughness: 0.24, metalness: 0.90, envMapIntensity: 1.7 });
  const matDarkMetal = blueprint ? engMat : new THREE.MeshStandardMaterial({ map: pbr.aluMap, color: 0x3b495e, roughness: 0.42, metalness: 0.72, envMapIntensity: 1.2 });
  const matValveRed = blueprint ? engMat : new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, bumpMap: pbr.wrinkleBump, bumpScale: 0.012, roughness: 0.42, metalness: 0.30, clearcoat: 0.45 });
  const matRad = blueprint ? engMat : new THREE.MeshStandardMaterial({ map: pbr.radMap, roughness: 0.32, metalness: 0.85, bumpMap: pbr.radMap, bumpScale: 0.015 });
  const matHose = blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0x0f141d, roughness: 0.78 });
  const matCyan = blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.6 });
  const matHvOrange = blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35, roughness: 0.35 });

  // Matte engine-bay floor pan + strut towers
  if (!blueprint) {
    const pan = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, innerW + 0.02), new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.82, metalness: 0.25 }));
    pan.position.set(1.16, 0.32, 0); bay.add(pan);
    // Inner dark wheel-well arch liners
    [-innerW * 0.42, innerW * 0.42].forEach((wz) => {
      const liner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.14), new THREE.MeshStandardMaterial({ color: 0x1e2532, roughness: 0.85 }));
      liner.position.set(1.06, 0.42, wz); bay.add(liner);
    });
  }

  // Left & right strut towers + brushed silver strut brace bar
  [-innerW * 0.38, innerW * 0.38].forEach((sz) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.24, 16), matDarkMetal);
    tower.position.set(1.04, 0.46, sz); bay.add(tower);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), blueprint ? engMat : chromeMat);
    cap.position.set(1.04, 0.59, sz); bay.add(cap);
  });
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.028, innerW * 0.78), blueprint ? engMat : chromeMat);
  brace.position.set(1.04, 0.60, 0); bay.add(brace);

  // Radiator core at front + fan shroud
  const rad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, innerW * 0.72), matRad);
  rad.position.set(1.51, 0.47, 0); bay.add(rad);
  if (!blueprint) {
    const radTop = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, innerW * 0.74), trimMat);
    radTop.position.set(1.51, 0.605, 0); bay.add(radTop);
  }

  // 12V Battery on left side (-Z) with red + & black - terminals
  const bat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.17), blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 }));
  bat.position.set(0.86, 0.44, -innerW * 0.33); bay.add(bat);
  if (!blueprint) {
    const termP = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.035, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    termP.position.set(0.80, 0.545, -innerW * 0.29); bay.add(termP);
    const termN = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.035, 10), new THREE.MeshBasicMaterial({ color: 0x64748b }));
    termN.position.set(0.92, 0.545, -innerW * 0.29); bay.add(termN);
    const sticker = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.008, 0.07), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    sticker.position.set(0.86, 0.533, -innerW * 0.34); bay.add(sticker);
  }

  if (isEv) {
    // EV dual-motor inverter housing + cooling fins + HV orange cables
    const inv = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.44), matMetal);
    inv.position.set(1.16, 0.44, 0); bay.add(inv);
    [-0.14, -0.05, 0.05, 0.14].forEach((fz) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.032), matCyan);
      fin.position.set(1.16, 0.545, fz); bay.add(fin);
    });
    // High-voltage armored orange cables
    [-0.18, 0.18].forEach((cz) => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 10), matHvOrange);
      cable.rotation.z = Math.PI / 2; cable.position.set(0.90, 0.48, cz); bay.add(cable);
    });
    // Washer reservoir
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.15, 12), blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 }));
    tank.position.set(1.32, 0.43, innerW * 0.33); bay.add(tank);
  } else {
    // Cast-aluminum Inline-4 DOHC Engine Block
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.38), matDarkMetal);
    block.position.set(1.16, 0.46, 0); bay.add(block);
    // Bright crimson DOHC Valve Cover
    const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.085, 0.28), matValveRed);
    valveCover.position.set(1.16, 0.60, 0); bay.add(valveCover);
    // 4 Chrome Spark-Plug Coils / Cylinders along valve cover
    [-0.14, -0.047, 0.047, 0.14].forEach((cx) => {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 12), blueprint ? engMat : chromeMat);
      coil.position.set(1.16 + cx, 0.655, 0); bay.add(coil);
    });
    // Oil filler cap
    const oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 12), blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
    oilCap.position.set(0.99, 0.655, 0.085); bay.add(oilCap);
    // 4 Silver Intake Manifold Runners on +Z side
    [-0.13, -0.04, 0.04, 0.13].forEach((rx) => {
      const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.18, 10), matMetal);
      runner.rotation.x = Math.PI / 2; runner.position.set(1.16 + rx, 0.56, 0.21); bay.add(runner);
    });
    const plenum = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.40, 12), matMetal);
    plenum.rotation.z = Math.PI / 2; plenum.position.set(1.16, 0.56, 0.30); bay.add(plenum);
    // Front serpentine belt pulley & alternator
    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.035, 16), matMetal);
    pulley.rotation.z = Math.PI / 2; pulley.position.set(1.40, 0.48, 0); bay.add(pulley);
    const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), matMetal);
    alt.rotation.z = Math.PI / 2; alt.position.set(1.38, 0.53, -0.14); bay.add(alt);
    // Upper rubber coolant hose to radiator
    const hose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 10), matHose);
    hose.rotation.z = Math.PI / 2; hose.position.set(1.41, 0.59, 0.16); bay.add(hose);
    // Air filter intake box (+Z front corner)
    const airBox = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.15, 0.16), matHose);
    airBox.position.set(1.34, 0.44, innerW * 0.34); bay.add(airBox);
    // Washer fluid tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.14, 12), blueprint ? engMat : new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.78 }));
    tank.position.set(0.86, 0.43, innerW * 0.34); bay.add(tank);
  }
  return bay;
}

function buildHyperCar({ kind = 'sedan', color = 0xef4444, plate = 'PY01', blueprint = false, isEv = false, idx = 0, pbr }) {
  const g = new THREE.Group();
  g.userData.carIdx = idx;
  const width = kind === 'suv' ? 1.54 : 1.44;
  const halfW = width / 2;
  const wallThick = 0.14;
  const bevelT = 0.030;
  const extrudeDepth = wallThick - bevelT * 2;
  const wx = 1.06;
  const wr = 0.355;

  const beltY = kind === 'suv' ? 0.90 : (kind === 'coupe' ? 0.72 : 0.78);
  const noseY = kind === 'suv' ? 0.74 : (kind === 'coupe' ? 0.50 : 0.56);
  const tailY = kind === 'suv' ? 0.94 : (kind === 'coupe' ? 0.76 : 0.80);
  const roofY = kind === 'suv' ? 1.40 : (kind === 'coupe' ? 1.15 : (kind === 'ev' ? 1.26 : 1.24));
  const roofFrontX = kind === 'suv' ? 0.34 : (kind === 'coupe' ? 0.08 : (kind === 'ev' ? 0.28 : 0.24));
  const roofRearX = kind === 'suv' ? -1.36 : (kind === 'coupe' ? -0.76 : (kind === 'ev' ? -0.96 : -0.82));
  const cabHalfW = halfW * (kind === 'suv' ? 0.84 : (kind === 'coupe' ? 0.78 : 0.80));
  const doorFrontX = 0.62;
  const doorRearX = -0.34;
  const doorLen = 0.90; // crisp seam clearance inside beveled fenders!
  const doorH = beltY - 0.30;

  // Hyper-Realistic Multi-Stage PBR Materials
  const bodyMat = blueprint
    ? new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.78 })
    : new THREE.MeshPhysicalMaterial({
        color, roughness: 0.24, roughnessMap: pbr.flakeRough, metalness: 0.78,
        bumpMap: pbr.flakeBump, bumpScale: 0.0022,
        clearcoat: 1.0, clearcoatRoughness: 0.025,
        iridescence: 0.16, iridescenceIOR: 1.32, envMapIntensity: 2.25,
      });
  const glassMat = blueprint
    ? new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd, roughness: 0.03, metalness: 0.14,
        clearcoat: 1.0, clearcoatRoughness: 0.015, transparent: true, opacity: 0.26,
        reflectivity: 1.0, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.4,
      });
  const carbonMat = new THREE.MeshPhysicalMaterial({
    map: pbr.carbonMap, bumpMap: pbr.carbonBump, bumpScale: 0.009,
    roughness: 0.22, metalness: 0.42, clearcoat: 0.92, clearcoatRoughness: 0.05, envMapIntensity: 1.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0e131d, roughness: 0.38, metalness: 0.55 });
  const pillarMat = blueprint ? bodyMat : new THREE.MeshPhysicalMaterial({ color: 0x0c1118, roughness: 0.09, metalness: 0.35, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.06, metalness: 0.98, envMapIntensity: 2.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16191f, bumpMap: pbr.tireBump, bumpScale: 0.034, roughness: 0.86, metalness: 0.05 });
  const rotorMat = new THREE.MeshStandardMaterial({ map: pbr.rotorMap, bumpMap: pbr.rotorMap, bumpScale: 0.012, roughness: 0.26, metalness: 0.92, envMapIntensity: 1.5 });
  const caliperMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.20, metalness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.06 });
  const seatLeatherMat = blueprint
    ? new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true, transparent: true, opacity: 0.82 })
    : new THREE.MeshPhysicalMaterial({ color: 0x475569, bumpMap: pbr.leatherBump, bumpScale: 0.008, roughness: 0.62, metalness: 0.04, sheen: 0.28, sheenRoughness: 0.65 });
  const dashMat = blueprint ? seatLeatherMat : new THREE.MeshStandardMaterial({ color: 0x1d2635, bumpMap: pbr.leatherBump, bumpScale: 0.004, roughness: 0.64 });
  const engMat = blueprint
    ? new THREE.MeshBasicMaterial({ color: 0xf97316, wireframe: true, transparent: true, opacity: 0.88 })
    : new THREE.MeshStandardMaterial({ map: pbr.aluMap, color: 0xcbd5e1, roughness: 0.24, metalness: 0.90 });
  const steerMat = blueprint
    ? new THREE.MeshBasicMaterial({ color: 0x4ade80, wireframe: true, transparent: true, opacity: 0.92 })
    : new THREE.MeshStandardMaterial({ color: 0x111827, bumpMap: pbr.leatherBump, bumpScale: 0.005, roughness: 0.42, metalness: 0.25 });
  const doorCardMat = blueprint ? bodyMat : new THREE.MeshPhysicalMaterial({ color: 0x334155, bumpMap: pbr.leatherBump, bumpScale: 0.006, roughness: 0.64, sheen: 0.2 });

  // ===== 1. HOLLOW LOWER CHASSIS (Open Engine Bay + Open Cabin Doorways!) =====
  const frontWallShape = makeWallSegmentShape(doorFrontX, 1.70, wx, wr, beltY, noseY, true);
  const rearWallShape = makeWallSegmentShape(-1.70, doorRearX, -wx, wr, tailY, beltY, false);
  const wallOpts = { depth: extrudeDepth, bevelEnabled: true, bevelThickness: bevelT, bevelSize: 0.020, bevelSegments: 5, curveSegments: 24 };

  [-1, 1].forEach((side) => {
    const zOff = side === 1 ? (halfW - wallThick + bevelT) : (-halfW + bevelT);
    const fGeo = new THREE.ExtrudeGeometry(frontWallShape, wallOpts); fGeo.translate(0, 0, zOff);
    const fWall = new THREE.Mesh(fGeo, bodyMat); fWall.castShadow = !blueprint; fWall.receiveShadow = !blueprint; fWall.userData.carIdx = idx; g.add(fWall);
    const rGeo = new THREE.ExtrudeGeometry(rearWallShape, wallOpts); rGeo.translate(0, 0, zOff);
    const rWall = new THREE.Mesh(rGeo, bodyMat); rWall.castShadow = !blueprint; rWall.receiveShadow = !blueprint; rWall.userData.carIdx = idx; g.add(rWall);
  });

  // Sculpted rear trunk deck & bulkhead matching the curved rear quarter profile (zero boxy protrusion!)
  const trunkW = width - wallThick * 2 + 0.04;
  const trunkShape = new THREE.Shape();
  trunkShape.moveTo(-1.04, 0.28);
  trunkShape.lineTo(-1.04, tailY + 0.02);
  trunkShape.lineTo(-1.30, tailY + 0.025);
  trunkShape.quadraticCurveTo(-1.72, tailY * 0.62, -1.66, 0.28);
  trunkShape.closePath();
  const trunkGeo = new THREE.ExtrudeGeometry(trunkShape, { depth: trunkW - 0.036, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelSegments: 4, curveSegments: 22 });
  trunkGeo.translate(0, 0, -(trunkW - 0.036) / 2);
  const trunk = new THREE.Mesh(trunkGeo, bodyMat);
  trunk.castShadow = !blueprint; trunk.userData.carIdx = idx; g.add(trunk);

  // Cabin floor pan + door sill threshold (open air above y=0.30 across doorway!)
  const floorMat = blueprint ? bodyMat : new THREE.MeshStandardMaterial({ map: pbr.carpetMap, roughness: 0.92, metalness: 0.04 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.09, width - 0.04), floorMat);
  floor.position.set(-0.18, 0.255, 0); floor.receiveShadow = !blueprint; floor.userData.carIdx = idx; g.add(floor);

  // Smoothly beveled painted door sill rails on left & right edge
  if (!blueprint) {
    [-halfW + 0.035, halfW - 0.035].forEach((sz) => {
      const sill = new THREE.Mesh(makeRoundedBoxGeo(doorLen + 0.06, 0.075, 0.082, 0.016, 3), bodyMat);
      sill.position.set((doorFrontX + doorRearX) / 2, 0.265, sz); g.add(sill);
    });
  }

  // Firewall separating cabin dashboard from open engine bay
  const firewall = new THREE.Mesh(new THREE.BoxGeometry(0.10, beltY - 0.28, trunkW), blueprint ? bodyMat : trimMat);
  firewall.position.set(doorFrontX + 0.04, 0.28 + (beltY - 0.28) / 2, 0); g.add(firewall);

  // Smoothly rounded front nose fascia / bumper core (x = 1.56 .. 1.70)
  const noseCore = new THREE.Mesh(makeRoundedBoxGeo(0.18, noseY - 0.22, width - 0.04, 0.042, 4), bodyMat);
  noseCore.position.set(1.615, 0.22 + (noseY - 0.22) / 2, 0); noseCore.castShadow = !blueprint; noseCore.userData.carIdx = idx; g.add(noseCore);

  // ===== 2. HOLLOW GREENHOUSE (Smooth Beveled Pillars + Crowned Roof!) =====
  const roofLen = roofFrontX - roofRearX;
  const roofMidX = (roofFrontX + roofRearX) / 2;
  const roof = new THREE.Mesh(makeRoundedBoxGeo(roofLen + 0.08, 0.072, cabHalfW * 2 + 0.06, 0.022, 4), bodyMat);
  roof.position.set(roofMidX, roofY, 0); roof.userData.carIdx = idx; g.add(roof);
  if (!blueprint) {
    const sunRoof = new THREE.Mesh(makeRoundedBoxGeo(roofLen * 0.56, 0.078, cabHalfW * 1.48, 0.012, 3), new THREE.MeshPhysicalMaterial({ color: 0x0b1220, roughness: 0.05, metalness: 0.2, clearcoat: 1.0, transparent: true, opacity: 0.62 }));
    sunRoof.position.set(roofMidX + 0.04, roofY + 0.002, 0); g.add(sunRoof);
  }

  // A, B, C Pillars (left & right)
  [-1, 1].forEach((side) => {
    const zBot = side * (halfW - 0.045);
    const zTop = side * cabHalfW;
    addStrut(g, [doorFrontX, beltY, zBot], [roofFrontX, roofY, zTop], 0.065, 0.06, bodyMat, { carIdx: idx });
    addStrut(g, [doorRearX, beltY, zBot], [doorRearX, roofY, zTop], 0.06, 0.055, pillarMat, { carIdx: idx });
    addStrut(g, [-1.32, tailY, zBot], [roofRearX, roofY, zTop], 0.11, 0.065, bodyMat, { carIdx: idx });
    // Fixed rear quarter side glass (between B-pillar and C-pillar only — doorway stays EMPTY!)
    addQuadGlass(
      g,
      [-1.30, tailY, zBot * 0.99],
      [doorRearX, beltY, zBot * 0.99],
      [doorRearX, roofY, zTop * 0.99],
      [roofRearX, roofY, zTop * 0.99],
      glassMat, { carIdx: idx },
    );
  });

  // Slanted Front Windshield & Rear Backlight Glass
  addQuadGlass(
    g,
    [doorFrontX + 0.02, beltY, -(halfW - 0.06)],
    [doorFrontX + 0.02, beltY, +(halfW - 0.06)],
    [roofFrontX, roofY, +cabHalfW],
    [roofFrontX, roofY, -cabHalfW],
    glassMat, { carIdx: idx },
  );
  addQuadGlass(
    g,
    [-1.32, tailY, +(halfW - 0.06)],
    [-1.32, tailY, -(halfW - 0.06)],
    [roofRearX, roofY, -cabHalfW],
    [roofRearX, roofY, +cabHalfW],
    glassMat, { carIdx: idx },
  );

  // ===== 3. CABIN INTERIOR (Plush Rounded Chairs, Center Console, Dashboard, Steering Wheel, Pedals) =====
  [-0.29, 0.29].forEach((sz) => {
    const base = new THREE.Mesh(makeRoundedBoxGeo(0.42, 0.11, 0.34, 0.025, 3), seatLeatherMat);
    base.position.set(0.06, 0.39, sz); g.add(base);
    const back = new THREE.Mesh(makeRoundedBoxGeo(0.11, 0.42, 0.34, 0.024, 3), seatLeatherMat);
    back.position.set(-0.11, 0.62, sz); back.rotation.z = 0.20; g.add(back);
    if (!blueprint) {
      [-0.145, 0.145].forEach((bz) => {
        const bol = new THREE.Mesh(makeRoundedBoxGeo(0.36, 0.06, 0.06, 0.015, 2), dashMat);
        bol.position.set(0.06, 0.45, sz + bz); g.add(bol);
      });
      [-0.045, 0.045].forEach((st) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), chromeMat);
        stalk.position.set(-0.16, 0.85, sz + st); g.add(stalk);
      });
    }
    const headR = new THREE.Mesh(makeRoundedBoxGeo(0.09, 0.15, 0.19, 0.022, 3), seatLeatherMat);
    headR.position.set(-0.17, 0.94, sz); g.add(headR);
  });

  // Rounded center console & silver gear shifter
  const consoleBox = new THREE.Mesh(makeRoundedBoxGeo(0.86, 0.22, 0.19, 0.028, 3), dashMat);
  consoleBox.position.set(0.08, 0.40, 0); g.add(consoleBox);
  if (!blueprint) {
    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 8), chromeMat);
    shifter.position.set(0.28, 0.56, 0); shifter.rotation.z = -0.15; g.add(shifter);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), chromeMat);
    knob.position.set(0.29, 0.63, 0); g.add(knob);
  }

  // Rounded rear bench seat + 2 headrests
  const rearBase = new THREE.Mesh(makeRoundedBoxGeo(0.40, 0.12, width * 0.72, 0.028, 3), seatLeatherMat);
  rearBase.position.set(-0.76, 0.40, 0); g.add(rearBase);
  const rearBack = new THREE.Mesh(makeRoundedBoxGeo(0.11, 0.42, width * 0.72, 0.026, 3), seatLeatherMat);
  rearBack.position.set(-0.96, 0.62, 0); rearBack.rotation.z = 0.16; g.add(rearBack);
  [-0.28, 0.28].forEach((sz) => {
    const rh = new THREE.Mesh(makeRoundedBoxGeo(0.085, 0.13, 0.18, 0.020, 3), seatLeatherMat);
    rh.position.set(-1.01, 0.89, sz); g.add(rh);
  });

  // Rounded dashboard + digital screens + pedals + 3-spoke sport steering wheel
  const dash = new THREE.Mesh(makeRoundedBoxGeo(0.28, 0.22, trunkW, 0.032, 3), dashMat);
  dash.position.set(0.52, beltY - 0.12, 0); g.add(dash);
  if (!blueprint) {
    const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    cluster.position.set(0.375, beltY - 0.08, 0.29); cluster.rotation.y = -Math.PI / 2; g.add(cluster);
    const mmi = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.10), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
    mmi.position.set(0.375, beltY - 0.10, 0); mmi.rotation.y = -Math.PI / 2; g.add(mmi);
    [0.24, 0.34].forEach((pz) => {
      const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.05), chromeMat);
      pedal.position.set(0.56, 0.37, pz); pedal.rotation.z = 0.4; g.add(pedal);
    });
  }
  const steerGrp = new THREE.Group();
  steerGrp.position.set(0.30, beltY - 0.03, 0.29); steerGrp.rotation.y = Math.PI / 2; steerGrp.rotation.x = -0.35;
  steerGrp.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.020, 10, 22), steerMat));
  steerGrp.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.024, 0.022), blueprint ? steerMat : chromeMat));
  const steerSpkV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.022), blueprint ? steerMat : chromeMat);
  steerSpkV.position.set(0, -0.055, 0); steerGrp.add(steerSpkV);
  const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.038, 12), steerMat);
  steerHub.rotation.x = Math.PI / 2; steerGrp.add(steerHub);
  g.add(steerGrp);
  const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 8), steerMat);
  colShaft.rotation.z = Math.PI / 2.6; colShaft.position.set(0.41, beltY - 0.06, 0.29); g.add(colShaft);

  // ===== 4. HYPER-DETAILED OPEN ENGINE BAY (scaled cleanly to sit flush under each car's hood!) =====
  const bayWrap = new THREE.Group();
  const bayScaleY = kind === 'coupe' ? 0.74 : (kind === 'suv' ? 1.12 : 0.88);
  bayWrap.add(buildEngineBay({ width, wallThick, isEv, blueprint, engMat, chromeMat, trimMat, pbr }));
  bayWrap.scale.y = bayScaleY;
  bayWrap.position.y = 0.32 * (1 - bayScaleY);
  g.add(bayWrap);

  // ===== 5. HINGED HOOD (pivots cleanly from cowl to reveal entire engine bay!) =====
  const hoodStartX = doorFrontX + 0.06;
  const hoodEndX = 1.60;
  const hDx = hoodEndX - hoodStartX;
  const hDy = beltY - noseY;
  const hoodLen = Math.hypot(hDx, hDy) + 0.03;
  const hoodAngle = -Math.atan2(hDy, hDx);
  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(hoodStartX, beltY + 0.015, 0);
  const hoodTilt = new THREE.Group();
  hoodTilt.rotation.z = hoodAngle;
  const hoodPanel = new THREE.Mesh(makeRoundedBoxGeo(hoodLen, 0.048, trunkW - 0.01, 0.018, 4), bodyMat);
  hoodPanel.position.set(hoodLen / 2, 0, 0);
  hoodPanel.castShadow = !blueprint; hoodPanel.userData.isHood = true; hoodPanel.userData.carIdx = idx;
  hoodTilt.add(hoodPanel);
  // Subtle sculpted hood power-bulge ridge catching studio softbox highlights
  const bulge = new THREE.Mesh(makeRoundedBoxGeo(hoodLen * 0.72, 0.026, trunkW * 0.46, 0.012, 3), bodyMat);
  bulge.position.set(hoodLen * 0.48, 0.018, 0); bulge.userData.isHood = true; hoodTilt.add(bulge);
  if (!blueprint) {
    const liner = new THREE.Mesh(new THREE.BoxGeometry(hoodLen * 0.86, 0.015, trunkW * 0.84), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 }));
    liner.position.set(hoodLen / 2, -0.024, 0); liner.userData.isHood = true; hoodTilt.add(liner);
  }
  hoodPivot.add(hoodTilt);
  g.add(hoodPivot);

  // ===== 6. ARTICULATED HINGED FRONT DOORS (with interior trim, glass, handle, mirror!) =====
  const doors = [];
  const winH = roofY - beltY - 0.04;
  const dzTop = (halfW - 0.045) - cabHalfW;
  const winTiltAngle = -Math.atan2(dzTop, roofY - beltY);
  [-1, 1].forEach((side) => {
    const dp = new THREE.Group();
    dp.position.set(doorFrontX - 0.02, 0.30, side * (halfW - 0.035));
    dp.userData.isDoor = true;
    dp.userData.side = side;

    // Smoothly beveled outer painted door skin
    const dOuter = new THREE.Mesh(makeRoundedBoxGeo(doorLen, doorH, 0.056, 0.018, 4), bodyMat);
    dOuter.position.set(-doorLen / 2, doorH / 2, side * 0.012);
    dOuter.castShadow = !blueprint; dOuter.userData.isDoor = true; dOuter.userData.carIdx = idx;
    dp.add(dOuter);

    // Beveled interior door card trim + plush armrest (visible when door swings open!)
    if (!blueprint) {
      const dInner = new THREE.Mesh(makeRoundedBoxGeo(doorLen - 0.06, doorH - 0.05, 0.036, 0.010, 2), doorCardMat);
      dInner.position.set(-doorLen / 2, doorH / 2, -side * 0.022);
      dInner.userData.isDoor = true; dp.add(dInner);
      const armRest = new THREE.Mesh(makeRoundedBoxGeo(0.46, 0.05, 0.068, 0.014, 2), dashMat);
      armRest.position.set(-doorLen * 0.56, doorH * 0.44, -side * 0.055); dp.add(armRest);
    }

    // Trapezoidal side window matching the exact slanted A-pillar, B-pillar & roof rail!
    const slantLen = Math.hypot(dzTop, roofY - beltY) - 0.03;
    const xRear = -doorLen + 0.02;
    const xFrontBot = -0.015;
    const xFrontTop = roofFrontX - (doorFrontX - 0.02);
    const winShape = new THREE.Shape();
    winShape.moveTo(xRear, 0);
    winShape.lineTo(xFrontBot, 0);
    winShape.lineTo(xFrontTop, slantLen);
    winShape.lineTo(xRear, slantLen);
    winShape.closePath();
    const winGeo = new THREE.ExtrudeGeometry(winShape, { depth: 0.018, bevelEnabled: false });
    winGeo.translate(0, 0, -0.009);

    const winGrp = new THREE.Group();
    winGrp.position.set(0, doorH, -side * 0.005);
    winGrp.rotation.x = side * winTiltAngle;
    const dWin = new THREE.Mesh(winGeo, glassMat);
    dWin.userData.isDoor = true; winGrp.add(dWin);
    // Slim black perimeter window frame matching all 3 exposed trapezoidal edges!
    addStrut(winGrp, [xRear, slantLen, 0], [xFrontTop, slantLen, 0], 0.026, 0.03, pillarMat, { isDoor: true });
    addStrut(winGrp, [xFrontBot, 0, 0], [xFrontTop, slantLen, 0], 0.028, 0.03, pillarMat, { isDoor: true });
    addStrut(winGrp, [xRear, 0, 0], [xRear, slantLen, 0], 0.028, 0.03, pillarMat, { isDoor: true });
    dp.add(winGrp);

    // Smooth rounded chrome outer door handle + aerodynamic wing mirror cap
    const handle = new THREE.Mesh(makeRoundedBoxGeo(0.18, 0.036, 0.034, 0.010, 3), blueprint ? seatLeatherMat : chromeMat);
    handle.position.set(-doorLen * 0.78, doorH * 0.72, side * 0.048); dp.add(handle);
    const mir = new THREE.Mesh(makeRoundedBoxGeo(0.18, 0.088, 0.19, 0.024, 4), bodyMat);
    mir.position.set(-0.10, doorH + 0.05, side * 0.105); dp.add(mir);

    doors.push(dp);
    g.add(dp);
  });

  // ===== 7. WHEELS (in BOTH real cars AND wireframe CAD blueprint!) =====
  const wheels = [];
  const wz = halfW + 0.025;
  const wTireMat = blueprint ? new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.72 }) : tireMat;
  const wRimMat = blueprint ? new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true, transparent: true, opacity: 0.85 }) : chromeMat;
  [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([x, z]) => {
    const w = buildDeepDishWheel(wTireMat, wRimMat, blueprint ? wTireMat : rotorMat, blueprint ? engMat : caliperMat, trimMat);
    w.position.set(x, 0.315, z);
    if (z < 0) w.rotation.y = Math.PI;
    wheels.push(w); g.add(w);
  });

  // ===== 8. EXTERIOR HYPER-DETAILING (non-blueprint) =====
  let evPack = null, shieldMesh = null, flameMesh = null;
  if (!blueprint) {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, width + 1.0),
      new THREE.MeshBasicMaterial({ map: pbr.contactShadow, transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; g.add(shadow);
    // Individual tire ground-contact AO shadows for grounded showroom realism
    [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([tx, tz]) => {
      const ws = new THREE.Mesh(
        new THREE.PlaneGeometry(0.92, 0.48),
        new THREE.MeshBasicMaterial({ map: pbr.wheelShadow, transparent: true, depthWrite: false }),
      );
      ws.rotation.x = -Math.PI / 2; ws.position.set(tx, 0.014, tz); g.add(ws);
    });

    [-halfW - 0.03, halfW + 0.03].forEach((sz) => {
      const skirt = new THREE.Mesh(makeRoundedBoxGeo(1.52, 0.068, 0.115, 0.016, 3), carbonMat);
      skirt.position.set(0.14, 0.215, sz); g.add(skirt);
    });

    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 10), trimMat);
    fin.position.set(roofRearX + 0.18, roofY + 0.09, 0); fin.rotation.z = 0.28; g.add(fin);

    // Front fascia: hex grille + beveled carbon splitter + rounded LED projector headlights
    const grille = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.62, 0.22), new THREE.MeshStandardMaterial({ map: pbr.grilleTex, roughness: 0.36, metalness: 0.4 }));
    grille.position.set(1.708, 0.34, 0); grille.rotation.y = Math.PI / 2; g.add(grille);
    const splitter = new THREE.Mesh(makeRoundedBoxGeo(0.24, 0.052, width + 0.14, 0.015, 3), carbonMat);
    splitter.position.set(1.64, 0.20, 0); g.add(splitter);
    const hlY = kind === 'suv' ? 0.64 : 0.48;
    [-0.48, 0.48].forEach((hz) => {
      const housing = new THREE.Mesh(makeRoundedBoxGeo(0.060, 0.090, 0.30, 0.018, 3), pillarMat);
      housing.position.set(1.682, hlY, hz); g.add(housing);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 14), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.05, metalness: 0.2 }));
      lens.rotation.z = Math.PI / 2; lens.position.set(1.708, hlY + 0.005, hz - Math.sign(hz) * 0.04); g.add(lens);
      const drl = new THREE.Mesh(makeRoundedBoxGeo(0.024, 0.018, 0.26, 0.006, 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 1.6 }));
      drl.position.set(1.712, hlY - 0.028, hz); g.add(drl);
    });

    // Rear fascia: rounded smoked LED tail-bar lens + glowing blade + beveled diffuser
    const tlY = kind === 'suv' ? 0.78 : 0.62;
    const tlHousing = new THREE.Mesh(makeRoundedBoxGeo(0.062, 0.084, width * 0.92, 0.018, 3), new THREE.MeshPhysicalMaterial({ color: 0x1e0a12, roughness: 0.06, metalness: 0.15, clearcoat: 1.0, transparent: true, opacity: 0.9 }));
    tlHousing.position.set(-1.695, tlY, 0); g.add(tlHousing);
    const tl = new THREE.Mesh(makeRoundedBoxGeo(0.026, 0.034, width * 0.86, 0.008, 2), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.55, roughness: 0.15 }));
    tl.position.set(-1.720, tlY, 0); g.add(tl);
    const diff = new THREE.Mesh(makeRoundedBoxGeo(0.18, 0.145, width * 0.84, 0.024, 3), carbonMat);
    diff.position.set(-1.66, 0.27, 0); g.add(diff);
    if (!isEv) {
      [-0.42, 0.42].forEach((ez) => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.14, 16), chromeMat);
        pipe.rotation.z = Math.PI / 2; pipe.position.set(-1.73, 0.25, ez); g.add(pipe);
      });
    }

    const plateTex = makePlateTex(plate);
    const pF = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), new THREE.MeshBasicMaterial({ map: plateTex }));
    pF.position.set(1.715, 0.29, 0); pF.rotation.y = Math.PI / 2; g.add(pF);
    const pR = pF.clone(); pR.position.set(-1.715, 0.42, 0); pR.rotation.y = -Math.PI / 2; g.add(pR);
  }

  if (isEv && !blueprint) {
    evPack = new THREE.Group();
    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.10, width * 0.76), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pack.position.set(-0.08, 0.18, 0); evPack.add(pack);
    const spoiler = new THREE.Mesh(makeRoundedBoxGeo(0.32, 0.054, width * 0.96, 0.016, 3), carbonMat);
    spoiler.position.set(-1.54, tailY + 0.18, 0); evPack.add(spoiler);
    [-width * 0.36, width * 0.36].forEach((sz) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.04), trimMat);
      strut.position.set(-1.54, tailY + 0.09, sz); evPack.add(strut);
    });
    g.add(evPack);

    shieldMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.85, 1.62, width + 0.56),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.36, depthWrite: false }),
    );
    shieldMesh.position.set(0, 0.84, 0); shieldMesh.visible = false; g.add(shieldMesh);
  }
  if (kind === 'coupe' && !blueprint) {
    flameMesh = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.85, 12), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.9 }));
    flameMesh.rotation.z = Math.PI / 2; flameMesh.position.set(-2.12, 0.28, 0); flameMesh.visible = false;
    g.add(flameMesh);
  }

  return { group: g, bodyMat, wheels, doors, hoodPivot, evPack, shieldMesh, flameMesh };
}

/* ==================== MAIN 3D OOP SHOWROOM ==================== */
export function mountOopShowroom3D(host, { onCarClick, onDoorToggle, onHoodToggle } = {}) {
  const noop = { setMode() {}, repaint() {}, toggleDoors() {}, toggleHood() {}, toggleExtras() {}, triggerDrive() {}, flashShield() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — OOP interactive panel still active.</div>';
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const r0 = host.getBoundingClientRect?.() || {};
  const w0 = Math.max(320, Math.round(host.clientWidth || r0.width || 640));
  const h0 = Math.max(240, Math.round(host.clientHeight || r0.height || 340));
  renderer.setSize(w0, h0);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;';
  host.innerHTML = ''; host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = makeStudioEnv(renderer);
  if (envRT) scene.environment = envRT.texture;
  const pbr = makePbrKit();
  scene.background = new THREE.Color(0x060b16);

  const cam = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 100);
  cam.position.set(5.4, 3.3, 7.6);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 0.65, 0);
  controls.minDistance = 4.2; controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.48;

  // High-contrast automotive showroom lighting rig + crisp 2K soft shadows
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.85));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.8);
  key.position.set(5.5, 9.5, 6.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  key.shadow.camera.left = -6.5; key.shadow.camera.right = 6.5;
  key.shadow.camera.top = 6.5; key.shadow.camera.bottom = -6.5;
  scene.add(key);
  const fillL = new THREE.DirectionalLight(0x7dd3fc, 1.45); fillL.position.set(-8, 4.5, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0xfdba74, 1.15); fillR.position.set(8, 4.5, 3); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xffffff, 1.85); rim.position.set(-1, 6.5, -9); scene.add(rim);

  // Overhead showroom light-ring & twin softbox LED diffuser bars
  const lightRing = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.06, 12, 72), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  lightRing.rotation.x = Math.PI / 2; lightRing.position.y = 4.4; scene.add(lightRing);
  [-1.9, 1.9].forEach((bx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 5.4), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    bar.position.set(bx, 4.35, 0); scene.add(bar);
  });

  // Polished epoxy showroom turntable with roughness map + machined metallic outer bezel
  const ttMap = makeTurntableTex();
  const ttRough = makeTurntableRoughTex();
  const turntable = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, 0.22, 72),
    new THREE.MeshPhysicalMaterial({ map: ttMap, roughnessMap: ttRough, roughness: 0.48, metalness: 0.72, clearcoat: 0.75, clearcoatRoughness: 0.14, envMapIntensity: 1.5 }),
  );
  turntable.position.y = -0.11; turntable.receiveShadow = true; scene.add(turntable);
  const bevelTrim = new THREE.Mesh(new THREE.TorusGeometry(5.22, 0.065, 14, 72), new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.16, metalness: 0.94 }));
  bevelTrim.rotation.x = Math.PI / 2; bevelTrim.position.y = -0.02; scene.add(bevelTrim);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5.26, 0.04, 10, 72), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; scene.add(ring);

  const stageGrp = new THREE.Group(); scene.add(stageGrp);
  let activeCars = [], mode = 'objects', driveBoost = 0, shieldFlash = 0, shieldColor = 0x38bdf8, extrasOn = true;
  let doorsOpen = false, doorAnim = 0, hoodOpen = false, hoodAnim = 0;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const onClick = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, cam);
    const hits = raycaster.intersectObjects(stageGrp.children, true);
    const doorHit = hits.find((h) => h.object.userData.isDoor);
    if (doorHit) {
      doorsOpen = !doorsOpen;
      onDoorToggle?.(doorsOpen);
      return;
    }
    const hoodHit = hits.find((h) => h.object.userData.isHood);
    if (hoodHit) {
      hoodOpen = !hoodOpen;
      onHoodToggle?.(hoodOpen);
      return;
    }
    if (!onCarClick || mode !== 'objects') return;
    const hit = hits.find((h) => typeof h.object.userData.carIdx === 'number');
    if (hit) onCarClick(hit.object.userData.carIdx);
  };
  renderer.domElement.addEventListener('click', onClick);

  function setMode(nextMode, colors = [0xef4444, 0x3b82f6, 0x22c55e]) {
    mode = nextMode;
    while (stageGrp.children.length) stageGrp.remove(stageGrp.children[0]);
    activeCars = [];
    ring.material.color.setHex(mode === 'encap' ? 0xfacc15 : (mode === 'inherit' ? 0x4ade80 : 0x38bdf8));

    if (mode === 'blueprint') {
      const bp = buildHyperCar({ kind: 'sedan', blueprint: true, pbr });
      bp.group.position.set(0, 0.55, 0);
      stageGrp.add(bp.group); activeCars = [bp];
    } else if (mode === 'objects') {
      // Side-by-side parallel lanes along Z: 1.04-unit aisle gap (zero overlap!)
      const c1 = buildHyperCar({ kind: 'sedan', color: colors[0], plate: 'v1·PY', idx: 0, pbr });
      const c2 = buildHyperCar({ kind: 'suv', color: colors[1], plate: 'v2·PY', idx: 1, pbr });
      c1.group.position.set(0, 0, 1.45);
      c2.group.position.set(0, 0, -1.45);
      stageGrp.add(c1.group, c2.group); activeCars = [c1, c2];
    } else if (mode === 'inherit') {
      // Parallel comparison lanes: parent Vehicle vs child ElectricCar
      const base = buildHyperCar({ kind: 'sedan', color: 0xf8fafc, plate: 'BASE', idx: 0, pbr });
      const ev = buildHyperCar({ kind: 'ev', color: 0x0ea5e9, plate: 'EV·01', isEv: true, idx: 1, pbr });
      if (ev.evPack) ev.evPack.visible = extrasOn;
      base.group.position.set(0, 0, 1.45);
      ev.group.position.set(0, 0, -1.45);
      stageGrp.add(base.group, ev.group); activeCars = [base, ev];
    } else if (mode === 'encap') {
      const ev = buildHyperCar({ kind: 'ev', color: 0x10b981, plate: 'SAFE', isEv: true, idx: 0, pbr });
      if (ev.shieldMesh) ev.shieldMesh.visible = true;
      ev.group.position.set(0, 0, 0);
      stageGrp.add(ev.group); activeCars = [ev];
    } else {
      // V-formation 3 parallel lanes along Z: ≥ 0.59-unit clearance between every adjacent car!
      const s = buildHyperCar({ kind: 'sedan', color: colors[0], plate: 'SEDAN', idx: 0, pbr });
      const c = buildHyperCar({ kind: 'coupe', color: 0xf59e0b, plate: 'COUPE', idx: 1, pbr });
      const e = buildHyperCar({ kind: 'ev', color: 0x06b6d4, plate: 'EV·X', isEv: true, idx: 2, pbr });
      s.group.position.set(-0.35, 0, 2.25); s.group.scale.setScalar(0.86);
      c.group.position.set(0.25, 0, 0); c.group.scale.setScalar(0.92);
      e.group.position.set(-0.35, 0, -2.25); e.group.scale.setScalar(0.86);
      stageGrp.add(s.group, c.group, e.group); activeCars = [s, c, e];
    }
    renderer.render(scene, cam);
  }

  function repaint(idx, hex) {
    const car = activeCars[idx];
    if (car?.bodyMat && !car.bodyMat.wireframe) car.bodyMat.color.setHex(hex);
  }
  function toggleExtras(on) {
    extrasOn = on;
    activeCars.forEach((c) => { if (c.evPack) c.evPack.visible = on; });
  }
  function toggleDoors(open) { doorsOpen = open ?? !doorsOpen; return doorsOpen; }
  function toggleHood(open) { hoodOpen = open ?? !hoodOpen; return hoodOpen; }
  function triggerDrive() { driveBoost = 3.0; }
  function flashShield(ok = true) { shieldFlash = 1.25; shieldColor = ok ? 0x4ade80 : 0xfb7185; }

  const ro = new ResizeObserver(() => {
    const r = host.getBoundingClientRect?.() || {};
    const w = Math.max(240, Math.round(host.clientWidth || r.width || 500));
    const h = Math.max(180, Math.round(host.clientHeight || r.height || 280));
    cam.aspect = w / h; cam.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(host);

  let dead = false, rafId = 0, last = performance.now(), elapsed = 0;
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduced) elapsed += dt;
    if (driveBoost > 0) driveBoost = Math.max(0, driveBoost - dt * 1.0);
    if (shieldFlash > 0) shieldFlash = Math.max(0, shieldFlash - dt * 1.6);

    if (!reduced) {
      stageGrp.rotation.y += dt * (mode === 'blueprint' ? 0.45 : 0.16);
      turntable.rotation.y = stageGrp.rotation.y;
    }
    doorAnim += ((doorsOpen ? 1 : 0) - doorAnim) * Math.min(1, dt * 7);
    hoodAnim += ((hoodOpen ? 1 : 0) - hoodAnim) * Math.min(1, dt * 7);
    activeCars.forEach((car, i) => {
      if (mode === 'blueprint') car.group.position.y = 0.55 + Math.sin(elapsed * 2) * 0.12;
      car.doors?.forEach((dp) => {
        dp.rotation.y = dp.userData.side * doorAnim * 1.05;
      });
      if (car.hoodPivot) car.hoodPivot.rotation.z = hoodAnim * 0.94;
      const spd = driveBoost > 0 ? (i === 1 ? 18 : (i === 2 ? 14 : 9)) : 0.8;
      car.wheels.forEach((w) => { w.rotation.z -= dt * spd * (w.rotation.y ? -1 : 1); });
      if (driveBoost > 0) car.group.position.y = Math.abs(Math.sin(elapsed * (14 + i * 4))) * 0.032;
      if (car.flameMesh) car.flameMesh.visible = driveBoost > 0.25 && mode === 'poly';
      if (car.shieldMesh && mode === 'encap') {
        car.shieldMesh.material.color.setHex(shieldFlash > 0 ? shieldColor : 0x38bdf8);
        car.shieldMesh.material.opacity = shieldFlash > 0 ? 0.62 : 0.26 + Math.sin(elapsed * 2.6) * 0.06;
      }
    });
    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };
  setMode('objects');
  rafId = requestAnimationFrame(loop);

  return {
    setMode, repaint, toggleDoors, toggleHood, toggleExtras, triggerDrive, flashShield,
    resetCam() { cam.position.set(5.4, 3.3, 7.6); controls.target.set(0, 0.65, 0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose(); pbr.dispose(); ttMap.dispose(); ttRough.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
