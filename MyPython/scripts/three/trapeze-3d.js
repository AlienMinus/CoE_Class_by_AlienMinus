import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== PROCEDURAL PBR TEXTURES ==================== */
function makeTex(w, h, draw, { rx = 1, ry = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rx !== 1 || ry !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = 4;
  return t;
}

function makeStageFloorTex() {
  return makeTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0d111a'; ctx.fillRect(0, 0, w, h);
    const planks = 12, ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const lum = 13 + ((p * 7) % 6);
      ctx.fillStyle = `hsl(220, 26%, ${lum}%)`; ctx.fillRect(0, y0, w, ph);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(0, y0 + ((i * 19) % ph), w, 1.5);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, y0, w, 1.5);
    }
    const ring = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.48);
    ring.addColorStop(0, 'rgba(56,189,248,0.12)');
    ring.addColorStop(0.65, 'rgba(249,115,22,0.06)');
    ring.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ring; ctx.fillRect(0, 0, w, h);
  }, { rx: 1.5, ry: 1.2 });
}

function makeBrushedMetalTex(base = '#9aa6b8') {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const a = 0.05 + (Math.sin(y * 0.6) * 0.5 + 0.5) * 0.09;
      ctx.fillStyle = y % 4 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
}

function makeRopeCableTex() {
  return makeTex(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, 0, w, h);
    for (let x = -64; x < w + 64; x += 14) {
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 28, h); ctx.stroke();
      ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 5, 0); ctx.lineTo(x + 33, h); ctx.stroke();
    }
  }, { rx: 10, ry: 1 });
}

function makeNetTex(lit = false) {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const step = 32;
    ctx.strokeStyle = lit ? '#fb923c' : '#ea580c';
    ctx.lineWidth = lit ? 6 : 5;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
    ctx.fillStyle = lit ? '#fed7aa' : '#fdba74';
    for (let x = 0; x <= w; x += step) {
      for (let y = 0; y <= h; y += step) {
        ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }, { rx: 3, ry: 1.5 });
}

function makeQuiltedMatTex() {
  return makeTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#15803d'); g.addColorStop(0.5, '#166534'); g.addColorStop(1, '#14532d');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(74,222,128,0.28)'; ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#dcfce7'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 36px "JetBrains Mono", monospace';
    ctx.fillText('finally: ALWAYS LANDS', w / 2, h / 2);
  });
}

function makeSignTex(text, sub, bg, border, fg) {
  return makeTex(512, 160, (ctx, w, h) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = border; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 48px "JetBrains Mono", monospace';
    ctx.fillText(text, w / 2, sub ? h * 0.42 : h * 0.52);
    if (sub) {
      ctx.fillStyle = border; ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText(sub, w / 2, h * 0.76);
    }
  });
}

/* ==================== TRUSS TOWER BUILDER ==================== */
function buildTrussTower(xPos, signText, signSub, accentHex) {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ map: makeBrushedMetalTex('#8f9db2'), roughness: 0.28, metalness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const H = 4.6, W = 0.72, D = 0.72;

  // Base plate + anchor bolts
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 1.35), darkMat);
  base.position.y = 0.08; base.receiveShadow = true; base.castShadow = true; g.add(base);
  [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]].forEach(([bx, bz]) => {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.12, 6), steelMat);
    bolt.position.set(bx, 0.19, bz); g.add(bolt);
  });

  // 4 Vertical legs
  [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, H, 12), steelMat);
    leg.position.set(lx, H / 2 + 0.12, lz); leg.castShadow = true; g.add(leg);
  });

  // Cross-braces & horizontal rings
  const segs = 5;
  for (let i = 0; i <= segs; i++) {
    const y = 0.28 + (i / segs) * (H - 0.3);
    const ring = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.05, D + 0.06), steelMat);
    ring.position.y = y; g.add(ring);
    if (i < segs) {
      const yNext = 0.28 + ((i + 1) / segs) * (H - 0.3);
      const midY = (y + yNext) / 2;
      const diagLen = Math.hypot(W, yNext - y);
      const ang = Math.atan2(yNext - y, W);
      [-D / 2, D / 2].forEach((sz) => {
        const d1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, diagLen, 6), steelMat);
        d1.position.set(0, midY, sz); d1.rotation.z = (i % 2 === 0 ? 1 : -1) * (Math.PI / 2 - ang);
        g.add(d1);
      });
    }
  }

  // Top platform + glowing beacon strip
  const plat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 1.35), darkMat);
  plat.position.y = H + 0.16; plat.castShadow = true; plat.receiveShadow = true; g.add(plat);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.38), new THREE.MeshBasicMaterial({ color: accentHex }));
  strip.position.y = H + 0.24; g.add(strip);

  // Neon sign board
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.56, 0.12),
    [darkMat, darkMat, darkMat, darkMat,
      new THREE.MeshBasicMaterial({ map: makeSignTex(signText, signSub, '#0b1220', accentHex, '#f8fafc') }),
      darkMat],
  );
  sign.position.set(0, H + 0.92, 0); g.add(sign);

  // Cable winch spool facing center
  const winchSide = xPos < 0 ? 0.62 : -0.62;
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 18), steelMat);
  spool.rotation.x = Math.PI / 2; spool.position.set(winchSide, H + 0.25, 0); g.add(spool);

  g.position.x = xPos;
  return g;
}

/* ==================== ARTICULATED 3D PY ROBOT ACROBAT ==================== */
function buildPyAcrobat() {
  const root = new THREE.Group();
  const bodyBlue = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.18, metalness: 0.35, clearcoat: 0.92, clearcoatRoughness: 0.12 });
  const rimCyan = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.8 });
  const torsoGold = new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.24, metalness: 0.55, clearcoat: 0.7 });
  const darkVisor = new THREE.MeshPhysicalMaterial({ color: 0x050b16, roughness: 0.08, metalness: 0.2, clearcoat: 1.0 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.50, 0.44), bodyBlue);
  head.position.y = 0.86; head.castShadow = true; root.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.06), darkVisor);
  visor.position.set(0, 0.87, 0.22); root.add(visor);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), eyeMat);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.13, 0.87, 0.25); eyeR.position.set(0.13, 0.87, 0.25);
  root.add(eyeL, eyeR);

  // Antenna
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), rimCyan);
  ant.position.y = 1.2; root.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  antTip.position.y = 1.32; root.add(antTip);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.34), torsoGold);
  torso.position.y = 0.38; torso.castShadow = true; root.add(torso);
  const chestGlow = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  chestGlow.position.set(0, 0.40, 0.175); root.add(chestGlow);

  // Arms + Balancing Pole Pivot
  const polePivot = new THREE.Group();
  polePivot.position.set(0, 0.44, 0.28);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.35, 10), rimCyan);
  pole.rotation.z = Math.PI / 2; polePivot.add(pole);
  const brass = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.92 });
  [-1.18, 1.18].forEach((bx) => {
    const wt = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), brass);
    wt.position.x = bx; polePivot.add(wt);
  });
  root.add(polePivot);

  const armMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.5 });
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.38, 10), armMat);
  armL.position.set(-0.30, 0.44, 0.14); armL.rotation.x = Math.PI / 2.2; root.add(armL);
  const armR = armL.clone(); armR.position.x = 0.30; root.add(armR);

  // Articulated legs
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.30, 0.15), rimCyan);
  legL.position.set(-0.12, 0.08, 0); legL.castShadow = true; root.add(legL);
  const legR = legL.clone(); legR.position.x = 0.12; root.add(legR);

  return {
    group: root,
    polePivot,
    legL, legR,
    eyeL, eyeR, eyeMat,
    antTip,
    setMood(mood) {
      if (mood === 'panic') {
        eyeMat.color.setHex(0xfb7185);
        eyeL.scale.set(1.3, 1.45, 1); eyeR.scale.set(1.3, 1.45, 1);
      } else if (mood === 'safe' || mood === 'happy') {
        eyeMat.color.setHex(0x4ade80);
        eyeL.scale.set(1.1, 0.85, 1); eyeR.scale.set(1.1, 0.85, 1);
      } else {
        eyeMat.color.setHex(0x38bdf8);
        eyeL.scale.set(1, 1, 1); eyeR.scale.set(1, 1, 1);
      }
    },
  };
}

/* ==================== PROCEDURAL STAGE ENV MAP (PMREM) ==================== */
function buildArenaEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b1222);
  const panel = (w, h, color, pos, rot) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    envScene.add(m);
  };
  // Overhead circus light-bridge softboxes
  panel(14, 5, 0xfef3c7, [0, 8, 1], [Math.PI / 2, 0, 0]);
  // Cyan left tower bounce
  panel(6, 7, 0x38bdf8, [-8, 3, 3], [0, Math.PI / 2.4, 0]);
  // Emerald right tower bounce
  panel(6, 7, 0x4ade80, [8, 3, 3], [0, -Math.PI / 2.4, 0]);
  // Warm amber net glow bounce from below
  panel(10, 4, 0xfb923c, [0, -2, 2], [-Math.PI / 2.2, 0, 0]);
  // Clean front fill panel so Py's visor, arms & trusses shine
  panel(10, 5, 0xe2e8f0, [0, 3, 9], [0, Math.PI, 0]);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt;
}

/* ==================== MAIN 3D TRAPEZE ARENA ==================== */
export function mountTrapeze3D(host, { onPhase } = {}) {
  if (!host) return { play() {}, resetCam() {}, dispose() {} };
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#fde68a;font-size:0.78rem;">WebGL unavailable — try upgrading graphics drivers.</div>';
    return { play() {}, resetCam() {}, dispose() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const w0 = host.clientWidth || 720, h0 = host.clientHeight || 340;
  renderer.setSize(w0, h0, false);
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;';
  host.innerHTML = ''; host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = buildArenaEnv(renderer);
  scene.environment = envRT.texture;
  scene.background = new THREE.Color(0x091020);
  scene.fog = new THREE.FogExp2(0x091020, 0.032);

  const defaultCam = [0, 3.85, 12.2];
  const camera = new THREE.PerspectiveCamera(40, w0 / Math.max(1, h0), 0.1, 100);
  camera.position.set(...defaultCam);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07;
  controls.target.set(0, 2.75, 0);
  controls.minDistance = 5.5; controls.maxDistance = 20;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Balanced studio + theatrical big-top lighting rig
  scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e293b, 1.05));
  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
  keyLight.position.set(4.5, 11.5, 7.5); keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -9; keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9; keyLight.shadow.camera.bottom = -4;
  scene.add(keyLight);

  const leftFill = new THREE.DirectionalLight(0x7dd3fc, 0.95);
  leftFill.position.set(-7, 6, 4); scene.add(leftFill);
  const rightFill = new THREE.DirectionalLight(0x86efac, 0.85);
  rightFill.position.set(7, 6, 4); scene.add(rightFill);
  const frontFill = new THREE.DirectionalLight(0xe2e8f0, 0.72);
  frontFill.position.set(0, 4, 10); scene.add(frontFill);
  const rimLight = new THREE.DirectionalLight(0xfde68a, 1.05);
  rimLight.position.set(0, 7, -8); scene.add(rimLight);

  const pySpot = new THREE.SpotLight(0x38bdf8, 11.0, 26, 0.52, 0.65, 1.15);
  pySpot.position.set(0, 8.8, 3.6);
  const spotTarget = new THREE.Object3D(); scene.add(spotTarget);
  pySpot.target = spotTarget; scene.add(pySpot);

  const netGlowLight = new THREE.PointLight(0xf97316, 1.1, 10);
  netGlowLight.position.set(0, 2.2, 1.6); scene.add(netGlowLight);

  // Arena Stage Floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 48),
    new THREE.MeshStandardMaterial({ map: makeStageFloorTex(), roughness: 0.52, metalness: 0.18 }),
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Two Steel Truss Towers (TRY left, ELSE right)
  scene.add(buildTrussTower(-4.7, 'try:', 'START WALK', '#38bdf8'));
  scene.add(buildTrussTower(4.7, 'else: ✓', 'SAFE FINISH', '#4ade80'));

  // Overhead Light Bridge Truss
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.18, 0.24), new THREE.MeshStandardMaterial({ map: makeBrushedMetalTex('#64748b'), roughness: 0.35, metalness: 0.85 }));
  bridge.position.set(0, 7.6, 0); scene.add(bridge);
  [-3.2, 0, 3.2].forEach((lx) => {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.36, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    can.position.set(lx, 7.35, 0.15); can.rotation.x = 0.25; scene.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), new THREE.MeshBasicMaterial({ color: lx === 0 ? 0xfde68a : 0x38bdf8 }));
    lens.position.set(lx, 7.18, 0.24); lens.rotation.x = Math.PI / 2 + 0.25; scene.add(lens);
  });

  // Tensioned Braided Steel Tightrope Cable
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.1, 4.86, 0),
    new THREE.Vector3(-2.0, 4.81, 0),
    new THREE.Vector3(0, 4.78, 0),
    new THREE.Vector3(2.0, 4.81, 0),
    new THREE.Vector3(4.1, 4.86, 0),
  ]);
  const tightrope = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 44, 0.045, 10, false),
    new THREE.MeshStandardMaterial({ map: makeRopeCableTex(), roughness: 0.32, metalness: 0.86 }),
  );
  tightrope.castShadow = true; scene.add(tightrope);

  // Real-time Deformable Woven Orange Safety Net (except:)
  const NET_W = 5.6, NET_D = 2.6, NET_Y = 2.15;
  const netGeo = new THREE.PlaneGeometry(NET_W, NET_D, 24, 12);
  netGeo.rotateX(-Math.PI / 2);
  const netBasePos = new Float32Array(netGeo.attributes.position.array);
  const netMatOff = makeNetTex(false);
  const netMatOn = makeNetTex(true);
  const netMat = new THREE.MeshStandardMaterial({
    map: netMatOff, transparent: true, side: THREE.DoubleSide, roughness: 0.55,
    emissive: 0xea580c, emissiveIntensity: 0.14,
  });
  const netGroup = new THREE.Group();
  scene.add(netGroup);
  const netMesh = new THREE.Mesh(netGeo, netMat);
  netMesh.position.y = NET_Y; netGroup.add(netMesh);

  // 4 Corner Support Stanchions + Guy Ropes for Safety Net
  const poleMat = new THREE.MeshStandardMaterial({ map: makeBrushedMetalTex('#64748b'), metalness: 0.85, roughness: 0.3 });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const borderBar = new THREE.Mesh(new THREE.BoxGeometry(NET_W + 0.1, 0.06, 0.06), rimMat);
  borderBar.position.set(0, NET_Y, NET_D / 2); netGroup.add(borderBar);
  const borderBack = borderBar.clone(); borderBack.position.z = -NET_D / 2; netGroup.add(borderBack);

  [[-NET_W / 2, -NET_D / 2], [NET_W / 2, -NET_D / 2], [-NET_W / 2, NET_D / 2], [NET_W / 2, NET_D / 2]].forEach(([cx, cz]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, NET_Y, 10), poleMat);
    st.position.set(cx, NET_Y / 2, cz); st.castShadow = true; netGroup.add(st);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), rimMat);
    cap.position.set(cx, NET_Y, cz); netGroup.add(cap);
  });

  // Floating 'except: SAFETY NET' neon plaque on front edge of net
  const netSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.48),
    new THREE.MeshBasicMaterial({ map: makeSignTex('except: SAFETY NET', '', 'rgba(20,10,4,0.9)', '#f97316', '#fdba74'), transparent: true }),
  );
  netSign.position.set(0, NET_Y - 0.32, NET_D / 2 + 0.08); netGroup.add(netSign);

  // Quilted Emerald Landing Pad (finally:)
  const padGroup = new THREE.Group();
  scene.add(padGroup);
  const padGeo = new THREE.BoxGeometry(3.8, 0.36, 2.0);
  const padSide = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 });
  const padTop = new THREE.MeshStandardMaterial({ map: makeQuiltedMatTex(), roughness: 0.35 });
  const finallyPad = new THREE.Mesh(padGeo, [padSide, padSide, padTop, padSide, padSide, padSide]);
  finallyPad.position.set(0, 0.18, 0); finallyPad.receiveShadow = true; finallyPad.castShadow = true;
  padGroup.add(finallyPad);
  const padRim = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.06, 2.12), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
  padRim.position.set(0, 0.04, 0); padGroup.add(padRim);

  // Floating Error Burst Billboard + Spark Particles
  const errSignMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const errSign = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.85), errSignMat);
  errSign.position.set(0, 6.25, 0.2); scene.add(errSign);

  const sparks = [];
  const sparkGrp = new THREE.Group();
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfb7185 : 0xfde047 }));
    sp.visible = false;
    sp.userData = { vx: 0, vy: 0, vz: 0, life: 0 };
    sparks.push(sp); sparkGrp.add(sp);
  }
  scene.add(sparkGrp);

  function triggerSparks(x, y, col = 0xfb7185) {
    sparks.forEach((sp, i) => {
      sp.position.set(x, y, 0);
      const a = (i / sparks.length) * Math.PI * 2;
      const spd = 2.4 + Math.random() * 3.4;
      sp.userData.vx = Math.cos(a) * spd;
      sp.userData.vy = Math.sin(a) * spd + 1.8;
      sp.userData.vz = (Math.random() - 0.5) * 2.5;
      sp.userData.life = 1.0;
      sp.material.color.setHex(i % 3 === 0 ? 0xfde047 : col);
      sp.visible = true;
    });
  }

  // Deform safety net vertex positions dynamically (sag + spring ripple!)
  function updateNetDeform(sagDepth, hitX = 0, rippleT = 0) {
    const arr = netGeo.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = netBasePos[i], bz = netBasePos[i + 2];
      const nx = bx / (NET_W / 2), nz = bz / (NET_D / 2);
      const edgeFade = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
      const dHit = Math.hypot(bx - hitX, bz);
      const baseCat = -0.18 * edgeFade;
      const hitDip = -sagDepth * Math.exp(-dHit * dHit * 0.55) * edgeFade;
      const wave = sagDepth > 0.05 ? Math.sin(dHit * 4.2 - rippleT * 11) * 0.06 * sagDepth * edgeFade : 0;
      arr[i + 1] = baseCat + hitDip + wave;
    }
    netGeo.attributes.position.needsUpdate = true;
    netGeo.computeVertexNormals();
  }
  updateNetDeform(0);

  // Articulated 3D Py Robot
  const py = buildPyAcrobat();
  py.group.position.set(-4.0, 4.92, 0);
  scene.add(py.group);

  // Animation state machine
  const ERR_LABELS = {
    zero: 'ZeroDivisionError',
    val: 'ValueError',
    idx: 'IndexError',
    key: 'KeyError',
  };
  let curKey = 'ok';
  let curCfg = { hasExcept: true, hasElse: true, hasFinally: true };
  let seqTime = 0;
  let sparked = false;
  let netSag = 0, netVel = 0;
  let lastPhase = '';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function emitPhase(p) {
    if (p !== lastPhase) { lastPhase = p; onPhase?.(p, curKey); }
  }

  function play(key = 'ok', cfg = {}) {
    curKey = key;
    curCfg = {
      hasExcept: cfg.hasExcept !== false,
      hasElse: cfg.hasElse !== false,
      hasFinally: cfg.hasFinally !== false,
    };
    netGroup.visible = curCfg.hasExcept;
    padGroup.visible = curCfg.hasFinally;
    seqTime = 0;
    sparked = false;
    netSag = 0; netVel = 0;
    lastPhase = '';
    if (key !== 'ok') {
      errSignMat.map?.dispose();
      const sub = curCfg.hasExcept ? 'CAUGHT BY except:' : 'UNHANDLED! NO except NET';
      errSignMat.map = makeSignTex(`💥 ${ERR_LABELS[key]}!`, sub, '#2a0912', '#fb7185', '#fecdd3');
      errSignMat.needsUpdate = true;
    }
    errSignMat.opacity = 0;
    netMat.map = netMatOff;
    netMat.emissiveIntensity = 0.14;
    netGlowLight.intensity = curCfg.hasExcept ? 0.5 : 0.1;
    py.group.rotation.set(0, 0, 0);
    py.polePivot.rotation.set(0, 0, 0);
    py.setMood('normal');
    if (reduced) { seqTime = 5.5; }
  }

  const ro = new ResizeObserver(() => {
    const w = host.clientWidth || 500, h = host.clientHeight || 300;
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  ro.observe(host);

  let dead = false, rafId = 0, lastNow = performance.now();
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - lastNow) / 1000); lastNow = now;
    seqTime += dt;

    // Update sparks
    sparks.forEach((sp) => {
      if (!sp.visible) return;
      sp.userData.life -= dt * 1.15;
      if (sp.userData.life <= 0) { sp.visible = false; return; }
      sp.userData.vy -= 9.2 * dt;
      sp.position.x += sp.userData.vx * dt;
      sp.position.y += sp.userData.vy * dt;
      sp.position.z += sp.userData.vz * dt;
      sp.rotation.x += dt * 7; sp.rotation.y += dt * 5;
      sp.scale.setScalar(Math.max(0.01, sp.userData.life));
    });

    const isErr = curKey !== 'ok';
    if (!isErr) {
      // Safe Walk -> else -> hop gently onto finally pad!
      if (seqTime < 2.2) {
        emitPhase('try');
        const u = seqTime / 2.2;
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        py.group.position.set(-4.0 + e * 8.0, 4.92 - Math.sin(e * Math.PI) * 0.08, 0);
        py.group.rotation.set(0, 0, Math.sin(seqTime * 9) * 0.05);
        py.polePivot.rotation.z = Math.sin(seqTime * 5.2) * 0.14;
        py.legL.rotation.x = Math.sin(seqTime * 11) * 0.42;
        py.legR.rotation.x = -Math.sin(seqTime * 11) * 0.42;
        pySpot.color.setHex(0x38bdf8);
      } else if (seqTime < 3.1) {
        emitPhase(curCfg.hasElse ? 'else' : 'done');
        py.setMood('happy');
        py.group.position.set(4.0, 4.96 + (curCfg.hasElse ? Math.abs(Math.sin((seqTime - 2.2) * 8)) * 0.18 : 0), 0);
        py.group.rotation.set(0, 0, 0);
        py.polePivot.rotation.z = Math.sin(seqTime * 4) * 0.06;
        pySpot.color.setHex(0x4ade80);
        if (!sparked && curCfg.hasElse) { sparked = true; triggerSparks(4.0, 5.4, 0x4ade80); }
      } else if (curCfg.hasFinally) {
        emitPhase('finally');
        const u = Math.min(1, (seqTime - 3.1) / 1.15);
        const px = 4.0 * (1 - u);
        const arc = Math.sin(u * Math.PI) * 1.4;
        const pyY = 4.96 * (1 - u) + 0.44 * u + arc;
        py.group.position.set(px, pyY, 0);
        py.group.rotation.z = u < 1 ? Math.sin(u * Math.PI) * 0.25 : 0;
        py.polePivot.rotation.z = 0;
        pySpot.color.setHex(0x4ade80);
      } else {
        emitPhase(curCfg.hasElse ? 'else' : 'done');
        py.group.position.set(4.0, 4.96, 0);
        py.group.rotation.set(0, 0, 0);
        pySpot.color.setHex(0x4ade80);
      }
      netSag += (0 - netSag) * dt * 6;
      updateNetDeform(netSag, 0, seqTime);
    } else {
      // Error path: walk to center -> BOOM spark -> fall into except net OR plunge past missing net!
      if (seqTime < 1.35) {
        emitPhase('try');
        const u = seqTime / 1.35;
        py.group.position.set(-4.0 + u * 4.0, 4.92 - Math.sin(u * Math.PI) * 0.08, 0);
        py.group.rotation.set(0, 0, Math.sin(seqTime * 11) * 0.07);
        py.polePivot.rotation.z = Math.sin(seqTime * 6) * 0.22;
        py.legL.rotation.x = Math.sin(seqTime * 12) * 0.45;
        py.legR.rotation.x = -Math.sin(seqTime * 12) * 0.45;
        pySpot.color.setHex(0x38bdf8);
      } else if (!curCfg.hasExcept) {
        // NO except net (try / finally)! Plunge straight down onto finally mat (still cleans up!) then crash!
        if (!sparked) { sparked = true; triggerSparks(0, 5.1, 0xfb7185); py.setMood('panic'); }
        if (seqTime < 2.35) {
          emitPhase('crash');
          const f = (seqTime - 1.35) / 1.0;
          py.group.position.set(0, Math.max(0.44, 4.92 - f * f * 4.55), 0);
          py.group.rotation.z = f * Math.PI * 2;
          py.polePivot.rotation.z = Math.sin(f * 22) * 0.9;
          errSignMat.opacity = Math.min(1, f * 2.5);
          pySpot.color.setHex(0xfb7185);
        } else {
          emitPhase(curCfg.hasFinally ? 'finally' : 'crash');
          py.group.position.set(0, 0.44, 0);
          py.group.rotation.z = Math.PI * 0.5;
          errSignMat.opacity = 1;
          pySpot.color.setHex(0xfb7185);
        }
      } else if (seqTime < 2.08) {
        emitPhase('except');
        if (!sparked) {
          sparked = true;
          triggerSparks(0, 5.1, 0xfb7185);
          py.setMood('panic');
        }
        const f = (seqTime - 1.35) / 0.73; // fall to net
        py.group.position.set(0, 4.92 - f * f * 2.86, 0);
        py.group.rotation.z = f * Math.PI * 1.35;
        py.polePivot.rotation.z = Math.sin(f * 20) * 0.8;
        errSignMat.opacity = Math.min(1, f * 2.4);
        pySpot.color.setHex(0xfb7185);
        netMat.map = netMatOn; netMat.emissiveIntensity = 0.65; netGlowLight.intensity = 3.2;
      } else if (seqTime < 3.55 || !curCfg.hasFinally) {
        // Spring-damper catch & bounce in net!
        emitPhase('except');
        const bT = seqTime - 2.08;
        if (bT < 0.08) { netVel = 7.5; }
        const force = -46 * netSag - 5.8 * netVel;
        netVel += force * dt;
        netSag += netVel * dt;
        py.group.position.set(0, Math.max(1.35, NET_Y - netSag * 0.78 + 0.05), 0);
        py.group.rotation.z = Math.PI * 0.12 * Math.exp(-bT * 2.2) * Math.sin(bT * 10);
        py.polePivot.rotation.z = Math.sin(bT * 9) * 0.35 * Math.exp(-bT * 1.5);
        errSignMat.opacity = Math.max(0.25, 1 - bT * 0.25);
        pySpot.color.setHex(0xf97316);
        updateNetDeform(Math.max(0, netSag), 0, seqTime);
      } else {
        // Settle & hop down to finally: green pad!
        emitPhase('finally');
        py.setMood('safe');
        const u = Math.min(1, (seqTime - 3.55) / 0.85);
        py.group.position.set(0, (NET_Y + 0.05) * (1 - u) + 0.44 * u + Math.sin(u * Math.PI) * 0.55, 0);
        py.group.rotation.z = 0;
        py.polePivot.rotation.z = 0;
        errSignMat.opacity = Math.max(0, 0.45 * (1 - u));
        pySpot.color.setHex(0x4ade80);
        netMat.map = netMatOff; netMat.emissiveIntensity = 0.14; netGlowLight.intensity = 0.6;
        netSag += (0 - netSag) * dt * 5;
        updateNetDeform(Math.max(0, netSag), 0, seqTime);
      }
    }

    spotTarget.position.copy(py.group.position);
    controls.update();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };

  play('ok');
  rafId = requestAnimationFrame(loop);

  return {
    play,
    resetCam() { camera.position.set(...defaultCam); controls.target.set(0, 2.75, 0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      controls.dispose(); envRT.dispose(); renderer.dispose();
    },
  };
}
