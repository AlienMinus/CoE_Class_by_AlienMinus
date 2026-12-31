import * as THREE from 'three';

const BAGS_DATA = [
  { val: '42',    kind: 'suitcase',  label: '"42"' },
  { val: '3.9',   kind: 'backpack',  label: '"3.9"' },
  { val: '-7',    kind: 'briefcase', label: '"-7"' },
  { val: 'hello', kind: 'tote',      label: '"hello"' },
  { val: '0',     kind: 'pouch',     label: '"0"' },
  { val: '',      kind: 'duffle',    label: '""' },
  { val: 'True',  kind: 'carton',    label: '"True"' },
  { val: '99',    kind: 'trunk',     label: '"99"' }
];

function makeCanvasTex(w, h, drawFn, repeatX = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(repeatX, 1); }
  return t;
}

function makeBadgeSprite(text, { border = '#facc15', textCol = '#fef08a', sub = '' } = {}) {
  const tex = makeCanvasTex(256, sub ? 96 : 72, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(7, 14, 28, 0.92)';
    ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.font = '800 34px monospace';
    ctx.fillStyle = textCol;
    ctx.fillText(String(text).slice(0, 12), w / 2, sub ? 44 : 47);
    if (sub) {
      ctx.font = '700 20px monospace';
      ctx.fillStyle = border;
      ctx.fillText(sub.slice(0, 16), w / 2, 76);
    }
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(sub ? 1.55 : 1.12, sub ? 0.58 : 0.34, 1);
  sp.renderOrder = 15;
  return { sp, tex };
}

/** Builds 8 distinct sculpted 3D carry bag / luggage meshes (zero emojis!) */
function buildLuggageMesh(kind) {
  const g = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.9 });

  if (kind === 'suitcase') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.92, 0.4), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.32, metalness: 0.22 }));
    body.position.y = 0.54; body.castShadow = true; g.add(body);
    [-0.18, 0, 0.18].forEach((rx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.43), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34 }));
      rib.position.set(rx, 0.54, 0); g.add(rib);
    });
    [-0.14, 0.14].forEach((hx) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), metalMat);
      bar.position.set(hx, 1.18, 0); g.add(bar);
    });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.07), handleMat);
    grip.position.set(0, 1.36, 0); g.add(grip);
    [[-0.26, -0.12], [0.26, -0.12], [-0.26, 0.12], [0.26, 0.12]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10), handleMat);
      wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.07, wz); g.add(wh);
    });
  } else if (kind === 'backpack') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.84, 0.38), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.62, metalness: 0.06 }));
    body.position.y = 0.44; body.castShadow = true; g.add(body);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.38, 14, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.62 }));
    top.rotation.z = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.y = 0.84; g.add(top);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.14), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
    pocket.position.set(0, 0.32, 0.24); g.add(pocket);
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.026, 0.04), metalMat);
    zip.position.set(0, 0.47, 0.31); g.add(zip);
  } else if (kind === 'briefcase') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 0.24), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.36, metalness: 0.18 }));
    body.position.y = 0.34; body.castShadow = true; g.add(body);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 16, Math.PI), handleMat);
    handle.position.set(0, 0.66, 0); g.add(handle);
    [-0.22, 0.22].forEach((lx) => {
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.28), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.22 }));
      clasp.position.set(lx, 0.62, 0); g.add(clasp);
    });
  } else if (kind === 'tote') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.78, 4), new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.56, metalness: 0.06 }));
    body.rotation.y = Math.PI / 4; body.scale.set(1.1, 1, 0.64); body.position.y = 0.4; body.castShadow = true; g.add(body);
    [-0.12, 0.12].forEach((sz) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xfecdd3, roughness: 0.48 }));
      strap.position.set(0, 0.79, sz); g.add(strap);
    });
  } else if (kind === 'pouch') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.4, metalness: 0.18 }));
    body.scale.set(1.24, 0.82, 0.72); body.position.y = 0.28; body.castShadow = true; g.add(body);
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 }));
    clasp.position.set(0, 0.56, 0); g.add(clasp);
  } else if (kind === 'duffle') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.92, 16), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, metalness: 0.08 }));
    body.rotation.z = Math.PI / 2; body.position.y = 0.3; body.castShadow = true; g.add(body);
    [-0.22, 0.22].forEach((sx) => {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.028, 8, 18), handleMat);
      band.rotation.y = Math.PI / 2; band.position.set(sx, 0.3, 0); g.add(band);
    });
  } else if (kind === 'carton') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.64), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8, metalness: 0.04 }));
    box.position.y = 0.35; box.castShadow = true; g.add(box);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.03, 0.14), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
    tape.position.set(0, 0.695, 0); g.add(tape);
    const lbl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
    lbl.position.set(0.12, 0.4, 0.33); g.add(lbl);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.6, 0.58), new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.36, metalness: 0.52 }));
    box.position.y = 0.31; box.castShadow = true; g.add(box);
    [-0.34, 0, 0.34].forEach((bx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.6), metalMat);
      strap.position.set(bx, 0.31, 0); g.add(strap);
    });
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.62), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 }));
    latch.position.set(0, 0.46, 0); g.add(latch);
  }
  return g;
}

export function mountBaggageScanner(container, { computeCast, onScanState } = {}) {
  const width = Math.max(container.clientWidth || 860, 320);
  const height = Math.max(container.clientHeight || 320, 220);
  const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    container.innerHTML = '<div class="mono" style="padding:24px; color:#fca5a5;">WebGL unavailable for 3D scanner.</div>';
    return { setMode() {}, resetAll() {}, dispose() {} };
  }

  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1a30);
  scene.fog = new THREE.FogExp2(0x0d1a30, 0.022);

  // Quick offline procedural studio environment map so metals, glass & handles gleam realistically
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 256; envCanvas.height = 128;
  const eCtx = envCanvas.getContext('2d');
  const eg = eCtx.createLinearGradient(0, 0, 0, 128);
  eg.addColorStop(0, '#c7e2ff');
  eg.addColorStop(0.45, '#3b5b8c');
  eg.addColorStop(0.55, '#1e293b');
  eg.addColorStop(1, '#0f172a');
  eCtx.fillStyle = eg; eCtx.fillRect(0, 0, 256, 128);
  eCtx.fillStyle = '#fff8e1'; eCtx.fillRect(36, 18, 60, 22);
  eCtx.fillStyle = '#bae6fd'; eCtx.fillRect(156, 22, 68, 20);
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envTex);
  scene.environment = envRT.texture;
  envTex.dispose();
  pmrem.dispose();

  // Clean wide-elevated angle showing the 8-bag rack AND the X-ray scanner straddling the mid-conveyor
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.2, 60);
  camera.position.set(0.4, 3.15, 11.8);
  camera.lookAt(0, 1.38, 0.0);

  // Balanced 4-point station checkpoint lighting rig (zero crushed blacks or blown highlights!)
  scene.add(new THREE.HemisphereLight(0xdcebff, 0x263449, 1.15));

  const key = new THREE.DirectionalLight(0xfff1d0, 2.25);
  key.position.set(-5.5, 10, 8.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x93c5fd, 1.15);
  fill.position.set(7.5, 5.5, 7.0);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0x7dd3fc, 1.35);
  rim.position.set(2, 6.5, -8.5);
  scene.add(rim);

  // Dedicated warm shelf lights so all 8 actual 3D bags pop vividly on the overhead rack
  [-3.2, 3.2].forEach((lx) => {
    const shelfLight = new THREE.PointLight(0xfff0cc, 14, 15, 1.6);
    shelfLight.position.set(lx, 5.4, -1.2);
    scene.add(shelfLight);
  });

  // Soft warm exit reveal light illuminating scanned luggage on the right belt
  const exitLight = new THREE.PointLight(0xffe9be, 10, 12, 1.8);
  exitLight.position.set(3.8, 2.6, 2.2);
  scene.add(exitLight);

  // Wet tiled station floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 18),
    new THREE.MeshStandardMaterial({ color: 0x16243d, roughness: 0.42, metalness: 0.22 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.82;
  floor.receiveShadow = true;
  scene.add(floor);

  /* ==================== 1. BACK 3D LUGGAGE SHELF HOLDING ALL 8 ACTUAL 3D BAGS ==================== */
  const shelfY = 2.65;
  const shelfZ = -2.3;
  const shelfDeck = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.16, 1.65),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 })
  );
  shelfDeck.position.set(0, shelfY - 0.08, shelfZ);
  shelfDeck.receiveShadow = true;
  scene.add(shelfDeck);
  [-5.5, 5.5].forEach((px) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, shelfY + 0.78, 0.18), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 }));
    leg.position.set(px, (shelfY - 0.82) / 2, shelfZ - 0.55);
    scene.add(leg);
  });

  /* ==================== 2. CONVEYOR BELT & DROP-ZONE GLOW ==================== */
  const beltTex = makeCanvasTex(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#141d2e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2c3d59';
    for (let x = 0; x < w; x += 48) ctx.fillRect(x, 0, 18, h);
  }, 6);
  const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.68, metalness: 0.16 });
  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.18, 1.65), beltMat);
  beltMesh.position.set(0, -0.09, 0.65);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.82, roughness: 0.28 });
  [-0.18, 1.48].forEach((z) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(10.75, 0.24, 0.1), railMat);
    r.position.set(0, -0.06, z); scene.add(r);
  });
  [-4.9, 0, 4.9].forEach((lx) => {
    [-0.08, 1.38].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.14), railMat);
      leg.position.set(lx, -0.45, lz); scene.add(leg);
    });
  });

  // Left glowing drop target indicator pad sitting on conveyor belt
  const dropPadMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22 });
  const dropPad = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.48), dropPadMat);
  dropPad.rotation.x = -Math.PI / 2;
  dropPad.position.set(-3.7, 0.015, 0.65);
  scene.add(dropPad);

  /* ==================== 3. STRADDLING CUTAWAY 3D X-RAY SCANNER AT MID-CONVEYOR ==================== */
  const hazardTex = makeCanvasTex(256, 32, (ctx, w, h) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    for (let x = -32; x < w + 32; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 16, 0); ctx.lineTo(x + 30, 0); ctx.lineTo(x + 14, h); ctx.fill();
    }
  }, 2);
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.62, roughness: 0.3 });
  const trimSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.24 });
  const scanner = new THREE.Group();
  scanner.position.set(0, 0, 0.65);

  // Heavy top machine deck spanning cleanly over both rails
  const topBlock = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.38, 2.08), housingMat);
  topBlock.position.set(0, 1.88, 0); topBlock.castShadow = true; scanner.add(topBlock);

  // Lower solid plinth feet gripping right onto the steel conveyor side rails (front & back!)
  [-0.95, 0.95].forEach((zOff) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.22, 0.2), housingMat);
    foot.position.set(0, 0.04, zOff); scanner.add(foot);
  });

  // 4 solid corner arch columns framing the left & right open tunnel mouths
  [-1.3, 1.3].forEach((xOff) => {
    [-0.95, 0.95].forEach((zOff) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.84, 0.2), trimSteelMat);
      col.position.set(xOff, 0.92, zOff); col.castShadow = true; scanner.add(col);
    });
  });

  // Solid rear tunnel wall (back side only, facing away from camera)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.72, 0.14), housingMat);
  backWall.position.set(0, 0.86, -0.94); scanner.add(backWall);

  // Bright clear cutaway front viewing window (depthWrite: false so bags inside stay 100% visible!)
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 1.56, 0.04),
    new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.14, roughness: 0.06, metalness: 0.1, depthWrite: false })
  );
  frontGlass.position.set(0, 0.88, 0.95);
  frontGlass.renderOrder = 8;
  scanner.add(frontGlass);

  // Left & right hazard chevrons framing both entry & exit mouths + top front trim
  const hazMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.38 });
  const hazFront = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.14, 0.1), hazMat);
  hazFront.position.set(0, 1.7, 1.04); scanner.add(hazFront);
  const hazBack = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.14, 0.1), hazMat);
  hazBack.position.set(0, 1.7, -1.04); scanner.add(hazBack);

  // Hanging semi-transparent rubber lead curtains at BOTH entry & exit mouths
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, transparent: true, opacity: 0.45, depthWrite: false });
  [-1.28, 1.28].forEach((cx) => {
    for (let i = -2; i <= 2; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.52, 0.28), curtainMat);
      strip.position.set(cx, 0.84, i * 0.31);
      scanner.add(strip);
    }
  });

  // Glowing inner archway LED strip inside top of tunnel so moving bags glow brightly inside!
  const archLed = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.06, 1.5),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
  );
  archLed.position.set(0, 1.66, 0); scanner.add(archLed);

  // Vertical cyan X-ray laser sheet sweeping inside the tunnel
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.62), laserMat);
  laser.rotation.y = Math.PI / 2;
  laser.position.set(0, 0.86, 0);
  laser.renderOrder = 6;
  scanner.add(laser);

  const beaconMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.4, roughness: 0.18 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 14), beaconMat);
  beacon.position.set(1.0, 2.18, 0.62); scanner.add(beacon);

  const scanLight = new THREE.PointLight(0x38bdf8, 4.5, 6.5);
  scanLight.position.set(0, 1.15, 0.0); scanner.add(scanLight);

  // Live Canvas Monitor mounted on top of tunnel
  const monCanvas = document.createElement('canvas');
  monCanvas.width = 256; monCanvas.height = 96;
  const monCtx = monCanvas.getContext('2d');
  const monTex = new THREE.CanvasTexture(monCanvas);
  monTex.colorSpace = THREE.SRGBColorSpace;
  function drawMonitor(modeText, statusText, statusColor = '#4ade80') {
    monCtx.fillStyle = '#050b16'; monCtx.fillRect(0, 0, 256, 96);
    monCtx.strokeStyle = '#38bdf8'; monCtx.lineWidth = 5; monCtx.strokeRect(4, 4, 248, 88);
    monCtx.textAlign = 'center';
    monCtx.font = '800 32px monospace'; monCtx.fillStyle = '#facc15'; monCtx.fillText(modeText, 128, 44);
    monCtx.font = '700 20px monospace'; monCtx.fillStyle = statusColor; monCtx.fillText(statusText, 128, 76);
    monTex.needsUpdate = true;
  }
  drawMonitor('int(x)', 'READY');
  const monitor = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.66, 0.14), [housingMat, housingMat, housingMat, housingMat, new THREE.MeshBasicMaterial({ map: monTex }), housingMat]);
  monitor.position.set(-0.2, 2.38, 0.72);
  scanner.add(monitor);
  scene.add(scanner);

  /* ==================== 4. SPAWN ALL 8 DRAGGABLE 3D BAGS WITH LABELS ==================== */
  const bagEntries = [];
  const pickMeshes = [];
  const outSlots = [2.45, 3.65, 4.85, 2.95, 4.15, 2.45, 3.65, 4.85];

  BAGS_DATA.forEach((data, idx) => {
    const group = buildLuggageMesh(data.kind);
    const homePos = new THREE.Vector3(-4.9 + idx * 1.4, shelfY, shelfZ);
    group.position.copy(homePos);

    const { sp: badge, tex: badgeTex } = makeBadgeSprite(data.label);
    badge.position.set(0, data.kind === 'suitcase' ? 1.62 : 1.24, 0);
    group.add(badge);

    const entry = {
      idx,
      data,
      group,
      homePos,
      badge,
      badgeTex,
      state: 'shelf', // 'shelf' | 'dragging' | 'entering' | 'scanning' | 'exiting' | 'done'
      t: 0,
      exitX: outSlots[idx % outSlots.length],
      scanResult: null
    };
    group.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.bagEntry = entry;
        pickMeshes.push(ch);
      }
    });
    scene.add(group);
    bagEntries.push(entry);
  });

  function updateBagBadge(entry, text, border, sub) {
    entry.group.remove(entry.badge);
    entry.badgeTex.dispose();
    entry.badge.material.dispose();
    const next = makeBadgeSprite(text, { border, textCol: '#fef08a', sub });
    next.sp.position.set(0, entry.data.kind === 'suitcase' ? 1.62 : 1.24, 0);
    entry.group.add(next.sp);
    entry.badge = next.sp;
    entry.badgeTex = next.tex;
  }

  let mode = 'int';
  let activeScan = null;
  let dragging = null;
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.65);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitPoint = new THREE.Vector3();
  let startScreenX = 0, startScreenY = 0;

  function setPointer(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }

  function startScan(entry) {
    if (activeScan) {
      // Push previous active bag straight out if user rushes
      activeScan.group.position.set(activeScan.exitX, 0, 0.65);
      activeScan.state = 'done';
    }
    activeScan = entry;
    entry.state = 'entering';
    entry.t = 0;
    entry.group.position.set(-3.75, 0, 0.65);
    entry.scanResult = computeCast ? computeCast(entry.data.val, mode) : { ok: true, label: entry.data.label, sub: mode };

    beaconMat.color.setHex(0x38bdf8);
    beaconMat.emissive.setHex(0x38bdf8);
    drawMonitor(`${mode}(x)`, 'SCANNING...', '#38bdf8');
    onScanState?.({ phase: 'scanning', val: entry.data.val, mode, res: entry.scanResult });
  }

  renderer.domElement.addEventListener('pointerdown', (e) => {
    setPointer(e);
    const hits = raycaster.intersectObjects(pickMeshes, false);
    if (!hits.length) return;
    const entry = hits[0].object.userData.bagEntry;
    if (!entry || entry.state === 'entering' || entry.state === 'scanning' || entry.state === 'exiting') return;
    dragging = entry;
    startScreenX = e.clientX;
    startScreenY = e.clientY;
    entry.state = 'dragging';
    renderer.domElement.style.cursor = 'grabbing';
  });

  function onWinMove(e) {
    if (!dragging) {
      setPointer(e);
      const hits = raycaster.intersectObjects(pickMeshes, false);
      renderer.domElement.style.cursor = hits.length ? 'grab' : 'default';
      return;
    }
    setPointer(e);
    if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
      dragging.group.position.set(
        Math.max(-5.2, Math.min(0.4, hitPoint.x)),
        Math.max(0.05, Math.min(3.5, hitPoint.y - 0.35)),
        0.65
      );
      const overLeftBelt = hitPoint.x < -0.6 && hitPoint.y < 2.2;
      dropPadMat.opacity = overLeftBelt ? 0.52 : 0.22;
    }
  }

  function onWinUp(e) {
    if (!dragging) return;
    const entry = dragging;
    dragging = null;
    renderer.domElement.style.cursor = 'default';
    dropPadMat.opacity = 0.22;

    const moved = Math.hypot(e.clientX - startScreenX, e.clientY - startScreenY);
    if (moved < 6 || (entry.group.position.x < -0.6 && entry.group.position.y < 2.2)) {
      startScan(entry);
    } else {
      entry.group.position.copy(entry.homePos);
      entry.state = 'shelf';
    }
  }

  window.addEventListener('pointermove', onWinMove);
  window.addEventListener('pointerup', onWinUp);

  function setMode(castMode) {
    mode = castMode;
    drawMonitor(`${mode}(x)`, 'READY', '#4ade80');
  }

  function resetAll() {
    activeScan = null;
    bagEntries.forEach((entry) => {
      entry.state = 'shelf';
      entry.group.position.copy(entry.homePos);
      entry.group.rotation.set(0, 0, 0);
      entry.scanResult = null;
      updateBagBadge(entry, entry.data.label, '#facc15', '');
    });
    beaconMat.color.setHex(0x22c55e);
    beaconMat.emissive.setHex(0x22c55e);
    laserMat.color.setHex(0x38bdf8);
    drawMonitor(`${mode}(x)`, 'READY', '#4ade80');
    onScanState?.({ phase: 'reset', mode });
  }

  const ro = new ResizeObserver((entries) => {
    for (const ent of entries) {
      const w = Math.max(ent.contentRect.width, 120);
      const h = Math.max(ent.contentRect.height, 100);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
  });
  ro.observe(container);

  const clock = new THREE.Clock();
  let rafId = null;
  let disposed = false;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (activeScan) {
      const e = activeScan;
      if (e.state === 'entering') {
        beltTex.offset.x -= dt * 1.45;
        e.t += dt;
        const u = Math.min(1, e.t / 0.65);
        e.group.position.x = -3.75 + u * 3.75;
        laserMat.opacity = 0.28 + u * 0.45;
        if (u >= 1) { e.state = 'scanning'; e.t = 0; }
      } else if (e.state === 'scanning') {
        beltTex.offset.x -= dt * 1.45;
        e.t += dt;
        laser.position.x = Math.sin(e.t * 11) * 0.72;
        laserMat.opacity = 0.55 + Math.sin(e.t * 28) * 0.35;
        if (e.t >= 0.62) {
          const r = e.scanResult;
          beaconMat.color.setHex(r.ok ? 0x22c55e : 0xef4444);
          beaconMat.emissive.setHex(r.ok ? 0x22c55e : 0xef4444);
          laserMat.color.setHex(r.ok ? 0x38bdf8 : 0xef4444);
          drawMonitor(`${mode}(x)`, r.ok ? 'CLEAR ✓' : 'VALUE ERROR!', r.ok ? '#4ade80' : '#f87171');
          // Keep EXACT same 3D luggage & reveal scan result directly above it as it exits!
          updateBagBadge(e, r.label, r.ok ? '#22c55e' : '#ef4444', r.ok ? `${mode} CLEAR` : 'VALUE ERROR');
          onScanState?.({ phase: 'revealed', val: e.data.val, mode, res: r });
          e.state = 'exiting';
          e.t = 0;
        }
      } else if (e.state === 'exiting') {
        beltTex.offset.x -= dt * 1.45;
        e.t += dt;
        const u = Math.min(1, e.t / 0.65);
        const ease = 1 - Math.pow(1 - u, 3);
        e.group.position.x = ease * e.exitX;
        laserMat.opacity = (1 - u) * 0.45;
        if (u >= 1) {
          // Stays cleanly OUT on the right side of the belt! Never snaps back left!
          e.state = 'done';
          activeScan = null;
          laserMat.color.setHex(0x38bdf8);
          laserMat.opacity = 0.16;
        }
      }
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    setMode,
    resetAll,
    dispose() {
      disposed = true;
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  };
}
