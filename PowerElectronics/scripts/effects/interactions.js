import { DEVICE_SPECS } from '../data/pe.data.js';
import { mountPeStage } from '../three/pe-stage.js';
import { buildPowerDevice } from '../three/models/devices-3d.js';
import { buildHeroCluster, buildDcDcBench } from '../three/models/converters-3d.js';
import { prepCanvas, drawTrace, drawZeroLine, drawLegend, computeFft, drawFftBars, startAnim } from './scope-engine.js';

const setText = (el, txt) => { if (el) el.textContent = txt; };
const setHtml = (el, html) => { if (el) el.innerHTML = html; };

function wireQuiz(root, { promptEl, optsEl, nextBtn, scoreEl, items, onDone }) {
  let idx = 0, score = 0, answered = false;
  const render = () => {
    answered = false;
    const q = items[idx];
    if (promptEl) promptEl.innerHTML = `<strong>Scenario ${idx + 1}:</strong> ${q.p}`;
    if (scoreEl) scoreEl.textContent = `${score} / ${items.length}`;
    if (!optsEl) return;
    optsEl.innerHTML = q.opts.map((o, i) => `<button type="button" class="quiz-btn" data-qi="${i}">${o}</button>`).join('');
    optsEl.querySelectorAll('.quiz-btn').forEach((btn) => btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      const pick = parseInt(btn.dataset.qi, 10);
      if (pick === q.ans) { btn.classList.add('is-right'); score += 1; onDone?.('Correct! ⚡'); }
      else { btn.classList.add('is-wrong'); optsEl.querySelector(`[data-qi="${q.ans}"]`)?.classList.add('is-right'); onDone?.('Check the highlighted answer!'); }
      if (scoreEl) scoreEl.textContent = `${score} / ${items.length}`;
    }));
  };
  nextBtn?.addEventListener('click', () => { idx = (idx + 1) % items.length; if (idx === 0) score = 0; render(); });
  render();
}

export function initSlideInteractions(slide, root, router, { onToast, addCleanup }) {
  root.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10))));

  /* ---- 01: Hero 3D Forge ---- */
  if (slide.id === '01-hero') {
    const host = root.querySelector('#pe-hero-3d');
    if (!host) return;
    const stage = mountPeStage(host, { camPos: [0, 1.4, 6.4] });
    addCleanup(() => stage.dispose());
    if (!stage.scene) return;
    stage.setTick(buildHeroCluster(stage.scene).tick);
    return;
  }

  /* ---- 02: 3D Power Semiconductor Arena ---- */
  if (slide.id === '02-devices-3d') {
    const host = root.querySelector('#pe-dev-3d');
    if (!host) return;
    const stage = mountPeStage(host, { camPos: [0, 1.1, 5.4] });
    addCleanup(() => stage.dispose());
    if (!stage.scene) return;

    let curDev = null, cut = false;
    const show = (kind) => {
      if (curDev) stage.scene.remove(curDev.group);
      curDev = buildPowerDevice(kind);
      curDev.setCutaway(cut);
      stage.scene.add(curDev.group);
      stage.setTick(curDev.tick);
      const sp = DEVICE_SPECS[kind];
      setText(root.querySelector('#dev-chip'), sp.name.toUpperCase());
      setHtml(root.querySelector('#dev-story'), sp.story);
      setText(root.querySelector('#dev-ctrl'), sp.ctrl);
      setText(root.querySelector('#dev-speed'), sp.speed);
      setText(root.querySelector('#dev-v'), sp.v);
      setText(root.querySelector('#dev-i'), sp.i);
      setText(root.querySelector('#dev-use'), sp.use);
      root.querySelectorAll('[data-dev]').forEach((b) => b.classList.toggle('is-active', b.dataset.dev === kind));
    };
    root.querySelectorAll('[data-dev]').forEach((b) => b.addEventListener('click', () => show(b.dataset.dev)));
    root.querySelector('#cut-dev-btn')?.addEventListener('click', (e) => {
      cut = !cut; curDev?.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Layers: Cutaway' : 'Cutaway Layers';
    });
    root.querySelector('#rst-dev-btn')?.addEventListener('click', () => stage.resetCam());
    show('mosfet');
    return;
  }

  /* ---- 03: Device I-V Lab + Quiz ---- */
  if (slide.id === '03-device-iv') {
    const cvs = root.querySelector('#iv-canvas');
    const drv = root.querySelector('#iv-drive');
    let dev = 'diode';
    const descMap = {
      diode:  '<strong>Power Diode:</strong> Near-zero current until forward knee <code>≈ 0.7 V</code>, then shoots straight up! Blocks high reverse voltage until breakdown.',
      bjt:    '<strong>Power BJT:</strong> Current-controlled by base current <code>I<sub>B</sub></code>. Shows classic saturation knee + flat active region!',
      mosfet: '<strong>Power MOSFET:</strong> Voltage-controlled ohmic region (<code>R<sub>DS(on)</sub></code> slope) + flat saturation — blazing fast!',
      igbt:   '<strong>IGBT:</strong> Combines a MOSFET gate with a BJT collector knee (<code>≈ 1.5–2 V</code>) for low high-current conduction loss!',
    };
    const render = () => {
      const f = parseInt(drv.value, 10) / 100;
      setText(root.querySelector('#iv-drive-v'), `${Math.round(f * 100)}%`);
      setText(root.querySelector('#iv-chip'), `${dev.toUpperCase()} I–V`);
      setHtml(root.querySelector('#iv-desc'), descMap[dev]);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const ox = dev === 'diode' ? w * 0.42 : 46, oy = h - 32;
      drawZeroLine(ctx, w, oy);
      ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.beginPath(); ctx.moveTo(ox, 18); ctx.lineTo(ox, h - 10); ctx.stroke();
      const curves = dev === 'diode' ? [1] : [0.35, 0.65, 1.0];
      curves.forEach((lvl, ci) => {
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const u = i / 120;
          let x = ox + u * (w - ox - 20), y = oy;
          if (dev === 'diode') {
            x = 24 + u * (w - 48);
            const v = (x - ox) / (w * 0.42);
            const cur = v < 0 ? -0.02 : (v < 0.14 ? 0.02 * v : Math.min(1, Math.exp((v - 0.14) * 5.2) * 0.06 * f));
            y = oy - cur * (h - 62);
          } else if (dev === 'bjt') {
            y = oy - (1 - Math.exp(-u * 10)) * (h - 64) * lvl * f;
          } else if (dev === 'mosfet') {
            const vds = u * 1.4, vov = lvl * f;
            const id = vds < vov ? 2 * vov * vds - vds * vds : vov * vov;
            y = oy - Math.min(1, id * 1.1) * (h - 64);
          } else {
            const v = u * 1.5;
            y = oy - (v < 0.16 ? 0 : (1 - Math.exp(-(v - 0.16) * 6.5)) * (h - 64) * lvl * f);
          }
          pts.push([x, y]);
        }
        drawTrace(ctx, pts, ci === curves.length - 1 ? '#4ade80' : (ci === 1 ? '#fbbf24' : '#38bdf8'), ci === curves.length - 1 ? 2.8 : 1.8);
      });
      drawLegend(ctx, [['Current I', '#4ade80'], ['Lower Bias', '#38bdf8']]);
    };
    root.querySelectorAll('[data-iv]').forEach((b) => b.addEventListener('click', () => {
      dev = b.dataset.iv;
      root.querySelectorAll('[data-iv]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    drv?.addEventListener('input', render);
    wireQuiz(root, {
      promptEl: root.querySelector('#q-prompt'), optsEl: root.querySelector('#q-opts'),
      nextBtn: root.querySelector('#q-next'), scoreEl: root.querySelector('#quiz-score'), onDone: onToast,
      items: [
        { p: 'A 100 kHz laptop USB-C charger needs ultra-fast switching at 400 V.', opts: ['Stud SCR Thyristor', 'Power MOSFET', 'Line Power Diode'], ans: 1 },
        { p: 'An EV traction inverter switches 800 V / 400 A at 15 kHz.', opts: ['IGBT Module', 'Small BJT', '1N5408 Diode'], ans: 0 },
        { p: 'A giant 50 Hz HVDC station handles 4,000 A with latching control.', opts: ['Power MOSFET', 'Power BJT', 'Thyristor (SCR)'], ans: 2 },
      ],
    });
    render();
    return;
  }

  /* ---- 04: 1φ Uncontrolled Rectifiers ---- */
  if (slide.id === '04-rect-1ph') {
    const cvs = root.querySelector('#r1-canvas');
    const vmIn = root.querySelector('#r1-vm');
    let topo = 'half', rl = false;
    const render = () => {
      const vm = parseFloat(vmIn.value);
      setText(root.querySelector('#r1-vm-v'), `${vm} V`);
      const isHW = topo === 'half';
      const vdc = isHW ? vm / Math.PI : (2 * vm) / Math.PI;
      const vrms = isHW ? vm / 2 : vm / Math.SQRT2;
      const rf = rl ? (isHW ? 0.65 : 0.14) : (isHW ? 1.21 : 0.482);
      const eff = isHW ? 40.6 : 81.2;
      const piv = topo === 'ct' ? 2 * vm : vm;
      const tuf = topo === 'half' ? 0.287 : (topo === 'ct' ? 0.693 : 0.812);
      setText(root.querySelector('#r1-vdc'), `${vdc.toFixed(1)} V`);
      setText(root.querySelector('#r1-vrms'), `${vrms.toFixed(1)} V`);
      setText(root.querySelector('#r1-rf'), rf.toFixed(2));
      setText(root.querySelector('#r1-eff'), `${eff.toFixed(1)}%`);
      setText(root.querySelector('#r1-piv'), `${piv.toFixed(0)} V`);
      setText(root.querySelector('#r1-tuf'), tuf.toFixed(3));
      setText(root.querySelector('#r1-chip'), `${topo.toUpperCase()} · ${rl ? 'RL LOAD' : 'R LOAD'}`);
      setHtml(root.querySelector('#r1-note'), rl
        ? '<strong>Inductive (RL) Load:</strong> Stored energy keeps current flowing smoothly — notice the emerald <code>I<sub>o</sub></code> curve never hits zero in full-wave mode!'
        : `<strong>${isHW ? 'Half-Wave' : (topo === 'ct' ? 'Center-Tap' : 'Bridge')} (R):</strong> ${isHW ? 'Negative half blocked (40.6% η).' : 'Both halves rectified (81.2% η, ripple drops to 48.2%!).'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.56, amp = h * 0.34;
      drawZeroLine(ctx, w, mid);
      const vs = [], vo = [], io = [];
      for (let i = 0; i <= 200; i++) {
        const u = i / 200, ang = u * Math.PI * 4, x = u * w;
        const s = Math.sin(ang);
        const o = isHW ? Math.max(0, s) : Math.abs(s);
        vs.push([x, mid - s * amp]);
        vo.push([x, mid - o * amp]);
        io.push([x, mid - (rl ? (isHW ? 0.25 + 0.35 * o : 0.62 + 0.08 * o) : o * 0.85) * amp]);
      }
      drawTrace(ctx, vs, 'rgba(148,163,184,0.45)', 1.5, true);
      drawTrace(ctx, vo, '#fbbf24', 2.6);
      drawTrace(ctx, io, '#4ade80', 2.2);
      drawLegend(ctx, [['Vs (AC)', '#94a3b8'], ['Vo (Load)', '#fbbf24'], ['Io (Current)', '#4ade80']]);
    };
    root.querySelectorAll('[data-r1]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.r1;
      root.querySelectorAll('[data-r1]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    root.querySelector('#r1-load')?.addEventListener('click', (e) => {
      rl = !rl; e.currentTarget.textContent = `Load: ${rl ? 'RL' : 'R'}`;
      e.currentTarget.classList.toggle('is-active', rl); render();
    });
    vmIn?.addEventListener('input', render);
    render();
    return;
  }

  /* ---- 05: 3φ Uncontrolled Rectifiers ---- */
  if (slide.id === '05-rect-3ph') {
    const cvs = root.querySelector('#r3-canvas');
    let topo = 'half', rl = false;
    const render = () => {
      const br = topo === 'bridge';
      setText(root.querySelector('#r3-p'), br ? '6' : '3');
      setText(root.querySelector('#r3-vdc'), br ? '165.4 V' : '82.7 V');
      setText(root.querySelector('#r3-rf'), rl ? (br ? '0.02' : '0.08') : (br ? '0.042' : '0.183'));
      setText(root.querySelector('#r3-eff'), br ? '99.8%' : '96.8%');
      setText(root.querySelector('#r3-ff'), br ? '1.001' : '1.017');
      setText(root.querySelector('#r3-chip'), br ? '3φ B6 · 6-PULSE' : '3φ M3 · 3-PULSE');
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = br ? h * 0.72 : h * 0.56, amp = br ? h * 0.28 : h * 0.34;
      drawZeroLine(ctx, w, mid);
      const phases = [[0, '#ef4444'], [(2 * Math.PI) / 3, '#facc15'], [(4 * Math.PI) / 3, '#38bdf8']];
      phases.forEach(([ph, col]) => {
        const pts = [];
        for (let i = 0; i <= 200; i++) {
          const ang = (i / 200) * Math.PI * 4;
          pts.push([(i / 200) * w, mid - Math.sin(ang - ph) * amp]);
        }
        drawTrace(ctx, pts, col, 1.3, true);
      });
      const env = [];
      for (let i = 0; i <= 220; i++) {
        const ang = (i / 220) * Math.PI * 4;
        const vals = phases.map(([ph]) => Math.sin(ang - ph));
        const vo = br ? (Math.max(...vals) - Math.min(...vals)) * 0.92 : Math.max(0, ...vals);
        env.push([(i / 220) * w, mid - vo * amp]);
      }
      drawTrace(ctx, env, '#4ade80', 3.0);
      drawLegend(ctx, [['R', '#ef4444'], ['Y', '#facc15'], ['B', '#38bdf8'], ['Vo (DC)', '#4ade80']]);
    };
    root.querySelectorAll('[data-r3]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.r3;
      root.querySelectorAll('[data-r3]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    root.querySelector('#r3-load')?.addEventListener('click', (e) => {
      rl = !rl; e.currentTarget.textContent = `Load: ${rl ? 'RL' : 'R'}`;
      e.currentTarget.classList.toggle('is-active', rl); render();
    });
    render();
    return;
  }

  /* ---- 06: SCR & Two-Transistor Model ---- */
  if (slide.id === '06-scr') {
    const cvs = root.querySelector('#scr-canvas');
    let latched = false;
    const render = (t = 0) => {
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const cx = w * 0.5, cy = h * 0.52;
      // Draw static SCR I-V curve on left half + 2-Transistor latch block on right!
      const ox = w * 0.25, oy = h * 0.56;
      drawZeroLine(ctx, w * 0.5, oy);
      ctx.strokeStyle = 'rgba(226,232,240,0.4)'; ctx.beginPath(); ctx.moveTo(ox, 20); ctx.lineTo(ox, h - 18); ctx.stroke();
      const iv = [];
      for (let i = 0; i <= 40; i++) iv.push([ox + i * 2.1, oy - Math.pow(i / 40, 3) * 28]);
      drawTrace(ctx, iv, '#f59e0b', 2.2);
      const onPts = [[ox + 8, oy - 36], [ox + 16, oy - 96], [ox + 34, oy - 110]];
      drawTrace(ctx, onPts, latched ? '#4ade80' : 'rgba(148,163,184,0.35)', latched ? 3.2 : 1.6);
      // Animated operating dot
      const dotX = latched ? ox + 20 : ox + 64, dotY = latched ? oy - 96 : oy - 14;
      ctx.fillStyle = latched ? '#4ade80' : '#fb7185';
      ctx.beginPath(); ctx.arc(dotX, dotY, 6 + Math.sin(t * 7) * 1.5, 0, Math.PI * 2); ctx.fill();

      // Right half: PNP + NPN two-transistor positive feedback loop!
      const rx = w * 0.74;
      ctx.strokeStyle = latched ? '#4ade80' : '#64748b'; ctx.lineWidth = 3;
      ctx.strokeRect(rx - 68, cy - 58, 136, 42);
      ctx.strokeRect(rx - 68, cy + 16, 136, 42);
      ctx.fillStyle = latched ? '#14532d' : '#1e293b';
      ctx.fillRect(rx - 68, cy - 58, 136, 42); ctx.fillRect(rx - 68, cy + 16, 136, 42);
      ctx.fillStyle = '#fff'; ctx.font = '800 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('Q1 · PNP (α₁)', rx, cy - 33);
      ctx.fillText('Q2 · NPN (α₂)', rx, cy + 41);
      // Feedback arrows
      ctx.strokeStyle = latched ? '#fde047' : '#475569'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(rx - 44, cy - 16); ctx.lineTo(rx - 44, cy + 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx + 44, cy + 16); ctx.lineTo(rx + 44, cy - 16); ctx.stroke();
      if (latched) {
        const py = cy - 14 + ((t * 48) % 28);
        ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(rx - 44, py, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(rx + 44, cy + 14 - ((t * 48) % 28), 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 10px monospace';
      ctx.fillText('STATIC I–V CURVE', ox, 24);
      ctx.fillText(latched ? 'α₁ + α₂ → 1 (LATCHED!)' : 'α₁ + α₂ < 1 (BLOCKED)', rx, cy + 80);
    };
    const updateBadge = () => {
      const chip = root.querySelector('#scr-chip');
      if (chip) { chip.textContent = latched ? 'LATCHED ON (NO GATE NEEDED!)' : 'FORWARD BLOCKING'; chip.className = `crt-chip ${latched ? 'is-live' : 'is-alert'}`; }
      setHtml(root.querySelector('#scr-state'), latched
        ? '<strong>LATCHED ON!</strong> Gate pulse already ended — yet <code>Q1</code> &amp; <code>Q2</code> keep feeding each other ON until anode current falls below <code>I<sub>H</sub></code>!'
        : 'Currently <strong>OFF (Blocking)</strong>. Click <strong>Fire Gate Pulse</strong> to start the PNP+NPN positive feedback latch!');
    };
    root.querySelector('#scr-fire')?.addEventListener('click', () => { latched = true; updateBadge(); onToast?.('SCR latched ON!'); });
    root.querySelector('#scr-zero')?.addEventListener('click', () => { latched = false; updateBadge(); onToast?.('IA < IH — SCR turned OFF!'); });
    updateBadge();
    startAnim(render, addCleanup);
    return;
  }

  /* ---- 07: Snubber Protection Game ---- */
  if (slide.id === '07-snubber') {
    const cvs = root.querySelector('#snub-canvas');
    const cIn = root.querySelector('#snub-c'), rIn = root.querySelector('#snub-r');
    let spikeT = 1.0;
    const calc = () => {
      const cs = parseFloat(cIn.value), rs = parseFloat(rIn.value);
      setText(root.querySelector('#snub-c-v'), `${cs} nF`);
      setText(root.querySelector('#snub-r-v'), `${rs} Ω`);
      const dvdt = Math.max(22, (480 / (1 + cs * 0.085)) * (1 + Math.abs(rs - 56) / 140));
      const safe = dvdt <= 100;
      setText(root.querySelector('#snub-dvdt'), `${dvdt.toFixed(0)} V/µs`);
      setText(root.querySelector('#snub-stat'), safe ? 'PROTECTED ✓' : 'FALSE ON!');
      const chip = root.querySelector('#snub-chip');
      if (chip) { chip.textContent = safe ? 'SNUBBER SAVED SCR ✓' : 'FALSE TRIGGER!'; chip.className = `crt-chip ${safe ? 'is-live' : 'is-alert'}`; }
      return { dvdt, safe, cs, rs };
    };
    const draw = () => {
      const { dvdt, safe } = calc();
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const base = h - 34;
      drawZeroLine(ctx, w, base);
      // Limit line
      drawTrace(ctx, [[0, base - 72], [w, base - 72]], 'rgba(251,113,133,0.45)', 1.5, true);
      const raw = [], damped = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, x = u * w;
        const r = u < 0.2 ? 0 : Math.min(1.4, (1 - Math.exp(-(u - 0.2) * 32))) * (1 + Math.exp(-(u - 0.2) * 9) * 0.4 * Math.sin(u * 90));
        const dScale = Math.min(1.25, dvdt / 220);
        const d = u < 0.2 ? 0 : (1 - Math.exp(-(u - 0.2) * (18 / Math.max(0.4, 2.2 - dScale)))) * Math.min(1.0, 0.72 + dScale * 0.4);
        raw.push([x, base - r * (h - 76) * Math.min(1, spikeT + 0.5)]);
        damped.push([x, base - d * (h - 86)]);
      }
      drawTrace(ctx, raw, 'rgba(251,113,133,0.55)', 1.8, true);
      drawTrace(ctx, damped, safe ? '#4ade80' : '#fbbf24', 3.0);
      drawLegend(ctx, [['Raw Spike', '#fb7185'], ['Snubber V_AK', safe ? '#4ade80' : '#fbbf24']]);
    };
    cIn?.addEventListener('input', draw);
    rIn?.addEventListener('input', draw);
    root.querySelector('#snub-spike')?.addEventListener('click', () => { spikeT = 0; const { safe } = calc(); onToast?.(safe ? 'Snubber clamped the spike! ✓' : 'SCR false-triggered! Increase Cs / tune Rs.'); spikeT = 1; draw(); });
    draw();
    return;
  }

  /* ---- 08: Natural vs Forced Commutation ---- */
  if (slide.id === '08-commutation') {
    const cvs = root.querySelector('#comm-canvas');
    let mode = 'nat', scrOn = true;
    const draw = (t) => {
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.54, amp = h * 0.34;
      drawZeroLine(ctx, w, mid);
      const pts = [], cur = [];
      for (let i = 0; i <= 200; i++) {
        const u = i / 200, x = u * w;
        if (mode === 'nat') {
          const s = Math.sin(u * Math.PI * 3 + t * 0.9);
          pts.push([x, mid - s * amp]);
          cur.push([x, mid - (scrOn && s > 0 ? s * amp * 0.85 : 0)]);
        } else {
          pts.push([x, mid - amp * 0.72]);
          const drop = !scrOn && u > 0.45 ? Math.max(0, 1 - (u - 0.45) * 16) : 1;
          cur.push([x, mid - amp * 0.62 * drop]);
        }
      }
      drawTrace(ctx, pts, '#94a3b8', 1.6, true);
      drawTrace(ctx, cur, scrOn ? '#4ade80' : '#fb7185', 2.8);
      drawLegend(ctx, [[mode === 'nat' ? 'AC Line Vs' : 'DC Supply Vdc', '#94a3b8'], ['SCR Current IA', scrOn ? '#4ade80' : '#fb7185']]);
    };
    const sync = () => {
      const chip = root.querySelector('#comm-chip');
      if (chip) { chip.textContent = scrOn ? 'SCR CONDUCTING' : 'SCR COMMUTATED OFF!'; chip.className = `crt-chip ${scrOn ? 'is-live' : 'is-alert'}`; }
      setHtml(root.querySelector('#comm-desc'), mode === 'nat'
        ? '<strong>Natural (Line) Commutation:</strong> AC wave reverses polarity every half-cycle, automatically dropping <code>I<sub>A</sub></code> below <code>I<sub>H</sub></code>!'
        : '<strong>Forced Commutation (DC):</strong> DC never hits zero — a charged capacitor pulse forces reverse bias across the SCR to extinguish it!');
    };
    root.querySelectorAll('[data-comm]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.comm; scrOn = true;
      root.querySelectorAll('[data-comm]').forEach((x) => x.classList.toggle('is-active', x === b));
      sync();
    }));
    root.querySelector('#comm-hit')?.addEventListener('click', () => {
      scrOn = !scrOn; sync();
      onToast?.(scrOn ? 'SCR re-triggered!' : 'Reverse pulse applied — SCR OFF!');
    });
    sync();
    startAnim(draw, addCleanup);
    return;
  }

  /* ---- 09: Principle of Phase Control ---- */
  if (slide.id === '09-phase-ctrl') {
    const cvs = root.querySelector('#pc-canvas');
    const aIn = root.querySelector('#pc-alpha');
    const draw = () => {
      const deg = parseInt(aIn.value, 10), rad = (deg * Math.PI) / 180;
      const hw = (100 * (1 + Math.cos(rad))) / (2 * Math.PI);
      setText(root.querySelector('#pc-alpha-v'), `${deg}°`);
      setText(root.querySelector('#pc-a'), `${deg}°`);
      setText(root.querySelector('#pc-cond'), `${180 - deg}°`);
      setText(root.querySelector('#pc-hw'), `${hw.toFixed(1)} V`);
      setText(root.querySelector('#pc-fw'), `${(hw * 2).toFixed(1)} V`);
      setText(root.querySelector('#pc-chip'), `α = ${deg}°`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.56, amp = h * 0.36;
      drawZeroLine(ctx, w, mid);
      const vs = [], vo = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, ang = u * Math.PI * 2, x = u * w;
        const s = Math.sin(ang);
        vs.push([x, mid - s * amp]);
        const on = ang >= rad && ang <= Math.PI;
        vo.push([x, mid - (on ? s : 0) * amp]);
      }
      drawTrace(ctx, vs, 'rgba(148,163,184,0.45)', 1.6, true);
      drawTrace(ctx, vo, '#fbbf24', 3.0);
      // Gate pulse marker line
      const gx = (rad / (Math.PI * 2)) * w;
      drawTrace(ctx, [[gx, mid], [gx, mid - amp * 0.9]], '#fb7185', 2.4);
      drawLegend(ctx, [['AC Source', '#94a3b8'], ['SCR Output Vo', '#fbbf24'], ['Gate Pulse @ α', '#fb7185']]);
    };
    aIn?.addEventListener('input', draw);
    root.querySelectorAll('[data-pca]').forEach((b) => b.addEventListener('click', () => { aIn.value = b.dataset.pca; draw(); }));
    draw();
    return;
  }

  /* ---- 10: 1φ Controlled Rectifiers ---- */
  if (slide.id === '10-ctrl-1ph') {
    const cvs = root.querySelector('#c1-canvas');
    const aIn = root.querySelector('#c1-alpha');
    let topo = 'half';
    const draw = () => {
      const deg = parseInt(aIn.value, 10), rad = (deg * Math.PI) / 180;
      const vdc = topo === 'half' ? (100 * (1 + Math.cos(rad))) / (2 * Math.PI)
        : (topo === 'semi' ? (100 * (1 + Math.cos(rad))) / Math.PI : ((200 / Math.PI) * Math.cos(rad)));
      setText(root.querySelector('#c1-alpha-v'), `${deg}°`);
      setText(root.querySelector('#c1-vdc'), `${vdc.toFixed(1)} V`);
      setText(root.querySelector('#c1-q'), topo === 'full' ? '2-Q' : '1-Q');
      setText(root.querySelector('#c1-mode'), vdc < 0 ? 'INVERTER!' : 'Rectifier');
      setText(root.querySelector('#c1-parts'), topo === 'half' ? '1 SCR' : (topo === 'semi' ? '2 SCR + 2 D' : '4 SCR'));
      setText(root.querySelector('#c1-chip'), `${topo.toUpperCase()} · α=${deg}°`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.54, amp = h * 0.34;
      drawZeroLine(ctx, w, mid);
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, ang = u * Math.PI * 2, mod = ang % Math.PI;
        let o = 0;
        if (topo === 'half') o = (ang >= rad && ang <= Math.PI) ? Math.sin(ang) : 0;
        else if (topo === 'semi') o = mod >= rad ? Math.sin(mod) : 0;
        else o = Math.sin(ang >= rad && ang < rad + Math.PI ? ang : ang + Math.PI);
        pts.push([u * w, mid - o * amp]);
      }
      drawTrace(ctx, pts, vdc < 0 ? '#fb7185' : '#4ade80', 2.8);
      drawTrace(ctx, [[0, mid - (vdc / 100) * amp], [w, mid - (vdc / 100) * amp]], '#fde047', 1.8, true);
      drawLegend(ctx, [['Vo Waveform', vdc < 0 ? '#fb7185' : '#4ade80'], ['Average Vdc', '#fde047']]);
    };
    root.querySelectorAll('[data-c1]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.c1;
      root.querySelectorAll('[data-c1]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    aIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 11: 1φ Loads (R, RL, RLE & FWD) ---- */
  if (slide.id === '11-ctrl-1ph-loads') {
    const cvs = root.querySelector('#l1-canvas');
    const aIn = root.querySelector('#l1-alpha'), eIn = root.querySelector('#l1-emf');
    let load = 'R', fwd = false;
    const draw = () => {
      const deg = parseInt(aIn.value, 10), emf = parseInt(eIn.value, 10), rad = (deg * Math.PI) / 180;
      setText(root.querySelector('#l1-alpha-v'), `${deg}°`);
      setText(root.querySelector('#l1-emf-v'), `${emf} V`);
      const vdc = (load === 'RL' && !fwd) ? (200 / Math.PI) * Math.cos(rad)
        : (load === 'RLE' ? Math.max(emf, (100 * (1 + Math.cos(rad))) / Math.PI) : (100 * (1 + Math.cos(rad))) / Math.PI);
      const pf = (fwd ? 0.14 : 0) + Math.max(0.25, Math.cos(rad * 0.5) * 0.85);
      setText(root.querySelector('#l1-cond'), load === 'RL' && !fwd ? 'Continuous' : (deg > 90 ? 'Discontinuous' : 'Continuous'));
      setText(root.querySelector('#l1-vdc'), `${vdc.toFixed(1)} V`);
      setText(root.querySelector('#l1-pf'), Math.min(0.99, pf).toFixed(2));
      setText(root.querySelector('#l1-beta'), load === 'RL' && !fwd ? `${180 + deg}°` : '180°');
      setText(root.querySelector('#l1-chip'), `${load} LOAD · FWD ${fwd ? 'ON' : 'OFF'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.55, amp = h * 0.34;
      drawZeroLine(ctx, w, mid);
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, ang = u * Math.PI * 2, mod = ang % Math.PI;
        let o = 0;
        if (load === 'R' || fwd) o = mod >= rad ? Math.sin(mod) : 0;
        else if (load === 'RL') o = Math.sin(ang >= rad && ang < rad + Math.PI ? ang : ang + Math.PI);
        else o = mod >= rad ? Math.max(emf / 100, Math.sin(mod)) : emf / 100;
        pts.push([u * w, mid - o * amp]);
      }
      drawTrace(ctx, pts, fwd ? '#4ade80' : '#fbbf24', 2.8);
      if (load === 'RLE') drawTrace(ctx, [[0, mid - (emf / 100) * amp], [w, mid - (emf / 100) * amp]], '#fb7185', 1.6, true);
      drawLegend(ctx, [['Load Vo', fwd ? '#4ade80' : '#fbbf24'], ['Back-EMF E', '#fb7185']]);
    };
    root.querySelectorAll('[data-l1]').forEach((b) => b.addEventListener('click', () => {
      load = b.dataset.l1;
      root.querySelectorAll('[data-l1]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    root.querySelector('#l1-fwd')?.addEventListener('click', (e) => {
      fwd = !fwd; e.currentTarget.textContent = `FWD: ${fwd ? 'ON' : 'OFF'}`;
      e.currentTarget.classList.toggle('is-active', fwd); draw();
    });
    aIn?.addEventListener('input', draw); eIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 12: 3φ Controlled Rectifiers ---- */
  if (slide.id === '12-ctrl-3ph') {
    const cvs = root.querySelector('#c3-canvas'), aIn = root.querySelector('#c3-alpha');
    let topo = 'half';
    const draw = () => {
      const deg = parseInt(aIn.value, 10), rad = (deg * Math.PI) / 180;
      const vdc = topo === 'half' ? ((3 * Math.sqrt(3) * 100) / (2 * Math.PI) / 1.732) * Math.cos(rad)
        : (topo === 'semi' ? (300 / (2 * Math.PI)) * (1 + Math.cos(rad)) : (300 / Math.PI) * Math.cos(rad));
      setText(root.querySelector('#c3-alpha-v'), `${deg}°`);
      setText(root.querySelector('#c3-vdc'), `${vdc.toFixed(1)} V`);
      setText(root.querySelector('#c3-mode'), vdc < 0 ? 'INVERTER!' : 'Rectifier');
      setText(root.querySelector('#c3-pulses'), topo === 'half' ? '3-Pulse' : '6-Pulse');
      setText(root.querySelector('#c3-cos'), Math.cos(rad).toFixed(3));
      setText(root.querySelector('#c3-chip'), `3φ ${topo.toUpperCase()} · ${vdc < 0 ? 'INVERTING' : 'RECTIFYING'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.56, amp = h * 0.34, pulses = topo === 'half' ? 3 : 6;
      drawZeroLine(ctx, w, mid);
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, ang = u * Math.PI * 2;
        const step = (2 * Math.PI) / pulses;
        const phasePos = ((ang - rad) % step + step) % step;
        const o = Math.cos(phasePos - step / 2 + rad * 0.65);
        pts.push([u * w, mid - (topo === 'semi' ? Math.max(0, o) : o) * amp]);
      }
      drawTrace(ctx, pts, vdc < 0 ? '#fb7185' : '#4ade80', 2.8);
      drawTrace(ctx, [[0, mid - (vdc / 100) * amp * 0.9], [w, mid - (vdc / 100) * amp * 0.9]], '#fde047', 1.8, true);
      drawLegend(ctx, [['Output Vo', vdc < 0 ? '#fb7185' : '#4ade80'], ['Avg Vdc', '#fde047']]);
    };
    root.querySelectorAll('[data-c3]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.c3;
      root.querySelectorAll('[data-c3]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    aIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 13: 3φ Source Impedance Overlap μ ---- */
  if (slide.id === '13-ctrl-3ph-ls') {
    const cvs = root.querySelector('#ls-canvas');
    const lsIn = root.querySelector('#ls-val'), aIn = root.querySelector('#ls-a');
    const draw = () => {
      const ls = parseFloat(lsIn.value), deg = parseInt(aIn.value, 10);
      const mu = Math.min(42, ls * 4.2 + 0.5);
      const drop = ls * 3.1;
      const vdc = Math.max(0, 290 * Math.cos((deg * Math.PI) / 180) - drop);
      setText(root.querySelector('#ls-val-v'), `${ls.toFixed(1)} mH`);
      setText(root.querySelector('#ls-a-v'), `${deg}°`);
      setText(root.querySelector('#ls-mu'), `${mu.toFixed(1)}°`);
      setText(root.querySelector('#ls-drop'), `${drop.toFixed(1)} V`);
      setText(root.querySelector('#ls-vdc'), `${vdc.toFixed(1)} V`);
      setText(root.querySelector('#ls-chip'), `OVERLAP μ = ${mu.toFixed(1)}°`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.72, amp = h * 0.52;
      drawZeroLine(ctx, w, mid);
      const ideal = [], real = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, step = (u * 360) % 60;
        const val = 0.78 + 0.16 * Math.cos(((step - 30) * Math.PI) / 180);
        ideal.push([u * w, mid - val * amp]);
        const notched = step < mu ? val * 0.72 : val;
        real.push([u * w, mid - notched * amp]);
      }
      drawTrace(ctx, ideal, 'rgba(148,163,184,0.45)', 1.5, true);
      drawTrace(ctx, real, '#fb7185', 2.8);
      drawLegend(ctx, [['Ideal (Ls=0)', '#94a3b8'], ['Notched Vo (Overlap μ)', '#fb7185']]);
    };
    lsIn?.addEventListener('input', draw); aIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 14: Dual Converter & 4-Quadrant Hoist ---- */
  if (slide.id === '14-dual-conv') {
    const cvs = root.querySelector('#dc-canvas'), aIn = root.querySelector('#dc-a1');
    let dirPos = true, circ = false;
    const render = (t = 0) => {
      const a1 = parseInt(aIn.value, 10), a2 = 180 - a1;
      const vdc = Math.cos((a1 * Math.PI) / 180);
      const quad = dirPos ? (vdc >= 0 ? 'Q1 Hoist' : 'Q4 Brake') : (vdc <= 0 ? 'Q3 Lower' : 'Q2 Brake');
      setText(root.querySelector('#dc-a1-v'), `${a1}°`);
      setText(root.querySelector('#dc-m1'), `${a1}°`);
      setText(root.querySelector('#dc-m2'), `${a2}°`);
      setText(root.querySelector('#dc-act'), dirPos ? 'Conv A' : 'Conv B');
      setText(root.querySelector('#dc-quad'), quad);
      setText(root.querySelector('#dc-chip'), `${quad.toUpperCase()} · ${circ ? 'CIRC. Lr' : 'NON-CIRC'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const midX = w * 0.34, midY = h * 0.54;
      // Quadrant plane
      drawZeroLine(ctx, w * 0.65, midY);
      ctx.strokeStyle = 'rgba(226,232,240,0.4)'; ctx.beginPath(); ctx.moveTo(midX, 20); ctx.lineTo(midX, h - 20); ctx.stroke();
      const px = midX + (dirPos ? 56 : -56), py = midY - vdc * 68;
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
      ctx.font = '800 10px monospace'; ctx.fillStyle = '#fde047'; ctx.textAlign = 'center';
      ctx.fillText('Q1', midX + 60, 32); ctx.fillText('Q2', midX - 60, 32);
      ctx.fillText('Q3', midX - 60, h - 24); ctx.fillText('Q4', midX + 60, h - 24);
      // Animated Crane Hoist!
      const cx = w * 0.80, loadY = 48 + ((0.5 - Math.sin(t * (vdc || 0.2)) * 0.35) * (h - 108));
      ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx, loadY); ctx.stroke();
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(cx - 26, loadY, 52, 34);
      ctx.fillStyle = '#18181b'; ctx.font = '800 11px monospace'; ctx.fillText('LOAD', cx, loadY + 21);
    };
    aIn?.addEventListener('input', () => render());
    root.querySelector('#dc-dir')?.addEventListener('click', (e) => {
      dirPos = !dirPos; e.currentTarget.textContent = dirPos ? 'Current: +I (Conv A)' : 'Current: -I (Conv B)';
    });
    root.querySelectorAll('[data-dc]').forEach((b) => b.addEventListener('click', () => {
      circ = b.dataset.dc === 'circ';
      root.querySelectorAll('[data-dc]').forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    startAnim(render, addCleanup);
    return;
  }

  /* ---- 15: DC-DC Principle & Duty Cycle ---- */
  if (slide.id === '15-dcdc-intro') {
    const cvs = root.querySelector('#dp-canvas'), dIn = root.querySelector('#dp-d');
    let mode = 'buck';
    const draw = () => {
      const D = parseInt(dIn.value, 10) / 100;
      const vo = mode === 'buck' ? 24 * D : 24 / Math.max(0.1, 1 - D);
      setText(root.querySelector('#dp-d-v'), `${Math.round(D * 100)}%`);
      setText(root.querySelector('#dp-dm'), D.toFixed(2));
      setText(root.querySelector('#dp-vo'), `${vo.toFixed(1)} V`);
      setText(root.querySelector('#dp-gain'), `${(vo / 24).toFixed(2)}×`);
      setText(root.querySelector('#dp-chip'), `${mode.toUpperCase()} · D = ${Math.round(D * 100)}%`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const yBase = h * 0.72, amp = h * 0.44;
      drawZeroLine(ctx, w, yBase);
      const pwm = [], avg = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240, cyc = (u * 5) % 1;
        pwm.push([u * w, yBase - (cyc < D ? 1 : 0) * amp]);
        avg.push([u * w, yBase - Math.min(1.15, vo / 48) * amp]);
      }
      drawTrace(ctx, pwm, '#38bdf8', 2.4);
      drawTrace(ctx, avg, '#4ade80', 2.8, true);
      drawLegend(ctx, [['Gate PWM', '#38bdf8'], ['Smoothed Vo', '#4ade80']]);
    };
    root.querySelectorAll('[data-dp]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.dp;
      root.querySelectorAll('[data-dp]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    dIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 16: Buck / Boost / Buck-Boost 3D + Scope Sandbox ---- */
  if (slide.id === '16-dcdc-lab') {
    const host = root.querySelector('#dcdc-3d'), cvs = root.querySelector('#dc3-canvas');
    const dIn = root.querySelector('#dc3-d'), lIn = root.querySelector('#dc3-l');
    const stage = host ? mountPeStage(host, { camPos: [0, 2.2, 4.8] }) : null;
    const bench = stage?.scene ? buildDcDcBench(stage.scene) : null;
    if (stage) addCleanup(() => stage.dispose());
    if (bench) stage.setTick(bench.tick);
    let topo = 'buck';
    const draw = () => {
      const D = parseInt(dIn.value, 10) / 100, L = parseInt(lIn.value, 10) * 1e-6;
      const Vin = 24, fsw = 50000, R = 10;
      const vo = topo === 'buck' ? D * Vin : (topo === 'boost' ? Vin / (1 - D) : -(D * Vin) / (1 - D));
      const il = Math.abs(topo === 'buck' ? vo / R : (vo / R) / (1 - D));
      const dIl = ((topo === 'buck' ? (Vin - vo) : Vin) * D) / (L * fsw);
      const ccm = dIl / 2 < il;
      bench?.setDuty(D);
      setText(root.querySelector('#dc3-d-v'), `${Math.round(D * 100)}%`);
      setText(root.querySelector('#dc3-l-v'), `${Math.round(L * 1e6)} µH`);
      setText(root.querySelector('#dc3-vo'), `${vo.toFixed(1)} V`);
      setText(root.querySelector('#dc3-il'), `${il.toFixed(2)} A`);
      setText(root.querySelector('#dc3-rip'), `${dIl.toFixed(2)} A`);
      setText(root.querySelector('#dc3-mode'), ccm ? 'CCM ✓' : 'DCM!');
      setText(root.querySelector('#dc3-chip'), `${topo.toUpperCase()} · ${ccm ? 'CCM' : 'DCM!'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const base = h - 22, scale = (h - 50) / Math.max(1.5, il + dIl * 0.8);
      drawZeroLine(ctx, w, base);
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const u = i / 200, cyc = (u * 4) % 1;
        const tri = cyc < D ? (cyc / D) : (1 - (cyc - D) / (1 - D));
        const val = ccm ? (il - dIl / 2 + tri * dIl) : Math.max(0, tri * dIl * 0.9);
        pts.push([u * w, base - val * scale]);
      }
      drawTrace(ctx, pts, ccm ? '#fbbf24' : '#fb7185', 2.6);
      drawLegend(ctx, [['Inductor Current IL', ccm ? '#fbbf24' : '#fb7185']]);
    };
    root.querySelectorAll('[data-dc3]').forEach((b) => b.addEventListener('click', () => {
      topo = b.dataset.dc3;
      root.querySelectorAll('[data-dc3]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    dIn?.addEventListener('input', draw); lIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 17: 4-Quadrant EV Chopper Lab ---- */
  if (slide.id === '17-choppers') {
    const cvs = root.querySelector('#chop-canvas');
    let q = 1, angle = 0;
    const desc = {
      1: ['Q1 · +V, +I', '<strong>First Quadrant (Class A):</strong> Battery → EV Motor! Forward acceleration (<code>+V, +I</code>).'],
      2: ['Q2 · +V, −I', '<strong>Second Quadrant (Class B Regen):</strong> Motor acts as generator! Kinetic energy charges the battery (<code>+V, −I</code>).'],
      3: ['Q3 · −V, −I', '<strong>Third Quadrant (Reverse Motor):</strong> Reversed polarity &amp; current drive the EV backwards!'],
      4: ['Q4 · −V, +I', '<strong>Fourth Quadrant (Reverse Regen):</strong> Braking while reversing recovers energy back to battery!'],
    };
    const draw = () => {
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const dir = (q === 1 || q === 4) ? 1 : -1;
      angle += 0.04 * dir;
      // Left: animated EV wheel!
      const wx = w * 0.28, wy = h * 0.52, wr = Math.min(w, h) * 0.28;
      ctx.strokeStyle = q === 2 || q === 4 ? '#4ade80' : '#f59e0b'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(wx, wy, wr, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = angle + (i * Math.PI) / 3;
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * (wr - 8), wy + Math.sin(a) * (wr - 8)); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.font = '800 11px monospace'; ctx.textAlign = 'center';
      ctx.fillText(q === 2 || q === 4 ? 'REGEN → BATT' : 'BATT → MOTOR', wx, h - 18);
      // Right: Vo–Io quadrant radar
      const qx = w * 0.72, qy = h * 0.52;
      drawZeroLine(ctx, w, qy);
      ctx.strokeStyle = 'rgba(226,232,240,0.45)'; ctx.beginPath(); ctx.moveTo(qx, 24); ctx.lineTo(qx, h - 24); ctx.stroke();
      const mapPt = { 1: [56, -54], 2: [-56, -54], 3: [-56, 54], 4: [56, 54] }[q];
      ctx.fillStyle = q === 2 || q === 4 ? '#4ade80' : '#fbbf24';
      ctx.beginPath(); ctx.arc(qx + mapPt[0], qy + mapPt[1], 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.font = '800 12px monospace';
      ctx.fillText('Q1', qx + 56, qy - 74); ctx.fillText('Q2', qx - 56, qy - 74);
      ctx.fillText('Q3', qx - 56, qy + 82); ctx.fillText('Q4', qx + 56, qy + 82);
    };
    const sync = () => { setText(root.querySelector('#chop-chip'), desc[q][0]); setHtml(root.querySelector('#chop-desc'), desc[q][1]); };
    root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
      q = parseInt(b.dataset.q, 10);
      root.querySelectorAll('[data-q]').forEach((x) => x.classList.toggle('is-active', x === b));
      sync();
    }));
    sync();
    startAnim(draw, addCleanup);
    return;
  }

  /* ---- 18: 1φ VSI H-Bridge Switching Game ---- */
  if (slide.id === '18-inv-1ph') {
    const ckt = root.querySelector('#inv1-ckt'), fftC = root.querySelector('#inv1-fft');
    let auto = true;
    const sw = { 1: false, 2: false, 3: false, 4: false };
    const samples = Array.from({ length: 128 }, (_, i) => (i < 64 ? 100 : -100));
    const draw = (t) => {
      const p1 = prepCanvas(ckt); if (!p1) return;
      const { ctx, w, h } = p1;
      const mid = h * 0.52, amp = h * 0.34;
      drawZeroLine(ctx, w, mid);
      const short = (sw[1] && sw[4]) || (sw[3] && sw[2]);
      let curOut = 0;
      if (auto) {
        const pts = [];
        for (let i = 0; i <= 200; i++) {
          const u = i / 200, v = Math.sin(u * Math.PI * 4 + t * 2) >= 0 ? 1 : -1;
          pts.push([u * w, mid - v * amp]);
        }
        drawTrace(ctx, pts, '#4ade80', 2.8);
        setText(root.querySelector('#inv1-chip'), 'AUTO · +100V / -100V');
        root.querySelector('#inv1-chip').className = 'crt-chip is-live';
      } else {
        if (short) {
          ctx.fillStyle = 'rgba(239,68,68,0.28)'; ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fecdd3'; ctx.font = '800 22px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
          ctx.fillText('⚡ SHOOT-THROUGH SHORT! ⚡', w / 2, mid + 6);
          setText(root.querySelector('#inv1-chip'), 'SHORT CIRCUIT!');
          root.querySelector('#inv1-chip').className = 'crt-chip is-alert';
        } else {
          curOut = (sw[1] && sw[2]) ? 1 : ((sw[3] && sw[4]) ? -1 : 0);
          drawTrace(ctx, [[0, mid - curOut * amp], [w, mid - curOut * amp]], curOut ? '#fbbf24' : '#94a3b8', 3.4);
          setText(root.querySelector('#inv1-chip'), `MANUAL · Vo = ${curOut * 100} V`);
          root.querySelector('#inv1-chip').className = 'crt-chip is-live';
        }
      }
      const p2 = prepCanvas(fftC); if (!p2) return;
      const { mags, thd } = computeFft(samples, 13);
      drawFftBars(p2.ctx, p2.w, p2.h, mags, 13, '#fb7185');
      setText(root.querySelector('#inv1-thd'), `${thd.toFixed(1)}%`);
    };
    root.querySelector('#inv1-auto')?.addEventListener('click', (e) => {
      auto = true; e.currentTarget.classList.add('is-active');
      root.querySelectorAll('[data-sw]').forEach((b) => { sw[b.dataset.sw] = false; b.classList.remove('is-active'); });
    });
    root.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => {
      auto = false; root.querySelector('#inv1-auto')?.classList.remove('is-active');
      const k = b.dataset.sw; sw[k] = !sw[k]; b.classList.toggle('is-active', sw[k]);
      if ((sw[1] && sw[4]) || (sw[3] && sw[2])) onToast?.('SHOOT-THROUGH! Turn off opposite switch!');
    }));
    startAnim(draw, addCleanup);
    return;
  }

  /* ---- 19: 3φ Bridge Inverter 180° vs 120° ---- */
  if (slide.id === '19-inv-3ph') {
    const cvs = root.querySelector('#i3-canvas'), secIn = root.querySelector('#i3-sec');
    let mode = '180', playing = true;
    const sw180 = ['T1, T5, T6', 'T1, T2, T6', 'T1, T2, T3', 'T2, T3, T4', 'T3, T4, T5', 'T4, T5, T6'];
    const sw120 = ['T1, T6', 'T1, T2', 'T2, T3', 'T3, T4', 'T4, T5', 'T5, T6'];
    const draw = (t) => {
      const sec = playing ? (Math.floor(t * 0.9) % 6) + 1 : parseInt(secIn.value, 10);
      if (playing && secIn) secIn.value = String(sec);
      setText(root.querySelector('#i3-sec-v'), `${sec} (${(sec - 1) * 60}°–${sec * 60}°)`);
      setText(root.querySelector('#i3-chip'), `${mode}° · SECTOR ${sec}`);
      setText(root.querySelector('#i3-on'), mode === '180' ? '3' : '2');
      setText(root.querySelector('#i3-vl'), mode === '180' ? '81.6 V' : '70.7 V');
      setText(root.querySelector('#i3-vph'), mode === '180' ? '47.1 V' : '40.8 V');
      setText(root.querySelector('#i3-dt'), mode === '180' ? '0° (Risk!)' : '60° Safe');
      setHtml(root.querySelector('#i3-sw'), `<strong>Sector ${sec}:</strong> Switches <code>${(mode === '180' ? sw180 : sw120)[sec - 1]}</code> ON.`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.52, amp = h * 0.30;
      drawZeroLine(ctx, w * 0.68, mid);
      const pts = [];
      const steps180 = [1, 2, 1, -1, -2, -1], steps120 = [1, 1, 0, -1, -1, 0];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180, sIdx = Math.floor(u * 6) % 6;
        const val = mode === '180' ? steps180[sIdx] / 2 : steps120[sIdx];
        pts.push([u * w * 0.66, mid - val * amp]);
      }
      drawTrace(ctx, pts, '#4ade80', 2.8);
      // Right: Rotating Stator Magnetic Vector!
      const cx = w * 0.84, cy = h * 0.52, r = Math.min(w * 0.12, h * 0.32);
      ctx.strokeStyle = 'rgba(56,189,248,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const ang = ((sec - 1) * Math.PI) / 3;
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r - 4), cy - Math.sin(ang) * (r - 4)); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * (r - 4), cy - Math.sin(ang) * (r - 4), 5, 0, Math.PI * 2); ctx.fill();
      drawLegend(ctx, [[`Van (${mode}°)`, '#4ade80'], ['Stator B-Vec', '#fbbf24']]);
    };
    root.querySelectorAll('[data-i3]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.i3;
      root.querySelectorAll('[data-i3]').forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    secIn?.addEventListener('input', () => { playing = false; setText(root.querySelector('#i3-play'), 'Play Spin'); });
    root.querySelector('#i3-play')?.addEventListener('click', (e) => {
      playing = !playing; e.currentTarget.textContent = playing ? 'Pause Spin' : 'Play Spin';
    });
    startAnim(draw, addCleanup);
    return;
  }

  /* ---- 21: Single-PWM & 1φ / 3φ SPWM Lab ---- */
  if (slide.id === '21-spwm') {
    const cvs = root.querySelector('#pwm-canvas'), fftC = root.querySelector('#pwm-fft');
    const maIn = root.querySelector('#pwm-ma'), mfIn = root.querySelector('#pwm-mf');
    let mode = 'spwm1';
    const draw = () => {
      const ma = parseFloat(maIn.value), mf = parseInt(mfIn.value, 10);
      setText(root.querySelector('#pwm-ma-v'), ma.toFixed(2));
      setText(root.querySelector('#pwm-mf-v'), String(mf));
      setText(root.querySelector('#pwm-reg'), ma <= 1 ? 'Linear' : 'Overmod!');
      setText(root.querySelector('#pwm-v1'), `${(Math.min(1.15, ma) * 100).toFixed(1)} V`);
      setText(root.querySelector('#pwm-band'), `mf=${mf}`);
      setText(root.querySelector('#pwm-chip'), `${mode.toUpperCase()} · ${ma <= 1 ? 'LINEAR' : 'OVERMOD!'}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.52, amp = h * 0.36;
      drawZeroLine(ctx, w, mid);
      const ref = [], tri = [], out = [], samples = [];
      const N = 220;
      for (let i = 0; i <= N; i++) {
        const u = i / N, ang = u * Math.PI * 2;
        const r = ma * Math.sin(ang);
        const tr = (2 / Math.PI) * Math.asin(Math.sin(ang * mf));
        const val = mode === 'single' ? (Math.abs(ang - Math.PI / 2) < ma * 1.1 ? 1 : (Math.abs(ang - 1.5 * Math.PI) < ma * 1.1 ? -1 : 0))
          : (r >= tr ? 1 : -1);
        ref.push([u * w, mid - r * amp]);
        tri.push([u * w, mid - tr * amp]);
        out.push([u * w, mid - val * amp * 0.85]);
        if (i < N) samples.push(val * 100);
      }
      if (mode !== 'single') drawTrace(ctx, tri, 'rgba(148,163,184,0.38)', 1.2);
      drawTrace(ctx, ref, '#38bdf8', 2.0);
      drawTrace(ctx, out, '#4ade80', 1.8);
      if (mode === 'spwm3') {
        const ref2 = []; for (let i = 0; i <= N; i++) ref2.push([(i / N) * w, mid - ma * Math.sin((i / N) * Math.PI * 2 - (2 * Math.PI) / 3) * amp]);
        drawTrace(ctx, ref2, '#f59e0b', 1.6, true);
      }
      const p2 = prepCanvas(fftC); if (!p2) return;
      const { mags } = computeFft(samples, 21);
      drawFftBars(p2.ctx, p2.w, p2.h, mags, 21, '#38bdf8');
    };
    root.querySelectorAll('[data-pwm]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.pwm;
      root.querySelectorAll('[data-pwm]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    maIn?.addEventListener('input', draw); mfIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 22: 1φ AC Voltage Controller ---- */
  if (slide.id === '22-ac-ctrl') {
    const cvs = root.querySelector('#ac-canvas'), vIn = root.querySelector('#ac-val');
    let mode = 'phase', rl = false;
    const draw = () => {
      const val = parseInt(vIn.value, 10);
      let rmsFrac = 1, pf = 1;
      if (mode === 'phase') {
        const rad = (val * Math.PI) / 180;
        rmsFrac = Math.sqrt(Math.max(0.01, (1 / Math.PI) * (Math.PI - rad + 0.5 * Math.sin(2 * rad))));
        pf = rmsFrac;
        setText(root.querySelector('#ac-val-v'), `${val}°`);
        setText(root.querySelector('#ac-chip'), `PHASE CTRL · α=${val}°`);
      } else {
        rmsFrac = Math.sqrt(val / 100);
        pf = rmsFrac;
        setText(root.querySelector('#ac-val-v'), `${val}% ON`);
        setText(root.querySelector('#ac-chip'), `INTEGRAL · ${val}% CYCLES`);
      }
      setHtml(root.querySelector('#ac-rms'), `${(230 * rmsFrac).toFixed(0)} V<sub>rms</sub>`);
      setHtml(root.querySelector('#ac-pf'), `Power Factor: <strong>${pf.toFixed(3)}</strong> · Load: <strong>${rl ? 'RL' : 'R'}</strong>`);
      const bulb = root.querySelector('#ac-bulb');
      if (bulb) {
        bulb.style.background = `rgba(250, 204, 21, ${0.15 + rmsFrac * 0.85})`;
        bulb.style.boxShadow = `0 0 ${Math.round(rmsFrac * 34)}px rgba(250, 204, 21, ${rmsFrac * 0.9})`;
      }
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.52, amp = h * 0.36;
      drawZeroLine(ctx, w, mid);
      const pts = [];
      for (let i = 0; i <= 260; i++) {
        const u = i / 260, ang = u * Math.PI * 10;
        let o = 0;
        if (mode === 'phase') {
          const rad = (val * Math.PI) / 180, mod = ang % Math.PI;
          o = mod >= rad ? Math.sin(ang) : 0;
        } else {
          o = u <= val / 100 ? Math.sin(ang) : 0;
        }
        pts.push([u * w, mid - o * amp]);
      }
      drawTrace(ctx, pts, '#facc15', 2.4);
      drawLegend(ctx, [['Controlled AC Output', '#facc15']]);
    };
    root.querySelectorAll('[data-ac]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.ac;
      root.querySelectorAll('[data-ac]').forEach((x) => x.classList.toggle('is-active', x === b));
      vIn.max = mode === 'phase' ? '165' : '100';
      vIn.value = mode === 'phase' ? '60' : '60';
      setText(root.querySelector('#ac-lbl'), mode === 'phase' ? 'Firing α' : 'ON Cycles');
      draw();
    }));
    root.querySelector('#ac-load')?.addEventListener('click', (e) => {
      rl = !rl; e.currentTarget.textContent = `Load: ${rl ? 'RL' : 'R'}`;
      e.currentTarget.classList.toggle('is-active', rl); draw();
    });
    vIn?.addEventListener('input', draw);
    draw();
    return;
  }

  /* ---- 23: Single-Phase Cycloconverter ---- */
  if (slide.id === '23-cyclo') {
    const cvs = root.querySelector('#cy-canvas');
    let div = 2;
    const draw = () => {
      setText(root.querySelector('#cy-fo'), `${(50 / div).toFixed(1)} Hz`);
      setText(root.querySelector('#cy-rat'), `1 / ${div}`);
      setText(root.querySelector('#cy-chip'), `50 Hz → ${(50 / div).toFixed(1)} Hz`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.52, amp = h * 0.36;
      drawZeroLine(ctx, w, mid);
      const src = [], pGrp = [], nGrp = [], env = [];
      for (let i = 0; i <= 260; i++) {
        const u = i / 260, ang = u * Math.PI * 2 * div;
        const s = Math.sin(ang);
        src.push([u * w, mid - s * amp * 0.85]);
        env.push([u * w, mid - Math.sin(u * Math.PI * 2) * amp * 0.72]);
        if (u <= 0.5) pGrp.push([u * w, mid - Math.abs(s) * amp]);
        else nGrp.push([u * w, mid + Math.abs(s) * amp]);
      }
      drawTrace(ctx, src, 'rgba(148,163,184,0.35)', 1.3, true);
      drawTrace(ctx, env, '#fde047', 2.0, true);
      drawTrace(ctx, pGrp, '#4ade80', 2.8);
      drawTrace(ctx, nGrp, '#fb7185', 2.8);
      drawLegend(ctx, [['P-Group (+)', '#4ade80'], ['N-Group (−)', '#fb7185'], [`${(50 / div).toFixed(1)} Hz Fund.`, '#fde047']]);
    };
    root.querySelectorAll('[data-cy]').forEach((b) => b.addEventListener('click', () => {
      div = parseInt(b.dataset.cy, 10);
      root.querySelectorAll('[data-cy]').forEach((x) => x.classList.toggle('is-active', x === b));
      draw();
    }));
    draw();
    return;
  }

  /* ---- 24: Capstone Drive Builder ---- */
  if (slide.id === '24-drives-ref') {
    wireQuiz(root, {
      promptEl: root.querySelector('#cap-q'), optsEl: root.querySelector('#cap-opts'),
      nextBtn: root.querySelector('#cap-next'), scoreEl: root.querySelector('#cap-score'), onDone: onToast,
      items: [
        { p: '<strong>Electric Vehicle (EV) Traction:</strong> Battery DC → Variable-frequency 3φ AC motor + Regen Braking.', opts: ['1φ Half-Wave Rectifier', '3φ VSI Inverter (SPWM + IGBTs)', 'Integral Cycle AC Controller'], ans: 1 },
        { p: '<strong>Ceiling Fan Speed Dimmer:</strong> 230 V AC mains → Variable RMS 230 V AC directly.', opts: ['1φ AC Voltage Controller (Phase Control)', 'Buck Converter', '3φ Bridge Rectifier'], ans: 0 },
        { p: '<strong>USB-C Laptop Charger:</strong> 230 V AC → Regulated isolated 20 V DC.', opts: ['Cycloconverter', 'Rectifier + High-Freq Buck/Flyback DC-DC', '120° 3φ Inverter'], ans: 1 },
        { p: '<strong>Giant 10 Hz Cement-Mill Drive:</strong> 50 Hz AC mains → Ultra-low-speed AC directly (no DC link!).', opts: ['Cycloconverter (P/N Group)', 'Boost Converter', 'Freewheeling Diode'], ans: 0 },
      ],
    });
  }
}
