import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== STUDIO ENV & TEXTURES ==================== */
function makeTex(w, h, draw, { rx = 1, ry = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = 4;
  return t;
}

function makeStudioEnv(renderer) {
  try {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#e0f2fe');
    g.addColorStop(0.24, '#334155');
    g.addColorStop(0.50, '#64748b');
    g.addColorStop(0.76, '#1e293b');
    g.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(80, 24, 320, 52);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(490, 32, 260, 48);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(780, 42, 210, 46);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(740, 185, 220, 56);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(40, 185, 200, 56);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeFloorTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#111d30'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.16)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250,204,21,0.12)'; ctx.lineWidth = 1.5;
    for (let i = 32; i < 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  }, { rx: 4, ry: 2 });
}

function makeBeltTex() {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#374151';
    for (let x = 0; x < w; x += 32) ctx.fillRect(x, 0, 12, h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, w, 10); ctx.fillRect(0, h - 10, w, 10);
  }, { rx: 6, ry: 1 });
}

function makeCrateFace(title, sub, colorHex, bg = '#0f172a') {
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  return makeTex(256, 180, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col; ctx.font = '900 48px "JetBrains Mono", monospace';
    ctx.fillText(title, w / 2, 70);
    ctx.fillStyle = '#f8fafc'; ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(sub, w / 2, 130);
  });
}

function makeSignTex(title, sub, colorHex) {
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  return makeTex(384, 110, (ctx, w, h) => {
    ctx.fillStyle = '#071222'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col; ctx.font = '900 34px "JetBrains Mono", monospace';
    ctx.fillText(title, w / 2, 40);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(sub, w / 2, 80);
  });
}

const FORMAT_META = {
  csv:  { label: 'CSV',  sub: 'rows,cols', col: 0x38bdf8 },
  json: { label: 'JSON', sub: '{ k: v }',  col: 0xa78bfa },
  xlsx: { label: 'XLSX', sub: 'Excel',     col: 0x4ade80 },
  xml:  { label: 'XML',  sub: '<tag>',     col: 0xfb7185 },
  bin:  { label: 'BIN',  sub: '0101 img',  col: 0x94a3b8 },
  nan:  { label: 'NaN',  sub: 'missing!',  col: 0xf87171 },
  dup:  { label: 'DUP',  sub: '2x row!',   col: 0xfb923c },
  cast: { label: 'TYPE', sub: '"$5"→5.0',  col: 0x38bdf8 },
  std:  { label: 'STD',  sub: 'trim/fmt',  col: 0xc084fc },
  filt: { label: 'FILT', sub: 'qty >= 2',  col: 0x2dd4bf },
  xform:{ label: 'f(x)', sub: '+10 / tax', col: 0xfacc15 },
  agg:  { label: 'JOIN', sub: 'groupby',   col: 0x4ade80 },
  all:  { label: 'RAW',  sub: 'mixed',     col: 0x38bdf8 },
};

/* ==================== MAIN 3D ETL DATA FACTORY ==================== */
export function mountEtlFactory3D(host) {
  const noop = { setMode() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — ETL panel still active.</div>';
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.44;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const r0 = host.getBoundingClientRect?.() || {};
  const w0 = Math.max(320, Math.round(host.clientWidth || r0.width || 640));
  const h0 = Math.max(240, Math.round(host.clientHeight || r0.height || 330));
  renderer.setSize(w0, h0);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;cursor:grab;';
  host.innerHTML = ''; host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = makeStudioEnv(renderer);
  if (envRT) scene.environment = envRT.texture;
  scene.background = new THREE.Color(0x0b1526);
  scene.fog = new THREE.FogExp2(0x0b1526, 0.014);

  const cam = new THREE.PerspectiveCamera(36, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 4.45, 11.4);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 1.15, 0);
  controls.minDistance = 5.5; controls.maxDistance = 19;
  controls.maxPolarAngle = Math.PI * 0.48;

  // Bright 7-light studio rig
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.38));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.9);
  key.position.set(5, 12, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005; scene.add(key);
  const front = new THREE.DirectionalLight(0xdbeafe, 1.4); front.position.set(0, 5, 11); scene.add(front);
  const fillL = new THREE.DirectionalLight(0x38bdf8, 1.45); fillL.position.set(-10, 5, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0x4ade80, 1.45); fillR.position.set(10, 5, 4); scene.add(fillR);

  const pExtract = new THREE.PointLight(0x38bdf8, 3.8, 7, 1.6); pExtract.position.set(-4.6, 2.5, 0.8); scene.add(pExtract);
  const pTrans   = new THREE.PointLight(0xfacc15, 3.8, 7, 1.6); pTrans.position.set(0.0, 2.6, 0.8); scene.add(pTrans);
  const pLoad    = new THREE.PointLight(0x4ade80, 4.0, 7, 1.6); pLoad.position.set(4.65, 2.4, 0.8); scene.add(pLoad);

  const sd = [];
  const track = (...xs) => { xs.forEach((x) => sd.push(x)); return xs[0]; };

  // Factory floor (top strictly at y = 0.0)
  const floorTex = makeFloorTex(); track(floorTex);
  const floor = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.8, 0.28, 5.4)),
    track(new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.36, metalness: 0.44, clearcoat: 0.45 })),
  );
  floor.position.y = -0.14; floor.receiveShadow = true; scene.add(floor);

  // Conveyor Belt (y = 0..0.30, spanning -4.2 to +4.2)
  const beltTex = makeBeltTex(); track(beltTex);
  const belt = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.6, 0.30, 1.62)),
    track(new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.58, metalness: 0.35 })),
  );
  belt.position.set(0, 0.15, 0); belt.receiveShadow = true; belt.castShadow = true; scene.add(belt);
  // Steel guide rails cleanly along sides (z = ±0.88)
  const railMat = track(new THREE.MeshPhysicalMaterial({ color: 0x64748b, roughness: 0.26, metalness: 0.86 }));
  [-0.88, 0.88].forEach((rz) => {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(8.6, 0.14, 0.10)), railMat);
    rail.position.set(0, 0.34, rz); scene.add(rail);
  });

  /* ==================== STAGE 1: EXTRACT HOPPER (x = -4.65) ==================== */
  const extMat = track(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, emissive: 0x38bdf8, emissiveIntensity: 0.22, roughness: 0.26, metalness: 0.65, clearcoat: 0.7 }));
  const extBody = new THREE.Mesh(track(new THREE.CylinderGeometry(1.18, 0.72, 1.45, 4)), extMat);
  extBody.rotation.y = Math.PI / 4; extBody.position.set(-4.65, 1.85, 0); extBody.castShadow = true; scene.add(extBody);
  const extStand = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 1.15, 1.6)), railMat);
  extStand.position.set(-4.65, 0.575, 0); extStand.castShadow = true; scene.add(extStand);
  const extSignTex = makeSignTex('1. EXTRACT', 'CSV·JSON·XML', 0x38bdf8); track(extSignTex);
  const extSign = new THREE.Mesh(track(new THREE.PlaneGeometry(2.15, 0.62)), track(new THREE.MeshBasicMaterial({ map: extSignTex })));
  extSign.position.set(-4.65, 3.05, 0.05); scene.add(extSign);

  /* ==================== STAGE 2: TRANSFORM LASER ARCH (x = 0.0) ==================== */
  const trMat = track(new THREE.MeshPhysicalMaterial({ color: 0x453208, emissive: 0xfacc15, emissiveIntensity: 0.25, roughness: 0.25, metalness: 0.68, clearcoat: 0.75 }));
  [-1.26, 1.26].forEach((pz) => {
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 2.35, 0.34)), trMat);
    pillar.position.set(0, 1.175, pz); pillar.castShadow = true; scene.add(pillar);
  });
  const trTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.42, 2.86)), trMat);
  trTop.position.set(0, 2.48, 0); trTop.castShadow = true; scene.add(trTop);
  // Glowing translucent amber wash curtain right across the belt!
  const curtainMat = track(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }));
  const curtain = new THREE.Mesh(track(new THREE.PlaneGeometry(2.12, 1.95)), curtainMat);
  curtain.rotation.y = Math.PI / 2; curtain.position.set(0, 1.28, 0); scene.add(curtain);
  const trSignTex = makeSignTex('2. TRANSFORM', 'Clean · Cast', 0xfacc15); track(trSignTex);
  const trSign = new THREE.Mesh(track(new THREE.PlaneGeometry(2.25, 0.64)), track(new THREE.MeshBasicMaterial({ map: trSignTex })));
  trSign.position.set(0, 3.12, 0.05); scene.add(trSign);

  /* ==================== STAGE 3: LOAD SILO (x = +4.65) ==================== */
  const siloBase = new THREE.Mesh(track(new THREE.CylinderGeometry(1.18, 1.28, 0.36, 28)), railMat);
  siloBase.position.set(4.65, 0.18, 0); siloBase.receiveShadow = true; scene.add(siloBase);
  const siloGlass = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.02, 1.02, 2.15, 28)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.20, roughness: 0.08, clearcoat: 1.0 })),
  );
  siloGlass.position.set(4.65, 1.44, 0); scene.add(siloGlass);
  const siloFillMat = track(new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 0.8 }));
  const siloFill = new THREE.Mesh(track(new THREE.CylinderGeometry(0.92, 0.92, 1.0, 28)), siloFillMat);
  siloFill.position.set(4.65, 0.86, 0); scene.add(siloFill);
  const siloCap = new THREE.Mesh(track(new THREE.CylinderGeometry(1.08, 1.08, 0.18, 28)), railMat);
  siloCap.position.set(4.65, 2.58, 0); scene.add(siloCap);
  const ldSignTex = makeSignTex('3. LOAD', 'DB · CSV · Plot', 0x4ade80); track(ldSignTex);
  const ldSign = new THREE.Mesh(track(new THREE.PlaneGeometry(2.15, 0.62)), track(new THREE.MeshBasicMaterial({ map: ldSignTex })));
  ldSign.position.set(4.65, 3.18, 0.05); scene.add(ldSign);

  /* ==================== ANIMATED CRATES ON BELT ==================== */
  const cleanTex = makeCrateFace('CLEAN', '✓ OK!', 0x4ade80, '#072215'); track(cleanTex);
  const cleanFaceMat = track(new THREE.MeshStandardMaterial({ map: cleanTex, roughness: 0.32, metalness: 0.2 }));
  const cleanSideMat = track(new THREE.MeshPhysicalMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.22, roughness: 0.25, clearcoat: 0.7 }));

  let rawTex = makeCrateFace('RAW', 'mixed', 0x38bdf8);
  const rawFaceMat = track(new THREE.MeshStandardMaterial({ map: rawTex, roughness: 0.35, metalness: 0.2 }));
  const rawSideMat = track(new THREE.MeshPhysicalMaterial({ color: 0x1e3a5f, emissive: 0x38bdf8, emissiveIntensity: 0.20, roughness: 0.28, clearcoat: 0.6 }));

  const crates = [0, 1, 2].map((i) => {
    const geo = track(new THREE.BoxGeometry(0.96, 0.70, 0.88));
    const mesh = new THREE.Mesh(geo, [rawSideMat, rawSideMat, rawSideMat, rawSideMat, rawFaceMat, rawFaceMat]);
    mesh.position.set(-3.6 + i * 2.6, 0.65, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    return { mesh, phase: i / 3 };
  });

  let activeFocus = 'all';
  let fillPct = 0.55;

  function setMode({ focus = 'all', crate = 'all' } = {}) {
    activeFocus = focus;
    const meta = FORMAT_META[crate] || FORMAT_META.all;
    rawTex.dispose();
    rawTex = makeCrateFace(meta.label, meta.sub, meta.col);
    rawFaceMat.map = rawTex; rawFaceMat.needsUpdate = true;
    rawSideMat.emissive.setHex(meta.col);

    // Light up the active stage!
    extMat.emissiveIntensity = (focus === 'extract' || focus === 'all') ? 0.62 : 0.10;
    pExtract.intensity = (focus === 'extract' || focus === 'all') ? 5.2 : 1.5;
    trMat.emissiveIntensity = (focus === 'transform' || focus === 'all') ? 0.68 : 0.10;
    pTrans.intensity = (focus === 'transform' || focus === 'all') ? 5.4 : 1.5;
    curtainMat.opacity = (focus === 'transform' || focus === 'all') ? 0.34 : 0.12;
    siloFillMat.emissiveIntensity = (focus === 'load' || focus === 'all') ? 0.78 : 0.18;
    pLoad.intensity = (focus === 'load' || focus === 'all') ? 5.6 : 1.6;
    renderer.render(scene, cam);
  }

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
    elapsed += dt;
    beltTex.offset.x -= dt * 0.55;

    crates.forEach((c) => {
      const u = (elapsed * 0.22 + c.phase) % 1;
      const x = -3.85 + u * 7.7;
      c.mesh.position.x = x;
      c.mesh.position.y = 0.66 + Math.sin(elapsed * 4 + c.phase * 6) * 0.02;
      // Visually transform RAW crate → sparkling GREEN CLEAN crate right inside the Transform arch (x = 0)!
      const isClean = x >= 0.0;
      c.mesh.material = isClean
        ? [cleanSideMat, cleanSideMat, cleanSideMat, cleanSideMat, cleanFaceMat, cleanFaceMat]
        : [rawSideMat, rawSideMat, rawSideMat, rawSideMat, rawFaceMat, rawFaceMat];
    });

    // Breathing silo fill height
    const hScale = 0.35 + ((Math.sin(elapsed * 0.9) + 1) * 0.5) * 1.45 * (activeFocus === 'load' ? 1.15 : 0.85);
    fillPct += (Math.min(1.92, hScale) - fillPct) * Math.min(1, dt * 3);
    siloFill.scale.y = fillPct;
    siloFill.position.y = 0.36 + fillPct * 0.5;

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  setMode({ focus: 'all', crate: 'all' });
  rafId = requestAnimationFrame(loop);

  return {
    setMode,
    resetCam() { cam.position.set(0.0, 4.45, 11.4); controls.target.set(0, 1.15, 0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      rawTex.dispose();
      sd.forEach((d) => d.dispose?.());
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
