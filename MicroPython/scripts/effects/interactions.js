import { picoViewer } from '../three/pico-viewer.js';
import { MCU_BOARDS, PICO_PINS, PICO_PIN_COLORS } from '../data/boards.data.js';
import { FLOWCHARTS, LAB_SCRIPTS } from '../data/examples.data.js';
import { MP_CHEATSHEET, STARTER_PROJECTS } from '../data/cheatsheet.data.js';
import { runMicroPython } from './micropython-runner.js';

let activeCleanups = [];

function clearSlideTimers() {
  activeCleanups.forEach((fn) => fn());
  activeCleanups = [];
}

export function wireSlideInteractions(slideEl) {
  clearSlideTimers();
  wireHero(slideEl);
  wireBoardSwitcher(slideEl);
  wirePinoutExplorer(slideEl);
  wireIpoBuilder(slideEl);
  wireFlowcharts(slideEl);
  wireVariables(slideEl);
  wireConditions(slideEl);
  wireLoops(slideEl);
  wireFunctions(slideEl);
  wireLedPatterns(slideEl);
  wirePwmScope(slideEl);
  wireLiveLab(slideEl);
  wireCheatSheet(slideEl);
}

/* Slide 1: Hero spinning 3D Pico 2 W with gently pulsing onboard LED */
function wireHero(slideEl) {
  const mount = slideEl.querySelector('#hero-pico-mount');
  if (!mount) return;
  picoViewer.mount(mount, 'pico-2w', { pulseLed: true, autoRotate: true, cam: [2.2, 4.6, 7.2] });
}

/* Slide 2: Interactive 3D MCU board comparison switcher */
function wireBoardSwitcher(slideEl) {
  const mount = slideEl.querySelector('#board-pico-mount');
  if (!mount) return;
  const titleEl = slideEl.querySelector('#board-3d-title');
  const chipEl = slideEl.querySelector('#bi-chip');
  const memEl = slideEl.querySelector('#bi-mem');
  const wifiEl = slideEl.querySelector('#bi-wifi');
  const priceEl = slideEl.querySelector('#bi-price');
  const bestEl = slideEl.querySelector('#bi-best');
  const explodeBtn = slideEl.querySelector('#board-explode-btn');

  picoViewer.mount(mount, 'pico', { pulseLed: true, autoRotate: true, cam: [2.8, 5.2, 8.2] });

  function show(id) {
    const info = MCU_BOARDS[id];
    if (!info) return;
    slideEl.querySelectorAll('[data-board]').forEach((b) => b.classList.toggle('is-active', b.dataset.board === id));
    picoViewer.loadBoard(id);
    if (titleEl) titleEl.textContent = info.name;
    if (chipEl) chipEl.textContent = info.chip;
    if (memEl) memEl.textContent = `${info.ram} · ${info.flash}`;
    if (wifiEl) wifiEl.textContent = info.wifi;
    if (priceEl) priceEl.textContent = info.price;
    if (bestEl) bestEl.textContent = `Best for: ${info.best}`;
  }

  slideEl.querySelectorAll('[data-board]').forEach((b) => b.addEventListener('click', () => show(b.dataset.board)));
  explodeBtn?.addEventListener('click', () => {
    const next = explodeBtn.getAttribute('aria-pressed') !== 'true';
    explodeBtn.setAttribute('aria-pressed', String(next));
    explodeBtn.classList.toggle('is-active', next);
    picoViewer.setExploded(next);
  });
  show('pico');
}

/* Slide 3: Interactive 3D Pico Pinout Explorer */
function wirePinoutExplorer(slideEl) {
  const grid = slideEl.querySelector('#pinout-grid');
  const mount = slideEl.querySelector('#pinout-pico-mount');
  if (!grid || !mount) return;
  const tagEl = slideEl.querySelector('#pin-detail-tag');
  const nameEl = slideEl.querySelector('#pin-detail-name');
  const descEl = slideEl.querySelector('#pin-detail-desc');
  const blinkBtn = slideEl.querySelector('#pin-led-btn');

  picoViewer.mount(mount, 'pico-2w', { pulseLed: false, autoRotate: true, cam: [2.0, 5.4, 7.6] });

  grid.innerHTML = PICO_PINS.map((pin, idx) => `
    <button type="button" class="pin-row-btn${pin.p === 20 ? ' is-active' : ''}" data-pin-idx="${idx}" style="--pin-c:${PICO_PIN_COLORS[pin.kind]};">
      <span class="pin-dot"></span>
      <span>${String(pin.p).padStart(2, ' ')} · ${pin.label}</span>
    </button>
  `).join('');

  grid.querySelectorAll('.pin-row-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pin = PICO_PINS[parseInt(btn.dataset.pinIdx, 10)];
      grid.querySelectorAll('.pin-row-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      if (tagEl) { tagEl.textContent = `PIN ${pin.p} · ${pin.kind.toUpperCase()}`; tagEl.style.color = PICO_PIN_COLORS[pin.kind]; }
      if (nameEl) nameEl.textContent = pin.label;
      if (descEl) descEl.textContent = pin.desc;
      if (pin.p === 25) picoViewer.setOnboardLed(true);
    });
  });

  let blinking = false;
  blinkBtn?.addEventListener('click', () => {
    blinking = !blinking;
    picoViewer.setLedPulse(blinking);
    blinkBtn.classList.toggle('is-active', blinking);
    blinkBtn.textContent = blinking ? 'Stop Blink' : 'Blink Onboard LED';
  });
}

/* Slide 4: Input -> Process -> Output */
function wireIpoBuilder(slideEl) {
  const codeEl = slideEl.querySelector('#ipo-code');
  if (!codeEl) return;
  const state = { button: true, dark: false, hot: false };

  function render() {
    slideEl.querySelectorAll('[data-ipo-in]').forEach((btn) => {
      const k = btn.dataset.ipoIn;
      btn.classList.toggle('is-on', state[k]);
      const st = btn.querySelector('strong');
      if (st) st.textContent = state[k] ? (k === 'button' ? 'PRESSED' : 'YES') : 'NO';
    });
    slideEl.querySelector('#ipo-out-led')?.classList.toggle('is-on', state.button);
    slideEl.querySelector('#ipo-out-lamp')?.classList.toggle('is-on', state.dark);
    slideEl.querySelector('#ipo-out-fan')?.classList.toggle('is-on', state.hot);

    codeEl.innerHTML = [
      `<span class="code-line${state.button ? ' is-lit' : ''}">if btn_pressed: led.on()</span>`,
      `<span class="code-line${state.dark ? ' is-lit' : ''}">if is_dark:     lamp.on()</span>`,
      `<span class="code-line${state.hot ? ' is-lit' : ''}">if temp > 30:   fan.on()</span>`
    ].join('');
  }

  slideEl.querySelectorAll('[data-ipo-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.ipoIn;
      state[k] = !state[k];
      render();
    });
  });
  render();
}

/* Slide 5: Animated Flowcharts <-> Pseudocode <-> MicroPython */
function wireFlowcharts(slideEl) {
  const diag = slideEl.querySelector('#flow-diagram');
  if (!diag) return;
  const pseudoEl = slideEl.querySelector('#flow-pseudo');
  const codeEl = slideEl.querySelector('#flow-code');
  const stepBtn = slideEl.querySelector('#flow-step-btn');

  let curKey = 'traffic';
  let stepIdx = 0;

  function render() {
    const f = FLOWCHARTS[curKey];
    slideEl.querySelectorAll('[data-flow]').forEach((b) => b.classList.toggle('is-active', b.dataset.flow === curKey));

    diag.innerHTML = f.steps.map((s, idx) => `
      <div class="flow-node${s.type === 'pill' ? ' flow-node--pill' : s.type === 'diamond' ? ' flow-node--diamond' : ''}${idx === stepIdx ? ' is-step' : ''}">${s.text}</div>
      ${idx < f.steps.length - 1 ? '<div class="flow-connector"></div>' : ''}
    `).join('');

    if (pseudoEl) pseudoEl.innerHTML = f.pseudo.map((l, i) => `<span class="code-line${i === stepIdx % f.pseudo.length ? ' is-lit' : ''}">${l}</span>`).join('');
    if (codeEl) codeEl.innerHTML = f.code.map((l, i) => `<span class="code-line${i === stepIdx % f.code.length ? ' is-lit' : ''}">${l}</span>`).join('');
  }

  slideEl.querySelectorAll('[data-flow]').forEach((b) => {
    b.addEventListener('click', () => { curKey = b.dataset.flow; stepIdx = 0; render(); });
  });
  stepBtn?.addEventListener('click', () => {
    stepIdx = (stepIdx + 1) % FLOWCHARTS[curKey].steps.length;
    render();
  });
  render();
}

/* Slide 6: Live RAM Memory Boxes */
function wireVariables(slideEl) {
  const codeEl = slideEl.querySelector('#var-code-preview');
  const outEl = slideEl.querySelector('#var-output');
  if (!codeEl) return;
  const iEl = slideEl.querySelector('#var-int');
  const fEl = slideEl.querySelector('#var-float');
  const sEl = slideEl.querySelector('#var-str');
  const bBtn = slideEl.querySelector('#var-bool');
  let ledOn = true;

  function render() {
    const blinks = parseInt(iEl?.value || '5', 10) || 0;
    const temp = parseFloat(fEl?.value || '28.5') || 0;
    const board = (sEl?.value || 'Pico 2 W').replace(/"/g, "'");
    if (bBtn) {
      bBtn.classList.toggle('is-on', ledOn);
      const st = bBtn.querySelector('strong');
      if (st) st.textContent = ledOn ? 'True' : 'False';
    }
    codeEl.textContent =
`blinks = ${blinks}       # ${typeof blinks === 'number' ? 'int' : ''}
temp_c = ${temp.toFixed(1)}     # float
board  = "${board}"  # str
led_on = ${ledOn ? 'True' : 'False'}     # bool`;
    if (outEl) {
      outEl.textContent =
`>>> print(f"{board}: {temp_c}°C, blinks={blinks}")
${board}: ${temp.toFixed(1)}°C, blinks=${blinks}
>>> type(led_on)
<class 'bool'>`;
    }
  }

  [iEl, fEl, sEl].forEach((el) => el?.addEventListener('input', render));
  bBtn?.addEventListener('click', () => { ledOn = !ledOn; render(); });
  render();
}

/* Slide 7: Interactive if / elif / else */
function wireConditions(slideEl) {
  const slider = slideEl.querySelector('#cond-temp-slider');
  if (!slider) return;
  const valEl = slideEl.querySelector('#cond-temp-val');
  const litTemp = slideEl.querySelector('#cb-temp-lit');
  const heater = slideEl.querySelector('#cond-heater');
  const ok = slideEl.querySelector('#cond-ok');
  const fan = slideEl.querySelector('#cond-fan');

  function render() {
    const t = parseInt(slider.value, 10);
    if (valEl) valEl.textContent = `${t}°C`;
    if (litTemp) litTemp.textContent = String(t);
    const cold = t < 18;
    const hot = t >= 30;
    const mid = !cold && !hot;
    heater?.classList.toggle('is-on', cold);
    ok?.classList.toggle('is-on', mid);
    fan?.classList.toggle('is-on', hot);
    slideEl.querySelectorAll('.code-line').forEach((l) => l.classList.remove('is-lit'));
    if (cold) { slideEl.querySelector('#cb-1')?.classList.add('is-lit'); slideEl.querySelector('#cb-2')?.classList.add('is-lit'); }
    else if (hot) { slideEl.querySelector('#cb-3')?.classList.add('is-lit'); slideEl.querySelector('#cb-4')?.classList.add('is-lit'); }
    else { slideEl.querySelector('#cb-5')?.classList.add('is-lit'); slideEl.querySelector('#cb-6')?.classList.add('is-lit'); }
  }

  slider.addEventListener('input', render);
  render();
}

/* Slide 8: Step-through Loop Animator */
function wireLoops(slideEl) {
  const tl = slideEl.querySelector('#loop-timeline');
  if (!tl) return;
  const codeBox = slideEl.querySelector('#loop-code-box');
  const statusEl = slideEl.querySelector('#loop-status');
  const ledLamp = slideEl.querySelector('#loop-led-lamp');
  const playBtn = slideEl.querySelector('#loop-play-btn');
  const forBtn = slideEl.querySelector('#loop-mode-for');
  const whileBtn = slideEl.querySelector('#loop-mode-while');

  let mode = 'for';
  let step = 0;
  let timer = null;

  const stop = () => {
    if (timer) { clearInterval(timer); timer = null; }
    if (playBtn) playBtn.textContent = 'Play ▶';
  };
  activeCleanups.push(stop);

  function render() {
    const total = mode === 'for' ? 8 : 6;
    forBtn?.classList.toggle('is-active', mode === 'for');
    whileBtn?.classList.toggle('is-active', mode === 'while');
    tl.innerHTML = Array.from({ length: total }, (_, i) =>
      `<div class="loop-cell${i < step ? ' is-visited' : ''}${i === step ? ' is-current' : ''}">${i}</div>`
    ).join('');
    if (statusEl) statusEl.textContent = mode === 'for' ? `i = ${step}` : `count = ${step}`;
    ledLamp?.classList.toggle('is-on', step % 2 === 0);
    if (codeBox) {
      codeBox.innerHTML = mode === 'for'
        ? `<span class="code-line is-lit">for i in range(8):</span><span class="code-line">    led.toggle()</span><span class="code-line">    print("Pass", i)</span>`
        : `<span class="code-line">count = 0</span><span class="code-line is-lit">while count &lt; 6:</span><span class="code-line">    led.toggle()</span><span class="code-line">    count += 1</span>`;
    }
  }

  forBtn?.addEventListener('click', () => { stop(); mode = 'for'; step = 0; render(); });
  whileBtn?.addEventListener('click', () => { stop(); mode = 'while'; step = 0; render(); });
  slideEl.querySelector('#loop-step-btn')?.addEventListener('click', () => {
    step = (step + 1) % (mode === 'for' ? 8 : 6);
    render();
  });
  slideEl.querySelector('#loop-reset-btn')?.addEventListener('click', () => { stop(); step = 0; render(); });
  playBtn?.addEventListener('click', () => {
    if (timer) return stop();
    playBtn.textContent = 'Pause ❚❚';
    timer = setInterval(() => {
      step = (step + 1) % (mode === 'for' ? 8 : 6);
      render();
    }, 520);
  });
  render();
}

/* Slide 9: Interactive Function Machine */
function wireFunctions(slideEl) {
  const cSlider = slideEl.querySelector('#fn-c-slider');
  const lSlider = slideEl.querySelector('#fn-limit-slider');
  if (!cSlider || !lSlider) return;
  const cVal = slideEl.querySelector('#fn-c-val');
  const lVal = slideEl.querySelector('#fn-limit-val');
  const resEl = slideEl.querySelector('#fn-result');
  const alertEl = slideEl.querySelector('#fn-alert');

  function render() {
    const c = parseInt(cSlider.value, 10);
    const lim = parseInt(lSlider.value, 10);
    const f = Math.round((c * 9 / 5 + 32) * 10) / 10;
    if (cVal) cVal.textContent = String(c);
    if (lVal) lVal.textContent = String(lim);
    if (resEl) resEl.textContent = `${f.toFixed(1)}°F`;
    if (alertEl) {
      const high = f >= lim;
      alertEl.textContent = high ? 'ALERT: Over threshold!' : 'Safe temperature ✓';
      alertEl.style.color = high ? '#f43f5e' : '#22c55e';
    }
  }
  cSlider.addEventListener('input', render);
  lSlider.addEventListener('input', render);
  render();
}

/* Slide 10: Interactive 8-LED List Pattern Strip */
function wireLedPatterns(slideEl) {
  const grid = slideEl.querySelector('#led-strip-grid');
  const codeEl = slideEl.querySelector('#pattern-code');
  if (!grid) return;

  const colors = ['#f43f5e', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#06b6d4', '#38bdf8', '#a78bfa'];
  let bits = [1, 0, 1, 0, 1, 0, 1, 0];
  let timer = null;
  let frame = 0;

  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  activeCleanups.push(stop);

  function render() {
    grid.innerHTML = bits.map((v, i) => `
      <button type="button" class="strip-led-btn${v ? ' is-on' : ''}" data-led-i="${i}" style="--bulb-c:${colors[i]};">
        <span class="strip-bulb"></span>
        <span>[${i}] = ${v}</span>
      </button>
    `).join('');
    if (codeEl) codeEl.textContent = `leds = [${bits.join(', ')}]`;
    grid.querySelectorAll('[data-led-i]').forEach((b) => {
      b.addEventListener('click', () => {
        stop();
        const i = parseInt(b.dataset.ledI, 10);
        bits[i] = bits[i] ? 0 : 1;
        render();
      });
    });
  }

  slideEl.querySelectorAll('[data-pattern]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stop();
      slideEl.querySelectorAll('[data-pattern]').forEach((x) => x.classList.toggle('is-active', x === btn));
      const p = btn.dataset.pattern;
      if (p === 'clear') { bits = [0,0,0,0,0,0,0,0]; render(); }
      else if (p === 'wave') {
        timer = setInterval(() => {
          bits = bits.map((_, i) => (i + frame) % 3 === 0 ? 1 : 0);
          frame++; render();
        }, 260);
      } else if (p === 'knight') {
        timer = setInterval(() => {
          const pos = frame % 14;
          const idx = pos < 8 ? pos : 14 - pos;
          bits = bits.map((_, i) => i === idx ? 1 : 0);
          frame++; render();
        }, 120);
      } else if (p === 'binary') {
        timer = setInterval(() => {
          const val = frame % 256;
          bits = bits.map((_, i) => (val >> (7 - i)) & 1);
          frame++; render();
        }, 240);
      }
    });
  });

  render();
}

/* Slide 11: Live PWM Square Wave Oscilloscope */
function wirePwmScope(slideEl) {
  const slider = slideEl.querySelector('#pwm-slider');
  const canvas = slideEl.querySelector('#pwm-scope');
  if (!slider || !canvas) return;
  const ctx = canvas.getContext('2d');
  const pctEl = slideEl.querySelector('#pwm-pct-val');
  const rawEl = slideEl.querySelector('#pwm-raw');
  const voltsEl = slideEl.querySelector('#pwm-volts');
  const demo = slideEl.querySelector('#pwm-led-demo');
  const codeEl = slideEl.querySelector('#pwm-code');

  function render() {
    const pct = parseInt(slider.value, 10);
    const raw = Math.round((pct / 100) * 65535);
    const volts = ((pct / 100) * 3.3).toFixed(2);
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (rawEl) rawEl.textContent = String(raw);
    if (voltsEl) voltsEl.textContent = `${volts} V`;
    if (demo) {
      const glow = pct / 100;
      demo.style.background = `rgba(250, 204, 21, ${0.15 + glow * 0.85})`;
      demo.style.boxShadow = `0 0 ${Math.round(glow * 36)}px rgba(250, 204, 21, ${glow})`;
    }
    if (codeEl) {
      codeEl.textContent = `raw = ADC(26).read_u16()   # ${raw}\npwm.duty_u16(${raw})       # ${pct}% duty`;
    }

    // Draw crisp square wave
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let y = 30; y < H; y += 35) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const cycles = 4;
    const cw = W / cycles;
    const highY = 36, lowY = H - 36;
    const dutyW = (pct / 100) * cw;

    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < cycles; i++) {
      const x0 = i * cw;
      if (pct === 0) {
        i === 0 ? ctx.moveTo(x0, lowY) : ctx.lineTo(x0, lowY);
        ctx.lineTo(x0 + cw, lowY);
      } else if (pct === 100) {
        i === 0 ? ctx.moveTo(x0, highY) : ctx.lineTo(x0, highY);
        ctx.lineTo(x0 + cw, highY);
      } else {
        i === 0 ? ctx.moveTo(x0, lowY) : ctx.lineTo(x0, lowY);
        ctx.lineTo(x0, highY);
        ctx.lineTo(x0 + dutyW, highY);
        ctx.lineTo(x0 + dutyW, lowY);
        ctx.lineTo(x0 + cw, lowY);
      }
    }
    ctx.stroke();
  }

  slider.addEventListener('input', render);
  render();
}

/* Slide 12: Live MicroPython IDE + 3D Pico + Virtual Breadboard + 5 Missions */
function wireLiveLab(slideEl) {
  const editor = slideEl.querySelector('#lab-editor');
  const shell = slideEl.querySelector('#lab-shell');
  const mount = slideEl.querySelector('#lab-pico-mount');
  const runBtn = slideEl.querySelector('#lab-run-btn');
  const stopBtn = slideEl.querySelector('#lab-stop-btn');
  if (!editor || !shell || !mount) return;

  picoViewer.mount(mount, 'pico-2w', { pulseLed: false, autoRotate: true, cam: [2.2, 4.8, 7.6] });

  const btnToggle = slideEl.querySelector('#bb-btn-toggle');
  const adcSlider = slideEl.querySelector('#bb-adc-slider');
  const adcVal = slideEl.querySelector('#bb-adc-val');
  let btnPressed = false;
  let runCount = 0;
  let playTimers = [];
  const missions = { onboard: false, gp15: false, button: false, pwm: false, loop: false };

  function cancelPlayback() {
    playTimers.forEach((id) => clearTimeout(id));
    playTimers = [];
    if (stopBtn) stopBtn.disabled = true;
    if (runBtn) runBtn.textContent = '▶ Run Code';
  }
  activeCleanups.push(cancelPlayback);

  function applyPins(pins = {}, pwmDuty = {}) {
    picoViewer.setOnboardLed(Boolean(pins.LED));
    slideEl.querySelector('#bb-led-onboard')?.classList.toggle('is-on', Boolean(pins.LED));
    [15, 16, 17].forEach((p) => {
      const el = slideEl.querySelector(`#bb-led-${p}`);
      if (!el) return;
      const duty = pwmDuty[p];
      const on = Boolean(pins[p]);
      el.classList.toggle('is-on', on);
      const bulb = el.querySelector('.bb-bulb');
      if (bulb) {
        if (duty !== undefined) bulb.style.opacity = String(0.18 + (duty / 65535) * 0.82);
        else bulb.style.opacity = '1';
      }
    });
  }

  function resetIdle(msg = '>>> Ready. Click "▶ Run Code" (or Ctrl+Enter) to execute.') {
    cancelPlayback();
    applyPins({ LED: 0, 15: 0, 16: 0, 17: 0 });
    shell.textContent = msg;
    shell.style.color = '#94a3b8';
  }

  function syncMissions(src, res) {
    if (res.pins.LED || /"LED"|25/.test(src)) missions.onboard = true;
    if (res.pins[15] || /Pin\(15/.test(src)) missions.gp15 = true;
    if (/Pin\(14/.test(src)) missions.button = true;
    if (/PWM|ADC/.test(src)) missions.pwm = true;
    if (/\b(for|while)\b/.test(src)) missions.loop = true;
    Object.entries(missions).forEach(([k, ok]) => {
      slideEl.querySelector(`[data-m="${k}"]`)?.classList.toggle('is-done', ok);
    });
  }

  function execute() {
    cancelPlayback();
    runCount += 1;
    const src = editor.value;
    const adcRaw = parseInt(adcSlider?.value || '32768', 10);
    const res = runMicroPython(src, { buttonPressed: btnPressed, adcRaw });

    // Clear LEDs & Shell first so every click shows unmistakable live feedback!
    applyPins({ LED: 0, 15: 0, 16: 0, 17: 0 });
    shell.textContent = `>>> %Run #${runCount} main.py\n`;
    shell.style.color = res.errors.length ? '#fb7185' : '#86efac';

    const events = res.events || [];
    const animate = events.length > 0 && events.length <= 28 && !res.errors.length;

    if (animate) {
      if (stopBtn) stopBtn.disabled = false;
      if (runBtn) runBtn.textContent = 'Running...';
      const stepMs = 210;
      events.forEach((ev, idx) => {
        const tid = setTimeout(() => {
          if (ev.type === 'pins') applyPins(ev.pins, ev.pwmDuty);
          else if (ev.type === 'print') {
            shell.textContent += `${ev.text}\n`;
            shell.scrollTop = shell.scrollHeight;
          }
        }, (idx + 1) * stepMs);
        playTimers.push(tid);
      });
      const endId = setTimeout(() => {
        applyPins(res.pins, res.pwmDuty);
        shell.textContent += `>>> Done (${res.elapsedMs.toFixed(1)} ms)`;
        shell.scrollTop = shell.scrollHeight;
        syncMissions(src, res);
        cancelPlayback();
      }, (events.length + 1) * stepMs);
      playTimers.push(endId);
    } else {
      applyPins(res.pins, res.pwmDuty);
      res.stdout.forEach((l) => { shell.textContent += `${l}\n`; });
      res.errors.forEach((e) => { shell.textContent += `ERROR: ${e}\n`; });
      if (!res.errors.length) shell.textContent += `>>> Done (${res.elapsedMs.toFixed(1)} ms)`;
      shell.scrollTop = shell.scrollHeight;
      syncMissions(src, res);
    }
  }

  editor.value = LAB_SCRIPTS.blink;
  resetIdle(); // Do NOT auto-run on slide open!

  runBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    execute();
  });
  stopBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    cancelPlayback();
    shell.textContent += '\n>>> Stopped by user.';
  });
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      execute();
    }
  });

  slideEl.querySelectorAll('[data-lab-preset]').forEach((b) => {
    b.addEventListener('click', () => {
      editor.value = LAB_SCRIPTS[b.dataset.labPreset] || LAB_SCRIPTS.blink;
      resetIdle(`>>> Loaded "${b.textContent.trim()}" preset. Click "▶ Run Code" to execute.`);
    });
  });

  btnToggle?.addEventListener('click', () => {
    btnPressed = !btnPressed;
    btnToggle.setAttribute('aria-pressed', String(btnPressed));
    btnToggle.classList.toggle('is-active', btnPressed);
    btnToggle.textContent = `Push GP14: ${btnPressed ? 'PRESSED' : 'RELEASED'}`;
  });

  adcSlider?.addEventListener('input', () => {
    const pct = Math.round((parseInt(adcSlider.value, 10) / 65535) * 100);
    if (adcVal) adcVal.textContent = `${pct}%`;
  });
}

/* Slide 13: Detailed Cheat Sheet + Starter Project Cards */
function wireCheatSheet(slideEl) {
  const tbody = slideEl.querySelector('#mp-cheat-tbody');
  const projGrid = slideEl.querySelector('#mp-project-grid');
  const countEl = slideEl.querySelector('#mp-cheat-count');
  if (!tbody) return;
  const search = slideEl.querySelector('#mp-search');
  const toast = document.getElementById('copy-toast');
  let cat = 'All';
  let q = '';

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function render() {
    const rows = MP_CHEATSHEET
      .filter((c) => cat === 'All' || c.cat === cat)
      .filter((c) => !q || `${c.cmd} ${c.cat} ${c.syntax} ${c.example} ${c.desc}`.toLowerCase().includes(q));

    if (countEl) countEl.textContent = `${rows.length} / ${MP_CHEATSHEET.length} entries`;

    tbody.innerHTML = rows.map((r) => `
      <tr>
        <td style="vertical-align:top;">
          <strong style="color:#f8fafc; font-size:0.78rem; display:block;">${esc(r.cmd)}</strong>
          <span class="cat-badge" style="color:${r.color};">${esc(r.cat)}</span>
        </td>
        <td style="vertical-align:top;"><pre class="cheat-syntax">${esc(r.syntax)}</pre></td>
        <td style="vertical-align:top;"><button type="button" class="copy-cmd-btn" data-copy="${esc(r.example)}" title="Click to copy example">${esc(r.example)}</button></td>
        <td style="vertical-align:top; font-size:0.74rem; line-height:1.45;">${esc(r.desc)}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.copy;
        navigator.clipboard?.writeText(text).catch(() => {});
        if (toast) {
          toast.textContent = `Copied example: ${text.split('\n')[0]}...`;
          toast.hidden = false;
          setTimeout(() => { toast.hidden = true; }, 1600);
        }
      });
    });
  }

  slideEl.querySelectorAll('[data-mp-filter]').forEach((b) => {
    b.addEventListener('click', () => {
      cat = b.dataset.mpFilter;
      slideEl.querySelectorAll('[data-mp-filter]').forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    });
  });
  search?.addEventListener('input', () => { q = search.value.trim().toLowerCase(); render(); });

  if (projGrid) {
    projGrid.innerHTML = STARTER_PROJECTS.map((p) => `
      <div class="project-card" style="border-top:3px solid ${p.color};">
        <span class="mono" style="font-size:0.62rem; color:${p.color}; font-weight:700;">${p.level.toUpperCase()}</span>
        <strong style="font-family:var(--font-display); font-size:0.92rem;">${p.title}</strong>
        <span style="font-size:0.72rem; color:var(--text-secondary);">${p.parts}</span>
        <span class="mono" style="font-size:0.65rem; color:var(--text-muted); margin-top:2px;">${p.goal}</span>
      </div>
    `).join('');
  }
  render();
}
