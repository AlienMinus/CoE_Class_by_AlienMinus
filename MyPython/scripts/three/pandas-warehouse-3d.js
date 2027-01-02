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
    g.addColorStop(0.0, '#fef3c7');
    g.addColorStop(0.18, '#0f172a');
    g.addColorStop(0.49, '#334155');
    g.addColorStop(0.51, '#090e1a');
    g.addColorStop(1.0, '#04070e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fff7ed'; ctx.fillRect(36, 16, 190, 24);
    ctx.fillStyle = '#bae6fd'; ctx.fillRect(280, 18, 190, 22);
    ctx.fillStyle = '#facc15'; ctx.fillRect(18, 114, 150, 10);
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
    ctx.fillStyle = '#151c29'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = 20 + ((i * 19) % 16);
      ctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      ctx.fillRect((i * 73) % w, (i * 41) % h, 2.5, 2.5);
    }
    // Crisp concrete tile grid & subtle hazard stripes
    ctx.strokeStyle = 'rgba(148,163,184,0.12)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
  }, { rx: 3, ry: 3 });
}

function makeCrateFaceTex(text, { bg = '#1e293b', border = '#38bdf8', fg = '#f8fafc', sub = '' } = {}) {
  return makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 36px "JetBrains Mono", monospace';
    ctx.fillStyle = fg;
    ctx.fillText(String(text).slice(0, 10), w / 2, sub ? 52 : 66);
    if (sub) {
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillStyle = border;
      ctx.fillText(sub, w / 2, 94);
    }
  });
}

function makeHeaderSprite(text, colorHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 80;
  const ctx = c.getContext('2d');
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.fillStyle = 'rgba(9,14,26,0.92)';
  ctx.strokeStyle = col; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect?.(8, 10, 240, 60, 14);
  if (!ctx.roundRect) ctx.rect(8, 10, 240, 60);
  ctx.fill(); ctx.stroke();
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.32, 0.42, 1);
  return { sp, tex, mat };
}

const CAT_COLORS = { Coffee: 0x38bdf8, Tea: 0x4ade80, Pastry: 0xfb923c };
const BASE_COLS = ['Item', 'Category', 'Price', 'Qty', 'Rating'];

function buildPandaCaretaker(disposables) {
  // Adorable articulated 3D PBR Panda warehouse caretaker w/ safety hard hat, hi-vis vest & tablet!
  const root = new THREE.Group();
  const whiteFur = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.86, sheen: 0.72, sheenRoughness: 0.65 });
  const blackFur = new THREE.MeshPhysicalMaterial({ color: 0x17191f, roughness: 0.82, sheen: 0.55, sheenRoughness: 0.65 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.62 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x475569, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.75 });
  const hatMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.12, clearcoat: 0.8 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x05070a, roughness: 0.05, clearcoat: 1.0 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  disposables.push(whiteFur, blackFur, vestMat, stripeMat, hatMat, eyeMat, shineMat);

  // Soft shadow disc beneath paws
  const body = new THREE.Group(); root.add(body);

  // Legs (left & right chubby black panda legs pivoting at hips)
  const makeLeg = (sx) => {
    const leg = new THREE.Group(); leg.position.set(sx, 0.36, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.36, 16), blackFur);
    thigh.position.y = -0.14; thigh.castShadow = true; leg.add(thigh);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), blackFur);
    paw.scale.set(1, 0.65, 1.32); paw.position.set(0, -0.30, 0.06); paw.castShadow = true; leg.add(paw);
    return leg;
  };
  const legL = makeLeg(-0.22); const legR = makeLeg(0.22);
  body.add(legL, legR);

  // Plump rounded torso + hi-vis orange safety vest w/ reflective silver stripes!
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 20), whiteFur);
  torso.scale.set(1.0, 1.08, 0.88); torso.position.y = 0.72; torso.castShadow = true; body.add(torso);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.56, 24), vestMat);
  vest.position.y = 0.74; vest.scale.set(1.03, 1, 0.92); vest.castShadow = true; body.add(vest);
  [0.60, 0.84].forEach((sy) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.455 - (sy - 0.6) * 0.14, 0.462 - (sy - 0.6) * 0.14, 0.055, 24), stripeMat);
    st.position.y = sy; st.scale.set(1.03, 1, 0.92); body.add(st);
  });
  // Shoulder saddle black fur band
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.10, 12, 24), blackFur);
  collar.rotation.x = Math.PI / 2; collar.position.y = 1.02; body.add(collar);
  // Cute round black tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), blackFur);
  tail.position.set(0, 0.48, -0.44); body.add(tail);

  // Articulated arms (right arm carries glowing cyan mini-grid clipboard/tablet!)
  const armL = new THREE.Group(); armL.position.set(-0.46, 0.94, 0);
  const aLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 8, 12), blackFur);
  aLMesh.position.y = -0.18; aLMesh.castShadow = true; armL.add(aLMesh);
  armL.rotation.z = 0.28; body.add(armL);

  const armR = new THREE.Group(); armR.position.set(0.46, 0.94, 0);
  const aRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 8, 12), blackFur);
  aRMesh.position.y = -0.18; aRMesh.castShadow = true; armR.add(aRMesh);
  // Mini data tablet held in right paw!
  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.03), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
  tablet.position.set(0.08, -0.34, 0.18); tablet.rotation.x = -0.45; armR.add(tablet);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.28), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  screen.position.set(0.08, -0.34, 0.198); screen.rotation.x = -0.45; armR.add(screen);
  armR.rotation.z = -0.25; armR.rotation.x = -0.35; body.add(armR);

  // Cute round head group (turns to watch the crane & selected crates!)
  const head = new THREE.Group(); head.position.set(0, 1.38, 0.04); body.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 20), whiteFur);
  skull.scale.set(1.06, 0.94, 0.96); skull.castShadow = true; head.add(skull);
  // Fluffy round black ears
  [-0.30, 0.30].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), blackFur);
    ear.position.set(ex, 0.34, -0.02); ear.castShadow = true; head.add(ear);
  });
  // Iconic tilted black eye patches + glossy eyes + bright white catchlights
  const eyeBalls = [];
  [-0.16, 0.16].forEach((ex) => {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), blackFur);
    patch.scale.set(0.95, 1.22, 0.35);
    patch.position.set(ex, 0.04, 0.36); patch.rotation.z = ex < 0 ? 0.28 : -0.28; head.add(patch);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), eyeMat);
    eye.position.set(ex * 0.92, 0.06, 0.41); head.add(eye); eyeBalls.push(eye);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), shineMat);
    shine.position.set(ex * 0.92 + 0.02, 0.08, 0.455); head.add(shine);
  });
  // Rounded black nose + subtle rosy cheeks
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 10), blackFur);
  nose.scale.set(1.3, 0.85, 0.9); nose.position.set(0, -0.05, 0.42); head.add(nose);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), whiteFur);
  snout.scale.set(1.2, 0.85, 0.72); snout.position.set(0, -0.08, 0.33); head.add(snout);

  // Cute yellow warehouse safety hard hat + glowing headlamp!
  const hatCrown = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
  hatCrown.scale.set(1.02, 0.88, 1.06); hatCrown.position.set(0, 0.26, 0); hatCrown.castShadow = true; head.add(hatCrown);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.04, 24), hatMat);
  hatBrim.scale.set(1.02, 1, 1.15); hatBrim.position.set(0, 0.27, 0.05); hatBrim.castShadow = true; head.add(hatBrim);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
  lamp.position.set(0, 0.37, 0.34); head.add(lamp);

  return { root, body, head, legL, legR, armL, armR, eyeBalls };
}

export const CAFE_DATA = [
  { Item: 'Espresso',  Category: 'Coffee', Price: 4, Qty: 12, Rating: 4.8 },
  { Item: 'Matcha',    Category: 'Tea',    Price: 5, Qty: 8,  Rating: 4.9 },
  { Item: 'Croissant', Category: 'Pastry', Price: 3, Qty: 15, Rating: null },
  { Item: 'Latte',     Category: 'Coffee', Price: 5, Qty: 10, Rating: 4.7 },
  { Item: 'Muffin',    Category: 'Pastry', Price: 4, Qty: 6,  Rating: 4.2 },
  { Item: 'Chai',      Category: 'Tea',    Price: 4, Qty: 9,  Rating: 4.6 },
];

/* ==================== MAIN 3D PANDAS WAREHOUSE & CRANE ==================== */
export function mountPandasWarehouse3D(host, { onCellClick, onState } = {}) {
  const noop = { setOp() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — Pandas code panel still active.</div>';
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

  const cam = new THREE.PerspectiveCamera(39, w0 / h0, 0.1, 100);
  cam.position.set(1.2, 6.8, 10.6);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0.2, 0.65, 0.2);
  controls.minDistance = 5.5; controls.maxDistance = 19;
  controls.maxPolarAngle = Math.PI * 0.48;

  // 6-point industrial studio lighting
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.5);
  key.position.set(6, 12, 7); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -8; key.shadow.camera.right = 8;
  key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
  scene.add(key);
  const fillL = new THREE.DirectionalLight(0x38bdf8, 1.3); fillL.position.set(-8, 5, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0xfb923c, 1.0); fillR.position.set(8, 5, 3); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xffffff, 1.35); rim.position.set(0, 7, -9); scene.add(rim);

  const disposables = [];
  const floorTex = makeFloorTex(); disposables.push(floorTex);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.88 });
  const yellowMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.45, clearcoat: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.6 });
  disposables.push(steelMat, yellowMat, darkMat);

  // Polished concrete warehouse floor
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.26, 9.0),
    new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: 0.36, metalness: 0.25, clearcoat: 0.35 }),
  );
  floor.position.y = -0.13; floor.receiveShadow = true; scene.add(floor);

  // Hazard border rails along left & right for gantry crane
  [-5.35, 5.35].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.22, 8.2), yellowMat);
    rail.position.set(rx, 0.11, 0); scene.add(rail);
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 8.2), steelMat);
    track.position.set(rx, 3.65, 0); scene.add(track);
    [-3.8, 3.8].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.20, 3.65, 0.20), steelMat);
      post.position.set(rx, 1.82, pz); post.castShadow = true; scene.add(post);
    });
  });

  // ===== ARTICULATED OVERHEAD YELLOW GANTRY CRANE =====
  const craneBridge = new THREE.Group(); craneBridge.position.set(0, 3.65, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 0.32), yellowMat);
  beam.castShadow = true; craneBridge.add(beam);
  const trolley = new THREE.Group(); trolley.position.set(0, -0.18, 0);
  const tBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.56), darkMat);
  trolley.add(tBox);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), steelMat);
  cable.position.y = -0.9; trolley.add(cable);
  // Glowing spotlight laser cone aiming down at active cells!
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false });
  const spotCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 3.3, 24, 1, true), spotMat);
  spotCone.position.y = -1.78; trolley.add(spotCone);
  craneBridge.add(trolley);
  scene.add(craneBridge);

  // ===== 3D PANDA CARETAKER patrolling the warehouse walkway! =====
  const panda = buildPandaCaretaker(disposables);
  panda.root.position.set(-4.35, 0, 3.45);
  panda.root.scale.setScalar(0.92);
  scene.add(panda.root);
  let pandaTargetX = -4.35, pandaTargetZ = 3.45, pandaCheer = 0, pandaLookX = 0, pandaLookZ = 0;

  // Spark particle burst for fillna / groupby / addCol
  const SPARK_COUNT = 32;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());
  const sparkLife = new Float32Array(SPARK_COUNT);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0x4ade80, size: 0.15, transparent: true, opacity: 0.95 });
  scene.add(new THREE.Points(sparkGeo, sparkMat));
  let sparkIdx = 0;
  function burst(x, y, z, col = 0x4ade80, n = 12) {
    sparkMat.color.setHex(col);
    for (let i = 0; i < n; i++) {
      const id = sparkIdx++ % SPARK_COUNT;
      sparkPos[id * 3] = x; sparkPos[id * 3 + 1] = y; sparkPos[id * 3 + 2] = z;
      sparkVel[id].set((Math.random() - 0.5) * 3.0, 1.4 + Math.random() * 2.2, (Math.random() - 0.5) * 3.0);
      sparkLife[id] = 0.65;
    }
  }

  // Dynamic coordinate helpers (6 rows along Z, 5..6 cols along X)
  const COL_X = (c, hasTotal) => {
    const n = hasTotal ? 6 : 5;
    const sp = 1.56;
    return -((n - 1) * sp) / 2 + c * sp;
  };
  const ROW_Z = (r) => -2.65 + r * 1.06;

  // Floating Column Header Signs & Row Index Labels
  const headerGrp = new THREE.Group(); scene.add(headerGrp);
  const rowLabelGrp = new THREE.Group(); scene.add(rowLabelGrp);
  const crateGrp = new THREE.Group(); scene.add(crateGrp);
  const summaryGrp = new THREE.Group(); scene.add(summaryGrp);

  let cellMeshes = []; // { r, c, colName, mesh, mat, baseTex, texObj, targetPos, targetY, targetScaleY, isTotal, isNaN }
  let hasTotalCol = false, filledNaN = false, curOp = 'all';
  let craneTargetX = 0, craneTargetZ = 0, cableTargetLen = 1.0;
  let colHdrList = [], rowHdrList = [], crateDisposables = [], sumDisposables = [];

  function clearList(grp, list) {
    while (grp.children.length) grp.remove(grp.children[0]);
    list.forEach((d) => d.dispose?.());
    list.length = 0;
  }

  function formatVal(row, col) {
    const v = row[col];
    if (v === null || v === undefined) return 'NaN';
    if (col === 'Price' || col === 'Total') return `$${v}`;
    return String(v);
  }

  function rebuildGrid() {
    clearList(crateGrp, crateDisposables);
    clearList(headerGrp, colHdrList);
    clearList(rowLabelGrp, rowHdrList);
    clearList(summaryGrp, sumDisposables);
    cellMeshes = [];

    const cols = hasTotalCol ? [...BASE_COLS, 'Total'] : [...BASE_COLS];

    // Column headers above top row
    cols.forEach((col, c) => {
      const hCol = col === 'Total' ? 0xfacc15 : (col === 'Price' || col === 'Qty' ? 0x38bdf8 : (col === 'Rating' ? 0x4ade80 : 0xc4b5fd));
      const { sp, tex, mat } = makeHeaderSprite(col, hCol);
      sp.position.set(COL_X(c, hasTotalCol), 0.72, ROW_Z(0) - 0.92);
      headerGrp.add(sp); colHdrList.push(tex, mat);
    });

    // Row index plaques left of column 0
    CAFE_DATA.forEach((_, r) => {
      const { sp, tex, mat } = makeHeaderSprite(`r${r}`, 0x94a3b8);
      sp.scale.set(0.76, 0.34, 1);
      sp.position.set(COL_X(0, hasTotalCol) - 1.18, 0.36, ROW_Z(r));
      rowLabelGrp.add(sp); rowHdrList.push(tex, mat);
    });

    const boxGeo = new THREE.BoxGeometry(1.36, 0.52, 0.86);
    crateDisposables.push(boxGeo);

    CAFE_DATA.forEach((baseRow, r) => {
      const row = { ...baseRow, Rating: (baseRow.Rating === null && filledNaN) ? 4.6 : baseRow.Rating, Total: baseRow.Price * baseRow.Qty };
      cols.forEach((col, c) => {
        const isNaNCell = row[col] === null;
        const isTotal = col === 'Total';
        const valStr = formatVal(row, col);
        const catHex = CAT_COLORS[row.Category] || 0x38bdf8;
        const bgHex = isNaNCell ? '#4c0519' : (isTotal ? '#422006' : '#111827');
        const borderHex = isNaNCell ? '#fb7185' : (isTotal ? '#facc15' : '#' + catHex.toString(16).padStart(6, '0'));
        const tex = makeCrateFaceTex(valStr, { bg: bgHex, border: borderHex, fg: isNaNCell ? '#fecdd3' : '#f8fafc', sub: isNaNCell ? 'MISSING!' : (isTotal ? 'P×Q' : '') });
        const mat = new THREE.MeshPhysicalMaterial({
          map: tex, roughness: 0.28, metalness: 0.22, clearcoat: 0.55,
          emissive: isNaNCell ? 0xf43f5e : (isTotal ? 0xd97706 : 0x000000),
          emissiveIntensity: isNaNCell ? 0.55 : (isTotal ? 0.28 : 0),
          transparent: true, opacity: 1.0,
        });
        crateDisposables.push(tex, mat);
        const mesh = new THREE.Mesh(boxGeo, mat);
        const tx = COL_X(c, hasTotalCol), tz = ROW_Z(r);
        mesh.position.set(tx, 0.26, tz);
        mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.userData = { r, c, col, val: valStr, item: row.Item, category: row.Category, qty: row.Qty, total: row.Total };
        crateGrp.add(mesh);
        cellMeshes.push({ r, c, col, row, mesh, mat, isNaN: isNaNCell, isTotal, targetX: tx, targetY: 0.26, targetZ: tz, targetOp: 1.0, origBorder: isNaNCell ? 0xf43f5e : (isTotal ? 0xfacc15 : catHex) });
      });
    });
  }

  function setOp(op) {
    curOp = op;
    clearList(summaryGrp, sumDisposables);
    if (op === 'addcol') { hasTotalCol = true; rebuildGrid(); burst(COL_X(5, true), 0.7, 0, 0xfacc15, 18); }
    else if (op === 'fillna') { filledNaN = true; rebuildGrid(); burst(COL_X(4, hasTotalCol), 0.7, ROW_Z(2), 0x4ade80, 18); }
    else if (op === 'reset') { hasTotalCol = false; filledNaN = false; rebuildGrid(); curOp = 'all'; }
    else if (!cellMeshes.length) rebuildGrid();

    // Precompute sorted row mapping for sort_values("Qty")
    const sortedOrder = [...CAFE_DATA.map((d, i) => ({ i, q: d.Qty }))].sort((a, b) => b.q - a.q).map((x) => x.i);
    const rankOf = (r) => sortedOrder.indexOf(r);

    // Precompute category island centers for groupby("Category")
    const catPos = { Coffee: { x: -3.1, z: 0 }, Tea: { x: 0, z: 0 }, Pastry: { x: 3.1, z: 0 } };
    const catCounts = { Coffee: 0, Tea: 0, Pastry: 0 };
    const catRev = { Coffee: 0, Tea: 0, Pastry: 0 };
    CAFE_DATA.forEach((d) => { catRev[d.Category] += d.Price * d.Qty; });

    let spotCol = 0xfacc15, focusX = 0, focusZ = 0, cableLen = 0.8;
    const cols = hasTotalCol ? [...BASE_COLS, 'Total'] : [...BASE_COLS];

    // Hide headers/row labels during groupby stacking for dramatic visual clarity
    headerGrp.visible = curOp !== 'groupby';
    rowLabelGrp.visible = curOp !== 'groupby';

    if (curOp === 'groupby') {
      CAFE_DATA.forEach((d, r) => {
        const idxInCat = catCounts[d.Category]++;
        const island = catPos[d.Category];
        cellMeshes.filter((cm) => cm.r === r).forEach((cm) => {
          cm.targetX = island.x + (cm.c - (cols.length - 1) / 2) * 0.14;
          cm.targetZ = island.z + (cm.c === 0 ? 0 : 0.05);
          cm.targetY = 0.30 + idxInCat * 0.68;
          cm.targetOp = cm.col === 'Item' || cm.col === 'Category' ? 1.0 : 0.25;
          cm.mat.emissive.setHex(CAT_COLORS[d.Category]);
          cm.mat.emissiveIntensity = cm.col === 'Item' ? 0.35 : 0.05;
        });
      });
      Object.entries(catPos).forEach(([cat, p]) => {
        const { sp, tex, mat } = makeHeaderSprite(`${cat}: $${catRev[cat]}`, CAT_COLORS[cat]);
        sp.scale.set(2.0, 0.62, 1);
        sp.position.set(p.x, 2.25, p.z);
        summaryGrp.add(sp); sumDisposables.push(tex, mat);
        burst(p.x, 1.5, p.z, CAT_COLORS[cat], 8);
      });
      spotCol = 0x4ade80; focusX = 0; focusZ = 0;
    } else {
      cellMeshes.forEach((cm) => {
        const rSlot = curOp === 'sort' ? rankOf(cm.r) : cm.r;
        cm.targetX = COL_X(cm.c, hasTotalCol);
        cm.targetZ = ROW_Z(rSlot);
        cm.targetY = 0.26;
        cm.targetOp = 1.0;
        let hit = false;

        if (curOp === 'all') { hit = true; cm.mat.emissive.setHex(cm.isNaN ? 0xf43f5e : (cm.isTotal ? 0xd97706 : 0x000000)); cm.mat.emissiveIntensity = cm.isNaN ? 0.6 : 0; }
        else if (curOp === 'col') { hit = cm.col === 'Price'; spotCol = 0x38bdf8; focusX = COL_X(2, hasTotalCol); focusZ = 0; }
        else if (curOp === 'loc') { hit = cm.r >= 1 && cm.r <= 3 && cm.c >= 0 && cm.c <= 2; spotCol = 0x38bdf8; focusX = COL_X(1, hasTotalCol); focusZ = ROW_Z(2); }
        else if (curOp === 'iloc') { hit = cm.r >= 0 && cm.r < 2 && cm.c >= 0 && cm.c < 3; spotCol = 0xf59e0b; focusX = COL_X(1, hasTotalCol); focusZ = ROW_Z(0.5); }
        else if (curOp === 'filter') { hit = cm.row.Qty >= 10; spotCol = 0x4ade80; focusX = 0; focusZ = ROW_Z(1.5); }
        else if (curOp === 'sort') { hit = rSlot < 3; spotCol = 0xc4b5fd; focusX = 0; focusZ = ROW_Z(1); }
        else if (curOp === 'fillna') { hit = cm.r === 2 && cm.col === 'Rating'; spotCol = 0x4ade80; focusX = COL_X(4, hasTotalCol); focusZ = ROW_Z(2); cableLen = 1.9; }
        else if (curOp === 'addcol') { hit = cm.col === 'Total'; spotCol = 0xfacc15; focusX = COL_X(5, true); focusZ = 0; cableLen = 1.5; }

        if (curOp !== 'all') {
          cm.targetOp = hit ? 1.0 : 0.22;
          cm.targetY = hit ? 0.88 : 0.24;
          cm.mat.emissive.setHex(hit ? spotCol : 0x000000);
          cm.mat.emissiveIntensity = hit ? 0.34 : 0;
        }
      });
    }

    spotMat.color.setHex(spotCol);
    craneTargetX = focusX; craneTargetZ = focusZ; cableTargetLen = cableLen;

    // Guide Panda Caretaker smoothly around the outer concrete walkway!
    pandaLookX = focusX; pandaLookZ = focusZ;
    if (curOp === 'all')      { pandaTargetX = -4.35; pandaTargetZ = 3.45; }
    else if (curOp === 'col') { pandaTargetX = COL_X(2, hasTotalCol); pandaTargetZ = 3.55; }
    else if (curOp === 'loc') { pandaTargetX = -4.55; pandaTargetZ = ROW_Z(2); }
    else if (curOp === 'iloc'){ pandaTargetX = -4.55; pandaTargetZ = ROW_Z(0.5); }
    else if (curOp === 'filter') { pandaTargetX = 0.0; pandaTargetZ = 3.55; pandaCheer = 1.4; }
    else if (curOp === 'sort')   { pandaTargetX = 4.55; pandaTargetZ = ROW_Z(1); pandaCheer = 1.2; }
    else if (curOp === 'fillna') { pandaTargetX = 4.55; pandaTargetZ = ROW_Z(2); pandaCheer = 2.0; }
    else if (curOp === 'addcol') { pandaTargetX = 4.65; pandaTargetZ = 2.4; pandaCheer = 1.6; }
    else if (curOp === 'groupby'){ pandaTargetX = 0.0; pandaTargetZ = 3.35; pandaCheer = 2.0; }

    onState?.({ op: curOp, hasTotalCol, filledNaN });
    renderer.render(scene, cam);
  }

  // Click any 3D crate to inspect via raycaster!
  const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const onClick = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, cam);
    const hits = raycaster.intersectObjects(crateGrp.children, false);
    if (hits.length) {
      const ud = hits[0].object.userData;
      craneTargetX = hits[0].object.position.x;
      craneTargetZ = hits[0].object.position.z;
      cableTargetLen = 1.85;
      burst(craneTargetX, hits[0].object.position.y + 0.35, craneTargetZ, 0x38bdf8, 8);
      // Panda scurries near the clicked crate & looks straight at it!
      pandaLookX = craneTargetX; pandaLookZ = craneTargetZ;
      pandaTargetX = Math.max(-4.55, Math.min(4.55, craneTargetX > 0 ? 4.55 : -4.55));
      pandaTargetZ = Math.max(-3.0, Math.min(3.55, craneTargetZ));
      pandaCheer = 1.0;
      onCellClick?.(ud);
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

  let dead = false, rafId = 0, last = performance.now(), elapsed = 0;
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    elapsed += dt;

    // Smoothly glide overhead gantry crane & cable
    craneBridge.position.z += (craneTargetZ - craneBridge.position.z) * Math.min(1, dt * 4.5);
    trolley.position.x += (craneTargetX - trolley.position.x) * Math.min(1, dt * 5.0);
    cable.scale.y += (cableTargetLen - cable.scale.y) * Math.min(1, dt * 5.0);
    cable.position.y = -0.16 - 0.8 * cable.scale.y;

    // Animate Panda Caretaker walking, looking toward the active crane/crate, waving & jumping!
    const pdx = pandaTargetX - panda.root.position.x;
    const pdz = pandaTargetZ - panda.root.position.z;
    const pDist = Math.hypot(pdx, pdz);
    if (pDist > 0.06) {
      const step = Math.min(pDist, dt * 3.8);
      panda.root.position.x += (pdx / pDist) * step;
      panda.root.position.z += (pdz / pDist) * step;
      const moveYaw = Math.atan2(pdx, pdz);
      panda.root.rotation.y += (moveYaw - panda.root.rotation.y) * Math.min(1, dt * 8);
      const walk = Math.sin(elapsed * 12) * 0.52;
      panda.legL.rotation.x = walk; panda.legR.rotation.x = -walk;
      panda.body.position.y = Math.abs(Math.sin(elapsed * 12)) * 0.07;
    } else {
      const lookYaw = Math.atan2(pandaLookX - panda.root.position.x, pandaLookZ - panda.root.position.z);
      panda.root.rotation.y += (lookYaw - panda.root.rotation.y) * Math.min(1, dt * 5);
      panda.legL.rotation.x *= 0.85; panda.legR.rotation.x *= 0.85;
      panda.body.position.y = Math.sin(elapsed * 2.5) * 0.025;
    }
    if (pandaCheer > 0) {
      pandaCheer = Math.max(0, pandaCheer - dt);
      panda.body.position.y += Math.abs(Math.sin(elapsed * 11)) * 0.22;
      panda.armL.rotation.z = 2.3 + Math.sin(elapsed * 14) * 0.35; // happy wave!
    } else {
      panda.armL.rotation.z += (0.28 + Math.sin(elapsed * 2.2) * 0.14 - panda.armL.rotation.z) * Math.min(1, dt * 6);
    }
    // Periodic adorable eye blink
    const blink = (elapsed % 3.8) > 3.68 ? 0.15 : 1.0;
    panda.eyeBalls.forEach((eb) => { eb.scale.y = blink; });

    // Smoothly slide, lift, fade & pulse crates
    cellMeshes.forEach((cm) => {
      cm.mesh.position.x += (cm.targetX - cm.mesh.position.x) * Math.min(1, dt * 6);
      cm.mesh.position.y += (cm.targetY - cm.mesh.position.y) * Math.min(1, dt * 6);
      cm.mesh.position.z += (cm.targetZ - cm.mesh.position.z) * Math.min(1, dt * 6);
      cm.mat.opacity += (cm.targetOp - cm.mat.opacity) * Math.min(1, dt * 7);
      if (cm.isNaN && curOp === 'all') {
        cm.mat.emissiveIntensity = 0.35 + Math.sin(elapsed * 5) * 0.32;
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
      } else sparkPos[i * 3 + 1] = -20;
    }
    sparkGeo.attributes.position.needsUpdate = true;

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  rebuildGrid();
  setOp('all');
  rafId = requestAnimationFrame(loop);

  return {
    setOp,
    resetCam() { cam.position.set(1.2, 6.8, 10.6); controls.target.set(0.2, 0.65, 0.2); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      clearList(crateGrp, crateDisposables);
      clearList(headerGrp, colHdrList);
      clearList(rowLabelGrp, rowHdrList);
      clearList(summaryGrp, sumDisposables);
      disposables.forEach((d) => d.dispose?.());
      sparkGeo.dispose(); sparkMat.dispose();
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
