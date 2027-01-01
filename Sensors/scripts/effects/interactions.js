import * as THREE from 'three';
import { SENSORS, SENSOR_LIST } from '../data/sensors.data.js';
import { mountSensorStage } from '../three/sensor-stage.js';
import { buildHcsr04, buildDht22, buildSoil, buildBmp280, buildDs18b20, buildVl53l0x, buildRain, buildFlow, buildWaterLevel, buildPh } from '../three/models/distance-env.js';
import { buildPir, buildIr, buildLdr, buildPaj7620, buildTcs3200, buildFlame, buildTouch, buildTilt } from '../three/models/optical-motion.js';
import { buildMq2, buildMpu6050, buildSound, buildFlex, buildInmp441, buildHall, buildGps, buildDust, buildEcg, buildPiezo, buildVoltage, buildCurrent, buildPot, buildJoystick, buildButton, buildCamera } from '../three/models/gas-imu-sound.js';
import { startOscilloscope } from './waveform.js';

const setText = (el, txt) => { if (el) el.textContent = txt; };
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wireCopy(root, onToast) {
  root.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pre = root.querySelector(btn.dataset.copyTarget);
      if (!pre) return;
      navigator.clipboard?.writeText(pre.textContent || '').catch(() => {});
      onToast?.('Copied MicroPython snippet!');
    });
  });
}

function wirePins(root, sensor, stage, addCleanup) {
  const toast = root.querySelector('#pin-toast');
  const pinRow = root.querySelector('#pin-pills');
  const selectPin = (p) => {
    if (!p) return;
    stage.setPinHighlight(p.n);
    setText(toast, `${p.n} → Pico ${p.pico}: ${p.info}`);
    pinRow?.querySelectorAll('[data-pin]').forEach((b) => b.classList.toggle('is-active', b.dataset.pin === p.n));
  };
  if (pinRow && sensor) {
    pinRow.innerHTML = sensor.pins.map((p) => `<button type="button" class="pin-btn" data-pin="${esc(p.n)}">${esc(p.n)}</button>`).join('');
    pinRow.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => {
      const pinObj = sensor.pins.find((x) => x.n === b.dataset.pin);
      selectPin(pinObj);
    }));
  }
  const rstBtn = root.querySelector('#reset-cam');
  const onRst = () => stage.resetCam();
  rstBtn?.addEventListener('click', onRst);
  addCleanup(() => rstBtn?.removeEventListener('click', onRst));
  return selectPin;
}

export function initSlideInteractions(slide, root, router, { onToast, addCleanup }) {
  wireCopy(root, onToast);
  root.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10))));

  /* ---- Slide 01: Hero Orbiting 3D Sensor Cluster ---- */
  if (slide.id === '01-hero') {
    const host = root.querySelector('#hero-3d-host');
    if (!host) return;
    const stage = mountSensorStage(host, { camPos: [0, 3.0, 9.2], target: [0, 0.2, 0] });
    addCleanup(() => stage.dispose());
    if (!stage.scene) return;

    const cluster = new THREE.Group();
    const h1 = new THREE.Group(); const h2 = new THREE.Group(); const h3 = new THREE.Group(); const h4 = new THREE.Group();
    buildHcsr04(h1, []); h1.scale.setScalar(0.55); h1.position.set(-2.4, 0.35, 1.0);
    buildPir(h2, []);    h2.scale.setScalar(0.58); h2.position.set(2.4, 0.25, 0.8);
    buildMq2(h3, []);    h3.scale.setScalar(0.6);  h3.position.set(-1.9, 0.1, -1.5);
    buildMpu6050(h4, []);h4.scale.setScalar(0.75); h4.position.set(2.0, 0.2, -1.4);
    cluster.add(h1, h2, h3, h4);
    stage.scene.add(cluster);
    stage.setTick((t, _dt, reduced) => {
      if (!reduced) cluster.rotation.y = t * 0.26;
    });
    return;
  }

  /* ---- Slide 02: Anatomy of a Sensor (Interactive 5-Step Signal Chain) ---- */
  if (slide.id === '02-anatomy') {
    const nodes = [...root.querySelectorAll('[data-chain]')];
    const desc = root.querySelector('#chain-desc');
    const info = [
      '<strong>1. Physical World:</strong> Heat, sound, distance, light, gas, pressure, or tilt exists around the sensor continuously.',
      '<strong>2. Transducer:</strong> The sensing material converts physical energy into a tiny electrical change (resistance, voltage, capacitance, or pulse).',
      '<strong>3. Signal Conditioning:</strong> Op-amps, resistors, filters, or comparators (like the blue trimmer pot!) clean and scale the signal safely.',
      '<strong>4. ADC / Digital Bus:</strong> Microcontrollers read either <code>0/1</code> (Digital), <code>0–65535</code> (ADC), or structured packets (<code>I2C</code>/<code>SPI</code>/<code>I2S</code>).',
      '<strong>5. Your Code Decides:</strong> MicroPython reads the number and acts — blinking LEDs, opening gates, logging data, or triggering alarms!',
    ];
    nodes.forEach((n) => n.addEventListener('click', () => {
      const i = parseInt(n.dataset.chain, 10);
      selectStage(i);
    }));

    let activeStage = 0;
    let anMode = 'light';
    let stimPct = 68;
    const selectStage = (i) => {
      activeStage = Math.max(0, Math.min(4, i));
      nodes.forEach((x, j) => x.classList.toggle('is-active', j === activeStage));
      if (desc) desc.innerHTML = info[activeStage] || info[0];
    };

    const stimIn = root.querySelector('#an-stim');
    const stimLbl = root.querySelector('#an-stim-v');
    stimIn?.addEventListener('input', () => {
      stimPct = parseInt(stimIn.value, 10);
      setText(stimLbl, `${stimPct}%`);
    });
    root.querySelectorAll('[data-an-mode]').forEach((b) => b.addEventListener('click', () => {
      anMode = b.dataset.anMode;
      root.querySelectorAll('[data-an-mode]').forEach((x) => {
        x.classList.toggle('is-active', x === b);
        x.classList.toggle('is-yellow', x === b);
      });
    }));

    const cvs = root.querySelector('#anatomy-canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      let dead = false;
      let rafId = 0;
      let t = 0;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      cvs.addEventListener('click', (e) => {
        const rect = cvs.getBoundingClientRect();
        const col = Math.floor(((e.clientX - rect.left) / Math.max(1, rect.width)) * 5);
        selectStage(col);
      });

      const draw = () => {
        if (dead) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = cvs.clientWidth || 860;
        const h = cvs.clientHeight || 142;
        if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
          cvs.width = Math.round(w * dpr);
          cvs.height = Math.round(h * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!reduced) t += 0.032;

        const f = stimPct / 100;
        const volts = (f * 3.3).toFixed(2);
        const adc = Math.round(f * 65535);
        const triggered = stimPct >= 50;

        // Dark CRT background + subtle engineering grid
        ctx.fillStyle = '#071320';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(56,189,248,0.10)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
        for (let gy = 0; gy < h; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

        const slotW = w / 5;
        const cy = h * 0.50;
        const labels = ['1. STIMULUS', '2. TRANSDUCER', '3. CONDITION', '4. ADC / BUS', '5. CODE ACT'];
        const accent = ['#f59e0b', '#38bdf8', '#a855f7', '#22c55e', triggered ? '#4ade80' : '#94a3b8'];

        // Draw stage panels & pulsing active highlight
        for (let i = 0; i < 5; i++) {
          const sx = i * slotW + 8;
          const sw = slotW - 16;
          const isAct = i === activeStage;
          ctx.fillStyle = isAct ? 'rgba(250,204,21,0.10)' : 'rgba(15,23,42,0.58)';
          ctx.strokeStyle = isAct ? '#facc15' : 'rgba(148,163,184,0.28)';
          ctx.lineWidth = isAct ? 2.5 : 1.2;
          ctx.beginPath();
          ctx.roundRect(sx, 10, sw, h - 20, 10);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isAct ? '#fde047' : '#94a3b8';
          ctx.font = '800 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(labels[i], sx + sw / 2, 26);

          // Connecting glowing arrows between stages
          if (i < 4) {
            const ax1 = sx + sw;
            const ax2 = (i + 1) * slotW + 8;
            ctx.strokeStyle = 'rgba(148,163,184,0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(ax1, cy); ctx.lineTo(ax2, cy); ctx.stroke();
            const px = ax1 + ((t * 0.9 + i * 0.25) % 1) * (ax2 - ax1);
            ctx.fillStyle = accent[i];
            ctx.beginPath(); ctx.arc(px, cy, 3.6, 0, Math.PI * 2); ctx.fill();
          }
        }

        // --- Stage 1: Animated Physical Stimulus (Light / Heat / Distance) ---
        const c1 = slotW * 0.5;
        if (anMode === 'light') {
          const r = 13 + f * 9;
          const sg = ctx.createRadialGradient(c1 - 12, cy, 4, c1 - 12, cy, r + 18);
          sg.addColorStop(0, `rgba(254,240,138,${0.4 + f * 0.6})`);
          sg.addColorStop(1, 'rgba(245,158,11,0)');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(c1 - 12, cy, r + 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(c1 - 12, cy, r * 0.72, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 3; k++) {
            const off = ((t * 1.4 + k * 0.33) % 1);
            ctx.strokeStyle = `rgba(253,224,71,${(1 - off) * (0.35 + f * 0.65)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let dx = 0; dx <= 28; dx += 4) {
              const rx = c1 + 4 + off * 18 + dx * 0.8;
              const ry = cy + (k - 1) * 14 + Math.sin(dx * 0.35 - t * 6) * 3;
              if (dx === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
            }
            ctx.stroke();
          }
          ctx.fillStyle = '#fde047'; ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(`${Math.round(f * 1000)} lux`, c1, h - 20);
        } else if (anMode === 'heat') {
          for (let k = 0; k < 5; k++) {
            const p = (t * (0.6 + f * 0.9) + k * 0.2) % 1;
            const fy = cy + 20 - p * 38;
            const fx = c1 - 24 + k * 12 + Math.sin(t * 5 + k) * 3;
            ctx.fillStyle = `rgba(249,115,22,${(1 - p) * (0.35 + f * 0.65)})`;
            ctx.beginPath(); ctx.arc(fx, fy, 4 + f * 4, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#fb923c'; ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(`${(15 + f * 50).toFixed(1)} °C`, c1, h - 20);
        } else {
          const tx = c1 + 32 - f * 24;
          ctx.fillStyle = '#f59e0b'; ctx.fillRect(tx, cy - 18, 10, 36);
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
          const p = (t * 1.1) % 1;
          ctx.beginPath();
          ctx.arc(c1 - 30 + p * Math.max(18, tx - (c1 - 30)), cy, 8 + p * 8, -0.7, 0.7);
          ctx.stroke();
          ctx.fillStyle = '#7dd3fc'; ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillText(`${Math.round(120 - f * 108)} cm`, c1, h - 20);
        }

        // --- Stage 2: Transducer (resistance / energy shift) ---
        const c2 = slotW * 1.5;
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(c2 - 34, cy - 22, 68, 44, 8); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = anMode === 'heat' ? '#fb923c' : (anMode === 'light' ? '#fde047' : '#38bdf8');
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const xx = c2 - 26 + (i / 24) * 52;
          const yy = cy + Math.sin(i * 0.9 - t * (3 + f * 5)) * (5 + f * 9);
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.stroke();
        ctx.fillStyle = '#7dd3fc'; ctx.font = '700 10px "JetBrains Mono", monospace';
        const rawUnit = anMode === 'light' ? `${(10 - f * 9.2).toFixed(1)} kΩ` : (anMode === 'heat' ? `${(f * 3300).toFixed(0)} mV` : `${Math.round(6000 - f * 5200)} µs`);
        ctx.fillText(rawUnit, c2, h - 20);

        // --- Stage 3: Signal Conditioning (Noisy → Clean Scaled Voltage) ---
        const c3 = slotW * 2.5;
        ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = -38; x <= -8; x += 3) {
          const yy = cy + Math.sin(x * 0.5 + t * 8) * 10 + Math.cos(x * 1.4 - t * 11) * 5;
          if (x === -38) ctx.moveTo(c3 + x, yy); else ctx.lineTo(c3 + x, yy);
        }
        ctx.stroke();
        // Op-amp triangle
        ctx.fillStyle = '#2e1065'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(c3 - 8, cy - 18); ctx.lineTo(c3 - 8, cy + 18); ctx.lineTo(c3 + 18, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 18; x <= 42; x += 3) {
          const yy = cy - (f - 0.5) * 20 + Math.sin(x * 0.25 - t * 4) * 2;
          if (x === 18) ctx.moveTo(c3 + x, yy); else ctx.lineTo(c3 + x, yy);
        }
        ctx.stroke();
        ctx.fillStyle = '#d8b4fe'; ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(`${volts} V clean`, c3, h - 20);

        // --- Stage 4: ADC / Digital Bits Streaming ---
        const c4 = slotW * 3.5;
        const bin = (adc >> 10).toString(2).padStart(6, '0');
        ctx.fillStyle = '#052e16'; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(c4 - 38, cy - 18, 76, 36, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4ade80'; ctx.font = '800 12px "JetBrains Mono", monospace';
        const scrollShift = Math.floor(t * 3) % bin.length;
        ctx.fillText(bin.slice(scrollShift) + bin.slice(0, scrollShift), c4, cy + 4);
        ctx.fillStyle = '#86efac'; ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(`ADC ${adc}`, c4, h - 20);

        // --- Stage 5: Your Code Decision + Indicator Output Lamp ---
        const c5 = slotW * 4.5;
        const lampGlow = triggered ? 0.55 + Math.sin(t * 6) * 0.2 : 0;
        if (lampGlow > 0) {
          const lg = ctx.createRadialGradient(c5, cy - 4, 4, c5, cy - 4, 28);
          lg.addColorStop(0, `rgba(74,222,128,${lampGlow})`);
          lg.addColorStop(1, 'rgba(34,197,94,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(c5, cy - 4, 28, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = triggered ? '#22c55e' : '#334155';
        ctx.strokeStyle = triggered ? '#bbf7d0' : '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c5, cy - 4, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = triggered ? '#052e16' : '#cbd5e1';
        ctx.font = '800 10px "JetBrains Mono", monospace';
        ctx.fillText(triggered ? 'ON' : 'OFF', c5, cy);
        ctx.fillStyle = triggered ? '#86efac' : '#94a3b8';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(triggered ? 'val >= 50%!' : 'val < 50%', c5, h - 20);

        if (!reduced) rafId = requestAnimationFrame(draw);
      };
      draw();
      addCleanup(() => { dead = true; cancelAnimationFrame(rafId); });
    }
    return;
  }

  /* ---- Slide 03: Signal Types & Oscilloscope ---- */
  if (slide.id === '03-signals') {
    const cvs = root.querySelector('#sig-scope');
    const lbl = root.querySelector('#sig-mode-lbl');
    let sigMode = 'digital';
    const notes = {
      digital: 'DIGITAL (0 / 1) — Clean HIGH/LOW pulses. Examples: PIR motion, IR obstacle, HC-SR04 echo.',
      analog:  'ANALOG (0–3.3V → 0–65535) — Smooth continuous voltage. Examples: LDR, MQ-135 AO, Soil probe.',
      i2c:     'I2C (SDA + SCL) — 2 wires share up to 127 devices by address! Examples: MPU-6050 (0x68), BMP280 (0x76).',
      spi:     'SPI (SCK / MOSI / MISO / CS) — Faster full-duplex bus for high-speed sensors & displays.',
      i2s:     'I2S (SCK / WS / SD) — 3-wire digital audio bus streaming crisp 24-bit L/R PCM samples with NO ADC! Example: INMP441 MEMS mic.',
    };
    root.querySelectorAll('[data-sig]').forEach((b) => b.addEventListener('click', () => {
      sigMode = b.dataset.sig;
      root.querySelectorAll('[data-sig]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(lbl, notes[sigMode]);
    }));
    if (cvs) addCleanup(startOscilloscope(cvs, () => ({ mode: sigMode })));
    return;
  }

  /* ---- Slide 14: Searchable Comparison Matrix ---- */
  if (slide.id === '14-matrix') {
    const tbody = root.querySelector('#matrix-tbody');
    const search = root.querySelector('#matrix-search');
    let fType = 'All';
    const render = () => {
      const q = (search?.value || '').trim().toLowerCase();
      const rows = SENSOR_LIST.filter((s) =>
        (fType === 'All' || s.signal.toLowerCase().includes(fType.toLowerCase()) || s.bus.toLowerCase().includes(fType.toLowerCase())) &&
        (!q || [s.name, s.full, s.signal, s.bus, s.bestFor, s.range].some((x) => x.toLowerCase().includes(q)))
      );
      tbody.innerHTML = rows.map((s) => {
        const slideIdx = 3 + SENSOR_LIST.findIndex((x) => x.id === s.id);
        return `<tr data-jump="${slideIdx}">
          <td><strong>${esc(s.name)}</strong><br><small style="color:#64748b;">${esc(s.full)}</small></td>
          <td>${esc(s.signal)}</td>
          <td>${esc(s.voltage)}</td>
          <td>${esc(s.bus)}</td>
          <td>${esc(s.range)}</td>
          <td>${esc(s.bestFor)}</td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" style="text-align:center;padding:18px;">No matching sensors.</td></tr>';
      tbody.querySelectorAll('[data-jump]').forEach((tr) => tr.addEventListener('click', () => router.goTo(parseInt(tr.dataset.jump, 10))));
    };
    root.querySelectorAll('[data-mf]').forEach((b) => b.addEventListener('click', () => {
      fType = b.dataset.mf;
      root.querySelectorAll('[data-mf]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    search?.addEventListener('input', render);
    render();
    return;
  }

  /* ---- Slides 04–13: Dedicated Interactive 3D Sensor Labs ---- */
  const sensor = SENSORS[slide.sensorId];
  const host = root.querySelector('#sensor-3d-host');
  if (!sensor || !host) return;

  let selectPin = () => {};
  const stage = mountSensorStage(host, {
    camPos: sensor.id === 'mpu6050' ? [0, 3.0, 5.2] : (sensor.id === 'ph' || sensor.id === 'gps' ? [0, 2.5, 8.2] : [0, 1.8, 6.2]),
    target: sensor.id === 'ph' ? [0, 0.25, 0] : [0, 0.1, 0],
    onPinSelect: (p) => selectPin(p),
  });
  addCleanup(() => stage.dispose());
  if (!stage.scene) return;
  selectPin = wirePins(root, sensor, stage, addCleanup);

  const codeEl = root.querySelector('#live-code');
  const readVal = root.querySelector('#read-val');
  const readSub = root.querySelector('#read-sub');
  const meter = root.querySelector('#read-meter');
  const liveChip = root.querySelector('#live-chip');

  if (sensor.id === 'hcsr04') {
    const api = buildHcsr04(stage.scene, stage.hotspots);
    const sIn = root.querySelector('#stim-dist');
    const update = () => {
      const cm = parseFloat(sIn.value);
      const us = Math.round((cm * 2) / 0.0343);
      api.setDistance(cm);
      setText(root.querySelector('#stim-dist-v'), `${cm} cm`);
      setText(readVal, `${cm.toFixed(1)} cm`);
      setText(readSub, `${(cm / 2.54).toFixed(1)} in · Echo: ${us} µs`);
      if (meter) meter.style.width = `${Math.min(100, (cm / 150) * 100)}%`;
      setText(codeEl, sensor.code(cm));
    };
    sIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'dht22') {
    const api = buildDht22(stage.scene, stage.hotspots);
    const tIn = root.querySelector('#stim-temp');
    const hIn = root.querySelector('#stim-hum');
    let cut = false;
    const update = () => {
      const t = parseFloat(tIn.value), rh = parseFloat(hIn.value);
      api.setEnv(t, rh);
      setText(root.querySelector('#stim-temp-v'), `${t}°C`);
      setText(root.querySelector('#stim-hum-v'), `${rh}%`);
      setText(readVal, `${t.toFixed(1)} °C`);
      setText(readSub, `${rh.toFixed(0)}% RH · ${(t * 9/5 + 32).toFixed(1)} °F`);
      if (meter) meter.style.width = `${Math.max(4, Math.min(100, ((t + 10) / 70) * 100))}%`;
      setText(codeEl, sensor.code(t, rh));
    };
    tIn?.addEventListener('input', update);
    hIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Shell: Cutaway' : 'Cutaway';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'pir') {
    const api = buildPir(stage.scene, stage.hotspots);
    let motion = true, cut = false;
    const update = () => {
      api.setMotion(motion);
      setText(readVal, motion ? 'HIGH (1)' : 'LOW (0)');
      setText(readSub, motion ? 'Warm body crossing Fresnel zones!' : 'No motion detected');
      if (meter) meter.style.width = motion ? '100%' : '8%';
      if (liveChip) { liveChip.textContent = motion ? 'MOTION!' : 'QUIET'; liveChip.className = `crt-chip ${motion ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(motion));
    };
    root.querySelector('#motion-btn')?.addEventListener('click', (e) => {
      motion = !motion;
      e.currentTarget.textContent = motion ? 'Walk Person: ON' : 'Walk Person: OFF';
      e.currentTarget.classList.toggle('is-active', motion);
      update();
    });
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Dome: Cutaway' : 'Cutaway Dome';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'ir') {
    const api = buildIr(stage.scene, stage.hotspots);
    const dIn = root.querySelector('#stim-ir');
    const update = () => {
      const cm = parseFloat(dIn.value);
      const hit = cm <= 16;
      api.setDistance(cm);
      setText(root.querySelector('#stim-ir-v'), `${cm} cm`);
      setText(readVal, hit ? 'OUT = 0 (HIT)' : 'OUT = 1 (CLEAR)');
      setText(readSub, hit ? 'Active-LOW! IR beam reflected back.' : 'No reflection within threshold');
      if (meter) meter.style.width = `${Math.max(5, 100 - (cm / 40) * 100)}%`;
      if (liveChip) { liveChip.textContent = hit ? 'BLOCKED!' : 'CLEAR'; liveChip.className = `crt-chip ${hit ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(hit));
    };
    dIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'ldr') {
    const api = buildLdr(stage.scene, stage.hotspots);
    const lIn = root.querySelector('#stim-lux');
    const update = () => {
      const pct = parseInt(lIn.value, 10);
      const adc = Math.round((pct / 100) * 65535);
      api.setLux(pct);
      setText(root.querySelector('#stim-lux-v'), `${pct}%`);
      setText(readVal, `${pct}% Light`);
      setText(readSub, `ADC: ${adc} · ${(pct / 100 * 3.3).toFixed(2)} V`);
      if (meter) meter.style.width = `${pct}%`;
      if (liveChip) { liveChip.textContent = pct < 30 ? 'NIGHT MODE' : 'DAYLIGHT'; liveChip.className = `crt-chip ${pct < 30 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(pct, adc));
    };
    lIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'mq2') {
    const api = buildMq2(stage.scene, stage.hotspots);
    const gIn = root.querySelector('#stim-gas');
    let cut = false;
    const update = () => {
      const ppm = parseInt(gIn.value, 10);
      const alarm = ppm >= 400;
      api.setGas(ppm);
      setText(root.querySelector('#stim-gas-v'), `${ppm} ppm`);
      setText(readVal, `${ppm} ppm`);
      setText(readSub, alarm ? 'POOR AIR! Exceeds threshold (400 ppm)' : 'Air quality normal');
      if (meter) meter.style.width = `${Math.min(100, (ppm / 1000) * 100)}%`;
      if (liveChip) { liveChip.textContent = alarm ? 'POOR AIR!' : 'CLEAN AIR'; liveChip.className = `crt-chip ${alarm ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(ppm, alarm));
    };
    gIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Cap: Cutaway' : 'Cutaway Cap';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'soil') {
    const api = buildSoil(stage.scene, stage.hotspots);
    const sIn = root.querySelector('#stim-soil');
    const update = () => {
      const pct = parseInt(sIn.value, 10);
      const adc = Math.round(((100 - pct) / 100) * 52000 + 11000);
      api.setMoisture(pct);
      setText(root.querySelector('#stim-soil-v'), `${pct}%`);
      setText(readVal, `${pct}% Wet`);
      setText(readSub, pct < 30 ? 'DRY! Turn pump ON · ADC ' + adc : 'Healthy soil · ADC ' + adc);
      if (meter) meter.style.width = `${pct}%`;
      if (liveChip) { liveChip.textContent = pct < 30 ? 'WATER ME!' : 'MOIST OK'; liveChip.className = `crt-chip ${pct < 30 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(pct, adc));
    };
    sIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'mpu6050') {
    const api = buildMpu6050(stage.scene, stage.hotspots);
    const pIn = root.querySelector('#stim-p');
    const rIn = root.querySelector('#stim-r');
    const yIn = root.querySelector('#stim-y');
    const update = () => {
      const p = parseInt(pIn.value, 10), r = parseInt(rIn.value, 10), y = parseInt(yIn.value, 10);
      api.setAngles(p, r, y);
      setText(root.querySelector('#stim-p-v'), `${p}°`);
      setText(root.querySelector('#stim-r-v'), `${r}°`);
      setText(root.querySelector('#stim-y-v'), `${y}°`);
      const ax = Math.sin(THREE.MathUtils.degToRad(r)).toFixed(2);
      const ay = Math.sin(THREE.MathUtils.degToRad(p)).toFixed(2);
      const az = Math.cos(THREE.MathUtils.degToRad(Math.max(Math.abs(p), Math.abs(r)))).toFixed(2);
      setText(readVal, `P:${p}° R:${r}°`);
      setText(readSub, `ax:${ax}g · ay:${ay}g · az:${az}g · Yaw:${y}°`);
      if (meter) meter.style.width = `${Math.min(100, (Math.abs(p) + Math.abs(r)) * 1.1 + 8)}%`;
      setText(codeEl, sensor.code(p, r, y));
    };
    [pIn, rIn, yIn].forEach((x) => x?.addEventListener('input', update));
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'bmp280') {
    const api = buildBmp280(stage.scene, stage.hotspots);
    const aIn = root.querySelector('#stim-alt');
    const update = () => {
      const alt = parseInt(aIn.value, 10);
      const hpa = 1013.25 * Math.pow(1 - 2.25577e-5 * alt, 5.25588);
      api.setAltitude(alt);
      setText(root.querySelector('#stim-alt-v'), `${alt} m`);
      setText(readVal, `${hpa.toFixed(1)} hPa`);
      setText(readSub, `Altitude: ${alt} m · ${alt > 1800 ? 'Thin mountain air' : (alt > 400 ? 'Plateau' : 'Near sea level')}`);
      if (meter) meter.style.width = `${Math.min(100, (alt / 4000) * 100)}%`;
      setText(codeEl, sensor.code(alt, hpa));
    };
    aIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'sound') {
    const api = buildSound(stage.scene, stage.hotspots);
    const scope = root.querySelector('#sound-scope');
    let peak = 0.12;
    const update = () => {
      setText(readVal, `${Math.round(peak * 100)} dB-sim`);
      setText(readSub, peak > 0.55 ? 'DO = HIGH! Clap / tap triggered!' : 'Quiet room ambient');
      if (meter) meter.style.width = `${Math.min(100, peak * 100)}%`;
      if (liveChip) { liveChip.textContent = peak > 0.55 ? 'SPIKE!' : 'QUIET'; liveChip.className = `crt-chip ${peak > 0.55 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(peak));
    };
    root.querySelector('#clap-btn')?.addEventListener('click', () => {
      peak = 0.98; api.clap(); update();
    });
    if (scope) addCleanup(startOscilloscope(scope, () => ({ mode: 'sound', level: peak })));
    stage.setTick((t, dt) => {
      api.tick(t, dt);
      if (peak > 0.12) { peak = Math.max(0.12, peak - dt * 0.75); update(); }
    });
    update();
  } else if (sensor.id === 'paj7620') {
    const api = buildPaj7620(stage.scene, stage.hotspots);
    const meta = {
      up: ['UP ↑', '0x04'], down: ['DOWN ↓', '0x08'], left: ['LEFT ←', '0x01'],
      right: ['RIGHT →', '0x02'], forward: ['FORWARD ↗', '0x10'], back: ['BACKWARD ↙', '0x20'],
      cw: ['CLOCKWISE ↻', '0x40'], ccw: ['COUNTER-CW ↺', '0x80'], wave: ['WAVE 👋', '0x01 (reg 0x44)'],
    };
    const show = (key) => {
      const [label, hex] = meta[key] || meta.right;
      api.setGesture(key);
      root.querySelectorAll('[data-gest]').forEach((b) => b.classList.toggle('is-active', b.dataset.gest === key));
      setText(readVal, label);
      setText(readSub, `Code: ${hex} · Touchless I2C event`);
      if (liveChip) liveChip.textContent = label;
      if (meter) meter.style.width = '88%';
      setText(codeEl, sensor.code(label, hex.split(' ')[0]));
    };
    root.querySelectorAll('[data-gest]').forEach((b) => b.addEventListener('click', () => show(b.dataset.gest)));
    stage.setTick(api.tick);
    show('right');
  } else if (sensor.id === 'ds18b20') {
    const api = buildDs18b20(stage.scene, stage.hotspots);
    const tIn = root.querySelector('#stim-dtemp');
    let cut = false;
    const update = () => {
      const c = parseFloat(tIn.value);
      api.setTemp(c);
      setText(root.querySelector('#stim-dtemp-v'), `${c}°C`);
      setText(readVal, `${c.toFixed(1)} °C`);
      setText(readSub, `${(c * 9 / 5 + 32).toFixed(1)} °F · ${c <= 0 ? 'Freezing!' : (c >= 75 ? 'Boiling zone!' : 'Normal range')}`);
      if (meter) meter.style.width = `${Math.max(4, Math.min(100, ((c + 55) / 180) * 100))}%`;
      if (liveChip) { liveChip.textContent = c >= 60 ? 'HOT!' : (c <= 5 ? 'COLD!' : '1-WIRE OK'); liveChip.className = `crt-chip ${c >= 60 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(c));
    };
    tIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Probe: Cutaway' : 'Cutaway Probe';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'flex') {
    const api = buildFlex(stage.scene, stage.hotspots);
    const bIn = root.querySelector('#stim-bend');
    const update = () => {
      const deg = parseInt(bIn.value, 10);
      const kohm = 10 + (deg / 170) * 35; // ~10k flat -> ~45k bent
      const vOut = 3.3 * (10 / (kohm + 10)); // 10k pull-down divider
      const adc = Math.round((vOut / 3.3) * 65535);
      api.setBend(deg);
      setText(root.querySelector('#stim-bend-v'), `${deg}°`);
      setText(readVal, `${deg}° Bend`);
      setText(readSub, `${kohm.toFixed(1)} kΩ · ${vOut.toFixed(2)} V · ADC ${adc}`);
      if (meter) meter.style.width = `${Math.max(4, (deg / 170) * 100)}%`;
      if (liveChip) { liveChip.textContent = deg > 90 ? 'SHARP BEND' : (deg > 25 ? 'BENDING' : 'FLAT'); liveChip.className = `crt-chip ${deg > 90 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(deg, kohm, adc));
    };
    bIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'vl53l0x') {
    const api = buildVl53l0x(stage.scene, stage.hotspots);
    const dIn = root.querySelector('#stim-tof');
    const update = () => {
      const mm = parseInt(dIn.value, 10);
      const ns = (mm * 2 * 1e-3) / 0.299792458; // round-trip nanoseconds!
      api.setDistanceMm(mm);
      setText(root.querySelector('#stim-tof-v'), `${mm} mm`);
      setText(readVal, `${mm} mm`);
      setText(readSub, `${(mm / 10).toFixed(1)} cm · Round-trip: ${ns.toFixed(2)} ns`);
      if (meter) meter.style.width = `${Math.max(3, (mm / 2000) * 100)}%`;
      if (liveChip) { liveChip.textContent = mm < 150 ? 'CLOSE!' : 'LOCKED'; liveChip.className = `crt-chip ${mm < 150 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(mm, ns));
    };
    dIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'tcs3200') {
    const api = buildTcs3200(stage.scene, stage.hotspots);
    const swatches = {
      red: ['Red', '#ef4444', 239, 68, 68],
      orange: ['Orange', '#f97316', 249, 115, 22],
      yellow: ['Yellow', '#facc15', 250, 204, 21],
      green: ['Green', '#22c55e', 34, 197, 94],
      cyan: ['Cyan', '#06b6d4', 6, 182, 212],
      blue: ['Blue', '#3b82f6', 59, 130, 246],
      purple: ['Purple', '#a855f7', 168, 85, 247],
      white: ['White', '#f8fafc', 248, 250, 252],
    };
    const showColor = (key) => {
      const [name, hex, r, g, b] = swatches[key] || swatches.red;
      api.setColor(hex);
      root.querySelectorAll('[data-sw]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.sw === key));
      setText(readVal, `${name} · ${hex.toUpperCase()}`);
      setText(readSub, `R:${r}  G:${g}  B:${b} · OUT ≈ ${Math.round((r + g + b) * 42)} Hz`);
      if (liveChip) { liveChip.textContent = name.toUpperCase(); liveChip.style.background = hex; liveChip.style.color = (key === 'yellow' || key === 'white' || key === 'cyan') ? '#18181b' : '#ffffff'; }
      if (meter) meter.style.width = `${Math.round(((r + g + b) / 765) * 100)}%`;
      setText(codeEl, sensor.code(name, r, g, b));
    };
    root.querySelectorAll('[data-sw]').forEach((b) => b.addEventListener('click', () => showColor(b.dataset.sw)));
    stage.setTick(api.tick);
    showColor('red');
  } else if (sensor.id === 'rain') {
    const api = buildRain(stage.scene, stage.hotspots);
    const rIn = root.querySelector('#stim-rain');
    const update = () => {
      const pct = parseInt(rIn.value, 10);
      const adc = Math.round(((100 - pct) / 100) * 51000 + 12000); // wet bridges traces -> lower ADC!
      api.setRain(pct);
      setText(root.querySelector('#stim-rain-v'), `${pct}%`);
      setText(readVal, pct === 0 ? 'DRY (0%)' : `${pct}% Rain`);
      setText(readSub, `${pct >= 35 ? 'DO = LOW (WET!)' : 'Clear weather'} · ADC ≈ ${adc}`);
      if (meter) meter.style.width = `${pct}%`;
      if (liveChip) { liveChip.textContent = pct >= 35 ? 'RAINING!' : 'DRY PLATE'; liveChip.className = `crt-chip ${pct >= 35 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(pct, adc));
    };
    rIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'flame') {
    const api = buildFlame(stage.scene, stage.hotspots);
    const fIn = root.querySelector('#stim-flame');
    const update = () => {
      const cm = parseInt(fIn.value, 10);
      const fire = cm <= 45;
      api.setDistance(cm);
      setText(root.querySelector('#stim-flame-v'), `${cm} cm`);
      setText(readVal, fire ? 'DO = 0 (FIRE!)' : 'DO = 1 (SAFE)');
      setText(readSub, fire ? `Candle at ${cm} cm · 760–1100 nm IR locked!` : `No flame within threshold (${cm} cm)`);
      if (meter) meter.style.width = `${Math.max(5, 100 - cm)}%`;
      if (liveChip) { liveChip.textContent = fire ? 'FIRE ALERT!' : 'SAFE'; liveChip.className = `crt-chip ${fire ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(cm, fire));
    };
    fIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'inmp441') {
    const api = buildInmp441(stage.scene, stage.hotspots);
    const scope = root.querySelector('#inmp-scope');
    let lvl = 0.25;
    let mode = 'Voice';
    const show = () => {
      const db = Math.round(-60 + lvl * 56);
      setText(readVal, `${db} dBFS`);
      setText(readSub, `${mode} stream · 16 kHz / 24-bit I2S`);
      if (meter) meter.style.width = `${Math.min(100, lvl * 100)}%`;
      if (liveChip) { liveChip.textContent = mode.toUpperCase(); liveChip.className = `crt-chip ${lvl > 0.7 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(mode, db));
    };
    root.querySelector('#mic-voice')?.addEventListener('click', () => { mode = 'Voice'; lvl = 0.68; api.pulse(0.75); show(); });
    root.querySelector('#mic-clap')?.addEventListener('click', () => { mode = 'Clap Peak'; lvl = 0.98; api.pulse(1.0); show(); });
    root.querySelector('#mic-quiet')?.addEventListener('click', () => { mode = 'Quiet'; lvl = 0.1; api.setQuiet(); show(); });
    if (scope) addCleanup(startOscilloscope(scope, () => ({ mode: 'sound', level: lvl })));
    stage.setTick((t, dt, reduced) => {
      api.tick(t, dt, reduced);
      if (lvl > 0.12 && mode === 'Clap Peak') { lvl = Math.max(0.18, lvl - dt * 0.65); show(); }
    });
    show();
  } else if (sensor.id === 'hall') {
    const api = buildHall(stage.scene, stage.hotspots);
    const mIn = root.querySelector('#stim-mag');
    const update = () => {
      const mm = parseInt(mIn.value, 10);
      const trig = mm <= 10;
      api.setDistanceMm(mm);
      setText(root.querySelector('#stim-mag-v'), `${mm} mm`);
      setText(readVal, trig ? 'OUT = 0 (MAGNET!)' : 'OUT = 1 (CLEAR)');
      setText(readSub, trig ? `Magnet at ${mm} mm · NPN triggered!` : `Move magnet within 10 mm (${mm} mm)`);
      if (meter) meter.style.width = `${Math.max(5, 100 - (mm / 30) * 100)}%`;
      if (liveChip) { liveChip.textContent = trig ? 'MAGNET!' : 'NO FIELD'; liveChip.className = `crt-chip ${trig ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(mm, trig));
    };
    mIn?.addEventListener('input', update);
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'flow') {
    const api = buildFlow(stage.scene, stage.hotspots);
    const fIn = root.querySelector('#stim-flow');
    let cut = false;
    const update = () => {
      const lpm = parseFloat(fIn.value);
      const hz = lpm * 7.5;
      api.setFlow(lpm);
      setText(root.querySelector('#stim-flow-v'), `${lpm} L/min`);
      setText(readVal, `${lpm.toFixed(1)} L/min`);
      setText(readSub, `${hz.toFixed(1)} Hz pulse train · ≈ ${(lpm / 60).toFixed(2)} L/sec`);
      if (meter) meter.style.width = `${Math.max(0, (lpm / 30) * 100)}%`;
      if (liveChip) { liveChip.textContent = lpm === 0 ? 'NO FLOW' : (lpm > 20 ? 'HIGH FLOW!' : 'FLOWING'); liveChip.className = `crt-chip ${lpm > 20 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(lpm, hz));
    };
    fIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Chamber: Cutaway' : 'Cutaway Chamber';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'water') {
    const api = buildWaterLevel(stage.scene, stage.hotspots);
    const wIn = root.querySelector('#stim-wlev');
    let cut = false;
    const update = () => {
      const pct = parseInt(wIn.value, 10);
      const full = pct >= 65;
      api.setLevel(pct);
      setText(root.querySelector('#stim-wlev-v'), `${pct}%`);
      setText(readVal, full ? 'CLOSED (FULL!)' : 'OPEN (LOW)');
      setText(readSub, full ? `Tank at ${pct}% · Reed switch triggered!` : `Tank at ${pct}% · Trigger threshold ≥ 65%`);
      if (meter) meter.style.width = `${pct}%`;
      if (liveChip) { liveChip.textContent = full ? 'TANK FULL!' : 'FILLING'; liveChip.className = `crt-chip ${full ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(pct, full));
    };
    wIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Float: Cutaway' : 'Cutaway Float';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'ph') {
    const api = buildPh(stage.scene, stage.hotspots);
    const pIn = root.querySelector('#stim-ph');
    const example = (p) => p < 2.5 ? 'Battery / Lemon juice' : (p < 5.5 ? 'Vinegar / Coffee' : (p < 6.6 ? 'Milk / Rainwater' : (p <= 7.4 ? 'Pure Neutral Water' : (p < 9.5 ? 'Baking Soda / Sea' : (p < 12 ? 'Soap / Ammonia' : 'Bleach / Drain Cleaner')))));
    const update = () => {
      const ph = parseFloat(pIn.value);
      const v = THREE.MathUtils.clamp(2.50 - (ph - 7.0) * 0.18, 0.2, 4.8);
      api.setPh(ph);
      setText(root.querySelector('#stim-ph-v'), `pH ${ph.toFixed(1)}`);
      setText(readVal, `pH ${ph.toFixed(1)}`);
      setText(readSub, `${example(ph)} · ≈ ${v.toFixed(2)} V`);
      if (meter) meter.style.width = `${(ph / 14) * 100}%`;
      if (liveChip) {
        liveChip.textContent = ph < 6.5 ? 'ACIDIC' : (ph > 7.5 ? 'ALKALINE' : 'NEUTRAL');
        liveChip.className = `crt-chip ${ph < 5 || ph > 9 ? 'is-alert' : 'is-live'}`;
      }
      setText(codeEl, sensor.code(ph, v));
    };
    pIn?.addEventListener('input', update);
    root.querySelectorAll('[data-ph]').forEach((b) => b.addEventListener('click', () => {
      pIn.value = b.dataset.ph;
      root.querySelectorAll('[data-ph]').forEach((x) => x.classList.toggle('is-active', x === b));
      update();
    }));
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'gps') {
    const api = buildGps(stage.scene, stage.hotspots);
    const states = {
      0: [0, 'SEARCHING', '0 Sats · No Fix', '$GPGGA,000000,,,,,0,00,,,M,,M,,*66', 12, 'is-alert'],
      1: [1, '2D FIX', '20.2961° N, 85.8245° E · 3 Sats', '$GPGGA,123519,2017.76,N,08549.47,E,1,03,2.4,,M,,*44', 52, 'is-live'],
      2: [2, '3D LOCK', '20.2961° N, 85.8245° E · Alt 45m', '$GPGGA,123519,2017.76,N,08549.47,E,1,07,0.9,45.2,M,,*7A', 95, 'is-live'],
    };
    const showFix = (k) => {
      const [lvl, chip, val, nmea, pct, cls] = states[k];
      api.setFix(lvl);
      root.querySelectorAll('[data-fix]').forEach((b) => b.classList.toggle('is-active', parseInt(b.dataset.fix, 10) === lvl));
      setText(readVal, chip);
      setText(readSub, val);
      if (meter) meter.style.width = `${pct}%`;
      if (liveChip) { liveChip.textContent = chip; liveChip.className = `crt-chip ${cls}`; }
      setText(codeEl, sensor.code(nmea, lvl === 2 ? 7 : (lvl === 1 ? 3 : 0)));
    };
    root.querySelectorAll('[data-fix]').forEach((b) => b.addEventListener('click', () => showFix(parseInt(b.dataset.fix, 10))));
    stage.setTick(api.tick);
    showFix(2);
  } else if (sensor.id === 'dust') {
    const api = buildDust(stage.scene, stage.hotspots);
    const dIn = root.querySelector('#stim-dust');
    let cut = false;
    const update = () => {
      const ug = parseInt(dIn.value, 10);
      const v = THREE.MathUtils.clamp(0.6 + (ug / 500) * 3.0, 0.5, 3.6);
      const cat = ug < 50 ? 'GOOD AIR' : (ug < 150 ? 'MODERATE' : (ug < 300 ? 'UNHEALTHY' : 'HAZARDOUS!'));
      api.setDust(ug);
      setText(root.querySelector('#stim-dust-v'), `${ug} µg/m³`);
      setText(readVal, `${ug} µg/m³`);
      setText(readSub, `${cat} · Vo ≈ ${v.toFixed(2)} V`);
      if (meter) meter.style.width = `${Math.max(4, (ug / 500) * 100)}%`;
      if (liveChip) { liveChip.textContent = cat; liveChip.className = `crt-chip ${ug >= 150 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(ug, v));
    };
    dIn?.addEventListener('input', update);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Shield: Cutaway' : 'Cutaway Shield';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'touch') {
    const api = buildTouch(stage.scene, stage.hotspots);
    let mode = 'Momentary';
    let latched = false;
    let touching = false;
    const render = () => {
      const on = mode === 'Toggle' ? latched : touching;
      api.setTouch(touching, on);
      setText(readVal, on ? 'I/O = 1 (ON!)' : 'I/O = 0 (IDLE)');
      setText(readSub, `${mode} mode · ${on ? 'Capacitive shift detected!' : 'Waiting for finger touch'}`);
      if (meter) meter.style.width = on ? '100%' : '8%';
      if (liveChip) { liveChip.textContent = on ? 'TOUCHED!' : 'IDLE'; liveChip.className = `crt-chip ${on ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(mode, on));
    };
    const padBtn = root.querySelector('#touch-btn');
    padBtn?.addEventListener('pointerdown', () => {
      touching = true;
      if (mode === 'Toggle') latched = !latched;
      render();
    });
    const release = () => { if (touching) { touching = false; render(); } };
    padBtn?.addEventListener('pointerup', release);
    padBtn?.addEventListener('pointerleave', release);
    root.querySelector('#mode-btn')?.addEventListener('click', (e) => {
      mode = mode === 'Momentary' ? 'Toggle' : 'Momentary';
      latched = false;
      e.currentTarget.textContent = `Jumper B: ${mode}`;
      e.currentTarget.classList.toggle('is-active', mode === 'Toggle');
      render();
    });
    stage.setTick(api.tick);
    render();
  } else if (sensor.id === 'tilt') {
    const api = buildTilt(stage.scene, stage.hotspots);
    const tIn = root.querySelector('#stim-tilt');
    let cut = false;
    const update = () => {
      const deg = parseInt(tIn.value, 10);
      const tilted = deg >= 15;
      api.setTilt(deg);
      setText(root.querySelector('#stim-tilt-v'), `${deg}°`);
      setText(readVal, tilted ? 'DO = 0 (TILTED!)' : 'DO = 1 (LEVEL)');
      setText(readSub, tilted ? `Balls bridging pins at ${deg}° · Triggered!` : `Balls rolled away (${deg}°) · Tilt ≥ +15° to close`);
      if (meter) meter.style.width = `${Math.max(4, Math.min(100, ((deg + 60) / 120) * 100))}%`;
      if (liveChip) { liveChip.textContent = tilted ? 'TILTED!' : 'LEVEL'; liveChip.className = `crt-chip ${tilted ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(deg, tilted));
    };
    tIn?.addEventListener('input', update);
    root.querySelector('#lvl-btn')?.addEventListener('click', () => { tIn.value = '0'; update(); });
    root.querySelector('#tilt-btn')?.addEventListener('click', () => { tIn.value = '45'; update(); });
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Tube: Cutaway' : 'Cutaway Tube';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'ecg') {
    const api = buildEcg(stage.scene, stage.hotspots);
    const bIn = root.querySelector('#stim-bpm');
    const scope = root.querySelector('#ecg-scope');
    let leadOff = false;
    let bpm = parseInt(bIn?.value || '72', 10);
    const update = () => {
      bpm = parseInt(bIn.value, 10);
      api.setEcg(bpm, leadOff);
      setText(root.querySelector('#stim-bpm-v'), `${bpm} BPM`);
      const zone = bpm < 60 ? 'BRADY / REST' : (bpm <= 100 ? 'NORMAL REST' : (bpm <= 135 ? 'ACTIVE / CARDIO' : 'HIGH EXERTION!'));
      setText(readVal, leadOff ? 'LEAD OFF!' : `${bpm} BPM`);
      setText(readSub, leadOff ? 'LO+ / LO- = HIGH · Re-attach RA pad!' : `${zone} · ${(60 / bpm * 1000).toFixed(0)} ms beat interval`);
      if (meter) meter.style.width = leadOff ? '100%' : `${Math.max(5, Math.min(100, ((bpm - 40) / 140) * 100))}%`;
      if (liveChip) { liveChip.textContent = leadOff ? 'LEAD OFF!' : `${bpm} BPM`; liveChip.className = `crt-chip ${leadOff || bpm > 135 ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(bpm, leadOff));
    };
    bIn?.addEventListener('input', () => { leadOff = false; root.querySelector('#leadoff-btn')?.classList.remove('is-active'); update(); });
    root.querySelectorAll('[data-bpm]').forEach((b) => b.addEventListener('click', () => {
      leadOff = false;
      root.querySelector('#leadoff-btn')?.classList.remove('is-active');
      bIn.value = b.dataset.bpm;
      update();
    }));
    root.querySelector('#leadoff-btn')?.addEventListener('click', (e) => {
      leadOff = !leadOff;
      e.currentTarget.classList.toggle('is-active', leadOff);
      e.currentTarget.textContent = leadOff ? 'Re-Attach Pad' : 'Lead-Off Test';
      update();
    });
    if (scope) addCleanup(startOscilloscope(scope, () => ({ mode: 'ecg', bpm, leadOff })));
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'piezo') {
    const api = buildPiezo(stage.scene, stage.hotspots);
    const fIn = root.querySelector('#stim-piezo');
    const scope = root.querySelector('#piezo-scope');
    let impulse = 0.04;
    const render = () => {
      const v = Math.min(3.3, impulse * 3.3);
      const raw = Math.round((v / 3.3) * 65535);
      const hit = impulse > 0.25;
      setText(readVal, `${v.toFixed(2)} V`);
      setText(readSub, hit ? `KNOCK / FORCE SPIKE! ADC ≈ ${raw}` : `Idle (1MΩ bleed keeping baseline near 0 V)`);
      if (meter) meter.style.width = `${Math.max(3, Math.min(100, impulse * 100))}%`;
      if (liveChip) { liveChip.textContent = hit ? 'SPIKE!' : 'IDLE'; liveChip.className = `crt-chip ${hit ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(v, raw));
    };
    const trigger = (pwr) => {
      impulse = pwr;
      api.strike(pwr);
      if (fIn) { fIn.value = String(Math.round(pwr * 100)); setText(root.querySelector('#stim-piezo-v'), `${Math.round(pwr * 100)}%`); }
      render();
    };
    root.querySelector('#tap-btn')?.addEventListener('click', () => trigger(0.55));
    root.querySelector('#knock-btn')?.addEventListener('click', () => trigger(1.0));
    fIn?.addEventListener('input', () => {
      const pct = parseInt(fIn.value, 10);
      impulse = pct / 100;
      api.setForce(pct);
      setText(root.querySelector('#stim-piezo-v'), `${pct}%`);
      render();
    });
    if (scope) addCleanup(startOscilloscope(scope, () => ({ mode: 'piezo', impulse })));
    stage.setTick((t, dt, reduced) => {
      api.tick(t, dt, reduced);
      if (impulse > 0.04 && parseInt(fIn?.value || '0', 10) === 0) {
        impulse = Math.max(0.04, impulse - dt * 0.9);
        render();
      } else if (impulse > 0.04) {
        impulse = Math.max(0.04, impulse - dt * 0.72);
        if (fIn && impulse < 0.06) { fIn.value = '0'; setText(root.querySelector('#stim-piezo-v'), '0%'); }
        render();
      }
    });
    render();
  } else if (sensor.id === 'voltage') {
    const api = buildVoltage(stage.scene, stage.hotspots);
    const vIn = root.querySelector('#stim-volt');
    const update = () => {
      const vin = parseFloat(vIn.value);
      const vout = vin / 5.0;
      const unsafePico = vin > 16.5;
      api.setVoltage(vin);
      setText(root.querySelector('#stim-volt-v'), `${vin.toFixed(1)} V`);
      setText(readVal, `${vin.toFixed(1)} V → ${vout.toFixed(2)} V`);
      setText(readSub, unsafePico ? `OVER 3.3V! (${vout.toFixed(2)} V exceeds Pico ADC limit!)` : `5:1 Divider (30kΩ / 7.5kΩ) · Safe for Pico 2 W`);
      if (meter) meter.style.width = `${Math.max(2, (vin / 25) * 100)}%`;
      if (liveChip) { liveChip.textContent = unsafePico ? 'OVER 3.3V!' : `${vout.toFixed(2)}V OUT`; liveChip.className = `crt-chip ${unsafePico ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(vin, vout));
    };
    vIn?.addEventListener('input', update);
    root.querySelectorAll('[data-volt]').forEach((b) => b.addEventListener('click', () => {
      vIn.value = b.dataset.volt;
      update();
    }));
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'current') {
    const api = buildCurrent(stage.scene, stage.hotspots);
    const aIn = root.querySelector('#stim-curr');
    const update = () => {
      const a = parseFloat(aIn.value);
      const vout = 2.50 + a * 0.066;
      const hi = Math.abs(a) > 20;
      api.setAmps(a);
      setText(root.querySelector('#stim-curr-v'), `${a >= 0 ? '+' : ''}${a.toFixed(1)} A`);
      setText(readVal, `${a >= 0 ? '+' : ''}${a.toFixed(1)} A → ${vout.toFixed(2)} V`);
      setText(readSub, hi ? `HIGH CURRENT! (${Math.abs(a).toFixed(1)} A) · 66 mV/A` : (Math.abs(a) < 0.2 ? 'Zero-current bias midpoint (2.50 V)' : `${a > 0 ? 'Forward' : 'Reverse'} flow · 66 mV/A`));
      if (meter) meter.style.width = `${Math.max(2, Math.min(100, ((a + 30) / 60) * 100))}%`;
      if (liveChip) { liveChip.textContent = hi ? 'HIGH AMP!' : `${a >= 0 ? '+' : ''}${a.toFixed(1)} A`; liveChip.className = `crt-chip ${hi ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(a, vout));
    };
    aIn?.addEventListener('input', update);
    root.querySelectorAll('[data-amps]').forEach((b) => b.addEventListener('click', () => {
      aIn.value = b.dataset.amps;
      update();
    }));
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'pot') {
    const api = buildPot(stage.scene, stage.hotspots);
    const pIn = root.querySelector('#stim-pot');
    let cut = false;
    const update = () => {
      const pct = parseInt(pIn.value, 10);
      const v = (pct / 100) * 3.3;
      const raw = Math.round((pct / 100) * 65535);
      const rLow = (pct / 100) * 10;
      const rHigh = 10 - rLow;
      api.setPct(pct);
      setText(root.querySelector('#stim-pot-v'), `${pct}%`);
      setText(readVal, `${v.toFixed(2)} V (${pct}%)`);
      setText(readSub, `R1=${rHigh.toFixed(1)}kΩ · R2=${rLow.toFixed(1)}kΩ · ADC ${raw}`);
      if (meter) meter.style.width = `${Math.max(2, pct)}%`;
      if (liveChip) { liveChip.textContent = `${Math.round(-135 + pct * 2.7)}°`; liveChip.className = 'crt-chip is-live'; }
      setText(codeEl, sensor.code(pct, raw, v));
    };
    pIn?.addEventListener('input', update);
    root.querySelectorAll('[data-pot]').forEach((b) => b.addEventListener('click', () => {
      pIn.value = b.dataset.pot; update();
    }));
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Housing: Cutaway' : 'Cutaway Housing';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'joystick') {
    const api = buildJoystick(stage.scene, stage.hotspots);
    const xIn = root.querySelector('#stim-jx');
    const yIn = root.querySelector('#stim-jy');
    const dot = root.querySelector('#joy-dot');
    let pressed = false;
    let cut = false;
    const update = () => {
      const x = parseInt(xIn?.value || '0', 10);
      const y = parseInt(yIn?.value || '0', 10);
      const rx = Math.round(((x + 100) / 200) * 65535);
      const ry = Math.round(((y + 100) / 200) * 65535);
      api.setAxes(x / 100, y / 100, pressed);
      setText(root.querySelector('#stim-jx-v'), `${x}%`);
      setText(root.querySelector('#stim-jy-v'), `${y}%`);
      setText(readVal, `X:${x}% · Y:${y}%`);
      setText(readSub, `VRx=${rx} · VRy=${ry} · SW=${pressed ? '0 (PRESSED!)' : '1 (OPEN)'}`);
      if (dot) {
        dot.style.left = `${50 + x * 0.42}%`;
        dot.style.top = `${50 - y * 0.42}%`;
        dot.style.background = pressed ? '#ef4444' : '#f59e0b';
      }
      if (liveChip) { liveChip.textContent = pressed ? 'CLICKED!' : (Math.abs(x) < 10 && Math.abs(y) < 10 ? 'CENTER' : 'MOVING'); liveChip.className = `crt-chip ${pressed ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(rx, ry, pressed));
    };
    xIn?.addEventListener('input', update);
    yIn?.addEventListener('input', update);
    root.querySelector('#center-btn')?.addEventListener('click', () => { xIn.value = '0'; yIn.value = '0'; update(); });
    const swBtn = root.querySelector('#sw-btn');
    swBtn?.addEventListener('pointerdown', () => { pressed = true; update(); });
    const rel = () => { if (pressed) { pressed = false; update(); } };
    swBtn?.addEventListener('pointerup', rel);
    swBtn?.addEventListener('pointerleave', rel);
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Cap: Cutaway' : 'Cutaway Cap';
    });
    stage.setTick(api.tick);
    update();
  } else if (sensor.id === 'button') {
    const api = buildButton(stage.scene, stage.hotspots);
    let down = false;
    let count = 0;
    let cut = false;
    const render = () => {
      api.setPressed(down);
      setText(readVal, down ? 'GPIO = 0 (CLOSED!)' : 'GPIO = 1 (OPEN)');
      setText(readSub, down ? `Snap dome flattened · Presses: ${count}` : `PULL_UP keeps pin HIGH · Presses: ${count}`);
      if (meter) meter.style.width = down ? '100%' : '8%';
      if (liveChip) { liveChip.textContent = down ? 'PRESSED!' : 'OPEN'; liveChip.className = `crt-chip ${down ? 'is-alert' : 'is-live'}`; }
      setText(codeEl, sensor.code(down, count));
    };
    const btn = root.querySelector('#press-btn');
    btn?.addEventListener('pointerdown', () => { down = true; count += 1; render(); });
    const rel = () => { if (down) { down = false; render(); } };
    btn?.addEventListener('pointerup', rel);
    btn?.addEventListener('pointerleave', rel);
    root.querySelector('#clr-cnt-btn')?.addEventListener('click', () => { count = 0; render(); });
    root.querySelector('#cutaway-btn')?.addEventListener('click', (e) => {
      cut = !cut; api.setCutaway(cut);
      e.currentTarget.classList.toggle('is-active', cut);
      e.currentTarget.textContent = cut ? 'Cover: Cutaway' : 'Cutaway Cover';
    });
    stage.setTick(api.tick);
    render();
  } else if (sensor.id === 'camera') {
    const api = buildCamera(stage.scene, stage.hotspots);
    let mode = '1080p @ 30fps';
    let shots = 0;
    let fov = false;
    const render = () => {
      setText(readVal, mode);
      setText(readSub, `IMX219 8MP · FOV 62.2°×48.8° · Captures: ${shots}`);
      if (liveChip) { liveChip.textContent = fov ? 'FOV ON' : mode; liveChip.className = 'crt-chip is-live'; }
      setText(codeEl, sensor.code(mode, shots));
    };
    root.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.cam;
      root.querySelectorAll('[data-cam]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    root.querySelector('#snap-btn')?.addEventListener('click', () => {
      shots += 1; api.capture();
      if (meter) { meter.style.width = '100%'; setTimeout(() => { if (meter) meter.style.width = '30%'; }, 220); }
      render();
    });
    root.querySelector('#fov-btn')?.addEventListener('click', (e) => {
      fov = !fov; api.setFov(fov);
      e.currentTarget.classList.toggle('is-active', fov);
      e.currentTarget.textContent = fov ? 'FOV Cone: ON' : 'Show FOV Cone';
      render();
    });
    stage.setTick(api.tick);
    render();
  }
}
