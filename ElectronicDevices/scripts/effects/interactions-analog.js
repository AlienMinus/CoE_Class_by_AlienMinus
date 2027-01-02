import { ACTS } from '../data/ed.data.js';
import { mountEdStage } from '../three/ed-stage.js';
import { buildHeroBench } from '../three/models/hero-bench.js';
import { buildSemiDevice } from '../three/models/semiconductor-3d.js';
import { buildOpAmp3d, buildWaferStack } from '../three/models/ic-wafer-3d.js';
import { prepCanvas, drawTrace, drawZeroLine, drawLegend, drawLabel, startAnim } from './lab-engine.js';

const setText = (el, t) => { if (el) el.textContent = t; };
const setHtml = (el, h) => { if (el) el.innerHTML = h; };

export function initAnalogSlide(slide, root, router, { onToast, addCleanup }) {
  /* ---- 01: Hero 3D Workbench + 8-Act Cards ---- */
  if (slide.id === '01-hero') {
    const actsEl = root.querySelector('#hero-acts');
    if (actsEl) {
      actsEl.innerHTML = ACTS.map((a) => `
        <button type="button" class="mission-card" data-goto="${a.slide}">
          <small style="color:${a.color}">${a.act}</small>
          <strong>${a.title}</strong>
          <span>${a.desc}</span>
        </button>
      `).join('');
      actsEl.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10))));
    }
    const host = root.querySelector('#ed-hero-3d');
    if (host) {
      const stage = mountEdStage(host, { camPos: [0, 1.5, 6.2] });
      addCleanup(() => stage.dispose());
      if (stage.scene) stage.setTick(buildHeroBench(stage.scene).tick);
    }
    return true;
  }

  /* ---- 02: Semiconductors, Doping & Energy Bands ---- */
  if (slide.id === '02-semiconductors') {
    const cvs = root.querySelector('#band-canvas');
    const dopeEl = root.querySelector('#band-dope');
    const tempEl = root.querySelector('#band-temp');
    let mat = 'si';
    const info = {
      cond: { name: 'CONDUCTOR', eg: 0, txt: 'Overlapping Conduction & Valence bands — free sea of electrons flows effortlessly even at 0 K!' },
      si: { name: 'SILICON', eg: 1.12, txt: 'Pure crystalline silicon locks electrons at 0 K. At 300 K a fraction leap <strong>1.12 eV</strong> to conduct!' },
      ge: { name: 'GERMANIUM', eg: 0.67, txt: 'Smaller bandgap (<strong>0.67 eV</strong>) makes Ge easier to turn on (0.3 V diode) but more temperature-sensitive!' },
      ins: { name: 'INSULATOR', eg: 5.5, txt: 'Massive bandgap (<strong>&gt; 5 eV</strong>) blocks electrons — only extreme breakdown voltage pushes current through.' },
    };
    const render = () => {
      const d = parseInt(dopeEl?.value || '0', 10);
      const T = parseInt(tempEl?.value || '300', 10);
      const m = info[mat];
      setText(root.querySelector('#semi-chip'), m.name);
      setText(root.querySelector('#semi-eg'), m.eg ? `Eg = ${m.eg.toFixed(2)} eV` : 'OVERLAP (0 eV)');
      setText(root.querySelector('#band-dope-v'), d === 0 ? '0' : (d > 0 ? `N +${d}` : `P ${d}`));
      setText(root.querySelector('#band-temp-v'), `${T} K`);
      setHtml(root.querySelector('#band-story'), m.txt);
      const isSemi = mat === 'si' || mat === 'ge';
      setText(root.querySelector('#band-type'), !isSemi ? m.name : (d > 10 ? 'N-Type (Extrinsic)' : (d < -10 ? 'P-Type (Extrinsic)' : 'Intrinsic')));
      setText(root.querySelector('#band-maj'), !isSemi ? (mat === 'cond' ? 'Free e⁻' : 'None') : (d > 10 ? 'Electrons (n ≫ p)' : (d < -10 ? 'Holes (p ≫ n)' : 'n = p')));
      setText(root.querySelector('#band-ef'), !isSemi ? (mat === 'cond' ? 'In Band' : 'Mid-gap') : (d > 10 ? 'Near Ec' : (d < -10 ? 'Near Ev' : 'Mid-gap')));

      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const gapPx = mat === 'cond' ? 0 : Math.min(h * 0.44, (m.eg / 5.5) * h * 0.56 + 34);
      const midY = h * 0.5;
      const ecBot = midY - gapPx / 2;
      const evTop = midY + gapPx / 2;
      // Conduction band
      ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.fillRect(36, 22, w - 72, Math.max(24, ecBot - 22));
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.strokeRect(36, 22, w - 72, Math.max(24, ecBot - 22));
      // Valence band
      ctx.fillStyle = 'rgba(249,115,22,0.28)'; ctx.fillRect(36, evTop, w - 72, Math.max(24, h - 22 - evTop));
      ctx.strokeStyle = '#f97316'; ctx.strokeRect(36, evTop, w - 72, Math.max(24, h - 22 - evTop));
      drawLabel(ctx, 'CONDUCTION BAND (Ec)', w / 2, 42, '#7dd3fc', 'center', 11);
      drawLabel(ctx, 'VALENCE BAND (Ev)', w / 2, h - 30, '#fdba74', 'center', 11);
      if (gapPx > 10) drawLabel(ctx, `Bandgap Eg = ${m.eg} eV`, w / 2, midY - 6, '#e2e8f0', 'center', 10);
      // Fermi level line
      const shift = isSemi ? -(d / 100) * (gapPx * 0.36) : 0;
      const efY = midY + shift;
      drawTrace(ctx, [[36, efY], [w - 36, efY]], '#fde047', 2.2, true);
      drawLabel(ctx, 'Fermi Level Ef', w - 44, efY - 6, '#fde047', 'right', 10);
      // Carrier dots (thermal + doping)
      const nDots = mat === 'cond' ? 18 : (mat === 'ins' ? 0 : Math.min(18, Math.round((T - 120) / 35) + Math.max(0, Math.round(d / 10))));
      const pDots = isSemi ? Math.min(18, Math.round((T - 120) / 35) + Math.max(0, Math.round(-d / 10))) : 0;
      for (let i = 0; i < nDots; i++) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(58 + ((i * 53) % (w - 116)), 52 + (i % 3) * 10, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < pDots; i++) {
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(58 + ((i * 47 + 20) % (w - 116)), evTop + 14 + (i % 3) * 10, 4.5, 0, Math.PI * 2); ctx.stroke();
      }
    };
    root.querySelectorAll('[data-mat]').forEach((b) => b.addEventListener('click', () => {
      mat = b.dataset.mat;
      root.querySelectorAll('[data-mat]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    dopeEl?.addEventListener('input', render);
    tempEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 03: Drift vs Diffusion Carrier Tunnel ---- */
  if (slide.id === '03-carrier-flow') {
    const cvs = root.querySelector('#flow-canvas');
    const drvEl = root.querySelector('#flow-drv');
    let mode = 'drift';
    root.querySelectorAll('[data-flow]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.flow;
      root.querySelectorAll('[data-flow]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(root.querySelector('#flow-chip'), mode.toUpperCase());
    }));
    startAnim((t) => {
      const f = parseInt(drvEl?.value || '65', 10) / 100;
      setText(root.querySelector('#flow-drv-v'), `${Math.round(f * 100)}%`);
      const jd = (mode === 'drift' || mode === 'both') ? (f * 42.5).toFixed(1) : '0.0';
      const jf = (mode === 'diff' || mode === 'both') ? (f * 18.2).toFixed(1) : '0.0';
      setText(root.querySelector('#flow-jd'), `${jd} A/cm²`);
      setText(root.querySelector('#flow-jf'), `${jf} A/cm²`);
      setText(root.querySelector('#flow-sig'), `${(0.22 + f * 4.1).toFixed(2)}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      ctx.strokeStyle = 'rgba(249,115,22,0.5)'; ctx.lineWidth = 2; ctx.strokeRect(20, 26, w - 40, h - 52);
      if (mode === 'drift' || mode === 'both') {
        drawLabel(ctx, 'E-Field →  (h⁺ moves → , e⁻ moves ←)', w / 2, 18, '#fde047', 'center', 10);
      } else {
        const grad = ctx.createLinearGradient(20, 0, w - 20, 0);
        grad.addColorStop(0, 'rgba(56,189,248,0.28)'); grad.addColorStop(1, 'rgba(56,189,248,0.02)');
        ctx.fillStyle = grad; ctx.fillRect(20, 26, w - 40, h - 52);
        drawLabel(ctx, 'HIGH conc. ─── Diffusion Gradient ───► LOW conc.', w / 2, 18, '#7dd3fc', 'center', 10);
      }
      const speed = 0.25 + f * 1.4;
      for (let i = 0; i < 14; i++) {
        const rowY = 44 + (i % 5) * ((h - 88) / 4);
        let ex, hx;
        if (mode === 'diff') {
          const u = ((i / 14) + t * speed * 0.22) % 1;
          ex = 28 + u * (w - 56);
          hx = 28 + ((u + 0.35) % 1) * (w - 56);
        } else {
          ex = w - 28 - ((((i / 14) + t * speed * 0.36) % 1) * (w - 56));
          hx = 28 + ((((i / 14) + t * speed * 0.14) % 1) * (w - 56));
        }
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ex, rowY, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, rowY + 10, 5, 0, Math.PI * 2); ctx.stroke();
      }
      drawLegend(ctx, [['Electrons e⁻ (µn≈1350)', '#38bdf8'], ['Holes h⁺ (µp≈480)', '#fb7185']], 24, h - 10);
    }, addCleanup);
    return true;
  }

  /* ---- 04: P-N Junction Diode + 3D Cutaway ---- */
  if (slide.id === '04-pn-diode') {
    const vEl = root.querySelector('#pn-v');
    const cvs = root.querySelector('#pn-canvas');
    let mat = 'si';
    let dev3d = null;
    const host = root.querySelector('#pn-3d');
    if (host) {
      const stage = mountEdStage(host, { camPos: [0, 0.8, 4.9] });
      addCleanup(() => stage.dispose());
      if (stage.scene) {
        dev3d = buildSemiDevice('diode');
        stage.scene.add(dev3d.group);
        stage.setTick(dev3d.tick);
      }
    }
    const render = () => {
      const vk = mat === 'si' ? 0.7 : 0.3;
      const vRaw = parseInt(vEl?.value || '0', 10); // -100..100 => -10V .. +1.0V
      const V = vRaw < 0 ? vRaw * 0.1 : vRaw * 0.01;
      setText(root.querySelector('#pn-vv'), `${V.toFixed(2)} V`);
      const fwd = Math.max(0, Math.min(1, (V + 10) / 11));
      dev3d?.setParam(fwd);
      let reg = 'Zero Bias', id = 0, wFac = 1.0, desc = `Equilibrium: built-in potential <strong>${vk} V</strong> stops diffusion.`;
      if (V >= vk) { reg = 'Forward ON'; id = Math.min(80, Math.exp((V - vk) * 14) * 12); wFac = 0.25; desc = `Forward bias &gt; ${vk} V collapses the depletion barrier — current surges!`; }
      else if (V > 0) { reg = 'Sub-Knee'; id = 0.2; wFac = 0.65; desc = `Barrier shrinking as V approaches ${vk} V knee.`; }
      else if (V <= -7.5) { reg = 'BREAKDOWN!'; id = -Math.min(75, Math.abs(V + 7.5) * 28); wFac = 2.4; desc = `<strong>Zener/Avalanche Breakdown!</strong> Reverse current skyrockets past −7.5 V.`; }
      else if (V < 0) { reg = 'Reverse OFF'; id = -0.05; wFac = 1 + Math.abs(V) * 0.18; desc = `Reverse bias widens the depletion zone — blocking current like an open check valve!`; }
      setText(root.querySelector('#pn-reg'), reg);
      setText(root.querySelector('#pn-zone'), reg.toUpperCase());
      setText(root.querySelector('#pn-id'), `${id.toFixed(2)} mA`);
      setText(root.querySelector('#pn-w'), `${wFac.toFixed(2)}×`);
      setHtml(root.querySelector('#pn-desc'), desc);

      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const ox = w * 0.56, oy = h * 0.62;
      drawZeroLine(ctx, w, oy);
      ctx.strokeStyle = 'rgba(226,232,240,0.4)'; ctx.beginPath(); ctx.moveTo(ox, 12); ctx.lineTo(ox, h - 12); ctx.stroke();
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const vx = -10 + (i / 160) * 11.1;
        const x = ox + (vx < 0 ? vx * (ox - 20) / 10 : vx * (w - ox - 24) / 1.1);
        let cur = 0;
        if (vx >= vk) cur = Math.min(1, Math.exp((vx - vk) * 7.2) * 0.16);
        else if (vx <= -7.5) cur = -Math.min(0.85, (Math.abs(vx + 7.5) / 2.5) * 0.85);
        pts.push([x, oy - cur * (h * 0.5)]);
      }
      drawTrace(ctx, pts, mat === 'si' ? '#38bdf8' : '#f59e0b', 2.6);
      const px = ox + (V < 0 ? V * (ox - 20) / 10 : V * (w - ox - 24) / 1.1);
      const py = oy - Math.max(-0.85, Math.min(1, id / 60)) * (h * 0.5);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
      drawLabel(ctx, `Knee ${vk} V`, ox + 30, 22, '#7dd3fc', 'left', 9);
      drawLabel(ctx, 'Breakdown −7.5 V', 26, h - 14, '#fb7185', 'left', 9);
    };
    root.querySelectorAll('[data-pnmat]').forEach((b) => b.addEventListener('click', () => {
      mat = b.dataset.pnmat;
      root.querySelectorAll('[data-pnmat]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    vEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 05: Rectifiers ---- */
  if (slide.id === '05-rectifiers') {
    const cvs = root.querySelector('#rect-canvas');
    const vmEl = root.querySelector('#rect-vm');
    let topo = 'br', cap = false;
    const render = () => {
      const vm = parseInt(vmEl?.value || '12', 10);
      setText(root.querySelector('#rect-vmv'), `${vm} V`);
      setText(root.querySelector('#rect-chip'), `${topo === 'hw' ? 'HALF-WAVE' : (topo === 'ct' ? 'FULL-WAVE CT' : 'BRIDGE')}${cap ? ' + C FILTER' : ''}`);
      const vdc = (topo === 'hw' ? vm / Math.PI : (2 * vm) / Math.PI) * (cap ? 1.38 : 1);
      const gam = cap ? 0.08 : (topo === 'hw' ? 1.21 : 0.482);
      const eta = topo === 'hw' ? 40.6 : 81.2;
      const piv = topo === 'ct' ? vm * 2 : vm;
      setText(root.querySelector('#rect-vdc'), `${Math.min(vm, vdc).toFixed(2)} V`);
      setText(root.querySelector('#rect-gam'), gam.toFixed(3));
      setText(root.querySelector('#rect-eta'), `${eta}%`);
      setText(root.querySelector('#rect-piv'), `${piv} V`);

      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.56, amp = h * 0.36;
      drawZeroLine(ctx, w, mid);
      const vinPts = [], voutPts = [];
      let vc = 0;
      for (let i = 0; i <= 240; i++) {
        const ang = (i / 240) * Math.PI * 4;
        const x = 14 + (i / 240) * (w - 28);
        const s = Math.sin(ang);
        vinPts.push([x, mid - s * amp]);
        let r = topo === 'hw' ? Math.max(0, s) : Math.abs(s);
        if (cap) { vc = Math.max(r, vc - 0.0085); r = vc; }
        voutPts.push([x, mid - r * amp]);
      }
      drawTrace(ctx, vinPts, 'rgba(148,163,184,0.6)', 1.8, true);
      drawTrace(ctx, voutPts, '#f97316', 2.8);
      drawLegend(ctx, [['Vin (AC)', '#94a3b8'], ['Vout (Rectified)', '#f97316']], 14, 18);
    };
    root.querySelectorAll('[data-rect]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.rect;
      root.querySelectorAll('[data-rect]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    root.querySelector('#rect-cap-btn')?.addEventListener('click', (e) => {
      cap = !cap; e.currentTarget.classList.toggle('is-active', cap);
      e.currentTarget.textContent = `Filter Cap: ${cap ? 'ON' : 'OFF'}`;
      render();
    });
    vmEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 06: BJT 3D Structure ---- */
  if (slide.id === '06-bjt-3d') {
    const host = root.querySelector('#bjt-3d');
    const stage = mountEdStage(host, { camPos: [0, 0.9, 5.1] });
    addCleanup(() => stage.dispose());
    let kind = 'npn', mode = 'act', dev = null;
    const stories = {
      cut: '<strong>Cut-off Mode:</strong> Both junctions Reverse-Biased → <code>IC ≈ 0</code>. Acts like an <strong>open switch</strong>!',
      act: '<strong>Active Region:</strong> EB Forward, CB Reverse → linear amplifier (<code>IC = β·IB</code>)!',
      sat: '<strong>Saturation Mode:</strong> Both junctions Forward-Biased → maximum <code>IC</code>, <code>VCE ≈ 0.2 V</code>. Acts like a <strong>closed switch</strong>!',
    };
    const update = () => {
      if (stage.scene) {
        if (dev) stage.scene.remove(dev.group);
        dev = buildSemiDevice(kind);
        dev.setParam(mode === 'cut' ? 0 : (mode === 'act' ? 0.55 : 1));
        stage.scene.add(dev.group);
        stage.setTick(dev.tick);
      }
      setText(root.querySelector('#bjt3-chip'), `${kind.toUpperCase()} · ${mode.toUpperCase()}`);
      setHtml(root.querySelector('#bjt-story'), stories[mode]);
    };
    root.querySelectorAll('[data-bjt]').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.bjt; root.querySelectorAll('[data-bjt]').forEach((x) => x.classList.toggle('is-active', x === b)); update();
    }));
    root.querySelectorAll('[data-bmode]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.bmode; root.querySelectorAll('[data-bmode]').forEach((x) => x.classList.toggle('is-active', x === b)); update();
    }));
    update();
    return true;
  }

  /* ---- 07: BJT Characteristics & α, β, γ ---- */
  if (slide.id === '07-bjt-chars') {
    const cvs = root.querySelector('#bjt-char-canvas');
    const aEl = root.querySelector('#bc-alpha');
    let cfg = 'ce';
    const render = () => {
      const a = parseInt(aEl?.value || '990', 10) / 1000;
      const b = a / (1 - a), g = b + 1;
      setText(root.querySelector('#bc-av'), a.toFixed(3));
      setText(root.querySelector('#bc-a'), a.toFixed(3));
      setText(root.querySelector('#bc-b'), b.toFixed(1));
      setText(root.querySelector('#bc-g'), g.toFixed(1));
      setText(root.querySelector('#bc-chip'), `${cfg.toUpperCase()} OUTPUT CURVES`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const ox = 44, oy = h - 28;
      drawZeroLine(ctx, w, oy);
      ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.beginPath(); ctx.moveTo(ox, 16); ctx.lineTo(ox, h - 10); ctx.stroke();
      const cols = ['#38bdf8', '#4ade80', '#fde047', '#f97316'];
      cols.forEach((c, idx) => {
        const lvl = (idx + 1) / 4;
        const pts = [];
        for (let i = 0; i <= 100; i++) {
          const u = i / 100;
          const x = ox + u * (w - ox - 20);
          const slope = cfg === 'cb' ? 0.01 : (cfg === 'ce' ? 0.14 : 0.06);
          const y = oy - (1 - Math.exp(-u * 11)) * (h - 56) * lvl * (1 + u * slope);
          pts.push([x, y]);
        }
        drawTrace(ctx, pts, c, 2.4);
      });
      drawLabel(ctx, cfg === 'cb' ? 'VCB (V) →' : 'VCE (V) →', w - 20, h - 8, '#cbd5e1', 'right', 9);
      drawLabel(ctx, cfg === 'cc' ? 'IE ↑' : 'IC ↑', ox + 6, 20, '#cbd5e1', 'left', 9);
    };
    root.querySelectorAll('[data-cfg]').forEach((b) => b.addEventListener('click', () => {
      cfg = b.dataset.cfg; root.querySelectorAll('[data-cfg]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    aEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 08: BJT as Electronic Switch ---- */
  if (slide.id === '08-bjt-switch') {
    const cvs = root.querySelector('#sw-canvas');
    const ibEl = root.querySelector('#sw-ib');
    let on = false;
    const render = () => {
      const ib = parseInt(ibEl?.value || '15', 10) / 10;
      setText(root.querySelector('#sw-ibv'), `${ib.toFixed(1)} mA`);
      const sat = on && ib >= 0.8;
      setText(root.querySelector('#sw-chip'), sat ? 'SATURATED (ON)' : (on ? 'ACTIVE (PARTIAL!)' : 'CUT-OFF (OFF)'));
      setText(root.querySelector('#sw-state'), sat ? 'CLOSED' : (on ? 'WARM!' : 'OPEN'));
      setText(root.querySelector('#sw-vce'), sat ? '0.2 V' : (on ? `${(12 - ib * 9).toFixed(1)} V` : '12.0 V'));
      setText(root.querySelector('#sw-ts'), sat ? `${Math.round(ib * 22)} ns` : '0 ns');
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const vinPts = [], icPts = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, x = 16 + u * (w - 32);
        const hi = u > 0.2 && u < 0.6;
        vinPts.push([x, h * 0.40 - (hi ? 44 : 0)]);
        const delay = 0.03 + Math.min(0.1, ib * 0.015);
        let cur = 0;
        if (u > 0.23 && u < 0.6 + delay) cur = Math.min(1, (u - 0.23) / 0.06);
        else if (u >= 0.6 + delay) cur = Math.max(0, 1 - (u - 0.6 - delay) / 0.08);
        icPts.push([x, h * 0.84 - cur * (on ? 54 : 18)]);
      }
      drawTrace(ctx, vinPts, '#fde047', 2.2);
      drawTrace(ctx, icPts, '#38bdf8', 2.6);
      drawLegend(ctx, [['Base Pulse Vin', '#fde047'], ['Collector Current IC (shows td, tr, ts, tf)', '#38bdf8']], 16, 18);
    };
    root.querySelector('#sw-toggle')?.addEventListener('click', () => { on = !on; render(); });
    ibEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 09: BJT DC Biasing & Load Line ---- */
  if (slide.id === '09-bjt-bias') {
    const cvs = root.querySelector('#bias-canvas');
    const tEl = root.querySelector('#bias-temp');
    let bias = 'vdiv';
    const S_MAP = { fixed: 101, emitter: 14, vdiv: 1.8, cfb: 18 };
    const DESC = {
      fixed: '<strong>Fixed Bias:</strong> Terrible stability (<code>S = β+1</code>)! Heating pushes the Q-point straight into saturation clipping.',
      emitter: '<strong>Emitter Bias:</strong> Adding <code>RE</code> introduces negative feedback — cuts drift significantly!',
      vdiv: '<strong>Voltage-Divider Bias:</strong> Lowest <code>S</code>! Keeps the Q-point rock-steady right at center of the DC load line.',
      cfb: '<strong>Collector-Feedback:</strong> Connects <code>RB</code> to Collector for automatic self-correction.',
    };
    const render = () => {
      const T = parseInt(tEl?.value || '25', 10);
      setText(root.querySelector('#bias-tv'), `${T}°C`);
      setText(root.querySelector('#bias-chip'), bias.toUpperCase());
      setHtml(root.querySelector('#bias-desc'), DESC[bias]);
      const S = S_MAP[bias];
      const drift = ((T - 25) / 100) * (S / 101) * 4.4;
      const ic = Math.min(9.8, 5.0 + drift);
      const vce = Math.max(0.2, 12 - ic * 1.2);
      setText(root.querySelector('#bias-s'), String(S));
      setText(root.querySelector('#bias-ic'), ic.toFixed(2));
      setText(root.querySelector('#bias-vce'), `${vce.toFixed(2)} V`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const ox = 42, oy = h - 28, xMax = w - 30, yTop = 26;
      drawZeroLine(ctx, w, oy);
      drawTrace(ctx, [[ox, yTop], [xMax, oy]], '#38bdf8', 2.4);
      const u = ic / 10;
      const qx = ox + (1 - u) * (xMax - ox), qy = oy - u * (oy - yTop);
      ctx.fillStyle = ic > 8.6 ? '#fb7185' : '#4ade80';
      ctx.beginPath(); ctx.arc(qx, qy, 8, 0, Math.PI * 2); ctx.fill();
      drawLabel(ctx, ic > 8.6 ? 'Q (CLIPPING!)' : 'Q-Point', qx + 12, qy - 6, '#fde047', 'left', 10);
      drawLabel(ctx, 'IC (10 mA)', ox + 6, yTop + 4, '#cbd5e1', 'left', 9);
      drawLabel(ctx, 'VCE (12 V)', xMax, oy + 14, '#cbd5e1', 'right', 9);
    };
    root.querySelectorAll('[data-bias]').forEach((b) => b.addEventListener('click', () => {
      bias = b.dataset.bias; root.querySelectorAll('[data-bias]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    tEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 10: Small-Signal re & Hybrid Models ---- */
  if (slide.id === '10-bjt-smallsig') {
    const cvs = root.querySelector('#ss-canvas');
    const ieEl = root.querySelector('#ss-ie'), bEl = root.querySelector('#ss-b');
    let model = 're';
    const render = () => {
      const ie = parseInt(ieEl?.value || '2', 10);
      const b = parseInt(bEl?.value || '100', 10);
      const re = 26 / ie, hie = b * re, gm = 1000 / re;
      setText(root.querySelector('#ss-iev'), `${ie}.0 mA`);
      setText(root.querySelector('#ss-bv'), String(b));
      setText(root.querySelector('#ss-re'), `${re.toFixed(1)} Ω`);
      setText(root.querySelector('#ss-hie'), `${(hie / 1000).toFixed(2)} kΩ`);
      setText(root.querySelector('#ss-gm'), `${gm.toFixed(1)} mS`);
      setText(root.querySelector('#ss-chip'), model === 're' ? 're MODEL' : 'HYBRID (h-PARAM)');
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
      ctx.strokeRect(50, 48, 120, h - 96);
      ctx.strokeRect(w - 190, 48, 140, h - 96);
      drawLabel(ctx, model === 're' ? `β·re = ${hie.toFixed(0)} Ω` : `hie = ${hie.toFixed(0)} Ω`, 110, h / 2, '#fde047', 'center', 10);
      drawLabel(ctx, model === 're' ? `β·ib` : `hfe·ib (${b})`, w - 120, h / 2, '#4ade80', 'center', 10);
      drawLabel(ctx, 'INPUT PORT (B–E)', 110, 38, '#cbd5e1', 'center', 9);
      drawLabel(ctx, 'OUTPUT PORT (C–E)', w - 120, 38, '#cbd5e1', 'center', 9);
    };
    root.querySelectorAll('[data-ss]').forEach((b) => b.addEventListener('click', () => {
      model = b.dataset.ss; root.querySelectorAll('[data-ss]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    ieEl?.addEventListener('input', render); bEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 11: BJT Amps & Bode ---- */
  if (slide.id === '11-bjt-amps') {
    const cvs = root.querySelector('#bjt-amp-canvas');
    const DATA = {
      ce: { chip: 'CE AMPLIFIER', av: '-120×', ai: '100×', ph: '180°', bw: '820 kHz', gain: 42, fh: 0.72, desc: '<strong>Common Emitter:</strong> High voltage & current gain with <code>180°</code> phase inversion!' },
      cc: { chip: 'CC EMITTER FOLLOWER', av: '+0.98×', ai: '101×', ph: '0°', bw: '4.5 MHz', gain: 0, fh: 0.9, desc: '<strong>Emitter Follower:</strong> High <code>Zi</code>, low <code>Zo</code> impedance buffer — drives heavy speakers cleanly!' },
      cb: { chip: 'CB AMPLIFIER', av: '+110×', ai: '0.99×', ph: '0°', bw: '6.2 MHz', gain: 40, fh: 0.92, desc: '<strong>Common Base:</strong> No Miller effect → super wide RF bandwidth!' },
      darl: { chip: 'DARLINGTON PAIR', av: '+0.96×', ai: '10,000×', ph: '0°', bw: '280 kHz', gain: 12, fh: 0.56, desc: '<strong>Darlington:</strong> Twin BJTs yield giant current gain <code>β ≈ β1·β2</code> (trades slight bandwidth & 1.4 V VBE).' },
      mirror: { chip: 'CURRENT MIRROR', av: 'Iout = Iref', ai: '1.0×', ph: '—', bw: 'DC Bias', gain: 26, fh: 0.82, desc: '<strong>Current Mirror:</strong> Matched IC BJTs replicate reference current <code>IREF</code> cleanly across op-amp stages.' },
    };
    const render = (k) => {
      const d = DATA[k];
      setText(root.querySelector('#ba-chip'), d.chip); setText(root.querySelector('#ba-av'), d.av);
      setText(root.querySelector('#ba-ai'), d.ai); setText(root.querySelector('#ba-ph'), d.ph);
      setText(root.querySelector('#ba-bw'), d.bw); setHtml(root.querySelector('#ba-story'), d.desc);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const u = i / 160, x = 20 + u * (w - 40);
        const lowDrop = u < 0.18 ? (0.18 - u) * 280 : 0;
        const hiDrop = u > d.fh ? (u - d.fh) * 320 : 0;
        const y = 36 + (45 - d.gain) * 1.1 + lowDrop + hiDrop;
        pts.push([x, Math.min(h - 14, y)]);
      }
      drawTrace(ctx, pts, '#f97316', 2.8);
      drawLabel(ctx, 'Log Frequency (fL ─── Midband ─── fH) →', w / 2, h - 8, '#cbd5e1', 'center', 9);
    };
    root.querySelectorAll('[data-bamp]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-bamp]').forEach((x) => x.classList.toggle('is-active', x === b)); render(b.dataset.bamp);
    }));
    render('ce');
    return true;
  }

  /* ---- 12: JFET 3D Cutaway & Pinch-Off ---- */
  if (slide.id === '12-jfet-3d') {
    const vEl = root.querySelector('#jf-vgs');
    const cvs = root.querySelector('#jfet-canvas');
    let dev = null;
    const host = root.querySelector('#jfet-3d');
    if (host) {
      const stage = mountEdStage(host, { camPos: [0, 0.8, 4.9] });
      addCleanup(() => stage.dispose());
      if (stage.scene) { dev = buildSemiDevice('jfet'); stage.scene.add(dev.group); stage.setTick(dev.tick); }
    }
    const render = () => {
      const vgs = parseInt(vEl?.value || '-10', 10) / 10;
      const vp = -4.0, idss = 10;
      const id = idss * Math.pow(Math.max(0, 1 - vgs / vp), 2);
      const gm = (2 * idss / Math.abs(vp)) * Math.max(0, 1 - vgs / vp);
      setText(root.querySelector('#jf-vgsv'), `${vgs.toFixed(1)} V`);
      setText(root.querySelector('#jf-id'), `${id.toFixed(2)} mA`);
      setText(root.querySelector('#jf-gm'), `${gm.toFixed(2)} mS`);
      setText(root.querySelector('#jf-zone'), id < 0.1 ? 'PINCHED OFF!' : 'CHANNEL OPEN');
      dev?.setParam(Math.abs(vgs) / 4);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const u = i / 100, v = -4 + u * 4, yv = idss * Math.pow(1 - v / vp, 2);
        pts.push([36 + u * (w - 60), h - 24 - (yv / idss) * (h - 48)]);
      }
      drawTrace(ctx, pts, '#38bdf8', 2.6);
      const px = 36 + ((vgs + 4) / 4) * (w - 60), py = h - 24 - (id / idss) * (h - 48);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      drawLabel(ctx, 'Vp = -4 V', 36, h - 8, '#94a3b8', 'left', 9);
      drawLabel(ctx, 'VGS = 0 V (IDSS)', w - 24, h - 8, '#94a3b8', 'right', 9);
    };
    vEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 13: D-MOSFET & E-MOSFET 3D ---- */
  if (slide.id === '13-mosfet-3d') {
    const host = root.querySelector('#mosfet-3d');
    const stage = mountEdStage(host, { camPos: [0, 0.9, 5.0] });
    addCleanup(() => stage.dispose());
    const vEl = root.querySelector('#mos-vgs');
    const cvs = root.querySelector('#mosfet-canvas');
    let kind = 'emos', dev = null;
    const mountDev = () => {
      if (!stage.scene) return;
      if (dev) stage.scene.remove(dev.group);
      dev = buildSemiDevice(kind); stage.scene.add(dev.group); stage.setTick(dev.tick);
    };
    const render = () => {
      const vgs = parseInt(vEl?.value || '40', 10) / 10;
      setText(root.querySelector('#mos-vgsv'), `${vgs.toFixed(1)} V`);
      setText(root.querySelector('#mos-chip'), `${kind === 'emos' ? 'E-MOSFET' : 'D-MOSFET'} (N-CH)`);
      const id = kind === 'emos' ? (vgs > 2 ? 0.5 * Math.pow(vgs - 2, 2) : 0) : (vgs > -3 ? 6 * Math.pow(1 + vgs / 3, 2) : 0);
      setText(root.querySelector('#mos-id'), `${id.toFixed(2)} mA`);
      setText(root.querySelector('#mos-ch'), id > 0.05 ? 'Conducting ON' : 'OFF (No Channel)');
      setText(root.querySelector('#mos-reg'), id > 0.05 ? (vgs > 4 ? 'Enhancement' : 'Active') : 'Cut-off');
      dev?.setParam(Math.max(0, Math.min(1, (vgs + 3) / 11)));
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const pts = [];
      for (let i = 0; i <= 110; i++) {
        const v = -3 + (i / 110) * 11;
        const yv = kind === 'emos' ? (v > 2 ? 0.5 * Math.pow(v - 2, 2) : 0) : (v > -3 ? 6 * Math.pow(1 + v / 3, 2) : 0);
        pts.push([28 + (i / 110) * (w - 50), h - 22 - Math.min(1, yv / 22) * (h - 46)]);
      }
      drawTrace(ctx, pts, '#f97316', 2.6);
      drawLabel(ctx, kind === 'emos' ? 'Threshold Vth = 2 V' : 'Normally ON at VGS = 0 V', w / 2, 18, '#fde047', 'center', 9);
    };
    root.querySelectorAll('[data-mos]').forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.mos; root.querySelectorAll('[data-mos]').forEach((x) => x.classList.toggle('is-active', x === b)); mountDev(); render();
    }));
    vEl?.addEventListener('input', render);
    mountDev(); render();
    return true;
  }

  /* ---- 14: FET & MOSFET Biasing ---- */
  if (slide.id === '14-fet-bias') {
    const cvs = root.querySelector('#fbias-canvas');
    const rEl = root.querySelector('#fb-r');
    let fb = 'jf-self';
    const render = () => {
      const r = parseInt(rEl?.value || '60', 10) * 10;
      setText(root.querySelector('#fb-rv'), `${r} Ω`);
      setText(root.querySelector('#fb-chip'), fb.toUpperCase());
      const idq = Math.max(0.8, Math.min(9.2, 8.5 - r / 230));
      const vgsq = fb.startsWith('jf') ? -idq * r / 1000 : 2.1 + (1500 - r) / 900;
      const vdsq = Math.max(1.2, 16 - idq * 1.15);
      setText(root.querySelector('#fb-vgs'), `${vgsq.toFixed(2)} V`);
      setText(root.querySelector('#fb-id'), `${idq.toFixed(2)} mA`);
      setText(root.querySelector('#fb-vds'), `${vdsq.toFixed(2)} V`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const curve = [];
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        curve.push([28 + u * (w - 56), h - 22 - u * u * (h - 46)]);
      }
      drawTrace(ctx, curve, '#38bdf8', 2.4);
      drawTrace(ctx, [[28, h - 22], [w - 40, Math.max(24, h - 22 - (r / 1500) * (h - 46))]], '#fde047', 2.2, true);
      const qi = Math.max(0.15, Math.min(0.88, idq / 10));
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(28 + qi * (w - 56), h - 22 - qi * qi * (h - 46), 7, 0, Math.PI * 2); ctx.fill();
      drawLegend(ctx, [['Transfer Curve', '#38bdf8'], ['Bias Line', '#fde047']], 16, 18);
    };
    root.querySelectorAll('[data-fb]').forEach((b) => b.addEventListener('click', () => {
      fb = b.dataset.fb; root.querySelectorAll('[data-fb]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    rEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 15: FET Amps & Cascades ---- */
  if (slide.id === '15-fet-amps') {
    const cvs = root.querySelector('#famp-canvas');
    const gmEl = root.querySelector('#fa-gm');
    let fa = 'cs';
    const render = () => {
      const gm = parseInt(gmEl?.value || '35', 10) / 10;
      setText(root.querySelector('#fa-gmv'), `${gm.toFixed(1)} mS`);
      const map = {
        cs: { chip: 'COMMON SOURCE', av: `-${(gm * 3.3).toFixed(1)}×`, zi: '1 MΩ', zo: '3.3 kΩ', fh: '1.1 MHz', lvl: 0.72 },
        csrs: { chip: 'CS + UNBYPASSED RS', av: `-${(gm * 3.3 / (1 + gm * 0.5)).toFixed(1)}×`, zi: '1 MΩ', zo: '3.3 kΩ', fh: '2.4 MHz', lvl: 0.52 },
        cg: { chip: 'COMMON GATE', av: `+${(gm * 3.3).toFixed(1)}×`, zi: `${(1000 / gm).toFixed(0)} Ω`, zo: '3.3 kΩ', fh: '8.2 MHz', lvl: 0.7 },
        cd: { chip: 'CD / SOURCE FOLLOWER', av: `+${(gm * 2 / (1 + gm * 2)).toFixed(2)}×`, zi: '1 MΩ', zo: `${(1000 / gm).toFixed(0)} Ω`, fh: '9.5 MHz', lvl: 0.25 },
        casc: { chip: '2-STAGE CASCADE', av: `+${(Math.pow(gm * 3.3, 2)).toFixed(0)}×`, zi: '1 MΩ', zo: '3.3 kΩ', fh: '710 kHz', lvl: 0.92 },
      }[fa];
      setText(root.querySelector('#fa-chip'), map.chip); setText(root.querySelector('#fa-av'), map.av);
      setText(root.querySelector('#fa-zi'), map.zi); setText(root.querySelector('#fa-zo'), map.zo); setText(root.querySelector('#fa-fh'), map.fh);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const u = i / 140, drop = u > 0.72 ? (u - 0.72) * 180 : (u < 0.14 ? (0.14 - u) * 200 : 0);
        pts.push([18 + u * (w - 36), Math.min(h - 12, h - 22 - map.lvl * (h - 56) + drop)]);
      }
      drawTrace(ctx, pts, '#a855f7', 2.8);
      drawLabel(ctx, 'Gain (dB) vs Log Frequency', w / 2, 18, '#e2e8f0', 'center', 10);
    };
    root.querySelectorAll('[data-famp]').forEach((b) => b.addEventListener('click', () => {
      fa = b.dataset.famp; root.querySelectorAll('[data-famp]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    gmEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 16: Feedback Amplifiers ---- */
  if (slide.id === '16-feedback') {
    const cvs = root.querySelector('#fbk-canvas');
    const bEl = root.querySelector('#fbk-b');
    let top = 'vs';
    const DESC = {
      vs: '<strong>Voltage-Series:</strong> Samples V, mixes series → <code>Zi ↑</code>, <code>Zo ↓</code> (Voltage Amplifier).',
      vsh: '<strong>Voltage-Shunt:</strong> Samples V, mixes shunt → <code>Zi ↓</code>, <code>Zo ↓</code> (Transresistance / Op-Amp).',
      cs: '<strong>Current-Series:</strong> Samples I, mixes series → <code>Zi ↑</code>, <code>Zo ↑</code> (Transconductance).',
      csh: '<strong>Current-Shunt:</strong> Samples I, mixes shunt → <code>Zi ↓</code>, <code>Zo ↑</code> (Current Amplifier).',
    };
    const render = () => {
      const beta = parseInt(bEl?.value || '5', 10) / 100;
      const A = 100, D = 1 + A * beta, af = A / D;
      setText(root.querySelector('#fbk-bv'), beta.toFixed(2));
      setText(root.querySelector('#fbk-ab'), (A * beta).toFixed(1));
      setText(root.querySelector('#fbk-af'), `${af.toFixed(1)}×`);
      setText(root.querySelector('#fbk-thd'), `÷${D.toFixed(1)}`);
      setText(root.querySelector('#fbk-bw'), `×${D.toFixed(1)}`);
      setHtml(root.querySelector('#fbk-desc'), DESC[top]);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const ol = [], cl = [];
      for (let i = 0; i <= 140; i++) {
        const u = i / 140, x = 16 + u * (w - 32);
        ol.push([x, 30 + (u > 0.3 ? (u - 0.3) * 170 : 0)]);
        const clDrop = u > Math.min(0.88, 0.3 + D * 0.05) ? (u - Math.min(0.88, 0.3 + D * 0.05)) * 220 : 0;
        cl.push([x, Math.min(h - 12, 30 + (1 - 1 / Math.max(1, D * 0.35)) * 75 + clDrop)]);
      }
      drawTrace(ctx, ol, '#94a3b8', 2.0, true);
      drawTrace(ctx, cl, '#4ade80', 2.8);
      drawLegend(ctx, [['Open-Loop A (narrow BW)', '#94a3b8'], ['Closed-Loop Af (flatter + wider BW!)', '#4ade80']], 14, 18);
    };
    root.querySelectorAll('[data-ftop]').forEach((b) => b.addEventListener('click', () => {
      top = b.dataset.ftop; root.querySelectorAll('[data-ftop]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    bEl?.addEventListener('input', render);
    render();
    return true;
  }

  /* ---- 17: Oscillators & Barkhausen Game ---- */
  if (slide.id === '17-oscillators') {
    const cvs = root.querySelector('#osc-canvas');
    const abEl = root.querySelector('#osc-ab');
    startAnim((t) => {
      const ab = parseInt(abEl?.value || '75', 10) / 100;
      setText(root.querySelector('#osc-abv'), ab.toFixed(2));
      const chip = root.querySelector('#osc-chip');
      if (Math.abs(ab - 1.0) <= 0.05) {
        setText(chip, 'SUSTAINED SINE! ★'); chip?.classList.add('is-live'); chip?.classList.remove('is-alert');
        setHtml(root.querySelector('#osc-status'), '<strong>BARKHAUSEN HIT (|Aβ| ≈ 1.00)!</strong> Clean sustained oscillation ignited! ★');
      } else if (ab < 0.95) {
        setText(chip, 'DAMPED DECAY'); chip?.classList.remove('is-live', 'is-alert');
        setHtml(root.querySelector('#osc-status'), '<strong>Under-damped!</strong> Raise <code>|Aβ|</code> toward <strong>1.00</strong> to stop the wave from fading out.');
      } else {
        setText(chip, 'GROWING → CLIPPED'); chip?.classList.add('is-alert'); chip?.classList.remove('is-live');
        setHtml(root.querySelector('#osc-status'), '<strong>Over-driven (|Aβ| &gt; 1)!</strong> Amplitude grows until supply rails clip it into a square wave.');
      }
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h / 2, pts = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, x = 14 + u * (w - 28);
        const env = Math.exp((ab - 1) * u * 3.8);
        const val = Math.max(-1, Math.min(1, 0.62 * env * Math.sin(u * 26 - t * 3.2)));
        pts.push([x, mid - val * (h * 0.38)]);
      }
      drawZeroLine(ctx, w, mid);
      drawTrace(ctx, pts, Math.abs(ab - 1) <= 0.05 ? '#4ade80' : (ab < 1 ? '#38bdf8' : '#fb7185'), 2.6);
    }, addCleanup);
    root.querySelectorAll('[data-osc]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-osc]').forEach((x) => x.classList.toggle('is-active', x === b));
      onToast?.(`Switched to ${b.textContent}`);
    }));
    return true;
  }

  /* ---- 18: Power Amplifiers ---- */
  if (slide.id === '18-power-amps') {
    const cvs = root.querySelector('#pa-canvas');
    let pa = 'a';
    const M = {
      a: { chip: 'CLASS A (360°)', ang: '360°', eta: '25%', heat: 'HIGH', desc: '<strong>Class A:</strong> Always conducts — clean audio, burns DC heat even when silent.' },
      b: { chip: 'CLASS B (180°)', ang: '180°', eta: '78.5%', heat: 'LOW', desc: '<strong>Class B:</strong> Half-cycle conduction only — huge efficiency jump!' },
      pp: { chip: 'PUSH-PULL (DEAD-ZONE)', ang: '≈165°', eta: '78.5%', heat: 'LOW', desc: '<strong>Push-Pull:</strong> Notice the flat <strong>crossover dead-zone</strong> where neither NPN nor PNP conducts near 0 V!' },
      ab: { chip: 'CLASS AB (FIXED)', ang: '190–210°', eta: '~65%', heat: 'MOD', desc: '<strong>Class AB:</strong> Small bias diodes remove the crossover glitch while keeping high efficiency!' },
    };
    const render = () => {
      const d = M[pa];
      setText(root.querySelector('#pa-chip'), d.chip); setText(root.querySelector('#pa-ang'), d.ang);
      setText(root.querySelector('#pa-eta'), d.eta); setText(root.querySelector('#pa-heat'), d.heat);
      setHtml(root.querySelector('#pa-desc'), d.desc);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h / 2, pts = [];
      for (let i = 0; i <= 200; i++) {
        const u = i / 200, x = 16 + u * (w - 32);
        let yv = Math.sin(u * Math.PI * 4);
        if (pa === 'b') yv = Math.max(0, yv);
        else if (pa === 'pp') yv = Math.abs(yv) < 0.2 ? 0 : yv;
        pts.push([x, mid - yv * (h * 0.36)]);
      }
      drawZeroLine(ctx, w, mid);
      drawTrace(ctx, pts, pa === 'pp' ? '#fb7185' : '#4ade80', 2.6);
    };
    root.querySelectorAll('[data-pa]').forEach((b) => b.addEventListener('click', () => {
      pa = b.dataset.pa; root.querySelectorAll('[data-pa]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    render();
    return true;
  }

  /* ---- 19: Op-Amp 3D DIP-8 ---- */
  if (slide.id === '19-opamp-intro') {
    const host = root.querySelector('#opamp-3d');
    const stage = mountEdStage(host, { camPos: [0, 1.3, 4.9] });
    addCleanup(() => stage.dispose());
    let op = null, cut = false;
    if (stage.scene) { op = buildOpAmp3d(); stage.scene.add(op.group); stage.setTick(op.tick); }
    root.querySelector('#op-cut-btn')?.addEventListener('click', (e) => {
      cut = !cut; op?.setCutaway(cut); e.currentTarget.classList.toggle('is-active', cut);
    });
    root.querySelectorAll('[data-opmode]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-opmode]').forEach((x) => x.classList.toggle('is-active', x === b));
      onToast?.(b.dataset.opmode === 'ideal' ? 'Viewing Ideal infinite-gain rules' : 'Viewing LM741 practical limits');
    }));
    return true;
  }

  /* ---- 20: Op-Amp Closed-Loop Workbench ---- */
  if (slide.id === '20-opamp-apps') {
    const cvs = root.querySelector('#opamp-canvas');
    const rfEl = root.querySelector('#oa-rf'), v1El = root.querySelector('#oa-v1'), v2El = root.querySelector('#oa-v2');
    let oa = 'inv';
    const render = () => {
      const rf = parseInt(rfEl?.value || '5', 10), r1 = 2;
      const v1 = parseInt(v1El?.value || '20', 10) / 10, v2 = parseInt(v2El?.value || '10', 10) / 10;
      setText(root.querySelector('#oa-rfv'), `${rf} kΩ`);
      setText(root.querySelector('#oa-v1v'), `${v1.toFixed(1)} V`);
      setText(root.querySelector('#oa-v2v'), `${v2.toFixed(1)} V`);
      let vo = 0, eq = '';
      if (oa === 'inv') { vo = -(rf / r1) * v1; eq = '−(Rf/R1)·V1'; }
      else if (oa === 'noninv') { vo = (1 + rf / r1) * v1; eq = '(1+Rf/R1)·V1'; }
      else if (oa === 'add') { vo = -(rf / r1) * (v1 + v2); eq = '−(Rf/R1)·(V1+V2)'; }
      else { vo = (rf / r1) * (v2 - v1); eq = '(Rf/R1)·(V2−V1)'; }
      const clipped = Math.abs(vo) > 12;
      const voC = Math.max(-12, Math.min(12, vo));
      setText(root.querySelector('#oa-eq'), eq);
      setText(root.querySelector('#oa-vo'), `${voC.toFixed(2)} V${clipped ? ' (CLIP)' : ''}`);
      setText(root.querySelector('#oa-chip'), oa.toUpperCase());
      const cc = root.querySelector('#oa-clip');
      setText(cc, clipped ? 'RAIL CLIPPED ±12V!' : 'LINEAR'); cc?.classList.toggle('is-alert', clipped); cc?.classList.toggle('is-live', !clipped);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h / 2, pts = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, s = Math.sin(u * Math.PI * 4);
        const yv = Math.max(-12, Math.min(12, vo * s));
        pts.push([16 + u * (w - 32), mid - (yv / 13) * (h * 0.4)]);
      }
      drawZeroLine(ctx, w, mid);
      drawTrace(ctx, pts, clipped ? '#fb7185' : '#38bdf8', 2.6);
    };
    root.querySelectorAll('[data-oa]').forEach((b) => b.addEventListener('click', () => {
      oa = b.dataset.oa; root.querySelectorAll('[data-oa]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    [rfEl, v1El, v2El].forEach((el) => el?.addEventListener('input', render));
    render();
    return true;
  }

  /* ---- 21: IC Fabrication, CMOS & VLSI ---- */
  if (slide.id === '21-ic-cmos') {
    const host = root.querySelector('#wafer-3d');
    const stage = mountEdStage(host, { camPos: [0, 1.4, 5.2] });
    addCleanup(() => stage.dispose());
    let wf = null, cmosIn = 0;
    if (stage.scene) { wf = buildWaferStack(); stage.scene.add(wf.group); stage.setTick(wf.tick); }
    const STEPS = [
      '<strong>1. P-Type Silicon Substrate:</strong> Pure ingot sliced into mirror-smooth 300 mm wafers.',
      '<strong>2. Thermal Oxidation (SiO₂):</strong> Furnace grows ultra-thin insulating glass layer.',
      '<strong>3. Photolithography:</strong> UV shines through a mask to pattern photoresist.',
      '<strong>4. Etching:</strong> Chemical/plasma etch opens windows down to silicon.',
      '<strong>5. Ion Implantation / Diffusion:</strong> Fires Boron/Phosphorus dopants to sculpt N/P regions.',
      '<strong>6. Metallization & Passivation:</strong> Sputtered Cu/Al wires link billions of CMOS transistors!',
    ];
    const stepEl = root.querySelector('#wf-step');
    const render = () => {
      const i = parseInt(stepEl?.value || '5', 10);
      wf?.setStep(i);
      setText(root.querySelector('#wf-sv'), `${i + 1} / 6`);
      setText(root.querySelector('#wf-chip'), `STEP ${i + 1} / 6`);
      setHtml(root.querySelector('#wf-desc'), STEPS[i]);
    };
    stepEl?.addEventListener('input', render);
    root.querySelector('#cmos-tog')?.addEventListener('click', (e) => {
      cmosIn = cmosIn ? 0 : 1;
      e.currentTarget.textContent = `CMOS Input: ${cmosIn} → OUT: ${cmosIn ? 0 : 1}`;
      setHtml(root.querySelector('#cmos-state'), cmosIn
        ? '<code>IN = 1</code> → PMOS OFF, <strong>NMOS ON</strong> → <code>OUT = GND (0)</code>. Static current ≈ 0!'
        : '<code>IN = 0</code> → <strong>PMOS ON</strong>, NMOS OFF → <code>OUT = VDD (1)</code>. Static current ≈ 0!');
    });
    render();
    return true;
  }

  return false;
}
