import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== PROCEDURAL PBR ENV & TEXTURES ==================== */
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
    g.addColorStop(0.48, '#64748b');
    g.addColorStop(0.52, '#1e293b');
    g.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    // Overhead & side studio softboxes for crisp PBR metallic reflections
    ctx.fillStyle = '#ffffff'; ctx.fillRect(80, 28, 320, 48);
    ctx.fillStyle = '#fffbeb'; ctx.fillRect(480, 36, 260, 44);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(780, 48, 210, 42);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(40, 180, 190, 62);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(760, 180, 210, 62);
    ctx.fillStyle = '#c4b5fd'; ctx.fillRect(360, 210, 300, 36);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(140, 300, 180, 24);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeDeckTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0c1526'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.16)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250,204,21,0.12)'; ctx.lineWidth = 1.5;
    for (let i = 32; i < 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    }
  }, { rx: 4, ry: 2 });
}

function makeBanner(text, colorHex, { w = 360, h = 84, sx = 2.0, sy = 0.46, fontSize = 26, sub = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.fillStyle = 'rgba(6,12,24,0.92)';
  ctx.strokeStyle = col; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect?.(6, 6, w - 12, h - 12, 14);
  if (!ctx.roundRect) ctx.rect(6, 6, w - 12, h - 12);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.fillStyle = col;
  ctx.fillText(text, w / 2, sub ? h * 0.40 : h * 0.52);
  if (sub) {
    ctx.font = `700 ${Math.round(fontSize * 0.65)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(sub, w / 2, h * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(sx, sy, 1);
  return { sp, tex, mat };
}

function makeCrateTex(id, name, colorHex) {
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  return makeTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = col; ctx.font = '900 42px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`#${id}`, w / 2, 54);
    ctx.fillStyle = '#f8fafc'; ctx.font = '700 30px "JetBrains Mono", monospace';
    ctx.fillText(name, w / 2, 112);
  });
}

function makeScreenTex(line1, line2, colorHex = 0x38bdf8) {
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  return makeTex(256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#050c18'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = col; ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(line1, w / 2, 58);
    ctx.fillStyle = '#cbd5e1'; ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(line2, w / 2, 108);
  });
}

const VERB_COLOR = {
  GET: 0x38bdf8,
  POST: 0x4ade80,
  PUT: 0xfacc15,
  PATCH: 0xfb923c,
  DELETE: 0xf43f5e,
  OK: 0x22c55e,
  CREATED: 0x2dd4bf,
  NO_CONTENT: 0x94a3b8,
  UNAUTH: 0xf59e0b,
  NOTFOUND: 0xf97316,
  CRASH: 0xef4444,
};

/* ==================== MAIN 3D API & REST BISTRO ==================== */
export function mountApiBistro3D(host, { onPhase } = {}) {
  const noop = { dispatch() {}, resetCam() {}, setOrders() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — API panel still active.</div>';
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.48;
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
  scene.background = new THREE.Color(0x0b1528);
  scene.fog = new THREE.FogExp2(0x0b1528, 0.015);

  const cam = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 4.35, 11.4);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 1.0, 0);
  controls.minDistance = 5.5; controls.maxDistance = 19;
  controls.maxPolarAngle = Math.PI * 0.48;

  // Bright studio 8-light rig + reactive practical lights
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.35));
  const key = new THREE.DirectionalLight(0xfffbeb, 3.0);
  key.position.set(5, 12, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0005; scene.add(key);
  const frontFill = new THREE.DirectionalLight(0xdbeafe, 1.45);
  frontFill.position.set(0, 5.5, 11); scene.add(frontFill);
  const fillL = new THREE.DirectionalLight(0x38bdf8, 1.65); fillL.position.set(-10, 5.5, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0x4ade80, 1.50); fillR.position.set(10, 5.5, 3); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xc4b5fd, 1.35); rim.position.set(0, 7, -9); scene.add(rim);

  const clientLight = new THREE.PointLight(0x38bdf8, 3.4, 7.5, 1.6);
  clientLight.position.set(-4.55, 2.35, 0.65); scene.add(clientLight);
  const cacheLight = new THREE.PointLight(0x4ade80, 3.8, 7.0, 1.6);
  cacheLight.position.set(-1.25, 1.85, -0.35); scene.add(cacheLight);
  const srvLight = new THREE.PointLight(0x4ade80, 4.2, 8.5, 1.6);
  srvLight.position.set(4.35, 2.45, 0.95); scene.add(srvLight);

  const staticDispose = [];
  const track = (...xs) => { xs.forEach((x) => staticDispose.push(x)); return xs[0]; };

  // Base sky-deck runway
  const deckTex = makeDeckTex(); track(deckTex);
  const deck = new THREE.Mesh(
    track(new THREE.BoxGeometry(13.6, 0.26, 5.4)),
    track(new THREE.MeshPhysicalMaterial({ map: deckTex, roughness: 0.36, metalness: 0.42, clearcoat: 0.42 })),
  );
  deck.position.y = -0.13; deck.receiveShadow = true; scene.add(deck);
  const runway = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.2, 0.04, 0.82)),
    track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.6 })),
  );
  runway.position.set(0, 0.02, 0); scene.add(runway);
  for (let i = -3; i <= 3; i++) {
    const dash = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.45, 0.05, 0.09)),
      track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })),
    );
    dash.position.set(i * 1.1, 0.025, 0); scene.add(dash);
  }

  /* ==================== LEFT ISLAND: CLIENT APP ==================== */
  const clientX = -4.55;
  const clientPad = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.42, 1.56, 0.24, 32)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x0f2744, roughness: 0.28, metalness: 0.72, clearcoat: 0.6 })),
  );
  clientPad.position.set(clientX, 0.12, 0); clientPad.receiveShadow = true; scene.add(clientPad);
  const clientRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.44, 0.045, 10, 48)),
    track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 })),
  );
  clientRing.rotation.x = Math.PI / 2; clientRing.position.set(clientX, 0.24, 0); scene.add(clientRing);

  // Laptop/App workstation behind the pad
  const desk = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.65, 0.12, 1.05)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.65 })),
  );
  desk.position.set(clientX - 0.15, 0.85, -1.25); desk.castShadow = true; scene.add(desk);
  const leg = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.10, 0.14, 0.85, 14)),
    track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.8 })),
  );
  leg.position.set(clientX - 0.15, 0.42, -1.25); scene.add(leg);
  const clientScrTex = makeScreenTex('CLIENT APP', 'requests.*', 0x38bdf8); track(clientScrTex);
  const clientScr = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.42, 0.92, 0.08)),
    track(new THREE.MeshPhysicalMaterial({ map: clientScrTex, emissive: 0x0ea5e9, emissiveIntensity: 0.25, roughness: 0.18, clearcoat: 0.8 })),
  );
  clientScr.position.set(clientX - 0.15, 1.38, -1.62); scene.add(clientScr);

  const clientLbl = makeBanner('YOUR APP (CLIENT)', 0x38bdf8, { w: 320, h: 64, sx: 2.25, sy: 0.44, fontSize: 22 });
  clientLbl.sp.position.set(clientX, 2.38, -1.2); scene.add(clientLbl.sp); track(clientLbl.tex, clientLbl.mat);

  /* ==================== RIGHT ISLAND: API SERVER & DB RACK ==================== */
  const srvX = 4.45;
  const srvPad = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.62, 1.78, 0.24, 32)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x0b2a22, roughness: 0.28, metalness: 0.72, clearcoat: 0.6 })),
  );
  srvPad.position.set(srvX, 0.12, 0); srvPad.receiveShadow = true; scene.add(srvPad);
  const srvRingMat = track(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  const srvRing = new THREE.Mesh(track(new THREE.TorusGeometry(1.64, 0.05, 10, 48)), srvRingMat);
  srvRing.rotation.x = Math.PI / 2; srvRing.position.set(srvX, 0.24, 0); scene.add(srvRing);

  // Tall Server Tower chassis behind shelf
  const srvTower = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.65, 2.45, 0.82)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x263449, roughness: 0.28, metalness: 0.65, clearcoat: 0.65 })),
  );
  srvTower.position.set(srvX + 0.55, 1.38, -1.15); srvTower.castShadow = true; scene.add(srvTower);
  const srvLedMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9, roughness: 0.2 }));
  for (let i = 0; i < 4; i++) {
    const strip = new THREE.Mesh(track(new THREE.BoxGeometry(1.25, 0.08, 0.06)), srvLedMat);
    strip.position.set(srvX + 0.55, 0.75 + i * 0.44, -0.72); scene.add(strip);
  }

  // Beacon dome on top of server
  const beaconMat = track(new THREE.MeshPhysicalMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.95, roughness: 0.12, clearcoat: 1.0 }));
  const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 20, 14)), beaconMat);
  beacon.position.set(srvX + 0.55, 2.78, -1.15); scene.add(beacon);

  // DB Shelf holding live order crates
  const shelf = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.75, 0.12, 2.25)),
    track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.72 })),
  );
  shelf.position.set(srvX - 0.18, 0.30, 0.55); shelf.receiveShadow = true; scene.add(shelf);
  const dbLbl = makeBanner('API SERVER + DB', 0x4ade80, { w: 320, h: 64, sx: 2.25, sy: 0.44, fontSize: 22 });
  dbLbl.sp.position.set(srvX + 0.25, 3.35, -1.1); scene.add(dbLbl.sp); track(dbLbl.tex, dbLbl.mat);

  /* ==================== MID-LANE: EDGE CACHE MEMORY NODE ==================== */
  const cacheX = -1.25;
  const cacheBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.68, 0.78, 0.16, 24)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.78, clearcoat: 0.5 })),
  );
  cacheBase.position.set(cacheX, 0.08, -1.42); cacheBase.receiveShadow = true; scene.add(cacheBase);

  const cacheBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.18, 1.38, 0.62)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x1e304a, roughness: 0.24, metalness: 0.62, clearcoat: 0.85 })),
  );
  cacheBody.position.set(cacheX, 0.85, -1.42); cacheBody.castShadow = true; scene.add(cacheBody);

  // Translucent front visor housing 3 glowing RAM / CDN memory slots
  const cacheGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.98, 1.06, 0.05)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.1, clearcoat: 1.0 })),
  );
  cacheGlass.position.set(cacheX, 0.86, -1.09); scene.add(cacheGlass);

  const cacheSlots = [];
  for (let i = 0; i < 3; i++) {
    const sMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x22c55e, emissiveIntensity: 0.08, roughness: 0.2, metalness: 0.4 }));
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.18, 0.14)), sMat);
    bar.position.set(cacheX, 0.54 + i * 0.32, -1.16);
    scene.add(bar); cacheSlots.push(sMat);
  }

  // Runway marker pad + transfer laser bridge connecting cache node to flight lane
  const cachePadRingMat = track(new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.6 }));
  const cachePadRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.035, 8, 32)), cachePadRingMat);
  cachePadRing.rotation.x = Math.PI / 2; cachePadRing.position.set(cacheX, 0.045, 0); scene.add(cachePadRing);

  const cacheBeamMat = track(new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.0 }));
  const cacheBeam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 1.55, 10)), cacheBeamMat);
  cacheBeam.rotation.x = Math.PI / 2.6;
  cacheBeam.position.set(cacheX, 1.25, -0.55); scene.add(cacheBeam);

  // Floating status sprite above cache tower
  let cacheLblTex = null, cacheLblMat = null, cacheLblSp = null;
  function setCacheLabel(text, sub, colorHex) {
    if (cacheLblSp) scene.remove(cacheLblSp);
    cacheLblTex?.dispose(); cacheLblMat?.dispose();
    const b = makeBanner(text, colorHex, { w: 280, h: 72, sx: 1.72, sy: 0.44, fontSize: 22, sub });
    cacheLblTex = b.tex; cacheLblMat = b.mat; cacheLblSp = b.sp;
    cacheLblSp.position.set(cacheX, 2.02, -1.42); scene.add(cacheLblSp);
  }
  let cacheWarm = true;
  let cachePulse = 0;
  function paintCache(state) {
    if (state === 'warm' || state === 'hit') {
      cacheWarm = true;
      cacheSlots.forEach((m) => { m.color.setHex(0x4ade80); m.emissive.setHex(0x22c55e); m.emissiveIntensity = state === 'hit' ? 1.65 : 0.85; });
      cachePadRingMat.color.setHex(0x4ade80);
      cacheBeamMat.color.setHex(0x4ade80);
      cacheLight.color.setHex(0x4ade80); cacheLight.intensity = state === 'hit' ? 6.2 : 3.8;
      setCacheLabel(state === 'hit' ? 'CACHE HIT ⚡' : 'CACHE MEMORY', state === 'hit' ? '4ms · RAM copy!' : 'TTL 60s · WARM', 0x4ade80);
    } else if (state === 'miss') {
      cacheSlots.forEach((m) => { m.color.setHex(0xfacc15); m.emissive.setHex(0xf59e0b); m.emissiveIntensity = 0.95; });
      cachePadRingMat.color.setHex(0xfacc15);
      cacheBeamMat.color.setHex(0xfacc15);
      cacheLight.color.setHex(0xfacc15); cacheLight.intensity = 4.6;
      setCacheLabel('CACHE MISS', 'Fetching server…', 0xfacc15);
    } else if (state === 'invalid') {
      cacheWarm = false;
      cacheSlots.forEach((m) => { m.color.setHex(0xf43f5e); m.emissive.setHex(0xf43f5e); m.emissiveIntensity = 0.65; });
      cachePadRingMat.color.setHex(0xf43f5e);
      cacheBeamMat.color.setHex(0xf43f5e);
      cacheLight.color.setHex(0xf43f5e); cacheLight.intensity = 4.4;
      setCacheLabel('CACHE CLEARED', 'Write changed DB!', 0xf43f5e);
    } else {
      cacheWarm = false;
      cacheSlots.forEach((m) => { m.color.setHex(0x475569); m.emissive.setHex(0x475569); m.emissiveIntensity = 0.14; });
      cachePadRingMat.color.setHex(0x94a3b8);
      cacheLight.color.setHex(0x94a3b8); cacheLight.intensity = 2.0;
      setCacheLabel('CACHE MEMORY', 'EMPTY · TTL 0s', 0x94a3b8);
    }
    if (state === 'hit' || state === 'miss' || state === 'invalid') cachePulse = 1.0;
  }
  paintCache('warm');

  // Dynamic DB Crates & Mode Overlays
  const dbGrp = new THREE.Group(); scene.add(dbGrp);
  const fxGrp = new THREE.Group(); scene.add(fxGrp);
  const dbDispose = [];
  const fxDispose = [];
  const smokePuffs = [];

  function clearGrp(grp, list) {
    while (grp.children.length) grp.remove(grp.children[0]);
    list.forEach((d) => d.dispose?.());
    list.length = 0;
  }

  function setOrders(orders = []) {
    clearGrp(dbGrp, dbDispose);
    orders.slice(0, 4).forEach((ord, idx) => {
      const col = ord.status === 'done' ? 0x22c55e : (ord.status === 'updated' ? 0xfacc15 : 0x38bdf8);
      const tex = makeCrateTex(ord.id, ord.item.slice(0, 9), col);
      const geo = new THREE.BoxGeometry(0.95, 0.54, 0.62);
      const mat = new THREE.MeshPhysicalMaterial({ map: tex, emissive: col, emissiveIntensity: 0.16, roughness: 0.25, metalness: 0.28, clearcoat: 0.7 });
      dbDispose.push(tex, geo, mat);
      const m = new THREE.Mesh(geo, mat);
      const row = Math.floor(idx / 2), colIdx = idx % 2;
      m.position.set(srvX - 0.62 + colIdx * 0.92, 0.66 + row * 0.60, 0.35 + (idx % 2) * 0.52);
      m.castShadow = true; dbGrp.add(m);
    });
  }

  /* ==================== ANIMATED 3D COURIER DRONE ==================== */
  const drone = new THREE.Group();
  drone.position.set(-2.95, 1.55, 0);
  scene.add(drone);
  const droneBodyMat = track(new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.24, metalness: 0.72, clearcoat: 0.85 }));
  const droneLedMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.25, roughness: 0.15 }));
  const droneLight = new THREE.PointLight(0x38bdf8, 2.8, 5.2, 1.8);
  droneLight.position.set(0, -0.55, 0); drone.add(droneLight);
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.24, 0.62)), droneBodyMat);
  body.castShadow = true; drone.add(body);
  const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.12, 0.42)), droneLedMat);
  visor.position.set(0.36, 0.02, 0); drone.add(visor);
  const ringGlow = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.032, 8, 24)), droneLedMat);
  ringGlow.rotation.x = Math.PI / 2; ringGlow.position.set(0, 0.13, 0); drone.add(ringGlow);

  const rotors = [];
  [[-0.56, 0.18, -0.44], [0.56, 0.18, -0.44], [-0.56, 0.18, 0.44], [0.56, 0.18, 0.44]].forEach(([rx, ry, rz]) => {
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.10, 0.06, 0.52)), droneBodyMat);
    arm.position.set(rx * 0.72, 0.06, rz * 0.65); drone.add(arm);
    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.10, 12)), droneLedMat);
    hub.position.set(rx, ry, rz); drone.add(hub);
    const blade = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.56, 0.025, 0.08)),
      track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.85 })),
    );
    blade.position.set(rx, ry + 0.06, rz); drone.add(blade);
    rotors.push(blade);
  });

  // Parcel hanging under drone
  const parcelMat = track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.25, clearcoat: 0.85 }));
  const parcel = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.34, 0.42)), parcelMat);
  parcel.position.set(0, -0.34, 0); parcel.castShadow = true; drone.add(parcel);

  // Floating tag above drone (swapped per flight phase)
  let tagTex = null, tagMat = null, tagSp = null;
  function setDroneTag(text, colorHex) {
    if (tagSp) drone.remove(tagSp);
    tagTex?.dispose(); tagMat?.dispose();
    const b = makeBanner(text, colorHex, { w: 300, h: 64, sx: 1.95, sy: 0.42, fontSize: 24 });
    tagTex = b.tex; tagMat = b.mat; tagSp = b.sp;
    tagSp.position.set(0, 0.78, 0); drone.add(tagSp);
  }
  setDroneTag('READY · GET →', 0x38bdf8);

  /* ==================== SCENE OVERLAYS PER CONCEPT ==================== */
  function buildOverlay(kind) {
    clearGrp(fxGrp, fxDispose);
    smokePuffs.length = 0;

    if (kind === 'url') {
      const gates = [
        { x: -2.55, lbl: 'https://', sub: 'Scheme (TLS)', col: 0x38bdf8 },
        { x: -0.85, lbl: 'api.cafe.io', sub: 'Host / Domain', col: 0xa78bfa },
        { x: 0.85, lbl: '/v1/orders', sub: 'Endpoint Path', col: 0x4ade80 },
        { x: 2.55, lbl: '?limit=2', sub: 'Query Param', col: 0xfacc15 },
      ];
      gates.forEach((g) => {
        const archGeo = new THREE.TorusGeometry(1.15, 0.065, 10, 32, Math.PI);
        const archMat = new THREE.MeshStandardMaterial({ color: g.col, emissive: g.col, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.5 });
        fxDispose.push(archGeo, archMat);
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(g.x, 0.55, 0); fxGrp.add(arch);
        const b = makeBanner(g.lbl, g.col, { w: 280, h: 86, sx: 1.62, sy: 0.50, fontSize: 24, sub: g.sub });
        b.sp.position.set(g.x, 2.55 + (g.x > 0 ? 0.2 : 0), 0);
        fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
      });
    } else if (kind === 'params' || kind === 'status_401') {
      const blocked = kind === 'status_401';
      const col = blocked ? 0xf59e0b : 0x2dd4bf;
      const wallGeo = new THREE.BoxGeometry(0.14, 2.85, 3.0);
      const wallMat = new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.42, transparent: true, opacity: blocked ? 0.52 : 0.22, roughness: 0.1, side: THREE.DoubleSide });
      fxDispose.push(wallGeo, wallMat);
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(0.35, 1.45, 0); fxGrp.add(wall);
      const b = makeBanner(blocked ? '401 · NO API KEY!' : 'AUTH GATE ✓', col, { w: 340, h: 82, sx: 2.2, sy: 0.52, fontSize: 24, sub: blocked ? 'Bearer Token Missing' : 'Bearer sk_live_•••' });
      b.sp.position.set(0.35, 3.25, 0); fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
    } else if (kind === 'rest') {
      const pillars = [
        ['1. Client-Server', 'UI ≠ DB', 0x38bdf8],
        ['2. Stateless', 'No memory', 0xa78bfa],
        ['3. Cacheable', 'Skip trips', 0x4ade80],
        ['4. Uniform API', 'GET/POST/PUT', 0xfacc15],
        ['5. Layered', 'Proxy / CDN', 0xfb923c],
        ['6. JSON Data', '{ "key": val }', 0xf43f5e],
      ];
      pillars.forEach(([t, s, c], i) => {
        const ang = (i / pillars.length) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(ang) * 2.55;
        const py = 1.95 + Math.sin(ang) * 0.95;
        const pz = Math.sin(ang) * 0.95 - 0.85;
        const b = makeBanner(t, c, { w: 300, h: 82, sx: 1.78, sy: 0.48, fontSize: 21, sub: s });
        b.sp.position.set(px, py, pz); fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
        const nodeGeo = new THREE.OctahedronGeometry(0.16, 0);
        const nodeMat = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.6 });
        fxDispose.push(nodeGeo, nodeMat);
        const nm = new THREE.Mesh(nodeGeo, nodeMat);
        nm.position.set(px, py - 0.36, pz); fxGrp.add(nm);
      });
      const ringGeo = new THREE.TorusGeometry(2.55, 0.04, 8, 64);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 });
      fxDispose.push(ringGeo, ringMat);
      const rMesh = new THREE.Mesh(ringGeo, ringMat);
      rMesh.position.set(0, 1.95, -0.85); rMesh.rotation.x = 0.68; fxGrp.add(rMesh);
    } else if (kind === 'overview') {
      const b = makeBanner('API = WAITER / DRONE', 0x38bdf8, { w: 360, h: 82, sx: 2.35, sy: 0.52, fontSize: 24, sub: 'App never enters DB kitchen!' });
      b.sp.position.set(0, 2.85, -0.5); fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
    } else if (kind === 'status_404') {
      const b = makeBanner('404 · NOT FOUND', 0xf97316, { w: 320, h: 82, sx: 2.15, sy: 0.52, fontSize: 24, sub: '/orders/999 missing!' });
      b.sp.position.set(srvX - 0.3, 2.55, 0.55); fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
    } else if (kind === 'status_500') {
      const b = makeBanner('500 · SERVER ERROR', 0xef4444, { w: 340, h: 82, sx: 2.25, sy: 0.52, fontSize: 24, sub: 'Backend crashed!' });
      b.sp.position.set(srvX + 0.55, 3.85, -1.15); fxDispose.push(b.tex, b.mat); fxGrp.add(b.sp);
      const puffGeo = new THREE.SphereGeometry(0.28, 12, 10);
      const puffMat = new THREE.MeshStandardMaterial({ color: 0x64748b, emissive: 0xef4444, emissiveIntensity: 0.25, transparent: true, opacity: 0.72, roughness: 0.9 });
      fxDispose.push(puffGeo, puffMat);
      for (let i = 0; i < 6; i++) {
        const p = new THREE.Mesh(puffGeo, puffMat);
        p.position.set(srvX + 0.55 + (i % 3 - 1) * 0.25, 2.85 + i * 0.22, -1.15);
        p.userData.phase = i * 1.1;
        fxGrp.add(p); smokePuffs.push(p);
      }
    }
  }

  /* ==================== FLIGHT STATE MACHINE ==================== */
  let flight = {
    active: false, t: 0, dur: 1.55, blocked: false, cached: false, writeVerb: false,
    reqTag: 'GET →', resTag: '200 OK', verbCol: VERB_COLOR.GET, resCol: VERB_COLOR.OK,
    deliveredFired: false, arrivedFired: false, cacheStored: false,
  };

  function setStatusLights(hex) {
    srvLedMat.color.setHex(hex); srvLedMat.emissive.setHex(hex);
    beaconMat.color.setHex(hex); beaconMat.emissive.setHex(hex);
    srvRingMat.color.setHex(hex);
    srvLight.color.setHex(hex);
  }

  function dispatch({ kind = 'overview', verb = 'GET', status = 200, blocked = false, cached = false, onArrive } = {}) {
    buildOverlay(kind);
    const vCol = VERB_COLOR[verb] || VERB_COLOR.GET;
    const rCol = status >= 500 ? VERB_COLOR.CRASH
      : (status === 404 ? VERB_COLOR.NOTFOUND
        : (status === 401 ? VERB_COLOR.UNAUTH
          : (status === 204 ? VERB_COLOR.NO_CONTENT
            : (status === 201 ? VERB_COLOR.CREATED : VERB_COLOR.OK))));
    const writeVerb = verb === 'POST' || verb === 'PUT' || verb === 'PATCH' || verb === 'DELETE';

    droneLedMat.color.setHex(vCol); droneLedMat.emissive.setHex(vCol);
    parcelMat.color.setHex(vCol); parcelMat.emissive.setHex(vCol);
    droneLight.color.setHex(vCol);
    setDroneTag(cached ? 'CACHE HIT ⚡' : `${verb} →`, cached ? 0x4ade80 : vCol);
    setStatusLights(0x38bdf8);

    if (cached) paintCache('hit');
    else if (writeVerb) paintCache('invalid');
    else if (kind === 'overview' || kind === 'crud' || kind === 'params') paintCache('miss');
    else paintCache(cacheWarm ? 'warm' : 'empty');

    flight = {
      active: true, t: 0, dur: cached ? 0.85 : 1.75, blocked, cached, writeVerb,
      reqTag: `${verb} →`, resTag: `${status}`, verbCol: vCol, resCol: rCol,
      arrivedFired: false, deliveredFired: false, cacheStored: false, onArrive,
    };
    onPhase?.({ phase: 'sending', status });
    renderer.render(scene, cam);
  }

  // Initial state
  setOrders([
    { id: 101, item: 'Espresso', status: 'done' },
    { id: 102, item: 'Latte', status: 'done' },
  ]);
  buildOverlay('overview');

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
    rotors.forEach((b) => { b.rotation.y += dt * 32; });

    smokePuffs.forEach((p) => {
      const cyc = (elapsed * 0.8 + p.userData.phase) % 1.8;
      p.position.y = 2.85 + cyc * 1.15;
      const s = 0.7 + cyc * 0.55;
      p.scale.set(s, s, s);
    });

    if (cachePulse > 0) {
      cachePulse = Math.max(0, cachePulse - dt * 1.6);
      cacheBeamMat.opacity = cachePulse * 0.82;
    }

    if (flight.active) {
      flight.t += dt;
      const p = Math.min(1, flight.t / flight.dur);
      const maxX = flight.cached ? cacheX : (flight.blocked ? -0.35 : 2.85);
      if (p < 0.5) {
        const u = p * 2;
        const ease = u * u * (3 - 2 * u);
        drone.position.x = -3.0 + (maxX + 3.0) * ease;
        drone.position.y = 1.55 + Math.sin(u * Math.PI) * 0.55;
        drone.rotation.z = -0.18 * Math.sin(u * Math.PI);
      } else {
        if (!flight.arrivedFired) {
          flight.arrivedFired = true;
          if (!flight.cached) {
            setStatusLights(flight.resCol);
          } else {
            paintCache('hit');
          }
          droneLedMat.color.setHex(flight.resCol); droneLedMat.emissive.setHex(flight.resCol);
          parcelMat.color.setHex(flight.resCol); parcelMat.emissive.setHex(flight.resCol);
          droneLight.color.setHex(flight.cached ? 0x4ade80 : flight.resCol);
          setDroneTag(flight.cached ? '← 200 CACHE!' : `← ${flight.resTag}`, flight.cached ? 0x4ade80 : flight.resCol);
          flight.onArrive?.();
          onPhase?.({ phase: 'returning', status: Number(flight.resTag) || 200 });
        }
        const u = (p - 0.5) * 2;
        const ease = u * u * (3 - 2 * u);
        drone.position.x = maxX + (-3.0 - maxX) * ease;
        drone.position.y = 1.55 + Math.sin(u * Math.PI) * 0.45;
        drone.rotation.z = 0.16 * Math.sin(u * Math.PI);
        // Populate cache memory when a successful GET passes back over the cache node!
        if (!flight.cached && !flight.writeVerb && !flight.blocked && !flight.cacheStored && flight.resTag === '200' && drone.position.x <= cacheX + 0.15) {
          flight.cacheStored = true;
          paintCache('warm');
          cachePulse = 0.9;
        }
      }
      if (p >= 1) {
        flight.active = false;
        drone.rotation.z = 0;
        if (!flight.deliveredFired) {
          flight.deliveredFired = true;
          setDroneTag(flight.cached ? 'CACHED ⚡' : `${flight.resTag} ✓`, flight.resCol);
          onPhase?.({ phase: 'done', status: Number(flight.resTag) || 200 });
        }
      }
    } else {
      drone.position.y = 1.55 + Math.sin(elapsed * 2.4) * 0.08;
      drone.rotation.z = Math.sin(elapsed * 1.4) * 0.025;
    }

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  renderer.render(scene, cam);
  rafId = requestAnimationFrame(loop);

  return {
    dispatch,
    setOrders,
    resetCam() { cam.position.set(0.0, 4.35, 11.4); controls.target.set(0, 1.0, 0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      clearGrp(dbGrp, dbDispose);
      clearGrp(fxGrp, fxDispose);
      tagTex?.dispose(); tagMat?.dispose();
      cacheLblTex?.dispose(); cacheLblMat?.dispose();
      staticDispose.forEach((d) => d.dispose?.());
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
