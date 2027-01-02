import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

/* ==================== STUDIO ENV & TEXTURES ==================== */
function makeStudioEnv(renderer) {
  try {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#e0f2fe');
    g.addColorStop(0.28, '#475569');
    g.addColorStop(0.50, '#334155');
    g.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(90, 28, 340, 56);
    ctx.fillStyle = '#bae6fd'; ctx.fillRect(540, 36, 300, 50);
    ctx.fillStyle = '#fef3c7'; ctx.fillRect(200, 190, 240, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeDeskTex() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b2c20'; ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6) {
    ctx.fillStyle = (y % 18 === 0) ? 'rgba(20,12,6,0.28)' : 'rgba(110,82,58,0.14)';
    ctx.fillRect(0, y, 512, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2);
  t.anisotropy = 4;
  return t;
}

function drawScreen(ctx, W, H, rows, st, wikiImg) {
  ctx.fillStyle = '#071120'; ctx.fillRect(0, 0, W, H);
  // Top window chrome bar
  ctx.fillStyle = '#0f1e35'; ctx.fillRect(0, 0, W, 56);
  ['#ef4444', '#facc15', '#22c55e'].forEach((col, i) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(30 + i * 26, 28, 8, 0, Math.PI * 2); ctx.fill();
  });
  const titles = {
    scrape: 'Step 1 · Wikipedia page has 4 tables — pick tables[3]!',
    select: 'Step 2 · Delete extra columns + Row 0 ("World" total)',
    cast: st.castFixed ? 'Step 3 · astype(int) fixed! Numbers are math-ready ✓' : 'Step 3 · ERROR! Quoted text cannot be divided!',
    convert: 'Step 4 · Divide by 1000 & round(2): Million → Billion USD',
    rename: st.renameFixed ? 'Step 5 · Header updated with df = df.rename(...) ✓' : 'Step 5 · BUG! Forgot df = — header still says Million!',
    csv: `Step 6 · Saved ./Largest_economies.csv (${st.csvIdx ? 'index=True' : 'index=False'})`,
  };
  ctx.fillStyle = '#e2e8f0'; ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(titles[st.step] || titles.scrape, 118, 29);

  if (st.step === 'scrape') {
    if (wikiImg && wikiImg.complete && wikiImg.naturalWidth > 0) {
      const iw = wikiImg.naturalWidth, ih = wikiImg.naturalHeight;
      // Left: full real Wikipedia screenshot (exact aspect ratio, zero distortion!)
      const dh = 492, dw = Math.round(dh * (iw / ih)), dx = 38, dy = 72;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(dx - 4, dy - 4, dw + 8, dh + 8);
      ctx.drawImage(wikiImg, dx, dy, dw, dh);

      // Live glowing selection box on the actual Wikipedia screenshot! (Table 1, 2, or 3!)
      const isOk = st.tableIdx === 3;
      const box = st.tableIdx === 1
        ? { rx: 0.36, ry: 0.09, rw: 0.44, rh: 0.17, lbl: '✗ tables[1] · JUST A CHART IMAGE' }
        : (st.tableIdx === 2
          ? { rx: 0.36, ry: 0.27, rw: 0.44, rh: 0.25, lbl: '✗ tables[2] · WRONG (WORLD MAP)' }
          : { rx: 0.01, ry: 0.59, rw: 0.72, rh: 0.40, lbl: '✓ tables[3] · ZOOMED REAL TABLE' });
      ctx.strokeStyle = isOk ? '#16a34a' : '#ef4444'; ctx.lineWidth = 5;
      ctx.strokeRect(dx + box.rx * dw, dy + box.ry * dh, box.rw * dw, box.rh * dh);

      // Right: zoomed crop directly from the real Wikipedia screenshot!
      const px = 416, py = 72, pw = W - px - 38, ph = 492;
      ctx.fillStyle = isOk ? 'rgba(22,163,74,0.16)' : 'rgba(239,68,68,0.18)';
      ctx.strokeStyle = isOk ? '#4ade80' : '#f87171'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill(); ctx.stroke();

      ctx.fillStyle = isOk ? '#4ade80' : '#fca5a5';
      ctx.font = '800 22px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(box.lbl, px + 22, py + 40);

      const sx = Math.round(box.rx * iw), sy = Math.round(box.ry * ih);
      const sw = Math.round(box.rw * iw), sh = Math.round(box.rh * ih);
      const fitW = pw - 44, fitH = ph - 122;
      const scale = Math.min(fitW / sw, fitH / sh);
      const zw = Math.round(sw * scale), zh = Math.round(sh * scale);
      const zx = px + Math.round((pw - zw) / 2), zy = py + 66 + Math.round((fitH - zh) / 2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(zx - 4, zy - 4, zw + 8, zh + 8);
      ctx.drawImage(wikiImg, sx, sy, sw, sh, zx, zy, zw, zh);

      ctx.fillStyle = '#e2e8f0'; ctx.font = '600 17px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('Click Table 1, 2, or 3 right on the Wikipedia page!', px + pw / 2, py + ph - 24);
      return;
    }
    const cards = [
      { i: 0, name: 'tables[0]', desc: 'Page Banner', ok: false },
      { i: 1, name: 'tables[1]', desc: 'World Map Box', ok: false },
      { i: 2, name: 'tables[2]', desc: 'Sidebar Links', ok: false },
      { i: 3, name: 'tables[3]', desc: 'IMF GDP Rankings ✓', ok: true },
    ];
    cards.forEach((card, k) => {
      const col = k % 2, r = Math.floor(k / 2);
      const x = 58 + col * 468, y = 94 + r * 222, w = 440, h = 198;
      const picked = card.i === st.tableIdx;
      ctx.fillStyle = picked ? (card.ok ? 'rgba(22,163,74,0.20)' : 'rgba(239,68,68,0.20)') : 'rgba(30,41,59,0.72)';
      ctx.strokeStyle = picked ? (card.ok ? '#4ade80' : '#f87171') : '#334155';
      ctx.lineWidth = picked ? 6 : 2;
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = picked ? (card.ok ? '#4ade80' : '#fca5a5') : '#7dd3fc';
      ctx.font = '800 32px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(card.name, x + 28, y + 60);
      ctx.fillStyle = '#f8fafc'; ctx.font = '700 26px sans-serif';
      ctx.fillText(card.desc, x + 28, y + 114);
      ctx.fillStyle = card.ok ? '#86efac' : '#94a3b8'; ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(card.ok ? 'USA · China · Japan · Germany…' : 'Not GDP data — skip!', x + 28, y + 158);
    });
    return;
  }

  // Shared clean spreadsheet view for Steps 2, 3, 4, 5, 6!
  const x0 = 42, wAll = W - 84;
  if (st.step === 'csv') {
    // Plain CSV text preview (exact file contents!)
    ctx.fillStyle = '#040a14'; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x0, 82, wAll, H - 114, 12); ctx.fill(); ctx.stroke();
    ctx.font = '700 22px "JetBrains Mono", monospace'; ctx.textAlign = 'left';
    const hdr = st.renameFixed ? 'Country,GDP (Billion USD)' : 'Country,GDP (Million USD)';
    ctx.fillStyle = st.renameFixed ? '#4ade80' : '#fca5a5';
    ctx.fillText(st.csvIdx ? `,${hdr}` : hdr, x0 + 26, 124);
    ctx.fillStyle = '#e2e8f0';
    rows.slice(0, 10).forEach((r, i) => {
      const ln = st.csvIdx ? `${r.rank},${r.country},${r.billions.toFixed(2)}` : `${r.country},${r.billions.toFixed(2)}`;
      ctx.fillText(ln, x0 + 26, 166 + i * 36);
    });
    return;
  }

  // Column header bar
  const badHdr = st.step === 'rename' && !st.renameFixed;
  const col2Title = (st.step === 'convert' || st.step === 'rename')
    ? (badHdr ? 'GDP (Million USD) ⚠ WRONG!' : 'GDP (Billion USD) ✓')
    : 'GDP (Million USD)';
  ctx.fillStyle = badHdr ? 'rgba(220,38,38,0.34)' : 'rgba(56,189,248,0.18)';
  ctx.strokeStyle = badHdr ? '#f87171' : '#38bdf8';
  ctx.lineWidth = 3;
  ctx.fillRect(x0, 76, wAll, 52); ctx.strokeRect(x0, 76, wAll, 52);

  ctx.font = '800 21px "JetBrains Mono", monospace'; ctx.fillStyle = '#7dd3fc'; ctx.textAlign = 'left';
  ctx.fillText('Row', x0 + 18, 103);
  ctx.fillText('Country', x0 + 96, 103);
  ctx.fillStyle = badHdr ? '#fca5a5' : (st.step === 'rename' ? '#4ade80' : '#fde047');
  ctx.fillText(col2Title, x0 + 390, 103);
  if (st.step === 'select') {
    ctx.fillStyle = '#64748b';
    ctx.fillText('WB / UN (dropped)', x0 + 690, 103);
  }

  // Table rows
  const displayRows = st.step === 'select'
    ? [{ rank: 0, country: 'World (ALL combined!)', millions: 105568776, billions: 105568.78, drop: true }, ...rows.slice(0, 7)]
    : rows.slice(0, 8);
  const maxB = rows[0]?.billions || 26854.6;

  displayRows.forEach((r, idx) => {
    const ry = 136 + idx * 52;
    const isDrop = Boolean(r.drop) && st.dropWorld !== false;
    const isSel = (st.step === 'convert' || st.step === 'rename') && idx === (st.selectedRow ?? 0);
    ctx.fillStyle = isDrop ? 'rgba(239,68,68,0.18)' : (isSel ? 'rgba(56,189,248,0.28)' : (idx % 2 === 0 ? 'rgba(15,23,42,0.85)' : 'rgba(30,41,59,0.55)'));
    ctx.fillRect(x0, ry, wAll, 46);
    if (isSel) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 1, ry + 1, wAll - 2, 44); }

    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillStyle = isDrop ? '#fca5a5' : '#94a3b8'; ctx.textAlign = 'left';
    ctx.fillText(String(r.rank), x0 + 24, ry + 24);
    ctx.fillStyle = isDrop ? '#fca5a5' : '#f8fafc';
    ctx.fillText(r.country, x0 + 96, ry + 24);

    if (st.step === 'cast') {
      if (st.castFixed) {
        ctx.fillStyle = '#4ade80'; ctx.textAlign = 'right';
        ctx.fillText(`${r.millions}   ✓ int`, x0 + 680, ry + 24);
      } else {
        ctx.fillStyle = '#f87171'; ctx.textAlign = 'left';
        ctx.fillText(`"${r.millions}"   ✗ str`, x0 + 390, ry + 24);
      }
    } else if (st.step === 'convert' || st.step === 'rename') {
      const pct = Math.max(0.08, r.billions / maxB);
      ctx.fillStyle = 'rgba(56,189,248,0.20)'; ctx.fillRect(x0 + 390, ry + 11, 250, 24);
      ctx.fillStyle = badHdr ? '#f87171' : '#22c55e'; ctx.fillRect(x0 + 390, ry + 11, 250 * pct, 24);
      ctx.fillStyle = badHdr ? '#fca5a5' : '#4ade80'; ctx.textAlign = 'right';
      ctx.fillText(`${r.billions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} B`, x0 + wAll - 24, ry + 24);
    } else {
      ctx.fillStyle = isDrop ? '#fca5a5' : '#fde047'; ctx.textAlign = 'left';
      ctx.fillText(r.millions.toLocaleString('en-US'), x0 + 390, ry + 24);
      if (st.step === 'select') {
        ctx.fillStyle = '#475569';
        ctx.fillText('— dropped —', x0 + 700, ry + 24);
      }
    }

    if (isDrop) {
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x0 + 14, ry + 23); ctx.lineTo(x0 + wAll - 14, ry + 23); ctx.stroke();
    }
  });

  if (st.step === 'select') {
    ctx.fillStyle = st.dropWorld === false ? '#fca5a5' : '#86efac';
    ctx.font = '600 18px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(st.dropWorld === false ? 'Click Row 0 (World) above to drop it via iloc[1:11]!' : '✓ Row 0 dropped! Click it again to restore & compare.', W / 2, H - 14);
  } else if (st.step === 'convert' || st.step === 'rename') {
    const sel = rows[st.selectedRow ?? 0] || rows[0];
    ctx.fillStyle = '#7dd3fc'; ctx.font = '700 18px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(
      st.step === 'convert'
        ? `Click any row! #${sel.rank} ${sel.country}: ${sel.millions.toLocaleString('en-US')} M ÷ 1000 = ${sel.billions.toFixed(2)} B`
        : 'Click the column header bar above to toggle Million USD ↔ Billion USD!',
      W / 2, H - 14,
    );
  } else if (st.step === 'cast') {
    ctx.fillStyle = '#94a3b8'; ctx.font = '600 18px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('Click anywhere on the GDP column to flip str ↔ int64!', W / 2, H - 14);
  }
}

/* ==================== MAIN 3D CLEAN DATA DESK ==================== */
export function mountGdpDesk3D(host, rows = [], { onInteract } = {}) {
  const noop = { setState() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — panel still active.</div>';
    return noop;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.32;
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

  const cam = new THREE.PerspectiveCamera(34, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 2.55, 8.35);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(0, 1.95, -0.35);
  controls.minDistance = 4.5; controls.maxDistance = 15;
  controls.maxPolarAngle = Math.PI * 0.49;

  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 1.45));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.75);
  key.position.set(4, 10, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const fill = new THREE.DirectionalLight(0xe0f2fe, 1.45); fill.position.set(-7, 4, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfde68a, 0.85); rim.position.set(5, 5, -7); scene.add(rim);

  const sd = [];
  const track = (...xs) => { xs.forEach((x) => sd.push(x)); return xs[0]; };

  // Clean minimalist wooden desk (top at y = 0) with real CC0 Poly Haven PBR wood photos!
  const deskTex = makeDeskTex(); track(deskTex);
  const deskMat = track(new THREE.MeshPhysicalMaterial({
    map: deskTex, roughness: 0.62, metalness: 0.04, clearcoat: 0.28, clearcoatRoughness: 0.35,
  }));
  const desk = new THREE.Mesh(track(new THREE.BoxGeometry(13.2, 0.30, 5.2)), deskMat);
  desk.position.y = -0.15; desk.receiveShadow = true; scene.add(desk);

  const loader = new THREE.TextureLoader();
  const setupWood = (t, srgb) => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2; // planks run naturally left-to-right!
    t.repeat.set(2, 1);
    t.anisotropy = 4;
    track(t);
    return t;
  };
  const assetBase = new URL('../../assets/', import.meta.url).href;
  loader.load(`${assetBase}wood_table_diff.jpg`, (t) => {
    deskMat.map = setupWood(t, true); deskMat.needsUpdate = true; renderer.render(scene, cam);
  });
  loader.load(`${assetBase}wood_table_nor.jpg`, (t) => {
    deskMat.normalMap = setupWood(t, false); deskMat.normalScale.set(0.85, 0.85); deskMat.needsUpdate = true;
  });
  loader.load(`${assetBase}wood_table_rough.jpg`, (t) => {
    deskMat.roughnessMap = setupWood(t, false); deskMat.roughness = 0.85; deskMat.needsUpdate = true;
  });

  // Monitor stand (aluminum base + neck resting flush on y = 0)
  const aluMat = track(new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.86, clearcoat: 0.4 }));
  const standBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.10, 1.25)), aluMat);
  standBase.position.set(-0.2, 0.05, -0.55); standBase.receiveShadow = true; scene.add(standBase);
  const standNeck = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.65, 0.18)), aluMat);
  standNeck.position.set(-0.2, 0.38, -0.78); scene.add(standNeck);

  // Hero 3D Beveled Monitor housing the 1024×580 razor-sharp canvas!
  const bezel = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.95, 4.02, 0.24)),
    track(new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.72, clearcoat: 0.75 })),
  );
  bezel.position.set(-0.2, 2.32, -0.55); bezel.castShadow = true; scene.add(bezel);

  const scrCanvas = document.createElement('canvas');
  scrCanvas.width = 1024; scrCanvas.height = 580;
  const scrCtx = scrCanvas.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scrCanvas);
  scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 4; track(scrTex);

  // Real Wikipedia GDP screenshot directly from Lab22.ipynb (saved locally for zero CORS!)
  let wikiImg = null;
  if (typeof Image !== 'undefined') {
    wikiImg = new Image();
    wikiImg.onload = () => {
      drawScreen(scrCtx, 1024, 580, rows, st, wikiImg);
      scrTex.needsUpdate = true;
      renderer.render(scene, cam);
    };
    wikiImg.src = `${assetBase}wiki_gdp_table.png`;
  }
  const scrMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(6.62, 3.74)),
    track(new THREE.MeshBasicMaterial({ map: scrTex })),
  );
  scrMesh.position.set(-0.2, 2.32, -0.42); scene.add(scrMesh);

  // Left Desk Prop: Status Beacon Lamp (no overlap, x = -4.65)
  const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.46, 0.56, 0.18, 24)), aluMat);
  lampBase.position.set(-4.65, 0.09, 0.25); scene.add(lampBase);
  const lampMat = track(new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.9, roughness: 0.15, clearcoat: 1.0 }));
  const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 20, 14)), lampMat);
  lamp.position.set(-4.65, 0.44, 0.25); scene.add(lamp);
  const lampLight = new THREE.PointLight(0x38bdf8, 2.6, 5.5, 1.8);
  lampLight.position.set(-4.65, 0.85, 0.25); scene.add(lampLight);

  // Right Desk Prop: Printed CSV Output Tray (no overlap, x = +4.45)
  const tray = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.95, 0.10, 1.45)),
    track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 })),
  );
  tray.position.set(4.45, 0.05, 0.35); tray.receiveShadow = true; scene.add(tray);

  const csvPaper = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.62, 0.06, 1.18)),
    track(new THREE.MeshStandardMaterial({ color: 0xdcfce7, emissive: 0x22c55e, emissiveIntensity: 0.18, roughness: 0.6 })),
  );
  csvPaper.position.set(4.45, 0.14, 0.35); csvPaper.visible = false; scene.add(csvPaper);

  let st = { step: 'scrape', tableIdx: 3, castFixed: true, renameFixed: true, csvIdx: true, dropWorld: true, selectedRow: 0 };
  let csvPulse = 0;

  function setState(next = {}) {
    st = { ...st, ...next };
    drawScreen(scrCtx, 1024, 580, rows, st, wikiImg);
    scrTex.needsUpdate = true;

    const col = (st.step === 'scrape' && st.tableIdx !== 3)
      || (st.step === 'select' && st.dropWorld === false)
      || (st.step === 'cast' && !st.castFixed)
      || (st.step === 'rename' && !st.renameFixed)
      ? 0xef4444
      : (st.step === 'csv' || st.step === 'convert' || (st.step === 'rename' && st.renameFixed) ? 0x22c55e : 0x38bdf8);
    lampMat.color.setHex(col); lampMat.emissive.setHex(col); lampLight.color.setHex(col);
    csvPaper.visible = st.step === 'csv';
    renderer.render(scene, cam);
  }

  // Direct 3D raycasting onto the monitor canvas (UV -> pixel coords!), CSV paper & Lamp!
  const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const toPtr = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };
  const onMove = (e) => {
    toPtr(e);
    raycaster.setFromCamera(ptr, cam);
    const hits = raycaster.intersectObjects(csvPaper.visible ? [scrMesh, csvPaper, lamp] : [scrMesh, lamp], false);
    renderer.domElement.style.cursor = hits.length ? 'pointer' : 'grab';
  };
  const onClick = (e) => {
    toPtr(e);
    raycaster.setFromCamera(ptr, cam);
    if (csvPaper.visible && raycaster.intersectObject(csvPaper, false).length) {
      csvPulse = 1.0;
      onInteract?.({ type: 'copy-csv' });
      return;
    }
    if (raycaster.intersectObject(lamp, false).length) {
      onInteract?.({ type: 'next-step' });
      return;
    }
    const scrHits = raycaster.intersectObject(scrMesh, false);
    if (!scrHits.length || !scrHits[0].uv) return;
    const cx = scrHits[0].uv.x * 1024;
    const cy = (1 - scrHits[0].uv.y) * 580;

    if (st.step === 'scrape') {
      // Click directly on Table 1, Table 2, or Table 3 on the Wikipedia screenshot!
      const ry = (cy - 72) / 492;
      if (cx >= 38 && cx <= 390 && ry >= 0 && ry <= 1) {
        if (ry >= 0.56) onInteract?.({ type: 'table', value: 3 });
        else if (ry >= 0.26) onInteract?.({ type: 'table', value: 2 });
        else onInteract?.({ type: 'table', value: 1 });
      }
    } else if (st.step === 'select') {
      if (cy >= 136 && cy <= 182) onInteract?.({ type: 'toggle-world' });
    } else if (st.step === 'cast') {
      if (cy >= 130 && cy <= 540) onInteract?.({ type: 'toggle-cast' });
    } else if (st.step === 'convert') {
      const idx = Math.floor((cy - 136) / 52);
      if (idx >= 0 && idx < 8) onInteract?.({ type: 'select-row', value: idx });
    } else if (st.step === 'rename') {
      if (cy >= 72 && cy <= 132) onInteract?.({ type: 'toggle-rename' });
    } else if (st.step === 'csv') {
      if (cy >= 82 && cy <= 530) onInteract?.({ type: 'toggle-csv-idx' });
    }
  };
  renderer.domElement.addEventListener('pointermove', onMove);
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
    if (csvPaper.visible) {
      csvPaper.position.y = 0.16 + Math.sin(elapsed * 2.5) * 0.04;
      if (csvPulse > 0) {
        csvPulse = Math.max(0, csvPulse - dt * 2.2);
        csvPaper.material.emissiveIntensity = 0.18 + csvPulse * 1.1;
      }
    }
    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };

  setState(st);
  rafId = requestAnimationFrame(loop);

  return {
    setState,
    resetCam() { cam.position.set(0.0, 2.55, 8.35); controls.target.set(0, 1.95, -0.35); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('click', onClick);
      sd.forEach((d) => d.dispose?.());
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
