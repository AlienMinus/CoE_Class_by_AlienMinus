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
    g.addColorStop(0.0, '#dbeafe');
    g.addColorStop(0.18, '#0f172a');
    g.addColorStop(0.49, '#334155');
    g.addColorStop(0.51, '#090e1a');
    g.addColorStop(1.0, '#04070e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#fff'; ctx.fillRect(36, 16, 190, 22);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(280, 18, 190, 22);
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

function makeBenchTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0d1424'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.14)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(250,204,21,0.14)'; ctx.lineWidth = 1.5;
    for (let i = 32; i < 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    }
  }, { rx: 3, ry: 2 });
}

function makeCellTex(val, colorHex, sub = '') {
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  return makeTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.65);
    g.addColorStop(0, '#1e293b'); g.addColorStop(1, '#090e1a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 84px "JetBrains Mono", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(String(val), w / 2, sub ? 112 : 132);
    if (sub) {
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillStyle = col;
      ctx.fillText(sub, w / 2, 198);
    }
  });
}

function makeBannerSprite(text, colorHex) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 88;
  const ctx = c.getContext('2d');
  const col = '#' + colorHex.toString(16).padStart(6, '0');
  ctx.fillStyle = 'rgba(7,12,24,0.92)';
  ctx.strokeStyle = col; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect?.(8, 10, 304, 68, 14);
  if (!ctx.roundRect) ctx.rect(8, 10, 304, 68);
  ctx.fill(); ctx.stroke();
  ctx.font = '800 30px "JetBrains Mono", monospace';
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 45);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(1.75, 0.48, 1);
  return { sp, tex, mat };
}

export const NP_A = [[1, 2], [3, 4]];
export const NP_B = [[5, 6], [7, 8]];
export const NP_1D = [10, 20, 30, 40];
export const NP_U = [1, 2, 3];
export const NP_V = [4, 5, 6];

/* ==================== MAIN 3D NUMPY MATRIX LAB ==================== */
export function mountNumpyLab3D(host, { onDotCell } = {}) {
  const noop = { setMode() {}, selectDotCell() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — NumPy panel still active.</div>';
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
  scene.background = new THREE.Color(0x060b16);

  const cam = new THREE.PerspectiveCamera(38, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 5.2, 10.6);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 0.65, 0);
  controls.minDistance = 5.0; controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.48;

  // 6-pt studio lighting
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.95));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.5);
  key.position.set(5, 10, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const fillL = new THREE.DirectionalLight(0x38bdf8, 1.35); fillL.position.set(-8, 5, 4); scene.add(fillL);
  const fillR = new THREE.DirectionalLight(0xa78bfa, 1.15); fillR.position.set(8, 5, 3); scene.add(fillR);
  const rim = new THREE.DirectionalLight(0xfacc15, 0.9); rim.position.set(0, 6, -8); scene.add(rim);

  const benchTex = makeBenchTex();
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.28, 6.8),
    new THREE.MeshPhysicalMaterial({ map: benchTex, roughness: 0.34, metalness: 0.45, clearcoat: 0.45 }),
  );
  bench.position.y = -0.14; bench.receiveShadow = true; scene.add(bench);
  const rimFrame = new THREE.Mesh(new THREE.BoxGeometry(12.36, 0.12, 6.96), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.85 }));
  rimFrame.position.y = -0.22; scene.add(rimFrame);

  // Diagonal transpose mirror strip (visible in 'T' mode!)
  const mirrorLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 3.6),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78 }),
  );
  mirrorLine.position.set(0, 0.05, 0); mirrorLine.rotation.y = Math.PI / 4; mirrorLine.visible = false; scene.add(mirrorLine);

  const stageGrp = new THREE.Group(); scene.add(stageGrp);
  const beamGrp = new THREE.Group(); scene.add(beamGrp);
  const labelGrp = new THREE.Group(); scene.add(labelGrp);
  let dynDispose = [], beamDispose = [];
  let blocks = []; // { id, mesh, mat, targetX, targetY, targetZ, baseColor, r, c, matName }
  let curMode = 'arr1d', dotR = 0, dotC = 0;

  function clearAll(grp, list) {
    while (grp.children.length) grp.remove(grp.children[0]);
    list.forEach((d) => d.dispose?.());
    list.length = 0;
  }

  function makeBlock(val, colorHex, x, y, z, { sub = '', matName = 'A', r = 0, c = 0, size = 1.05 } = {}) {
    const tex = makeCellTex(val, colorHex, sub);
    const geo = new THREE.BoxGeometry(size, size * 0.72, size);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex, roughness: 0.22, metalness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.08,
      emissive: colorHex, emissiveIntensity: 0.14, transparent: true, opacity: 1.0,
    });
    dynDispose.push(tex, geo, mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData = { matName, r, c, val };
    stageGrp.add(mesh);
    const b = { val, mesh, mat, colorHex, matName, r, c, targetX: x, targetY: y, targetZ: z, targetOp: 1.0 };
    blocks.push(b);
    return b;
  }

  function addBanner(text, colorHex, x, y, z) {
    const { sp, tex, mat } = makeBannerSprite(text, colorHex);
    sp.position.set(x, y, z);
    labelGrp.add(sp); dynDispose.push(tex, mat);
  }

  function addArrow3D(origin, vec, length, colorHex, radius = 0.065) {
    const dir = new THREE.Vector3(...vec).normalize();
    const o = new THREE.Vector3(...origin);
    const shaftLen = Math.max(0.2, length - 0.38);
    const end = o.clone().addScaledVector(dir, shaftLen);
    const shaftGeo = new THREE.CylinderGeometry(radius, radius, shaftLen, 14);
    const headGeo = new THREE.ConeGeometry(radius * 2.5, 0.42, 16);
    const mat = new THREE.MeshPhysicalMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.35, clearcoat: 0.8 });
    beamDispose.push(shaftGeo, headGeo, mat);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const shaft = new THREE.Mesh(shaftGeo, mat);
    shaft.position.copy(o).add(end).multiplyScalar(0.5); shaft.quaternion.copy(q); shaft.castShadow = true; beamGrp.add(shaft);
    const head = new THREE.Mesh(headGeo, mat);
    head.position.copy(end).addScaledVector(dir, 0.19); head.quaternion.copy(q); head.castShadow = true; beamGrp.add(head);
  }

  function addLaser(p1, p2, colorHex, thick = 0.045) {
    const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
    const dir = new THREE.Vector3().subVectors(v2, v1);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(thick, thick, len, 10);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.88 });
    beamDispose.push(geo, mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(v1).add(v2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    beamGrp.add(m);
  }

  function addArcLaser(p1, p2, peakY, colorHex, thick = 0.036) {
    const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
    const mid = new THREE.Vector3((v1.x + v2.x) * 0.5, peakY, (v1.z + v2.z) * 0.5);
    const curve = new THREE.QuadraticBezierCurve3(v1, mid, v2);
    const geo = new THREE.TubeGeometry(curve, 22, thick, 8, false);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    beamDispose.push(geo, mat);
    beamGrp.add(new THREE.Mesh(geo, mat));
  }

  function addFocusBanner(text, colorHex, x, y, z) {
    const cv = document.createElement('canvas'); cv.width = 340; cv.height = 68;
    const ctx = cv.getContext('2d');
    const hex = '#' + colorHex.toString(16).padStart(6, '0');
    ctx.fillStyle = 'rgba(7,16,31,0.92)'; ctx.strokeStyle = hex; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(4, 4, 332, 60, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 170, 34);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    beamDispose.push(tex, mat);
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z); s.scale.set(2.45, 0.52, 1); beamGrp.add(s);
  }

  function drawPairFocus(r, c, fnMode) {
    dotR = r; dotC = c;
    clearAll(beamGrp, beamDispose);
    const cBlk = blocks.find((x) => x.matName === 'C' && x.r === r && x.c === c);
    if (!cBlk) return;
    const cPos = [cBlk.targetX, 0.92, cBlk.targetZ];

    if (fnMode === 'dot') {
      blocks.forEach((b) => {
        const hitA = b.matName === 'A' && b.r === r;
        const hitB = b.matName === 'B' && b.c === c;
        const hitC = b.matName === 'C' && b.r === r && b.c === c;
        const hit = hitA || hitB || hitC;
        b.targetOp = hit ? 1.0 : 0.22;
        b.targetY = hit ? 0.92 : 0.36;
        b.mat.emissiveIntensity = hitC ? 0.68 : (hit ? 0.42 : 0.04);
        if (hitA) addArcLaser([b.targetX, 0.92, b.targetZ], cPos, 2.35, 0x38bdf8, 0.036);
        if (hitB) addLaser([b.targetX, 0.92, b.targetZ], cPos, 0xa78bfa, 0.040);
      });
      const val = NP_A[r][0] * NP_B[0][c] + NP_A[r][1] * NP_B[1][c];
      const elemWrong = NP_A[r][c] * NP_B[r][c];
      addFocusBanner(`(${NP_A[r][0]}×${NP_B[0][c]})+(${NP_A[r][1]}×${NP_B[1][c]})=${val}`, 0xfacc15, cPos[0], 2.55, cPos[2]);
      onDotCell?.({
        mode: 'dot', r, c, val,
        formula: `A @ B (Dot / Matrix Mul): C[${r},${c}] = (${NP_A[r][0]}×${NP_B[0][c]}) + (${NP_A[r][1]}×${NP_B[1][c]}) = ${val}  (NOT ${elemWrong}!)`,
      });
    } else {
      const isAdd = fnMode === 'add';
      const opSym = isAdd ? '+' : '×';
      const beamCol = isAdd ? 0x4ade80 : 0xfb923c;
      blocks.forEach((b) => {
        const hitA = b.matName === 'A' && b.r === r && b.c === c;
        const hitB = b.matName === 'B' && b.r === r && b.c === c;
        const hitC = b.matName === 'C' && b.r === r && b.c === c;
        const hit = hitA || hitB || hitC;
        b.targetOp = hit ? 1.0 : 0.22;
        b.targetY = hit ? 0.92 : 0.36;
        b.mat.emissiveIntensity = hitC ? 0.68 : (hit ? 0.42 : 0.04);
        if (hitA) addArcLaser([b.targetX, 0.92, b.targetZ], cPos, 2.25, 0x38bdf8, 0.038);
        if (hitB) addLaser([b.targetX, 0.92, b.targetZ], cPos, 0xa78bfa, 0.042);
      });
      const aVal = NP_A[r][c], bVal = NP_B[r][c];
      const val = isAdd ? aVal + bVal : aVal * bVal;
      const dotVal = NP_A[r][0] * NP_B[0][c] + NP_A[r][1] * NP_B[1][c];
      addFocusBanner(`${aVal} ${opSym} ${bVal} = ${val}`, beamCol, cPos[0], 2.55, cPos[2]);
      onDotCell?.({
        mode: fnMode, r, c, val,
        formula: isAdd
          ? `A + B (Element-wise): C[${r},${c}] = ${aVal} + ${bVal} = ${val}  (1 slot from A + 1 slot from B)`
          : `A * B (Element-wise): C[${r},${c}] = ${aVal} × ${bVal} = ${val}  (NOT ${dotVal}! Only matching slot!)`,
      });
    }
  }

  function buildPairAndResult(C, opLabel, fnMode) {
    // A (left), B (center), C (right)
    const aX = -3.4, bX = 0.0, cX = 3.4, sp = 1.25;
    addBanner('A (2×2)', 0x38bdf8, aX, 1.85, -1.35);
    addBanner('B (2×2)', 0xa78bfa, bX, 1.85, -1.35);
    addBanner(opLabel, fnMode === 'add' ? 0x4ade80 : (fnMode === 'mul' ? 0xfb923c : 0xfacc15), cX, 1.85, -1.35);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const z = -0.62 + r * sp;
        makeBlock(NP_A[r][c], 0x38bdf8, aX - 0.62 + c * sp, 0.36, z, { sub: `[${r},${c}]`, matName: 'A', r, c });
        makeBlock(NP_B[r][c], 0xa78bfa, bX - 0.62 + c * sp, 0.36, z, { sub: `[${r},${c}]`, matName: 'B', r, c });
        makeBlock(C[r][c], 0xfacc15, cX - 0.62 + c * sp, 0.36, z, { sub: `[${r},${c}]`, matName: 'C', r, c });
      }
    }
    drawPairFocus(dotR, dotC, fnMode);
  }

  function setMode(mode) {
    curMode = mode;
    mirrorLine.visible = false;
    clearAll(stageGrp, dynDispose);
    clearAll(beamGrp, beamDispose);
    clearAll(labelGrp, []);
    blocks = [];

    if (mode === 'arr1d') {
      addBanner('1D Array · shape (4,)', 0x38bdf8, 0, 1.85, -1.0);
      NP_1D.forEach((v, i) => makeBlock(v, 0x38bdf8, -2.1 + i * 1.4, 0.38, 0, { sub: `[${i}]`, matName: '1D', r: 0, c: i, size: 1.12 }));
    } else if (mode === 'slice1d') {
      addBanner('a[1:3] → [20, 30]', 0xfacc15, 0, 1.95, -1.0);
      NP_1D.forEach((v, i) => {
        const hit = i >= 1 && i < 3;
        const b = makeBlock(v, hit ? 0xfacc15 : 0x38bdf8, -2.1 + i * 1.4, hit ? 0.92 : 0.36, 0, { sub: `[${i}]`, matName: '1D', r: 0, c: i, size: 1.12 });
        b.targetOp = hit ? 1.0 : 0.28;
      });
    } else if (mode === 'add1d' || mode === 'mul1d') {
      const isAdd = mode === 'add1d';
      const col = isAdd ? 0x4ade80 : 0xfb923c;
      const res = NP_U.map((v, i) => (isAdd ? v + NP_V[i] : v * NP_V[i]));
      addBanner('u = [1, 2, 3]', 0x38bdf8, -3.2, 1.95, -0.5);
      addBanner('v = [4, 5, 6]', 0xa78bfa, 0.0, 1.95, -0.5);
      addBanner(isAdd ? 'u + v = [5, 7, 9]' : 'u * v (3 slots!)', col, 3.2, 1.95, -0.5);
      NP_U.forEach((v, i) => {
        const z = -1.35 + i * 1.35;
        makeBlock(v, 0x38bdf8, -3.2, 0.42, z, { sub: `u[${i}]`, matName: 'U', r: 0, c: i, size: 0.98 });
        makeBlock(NP_V[i], 0xa78bfa, 0.0, 0.42, z, { sub: `v[${i}]`, matName: 'V', r: 0, c: i, size: 0.98 });
        makeBlock(res[i], col, 3.2, 0.48, z, { sub: isAdd ? `${v}+${NP_V[i]}` : `${v}×${NP_V[i]}`, matName: 'R1', r: 0, c: i, size: 1.02 });
        addArcLaser([-3.2, 0.85, z], [3.2, 0.85, z], 2.05, 0x38bdf8, 0.032);
        addLaser([0.0, 0.62, z], [3.2, 0.62, z], 0xa78bfa, 0.036);
      });
    } else if (mode === 'dot1d') {
      const dotVal = NP_U.reduce((s, v, i) => s + v * NP_V[i], 0);
      addBanner('u = [1, 2, 3]', 0x38bdf8, -3.2, 1.95, -0.5);
      addBanner('v = [4, 5, 6]', 0xa78bfa, 0.0, 1.95, -0.5);
      addBanner('u · v = 1 SCALAR!', 0xfacc15, 3.25, 2.25, 0);
      const target = [3.25, 0.78, 0];
      NP_U.forEach((v, i) => {
        const z = -1.35 + i * 1.35;
        makeBlock(v, 0x38bdf8, -3.2, 0.42, z, { sub: `u[${i}]`, matName: 'U', r: 0, c: i, size: 0.98 });
        makeBlock(NP_V[i], 0xa78bfa, 0.0, 0.42, z, { sub: `v[${i}]`, matName: 'V', r: 0, c: i, size: 0.98 });
        addArcLaser([-3.2, 0.85, z], target, 2.15 + i * 0.14, 0x38bdf8, 0.030);
        addLaser([0.0, 0.62, z], target, 0xa78bfa, 0.034);
      });
      makeBlock(dotVal, 0xfacc15, target[0], target[1], target[2], { sub: '4+10+18', matName: 'SC', size: 1.48 });
      addFocusBanner('np.dot(u, v) = 32', 0xfacc15, 3.25, 2.75, 0);
    } else if (mode === 'stats1d') {
      addBanner('a + 10 = [20,30,40,50]', 0xfb923c, 0, 2.25, -1.2);
      NP_1D.forEach((v, i) => {
        const h = 0.4 + i * 0.28;
        makeBlock(v, 0x38bdf8, -2.1 + i * 1.4, h * 0.65, 0.55, { sub: `a[${i}]`, matName: '1D', r: 0, c: i, size: 0.96 });
        makeBlock(v + 10, 0xfb923c, -2.1 + i * 1.4, h * 0.65 + 0.15, -1.05, { sub: `+10`, matName: '1B', r: 0, c: i, size: 0.92 });
        addLaser([-2.1 + i * 1.4, h * 0.65, 0.55], [-2.1 + i * 1.4, h * 0.65 + 0.15, -1.05], 0xfb923c, 0.028);
      });
      addBanner('mean=25  max=40', 0x4ade80, -1.85, 2.25, 1.55);
      addBanner('sum=100  std=11.18', 0xc4b5fd, 1.95, 2.25, 1.55);
    } else if (mode === 'linspace') {
      addBanner('np.linspace(0, 10, 5)', 0x22d3ee, 0, 2.0, -1.0);
      const pts = [0, 2.5, 5, 7.5, 10];
      pts.forEach((v, i) => {
        const x = -3.4 + i * 1.7;
        makeBlock(v, 0x22d3ee, x, 0.42 + i * 0.14, 0, { sub: `step ${i}`, matName: 'LS', r: 0, c: i, size: 1.02 });
        if (i < pts.length - 1) addLaser([x, 0.42 + i * 0.14, 0], [x + 1.7, 0.42 + (i + 1) * 0.14, 0], 0x38bdf8, 0.036);
      });
    } else if (mode === 'reshape') {
      addBanner('reshape(2, 2) · same 4 values!', 0x4ade80, 0, 1.95, -1.3);
      // Start in 1D row and smoothly morph into 2x2 grid in loop()!
      NP_1D.forEach((v, i) => {
        const b = makeBlock(v, 0x4ade80, -2.1 + i * 1.4, 0.38, 0, { sub: `[${Math.floor(i / 2)},${i % 2}]`, matName: 'R', r: Math.floor(i / 2), c: i % 2, size: 1.12 });
        b.targetX = -0.75 + (i % 2) * 1.5;
        b.targetZ = -0.75 + Math.floor(i / 2) * 1.5;
        b.targetY = 0.45;
      });
    } else if (mode === 'slice') {
      addBanner('A[0, :] → Row 0 = [1, 2]', 0x38bdf8, 0, 1.95, -1.4);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const hit = r === 0;
          const b = makeBlock(NP_A[r][c], hit ? 0xfacc15 : 0x38bdf8, -0.75 + c * 1.5, hit ? 0.92 : 0.36, -0.75 + r * 1.5, { sub: `[${r},${c}]`, matName: 'A', r, c, size: 1.12 });
          b.targetOp = hit ? 1.0 : 0.28;
        }
      }
    } else if (mode === 'broadcast') {
      addBanner('Scalar +10 → Broadcast!', 0xfb923c, -2.9, 2.05, 0);
      addBanner('Result: A + 10', 0xfacc15, 2.0, 2.05, -1.3);
      const scalar = makeBlock('+10', 0xfb923c, -2.9, 0.72, 0, { sub: 'scalar', matName: 'S', size: 1.02 });
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const tx = 1.25 + c * 1.5, tz = -0.75 + r * 1.5;
          makeBlock(NP_A[r][c] + 10, 0xfacc15, tx, 0.42, tz, { sub: `${NP_A[r][c]}+10`, matName: 'C', r, c, size: 1.1 });
          addLaser([scalar.targetX, scalar.targetY, scalar.targetZ], [tx, 0.45, tz], 0xfb923c, 0.032);
        }
      }
    } else if (mode === 'add') {
      const C = NP_A.map((row, i) => row.map((v, j) => v + NP_B[i][j]));
      buildPairAndResult(C, 'A + B (Slot + Slot)', 'add');
    } else if (mode === 'mul') {
      const C = NP_A.map((row, i) => row.map((v, j) => v * NP_B[i][j]));
      buildPairAndResult(C, 'A * B (Slot × Slot)', 'mul');
    } else if (mode === 'dot') {
      const C = [
        [NP_A[0][0] * NP_B[0][0] + NP_A[0][1] * NP_B[1][0], NP_A[0][0] * NP_B[0][1] + NP_A[0][1] * NP_B[1][1]],
        [NP_A[1][0] * NP_B[0][0] + NP_A[1][1] * NP_B[1][0], NP_A[1][0] * NP_B[0][1] + NP_A[1][1] * NP_B[1][1]],
      ];
      buildPairAndResult(C, 'A @ B (Row · Col)', 'dot');
    } else if (mode === 'T') {
      mirrorLine.visible = true;
      addBanner('A.T · Diagonal Mirror Flip!', 0xf43f5e, 0, 2.1, -1.5);
      // Start at A positions and swap [0,1] <-> [1,0] smoothly in loop()!
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const isSwap = r !== c;
          const b = makeBlock(NP_A[r][c], isSwap ? 0xf43f5e : 0x38bdf8, -0.82 + c * 1.64, 0.38, -0.82 + r * 1.64, { sub: `[${c},${r}]`, matName: 'T', r, c, size: 1.12 });
          b.targetX = -0.82 + r * 1.64; // swapped!
          b.targetZ = -0.82 + c * 1.64;
          b.targetY = isSwap ? 0.62 : 0.38;
        }
      }
    } else if (mode === 'stats') {
      addBanner('sum / mean / max / axis', 0x4ade80, 0, 2.1, -1.5);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          makeBlock(NP_A[r][c], 0x38bdf8, -0.82 + c * 1.64, 0.38, -0.82 + r * 1.64, { sub: `[${r},${c}]`, matName: 'A', r, c, size: 1.12 });
        }
      }
      // Row totals (axis=1) on right & Col totals (axis=0) at front!
      addBanner('row sum=3', 0x4ade80, 2.15, 0.55, -0.82);
      addBanner('row sum=7', 0x4ade80, 2.15, 0.55, 0.82);
      addBanner('col sum=4', 0xfacc15, -0.82, 0.55, 1.95);
      addBanner('col sum=6', 0xfacc15, 0.82, 0.55, 1.95);
      addBanner('mean=2.5  std=1.12', 0xc4b5fd, -3.0, 0.85, 0);
    } else if (mode === 'cross' || mode === 'cross_rev') {
      const rev = mode === 'cross_rev';
      const org = [0, 0.25, 0];
      const L = 2.35;
      // Glowing translucent parallelogram spanned by u and v (area = |u × v|!)
      const pGeo = new THREE.PlaneGeometry(L, L);
      const pMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false });
      beamDispose.push(pGeo, pMat);
      const plane = new THREE.Mesh(pGeo, pMat);
      plane.position.set(L / 2, org[1] + L / 2, 0); beamGrp.add(plane);
      const eGeo = new THREE.EdgesGeometry(pGeo);
      const eMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.65 });
      beamDispose.push(eGeo, eMat);
      const edges = new THREE.LineSegments(eGeo, eMat);
      edges.position.copy(plane.position); beamGrp.add(edges);

      // Origin sphere anchor
      const oGeo = new THREE.SphereGeometry(0.14, 16, 12);
      const oMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.8 });
      beamDispose.push(oGeo, oMat);
      const oMesh = new THREE.Mesh(oGeo, oMat); oMesh.position.set(...org); beamGrp.add(oMesh);

      // 3D orthogonal vector arrows: u (cyan +X), v (violet +Y), cross result (gold ±Z!)
      addArrow3D(org, [1, 0, 0], L, 0x38bdf8);
      addArrow3D(org, [0, 1, 0], L, 0xa78bfa);
      addArrow3D(org, [0, 0, rev ? -1 : 1], L, 0xfacc15, 0.082);

      // Crisp 90° orthogonal right-angle corner marker
      const sqBase = new THREE.PlaneGeometry(0.42, 0.42);
      const sqGeo = new THREE.EdgesGeometry(sqBase);
      sqBase.dispose();
      const sqMat = new THREE.LineBasicMaterial({ color: 0xfde047 });
      beamDispose.push(sqGeo, sqMat);
      const sq = new THREE.LineSegments(sqGeo, sqMat);
      sq.rotation.y = Math.PI / 2;
      sq.position.set(0, org[1] + 0.21, rev ? -0.21 : 0.21); beamGrp.add(sq);

      addBanner('u = [1, 0, 0]', 0x38bdf8, L + 0.7, org[1] + 0.15, 0);
      addBanner('v = [0, 1, 0]', 0xa78bfa, 0, org[1] + L + 0.55, 0);
      addBanner(rev ? 'v × u = [0, 0, -1]' : 'u × v = [0, 0, 1]', 0xfacc15, 0, org[1] + 0.4, rev ? -L - 0.65 : L + 0.65);
      addBanner('Area = |u × v| = 1', 0x4ade80, L * 0.5, org[1] + L * 0.5, 0.08);
    }

    renderer.render(scene, cam);
  }

  // Click any output cell C in 'add', 'mul', or 'dot' mode to aim lasers!
  const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const onClick = (e) => {
    if (curMode !== 'add' && curMode !== 'mul' && curMode !== 'dot') return;
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ptr, cam);
    const hits = raycaster.intersectObjects(stageGrp.children, false);
    const cHit = hits.find((h) => h.object.userData.matName === 'C');
    if (cHit) drawPairFocus(cHit.object.userData.r, cHit.object.userData.c, curMode);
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
    blocks.forEach((b, i) => {
      b.mesh.position.x += (b.targetX - b.mesh.position.x) * Math.min(1, dt * 4.5);
      b.mesh.position.z += (b.targetZ - b.mesh.position.z) * Math.min(1, dt * 4.5);
      const bob = Math.sin(elapsed * 2.2 + i * 0.7) * 0.03;
      b.mesh.position.y += ((b.targetY + bob) - b.mesh.position.y) * Math.min(1, dt * 5.0);
      b.mat.opacity += (b.targetOp - b.mat.opacity) * Math.min(1, dt * 6);
    });
    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  setMode('arr1d');
  rafId = requestAnimationFrame(loop);

  return {
    setMode,
    selectDotCell(r, c) { if (curMode === 'add' || curMode === 'mul' || curMode === 'dot') drawPairFocus(r, c, curMode); },
    resetCam() { cam.position.set(0.0, 5.2, 10.6); controls.target.set(0, 0.65, 0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      renderer.domElement.removeEventListener('click', onClick);
      clearAll(stageGrp, dynDispose);
      clearAll(beamGrp, beamDispose);
      clearAll(labelGrp, []);
      benchTex.dispose();
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
