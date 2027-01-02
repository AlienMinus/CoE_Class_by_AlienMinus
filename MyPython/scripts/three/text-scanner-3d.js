import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== PROCEDURAL PBR ENV & TEXTURES ==================== */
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
    // High-contrast 1024x512 luxury gallery softbox rig (champagne gold + cyan + amethyst!)
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#fef3c7');
    g.addColorStop(0.14, '#090e1c');
    g.addColorStop(0.38, '#172038');
    g.addColorStop(0.49, '#334155');
    g.addColorStop(0.51, '#060a14');
    g.addColorStop(1.00, '#02040a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    const bar = (x, y, w, h, color, blur = 22) => {
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur;
      ctx.fillStyle = color; ctx.fillRect(x, y, w, h); ctx.restore();
    };
    bar(40, 22, 390, 38, '#fff7ed', 26);
    bar(580, 24, 400, 34, '#e0f2fe', 26);
    bar(220, 100, 580, 20, '#fde68a', 18);
    bar(10, 222, 320, 14, '#7dd3fc', 14);
    bar(380, 226, 260, 12, '#c4b5fd', 14);
    bar(690, 222, 320, 14, '#fdba74', 14);
    bar(0, 246, 1024, 4, '#ffffff', 6);
    ctx.fillStyle = 'rgba(2,6,23,0.52)';
    ctx.fillRect(486, 0, 52, 240);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeBrushedMetalTex(baseHex = '#d4af37', streak = 24) {
  return makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const a = ((y * 19) % streak) / 255;
      ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${0.06 + a})` : `rgba(0,0,0,${0.05 + a})`;
      ctx.fillRect(0, y, w, 1.4);
    }
  }, { rx: 3, ry: 2 });
}

function makeCausticBumpTex() {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#787878'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const x = (i * 89) % w, y = (i * 53) % h, r = 14 + (i % 24);
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.22)'); rg.addColorStop(1, 'rgba(120,120,120,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }, { rx: 2, ry: 2, srgb: false });
}

function makeMarbleRoughTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#262626'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(160,160,160,0.26)' : 'rgba(90,90,90,0.22)';
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      let y = (i * 39) % h;
      ctx.moveTo(0, y);
      for (let x = 32; x <= w; x += 32) { y += Math.sin(x * 0.03 + i) * 14; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }, { srgb: false });
}

function makeSoftDotTex() {
  return makeTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function makeDeckTex() {
  // Nero-Marquina dark obsidian marble with delicate gold & cyan mineral veins!
  return makeTex(1024, 1024, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 24, w / 2, h / 2, w / 2);
    g.addColorStop(0.0, '#141d2f'); g.addColorStop(0.65, '#0b101b'); g.addColorStop(1.0, '#04060c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Organic diagonal gold & cyan marble veins
    for (let v = 0; v < 20; v++) {
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(250,204,21,0.16)' : (v % 3 === 1 ? 'rgba(56,189,248,0.11)' : 'rgba(226,232,240,0.06)');
      ctx.lineWidth = v % 4 === 0 ? 2.4 : 1.1;
      ctx.beginPath();
      let y = (v * 67) % h;
      ctx.moveTo(0, y);
      for (let x = 28; x <= w; x += 28) {
        y += Math.sin(x * 0.012 + v * 1.4) * 16 + Math.cos(x * 0.031 - v) * 6;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Engraved brass astrolabe azimuth rings on marble top
    ctx.strokeStyle = 'rgba(212,175,55,0.28)'; ctx.lineWidth = 2.5;
    [140, 290, 440, 488].forEach((r) => { ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.stroke(); });
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(250,204,21,0.40)' : 'rgba(148,163,184,0.16)';
      ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * (i % 3 === 0 ? 416 : 430), h / 2 + Math.sin(a) * (i % 3 === 0 ? 416 : 430));
      ctx.lineTo(w / 2 + Math.cos(a) * 440, h / 2 + Math.sin(a) * 440);
      ctx.stroke();
    }
  });
}

function makeLabelSprite(word, count, hexColor, isSelected, isTop) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const ctx = c.getContext('2d');
  const col = '#' + hexColor.toString(16).padStart(6, '0');
  ctx.fillStyle = isSelected ? 'rgba(250,204,21,0.95)' : 'rgba(7,12,24,0.88)';
  ctx.strokeStyle = isTop ? '#fde047' : col;
  ctx.lineWidth = isSelected || isTop ? 5 : 3;
  ctx.beginPath();
  ctx.roundRect?.(10, 12, 236, 72, 16);
  if (!ctx.roundRect) ctx.rect(10, 12, 236, 72);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.fillStyle = isSelected ? '#0f172a' : '#f8fafc';
  ctx.fillText(word.length > 9 ? word.slice(0, 8) + '…' : word, 128, 38);
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillStyle = isSelected ? '#1e293b' : (isTop ? '#fde047' : col);
  ctx.fillText(`${count}×`, 128, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.42, 0.54, 1);
  return { sprite: sp, tex, mat };
}

function makeCrateTex(word, hexColor) {
  return makeTex(128, 128, (ctx, w, h) => {
    const col = '#' + hexColor.toString(16).padStart(6, '0');
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.fillText((word || '').slice(0, 6), 64, 64);
  });
}

function makeBeltTex() {
  return makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f2937';
    for (let x = 0; x < w; x += 24) ctx.fillRect(x, 0, 8, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(w, 10); ctx.moveTo(0, h - 10); ctx.lineTo(w, h - 10); ctx.stroke();
  }, { rx: 3, ry: 1 });
}

function makeCloudWordSprite(word, count, maxC, hexColor, isSelected, isTop) {
  // High-DPI frosted obsidian glass + metallic brushed-foil beveled medallion badge!
  const c = document.createElement('canvas');
  c.width = 512; c.height = 176;
  const ctx = c.getContext('2d');
  const col = isSelected ? '#fef08a' : (isTop ? '#f5d061' : '#' + hexColor.toString(16).padStart(6, '0'));
  const rimGrad = ctx.createLinearGradient(0, 0, 512, 176);
  if (isSelected || isTop) {
    rimGrad.addColorStop(0, '#fff7cc'); rimGrad.addColorStop(0.5, '#d4af37'); rimGrad.addColorStop(1, '#92400e');
  } else {
    rimGrad.addColorStop(0, '#f8fafc'); rimGrad.addColorStop(0.45, col); rimGrad.addColorStop(1, '#1e293b');
  }
  const rx = 28, ry = 18, rw = 456, rh = 140, rad = 34;
  const round = (x, y, w, h, r) => {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  };
  // Outer specular glow aura
  ctx.save();
  ctx.shadowColor = isSelected ? '#facc15' : col;
  ctx.shadowBlur = isSelected ? 26 : (isTop ? 20 : 12);
  round(rx, ry, rw, rh, rad);
  const bg = ctx.createLinearGradient(rx, ry, rx, ry + rh);
  bg.addColorStop(0, isSelected ? 'rgba(66,32,6,0.94)' : 'rgba(15,23,42,0.92)');
  bg.addColorStop(1, isSelected ? 'rgba(28,15,2,0.96)' : 'rgba(6,10,20,0.94)');
  ctx.fillStyle = bg; ctx.fill();
  ctx.restore();

  // Diagonal frosted-glass specular sheen stripe
  ctx.save();
  round(rx + 4, ry + 4, rw - 8, rh - 8, rad - 4);
  ctx.clip();
  const sheen = ctx.createLinearGradient(rx, ry, rx + 260, ry + 140);
  sheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen; ctx.fillRect(rx, ry, rw, rh * 0.56);
  ctx.restore();

  // Metallic beveled double border
  round(rx, ry, rw, rh, rad);
  ctx.strokeStyle = rimGrad; ctx.lineWidth = isSelected || isTop ? 7 : 4.5; ctx.stroke();
  round(rx + 8, ry + 8, rw - 16, rh - 16, rad - 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();

  // Embossed typography + metallic count pill
  const txt = word.length > 11 ? word.slice(0, 10) + '…' : word;
  const fontPx = Math.round(48 + (count / maxC) * 26);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontPx}px "JetBrains Mono", monospace`;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(txt, 258, 72);
  ctx.fillStyle = isSelected ? '#fef9c3' : (isTop ? '#fde68a' : '#f8fafc');
  ctx.fillText(txt, 256, 70);

  // Bottom engraved frequency badge
  const badge = isTop ? `★ TOP · ${count}×` : `${count}×`;
  ctx.font = '800 24px "JetBrains Mono", monospace';
  const bw = isTop ? 168 : 74, bx = 256 - bw / 2, by = 114;
  round(bx, by, bw, 32, 16);
  ctx.fillStyle = isSelected || isTop ? '#d4af37' : 'rgba(15,23,42,0.9)';
  ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = isSelected || isTop ? '#0f172a' : col;
  ctx.fillText(badge, 256, by + 17);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  const scale = 1.05 + (count / maxC) * 0.95;
  sp.scale.set(scale * 1.72, scale * 0.60, 1);
  return { sprite: sp, tex, mat, baseScaleX: scale * 1.72, baseScaleY: scale * 0.60 };
}

function fibonacciPoint(i, n, r) {
  if (n <= 1) return new THREE.Vector3(0, 0, 0);
  const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return new THREE.Vector3(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi) * 0.82,
    r * Math.sin(phi) * Math.sin(theta),
  );
}

const PALETTE = [0xfacc15, 0x38bdf8, 0x4ade80, 0xfb923c, 0xa78bfa, 0xf43f5e, 0x2dd4bf, 0x60a5fa];

/* ==================== MAIN 3D TEXT SCANNER STAGE ==================== */
export function mountTextScanner3D(host, { onSelectWord } = {}) {
  const noop = { update() {}, setView() {}, replayScan() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — TextAnalyzer code panel still active.</div>';
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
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
  scene.background = new THREE.Color(0x070d1c);

  const cam = new THREE.PerspectiveCamera(40, w0 / h0, 0.1, 100);
  cam.position.set(0.6, 5.2, 10.6);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 1.4, 0.3);
  controls.minDistance = 5.5; controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.48;

  // 6-point studio lighting rig
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.5);
  key.position.set(5, 10, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const fillL = new THREE.DirectionalLight(0x38bdf8, 1.35); fillL.position.set(-7, 4, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0xfb923c, 1.05); fillR.position.set(7, 4, 3); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(0, 6, -8); scene.add(rim);

  // Shared PBR Materials & Luxury Marble Pedestal
  const deckTex = makeDeckTex();
  const marbleRough = makeMarbleRoughTex();
  const beltTex = makeBeltTex();
  const brassTex = makeBrushedMetalTex('#d4af37', 34);
  const copperTex = makeBrushedMetalTex('#c87d55', 28);
  const titaniumTex = makeBrushedMetalTex('#9fb0c7', 26);
  const causticBump = makeCausticBumpTex();
  const dotTex = makeSoftDotTex();

  const steelMat = new THREE.MeshStandardMaterial({ map: titaniumTex, roughness: 0.22, metalness: 0.92, envMapIntensity: 1.9 });
  const brassMat = new THREE.MeshStandardMaterial({ map: brassTex, bumpMap: brassTex, bumpScale: 0.008, roughness: 0.18, metalness: 0.95, envMapIntensity: 2.2 });
  const copperMat = new THREE.MeshStandardMaterial({ map: copperTex, bumpMap: copperTex, bumpScale: 0.007, roughness: 0.22, metalness: 0.92, envMapIntensity: 2.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f1522, roughness: 0.42, metalness: 0.68 });
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

  // Obsidian Nero-Marquina marble pedestal + machined brass outer bezel
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.95, 0.30, 72),
    new THREE.MeshPhysicalMaterial({ map: deckTex, roughnessMap: marbleRough, roughness: 0.34, metalness: 0.38, clearcoat: 0.88, clearcoatRoughness: 0.09, envMapIntensity: 1.9 }),
  );
  deck.position.y = -0.15; deck.receiveShadow = true; scene.add(deck);
  const deckRim = new THREE.Mesh(new THREE.TorusGeometry(5.62, 0.085, 16, 72), brassMat);
  deckRim.rotation.x = Math.PI / 2; deckRim.position.y = -0.01; scene.add(deckRim);

  // ===== FRONT CONVEYOR BELT & OPTICAL LASER SCANNER ARCH =====
  const beltZ = 2.6;
  const beltBed = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.26, 1.25), darkMat);
  beltBed.position.set(0, 0.13, beltZ); beltBed.receiveShadow = true; scene.add(beltBed);
  const beltTop = new THREE.Mesh(
    new THREE.PlaneGeometry(8.0, 1.05),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.72, metalness: 0.15 }),
  );
  beltTop.rotation.x = -Math.PI / 2; beltTop.position.set(0, 0.27, beltZ); scene.add(beltTop);
  [-0.64, 0.64].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.10, 0.07), steelMat);
    rail.position.set(0, 0.30, beltZ + rz); scene.add(rail);
  });

  // Glowing Optical Scanner Gate Arch centered over conveyor
  const archGrp = new THREE.Group(); archGrp.position.set(0, 0, beltZ);
  [-0.78, 0.78].forEach((az) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.95, 0.18), steelMat);
    post.position.set(0, 0.98, az); post.castShadow = true; archGrp.add(post);
  });
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 1.76), darkMat);
  topBar.position.set(0, 1.96, 0); archGrp.add(topBar);
  const statusStrip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.48), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  statusStrip.position.set(0, 2.04, 0); archGrp.add(statusStrip);
  // Sweeping laser curtain inside scanner arch
  const laserPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.62), laserMat);
  laserPlane.rotation.y = Math.PI / 2; laserPlane.position.set(0, 1.05, 0); archGrp.add(laserPlane);
  scene.add(archGrp);

  // Target laser beam linking scanner arch → selected word tower
  const beamGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.9, beltZ), new THREE.Vector3(0, 1.9, -0.5)]);
  const beamLine = new THREE.Line(beamGeo, new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 }));
  beamLine.visible = false; scene.add(beamLine);

  // Floating golden crown halo ring hovering above the #1 word tower!
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.045, 10, 32), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  crown.rotation.x = Math.PI / 2; crown.visible = false; scene.add(crown);

  // Spark particle pool for laser scan hits
  const SPARK_COUNT = 40;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
  const sparkLife = new Float32Array(SPARK_COUNT);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.14, transparent: true, opacity: 0.95 }));
  scene.add(sparks);
  let sparkCursor = 0;
  function emitBurst(x, y, z, n = 8) {
    for (let i = 0; i < n; i++) {
      const idx = sparkCursor % SPARK_COUNT; sparkCursor++;
      sparkPos[idx * 3] = x; sparkPos[idx * 3 + 1] = y; sparkPos[idx * 3 + 2] = z;
      sparkVel[idx].set((Math.random() - 0.5) * 2.6, 1.2 + Math.random() * 2.4, (Math.random() - 0.5) * 2.6);
      sparkLife[idx] = 0.65;
    }
  }

  // Dynamic tower, crate & PBR Crystalline Astrolabe Word Cloud
  const towerGrp = new THREE.Group(); scene.add(towerGrp);
  const crateGrp = new THREE.Group(); scene.add(crateGrp);
  const cloudGrp = new THREE.Group(); cloudGrp.position.set(0, 2.38, 0); scene.add(cloudGrp);

  // Machined brass pedestal base spire under the floating astrolabe
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.62, 0.65, 24), brassMat);
  spire.position.set(0, -2.05, 0); cloudGrp.add(spire);
  const spireCollar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 12, 32), steelMat);
  spireCollar.rotation.x = Math.PI / 2; spireCollar.position.set(0, -1.78, 0); cloudGrp.add(spireCollar);

  // Quantum Iridescent Glass Core inside 3 counter-rotating PBR Gimbal Rings!
  const coreOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.54, 32, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x1e3a8a, emissive: 0x0284c7, emissiveIntensity: 0.38,
      bumpMap: causticBump, bumpScale: 0.015,
      roughness: 0.04, metalness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.02,
      iridescence: 1.0, iridescenceIOR: 1.48, transparent: true, opacity: 0.86, envMapIntensity: 2.5,
    }),
  );
  const gimbal1 = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.042, 16, 64), brassMat);
  const gimbal2 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.032, 14, 64), copperMat);
  gimbal2.rotation.x = Math.PI / 3;
  const gimbal3 = new THREE.Mesh(new THREE.TorusGeometry(1.44, 0.026, 12, 64), steelMat);
  gimbal3.rotation.y = Math.PI / 3;
  // Orbiting pearl-gold astrolabe beads on outer gimbal
  for (let b = 0; b < 6; b++) {
    const ba = (b / 6) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), brassMat);
    bead.position.set(Math.cos(ba) * 1.44, Math.sin(ba) * 1.44, 0);
    gimbal3.add(bead);
  }
  const cloudHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.82, 0.028, 12, 96),
    brassMat,
  );
  cloudHalo.rotation.x = Math.PI / 2;
  cloudGrp.add(coreOrb, gimbal1, gimbal2, gimbal3, cloudHalo);

  // Soft volumetric golden/cyan ambient dust motes around the astrolabe
  const MOTE_COUNT = 120;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const p = fibonacciPoint(i, MOTE_COUNT, 2.2 + (i % 7) * 0.45);
    motePos[i * 3] = p.x * 1.25; motePos[i * 3 + 1] = p.y * 1.05; motePos[i * 3 + 2] = p.z * 1.25;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: dotTex, color: 0xfde68a, size: 0.14, transparent: true, opacity: 0.62, depthWrite: false }));
  cloudGrp.add(motes);

  const cloudWordsGrp = new THREE.Group(); cloudGrp.add(cloudWordsGrp);
  const cloudLinksGrp = new THREE.Group(); cloudGrp.add(cloudLinksGrp);

  let viewMode = 'cloud';
  let towers = []; // { word, count, group, barMesh, capMesh, targetH, curH, labelObj, isTop, isSel }
  let cloudNodes = []; // { word, sprite, baseScaleX, baseScaleY, isSel, isTop, pos }
  let crates = []; // { mesh, tex, mat, speed, scanned }
  let scanFlash = 0, selectedWord = '';
  const disposable = [];
  const cloudDisposable = [];

  function syncVisibility() {
    const isCloud = viewMode === 'cloud';
    cloudGrp.visible = isCloud;
    towerGrp.visible = !isCloud;
    crateGrp.visible = !isCloud;
    beltBed.visible = !isCloud;
    beltTop.visible = !isCloud;
    archGrp.visible = !isCloud;
    if (isCloud) { crown.visible = false; beamLine.visible = false; }
  }

  function setView(nextView) {
    viewMode = nextView === 'towers' ? 'towers' : 'cloud';
    syncVisibility();
    if (viewMode === 'cloud') {
      cam.position.set(0.8, 3.1, 8.8); controls.target.set(0, 2.25, 0);
    } else {
      cam.position.set(0.6, 5.2, 10.6); controls.target.set(0, 1.4, 0.3);
    }
    controls.update();
    renderer.render(scene, cam);
  }

  function clearGroup(grp, list = disposable) {
    while (grp.children.length) grp.remove(grp.children[0]);
    list.forEach((d) => d.dispose?.());
    list.length = 0;
  }

  function update({ entries = [], tokens = [], query = '' } = {}) {
    selectedWord = (query || '').toLowerCase();
    clearGroup(towerGrp, disposable);
    towers = [];
    const top = entries.slice(0, 8);
    const maxC = Math.max(1, top[0]?.[1] || 1);
    const count = top.length;
    const span = Math.min(7.8, Math.max(2.6, (count - 1) * 1.15));

    // ===== 1. BUILD 3D WORD CLOUD SPHERE (up to 24 unique words!) =====
    clearGroup(cloudWordsGrp, cloudDisposable);
    clearGroup(cloudLinksGrp, []);
    cloudNodes = [];
    const cloudEntries = entries.slice(0, 24);
    const cMax = Math.max(1, cloudEntries[0]?.[1] || 1);
    const linkPts = [];
    const selPts = [];
    const gemGeo = new THREE.OctahedronGeometry(0.14, 0);
    const ringGeo = new THREE.TorusGeometry(0.21, 0.016, 10, 24);
    cloudDisposable.push(gemGeo, ringGeo);
    cloudEntries.forEach(([word, c], i) => {
      const r = i === 0 ? 1.85 : (2.35 + (1 - c / cMax) * 0.92);
      const pos = i === 0 ? new THREE.Vector3(0, 1.55, 0) : fibonacciPoint(i - 1, Math.max(1, cloudEntries.length - 1), r);
      const color = PALETTE[i % PALETTE.length];
      const isTop = i === 0;
      const isSel = word === selectedWord;

      // Physical PBR faceted crystal gem + tiny brass orbital collar at each word node!
      const nodeGrp = new THREE.Group(); nodeGrp.position.copy(pos);
      const gemMat = new THREE.MeshPhysicalMaterial({
        color: isSel || isTop ? 0xfacc15 : color,
        emissive: isSel || isTop ? 0xd97706 : color,
        emissiveIntensity: isSel ? 0.55 : (isTop ? 0.36 : 0.16),
        roughness: 0.08, metalness: 0.28, clearcoat: 1.0, clearcoatRoughness: 0.02,
        iridescence: 0.85, iridescenceIOR: 1.4, envMapIntensity: 2.2,
      });
      cloudDisposable.push(gemMat);
      const gem = new THREE.Mesh(gemGeo, gemMat);
      gem.scale.setScalar(isTop ? 1.45 : (isSel ? 1.32 : 0.85 + (c / cMax) * 0.35));
      gem.userData.word = word; nodeGrp.add(gem);
      const collar = new THREE.Mesh(ringGeo, isTop || isSel ? brassMat : steelMat);
      collar.rotation.x = Math.PI / 2.2; collar.scale.setScalar(isTop ? 1.35 : 0.95);
      nodeGrp.add(collar);

      // High-DPI frosted-glass & brushed-foil medallion word sprite above gem
      const wObj = makeCloudWordSprite(word, c, cMax, color, isSel, isTop);
      wObj.sprite.position.set(0, isTop ? 0.48 : 0.34, 0);
      wObj.sprite.userData.word = word;
      cloudDisposable.push(wObj.tex, wObj.mat);
      nodeGrp.add(wObj.sprite);
      cloudWordsGrp.add(nodeGrp);
      cloudNodes.push({ word, ...wObj, gem, collar, isTop, isSel, pos });

      // Subtle constellation filament to center astrolabe core
      if (isSel) selPts.push(new THREE.Vector3(0, 0, 0), pos.clone());
      else if (i < 16) linkPts.push(new THREE.Vector3(0, 0, 0), pos.clone());
    });
    if (linkPts.length) {
      const lGeo = new THREE.BufferGeometry().setFromPoints(linkPts);
      const lMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16 });
      cloudDisposable.push(lGeo, lMat);
      cloudLinksGrp.add(new THREE.LineSegments(lGeo, lMat));
    }
    if (selPts.length) {
      const sGeo = new THREE.BufferGeometry().setFromPoints(selPts);
      const sMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 });
      cloudDisposable.push(sGeo, sMat);
      cloudLinksGrp.add(new THREE.LineSegments(sGeo, sMat));
    }

    // ===== 2. BUILD 3D CONVEYOR TOWERS =====

    top.forEach(([word, c], i) => {
      const x = count === 1 ? 0 : -span / 2 + (i / (count - 1)) * span;
      const z = -0.55 - Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 0.65; // curved amphitheater arc!
      const color = PALETTE[i % PALETTE.length];
      const isTop = i === 0;
      const isSel = word === selectedWord;
      const targetH = 0.65 + (c / maxC) * 3.15;

      const g = new THREE.Group(); g.position.set(x, 0, z);
      // Brushed metal plinth base
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.16, 20), steelMat);
      plinth.position.y = 0.08; plinth.receiveShadow = true; plinth.userData.word = word; g.add(plinth);
      // Translucent PBR crystal bar tower
      const barMat = new THREE.MeshPhysicalMaterial({
        color: isSel ? 0xfacc15 : color,
        emissive: isSel ? 0xeab308 : color,
        emissiveIntensity: isSel ? 0.65 : (isTop ? 0.36 : 0.20),
        roughness: 0.14, metalness: 0.25, clearcoat: 1.0, clearcoatRoughness: 0.05,
        transparent: true, opacity: isSel ? 0.96 : 0.86,
      });
      disposable.push(barMat);
      const barGeo = new THREE.BoxGeometry(0.68, 1, 0.68); disposable.push(barGeo);
      const barMesh = new THREE.Mesh(barGeo, barMat);
      barMesh.position.y = 0.16 + 0.05; barMesh.scale.y = 0.1;
      barMesh.castShadow = true; barMesh.userData.word = word; g.add(barMesh);
      // Glowing cap ring
      const capMat = new THREE.MeshBasicMaterial({ color: isSel || isTop ? 0xfef08a : color });
      disposable.push(capMat);
      const capMesh = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.74), capMat);
      capMesh.userData.word = word; g.add(capMesh);

      const labelObj = makeLabelSprite(word, c, color, isSel, isTop);
      labelObj.sprite.position.set(0, 0.85, 0); labelObj.sprite.userData.word = word;
      disposable.push(labelObj.tex, labelObj.mat);
      g.add(labelObj.sprite);

      towerGrp.add(g);
      towers.push({ word, count: c, group: g, barMesh, capMesh, targetH, curH: 0.15, labelObj, isTop, isSel, x, z });
    });

    // Rebuild moving conveyor word crates
    while (crateGrp.children.length) crateGrp.remove(crateGrp.children[0]);
    crates.forEach((cr) => { cr.tex.dispose(); cr.mat.dispose(); });
    crates = [];
    const sample = tokens.slice(0, 10);
    sample.forEach((w, i) => {
      const idx = top.findIndex(([tw]) => tw === w);
      const col = idx >= 0 ? PALETTE[idx % PALETTE.length] : 0x64748b;
      const tex = makeCrateTex(w, col);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36, metalness: 0.35 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.56), mat);
      mesh.position.set(-4.0 + i * 0.96, 0.48, beltZ);
      mesh.castShadow = true; mesh.userData.word = w;
      crateGrp.add(mesh);
      crates.push({ mesh, tex, mat, word: w, scanned: false });
    });
    syncVisibility();
    renderer.render(scene, cam);
  }

  function replayScan() {
    scanFlash = 1.0;
    if (viewMode === 'cloud') {
      cloudGrp.rotation.y += 0.3;
      emitBurst(0, 2.35, 0, 14);
      cloudNodes.forEach((n) => { n.sprite.scale.set(0.2, 0.08, 1); });
    } else {
      towers.forEach((t) => { t.curH = 0.12; });
      crates.forEach((cr, i) => { cr.mesh.position.x = -4.2 - i * 0.92; cr.scanned = false; });
    }
  }

  // Click raycasting on ANY 3D word cloud sprite, tower, or crate!
  const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const onClick = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, cam);
    const targets = viewMode === 'cloud' ? cloudWordsGrp.children : [...towerGrp.children, ...crateGrp.children];
    const hits = raycaster.intersectObjects(targets, true);
    const hit = hits.find((h) => h.object.userData.word);
    if (hit && onSelectWord) {
      onSelectWord(hit.object.userData.word);
      emitBurst(hit.point.x, hit.point.y, hit.point.z, 12);
    }
  };
  renderer.domElement.addEventListener('click', onClick);

  const ro = new ResizeObserver(() => {
    const r = host.getBoundingClientRect?.() || {};
    const w = Math.max(240, Math.round(host.clientWidth || r.width || 500));
    const h = Math.max(180, Math.round(host.clientHeight || r.height || 280));
    cam.aspect = w / h; cam.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(host);

  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let dead = false, rafId = 0, last = performance.now(), elapsed = 0;
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!reduced) elapsed += dt;

    // Scroll conveyor belt texture & advance word crates under laser scanner
    if (!reduced) {
      beltTex.offset.x -= dt * 0.45;
      crates.forEach((cr) => {
        cr.mesh.position.x += dt * 1.15;
        if (!cr.scanned && Math.abs(cr.mesh.position.x) < 0.14) {
          cr.scanned = true;
          scanFlash = 0.65;
          emitBurst(0, 0.72, beltZ, 5);
        }
        if (cr.mesh.position.x > 4.2) { cr.mesh.position.x = -4.2; cr.scanned = false; }
      });
    }
    scanFlash = Math.max(0, scanFlash - dt * 1.9);
    laserMat.color.setHex(scanFlash > 0.1 ? 0xfacc15 : 0x38bdf8);
    laserMat.opacity = 0.25 + scanFlash * 0.55 + Math.sin(elapsed * 6) * 0.08;
    statusStrip.material.color.setHex(scanFlash > 0.1 ? 0xfde047 : 0x38bdf8);

    if (viewMode === 'cloud') {
      if (!reduced) {
        cloudWordsGrp.rotation.y += dt * 0.18;
        cloudLinksGrp.rotation.y = cloudWordsGrp.rotation.y;
        gimbal1.rotation.y += dt * 0.42; gimbal1.rotation.x += dt * 0.16;
        gimbal2.rotation.z -= dt * 0.34; gimbal2.rotation.y -= dt * 0.18;
        gimbal3.rotation.x += dt * 0.25; gimbal3.rotation.z += dt * 0.20;
        coreOrb.rotation.y -= dt * 0.28;
        cloudHalo.rotation.z += dt * 0.12;
        motes.rotation.y -= dt * 0.06;
      }
      cloudNodes.forEach((n, i) => {
        const pulse = n.isSel ? (1.12 + Math.sin(elapsed * 4.5) * 0.05) : (1.0 + Math.sin(elapsed * 1.8 + i) * 0.03);
        const tx = n.baseScaleX * pulse, ty = n.baseScaleY * pulse;
        n.sprite.scale.x += (tx - n.sprite.scale.x) * Math.min(1, dt * 8);
        n.sprite.scale.y += (ty - n.sprite.scale.y) * Math.min(1, dt * 8);
        if (n.gem) n.gem.rotation.y += dt * (n.isTop ? 1.8 : 0.9);
        if (n.collar) n.collar.rotation.z -= dt * 0.8;
      });
      crown.visible = false; beamLine.visible = false;
    } else {
      // Smoothly grow 3D frequency towers & float crown/beam
      let selTower = null, topTower = null;
      towers.forEach((t, i) => {
        t.curH += (t.targetH - t.curH) * Math.min(1, dt * 6.5);
        const bob = Math.sin(elapsed * 2.2 + i * 0.7) * 0.04;
        t.barMesh.scale.y = t.curH;
        t.barMesh.position.y = 0.16 + t.curH / 2;
        t.capMesh.position.y = 0.16 + t.curH + 0.03;
        t.labelObj.sprite.position.y = 0.16 + t.curH + 0.52 + bob;
        if (t.isSel) selTower = t;
        if (t.isTop) topTower = t;
      });
      if (topTower) {
        crown.visible = true;
        crown.position.set(topTower.x, 0.16 + topTower.curH + 0.18 + Math.sin(elapsed * 3) * 0.06, topTower.z);
        crown.rotation.z += dt * 1.6;
      } else crown.visible = false;

      if (selTower) {
        beamLine.visible = true;
        const arr = beamGeo.attributes.position.array;
        arr[0] = 0; arr[1] = 1.95; arr[2] = beltZ;
        arr[3] = selTower.x; arr[4] = 0.16 + selTower.curH; arr[5] = selTower.z;
        beamGeo.attributes.position.needsUpdate = true;
      } else beamLine.visible = false;
    }

    // Update sparks
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (sparkLife[i] > 0) {
        sparkLife[i] -= dt;
        sparkPos[i * 3] += sparkVel[i].x * dt;
        sparkPos[i * 3 + 1] += sparkVel[i].y * dt;
        sparkPos[i * 3 + 2] += sparkVel[i].z * dt;
        sparkVel[i].y -= 6.0 * dt;
      } else {
        sparkPos[i * 3 + 1] = -20;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };
  setView('cloud');
  rafId = requestAnimationFrame(loop);

  return {
    update, setView, replayScan,
    resetCam() { setView(viewMode); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      clearGroup(towerGrp, disposable);
      clearGroup(cloudWordsGrp, cloudDisposable);
      clearGroup(cloudLinksGrp, []);
      crates.forEach((cr) => { cr.tex.dispose(); cr.mat.dispose(); });
      deckTex.dispose(); marbleRough.dispose(); beltTex.dispose();
      brassTex.dispose(); copperTex.dispose(); titaniumTex.dispose();
      causticBump.dispose(); dotTex.dispose(); moteGeo.dispose();
      sparkGeo.dispose(); beamGeo.dispose();
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
