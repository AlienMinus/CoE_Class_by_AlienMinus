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
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.00, '#fef3c7');
    g.addColorStop(0.18, '#0f172a');
    g.addColorStop(0.49, '#334155');
    g.addColorStop(0.51, '#090e1a');
    g.addColorStop(1.00, '#04070e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fff7ed'; ctx.fillRect(36, 16, 190, 24);
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(280, 18, 190, 22);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(16, 114, 180, 10);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(310, 114, 180, 10);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeWoodFloorTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#1f1814'; ctx.fillRect(0, 0, w, h);
    const plankH = 64;
    for (let y = 0; y < h; y += plankH) {
      const shade = 28 + ((y / plankH) % 3) * 7;
      ctx.fillStyle = `rgb(${shade + 14},${shade + 6},${shade})`;
      ctx.fillRect(0, y + 1, w, plankH - 2);
      // Subtle wood grain lines
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = g % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,214,165,0.04)';
        ctx.fillRect(0, y + 3 + g * 3.3, w, 1.4);
      }
      const jointX = ((y / plankH) * 180) % w;
      ctx.fillStyle = '#0c0907'; ctx.fillRect(jointX, y, 3, plankH);
    }
  }, { rx: 3, ry: 3 });
}

function makeSteelTex(baseHex) {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, w, 1.2);
    }
  }, { rx: 1, ry: 2 });
}

function makeLabelPlateTex(title, sub, color) {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 42px "JetBrains Mono", monospace'; ctx.fillStyle = '#f8fafc';
    ctx.fillText(title, w / 2, 64);
    ctx.font = '700 26px "JetBrains Mono", monospace'; ctx.fillStyle = color;
    ctx.fillText(sub, w / 2, 114);
  });
}

function makeMemberCardTex(m) {
  const isAct = m.active === 'yes';
  const accent = isAct ? '#22c55e' : '#f43f5e';
  return makeTex(256, 164, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, isAct ? '#0b2920' : '#33101a');
    g.addColorStop(1, '#090e1a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // Border & top band
    ctx.strokeStyle = accent; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 28);
    ctx.font = '800 15px "JetBrains Mono", monospace'; ctx.fillStyle = '#05080f';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('GYM PASS · ' + (isAct ? 'ACTIVE' : 'EXPIRED'), 12, 14);
    // Gold EMV chip graphic
    ctx.fillStyle = '#eab308'; ctx.fillRect(16, 48, 34, 26);
    ctx.strokeStyle = '#713f12'; ctx.lineWidth = 2; ctx.strokeRect(16, 48, 34, 26);
    // Member ID & Join Date
    ctx.font = '900 32px "JetBrains Mono", monospace'; ctx.fillStyle = '#f8fafc';
    ctx.fillText(`#${m.id}`, 62, 63);
    ctx.font = '600 16px "JetBrains Mono", monospace'; ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`JOINED: ${m.joined}`, 16, 108);
    // Stamp pill
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.fillStyle = accent; ctx.textAlign = 'right';
    ctx.fillText(isAct ? 'active="yes"' : 'active="no"', w - 14, 138);
  });
}

function buildCabinet({ x, title, sub, bodyHex, accentHex, steelMat, chromeMat, disposables }) {
  const grp = new THREE.Group(); grp.position.set(x, 0, 0);
  const bodyTex = makeSteelTex(bodyHex); disposables.push(bodyTex);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: bodyTex, bumpMap: bodyTex, bumpScale: 0.006,
    roughness: 0.28, metalness: 0.72, clearcoat: 0.55, clearcoatRoughness: 0.14, envMapIntensity: 1.7,
  });
  disposables.push(bodyMat);

  // Heavy steel cabinet shell (open-topped drawer well for cards!)
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 1.88), chromeMat);
  base.position.y = 0.11; base.castShadow = true; base.receiveShadow = true; grp.add(base);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.90, 0.18), bodyMat);
  back.position.set(0, 1.15, -0.85); back.castShadow = true; grp.add(back);
  [-1.08, 1.08].forEach((sx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.90, 1.88), bodyMat);
    wall.position.set(sx, 1.15, 0); wall.castShadow = true; grp.add(wall);
  });
  const lowerFace = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.88, 1.72), bodyMat);
  lowerFace.position.set(0, 0.65, -0.02); grp.add(lowerFace);

  // Lower decorative drawer handle
  const botHandle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.10), chromeMat);
  botHandle.position.set(0, 0.72, 0.90); grp.add(botHandle);

  // Top label sign mounted above cabinet
  const lblTex = makeLabelPlateTex(title, sub, '#' + accentHex.toString(16).padStart(6, '0'));
  disposables.push(lblTex);
  const lblMat = new THREE.MeshBasicMaterial({ map: lblTex }); disposables.push(lblMat);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.62, 0.10), lblMat);
  sign.position.set(0, 2.52, -0.35); grp.add(sign);
  [-0.7, 0.7].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), chromeMat);
    post.position.set(px, 2.18, -0.35); grp.add(post);
  });

  // Animated sliding upper drawer (holds vertical membership cards!)
  const drawer = new THREE.Group(); drawer.position.set(0, 1.48, 0);
  const dFloor = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 1.56), steelMat);
  dFloor.position.y = -0.34; drawer.add(dFloor);
  [-0.94, 0.94].forEach((dx) => {
    const dSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.56), steelMat);
    dSide.position.set(dx, -0.08, 0); drawer.add(dSide);
  });
  const dFront = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.76, 0.12), bodyMat);
  dFront.position.set(0, -0.04, 0.82); dFront.castShadow = true; drawer.add(dFront);
  const dHandle = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.065, 0.11), chromeMat);
  dHandle.position.set(0, 0.10, 0.92); drawer.add(dHandle);
  // LED lock status bar on front of drawer
  const ledMat = new THREE.MeshBasicMaterial({ color: accentHex }); disposables.push(ledMat);
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.055, 0.04), ledMat);
  ledBar.position.set(0, 0.28, 0.89); drawer.add(ledBar);
  grp.add(drawer);

  // Articulated brass padlock perched on front rim
  const lockGrp = new THREE.Group(); lockGrp.position.set(0.76, 2.02, 0.82);
  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.94 }),
  );
  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.022, 10, 20, Math.PI),
    chromeMat,
  );
  shackle.position.set(0, 0.14, 0);
  lockGrp.add(lockBody, shackle);
  grp.add(lockGrp);

  return { group: grp, drawer, ledMat, shackle, lockBody };
}

/* ==================== MAIN 3D GYM FILING ROOM ==================== */
export function mountFilingRoom3D(host, members = [], { onState } = {}) {
  const noop = { runSort() {}, stepNext() {}, triggerError() {}, reset() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — File I/O panel still active.</div>';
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
  scene.background = new THREE.Color(0x09101f);

  const cam = new THREE.PerspectiveCamera(39, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 4.3, 9.8);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 1.45, 0.2);
  controls.minDistance = 5.2; controls.maxDistance = 17;
  controls.maxPolarAngle = Math.PI * 0.48;

  // 6-point studio lighting rig
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.0));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.5);
  key.position.set(5, 9, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const fillL = new THREE.DirectionalLight(0x4ade80, 1.1); fillL.position.set(-7, 4, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0xfb7185, 1.05); fillR.position.set(7, 4, 4); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(0, 6, -7); scene.add(rim);

  const disposables = [];
  const woodTex = makeWoodFloorTex(); disposables.push(woodTex);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(11.6, 0.24, 6.8),
    new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: 0.44, metalness: 0.08, clearcoat: 0.35 }),
  );
  floor.position.y = -0.12; floor.receiveShadow = true; scene.add(floor);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.96 });
  disposables.push(steelMat, chromeMat);

  // Two Automated Filing Cabinets: currentMem.txt (Left) & exMem.txt (Right)
  const cabActive = buildCabinet({ x: -2.95, title: 'currentMem.txt', sub: 'MODE: r+ (ACTIVE)', bodyHex: '#124e38', accentHex: 0x22c55e, steelMat, chromeMat, disposables });
  const cabArchive = buildCabinet({ x: 2.95, title: 'exMem.txt', sub: 'MODE: a+ (ARCHIVE)', bodyHex: '#5c1828', accentHex: 0xf43f5e, steelMat, chromeMat, disposables });
  scene.add(cabActive.group, cabArchive.group);

  // Center Optical Card Scanner Bridge
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.15, 1.45), new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.38, metalness: 0.6 }));
  desk.position.set(0, 0.575, 0); desk.castShadow = true; desk.receiveShadow = true; scene.add(desk);
  const scanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
  const scanArch = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 12, 32, Math.PI), chromeMat);
  scanArch.position.set(0, 1.25, 0); scene.add(scanArch);
  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.06), scanMat);
  scanBeam.position.set(0, 1.32, 0); scene.add(scanBeam);

  // Spark particle pool for scan check / error crash
  const SPARK_COUNT = 36;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
  const sparkLife = new Float32Array(SPARK_COUNT);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xfacc15, size: 0.14, transparent: true, opacity: 0.95 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparks);
  let sparkIdx = 0;
  function emit(x, y, z, colorHex, n = 10) {
    sparkMat.color.setHex(colorHex);
    for (let i = 0; i < n; i++) {
      const id = sparkIdx % SPARK_COUNT; sparkIdx++;
      sparkPos[id * 3] = x; sparkPos[id * 3 + 1] = y; sparkPos[id * 3 + 2] = z;
      sparkVel[id].set((Math.random() - 0.5) * 2.8, 1.4 + Math.random() * 2.2, (Math.random() - 0.5) * 2.2);
      sparkLife[id] = 0.6;
    }
  }

  // Create physical 3D membership cards
  const cardGeo = new THREE.BoxGeometry(1.26, 0.80, 0.04); disposables.push(cardGeo);
  const cards = members.map((m, i) => {
    const tex = makeMemberCardTex(m); disposables.push(tex);
    const mat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, metalness: 0.18, clearcoat: 0.85 });
    disposables.push(mat);
    const mesh = new THREE.Mesh(cardGeo, mat);
    mesh.castShadow = true;
    scene.add(mesh);
    return { m, mesh, i, loc: 'active', slot: i, anim: null };
  });

  let drawersOpen = false, unlocked = false, errorFlash = 0, autoQueue = [], nextStepIdx = 0, sorting = false, startTimer = 0;

  function placeCardsInstant() {
    let actSlot = 0, arcSlot = 0;
    cards.forEach((c) => {
      c.anim = null;
      if (c.loc === 'active') {
        c.slot = actSlot++;
        c.mesh.position.set(-2.95, 1.88, -0.52 + c.slot * 0.21);
        c.mesh.rotation.set(0, 0, 0);
      } else {
        c.slot = arcSlot++;
        c.mesh.position.set(2.95, 1.88, -0.52 + c.slot * 0.21);
        c.mesh.rotation.set(0, 0, 0);
      }
    });
  }

  function counts() {
    const act = cards.filter((c) => c.loc === 'active').length;
    const arc = cards.filter((c) => c.loc === 'archive').length;
    return { act, arc };
  }

  function notify(phase, msg, line) {
    const { act, arc } = counts();
    onState?.({ phase, msg, line, act, arc, locked: !unlocked });
  }

  function launchCard(card, onDone) {
    const isAct = card.m.active === 'yes';
    const actSlot = cards.filter((c) => c !== card && c.loc === 'active').length;
    const arcSlot = cards.filter((c) => c !== card && c.loc === 'archive').length;
    const start = card.mesh.position.clone();
    const mid = new THREE.Vector3(0, 1.72, 0.35);
    const slot = isAct ? actSlot : arcSlot;
    const end = isAct
      ? new THREE.Vector3(-2.95, 1.88, -0.52 + Math.min(slot, 5) * 0.21)
      : new THREE.Vector3(2.95, 1.88, -0.52 + Math.min(slot, 5) * 0.21);
    card.anim = { start, mid, end, slot: Math.min(slot, 5), t: 0, dur: 1.05, scanned: false, isAct, onDone };
    notify('scan', isAct ? `Checking #${card.m.id} → active="yes" → KEEP in currentMem.txt` : `Checking #${card.m.id} → active="no" → MOVE to exMem.txt!`, isAct ? 7 : 6);
  }

  function runSort() {
    reset();
    unlocked = true; drawersOpen = true; sorting = true;
    autoQueue = [...cards];
    notify('open', 'with open() UNLOCKED both cabinets — scanning members...', 1);
    const next = () => {
      if (dead) return;
      if (!autoQueue.length) {
        sorting = false;
        drawersOpen = false; unlocked = false;
        notify('done', 'cleanFiles() finished! with-block AUTO-LOCKED both cabinets!', 8);
        return;
      }
      const card = autoQueue.shift();
      launchCard(card, next);
    };
    startTimer = setTimeout(next, 350);
  }

  function stepNext() {
    if (sorting) return;
    if (!unlocked) { unlocked = true; drawersOpen = true; }
    if (nextStepIdx >= cards.length) {
      drawersOpen = false; unlocked = false; nextStepIdx = 0;
      notify('done', 'EOF reached — both cabinets AUTO-CLOSED & LOCKED!', 8);
      return;
    }
    const card = cards[nextStepIdx++];
    launchCard(card, () => {
      if (nextStepIdx >= cards.length) notify('scan', 'All cards checked! Click Step once more to exit with-block & lock.', 8);
    });
  }

  function triggerError() {
    clearTimeout(startTimer);
    autoQueue = []; sorting = false;
    errorFlash = 1.6;
    scanMat.color.setHex(0xf43f5e);
    emit(0, 1.55, 0.25, 0xf43f5e, 18);
    // The real magic of Python's `with open(...)` context manager: EVEN ON CRASH, both files close & lock!
    drawersOpen = false; unlocked = false;
    notify('err', '💥 ValueError mid-sort! Python with-block STILL auto-closed & LOCKED both files!', 8);
  }

  function reset() {
    clearTimeout(startTimer);
    autoQueue = []; sorting = false; nextStepIdx = 0;
    unlocked = false; drawersOpen = false; errorFlash = 0;
    cards.forEach((c) => { c.loc = 'active'; });
    placeCardsInstant();
    notify('idle', '6 member cards inside currentMem.txt — cabinets LOCKED.', 0);
  }

  const ro = new ResizeObserver(() => {
    const r = host.getBoundingClientRect?.() || {};
    const w = Math.max(240, Math.round(host.clientWidth || r.width || 500));
    const h = Math.max(180, Math.round(host.clientHeight || r.height || 280));
    cam.aspect = w / h; cam.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(host);

  let dead = false, rafId = 0, last = performance.now(), drawerAnim = 0, lockAnim = 0, elapsed = 0;
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    elapsed += dt;
    drawerAnim += ((drawersOpen ? 1 : 0) - drawerAnim) * Math.min(1, dt * 6);
    lockAnim += ((unlocked ? 1 : 0) - lockAnim) * Math.min(1, dt * 8);
    if (errorFlash > 0) errorFlash = Math.max(0, errorFlash - dt * 1.1);

    // Slide filing cabinet drawers open/closed + pop brass padlock shackle open/shut!
    cabActive.drawer.position.z = drawerAnim * 0.56;
    cabArchive.drawer.position.z = drawerAnim * 0.56;
    cabActive.shackle.position.y = 0.14 + lockAnim * 0.08;
    cabActive.shackle.rotation.y = lockAnim * 0.9;
    cabArchive.shackle.position.y = 0.14 + lockAnim * 0.08;
    cabArchive.shackle.rotation.y = lockAnim * 0.9;
    cabActive.ledMat.color.setHex(errorFlash > 0.2 ? 0xfacc15 : (unlocked ? 0x4ade80 : 0x166534));
    cabArchive.ledMat.color.setHex(errorFlash > 0.2 ? 0xf43f5e : (unlocked ? 0xfb7185 : 0x881337));
    scanMat.color.setHex(errorFlash > 0.2 ? 0xf43f5e : 0x38bdf8);
    scanMat.opacity = 0.32 + Math.sin(elapsed * 5) * 0.14 + (errorFlash > 0 ? 0.35 : 0);

    // Animate any flying membership card along a smooth 2-stage parabolic arc
    cards.forEach((c) => {
      if (!c.anim) {
        const targetZ = drawerAnim * 0.56 + (-0.52 + c.slot * 0.21);
        c.mesh.position.z += (targetZ - c.mesh.position.z) * Math.min(1, dt * 7);
        return;
      }
      const a = c.anim;
      a.t += dt / a.dur;
      if (!a.scanned && a.t >= 0.45) {
        a.scanned = true;
        emit(0, 1.55, 0.35, a.isAct ? 0x4ade80 : 0xf43f5e, 12);
      }
      if (a.t < 0.5) {
        const u = a.t / 0.5;
        c.mesh.position.lerpVectors(a.start, a.mid, u);
        c.mesh.position.y += Math.sin(u * Math.PI) * 0.95;
        c.mesh.rotation.y = u * Math.PI * 0.12;
      } else if (a.t < 1.0) {
        const u = (a.t - 0.5) / 0.5;
        c.mesh.position.lerpVectors(a.mid, a.end, u);
        c.mesh.position.y += Math.sin(u * Math.PI) * 0.85;
        c.mesh.rotation.y = (1 - u) * Math.PI * 0.12;
      } else {
        c.loc = a.isAct ? 'active' : 'archive';
        c.slot = a.slot;
        c.mesh.position.copy(a.end);
        c.mesh.rotation.set(0, 0, 0);
        const done = a.onDone;
        c.anim = null;
        done?.();
      }
    });

    // Update sparks
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (sparkLife[i] > 0) {
        sparkLife[i] -= dt;
        sparkPos[i * 3] += sparkVel[i].x * dt;
        sparkPos[i * 3 + 1] += sparkVel[i].y * dt;
        sparkPos[i * 3 + 2] += sparkVel[i].z * dt;
        sparkVel[i].y -= 6.5 * dt;
      } else {
        sparkPos[i * 3 + 1] = -20;
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  reset();
  rafId = requestAnimationFrame(loop);

  return {
    runSort, stepNext, triggerError, reset,
    resetCam() { cam.position.set(0.0, 4.3, 9.8); controls.target.set(0, 1.45, 0.2); controls.update(); },
    dispose() {
      dead = true; clearTimeout(startTimer); cancelAnimationFrame(rafId); ro.disconnect();
      disposables.forEach((d) => d.dispose?.());
      sparkGeo.dispose(); sparkMat.dispose();
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
