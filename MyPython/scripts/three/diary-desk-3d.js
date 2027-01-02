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
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.00, '#e2e8f0');
    g.addColorStop(0.18, '#0f172a');
    g.addColorStop(0.47, '#334155');
    g.addColorStop(0.51, '#090c14');
    g.addColorStop(1.00, '#020409');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 512);
    const soft = (x, y, w, h, col, blur = 24) => {
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = blur;
      ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.restore();
    };
    soft(60, 24, 380, 38, '#f8fafc', 26);
    soft(580, 24, 390, 38, '#e0f2fe', 26);
    soft(230, 118, 560, 18, '#cbd5e1', 16);
    soft(20, 224, 320, 12, '#7dd3fc', 12);
    soft(680, 224, 320, 12, '#fca5a5', 12);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromEquirectangular(tex);
    tex.dispose(); pmrem.dispose();
    return rt;
  } catch { return null; }
}

function makeRoundedBoxGeo(w, h, d, r = 0.018, segs = 3) {
  const b = Math.max(0.002, Math.min(r, w * 0.24, h * 0.24, d * 0.24));
  const cw = w - b * 2, ch = h - b * 2, cd = Math.max(0.001, d - b * 2);
  const cr = Math.min(b * 0.65, cw * 0.24, ch * 0.24);
  const hx = cw / 2, hy = ch / 2;
  const s = new THREE.Shape();
  s.moveTo(-hx + cr, -hy); s.lineTo(hx - cr, -hy);
  s.quadraticCurveTo(hx, -hy, hx, -hy + cr); s.lineTo(hx, hy - cr);
  s.quadraticCurveTo(hx, hy, hx - cr, hy); s.lineTo(-hx + cr, hy);
  s.quadraticCurveTo(-hx, hy, -hx, hy - cr); s.lineTo(-hx, -hy + cr);
  s.quadraticCurveTo(-hx, -hy, -hx + cr, -hy);
  const g = new THREE.ExtrudeGeometry(s, { depth: cd, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: segs, curveSegments: 8 });
  g.translate(0, 0, -cd / 2);
  return g;
}

function makeWoodKit() {
  const map = makeTex(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#181412'; ctx.fillRect(0, 0, w, h);
    const ph = 64;
    for (let y = 0; y < h; y += ph) {
      const idx = y / ph;
      const base = 36 + (idx % 3) * 6;
      ctx.fillStyle = `rgb(${base + 10},${base + 2},${base - 4})`;
      ctx.fillRect(0, y + 1, w, ph - 2);
      for (let g = 0; g < 22; g++) {
        const gy = y + 2 + g * 2.7;
        ctx.fillStyle = g % 3 === 0 ? 'rgba(0,0,0,0.16)' : 'rgba(255,220,180,0.035)';
        ctx.fillRect(0, gy + Math.sin((gy + idx * 17) * 0.08) * 1.2, w, 1.3);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, y, w, 2);
      ctx.fillRect((idx * 230 + 120) % w, y, 2, ph);
    }
  }, { rx: 2, ry: 2 });
  const bump = makeTex(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = 112 + ((y * 23) % 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, y, w, 1.3);
    }
  }, { rx: 2, ry: 2, srgb: false });
  return { map, bump };
}

function makeLeatherBump() {
  return makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7e7e7e'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const v = 88 + ((i * 29) % 88);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath(); ctx.arc((i * 73) % w, (i * 41) % h, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }, { rx: 4, ry: 5, srgb: false });
}

function drawDeathNoteLogo(ctx, cx, cy, scale = 1, color = '#f1f5f9') {
  // Hand-drawn spiky gothic DEATH NOTE logo matching the iconic cross-bar T's!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (x1, y1, x2, y2, w = 8) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };

  // D
  line(-330, -34, -326, 36, 9);
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-342, -30); ctx.bezierCurveTo(-278, -38, -276, 34, -338, 30); ctx.stroke();
  // E
  line(-266, -24, -264, 28, 8); line(-274, -24, -238, -28, 7); line(-266, 2, -244, 0, 6); line(-272, 26, -236, 28, 7);
  // A
  line(-220, 32, -196, -34, 8); line(-196, -34, -172, 32, 8); line(-222, 10, -170, 4, 6);
  // T (iconic tall gothic cross!)
  line(-132, -46, -130, 46, 8); line(-158, -14, -104, -18, 7);
  // H
  line(-92, -30, -90, 32, 8); line(-52, -32, -50, 30, 8); line(-98, 2, -42, -2, 7);

  // N
  line(28, 34, 32, -34, 9); line(32, -34, 80, 32, 8); line(80, 32, 84, -34, 9);
  // O (circular gothic ring)
  ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(134, 0, 29, 26, -0.08, 0, Math.PI * 2); ctx.stroke();
  // T (iconic tall gothic cross!)
  line(204, -46, 206, 46, 8); line(176, -16, 232, -12, 7);
  // E
  line(252, -26, 254, 28, 8); line(244, -26, 282, -24, 7); line(252, 2, 276, 2, 6); line(244, 28, 282, 26, 7);
  ctx.restore();
}

function drawSkullSunburst(ctx, cx, cy, r) {
  ctx.save(); ctx.translate(cx, cy);
  // Dark halo cutout breaking the white border cleanly
  ctx.fillStyle = '#0e1015'; ctx.beginPath(); ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2); ctx.fill();
  // 36 radial sunburst rays
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const len = i % 2 === 0 ? r * 1.38 : r * 1.12;
    ctx.strokeStyle = 'rgba(241,245,249,0.88)'; ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.fillStyle = '#0e1015'; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4; ctx.stroke();
  // Stylized crisp skull inside medallion
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath(); ctx.arc(0, -r * 0.08, r * 0.42, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(r * 0.24, r * 0.42); ctx.lineTo(-r * 0.24, r * 0.42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0e1015';
  ctx.beginPath(); ctx.ellipse(-r * 0.16, -r * 0.02, r * 0.11, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * 0.16, -r * 0.02, r * 0.11, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, r * 0.08); ctx.lineTo(-r * 0.06, r * 0.21); ctx.lineTo(r * 0.06, r * 0.21); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0e1015'; ctx.lineWidth = 3;
  [-r * 0.1, 0, r * 0.1].forEach((tx) => { ctx.beginPath(); ctx.moveTo(tx, r * 0.30); ctx.lineTo(tx, r * 0.42); ctx.stroke(); });
  ctx.restore();
}

function drawCornerFlourish(ctx, x, y, sx, sy) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  ctx.strokeStyle = 'rgba(241,245,249,0.78)'; ctx.fillStyle = 'rgba(241,245,249,0.78)';
  ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(38, 0, 56, 20, 44, 42); ctx.bezierCurveTo(34, 58, 12, 48, 22, 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(0, 42, 20, 58, 42, 44); ctx.stroke();
  ctx.beginPath(); ctx.arc(16, 16, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(54, 14, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, 54, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function makeDeathNoteCoverTex() {
  // Exact match to reference closed cover: single-line gothic logo in upper third!
  return makeTex(1024, 1280, (ctx, w, h) => {
    const bg = ctx.createRadialGradient(w / 2, h * 0.42, 40, w / 2, h / 2, w * 0.9);
    bg.addColorStop(0, '#14161c'); bg.addColorStop(1, '#08090c');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect((i * 197) % w, (i * 113) % h, 3, 3);
    }
    // Single-line spiky gothic DEATH NOTE logo positioned at exact upper-third!
    drawDeathNoteLogo(ctx, w / 2 + 12, 290, 1.18, '#f1f5f9');
    // Subtle authentic spine hinge crease on left edge
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(46, 0, 10, h);
    ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(58, 0, 4, h);
  });
}

function makeRulesEndpaperTex() {
  // Exact match to reference open black inside page w/ sunburst skull, border & corner flourishes!
  return makeTex(1024, 1280, (ctx, w, h) => {
    ctx.fillStyle = '#0e1015'; ctx.fillRect(0, 0, w, h);
    // Subtle dark matte paper grain
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 151) % w, (i * 97) % h, 3, 3);
    }
    // Ornate white rectangular border frame
    ctx.strokeStyle = 'rgba(241,245,249,0.82)'; ctx.lineWidth = 3.5;
    ctx.strokeRect(72, 148, w - 144, h - 246);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(82, 158, w - 164, h - 266);

    // 4 Corner scrollwork flourishes
    drawCornerFlourish(ctx, 94, 170, 1, 1);
    drawCornerFlourish(ctx, w - 94, 170, -1, 1);
    drawCornerFlourish(ctx, 94, h - 110, 1, -1);
    drawCornerFlourish(ctx, w - 94, h - 110, -1, -1);

    // Iconic top-center Sunburst Skull medallion breaking top border
    drawSkullSunburst(ctx, w / 2, 148, 54);

    // Gothic header: DEATH NOTE / How to use it / I
    drawDeathNoteLogo(ctx, w / 2 + 8, 282, 0.92, '#f1f5f9');
    const SERIF = 'Georgia, "Palatino Linotype", "Times New Roman", serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `italic 700 44px ${SERIF}`; ctx.fillStyle = '#e2e8f0';
    ctx.fillText('How to use it', w / 2, 356);
    ctx.font = `700 36px ${SERIF}`;
    ctx.fillText('I', w / 2, 404);

    // Bullet rules adapted faithfully for Python File I/O
    const rules = [
      '◦ The file opened in mode "w" shall have its',
      '  previous contents erased and written anew.',
      '',
      '◦ Using mode "a" preserves every prior line',
      '  and appends new text at the bottom edge.',
      '',
      '◦ Mode "r" grants reading only; attempting',
      '  to write raises UnsupportedOperation.',
      '',
      '◦ seek(pos) moves the bookmark cursor; calling',
      '  tell() returns the exact byte position.',
      '',
      '◦ Always use "with open(...) as f:" so this',
      '  note closes cleanly even after an error.',
    ];
    ctx.textAlign = 'left';
    ctx.font = `italic 400 28px ${SERIF}`;
    ctx.fillStyle = '#e2e8f0';
    rules.forEach((ln, i) => ctx.fillText(ln, 118, 476 + i * 47));
  });
}

function makeFeatherTex() {
  return makeTex(256, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // Soft white translucent plume silhouette w/ fine angled barbule notches
    const cx = w * 0.48;
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0.0, '#ffffff'); g.addColorStop(0.55, '#f5f2e8'); g.addColorStop(1.0, '#e2dac8');
    for (let y = 18; y < h - 90; y += 3) {
      const t = (y - 18) / (h - 108);
      const halfL = Math.sin(Math.pow(t, 0.72) * Math.PI) * 92 * (t > 0.8 ? 1 - (t - 0.8) * 2.8 : 1);
      const halfR = Math.sin(Math.pow(t, 0.72) * Math.PI) * 108 * (t > 0.8 ? 1 - (t - 0.8) * 2.8 : 1);
      const notch = ((y * 13) % 19 === 0) ? 0.58 : 1;
      ctx.strokeStyle = (y % 6 === 0) ? 'rgba(235,230,218,0.85)' : 'rgba(255,255,255,0.96)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, y); ctx.lineTo(cx - halfL * notch, y - 16);
      ctx.moveTo(cx, y); ctx.lineTo(cx + halfR * notch, y - 16);
      ctx.stroke();
    }
    // Center glossy ivory rachis quill stem
    ctx.strokeStyle = '#efe9d8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, h - 8); ctx.quadraticCurveTo(cx + 8, h * 0.5, cx - 2, 16); ctx.stroke();
  });
}

function makePageEdgeTex() {
  return makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#eae6da'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = 215 + ((y * 17) % 30);
      ctx.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
      ctx.fillRect(0, y, w, 1.5);
    }
  }, { rx: 2, ry: 1 });
}

function makeContactShadowTex() {
  return makeTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 14, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, 'rgba(0,0,0,0.78)'); g.addColorStop(0.6, 'rgba(0,0,0,0.38)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

function makeBlankTurnPageTex() {
  return makeTex(512, 640, (ctx, w, h) => {
    ctx.fillStyle = '#f6f3ea'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(30,41,59,0.22)'; ctx.lineWidth = 1.2;
    for (let y = 94; y < h - 46; y += 54) {
      ctx.beginPath(); ctx.moveTo(32, y); ctx.lineTo(w - 28, y); ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, 0, 36, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.20)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 36, h);
  });
}

function drawDiaryPage(ctx, { lines = [], mode = 'r', cursorPos = 0, readHighlight = -1, flashColor = '' }) {
  const w = 1024, h = 1280;
  // Stark matte ivory-white Death Note cotton paper
  ctx.fillStyle = '#f6f3ea'; ctx.fillRect(0, 0, w, h);
  const gutter = ctx.createLinearGradient(0, 0, 74, 0);
  gutter.addColorStop(0, 'rgba(0,0,0,0.30)');
  gutter.addColorStop(0.45, 'rgba(0,0,0,0.08)');
  gutter.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gutter; ctx.fillRect(0, 0, 74, h);

  // Subtle dark graphite ruling lines
  ctx.strokeStyle = 'rgba(30,41,59,0.22)'; ctx.lineWidth = 1.8;
  for (let y = 248; y < h - 88; y += 108) {
    ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(w - 58, y); ctx.stroke();
  }

  const SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", "Times New Roman", serif';
  // Subtle top-right watermark just like the real Death Note lined pages!
  ctx.font = `italic 700 26px ${SERIF}`; ctx.fillStyle = 'rgba(100,116,139,0.48)';
  ctx.textAlign = 'right'; ctx.fillText('DEATH NOTE', w - 66, 38);
  // Stark minimalist header
  ctx.fillStyle = '#0f172a'; ctx.font = `700 54px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('diary.txt', 80, 88);
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(74, 136); ctx.lineTo(w - 58, 136); ctx.stroke();

  // Minimal ink mode stamp
  const badgeColors = { w: '#b45309', a: '#15803d', r: '#0369a1', 'r+': '#7e22ce', closed: '#b91c1c' };
  const col = badgeColors[mode] || '#0f172a';
  ctx.fillStyle = col;
  ctx.fillRect(w - 294, 52, 232, 62);
  ctx.fillStyle = '#f8fafc'; ctx.font = `700 28px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText(mode === 'closed' ? 'SEALED' : `MODE "${mode}"`, w - 178, 84);

  // Gothic serif black-ink handwritten entries
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  let charAcc = 0, curLineIdx = 0, curCharInLine = 0, found = false;
  if (!lines.length) {
    ctx.font = `italic 46px ${SERIF}`; ctx.fillStyle = '#64748b';
    ctx.fillText('— blank page —', 110, 206);
  } else {
    lines.forEach((ln, i) => {
      const y = 204 + i * 108;
      if (y > h - 94) return;
      if (readHighlight === i) {
        ctx.fillStyle = 'rgba(220,38,38,0.12)';
        ctx.fillRect(74, y - 40, w - 134, 82);
      }
      ctx.font = `700 30px ${SERIF}`; ctx.fillStyle = '#64748b';
      ctx.fillText(String(i + 1) + '.', 76, y);
      ctx.font = `italic 700 46px ${SERIF}`; ctx.fillStyle = '#09090b';
      ctx.fillText(ln.slice(0, 28), 146, y);

      const lineLen = ln.length + 1;
      if (!found && cursorPos <= charAcc + lineLen) {
        curLineIdx = i;
        curCharInLine = Math.max(0, Math.min(ln.length, cursorPos - charAcc));
        found = true;
      }
      charAcc += lineLen;
    });
    if (!found) {
      curLineIdx = lines.length - 1;
      curCharInLine = Math.min(28, lines[curLineIdx].length);
    }
  }

  // Crimson quill cursor mark matching tell()
  const cx = 146 + Math.min(28, curCharInLine) * 23.0;
  const cy = 204 + curLineIdx * 108;
  ctx.fillStyle = mode === 'closed' ? '#94a3b8' : '#dc2626';
  ctx.fillRect(cx, cy - 36, 7, 70);

  // Clean bottom footer
  ctx.strokeStyle = 'rgba(15,23,42,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(74, h - 88); ctx.lineTo(w - 58, h - 88); ctx.stroke();
  ctx.font = `italic 700 30px ${SERIF}`;
  ctx.fillStyle = '#1e293b'; ctx.textAlign = 'left';
  ctx.fillText(`tell() = byte ${cursorPos}`, 80, h - 52);
  ctx.textAlign = 'right';
  ctx.fillText(`${lines.length} line(s)`, w - 66, h - 52);

  if (flashColor) { ctx.fillStyle = flashColor; ctx.fillRect(0, 0, w, h); }
}

/* ==================== MAIN 3D REALISTIC DEATH NOTE DESK ==================== */
export function mountDiaryDesk3D(host) {
  const noop = { setState() {}, pulsePen() {}, pulseRead() {}, turnPage() {}, flashError() {}, resetCam() {}, dispose() {} };
  if (!host) return noop;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch {
    host.innerHTML = '<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable — File Handling guide still active.</div>';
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
  scene.background = new THREE.Color(0x070a12);

  const cam = new THREE.PerspectiveCamera(36, w0 / h0, 0.1, 100);
  cam.position.set(0.0, 5.4, 6.2);
  const controls = new OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.target.set(-0.25, 0.25, 0.0);
  controls.minDistance = 3.2; controls.maxDistance = 13;
  controls.maxPolarAngle = Math.PI * 0.47;

  // Dramatic moody desk lighting rig + 2K soft shadows
  scene.add(new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9));
  const key = new THREE.DirectionalLight(0xfffbeb, 2.75);
  key.position.set(4.5, 9.5, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  key.shadow.camera.left = -6.5; key.shadow.camera.right = 6.5;
  key.shadow.camera.top = 6.0; key.shadow.camera.bottom = -6.0;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x7dd3fc, 1.15); fill.position.set(-6, 4.5, 3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xfca5a5, 0.85); rim.position.set(3, 5, -6); scene.add(rim);

  const wood = makeWoodKit();
  const leatherBump = makeLeatherBump();
  const coverTex = makeDeathNoteCoverTex();
  const rulesTex = makeRulesEndpaperTex();
  const edgeTex = makePageEdgeTex();
  const turnPageTex = makeBlankTurnPageTex();
  const featherTex = makeFeatherTex();
  const aoTex = makeContactShadowTex();
  const disposables = [wood.map, wood.bump, leatherBump, coverTex, rulesTex, edgeTex, turnPageTex, featherTex, aoTex];

  // Dark walnut desk spanning wide enough for open cover + right-side cup/ink/pen!
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(12.8, 0.34, 7.6),
    new THREE.MeshPhysicalMaterial({ map: wood.map, bumpMap: wood.bump, bumpScale: 0.012, roughness: 0.42, metalness: 0.06, clearcoat: 0.38 }),
  );
  desk.position.y = -0.17; desk.receiveShadow = true; scene.add(desk);

  // Sleek wide charcoal desk mat
  const deskMat = new THREE.Mesh(
    makeRoundedBoxGeo(8.8, 0.036, 4.55, 0.018, 3),
    new THREE.MeshPhysicalMaterial({ color: 0x111622, bumpMap: leatherBump, bumpScale: 0.004, roughness: 0.72, sheen: 0.2 }),
  );
  deskMat.position.set(0.0, 0.018, 0); deskMat.receiveShadow = true; scene.add(deskMat);

  // Live crisp Death Note page texture
  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = 1024; pageCanvas.height = 1280;
  const pageCtx = pageCanvas.getContext('2d');
  const pageTex = new THREE.CanvasTexture(pageCanvas);
  pageTex.colorSpace = THREE.SRGBColorSpace;
  pageTex.anisotropy = 4;
  disposables.push(pageTex);

  // Matte-black leather & silver PBR materials
  const blackCoverMat = new THREE.MeshPhysicalMaterial({
    color: 0x12141a, bumpMap: leatherBump, bumpScale: 0.010,
    roughness: 0.56, metalness: 0.08, sheen: 0.24, sheenRoughness: 0.65, clearcoat: 0.14,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.96, envMapIntensity: 2.0 });
  const edgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, bumpMap: edgeTex, bumpScale: 0.010, roughness: 0.88 });
  const paperTopMat = new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.86, metalness: 0.01 });
  const ribbonMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, roughness: 0.42, sheen: 0.75, sheenRoughness: 0.35 });
  disposables.push(blackCoverMat, silverMat, edgeMat, paperTopMat, ribbonMat);

  // Position book slightly right of center (x = 0.25) so open left cover sits cleanly INSIDE mat!
  const book = new THREE.Group(); book.position.set(0.25, 0.036, 0.05); scene.add(book);
  const bookAo = new THREE.Mesh(
    new THREE.PlaneGeometry(3.35, 4.05),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }),
  );
  bookAo.rotation.x = -Math.PI / 2; bookAo.position.set(0.25, 0.039, 0.08); scene.add(bookAo);

  // Back black leather cover + crisp ivory page stack + flat black cloth spine
  const backCover = new THREE.Mesh(makeRoundedBoxGeo(2.74, 0.068, 3.44, 0.014, 3), blackCoverMat);
  backCover.position.y = 0.034; backCover.castShadow = true; backCover.receiveShadow = true; book.add(backCover);
  const stack = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.22, 3.28), edgeMat);
  stack.position.set(0.02, 0.178, 0); stack.castShadow = true; stack.receiveShadow = true; book.add(stack);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.31, 3.44), blackCoverMat);
  spine.position.set(-1.35, 0.17, 0); spine.castShadow = true; book.add(spine);

  // Active right page
  const pageTop = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 3.26), paperTopMat);
  pageTop.rotation.x = -Math.PI / 2; pageTop.position.set(0.02, 0.290, 0); book.add(pageTop);

  // Iconic black satin bookmark ribbon hanging cleanly from bottom-left spine crease!
  const ribbonTail = new THREE.Mesh(makeRoundedBoxGeo(0.085, 0.014, 0.56, 0.004, 2), ribbonMat);
  ribbonTail.position.set(-1.12, 0.14, 1.88); ribbonTail.rotation.x = 0.38; ribbonTail.rotation.y = 0.12; book.add(ribbonTail);

  // Animated Hinged Front Black Cover (outer: DEATH NOTE! inner: How to Use It rules!)
  const coverPivot = new THREE.Group(); coverPivot.position.set(-1.35, 0.30, 0);
  const frontCover = new THREE.Mesh(makeRoundedBoxGeo(2.74, 0.056, 3.44, 0.014, 3), blackCoverMat);
  frontCover.position.set(1.37, 0.028, 0); frontCover.castShadow = true; coverPivot.add(frontCover);

  // Full-bleed crisp front cover art (centered, zero clipping!)
  const outerFaceMat = new THREE.MeshPhysicalMaterial({ map: coverTex, bumpMap: leatherBump, bumpScale: 0.007, roughness: 0.52, clearcoat: 0.12 });
  const outerFace = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 3.38), outerFaceMat);
  outerFace.rotation.x = -Math.PI / 2;
  outerFace.position.set(1.37, 0.059, 0);
  coverPivot.add(outerFace);

  // Authentic black inside endpaper displaying Python File I/O "How to Use It" rules!
  const innerFaceMat = new THREE.MeshStandardMaterial({ map: rulesTex, roughness: 0.72 });
  const innerFace = new THREE.Mesh(new THREE.PlaneGeometry(2.66, 3.36), innerFaceMat);
  innerFace.rotation.set(Math.PI / 2, 0, Math.PI); // mathematically verified right-side-up when opened left!
  innerFace.position.set(1.37, -0.003, 0);
  coverPivot.add(innerFace);
  disposables.push(outerFaceMat, innerFaceMat);
  book.add(coverPivot);

  // ===== REAL FLEXIBLE CURLING 3D PAGE-TURN SHEET (subdivided X mesh!) =====
  const PAGE_W = 2.54, PAGE_H = 3.22, SEG_X = 22;
  const flipGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, 1);
  // Shift origin cleanly to LEFT spine edge (x = 0 .. PAGE_W)
  flipGeo.translate(PAGE_W / 2, 0, 0);
  const flipMat = new THREE.MeshStandardMaterial({ map: turnPageTex, roughness: 0.84, side: THREE.DoubleSide });
  const flipSheet = new THREE.Mesh(flipGeo, flipMat);
  flipSheet.position.set(-1.26, 0.305, 0);
  flipSheet.castShadow = true; flipSheet.visible = false;
  book.add(flipSheet);
  disposables.push(flipGeo, flipMat);

  function deformFlipPage(progress) {
    // progress: 0 (flat on RIGHT) -> 0.5 (arching high mid-flip) -> 1 (flat on LEFT)
    const p = Math.max(0, Math.min(1, progress));
    const baseAngle = p * Math.PI; // 0 -> PI around spine
    const pos = flipGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const origZ = i < (SEG_X + 1) ? -PAGE_H / 2 : PAGE_H / 2;
      const col = i % (SEG_X + 1);
      const u = col / SEG_X; // 0 = spine edge, 1 = outer edge
      const dist = u * PAGE_W;
      // Graceful paper wave curl lagging behind near the outer edge during mid-turn!
      const curl = Math.sin(p * Math.PI) * Math.sin(u * Math.PI) * 0.55;
      const localAngle = baseAngle - Math.sin(p * Math.PI) * u * 0.38;
      const x = Math.cos(localAngle) * dist;
      const y = Math.sin(localAngle) * dist + curl;
      pos.setXYZ(i, x, y, origZ);
    }
    pos.needsUpdate = true;
    flipGeo.computeVertexNormals();
  }

  // Subtle crimson bookmark cursor bead sliding over active line
  const cursorBead = new THREE.Mesh(
    makeRoundedBoxGeo(0.10, 0.032, 0.18, 0.006, 2),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45, roughness: 0.3 }),
  );
  cursorBead.position.set(-0.98, 0.315, -1.14); book.add(cursorBead);

  // Cyan reading scanner bar sweeping down the page in "r" mode
  const readBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.022, 0.05),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
  );
  readBar.position.set(0.02, 0.318, -1.0); readBar.visible = false; book.add(readBar);

  // ===== ICONIC WHITE FEATHER QUILL PEN (matching reference image verbatim!) =====
  const penStand = new THREE.Mesh(makeRoundedBoxGeo(0.36, 0.10, 0.72, 0.02, 3), silverMat);
  penStand.position.set(2.35, 0.086, 0.96); penStand.castShadow = true; scene.add(penStand);
  const pen = new THREE.Group();
  // Graceful curved ivory quill shaft along CatmullRomCurve3
  const quillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 0.0, 0.0),
    new THREE.Vector3(-0.35, 0.05, 0.02),
    new THREE.Vector3(0.55, 0.16, 0.05),
    new THREE.Vector3(1.28, 0.32, 0.04),
  ]);
  const quillShaftMat = new THREE.MeshPhysicalMaterial({ color: 0xf7f3e8, roughness: 0.28, metalness: 0.04, clearcoat: 0.45 });
  const shaft = new THREE.Mesh(new THREE.TubeGeometry(quillCurve, 22, 0.030, 10, false), quillShaftMat);
  shaft.castShadow = true; pen.add(shaft);
  // Tapered metallic silver writing tip nib
  const penNib = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.24, 10), silverMat);
  penNib.rotation.z = Math.PI / 2; penNib.position.set(-1.20, 0.0, 0.0); pen.add(penNib);
  // Layered translucent ivory feather plume vane (curved double-sided alpha texture!)
  const plumeMat = new THREE.MeshPhysicalMaterial({
    map: featherTex, alphaTest: 0.08, transparent: true, side: THREE.DoubleSide,
    roughness: 0.76, metalness: 0.0, sheen: 0.55, sheenRoughness: 0.65,
  });
  const plumeGeo = new THREE.PlaneGeometry(0.92, 1.92, 6, 12);
  const pp = plumeGeo.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const px = pp.getX(i), py = pp.getY(i);
    // Gentle organic arch along the feather length
    pp.setZ(i, Math.sin((py + 0.96) / 1.92 * Math.PI) * 0.11 - Math.abs(px) * 0.12);
  }
  plumeGeo.computeVertexNormals();
  const plume = new THREE.Mesh(plumeGeo, plumeMat);
  plume.rotation.set(-Math.PI / 2 + 0.16, 0, -Math.PI / 2);
  plume.position.set(0.46, 0.19, 0.04); plume.castShadow = true; pen.add(plume);
  disposables.push(quillShaftMat, plumeMat, plumeGeo);
  pen.position.set(2.35, 0.22, 0.96); pen.rotation.y = Math.PI / 2; scene.add(pen);

  // Smoky square glass black-ink bottle (right side)
  const inkGrp = new THREE.Group(); inkGrp.position.set(2.45, 0.036, -0.68);
  const glassBottle = new THREE.Mesh(
    makeRoundedBoxGeo(0.56, 0.44, 0.56, 0.05, 4),
    new THREE.MeshPhysicalMaterial({ color: 0x334155, roughness: 0.05, metalness: 0.12, clearcoat: 1.0, transparent: true, opacity: 0.65, envMapIntensity: 2.3 }),
  );
  glassBottle.position.y = 0.22; glassBottle.castShadow = true; inkGrp.add(glassBottle);
  const inkLiquid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.12 }));
  inkLiquid.position.y = 0.14; inkGrp.add(inkLiquid);
  const inkCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.15, 20), silverMat);
  inkCap.position.y = 0.51; inkCap.castShadow = true; inkGrp.add(inkCap);
  scene.add(inkGrp);

  // Porcelain coffee/tea cup cleanly positioned FAR RIGHT (x = +3.55, z = -1.10 — ZERO overlap!)
  const mugGrp = new THREE.Group(); mugGrp.position.set(3.55, 0.036, -1.10);
  const mugPts = [
    new THREE.Vector2(0.0, 0.0), new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.38, 0.28), new THREE.Vector2(0.42, 0.70),
    new THREE.Vector2(0.37, 0.72), new THREE.Vector2(0.32, 0.12), new THREE.Vector2(0.0, 0.12),
  ];
  const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.16, metalness: 0.04, clearcoat: 0.92 });
  const mugBody = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 28), mugMat);
  mugBody.castShadow = true; mugBody.receiveShadow = true; mugGrp.add(mugBody);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.036, 12, 24, Math.PI * 1.15), mugMat);
  handle.position.set(0.37, 0.39, 0); handle.rotation.z = -Math.PI * 0.42; mugGrp.add(handle);
  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x241309, roughness: 0.06, clearcoat: 1.0 }),
  );
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.60; mugGrp.add(coffee);
  const mugAo = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }));
  mugAo.rotation.x = -Math.PI / 2; mugAo.position.y = 0.008; mugGrp.add(mugAo);
  scene.add(mugGrp);

  let state = { lines: [], mode: 'w', cursorPos: 0, open: true, readHighlight: -1 };
  let penAnim = 0, readAnim = 0, errFlash = 0, coverAnim = 1;
  let flipAnim = -1, flipDir = 1; // 1 = forward right->left, -1 = backward left->right

  function redrawPage() {
    drawDiaryPage(pageCtx, {
      lines: state.lines,
      mode: state.open ? state.mode : 'closed',
      cursorPos: state.cursorPos,
      readHighlight: state.readHighlight,
      flashColor: errFlash > 0.1 ? `rgba(220,38,38,${Math.min(0.42, errFlash * 0.38)})` : '',
    });
    pageTex.needsUpdate = true;
  }
  function setState(next) { state = { ...state, ...next }; redrawPage(); renderer.render(scene, cam); }
  function pulsePen() { penAnim = 1.1; }
  function pulseRead() { readAnim = 1.2; }
  function turnPage(forward = true) {
    if (!state.open) return;
    flipDir = forward ? 1 : -1;
    flipAnim = 0;
    flipSheet.visible = true;
  }
  function flashError() { errFlash = 1.0; redrawPage(); }

  const ro = new ResizeObserver(() => {
    const r = host.getBoundingClientRect?.() || {};
    const w = Math.max(240, Math.round(host.clientWidth || r.width || 500));
    const h = Math.max(180, Math.round(host.clientHeight || r.height || 280));
    cam.aspect = w / h; cam.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(host);

  let dead = false, rafId = 0, last = performance.now();
  const loop = (now) => {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;

    // Smooth black cover open/close
    coverAnim += ((state.open ? 1 : 0) - coverAnim) * Math.min(1, dt * 6);
    coverPivot.rotation.z = coverAnim * Math.PI * 0.99;

    // Real curling 3D page-turn animation!
    if (flipAnim >= 0 && state.open) {
      flipAnim += dt * 1.65;
      if (flipAnim >= 1) {
        flipAnim = -1;
        flipSheet.visible = false;
      } else {
        const eased = flipAnim < 0.5 ? 2 * flipAnim * flipAnim : 1 - Math.pow(-2 * flipAnim + 2, 2) / 2;
        deformFlipPage(flipDir > 0 ? eased : 1 - eased);
      }
    } else {
      flipSheet.visible = false;
    }

    if (errFlash > 0) { errFlash = Math.max(0, errFlash - dt * 1.6); redrawPage(); }

    let acc = 0, exactLine = 0, hit = false;
    for (let i = 0; i < state.lines.length; i++) {
      const ll = state.lines[i].length + 1;
      if (state.cursorPos <= acc + ll) { exactLine = i; hit = true; break; }
      acc += ll;
    }
    if (!hit && state.lines.length) exactLine = state.lines.length - 1;
    const targetZ = -1.14 + Math.min(6, exactLine) * 0.27;
    cursorBead.position.z += (targetZ - cursorBead.position.z) * Math.min(1, dt * 8);
    cursorBead.visible = state.open;

    if (penAnim > 0) {
      penAnim = Math.max(0, penAnim - dt * 1.1);
      const t = 1 - penAnim;
      pen.position.set(-0.2 + Math.sin(t * Math.PI * 4) * 0.55 + t * 0.7, 0.74, targetZ + 0.15);
      pen.rotation.set(0.15, -0.4, -0.52);
    } else {
      pen.position.x += (2.35 - pen.position.x) * Math.min(1, dt * 5);
      pen.position.y += (0.22 - pen.position.y) * Math.min(1, dt * 5);
      pen.position.z += (0.96 - pen.position.z) * Math.min(1, dt * 5);
      pen.rotation.set(0, Math.PI / 2, 0);
    }

    if (readAnim > 0 && state.open) {
      readAnim = Math.max(0, readAnim - dt * 0.9);
      readBar.visible = true;
      readBar.position.z = -1.15 + (1 - readAnim / 1.2) * 2.2;
    } else { readBar.visible = false; }

    controls.update(); renderer.render(scene, cam);
    rafId = requestAnimationFrame(loop);
  };
  redrawPage();
  rafId = requestAnimationFrame(loop);

  return {
    setState, pulsePen, pulseRead, turnPage, flashError,
    resetCam() { cam.position.set(0.0, 5.4, 6.2); controls.target.set(-0.25, 0.25, 0.0); controls.update(); },
    dispose() {
      dead = true; cancelAnimationFrame(rafId); ro.disconnect();
      disposables.forEach((d) => d.dispose?.());
      controls.dispose(); envRT?.dispose(); renderer.dispose();
    },
  };
}
