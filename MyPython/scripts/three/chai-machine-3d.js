import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== PROCEDURAL PBR CANVAS TEXTURES ==================== */
function makeTex(w, h, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  }
  t.anisotropy = 4;
  return t;
}

function makeWoodTex() {
  return makeTex(512, 256, (ctx, w, h) => {
    const planks = 6;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      const hue = 27 + (p % 3) * 3;
      const lum = 28 + ((p * 7) % 10);
      ctx.fillStyle = `hsl(${hue}, 44%, ${lum}%)`;
      ctx.fillRect(0, y0, w, ph);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = `rgba(${i % 2 ? '35,18,6' : '210,165,115'}, ${0.04 + Math.random() * 0.08})`;
        const gy = y0 + Math.random() * ph;
        ctx.fillRect(0, gy, w, 1 + Math.random() * 2.2);
      }
      ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
      ctx.fillRect(0, y0, w, 1.5);
    }
  }, { repeatX: 2.5, repeatY: 1.5 });
}

function makeSubwayTileTex() {
  return makeTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0e141c';
    ctx.fillRect(0, 0, w, h);
    const cols = 6, rows = 6;
    const tw = w / cols, th = h / rows;
    for (let r = 0; r < rows; r++) {
      const ox = (r % 2) * (tw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * tw + ox + 3;
        const y = r * th + 3;
        const shade = 28 + ((r * 5 + c * 7) & 7);
        const g = ctx.createLinearGradient(x, y, x, y + th);
        g.addColorStop(0, `rgb(${shade + 10}, ${shade + 18}, ${shade + 26})`);
        g.addColorStop(1, `rgb(${shade}, ${shade + 6}, ${shade + 13})`);
        ctx.fillStyle = g;
        ctx.fillRect(x, y, tw - 6, th - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, y, tw - 6, 3);
      }
    }
  }, { repeatX: 3.2, repeatY: 1.8 });
}

function makeBrushedSteelTex() {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#bcc4cf';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = Math.random() * h;
      const v = 165 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.22)`;
      ctx.fillRect(0, y, w, 1);
    }
  }, { repeatX: 1, repeatY: 1 });
}

function makeDripGrateTex() {
  return makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#9aa3af';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#090d14';
    for (let x = 14; x < w - 10; x += 22) {
      for (let y = 14; y < h - 10; y += 22) {
        ctx.beginPath();
        ctx.roundRect(x, y, 12, 12, 4);
        ctx.fill();
      }
    }
  });
}

function makeGranuleTex(baseHex, speckDark, speckLight) {
  return makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 550; i++) {
      ctx.fillStyle = i % 2 === 0 ? speckDark : speckLight;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeSteamTex() {
  return makeTex(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.52)');
    g.addColorStop(0.45, 'rgba(241,245,249,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function makeLabelTex(title, sub, bg = '#1e1b18', accent = '#f59e0b', fg = '#fafaf9', { w = 512, h = 192, fontFamily = 'Georgia, serif', fontWeight = '800', pad = 28 } = {}) {
  return makeTex(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    const bw = Math.max(4, Math.round(Math.min(cw, ch) * 0.04));
    ctx.strokeStyle = accent;
    ctx.lineWidth = bw;
    ctx.strokeRect(bw * 0.9, bw * 0.9, cw - bw * 1.8, ch - bw * 1.8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;

    const maxW = cw - pad * 2;
    let titleSize = Math.round(sub ? ch * 0.30 : ch * 0.48);
    do {
      ctx.font = `${fontWeight} ${titleSize}px ${fontFamily}`;
      titleSize -= 2;
    } while (titleSize > 14 && ctx.measureText(title).width > maxW);
    ctx.fillText(title, cw / 2, sub ? ch * 0.38 : ch * 0.52, maxW);

    if (sub) {
      ctx.fillStyle = accent;
      let subSize = Math.round(ch * 0.16);
      do {
        ctx.font = `700 ${subSize}px monospace`;
        subSize -= 1;
      } while (subSize > 12 && ctx.measureText(sub).width > maxW);
      ctx.fillText(sub, cw / 2, ch * 0.72, maxW);
    }
  });
}

function makeButtonTex(label, sub, bg, border, fg) {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.font = sub ? '900 108px sans-serif' : '900 132px sans-serif';
    ctx.fillText(label, w / 2, sub ? h * 0.42 : h * 0.52);
    if (sub) {
      ctx.font = '800 38px monospace';
      ctx.fillStyle = border;
      ctx.fillText(sub, w / 2, h * 0.76);
    }
  });
}

function makeBadge(text, { sub = '', border = '#4ade80', color = '#f8fafc', w = 320, h = 86, scale = 1.5 } = {}) {
  const draw = (ctx, t, s, bd, fg) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(7, 14, 28, 0.92)';
    ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.strokeStyle = bd;
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxW = w - 24;
    let fs = s ? Math.round(h * 0.34) : Math.round(h * 0.42);
    do {
      ctx.font = `800 ${fs}px monospace`;
      fs -= 1;
    } while (fs > 12 && ctx.measureText(String(t)).width > maxW);
    ctx.fillStyle = fg;
    ctx.fillText(String(t), w / 2, s ? h * 0.38 : h * 0.52, maxW);
    if (s) {
      ctx.fillStyle = bd;
      let sfs = Math.round(h * 0.22);
      do {
        ctx.font = `700 ${sfs}px monospace`;
        sfs -= 1;
      } while (sfs > 11 && ctx.measureText(String(s)).width > maxW);
      ctx.fillText(String(s), w / 2, h * 0.74, maxW);
    }
  };
  const tex = makeTex(w, h, (ctx) => draw(ctx, text, sub, border, color));
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(scale, scale * (h / w), 1);
  sp.renderOrder = 20;
  return {
    sp,
    update(newText, newSub = sub, newBorder = border, newColor = color) {
      draw(tex.image.getContext('2d'), newText, newSub, newBorder, newColor);
      tex.needsUpdate = true;
    },
    dispose() { tex.dispose(); mat.dispose(); }
  };
}

function makeStudioEnv(renderer) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#fff3db');
  g.addColorStop(0.32, '#dbeafe');
  g.addColorStop(0.55, '#475569');
  g.addColorStop(1, '#1c1917');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // Warm cafe softbox highlights for crisp brushed steel & porcelain reflections
  ctx.fillStyle = '#fff7ed';
  ctx.fillRect(28, 12, 72, 24);
  ctx.fillRect(148, 16, 62, 22);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(108, 30, 32, 26);
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromEquirectangular(envTex);
  envTex.dispose();
  pmrem.dispose();
  return rt;
}

/* ==================== REALISTIC LATHE GEOMETRIES ==================== */
function buildCeramicCup(sizeName, { bodyColor = 0xf5f0e6, rimColor = 0xd6cfc2, liquidColor = 0xb46224 }) {
  const dims = {
    Small:  { rBot: 0.24, rTop: 0.30, h: 0.46, handleR: 0.13 },
    Medium: { rBot: 0.27, rTop: 0.34, h: 0.64, handleR: 0.16 },
    Large:  { rBot: 0.30, rTop: 0.38, h: 0.84, handleR: 0.18 },
  }[sizeName];

  const g = new THREE.Group();
  const wallT = 0.035;
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(dims.rBot, 0.0),
    new THREE.Vector2(dims.rBot * 1.03, dims.h * 0.16),
    new THREE.Vector2(dims.rTop * 0.98, dims.h * 0.72),
    new THREE.Vector2(dims.rTop, dims.h),
    new THREE.Vector2(dims.rTop - wallT, dims.h),
    new THREE.Vector2(dims.rTop - wallT * 1.2, dims.h * 0.62),
    new THREE.Vector2(dims.rBot - wallT, 0.06),
    new THREE.Vector2(0.0, 0.06),
  ];
  const cupMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor, roughness: 0.14, metalness: 0.04, clearcoat: 0.85, clearcoatRoughness: 0.12
  });
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), cupMat);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // Thin ceramic rim accent band
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(dims.rTop - 0.016, 0.016, 10, 32),
    new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.25, metalness: 0.25 })
  );
  band.rotation.x = Math.PI / 2; band.position.y = dims.h;
  g.add(band);

  // Curved C-shaped handle
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(dims.handleR, 0.032, 12, 24, Math.PI * 1.05),
    cupMat
  );
  handle.rotation.z = -Math.PI * 0.52;
  handle.position.set(dims.rTop * 0.93, dims.h * 0.52, 0);
  handle.castShadow = true;
  g.add(handle);

  // Subtle printed size dot/tag on front of cup
  const szTex = makeTex(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#44403c';
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fafaf9';
    ctx.font = '800 32px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sizeName[0], w / 2, h / 2 + 2);
  });
  const szDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 20),
    new THREE.MeshBasicMaterial({ map: szTex })
  );
  szDot.position.set(0, dims.h * 0.42, dims.rTop * 0.94);
  g.add(szDot);

  // Dynamic rising drink liquid surface inside the cup
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: liquidColor, roughness: 0.12, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.08
  });
  const liquidH = dims.h * 0.78;
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(dims.rTop - wallT - 0.015, dims.rBot - wallT - 0.01, liquidH, 28),
    liquidMat
  );
  liquid.position.y = 0.065 + liquidH * 0.5;
  liquid.visible = false;
  g.add(liquid);

  // Thin creamy foam top
  const foam = new THREE.Mesh(
    new THREE.CylinderGeometry(dims.rTop - wallT - 0.012, dims.rTop - wallT - 0.012, 0.018, 28),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
  );
  foam.position.y = 0.065 + liquidH + 0.008;
  foam.visible = false;
  g.add(foam);

  g.userData = { sizeName, dims, liquid, liquidMat, foam, liquidH, szTex, cupMat };
  return g;
}

const DRINK_COLORS = { Chai: 0xb86424, Coffee: 0x3b1c0a, Matcha: 0x4d9a3e };
const FOAM_COLORS = { Chai: 0xfde8c8, Coffee: 0xd6a674, Matcha: 0xd9f2c7 };
const ARG_LIST = ['Ginger', 'Cardamom', 'Mint', 'Ice'];
const ARG_COLORS = { Ginger: 0xf59e0b, Cardamom: 0x84cc16, Mint: 0x22c55e, Ice: 0x38bdf8 };
const KW_LIST = [
  { key: 'milk', val: 'Oat', color: 0xfef08a },
  { key: 'temp', val: 'Hot', color: 0xfb7185 },
  { key: 'cup',  val: 'ToGo', color: 0xc084fc }
];

/**
 * Hyper-realistic 3D Pantry Chai Machine Studio (Slide 09 · Coach PC).
 * Features:
 *  - Oak butcher-block counter + glossy tiled backsplash wall
 *  - Top warming shelf above the machine with 3 glass ingredient jars (Chai, Coffee, Matcha) & ceramic sugar bowl + spoon
 *  - Brushed stainless machine with tactile S / M / L + BREW push buttons on its front fascia
 *  - Recessed brew alcove with perforated drip grate, twin-spout brass/chrome tap, practical light & animated pour stream
 *  - Right wooden tray with 3 DRAGGABLE ceramic cups (Small, Medium, Large) you drag right under the tap
 *  - Full *args/**kwargs & Local vs Global 3D stages
 */
export function mountFunctionStudio3D(container, callbacks = {}) {
  const {
    onSelectDrink,
    onSelectSize,
    onSelectSugar,
    onCupPlaced,
    onBrew,
  } = callbacks;

  const width = Math.max(container.clientWidth || 720, 320);
  const height = Math.max(container.clientHeight || 360, 260);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1118);
  scene.fog = new THREE.FogExp2(0x0c1118, 0.02);

  const envRT = makeStudioEnv(renderer);
  scene.environment = envRT.texture;

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
  camera.position.set(0.35, 3.05, 8.75);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minPolarAngle = Math.PI * 0.15;
  controls.minDistance = 4.2;
  controls.maxDistance = 15;
  controls.target.set(0.2, 1.55, 0);
  controls.update();

  // Warm café pantry lighting rig
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1f16, 0.78));

  const key = new THREE.DirectionalLight(0xfff4df, 2.15);
  key.position.set(4.5, 9.2, 7.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const fillCool = new THREE.DirectionalLight(0xbad6f5, 0.85);
  fillCool.position.set(-7, 4.5, 6);
  scene.add(fillCool);

  const rim = new THREE.DirectionalLight(0xfde68a, 0.95);
  rim.position.set(-4, 6.5, -5.5);
  scene.add(rim);

  // Warm under-alcove practical lamp illuminating the tap & cup
  const alcoveLight = new THREE.PointLight(0xffdfb0, 7.5, 6.5, 1.8);
  alcoveLight.position.set(-1.1, 1.28, 0.55);
  scene.add(alcoveLight);

  // Overhead shelf lamp illuminating jars & sugar bowl above the machine
  const shelfLight = new THREE.PointLight(0xfff2d6, 9.5, 8.5, 1.6);
  shelfLight.position.set(-1.1, 4.45, 1.5);
  scene.add(shelfLight);

  // Track disposables cleanly
  const disposables = [];
  const trackTex = (t) => { disposables.push(t); return t; };
  const badges = [];
  const trackBadge = (text, opts) => { const b = makeBadge(text, opts); badges.push(b); return b; };

  /* ==================== SHARED PANTRY COUNTER & SUBWAY TILE BACKSPLASH ==================== */
  const woodTex = trackTex(makeWoodTex());
  const tileTex = trackTex(makeSubwayTileTex());
  const steelTex = trackTex(makeBrushedSteelTex());
  const grateTex = trackTex(makeDripGrateTex());
  const steamTex = trackTex(makeSteamTex());

  const counterMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.06 });
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.36, 6.2), counterMat);
  counterTop.position.set(0, -0.18, 0.4);
  counterTop.receiveShadow = true;
  scene.add(counterTop);

  // Subtle dark walnut front bevel trim
  const counterLip = new THREE.Mesh(
    new THREE.BoxGeometry(13.55, 0.14, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x2b1b12, roughness: 0.5 })
  );
  counterLip.position.set(0, -0.07, 3.5);
  scene.add(counterLip);

  // Glossy dark subway-tiled pantry backsplash wall
  const wallMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.28, metalness: 0.12 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.5, 7.2, 0.25), wallMat);
  backWall.position.set(0, 3.25, -2.55);
  backWall.receiveShadow = true;
  scene.add(backWall);

  /* ==================== STAGE 1: HYPER-REALISTIC CHAI / ESPRESSO MACHINE ==================== */
  const brewGroup = new THREE.Group();
  scene.add(brewGroup);

  const steelMat = new THREE.MeshStandardMaterial({
    map: steelTex, color: 0xe2e8f0, roughness: 0.22, metalness: 0.88
  });
  const darkBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.42, metalness: 0.55 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.09, metalness: 0.96 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.24, metalness: 0.88 });

  // Machine sits slightly left-of-center so the 3-cup tray sits spaciously on the RIGHT
  const MX = -1.1;

  // Rubber feet
  [[-1.3, 0.72], [1.3, 0.72], [-1.3, -0.92], [1.3, -0.92]].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 14), darkBodyMat);
    foot.position.set(MX + fx, 0.04, fz);
    brewGroup.add(foot);
  });

  // Lower base plinth & recessed Drip Tray Deck
  const dripDeck = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.22, 2.05), steelMat);
  dripDeck.position.set(MX, 0.19, -0.05);
  dripDeck.castShadow = true; dripDeck.receiveShadow = true;
  brewGroup.add(dripDeck);

  // Perforated metal drip grate directly below the tap (DROP TARGET!)
  const grateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.45, 0.03, 0.95),
    new THREE.MeshStandardMaterial({ map: grateTex, roughness: 0.28, metalness: 0.85 })
  );
  grateMesh.position.set(MX, 0.315, 0.48);
  grateMesh.receiveShadow = true;
  brewGroup.add(grateMesh);

  // Glowing target placement ring on the drip grate when dragging a cup
  const dropRingMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const dropRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 32), dropRingMat);
  dropRing.rotation.x = -Math.PI / 2;
  dropRing.position.set(MX, 0.335, 0.48);
  brewGroup.add(dropRing);

  // Rear vertical tower + side stainless cheeks (creates recessed brew alcove!)
  const backTower = new THREE.Mesh(new THREE.BoxGeometry(3.12, 2.35, 1.05), darkBodyMat);
  backTower.position.set(MX, 1.46, -0.6);
  backTower.castShadow = true; backTower.receiveShadow = true;
  brewGroup.add(backTower);

  // Mirror stainless backplate inside alcove
  const backMirror = new THREE.Mesh(
    new THREE.PlaneGeometry(2.75, 1.38),
    new THREE.MeshStandardMaterial({ map: steelTex, color: 0xcbd5e1, roughness: 0.16, metalness: 0.92 })
  );
  backMirror.position.set(MX, 1.0, -0.06);
  brewGroup.add(backMirror);

  // Side brushed-steel cheek panels
  [-1.51, 1.51].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.38, 1.98), steelMat);
    cheek.position.set(MX + sx, 1.48, -0.1);
    cheek.castShadow = true;
    brewGroup.add(cheek);
  });

  // Upper overhanging Brew Head / Fascia Box (holds S / M / L + BREW buttons!)
  const headBox = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.94, 1.98), steelMat);
  headBox.position.set(MX, 2.18, -0.02);
  headBox.castShadow = true; headBox.receiveShadow = true;
  brewGroup.add(headBox);

  // Dark fascia strip on the front of the head housing buttons
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(2.94, 0.72, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.32, metalness: 0.65 })
  );
  fascia.position.set(MX, 2.18, 0.98);
  brewGroup.add(fascia);

  // Engraved brass nameplate on left side of fascia (matched 2.64:1 aspect!)
  const plateTex = trackTex(makeLabelTex('def make_drink()', 'PANTRY BREWER', '#111317', '#d4a24c', '#fef3c7', { w: 512, h: 194, fontFamily: 'monospace', pad: 30 }));
  const nameplate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 0.44),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.34, metalness: 0.35 })
  );
  nameplate.position.set(MX - 0.82, 2.18, 1.026);
  brewGroup.add(nameplate);

  // Subtle top warming shelf deck + chrome guard rail ABOVE the machine
  const shelfDeck = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.09, 2.02), steelMat);
  shelfDeck.position.set(MX, 2.69, -0.02);
  shelfDeck.receiveShadow = true; shelfDeck.castShadow = true;
  brewGroup.add(shelfDeck);

  // Chrome guard rail around the top ingredient shelf
  const railZ = 0.92;
  const railFront = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 3.16, 12), chromeMat);
  railFront.rotation.z = Math.PI / 2; railFront.position.set(MX, 2.95, railZ);
  brewGroup.add(railFront);
  [-1.54, 1.54].forEach((rx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 10), chromeMat);
    post.position.set(MX + rx, 2.83, railZ);
    brewGroup.add(post);
    const sideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.88, 10), chromeMat);
    sideRail.rotation.x = Math.PI / 2; sideRail.position.set(MX + rx, 2.95, -0.02);
    brewGroup.add(sideRail);
  });

  // ---- TAP / GROUP HEAD & TWIN POUR SPOUTS BELOW THE MACHINE ----
  const groupRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.16, 28), brassMat);
  groupRing.position.set(MX, 1.64, 0.48);
  groupRing.castShadow = true;
  brewGroup.add(groupRing);

  const portafilter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.14, 24), chromeMat);
  portafilter.position.set(MX, 1.52, 0.48);
  brewGroup.add(portafilter);

  // Portafilter side handle jutting diagonally
  const pfArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 12), chromeMat);
  pfArm.rotation.z = Math.PI / 2; pfArm.position.set(MX + 0.4, 1.52, 0.56);
  pfArm.rotation.y = -0.35;
  brewGroup.add(pfArm);
  const pfGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.42, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.45 })
  );
  pfGrip.rotation.z = Math.PI / 2; pfGrip.rotation.y = -0.35;
  pfGrip.position.set(MX + 0.72, 1.52, 0.68);
  brewGroup.add(pfGrip);

  // Brass Tap Spout descending right above the drip grate
  const tapStem = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.22, 16), chromeMat);
  tapStem.position.set(MX, 1.38, 0.48);
  brewGroup.add(tapStem);
  [-0.08, 0.08].forEach((sx) => {
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.15, 12), chromeMat);
    spout.position.set(MX + sx, 1.26, 0.48);
    spout.rotation.z = sx < 0 ? 0.22 : -0.22;
    brewGroup.add(spout);
  });

  // Animated Drink Stream pouring from twin spouts down into the cup
  const streamMat = new THREE.MeshPhysicalMaterial({
    color: DRINK_COLORS.Chai, roughness: 0.1, clearcoat: 1.0, emissive: 0x5c2d0c, emissiveIntensity: 0.25
  });
  const streamL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.78, 10), streamMat);
  const streamR = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.78, 10), streamMat);
  streamL.position.set(MX - 0.07, 0.85, 0.48);
  streamR.position.set(MX + 0.07, 0.85, 0.48);
  streamL.visible = streamR.visible = false;
  brewGroup.add(streamL, streamR);

  // ---- CLICKABLE TACTILE SIZE BUTTONS (S / M / L) & BREW BUTTON — UPRIGHT CIRCULAR FACES ----
  const clickables = [];
  const sizeButtons = {};
  ['Small', 'Medium', 'Large'].forEach((sz, idx) => {
    const x = MX + 0.02 + idx * 0.36;
    const btnGroup = new THREE.Group();
    btnGroup.position.set(x, 2.24, 1.025);

    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.04, 28), chromeMat);
    bezel.rotation.x = Math.PI / 2;
    btnGroup.add(bezel);

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.055, 28), darkBodyMat);
    cyl.rotation.x = Math.PI / 2;
    cyl.position.z = 0.02;
    btnGroup.add(cyl);

    const offTex = trackTex(makeButtonTex(sz[0], '', '#1e2430', '#d97706', '#f8fafc'));
    const onTex  = trackTex(makeButtonTex(sz[0], '', '#f59e0b', '#fef08a', '#111827'));
    const faceMat = new THREE.MeshBasicMaterial({ map: offTex, transparent: true });
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.118, 32), faceMat);
    face.position.z = 0.052;
    face.userData = { kind: 'size', value: sz };
    btnGroup.add(face);

    cyl.userData = { kind: 'size', value: sz };
    btnGroup.userData = { baseZ: 1.025, faceMat, offTex, onTex };
    brewGroup.add(btnGroup);
    sizeButtons[sz] = btnGroup;
    clickables.push(face, cyl);
  });

  // Physical Green/Red BREW Push Button on far right of fascia (upright circular face!)
  const brewTexOk  = trackTex(makeButtonTex('▶', 'BREW', '#14532d', '#4ade80', '#f0fdf4'));
  const brewTexErr = trackTex(makeButtonTex('!', 'NONE', '#7f1d1d', '#fb7185', '#ffe4e6'));
  const brewBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.188, 0.045, 28), chromeMat);
  brewBezel.rotation.x = Math.PI / 2;
  brewBezel.position.set(MX + 1.18, 2.18, 1.025);
  brewGroup.add(brewBezel);

  const brewBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.065, 28), darkBodyMat);
  brewBtn.rotation.x = Math.PI / 2;
  brewBtn.position.set(MX + 1.18, 2.18, 1.046);
  brewBtn.userData = { kind: 'brew' };
  brewGroup.add(brewBtn);

  const brewFaceMat = new THREE.MeshBasicMaterial({ map: brewTexOk, transparent: true });
  const brewFace = new THREE.Mesh(new THREE.CircleGeometry(0.145, 32), brewFaceMat);
  brewFace.position.set(MX + 1.18, 2.18, 1.084);
  brewFace.userData = { kind: 'brew' };
  brewGroup.add(brewFace);
  clickables.push(brewBtn, brewFace);

  // Crisp SIZE plate matching exact 4.63:1 aspect ratio
  const szCapTex = trackTex(makeLabelTex('SIZE', '', '#16191f', '#94a3b8', '#e2e8f0', { w: 512, h: 112, fontFamily: 'sans-serif', pad: 24 }));
  const szCap = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.19), new THREE.MeshBasicMaterial({ map: szCapTex }));
  szCap.position.set(MX + 0.38, 1.97, 1.026);
  brewGroup.add(szCap);

  // Status LED dome (Green = return cup, Red = print() only / None)
  const statusLedMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.4, roughness: 0.18 });
  const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), statusLedMat);
  statusLed.position.set(MX + 1.18, 2.47, 1.03);
  brewGroup.add(statusLed);

  /* ==================== GLASS INGREDIENT JARS + SUGAR BOWL (ABOVE THE MACHINE) ==================== */
  const jarGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.06, metalness: 0.05,
    clearcoat: 1.0, clearcoatRoughness: 0.05, depthWrite: false
  });
  const jarDefs = [
    { name: 'Chai',   x: MX - 1.12, fill: '#9a4f1b', dark: '#5e2c0b', light: '#c97b3e', labelBg: '#3b1e0a', accent: '#f59e0b' },
    { name: 'Coffee', x: MX - 0.38, fill: '#2b180e', dark: '#170b05', light: '#57321d', labelBg: '#1c120d', accent: '#d97706' },
    { name: 'Matcha', x: MX + 0.36, fill: '#4d9a3e', dark: '#2d6322', light: '#7bc666', labelBg: '#142c10', accent: '#86efac' },
  ];
  const jars = {};
  jarDefs.forEach((jd) => {
    const jg = new THREE.Group();
    jg.position.set(jd.x, 2.74, -0.05);

    // Ingredient granules cylinder inside
    const gTex = trackTex(makeGranuleTex(jd.fill, jd.dark, jd.light));
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.56, 22),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.88 })
    );
    fill.position.y = 0.29;
    jg.add(fill);

    // Clear glass jar outer shell
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.82, 26), jarGlassMat);
    shell.position.y = 0.41; shell.castShadow = true;
    shell.userData = { kind: 'drink', value: jd.name };
    jg.add(shell);

    // Glass rim neck
    const neck = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 10, 24), jarGlassMat);
    neck.rotation.x = Math.PI / 2; neck.position.y = 0.82;
    jg.add(neck);

    // Brushed brass/steel lid + knob
    const lidGroup = new THREE.Group();
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.08, 24), brassMat);
    lid.position.y = 0.86; lid.castShadow = true;
    lidGroup.add(lid);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), brassMat);
    knob.position.y = 0.94;
    lidGroup.add(knob);
    jg.add(lidGroup);

    // Curved front label band (aspect matched to arc length 0.446 : height 0.24 = 1.86:1)
    const lTex = trackTex(makeLabelTex(jd.name.toUpperCase(), '', jd.labelBg, jd.accent, '#fafaf9', { w: 512, h: 220, pad: 28 }));
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.286, 0.286, 0.24, 24, 1, true, -0.78, 1.56),
      new THREE.MeshStandardMaterial({ map: lTex, roughness: 0.55 })
    );
    label.position.y = 0.34;
    jg.add(label);

    // Active highlight halo ring beneath selected jar
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.35, 28), haloMat);
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.015;
    jg.add(halo);

    jg.userData = { name: jd.name, lidGroup, halo, baseY: 2.74 };
    jars[jd.name] = jg;
    clickables.push(shell);
    brewGroup.add(jg);
  });

  // Ceramic Sugar Bowl with Granulated Mound, Cubes & Metal Spoon (far right of top shelf!)
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(MX + 1.16, 2.74, 0.05);
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.36, 0.32),
    new THREE.Vector2(0.32, 0.36),
    new THREE.Vector2(0.28, 0.30),
    new THREE.Vector2(0.18, 0.06),
    new THREE.Vector2(0.0, 0.06),
  ];
  const bowlMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f2ea, roughness: 0.16, clearcoat: 0.8 });
  const bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 30), bowlMat);
  bowlMesh.castShadow = true; bowlMesh.receiveShadow = true;
  bowlMesh.userData = { kind: 'sugar' };
  bowlGroup.add(bowlMesh);

  // Granulated white sugar mound inside bowl
  const sugTex = trackTex(makeGranuleTex('#f8fafc', '#e2e8f0', '#ffffff'));
  const sugarMound = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ map: sugTex, roughness: 0.92 })
  );
  sugarMound.scale.set(1, 0.42, 1);
  sugarMound.position.y = 0.24;
  bowlGroup.add(sugarMound);

  // Two cute crisp sugar cubes sitting atop the mound (visibility reflects sugar 0/1/2!)
  const sugarCubes = [0, 1].map((i) => {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ map: sugTex, roughness: 0.88 })
    );
    cube.position.set(i === 0 ? -0.07 : 0.08, 0.35, i === 0 ? 0.04 : -0.05);
    cube.rotation.y = i === 0 ? 0.3 : -0.4;
    cube.castShadow = true;
    bowlGroup.add(cube);
    return cube;
  });

  // Resting stainless teaspoon sticking out of the sugar bowl
  const spoonHandle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.012, 0.46), chromeMat);
  spoonHandle.position.set(0.14, 0.39, 0.12);
  spoonHandle.rotation.set(0.68, 0.35, 0);
  bowlGroup.add(spoonHandle);

  const sugLblTex = trackTex(makeLabelTex('SUGAR', '', '#f5f0e6', '#94a3b8', '#1e293b', { w: 256, h: 92, fontFamily: 'sans-serif', pad: 18 }));
  const sugBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.13), new THREE.MeshBasicMaterial({ map: sugLblTex }));
  sugBadge.position.set(0, 0.18, 0.348);
  bowlGroup.add(sugBadge);

  clickables.push(bowlMesh);
  brewGroup.add(bowlGroup);

  /* ==================== RIGHT-SIDE WOODEN TRAY WITH 3 DRAGGABLE CERAMIC CUPS ==================== */
  const trayGroup = new THREE.Group();
  const TRAY_X = 2.65;
  const TRAY_Y = 0.07;
  const trayWood = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.14, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.55 })
  );
  trayWood.position.set(TRAY_X, TRAY_Y, 0.45);
  trayWood.castShadow = true; trayWood.receiveShadow = true;
  trayGroup.add(trayWood);

  // Subtle tray rim
  [[0, 0.74, 2.85, 0.08], [0, -0.74, 2.85, 0.08], [-1.39, 0, 0.08, 1.55], [1.39, 0, 0.08, 1.55]].forEach(([rx, rz, rw, rd]) => {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(rw, 0.09, rd),
      new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.5 })
    );
    r.position.set(TRAY_X + rx, TRAY_Y + 0.09, 0.45 + rz);
    trayGroup.add(r);
  });

  // Tray label plate in front (matched 4.69:1 aspect ratio)
  const trayLblTex = trackTex(makeLabelTex('DRAG A CUP → TAP', '', '#2b1b12', '#d4a24c', '#fef3c7', { w: 512, h: 110, fontFamily: 'sans-serif', pad: 24 }));
  const trayLbl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), new THREE.MeshBasicMaterial({ map: trayLblTex }));
  trayLbl.rotation.x = -0.35;
  trayLbl.position.set(TRAY_X, 0.14, 1.38);
  trayGroup.add(trayLbl);
  brewGroup.add(trayGroup);

  const cupSpecs = [
    { size: 'Small',  x: TRAY_X - 0.88, body: 0xe7dfd5, rim: 0xc26d27 },
    { size: 'Medium', x: TRAY_X,        body: 0xf8f6f2, rim: 0x0f766e },
    { size: 'Large',  x: TRAY_X + 0.88, body: 0xeef2f6, rim: 0x1d4ed8 },
  ];
  const cups = [];
  const cupDragTargets = [];
  const CUP_DROP_POS = new THREE.Vector3(MX, 0.33, 0.48);

  cupSpecs.forEach((cs) => {
    const homePos = new THREE.Vector3(cs.x, 0.145, 0.45);
    const cup = buildCeramicCup(cs.size, { bodyColor: cs.body, rimColor: cs.rim, liquidColor: DRINK_COLORS.Chai });
    cup.position.copy(homePos);
    cup.userData.home = homePos.clone();
    cup.userData.goal = homePos.clone();
    cup.userData.fillTarget = 0;
    cup.userData.fillCur = 0;
    cup.userData.sizeName = cs.size;
    // Mark all child meshes for drag raycast
    cup.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.cupRef = cup;
        cupDragTargets.push(ch);
      }
    });
    cups.push(cup);
    brewGroup.add(cup);

    // Subtle coaster ring under each tray slot
    const coaster = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.34, 24),
      new THREE.MeshBasicMaterial({ color: 0xd4a24c, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    coaster.rotation.x = -Math.PI / 2;
    coaster.position.set(cs.x, 0.143, 0.45);
    trayGroup.add(coaster);
  });

  // Soft wispy rising steam sprites (NOT opaque grey balls!)
  const steamSprites = [];
  for (let i = 0; i < 8; i++) {
    const sm = new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0.0, depthWrite: false });
    const sp = new THREE.Sprite(sm);
    sp.userData = { phase: i / 8, drift: (Math.random() - 0.5) * 0.25 };
    sp.position.set(MX, 1.0, 0.48);
    sp.scale.set(0.32, 0.32, 1);
    brewGroup.add(sp);
    steamSprites.push(sp);
  }

  // Red "None" holographic pill (only visible in print()-only mode after brewing!)
  const bNone = trackBadge('return → None!', { sub: 'print() gave no cup', border: '#fb7185', color: '#fecdd3', scale: 1.5 });
  bNone.sp.position.set(MX, 1.32, 1.15);
  bNone.sp.visible = false;
  brewGroup.add(bNone.sp);

  /* ==================== STAGE 2: REALISTIC PANTRY *ARGS CADDY & **KWARGS CASE ==================== */
  const packGroup = new THREE.Group();
  packGroup.visible = false;
  scene.add(packGroup);

  const buildGlassCase = (cx, baseColor, rimColor) => {
    const cg = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(3.45, 0.18, 2.05),
      new THREE.MeshStandardMaterial({ color: baseColor, roughness: 0.38, metalness: 0.35 })
    );
    base.position.set(cx, 0.09, 0.22); base.receiveShadow = true; base.castShadow = true;
    cg.add(base);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(3.38, 1.38, 1.98),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.11, roughness: 0.06, clearcoat: 1.0, depthWrite: false })
    );
    glass.position.set(cx, 0.87, 0.22);
    cg.add(glass);

    // Thin brushed metal frame posts & top trim (realistic vitrine!)
    const fMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.24, metalness: 0.85 });
    [[-1.69, -0.99], [1.69, -0.99], [-1.69, 0.99], [1.69, 0.99]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.05), fMat);
      post.position.set(cx + px, 0.87, 0.22 + pz);
      cg.add(post);
    });
    [[0, -0.99, 3.43, 0.05], [0, 0.99, 3.43, 0.05]].forEach(([tx, tz, tw, td]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.045, td), fMat);
      bar.position.set(cx + tx, 1.57, 0.22 + tz);
      cg.add(bar);
    });
    [-1.69, 1.69].forEach((tx) => {
      const sbar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 2.02), fMat);
      sbar.position.set(cx + tx, 1.57, 0.22);
      cg.add(sbar);
    });
    packGroup.add(cg);
  };

  buildGlassCase(-2.15, 0x0e4f73, 0x7dd3fc);
  buildGlassCase(2.15, 0x5c3a21, 0xd4a24c);

  const dishMat = new THREE.MeshPhysicalMaterial({ color: 0xf5f0e6, roughness: 0.18, clearcoat: 0.75 });
  const makeMiniDish = (radius = 0.36, mat = dishMat) => {
    const pts = [
      new THREE.Vector2(0, 0), new THREE.Vector2(radius * 0.7, 0),
      new THREE.Vector2(radius, 0.09), new THREE.Vector2(radius - 0.03, 0.1),
      new THREE.Vector2(radius * 0.65, 0.028), new THREE.Vector2(0, 0.028),
    ];
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  // Sculpted real ingredients for *args (Tuple Caddy)
  function buildArgIngredient(name) {
    const g = new THREE.Group();
    if (name === 'Ginger') {
      g.add(makeMiniDish(0.38));
      const skin = new THREE.MeshStandardMaterial({ color: 0xc29258, roughness: 0.85 });
      const flesh = new THREE.MeshStandardMaterial({ color: 0xf7e39c, roughness: 0.68 });
      // Knobby branching rhizome
      const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 8, 16), skin);
      main.rotation.z = 1.25; main.position.set(0, 0.15, 0); main.castShadow = true; g.add(main);
      const knob1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 8, 14), skin);
      knob1.rotation.set(0.35, 0.5, 0.55); knob1.position.set(0.13, 0.24, 0.07); knob1.castShadow = true; g.add(knob1);
      const knob2 = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), skin);
      knob2.position.set(-0.18, 0.18, -0.05); knob2.scale.set(1.2, 0.85, 0.9); knob2.castShadow = true; g.add(knob2);
      // Freshly sliced pale yellow ginger coins in front
      [[-0.08, 0.06, 0.2, 0.1], [0.1, 0.085, 0.18, -0.2]].forEach(([sx, sy, sz, rz]) => {
        const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.032, 16), flesh);
        coin.position.set(sx, sy, sz); coin.rotation.set(0.2, 0, rz); coin.castShadow = true; g.add(coin);
      });
    } else if (name === 'Cardamom') {
      g.add(makeMiniDish(0.37, brassMat));
      const podPts = [
        new THREE.Vector2(0, -0.13), new THREE.Vector2(0.032, -0.08),
        new THREE.Vector2(0.062, 0), new THREE.Vector2(0.034, 0.08), new THREE.Vector2(0, 0.14)
      ];
      const podGeo = new THREE.LatheGeometry(podPts, 10);
      const podMat = new THREE.MeshStandardMaterial({ color: 0x7da14c, roughness: 0.72 });
      const podMat2 = new THREE.MeshStandardMaterial({ color: 0x9ab85e, roughness: 0.76 });
      [
        [-0.14, 0.09, 0.04, 1.3, 0.2, 0.4],
        [0.02,  0.10, -0.11, 1.4, -0.1, 1.2],
        [0.14,  0.09, 0.08, 1.35, 0.3, -0.8],
        [-0.03, 0.15, 0.05, 1.2, 0.5, 0.2],
        [0.08,  0.14, -0.02, 1.45, -0.2, -0.3],
        [-0.12, 0.09, -0.12, 1.5, 0.1, 0.9],
      ].forEach(([x, y, z, rx, ry, rz], i) => {
        const pod = new THREE.Mesh(podGeo, i % 2 === 0 ? podMat : podMat2);
        pod.position.set(x, y, z); pod.rotation.set(rx, ry, rz); pod.castShadow = true;
        g.add(pod);
      });
    } else if (name === 'Mint') {
      g.add(makeMiniDish(0.34, new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.5, roughness: 0.1 })));
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.42, side: THREE.DoubleSide });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.48, side: THREE.DoubleSide });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.56, 8), stemMat);
      stem.position.set(0, 0.3, 0); stem.rotation.z = -0.12; g.add(stem);
      const leafShape = new THREE.Shape();
      leafShape.moveTo(0, 0);
      leafShape.quadraticCurveTo(0.11, 0.08, 0.09, 0.22);
      leafShape.quadraticCurveTo(0.04, 0.31, 0, 0.35);
      leafShape.quadraticCurveTo(-0.04, 0.31, -0.09, 0.22);
      leafShape.quadraticCurveTo(-0.11, 0.08, 0, 0);
      const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.012, bevelEnabled: false });
      [
        [0.01, 0.14, 0,  -1.05, 0.1,  -0.9],
        [0.01, 0.16, 0,  -1.05, -0.2,  0.9],
        [0.02, 0.30, 0.02, -0.95, 1.3, -0.7],
        [0.02, 0.32, -0.02, -0.95, -1.3, 0.7],
        [0.03, 0.44, 0,  -0.8, 0.3, -0.6],
        [0.03, 0.46, 0,  -0.8, -0.3, 0.6],
        [0.04, 0.55, 0,  -0.45, 0, 0],
      ].forEach(([lx, ly, lz, rx, ry, rz], i) => {
        const lf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMat : leafMat2);
        lf.position.set(lx, ly, lz); lf.rotation.set(rx, ry, rz); lf.castShadow = true;
        g.add(lf);
      });
    } else {
      // Translucent frosted ice cubes in a brushed steel chill bowl
      g.add(makeMiniDish(0.38, steelMat));
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.72, roughness: 0.08,
        clearcoat: 1.0, clearcoatRoughness: 0.06, metalness: 0.05
      });
      const cubeGeo = new THREE.BoxGeometry(0.24, 0.22, 0.24);
      [
        [-0.12, 0.14, 0.06, 0.12, 0.4, -0.08],
        [0.12,  0.14, -0.06, -0.06, -0.35, 0.1],
        [0.0,   0.33, 0.0, 0.22, 0.7, 0.14],
      ].forEach(([ix, iy, iz, rx, ry, rz]) => {
        const cube = new THREE.Mesh(cubeGeo, iceMat);
        cube.position.set(ix, iy, iz); cube.rotation.set(rx, ry, rz); cube.castShadow = true;
        g.add(cube);
      });
    }
    return g;
  }

  // Sculpted real options for **kwargs (Dict Case)
  function buildKwOption(key) {
    const g = new THREE.Group();
    if (key === 'milk') {
      // Realistic Oat Milk Carton with gabled roof + twist cap + front label
      const cMat = new THREE.MeshStandardMaterial({ color: 0xf7eed9, roughness: 0.55 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.42), cMat);
      body.position.y = 0.42; body.castShadow = true; g.add(body);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.38, 0.26, 4),
        new THREE.MeshStandardMaterial({ color: 0xebd7aa, roughness: 0.52 })
      );
      roof.rotation.y = Math.PI / 4; roof.scale.set(1.06, 1, 0.8); roof.position.y = 0.96; roof.castShadow = true;
      g.add(roof);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.09, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 })
      );
      cap.position.set(0.11, 0.95, 0.11); cap.rotation.x = 0.38; g.add(cap);
      const mTex = trackTex(makeLabelTex('OAT MILK', 'dairy-free', '#f5e8c8', '#b45309', '#451a03', { w: 256, h: 192, fontFamily: 'Georgia, serif', pad: 18 }));
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.38), new THREE.MeshBasicMaterial({ map: mTex }));
      lbl.position.set(0, 0.46, 0.214); g.add(lbl);
    } else if (key === 'temp') {
      // Realistic Crimson Insulated Thermos Flask with chrome cap & 85°C dial
      const tPts = [
        new THREE.Vector2(0, 0), new THREE.Vector2(0.24, 0),
        new THREE.Vector2(0.26, 0.06), new THREE.Vector2(0.25, 0.72),
        new THREE.Vector2(0.19, 0.86), new THREE.Vector2(0.19, 0.94), new THREE.Vector2(0, 0.94)
      ];
      const flask = new THREE.Mesh(
        new THREE.LatheGeometry(tPts, 28),
        new THREE.MeshPhysicalMaterial({ color: 0xbe123c, roughness: 0.22, metalness: 0.45, clearcoat: 0.8 })
      );
      flask.castShadow = true; g.add(flask);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 24), chromeMat);
      lid.position.y = 0.99; lid.castShadow = true; g.add(lid);
      const dialTex = trackTex(makeButtonTex('85°', 'HOT', '#1c1917', '#fb7185', '#fef08a'));
      const dial = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshBasicMaterial({ map: dialTex, transparent: true }));
      dial.position.set(0, 0.48, 0.258); g.add(dial);
    } else {
      // Realistic Kraft Paper Takeaway Cup with corrugated sleeve & domed sip lid
      const paper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.21, 0.78, 28),
        new THREE.MeshStandardMaterial({ color: 0xf8f5ef, roughness: 0.75 })
      );
      paper.position.y = 0.39; paper.castShadow = true; g.add(paper);
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.265, 0.23, 0.32, 28),
        new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.9 })
      );
      sleeve.position.y = 0.4; g.add(sleeve);
      const lidBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.315, 0.305, 0.09, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38 })
      );
      lidBase.position.y = 0.81; g.add(lidBase);
      const lidTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.29, 0.07, 28),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
      );
      lidTop.position.y = 0.88; g.add(lidTop);
      const cTex = trackTex(makeLabelTex('TO-GO', 'kraft cup', '#8c6239', '#fef3c7', '#fffbeb', { w: 256, h: 120, fontFamily: 'sans-serif', pad: 16 }));
      const clbl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.16), new THREE.MeshBasicMaterial({ map: cTex }));
      clbl.position.set(0, 0.4, 0.258); g.add(clbl);
    }
    return g;
  }

  const argMeshes = {};
  const argSlots = [
    [-2.95, 0.18, -0.15],
    [-1.40, 0.18, -0.15],
    [-2.95, 0.18,  0.65],
    [-1.40, 0.18,  0.65],
  ];
  ARG_LIST.forEach((name, idx) => {
    const g = buildArgIngredient(name);
    const lb = trackBadge(name, { border: '#38bdf8', color: '#f8fafc', w: 200, h: 54, scale: 0.82 });
    lb.sp.position.set(0, name === 'Mint' ? 0.88 : 0.62, 0);
    g.add(lb.sp);
    const [sx, sy, sz] = argSlots[idx];
    g.userData = { home: new THREE.Vector3(sx, sy, sz), out: new THREE.Vector3(sx, 2.75, sz - 1.0) };
    g.position.copy(g.userData.home);
    packGroup.add(g);
    argMeshes[name] = g;
  });

  const kwMeshes = {};
  const kwX = [1.18, 2.15, 3.12];
  KW_LIST.forEach((item, idx) => {
    const g = buildKwOption(item.key);
    const lb = trackBadge(`${item.key}="${item.val}"`, { border: '#facc15', color: '#fef9c3', w: 260, h: 58, scale: 1.02 });
    lb.sp.position.set(0, 1.32, 0);
    g.add(lb.sp);
    g.userData = { home: new THREE.Vector3(kwX[idx], 0.18, 0.25), out: new THREE.Vector3(kwX[idx], 2.95, -1.0) };
    g.position.copy(g.userData.home);
    packGroup.add(g);
    kwMeshes[item.key] = g;
  });

  const bArgs = trackBadge('*args (TUPLE)', { sub: '("Ginger", "Mint")', border: '#38bdf8', color: '#e0f2fe', w: 460, h: 96, scale: 2.7 });
  bArgs.sp.position.set(-2.15, 2.25, 0.22); packGroup.add(bArgs.sp);
  const bKw = trackBadge('**kwargs (DICT)', { sub: '{milk:Oat, temp:Hot}', border: '#facc15', color: '#fef9c3', w: 460, h: 96, scale: 2.7 });
  bKw.sp.position.set(2.15, 2.25, 0.22); packGroup.add(bKw.sp);

  /* ==================== STAGE 3: REALISTIC DINING ROOM (GLOBAL) vs KITCHEN (LOCAL) ==================== */
  const scopeGroup = new THREE.Group();
  scopeGroup.visible = false;
  scene.add(scopeGroup);

  // Left: Dining Room floor pad with warm brass trim
  const diningFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.16, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.2 })
  );
  diningFloor.position.set(-2.25, 0.08, 0.2); diningFloor.receiveShadow = true; scopeGroup.add(diningFloor);
  const diningTrim = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.05, 3.26), brassMat);
  diningTrim.position.set(-2.25, 0.14, 0.2); scopeGroup.add(diningTrim);

  // Round Oak Café Dining Table + Pedestal Base
  const dTableX = -2.25, dTableZ = 0.35;
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.08, 24), darkBodyMat);
  tBase.position.set(dTableX, 0.2, dTableZ); scopeGroup.add(tBase);
  const tStem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.92, 16), darkBodyMat);
  tStem.position.set(dTableX, 0.68, dTableZ); tStem.castShadow = true; scopeGroup.add(tStem);
  const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.92, 0.09, 32), counterMat);
  tTop.position.set(dTableX, 1.15, dTableZ); tTop.castShadow = true; tTop.receiveShadow = true; scopeGroup.add(tTop);

  // Two cute Café Dining Stools flanking the table
  [-1.12, 1.12].forEach((ox) => {
    const sx = dTableX + ox;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.07, 20), counterMat);
    seat.position.set(sx, 0.72, dTableZ + 0.1); seat.castShadow = true; scopeGroup.add(seat);
    [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.56, 8), darkBodyMat);
      leg.position.set(sx + lx, 0.44, dTableZ + 0.1 + lz); scopeGroup.add(leg);
    });
  });

  // Warm Brass Table Lamp on the dining table
  const lampGroup = new THREE.Group();
  lampGroup.position.set(dTableX - 0.45, 1.19, dTableZ - 0.25);
  const lFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 16), brassMat);
  lampGroup.add(lFoot);
  const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10), brassMat);
  lPole.position.y = 0.22; lampGroup.add(lPole);
  const lShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.24, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.75, side: THREE.DoubleSide, roughness: 0.3 })
  );
  lShade.position.y = 0.46; lampGroup.add(lShade);
  scopeGroup.add(lampGroup);

  // Public Train Signboard on the table (GLOBAL: train_name = "Codeville Express")
  const signFrame = new THREE.Group();
  signFrame.position.set(dTableX + 0.2, 1.19, dTableZ + 0.08);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.06, 0.22), brassMat);
  signFrame.add(sBase);
  const sTex = trackTex(makeLabelTex('Codeville Express', 'train_name (GLOBAL)', '#0f172a', '#38bdf8', '#f0f9ff', { w: 512, h: 196, fontFamily: 'Georgia, serif', pad: 24 }));
  const sBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.06), darkBodyMat);
  sBoard.position.y = 0.32; sBoard.castShadow = true; signFrame.add(sBoard);
  const sFace = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.43), new THREE.MeshBasicMaterial({ map: sTex }));
  sFace.position.set(0, 0.32, 0.032); signFrame.add(sFace);
  const sBack = sFace.clone(); sBack.rotation.y = Math.PI; sBack.position.z = -0.032; signFrame.add(sBack);
  scopeGroup.add(signFrame);

  // Right: Pantry Kitchen Prep Floor (emerald slate + steel curb)
  const kitchenFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.16, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x0b3326, roughness: 0.42, metalness: 0.25 })
  );
  kitchenFloor.position.set(2.25, 0.08, 0.2); kitchenFloor.receiveShadow = true; scopeGroup.add(kitchenFloor);
  const kitchenTrim = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.05, 3.26), steelMat);
  kitchenTrim.position.set(2.25, 0.14, 0.2); scopeGroup.add(kitchenTrim);

  // Stainless Kitchen Prep Counter + Wooden Cutting Board
  const kX = 2.25, kZ = 0.3;
  const kBase = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.98, 1.48), darkBodyMat);
  kBase.position.set(kX, 0.65, kZ); kBase.castShadow = true; kBase.receiveShadow = true; scopeGroup.add(kBase);
  const kTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.62), steelMat);
  kTop.position.set(kX, 1.19, kZ); kTop.castShadow = true; kTop.receiveShadow = true; scopeGroup.add(kTop);
  const cBoard = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.055, 0.72), counterMat);
  cBoard.position.set(kX - 0.55, 1.265, kZ + 0.08); cBoard.castShadow = true; scopeGroup.add(cBoard);

  // Real Secret Spice Jar (LOCAL: secret_spice = "Cardamom") with sculpted pods inside!
  const secJar = new THREE.Group();
  secJar.position.set(kX - 0.55, 1.29, kZ + 0.08);
  const secPods = buildArgIngredient('Cardamom');
  secPods.scale.set(0.82, 0.82, 0.82);
  secPods.position.y = 0.03;
  secJar.add(secPods);
  const secShell = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.78, 26), jarGlassMat);
  secShell.position.y = 0.39; secJar.add(secShell);
  const secLid = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.08, 24), brassMat);
  secLid.position.y = 0.82; secJar.add(secLid);
  const secKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), brassMat);
  secKnob.position.y = 0.9; secJar.add(secKnob);
  const secLbl = trackTex(makeLabelTex('CARDAMOM', 'secret_spice', '#064e3b', '#4ade80', '#ecfdf5', { w: 512, h: 200, fontFamily: 'Georgia, serif', pad: 24 }));
  const secBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.326, 0.326, 0.24, 24, 1, true, -0.78, 1.56),
    new THREE.MeshStandardMaterial({ map: secLbl, roughness: 0.45 })
  );
  secBand.position.y = 0.48; secJar.add(secBand);
  scopeGroup.add(secJar);

  // Real Mini Copper/Brass Chai Saucepan on Kitchen Counter
  const panGroup = new THREE.Group();
  panGroup.position.set(kX + 0.65, 1.24, kZ + 0.05);
  const panMat = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.24, metalness: 0.86 });
  const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.38, 26), panMat);
  panBody.position.y = 0.19; panBody.castShadow = true; panGroup.add(panBody);
  const panTea = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.04, 24),
    new THREE.MeshPhysicalMaterial({ color: DRINK_COLORS.Chai, roughness: 0.14, clearcoat: 0.85 })
  );
  panTea.position.y = 0.33; panGroup.add(panTea);
  const panHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.62, 12), darkBodyMat);
  panHandle.rotation.z = Math.PI / 2 - 0.18; panHandle.position.set(0.56, 0.34, 0); panGroup.add(panHandle);
  scopeGroup.add(panGroup);

  // Center: Framed Glass Partition Wall (stainless mullions + clear tinted glass)
  const glassWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 2.55, 3.15),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.18, roughness: 0.08, clearcoat: 1.0, depthWrite: false })
  );
  glassWall.position.set(0, 1.44, 0.2); scopeGroup.add(glassWall);
  [-1.56, 1.56].forEach((pz) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.66, 0.12), steelMat);
    post.position.set(0, 1.46, 0.2 + pz); scopeGroup.add(post);
  });
  [0.18, 1.42, 2.74].forEach((py) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 3.24), steelMat);
    rail.position.set(0, py, 0.2); scopeGroup.add(rail);
  });

  // Impact flash ring right on the glass when Dining Room tries to read local secret_spice!
  const hitRingMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
  const hitRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.28, 28), hitRingMat);
  hitRing.rotation.y = Math.PI / 2;
  hitRing.position.set(-0.07, 1.52, 0.35);
  hitRing.visible = false;
  scopeGroup.add(hitRing);

  // Crisp wide badges
  const bGlob = trackBadge('GLOBAL: train_name', { sub: 'Dining Room · public', border: '#38bdf8', color: '#e0f2fe', w: 400, h: 92, scale: 2.35 });
  bGlob.sp.position.set(-2.25, 2.55, 0.2); scopeGroup.add(bGlob.sp);

  const bLoc = trackBadge('LOCAL: secret_spice', { sub: 'Kitchen def brew() only!', border: '#4ade80', color: '#bbf7d0', w: 420, h: 92, scale: 2.4 });
  bLoc.sp.position.set(2.25, 2.65, 0.2); scopeGroup.add(bLoc.sp);

  const bWall = trackBadge('GLASS WALL', { sub: 'kitchen sees OUT • blocked IN', border: '#cbd5e1', color: '#f8fafc', w: 400, h: 86, scale: 2.05 });
  bWall.sp.position.set(0, 3.22, 0.2); scopeGroup.add(bWall.sp);

  // Beams aligned to real objects (saucepan/kitchen <-> signboard, dining <-> glass wall)
  const laserOk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.1, 12), new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.88 }));
  laserOk.rotation.z = Math.PI / 2; laserOk.position.set(-0.15, 1.52, 0.35); laserOk.visible = false; scopeGroup.add(laserOk);
  const laserBad = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.95, 12), new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.92 }));
  laserBad.rotation.z = Math.PI / 2; laserBad.position.set(-1.05, 1.52, 0.35); laserBad.visible = false; scopeGroup.add(laserBad);

  /* ==================== STATE & INTERACTION ==================== */
  let mode = 'brew';
  let brewState = { drink: 'Chai', size: 'Medium', sugar: 1, retMode: 'return' };
  let activeArgs = new Set(['Ginger', 'Mint']);
  let activeKw = new Set(['milk', 'temp']);
  let placedCup = cups[1]; // Medium starts under the tap for instant visual clarity
  let brewAnimT = 0;
  let laserTimer = 0;
  let camGoal = new THREE.Vector3(0.35, 3.05, 8.75);
  let targetGoal = new THREE.Vector3(0.2, 1.55, 0);
  let gliding = true;
  let shakeAmp = 0;

  controls.addEventListener('start', () => { gliding = false; });

  function updateCupGoals({ fill = false } = {}) {
    cups.forEach((cup) => {
      const isPlaced = cup === placedCup;
      cup.userData.goal.copy(isPlaced ? CUP_DROP_POS : cup.userData.home);
      if (!isPlaced) {
        cup.userData.fillTarget = 0;
        cup.userData.liquid.visible = false;
        cup.userData.foam.visible = false;
      } else if (fill && brewState.retMode === 'return') {
        cup.userData.fillTarget = 1;
        cup.userData.fillCur = 0.08;
        cup.userData.liquidMat.color.setHex(DRINK_COLORS[brewState.drink] || DRINK_COLORS.Chai);
        cup.userData.foam.material.color.setHex(FOAM_COLORS[brewState.drink] || FOAM_COLORS.Chai);
        cup.userData.liquid.visible = true;
        cup.userData.foam.visible = true;
      }
    });
  }

  function applyMode(nextMode) {
    mode = nextMode;
    brewGroup.visible = mode === 'brew' || mode === 'udf';
    packGroup.visible = mode === 'pack';
    scopeGroup.visible = mode === 'scope';
    gliding = true;
    if (mode === 'brew' || mode === 'udf') {
      camGoal.set(0.35, 3.05, 8.75);
      targetGoal.set(0.2, 1.55, 0);
    } else if (mode === 'pack') {
      camGoal.set(0, 3.4, 8.8);
      targetGoal.set(0, 1.15, 0.2);
    } else {
      camGoal.set(0, 3.3, 9.2);
      targetGoal.set(0, 1.35, 0.2);
    }
  }

  function setBrewState(next) {
    brewState = { ...brewState, ...next };
    const col = DRINK_COLORS[brewState.drink] || DRINK_COLORS.Chai;
    streamMat.color.setHex(col);

    // Highlight matching jar halo on top shelf
    Object.values(jars).forEach((jg) => {
      jg.userData.halo.visible = jg.userData.name === brewState.drink;
    });

    // Show 0/1/2 sugar cubes atop sugar bowl
    sugarCubes.forEach((cube, i) => { cube.visible = i < Number(brewState.sugar || 0); });

    // Depress & swap texture on active tactile size button (razor-sharp upright!)
    Object.entries(sizeButtons).forEach(([sz, grp]) => {
      const on = sz === brewState.size;
      grp.position.z = on ? grp.userData.baseZ - 0.014 : grp.userData.baseZ;
      grp.userData.faceMat.map = on ? grp.userData.onTex : grp.userData.offTex;
      grp.userData.faceMat.needsUpdate = true;
    });

    // Sync cup under tap if user chose a size via bottom button or fascia button
    const matching = cups.find((c) => c.userData.sizeName === brewState.size);
    if (matching && placedCup !== matching) {
      placedCup = matching;
    }

    const isRet = brewState.retMode === 'return';
    statusLedMat.color.setHex(isRet ? 0x4ade80 : 0xfb7185);
    statusLedMat.emissive.setHex(isRet ? 0x22c55e : 0xe11d48);
    brewFaceMat.map = isRet ? brewTexOk : brewTexErr;
    brewFaceMat.needsUpdate = true;
    bNone.sp.visible = !isRet;
    if (placedCup && !isRet) {
      placedCup.userData.liquid.visible = false;
      placedCup.userData.foam.visible = false;
      placedCup.userData.fillTarget = 0;
    }
    updateCupGoals({ fill: isRet });
  }

  function triggerBrew() {
    if (!placedCup) {
      placedCup = cups.find((c) => c.userData.sizeName === brewState.size) || cups[1];
    }
    brewAnimT = 1.15;
    updateCupGoals({ fill: brewState.retMode === 'return' });
    bNone.sp.visible = brewState.retMode !== 'return';
  }

  const UDF_SPECS = [
    { drink: 'Chai',   size: 'Medium', sugar: 0, retMode: 'print',  showCups: false, showJars: false },
    { drink: 'Coffee', size: 'Medium', sugar: 1, retMode: 'print',  showCups: false, showJars: true  },
    { drink: 'Chai',   size: 'Medium', sugar: 0, retMode: 'return', showCups: true,  showJars: false },
    { drink: 'Matcha', size: 'Large',  sugar: 2, retMode: 'return', showCups: true,  showJars: true  },
  ];
  function setUdfType(typeIdx) {
    const sp = UDF_SPECS[Math.max(0, Math.min(3, typeIdx))] || UDF_SPECS[0];
    setBrewState({ drink: sp.drink, size: sp.size, sugar: sp.sugar, retMode: sp.retMode });
    Object.values(jars).forEach((jg) => { jg.userData.halo.visible = sp.showJars && jg.userData.name === sp.drink; });
    trayGroup.visible = true;
    bNone.sp.visible = !sp.showCups;
    if (placedCup) {
      placedCup.visible = sp.showCups;
      if (sp.showCups) triggerBrew();
    }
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
    hitRing.visible = kind === 'bad';
    laserTimer = 2.6;
    if (kind === 'bad') shakeAmp = 0.2;
  }

  /* ==================== TRUE 3D RAYCAST DRAG-AND-DROP FOR CUPS + CLICKABLE JARS/BUTTONS ==================== */
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.34);
  const hitPt = new THREE.Vector3();
  let draggingCup = null;
  let downX = 0, downY = 0;

  function setPointer(e) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
  }

  const onPointerDown = (e) => {
    if (mode !== 'brew' && mode !== 'udf') return;
    downX = e.clientX; downY = e.clientY;
    setPointer(e);

    // 1. Check draggable ceramic cups first!
    const cupHits = raycaster.intersectObjects(cupDragTargets, false);
    if (cupHits.length) {
      draggingCup = cupHits[0].object.userData.cupRef;
      gliding = false;
      controls.enabled = false;
      dropRingMat.opacity = 0.72;
      renderer.domElement.style.cursor = 'grabbing';
      e.stopPropagation();
      return;
    }

    // 2. Check machine buttons, jars, and sugar bowl
    const hits = raycaster.intersectObjects(clickables, false);
    if (hits.length) {
      gliding = false;
      const d = hits[0].object.userData;
      if (d.kind === 'drink') {
        setBrewState({ drink: d.value });
        triggerBrew();
        onSelectDrink?.(d.value);
      } else if (d.kind === 'size') {
        setBrewState({ size: d.value });
        triggerBrew();
        onSelectSize?.(d.value);
      } else if (d.kind === 'sugar') {
        const nextSug = (brewState.sugar + 1) % 3;
        setBrewState({ sugar: nextSug });
        onSelectSugar?.(nextSug);
      } else if (d.kind === 'brew') {
        triggerBrew();
        onBrew?.();
      }
    }
  };

  const onPointerMove = (e) => {
    if (mode !== 'brew' && mode !== 'udf') return;
    setPointer(e);
    if (draggingCup) {
      if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
        draggingCup.position.set(
          THREE.MathUtils.clamp(hitPt.x, -2.5, 4.1),
          0.42,
          THREE.MathUtils.clamp(hitPt.z, -0.35, 1.55)
        );
        const dist = draggingCup.position.distanceTo(CUP_DROP_POS);
        dropRingMat.color.setHex(dist < 1.25 ? 0x4ade80 : 0xfacc15);
      }
      return;
    }
    const cupHits = raycaster.intersectObjects(cupDragTargets, false);
    if (cupHits.length) { renderer.domElement.style.cursor = 'grab'; return; }
    const hits = raycaster.intersectObjects(clickables, false);
    renderer.domElement.style.cursor = hits.length ? 'pointer' : 'default';
  };

  const onPointerUp = (e) => {
    if (!draggingCup) return;
    const dropped = draggingCup;
    draggingCup = null;
    controls.enabled = true;
    dropRingMat.opacity = 0;
    renderer.domElement.style.cursor = 'default';

    const dist = Math.hypot(dropped.position.x - CUP_DROP_POS.x, dropped.position.z - CUP_DROP_POS.z);
    const wasTap = Math.hypot(e.clientX - downX, e.clientY - downY) < 6;
    if (dist < 1.25 || wasTap) {
      placedCup = dropped;
      brewState.size = dropped.userData.sizeName;
      setBrewState({ size: dropped.userData.sizeName });
      triggerBrew();
      onCupPlaced?.(dropped.userData.sizeName);
    } else {
      if (placedCup === dropped) placedCup = null;
      updateCupGoals({ fill: false });
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  // Initial state
  setBrewState(brewState);
  setPackState(activeArgs, activeKw);
  applyMode('brew');
  if (placedCup) {
    placedCup.position.copy(CUP_DROP_POS);
    placedCup.userData.fillCur = 1;
    placedCup.userData.fillTarget = 1;
    placedCup.userData.liquid.visible = true;
    placedCup.userData.foam.visible = true;
  }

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

    if (mode === 'brew' || mode === 'udf') {
      // Smooth cup glides & liquid filling
      cups.forEach((cup) => {
        if (cup !== draggingCup) cup.position.lerp(cup.userData.goal, 0.14);
        if (cup.userData.liquid.visible) {
          cup.userData.fillCur = THREE.MathUtils.lerp(cup.userData.fillCur, cup.userData.fillTarget, 0.065);
          const f = Math.max(0.08, cup.userData.fillCur);
          cup.userData.liquid.scale.y = f;
          cup.userData.liquid.position.y = 0.065 + (cup.userData.liquidH * f) * 0.5;
          cup.userData.foam.position.y = 0.065 + cup.userData.liquidH * f + 0.008;
        }
      });

      // Lift selected jar lid gently while brewing!
      Object.values(jars).forEach((jg) => {
        const lift = brewAnimT > 0 && jg.userData.name === brewState.drink ? 0.16 : 0;
        jg.userData.lidGroup.position.y = THREE.MathUtils.lerp(jg.userData.lidGroup.position.y, lift, 0.14);
      });

      // Pour stream from twin brass spouts straight into cup
      const pouring = brewAnimT > 0.08 && placedCup && brewState.retMode === 'return';
      streamL.visible = streamR.visible = pouring;
      if (pouring) {
        const wobble = 1 + Math.sin(t * 26) * 0.12;
        streamL.scale.set(wobble, 1, wobble);
        streamR.scale.set(wobble, 1, wobble);
      }
      if (brewAnimT > 0) brewAnimT = Math.max(0, brewAnimT - dt * 0.72);

      // Soft wispy steam rising from hot served cup
      const showSteam = Boolean(placedCup && placedCup.visible && placedCup.userData.liquid.visible && placedCup.userData.fillCur > 0.35);
      steamSprites.forEach((sp) => {
        if (!showSteam) { sp.material.opacity = 0; return; }
        const p = (t * 0.42 + sp.userData.phase) % 1;
        const baseH = placedCup.position.y + placedCup.userData.dims.h + 0.06;
        sp.position.set(
          placedCup.position.x + Math.sin(p * 5 + sp.userData.phase * 12) * 0.09 + sp.userData.drift * p,
          baseH + p * 0.85,
          placedCup.position.z
        );
        const s = 0.24 + p * 0.48;
        sp.scale.set(s, s, 1);
        sp.material.opacity = Math.sin(p * Math.PI) * 0.42;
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
      // Subtle ambient shimmer on lamp & blocked impact ring pulse
      signFrame.rotation.y = Math.sin(t * 0.6) * 0.04;
      if (hitRing.visible) {
        const s = 1 + Math.sin(t * 14) * 0.14;
        hitRing.scale.set(s, s, 1);
      }
      if (laserTimer > 0) {
        laserTimer -= dt;
        if (laserTimer <= 0) { laserOk.visible = false; laserBad.visible = false; hitRing.visible = false; }
      }
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    setMode: applyMode,
    setBrewState,
    setUdfType,
    triggerBrew,
    setPackState,
    fireScope,
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      badges.forEach((b) => b.dispose());
      disposables.forEach((d) => d.dispose());
      cups.forEach((c) => { c.userData.szTex?.dispose(); c.userData.cupMat?.dispose(); });
      envRT.dispose();
      renderer.dispose();
      container.innerHTML = '';
    }
  };
}
