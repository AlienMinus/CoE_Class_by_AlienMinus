/* Visual Storytelling Controllers for Codeville (all 22 MyPython slides) */
import { LABS_INDEX } from '../data/labs-index.data.js';
import {
  TRACK_COLORS,
  DF_ROWS,
  GDP_ROWS,
  API_SAMPLES,
  INITIAL_MEMBERS,
  NOTES_POWER_TOOLS,
  LAB_PRESETS
} from '../data/samples.data.js';
import { MYPYTHON_CHEATSHEET } from '../data/cheatsheet.data.js';
import { runPy, sliceSeq } from './py-runner.js';
import { COACHES } from '../three/coaches.data.js';
import { mountTrainViewer } from '../three/train-viewer.js';
import { mountBaggageScanner } from '../three/baggage-scanner.js';

let cleanups = [];
const addCleanup = (fn) => cleanups.push(fn);
const clearCleanups = () => { while (cleanups.length) { try { cleanups.pop()(); } catch {} } };

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const setActive = (btns, active) => btns.forEach((b) => b.classList.toggle('is-active', b === active));
const setText = (el, txt) => { if (el) el.textContent = txt; };

/* ==================== EP 01: HERO [data-goto] ==================== */
function initHero(el, router) {
  el.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.goto, 10);
      if (!Number.isNaN(idx)) router?.goTo(idx);
    });
  });
}

/* ==================== EP 02: EXPRESS TRAIN COACH POSITION ROADMAP ==================== */
function initAdventureMap(el, router) {
  const stage = el.querySelector('#train-3d-stage');
  const panel = el.querySelector('#metro-tooltip');
  const strip = el.querySelector('#tr-coach-strip');
  const prevBtn = el.querySelector('#tr-prev');
  const nextBtn = el.querySelector('#tr-next');
  const playBtn = el.querySelector('#tr-play');
  const rainBtn = el.querySelector('#tr-rain');
  const posBadge = el.querySelector('#tr-pos-badge');
  const spellEl = el.querySelector('#tr-spell');
  const camBtns = [...el.querySelectorAll('[data-tr-cam]')];
  if (!stage || !panel || !strip) return;

  let cur = 0;
  let autoTimer = null;

  function renderStrip() {
    strip.innerHTML = COACHES.map((c, i) => `
      <button type="button" class="tr3d-pill ${i === cur ? 'is-active' : ''}" data-coach-idx="${i}" style="--cc:${c.color};" title="${esc(c.code)} · ${esc(c.milestone)}">${esc(c.code)}</button>
    `).join('');
  }

  function renderPanel() {
    const c = COACHES[cur];
    const labItems = c.labs.map((n) => LABS_INDEX.find((l) => l.num === n)).filter(Boolean);
    const labSpan = c.isEngine
      ? 'Powers all 21 coaches'
      : c.kind === 'slr'
        ? 'Guard Toolkit & Errata'
        : c.labs.length > 1
          ? `Labs ${c.labs[0]}–${c.labs[c.labs.length - 1]}`
          : `Lab ${c.labs[0]}`;

    const stopsHtml = c.isEngine
      ? `
        <span class="mono" style="font-size:0.6rem; color:#60a5fa; font-weight:700;">INTERPRETER PIPELINE:</span>
        <div class="stop-chips">
          <span class="stop-chip" style="--pc:#3b82f6; cursor:default;">1 · Parse (.py)</span>
          <span class="stop-chip" style="--pc:#facc15; cursor:default;">2 · Bytecode (.pyc)</span>
          <span class="stop-chip" style="--pc:#22c55e; cursor:default;">3 · PVM Execute</span>
        </div>
      `
      : c.kind === 'slr'
        ? `
        <span class="mono" style="font-size:0.6rem; color:#facc15; font-weight:700;">GUARD CABIN TOOLS:</span>
        <div class="stop-chips">
          <button type="button" class="stop-chip" data-jump-slide="21" style="--pc:#facc15;">📖 Cheat Sheet &amp; Errata →</button>
          <button type="button" class="stop-chip" data-jump-slide="19" style="--pc:#a78bfa;">⚡ Notes Power Tools →</button>
        </div>
      `
        : `
        <span class="mono" style="font-size:0.6rem; color:${c.color}; font-weight:700;">LAB STOPS IN ${esc(c.code)}:</span>
        <div class="stop-chips">
          ${labItems.map((lab) => `<button type="button" class="stop-chip" data-jump-slide="${lab.slide}" style="--pc:${c.color};">Lab ${lab.num}: ${esc(lab.title.replace(/^(Hands-on Lab:|Practice Lab:|Practice Project:)\s*/i, ''))} →</button>`).join('')}
        </div>
      `;

    panel.style.setProperty('--pc', c.color);
    panel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
        <span class="mono" style="background:${c.color}; color:#06101c; font-weight:800; font-size:0.66rem; padding:2px 8px; border-radius:999px;">${esc(c.code)} · ${esc(c.milestone)}</span>
        <span class="mono" style="font-size:0.62rem; color:#94a3b8;">${labSpan}</span>
      </div>
      <div class="mono" style="font-size:0.64rem; color:#fde047; line-height:1.35;">🚆 ${esc(c.irNote)}</div>
      <div style="font-size:0.76rem; color:#e2e8f0; line-height:1.42;">${esc(c.summary)}</div>
      <div style="display:flex; flex-direction:column; gap:5px; margin-top:2px;">${stopsHtml}</div>
      <button id="tr-board" type="button" class="board-btn" style="margin-top:auto; background:${c.color}; border-color:${c.color};">${c.isEngine ? 'Launch Live Arcade (Ep 21) →' : `Board ${c.milestone} (Ep ${String(c.slide + 1).padStart(2, '0')}) →`}</button>
    `;
    panel.querySelector('#tr-board')?.addEventListener('click', () => router?.goTo(c.slide));
    panel.querySelectorAll('[data-jump-slide]').forEach((btn) => {
      btn.addEventListener('click', () => router?.goTo(parseInt(btn.dataset.jumpSlide, 10)));
    });
    setText(posBadge, c.isEngine ? 'WAP-7 · PYTHON 3 INTERPRETER' : `${c.code} · ${c.milestone} (${labSpan})`);
    setText(spellEl, c.isEngine ? 'python3 main.py' : `rake["${c.code}"]`);
  }

  function renderShopPanel() {
    panel.style.setProperty('--pc', '#f59e0b');
    panel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
        <span class="mono" style="background:#f59e0b; color:#06101c; font-weight:800; font-size:0.66rem; padding:2px 8px; border-radius:999px;">☕ CHAI &amp; PY BOOKS</span>
        <span class="mono" style="font-size:0.62rem; color:#fde68a;">BSW PF 01 · 24×7</span>
      </div>
      <div style="font-size:0.76rem; color:#fef3c7; line-height:1.4;">Warm up from the falling snow! Grab a masala chai or pick a quick Python guide from the shelf.</div>
      <button id="shop-order-btn" type="button" class="board-btn" style="background:#f59e0b; border-color:#f59e0b; color:#06101c;">☕ Order Masala Chai</button>
      <div id="shop-receipt" class="mono" style="font-size:0.62rem; color:#86efac; background:rgba(6,12,24,0.75); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:6px 8px; display:none;"></div>
      <span class="mono" style="font-size:0.6rem; color:#fbbf24; font-weight:700;">ON THE BOOKSHELF:</span>
      <div class="stop-chips">
        <button type="button" class="stop-chip" data-jump-slide="21" style="--pc:#facc15;">📖 Cheat Sheet &amp; Errata →</button>
        <button type="button" class="stop-chip" data-jump-slide="19" style="--pc:#a78bfa;">⚡ Notes Power Tools →</button>
        <button type="button" class="stop-chip" data-jump-slide="20" style="--pc:#22c55e;">🎮 Live Coding Arcade →</button>
      </div>
      <button id="shop-back-btn" type="button" class="ui-btn" style="margin-top:auto;">← Back to Train</button>
    `;
    panel.querySelector('#shop-order-btn')?.addEventListener('click', () => {
      const r = panel.querySelector('#shop-receipt');
      if (r) {
        r.style.display = 'block';
        r.textContent = 'order = {"chai": "Masala", "temp": "92°C", "price": "₹20"}  # Served hot! ☕';
      }
    });
    panel.querySelectorAll('[data-jump-slide]').forEach((btn) => {
      btn.addEventListener('click', () => router?.goTo(parseInt(btn.dataset.jumpSlide, 10)));
    });
    panel.querySelector('#shop-back-btn')?.addEventListener('click', () => {
      renderPanel();
      viewer.focusCoach(cur);
    });
    setText(posBadge, '☕ CHAI & PY BOOKS · PLATFORM 01');
    setText(spellEl, 'chai.serve("hot")');
  }

  function renderTicketPanel() {
    panel.style.setProperty('--pc', '#38bdf8');
    panel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
        <span class="mono" style="background:#38bdf8; color:#06101c; font-weight:800; font-size:0.66rem; padding:2px 8px; border-radius:999px;">🎫 TICKET COUNTER</span>
        <span class="mono" style="font-size:0.62rem; color:#bae6fd;">UTS / PRS · BSW</span>
      </div>
      <div style="font-size:0.75rem; color:#e0f2fe; line-height:1.4;">Reserve your Python Express coach &amp; print an instant boarding ticket!</div>
      <label class="mono" style="font-size:0.62rem; color:#94a3b8;">DESTINATION COACH:</label>
      <select id="tkt-dest" class="py-input" style="font-size:0.72rem; padding:5px 8px;">
        ${COACHES.map((c, i) => `<option value="${i}" ${i === cur ? 'selected' : ''}>${esc(c.code)} · ${esc(c.milestone)}</option>`).join('')}
      </select>
      <button id="tkt-book-btn" type="button" class="board-btn" style="background:#38bdf8; border-color:#38bdf8; color:#06101c;">🎫 Print Boarding Ticket</button>
      <div id="tkt-pass" class="mono" style="display:none; font-size:0.62rem; color:#fef08a; background:rgba(6,12,24,0.85); border:1px dashed #facc15; border-radius:8px; padding:7px 9px; line-height:1.48;"></div>
      <button id="tkt-board-btn" type="button" class="board-btn" style="display:none;">Board Now →</button>
      <button id="tkt-back-btn" type="button" class="ui-btn" style="margin-top:auto;">← Back to Train</button>
    `;
    let bookedIdx = cur;
    panel.querySelector('#tkt-book-btn')?.addEventListener('click', () => {
      bookedIdx = parseInt(panel.querySelector('#tkt-dest')?.value || '0', 10);
      const dest = COACHES[bookedIdx];
      const pnr = `PY3-${Math.floor(1000 + Math.random() * 9000)}`;
      const seat = `LB-${String((bookedIdx * 3 + 7) % 72 + 1).padStart(2, '0')}`;
      const pass = panel.querySelector('#tkt-pass');
      const boardBtn = panel.querySelector('#tkt-board-btn');
      if (pass) {
        pass.style.display = 'block';
        pass.innerHTML = `PNR: <strong>${pnr}</strong> · 12026 PYTHON EXP<br>FROM: BSW (PF 01) → <strong>${esc(dest.code)} (${esc(dest.milestone)})</strong><br>BERTH: ${seat} · STATUS: <span style="color:#4ade80;">CNF ✓</span>`;
      }
      if (boardBtn) {
        boardBtn.style.display = 'block';
        boardBtn.textContent = `Board ${dest.code} (${dest.milestone}) →`;
      }
    });
    panel.querySelector('#tkt-board-btn')?.addEventListener('click', () => router?.goTo(COACHES[bookedIdx].slide));
    panel.querySelector('#tkt-back-btn')?.addEventListener('click', () => {
      renderPanel();
      viewer.focusCoach(cur);
    });
    setText(posBadge, '🎫 TICKET COUNTER · UTS / PRS');
    setText(spellEl, 'ticket.book(coach)');
  }

  const viewer = mountTrainViewer(stage, {
    initialCoach: 0,
    onSelectCoach(idx) {
      stopAuto();
      cur = idx;
      renderStrip();
      renderPanel();
    },
    onHoverDoor(idx) {
      if (idx === null) {
        const c = COACHES[cur];
        setText(posBadge, c.isEngine ? 'WAP-7 · PYTHON 3 INTERPRETER' : `${c.code} · ${c.milestone}`);
      } else {
        const c = COACHES[idx];
        setText(posBadge, `🚪 Click door to enter ${c.code} · ${c.milestone} →`);
      }
    },
    onHoverShop(isOver) {
      if (isOver) {
        setText(posBadge, '☕ Click shop to visit CHAI & PY BOOKS →');
      } else {
        const c = COACHES[cur];
        setText(posBadge, c.isEngine ? 'WAP-7 · PYTHON 3 INTERPRETER' : `${c.code} · ${c.milestone}`);
      }
    },
    onVisitShop() {
      stopAuto();
      renderShopPanel();
    },
    onHoverTicket(isOver) {
      if (isOver) {
        setText(posBadge, '🎫 Click counter to book a Python Ticket →');
      } else {
        const c = COACHES[cur];
        setText(posBadge, c.isEngine ? 'WAP-7 · PYTHON 3 INTERPRETER' : `${c.code} · ${c.milestone}`);
      }
    },
    onVisitTicket() {
      stopAuto();
      renderTicketPanel();
    },
    onEnterCoach(idx) {
      stopAuto();
      router?.goTo(COACHES[idx].slide);
    }
  });

  function selectCoach(idx) {
    cur = (idx + COACHES.length) % COACHES.length;
    renderStrip();
    renderPanel();
    viewer.focusCoach(cur);
  }

  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (playBtn) playBtn.textContent = '▶ Auto';
  }

  strip.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-coach-idx]');
    if (!pill) return;
    stopAuto();
    selectCoach(parseInt(pill.dataset.coachIdx, 10));
  });
  prevBtn?.addEventListener('click', () => { stopAuto(); selectCoach(cur - 1); });
  nextBtn?.addEventListener('click', () => { stopAuto(); selectCoach(cur + 1); });
  playBtn?.addEventListener('click', () => {
    if (autoTimer) { stopAuto(); return; }
    playBtn.textContent = '❚❚ Pause';
    selectCoach(cur + 1);
    autoTimer = setInterval(() => selectCoach(cur + 1), 2400);
  });
  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActive(camBtns, btn);
      viewer.setPreset(btn.dataset.trCam);
    });
  });
  rainBtn?.addEventListener('click', () => {
    const on = viewer.toggleRain();
    rainBtn.classList.toggle('is-active', on);
    rainBtn.textContent = on ? '❄ Snow' : '☁ Clear';
  });

  addCleanup(() => {
    stopAuto();
    viewer.dispose();
  });

  renderStrip();
  renderPanel();
}

/* ==================== EP 03: 3-CHAPTER INTERACTIVE STORY (LABS 1–3) ==================== */
function initParcelMachine(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep3-step]')];
  const panels = [...el.querySelectorAll('[data-ep3-panel]')];
  const msg = el.querySelector('#p3-story-msg');
  const spellOut = el.querySelector('#b-cast-out');
  if (!tabs.length || !panels.length) return;

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) {
      if (msg) msg.innerHTML = '<strong>Chapter 1 · Google Colab:</strong> Flip the power switch to wake up Python 3 inside your cloud notebook!';
      setText(spellOut, 'print("Hello, Codeville!")');
    } else if (idx === 1) {
      updateParcel(false);
    } else if (idx === 2) {
      updateClock();
    }
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep3Step, 10))));
  el.querySelectorAll('[data-ep3-jump]').forEach((b) => b.addEventListener('click', () => goStep(parseInt(b.dataset.ep3Jump, 10))));
  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  /* --- Chapter 1: Colab Boot & Comment Highlight --- */
  const bootBtn = el.querySelector('#ep3-boot-btn');
  const bootOut = el.querySelector('#ep3-boot-out');
  const cmBtn = el.querySelector('#ep3-cm-btn');
  let showCm = false;

  bootBtn?.addEventListener('click', () => {
    setText(bootOut, '⚡ Connecting to Colab runtime...\nHello, Codeville!\nPython 3.12  ✓ Ready!');
    if (msg) msg.innerHTML = '<strong>Runtime online!</strong> Notice how Python skipped the grey <code># comment</code> line completely.';
    setText(spellOut, 'import sys; sys.version');
  });
  cmBtn?.addEventListener('click', () => {
    showCm = !showCm;
    el.querySelector('#ep3-c1')?.classList.toggle('is-dim', showCm);
    ['ep3-c2', 'ep3-c3', 'ep3-c4'].forEach((id) => el.querySelector(`#${id}`)?.classList.toggle('is-lit', showCm));
    cmBtn.textContent = showCm ? 'Show All Lines' : '👁 Highlight # Comment vs Code';
  });

  /* --- Chapter 2: Unified In-Scene 3D Luggage Shelf + X-Ray Baggage Scanner --- */
  const scannerHost = el.querySelector('#ep3-scanner-3d');
  const resetBagsBtn = el.querySelector('#ep3-reset-bags');
  const castBtns = [...el.querySelectorAll('[data-cast]')];
  let mode = 'int';
  let scanner3d = null;

  function computeCastResult(raw, castMode) {
    if (castMode === 'int') {
      if (/^-?\d+$/.test(raw)) return { ok: true, label: String(parseInt(raw, 10)), spell: `int("${raw}") → ${parseInt(raw, 10)}`, msg: `<strong>Cleared!</strong> Your bag exited with integer value <code>${parseInt(raw, 10)}</code>.` };
      return { ok: false, label: 'ValueError!', spell: `int("${raw}") → ValueError!`, msg: `<strong>ALARM! Scanner jammed!</strong> Can’t convert <code>"${esc(raw)}"</code> directly to <code>int</code>.` };
    }
    if (castMode === 'float') {
      const n = Number(raw);
      if (raw !== '' && !Number.isNaN(n)) {
        const s = Number.isInteger(n) ? `${n}.0` : String(n);
        return { ok: true, label: s, spell: `float("${raw}") → ${s}`, msg: `<strong>Cleared!</strong> Your bag exited with decimal float <code>${s}</code>.` };
      }
      return { ok: false, label: 'ValueError!', spell: `float("${raw}") → ValueError!`, msg: `<strong>ALARM! Not a number!</strong> <code>float("${esc(raw)}")</code> raised <code>ValueError</code>.` };
    }
    if (castMode === 'str') {
      return { ok: true, label: `"${raw}"`, spell: `str(x) → "${raw}"`, msg: `<strong>Cleared!</strong> Everything stays valid inside quotes: <code>"${esc(raw)}"</code>.` };
    }
    const truth = raw.length > 0;
    return {
      ok: true,
      label: truth ? 'True' : 'False',
      spell: `bool("${raw}") → ${truth ? 'True' : 'False'}`,
      msg: truth ? '<strong>Cleared!</strong> Non-empty bag content evaluates to <code>True</code>.' : '<strong>Cleared!</strong> Empty duffle <code>""</code> evaluates to <code>False</code>.'
    };
  }

  function ensureScanner() {
    if (!scanner3d && scannerHost) {
      scanner3d = mountBaggageScanner(scannerHost, {
        computeCast: computeCastResult,
        onScanState({ phase, val, res }) {
          if (phase === 'scanning') {
            if (msg) msg.innerHTML = `<strong>Scanning <code>"${esc(val)}"</code>...</strong> Watch it pass through the cutaway X-ray glass!`;
            setText(spellOut, `${mode}("${val}")  # scanning`);
          } else if (phase === 'revealed' && res) {
            if (msg) msg.innerHTML = res.msg;
            setText(spellOut, res.spell);
          } else if (phase === 'reset') {
            if (msg) msg.innerHTML = '<strong>All 8 bags returned to the shelf!</strong> Drag any 3D luggage onto the left belt to scan again.';
            setText(spellOut, `${mode}(bag)`);
          }
        }
      });
      scanner3d.setMode(mode);
    }
  }
  addCleanup(() => { scanner3d?.dispose(); scanner3d = null; });

  function updateParcel() {
    ensureScanner();
    scanner3d?.setMode(mode);
    if (msg) msg.innerHTML = `<strong>Scanner set to <code>${mode}(x)</code>.</strong> Drag any 3D bag from the shelf onto the left belt!`;
    setText(spellOut, `${mode}(bag)`);
  }

  castBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.cast;
      setActive(castBtns, btn);
      updateParcel();
    });
  });
  resetBagsBtn?.addEventListener('click', () => {
    ensureScanner();
    scanner3d?.resetAll();
  });

  /* --- Chapter 3: All 7 Python Arithmetic Operators Live Station Scene --- */
  const opA = el.querySelector('#op-a');
  const opB = el.querySelector('#op-b');
  const opAV = el.querySelector('#op-a-v');
  const opBV = el.querySelector('#op-b-v');
  const crewGrid = el.querySelector('#op-crew-grid');
  let spotOp = '+';

  function buildOpViz(sym, a, b) {
    if ((sym === '/' || sym === '//' || sym === '%') && b === 0) {
      return `<div class="mono" style="color:#f87171; font-size:0.72rem; font-weight:800;">ALARM: Cannot divide by 0!</div>`;
    }
    if (sym === '+') {
      const tot = Math.max(1, a + b);
      return `<div style="display:flex; width:100%; height:22px; gap:4px; align-items:center;">
        <div style="flex:${Math.max(0.5, a)}; height:100%; border-radius:6px; background:#38bdf8; color:#06101c; font-family:monospace; font-size:0.66rem; font-weight:800; display:grid; place-items:center;">${a}</div>
        <span style="color:#22c55e; font-weight:900;">+</span>
        <div style="flex:${Math.max(0.5, b)}; height:100%; border-radius:6px; background:#facc15; color:#06101c; font-family:monospace; font-size:0.66rem; font-weight:800; display:grid; place-items:center;">${b}</div>
      </div>`;
    }
    if (sym === '-') {
      const max = Math.max(1, a, b);
      const keepPct = Math.max(0, (a - b) / max) * 100;
      const cutPct = Math.min(a, b) / max * 100;
      return `<div style="display:flex; width:100%; height:22px; border-radius:6px; overflow:hidden; background:rgba(255,255,255,0.06);">
        <div style="width:${keepPct}%; background:#4ade80;"></div>
        <div style="width:${cutPct}%; background:repeating-linear-gradient(45deg,#ef4444,#ef4444 4px,#450a0a 4px,#450a0a 8px); opacity:0.85;"></div>
      </div>`;
    }
    if (sym === '*') {
      const rows = Math.min(4, Math.max(0, b));
      const cols = Math.min(8, Math.max(0, a));
      if (rows === 0 || cols === 0) return `<span class="mono" style="font-size:0.68rem; color:#64748b;">0 tiles</span>`;
      const cells = [];
      for (let i = 0; i < rows * cols; i++) cells.push(`<span style="width:9px; height:9px; border-radius:2px; background:#38bdf8; display:inline-block;"></span>`);
      return `<div style="display:grid; grid-template-columns:repeat(${cols}, 9px); gap:3px;">${cells.join('')}</div>`;
    }
    if (sym === '/') {
      const val = a / b;
      const frac = val - Math.floor(val);
      const deg = frac * 360;
      const rad = (deg * Math.PI) / 180;
      const ex = 26 + Math.sin(rad) * 20;
      const ey = 26 - Math.cos(rad) * 20;
      const arc = frac === 0 ? '' : `<path d="M26 26 L26 6 A20 20 0 ${deg > 180 ? 1 : 0} 1 ${ex.toFixed(1)} ${ey.toFixed(1)} Z" fill="#facc15"/>`;
      return `<div style="display:flex; align-items:center; gap:10px;">
        <svg viewBox="0 0 52 52" width="44" height="44"><circle cx="26" cy="26" r="20" fill="#0f2544" stroke="#60a5fa" stroke-width="2.5"/>${arc}</svg>
        <span class="mono" style="font-size:0.68rem; color:#bae6fd;">Exact float<br>${Number.isInteger(val) ? `${val}.0` : val.toFixed(2)}</span>
      </div>`;
    }
    if (sym === '//') {
      const full = Math.floor(a / b);
      const shown = Math.min(8, full);
      const boxes = Array.from({ length: shown }, () => `<span style="width:16px; height:16px; border-radius:4px; background:#22c55e; display:grid; place-items:center; font-size:0.55rem; color:#052e16; font-weight:900;">${b}</span>`).join('');
      return `<div style="display:flex; gap:4px; flex-wrap:wrap; justify-content:center;">${boxes || '<span class="mono" style="font-size:0.66rem; color:#64748b;">0 full</span>'}${full > 8 ? `<span class="mono" style="font-size:0.66rem; color:#86efac;">+${full - 8}</span>` : ''}</div>`;
    }
    if (sym === '%') {
      const rem = a % b;
      const pct = (rem / b) * 100;
      return `<div style="display:flex; flex-direction:column; width:100%; gap:4px; align-items:center;">
        <div style="width:100%; height:16px; border-radius:999px; background:rgba(255,255,255,0.08); overflow:hidden;">
          <div style="width:${pct}%; height:100%; background:#facc15; transition:width 220ms ease;"></div>
        </div>
        <span class="mono" style="font-size:0.62rem; color:#fde047;">${rem} / ${b} leftover wedge</span>
      </div>`;
    }
    // '**' Exponential Power Tower
    const steps = Math.min(5, Math.max(1, b));
    const maxP = Math.max(1, Math.pow(Math.max(1, a), steps));
    const bars = Array.from({ length: steps }, (_, i) => {
      const h = Math.max(10, (Math.pow(Math.max(1, a), i + 1) / maxP) * 100);
      return `<div style="width:18px; height:${h}%; border-radius:4px 4px 0 0; background:linear-gradient(180deg,#fb7185,#be123c);"></div>`;
    }).join('');
    return `<div style="display:flex; align-items:flex-end; justify-content:center; gap:6px; height:44px; width:100%;">${bars}</div>`;
  }

  function updateClock() {
    if (!opA || !opB || !crewGrid) return;
    const a = parseInt(opA.value, 10);
    const b = parseInt(opB.value, 10);
    setText(opAV, String(a));
    setText(opBV, String(b));

    const ops = [
      { sym: '+',  role: 'COUPLER · ADD',    color: '#22c55e', val: a + b,                         type: 'int',   desc: `<strong>Coupler (<code>+</code>):</strong> Snaps ${a} and ${b} together into <strong>${a + b}</strong>.` },
      { sym: '-',  role: 'UNLOADER · SUB',   color: '#4ade80', val: a - b,                         type: 'int',   desc: `<strong>Unloader (<code>−</code>):</strong> Removes ${b} from ${a}, leaving <strong>${a - b}</strong>.` },
      { sym: '*',  role: 'CLONER · MUL',     color: '#38bdf8', val: a * b,                         type: 'int',   desc: `<strong>Grid Cloner (<code>*</code>):</strong> Repeats ${a} tiles across ${b} rows → <strong>${a * b}</strong>.` },
      { sym: '/',  role: 'SLICER · DIV',     color: '#60a5fa', val: b === 0 ? 'ZeroDiv!' : (Number.isInteger(a / b) ? `${a / b}.0` : (a / b).toFixed(2)), type: b === 0 ? 'err' : 'float', desc: b === 0 ? '<strong>ZeroDivisionError!</strong> Never divide by 0!' : `<strong>Exact Slicer (<code>/</code>):</strong> ALWAYS returns a <code>float</code> (even when exact!).` },
      { sym: '//', role: 'PACKER · FLOOR',   color: '#facc15', val: b === 0 ? 'ZeroDiv!' : Math.floor(a / b), type: b === 0 ? 'err' : 'int', desc: b === 0 ? '<strong>ZeroDivisionError!</strong> Floor division also needs b ≠ 0.' : `<strong>Crate Packer (<code>//</code>):</strong> Packs <strong>${Math.floor(a / b)}</strong> full groups of ${b}, dropping the fraction!` },
      { sym: '%',  role: 'LEFTOVER · MOD',   color: '#f59e0b', val: b === 0 ? 'ZeroDiv!' : a % b, type: b === 0 ? 'err' : 'int', desc: b === 0 ? '<strong>ZeroDivisionError!</strong> Modulo needs b ≠ 0.' : `<strong>Overflow Bin (<code>%</code>):</strong> Catches the exact remainder <strong>${a % b}</strong> after packing.` },
      { sym: '**', role: 'BOOSTER · POWER',  color: '#f43f5e', val: Math.pow(a, b) > 999999 ? Math.pow(a, b).toExponential(1) : Math.pow(a, b), type: 'int', wide: true, desc: `<strong>Power Booster (<code>**</code>):</strong> Multiplies ${a} by itself ${b} times → exponential surge!` }
    ];

    crewGrid.innerHTML = ops.map((o) => `
      <button type="button" class="op-card ${o.wide ? 'op-card-wide' : ''} ${spotOp === o.sym ? 'is-spot' : ''}" data-op-sym="${o.sym}" style="--oc:${o.color};">
        <div class="op-card-top">
          <span class="op-sym">${o.sym}</span>
          <span class="op-role">${o.role}</span>
        </div>
        <div class="op-viz">${buildOpViz(o.sym, a, b)}</div>
        <div class="op-readout">
          <span class="op-expr">${a} ${o.sym} ${b} =</span>
          <span class="op-val ${o.type === 'err' ? 'is-err' : ''}">${o.val}</span>
          <span class="op-type">${o.type}</span>
        </div>
      </button>
    `).join('');

    const active = ops.find((o) => o.sym === spotOp) || ops[0];
    if (msg) msg.innerHTML = active.desc;
    setText(spellOut, `${a} ${active.sym} ${b}  # → ${active.val} (${active.type})`);

    crewGrid.querySelectorAll('[data-op-sym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        spotOp = btn.dataset.opSym;
        updateClock();
      });
    });
  }

  opA?.addEventListener('input', updateClock);
  opB?.addEventListener('input', updateClock);
  el.querySelectorAll('[data-op-pre]').forEach((btn) => btn.addEventListener('click', () => {
    const [pa, pb] = btn.dataset.opPre.split(',');
    if (opA) opA.value = pa;
    if (opB) opB.value = pb;
    updateClock();
  }));

  updateClock();
  goStep(0);
}

/* ==================== EP 04: LASER SLICER & POSTCARD DECODER ==================== */
function initStringsRegex(el) {
  const ruler = el.querySelector('#s4-ruler');
  const sEl = el.querySelector('#s4-s');
  const eEl = el.querySelector('#s4-e');
  const stEl = el.querySelector('#s4-st');
  const svEl = el.querySelector('#s4-sv');
  const evEl = el.querySelector('#s4-ev');
  const stvEl = el.querySelector('#s4-stv');
  const out = el.querySelector('#s4-out');
  const postcard = el.querySelector('#s4-postcard');
  const rxIn = el.querySelector('#s4-regex-pat');
  const rxOut = el.querySelector('#s4-regex-out');
  if (!ruler || !sEl || !eEl || !stEl || !out) return;

  const sample = 'Michael Jackson';
  const note = 'Dear Ada, meet Py at Gate 42 in Codeville at 18:30! #Python #Lab4 (bring 3 batteries).';

  function hitsFor(len, start, stop, step) {
    const hits = new Set();
    if (step === 0) return hits;
    const norm = (v, def) => {
      let n = v < 0 ? v + len : v;
      return step > 0 ? Math.max(0, Math.min(len, n)) : Math.max(-1, Math.min(len - 1, n));
    };
    const s0 = norm(start, step > 0 ? 0 : len - 1);
    const s1 = norm(stop, step > 0 ? len : -1);
    if (step > 0) for (let i = s0; i < s1; i += step) hits.add(i);
    else for (let i = s0; i > s1; i += step) hits.add(i);
    return hits;
  }

  function renderSlice() {
    const s = parseInt(sEl.value, 10);
    const e = parseInt(eEl.value, 10);
    const st = parseInt(stEl.value, 10);
    setText(svEl, String(s)); setText(evEl, String(e)); setText(stvEl, String(st));
    const hits = hitsFor(sample.length, s, e, st);
    ruler.innerHTML = sample.split('').map((ch, i) => `
      <div class="slice-cell ${hits.has(i) ? 'is-hit' : ''}">
        <span>${i}</span>
        <strong>${ch === ' ' ? '␣' : esc(ch)}</strong>
        <span>${i - sample.length}</span>
      </div>
    `).join('');
    if (st === 0) { setText(out, `s[${s}:${e}:0] → ValueError (step != 0)`); return; }
    setText(out, `s[${s}:${e}:${st}] → "${sliceSeq(sample, s, e, st)}"`);
  }

  function renderRegex() {
    if (!postcard || !rxIn || !rxOut) return;
    const pat = rxIn.value;
    if (!pat) { postcard.textContent = note; setText(rxOut, 'Type a pattern above'); return; }
    try {
      const re = new RegExp(pat, 'g');
      const matches = [];
      let last = 0;
      let html = '';
      for (const m of note.matchAll(re)) {
        if (!m[0]) break;
        html += esc(note.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`;
        matches.push(m[0]);
        last = m.index + m[0].length;
      }
      html += esc(note.slice(last));
      postcard.innerHTML = html;
      setText(rxOut, `Found ${matches.length}: [${matches.slice(0, 8).map((x) => `'${x}'`).join(', ')}]`);
    } catch (err) {
      postcard.textContent = note;
      setText(rxOut, `re.error: ${err.message}`);
    }
  }

  [sEl, eEl, stEl].forEach((x) => x.addEventListener('input', renderSlice));
  rxIn?.addEventListener('input', renderRegex);
  el.querySelectorAll('[data-rx-pre]').forEach((b) => {
    b.addEventListener('click', () => {
      if (rxIn) { rxIn.value = b.dataset.rxPre; renderRegex(); }
    });
  });

  renderSlice();
  renderRegex();
}

/* ==================== EP 05: SHOPPING TRAIN & TWIN LEASH ==================== */
function initListsTuples(el) {
  const train = el.querySelector('#sl-train');
  const itemIn = el.querySelector('#sl-item-in');
  const addBtn = el.querySelector('#sl-add-btn');
  const popBtn = el.querySelector('#sl-pop-btn');
  const tupleBtn = el.querySelector('#tuple-lock-btn');
  const leashSvg = el.querySelector('#leash-svg');
  const aliasBtn = el.querySelector('#cp-alias-btn');
  const cloneBtn = el.querySelector('#cp-clone-btn');
  const mutBtn = el.querySelector('#cp-mut-btn');
  const cpOut = el.querySelector('#cp-out');

  const items = ['Watch', 'Laptop', 'Shoes', 'Pen'];

  function renderTrain() {
    if (!train) return;
    train.innerHTML = `
      <div class="train-engine">LIST<br>[${items.length}]</div>
      ${items.map((it, i) => `<div class="train-car"><span style="font-size:0.55rem; color:#94a3b8;">[${i}]</span><span>${esc(it)}</span></div>`).join('')}
    `;
  }

  addBtn?.addEventListener('click', () => {
    const v = itemIn?.value.trim() || ['Football', 'Hat', 'Camera', 'Book'][items.length % 4];
    if (items.length < 8) items.push(v);
    if (itemIn) itemIn.value = '';
    renderTrain();
  });
  itemIn?.addEventListener('keydown', (e) => { if (e.key === 'Enter') addBtn?.click(); });
  popBtn?.addEventListener('click', () => { items.pop(); renderTrain(); });

  tupleBtn?.addEventListener('click', () => {
    tupleBtn.classList.remove('is-shake');
    void tupleBtn.offsetWidth;
    tupleBtn.classList.add('is-shake');
    tupleBtn.textContent = '🚫 TypeError: Tuples are locked!';
    setTimeout(() => { tupleBtn.textContent = '🔒 Tuple Crate: (2026, "Codeville")'; }, 1600);
  });

  let A = ['Rock', 'Jazz'];
  let B = A;
  let isAlias = true;

  function renderLeash() {
    if (!leashSvg) return;
    if (isAlias) {
      leashSvg.innerHTML = `
        <line x1="95" y1="30" x2="210" y2="82" stroke="#f43f5e" stroke-width="3.5"/>
        <line x1="325" y1="30" x2="210" y2="82" stroke="#facc15" stroke-width="3.5"/>
        <rect x="42" y="10" width="106" height="32" rx="16" fill="#be123c"/><text x="95" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#fff">TAG A</text>
        <rect x="272" y="10" width="106" height="32" rx="16" fill="#ca8a04"/><text x="325" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#06101c">TAG B</text>
        <rect x="118" y="68" width="184" height="40" rx="12" fill="#0f2544" stroke="#38bdf8" stroke-width="2.5"/>
        <text x="210" y="92" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="#e0f2fe">["${esc(A[0])}", "${esc(A[1])}"]</text>
      `;
    } else {
      leashSvg.innerHTML = `
        <line x1="100" y1="34" x2="100" y2="70" stroke="#f43f5e" stroke-width="3.5"/>
        <line x1="320" y1="34" x2="320" y2="70" stroke="#22c55e" stroke-width="3.5"/>
        <rect x="47" y="10" width="106" height="32" rx="16" fill="#be123c"/><text x="100" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#fff">TAG A</text>
        <rect x="267" y="10" width="106" height="32" rx="16" fill="#15803d"/><text x="320" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#fff">TAG B</text>
        <rect x="18" y="68" width="164" height="40" rx="12" fill="#0f2544" stroke="#f43f5e" stroke-width="2.5"/>
        <text x="100" y="92" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#fecdd3">["${esc(A[0])}", "${esc(A[1])}"]</text>
        <rect x="238" y="68" width="164" height="40" rx="12" fill="#092919" stroke="#22c55e" stroke-width="2.5"/>
        <text x="320" y="92" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#bbf7d0">["${esc(B[0])}", "${esc(B[1])}"]</text>
      `;
    }
    setText(cpOut, isAlias ? `A is B → True! (Both changed: "${B[0]}")` : `A is B → False! (B stayed "${B[0]}")`);
  }

  aliasBtn?.addEventListener('click', () => {
    A = ['Rock', 'Jazz']; B = A; isAlias = true;
    aliasBtn.classList.add('is-active'); cloneBtn?.classList.remove('is-active'); renderLeash();
  });
  cloneBtn?.addEventListener('click', () => {
    A = ['Rock', 'Jazz']; B = A.slice(); isAlias = false;
    cloneBtn.classList.add('is-active'); aliasBtn?.classList.remove('is-active'); renderLeash();
  });
  mutBtn?.addEventListener('click', () => {
    A[0] = A[0] === '🍌' ? 'Rock' : '🍌';
    renderLeash();
  });

  renderTrain();
  renderLeash();
}

/* ==================== EP 06: CAMPFIRE VENN & LOCKER WALL ==================== */
function initDictsSets(el) {
  const vennBtns = [...el.querySelectorAll('[data-venn]')];
  const vnA = el.querySelector('#vn-a');
  const vnB = el.querySelector('#vn-b');
  const vnOut = el.querySelector('#vn-out');
  const dkKey = el.querySelector('#dk-key');
  const dkBtn = el.querySelector('#dk-find-btn');
  const lockers = el.querySelector('#dk-lockers');
  const dkOut = el.querySelector('#dk-out');

  const vennData = {
    union: { a: 'rgba(6,182,212,0.42)', b: 'rgba(34,197,94,0.42)', out: 'Union A | B → {1, 2, 3, 4, 5}' },
    inter: { a: 'rgba(6,182,212,0.12)', b: 'rgba(34,197,94,0.12)', out: 'Intersection A & B → {3} (shared!)' },
    diff:  { a: 'rgba(6,182,212,0.52)', b: 'rgba(255,255,255,0.03)', out: 'Difference A − B → {1, 2} (only in A)' },
    sym:   { a: 'rgba(250,204,21,0.3)', b: 'rgba(250,204,21,0.3)', out: 'SymDiff A ^ B → {1, 2, 4, 5} (not shared)' }
  };

  vennBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(vennBtns, b);
    const d = vennData[b.dataset.venn];
    vnA?.setAttribute('fill', d.a);
    vnB?.setAttribute('fill', d.b);
    setText(vnOut, d.out);
  }));
  setText(vnOut, vennData.union.out);

  const albums = {
    'Thriller': 1982,
    'BackInBlack': 1980,
    'DarkSide': 1973,
    'Bodyguard': 1992,
    'Rumours': 1977,
    'AbbeyRoad': 1969
  };

  function openLocker() {
    const k = dkKey?.value.trim() || '';
    const hit = Object.prototype.hasOwnProperty.call(albums, k);
    if (lockers) {
      lockers.innerHTML = Object.entries(albums).map(([name, yr]) => `
        <div class="locker ${name === k ? 'is-open' : ''}">
          <span class="locker-k">${esc(name)}</span>
          <span class="locker-v">${name === k ? '🔓 ' + yr : '🔒'}</span>
        </div>
      `).join('');
    }
    setText(dkOut, hit
      ? `Opened locker "${k}" → ${albums[k]}`
      : `No locker "${k}"! d["${k}"] = 🚨 KeyError · d.get("${k}") = None`);
  }

  dkBtn?.addEventListener('click', openLocker);
  dkKey?.addEventListener('keydown', (e) => { if (e.key === 'Enter') openLocker(); });
  el.querySelectorAll('[data-dk-pre]').forEach((b) => {
    b.addEventListener('click', () => { if (dkKey) { dkKey.value = b.dataset.dkPre; openLocker(); } });
  });
  openLocker();
}

/* ==================== EP 07: VELVET ROPE BOUNCER ==================== */
function initConditions(el) {
  const ageSlider = el.querySelector('#c7-age');
  const ageVal = el.querySelector('#c7-age-v');
  const vipBtn = el.querySelector('#c7-vip-btn');
  const guest = el.querySelector('#c7-guest');
  const bubble = el.querySelector('#c7-bubble');
  const spot = el.querySelector('#c7-spot');
  const rope = el.querySelector('#c7-rope');
  const res = el.querySelector('#c7-res');
  const why = el.querySelector('#c7-why');
  if (!ageSlider || !res) return;

  let vip = false;
  function render() {
    const age = parseInt(ageSlider.value, 10);
    setText(ageVal, String(age));
    if (vipBtn) {
      vipBtn.classList.toggle('is-active', vip);
      vipBtn.textContent = `🎟 VIP Pass: ${vip ? 'True' : 'False'}`;
    }
    setText(bubble, vip ? `Age ${age} + VIP` : `Age: ${age}`);

    if (age > 18 || vip) {
      guest?.setAttribute('style', 'transform: translateX(120px);');
      rope?.classList.add('is-open');
      if (spot) spot.style.background = '#22c55e';
      setText(res, 'COME RIGHT IN!');
      res.style.color = '#4ade80';
      setText(why, vip && age <= 18 ? 'vip_pass is True → Door opens!' : `age (${age}) > 18 → True!`);
    } else if (age === 18) {
      guest?.setAttribute('style', 'transform: translateX(55px);');
      rope?.classList.remove('is-open');
      if (spot) spot.style.background = '#facc15';
      setText(res, 'SIDE STAGE: PINK FLOYD');
      res.style.color = '#fde047';
      setText(why, 'elif age == 18 → True!');
    } else {
      guest?.setAttribute('style', 'transform: translateX(0px);');
      rope?.classList.remove('is-open');
      if (spot) spot.style.background = '#ef4444';
      setText(res, 'WAIT OUTSIDE');
      res.style.color = '#fca5a5';
      setText(why, `else: age (${age}) < 18 and no VIP`);
    }
  }

  ageSlider.addEventListener('input', render);
  vipBtn?.addEventListener('click', () => { vip = !vip; render(); });
  render();
}

/* ==================== EP 08: ENERGY CONVEYOR ==================== */
function initLoops(el) {
  const cells = el.querySelector('#l8-cells');
  const playBtn = el.querySelector('#l8-play');
  const stepBtn = el.querySelector('#l8-step');
  const resetBtn = el.querySelector('#l8-reset');
  const out = el.querySelector('#l8-out');
  const code = el.querySelector('#l8-code');
  const ramFill = el.querySelector('#l8-ram-fill');
  const ramLbl = el.querySelector('#l8-ram-lbl');
  const modeBtns = [...el.querySelectorAll('[data-l8-mode]')];
  if (!cells || !out) return;

  const data = [1, 2, 3, 4, 5, 6, 7, 8];
  let cur = -1;
  let timer = null;
  let mode = 'for';

  const meta = {
    for:  { ram: 45, col: '#facc15', lbl: 'Medium', spell: 'for x in r:\n  if x%2==0: sq.append(x*x)' },
    comp: { ram: 88, col: '#f97316', lbl: 'High (all in RAM)', spell: '[x*x for x in r if x%2==0]' },
    gen:  { ram: 10, col: '#22c55e', lbl: 'Tiny O(1)!', spell: '(x*x for x in r if x%2==0)' }
  };

  function stop() { if (timer) { clearInterval(timer); timer = null; } if (playBtn) playBtn.textContent = 'Run Belt ▶'; }

  function render() {
    const m = meta[mode];
    if (ramFill) { ramFill.style.width = `${m.ram}%`; ramFill.style.background = m.col; }
    setText(ramLbl, m.lbl);
    setText(code, m.spell);

    cells.innerHTML = data.map((v, i) => {
      let cls = '';
      if (i === cur) cls = 'is-scan';
      else if (i < cur) cls = v % 2 === 0 ? 'is-keep' : 'is-drop';
      const label = i < cur && v % 2 === 0 ? `${v*v}` : `${v}`;
      return `<div class="crate ${cls}"><span>${label}</span></div>`;
    }).join('');

    const kept = data.filter((v, i) => i <= cur && v % 2 === 0).map((v) => v * v);
    if (cur < 0) setText(out, 'Press "Run Belt ▶" to watch even crates turn into squares!');
    else {
      const v = data[cur];
      setText(out, v % 2 === 0 ? `Crate ${v} is EVEN → squared to ${v*v}!  Output: [${kept.join(', ')}]` : `Crate ${v} is ODD → dropped down chute!  Output: [${kept.join(', ')}]`);
    }
  }

  function step() {
    cur++;
    if (cur >= data.length) { cur = data.length - 1; stop(); }
    render();
  }

  playBtn?.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (cur >= data.length - 1) cur = -1;
    playBtn.textContent = 'Pause ❚❚';
    step();
    timer = setInterval(step, 460);
  });
  stepBtn?.addEventListener('click', () => { stop(); step(); });
  resetBtn?.addEventListener('click', () => { stop(); cur = -1; render(); });
  modeBtns.forEach((b) => b.addEventListener('click', () => {
    mode = b.dataset.l8Mode;
    setActive(modeBtns, b);
    if (mode === 'comp') cur = data.length - 1;
    render();
  }));
  addCleanup(stop);
  render();
}

/* ==================== EP 09: MAGIC KITCHEN WORD JARS ==================== */
function initFunctions(el) {
  const input = el.querySelector('#f9-text');
  const jars = el.querySelector('#f9-jars');
  const out = el.querySelector('#f9-out');
  if (!input || !jars) return;

  function render() {
    const words = input.value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    const counts = {};
    words.forEach((w) => { counts[w] = (counts[w] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const max = top[0]?.[1] || 1;
    jars.innerHTML = top.map(([w, c]) => `
      <div class="word-jar">
        <div class="jar-fill" style="height:${Math.max(24, (c / max) * 86)}px;">${c}</div>
        <span class="mono" style="font-size:0.65rem; color:#cbd5e1;">${esc(w)}</span>
      </div>
    `).join('');
    setText(out, `${words.length} tokens → ${Object.keys(counts).length} unique jars`);
  }

  input.addEventListener('input', render);
  render();
}

/* ==================== EP 10: SAFETY NET TRAPEZE ==================== */
function initExceptions(el) {
  const btns = [...el.querySelectorAll('[data-ex]')];
  const walker = el.querySelector('#ex-walker');
  const net = el.querySelector('#ex-net');
  const trace = el.querySelector('#ex-trace');
  if (!walker || !trace) return;

  const scenarios = {
    ok:   { x: 'calc(100% - 118px)', y: '34px', net: false, msg: 'GLIDED ACROSS! try succeeded → else ran → finally landed safely.' },
    zero: { x: 'calc(50% - 23px)',   y: '116px', net: true,  msg: 'BOOM ZeroDivisionError! Bounced into except net → finally cleaned up.' },
    val:  { x: 'calc(50% - 23px)',   y: '116px', net: true,  msg: 'BOOM ValueError ("abc" ≠ int)! Caught by except net → finally ran.' },
    idx:  { x: 'calc(50% - 23px)',   y: '116px', net: true,  msg: 'BOOM IndexError (99 out of range)! Caught by except net → finally ran.' },
    key:  { x: 'calc(50% - 23px)',   y: '116px', net: true,  msg: 'BOOM KeyError ("ghost" missing)! Caught by except net → finally ran.' }
  };

  function run(key) {
    const s = scenarios[key] || scenarios.ok;
    walker.style.left = s.x;
    walker.style.top = s.y;
    if (net) {
      net.style.background = s.net ? 'rgba(249,115,22,0.42)' : 'rgba(249,115,22,0.08)';
      net.style.borderStyle = s.net ? 'solid' : 'dashed';
    }
    setText(trace, s.msg);
    trace.style.color = s.net ? '#fdba74' : '#86efac';
  }

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); run(b.dataset.ex); }));
  run('ok');
}

/* ==================== EP 11: CAR BLUEPRINT FACTORY ==================== */
function initVehicles(el) {
  const addBtn = el.querySelector('#veh-add-btn');
  const clrBtn = el.querySelector('#veh-clr-btn');
  const grid = el.querySelector('#veh-grid');
  if (!grid) return;

  const paintPalette = ['#f8fafc', '#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7'];
  const specs = [
    { name: 'Sedan', speed: 200, mileage: 20, seats: 5 },
    { name: 'SUV', speed: 180, mileage: 25, seats: 7 },
    { name: 'Coupe', speed: 260, mileage: 14, seats: 2 },
    { name: 'Van', speed: 155, mileage: 18, seats: 8 }
  ];
  let cars = [
    { ...specs[0], colorIdx: 0 },
    { ...specs[1], colorIdx: 0 }
  ];
  let seq = 2;

  function carSvg(color) {
    return `<svg viewBox="0 0 120 48" width="110" height="44" aria-hidden="true">
      <path d="M18 30l12-16h48l16 16h12a6 6 0 0 1 6 6v4H8v-4a6 6 0 0 1 6-6z" fill="${color}" stroke="#0f172a" stroke-width="2.5"/>
      <path d="M34 16l-8 12h24V16zm22 0v12h28l-10-12z" fill="#0f172a" opacity="0.65"/>
      <circle cx="32" cy="40" r="8" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
      <circle cx="88" cy="40" r="8" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5"/>
    </svg>`;
  }

  function render() {
    if (!cars.length) {
      grid.innerHTML = '<div class="mono" style="color:#94a3b8; font-size:0.76rem;">Showroom empty — click “Stamp New Car”!</div>';
      return;
    }
    grid.innerHTML = cars.map((c, i) => `
      <div class="car-card" data-car-idx="${i}" title="Click to repaint this car only">
        ${carSvg(paintPalette[c.colorIdx])}
        <strong class="mono" style="color:#fb923c; font-size:0.72rem;">v${i + 1} · ${c.name}</strong>
        <span class="mono" style="font-size:0.62rem; color:#cbd5e1;">${c.speed} km/h · ${c.seats} seats</span>
      </div>
    `).join('');
  }

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-car-idx]');
    if (!card) return;
    const idx = parseInt(card.dataset.carIdx, 10);
    cars[idx].colorIdx = (cars[idx].colorIdx + 1) % paintPalette.length;
    render();
  });
  addBtn?.addEventListener('click', () => {
    const p = specs[seq % specs.length];
    cars.push({ ...p, speed: p.speed + (seq % 3) * 5, colorIdx: 0 });
    seq++;
    if (cars.length > 6) cars.shift();
    render();
  });
  clrBtn?.addEventListener('click', () => { cars = []; render(); });
  render();
}

/* ==================== EP 12: WORD DETECTIVE CORKBOARD ==================== */
function initTextAnalyzer(el) {
  const input = el.querySelector('#ta-input');
  const query = el.querySelector('#ta-query');
  const qOut = el.querySelector('#ta-q-out');
  const bars = el.querySelector('#ta-bars');
  if (!input || !query || !bars) return;

  function render() {
    const words = input.value.toLowerCase().replace(/[.,!?;:()"']/g, ' ').split(/\s+/).filter(Boolean);
    const freq = {};
    words.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
    const q = query.value.trim().toLowerCase();
    setText(qOut, `${freq[q] || 0}×`);
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const max = top[0]?.[1] || 1;
    bars.innerHTML = top.map(([w, c]) => `
      <div class="freq-row">
        <span style="color:${w === q ? '#facc15' : '#fef9c3'}; overflow:hidden; text-overflow:ellipsis;">${esc(w)}</span>
        <div class="freq-track"><div class="freq-fill" style="width:${(c / max) * 100}%;"></div></div>
        <span style="text-align:right; color:#fde047;">${c}</span>
      </div>
    `).join('');
  }
  input.addEventListener('input', render);
  query.addEventListener('input', render);
  render();
}

/* ==================== EP 13: GYM FILING ROOM ==================== */
function initCleanFiles(el) {
  const runBtn = el.querySelector('#cf-run-btn');
  const resetBtn = el.querySelector('#cf-reset-btn');
  const activeEl = el.querySelector('#cf-active');
  const inactiveEl = el.querySelector('#cf-inactive');
  if (!activeEl || !inactiveEl) return;

  function draw(rows, target, emptyMsg) {
    if (!rows.length) { target.innerHTML = `<div class="mono" style="font-size:0.7rem; color:#64748b;">${emptyMsg}</div>`; return; }
    target.innerHTML = rows.map((r) => `
      <div class="member-card" style="--mc:${r.active === 'yes' ? '#22c55e' : '#f43f5e'};">
        <span>#${r.id} · ${esc(r.joined)}</span>
        <strong style="color:${r.active === 'yes' ? '#4ade80' : '#fb7185'};">${r.active === 'yes' ? 'ACTIVE' : 'EXPIRED'}</strong>
      </div>
    `).join('');
  }

  function reset() {
    draw(INITIAL_MEMBERS, activeEl, '(empty)');
    draw([], inactiveEl, 'Waiting for cleanFiles()...');
  }
  runBtn?.addEventListener('click', () => {
    draw(INITIAL_MEMBERS.filter((m) => m.active === 'yes'), activeEl, '(none)');
    draw(INITIAL_MEMBERS.filter((m) => m.active === 'no'), inactiveEl, '(none)');
  });
  resetBtn?.addEventListener('click', reset);
  reset();
}

/* ==================== EP 14: PANDAS SPREADSHEET CRANE ==================== */
function initPandas(el) {
  const table = el.querySelector('#df-table');
  const out = el.querySelector('#df-out');
  const btns = [...el.querySelectorAll('[data-df-q]')];
  if (!table || !out) return;

  const cols = ['Name', 'ID', 'Dept', 'Salary'];
  const queries = {
    all:    { msg: 'Showing full warehouse grid — shape (4, 4)', hit: () => false },
    dept:   { msg: 'Column grab: df[["Name", "Dept"]]', hit: (_, c) => c === 'Name' || c === 'Dept' },
    loc:    { msg: 'Label slice (inclusive!): rows 1..2, Name..Dept', hit: (r, c) => (r === 1 || r === 2) && ['Name', 'ID', 'Dept'].includes(c) },
    iloc:   { msg: 'Exact numeric slot: row 0, col 3 → 100000', hit: (r, c) => r === 0 && c === 'Salary' },
    filter: { msg: 'Salary >= 80000 spotlight → Rose & John!', hit: (r) => DF_ROWS[r].Salary >= 80000 }
  };

  function render(key) {
    const q = queries[key] || queries.all;
    table.innerHTML =
      `<tr><th>#</th>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>` +
      DF_ROWS.map((row, ri) => `<tr><th>${ri}</th>${cols.map((c) => `<td class="${q.hit(ri, c) ? 'is-sel' : ''}">${esc(row[c])}</td>`).join('')}</tr>`).join('');
    setText(out, q.msg);
  }
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); render(b.dataset.dfQ); }));
  render('all');
}

/* ==================== EP 15: MATRIX POWER GRID ==================== */
function initNumpy(el) {
  const stage = el.querySelector('#np-stage');
  const code = el.querySelector('#np-code');
  const btns = [...el.querySelectorAll('[data-np-op]')];
  if (!stage || !code) return;

  const A = [[1, 2], [3, 4]];
  const B = [[5, 6], [7, 8]];

  function matHtml(mat, color, prefix, hi = false) {
    return `<div class="mat-box" style="grid-template-columns:repeat(${mat[0].length}, auto); --mc:${color};">
      ${mat.map((row, r) => row.map((v, c) => `<div class="mat-cell ${hi ? 'is-hi' : ''}" data-mat="${prefix}-${r}-${c}">${v}</div>`).join('')).join('')}
    </div>`;
  }

  function render(op) {
    if (op === 'add') {
      const C = A.map((r, i) => r.map((v, j) => v + B[i][j]));
      stage.innerHTML = `${matHtml(A, '#38bdf8', 'A')}<span class="mono" style="font-size:1.3rem;">+</span>${matHtml(B, '#a78bfa', 'B')}<span class="mono" style="font-size:1.3rem;">=</span>${matHtml(C, '#facc15', 'C', true)}`;
      setText(code, 'A + B combines matching slots: 1+5=6, 2+6=8, 3+7=10, 4+8=12');
    } else if (op === 'mul') {
      const C = A.map((r, i) => r.map((v, j) => v * B[i][j]));
      stage.innerHTML = `${matHtml(A, '#38bdf8', 'A')}<span class="mono" style="font-size:1.3rem;">×</span>${matHtml(B, '#a78bfa', 'B')}<span class="mono" style="font-size:1.3rem;">=</span>${matHtml(C, '#facc15', 'C', true)}`;
      setText(code, 'A * B multiplies slot-by-slot: 1×5=5, 2×6=12, 3×7=21, 4×8=32');
    } else if (op === 'dot') {
      const C = [
        [A[0][0]*B[0][0]+A[0][1]*B[1][0], A[0][0]*B[0][1]+A[0][1]*B[1][1]],
        [A[1][0]*B[0][0]+A[1][1]*B[1][0], A[1][0]*B[0][1]+A[1][1]*B[1][1]]
      ];
      stage.innerHTML = `${matHtml(A, '#38bdf8', 'A')}<span class="mono" style="font-size:1.2rem;">@</span>${matHtml(B, '#a78bfa', 'B')}<span class="mono" style="font-size:1.3rem;">=</span>${matHtml(C, '#facc15', 'C', true)}`;
      setText(code, 'Hover any golden output cell to trace its Row · Column laser beam!');
      stage.querySelectorAll('[data-mat^="C-"]').forEach((cell) => {
        cell.addEventListener('mouseenter', () => {
          const [, r, c] = cell.dataset.mat.split('-').map(Number);
          stage.querySelectorAll('.mat-cell').forEach((x) => x.classList.remove('is-hi'));
          cell.classList.add('is-hi');
          [0, 1].forEach((k) => {
            stage.querySelector(`[data-mat="A-${r}-${k}"]`)?.classList.add('is-hi');
            stage.querySelector(`[data-mat="B-${k}-${c}"]`)?.classList.add('is-hi');
          });
          setText(code, `C[${r},${c}] = (${A[r][0]}×${B[0][c]}) + (${A[r][1]}×${B[1][c]}) = ${C[r][c]}`);
        });
      });
    } else {
      const T = [[A[0][0], A[1][0]], [A[0][1], A[1][1]]];
      stage.innerHTML = `${matHtml(A, '#38bdf8', 'A')}<span class="mono" style="font-size:1.2rem;">.T ➜</span>${matHtml(T, '#facc15', 'C', true)}`;
      setText(code, 'A.T flips rows into columns across the diagonal!');
    }
  }
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); render(b.dataset.npOp); }));
  render('add');
}

/* ==================== EP 16: CLOUD COURIER DRONE ==================== */
function initApis(el) {
  const btns = [...el.querySelectorAll('[data-api]')];
  const drone = el.querySelector('#api-drone');
  const tag = el.querySelector('#api-drone-tag');
  const urlEl = el.querySelector('#api-url');
  const statusEl = el.querySelector('#api-status');
  const jsonEl = el.querySelector('#api-json');
  if (!drone || !urlEl || !jsonEl) return;

  let t1 = null;
  let t2 = null;
  addCleanup(() => { clearTimeout(t1); clearTimeout(t2); });

  function fly(key) {
    const s = API_SAMPLES[key] || API_SAMPLES.nba;
    setText(urlEl, s.url + '\n' + s.code);
    setText(statusEl, 'Fetching...');
    setText(jsonEl, '// Drone en route to cloud server...');
    setText(tag, 'GET →');
    drone.style.left = 'calc(100% - 170px)';
    clearTimeout(t1); clearTimeout(t2);
    t1 = setTimeout(() => {
      setText(statusEl, '200 OK ✓');
      setText(tag, '← JSON');
      drone.style.left = '90px';
    }, 680);
    t2 = setTimeout(() => {
      setText(jsonEl, s.json);
      setText(tag, 'DELIVERED!');
    }, 1360);
  }

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); fly(b.dataset.api); }));
  fly('nba');
}

/* ==================== EP 17: WORLD ECONOMY BAR RACE ==================== */
function initGdp(el) {
  const bars = el.querySelector('#gdp-bars');
  const note = el.querySelector('#gdp-step-note');
  const btns = [...el.querySelectorAll('[data-gdp-unit]')];
  if (!bars) return;

  const palette = ['#38bdf8', '#f43f5e', '#facc15', '#a78bfa', '#22c55e'];

  function render(unit) {
    const isB = unit === 'billion';
    const max = GDP_ROWS[0].millions;
    bars.innerHTML = GDP_ROWS.map((row, i) => {
      const pct = Math.max(14, (row.millions / max) * 100);
      const val = isB ? `$${(row.millions / 1000).toFixed(2)}B` : `$${row.millions.toLocaleString('en-US')}M`;
      return `
        <div class="gdp-row">
          <strong style="color:#f1f5f9;">#${row.rank} ${esc(row.country)}</strong>
          <div class="gdp-track"><div class="gdp-fill" style="width:${pct}%; background:${palette[i]};">${isB ? 'ROUNDED' : 'RAW'}</div></div>
          <span style="text-align:right; color:${isB ? '#4ade80' : '#fde047'}; font-weight:700;">${val}</span>
        </div>
      `;
    }).join('');
    setText(note, isB ? 'Transformed! df["GDP"] = np.round(df["GDP"] / 1000, 2) → ready for Largest_economies.csv' : 'Raw scraped Wikipedia values (in Million USD). Click "Cleaned ÷ 1000"!');
  }
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); render(b.dataset.gdpUnit); }));
  render('million');
}

/* ==================== EP 18: WEBPAGE SPIDER-BOT ==================== */
function initBs4(el) {
  const btns = [...el.querySelectorAll('[data-bs]')];
  const out = el.querySelector('#bs-out');
  const card = el.querySelector('#bs-card');
  const ids = {
    h3:     { els: ['bs-h3'], out: '🕷 Grabbed <h3>:\n"LeBron James"' },
    p:      { els: ['bs-p1', 'bs-p2'], out: '🕷 Grabbed all <p> tags:\n[\n  "Salary: $47.6M",\n  "Team: Lakers"\n]' },
    a:      { els: ['bs-a1'], out: '🕷 Grabbed <a> link:\nhref = "/player/23"\ntext = "Profile →"' },
    parent: { els: ['bs-card'], out: '🕷 Climbed up to h3.parent:\n<div class="mini-card"> (contains title, salary, team, link!)</div>' }
  };

  function render(key) {
    el.querySelectorAll('.is-caught').forEach((x) => x.classList.remove('is-caught'));
    const q = ids[key] || ids.h3;
    q.els.forEach((id) => el.querySelector(`#${id}`)?.classList.add('is-caught'));
    setText(out, q.out);
    void card;
  }
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); render(b.dataset.bs); }));
  render('h3');
}

/* ==================== EP 19: 3-STAGE DATA FACTORY ==================== */
function initEtl(el) {
  const btns = [...el.querySelectorAll('[data-etl]')];
  const stages = [0, 1, 2].map((i) => el.querySelector(`#etl-${i}`));
  const activate = (idx) => stages.forEach((st, i) => st?.classList.toggle('is-active', i === idx));
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); activate(parseInt(b.dataset.etl, 10)); }));
  activate(0);
}

/* ==================== EP 20: HERO GADGETS & ASYNC RACE ==================== */
function initNotesTools(el) {
  const btns = [...el.querySelectorAll('[data-nt]')];
  const titleEl = el.querySelector('#nt-title');
  const descEl = el.querySelector('#nt-desc');
  const codeEl = el.querySelector('#nt-code');
  const raceBtn = el.querySelector('#nt-race-btn');
  const syncDot = el.querySelector('#nt-sync');
  const asyncDot = el.querySelector('#nt-async');

  function show(key) {
    const t = NOTES_POWER_TOOLS[key] || NOTES_POWER_TOOLS.decorator;
    setText(titleEl, t.title); setText(descEl, t.desc); setText(codeEl, t.code);
  }
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); show(b.dataset.nt); }));

  let raceTimer = null;
  const stop = () => { if (raceTimer) { clearInterval(raceTimer); raceTimer = null; } };
  raceBtn?.addEventListener('click', () => {
    stop();
    let tick = 0;
    if (syncDot) syncDot.style.left = '8px';
    if (asyncDot) asyncDot.style.left = '8px';
    raceTimer = setInterval(() => {
      tick += 2.5;
      const syncPct = Math.min(82, tick * 0.55);
      const asyncPct = Math.min(82, tick * 1.75);
      if (syncDot) syncDot.style.left = `calc(${syncPct}% + 6px)`;
      if (asyncDot) asyncDot.style.left = `calc(${asyncPct}% + 6px)`;
      if (syncPct >= 82 && asyncPct >= 82) stop();
    }, 60);
  });
  addCleanup(stop);
  show('decorator');
}

/* ==================== EP 21: LIVE CODING ARCADE (ZERO AUTO-RUN) ==================== */
function initPlayground(el) {
  const editor = el.querySelector('#mp-pg-editor');
  const shell = el.querySelector('#mp-pg-shell');
  const runBtn = el.querySelector('#mp-pg-run');
  const preBtns = [...el.querySelectorAll('[data-mp-pre]')];
  const missions = [...el.querySelectorAll('[data-pm]')];
  if (!editor || !shell || !runBtn) return;

  function markMissions(src) {
    const checks = {
      list: /\[.*\]|\.append\(|\.extend\(/.test(src),
      func: /\bdef\s+\w+\s*\(/.test(src),
      exc: /\btry\s*:/.test(src) && /\bexcept\b/.test(src),
      oop: /\bclass\s+\w+/.test(src),
      ta: /replace\(|lower\(|freqAll|freqOf/.test(src),
      comp: /\[\s*.+\s+for\s+\w+\s+in\s+.+\]/.test(src)
    };
    missions.forEach((m) => { if (checks[m.dataset.pm]) m.classList.add('is-done'); });
  }
  const showReady = (label) => {
    shell.innerHTML = `<span style="color:#64748b;">Loaded ${esc(label)} — press <strong>▶ Run Code</strong> or <strong>Ctrl+Enter</strong> to execute.</span>`;
  };
  function execute() {
    const src = editor.value;
    const res = runPy(src);
    const lines = [`<span style="color:#38bdf8;">&gt;&gt;&gt; %Run lab.py</span>`];
    res.stdout.forEach((l) => lines.push(`<span style="color:#86efac;">${esc(l)}</span>`));
    res.errors.forEach((e) => lines.push(`<span style="color:#fca5a5;">${esc(e)}</span>`));
    if (!res.stdout.length && !res.errors.length) lines.push('<span style="color:#94a3b8;">(no output)</span>');
    lines.push(`<span style="color:#64748b;">&gt;&gt;&gt; Done (${res.elapsedMs.toFixed(1)} ms)</span>`);
    shell.innerHTML = lines.join('\n');
    if (!res.errors.length) markMissions(src);
  }
  preBtns.forEach((btn) => btn.addEventListener('click', () => {
    if (LAB_PRESETS[btn.dataset.mpPre]) {
      setActive(preBtns, btn);
      editor.value = LAB_PRESETS[btn.dataset.mpPre];
      showReady(btn.textContent.trim());
    }
  }));
  runBtn.addEventListener('click', execute);
  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); execute(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const s = editor.selectionStart, end = editor.selectionEnd;
      editor.value = editor.value.slice(0, s) + '    ' + editor.value.slice(end);
      editor.selectionStart = editor.selectionEnd = s + 4;
    }
  });
  editor.value = LAB_PRESETS.shopping;
  preBtns[0]?.classList.add('is-active');
  showReady('Lab 5 Shop');
}

/* ==================== EP 22: SPELLBOOK CHEAT SHEET ==================== */
function initCheatSheet(el) {
  const tbody = el.querySelector('#cs-tbody');
  const search = el.querySelector('#cs-search');
  const countEl = el.querySelector('#cs-count');
  const catBtns = [...el.querySelectorAll('[data-cs-cat]')];
  if (!tbody) return;

  let activeCat = 'All';
  function render() {
    const q = (search?.value || '').trim().toLowerCase();
    const rows = MYPYTHON_CHEATSHEET.filter((r) => (activeCat === 'All' || r.cat === activeCat) &&
      (!q || [r.cmd, r.cat, r.syntax, r.example, r.desc].some((f) => f.toLowerCase().includes(q))));
    setText(countEl, `${rows.length} / ${MYPYTHON_CHEATSHEET.length} spells`);
    tbody.innerHTML = rows.map((r) => `
      <tr>
        <td><strong>${esc(r.cmd)}</strong><br><span class="cs-badge" style="color:${r.color};">${esc(r.cat)}</span></td>
        <td><pre class="cs-pre">${esc(r.syntax)}</pre></td>
        <td><button type="button" class="cs-copy" data-copy="${esc(r.example)}" title="Click to copy">${esc(r.example)}</button></td>
        <td>${esc(r.desc)}</td>
      </tr>
    `).join('');
  }
  tbody.addEventListener('click', (e) => {
    const btn = e.target.closest('.cs-copy');
    if (!btn) return;
    navigator.clipboard?.writeText(btn.dataset.copy || '').catch(() => {});
    const prev = btn.textContent;
    btn.textContent = '✓ Copied!';
    setTimeout(() => { btn.textContent = prev; }, 900);
  });
  catBtns.forEach((b) => b.addEventListener('click', () => { activeCat = b.dataset.csCat; setActive(catBtns, b); render(); }));
  search?.addEventListener('input', render);
  render();
}

/* ==================== DISPATCHER ==================== */
export function wireSlideInteractions(slideEl, router) {
  clearCleanups();
  if (!slideEl) return;
  initHero(slideEl, router);
  initAdventureMap(slideEl, router);
  initParcelMachine(slideEl, router);
  initStringsRegex(slideEl);
  initListsTuples(slideEl);
  initDictsSets(slideEl);
  initConditions(slideEl);
  initLoops(slideEl);
  initFunctions(slideEl);
  initExceptions(slideEl);
  initVehicles(slideEl);
  initTextAnalyzer(slideEl);
  initCleanFiles(slideEl);
  initPandas(slideEl);
  initNumpy(slideEl);
  initApis(slideEl);
  initGdp(slideEl);
  initBs4(slideEl);
  initEtl(slideEl);
  initNotesTools(slideEl);
  initPlayground(slideEl);
  initCheatSheet(slideEl);
}
