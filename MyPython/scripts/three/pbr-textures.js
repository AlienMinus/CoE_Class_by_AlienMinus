import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, color = true, anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/* Deterministic pseudo-random for consistent textures */
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Wet granite ballast trackbed PBR pair */
export function buildBallastTextures() {
  const w = 512, h = 512;
  const col = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);

  col.ctx.fillStyle = '#1b2029';
  col.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#505050';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#b0b0b0';
  rough.ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 4200; i++) {
    const x = hash(i * 3.1) * w;
    const y = hash(i * 7.7) * h;
    const r = 2 + hash(i * 11.3) * 5.2;
    const shade = Math.floor(24 + hash(i * 5.3) * 44);
    const wet = hash(i * 13.7) > 0.72;
    col.ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    col.ctx.beginPath();
    col.ctx.ellipse(x, y, r, r * (0.55 + hash(i * 2.1) * 0.45), hash(i) * Math.PI, 0, Math.PI * 2);
    col.ctx.fill();

    const bv = Math.floor(90 + hash(i * 19.1) * 155);
    bump.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bump.ctx.beginPath();
    bump.ctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bump.ctx.fill();

    const rv = wet ? 45 : Math.floor(155 + hash(i * 17.3) * 80);
    rough.ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rough.ctx.beginPath();
    rough.ctx.arc(x, y, r, 0, Math.PI * 2);
    rough.ctx.fill();
  }

  return {
    map: finalizeTex(col.c, { repeatX: 28, repeatY: 2 }),
    bumpMap: finalizeTex(bump.c, { repeatX: 28, repeatY: 2, color: false }),
    roughnessMap: finalizeTex(rough.c, { repeatX: 28, repeatY: 2, color: false })
  };
}

/** Rain-wet concrete railway platform with puddles + tactile yellow safety strip */
export function buildPlatformTextures() {
  const w = 512, h = 512;
  const col = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const bump = makeCanvas(w, h);

  col.ctx.fillStyle = '#222834';
  col.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#8d8d8d';
  rough.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);

  // Tile grid seams
  col.ctx.strokeStyle = 'rgba(10, 14, 22, 0.72)';
  col.ctx.lineWidth = 3;
  bump.ctx.strokeStyle = '#303030';
  bump.ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 64) {
    col.ctx.beginPath(); col.ctx.moveTo(i, 0); col.ctx.lineTo(i, 512); col.ctx.stroke();
    col.ctx.beginPath(); col.ctx.moveTo(0, i); col.ctx.lineTo(512, i); col.ctx.stroke();
    bump.ctx.beginPath(); bump.ctx.moveTo(i, 0); bump.ctx.lineTo(i, 512); bump.ctx.stroke();
    bump.ctx.beginPath(); bump.ctx.moveTo(0, i); bump.ctx.lineTo(512, i); bump.ctx.stroke();
  }

  // Wet puddles (very dark roughness for crisp planar mirror response)
  for (let p = 0; p < 14; p++) {
    const px = hash(p * 11.7) * w;
    const py = hash(p * 23.3) * h;
    const pr = 36 + hash(p * 7.1) * 70;
    const g = rough.ctx.createRadialGradient(px, py, 6, px, py, pr);
    g.addColorStop(0, 'rgba(14,14,14,0.96)');
    g.addColorStop(0.65, 'rgba(35,35,35,0.65)');
    g.addColorStop(1, 'rgba(140,140,140,0)');
    rough.ctx.fillStyle = g;
    rough.ctx.beginPath();
    rough.ctx.ellipse(px, py, pr * 1.35, pr * 0.85, hash(p) * 3, 0, Math.PI * 2);
    rough.ctx.fill();
  }

  return {
    map: finalizeTex(col.c, { repeatX: 26, repeatY: 2 }),
    roughnessMap: finalizeTex(rough.c, { repeatX: 26, repeatY: 2, color: false }),
    bumpMap: finalizeTex(bump.c, { repeatX: 26, repeatY: 2, color: false })
  };
}

/** Scrolling procedural rain-ripple normal map for wet platform reflection distortion */
export function buildRippleNormalMap() {
  const s = 256;
  const { c, ctx } = makeCanvas(s, s);
  const img = ctx.createImageData(s, s);
  const rings = [];
  for (let i = 0; i < 20; i++) {
    rings.push({
      x: hash(i * 19.3) * s,
      y: hash(i * 31.7) * s,
      r: 8 + hash(i * 13.1) * 28,
      w: 3.5 + hash(i * 5.9) * 3.0
    });
  }

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      let nx = 0, ny = 0;
      for (const ring of rings) {
        let dx = x - ring.x;
        let dy = y - ring.y;
        if (dx > s / 2) dx -= s;
        if (dx < -s / 2) dx += s;
        if (dy > s / 2) dy -= s;
        if (dy < -s / 2) dy += s;
        const d = Math.hypot(dx, dy) + 0.001;
        const band = Math.exp(-Math.pow((d - ring.r) / ring.w, 2));
        const wave = Math.sin((d - ring.r) * 1.15) * band;
        nx += (dx / d) * wave * 0.65;
        ny += (dy / d) * wave * 0.65;
      }
      const idx = (y * s + x) * 4;
      img.data[idx] = Math.floor(Math.max(0, Math.min(255, 128 + nx * 110)));
      img.data[idx + 1] = Math.floor(Math.max(0, Math.min(255, 128 + ny * 110)));
      img.data[idx + 2] = 255;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finalizeTex(c, { repeatX: 1, repeatY: 1, color: false });
}

/** Coach side PBR livery + brushed metal roughness + rivet/corrugation bump + emissive window mask */
export function buildCoachSideTextures(coach) {
  const w = 1024, h = 340;
  const col = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const em = makeCanvas(w, h);

  // Base painted LHB body
  const bodyGrad = col.ctx.createLinearGradient(0, 0, 0, h);
  bodyGrad.addColorStop(0, coach.body);
  bodyGrad.addColorStop(0.5, coach.body);
  bodyGrad.addColorStop(1, '#111827');
  col.ctx.fillStyle = bodyGrad;
  col.ctx.fillRect(0, 0, w, h);

  // Brushed stainless steel streaks & slight rain grime at bottom
  for (let y = 0; y < h; y += 2) {
    const a = 0.02 + hash(y * 3.1) * 0.04;
    col.ctx.fillStyle = `rgba(255,255,255,${a})`;
    col.ctx.fillRect(0, y, w, 1);
  }
  const grime = col.ctx.createLinearGradient(0, h * 0.72, 0, h);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(8,12,20,0.52)');
  col.ctx.fillStyle = grime;
  col.ctx.fillRect(0, h * 0.72, w, h * 0.28);

  // Horizontal LHB stripe bands
  col.ctx.fillStyle = coach.stripe;
  col.ctx.fillRect(0, h * 0.73, w, 16);
  col.ctx.fillStyle = 'rgba(255,255,255,0.22)';
  col.ctx.fillRect(0, 14, w, 6);

  // Roughness: glossy painted wet steel + wet rain streaks running vertically
  rough.ctx.fillStyle = '#4f4f4f';
  rough.ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 65; i++) {
    const rx = hash(i * 17.3) * w;
    rough.ctx.fillStyle = 'rgba(20,20,20,0.55)';
    rough.ctx.fillRect(rx, 0, 2 + hash(i) * 4, h);
  }

  // Bump: subtle stainless-steel corrugation ribs + panel seams
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);
  bump.ctx.strokeStyle = '#3c3c3c';
  bump.ctx.lineWidth = 3;
  for (let sx = 128; sx < w; sx += 128) {
    bump.ctx.beginPath(); bump.ctx.moveTo(sx, 0); bump.ctx.lineTo(sx, h); bump.ctx.stroke();
  }
  if (coach.kind === 'freight') {
    for (let rx = 28; rx < w; rx += 38) {
      bump.ctx.fillStyle = '#d4d4d4';
      bump.ctx.fillRect(rx, 24, 14, h - 56);
      col.ctx.fillStyle = 'rgba(0,0,0,0.18)';
      col.ctx.fillRect(rx + 14, 24, 6, h - 56);
    }
  }

  // Dark emissive base
  em.ctx.fillStyle = '#000000';
  em.ctx.fillRect(0, 0, w, h);

  // Top illuminated side board: MILESTONE + IR CODE
  col.ctx.fillStyle = 'rgba(6, 12, 24, 0.86)';
  col.ctx.fillRect(w * 0.25, 22, w * 0.5, 58);
  col.ctx.strokeStyle = coach.color;
  col.ctx.lineWidth = 4;
  col.ctx.strokeRect(w * 0.25, 22, w * 0.5, 58);

  col.ctx.font = '800 34px "Space Grotesk", Arial, sans-serif';
  col.ctx.textAlign = 'center';
  col.ctx.fillStyle = coach.color;
  col.ctx.fillText(coach.milestone, w * 0.5, 60);

  // Crisp glowing text on emissive map
  em.ctx.font = '800 34px "Space Grotesk", Arial, sans-serif';
  em.ctx.textAlign = 'center';
  em.ctx.fillStyle = coach.color;
  em.ctx.fillText(coach.milestone, w * 0.5, 60);

  // Coach code plaques tucked cleanly between doors & center board (zero overlap!)
  [192, w - 192].forEach((px) => {
    col.ctx.fillStyle = '#071121';
    col.ctx.fillRect(px - 53, 22, 106, 58);
    col.ctx.strokeStyle = coach.color;
    col.ctx.lineWidth = 4;
    col.ctx.strokeRect(px - 53, 22, 106, 58);
    col.ctx.font = '800 22px monospace';
    col.ctx.fillStyle = '#fef08a';
    col.ctx.fillText(coach.code, px, 59);
    em.ctx.font = '800 22px monospace';
    em.ctx.fillStyle = '#facc15';
    em.ctx.fillText(coach.code, px, 59);
  });

  // Passenger illuminated windows OR EOG louvers OR freight stencil
  if (coach.kind === 'eog') {
    for (let lx = 176; lx < w - 190; lx += 82) {
      col.ctx.fillStyle = '#0b1220';
      col.ctx.fillRect(lx, 112, 62, 108);
      for (let sy = 122; sy < 216; sy += 12) {
        bump.ctx.fillStyle = '#2b2b2b';
        bump.ctx.fillRect(lx + 4, sy, 54, 6);
        col.ctx.fillStyle = '#1e293b';
        col.ctx.fillRect(lx + 4, sy, 54, 4);
      }
      em.ctx.fillStyle = '#4a3508';
      em.ctx.fillRect(lx + 6, 128, 50, 74);
    }
    em.ctx.font = '800 54px sans-serif';
    em.ctx.fillStyle = '#facc15';
    em.ctx.fillText('⚡', w * 0.5, 186);
    col.ctx.font = '800 54px sans-serif';
    col.ctx.fillStyle = '#facc15';
    col.ctx.fillText('⚡', w * 0.5, 186);
  } else if (coach.kind === 'freight') {
    col.ctx.fillStyle = '#090f1d';
    col.ctx.fillRect(w * 0.36, 126, w * 0.28, 86);
    col.ctx.font = '800 44px monospace';
    col.ctx.fillStyle = '#fecdd3';
    col.ctx.fillText('ETL · BCN', w * 0.5, 184);
    em.ctx.font = '800 44px monospace';
    em.ctx.fillStyle = '#fb7185';
    em.ctx.fillText('ETL · BCN', w * 0.5, 184);
  } else {
    const isVista = coach.kind === 'vistadome';
    const isAC = /3E|3A|2A|1A|CC|EC|EA/.test(coach.code);
    const hasBars = !isAC && !isVista && coach.kind !== 'pantry' && coach.kind !== 'slr';
    const winCount = isVista ? 5 : 6;
    const startX = 164;
    const span = w - 328;
    const step = span / winCount;
    const ww = step - 18;
    for (let i = 0; i < winCount; i++) {
      const wx = startX + i * step;
      const wy = isVista ? 88 : 108;
      const wh = isVista ? 132 : 102;
      const seedBase = i * 9.3 + coach.code.charCodeAt(0);

      // Outer dark metallic rubber bezel frame around cutout
      col.ctx.fillStyle = '#0a1220';
      col.ctx.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      col.ctx.strokeStyle = isVista ? 'rgba(186,230,253,0.55)' : 'rgba(148,163,184,0.35)';
      col.ctx.lineWidth = 2;
      col.ctx.strokeRect(wx - 3, wy - 3, ww + 6, wh + 6);

      // REAL alpha-transparent cutout opening (used with alphaTest: 0.5!) so 3D people inside are visible!
      col.ctx.clearRect(wx, wy, ww, wh);
      em.ctx.fillStyle = '#000000';
      em.ctx.fillRect(wx, wy, ww, wh);

      // AC Coaches: realistic pleated roller-blind window screen partially drawn at top (lower half open & clear!)
      if (isAC) {
        const blindFrac = 0.22 + hash(seedBase + 2.7) * 0.30; // 22%–52% pulled down
        const bhPx = Math.round(wh * blindFrac);
        // Side guide rails
        col.ctx.fillStyle = '#1e293b';
        col.ctx.fillRect(wx, wy, 4, wh);
        col.ctx.fillRect(wx + ww - 4, wy, 4, wh);
        // Opaque pleated roller screen fabric
        const bg = col.ctx.createLinearGradient(wx, wy, wx, wy + bhPx);
        bg.addColorStop(0, '#cbd5e1');
        bg.addColorStop(0.5, '#94a3b8');
        bg.addColorStop(1, '#64748b');
        col.ctx.fillStyle = bg;
        col.ctx.fillRect(wx + 3, wy, ww - 6, bhPx);
        // Horizontal micro-slat pleats across AC window screen
        for (let py = wy + 6; py < wy + bhPx - 3; py += 7) {
          col.ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          col.ctx.fillRect(wx + 3, py, ww - 6, 2);
        }
        // Bottom weighted pull bar on screen
        col.ctx.fillStyle = '#0f172a';
        col.ctx.fillRect(wx + 2, wy + bhPx - 4, ww - 4, 4);
      } else if (hasBars) {
        // Non-AC Sleeper / GS / 2S thin horizontal Indian Railways safety bars
        col.ctx.fillStyle = '#1f2937';
        for (let by = wy + 22; by < wy + wh - 10; by += 22) {
          col.ctx.fillRect(wx, by, ww, 3.5);
        }
      }

      // Window glass is ultra smooth where frames/bars exist
      rough.ctx.fillStyle = '#0c0c0c';
      rough.ctx.fillRect(wx, wy, ww, wh);
      bump.ctx.fillStyle = '#202020';
      bump.ctx.fillRect(wx, wy, ww, wh);
    }
  }

  return {
    map: finalizeTex(col.c),
    roughnessMap: finalizeTex(rough.c, { color: false }),
    bumpMap: finalizeTex(bump.c, { color: false }),
    emissiveMap: finalizeTex(em.c)
  };
}

/** WAP-7 Python 3 Electric Locomotive side livery (with grilles, rivets, rain streaks & rough map) */
export function buildEngineSideTextures() {
  const w = 1024, h = 340;
  const col = makeCanvas(w, h);
  const em = makeCanvas(w, h);
  const rough = makeCanvas(w, h);
  const bump = makeCanvas(w, h);

  // Authentic deep metallic WAP-7 royal blue & brushed upper body
  const g = col.ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0f2557');
  g.addColorStop(0.14, '#1e3a8a');
  g.addColorStop(0.58, '#1d4ed8');
  g.addColorStop(0.76, '#172554');
  g.addColorStop(1, '#090f1d');
  col.ctx.fillStyle = g;
  col.ctx.fillRect(0, 0, w, h);

  // Brushed steel horizontal grain + panel seam shadows
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#525252';
  rough.ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    col.ctx.fillStyle = `rgba(255,255,255,${0.015 + hash(y * 2.7) * 0.03})`;
    col.ctx.fillRect(0, y, w, 1);
  }
  for (let sx = 128; sx < w; sx += 128) {
    col.ctx.fillStyle = 'rgba(0,0,0,0.28)';
    col.ctx.fillRect(sx, 0, 2, h);
    bump.ctx.fillStyle = '#2c2c2c';
    bump.ctx.fillRect(sx, 0, 3, h);
  }

  // Monsoon vertical rain-streak gloss variation
  for (let i = 0; i < 95; i++) {
    const rx = hash(i * 19.7) * w;
    rough.ctx.fillStyle = 'rgba(18,18,18,0.6)';
    rough.ctx.fillRect(rx, 0, 2 + hash(i) * 4.5, h);
  }

  // Red safety flash band + white pinstripe + Python gold sash
  col.ctx.fillStyle = '#dc2626';
  col.ctx.fillRect(0, h * 0.64, w, 12);
  col.ctx.fillStyle = '#f8fafc';
  col.ctx.fillRect(0, h * 0.68, w, 8);
  col.ctx.fillStyle = '#facc15';
  col.ctx.fillRect(0, h * 0.71, w, 22);

  // Lower monsoon road grime gradient
  const grime = col.ctx.createLinearGradient(0, h * 0.74, 0, h);
  grime.addColorStop(0, 'rgba(0,0,0,0)');
  grime.addColorStop(1, 'rgba(5,8,14,0.62)');
  col.ctx.fillStyle = grime;
  col.ctx.fillRect(0, h * 0.74, w, h * 0.26);

  // Side engine cooling louver grilles (dark recessed ribs)
  [215, 725].forEach((gx) => {
    col.ctx.fillStyle = '#070e1c';
    col.ctx.fillRect(gx, 88, 84, 96);
    bump.ctx.fillStyle = '#222222';
    bump.ctx.fillRect(gx, 88, 84, 96);
    for (let ly = 96; ly < 180; ly += 9) {
      col.ctx.fillStyle = '#1e293b';
      col.ctx.fillRect(gx + 5, ly, 74, 4);
      bump.ctx.fillStyle = '#d0d0d0';
      bump.ctx.fillRect(gx + 5, ly, 74, 4);
    }
  });

  em.ctx.fillStyle = '#000000';
  em.ctx.fillRect(0, 0, w, h);

  // Illuminated side nameplate
  col.ctx.fillStyle = '#060e1f';
  col.ctx.fillRect(322, 80, 380, 108);
  col.ctx.strokeStyle = '#facc15';
  col.ctx.lineWidth = 5;
  col.ctx.strokeRect(322, 80, 380, 108);

  col.ctx.textAlign = 'center';
  col.ctx.font = '800 36px "Space Grotesk", Arial, sans-serif';
  col.ctx.fillStyle = '#facc15';
  col.ctx.fillText('PYTHON 3 · WAP-7', 512, 130);
  col.ctx.font = '700 18px monospace';
  col.ctx.fillStyle = '#7dd3fc';
  col.ctx.fillText('INTERPRETER · 6350 HP · PVM 3.12', 512, 164);

  em.ctx.textAlign = 'center';
  em.ctx.font = '800 36px "Space Grotesk", Arial, sans-serif';
  em.ctx.fillStyle = '#facc15';
  em.ctx.fillText('PYTHON 3 · WAP-7', 512, 130);
  em.ctx.font = '700 18px monospace';
  em.ctx.fillStyle = '#38bdf8';
  em.ctx.fillText('INTERPRETER · 6350 HP · PVM 3.12', 512, 164);

  // Warm cab windows at both ends with dark rubber bezel
  [54, w - 166].forEach((wx) => {
    col.ctx.fillStyle = '#060a14';
    col.ctx.fillRect(wx - 6, 62, 124, 124);
    const wg = col.ctx.createLinearGradient(wx, 68, wx, 180);
    wg.addColorStop(0, '#fff4cc');
    wg.addColorStop(0.55, '#f59e0b');
    wg.addColorStop(1, '#312e81');
    col.ctx.fillStyle = wg;
    col.ctx.fillRect(wx + 4, 72, 104, 104);
    em.ctx.fillStyle = '#d97706';
    em.ctx.fillRect(wx + 8, 76, 96, 96);
    rough.ctx.fillStyle = '#0c0c0c';
    rough.ctx.fillRect(wx + 4, 72, 104, 104);
  });

  // Lower stencil plate
  col.ctx.font = '700 16px monospace';
  col.ctx.fillStyle = '#e2e8f0';
  col.ctx.fillText('NO. 30242  ·  INDIAN RAILWAYS  ·  CODEVILLE SHED', 512, 294);

  return {
    map: finalizeTex(col.c),
    emissiveMap: finalizeTex(em.c),
    roughnessMap: finalizeTex(rough.c, { color: false }),
    bumpMap: finalizeTex(bump.c, { color: false })
  };
}

/** Iconic Indian Railways yellow station nameplate: "BROWSER WINDOW (BSW)" */
export function buildStationBoardTextures() {
  const w = 1024, h = 320;
  const col = makeCanvas(w, h);
  const em = makeCanvas(w, h);

  // Classic Indian Railways golden-yellow enamel board (toned down so black text stays razor-sharp under bloom!)
  col.ctx.fillStyle = '#d9a406';
  col.ctx.fillRect(0, 0, w, h);
  col.ctx.strokeStyle = '#070b12';
  col.ctx.lineWidth = 22;
  col.ctx.strokeRect(14, 14, w - 28, h - 28);

  // Inner thin accent border
  col.ctx.strokeStyle = '#1e293b';
  col.ctx.lineWidth = 5;
  col.ctx.strokeRect(36, 36, w - 72, h - 72);

  // Crisp high-contrast black station title + code
  col.ctx.textAlign = 'center';
  col.ctx.fillStyle = '#05070c';
  col.ctx.font = '800 80px "Space Grotesk", Arial, sans-serif';
  col.ctx.fillText('BROWSER WINDOW', w / 2, 162);

  col.ctx.font = '800 42px monospace';
  col.ctx.fillStyle = '#0f172a';
  col.ctx.fillText('CODE: BSW  ·  PF 01  ·  200 OK', w / 2, 236);

  // Gentle balanced backlight emission so text stays 100% readable without blowing out bloom
  em.ctx.fillStyle = '#3b2b02';
  em.ctx.fillRect(0, 0, w, h);
  em.ctx.fillStyle = '#997106';
  em.ctx.fillRect(36, 36, w - 72, h - 72);
  em.ctx.textAlign = 'center';
  em.ctx.fillStyle = '#000000';
  em.ctx.font = '800 80px "Space Grotesk", Arial, sans-serif';
  em.ctx.fillText('BROWSER WINDOW', w / 2, 162);
  em.ctx.font = '800 42px monospace';
  em.ctx.fillText('CODE: BSW  ·  PF 01  ·  200 OK', w / 2, 236);

  return {
    map: finalizeTex(col.c),
    emissiveMap: finalizeTex(em.c)
  };
}

/** Iconic yellow/black X end-of-train plate on SLR rear */
export function buildTailXTexture() {
  const s = 256;
  const { c, ctx } = makeCanvas(s, s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(24, 24); ctx.lineTo(s - 24, s - 24);
  ctx.moveTo(s - 24, 24); ctx.lineTo(24, s - 24);
  ctx.stroke();
  return finalizeTex(c);
}
/** High-detail procedural Full Moon surface texture (maria seas, ray craters, micro-regolith) */
export function buildMoonTextures() {
  const w = 512, h = 256;
  const col = makeCanvas(w, h);
  const bump = makeCanvas(w, h);

  // Warm silvery-grey highland regolith base
  col.ctx.fillStyle = '#cfd6df';
  col.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#909090';
  bump.ctx.fillRect(0, 0, w, h);

  // Subtle regional brightness mottling
  for (let i = 0; i < 240; i++) {
    const x = hash(i * 3.7) * w;
    const y = hash(i * 8.1) * h;
    const r = 16 + hash(i * 5.3) * 44;
    const bright = hash(i * 11.7) > 0.5;
    const g = col.ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, bright ? 'rgba(235,240,248,0.16)' : 'rgba(130,142,158,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    col.ctx.fillStyle = g;
    col.ctx.beginPath(); col.ctx.arc(x, y, r, 0, Math.PI * 2); col.ctx.fill();
  }

  // Dark basaltic lunar maria (iconic "Face of the Moon" seas)
  const maria = [
    [0.39, 0.38, 56, 40], [0.47, 0.33, 42, 34], [0.54, 0.44, 48, 36],
    [0.62, 0.40, 32, 26], [0.42, 0.52, 38, 28], [0.51, 0.56, 26, 20],
    [0.34, 0.48, 30, 34], [0.59, 0.54, 24, 18], [0.48, 0.45, 28, 24],
  ];
  maria.forEach(([ux, uy, rx, ry], mi) => {
    const cx = ux * w, cy = uy * h;
    const mg = col.ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
    mg.addColorStop(0, 'rgba(72, 82, 98, 0.68)');
    mg.addColorStop(0.6, 'rgba(92, 102, 118, 0.42)');
    mg.addColorStop(1, 'rgba(110, 120, 134, 0)');
    col.ctx.fillStyle = mg;
    col.ctx.beginPath(); col.ctx.ellipse(cx, cy, rx, ry, hash(mi * 7.1) * 1.4, 0, Math.PI * 2); col.ctx.fill();
    bump.ctx.fillStyle = 'rgba(65,65,65,0.45)';
    bump.ctx.beginPath(); bump.ctx.ellipse(cx, cy, rx * 0.85, ry * 0.85, hash(mi * 7.1) * 1.4, 0, Math.PI * 2); bump.ctx.fill();
  });

  // Multi-scale impact craters with bright raised ejecta rims & shaded bowls
  for (let i = 0; i < 190; i++) {
    const cx = hash(i * 13.3 + 2) * w;
    const cy = 14 + hash(i * 7.9 + 5) * (h - 28);
    const r = i < 18 ? 7 + hash(i * 4.1) * 13 : 1.5 + hash(i * 2.9) * 5.2;
    // Outer bright rim
    col.ctx.strokeStyle = `rgba(242, 246, 252, ${i < 18 ? 0.52 : 0.30})`;
    col.ctx.lineWidth = Math.max(1, r * 0.18);
    col.ctx.beginPath(); col.ctx.arc(cx, cy, r, 0, Math.PI * 2); col.ctx.stroke();
    // Inner shaded bowl
    const cg = col.ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, 0.5, cx, cy, r);
    cg.addColorStop(0, 'rgba(95, 106, 122, 0.42)');
    cg.addColorStop(1, 'rgba(130, 140, 155, 0.0)');
    col.ctx.fillStyle = cg;
    col.ctx.beginPath(); col.ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2); col.ctx.fill();

    bump.ctx.fillStyle = 'rgba(40,40,40,0.48)';
    bump.ctx.beginPath(); bump.ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2); bump.ctx.fill();
    bump.ctx.strokeStyle = 'rgba(230,230,230,0.55)';
    bump.ctx.lineWidth = Math.max(1, r * 0.16);
    bump.ctx.beginPath(); bump.ctx.arc(cx, cy, r, 0, Math.PI * 2); bump.ctx.stroke();
  }

  // Prominent bright Tycho-style ejecta ray crater on southern hemisphere
  const tx = w * 0.50, ty = h * 0.72;
  for (let rIdx = 0; rIdx < 12; rIdx++) {
    const ang = (rIdx / 12) * Math.PI * 2 + hash(rIdx * 3.1) * 0.3;
    const len = 28 + hash(rIdx * 9.7) * 52;
    const rg = col.ctx.createLinearGradient(tx, ty, tx + Math.cos(ang) * len, ty + Math.sin(ang) * len);
    rg.addColorStop(0, 'rgba(248, 250, 255, 0.45)');
    rg.addColorStop(1, 'rgba(248, 250, 255, 0)');
    col.ctx.strokeStyle = rg;
    col.ctx.lineWidth = 1.6 + hash(rIdx) * 1.4;
    col.ctx.beginPath(); col.ctx.moveTo(tx, ty); col.ctx.lineTo(tx + Math.cos(ang) * len, ty + Math.sin(ang) * len); col.ctx.stroke();
  }
  col.ctx.fillStyle = 'rgba(245, 248, 255, 0.75)';
  col.ctx.beginPath(); col.ctx.arc(tx, ty, 5.2, 0, Math.PI * 2); col.ctx.fill();

  return {
    map: finalizeTex(col.c, { anisotropy: 4 }),
    bumpMap: finalizeTex(bump.c, { color: false, anisotropy: 4 }),
  };
}

/** Soft multi-stop radial atmospheric glow corona sprite surrounding the Moon */
export function buildMoonCoronaTexture() {
  const s = 256;
  const { c, ctx } = makeCanvas(s, s);
  ctx.clearRect(0, 0, s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(235, 244, 255, 0.85)');
  g.addColorStop(0.22, 'rgba(186, 214, 255, 0.42)');
  g.addColorStop(0.48, 'rgba(96, 148, 224, 0.14)');
  g.addColorStop(0.75, 'rgba(40, 82, 148, 0.04)');
  g.addColorStop(1.0, 'rgba(10, 24, 52, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return finalizeTex(c);
}

/** Crisp floating railway coach-position badge sprite texture (code + milestone) */
export function buildCoachLabelTexture(coach) {
  const w = 512, h = 192;
  const { c, ctx } = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  // Rounded dark translucent pill with glowing coach-color border
  const r = 28;
  ctx.fillStyle = 'rgba(6, 12, 24, 0.92)';
  ctx.strokeStyle = coach.color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(r + 12, 14);
  ctx.lineTo(w - r - 12, 14);
  ctx.quadraticCurveTo(w - 12, 14, w - 12, r + 14);
  ctx.lineTo(w - 12, h - r - 30);
  ctx.quadraticCurveTo(w - 12, h - 30, w - r - 12, h - 30);
  ctx.lineTo(w / 2 + 18, h - 30);
  ctx.lineTo(w / 2, h - 4);
  ctx.lineTo(w / 2 - 18, h - 30);
  ctx.lineTo(r + 12, h - 30);
  ctx.quadraticCurveTo(12, h - 30, 12, h - r - 30);
  ctx.lineTo(12, r + 14);
  ctx.quadraticCurveTo(12, 14, r + 12, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Big bold authentic Indian Railways coach code (WAP-7, EOG, S1·SL, EV, SLR...)
  ctx.textAlign = 'center';
  ctx.font = '800 66px monospace';
  ctx.fillStyle = '#fef08a';
  ctx.fillText(coach.code, w / 2, 92);

  // Milestone subtitle beneath
  ctx.font = '700 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillStyle = coach.color;
  ctx.fillText(coach.milestone, w / 2, 140);

  return finalizeTex(c);
}

/** Soft circular radial snowflake sprite texture */
export function buildSnowflakeTexture() {
  const s = 64;
  const { c, ctx } = makeCanvas(s, s);
  const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.38, 'rgba(232,244,255,0.88)');
  g.addColorStop(0.75, 'rgba(186,216,255,0.28)');
  g.addColorStop(1, 'rgba(186,216,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return finalizeTex(c);
}

/** Cozy Indian Railways Station Shop storefront + illuminated "CHAI & PY BOOKS" signboard */
export function buildShopTextures() {
  // Storefront interior window (warm shelves, Python book spines, chai counter)
  const sw = 512, sh = 256;
  const sCol = makeCanvas(sw, sh);
  const sEm = makeCanvas(sw, sh);

  const bg = sCol.ctx.createLinearGradient(0, 0, 0, sh);
  bg.addColorStop(0, '#78350f');
  bg.addColorStop(0.55, '#b45309');
  bg.addColorStop(1, '#451a03');
  sCol.ctx.fillStyle = bg;
  sCol.ctx.fillRect(0, 0, sw, sh);

  const eb = sEm.ctx.createLinearGradient(0, 0, 0, sh);
  eb.addColorStop(0, '#f59e0b');
  eb.addColorStop(0.58, '#b45309');
  eb.addColorStop(1, '#1c0f06');
  sEm.ctx.fillStyle = eb;
  sEm.ctx.fillRect(0, 0, sw, sh);

  // Wooden book shelves stocked with colorful spines (Blue, Gold, Green, Rose)
  const spineColors = ['#3b82f6', '#facc15', '#22c55e', '#f43f5e', '#06b6d4', '#a78bfa'];
  [54, 114].forEach((sy) => {
    sCol.ctx.fillStyle = '#3b1e08';
    sCol.ctx.fillRect(24, sy + 36, sw - 48, 8);
    for (let bx = 34; bx < 330; bx += 18) {
      const bh = 26 + hash(bx + sy) * 14;
      sCol.ctx.fillStyle = spineColors[(bx + sy) % spineColors.length];
      sCol.ctx.fillRect(bx, sy + 36 - bh, 14, bh);
    }
  });

  // Brass chai kettle & cups on right side counter
  sCol.ctx.fillStyle = '#d97706';
  sCol.ctx.beginPath(); sCol.ctx.arc(406, 152, 26, 0, Math.PI * 2); sCol.ctx.fill();
  sCol.ctx.fillStyle = '#fef3c7';
  [354, 444, 466].forEach((cx) => sCol.ctx.fillRect(cx, 158, 12, 16));

  // Front wooden serving counter ledge
  sCol.ctx.fillStyle = '#291508';
  sCol.ctx.fillRect(0, 174, sw, 82);
  sCol.ctx.fillStyle = '#92400e';
  sCol.ctx.fillRect(0, 172, sw, 10);
  sEm.ctx.fillStyle = '#000000';
  sEm.ctx.fillRect(0, 174, sw, 82);

  // Warm overhead pendant lamp bulbs inside shop
  [120, 260, 400].forEach((lx) => {
    sEm.ctx.fillStyle = '#fff7d6';
    sEm.ctx.beginPath(); sEm.ctx.arc(lx, 28, 16, 0, Math.PI * 2); sEm.ctx.fill();
    sCol.ctx.fillStyle = '#fff7d6';
    sCol.ctx.beginPath(); sCol.ctx.arc(lx, 28, 14, 0, Math.PI * 2); sCol.ctx.fill();
  });

  // Shop header signboard ("CHAI & PY BOOKS")
  const bw = 512, bh = 128;
  const bCol = makeCanvas(bw, bh);
  const bEm = makeCanvas(bw, bh);
  bCol.ctx.fillStyle = '#7f1d1d';
  bCol.ctx.fillRect(0, 0, bw, bh);
  bCol.ctx.strokeStyle = '#facc15';
  bCol.ctx.lineWidth = 10;
  bCol.ctx.strokeRect(8, 8, bw - 16, bh - 16);
  bCol.ctx.textAlign = 'center';
  bCol.ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
  bCol.ctx.fillStyle = '#fef08a';
  bCol.ctx.fillText('CHAI & PY BOOKS', bw / 2, 68);
  bCol.ctx.font = '700 22px monospace';
  bCol.ctx.fillStyle = '#fde68a';
  bCol.ctx.fillText('BSW PLATFORM 01  ·  OPEN 24×7', bw / 2, 102);

  bEm.ctx.fillStyle = '#2d0a0a';
  bEm.ctx.fillRect(0, 0, bw, bh);
  bEm.ctx.textAlign = 'center';
  bEm.ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
  bEm.ctx.fillStyle = '#facc15';
  bEm.ctx.fillText('CHAI & PY BOOKS', bw / 2, 68);
  bEm.ctx.font = '700 22px monospace';
  bEm.ctx.fillStyle = '#f59e0b';
  bEm.ctx.fillText('BSW PLATFORM 01  ·  OPEN 24×7', bw / 2, 102);

  return {
    frontMap: finalizeTex(sCol.c),
    frontEmissive: finalizeTex(sEm.c),
    signMap: finalizeTex(bCol.c),
    signEmissive: finalizeTex(bEm.c)
  };
}

/** Authentic Indian Railways UTS / PRS Ticket Counter storefront + signboard */
export function buildTicketCounterTextures() {
  const sw = 512, sh = 256;
  const col = makeCanvas(sw, sh);
  const em = makeCanvas(sw, sh);

  // Classic IR blue-teal tiled booking booth wall
  col.ctx.fillStyle = '#0f2942';
  col.ctx.fillRect(0, 0, sw, sh);
  em.ctx.fillStyle = '#000000';
  em.ctx.fillRect(0, 0, sw, sh);

  // Twin glowing ticket windows with glass talking grilles
  [96, 304].forEach((wx) => {
    col.ctx.fillStyle = '#071121';
    col.ctx.fillRect(wx - 8, 42, 128, 124);
    const wg = col.ctx.createLinearGradient(wx, 50, wx, 158);
    wg.addColorStop(0, '#bae6fd');
    wg.addColorStop(0.65, '#38bdf8');
    wg.addColorStop(1, '#0c4a6e');
    col.ctx.fillStyle = wg;
    col.ctx.fillRect(wx, 50, 112, 108);
    em.ctx.fillStyle = '#0ea5e9';
    em.ctx.fillRect(wx + 2, 52, 108, 104);

    // Circular speaker grille holes + pass-through tray slot
    col.ctx.fillStyle = 'rgba(7,17,33,0.72)';
    col.ctx.beginPath(); col.ctx.arc(wx + 56, 104, 18, 0, Math.PI * 2); col.ctx.fill();
    col.ctx.fillRect(wx + 32, 140, 48, 14);
    col.ctx.fillStyle = '#e2e8f0';
    for (let g = 0; g < 6; g++) {
      col.ctx.fillRect(wx + 44 + g * 4, 96, 2, 16);
    }
  });

  // Lower counter shelf band
  col.ctx.fillStyle = '#1e3a5f';
  col.ctx.fillRect(0, 178, sw, 78);
  col.ctx.fillStyle = '#facc15';
  col.ctx.fillRect(0, 174, sw, 8);

  // Signboard: "TICKETS · UTS / PRS"
  const bw = 512, bh = 128;
  const bCol = makeCanvas(bw, bh);
  const bEm = makeCanvas(bw, bh);
  bCol.ctx.fillStyle = '#0c4a6e';
  bCol.ctx.fillRect(0, 0, bw, bh);
  bCol.ctx.strokeStyle = '#facc15';
  bCol.ctx.lineWidth = 10;
  bCol.ctx.strokeRect(8, 8, bw - 16, bh - 16);
  bCol.ctx.textAlign = 'center';
  bCol.ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
  bCol.ctx.fillStyle = '#facc15';
  bCol.ctx.fillText('TICKET COUNTER', bw / 2, 68);
  bCol.ctx.font = '700 22px monospace';
  bCol.ctx.fillStyle = '#bae6fd';
  bCol.ctx.fillText('UTS / PRS  ·  BSW PLATFORM 01', bw / 2, 102);

  bEm.ctx.fillStyle = '#062033';
  bEm.ctx.fillRect(0, 0, bw, bh);
  bEm.ctx.textAlign = 'center';
  bEm.ctx.font = '800 44px "Space Grotesk", Arial, sans-serif';
  bEm.ctx.fillStyle = '#facc15';
  bEm.ctx.fillText('TICKET COUNTER', bw / 2, 68);
  bEm.ctx.font = '700 22px monospace';
  bEm.ctx.fillStyle = '#38bdf8';
  bEm.ctx.fillText('UTS / PRS  ·  BSW PLATFORM 01', bw / 2, 102);

  return {
    frontMap: finalizeTex(col.c),
    frontEmissive: finalizeTex(em.c),
    signMap: finalizeTex(bCol.c),
    signEmissive: finalizeTex(bEm.c)
  };
}

/** Soft layered radial puff texture for volumetric steam & ground fog */
export function buildSteamPuffTexture() {
  const s = 256;
  const { c, ctx } = makeCanvas(s, s);
  ctx.clearRect(0, 0, s, s);
  for (let i = 0; i < 6; i++) {
    const ox = (hash(i * 7.1) - 0.5) * 44;
    const oy = (hash(i * 13.7) - 0.5) * 44;
    const r = 68 + hash(i * 3.9) * 44;
    const g = ctx.createRadialGradient(s / 2 + ox, s / 2 + oy, 6, s / 2 + ox, s / 2 + oy, r);
    g.addColorStop(0, 'rgba(220, 232, 248, 0.34)');
    g.addColorStop(0.55, 'rgba(170, 198, 226, 0.14)');
    g.addColorStop(1, 'rgba(120, 150, 190, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s / 2 + ox, s / 2 + oy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c);
}
/** Deep-fissured Himalayan pine bark PBR texture set (map + bumpMap + roughnessMap) */
export function buildBarkTextures() {
  const w = 256, h = 512;
  const col = makeCanvas(w, h);
  const bump = makeCanvas(w, h);
  const rough = makeCanvas(w, h);

  col.ctx.fillStyle = '#3b2416';
  col.ctx.fillRect(0, 0, w, h);
  bump.ctx.fillStyle = '#707070';
  bump.ctx.fillRect(0, 0, w, h);
  rough.ctx.fillStyle = '#e0e0e0';
  rough.ctx.fillRect(0, 0, w, h);

  // Vertical flaky bark ridges + dark resin fissures
  for (let i = 0; i < 160; i++) {
    const x = hash(i * 4.3) * w;
    const y = hash(i * 9.1) * h;
    const bw = 6 + hash(i * 2.7) * 18;
    const bh = 28 + hash(i * 6.9) * 84;
    const dark = hash(i * 11.3) > 0.42;
    const shade = dark ? Math.floor(28 + hash(i) * 26) : Math.floor(68 + hash(i) * 34);
    col.ctx.fillStyle = `rgb(${shade + 18}, ${shade + 4}, ${Math.max(10, shade - 10)})`;
    col.ctx.fillRect(x, y, bw, bh);
    bump.ctx.fillStyle = dark ? '#2a2a2a' : '#c8c8c8';
    bump.ctx.fillRect(x, y, bw, bh);
    rough.ctx.fillStyle = dark ? '#f4f4f4' : '#c2c2c2';
    rough.ctx.fillRect(x, y, bw, bh);
  }
  // Subtle damp mossy specks near lower trunk
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 19.7) * w;
    const y = h * 0.55 + hash(i * 5.3) * h * 0.45;
    col.ctx.fillStyle = `rgba(38, 72, 42, ${0.18 + hash(i) * 0.25})`;
    col.ctx.beginPath();
    col.ctx.arc(x, y, 4 + hash(i * 3.1) * 10, 0, Math.PI * 2);
    col.ctx.fill();
  }

  return {
    map: finalizeTex(col.c, { repeatX: 2, repeatY: 2 }),
    bumpMap: finalizeTex(bump.c, { repeatX: 2, repeatY: 2, color: false }),
    roughnessMap: finalizeTex(rough.c, { repeatX: 2, repeatY: 2, color: false }),
  };
}

/** Alpha-cutout pine bough card with real radiating needle tufts, twigs & frost tips */
export function buildPineBoughTexture({ snowy = false } = {}) {
  const s = 256;
  const { c, ctx } = makeCanvas(s, s);
  ctx.clearRect(0, 0, s, s);

  const cx = s * 0.5;
  const baseY = s * 0.94;
  // Woody central twig stem radiating upward
  ctx.strokeStyle = '#3a2214';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 3, s * 0.48, cx - 2, s * 0.08);
  ctx.stroke();

  // Branchlets fanning outward left & right packed with sharp individual pine needles
  const branches = 11;
  for (let b = 0; b < branches; b++) {
    const t = b / (branches - 1);
    const py = baseY - t * (s * 0.78);
    const span = (1.0 - t * 0.72) * (s * 0.43);
    [-1, 1].forEach((side) => {
      const ang = -Math.PI * 0.5 + side * (0.48 + (1 - t) * 0.58);
      const ex = cx + Math.cos(ang) * span;
      const ey = py + Math.sin(ang) * span * 0.55;
      ctx.strokeStyle = '#2f1b10';
      ctx.lineWidth = Math.max(1.8, (1 - t) * 4.5);
      ctx.beginPath();
      ctx.moveTo(cx, py);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Individual sharp evergreen needle strokes
      const needles = Math.floor(26 - t * 10);
      for (let n = 0; n < needles; n++) {
        const nt = n / Math.max(1, needles - 1);
        const nx = cx + (ex - cx) * nt;
        const ny = py + (ey - py) * nt;
        const nAng = ang + (n % 2 === 0 ? 1 : -1) * (0.45 + hash(b * 31 + n) * 0.55);
        const nLen = (16 + hash(b * 17 + n * 3) * 18) * (1 - t * 0.35);
        const shade = Math.floor(22 + nt * 34 + t * 24 + (snowy ? 45 : 0));
        const r = snowy && nt > 0.62 ? 198 : Math.min(255, shade - 4);
        const g = snowy && nt > 0.62 ? 216 : Math.min(255, shade + 34);
        const bl = snowy && nt > 0.62 ? 236 : Math.min(255, shade + 14);
        ctx.strokeStyle = `rgb(${r},${g},${bl})`;
        ctx.lineWidth = snowy && nt > 0.65 ? 3.2 : 2.6;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(nAng) * nLen, ny + Math.sin(nAng) * nLen);
        ctx.stroke();
      }
    });
  }
  return finalizeTex(c, { anisotropy: 4 });
}

/** Realistic human face canvas texture mapped onto sculpted head spheres (front at u=0.25 or centered) */
export function buildFaceTexture(skinHex = '#d4a373', { hasBeard = false, hasMustache = false, lipHex = '#9a5a52' } = {}) {
  const w = 256, h = 128;
  const { c, ctx } = makeCanvas(w, h);
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm vertical subsurface shading (forehead lit, jaw slightly shaded)
  const sg = ctx.createLinearGradient(0, 0, 0, h);
  sg.addColorStop(0, 'rgba(255,240,220,0.14)');
  sg.addColorStop(0.55, 'rgba(0,0,0,0)');
  sg.addColorStop(1, 'rgba(55,28,16,0.22)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, w, h);

  // Three.js SphereGeometry UV center (u=0.25 faces +Z after rotateY(-PI/2) we center face at u=0.5!)
  const fx = w * 0.5;
  const fy = h * 0.48;

  // Soft rosy cheek blush
  [-18, 18].forEach((ox) => {
    const cg = ctx.createRadialGradient(fx + ox, fy + 10, 1, fx + ox, fy + 10, 12);
    cg.addColorStop(0, 'rgba(185, 86, 78, 0.24)');
    cg.addColorStop(1, 'rgba(185, 86, 78, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(fx + ox, fy + 10, 12, 0, Math.PI * 2); ctx.fill();
  });

  // Eyebrows
  ctx.strokeStyle = '#1f1612';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  [-12, 12].forEach((ox, i) => {
    ctx.beginPath();
    ctx.moveTo(fx + ox - 7, fy - 7);
    ctx.quadraticCurveTo(fx + ox, fy - 11, fx + ox + 7, fy - 7 + (i === 0 ? 1 : -1));
    ctx.stroke();
  });

  // Expressive eyes (sclera, dark iris, bright catchlight glint)
  [-12, 12].forEach((ox) => {
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.ellipse(fx + ox, fy - 1, 6.2, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c120d';
    ctx.beginPath(); ctx.arc(fx + ox, fy - 1, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(fx + ox + 1.0, fy - 2.1, 0.95, 0, Math.PI * 2); ctx.fill();
    // Upper lash line
    ctx.strokeStyle = '#140d0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(fx + ox, fy - 1, 6.2, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  });

  // Subtle nose bridge & nostril shadow
  ctx.strokeStyle = 'rgba(65, 34, 20, 0.25)';
  ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.moveTo(fx - 1, fy + 1); ctx.lineTo(fx - 1, fy + 10); ctx.stroke();
  ctx.fillStyle = 'rgba(52, 24, 14, 0.35)';
  ctx.beginPath(); ctx.arc(fx - 3.2, fy + 11.5, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(fx + 3.2, fy + 11.5, 1.4, 0, Math.PI * 2); ctx.fill();

  // Optional neat mustache / stubble beard
  if (hasBeard) {
    ctx.fillStyle = 'rgba(28, 22, 19, 0.56)';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 26, 22, 14, 0, 0, Math.PI);
    ctx.fill();
  }
  if (hasMustache || hasBeard) {
    ctx.strokeStyle = '#1e1612';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(fx - 9, fy + 17);
    ctx.quadraticCurveTo(fx, fy + 14.5, fx + 9, fy + 17);
    ctx.stroke();
  }

  // Natural gentle smile lips
  ctx.strokeStyle = lipHex;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(fx - 7.5, fy + 20.5);
  ctx.quadraticCurveTo(fx, fy + 24.5, fx + 7.5, fy + 20.5);
  ctx.stroke();

  return finalizeTex(c);
}

/** Shared woven wool/twill fabric micro-bump & roughness map for realistic clothing */
export function buildFabricTextures() {
  const s = 128;
  const bump = makeCanvas(s, s);
  const rough = makeCanvas(s, s);
  bump.ctx.fillStyle = '#808080';
  bump.ctx.fillRect(0, 0, s, s);
  rough.ctx.fillStyle = '#d4d4d4';
  rough.ctx.fillRect(0, 0, s, s);

  for (let y = 0; y < s; y += 2) {
    for (let x = 0; x < s; x += 2) {
      const twill = ((x + y) % 4 === 0);
      const n = Math.floor(110 + hash(x * 7 + y * 13) * 35);
      bump.ctx.fillStyle = twill ? `rgb(${n + 30},${n + 30},${n + 30})` : `rgb(${n - 20},${n - 20},${n - 20})`;
      bump.ctx.fillRect(x, y, 2, 2);
      rough.ctx.fillStyle = twill ? '#c4c4c4' : '#ebebeb';
      rough.ctx.fillRect(x, y, 2, 2);
    }
  }
  return {
    bumpMap: finalizeTex(bump.c, { repeatX: 3, repeatY: 3, color: false }),
    roughnessMap: finalizeTex(rough.c, { repeatX: 3, repeatY: 3, color: false }),
  };
}

