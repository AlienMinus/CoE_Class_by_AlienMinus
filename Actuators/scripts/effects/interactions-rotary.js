import { mountActStage } from '../three/act-stage.js';
import { buildHeroActuators, buildRotaryActuator } from '../three/models/rotary-3d.js';
import { prepCanvas, drawTrace, drawLabel, startAnim } from './wave-engine.js';

const setText = (el, t) => { if (el) el.textContent = t; };
const setHtml = (el, h) => { if (el) el.innerHTML = h; };

function mountRotary(root, id, kind, addCleanup, camPos = [0, 0.9, 4.6]) {
  const host = root.querySelector(id);
  if (!host) return null;
  const stage = mountActStage(host, { camPos });
  addCleanup(() => stage.dispose());
  if (!stage.scene) return null;
  const model = buildRotaryActuator(kind);
  stage.scene.add(model.group);
  stage.setTick(model.tick);
  return model;
}

export function initRotarySlide(slide, root, _router, { addCleanup }) {
  if (slide.id === '01-hero') {
    const host = root.querySelector('#act-hero-3d');
    if (host) {
      const stage = mountActStage(host, { camPos: [0, 1.3, 6.0] });
      addCleanup(() => stage.dispose());
      if (stage.scene) stage.setTick(buildHeroActuators(stage.scene).tick);
    }
    return true;
  }

  if (slide.id === '02-how-actuators-work') {
    const cvs = root.querySelector('#act-pipe-canvas');
    const sl = root.querySelector('#ap-drv');
    let mode = 'rotary';
    const names = { rotary: 'ROTARY SERVO', linear: 'LINEAR SOLENOID', light: 'NEOPIXEL LIGHT' };
    root.querySelectorAll('[data-ap]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.ap; root.querySelectorAll('[data-ap]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(root.querySelector('#pipe-chip'), names[mode]);
    }));
    startAnim((t) => {
      const v = parseInt(sl?.value || '70', 10);
      setText(root.querySelector('#ap-drvv'), `${v}%`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const labels = ['CODE', 'SIGNAL', 'DRIVER', 'ENERGY', mode === 'rotary' ? 'TORQUE' : (mode === 'linear' ? 'FORCE' : 'LIGHT')];
      const bw = (w - 48) / 5;
      labels.forEach((lbl, i) => {
        const x = 16 + i * (bw + 4);
        ctx.fillStyle = ['#1e3a8a','#4c1d95','#7c2d12','#14532d','#831843'][i];
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.6;
        ctx.fillRect(x, h / 2 - 28, bw - 4, 56); ctx.strokeRect(x, h / 2 - 28, bw - 4, 56);
        drawLabel(ctx, lbl, x + (bw - 4) / 2, h / 2 + 4, '#fff', 'center', 9);
      });
      const px = 20 + ((t * (0.25 + v / 120)) % 1) * (w - 40);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, h / 2 - 42, 7, 0, Math.PI * 2); ctx.fill();
    }, addCleanup);
    return true;
  }

  if (slide.id === '03-drive-signals') {
    const cvs = root.querySelector('#dsig-canvas');
    const sl = root.querySelector('#dsig-v');
    let sig = 'pwm';
    const DESC = {
      pwm: '<strong>PWM:</strong> Duty % controls average voltage/power smoothly for DC motors, fans &amp; LEDs.',
      servo: '<strong>Servo 50 Hz:</strong> 1.0–2.0 ms pulse inside a 20 ms frame sets exact angle 0°–180°.',
      step: '<strong>Step / Dir:</strong> Each rising edge on STEP advances a stepper motor one microstep!',
      i2s: '<strong>I2S Audio (BCLK/LRC/DIN):</strong> Digital stereo clock + sample stream to MAX98357A speaker amp!',
    };
    const render = () => {
      const d = parseInt(sl?.value || '50', 10) / 100;
      setText(root.querySelector('#dsig-vv'), `${Math.round(d * 100)}%`);
      setText(root.querySelector('#dsig-chip'), sig.toUpperCase());
      setHtml(root.querySelector('#dsig-desc'), DESC[sig]);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const pts = [];
      for (let i = 0; i <= 200; i++) {
        const u = i / 200;
        let hi = false;
        if (sig === 'pwm') hi = ((u * 4) % 1) < d;
        else if (sig === 'servo') hi = ((u * 2) % 1) < (0.05 + d * 0.14);
        else if (sig === 'step') hi = ((u * 8) % 1) < 0.25;
        else hi = Math.sin(u * 60) > 0;
        pts.push([14 + u * (w - 28), hi ? 36 : h - 32]);
      }
      drawTrace(ctx, pts, '#a855f7', 2.6);
    };
    root.querySelectorAll('[data-ds]').forEach((b) => b.addEventListener('click', () => {
      sig = b.dataset.ds; root.querySelectorAll('[data-ds]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    sl?.addEventListener('input', render);
    render();
    return true;
  }

  if (slide.id === '04-power-safety') {
    const cvs = root.querySelector('#fly-canvas');
    let diode = false, trig = 0;
    const render = () => {
      const chip = root.querySelector('#fly-chip');
      setText(chip, diode ? 'DIODE ON — CLAMPED SAFE ✓' : 'NO DIODE — −120 V SPIKE!');
      chip?.classList.toggle('is-live', diode); chip?.classList.toggle('is-alert', !diode);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h * 0.45, pts = [];
      for (let i = 0; i <= 160; i++) {
        const u = i / 160;
        let v = u < 0.45 ? 0.25 : 0;
        if (u >= 0.45 && u < 0.62) {
          const spike = diode ? 0.08 : (0.95 + (trig % 2) * 0.05);
          v = -spike * Math.exp(-(u - 0.45) * 26);
        }
        pts.push([16 + u * (w - 32), mid - v * (h * 0.46)]);
      }
      drawTrace(ctx, pts, diode ? '#4ade80' : '#fb7185', 2.8);
      drawLabel(ctx, diode ? 'Clamped at ≈ −0.7 V' : 'DANGER: −120 V Kickback!', w * 0.56, h - 14, diode ? '#86efac' : '#fda4af', 'left', 10);
    };
    root.querySelector('#fly-tog')?.addEventListener('click', (e) => {
      diode = !diode; e.currentTarget.textContent = `Flyback Diode: ${diode ? 'ON ✓' : 'OFF'}`;
      e.currentTarget.classList.toggle('is-mint', diode); e.currentTarget.classList.toggle('is-rose', !diode); render();
    });
    root.querySelector('#fly-trig')?.addEventListener('click', () => { trig++; render(); });
    render();
    return true;
  }

  if (slide.id === '05-sg90') {
    const m = mountRotary(root, '#sg90-3d', 'sg90', addCleanup, [0.2, 1.35, 5.2]);
    const sl = root.querySelector('#sg90-sl'), cvs = root.querySelector('#sg90-canvas');
    const codePre = root.querySelector('#sg-code');
    const chalEl = root.querySelector('#sg-chal');
    const sweepBtn = root.querySelector('#sg-sweep');
    let codeMode = 'mpy', targetDeg = 135, sweeping = false, sweepTimer = null;

    const renderCode = (ang, u16) => {
      if (!codePre) return;
      codePre.textContent = codeMode === 'mpy'
        ? `from machine import Pin, PWM\ns = PWM(Pin(15)); s.freq(50)\ns.duty_u16(${u16})  # ${ang} deg`
        : `#include <Servo.h>\nServo s;\nvoid setup(){ s.attach(9); }\nvoid loop(){ s.write(${ang}); }`;
    };
    const render = () => {
      const ang = parseInt(sl?.value || '90', 10);
      const us = Math.round(500 + (ang / 180) * 2000);
      const u16 = Math.round((us / 20000) * 65535);
      setText(root.querySelector('#sg90-v'), `${ang}°`);
      setText(root.querySelector('#sg-ang'), `${ang}°`);
      setText(root.querySelector('#sg-us'), `${us} µs`);
      setText(root.querySelector('#sg-pm'), `${(us / 1000).toFixed(2)} ms`);
      setText(root.querySelector('#sg-u16'), String(u16));
      root.querySelectorAll('[data-sga]').forEach((b) => b.classList.toggle('is-active', parseInt(b.dataset.sga, 10) === ang));
      m?.setVal(ang / 180);
      renderCode(ang, u16);

      const tUs = Math.round(500 + (targetDeg / 180) * 2000);
      const hit = Math.abs(ang - targetDeg) <= 3;
      if (chalEl) {
        chalEl.innerHTML = hit
          ? `<strong>✅ NAIL IT!</strong> Exact hit at <code>${ang}° (${us} µs)</code>! Click <strong>New Target</strong>.`
          : `Drag slider or click presets to hit <strong>${targetDeg}° (~${tUs} µs)</strong> CCW! (Δ = ${Math.abs(ang - targetDeg)}°)`;
      }

      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const padL = 16, usable = w - 32;
      const pw = Math.max(12, (us / 20000) * usable * 3.8);
      drawTrace(ctx, [[padL, h - 22], [padL, 26], [padL + pw, 26], [padL + pw, h - 22], [w - 16, h - 22]], '#4ade80', 2.8);
      drawLabel(ctx, `HIGH = ${us} µs (${((us / 20000) * 100).toFixed(1)}% duty)`, padL + 4, 18, '#86efac', 'left', 9);
      drawLabel(ctx, 'Period = 20 ms (50 Hz)', w - 16, h - 7, '#94a3b8', 'right', 9);
    };
    sl?.addEventListener('input', render);
    root.querySelectorAll('[data-sga]').forEach((b) => b.addEventListener('click', () => {
      if (sl) sl.value = b.dataset.sga; render();
    }));
    root.querySelectorAll('[data-sgc]').forEach((b) => b.addEventListener('click', () => {
      codeMode = b.dataset.sgc;
      root.querySelectorAll('[data-sgc]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    }));
    root.querySelector('#sg-new-q')?.addEventListener('click', () => {
      const pool = [0, 30, 45, 60, 120, 135, 150, 180].filter((d) => d !== targetDeg);
      targetDeg = pool[Math.floor(Math.random() * pool.length)];
      render();
    });
    sweepBtn?.addEventListener('click', () => {
      sweeping = !sweeping;
      sweepBtn.textContent = sweeping ? '↻ Sweep: ON' : '↻ Sweep: OFF';
      sweepBtn.classList.toggle('is-active', sweeping);
      if (sweeping) {
        let dir = 2;
        sweepTimer = setInterval(() => {
          if (!sl) return;
          let v = parseInt(sl.value, 10) + dir;
          if (v >= 180) { v = 180; dir = -2; }
          if (v <= 0) { v = 0; dir = 2; }
          sl.value = String(v);
          render();
        }, 28);
      } else {
        clearInterval(sweepTimer); sweepTimer = null;
      }
    });
    addCleanup(() => { if (sweepTimer) clearInterval(sweepTimer); });
    render();
    return true;
  }

  if (slide.id === '06-mg996r') {
    const m = mountRotary(root, '#mg996-3d', 'mg996r', addCleanup);
    const aEl = root.querySelector('#mg-ang'), lEl = root.querySelector('#mg-load');
    const render = () => {
      const ang = parseInt(aEl?.value || '90', 10), load = parseInt(lEl?.value || '25', 10);
      const amps = 0.25 + (load / 100) * 2.25;
      setText(root.querySelector('#mg-av'), `${ang}°`); setText(root.querySelector('#mg-lv'), `${load}%`);
      setText(root.querySelector('#mg-i'), `${amps.toFixed(2)} A`);
      setHtml(root.querySelector('#mg-warn'), amps > 1.5 ? `<strong>⚠ HIGH CURRENT (${amps.toFixed(2)} A)!</strong> Will brownout USB or weak 1A regulators — use a dedicated 5–6 V / 3 A supply!` : `<strong>Safe Load:</strong> Drawing ${amps.toFixed(2)} A — keep an external 5 V supply connected.`);
      m?.setVal(ang / 180);
    };
    aEl?.addEventListener('input', render); lEl?.addEventListener('input', render); render();
    return true;
  }

  if (slide.id === '07-dc-motor') {
    const m = mountRotary(root, '#dc-3d', 'dc', addCleanup);
    const sl = root.querySelector('#dc-sl');
    const render = () => {
      const v = parseInt(sl?.value || '50', 10);
      setText(root.querySelector('#dc-v'), `${v >= 0 ? '+' : ''}${v}%`);
      setText(root.querySelector('#dc-dir'), v === 0 ? 'STOP' : `${v > 0 ? 'FWD' : 'REV'} · ${Math.abs(v)}%`);
      m?.setVal((v + 100) / 200);
    };
    sl?.addEventListener('input', render); render();
    return true;
  }

  if (slide.id === '08-tt-gear') {
    const m = mountRotary(root, '#tt-3d', 'tt', addCleanup);
    const sl = root.querySelector('#tt-sl');
    const render = () => {
      const v = parseInt(sl?.value || '60', 10);
      setText(root.querySelector('#tt-v'), `${v}%`);
      setText(root.querySelector('#tt-rpm'), `${Math.round(v * 2)} RPM`);
      m?.setVal(0.5 + (v / 200));
    };
    sl?.addEventListener('input', render); render();
    return true;
  }

  if (slide.id === '09-28byj48') {
    const m = mountRotary(root, '#b48-3d', '28byj48', addCleanup);
    const seq = ['1000', '1100', '0100', '0110', '0010', '0011', '0001', '1001'];
    let idx = 0;
    const upd = () => {
      setText(root.querySelector('#b48-chip'), `SEQ: ${seq[idx % 8]}`);
      setText(root.querySelector('#b48-pos'), `${(idx * 45) % 360}°`);
      m?.setVal((idx * Math.PI) / 4);
    };
    root.querySelector('#b48-step')?.addEventListener('click', () => { idx++; upd(); });
    root.querySelector('#b48-back')?.addEventListener('click', () => { idx = Math.max(0, idx - 1); upd(); });
    upd();
    return true;
  }

  if (slide.id === '10-nema17') {
    const m = mountRotary(root, '#n17-3d', 'nema17', addCleanup);
    let ms = 16, ang = 0;
    const upd = () => {
      setText(root.querySelector('#n17-chip'), `1/${ms} MICROSTEP`);
      setText(root.querySelector('#n17-spr'), String(200 * ms));
      setText(root.querySelector('#n17-deg'), `${(1.8 / ms).toFixed(2)}°`);
      m?.setVal(ang);
    };
    root.querySelectorAll('[data-ms]').forEach((b) => b.addEventListener('click', () => {
      ms = parseInt(b.dataset.ms, 10); root.querySelectorAll('[data-ms]').forEach((x) => x.classList.toggle('is-active', x === b)); upd();
    }));
    root.querySelector('#n17-step')?.addEventListener('click', () => { ang += Math.PI / 8; upd(); });
    upd();
    return true;
  }

  if (slide.id === '11-bldc') {
    const m = mountRotary(root, '#bldc-3d', 'bldc', addCleanup);
    const sl = root.querySelector('#bl-sl'), cvs = root.querySelector('#bldc-canvas');
    startAnim((t) => {
      const thr = parseInt(sl?.value || '40', 10);
      setText(root.querySelector('#bl-v'), `${thr}%`); setText(root.querySelector('#bl-thr'), `${thr}%`);
      m?.setVal(thr / 100);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h / 2;
      ['#f97316', '#38bdf8', '#4ade80'].forEach((col, ph) => {
        const pts = [];
        for (let i = 0; i <= 140; i++) {
          const u = i / 140;
          pts.push([14 + u * (w - 28), mid - Math.sin(u * 14 - t * (1 + thr / 30) + (ph * 2 * Math.PI) / 3) * (h * 0.34)]);
        }
        drawTrace(ctx, pts, col, 2.2);
      });
    }, addCleanup);
    return true;
  }

  if (slide.id === '12-vibro') {
    const m = mountRotary(root, '#vibro-3d', 'vibro', addCleanup);
    root.querySelectorAll('[data-vp]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.vp;
      setText(root.querySelector('#vib-chip'), v.toUpperCase());
      m?.setVal(v === 'off' ? 0 : (v === 'max' ? 1 : 0.6));
    }));
    m?.setVal(0);
    return true;
  }

  if (slide.id === '13-fan') {
    const m = mountRotary(root, '#fan-3d', 'fan', addCleanup);
    const sl = root.querySelector('#fan-sl');
    const upd = () => {
      const d = parseInt(sl?.value || '55', 10);
      setText(root.querySelector('#fan-v'), `${d}%`);
      setText(root.querySelector('#fan-rpm'), `${Math.round(d * 26)} RPM`);
      m?.setVal(d / 100);
    };
    sl?.addEventListener('input', upd); upd();
    return true;
  }

  return false;
}
