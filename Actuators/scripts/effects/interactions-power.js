import { ACTUATORS, MATCH_SCENARIOS, SAFETY_QUIZ } from '../data/actuators.data.js';
import { mountActStage } from '../three/act-stage.js';
import { buildSwitchLinear } from '../three/models/linear-switch-3d.js';
import { buildAvDisplay } from '../three/models/av-display-3d.js';
import { prepCanvas, drawTrace, drawLabel, startAnim } from './wave-engine.js';

const setText = (el, t) => { if (el) el.textContent = t; };
const setHtml = (el, h) => { if (el) el.innerHTML = h; };

function mountSL(root, id, kind, addCleanup) {
  const host = root.querySelector(id);
  if (!host) return null;
  const stage = mountActStage(host, { camPos: [0, 0.9, 4.8] });
  addCleanup(() => stage.dispose());
  if (!stage.scene) return null;
  const m = buildSwitchLinear(kind); stage.scene.add(m.group); stage.setTick(m.tick); return m;
}
function mountAV(root, id, kind, addCleanup) {
  const host = root.querySelector(id);
  if (!host) return null;
  const stage = mountActStage(host, { camPos: [0, 0.8, 4.9] });
  addCleanup(() => stage.dispose());
  if (!stage.scene) return null;
  const m = buildAvDisplay(kind); stage.scene.add(m.group); stage.setTick(m.tick); return m;
}

export function initPowerSlide(slide, root, router, { onToast, addCleanup }) {
  if (slide.id === '14-relay') {
    const m = mountSL(root, '#relay-3d', 'relay', addCleanup); let on = false;
    root.querySelector('#rel-tog')?.addEventListener('click', (e) => {
      on = !on; m?.setOn(on);
      e.currentTarget.textContent = `⚡ Energize Coil (${on ? 'ON → OFF' : 'OFF → ON'})`;
      setText(root.querySelector('#rel-chip'), on ? 'COIL ON (NO CLOSED)' : 'COIL OFF (NC)');
    });
    return true;
  }
  if (slide.id === '15-ssr') {
    const m = mountSL(root, '#ssr-3d', 'ssr', addCleanup); let on = false;
    root.querySelector('#ssr-tog')?.addEventListener('click', () => {
      on = !on; m?.setOn(on); setText(root.querySelector('#ssr-chip'), on ? 'SSR ON (ZERO-CROSS)' : 'SSR OFF');
    });
    return true;
  }
  if (slide.id === '16-mosfet-drv') {
    const m = mountSL(root, '#mos-3d', 'mosfet', addCleanup);
    const iEl = root.querySelector('#md-i'), dEl = root.querySelector('#md-d');
    const upd = () => {
      const I = parseInt(iEl?.value || '4', 10), D = parseInt(dEl?.value || '60', 10) / 100;
      const loss = I * I * 0.0175 * D;
      setText(root.querySelector('#md-iv'), `${I} A`); setText(root.querySelector('#md-dv'), `${Math.round(D * 100)}%`);
      setText(root.querySelector('#md-p'), `${loss.toFixed(2)} W`);
      setText(root.querySelector('#md-st'), loss > 1.5 ? 'HEATSINK!' : 'COOL ✓');
      setText(root.querySelector('#mos-chip'), `DUTY: ${Math.round(D * 100)}%`);
      m?.setOn(D > 0.05);
    };
    iEl?.addEventListener('input', upd); dEl?.addEventListener('input', upd); upd();
    return true;
  }
  if (slide.id === '17-l298n') {
    const m = mountSL(root, '#l298-3d', 'l298n', addCleanup);
    const lbls = { fwd: 'FORWARD (IN1=1, IN2=0)', rev: 'REVERSE (IN1=0, IN2=1)', brk: 'ACTIVE BRAKE (1, 1)', cst: 'COAST (0, 0)' };
    root.querySelectorAll('[data-hb]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.hb; root.querySelectorAll('[data-hb]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(root.querySelector('#l2-chip'), lbls[k]); m?.setOn(k === 'fwd' || k === 'rev');
    }));
    m?.setOn(true);
    return true;
  }
  if (slide.id === '18-solenoid') {
    const m = mountSL(root, '#sol-3d', 'solenoid', addCleanup); let on = false;
    root.querySelector('#sol-tog')?.addEventListener('click', () => {
      on = !on; m?.setOn(on); setText(root.querySelector('#sol-chip'), on ? 'RETRACTED (UNLOCKED)' : 'EXTENDED (LOCKED)');
    });
    return true;
  }
  if (slide.id === '19-pump-valve') {
    const m = mountSL(root, '#pump-3d', 'pump', addCleanup);
    const sl = root.querySelector('#pmp-sl'); let on = true;
    const upd = () => {
      const d = parseInt(sl?.value || '75', 10);
      setText(root.querySelector('#pmp-v'), `${d}%`);
      setText(root.querySelector('#pmp-chip'), on && d > 0 ? `FLOW: ${((d / 100) * 2.4).toFixed(1)} L/min` : 'PUMP STOPPED');
      m?.setOn(on && d > 0);
    };
    root.querySelector('#pmp-tog')?.addEventListener('click', (e) => { on = !on; e.currentTarget.textContent = `Pump: ${on ? 'ON' : 'OFF'}`; upd(); });
    sl?.addEventListener('input', upd); upd();
    return true;
  }
  if (slide.id === '20-buzzer') {
    mountAV(root, '#buz-3d', 'buzzer', addCleanup);
    const sl = root.querySelector('#buz-sl');
    const upd = () => {
      const hz = parseInt(sl?.value || '1000', 10);
      setText(root.querySelector('#buz-v'), `${hz} Hz`); setText(root.querySelector('#buz-hz'), `${hz} Hz`);
    };
    sl?.addEventListener('input', upd); upd();
    root.querySelector('#buz-beep')?.addEventListener('click', () => {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC(), osc = ctx.createOscillator(), g = ctx.createGain();
        osc.frequency.value = parseInt(sl?.value || '1000', 10); g.gain.value = 0.08;
        osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.18);
      } catch {}
      onToast?.('Beep played!');
    });
    return true;
  }
  if (slide.id === '21-speaker-i2s') {
    const m = mountAV(root, '#spk-3d', 'speaker', addCleanup); let on = true;
    root.querySelector('#spk-tog')?.addEventListener('click', (e) => {
      on = !on; m?.setActive(on); e.currentTarget.textContent = `Audio Stream: ${on ? 'ON' : 'OFF'}`;
      setText(root.querySelector('#spk-chip'), on ? 'I2S PLAYING' : 'MUTED');
    });
    return true;
  }
  if (slide.id === '22-neopixel') {
    const m = mountAV(root, '#neo-3d', 'neopixel', addCleanup);
    const strip = root.querySelector('#neo-strip'); let mode = 'rainbow';
    if (strip) strip.innerHTML = Array.from({ length: 8 }, () => '<span class="neo-led"></span>').join('');
    startAnim((t) => {
      const leds = strip?.querySelectorAll('.neo-led') || [];
      leds.forEach((el, i) => {
        if (mode === 'white') el.style.background = '#ffffff';
        else if (mode === 'chase') el.style.background = Math.floor(t * 4) % 8 === i ? '#a855f7' : '#1e293b';
        else el.style.background = `hsl(${(i * 45 + t * 50) % 360}, 90%, 58%)`;
      });
      setText(root.querySelector('#neo-ma'), mode === 'white' ? '480 mA (PEAK!)' : (mode === 'chase' ? '60 mA' : '220 mA'));
    }, addCleanup);
    root.querySelectorAll('[data-neo]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.neo; root.querySelectorAll('[data-neo]').forEach((x) => x.classList.toggle('is-active', x === b));
      m?.setActive(true);
    }));
    return true;
  }
  if (slide.id === '23-7seg') {
    mountAV(root, '#seg-3d', '7seg', addCleanup);
    const HEX = [0x3F,0x06,0x5B,0x4F,0x66,0x6D,0x7D,0x07,0x7F,0x6F,0x77,0x7C,0x39,0x5E,0x79,0x71];
    const NM = ['a','b','c','d','e','f','g'];
    const sl = root.querySelector('#seg-sl');
    const upd = () => {
      const d = parseInt(sl?.value || '8', 10), hx = HEX[d];
      setText(root.querySelector('#seg-v'), d.toString(16).toUpperCase());
      setText(root.querySelector('#seg-hex'), `0x${hx.toString(16).toUpperCase().padStart(2, '0')}`);
      setText(root.querySelector('#seg-chip'), `DIGIT: ${d.toString(16).toUpperCase()} (0x${hx.toString(16).toUpperCase().padStart(2, '0')})`);
      setText(root.querySelector('#seg-on'), NM.filter((_, i) => (hx >> i) & 1).join(' '));
    };
    sl?.addEventListener('input', upd); upd();
    return true;
  }
  if (slide.id === '24-oled') {
    mountAV(root, '#oled-3d', 'oled', addCleanup);
    const cvs = root.querySelector('#oled-canvas'); let mode = 'dash';
    root.querySelectorAll('[data-ol]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.ol; root.querySelectorAll('[data-ol]').forEach((x) => x.classList.toggle('is-active', x === b));
    }));
    startAnim((t) => {
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, w, h);
      if (mode === 'dash') {
        drawLabel(ctx, 'SSD1306 · 0x3C', 14, 22, '#facc15', 'left', 11);
        drawLabel(ctx, `TEMP: ${(25.4 + Math.sin(t) * 0.4).toFixed(1)} C`, 14, 54, '#38bdf8', 'left', 14);
        drawLabel(ctx, 'STATUS: ONLINE', 14, 80, '#4ade80', 'left', 11);
      } else if (mode === 'wave') {
        const pts = Array.from({ length: 100 }, (_, i) => [14 + (i / 99) * (w - 28), h / 2 - Math.sin(i * 0.2 + t * 3) * 32]);
        drawTrace(ctx, pts, '#38bdf8', 2.4);
      } else {
        drawLabel(ctx, '> CoE Class Boot OK', 14, 34, '#38bdf8', 'left', 12);
        drawLabel(ctx, '> I2C Bus Ready', 14, 58, '#38bdf8', 'left', 12);
      }
    }, addCleanup);
    return true;
  }
  if (slide.id === '25-lcd16x2') {
    mountAV(root, '#lcd-3d', 'lcd', addCleanup);
    const l1 = root.querySelector('#alcd-l1'), l2 = root.querySelector('#alcd-l2'), d = root.querySelector('#alcd-disp');
    let addr = '0x27';
    const draw = () => setText(d, `${(l1?.value || '').padEnd(16, ' ').slice(0, 16)}\n${(l2?.value || '').padEnd(16, ' ').slice(0, 16)}`);
    [l1, l2].forEach((e) => e?.addEventListener('input', draw));
    root.querySelector('#alcd-tog')?.addEventListener('click', (e) => {
      addr = addr === '0x27' ? '0x3F' : '0x27';
      e.currentTarget.textContent = `Addr: ${addr}`; setText(root.querySelector('#alcd-addr'), `I2C: ${addr}`);
    });
    draw();
    return true;
  }
  if (slide.id === '26-matrix') {
    let filter = 'All', q = '';
    const render = () => {
      const rows = ACTUATORS.filter((a) => filter === 'All' || a.cat === filter || a.sig === filter)
        .filter((a) => !q || `${a.name} ${a.cat} ${a.sig} ${a.drv}`.toLowerCase().includes(q));
      setText(root.querySelector('#mx-count'), `${rows.length} / ${ACTUATORS.length}`);
      const tb = root.querySelector('#mx-tbody'); if (!tb) return;
      tb.innerHTML = rows.map((a) => `<tr style="cursor:pointer;" data-sl="${a.slide}"><td><strong>${a.name}</strong></td><td>${a.cat}</td><td>${a.sig}</td><td>${a.v}</td><td>${a.i}</td><td>${a.drv}</td></tr>`).join('');
      tb.querySelectorAll('[data-sl]').forEach((tr) => tr.addEventListener('click', () => router.goTo(parseInt(tr.dataset.sl, 10))));
    };
    root.querySelectorAll('[data-af]').forEach((b) => b.addEventListener('click', () => {
      filter = b.dataset.af; root.querySelectorAll('[data-af]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    root.querySelector('#mx-search')?.addEventListener('input', (e) => { q = e.target.value.trim().toLowerCase(); render(); });
    render();
    return true;
  }
  if (slide.id === '27-match-game') {
    let idx = 0, score = 0, done = false;
    const render = () => {
      done = false; const s = MATCH_SCENARIOS[idx];
      setText(root.querySelector('#mg-prompt'), `Build ${idx + 1} / ${MATCH_SCENARIOS.length}: ${s.p}`);
      setText(root.querySelector('#mg-score'), `Score: ${score} / ${MATCH_SCENARIOS.length}`);
      const oEl = root.querySelector('#mg-opts'); if (!oEl) return;
      oEl.innerHTML = s.opts.map((o, i) => `<button type="button" class="quiz-btn" data-mi="${i}">${o}</button>`).join('');
      oEl.querySelectorAll('[data-mi]').forEach((btn) => btn.addEventListener('click', () => {
        if (done) return; done = true;
        const pick = parseInt(btn.dataset.mi, 10);
        if (pick === s.ans) { btn.classList.add('is-right'); score++; onToast?.('Great pick! ⚡'); }
        else { btn.classList.add('is-wrong'); oEl.querySelector(`[data-mi="${s.ans}"]`)?.classList.add('is-right'); }
        setText(root.querySelector('#mg-score'), `Score: ${score} / ${MATCH_SCENARIOS.length}`);
      }));
    };
    root.querySelector('#mg-next')?.addEventListener('click', () => { idx = (idx + 1) % MATCH_SCENARIOS.length; if (idx === 0) score = 0; render(); });
    render();
    return true;
  }
  if (slide.id === '28-safety-quiz') {
    const sg = root.querySelector('#pb-sg'), mg = root.querySelector('#pb-mg'), ld = root.querySelector('#pb-led');
    const calc = () => {
      const nS = parseInt(sg?.value || '2', 10), nM = parseInt(mg?.value || '1', 10), nL = parseInt(ld?.value || '8', 10);
      setText(root.querySelector('#pb-sgv'), String(nS)); setText(root.querySelector('#pb-mgv'), String(nM)); setText(root.querySelector('#pb-ledv'), String(nL));
      const raw = nS * 0.5 + nM * 2.5 + nL * 0.06;
      const rec = raw * 1.25;
      setText(root.querySelector('#pb-raw'), `${raw.toFixed(2)} A`);
      setText(root.querySelector('#pb-rec'), `${rec.toFixed(2)} A`);
      setText(root.querySelector('#pb-w'), `${(rec * 5).toFixed(1)} W`);
    };
    [sg, mg, ld].forEach((e) => e?.addEventListener('input', calc)); calc();
    let idx = 0, score = 0, done = false;
    const renderQ = () => {
      done = false; const q = SAFETY_QUIZ[idx];
      setHtml(root.querySelector('#sq-prompt'), `<strong>Q${idx + 1}:</strong> ${q.p}`);
      setText(root.querySelector('#sq-score'), `Quiz: ${score} / ${SAFETY_QUIZ.length}`);
      const oEl = root.querySelector('#sq-opts'); if (!oEl) return;
      oEl.innerHTML = q.opts.map((o, i) => `<button type="button" class="quiz-btn" data-qi="${i}">${o}</button>`).join('');
      oEl.querySelectorAll('[data-qi]').forEach((btn) => btn.addEventListener('click', () => {
        if (done) return; done = true;
        const pick = parseInt(btn.dataset.qi, 10);
        if (pick === q.ans) { btn.classList.add('is-right'); score++; onToast?.('Safe & Correct! ★'); }
        else { btn.classList.add('is-wrong'); oEl.querySelector(`[data-qi="${q.ans}"]`)?.classList.add('is-right'); }
        setText(root.querySelector('#sq-score'), `Quiz: ${score} / ${SAFETY_QUIZ.length}`);
      }));
    };
    root.querySelector('#sq-next')?.addEventListener('click', () => { idx = (idx + 1) % SAFETY_QUIZ.length; if (idx === 0) score = 0; renderQ(); });
    renderQ();
    return true;
  }

  return false;
}
