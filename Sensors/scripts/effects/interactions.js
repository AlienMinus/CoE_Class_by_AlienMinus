import * as THREE from 'three';
import { SENSORS, SENSOR_LIST } from '../data/sensors.data.js';
import { mountSensorStage } from '../three/sensor-stage.js';
import { buildHcsr04, buildDht22, buildSoil, buildBmp280, buildDs18b20, buildVl53l0x, buildRain, buildFlow, buildWaterLevel, buildPh } from '../three/models/distance-env.js';
import { buildPir, buildIr, buildLdr, buildPaj7620, buildTcs3200, buildFlame, buildTouch } from '../three/models/optical-motion.js';
import { buildMq2, buildMpu6050, buildSound, buildFlex, buildInmp441, buildHall, buildGps, buildDust } from '../three/models/gas-imu-sound.js';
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
      '<strong>4. ADC / Digital Bus:</strong> Microcontrollers read either <code>0/1</code> (Digital), <code>0–65535</code> (ADC), or structured packets (<code>I2C</code>/<code>SPI</code>).',
      '<strong>5. Your Code Decides:</strong> MicroPython reads the number and acts — blinking LEDs, opening gates, logging data, or triggering alarms!',
    ];
    nodes.forEach((n) => n.addEventListener('click', () => {
      const i = parseInt(n.dataset.chain, 10);
      nodes.forEach((x, j) => x.classList.toggle('is-active', j === i));
      if (desc) desc.innerHTML = info[i] || info[0];
    }));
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
        (fType === 'All' || s.signal.toLowerCase().includes(fType.toLowerCase())) &&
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
  }
}
