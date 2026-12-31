import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

function makeTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBadge(text, { sub = '', border = '#4ade80', color = '#f8fafc', w = 280, h = 80, scale = 1.45 } = {}) {
  const tex = makeTex(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = 'rgba(7, 14, 28, 0.9)';
    ctx.fillRect(4, 4, cw - 8, ch - 8);
    ctx.strokeStyle = border;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, cw - 8, ch - 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = sub ? '800 28px monospace' : '800 30px monospace';
    ctx.fillText(String(text).slice(0, 18), cw / 2, sub ? ch * 0.44 : ch * 0.62);
    if (sub) {
      ctx.fillStyle = border;
      ctx.font = '700 18px monospace';
      ctx.fillText(sub.slice(0, 24), cw / 2, ch * 0.78);
    }
  });
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale * (h / w), 1);
  sp.renderOrder = 20;
  return {
    sp,
    update(newText, newSub = sub, newBorder = border, newColor = color) {
      const ctx = tex.image.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(7, 14, 28, 0.9)';
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.strokeStyle = newBorder;
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.textAlign = 'center';
      ctx.fillStyle = newColor;
      ctx.font = newSub ? '800 28px monospace' : '800 30px monospace';
      ctx.fillText(String(newText).slice(0, 18), w / 2, newSub ? h * 0.44 : h * 0.62);
      if (newSub) {
        ctx.fillStyle = newBorder;
        ctx.font = '700 18px monospace';
        ctx.fillText(String(newSub).slice(0, 24), w / 2, h * 0.78);
      }
      tex.needsUpdate = true;
    },
    dispose() { tex.dispose(); mat.dispose(); }
  };
}

function makeStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1628);
  const addPanel = (pos, size, color, intensity = 2.4) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(pos[0], pos[1], pos[2]);
    m.lookAt(0, 1, 0);
    envScene.add(m);
  };
  addPanel([0, 9, 2], [14, 8], 0xffffff, 2.2);
  addPanel([-10, 4, 6], [8, 6], 0x7dd3fc, 1.8);
  addPanel([10, 5, -5], [9, 6], 0xfde68a, 1.6);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt;
}

const DRINK_COLORS = { Chai: 0xc26d27, Coffee: 0x3b1c0a, Matcha: 0x22c55e };
const CUP_SCALES = { Small: 0.72, Medium: 0.96, Large: 1.2 };
const ARG_LIST = ['Ginger', 'Cardamom', 'Mint', 'Ice'];
const ARG_COLORS = { Ginger: 0xf59e0b, Cardamom: 0x84cc16, Mint: 0x22c55e, Ice: 0x38bdf8 };
const KW_LIST = [
  { key: 'milk', val: 'Oat', color: 0xfef08a },
  { key: 'temp', val: 'Hot', color: 0xfb7185 },
  { key: 'cup',  val: 'ToGo', color: 0xc084fc }
];

/**
 * Interactive 3D Three.js Function Machine for Slide 09 (Coach PC · Pantry Car).
 * One unified 3D scene switching smoothly between:
 *  - 'brew'  : 3D Chai Vending Machine (def, params, return vs print)
 *  - 'pack'  : 3D *args Tuple Crate + **kwargs Dict Case
 *  - 'scope' : 3D Glass-Walled Kitchen (local) vs Dining Room (global) + Laser Checks
 */
export function mountFunctionStudio3D(container) {
  const width = Math.max(container.clientWidth || 720, 320);
  const height = Math.max(container.clientHeight || 360, 260);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = makeStudioEnv(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
  camera.position.set(0, 3.4, 9.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 4.5;
  controls.maxDistance = 16;
  controls.target.set(0, 1.35, 0);

  // 4-point Studio Lighting
  scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85));
  const key = new THREE.DirectionalLight(0xfff7ed, 2.0);
  key.position.set(4.5, 8.5, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 24;
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -4;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x38bdf8, 1.15);
  rim.position.set(-6, 5, -5);
  scene.add(rim);

  const fill = new THREE.PointLight(0xfacc15, 1.2, 16);
  fill.position.set(0, 3.6, 5.2);
  scene.add(fill);

  // Ground Counter Surface
  const counterTex = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0c1626';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.09)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
  });
  counterTex.wrapS = counterTex.wrapT = THREE.RepeatWrapping;
  counterTex.repeat.set(6, 4);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.28, 7.2),
    new THREE.MeshStandardMaterial({ map: counterTex, roughness: 0.42, metalness: 0.35 })
  );
  floor.position.y = -0.14;
  floor.receiveShadow = true;
  scene.add(floor);

  const badges = [];
  const trackBadge = (b) => { badges.push(b); return b; };

  /* ==================== STAGE 1: 3D CHAI BREWER (def / return vs print) ==================== */
  const brewGroup = new THREE.Group();
  scene.add(brewGroup);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.86 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.26, metalness: 0.88 });

  // Input & Output Pads
  const padIn = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.35, metalness: 0.5 }));
  padIn.position.set(-3.1, 0.07, 0); padIn.receiveShadow = true; brewGroup.add(padIn);
  const padOut = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35, metalness: 0.5 }));
  padOut.position.set(3.1, 0.07, 0); padOut.receiveShadow = true; brewGroup.add(padOut);

  // Connecting Rails
  const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
  [-0.28, 0.28].forEach((rz) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 0.08), railMat);
    r.position.set(0, 0.05, rz); brewGroup.add(r);
  });

  // Central Brushed-Steel + Cutaway Glass Chai Brewer
  const machBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.55, 1.55), darkMetal);
  machBody.position.set(0, 1.28, -0.35); machBody.castShadow = true; machBody.receiveShadow = true; brewGroup.add(machBody);

  const machCap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 1.72), steelMat);
  machCap.position.set(0, 2.66, -0.26); machCap.castShadow = true; brewGroup.add(machCap);

  const glassFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.78, 1.55, 0.08),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false })
  );
  glassFront.position.set(0, 1.25, 0.48); brewGroup.add(glassFront);

  // Glowing Status Ring + Spinning Internal Gear
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.1, roughness: 0.2 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 28), ringMat);
  ring.position.set(0, 1.72, 0.46); brewGroup.add(ring);

  const gear = new THREE.Mesh(new THREE.TorusKnotGeometry(0.24, 0.06, 48, 8, 2, 3), brassMat);
  gear.position.set(0, 1.72, 0.12); brewGroup.add(gear);

  // Brass Pour Nozzle + Liquid Stream
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.34, 16), brassMat);
  nozzle.position.set(0, 1.05, 0.2); brewGroup.add(nozzle);

  const streamMat = new THREE.MeshStandardMaterial({ color: 0xc26d27, emissive: 0x7c2d12, emissiveIntensity: 0.35, roughness: 0.2 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 12), streamMat);
  stream.position.set(0, 0.56, 0.2); stream.visible = false; brewGroup.add(stream);

  // Input Argument Token Cubes on Left Pad (+ visible 3D sugar cubes!)
  const argTokA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.56), new THREE.MeshStandardMaterial({ color: 0xc26d27, roughness: 0.32 }));
  argTokA.position.set(-3.1, 0.36, 0); argTokA.castShadow = true; brewGroup.add(argTokA);
  const argTokB = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.4 }));
  argTokB.position.set(-3.1, 0.86, 0); brewGroup.add(argTokB);
  const sugarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 });
  const sugarCubes = [0, 1].map((i) => {
    const sc = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), sugarMat);
    sc.position.set(-3.46 + i * 0.26, 0.24, 0.5);
    sc.castShadow = true;
    brewGroup.add(sc);
    return sc;
  });

  // Output Served Cup (on return tray) OR Red None Block (print-only mode)
  const cupGroup = new THREE.Group();
  const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.29, 0.72, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.08 }));
  cupOuter.position.y = 0.36; cupOuter.castShadow = true; cupGroup.add(cupOuter);
  const cupLiquidMat = new THREE.MeshStandardMaterial({ color: 0xc26d27, roughness: 0.16 });
  const cupLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 22), cupLiquidMat);
  cupLiquid.position.y = 0.69; cupGroup.add(cupLiquid);
  const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 }));
  cupHandle.rotation.z = -Math.PI / 2; cupHandle.position.set(0.36, 0.38, 0); cupGroup.add(cupHandle);
  cupGroup.position.set(3.1, 0.14, 0);
  brewGroup.add(cupGroup);

  const noneBlock = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.64), new THREE.MeshStandardMaterial({ color: 0xbe123c, emissive: 0x881337, emissiveIntensity: 0.5, roughness: 0.35 }));
  noneBlock.position.set(3.1, 0.44, 0); noneBlock.visible = false; brewGroup.add(noneBlock);

  // Rising 3D Steam Puffs
  const steamPuffs = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.42 });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.11 + (i % 2) * 0.04, 10, 10), steamMat);
    p.position.set(3.1 + (Math.random() - 0.5) * 0.22, 0.95 + i * 0.24, (Math.random() - 0.5) * 0.18);
    brewGroup.add(p);
    steamPuffs.push(p);
  }

  // Labels for Stage 1
  const bIn = trackBadge('INPUT ARGS', { sub: '"Chai", Med, 1', border: '#38bdf8', color: '#e0f2fe', scale: 1.55 });
  bIn.sp.position.set(-3.1, 1.55, 0); brewGroup.add(bIn.sp);
  const bMach = trackBadge('def make_drink():', { sub: 'reusable recipe', border: '#4ade80', color: '#bbf7d0', scale: 1.95 });
  bMach.sp.position.set(0, 3.22, 0); brewGroup.add(bMach.sp);
  const bOut = trackBadge('return cup', { sub: 'saved in cup!', border: '#4ade80', color: '#bbf7d0', scale: 1.65 });
  bOut.sp.position.set(3.1, 1.68, 0); brewGroup.add(bOut.sp);

  /* ==================== STAGE 2: 3D *ARGS TUPLE CRATE & **KWARGS DICT CASE ==================== */
  const packGroup = new THREE.Group();
  packGroup.visible = false;
  scene.add(packGroup);

  const crateBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.24, 1.95),
    new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35, metalness: 0.45 })
  );
  crateBase.position.set(-2.35, 0.12, 0); crateBase.receiveShadow = true; packGroup.add(crateBase);
  const crateGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 1.25, 1.9),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.16, roughness: 0.08, depthWrite: false })
  );
  crateGlass.position.set(-2.35, 0.86, 0); packGroup.add(crateGlass);

  const caseBase = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.24, 1.95),
    new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.32, metalness: 0.55 })
  );
  caseBase.position.set(2.35, 0.12, 0); caseBase.receiveShadow = true; packGroup.add(caseBase);
  const caseGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 1.25, 1.9),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, transparent: true, opacity: 0.14, roughness: 0.1, depthWrite: false })
  );
  caseGlass.position.set(2.35, 0.86, 0); packGroup.add(caseGlass);

  const argMeshes = {};
  ARG_LIST.forEach((name, idx) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.62, 0.62),
      new THREE.MeshStandardMaterial({ color: ARG_COLORS[name], roughness: 0.3, metalness: 0.15 })
    );
    box.castShadow = true; g.add(box);
    const lb = trackBadge(name, { border: '#38bdf8', color: '#f8fafc', w: 180, h: 52, scale: 0.86 });
    lb.sp.position.set(0, 0.56, 0); g.add(lb.sp);
    const rowX = -3.3 + (idx % 2) * 1.15 + (idx >= 2 ? 0.35 : 0);
    const rowZ = idx < 2 ? -0.35 : 0.42;
    g.userData = { home: new THREE.Vector3(rowX, 0.6, rowZ), out: new THREE.Vector3(rowX, 2.75, rowZ - 1.2) };
    g.position.copy(g.userData.home);
    packGroup.add(g);
    argMeshes[name] = g;
  });

  const kwMeshes = {};
  KW_LIST.forEach((item, idx) => {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.36, 0.62),
      new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.28, metalness: 0.3 })
    );
    bar.castShadow = true; g.add(bar);
    const lb = trackBadge(`${item.key}="${item.val}"`, { border: '#facc15', color: '#fef9c3', w: 240, h: 54, scale: 1.18 });
    lb.sp.position.set(0, 0.38, 0.35); g.add(lb.sp);
    const ySlot = 0.46 + idx * 0.5;
    g.userData = { home: new THREE.Vector3(2.35, ySlot, 0), out: new THREE.Vector3(2.35, 3.05, -1.2) };
    g.position.copy(g.userData.home);
    packGroup.add(g);
    kwMeshes[item.key] = g;
  });

  const bArgs = trackBadge('*args (TUPLE)', { sub: '("Ginger", "Mint")', border: '#38bdf8', color: '#e0f2fe', scale: 2.1 });
  bArgs.sp.position.set(-2.35, 2.15, 0); packGroup.add(bArgs.sp);
  const bKw = trackBadge('**kwargs (DICT)', { sub: '{milk:Oat, temp:Hot}', border: '#facc15', color: '#fef9c3', scale: 2.15 });
  bKw.sp.position.set(2.35, 2.35, 0); packGroup.add(bKw.sp);

  /* ==================== STAGE 3: 3D GLASS-WALLED LOCAL vs GLOBAL ROOMS ==================== */
  const scopeGroup = new THREE.Group();
  scopeGroup.visible = false;
  scene.add(scopeGroup);

  const globalPad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 3.4), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, metalness: 0.3 }));
  globalPad.position.set(-2.4, 0.1, 0); globalPad.receiveShadow = true; scopeGroup.add(globalPad);

  const localPad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 3.4), new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.4, metalness: 0.3 }));
  localPad.position.set(2.4, 0.1, 0); localPad.receiveShadow = true; scopeGroup.add(localPad);

  // Translucent 3D Frosted Glass Wall Divider
  const glassWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.7, 3.5),
    new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28, roughness: 0.12, metalness: 0.2, depthWrite: false })
  );
  glassWall.position.set(0, 1.4, 0); scopeGroup.add(glassWall);
  const wallFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 3.62), steelMat);
  wallFrame.position.set(0, 2.8, 0); scopeGroup.add(wallFrame);

  // Global Pedestal (train_name)
  const globOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2 }));
  globOrb.position.set(-2.4, 1.05, 0); globOrb.castShadow = true; scopeGroup.add(globOrb);
  const bGlob = trackBadge('GLOBAL: train_name', { sub: 'Dining Room (public)', border: '#38bdf8', color: '#e0f2fe', scale: 2.0 });
  bGlob.sp.position.set(-2.4, 2.05, 0); scopeGroup.add(bGlob.sp);

  // Local Pedestal (secret_spice)
  const locCube = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.6, roughness: 0.2 }));
  locCube.position.set(2.4, 1.05, 0); locCube.castShadow = true; scopeGroup.add(locCube);
  const bLoc = trackBadge('LOCAL: secret_spice', { sub: 'Inside brew() only!', border: '#4ade80', color: '#bbf7d0', scale: 2.0 });
  bLoc.sp.position.set(2.4, 2.05, 0); scopeGroup.add(bLoc.sp);

  const bWall = trackBadge('GLASS WALL', { sub: 'one-way visibility', border: '#94a3b8', color: '#f8fafc', w: 230, h: 66, scale: 1.45 });
  bWall.sp.position.set(0, 3.3, 0); scopeGroup.add(bWall.sp);

  // Laser Beams (green = pass through, red = blocked!)
  const laserOk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.8, 12), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.85 }));
  laserOk.rotation.z = Math.PI / 2; laserOk.position.set(0, 1.05, 0.3); laserOk.visible = false; scopeGroup.add(laserOk);

  const laserBad = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.3, 12), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.9 }));
  laserBad.rotation.z = Math.PI / 2; laserBad.position.set(-1.22, 1.05, -0.3); laserBad.visible = false; scopeGroup.add(laserBad);

  /* ==================== ANIMATION STATE ==================== */
  let mode = 'brew';
  let brewState = { drink: 'Chai', size: 'Medium', sugar: 1, retMode: 'return' };
  let activeArgs = new Set(['Ginger', 'Mint']);
  let activeKw = new Set(['milk', 'temp']);
  let brewAnimT = 0; // >0 while pouring
  let laserTimer = 0;
  let camGoal = new THREE.Vector3(0, 3.2, 8.8);
  let targetGoal = new THREE.Vector3(0, 1.25, 0);
  let gliding = true;
  let shakeAmp = 0;

  controls.addEventListener('start', () => { gliding = false; });

  function applyMode(nextMode) {
    mode = nextMode;
    brewGroup.visible = mode === 'brew';
    packGroup.visible = mode === 'pack';
    scopeGroup.visible = mode === 'scope';
    gliding = true;
    if (mode === 'brew') { camGoal.set(0, 3.0, 8.6); targetGoal.set(0, 1.25, 0); }
    else if (mode === 'pack') { camGoal.set(0, 3.4, 8.8); targetGoal.set(0, 1.15, 0); }
    else { camGoal.set(0, 3.3, 9.2); targetGoal.set(0, 1.35, 0); }
  }

  function setBrewState(next) {
    brewState = { ...brewState, ...next };
    const col = DRINK_COLORS[brewState.drink] || 0xc26d27;
    argTokA.material.color.setHex(col);
    streamMat.color.setHex(col);
    cupLiquidMat.color.setHex(col);
    sugarCubes.forEach((cube, i) => { cube.visible = i < Number(brewState.sugar || 0); });
    const sc = CUP_SCALES[brewState.size] || 1;
    cupGroup.scale.set(sc, sc, sc);
    const isRet = brewState.retMode === 'return';
    cupGroup.visible = isRet;
    noneBlock.visible = !isRet;
    ringMat.color.setHex(isRet ? 0x4ade80 : 0xfb7185);
    ringMat.emissive.setHex(isRet ? 0x22c55e : 0xe11d48);
    bIn.update('INPUT ARGS', `"${brewState.drink}", ${brewState.size}, ${brewState.sugar}`, '#38bdf8', '#e0f2fe');
    bOut.update(
      isRet ? 'return cup' : 'print() only',
      isRet ? `${brewState.size} ${brewState.drink}` : 'cup = None!',
      isRet ? '#4ade80' : '#fb7185',
      isRet ? '#bbf7d0' : '#fecdd3'
    );
    brewAnimT = 1.0;
  }

  function setPackState(argsSet, kwKeys) {
    activeArgs = new Set(argsSet);
    activeKw = new Set(kwKeys);
    const aArr = [...activeArgs];
    bArgs.update('*args (TUPLE)', aArr.length ? `(${aArr.map((x) => `"${x}"`).join(', ')})` : '()', '#38bdf8', '#e0f2fe');
    const kwEntries = KW_LIST.filter((x) => activeKw.has(x.key)).map((x) => `${x.key}:${x.val}`);
    bKw.update('**kwargs (DICT)', kwEntries.length ? `{${kwEntries.join(', ')}}` : '{}', '#facc15', '#fef9c3');
  }

  function fireScope(kind) {
    laserOk.visible = kind === 'ok';
    laserBad.visible = kind === 'bad';
    laserTimer = 2.4;
    if (kind === 'bad') shakeAmp = 0.22;
  }

  // Initial sync
  setBrewState(brewState);
  setPackState(activeArgs, activeKw);
  applyMode('brew');

  // Resize observer
  const onResize = () => {
    const w = Math.max(container.clientWidth || 320, 200);
    const h = Math.max(container.clientHeight || 220, 180);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // Gentle camera glide on tab change — stops immediately when user orbits
    if (gliding) {
      camera.position.lerp(camGoal, 0.08);
      controls.target.lerp(targetGoal, 0.09);
      if (camera.position.distanceTo(camGoal) <= 0.04 && controls.target.distanceTo(targetGoal) <= 0.04) {
        gliding = false;
      }
    }
    if (shakeAmp > 0.005) {
      camera.position.x += (Math.random() - 0.5) * shakeAmp;
      shakeAmp *= 0.86;
    }

    if (mode === 'brew') {
      gear.rotation.z = t * (brewAnimT > 0 ? 4.2 : 0.9);
      argTokB.rotation.y = t * 1.4;
      argTokA.position.x = brewAnimT > 0 ? THREE.MathUtils.lerp(-3.1, -0.5, 1 - brewAnimT) : -3.1 + Math.sin(t * 2) * 0.06;
      argTokB.position.y = 0.86 + Math.sin(t * 2.5) * 0.08;
      stream.visible = brewAnimT > 0.15;
      if (brewAnimT > 0) brewAnimT = Math.max(0, brewAnimT - dt * 0.85);
      steamPuffs.forEach((p, idx) => {
        p.visible = brewState.retMode === 'return';
        p.position.y = 0.9 + ((t * 0.65 + idx * 0.25) % 1.35);
      });
    } else if (mode === 'pack') {
      ARG_LIST.forEach((name) => {
        const g = argMeshes[name];
        const on = activeArgs.has(name);
        g.position.lerp(on ? g.userData.home : g.userData.out, 0.12);
        g.scale.lerp(new THREE.Vector3(on ? 1 : 0.01, on ? 1 : 0.01, on ? 1 : 0.01), 0.12);
        if (on) g.rotation.y = Math.sin(t * 1.2 + name.length) * 0.18;
      });
      KW_LIST.forEach((item) => {
        const g = kwMeshes[item.key];
        const on = activeKw.has(item.key);
        g.position.lerp(on ? g.userData.home : g.userData.out, 0.12);
        g.scale.lerp(new THREE.Vector3(on ? 1 : 0.01, on ? 1 : 0.01, on ? 1 : 0.01), 0.12);
      });
    } else {
      globOrb.rotation.y = t * 1.1;
      locCube.rotation.y = -t * 1.1;
      globOrb.position.y = 1.05 + Math.sin(t * 2) * 0.08;
      locCube.position.y = 1.05 + Math.cos(t * 2) * 0.08;
      if (laserTimer > 0) {
        laserTimer -= dt;
        if (laserTimer <= 0) { laserOk.visible = false; laserBad.visible = false; }
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    setMode: applyMode,
    setBrewState,
    triggerBrew: () => { brewAnimT = 1.0; },
    setPackState,
    fireScope,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      badges.forEach((b) => b.dispose());
      counterTex.dispose();
      envRT.dispose();
      renderer.dispose();
      container.innerHTML = '';
    }
  };
}
