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
import { PYTHON_BUILTINS, BUILTIN_CATS } from '../data/builtins.data.js';
import { runPy, sliceSeq } from './py-runner.js';
import { COACHES } from '../three/coaches.data.js';
import { mountTrainViewer } from '../three/train-viewer.js?v=12';
import { mountBaggageScanner } from '../three/baggage-scanner.js';
import { mountFunctionStudio3D } from '../three/chai-machine-3d.js';
import { mountTrapeze3D } from '../three/trapeze-3d.js';
import { mountOopShowroom3D } from '../three/oop-showroom-3d.js?v=9';
import { mountTextScanner3D } from '../three/text-scanner-3d.js?v=3';
import { mountDiaryDesk3D } from '../three/diary-desk-3d.js?v=5';
import { mountPandasWarehouse3D } from '../three/pandas-warehouse-3d.js?v=2';
import { mountNumpyLab3D } from '../three/numpy-lab-3d.js?v=4';
import { mountApiBistro3D } from '../three/api-bistro-3d.js?v=3';
import { mountGdpDesk3D } from '../three/gdp-desk-3d.js?v=4';
import { mountEtlFactory3D } from '../three/etl-factory-3d.js?v=2';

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
  const departBtn = el.querySelector('#tr-depart');
  const returnBtn = el.querySelector('#tr-return');
  const rainBtn = el.querySelector('#tr-rain');
  const soundBtn = el.querySelector('#tr-sound');
  const throttleEl = el.querySelector('#tr-throttle');
  const leverGate = el.querySelector('#tr-lever-gate');
  const leverHandle = el.querySelector('#tr-lever-handle');
  const leverFill = el.querySelector('#tr-lever-fill');
  const leverLed = el.querySelector('#tr-lever-led');
  const thSpdEl = el.querySelector('#tr-th-spd');
  const thNotchEl = el.querySelector('#tr-th-notch');
  const thTicks = [...el.querySelectorAll('.tr3d-tick[data-notch]')];

  function paintLever(notch) {
    // Notch range -2 (bottom, 100% top offset) .. +8 (top, 0% top offset)
    const fracFromTop = (8 - notch) / 10;
    const pct = fracFromTop * 100;
    if (leverHandle) {
      leverHandle.style.top = `${pct}%`;
      leverHandle.setAttribute('aria-valuenow', String(notch));
    }
    if (leverFill) {
      if (notch > 0) {
        leverFill.style.bottom = '20%';
        leverFill.style.height = `${notch * 10}%`;
        leverFill.style.background = notch >= 7
          ? 'linear-gradient(180deg, #facc15, #10b981)'
          : 'linear-gradient(180deg, #34d399, #059669)';
        leverFill.style.boxShadow = '0 0 8px rgba(16, 185, 129, 0.75)';
      } else if (notch < 0) {
        const dropPct = Math.abs(notch) * 10;
        leverFill.style.bottom = `${20 - dropPct}%`;
        leverFill.style.height = `${dropPct}%`;
        leverFill.style.background = 'linear-gradient(180deg, #fb7185, #be123c)';
        leverFill.style.boxShadow = '0 0 8px rgba(244, 63, 94, 0.8)';
      } else {
        leverFill.style.height = '0%';
      }
    }
    if (leverLed) {
      const col = notch < 0 ? '#fb7185' : notch === 0 ? '#facc15' : notch >= 7 ? '#fde047' : '#34d399';
      leverLed.style.background = col;
      leverLed.style.boxShadow = `0 0 8px ${col}`;
    }
  }
  paintLever(0);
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
    panel.style.setProperty('--pc', '#dc2626');
    const buildTicketHtml = (idx, pnr) => {
      const dest = COACHES[idx] || COACHES[0];
      const berth = String((idx * 3 + 7) % 72 + 1).padStart(3, '0');
      const fare = (120 + idx * 14.75).toFixed(2);
      const retFare = (parseFloat(fare) * 2).toFixed(2);
      return `
        <div class="tr-tkt-card">
          <div class="tr-tkt-head">
            <div class="tr-tkt-head-left">
              <strong>Boarding Pass</strong>
              <span>Codeville Express · ${esc(dest.code)}</span>
            </div>
            <div class="tr-tkt-head-right">TRAIN TICKET 🚆</div>
          </div>
          <div class="tr-tkt-body">
            <div class="tr-tkt-barcode" aria-hidden="true"></div>
            <div class="tr-tkt-grid">
              <div class="tr-tkt-field is-wide"><small>PASSENGER</small><b>Py Explorer</b></div>
              <div class="tr-tkt-field"><small>FARE</small><b>₹${fare}</b></div>
              <div class="tr-tkt-field"><small>FROM</small><b>BSW</b></div>
              <div class="tr-tkt-field"><small>TO</small><b>${esc(dest.code)}</b></div>
              <div class="tr-tkt-field"><small>RETURN</small><b>₹${retFare}</b></div>
              <div class="tr-tkt-field"><small>CLASS</small><b>${esc(dest.code)}</b></div>
              <div class="tr-tkt-field"><small>DEPART</small><b>18.45</b></div>
              <div class="tr-tkt-field"><small>BERTH</small><b>${berth}</b></div>
            </div>
          </div>
          <div class="tr-tkt-foot">
            <span>PNR: ${esc(pnr)} · ${esc(dest.milestone)}</span>
            <strong>CNF ✓</strong>
          </div>
        </div>
      `;
    };

    let bookedIdx = cur;
    let curPnr = `PY3-${Math.floor(1000 + Math.random() * 9000)}`;
    panel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
        <span class="mono" style="background:#38bdf8; color:#06101c; font-weight:800; font-size:0.64rem; padding:2px 8px; border-radius:999px;">🎫 TICKET COUNTER</span>
        <span class="mono" style="font-size:0.6rem; color:#bae6fd;">UTS / PRS · BSW</span>
      </div>
      <label class="mono" for="tkt-dest" style="font-size:0.58rem; color:#94a3b8;">DESTINATION COACH:</label>
      <select id="tkt-dest" class="py-input tkt-select" style="font-size:0.68rem; padding:5px 28px 5px 8px;">
        ${COACHES.map((c, i) => `<option value="${i}" ${i === cur ? 'selected' : ''}>${esc(c.code)} · ${esc(c.milestone)}</option>`).join('')}
      </select>
      <div id="tkt-pass">${buildTicketHtml(bookedIdx, curPnr)}</div>
      <div style="display:flex; gap:5px; margin-top:auto;">
        <button id="tkt-book-btn" type="button" class="board-btn" style="flex:1; background:#dc2626; border-color:#ef4444; color:#fff;">🎫 Print</button>
        <button id="tkt-board-btn" type="button" class="board-btn" style="flex:1.25;">Board ${esc(COACHES[bookedIdx].code)} →</button>
      </div>
      <button id="tkt-back-btn" type="button" class="ui-btn" style="padding:4px 8px; font-size:0.64rem;">← Back to Train</button>
    `;
    const destSel = panel.querySelector('#tkt-dest');
    const passEl = panel.querySelector('#tkt-pass');
    const boardBtn = panel.querySelector('#tkt-board-btn');
    const syncTicket = (regenPnr = false) => {
      bookedIdx = parseInt(destSel?.value || '0', 10);
      if (regenPnr) curPnr = `PY3-${Math.floor(1000 + Math.random() * 9000)}`;
      if (passEl) passEl.innerHTML = buildTicketHtml(bookedIdx, curPnr);
      if (boardBtn) boardBtn.textContent = `Board ${COACHES[bookedIdx].code} →`;
    };
    destSel?.addEventListener('change', () => syncTicket(false));
    panel.querySelector('#tkt-book-btn')?.addEventListener('click', () => syncTicket(true));
    boardBtn?.addEventListener('click', () => router?.goTo(COACHES[bookedIdx].slide));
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
    },
    onTrainStatus({ notch = 0, departing, speedKmh, distanceM, atStation, zone, soundOn }) {
      if (departBtn) {
        departBtn.textContent = departing ? '■ Stop' : '🚆 Depart';
        departBtn.style.background = departing ? '#be123c' : '#059669';
        departBtn.style.borderColor = departing ? '#fb7185' : '#10b981';
      }
      if (returnBtn) {
        returnBtn.style.display = atStation && !departing ? 'none' : '';
      }
      if (soundBtn && typeof soundOn === 'boolean') {
        soundBtn.classList.toggle('is-active', soundOn);
        soundBtn.textContent = soundOn ? '🔊 Sound' : '🔇 Sound';
      }
      // Sync right-most brushed-steel WAP-7 Master Controller Lever UI
      if (throttleEl && String(notch) !== throttleEl.value) throttleEl.value = String(notch);
      paintLever(notch);
      if (thSpdEl) {
        thSpdEl.textContent = String(speedKmh);
        thSpdEl.style.color = notch < 0 ? '#fb7185' : notch >= 7 ? '#facc15' : '#4ade80';
      }
      if (thNotchEl) {
        const lbl = notch === -2 ? 'EMERG · B2' : notch === -1 ? 'BRAKE · B1' : notch === 0 ? 'IDLE · N' : `NOTCH ${notch}`;
        thNotchEl.textContent = lbl;
        thNotchEl.style.color = notch < 0 ? '#fda4af' : notch === 0 ? '#cbd5e1' : '#6ee7b7';
      }
      if (thTicks.length) {
        let best = thTicks[0];
        let bestDiff = Infinity;
        thTicks.forEach((b) => {
          const d = Math.abs(parseInt(b.dataset.notch, 10) - notch);
          if (d < bestDiff) { bestDiff = d; best = b; }
        });
        thTicks.forEach((b) => b.classList.toggle('is-active', b === best));
      }
      const zoneTag = zone === 'mountain'
        ? ' · ⛰ HIMALAYA PASS TUNNEL'
        : zone === 'underwater'
          ? ' · 🌊 AQUA STRAIT UNDERWATER'
          : '';
      if (departing || speedKmh > 0) {
        setText(posBadge, `🚆 ${departing ? 'CRUISING' : 'BRAKING'} · ${speedKmh} km/h · ${distanceM} m${zoneTag}`);
      } else if (!atStation) {
        setText(posBadge, `⏹ HALTED · ${distanceM} m from BSW${zoneTag}`);
      } else {
        const c = COACHES[cur];
        setText(posBadge, c.isEngine ? 'WAP-7 · PYTHON 3 INTERPRETER' : `${c.code} · ${c.milestone}`);
      }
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
  departBtn?.addEventListener('click', () => {
    stopAuto();
    viewer.toggleDepart();
  });
  returnBtn?.addEventListener('click', () => {
    stopAuto();
    viewer.returnToStation();
  });
  rainBtn?.addEventListener('click', () => {
    const on = viewer.toggleRain();
    rainBtn.classList.toggle('is-active', on);
    rainBtn.textContent = on ? '❄ Snow' : '☁ Clear';
  });
  soundBtn?.addEventListener('click', () => {
    const on = viewer.toggleSound();
    soundBtn.classList.toggle('is-active', on);
    soundBtn.textContent = on ? '🔊 Sound' : '🔇 Sound';
  });
  throttleEl?.addEventListener('input', () => {
    stopAuto();
    viewer.setNotch(parseInt(throttleEl.value, 10));
  });
  // Direct draggable / clickable / scrollable 3D-shaded train throttle lever!
  if (leverGate && leverHandle) {
    let dragging = false;
    const notchFromClientY = (clientY) => {
      const rect = leverGate.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      return Math.round(8 - t * 10);
    };
    const applyNotch = (n) => {
      stopAuto();
      paintLever(n);
      viewer.setNotch(n);
    };
    leverGate.addEventListener('pointerdown', (e) => {
      dragging = true;
      leverHandle.classList.add('is-dragging');
      leverGate.setPointerCapture?.(e.pointerId);
      applyNotch(notchFromClientY(e.clientY));
    });
    leverGate.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      applyNotch(notchFromClientY(e.clientY));
    });
    const endDrag = () => {
      dragging = false;
      leverHandle.classList.remove('is-dragging');
    };
    leverGate.addEventListener('pointerup', endDrag);
    leverGate.addEventListener('pointercancel', endDrag);
    leverGate.addEventListener('wheel', (e) => {
      e.preventDefault();
      const curN = parseInt(leverHandle.getAttribute('aria-valuenow') || '0', 10);
      applyNotch(Math.max(-2, Math.min(8, curN + (e.deltaY < 0 ? 1 : -1))));
    }, { passive: false });
    leverHandle.addEventListener('keydown', (e) => {
      const curN = parseInt(leverHandle.getAttribute('aria-valuenow') || '0', 10);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); applyNotch(Math.min(8, curN + 1)); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); applyNotch(Math.max(-2, curN - 1)); }
      else if (e.key === '0' || e.key === ' ') { e.preventDefault(); applyNotch(0); }
    });
  }
  thTicks.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopAuto();
      viewer.setNotch(parseInt(btn.dataset.notch, 10));
    });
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
      if (a === 0 || b === 0) return `<span class="mono" style="font-size:0.68rem; color:#64748b;">0 tiles</span>`;
      const gap = a > 12 || b > 6 ? 1.5 : 2.5;
      const maxW = Math.floor((196 - (a - 1) * gap) / a);
      const maxH = Math.floor((54 - (b - 1) * gap) / b);
      const sz = Math.max(3, Math.min(12, maxW, maxH));
      const cells = Array.from({ length: a * b }, () => `<span class="op-mul-tile" style="width:${sz}px; height:${sz}px; border-radius:${sz >= 7 ? 2 : 1}px;"></span>`).join('');
      return `<div class="op-mul-grid" style="grid-template-columns:repeat(${a}, ${sz}px); grid-auto-rows:${sz}px; gap:${gap}px;">${cells}</div>`;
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
    // '**' Exponential Power Line Chart (SVG smooth polyline + area fill + dots)
    const expSteps = Math.max(2, Math.min(7, b + 1));
    const vals = Array.from({ length: expSteps }, (_, i) => Math.pow(a, i));
    const maxV = Math.max(1, ...vals);
    const W = 280, H = 62, padX = 20, padY = 10;
    const pts = vals.map((v, i) => {
      const x = padX + (i / (expSteps - 1)) * (W - padX * 2);
      const y = H - padY - (v / maxV) * (H - padY * 2);
      return { x, y, v, i };
    });
    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${H - padY} L ${pts[0].x.toFixed(1)} ${H - padY} Z`;
    const fmt = (n) => (n > 9999 ? n.toExponential(0) : String(n));
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="58" aria-label="Exponent line chart">
      <line x1="${padX}" y1="${H - padY}" x2="${W - padX}" y2="${H - padY}" stroke="rgba(148,163,184,0.28)" stroke-width="1.5"/>
      <line x1="${padX}" y1="${padY}" x2="${W - padX}" y2="${padY}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="4 4" stroke-width="1"/>
      <path d="${areaD}" fill="rgba(244,63,94,0.2)"/>
      <path d="${lineD}" fill="none" stroke="#fb7185" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="#fef08a" stroke="#e11d48" stroke-width="1.8"/>`).join('')}
      <text x="${pts[0].x.toFixed(1)}" y="${H - 1}" text-anchor="middle" font-family="monospace" font-size="7.5" fill="#94a3b8">${a}^0</text>
      <text x="${pts[pts.length - 1].x.toFixed(1)}" y="${H - 1}" text-anchor="middle" font-family="monospace" font-size="7.5" fill="#fda4af">${a}^${expSteps - 1}=${fmt(vals[vals.length - 1])}</text>
    </svg>`;
  }

  function updateClock() {
    if (!opA || !opB || !crewGrid) return;
    const a = parseInt(opA.value, 10);
    const b = parseInt(opB.value, 10);
    setText(opAV, String(a));
    setText(opBV, String(b));
    syncLeverVisuals(a, b);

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

  // Sync 3D vertical cab throttle lever visuals
  const slotA = el.querySelector('#cab-slot-a');
  const slotB = el.querySelector('#cab-slot-b');
  const knobA = el.querySelector('#cab-knob-a');
  const knobB = el.querySelector('#cab-knob-b');
  const fillA = el.querySelector('#cab-fill-a');
  const fillB = el.querySelector('#cab-fill-b');

  function syncLeverVisuals(a, b) {
    const pctA = Math.max(0, Math.min(100, (a / 20) * 100));
    const pctB = Math.max(0, Math.min(100, (b / 10) * 100));
    if (knobA) knobA.style.bottom = `${pctA}%`;
    if (fillA) fillA.style.height = `${pctA}%`;
    if (knobB) knobB.style.bottom = `${pctB}%`;
    if (fillB) fillB.style.height = `${pctB}%`;
    slotA?.setAttribute('aria-valuenow', String(a));
    slotB?.setAttribute('aria-valuenow', String(b));
  }

  function wireLever(slotEl, inputEl, maxVal) {
    if (!slotEl || !inputEl) return;
    let draggingLever = false;
    function setFromClientY(clientY) {
      const r = slotEl.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, 1 - (clientY - r.top) / r.height));
      inputEl.value = String(Math.round(t * maxVal));
      updateClock();
    }
    const onMove = (e) => { if (draggingLever) setFromClientY(e.clientY); };
    const onUp = () => {
      draggingLever = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    slotEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      draggingLever = true;
      setFromClientY(e.clientY);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    slotEl.addEventListener('keydown', (e) => {
      const cur = parseInt(inputEl.value, 10);
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { inputEl.value = String(Math.min(maxVal, cur + 1)); updateClock(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { inputEl.value = String(Math.max(0, cur - 1)); updateClock(); }
    });
    addCleanup(onUp);
  }
  wireLever(slotA, opA, 20);
  wireLever(slotB, opB, 10);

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

/* ==================== EP 04: COACH 2S — 4-CHAPTER STRINGS & REGEX ==================== */
function initStringsRegex(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep4-step]')];
  const panels = [...el.querySelectorAll('[data-ep4-panel]')];
  const msg = el.querySelector('#ep4-story-msg');
  const spell = el.querySelector('#ep4-spell');
  if (!tabs.length || !panels.length) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) renderSlice();
    else if (idx === 1) renderWorkshop();
    else if (idx === 2) renderFormat();
    else renderRegex();
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep4Step, 10))));

  /* --- Chapter 1: Second-Sitting Train Seat Row Slicer + Immutability + Escapes --- */
  const ruler = el.querySelector('#s4-ruler');
  const sEl = el.querySelector('#s4-s');
  const eEl = el.querySelector('#s4-e');
  const stEl = el.querySelector('#s4-st');
  const svEl = el.querySelector('#s4-sv');
  const evEl = el.querySelector('#s4-ev');
  const stvEl = el.querySelector('#s4-stv');
  const out = el.querySelector('#s4-out');
  const lockToast = el.querySelector('#s4-lock-toast');
  const escOut = el.querySelector('#s4-esc-out');
  const escBtns = [...el.querySelectorAll('[data-esc]')];
  const sample = 'Michael Jackson';
  let lockTimer = null;
  addCleanup(() => clearTimeout(lockTimer));

  function hitsFor(len, start, stop, step) {
    const hits = new Set();
    if (step === 0) return hits;
    const norm = (v) => {
      let n = v < 0 ? v + len : v;
      return step > 0 ? Math.max(0, Math.min(len, n)) : Math.max(-1, Math.min(len - 1, n));
    };
    const s0 = norm(start);
    const s1 = norm(stop);
    if (step > 0) for (let i = s0; i < s1; i += step) hits.add(i);
    else for (let i = s0; i > s1; i += step) hits.add(i);
    return hits;
  }

  const slotS = el.querySelector('#s4-slot-s');
  const slotE = el.querySelector('#s4-slot-e');
  const slotSt = el.querySelector('#s4-slot-st');
  const colSt = el.querySelector('#s4-col-st');

  function syncBipolarHLever(slotEl, fillEl, knobEl, val, min, max) {
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    const zeroPct = Math.max(0, Math.min(100, ((0 - min) / (max - min)) * 100));
    if (knobEl) knobEl.style.left = `${pct}%`;
    if (fillEl) {
      fillEl.style.left = `${Math.min(pct, zeroPct)}%`;
      fillEl.style.width = `${Math.abs(pct - zeroPct)}%`;
    }
    slotEl?.setAttribute('aria-valuenow', String(val));
  }

  function wireHRangeLever(slotEl, inputEl, onUpdate, { min, max, step = 1 }) {
    if (!slotEl || !inputEl) return;
    let dragging = false;
    const clampSnap = (raw) => {
      const clamped = Math.max(min, Math.min(max, raw));
      const snapped = Math.round((clamped - min) / step) * step + min;
      return step < 1 ? Number(Math.max(min, Math.min(max, snapped)).toFixed(2)) : Math.max(min, Math.min(max, snapped));
    };
    const setFromClientX = (clientX) => {
      const r = slotEl.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      inputEl.value = String(clampSnap(min + t * (max - min)));
      onUpdate();
    };
    const onMove = (ev) => { if (dragging) setFromClientX(ev.clientX); };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      slotEl.classList.remove('is-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    slotEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      dragging = true;
      slotEl.classList.add('is-dragging');
      slotEl.focus({ preventScroll: true });
      setFromClientX(ev.clientX);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    slotEl.addEventListener('keydown', (ev) => {
      const cur = parseFloat(inputEl.value);
      const jump = ev.shiftKey ? step * 5 : step;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
        ev.preventDefault();
        inputEl.value = String(clampSnap(cur + jump));
        onUpdate();
      } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
        ev.preventDefault();
        inputEl.value = String(clampSnap(cur - jump));
        onUpdate();
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        inputEl.value = String(min);
        onUpdate();
      } else if (ev.key === 'End') {
        ev.preventDefault();
        inputEl.value = String(max);
        onUpdate();
      }
    });
    addCleanup(onUp);
  }

  function renderSlice() {
    if (!ruler || !sEl || !eEl || !stEl || !out) return;
    const s = parseInt(sEl.value, 10);
    const e = parseInt(eEl.value, 10);
    const st = parseInt(stEl.value, 10);
    setText(svEl, String(s)); setText(evEl, String(e)); setText(stvEl, String(st));
    syncBipolarHLever(slotS, el.querySelector('#s4-fill-s'), el.querySelector('#s4-knob-s'), s, -15, 15);
    syncBipolarHLever(slotE, el.querySelector('#s4-fill-e'), el.querySelector('#s4-knob-e'), e, -15, 15);
    syncBipolarHLever(slotSt, el.querySelector('#s4-fill-st'), el.querySelector('#s4-knob-st'), st, -3, 3);
    colSt?.classList.toggle('is-rev', st < 0);
    colSt?.classList.toggle('is-err', st === 0);
    const hits = hitsFor(sample.length, s, e, st);

    ruler.innerHTML = sample.split('').map((ch, i) => `
      <button type="button" class="ep4-seat ${hits.has(i) ? 'is-hit' : ''}" data-seat="${i}" title="Click to try s[${i}] = 'X'">
        <span class="seat-headrest"><span class="ep4-seat-pos">${i}</span></span>
        <span class="seat-back">
          <span class="ep4-seat-ch">${ch === ' ' ? '␣' : esc(ch)}</span>
          <span class="seat-arm left" aria-hidden="true"></span>
          <span class="seat-arm right" aria-hidden="true"></span>
        </span>
        <span class="seat-cushion" aria-hidden="true"></span>
        <span class="seat-base">
          <span class="seat-leg" aria-hidden="true"></span>
          <span class="ep4-seat-neg">${i - sample.length}</span>
          <span class="seat-leg" aria-hidden="true"></span>
        </span>
      </button>
    `).join('');

    ruler.querySelectorAll('[data-seat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = btn.dataset.seat;
        btn.classList.remove('is-shake'); void btn.offsetWidth; btn.classList.add('is-shake');
        if (lockToast) {
          lockToast.hidden = false;
          lockToast.textContent = `LOCKED: s[${i}] = "X" → TypeError: 'str' object does not support item assignment`;
          clearTimeout(lockTimer);
          lockTimer = setTimeout(() => { lockToast.hidden = true; }, 2200);
        }
        if (msg) msg.innerHTML = '<strong>Strings are immutable!</strong> You can slice &amp; copy seats, never overwrite one in place.';
      });
    });

    if (st === 0) {
      setText(out, `s[${s}:${e}:0] → ValueError (step cannot be 0)`);
      setText(spell, 'step != 0');
      return;
    }
    const res = sliceSeq(sample, s, e, st);
    setText(out, `s[${s}:${e}:${st}] → "${res}"  (len=${res.length})`);
    setText(spell, `s[${s}:${e}:${st}]  # "${res}"`);
    if (msg) msg.innerHTML = st < 0
      ? '<strong>Reverse gear!</strong> A negative step walks backward across the seat row!'
      : '<strong>Stop index is exclusive!</strong> Notice seat <code>stop</code> itself is never included.';
  }

  [sEl, eEl, stEl].forEach((x) => x?.addEventListener('input', renderSlice));
  wireHRangeLever(slotS, sEl, renderSlice, { min: -15, max: 15, step: 1 });
  wireHRangeLever(slotE, eEl, renderSlice, { min: -15, max: 15, step: 1 });
  wireHRangeLever(slotSt, stEl, renderSlice, { min: -3, max: 3, step: 1 });
  el.querySelectorAll('[data-slice]').forEach((btn) => btn.addEventListener('click', () => {
    const [ns, ne, nst] = btn.dataset.slice.split(',');
    if (sEl) sEl.value = ns;
    if (eEl) eEl.value = ne;
    if (stEl) stEl.value = nst;
    renderSlice();
  }));

  const escSamples = {
    nl:    'Line 1\nLine 2',
    tab:   'Name\tScore',
    slash: 'C:\\Py\\Lab4',
    raw:   'r"C:\\new\\test" (no escape!)'
  };
  escBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(escBtns, b);
    setText(escOut, escSamples[b.dataset.esc] || '');
  }));

  /* --- Chapter 2: Immutable String Workshop --- */
  const wsSrc = el.querySelector('#ep4-ws-src');
  const wsExpr = el.querySelector('#ep4-ws-expr');
  const wsType = el.querySelector('#ep4-ws-type');
  const wsOut = el.querySelector('#ep4-ws-out');
  const wsBtns = [...el.querySelectorAll('[data-ws]')];
  const baseStr = '  Michael Jackson is 50!  ';
  let activeWs = 'upper';

  if (wsSrc) wsSrc.textContent = `"${baseStr.replace(/ /g, '·')}"`;

  function renderWorkshop() {
    if (!wsOut) return;
    let expr = 's.upper()', rType = 'str', html = '', info = '';
    if (activeWs === 'upper') { expr = 's.upper()'; html = esc(`"${baseStr.toUpperCase().replace(/ /g, '·')}"`); info = 'Converts every letter to UPPERCASE — returns a new string!'; }
    else if (activeWs === 'lower') { expr = 's.lower()'; html = esc(`"${baseStr.toLowerCase().replace(/ /g, '·')}"`); info = 'Converts every letter to lowercase — great for search normalization!'; }
    else if (activeWs === 'title') { expr = 's.title()'; html = esc(`"${baseStr.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/ /g, '·')}"`); info = 'Capitalizes the first letter of every word.'; }
    else if (activeWs === 'strip') { expr = 's.strip()'; html = esc(`"${baseStr.trim()}"`); info = 'Trims leading & trailing whitespace dots (·) cleanly!'; }
    else if (activeWs === 'swap') { expr = 's.swapcase()'; html = esc(`"${[...baseStr].map((c) => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('').replace(/ /g, '·')}"`); info = 'Flips uppercase ↔ lowercase across the entire string.'; }
    else if (activeWs === 'find') { expr = 's.find("Jack")'; rType = 'int'; html = `<strong style="color:#facc15;">10</strong>&nbsp;&nbsp;<span style="font-size:0.74rem; color:#94a3b8;">(starts at index 10)</span>`; info = '.find() returns the first matching seat index!'; }
    else if (activeWs === 'miss') { expr = 's.find("Zoe")'; rType = 'int'; html = `<strong style="color:#fb7185;">-1</strong>&nbsp;&nbsp;<span style="font-size:0.74rem; color:#94a3b8;">(missing → returns -1 safely!)</span>`; info = 'Unlike .index(), .find() returns -1 instead of crashing.'; }
    else if (activeWs === 'count') {
      expr = 's.count("a")'; rType = 'int';
      const n = (baseStr.match(/a/g) || []).length;
      html = esc(baseStr).replace(/a/g, '<mark>a</mark>') + ` &nbsp;→&nbsp; <strong style="color:#facc15;">${n}</strong>`;
      info = `.count("a") found ${n} exact matches.`;
    } else if (activeWs === 'replace') {
      expr = 's.replace("Michael", "Ada")';
      html = esc(`"${baseStr.replace('Michael', 'Ada').trim()}"`);
      info = 'Replaces every match with a brand-new string (original stays intact!).';
    } else if (activeWs === 'split') {
      expr = 's.split()'; rType = 'list[str]';
      html = baseStr.trim().split(/\s+/).map((w) => `<span class="ep4-chip-tok">"${esc(w)}"</span>`).join('');
      info = '.split() breaks one string into a list of word tickets!';
    } else if (activeWs === 'join') {
      expr = '"-".join(s.split())';
      html = esc(`"${baseStr.trim().split(/\s+/).join('-')}"`);
      info = '.join() glues word tickets back into one string using "-"!';
    } else if (activeWs === 'concat') {
      expr = 's.strip() + "!"';
      html = esc(`"${baseStr.trim()}!"`);
      info = 'Concatenation (+) welds strings end-to-end.';
    } else {
      expr = '"Py!" * 3';
      html = esc('"Py!Py!Py!"');
      info = 'Replication (*) repeats the string N times!';
    }
    setText(wsExpr, expr);
    setText(wsType, `returns ${rType}`);
    wsOut.innerHTML = html;
    setText(spell, expr);
    if (msg) msg.innerHTML = `<strong>${esc(info)}</strong> Notice the original string on the left NEVER changed!`;
  }
  wsBtns.forEach((b) => b.addEventListener('click', () => { activeWs = b.dataset.ws; setActive(wsBtns, b); renderWorkshop(); }));

  /* --- Chapter 3: Boarding Ticket Format Studio --- */
  const fareEl = el.querySelector('#ep4-fare');
  const berthEl = el.querySelector('#ep4-berth');
  const fareV = el.querySelector('#ep4-fare-v');
  const berthV = el.querySelector('#ep4-berth-v');
  const btSName = el.querySelector('#bt-s-name');
  const btSFare = el.querySelector('#bt-s-fare');
  const btSBerth = el.querySelector('#bt-s-berth');
  const btSRet = el.querySelector('#bt-s-ret');
  const btMName = el.querySelector('#bt-m-name');
  const btMFare = el.querySelector('#bt-m-fare');
  const btMRet = el.querySelector('#bt-m-ret');
  const btMStyle = el.querySelector('#bt-m-style');
  const btMBerth = el.querySelector('#bt-m-berth');
  const fmtCode = el.querySelector('#ep4-fmt-code');
  let fmtName = 'Ada', fmtStyle = 'fstr', fmtPrec = 2, fmtAlign = '^';

  function padAlign(str, width, align) {
    if (str.length >= width) return str;
    const gap = width - str.length;
    if (align === '<') return str + '·'.repeat(gap);
    if (align === '>') return '·'.repeat(gap) + str;
    const l = Math.floor(gap / 2);
    return '·'.repeat(l) + str + '·'.repeat(gap - l);
  }

  function syncHorizontalLever(slotEl, fillEl, knobEl, val, min, max) {
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    if (knobEl) knobEl.style.left = `${pct}%`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    slotEl?.setAttribute('aria-valuenow', String(val));
  }

  function renderFormat() {
    if (!fareEl || !berthEl || !fmtCode) return;
    const fare = parseFloat(fareEl.value);
    const berth = parseInt(berthEl.value, 10);
    syncHorizontalLever(el.querySelector('#ep4-slot-fare'), el.querySelector('#ep4-fill-fare'), el.querySelector('#ep4-knob-fare'), fare, 50, 499.95);
    syncHorizontalLever(el.querySelector('#ep4-slot-berth'), el.querySelector('#ep4-fill-berth'), el.querySelector('#ep4-knob-berth'), berth, 1, 72);
    const fareStr = fare.toFixed(fmtPrec);
    const retStr = (fare * 2).toFixed(fmtPrec);
    const berthStr = String(berth).padStart(3, '0');
    const aligned = padAlign(fmtName, 10, fmtAlign);
    const styleLbl = fmtStyle === 'fstr' ? 'f-string' : fmtStyle === 'format' ? '.format()' : '% legacy';

    setText(fareV, fare.toFixed(2));
    setText(berthV, String(berth));
    setText(btSName, `[${aligned}]`);
    setText(btSFare, `₹${fareStr}`);
    setText(btSBerth, berthStr);
    setText(btSRet, `₹${retStr}`);
    setText(btMName, `[${aligned}]`);
    setText(btMFare, `₹${fareStr}`);
    setText(btMRet, `₹${retStr}`);
    setText(btMStyle, styleLbl);
    setText(btMBerth, berthStr);

    const code = fmtStyle === 'fstr'
      ? `f"PAX: [{name:${fmtAlign}10}]  FARE: ₹{fare:.${fmtPrec}f}  RET: ₹{fare*2:.${fmtPrec}f}  BERTH {berth:03d}"`
      : fmtStyle === 'format'
        ? `"PAX: [{:${fmtAlign}10}]  FARE: ₹{:.${fmtPrec}f}  RET: ₹{:.${fmtPrec}f}  BERTH {:03d}".format(name, fare, fare*2, berth)`
        : `"PAX: [%${fmtAlign === '<' ? '-' : ''}10s]  FARE: ₹%.${fmtPrec}f  RET: ₹%.${fmtPrec}f  BERTH %03d" % (name, fare, fare*2, berth)`;
    setText(fmtCode, code);
    setText(spell, `f"{fare:.${fmtPrec}f}"  # "₹${fareStr}"`);
    if (msg) msg.innerHTML = '<strong>Clean ticket formatting!</strong> Prefer modern <code>f-strings</code> for inline math like <code>{fare*2}</code> &amp; zero-padded berths <code>{berth:03d}</code>.';
  }

  el.querySelectorAll('[data-fmt-name]').forEach((b) => b.addEventListener('click', () => { fmtName = b.dataset.fmtName; setActive([...el.querySelectorAll('[data-fmt-name]')], b); renderFormat(); }));
  el.querySelectorAll('[data-fmt-style]').forEach((b) => b.addEventListener('click', () => { fmtStyle = b.dataset.fmtStyle; setActive([...el.querySelectorAll('[data-fmt-style]')], b); renderFormat(); }));
  el.querySelectorAll('[data-fmt-prec]').forEach((b) => b.addEventListener('click', () => { fmtPrec = parseInt(b.dataset.fmtPrec, 10); setActive([...el.querySelectorAll('[data-fmt-prec]')], b); renderFormat(); }));
  el.querySelectorAll('[data-fmt-align]').forEach((b) => b.addEventListener('click', () => { fmtAlign = b.dataset.fmtAlign; setActive([...el.querySelectorAll('[data-fmt-align]')], b); renderFormat(); }));
  fareEl?.addEventListener('input', renderFormat);
  berthEl?.addEventListener('input', renderFormat);
  wireHRangeLever(el.querySelector('#ep4-slot-fare'), fareEl, renderFormat, { min: 50, max: 499.95, step: 0.05 });
  wireHRangeLever(el.querySelector('#ep4-slot-berth'), berthEl, renderFormat, { min: 1, max: 72, step: 1 });

  /* --- Chapter 4: Multi-Mode Regex Decoder --- */
  const postcard = el.querySelector('#s4-postcard');
  const rxIn = el.querySelector('#s4-regex-pat');
  const rxOut = el.querySelector('#s4-regex-out');
  const rxModeBtns = [...el.querySelectorAll('[data-rx-mode]')];
  const note = [
    'From: stationmaster@codeville.in',
    'To: ada.lovelace@python.org',
    'Subject: Boarding Alert — Train 12951 at 18:30 #Python #Lab4',
    'Date: 31 Dec 2026',
    '',
    'Dear Ada,',
    'Your seat on Codeville Express (Train 12951) is confirmed for 18:30 at Gate 42.',
    'For changes, email helpdesk@codeville.in or call +91-9876543210 before 17:45.',
    'Backup contact: py.bot@myclass.edu (bring 3 batteries).',
    'Regards, Station Master Vikram',
  ].join('\n');
  let rxMode = 'findall';

  function renderRegex() {
    if (!postcard || !rxIn || !rxOut) return;
    const pat = rxIn.value;
    if (!pat) { postcard.textContent = note; setText(rxOut, 'Enter a regex pattern above.'); return; }
    try {
      const reG = new RegExp(pat, 'g');
      if (rxMode === 'findall') {
        const matches = []; let last = 0, html = '';
        for (const m of note.matchAll(reG)) {
          if (!m[0]) break;
          html += esc(note.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`;
          matches.push(m[0]); last = m.index + m[0].length;
        }
        postcard.innerHTML = html + esc(note.slice(last));
        setText(rxOut, `re.findall(r"${pat}", email) → [${matches.map((x) => `'${x}'`).join(', ')}]  (${matches.length} hits)`);
        setText(spell, `re.findall(r"${pat}", email)`);
      } else if (rxMode === 'search') {
        const m = note.match(new RegExp(pat));
        if (!m) { postcard.textContent = note; setText(rxOut, `re.search(r"${pat}", email) → None`); }
        else {
          postcard.innerHTML = esc(note.slice(0, m.index)) + `<mark>${esc(m[0])}</mark>` + esc(note.slice(m.index + m[0].length));
          setText(rxOut, `match.group() → "${m[0]}"   |   .span() → (${m.index}, ${m.index + m[0].length})`);
        }
        setText(spell, `re.search(r"${pat}", email).span()`);
      } else if (rxMode === 'sub') {
        const replaced = note.replace(reG, '[REDACTED]');
        postcard.innerHTML = esc(replaced).replace(/\[REDACTED\]/g, '<mark>[REDACTED]</mark>');
        setText(rxOut, `re.sub(r"${pat}", "[REDACTED]", email)`);
        setText(spell, `re.sub(r"${pat}", "[REDACTED]", email)`);
      } else {
        const parts = note.split(reG).filter((x) => x.trim().length > 0).slice(0, 14);
        postcard.innerHTML = parts.map((p) => `<span class="ep4-chip-tok">${esc(p.trim())}</span>`).join('');
        setText(rxOut, `re.split(r"${pat}", email) → ${parts.length} chunks`);
        setText(spell, `re.split(r"${pat}", email)`);
      }
      if (msg) msg.innerHTML = `<strong>Regex <code>re.${rxMode}()</code> on a real email!</strong> Try Emails, Phone, Digits, Time, Tags, or Names!`;
    } catch (err) {
      postcard.textContent = note;
      setText(rxOut, `re.error: ${err.message}`);
    }
  }

  rxModeBtns.forEach((b) => b.addEventListener('click', () => { rxMode = b.dataset.rxMode; setActive(rxModeBtns, b); renderRegex(); }));
  rxIn?.addEventListener('input', renderRegex);
  el.querySelectorAll('[data-rx-pre]').forEach((b) => b.addEventListener('click', () => { if (rxIn) { rxIn.value = b.dataset.rxPre; renderRegex(); } }));

  goStep(0);
}

/* ==================== EP 05: PY'S PACKING DAY — SIMPLE VISUAL STORY ==================== */
function initListsTuples(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep5-step]')];
  const panels = [...el.querySelectorAll('[data-ep5-panel]')];
  const msg = el.querySelector('#ep5-story-msg');
  const spell = el.querySelector('#ep5-spell');
  if (!tabs.length || !panels.length) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) renderCart();
    else if (idx === 1) renderBoxes();
    else renderPizza();
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep5Step, 10))));

  /* --- Crisp Inline SVG Grocery Illustrations (zero emojis!) --- */
  function itemSvg(name) {
    const k = name.toLowerCase();
    if (k.includes('apple')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 18c0-6 5-9 10-9-1 5-4 8-10 9z" fill="#4ade80"/><path d="M32 20c-8-4-19 2-19 16 0 13 9 22 19 19 10 3 19-6 19-19 0-14-11-20-19-16z" fill="#ef4444"/><ellipse cx="24" cy="30" rx="3" ry="6" fill="rgba(255,255,255,0.3)" transform="rotate(-18 24 30)"/></svg>';
    }
    if (k.includes('milk')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 14h20l4 10H18z" fill="#93c5fd"/><rect x="18" y="24" width="28" height="31" rx="4" fill="#f8fafc" stroke="#60a5fa" stroke-width="2"/><rect x="18" y="34" width="28" height="12" fill="#3b82f6"/><circle cx="32" cy="40" r="3" fill="#fff"/></svg>';
    }
    if (k.includes('bread')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 30c0-10 9-16 20-16s20 6 20 16v18a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V30z" fill="#d97706" stroke="#fbbf24" stroke-width="2"/><path d="M22 24l-2 14M32 22v16M42 24l2 14" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/></svg>';
    }
    if (k.includes('cake')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="32" width="36" height="20" rx="5" fill="#f472b6"/><path d="M14 36c5 4 9-4 14 0s9-4 14 0 5-2 8 0v-4H14z" fill="#fef9c3"/><rect x="30" y="17" width="4" height="15" rx="1" fill="#60a5fa"/><ellipse cx="32" cy="13" rx="3.5" ry="5" fill="#facc15"/></svg>';
    }
    if (k.includes('cheese')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 42L46 18l8 10v20H10z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><circle cx="28" cy="40" r="4" fill="#ca8a04"/><circle cx="44" cy="36" r="3" fill="#ca8a04"/><circle cx="38" cy="29" r="2.5" fill="#ca8a04"/></svg>';
    }
    if (k.includes('juice')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M36 22l8-10" stroke="#4ade80" stroke-width="3" stroke-linecap="round"/><rect x="20" y="22" width="24" height="32" rx="5" fill="#fb923c" stroke="#fed7aa" stroke-width="2"/><circle cx="32" cy="38" r="7" fill="#fef08a"/></svg>';
    }
    if (k.includes('honey')) {
      return '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="22" y="12" width="20" height="8" rx="2" fill="#92400e"/><rect x="16" y="20" width="32" height="34" rx="10" fill="#f59e0b" stroke="#fde047" stroke-width="2"/><rect x="20" y="32" width="24" height="11" rx="3" fill="#fef9c3"/></svg>';
    }
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="18" width="36" height="32" rx="8" fill="#38bdf8" stroke="#bae6fd" stroke-width="2"/><path d="M22 34h20M32 24v20" stroke="#082f49" stroke-width="3" stroke-linecap="round"/></svg>';
  }

  /* --- Scene 1: Open Grocery Cart (List) --- */
  const cartEl = el.querySelector('#ep5s-cart-items');
  const cartCode = el.querySelector('#ep5s-cart-code');
  const inQ = el.querySelector('#ep5s-in-q');
  const inBtn = el.querySelector('#ep5s-in-btn');
  let cart = ['Apple', 'Milk', 'Bread', 'Cake'];
  let foundIdx = -1;
  const extras = ['Cheese', 'Juice', 'Honey'];
  let extraI = 0;

  function renderCart(codeText, tipHtml, pillText) {
    if (!cartEl) return;
    cartEl.innerHTML = cart.length
      ? cart.map((item, i) => `
          <div class="ep5s-cubby ${i === foundIdx ? 'is-found' : ''}">
            <span class="ep5s-idx mono">${i}</span>
            <div class="ep5s-pic">${itemSvg(item)}</div>
            <span class="ep5s-lbl">${esc(item)}</span>
          </div>`).join('')
      : '<div class="ep5s-empty mono">Cart is empty! Click + Add Item.</div>';
    setText(cartCode, codeText || `cart = [${cart.map((x) => `"${x}"`).join(', ')}]`);
    if (msg) msg.innerHTML = tipHtml || '<strong>Open shopping cart = Python list!</strong> Try adding, taking, swapping, sorting, or checking <code>in</code>!';
    setText(spell, pillText || `cart = [${cart.map((x) => `"${x}"`).join(', ')}]`);
  }

  function checkIn() {
    const q = inQ?.value.trim() || '';
    if (!q) return;
    foundIdx = cart.findIndex((x) => x.toLowerCase() === q.toLowerCase());
    if (foundIdx >= 0) {
      const hitName = cart[foundIdx];
      renderCart(
        `"${q}" in cart  →  True  (found at slot ${foundIdx}!)`,
        `<strong>Found it!</strong> <code>"${esc(hitName)}" in cart</code> returned <code>True</code> and highlighted slot <code>${foundIdx}</code>!`,
        `"${q}" in cart  # True`,
      );
    } else {
      renderCart(
        `"${q}" in cart  →  False  (not in cart)`,
        `<strong>Not found!</strong> <code>"${esc(q)}" in cart</code> checked every slot and returned <code>False</code>.`,
        `"${q}" in cart  # False`,
      );
    }
  }

  inBtn?.addEventListener('click', checkIn);
  inQ?.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkIn(); });
  el.querySelectorAll('[data-c5-inq]').forEach((b) => b.addEventListener('click', () => {
    if (inQ) inQ.value = b.dataset.c5Inq;
    checkIn();
  }));

  el.querySelectorAll('[data-c5-op]').forEach((btn) => btn.addEventListener('click', () => {
    const op = btn.dataset.c5Op;
    foundIdx = -1;
    if (op === 'add') {
      if (cart.length >= 6) {
        renderCart(`# Cart full (${cart.length} items) — try Take Last!`, '<strong>Cart is full!</strong> Real Python lists grow much bigger — we show 6 slots to keep it clear.');
        return;
      }
      const next = extras[extraI++ % extras.length];
      cart.push(next);
      renderCart(`cart.append("${next}")  →  [${cart.map((x) => `"${x}"`).join(', ')}]`, `<strong>Added "${next}" to the back!</strong> That is what <code>.append()</code> does.`, `cart.append("${next}")`);
    } else if (op === 'pop') {
      if (!cart.length) {
        renderCart('cart is empty — nothing left to take!', '<strong>Empty cart!</strong> Calling <code>.pop()</code> on an empty list raises an error.');
        return;
      }
      const gone = cart.pop();
      renderCart(`cart.pop()  →  took "${gone}" out!`, `<strong>Took "${gone}" from the back!</strong> <code>.pop()</code> removes and hands you the last item.`, `x = cart.pop()  # "${gone}"`);
    } else if (op === 'swap') {
      if (cart.length < 2) {
        renderCart('# Need at least 2 items to swap slot 1!', '<strong>Add one more item</strong> so slot <code>1</code> exists!');
        return;
      }
      const swapTo = cart[1] === 'Honey' ? 'Milk' : 'Honey';
      cart[1] = swapTo;
      renderCart(`cart[1] = "${swapTo}"  →  [${cart.map((x) => `"${x}"`).join(', ')}]`, `<strong>Swapped right inside the cart!</strong> Lists let you change any slot anytime.`, `cart[1] = "${swapTo}"`);
    } else if (op === 'sort') {
      cart.sort((a, b) => a.localeCompare(b));
      renderCart(`cart.sort()  →  [${cart.map((x) => `"${x}"`).join(', ')}]`, '<strong>Sorted A → Z!</strong> Everyone slides neatly into alphabetical order.', 'cart.sort()');
    } else {
      cart = ['Apple', 'Milk', 'Bread', 'Cake'];
      renderCart(`cart = [${cart.map((x) => `"${x}"`).join(', ')}]`, '<strong>Fresh cart!</strong> Try adding, taking, swapping, or sorting.', 'cart = [...]');
    }
  }));

  /* --- Scene 2: The Polaroid Moment (Tuples) --- */
  const polaroid = el.querySelector('#ep5s-polaroid');
  const flashEl = el.querySelector('#ep5s-flash');
  const photoArt = el.querySelector('#ep5s-photo-art');
  const photoCap = el.querySelector('#ep5s-photo-cap');
  const photoTypes = el.querySelector('#ep5s-photo-types');
  const editInnerBtn = el.querySelector('#ep5s-edit-inner');
  const stampX = el.querySelector('#ep5s-stamp-x');
  const copyNote = el.querySelector('#ep5s-polaroid-copy');
  const unpackOut = el.querySelector('#ep5s-unpack-out');
  const commaVis = el.querySelector('#ep5s-comma-vis');
  let stampTimer = null;
  let innerBag = ['Pen', 'Cap'];
  const bagExtras = ['Map', 'Key', 'Tea'];
  let bagI = 0;
  addCleanup(() => clearTimeout(stampTimer));

  const moments = [
    {
      vals: () => ['"Goa"', '2026', '"2A"'],
      types: ['str', 'int', 'str'],
      labels: ['place', 'year', 'seat'],
      tip: '<strong>Printed Polaroid = Tuple!</strong> Strings &amp; ints frozen inside one frame.',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <defs><linearGradient id="goaSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="65%" stop-color="#fde047"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs>
        <rect width="240" height="120" fill="url(#goaSky)"/>
        <circle cx="120" cy="64" r="24" fill="#fff7ed"/>
        <rect y="78" width="240" height="42" fill="#0284c7"/>
        <path d="M0 90 Q60 82 120 90 T240 90 V120 H0Z" fill="#0369a1"/>
        <path d="M44 102 Q48 64 38 40" stroke="#451a03" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M38 40 Q20 34 14 48 M38 40 Q26 24 44 20 M38 40 Q56 26 62 42 M38 40 Q54 42 52 56" stroke="#15803d" stroke-width="4" fill="none" stroke-linecap="round"/>
      </svg>`,
    },
    {
      vals: () => ['"Chai"', '20', 'True', 'None'],
      types: ['str', 'int', 'bool', 'NoneType'],
      labels: ['drink', 'price', 'hot', 'sugar'],
      tip: '<strong>Any type fits!</strong> Tuples happily hold <code>bool</code> (<code>True</code>) and <code>None</code> alongside text &amp; numbers.',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <rect width="240" height="120" fill="#7c2d12"/>
        <rect y="84" width="240" height="36" fill="#451a03"/>
        <path d="M88 46 Q94 34 88 22 M118 42 Q126 30 118 18 M148 46 Q154 34 148 22" stroke="#fef3c7" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.75"/>
        <path d="M78 52 H162 L150 96 H90 Z" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/>
        <ellipse cx="120" cy="52" rx="42" ry="8" fill="#b45309"/>
      </svg>`,
    },
    {
      vals: () => ['"GPS"', '28.6', '77.2'],
      types: ['str', 'float', 'float'],
      labels: ['tag', 'lat', 'lon'],
      tip: '<strong>Real-world tuple!</strong> Coordinates are <code>float</code> values — lock them so no bug shifts the pin.',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <rect width="240" height="120" fill="#0f172a"/>
        <path d="M0 30 H240 M0 60 H240 M0 90 H240 M48 0 V120 M96 0 V120 M144 0 V120 M192 0 V120" stroke="#1e3a5f" stroke-width="1.5"/>
        <path d="M120 26 C100 26 88 40 88 56 C88 76 120 100 120 100 C120 100 152 76 152 56 C152 40 140 26 120 26 Z" fill="#ef4444" stroke="#fecaca" stroke-width="2.5"/>
        <circle cx="120" cy="55" r="10" fill="#fef2f2"/>
      </svg>`,
    },
    {
      vals: () => ['"Trip"', '(2026, "Goa")'],
      types: ['str', 'tuple (nested!)'],
      labels: ['title', 'inner'],
      tip: '<strong>Tuple inside a Tuple!</strong> A mini Polaroid taped inside the big Polaroid — <em>double locked</em>! Read with <code>photo[1][1]</code>.',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <rect width="240" height="120" fill="#1e293b"/>
        <rect x="20" y="14" width="200" height="92" rx="6" fill="#0f172a" stroke="#facc15" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="34" y="34" font-family="monospace" font-size="11" font-weight="800" fill="#fde047">"Trip"</text>
        <g transform="translate(106,16) rotate(4)">
          <rect width="98" height="82" rx="3" fill="#f8fafc"/>
          <rect x="7" y="7" width="84" height="50" fill="#0284c7"/>
          <circle cx="49" cy="30" r="13" fill="#fde047"/>
          <text x="49" y="72" text-anchor="middle" font-family="monospace" font-size="9" font-weight="800" fill="#0f172a">(2026, "Goa")</text>
        </g>
        <rect x="136" y="8" width="34" height="11" rx="2" fill="#fde047" opacity="0.72" transform="rotate(-8 153 13)"/>
      </svg>`,
    },
    {
      vals: () => ['"Bag"', `[${innerBag.map((x) => `"${x}"`).join(', ')}]`],
      types: ['str', 'list (mutable!)'],
      labels: ['name', 'items'],
      hasInnerList: true,
      tip: '<strong>Plot twist — List inside a Tuple!</strong> You still cannot replace the photo, <em>but</em> click <strong>+ Add to Inner [ ]</strong> to grow the sticky-note list!',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <rect width="240" height="120" fill="#0f2537"/>
        <path d="M52 44v-8a16 16 0 0 1 32 0v8" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
        <rect x="36" y="42" width="64" height="56" rx="10" fill="#0284c7" stroke="#bae6fd" stroke-width="2.5"/>
        <rect x="52" y="60" width="32" height="22" rx="4" fill="#0c4a6e"/>
        <g transform="translate(120,16) rotate(3)">
          <rect width="98" height="86" rx="4" fill="#fef08a" stroke="#eab308" stroke-width="2"/>
          <rect x="26" y="-5" width="44" height="11" rx="2" fill="#f43f5e" opacity="0.75"/>
          <text x="49" y="25" text-anchor="middle" font-family="monospace" font-size="9" font-weight="900" fill="#713f12">OPEN LIST [ ]</text>
          <text x="49" y="46" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="#0f172a">Can still</text>
          <text x="49" y="61" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="#0f172a">add items!</text>
        </g>
      </svg>`,
    },
    {
      vals: () => ['42', '9.5', 'True', '{"k":1}'],
      types: ['int', 'float', 'bool', 'dict'],
      labels: ['id', 'gpa', 'ok', 'meta'],
      tip: '<strong>Mix EVERYTHING!</strong> Even a <code>dict</code> can live inside a tuple — great for grouping related info.',
      art: `<svg viewBox="0 0 240 120" aria-hidden="true">
        <rect width="240" height="120" fill="#172033"/>
        <rect x="20" y="18" width="90" height="36" rx="8" fill="#1d4ed8"/><text x="65" y="41" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">42 (int)</text>
        <rect x="130" y="18" width="90" height="36" rx="8" fill="#0e7490"/><text x="175" y="41" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#fff">9.5 (flt)</text>
        <rect x="20" y="66" width="90" height="36" rx="8" fill="#15803d"/><text x="65" y="89" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#fff">True</text>
        <rect x="130" y="66" width="90" height="36" rx="8" fill="#7e22ce"/><text x="175" y="89" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#fff">{"k":1}</text>
      </svg>`,
    },
  ];
  let mIdx = 0;
  let unpacked = false;

  const carDots = el.querySelector('#ep5s-car-dots');
  const camHint = el.querySelector('#ep5s-cam-hint');

  function showPhoto(nextIdx, { withFlash = false, dir = 1 } = {}) {
    mIdx = (nextIdx + moments.length) % moments.length;
    unpacked = false;
    renderBoxes();
    if (withFlash && flashEl) {
      flashEl.classList.remove('is-pop'); void flashEl.offsetWidth; flashEl.classList.add('is-pop');
    }
    if (polaroid) {
      polaroid.classList.remove('is-eject', 'is-slide-l', 'is-slide-r');
      void polaroid.offsetWidth;
      polaroid.classList.add(withFlash ? 'is-eject' : (dir < 0 ? 'is-slide-l' : 'is-slide-r'));
    }
  }

  function renderBoxes() {
    const m = moments[mIdx];
    const vs = m.vals();
    if (photoArt) photoArt.innerHTML = m.art;
    setText(photoCap, `(${vs.join(', ')})`);
    if (photoTypes) {
      photoTypes.innerHTML = m.types.map((t) => `<span class="ep5s-tbadge">${esc(t)}</span>`).join('');
    }
    if (editInnerBtn) editInnerBtn.hidden = !m.hasInnerList;
    if (carDots) {
      carDots.innerHTML = moments.map((_, i) => `
        <button type="button" class="ep5s-car-dot ${i === mIdx ? 'is-active' : ''}" data-pdot="${i}" role="tab" aria-selected="${i === mIdx}" aria-label="Photo ${i + 1}"></button>
      `).join('');
      carDots.querySelectorAll('[data-pdot]').forEach((d) => {
        d.addEventListener('click', () => {
          const target = parseInt(d.dataset.pdot, 10);
          if (target !== mIdx) showPhoto(target, { dir: target > mIdx ? 1 : -1 });
        });
      });
    }
    if (unpackOut) setText(unpackOut, unpacked ? m.labels.map((l, i) => `${l}=${vs[i]}`).join(' · ') : `${m.labels.join(', ')} = photo`);
    if (camHint) setText(camHint, `${moments.length} photos · mixed & nested types`);
    if (copyNote) copyNote.hidden = true;
    setText(spell, `photo = (${vs.join(', ')})`);
    if (msg) msg.innerHTML = m.tip;
  }

  el.querySelector('#ep5s-snap-btn')?.addEventListener('click', () => showPhoto(mIdx + 1, { withFlash: true }));
  el.querySelector('#ep5s-prev-photo')?.addEventListener('click', () => showPhoto(mIdx - 1, { dir: -1 }));
  el.querySelector('#ep5s-next-photo')?.addEventListener('click', () => showPhoto(mIdx + 1, { dir: 1 }));

  editInnerBtn?.addEventListener('click', () => {
    if (innerBag.length >= 4) {
      innerBag = ['Pen', 'Cap'];
    } else {
      innerBag.push(bagExtras[bagI++ % bagExtras.length]);
    }
    renderBoxes();
    setText(spell, `photo[1].append("${innerBag[innerBag.length - 1]}")  # OK!`);
    if (msg) msg.innerHTML = `<strong>That worked!</strong> The tuple frame stayed locked, but its inner <code>list</code> grew to <code>[${innerBag.map((x) => `"${x}"`).join(', ')}]</code>!`;
  });

  el.querySelector('#ep5s-try-erase')?.addEventListener('click', () => {
    if (polaroid) { polaroid.classList.remove('is-shake'); void polaroid.offsetWidth; polaroid.classList.add('is-shake'); }
    if (stampX) {
      stampX.hidden = false;
      clearTimeout(stampTimer);
      stampTimer = setTimeout(() => { stampX.hidden = true; }, 1600);
    }
    setText(spell, 'photo[0] = "New"  # TypeError!');
    if (msg) msg.innerHTML = '<strong>Cannot erase a printed Polaroid!</strong> Python blocks edits to keep tuples safe forever.';
  });

  el.querySelector('#ep5s-new-copy')?.addEventListener('click', () => {
    if (moments.length >= 12) {
      if (copyNote) {
        copyNote.hidden = false;
        copyNote.textContent = 'Album full (12 photos max) — use ‹ › to browse your copies!';
      }
      return;
    }
    const m = moments[mIdx];
    const origNum = mIdx + 1;
    const newVals = [...m.vals(), '"Sunny"'];
    const sunSticker = `
      <g transform="translate(194,8)">
        <circle cx="18" cy="18" r="11" fill="#facc15" stroke="#fef9c3" stroke-width="2"/>
        <circle cx="18" cy="18" r="15" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 4"/>
      </g>
      <rect x="8" y="8" width="46" height="18" rx="9" fill="#22c55e" stroke="#dcfce7" stroke-width="1.5"/>
      <text x="31" y="20" text-anchor="middle" font-family="monospace" font-size="9" font-weight="900" fill="#052e16">COPY</text>
    `;
    const newArt = m.art.replace('</svg>', `${sunSticker}</svg>`);
    const newIdx = moments.length;
    moments.push({
      vals: () => newVals,
      types: [...m.types, 'str'],
      labels: [...m.labels, 'mood'],
      tip: `<strong>Added to your album as photo #${newIdx + 1}!</strong> Click <code>‹</code> / <code>›</code> to compare with original photo #${origNum}.`,
      art: newArt,
    });
    showPhoto(newIdx, { withFlash: true });
    if (copyNote) {
      copyNote.hidden = false;
      copyNote.textContent = `Saved copy as photo #${newIdx + 1}! Original photo #${origNum} is untouched.`;
    }
    setText(spell, 'new_p = photo + ("Sunny",)');
  });

  el.querySelector('#ep5s-unpack-btn')?.addEventListener('click', () => {
    unpacked = !unpacked;
    const m = moments[mIdx];
    const vs = m.vals();
    if (unpackOut) setText(unpackOut, unpacked ? m.labels.map((l, i) => `${l}=${vs[i]}`).join(' · ') : `${m.labels.join(', ')} = photo`);
    setText(spell, `${m.labels.join(', ')} = photo`);
    if (msg) msg.innerHTML = '<strong>Unpacking!</strong> Pull every item out of the photo into its own clean label in one line.';
  });

  const commaBtns = [...el.querySelectorAll('[data-s5-comma]')];
  commaBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(commaBtns, b);
    const isTup = b.dataset.s5Comma === 'yes';
    if (commaVis) {
      commaVis.classList.toggle('is-frame', isTup);
      commaVis.textContent = isTup ? '[ 5 ] mini Polaroid (tuple!)' : '5  (loose int!)';
    }
    setText(spell, isTup ? 'type((5,))  # tuple!' : 'type((5))   # int!');
  }));

  /* --- Scene 3: LEFT 1st-Edition Twin Leash | RIGHT Ada & Py Pizza Table (Alias, Shallow & Deep!) --- */
  const pizzaSvg = el.querySelector('#ep5s-pizza-svg');
  const leashSvg = el.querySelector('#ep5s-leash-svg');
  const pizzaMsg = el.querySelector('#ep5s-pizza-msg');
  const anPanel = el.querySelector('#ep5s-analogy-panel');
  const anTag = el.querySelector('#ep5s-an-tag');
  const anVerdict = el.querySelector('#ep5s-an-verdict');
  const tableStage = el.querySelector('#ep5s-table-stage');
  const modeBtns = [...el.querySelectorAll('[data-p5-mode]')];
  let pMode = 'share';
  let hasBanana = false;
  let hasInnerBanana = false;
  let lastAction = 'mode'; // 'mode' | 'drop' | 'inner'

  function pulseSync(node, cls = 'is-pulse') {
    if (!node) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  function drawPizza(cx, cy, isSpicy, animCls = '') {
    const topping = isSpicy
      ? `<circle cx="${cx - 19}" cy="${cy - 11}" r="6.5" fill="#dc2626" stroke="#fecaca" stroke-width="1.5"/>
         <circle cx="${cx + 17}" cy="${cy - 7}" r="6.5" fill="#dc2626" stroke="#fecaca" stroke-width="1.5"/>
         <circle cx="${cx - 4}" cy="${cy + 19}" r="6.5" fill="#dc2626" stroke="#fecaca" stroke-width="1.5"/>
         <text x="${cx}" y="${cy + 66}" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="#fb7185">SPICY!</text>`
      : `<circle cx="${cx - 18}" cy="${cy - 10}" r="5" fill="#4ade80"/>
         <circle cx="${cx + 18}" cy="${cy + 8}" r="5" fill="#4ade80"/>
         <text x="${cx}" y="${cy + 66}" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" fill="#86efac">MILD</text>`;
    return `
      <g class="ep5s-svg-item ${animCls}" style="transform-box:fill-box;transform-origin:center;">
        <circle cx="${cx}" cy="${cy}" r="50" fill="#e2e8f0" stroke="${isSpicy ? '#fb7185' : '#94a3b8'}" stroke-width="3"/>
        <circle cx="${cx}" cy="${cy}" r="42" fill="#d97706"/>
        <circle cx="${cx}" cy="${cy}" r="35" fill="#fde047"/>
        <line x1="${cx - 35}" y1="${cy}" x2="${cx + 35}" y2="${cy}" stroke="#ca8a04" stroke-width="2"/>
        <line x1="${cx}" y1="${cy - 35}" x2="${cx}" y2="${cy + 35}" stroke="#ca8a04" stroke-width="2"/>
        ${topping}
      </g>
    `;
  }

  function drawDipBowl(cx, cy, hot, label, animCls = '') {
    return `
      <g class="ep5s-svg-item ${animCls}" style="transform-box:fill-box;transform-origin:center;">
        <ellipse cx="${cx}" cy="${cy}" rx="28" ry="11" fill="${hot ? '#dc2626' : '#f8fafc'}" stroke="${hot ? '#fecaca' : '#64748b'}" stroke-width="2.4"/>
        <path d="M${cx - 26} ${cy} Q${cx} ${cy + 26} ${cx + 26} ${cy}" fill="${hot ? '#991b1b' : '#cbd5e1'}"/>
        <text x="${cx}" y="${cy + 29}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="${hot ? '#fca5a5' : '#94a3b8'}">${label}</text>
      </g>
    `;
  }

  function renderPizza() {
    if (!pizzaSvg) return;
    const outerShared = pMode === 'share';
    const innerShared = pMode !== 'deep';
    const bHasBanana = outerShared ? hasBanana : false;
    const bInnerBanana = innerShared ? hasInnerBanana : false;
    const aWord = hasBanana ? '🍌' : 'Rock';
    const bWord = bHasBanana ? '🍌' : 'Rock';
    const inA = hasInnerBanana ? '🍌' : 'Jazz';
    const inB = bInnerBanana ? '🍌' : 'Jazz';
    const popCls = lastAction === 'drop' ? 'is-svg-pop' : '';
    const innerPop = lastAction === 'inner' ? 'is-svg-pop' : '';
    const pyHit = (lastAction === 'drop' && bHasBanana) || (lastAction === 'inner' && bInnerBanana);
    const pyAnim = pyHit ? 'is-svg-shake' : (lastAction === 'mode' ? 'is-svg-pop' : '');

    // 1. Sync LEFT 1st-Edition Twin Leash SVG
    if (anTag) {
      if (pMode === 'share') { anTag.textContent = 'ALIAS · B = A'; anTag.className = 'ep5s-an-tag mono is-bad'; }
      else if (pMode === 'copy') { anTag.textContent = 'SHALLOW · B = A[:]'; anTag.className = 'ep5s-an-tag mono is-warn'; }
      else { anTag.textContent = 'DEEP COPY'; anTag.className = 'ep5s-an-tag mono is-ok'; }
    }
    if (leashSvg) {
      if (pMode === 'share') {
        leashSvg.innerHTML = `
          <line x1="95" y1="36" x2="210" y2="78" stroke="#f43f5e" stroke-width="3.5" stroke-dasharray="6 4" class="ep5s-flow-line"/>
          <line x1="325" y1="36" x2="210" y2="78" stroke="#facc15" stroke-width="3.5" stroke-dasharray="6 4" class="ep5s-flow-line"/>
          <rect x="42" y="10" width="106" height="32" rx="16" fill="#be123c"/><text x="95" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">TAG A</text>
          <rect x="272" y="10" width="106" height="32" rx="16" fill="#ca8a04"/><text x="325" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#06101c">TAG B</text>
          <g class="ep5s-svg-item ${popCls}" style="transform-box:fill-box;transform-origin:center;">
            <rect x="98" y="72" width="224" height="44" rx="12" fill="${hasBanana ? '#422006' : '#0f2544'}" stroke="${hasBanana ? '#facc15' : '#38bdf8'}" stroke-width="2.5"/>
            <text x="210" y="99" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="${hasBanana ? '#fef08a' : '#e0f2fe'}">["${aWord}", ["${inA}"]]</text>
          </g>
          <g class="ep5s-svg-item ${innerPop}" style="transform-box:fill-box;transform-origin:center;">
            <line x1="210" y1="116" x2="210" y2="138" stroke="#facc15" stroke-width="2.5" stroke-dasharray="4 3" class="ep5s-flow-line"/>
            <rect x="130" y="138" width="160" height="34" rx="10" fill="${hasInnerBanana ? '#422006' : '#1e293b'}" stroke="${hasInnerBanana ? '#facc15' : '#94a3b8'}" stroke-width="2"/>
            <text x="210" y="159" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="800" fill="${hasInnerBanana ? '#fef08a' : '#e2e8f0'}">Inner [1]: ["${inA}"]</text>
          </g>
        `;
      } else if (pMode === 'copy') {
        leashSvg.innerHTML = `
          <line x1="100" y1="36" x2="100" y2="72" stroke="#f43f5e" stroke-width="3.5"/>
          <line x1="320" y1="36" x2="320" y2="72" stroke="#22c55e" stroke-width="3.5"/>
          <line x1="120" y1="114" x2="188" y2="138" stroke="#facc15" stroke-width="2.5" stroke-dasharray="5 4" class="ep5s-flow-line"/>
          <line x1="300" y1="114" x2="232" y2="138" stroke="#facc15" stroke-width="2.5" stroke-dasharray="5 4" class="ep5s-flow-line"/>
          <rect x="47" y="10" width="106" height="32" rx="16" fill="#be123c"/><text x="100" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">TAG A</text>
          <rect x="267" y="10" width="106" height="32" rx="16" fill="#15803d"/><text x="320" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">TAG B</text>
          <g class="ep5s-svg-item ${popCls}" style="transform-box:fill-box;transform-origin:center;">
            <rect x="18" y="72" width="164" height="42" rx="12" fill="${hasBanana ? '#422006' : '#0f2544'}" stroke="${hasBanana ? '#facc15' : '#f43f5e'}" stroke-width="2.5"/>
            <text x="100" y="98" text-anchor="middle" font-family="monospace" font-size="12.5" font-weight="800" fill="${hasBanana ? '#fef08a' : '#fecdd3'}">["${aWord}", ref]</text>
          </g>
          <rect x="238" y="72" width="164" height="42" rx="12" fill="#092919" stroke="#22c55e" stroke-width="2.5"/>
          <text x="320" y="98" text-anchor="middle" font-family="monospace" font-size="12.5" font-weight="800" fill="#bbf7d0">["${bWord}", ref]</text>
          <g class="ep5s-svg-item ${innerPop}" style="transform-box:fill-box;transform-origin:center;">
            <rect x="118" y="138" width="184" height="34" rx="10" fill="${hasInnerBanana ? '#422006' : '#2c2107'}" stroke="#facc15" stroke-width="2.2"/>
            <text x="210" y="159" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="#fde047">Shared [1]: ["${inA}"]</text>
          </g>
        `;
      } else {
        leashSvg.innerHTML = `
          <line x1="100" y1="36" x2="100" y2="72" stroke="#f43f5e" stroke-width="3.5"/>
          <line x1="320" y1="36" x2="320" y2="72" stroke="#22c55e" stroke-width="3.5"/>
          <line x1="100" y1="114" x2="100" y2="138" stroke="#f43f5e" stroke-width="2.5"/>
          <line x1="320" y1="114" x2="320" y2="138" stroke="#22c55e" stroke-width="2.5"/>
          <rect x="47" y="10" width="106" height="32" rx="16" fill="#be123c"/><text x="100" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">TAG A</text>
          <rect x="267" y="10" width="106" height="32" rx="16" fill="#15803d"/><text x="320" y="30" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fff">TAG B</text>
          <g class="ep5s-svg-item ${popCls}" style="transform-box:fill-box;transform-origin:center;">
            <rect x="18" y="72" width="164" height="42" rx="12" fill="${hasBanana ? '#422006' : '#0f2544'}" stroke="${hasBanana ? '#facc15' : '#f43f5e'}" stroke-width="2.5"/>
            <text x="100" y="98" text-anchor="middle" font-family="monospace" font-size="12.5" font-weight="800" fill="${hasBanana ? '#fef08a' : '#fecdd3'}">["${aWord}", refA]</text>
          </g>
          <rect x="238" y="72" width="164" height="42" rx="12" fill="#092919" stroke="#22c55e" stroke-width="2.5"/>
          <text x="320" y="98" text-anchor="middle" font-family="monospace" font-size="12.5" font-weight="800" fill="#bbf7d0">["${bWord}", refB]</text>
          <g class="ep5s-svg-item ${innerPop}" style="transform-box:fill-box;transform-origin:center;">
            <rect x="26" y="138" width="148" height="34" rx="10" fill="${hasInnerBanana ? '#422006' : '#1e293b'}" stroke="#f43f5e" stroke-width="2"/>
            <text x="100" y="159" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="${hasInnerBanana ? '#fef08a' : '#fecdd3'}">A[1]: ["${inA}"]</text>
          </g>
          <rect x="246" y="138" width="148" height="34" rx="10" fill="#092919" stroke="#22c55e" stroke-width="2"/>
          <text x="320" y="159" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="#bbf7d0">B[1]: ["${inB}"]</text>
        `;
      }
    }
    if (anVerdict) {
      if (pMode === 'share') { anVerdict.textContent = 'A is B → True · Outer & Inner BOTH shared'; anVerdict.className = 'ep5s-an-verdict mono is-bad'; }
      else if (pMode === 'copy') { anVerdict.textContent = 'A is B → False · A[1] is B[1] → True!'; anVerdict.className = 'ep5s-an-verdict mono is-warn'; }
      else { anVerdict.textContent = 'A is B → False · A[1] is B[1] → False'; anVerdict.className = 'ep5s-an-verdict mono is-ok'; }
    }

    // 2. Sync RIGHT Animated Ada & Py Pizza Table
    const characters = `
      <g transform="translate(86,108)">
        <g class="ep5s-svg-item ${(lastAction === 'drop' || lastAction === 'inner') ? 'is-svg-pop' : ''}" style="transform-box:fill-box;transform-origin:center;">
          <circle r="30" fill="#be123c" stroke="#fda4af" stroke-width="3"/>
          <circle cx="-10" cy="-6" r="3.5" fill="#fff"/><circle cx="10" cy="-6" r="3.5" fill="#fff"/>
          <path d="M-10 8 Q0 16 10 8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
          <text y="50" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#fecdd3">ADA (A)</text>
        </g>
      </g>
      <g transform="translate(594,108)">
        <g class="ep5s-svg-item ${pyAnim}" style="transform-box:fill-box;transform-origin:center;">
          <circle r="30" fill="${(bHasBanana || bInnerBanana) ? '#b91c1c' : '#1d4ed8'}" stroke="${(bHasBanana || bInnerBanana) ? '#fca5a5' : '#93c5fd'}" stroke-width="3"/>
          <circle cx="-10" cy="-6" r="3.5" fill="#fff"/><circle cx="10" cy="-6" r="3.5" fill="#fff"/>
          <path d="${(bHasBanana || bInnerBanana) ? 'M-10 14 Q0 5 10 14' : 'M-10 8 Q0 16 10 8'}" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>
          <text y="50" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#bfdbfe">PY (B)</text>
          ${(bHasBanana || bInnerBanana) ? '<text y="-40" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="#fca5a5">OUCH!</text>' : ''}
        </g>
      </g>
    `;

    let middle = '';
    if (pMode === 'share') {
      middle = `
        <line x1="120" y1="98" x2="282" y2="98" stroke="#f43f5e" stroke-width="4" stroke-dasharray="7 5" class="ep5s-flow-line"/>
        <line x1="560" y1="98" x2="398" y2="98" stroke="#facc15" stroke-width="4" stroke-dasharray="7 5" class="ep5s-flow-line"/>
        ${drawPizza(340, 96, hasBanana, popCls)}
        ${drawDipBowl(340, 188, hasInnerBanana, hasInnerBanana ? 'SHARED HOT DIP!' : 'Shared dip bowl', innerPop)}
        <text x="340" y="24" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#fda4af">1 SHARED PIZZA + 1 DIP BOWL (B = A)</text>
      `;
    } else if (pMode === 'copy') {
      middle = `
        <line x1="120" y1="98" x2="180" y2="98" stroke="#f43f5e" stroke-width="4"/>
        <line x1="560" y1="98" x2="500" y2="98" stroke="#22c55e" stroke-width="4"/>
        <line x1="252" y1="146" x2="310" y2="178" stroke="#facc15" stroke-width="2.5" stroke-dasharray="5 4" class="ep5s-flow-line"/>
        <line x1="428" y1="146" x2="370" y2="178" stroke="#facc15" stroke-width="2.5" stroke-dasharray="5 4" class="ep5s-flow-line"/>
        ${drawPizza(238, 96, hasBanana, popCls)}
        ${drawPizza(442, 96, false)}
        ${drawDipBowl(340, 188, hasInnerBanana, hasInnerBanana ? 'STILL SHARED!' : 'Shared dip bowl', innerPop)}
        <text x="340" y="24" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#fde047">2 PIZZAS, 1 SHARED DIP BOWL (A[:])</text>
      `;
    } else {
      middle = `
        <line x1="120" y1="98" x2="174" y2="98" stroke="#f43f5e" stroke-width="4"/>
        <line x1="560" y1="98" x2="506" y2="98" stroke="#22c55e" stroke-width="4"/>
        ${drawPizza(232, 96, hasBanana, popCls)}
        ${drawPizza(448, 96, false)}
        ${drawDipBowl(232, 188, hasInnerBanana, hasInnerBanana ? 'Ada HOT!' : 'Ada dip', innerPop)}
        ${drawDipBowl(448, 188, false, 'Py SAFE!')}
        <text x="340" y="24" text-anchor="middle" font-family="monospace" font-size="12" font-weight="800" fill="#86efac">2 PIZZAS + 2 DIP BOWLS (deepcopy!)</text>
      `;
    }

    pizzaSvg.innerHTML = middle + characters;
    pulseSync(anPanel, 'is-panel-flash');
    pulseSync(tableStage, 'is-panel-flash');

    if (pMode === 'share') {
      setText(pizzaMsg, (hasBanana || hasInnerBanana) ? 'B = A → Both sides changed for Ada AND Py!' : 'Alias (B = A) → Click A[0] or A[1][0] to see both panels sync!');
      setText(spell, 'B = A  # 1 shared basket');
      if (msg) msg.innerHTML = '<strong>Alias trap:</strong> <code>B = A</code> ties both tags to ONE list — every edit hits both!';
    } else if (pMode === 'copy') {
      setText(pizzaMsg, hasInnerBanana ? 'Outer pizza stayed safe, BUT shared dip bowl / inner A[1] changed BOTH!' : hasBanana ? 'Py’s pizza & B[0] stayed safe! Now try Change A[1][0]!' : 'Shallow (B = A[:]) → Try both buttons to see the difference!');
      setText(spell, 'B = A[:]  # shallow copy');
      if (msg) msg.innerHTML = '<strong>Shallow copy:</strong> Copies the outer list (pizza), but inner list (dip bowl) stays shared!';
    } else {
      setText(pizzaMsg, (hasBanana || hasInnerBanana) ? 'Deep Copy → 100% safe! Py stays untouched on both pizza & dip!' : 'Deep Copy → Both outer AND inner lists are cloned separately!');
      setText(spell, 'B = copy.deepcopy(A)');
      if (msg) msg.innerHTML = '<strong>Deep copy:</strong> Clones every level — Py keeps both a fresh pizza and a fresh dip bowl!';
    }
  }

  modeBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(modeBtns, b);
    pMode = b.dataset.p5Mode;
    hasBanana = false;
    hasInnerBanana = false;
    lastAction = 'mode';
    renderPizza();
  }));
  el.querySelector('#ep5s-drop-banana')?.addEventListener('click', () => { hasBanana = !hasBanana; lastAction = 'drop'; renderPizza(); });
  el.querySelector('#ep5s-drop-nested')?.addEventListener('click', () => { hasInnerBanana = !hasInnerBanana; lastAction = 'inner'; renderPizza(); });
  el.querySelector('#ep5s-pizza-reset')?.addEventListener('click', () => { hasBanana = false; hasInnerBanana = false; lastAction = 'mode'; renderPizza(); });

  goStep(0);
}

/* ==================== EP 06: STATION CLOAKROOM & VIP CAMPFIRE ==================== */
function initDictsSets(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep6-step]')];
  const panels = [...el.querySelectorAll('[data-ep6-panel]')];
  const msg = el.querySelector('#ep6-story-msg');
  const spell = el.querySelector('#ep6-spell');
  if (!tabs.length || !panels.length) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) renderWall();
    else renderCamp();
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep6Step, 10))));

  /* --- Scene 1: Phone Contacts (Dictionaries) --- */
  const wallEl = el.querySelector('#ep6-wall');
  const keyIn = el.querySelector('#ep6-key-in');
  const dictOut = el.querySelector('#ep6-dict-out');
  const callPill = el.querySelector('#ep6-call-pill');
  const viewBtns = [...el.querySelectorAll('[data-ep6-view]')];
  const avatars = { Mom: '👩', Dad: '👨', Ada: '👩‍💻', Py: '🤖', Leo: '👦', Maya: '👧', Coach: '🧑‍🏫' };
  const contacts = {
    Mom: '98765-11220',
    Dad: '98765-44551',
    Ada: '98100-22334',
    Py: '99001-00314',
    Leo: '97555-88112',
    Maya: '96444-77229',
  };
  let activeKey = 'Mom';
  let viewMode = 'all';
  let alarm = false;

  function renderWall(noteText, spellText, tipHtml) {
    if (!wallEl) return;
    wallEl.classList.toggle('is-alarm', alarm);
    if (callPill) {
      if (alarm) { callPill.textContent = 'KEYERROR!'; callPill.className = 'ep6-call-pill mono is-err'; }
      else if (activeKey && contacts[activeKey]) { callPill.textContent = `CALLING ${activeKey.toUpperCase()}`; callPill.className = 'ep6-call-pill mono is-on'; }
      else { callPill.textContent = 'NOT SAVED'; callPill.className = 'ep6-call-pill mono'; }
    }
    wallEl.innerHTML = Object.entries(contacts).map(([k, v]) => {
      const isOpen = k === activeKey;
      const hiKey = viewMode === 'keys' || viewMode === 'items';
      const hiVal = viewMode === 'values' || viewMode === 'items';
      return `
        <button type="button" class="ep6-contact ${isOpen ? 'is-open' : ''}" data-lk="${esc(k)}">
          <span class="ep6-av" aria-hidden="true">${avatars[k] || '🙂'}</span>
          <span class="ep6-c-meta">
            <strong class="ep6-c-name ${hiKey ? 'is-hi-key' : ''}">${esc(k)}</strong>
            <span class="ep6-c-num mono ${hiVal ? 'is-hi-val' : ''}">${esc(v)}</span>
          </span>
          <span class="ep6-c-call mono">${isOpen ? '📞' : '›'}</span>
        </button>`;
    }).join('');

    wallEl.querySelectorAll('[data-lk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeKey = btn.dataset.lk;
        alarm = false;
        if (keyIn) keyIn.value = activeKey;
        renderWall(`contacts["${activeKey}"] → "${contacts[activeKey]}"`, `contacts["${activeKey}"]`, `<strong>Instant call!</strong> Just tap the name <code>"${esc(activeKey)}"</code> → Python hands you <code>${contacts[activeKey]}</code>.`);
      });
    });

    if (noteText) setText(dictOut, noteText);
    else setText(dictOut, activeKey && contacts[activeKey] ? `Calling "${activeKey}" → ${contacts[activeKey]}` : 'Tap any contact or search a name!');
    if (spellText) setText(spell, spellText);
    else setText(spell, 'contacts.get("Ghost", "Not Saved")');
    if (tipHtml && msg) msg.innerHTML = tipHtml;
    else if (msg) msg.innerHTML = '<strong>Dictionaries work like phone contacts!</strong> Try calling <code>"Ghost"</code> with <code>d[name]</code> vs <code>d.get(name)</code>.';
  }

  function lookup(safe) {
    const k = keyIn?.value.trim() || '';
    const has = Object.prototype.hasOwnProperty.call(contacts, k);
    if (has) {
      activeKey = k;
      alarm = false;
      renderWall(
        safe ? `contacts.get("${k}") → "${contacts[k]}"` : `contacts["${k}"] → "${contacts[k]}"`,
        safe ? `contacts.get("${k}")` : `contacts["${k}"]`,
        `<strong>Found in contacts!</strong> Dialing <code>"${esc(k)}"</code> at <code>${contacts[k]}</code>.`,
      );
    } else if (safe) {
      activeKey = '';
      alarm = false;
      renderWall(
        `contacts.get("${k}", "Not Saved") → "Not Saved"`,
        `contacts.get("${k}", "Not Saved")`,
        `<strong>Safe lookup!</strong> <code>.get()</code> calmly says <code>"Not Saved"</code> instead of crashing the app!`,
      );
    } else {
      activeKey = '';
      alarm = true;
      renderWall(
        `KeyError: "${k}" — NOT in contacts! App crashed!`,
        `contacts["${k}"]  # KeyError!`,
        `<strong>Call Failed — KeyError!</strong> <code>"${esc(k)}"</code> isn't saved. Use <code>.get()</code> to avoid crashing!`,
      );
      if (wallEl) { wallEl.classList.remove('is-shake'); void wallEl.offsetWidth; wallEl.classList.add('is-shake'); }
    }
  }

  el.querySelector('#ep6-open-raw')?.addEventListener('click', () => lookup(false));
  el.querySelector('#ep6-open-get')?.addEventListener('click', () => lookup(true));
  keyIn?.addEventListener('keydown', (e) => { if (e.key === 'Enter') lookup(true); });
  el.querySelectorAll('[data-ep6-pick]').forEach((b) => b.addEventListener('click', () => {
    if (keyIn) keyIn.value = b.dataset.ep6Pick;
    lookup(b.dataset.ep6Pick !== 'Ghost');
  }));

  el.querySelector('#ep6-add-btn')?.addEventListener('click', () => {
    contacts.Coach = '99887-33445';
    activeKey = 'Coach';
    alarm = false;
    if (keyIn) keyIn.value = 'Coach';
    renderWall('contacts["Coach"] = "99887-33445"  (saved!)', 'contacts["Coach"] = "99887-33445"', '<strong>New contact saved!</strong> Assigning a new name key adds it right to your phonebook.');
  });
  el.querySelector('#ep6-pop-btn')?.addEventListener('click', () => {
    const k = keyIn?.value.trim() || activeKey;
    if (Object.prototype.hasOwnProperty.call(contacts, k) && Object.keys(contacts).length > 1) {
      const gone = contacts[k];
      delete contacts[k];
      activeKey = Object.keys(contacts)[0];
      if (keyIn) keyIn.value = activeKey;
      alarm = false;
      renderWall(`contacts.pop("${k}") → "${gone}" (deleted)`, `contacts.pop("${k}")`, `<strong>Deleted "${esc(k)}"</strong> from your phonebook (returned <code>${gone}</code>).`);
    } else {
      renderWall(`Cannot delete "${k}" (not saved or last contact).`, '# nothing deleted');
    }
  });

  viewBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(viewBtns, b);
    viewMode = b.dataset.ep6View;
    const labelMap = {
      all: ['Showing all contacts.', 'contacts'],
      keys: [`Names (.keys): [${Object.keys(contacts).map((x) => `"${x}"`).join(', ')}]`, 'contacts.keys()'],
      values: [`Numbers (.values): ${Object.keys(contacts).length} saved numbers`, 'contacts.values()'],
      items: [`Pairs (.items): ${Object.keys(contacts).length} (name, number) pairs`, 'contacts.items()'],
    };
    const [nt, sp] = labelMap[viewMode];
    renderWall(nt, sp);
  }));

  /* --- Scene 2: VIP Campfire Club (Sets) --- */
  const campSvg = el.querySelector('#ep6-camp-svg');
  const setOut = el.querySelector('#ep6-set-out');
  const bounceToast = el.querySelector('#ep6-bounce-toast');
  const opBtns = [...el.querySelectorAll('[data-ep6-op]')];
  let setOp = 'union';
  let bounceTimer = null;
  addCleanup(() => clearTimeout(bounceTimer));

  function camperBadge(x, y, face, name, active, color) {
    return `
      <g class="ep6-camper ${active ? 'is-on' : 'is-off'}" transform="translate(${x},${y})">
        <circle r="21" fill="${active ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.45)'}" stroke="${active ? color : '#475569'}" stroke-width="${active ? 3 : 1.5}"/>
        <text y="8" text-anchor="middle" font-size="23">${face}</text>
        <text y="33" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="${active ? '#e2e8f0' : '#64748b'}">${name}</text>
      </g>`;
  }

  function flameIcon(x, y) {
    return `
      <g transform="translate(${x},${y})">
        <g class="ep6-flame" style="transform-box:fill-box;transform-origin:bottom center;">
          <path d="M0 -18 C10 -6 12 8 0 14 C-12 8 -10 -6 0 -18 Z" fill="#f97316"/>
          <path d="M0 -9 C5 -2 6 6 0 10 C-6 6 -5 -2 0 -9 Z" fill="#fef08a"/>
        </g>
      </g>`;
  }

  function renderCamp() {
    if (!campSvg) return;
    const inAOnly = setOp === 'union' || setOp === 'diff' || setOp === 'sym';
    const inBoth = setOp === 'union' || setOp === 'inter';
    const inBOnly = setOp === 'union' || setOp === 'sym';

    campSvg.innerHTML = `
      <circle cx="255" cy="122" r="100" fill="${inAOnly || inBoth ? 'rgba(6,182,212,0.18)' : 'rgba(15,23,42,0.4)'}" stroke="#22d3ee" stroke-width="${inAOnly ? 3 : 1.5}" stroke-dasharray="${inAOnly ? '0' : '6 5'}"/>
      <circle cx="425" cy="122" r="100" fill="${inBOnly || inBoth ? 'rgba(34,197,94,0.18)' : 'rgba(15,23,42,0.4)'}" stroke="#4ade80" stroke-width="${inBOnly ? 3 : 1.5}" stroke-dasharray="${inBOnly ? '0' : '6 5'}"/>
      ${flameIcon(202, 42)}
      ${flameIcon(478, 42)}
      <text x="202" y="70" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="800" fill="#67e8f9">CAMP A</text>
      <text x="478" y="70" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="800" fill="#86efac">CAMP B</text>
      ${camperBadge(214, 108, '👩', 'Ada', inAOnly, '#22d3ee')}
      ${camperBadge(214, 170, '🧑', 'Sam', inAOnly, '#22d3ee')}
      ${camperBadge(340, 128, '🤖', 'Py', inBoth, '#facc15')}
      ${camperBadge(466, 108, '👦', 'Leo', inBOnly, '#4ade80')}
      ${camperBadge(466, 170, '👧', 'Maya', inBOnly, '#4ade80')}
    `;

    const meta = {
      union: ['A | B → {"Ada", "Sam", "Py", "Leo", "Maya"}  (5 unique!)', 'A | B  # union', '<strong>Union (<code>|</code>):</strong> Combine both campfires — notice <code>"Py"</code> appears only ONCE!'],
      inter: ['A & B → {"Py"}  (only the camper in BOTH!)', 'A & B  # intersection', '<strong>Intersection (<code>&amp;</code>):</strong> Who belongs to <em>both</em> Camp A and Camp B? Just <code>"Py"</code>!'],
      diff:  ['A − B → {"Ada", "Sam"}  (only in Camp A)', 'A - B  # difference', '<strong>Difference (<code>−</code>):</strong> Camp A guests who are NOT in Camp B.'],
      sym:   ['A ^ B → {"Ada", "Sam", "Leo", "Maya"}  (no overlap)', 'A ^ B  # symmetric diff', '<strong>Symmetric Difference (<code>^</code>):</strong> Everyone except the shared overlap!'],
    }[setOp];

    setText(setOut, meta[0]);
    setText(spell, meta[1]);
    if (msg) msg.innerHTML = meta[2];
  }

  opBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(opBtns, b);
    setOp = b.dataset.ep6Op;
    renderCamp();
  }));

  el.querySelector('#ep6-dup-btn')?.addEventListener('click', () => {
    if (bounceToast) {
      bounceToast.hidden = false;
      bounceToast.classList.remove('is-pop');
      void bounceToast.offsetWidth;
      bounceToast.classList.add('is-pop');
      clearTimeout(bounceTimer);
      bounceTimer = setTimeout(() => { bounceToast.hidden = true; }, 1900);
    }
    setText(setOut, 'A.add("Py")  →  still {"Ada", "Sam", "Py"}  (len = 3)');
    setText(spell, 'A.add("Py")  # ignored!');
    if (msg) msg.innerHTML = '<strong>Duplicate bounced!</strong> Sets silently ignore duplicates — every guest is unique.';
  });

  el.querySelector('#ep6-clean-btn')?.addEventListener('click', () => {
    setText(setOut, 'set([1, 2, 2, 3, 3, 3])  →  {1, 2, 3}  (duplicates wiped!)');
    setText(spell, 'set([1, 2, 2, 3, 3, 3])');
    if (msg) msg.innerHTML = '<strong>#1 real-world set trick!</strong> Wrap any messy list in <code>set(...)</code> to remove duplicates instantly.';
  });

  goStep(0);
}

/* ==================== EP 07: THEME PARK RIDE GATE & BOOLEAN SWITCHES ==================== */
function initConditions(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep7-step]')];
  const panels = [...el.querySelectorAll('[data-ep7-panel]')];
  const msg = el.querySelector('#ep7-story-msg');
  const spell = el.querySelector('#ep7-spell');
  if (!tabs.length || !panels.length) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) renderGate();
    else if (idx === 1) renderFlow();
    else if (idx === 2) renderMatch();
    else renderBulbs();
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep7Step, 10))));

  /* --- Scene 1: Amusement Park 3-Gate Checker (if / elif / else) --- */
  const hIn = el.querySelector('#ep7-h-in');
  const hLed = el.querySelector('#ep7-h-led');
  const hSlot = el.querySelector('#ep7-h-slot');
  const hFill = el.querySelector('#ep7-h-fill');
  const hKnob = el.querySelector('#ep7-h-knob');
  const passBtn = el.querySelector('#ep7-pass-btn');
  const traceEl = el.querySelector('#ep7-trace');
  const statusPill = el.querySelector('#ep7-status-pill');
  const verdictEl = el.querySelector('#ep7-verdict');
  const parkSvg = el.querySelector('#ep7-park-svg');
  let fastPass = false;

  function wireHLever(slotEl, inputEl, min, max, onChange) {
    if (!slotEl || !inputEl) return;
    let dragging = false;
    const setFromX = (clientX) => {
      const r = slotEl.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      inputEl.value = String(Math.round(min + t * (max - min)));
      onChange();
    };
    const onMove = (ev) => { if (dragging) setFromX(ev.clientX); };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      slotEl.classList.remove('is-dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    slotEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      dragging = true;
      slotEl.classList.add('is-dragging');
      slotEl.focus({ preventScroll: true });
      setFromX(ev.clientX);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });
    slotEl.addEventListener('keydown', (ev) => {
      const cur = parseInt(inputEl.value, 10);
      const jump = ev.shiftKey ? 10 : 2;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') { ev.preventDefault(); inputEl.value = String(Math.min(max, cur + jump)); onChange(); }
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') { ev.preventDefault(); inputEl.value = String(Math.max(min, cur - jump)); onChange(); }
    });
    addCleanup(onUp);
  }

  function renderGate() {
    if (!hIn || !traceEl || !parkSvg) return;
    const h = parseInt(hIn.value, 10);
    const pct = Math.max(0, Math.min(100, ((h - 80) / 100) * 100));
    if (hFill) hFill.style.width = `${pct}%`;
    if (hKnob) hKnob.style.left = `${pct}%`;
    hSlot?.setAttribute('aria-valuenow', String(h));
    setText(hLed, `${h} cm`);
    if (passBtn) {
      passBtn.textContent = `🎟 Fast Pass: ${fastPass ? 'ON' : 'OFF'}`;
      passBtn.className = `ep5s-big-btn ${fastPass ? 'ep5s-amber' : 'ep5s-ghost'}`;
    }

    const r1 = h >= 140 || fastPass;
    const r2 = !r1 && h >= 110;
    const lane = r1 ? 0 : (r2 ? 1 : 2);
    const laneMeta = [
      { name: 'COASTER', color: '#4ade80', badge: 'MATCH: ROLLER COASTER', spellTxt: fastPass && h < 140 ? 'fast_pass == True  # wins!' : `height (${h}) >= 140  # True!` },
      { name: 'BUMPER CARS', color: '#facc15', badge: 'MATCH: BUMPER CARS', spellTxt: `elif height (${h}) >= 110  # True!` },
      { name: 'CAROUSEL', color: '#38bdf8', badge: 'MATCH: CAROUSEL', spellTxt: 'else:  # fallback gate!' },
    ][lane];

    if (statusPill) {
      statusPill.textContent = laneMeta.badge;
      statusPill.style.color = laneMeta.color;
      statusPill.style.borderColor = laneMeta.color;
    }
    setText(verdictEl, `height = ${h} cm  ·  fast_pass = ${fastPass ? 'True' : 'False'}`);

    const row = (cond, body, state, tag) => `
      <div class="ep7-trow is-${state}">
        <div class="ep7-tline"><span>${cond}</span><em class="ep7-tag">${tag}</em></div>
        <div class="ep7-tbody">→ ${body}</div>
      </div>`;

    traceEl.innerHTML = [
      row('if height >= 140 or fast_pass:', '🎢 Big Roller Coaster', r1 ? 'win' : 'no', r1 ? 'TRUE ✓' : 'FALSE'),
      row('elif height >= 110:', '🚗 Family Bumper Cars', lane === 1 ? 'win' : (lane === 0 ? 'skip' : 'no'), lane === 1 ? 'TRUE ✓' : (lane === 0 ? 'SKIPPED' : 'FALSE')),
      row('else:', '🎠 Kiddie Carousel', lane === 2 ? 'win' : 'skip', lane === 2 ? 'OPEN ✓' : 'SKIPPED'),
    ].join('');

    const riderY = [66, 134, 202][lane];
    const riderFace = h >= 140 ? '😎' : (h >= 110 ? '😄' : '🧒');

    const laneSvg = (i, y, title, rule, color, open) => `
      <g>
        <rect x="24" y="${y - 24}" width="512" height="48" rx="12" fill="${open ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.55)'}" stroke="${open ? color : 'rgba(148,163,184,0.22)'}" stroke-width="${open ? 2.5 : 1.5}"/>
        <rect x="330" y="${y - 20}" width="198" height="40" rx="9" fill="${open ? 'rgba(6,24,18,0.88)' : '#0b1220'}"/>
        <text x="348" y="${y - 2}" font-family="monospace" font-size="11.5" font-weight="900" fill="${open ? color : '#64748b'}">${title}</text>
        <text x="348" y="${y + 13}" font-family="monospace" font-size="9.5" fill="#94a3b8">${rule}</text>
        <line x1="322" y1="${y - 16}" x2="${open ? 322 : 322}" y2="${open ? y - 16 : y + 16}" stroke="${open ? color : '#fb7185'}" stroke-width="4" stroke-linecap="round"/>
        ${open
          ? `<line x1="322" y1="${y - 16}" x2="346" y2="${y - 22}" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
             <circle cx="510" cy="${y}" r="8" fill="${color}"/>`
          : `<line x1="322" y1="${y - 16}" x2="322" y2="${y + 16}" stroke="#fb7185" stroke-width="4" stroke-linecap="round"/>
             <circle cx="510" cy="${y}" r="7" fill="#334155"/>`}
        <text x="48" y="${y + 4}" font-family="monospace" font-size="10.5" font-weight="800" fill="${open ? '#e2e8f0' : '#475569'}">${i === 0 ? 'IF' : (i === 1 ? 'ELIF' : 'ELSE')}</text>
      </g>`;

    parkSvg.innerHTML = `
      <text x="280" y="20" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="#94a3b8">HEIGHT CHECK ENTRANCE · TOP-TO-BOTTOM</text>
      ${laneSvg(0, 66, '🎢 ROLLER COASTER', 'height >= 140 or fast_pass', '#4ade80', lane === 0)}
      ${laneSvg(1, 134, '🚗 BUMPER CARS', 'height >= 110', '#facc15', lane === 1)}
      ${laneSvg(2, 202, '🎠 CAROUSEL', 'everyone else!', '#38bdf8', lane === 2)}
      <g class="ep7-rider" style="transform: translate(262px, ${riderY}px);">
        <circle r="18" fill="#0f172a" stroke="${laneMeta.color}" stroke-width="3"/>
        <text y="7" text-anchor="middle" font-size="20">${riderFace}</text>
        ${fastPass ? '<text x="18" y="-12" font-size="13">🎟</text>' : ''}
      </g>
    `;

    setText(spell, laneMeta.spellTxt);
    if (msg) {
      msg.innerHTML = fastPass && h < 140
        ? '<strong><code>or</code> shortcut!</strong> Even under 140 cm, <code>fast_pass = True</code> opens Gate 1 immediately!'
        : `<strong>${laneMeta.name} opens!</strong> Python checked top-to-bottom and stopped at the first <code>True</code> gate.`;
    }
  }

  wireHLever(hSlot, hIn, 80, 180, renderGate);
  passBtn?.addEventListener('click', () => { fastPass = !fastPass; renderGate(); });
  el.querySelectorAll('[data-ep7-pre]').forEach((b) => b.addEventListener('click', () => {
    if (hIn) hIn.value = b.dataset.ep7Pre;
    renderGate();
  }));

  /* --- Scene 2: Live if-elif-else Exam Grade Flowchart --- */
  const sIn = el.querySelector('#ep7-s-in');
  const sLed = el.querySelector('#ep7-s-led');
  const sSlot = el.querySelector('#ep7-s-slot');
  const sFill = el.querySelector('#ep7-s-fill');
  const sKnob = el.querySelector('#ep7-s-knob');
  const flowSvg = el.querySelector('#ep7-flow-svg');

  function renderFlow() {
    if (!sIn || !flowSvg) return;
    const sc = parseInt(sIn.value, 10);
    if (sFill) sFill.style.width = `${sc}%`;
    if (sKnob) sKnob.style.left = `${sc}%`;
    sSlot?.setAttribute('aria-valuenow', String(sc));
    setText(sLed, `${sc}%`);

    const gA = sc >= 90;
    const gB = !gA && sc >= 75;
    const gC = !gA && !gB && sc >= 50;
    const gF = !gA && !gB && !gC;

    const stroke = (on, col = '#4ade80') => (on ? col : '#334155');
    const diamond = (cx, cy, label, hit, reached) => {
      const col = hit ? '#4ade80' : (reached ? '#fb7185' : '#334155');
      return `
        <g>
          <polygon points="${cx},${cy - 34} ${cx + 68},${cy} ${cx},${cy + 34} ${cx - 68},${cy}" fill="${hit ? 'rgba(6,78,59,0.75)' : (reached ? 'rgba(76,5,25,0.45)' : '#0f172a')}" stroke="${col}" stroke-width="${hit || reached ? 2.8 : 1.5}"/>
          <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="800" fill="${reached ? '#f8fafc' : '#475569'}">${label}</text>
        </g>`;
    };
    const outBox = (cx, cy, title, sub, active, col) => `
      <g>
        <rect x="${cx - 56}" y="${cy - 26}" width="112" height="52" rx="12" fill="${active ? 'rgba(15,23,42,0.95)' : '#0b1220'}" stroke="${active ? col : '#334155'}" stroke-width="${active ? 3 : 1.5}"/>
        <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="900" fill="${active ? col : '#475569'}">${title}</text>
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="monospace" font-size="9.5" fill="${active ? '#e2e8f0' : '#334155'}">${sub}</text>
      </g>`;

    flowSvg.innerHTML = `
      <defs>
        <marker id="fArrG" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4ade80"/></marker>
        <marker id="fArrR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker>
        <marker id="fArrD" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#334155"/></marker>
      </defs>
      <!-- START Pill -->
      <rect x="16" y="64" width="90" height="44" rx="22" fill="#0e7490" stroke="#67e8f9" stroke-width="2.5"/>
      <text x="61" y="90" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="900" fill="#ecfeff">START</text>
      <text x="61" y="128" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="#fde047">score = ${sc}</text>

      <!-- START -> D1 -->
      <line x1="106" y1="86" x2="148" y2="86" stroke="#38bdf8" stroke-width="3" marker-end="url(#fArrG)"/>

      <!-- D1 -> D2 (NO) -->
      <line x1="292" y1="86" x2="334" y2="86" stroke="${!gA ? '#fb7185' : '#334155'}" stroke-width="3" marker-end="${!gA ? 'url(#fArrR)' : 'url(#fArrD)'}"/>
      <text x="313" y="78" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="${!gA ? '#fda4af' : '#475569'}">NO</text>

      <!-- D2 -> D3 (NO) -->
      <line x1="478" y1="86" x2="520" y2="86" stroke="${(!gA && !gB) ? '#fb7185' : '#334155'}" stroke-width="3" marker-end="${(!gA && !gB) ? 'url(#fArrR)' : 'url(#fArrD)'}"/>
      <text x="499" y="78" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="${(!gA && !gB) ? '#fda4af' : '#475569'}">NO</text>

      <!-- YES arrows straight down -->
      <line x1="224" y1="120" x2="224" y2="180" stroke="${stroke(gA, '#4ade80')}" stroke-width="3" marker-end="${gA ? 'url(#fArrG)' : 'url(#fArrD)'}"/>
      <text x="206" y="155" font-family="monospace" font-size="9.5" font-weight="800" fill="${gA ? '#4ade80' : '#475569'}">YES</text>

      <line x1="410" y1="120" x2="410" y2="180" stroke="${stroke(gB, '#38bdf8')}" stroke-width="3" marker-end="${gB ? 'url(#fArrG)' : 'url(#fArrD)'}"/>
      <text x="392" y="155" font-family="monospace" font-size="9.5" font-weight="800" fill="${gB ? '#38bdf8' : '#475569'}">YES</text>

      <line x1="596" y1="120" x2="596" y2="180" stroke="${stroke(gC, '#facc15')}" stroke-width="3" marker-end="${gC ? 'url(#fArrG)' : 'url(#fArrD)'}"/>
      <text x="578" y="155" font-family="monospace" font-size="9.5" font-weight="800" fill="${gC ? '#facc15' : '#475569'}">YES</text>

      <!-- D3 NO -> Retry -->
      <line x1="664" y1="86" x2="760" y2="86" stroke="${gF ? '#fb7185' : '#334155'}" stroke-width="3"/>
      <line x1="760" y1="86" x2="760" y2="180" stroke="${gF ? '#fb7185' : '#334155'}" stroke-width="3" marker-end="${gF ? 'url(#fArrR)' : 'url(#fArrD)'}"/>
      <text x="712" y="76" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="${gF ? '#fda4af' : '#475569'}">NO</text>

      <!-- Diamonds -->
      ${diamond(224, 86, 'score >= 90?', gA, true)}
      ${diamond(410, 86, 'score >= 75?', gB, !gA)}
      ${diamond(596, 86, 'score >= 50?', gC, !gA && !gB)}

      <!-- Result Boxes -->
      ${outBox(224, 214, 'GRADE A', 'if branch', gA, '#4ade80')}
      ${outBox(410, 214, 'GRADE B', 'elif branch', gB, '#38bdf8')}
      ${outBox(596, 214, 'GRADE C', 'elif branch', gC, '#facc15')}
      ${outBox(760, 214, 'RETRY', 'else branch', gF, '#fb7185')}
    `;

    const label = gA ? 'GRADE A (if)' : (gB ? 'GRADE B (elif)' : (gC ? 'GRADE C (elif)' : 'RETRY (else)'));
    setText(spell, `score = ${sc}  # → ${label}`);
    if (msg) msg.innerHTML = `<strong>Flowchart trace for ${sc}%:</strong> Follow the bright arrows — diamonds decide <strong>YES ↓</strong> or <strong>NO →</strong>!`;
  }

  wireHLever(sSlot, sIn, 0, 100, renderFlow);
  el.querySelectorAll('[data-ep7-sc]').forEach((b) => b.addEventListener('click', () => {
    if (sIn) sIn.value = b.dataset.ep7Sc;
    renderFlow();
  }));

  /* --- Scene 3: match-case Traffic Light (Python 3.10+) --- */
  const sigSvg = el.querySelector('#ep7-signal-svg');
  const sigAction = el.querySelector('#ep7-sig-action');
  const matchPill = el.querySelector('#ep7-match-pill');
  const matchLines = el.querySelector('#ep7-match-lines');
  let sigColor = 'red';

  function renderMatch() {
    if (!sigSvg || !matchLines) return;
    const isOther = sigColor === 'blue';
    const actMap = {
      red: ['STOP! Wait behind the line', '#fb7185', 'case "red":'],
      yellow: ['SLOW DOWN! Prepare to stop', '#facc15', 'case "yellow":'],
      green: ['GO! Road is clear', '#4ade80', 'case "green":'],
      blue: ['UNKNOWN LIGHT → Flash warning!', '#38bdf8', 'case _:'],
    }[sigColor];

    const bulb = (cy, fillOn, on) => `
      ${on ? `<circle cx="110" cy="${cy}" r="36" fill="${fillOn}" opacity="0.28"/>` : ''}
      <circle cx="110" cy="${cy}" r="24" fill="${on ? fillOn : '#1e293b'}" stroke="${on ? '#f8fafc' : '#334155'}" stroke-width="3"/>`;

    sigSvg.innerHTML = `
      <rect x="98" y="218" width="24" height="36" fill="#334155"/>
      <rect x="64" y="18" width="92" height="206" rx="22" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
      ${bulb(66, '#ef4444', sigColor === 'red')}
      ${bulb(122, '#facc15', sigColor === 'yellow')}
      ${bulb(178, '#22c55e', sigColor === 'green')}
      ${isOther ? '<text x="110" y="128" text-anchor="middle" font-family="monospace" font-size="14" font-weight="900" fill="#38bdf8">???</text>' : ''}
    `;

    if (sigAction) { sigAction.textContent = actMap[0]; sigAction.style.color = actMap[1]; sigAction.style.borderColor = actMap[1]; }
    if (matchPill) { matchPill.textContent = actMap[2]; matchPill.style.color = actMap[1]; matchPill.style.borderColor = actMap[1]; }

    const cline = (code, out, hit, col) => `
      <div class="ep7-trow ${hit ? 'is-win' : 'is-skip'}" style="${hit ? `border-color:${col};background:rgba(15,23,42,0.85);` : ''}">
        <div class="ep7-tline"><span>${code}</span><em class="ep7-tag" style="${hit ? `color:${col};` : ''}">${hit ? 'MATCHED ✓' : ''}</em></div>
        <div class="ep7-tbody">    print("${out}")</div>
      </div>`;

    matchLines.innerHTML = [
      `<div class="ep7-tline" style="padding:2px 6px;color:#38bdf8;font-size:0.78rem;">match "${sigColor}":</div>`,
      cline('case "red":', 'STOP!', sigColor === 'red', '#fb7185'),
      cline('case "yellow":', 'SLOW DOWN', sigColor === 'yellow', '#facc15'),
      cline('case "green":', 'GO!', sigColor === 'green', '#4ade80'),
      cline('case _:', 'UNKNOWN LIGHT', isOther, '#38bdf8'),
    ].join('');

    setText(spell, `match "${sigColor}":  # → ${actMap[2]}`);
    if (msg) msg.innerHTML = isOther
      ? '<strong><code>case _:</code> is the wildcard fallback!</strong> Just like <code>else</code>, it catches anything unmatched.'
      : `<strong>Clean <code>match-case</code>!</strong> Python jumps straight to <code>${actMap[2]}</code>.`;
  }

  el.querySelectorAll('[data-ep7-sig]').forEach((b) => b.addEventListener('click', () => {
    sigColor = b.dataset.ep7Sig;
    renderMatch();
  }));

  /* --- Scene 4: Wall Switches & Lightbulbs (and / or / not) --- */
  const swA = el.querySelector('#ep7-sw-a');
  const swB = el.querySelector('#ep7-sw-b');
  const bulbsEl = el.querySelector('#ep7-bulbs');
  let aOn = true;
  let bOn = false;

  function bulbCard(title, rule, isOn, desc, expr) {
    const wire = isOn ? '#facc15' : '#334155';
    return `
      <div class="ep7-bulb-card ${isOn ? 'is-lit' : ''}">
        <div class="ep7-bhead mono">
          <strong>${title}</strong>
          <span class="ep7-bstate ${isOn ? 'is-on' : 'is-off'}">${isOn ? 'ON (True)' : 'OFF (False)'}</span>
        </div>
        <svg viewBox="0 0 180 120" width="100%" height="122" aria-hidden="true">
          ${isOn ? '<circle cx="90" cy="48" r="36" fill="rgba(250,204,21,0.25)"/>' : ''}
          <line x1="16" y1="98" x2="164" y2="98" stroke="${wire}" stroke-width="4" stroke-linecap="round" ${isOn ? 'stroke-dasharray="7 5" class="ep5s-flow-line"' : ''}/>
          <line x1="90" y1="74" x2="90" y2="98" stroke="${wire}" stroke-width="4"/>
          <circle cx="90" cy="46" r="24" fill="${isOn ? '#fef08a' : '#1e293b'}" stroke="${isOn ? '#facc15' : '#475569'}" stroke-width="3"/>
          <path d="M82 54 Q90 36 98 54" fill="none" stroke="${isOn ? '#ca8a04' : '#475569'}" stroke-width="2.5"/>
          <rect x="80" y="68" width="20" height="12" rx="3" fill="#64748b"/>
          <text x="90" y="114" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="${isOn ? '#fde047' : '#94a3b8'}">${expr}</text>
        </svg>
        <p class="ep7-bdesc">${desc}</p>
        <span class="mono ep7-brule">${rule}</span>
      </div>`;
  }

  function renderBulbs() {
    if (!bulbsEl) return;
    const syncSw = (btn, on, label) => {
      if (!btn) return;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', String(on));
      const sm = btn.querySelector('small');
      if (sm) sm.textContent = on ? 'ON (True)' : 'OFF (False)';
      btn.title = `${label} is ${on ? 'ON' : 'OFF'}`;
    };
    syncSw(swA, aOn, 'Switch A');
    syncSw(swB, bOn, 'Switch B');

    bulbsEl.innerHTML = [
      bulbCard('A and B', 'Both ON = True', aOn && bOn, 'Both switches must be ON at the same time.', `${aOn ? 'T' : 'F'} and ${bOn ? 'T' : 'F'} → ${(aOn && bOn) ? 'True' : 'False'}`),
      bulbCard('A or B', 'Either ON = True', aOn || bOn, 'Just ONE switch ON is enough to light the bulb.', `${aOn ? 'T' : 'F'} or ${bOn ? 'T' : 'F'} → ${(aOn || bOn) ? 'True' : 'False'}`),
      bulbCard('not A', 'Always flips A', !aOn, 'Turns ON when A is OFF, and OFF when A is ON.', `not ${aOn ? 'T' : 'F'} → ${!aOn ? 'True' : 'False'}`),
    ].join('');

    setText(spell, `A=${aOn ? 'True' : 'False'}, B=${bOn ? 'True' : 'False'}`);
    if (msg) msg.innerHTML = '<strong>Flip Switch A &amp; B!</strong> Notice <code>and</code> needs both, <code>or</code> needs just one, and <code>not</code> always flips!';
  }

  swA?.addEventListener('click', () => { aOn = !aOn; renderBulbs(); });
  swB?.addEventListener('click', () => { bOn = !bOn; renderBulbs(); });

  goStep(0);
}

/* ==================== EP 08: ENERGY CONVEYOR ==================== */
/* ==================== EP 08: LOOPS, FLOWCHART, RANGE() & JUMPS ==================== */
function initLoops(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep8-step]')];
  const panels = [...el.querySelectorAll('[data-ep8-panel]')];
  const msg = el.querySelector('#ep8-story-msg');
  const spell = el.querySelector('#ep8-spell');
  if (!tabs.length || !panels.length) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  let activeTimer = null;
  function stopTimer() { if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } }
  addCleanup(stopTimer);

  function goStep(idx) {
    stopTimer();
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    if (idx === 0) renderCmp();
    else if (idx === 1) renderFlow();
    else if (idx === 2) renderRange();
    else renderJump();
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep8Step, 10))));

  /* --- Helper for 3D Horizontal Levers --- */
  function wireHSlider(slotEl, inputEl, min, max, onChange) {
    if (!slotEl || !inputEl) return;
    let drag = false;
    const setX = (cx) => {
      const r = slotEl.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (cx - r.left) / r.width));
      inputEl.value = String(Math.round(min + t * (max - min)));
      onChange();
    };
    const mv = (e) => { if (drag) setX(e.clientX); };
    const up = () => { if (!drag) return; drag = false; slotEl.classList.remove('is-dragging'); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    slotEl.addEventListener('pointerdown', (e) => { e.preventDefault(); drag = true; slotEl.classList.add('is-dragging'); slotEl.focus({ preventScroll: true }); setX(e.clientX); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    slotEl.addEventListener('keydown', (e) => {
      const v = parseInt(inputEl.value, 10);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); inputEl.value = String(Math.min(max, v + 1)); onChange(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); inputEl.value = String(Math.max(min, v - 1)); onChange(); }
    });
    addCleanup(up);
  }

  /* --- Tab 1: Compare All Loop Types (Big-Screen Animated Dishwashing Sink!) --- */
  const cmpGrid = el.querySelector('#ep8-cmp-grid');
  const sinkSvg = el.querySelector('#ep8-sink-svg');
  const loopCards = [
    { k: 'for',     name: 'for Loop',        ram: 'Low RAM',   col: '#4ade80', use: 'Exact known count',       analogy: 'Wash plates 1, 2, 3, 4, 5.', code: 'for p in range(1, 6):\n  wash(p)' },
    { k: 'foreach', name: 'for-each Loop',   ram: 'Low RAM',   col: '#2dd4bf', use: 'Each item directly',      analogy: 'Grab each plate from the stack.', code: 'for p in plates:\n  wash(p)' },
    { k: 'while',   name: 'while Loop',      ram: 'Low RAM',   col: '#38bdf8', use: 'Check FIRST (0+ runs)',   analogy: 'Wash while sink is not empty.', code: 'while plates > 0:\n  wash(); plates -= 1' },
    { k: 'dowhile', name: 'do-while (emul.)',ram: 'Low RAM',   col: '#fb7185', use: 'Run FIRST (always 1+!)',  analogy: 'Wash 1 plate, THEN check sink.', code: 'while True:\n  wash()\n  if plates == 0: break' },
    { k: 'comp',    name: 'List Comp [ ]',   ram: 'High RAM',  col: '#facc15', use: 'Build full list now',     analogy: 'Stack all 5 clean plates at once.', code: 'clean = [wash(p)\n  for p in range(1, 6)]' },
    { k: 'gen',     name: 'Generator ( )',   ram: 'Tiny O(1)', col: '#c084fc', use: 'One item on demand',      analogy: 'Hand 1 clean plate when asked!', code: 'g = (wash(p)\n  for p in range(1, 6))' },
  ];
  let selLoop = 'for';
  let washed = 0;
  let isWashing = false;

  function renderSink() {
    if (!sinkSvg) return;
    const dirty = 5 - washed;
    const dirtyStack = Array.from({ length: dirty }, (_, i) => {
      const y = 88 - i * 11;
      return `
        <g>
          <ellipse cx="108" cy="${y}" rx="46" ry="9" fill="#9ca3af" stroke="#4b5563" stroke-width="2"/>
          <ellipse cx="102" cy="${y}" rx="20" ry="3.5" fill="#92400e" opacity="0.65"/>
        </g>`;
    }).join('');
    const cleanStack = Array.from({ length: washed }, (_, i) => {
      const y = 88 - i * 11;
      return `
        <g>
          <ellipse cx="632" cy="${y}" rx="46" ry="9" fill="#f8fafc" stroke="#38bdf8" stroke-width="2"/>
          <ellipse cx="618" cy="${y - 2}" rx="12" ry="2.2" fill="#bae6fd"/>
        </g>`;
    }).join('');
    const activeWash = isWashing
      ? `<g class="ep8-scrub">
          <ellipse cx="370" cy="76" rx="44" ry="10" fill="#e2e8f0" stroke="#38bdf8" stroke-width="2"/>
          <rect x="352" y="56" width="38" height="20" rx="5" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        </g>
        <line x1="364" y1="30" x2="364" y2="74" stroke="#38bdf8" stroke-width="6" stroke-dasharray="10 6" class="ep5s-flow-line" opacity="0.8"/>
        <circle cx="342" cy="64" r="6" fill="rgba(186,230,253,0.75)" class="ep8-bubble"/>
        <circle cx="394" cy="54" r="8" fill="rgba(186,230,253,0.7)" class="ep8-bubble ep8-b2"/>
        <circle cx="374" cy="44" r="5" fill="rgba(255,255,255,0.85)" class="ep8-bubble ep8-b3"/>`
      : (washed === 5
        ? `<text x="275" y="64" text-anchor="middle" font-family="monospace" font-size="13" font-weight="900" fill="#4ade80">ALL 5 CLEAN!</text>`
        : `<text x="275" y="64" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#64748b">Click Wash Plates ▶</text>`);

    sinkSvg.innerHTML = `
      <!-- Countertop & Basin -->
      <rect x="18" y="94" width="704" height="16" rx="5" fill="#1e293b" stroke="#475569" stroke-width="2"/>
      <path d="M242 94 L256 112 H484 L498 94 Z" fill="#0f172a" stroke="#64748b" stroke-width="2.5"/>
      <!-- Chrome Faucet -->
      <path d="M408 94 V34 Q408 16 386 16 Q364 16 364 30" fill="none" stroke="#cbd5e1" stroke-width="9" stroke-linecap="round"/>
      <rect x="398" y="84" width="20" height="12" rx="3" fill="#64748b"/>
      <!-- Labels -->
      <text x="108" y="20" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="#fca5a5">DIRTY: ${dirty}</text>
      <text x="632" y="20" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="800" fill="#86efac">CLEAN: ${washed}</text>
      ${dirtyStack}
      ${activeWash}
      ${cleanStack}
      ${washed > 0 ? '<path d="M560 40 L564 48 L572 52 L564 56 L560 64 L556 56 L548 52 L556 48 Z" fill="#fef08a"/>' : ''}
    `;
  }

  function renderCmp() {
    if (!cmpGrid) return;
    cmpGrid.innerHTML = loopCards.map((c) => `
      <button type="button" class="ep8-lcard ${selLoop === c.k ? 'is-sel' : ''}" data-lcard="${c.k}" style="--lc:${c.col};">
        <div class="ep8-ltop"><strong>${c.name}</strong><span class="mono ep8-ram-tag">${c.ram}</span></div>
        <span class="ep8-luse">${c.use}</span>
        <span class="ep8-lana">${c.analogy}</span>
        <pre class="ep8-lcode mono">${esc(c.code)}</pre>
      </button>`).join('');
    cmpGrid.querySelectorAll('[data-lcard]').forEach((b) => b.addEventListener('click', () => {
      stopTimer(); isWashing = false; selLoop = b.dataset.lcard; washed = selLoop === 'comp' ? 5 : 0; renderCmp();
    }));

    renderSink();
    const cur = loopCards.find((c) => c.k === selLoop);
    setText(spell, cur.code.split('\n')[0]);
    if (msg) msg.innerHTML = `<strong>${cur.name}:</strong> ${cur.analogy} <em>(${cur.use} · ${cur.ram})</em>`;
  }

  el.querySelector('#ep8-cmp-run')?.addEventListener('click', () => {
    stopTimer();
    if (selLoop === 'comp') { isWashing = false; washed = 5; renderCmp(); return; }
    washed = 0; isWashing = true; renderCmp();
    activeTimer = setInterval(() => {
      washed++;
      if (washed >= 5) { washed = 5; isWashing = false; stopTimer(); }
      renderCmp();
    }, 480);
  });
  el.querySelector('#ep8-cmp-reset')?.addEventListener('click', () => { stopTimer(); isWashing = false; washed = 0; renderCmp(); });

  /* --- Tab 2: Interactive Loop Flow Diagram + Live Counter / Battery Side Gauge --- */
  const flowSvg = el.querySelector('#ep8-flow-svg');
  const flSide = el.querySelector('#ep8-fl-side');
  const flOut = el.querySelector('#ep8-fl-out');
  const ftBtns = [...el.querySelectorAll('[data-ep8-ft]')];
  let fType = 'for';
  let fStep = 0; // 0=start, 1..3=lap, 4=exit
  const basketItems = ['🍎', '🍌', '🍇'];

  function renderFlow() {
    if (!flowSvg) return;
    const isFor = fType === 'for';
    const isEach = fType === 'foreach';
    const isWhile = fType === 'while';
    const isDo = fType === 'dowhile';
    const isInf = fType === 'inf';
    const done = !isInf && fStep >= 4;
    const inBody = isInf ? fStep >= 1 : (fStep >= 1 && fStep <= 3);
    const batt = fStep === 0 ? 100 : (fStep === 1 ? 65 : (fStep === 2 ? 30 : 0));
    const countVal = isInf ? fStep : (fStep === 0 ? 0 : Math.min(3, fStep));
    const boxOn = (on, col) => `fill="${on ? 'rgba(15,23,42,0.96)' : '#0b1220'}" stroke="${on ? col : '#334155'}" stroke-width="${on ? 3 : 1.5}"`;

    if (isInf) {
      flowSvg.innerHTML = `
        <defs>
          <marker id="lpR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker>
          <marker id="lpG" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4ade80"/></marker>
          <marker id="lpD" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#334155"/></marker>
        </defs>
        <line x1="150" y1="106" x2="218" y2="106" stroke="#fb7185" stroke-width="3" marker-end="url(#lpR)"/>
        <line x1="364" y1="106" x2="424" y2="106" stroke="#4ade80" stroke-width="3" marker-end="url(#lpG)"/>
        <text x="394" y="96" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="#4ade80">ALWAYS</text>
        <path d="M510 138 V194 H292 V146" fill="none" stroke="#fb7185" stroke-width="3.5" stroke-dasharray="7 5" class="ep5s-flow-line" marker-end="url(#lpR)"/>
        <text x="401" y="212" text-anchor="middle" font-family="monospace" font-size="10" font-weight="900" fill="#fda4af">NO BREAK → LOOPS FOREVER (∞)</text>
        <path d="M292 66 V28 H668 V74" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="4 5"/>
        <text x="480" y="20" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="800" fill="#64748b">NO → NEVER REACHED!</text>

        <rect x="30" y="80" width="120" height="52" rx="26" ${boxOn(true, '#fb7185')}/>
        <text x="90" y="103" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="900" fill="#fecdd3">START</text>
        <text x="90" y="119" text-anchor="middle" font-family="monospace" font-size="9" fill="#94a3b8">while True:</text>

        <polygon points="292,66 364,106 292,146 220,106" fill="rgba(6,78,59,0.75)" stroke="#4ade80" stroke-width="2.8"/>
        <text x="292" y="104" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="900" fill="#86efac">True?</text>
        <text x="292" y="120" text-anchor="middle" font-family="monospace" font-size="9" fill="#fde047">always YES!</text>

        <rect x="428" y="74" width="164" height="64" rx="12" ${boxOn(inBody, '#fb7185')}/>
        <text x="510" y="102" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="#fda4af">RUN FOREVER</text>
        <text x="510" y="121" text-anchor="middle" font-family="monospace" font-size="9.5" fill="#e2e8f0">Lap #${countVal} (no stop!)</text>

        <rect x="614" y="78" width="108" height="56" rx="28" fill="#0b1220" stroke="#334155" stroke-width="1.5" opacity="0.45"/>
        <text x="668" y="110" text-anchor="middle" font-family="monospace" font-size="11" font-weight="800" fill="#475569">LOCKED</text>
      `;
    } else if (isDo) {
      // do-while: START -> RUN BODY FIRST -> CONDITION DIAMOND -> LOOP BACK (YES) / DONE (NO)
      flowSvg.innerHTML = `
        <defs>
          <marker id="lpG" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4ade80"/></marker>
          <marker id="lpC" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#38bdf8"/></marker>
          <marker id="lpR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker>
          <marker id="lpD" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#334155"/></marker>
        </defs>
        <line x1="142" y1="106" x2="188" y2="106" stroke="${fStep === 0 ? '#38bdf8' : '#334155'}" stroke-width="3" marker-end="${fStep === 0 ? 'url(#lpC)' : 'url(#lpD)'}"/>
        <line x1="354" y1="106" x2="398" y2="106" stroke="${inBody ? '#4ade80' : '#334155'}" stroke-width="3" marker-end="${inBody ? 'url(#lpG)' : 'url(#lpD)'}"/>
        <line x1="546" y1="106" x2="606" y2="106" stroke="${done ? '#fb7185' : '#334155'}" stroke-width="3" marker-end="${done ? 'url(#lpR)' : 'url(#lpD)'}"/>
        <text x="576" y="96" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="${done ? '#fda4af' : '#475569'}">NO</text>
        <path d="M474 146 V198 H272 V142" fill="none" stroke="${inBody ? '#38bdf8' : '#334155'}" stroke-width="3" stroke-dasharray="${inBody ? '7 5' : '0'}" class="${inBody ? 'ep5s-flow-line' : ''}" marker-end="${inBody ? 'url(#lpC)' : 'url(#lpD)'}"/>
        <text x="373" y="216" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="${inBody ? '#67e8f9' : '#475569'}">YES → RUN AGAIN (checked AFTER body!)</text>

        <rect x="26" y="80" width="116" height="52" rx="26" ${boxOn(fStep === 0, '#38bdf8')}/>
        <text x="84" y="103" text-anchor="middle" font-family="monospace" font-size="11.5" font-weight="900" fill="#e0f2fe">START</text>
        <text x="84" y="119" text-anchor="middle" font-family="monospace" font-size="9" fill="#94a3b8">batt = 100%</text>

        <rect x="192" y="74" width="162" height="64" rx="12" ${boxOn(inBody, '#4ade80')}/>
        <text x="273" y="101" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="900" fill="${inBody ? '#86efac' : '#64748b'}">RUN BODY FIRST!</text>
        <text x="273" y="120" text-anchor="middle" font-family="monospace" font-size="9.5" fill="#e2e8f0">play(); batt -= 35</text>

        <polygon points="474,66 546,106 474,146 402,106" fill="${inBody ? 'rgba(6,78,59,0.7)' : (done ? 'rgba(76,5,25,0.55)' : '#0f172a')}" stroke="${inBody ? '#4ade80' : (done ? '#fb7185' : '#38bdf8')}" stroke-width="2.8"/>
        <text x="474" y="104" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="900" fill="#f8fafc">batt &gt; 0%?</text>
        <text x="474" y="120" text-anchor="middle" font-family="monospace" font-size="9" fill="#fde047">${batt}%</text>

        <rect x="610" y="78" width="112" height="56" rx="28" ${boxOn(done, '#fb7185')}/>
        <text x="666" y="110" text-anchor="middle" font-family="monospace" font-size="12" font-weight="900" fill="${done ? '#fecdd3' : '#475569'}">BREAK!</text>
      `;
    } else {
      const condTxt = isFor ? 'i <= 3?' : (isEach ? 'item left?' : 'batt > 0%?');
      const subTxt = isFor ? `i = ${Math.min(4, Math.max(1, fStep || 1))}` : (isEach ? (done ? 'empty' : basketItems[Math.min(2, Math.max(0, fStep - 1))]) : `${batt}%`);
      const bodyTxt = isFor ? `print("Lap", ${Math.min(3, Math.max(1, fStep))})` : (isEach ? `eat("${basketItems[Math.min(2, Math.max(0, fStep - 1))]}")` : 'play(); batt -= 35');
      const initTxt = isFor ? 'i = 1' : (isEach ? '["🍎","🍌","🍇"]' : 'batt = 100%');
      const updTxt = isFor ? 'i += 1' : (isEach ? 'next item' : 're-check battery');

      flowSvg.innerHTML = `
        <defs>
          <marker id="lpG" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4ade80"/></marker>
          <marker id="lpC" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#38bdf8"/></marker>
          <marker id="lpR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker>
          <marker id="lpD" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#334155"/></marker>
        </defs>
        <line x1="150" y1="106" x2="218" y2="106" stroke="${fStep === 0 ? '#38bdf8' : '#334155'}" stroke-width="3" marker-end="${fStep === 0 ? 'url(#lpC)' : 'url(#lpD)'}"/>
        <line x1="364" y1="106" x2="424" y2="106" stroke="${inBody ? '#4ade80' : '#334155'}" stroke-width="3" marker-end="${inBody ? 'url(#lpG)' : 'url(#lpD)'}"/>
        <text x="394" y="96" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="${inBody ? '#4ade80' : '#64748b'}">YES</text>
        <path d="M510 138 V192 H292 V146" fill="none" stroke="${inBody ? '#38bdf8' : '#334155'}" stroke-width="3" stroke-dasharray="${inBody ? '7 5' : '0'}" class="${inBody ? 'ep5s-flow-line' : ''}" marker-end="${inBody ? 'url(#lpC)' : 'url(#lpD)'}"/>
        <text x="401" y="210" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="${inBody ? '#67e8f9' : '#475569'}">UPDATE &amp; CHECK AGAIN (${updTxt})</text>
        <path d="M292 66 V28 H668 V74" fill="none" stroke="${done ? '#fb7185' : '#334155'}" stroke-width="3" marker-end="${done ? 'url(#lpR)' : 'url(#lpD)'}"/>
        <text x="480" y="20" text-anchor="middle" font-family="monospace" font-size="10" font-weight="800" fill="${done ? '#fda4af' : '#475569'}">NO → EXIT LOOP</text>

        <rect x="30" y="80" width="120" height="52" rx="26" ${boxOn(fStep === 0, '#38bdf8')}/>
        <text x="90" y="103" text-anchor="middle" font-family="monospace" font-size="12" font-weight="900" fill="#e0f2fe">START</text>
        <text x="90" y="120" text-anchor="middle" font-family="monospace" font-size="9" fill="#94a3b8">${initTxt}</text>

        <polygon points="292,66 364,106 292,146 220,106" fill="${inBody ? 'rgba(6,78,59,0.7)' : (done ? 'rgba(76,5,25,0.55)' : '#0f172a')}" stroke="${inBody ? '#4ade80' : (done ? '#fb7185' : '#38bdf8')}" stroke-width="2.8"/>
        <text x="292" y="104" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="#f8fafc">${condTxt}</text>
        <text x="292" y="120" text-anchor="middle" font-family="monospace" font-size="9" fill="#fde047">${subTxt}</text>

        <rect x="428" y="74" width="164" height="64" rx="12" ${boxOn(inBody, '#4ade80')}/>
        <text x="510" y="102" text-anchor="middle" font-family="monospace" font-size="11" font-weight="900" fill="${inBody ? '#86efac' : '#64748b'}">RUN BODY</text>
        <text x="510" y="121" text-anchor="middle" font-family="monospace" font-size="9.5" fill="#e2e8f0">${bodyTxt}</text>

        <rect x="614" y="78" width="108" height="56" rx="28" ${boxOn(done, '#fb7185')}/>
        <text x="668" y="110" text-anchor="middle" font-family="monospace" font-size="12" font-weight="900" fill="${done ? '#fecdd3' : '#475569'}">DONE!</text>
      `;
    }

    // RIGHT LIVE GAUGE: Counter (for), Item Basket (for-each), Battery (while / do-while)
    if (flSide) {
      if (isInf) {
        flSide.innerHTML = `
          <span class="mono ep8-side-lbl" style="color:#fb7185;">INFINITE LOOP</span>
          <div class="ep8-led-counter ep8-inf-counter mono">∞</div>
          <div class="ep8-side-sub mono" style="color:#fda4af;">Lap #${countVal} — NO EXIT!</div>
          <button type="button" id="ep8-inf-stop" class="ep5s-big-btn ep5s-rose" style="padding:7px 14px; font-size:0.74rem;">STOP! (Ctrl+C)</button>
        `;
        flSide.querySelector('#ep8-inf-stop')?.addEventListener('click', () => { stopTimer(); setText(flOut, `Stopped manually with Ctrl+C (KeyboardInterrupt) at lap #${countVal}!`); });
      } else if (isFor) {
        flSide.innerHTML = `
          <span class="mono ep8-side-lbl">LAP COUNTER</span>
          <div class="ep8-led-counter mono ${done ? 'is-done' : ''}">${done ? 'DONE' : `${countVal} / 3`}</div>
          <div class="ep8-lap-dots">
            ${[1, 2, 3].map((n) => `<span class="ep8-ldot ${n <= countVal ? 'is-on' : ''}">${n}</span>`).join('')}
          </div>
          <span class="mono ep8-side-sub">i = ${done ? '4 (stopped)' : Math.max(1, countVal)}</span>
        `;
      } else if (isEach) {
        flSide.innerHTML = `
          <span class="mono ep8-side-lbl">FOR-EACH ITEMS</span>
          <div class="ep8-each-list">
            ${basketItems.map((it, i) => `<div class="ep8-eitem ${i + 1 === fStep ? 'is-cur' : (i + 1 < fStep ? 'is-done' : '')}">${it}<span>${i + 1 <= fStep ? '✓' : ''}</span></div>`).join('')}
          </div>
          <span class="mono ep8-side-sub">${done ? 'All visited!' : (fStep === 0 ? 'Waiting...' : `Current: ${basketItems[fStep - 1]}`)}</span>
        `;
      } else {
        const bCol = batt > 50 ? '#4ade80' : (batt > 0 ? '#facc15' : '#fb7185');
        flSide.innerHTML = `
          <span class="mono ep8-side-lbl">${isDo ? 'DO-WHILE BATTERY' : 'WHILE BATTERY'}</span>
          <div class="ep8-batt">
            <span class="ep8-batt-cap"></span>
            <div class="ep8-batt-body">
              <div class="ep8-batt-fill" style="height:${batt}%; background:${bCol}; box-shadow:0 0 14px ${bCol};"></div>
            </div>
          </div>
          <strong class="mono ep8-batt-pct" style="color:${bCol};">${batt}%</strong>
          <span class="mono ep8-side-sub">${batt === 0 ? 'Empty! Stopped.' : (isDo && fStep === 0 ? 'Runs body FIRST!' : 'Still running...')}</span>
        `;
      }
    }

    const status = isInf
      ? (fStep === 0 ? 'while True: with NO break! Press Auto Run or Step ▶' : `Lap #${countVal} — still running forever! Hit STOP! (Ctrl+C)`)
      : (fStep === 0
        ? (isDo ? 'START — Runs body FIRST before checking battery!' : 'START — Ready to check condition!')
        : (done ? (isDo ? 'Battery hit 0% → BREAK out of while True!' : 'Condition is FALSE → Exited the loop!') : `Lap ${fStep} / 3 — Body ran, looping back!`));
    setText(flOut, status);
    const spMap = {
      for: 'for i in range(1, 4):',
      foreach: 'for item in ["🍎","🍌","🍇"]:',
      while: 'while batt > 0:',
      dowhile: 'while True: ... if batt<=0: break',
      inf: 'while True:  # NO break!',
    };
    setText(spell, spMap[fType]);
    if (msg) {
      msg.innerHTML = isInf
        ? '<strong>Infinite loop danger!</strong> Always include a <code>break</code> or update the condition so Python can stop (press <code>Ctrl+C</code> in real terminals!).'
        : (isDo
          ? '<strong>Python <code>do-while</code> pattern:</strong> Python has no <code>do</code> keyword — use <code>while True:</code> + <code>if done: break</code> so the body always runs <em>at least once</em>!'
          : (isEach ? '<strong><code>for-each</code> loop:</strong> Visits each item directly without needing an index counter!' : `<strong>${isWhile ? 'while' : 'for'} flow:</strong> Condition checked every lap → <strong>YES</strong> runs body &amp; loops back; <strong>NO</strong> exits!`));
    }
  }

  ftBtns.forEach((b) => b.addEventListener('click', () => { stopTimer(); setActive(ftBtns, b); fType = b.dataset.ep8Ft; fStep = 0; renderFlow(); }));
  el.querySelector('#ep8-fl-step')?.addEventListener('click', () => { stopTimer(); fStep = fType === 'inf' ? fStep + 1 : (fStep >= 4 ? 0 : fStep + 1); renderFlow(); });
  el.querySelector('#ep8-fl-reset')?.addEventListener('click', () => { stopTimer(); fStep = 0; renderFlow(); });
  el.querySelector('#ep8-fl-auto')?.addEventListener('click', () => {
    stopTimer();
    if (fType !== 'inf') fStep = 0;
    renderFlow();
    activeTimer = setInterval(() => {
      fStep++;
      renderFlow();
      if (fType !== 'inf' && fStep >= 4) stopTimer();
    }, fType === 'inf' ? 280 : 680);
  });

  /* --- Tab 3: Visual range(start, stop, step) Hop Strip --- */
  const rsIn = el.querySelector('#ep8-rs');
  const reIn = el.querySelector('#ep8-re');
  const rtIn = el.querySelector('#ep8-rt');
  const rSvg = el.querySelector('#ep8-range-svg');
  const rOut = el.querySelector('#ep8-r-out');
  const rstRow = el.querySelector('#ep8-rst-row');

  function renderRange() {
    if (!rsIn || !reIn || !rtIn || !rSvg) return;
    const s = parseInt(rsIn.value, 10);
    const e = parseInt(reIn.value, 10);
    const st = parseInt(rtIn.value, 10);
    setText(el.querySelector('#ep8-rsv'), String(s));
    setText(el.querySelector('#ep8-rev'), String(e));
    setText(el.querySelector('#ep8-rtv'), String(st));
    const sync = (fill, knob, val, min, max) => {
      const p = ((val - min) / (max - min)) * 100;
      if (fill) fill.style.width = `${p}%`;
      if (knob) knob.style.left = `${p}%`;
    };
    sync(el.querySelector('#ep8-rs-fill'), el.querySelector('#ep8-rs-knob'), s, -4, 12);
    sync(el.querySelector('#ep8-re-fill'), el.querySelector('#ep8-re-knob'), e, -4, 14);
    sync(el.querySelector('#ep8-rt-fill'), el.querySelector('#ep8-rt-knob'), st, -3, 4);
    rstRow?.classList.toggle('is-err', st === 0);
    rstRow?.classList.toggle('is-rev', st < 0);

    const nums = [];
    if (st > 0) for (let i = s; i < e && nums.length < 18; i += st) nums.push(i);
    else if (st < 0) for (let i = s; i > e && nums.length < 18; i += st) nums.push(i);
    const hitSet = new Set(nums);

    const minX = -4, maxX = 14, count = maxX - minX + 1;
    const pos = (v) => 36 + ((v - minX) / (count - 1)) * 748;
    const arcs = nums.slice(0, -1).map((v, i) => {
      const x1 = pos(v), x2 = pos(nums[i + 1]), mx = (x1 + x2) / 2;
      return `<path d="M${x1} 92 Q${mx} 28 ${x2} 92" fill="none" stroke="${st < 0 ? '#fb7185' : '#4ade80'}" stroke-width="2.5"/>`;
    }).join('');
    const stones = [];
    for (let v = minX; v <= maxX; v++) {
      const x = pos(v);
      const isHit = hitSet.has(v);
      const isStop = v === e;
      stones.push(`
        ${isStop ? `<line x1="${x}" y1="42" x2="${x}" y2="140" stroke="#facc15" stroke-width="2.5" stroke-dasharray="5 4"/><text x="${x}" y="34" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="900" fill="#fde047">STOP</text>` : ''}
        <circle cx="${x}" cy="108" r="${isHit ? 15 : 11}" fill="${isHit ? (st < 0 ? '#be123c' : '#15803d') : '#0f172a'}" stroke="${isHit ? (st < 0 ? '#fda4af' : '#4ade80') : '#334155'}" stroke-width="${isHit ? 2.5 : 1.5}"/>
        <text x="${x}" y="112" text-anchor="middle" font-family="monospace" font-size="${isHit ? 11 : 9.5}" font-weight="${isHit ? 900 : 600}" fill="${isHit ? '#fff' : '#64748b'}">${v}</text>
      `);
    }
    rSvg.innerHTML = `<line x1="24" y1="108" x2="796" y2="108" stroke="#1e293b" stroke-width="4"/>${arcs}${stones.join('')}`;

    if (st === 0) {
      setText(rOut, 'ValueError: range() arg 3 (step) must not be zero!');
      setText(spell, 'step != 0');
      if (msg) msg.innerHTML = '<strong>step cannot be 0!</strong> Python would hop in place forever.';
    } else {
      setText(rOut, `list(range(${s}, ${e}, ${st})) → [${nums.join(', ')}]  (${nums.length} numbers)`);
      setText(spell, `range(${s}, ${e}, ${st})`);
      if (msg) msg.innerHTML = st < 0
        ? '<strong>Counting backwards!</strong> Negative step hops right-to-left and still stops <em>before</em> <code>stop</code>!'
        : '<strong><code>stop</code> is EXCLUSIVE!</strong> Notice the yellow <code>STOP</code> wall is never included.';
    }
  }

  wireHSlider(el.querySelector('#ep8-rs-slot'), rsIn, -4, 12, renderRange);
  wireHSlider(el.querySelector('#ep8-re-slot'), reIn, -4, 14, renderRange);
  wireHSlider(el.querySelector('#ep8-rt-slot'), rtIn, -3, 4, renderRange);
  el.querySelectorAll('[data-ep8-rp]').forEach((b) => b.addEventListener('click', () => {
    const [a, c, d] = b.dataset.ep8Rp.split(',');
    if (rsIn) rsIn.value = a;
    if (reIn) reIn.value = c;
    if (rtIn) rtIn.value = d;
    renderRange();
  }));

  /* --- Tab 4: Jumping Statements (break, continue, pass) --- */
  const jRow = el.querySelector('#ep8-jump-row');
  const jCode = el.querySelector('#ep8-jump-code');
  const jOut = el.querySelector('#ep8-jump-out');
  const jBtns = [...el.querySelectorAll('[data-ep8-j]')];
  let jMode = 'break';
  let jCur = -1;
  let kept = [];

  function renderJump() {
    if (!jRow || !jCode) return;
    const jMeta = {
      break:    { code: 'for n in range(1, 7):\n    if n == 3:\n        break      # STOP entire loop!\n    kept.append(n)', tip: '<strong><code>break</code> exits immediately!</strong> Apples 4, 5, and 6 are never even checked.' },
      continue: { code: 'for n in range(1, 7):\n    if n == 3:\n        continue   # SKIP only #3!\n    kept.append(n)', tip: '<strong><code>continue</code> skips just this lap!</strong> Apple #3 is skipped, and 4, 5, 6 still get kept.' },
      pass:     { code: 'for n in range(1, 7):\n    if n == 3:\n        pass       # do nothing (placeholder)\n    kept.append(n)', tip: '<strong><code>pass</code> does nothing!</strong> Execution walks right through and keeps ALL 6 apples.' },
    }[jMode];

    setText(jCode, jMeta.code);
    jRow.innerHTML = [1, 2, 3, 4, 5, 6].map((n, i) => {
      const bad = n === 3;
      let state = '';
      if (i === jCur) state = 'is-cur';
      else if (i < jCur) {
        if (bad && jMode === 'break') state = 'is-stop';
        else if (bad && jMode === 'continue') state = 'is-skip';
        else state = 'is-keep';
      } else if (jCur >= 2 && jMode === 'break' && i > 2) state = 'is-dead';
      const face = bad ? '🐛' : '🍎';
      const tag = state === 'is-stop' ? 'BREAK!' : (state === 'is-skip' ? 'SKIPPED' : (state === 'is-dead' ? 'NOT REACHED' : (state === 'is-keep' ? 'KEPT ✓' : `#${n}`)));
      return `<div class="ep8-apple ${state}"><span class="ep8-aface">${face}</span><small class="mono">${tag}</small></div>`;
    }).join('');

    setText(jOut, `kept = [${kept.join(', ')}]`);
    setText(spell, jMode);
    if (msg) msg.innerHTML = jMeta.tip;
  }

  function stepJump() {
    if (jCur >= 5) { stopTimer(); return; }
    if (jMode === 'break' && jCur === 2) { stopTimer(); return; }
    jCur++;
    const n = jCur + 1;
    if (n === 3 && jMode === 'break') { jCur = 3; renderJump(); stopTimer(); jCur = 2; return; }
    if (n === 3 && jMode === 'continue') { renderJump(); return; }
    kept.push(n);
    renderJump();
  }

  jBtns.forEach((b) => b.addEventListener('click', () => { stopTimer(); setActive(jBtns, b); jMode = b.dataset.ep8J; jCur = -1; kept = []; renderJump(); }));
  el.querySelector('#ep8-j-step')?.addEventListener('click', () => { stopTimer(); stepJump(); });
  el.querySelector('#ep8-j-reset')?.addEventListener('click', () => { stopTimer(); jCur = -1; kept = []; renderJump(); });
  el.querySelector('#ep8-j-run')?.addEventListener('click', () => {
    stopTimer(); jCur = -1; kept = []; renderJump();
    stepJump();
    activeTimer = setInterval(() => {
      if (jCur >= 5 || (jMode === 'break' && jCur >= 2)) { stopTimer(); return; }
      stepJump();
    }, 520);
  });

  goStep(0);
}

/* ==================== EP 09: 3D PANTRY CHAI MACHINE — FUNCTIONS, BUILT-INS & 4 UDF TYPES ==================== */
function initFunctions(el, router) {
  const tabs = [...el.querySelectorAll('[data-ep9-step]')];
  const panes = [...el.querySelectorAll('[data-ep9-pane]')];
  const host = el.querySelector('#ep9-3d-host');
  const biOverlay = el.querySelector('#ep9-bi-overlay');
  const live = el.querySelector('#ep9-3d-live');
  const cpFile = el.querySelector('#ep9-cp-file');
  const cpMode = el.querySelector('#ep9-cp-mode');
  const cpBody = el.querySelector('#ep9-cp-body');
  const cpRes = el.querySelector('#ep9-cp-res');
  const msg = el.querySelector('#ep9-story-msg');
  const spell = el.querySelector('#ep9-spell');
  if (!tabs.length || !host) return;

  el.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router?.goTo(parseInt(b.dataset.goto, 10))));

  let drink = 'Chai', size = 'Medium', sugar = 1, retMode = 'return';
  let udfIdx = 0;
  let biCat = 'All';
  let biSel = 'len';
  const chosenArgs = new Set(['Ginger', 'Mint']);
  const chosenKw = new Map([['milk', 'Oat'], ['temp', 'Hot']]);

  const setBtnGrp = (sel, val) => {
    el.querySelectorAll(sel).forEach((b) => {
      const k = Object.keys(b.dataset)[0];
      b.classList.toggle('is-active', String(b.dataset[k]) === String(val));
    });
  };

  function setCodePanel(file, badge, lines, resTxt, resKind = 'ok') {
    setText(cpFile, file);
    setText(cpMode, badge);
    if (cpBody) {
      cpBody.innerHTML = lines.map((ln, idx) =>
        `<div class="ep9-cp-ln ${ln.hi ? 'is-hi' : ''}"><i>${idx + 1}</i><span>${ln.html}</span></div>`
      ).join('');
    }
    if (cpRes) {
      cpRes.textContent = resTxt;
      cpRes.className = `ep9-cp-res mono is-${resKind}`;
    }
  }

  let studio3d = null;
  try {
    studio3d = mountFunctionStudio3D(host, {
      onSelectDrink: (d) => { drink = d; setBtnGrp('[data-f9-drink]', d); syncBrew(false, 'jar'); },
      onSelectSize:  (s) => { size = s;  setBtnGrp('[data-f9-size]', s);  syncBrew(false, 'btn'); },
      onSelectSugar: (n) => { sugar = n; setBtnGrp('[data-f9-sug]', n);   syncBrew(false, 'sugar'); },
      onCupPlaced:   (s) => { size = s;  setBtnGrp('[data-f9-size]', s);  syncBrew(false, 'cup'); },
      onBrew:        ()  => { syncBrew(false, 'brew'); },
    });
    addCleanup(() => studio3d?.dispose());
  } catch (err) {
    console.error('[Ep09 3D mount failed]', err);
    const frame = String(err?.stack || '').split('\n').slice(1, 3).map((s) => s.trim()).join(' | ');
    host.innerHTML = `<div class="ep9-3d-fallback mono">WebGL unavailable (${esc(err?.message || 'error')})${frame ? `<br><small style="color:#94a3b8;">${esc(frame)}</small>` : ''}</div>`;
  }

  const UDF_EXAMPLES = [
    {
      live: 'Type 1: () → None (ring_bell)',
      spell: 'Type 1: () -> None',
      tip: '<strong>Type 1 · No Args, No Return:</strong> Needs no jars or cup — simply runs an action (like ringing a bell) and returns <code>None</code>.',
      lines: [
        { html: '<kw>def</kw> <fn>ring_bell</fn>():' },
        { html: '    <fn>print</fn>(<str>"Chai is ready!"</str>)', hi: true },
        { html: '' },
        { html: '<cm># Call (no inputs passed)</cm>' },
        { html: 'ans = <fn>ring_bell</fn>()', hi: true },
      ],
      res: 'ans = None   # printed, nothing returned',
      kind: 'none'
    },
    {
      live: 'Type 2: (arg) → None (greet)',
      spell: 'Type 2: (arg) -> None',
      tip: '<strong>Type 2 · With Args, No Return:</strong> Takes an ingredient/name in, displays it, and returns red <code>None</code>.',
      lines: [
        { html: '<kw>def</kw> <fn>greet</fn>(name):' },
        { html: '    <fn>print</fn>(<str>f"Hi, {name}!"</str>)', hi: true },
        { html: '' },
        { html: '<cm># Call with 1 argument</cm>' },
        { html: 'ans = <fn>greet</fn>(<str>"Ada"</str>)', hi: true },
      ],
      res: 'ans = None   # printed "Hi, Ada!"',
      kind: 'none'
    },
    {
      live: 'Type 3: () → value (daily_special)',
      spell: 'Type 3: () -> value',
      tip: '<strong>Type 3 · No Args, With Return:</strong> Needs zero inputs yet serves a steaming <code>"Masala Chai"</code> cup straight back!',
      lines: [
        { html: '<kw>def</kw> <fn>daily_special</fn>():' },
        { html: '    <kw>return</kw> <str>"Masala Chai"</str>', hi: true },
        { html: '' },
        { html: '<cm># Call with () — catches return!</cm>' },
        { html: 'cup = <fn>daily_special</fn>()', hi: true },
      ],
      res: 'cup = "Masala Chai"   # saved!',
      kind: 'ok'
    },
    {
      live: 'Type 4: (args) → value (make_bill)',
      spell: 'Type 4: (args) -> value',
      tip: '<strong>Type 4 · With Args, With Return:</strong> Most practical pattern — takes <code>(3, 30)</code> in and hands <code>90</code> back!',
      lines: [
        { html: '<kw>def</kw> <fn>make_bill</fn>(cups, price):' },
        { html: '    total = cups * price' },
        { html: '    <kw>return</kw> total', hi: true },
        { html: '' },
        { html: 'bill = <fn>make_bill</fn>(<num>3</num>, <num>30</num>)', hi: true },
      ],
      res: 'bill = 90   # reusable value!',
      kind: 'ok'
    }
  ];

  /* --- Tab 2: Built-ins (ALL 71 official Python 3.12 functions) --- */
  const biSearch = el.querySelector('#ep9-bi-search');
  const biCatsEl = el.querySelector('#ep9-bi-cats');
  const biGrid = el.querySelector('#ep9-bi-grid');
  const biCount = el.querySelector('#ep9-bi-count');
  const biDetail = el.querySelector('#ep9-bi-detail');

  function renderBiDetail(fnName) {
    const item = PYTHON_BUILTINS.find((x) => x.n === fnName) || PYTHON_BUILTINS[0];
    if (!biDetail || !item) return;
    biDetail.innerHTML = `
      <span class="ep9-bi-dsyn">${esc(item.syn)}</span>
      <span class="ep9-bi-darr">→</span>
      <code class="ep9-bi-dex">${esc(item.ex)}</code>
      <span class="ep9-bi-darr">⇒</span>
      <strong class="ep9-bi-dout">${esc(item.out)}</strong>
      <span class="ep9-bi-ddesc">${esc(item.desc)}</span>
    `;
    setCodePanel(
      `builtins/${item.n}.py`,
      `Built-in · ${item.cat}`,
      [
        { html: `<cm># ${esc(item.desc)}</cm>` },
        { html: `<cm># Syntax: ${esc(item.syn)}</cm>` },
        { html: '' },
        { html: `result = ${esc(item.ex)}`, hi: true },
        { html: `<fn>print</fn>(result)` },
      ],
      `>>> ${item.out}`,
      'ok'
    );
    setText(spell, `${item.n}()`);
    if (msg) msg.innerHTML = `<strong>Built-in <code>${esc(item.n)}()</code> [${esc(item.cat)}]:</strong> ${esc(item.desc)} Example: <code>${esc(item.ex)}</code> → <code>${esc(item.out)}</code>`;
  }

  function renderBuiltins() {
    if (!biCatsEl || !biGrid) return;
    if (!biCatsEl.children.length) {
      biCatsEl.innerHTML = BUILTIN_CATS.map((c) => `<button type="button" class="ep9-bi-cat ${c === biCat ? 'is-active' : ''}" data-bicat="${esc(c)}">${esc(c)}</button>`).join('');
      biCatsEl.querySelectorAll('[data-bicat]').forEach((btn) => btn.addEventListener('click', () => {
        biCat = btn.dataset.bicat;
        biCatsEl.querySelectorAll('[data-bicat]').forEach((x) => x.classList.toggle('is-active', x.dataset.bicat === biCat));
        renderBuiltins();
      }));
    }
    const q = (biSearch?.value || '').trim().toLowerCase();
    const list = PYTHON_BUILTINS.filter((x) =>
      (biCat === 'All' || x.cat === biCat) &&
      (!q || x.n.toLowerCase().includes(q) || x.desc.toLowerCase().includes(q) || x.ex.toLowerCase().includes(q) || x.cat.toLowerCase().includes(q))
    );
    setText(biCount, `${list.length} / ${PYTHON_BUILTINS.length}`);
    biGrid.innerHTML = list.map((x) => `
      <button type="button" class="ep9-bi-card ${x.n === biSel ? 'is-sel' : ''}" data-bin="${esc(x.n)}">
        <div class="ep9-bi-ctop"><strong class="mono">${esc(x.n)}()</strong><span class="mono">${esc(x.cat)}</span></div>
        <small>${esc(x.ex)}</small>
      </button>
    `).join('') || '<div class="ep9-bi-empty mono">No matching built-in function.</div>';
    biGrid.querySelectorAll('[data-bin]').forEach((btn) => btn.addEventListener('click', () => {
      biSel = btn.dataset.bin;
      biGrid.querySelectorAll('[data-bin]').forEach((x) => x.classList.toggle('is-sel', x.dataset.bin === biSel));
      renderBiDetail(biSel);
    }));
    renderBiDetail(list.some((x) => x.n === biSel) ? biSel : (list[0]?.n || 'len'));
  }
  biSearch?.addEventListener('input', renderBuiltins);

  function syncBrew(push3D = true, src = '') {
    const args = [`"${drink}"`];
    if (size !== 'Medium') args.push(`size="${size}"`);
    if (sugar !== 1) args.push(`sugar=${sugar}`);
    const callTxt = `cup = make_drink(${args.join(', ')})`;
    const isRet = retMode === 'return';

    setText(live, `Cup under tap: ${size} · ${drink} jar · ${sugar} sugar`);
    setText(spell, isRet ? callTxt : `${callTxt}  # → None`);

    setCodePanel(
      'pantry_machine.py',
      isRet ? 'return cup' : 'print() only',
      [
        { html: '<kw>def</kw> <fn>make_drink</fn>(drink, size=<str>"Medium"</str>, sugar=<num>1</num>):', hi: src === 'jar' || src === 'btn' || src === 'cup' || src === 'sugar' },
        { html: `    jar = <fn>scoop</fn>(drink)      <cm># ${esc(drink)} jar</cm>`, hi: src === 'jar' || src === 'brew' },
        { html: `    <fn>add_sugar</fn>(sugar)      <cm># ${sugar} cube(s)</cm>`, hi: src === 'sugar' || src === 'brew' },
        { html: `    brew = <fn>pour_tap</fn>(jar, size) <cm># ${esc(size)} cup</cm>`, hi: src === 'cup' || src === 'brew' },
        { html: isRet ? '    <kw>return</kw> brew          <cm># real cup served!</cm>' : '    <fn>print</fn>(brew)           <cm># NO return!</cm>', hi: src === 'brew' || src === '' },
        { html: '' },
        { html: `cup = <fn>make_drink</fn>(${esc(args.join(', '))})`, hi: true },
      ],
      isRet ? `cup = "${size} ${drink} (${sugar} sugar)"` : 'cup = None   # trap: print() returns None!',
      isRet ? 'ok' : 'none'
    );

    if (msg) {
      msg.innerHTML = isRet
        ? `<strong>${src === 'cup' ? `${size} cup placed under the tap!` : 'Fresh cup poured!'}</strong> Click jars or the sugar bowl above the machine, press <strong>S / M / L</strong> on the fascia, or drag another cup from the tray.`
        : '<strong><code>print()</code> trap!</strong> No <code>return</code> means the variable receives <strong><code>None</code></strong> — even though text was printed!';
    }
    if (push3D) {
      studio3d?.setBrewState({ drink, size, sugar, retMode });
      studio3d?.triggerBrew();
    }
  }

  function syncUdf(i) {
    udfIdx = i;
    el.querySelectorAll('[data-f9-udf]').forEach((b) => b.classList.toggle('is-active', parseInt(b.dataset.f9Udf, 10) === i));
    const u = UDF_EXAMPLES[i] || UDF_EXAMPLES[0];
    setText(live, u.live);
    setText(spell, u.spell);
    setCodePanel('user_defined_types.py', `Type ${i + 1} / 4`, u.lines, u.res, u.kind);
    if (msg) msg.innerHTML = u.tip;
    studio3d?.setUdfType(i);
  }

  function syncPack() {
    const aList = [...chosenArgs];
    const kEntries = [...chosenKw.entries()];
    const tupleTxt = `(${aList.map((x) => `"${x}"`).join(', ')}${aList.length === 1 ? ',' : ''})`;
    const dictTxt = `{${kEntries.map(([k, v]) => `"${k}": "${v}"`).join(', ')}}`;
    const callParts = [...aList.map((x) => `"${x}"`), ...kEntries.map(([k, v]) => `${k}="${v}"`)];
    setText(el.querySelector('#ep9-ak-pill'), `${tupleTxt} · ${dictTxt}`);
    setText(live, `make_order(${callParts.join(', ')})`);
    setText(spell, 'def make_order(*args, **kwargs):');
    setCodePanel(
      'custom_order.py',
      '*args / **kwargs',
      [
        { html: '<kw>def</kw> <fn>make_order</fn>(*extras, **opts):' },
        { html: `    <cm># extras tuple: ${esc(tupleTxt)}</cm>`, hi: true },
        { html: `    <cm># opts dict:    ${esc(dictTxt)}</cm>`, hi: true },
        { html: '    <kw>return</kw> (extras, opts)' },
        { html: '' },
        { html: `<fn>make_order</fn>(${esc(callParts.join(', '))})` },
      ],
      `${tupleTxt} · ${dictTxt}`,
      'ok'
    );
    if (msg) msg.innerHTML = '<strong>Toggle toppings &amp; options!</strong> Blue <strong><code>*args</code></strong> crate packs extras into a <em>tuple</em>; golden <strong><code>**kwargs</code></strong> case packs key=value pairs into a <em>dict</em>.';
    studio3d?.setPackState(chosenArgs, [...chosenKw.keys()]);
  }

  function syncScopeHint(state = '') {
    setText(live, 'def brew(): secret_spice = "Cardamom"');
    setText(spell, 'local vs global scope');
    setCodePanel(
      'scope_rooms.py',
      'Local vs Global',
      [
        { html: 'train_name = <str>"Codeville Express"</str>  <cm># GLOBAL</cm>', hi: state === 'ok' },
        { html: '' },
        { html: '<kw>def</kw> <fn>brew</fn>():' },
        { html: '    secret_spice = <str>"Cardamom"</str>   <cm># LOCAL</cm>', hi: state === 'bad' },
        { html: '    <fn>print</fn>(train_name)             <cm># OK ✓</cm>', hi: state === 'ok' },
        { html: '' },
        { html: '<fn>print</fn>(secret_spice)  <cm># NameError!</cm>', hi: state === 'bad' },
      ],
      state === 'ok' ? '>>> "Codeville Express"  (glass wall OK!)' : (state === 'bad' ? 'NameError: name "secret_spice" is not defined' : 'Click a laser button below!'),
      state === 'bad' ? 'none' : 'ok'
    );
    if (state === '' && msg) msg.innerHTML = '<strong>3D Glass Wall!</strong> Click either button to fire a laser test between the Dining Room (<em>global</em>) and Kitchen (<em>local</em>).';
  }

  function goStep(idx) {
    tabs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    panes.forEach((p, i) => p.classList.toggle('is-active', i === idx));
    const isBuiltins = idx === 1;
    biOverlay?.classList.toggle('is-open', isBuiltins);
    if (live) live.style.display = isBuiltins ? 'none' : '';
    if (idx === 0) { studio3d?.setMode('brew'); syncBrew(true, ''); }
    else if (idx === 1) { renderBuiltins(); }
    else if (idx === 2) { studio3d?.setMode('udf'); syncUdf(udfIdx); }
    else if (idx === 3) { studio3d?.setMode('pack'); syncPack(); }
    else { studio3d?.setMode('scope'); syncScopeHint(''); }
  }
  tabs.forEach((t) => t.addEventListener('click', () => goStep(parseInt(t.dataset.ep9Step, 10))));

  el.querySelectorAll('[data-f9-udf]').forEach((b) => b.addEventListener('click', () => syncUdf(parseInt(b.dataset.f9Udf, 10))));

  const grp = (sel, cb, src) => {
    const btns = [...el.querySelectorAll(sel)];
    btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); cb(b); syncBrew(true, src); }));
  };
  grp('[data-f9-drink]', (b) => { drink = b.dataset.f9Drink; }, 'jar');
  grp('[data-f9-size]', (b) => { size = b.dataset.f9Size; }, 'btn');
  grp('[data-f9-sug]', (b) => { sugar = parseInt(b.dataset.f9Sug, 10); }, 'sugar');
  grp('[data-f9-ret]', (b) => { retMode = b.dataset.f9Ret; }, '');
  el.querySelector('#ep9-brew-btn')?.addEventListener('click', () => syncBrew(true, 'brew'));

  el.querySelectorAll('[data-f9-arg]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.f9Arg;
    if (chosenArgs.has(a)) chosenArgs.delete(a); else chosenArgs.add(a);
    b.classList.toggle('is-active', chosenArgs.has(a));
    syncPack();
  }));
  el.querySelectorAll('[data-f9-kw]').forEach((b) => b.addEventListener('click', () => {
    const [k, v] = b.dataset.f9Kw.split(':');
    if (chosenKw.has(k)) chosenKw.delete(k); else chosenKw.set(k, v);
    b.classList.toggle('is-active', chosenKw.has(k));
    syncPack();
  }));

  const scStatus = el.querySelector('#ep9-sc-status');
  el.querySelector('#ep9-sc-ok')?.addEventListener('click', () => {
    studio3d?.fireScope('ok');
    if (scStatus) { scStatus.textContent = 'GREEN LASER ✓  train_name = "Codeville Express"'; scStatus.style.color = '#86efac'; scStatus.style.borderColor = '#4ade80'; }
    syncScopeHint('ok');
    setText(live, 'print(train_name)  # → "Codeville Express" (OK!)');
    if (msg) msg.innerHTML = '<strong>Green beam passed right through!</strong> Inside <code>brew()</code>, Python can look out through the glass wall and read global <code>train_name</code>.';
  });
  el.querySelector('#ep9-sc-bad')?.addEventListener('click', () => {
    studio3d?.fireScope('bad');
    if (scStatus) { scStatus.textContent = 'BLOCKED! NameError: secret_spice not defined'; scStatus.style.color = '#fecdd3'; scStatus.style.borderColor = '#fb7185'; }
    syncScopeHint('bad');
    setText(live, 'print(secret_spice)  # NameError!');
    if (msg) msg.innerHTML = '<strong>Red laser blocked by glass wall!</strong> <code>secret_spice</code> lives ONLY inside <code>brew()</code> — use <code>return</code> to send it out!';
  });

  goStep(0);
}

/* ==================== EP 10: HYPER-REALISTIC 3D SAFETY NET TRAPEZE (6 COMBOS) ==================== */
function initExceptions(el) {
  const host = el.querySelector('#ex-3d-stage');
  const btns = [...el.querySelectorAll('[data-ex]')];
  const comboBtns = [...el.querySelectorAll('[data-combo]')];
  const trace = el.querySelector('#ex-trace');
  const codeLinesEl = el.querySelector('#ex-code-lines');
  const comboLbl = el.querySelector('#ex-combo-lbl');
  const outChip = el.querySelector('#ex-out-chip');
  const comboNote = el.querySelector('#ex-combo-note');
  const pTry = el.querySelector('#ex-phase-try');
  const pMid = el.querySelector('#ex-phase-mid');
  const pFin = el.querySelector('#ex-phase-fin');
  const replayBtn = el.querySelector('#ex-replay');
  const camBtn = el.querySelector('#ex-reset-cam');
  if (!host || !trace) return;

  const EXPR = {
    ok:   { code: 'res = 10 / 2',            errName: '',                  out: 'res = 5.0' },
    zero: { code: 'res = 10 / 0',            errName: 'ZeroDivisionError', out: 'ZeroDivisionError' },
    val:  { code: 'res = int("abc")',        errName: 'ValueError',        out: 'ValueError' },
    idx:  { code: 'res = [1, 2][99]',        errName: 'IndexError',        out: 'IndexError' },
    key:  { code: 'res = {}["ghost"]',       errName: 'KeyError',          out: 'KeyError' },
  };

  const COMBOS = {
    te:    { label: 'TRY / EXCEPT',                 hasExcept: true,  hasElse: false, hasFinally: false, note: 'Simplest catch: runs except if try fails. No else tower, no finally mat.' },
    tee:   { label: 'TRY / EXCEPT / ELSE',          hasExcept: true,  hasElse: true,  hasFinally: false, note: 'else runs ONLY when try succeeds with zero errors!' },
    tef:   { label: 'TRY / EXCEPT / FINALLY',       hasExcept: true,  hasElse: false, hasFinally: true,  note: 'Safety net catches errors AND finally always cleans up resources.' },
    tf:    { label: 'TRY / FINALLY (NO NET)',       hasExcept: false, hasElse: false, hasFinally: true,  note: 'NO except net! finally STILL runs cleanup, then the error re-raises!' },
    multi: { label: 'MULTI-EXCEPT',                 hasExcept: true,  hasElse: true,  hasFinally: true,  note: 'Matches the exact exception type first, with Exception as fallback!' },
    full:  { label: 'TRY / EXCEPT / ELSE / FINALLY', hasExcept: true,  hasElse: true,  hasFinally: true,  note: 'Complete 4-clause armor: try → else/except → finally always!' },
  };

  let curKey = 'ok';
  let curCombo = 'full';

  function buildLines(combo, key) {
    const e = EXPR[key];
    const lines = [
      { t: 'try:', p: 'try' },
      { t: `    ${e.code}`, p: 'try' },
    ];
    if (combo === 'multi') {
      lines.push(
        { t: 'except ZeroDivisionError:', p: 'except' },
        { t: '    print("No ÷ 0!")', p: 'except' },
        { t: 'except ValueError:', p: 'except' },
        { t: '    print("Bad int!")', p: 'except' },
        { t: 'except (IndexError, KeyError):', p: 'except' },
        { t: '    print("Missing slot!")', p: 'except' },
      );
    } else if (COMBOS[combo].hasExcept) {
      lines.push(
        { t: 'except Exception as e:', p: 'except' },
        { t: '    print("Caught:", e)', p: 'except' },
      );
    }
    if (COMBOS[combo].hasElse) {
      lines.push(
        { t: 'else:', p: 'else' },
        { t: '    print("Clean:", res)', p: 'else' },
      );
    }
    if (COMBOS[combo].hasFinally) {
      lines.push(
        { t: 'finally:', p: 'finally' },
        { t: '    cleanup()', p: 'finally' },
      );
    }
    return lines;
  }

  function paintCode(activePhase) {
    if (!codeLinesEl) return;
    const lines = buildLines(curCombo, curKey);
    codeLinesEl.innerHTML = lines.map((l) => {
      const act = l.p === activePhase ? ` is-active is-${activePhase}` : '';
      return `<div class="tr-line${act}">${esc(l.t)}</div>`;
    }).join('');
  }

  function paintPhase(phase, key) {
    const cfg = COMBOS[curCombo];
    const isErr = key !== 'ok';
    if (pTry) pTry.className = `tr-pill${phase === 'try' ? ' is-try' : ''}`;
    if (pMid) {
      pMid.textContent = !cfg.hasExcept ? '(no except)' : (isErr ? 'except:' : (cfg.hasElse ? 'else:' : '(no else)'));
      pMid.className = `tr-pill${phase === 'else' ? ' is-else' : ((phase === 'except' || phase === 'crash') ? ' is-except' : '')}`;
    }
    if (pFin) {
      pFin.textContent = cfg.hasFinally ? 'finally:' : '(no finally)';
      pFin.className = `tr-pill${phase === 'finally' ? ' is-finally' : ''}`;
    }
    paintCode(phase);
    if (outChip) {
      const e = EXPR[key];
      if (!isErr) { outChip.textContent = e.out; outChip.className = 'tr-out-chip is-ok'; }
      else if (!cfg.hasExcept) { outChip.textContent = `CRASH: ${e.errName}`; outChip.className = 'tr-out-chip is-err'; }
      else { outChip.textContent = `CAUGHT: ${e.errName}`; outChip.className = 'tr-out-chip is-err'; }
    }
  }

  let trap3d = null;
  try {
    trap3d = mountTrapeze3D(host, { onPhase: paintPhase });
    addCleanup(() => trap3d?.dispose());
  } catch (err) {
    console.error('[Ep10 3D mount failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#fde68a;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function run() {
    const cfg = COMBOS[curCombo];
    const e = EXPR[curKey];
    const isErr = curKey !== 'ok';
    setText(comboLbl, cfg.label);
    setText(comboNote, cfg.note);
    const msg = !isErr
      ? `SAFE WALK (${e.out}) → try ✓${cfg.hasElse ? ' → else ✓' : ''}${cfg.hasFinally ? ' → finally ✓' : ''}`
      : (!cfg.hasExcept
        ? `UNHANDLED ${e.errName}! No except net → plunged to finally cleanup → RE-RAISED CRASH!`
        : `CAUGHT ${e.errName}! Bounced into except net${cfg.hasFinally ? ' → finally cleanup ✓' : ' (no finally mat)'}.`);
    setText(trace, msg);
    trace.style.color = !isErr ? '#86efac' : (!cfg.hasExcept ? '#fb7185' : '#fdba74');
    paintPhase('try', curKey);
    trap3d?.play(curKey, cfg);
  }

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); curKey = b.dataset.ex; run(); }));
  comboBtns.forEach((b) => b.addEventListener('click', () => { setActive(comboBtns, b); curCombo = b.dataset.combo; run(); }));
  replayBtn?.addEventListener('click', () => run());
  camBtn?.addEventListener('click', () => trap3d?.resetCam());
  run();
}

/* ==================== EP 11: 3D CAR BLUEPRINT SHOWROOM (5 OOP PILLARS) ==================== */
function initVehicles(el) {
  const host = el.querySelector('#oop-3d-stage');
  const btns = [...el.querySelectorAll('[data-oop]')];
  const lblEl = el.querySelector('#oop-lbl');
  const chipEl = el.querySelector('#oop-chip');
  const codeEl = el.querySelector('#oop-code');
  const actEl = el.querySelector('#oop-actions');
  const noteEl = el.querySelector('#oop-note');
  const traceEl = el.querySelector('#oop-trace');
  const hudPill = el.querySelector('#oop-hud-pill');
  const camBtn = el.querySelector('#oop-cam');
  const doorsBtn = el.querySelector('#oop-doors');
  const hoodBtn = el.querySelector('#oop-hood');
  if (!host || !codeEl) return;

  const PAINTS = [
    { name: 'Crimson', hex: 0xef4444 },
    { name: 'Cobalt',  hex: 0x3b82f6 },
    { name: 'Emerald', hex: 0x22c55e },
    { name: 'Solar',   hex: 0xfacc15 },
    { name: 'Violet',  hex: 0xa855f7 },
    { name: 'Pearl',   hex: 0xf8fafc },
  ];
  let c1Idx = 0, c2Idx = 1, battery = 62;

  let room = null;
  let doorsOpen = false, hoodOpen = false;
  const syncDoorsBtn = () => { if (doorsBtn) { doorsBtn.textContent = doorsOpen ? '🚪 Close Doors' : '🚪 Open Doors'; doorsBtn.classList.toggle('is-active', doorsOpen); } };
  const syncHoodBtn = () => { if (hoodBtn) { hoodBtn.textContent = hoodOpen ? '🔩 Close Hood' : '🔩 Open Hood'; hoodBtn.classList.toggle('is-active', hoodOpen); } };
  try {
    room = mountOopShowroom3D(host, {
      onCarClick(idx) {
        if (idx === 0) { c1Idx = (c1Idx + 1) % PAINTS.length; room?.repaint(0, PAINTS[c1Idx].hex); }
        else if (idx === 1) { c2Idx = (c2Idx + 1) % PAINTS.length; room?.repaint(1, PAINTS[c2Idx].hex); }
        renderText();
      },
      onDoorToggle(open) { doorsOpen = open; syncDoorsBtn(); },
      onHoodToggle(open) { hoodOpen = open; syncHoodBtn(); },
    });
    addCleanup(() => room?.dispose());
  } catch (err) {
    console.error('[Ep11 OOP 3D mount failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  const STORIES = {
    blueprint: {
      lbl: '1. CLASS BLUEPRINT', chip: '6 SUB-PARTS', hud: 'CAD BLUEPRINT (DOORS · ENGINE · SEATS)',
      code: `class Vehicle:\n    wheels = 4  # class attr\n    def __init__(self, color="Pearl"):\n        self.color = color\n        self.doors = 2\n        self.windows = 4\n        self.chairs = 4\n        self.engine = "Inline-4"\n        self.steering = True\n        self.doors_open = False\n        self.hood_open = False\n    def open_doors(self):\n        self.doors_open = True\n    def open_hood(self):\n        self.hood_open = True`,
      note: 'Try clicking Open Doors & Open Hood! Instance attributes live on self, and methods toggle each car’s own doors and hood.',
      trace: 'class Vehicle defines __init__, 6 sub-parts, open_doors(), and open_hood()!',
    },
    objects: {
      lbl: '2. OBJECTS & self', chip: '2 INSTANCES', hud: 'TWO INDEPENDENT OBJECTS',
      code: () => {
        const c1 = PAINTS[c1Idx].name;
        const c2 = PAINTS[c2Idx].name;
        const noteLine = (c1Idx === 0 && c2Idx === 1)
          ? '# Click Paint v1 to repaint v1!'
          : '# Only that instance changed!';
        return `v1 = Vehicle("Crimson")\nv2 = Vehicle("Cobalt")\n${noteLine}\nv1.color = "${c1}"\nv2.color = "${c2}"\nprint(v1.color, v2.color)\n# -> ${c1} ${c2}`;
      },
      note: 'Real life: Two cars built from the same factory mould. Painting v1 never repaints your neighbor’s SUV!',
      trace: () => `v1.color = "${PAINTS[c1Idx].name}" | v2.color = "${PAINTS[c2Idx].name}" — changing self only touches that object!`,
    },
    inherit: {
      lbl: '3. INHERITANCE', chip: 'SUBCLASS: EV', hud: 'VEHICLE → ELECTRICCAR',
      code: `class ElectricCar(Vehicle):\n    def __init__(self, color, kwh):\n        super().__init__(color)\n        self.engine = "Dual EV"\n        self.battery = kwh\n\nev = ElectricCar("Cyan", 75)\nprint(ev.wheels, ev.engine)\n# -> 4 Dual EV`,
      note: 'Real life: An ElectricCar IS-A Vehicle — super().__init__() reuses doors/seats/wheels while overriding engine & adding battery!',
      trace: 'Inherited Vehicle via super().__init__() and overrode engine = "Dual EV" + battery!',
    },
    encap: {
      lbl: '4. ENCAPSULATION', chip: () => `BATTERY: ${battery}%`, hud: 'PRIVATE __battery SHIELD',
      code: () => `class SafeEV(Vehicle):\n    def __init__(self, color="Emerald"):\n        super().__init__(color)\n        self.__battery = 62\n    def charge(self, pct):\n        self.__battery = min(\n            100, self.__battery + pct\n        )\n    def get_battery(self):\n        return self.__battery\n# ev.get_battery() -> ${battery}%`,
      note: 'Real life: Charge through the public .charge() port. Reading ev.__battery raises AttributeError because Python mangles it to _SafeEV__battery!',
      trace: () => `Private shield active! ev.get_battery() -> ${battery}% (_SafeEV__battery).`,
    },
    poly: {
      lbl: '5. POLYMORPHISM', chip: '3 SUBCLASSES', hud: 'SAME .drive() CALL',
      code: `class Sedan(Vehicle):\n    def drive(self):\n        return "Smooth cruise!"\nclass Coupe(Vehicle):\n    def drive(self):\n        return "Turbo roar!"\nclass EV(Vehicle):\n    def drive(self):\n        return "Silent whoosh!"\n\nfor car in [Sedan(), Coupe(), EV()]:\n    print(car.drive())`,
      note: 'Real life: Every car has ONE gas pedal (.drive()), yet each subclass returns its own unique behavior!',
      trace: 'Click Call .drive() — same method name, 3 distinct vehicle behaviors!',
    },
  };

  let curMode = 'objects', evExtras = true;

  function renderActions() {
    if (!actEl) return;
    if (curMode === 'blueprint') {
      actEl.innerHTML = `<button type="button" class="ui-btn is-active" data-oop-act="stamp">🏭 Stamp Real Cars →</button>`;
    } else if (curMode === 'objects') {
      actEl.innerHTML = `<button type="button" class="ui-btn" data-oop-act="p1">🎨 Paint v1</button><button type="button" class="ui-btn" data-oop-act="p2">🎨 Paint v2</button>`;
    } else if (curMode === 'inherit') {
      actEl.innerHTML = `<button type="button" class="ui-btn is-active" data-oop-act="evx">⚡ EV Extras: ${evExtras ? 'ON' : 'OFF'}</button>`;
    } else if (curMode === 'encap') {
      actEl.innerHTML = `<button type="button" class="ui-btn is-active" data-oop-act="chg">🔌 .charge(+20%)</button><button type="button" class="ui-btn" data-oop-act="hack">✕ .__battery=999</button>`;
    } else {
      actEl.innerHTML = `<button type="button" class="ui-btn is-active" data-oop-act="drv">▶ Call .drive()</button>`;
    }
  }

  // Event delegation guarantees buttons always respond cleanly!
  actEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-oop-act]');
    if (!btn) return;
    const act = btn.dataset.oopAct;
    if (act === 'stamp') {
      const target = btns.find((b) => b.dataset.oop === 'objects');
      if (target) setActive(btns, target);
      switchMode('objects');
    } else if (act === 'p1') {
      c1Idx = (c1Idx + 1) % PAINTS.length;
      room?.repaint(0, PAINTS[c1Idx].hex);
      renderText();
    } else if (act === 'p2') {
      c2Idx = (c2Idx + 1) % PAINTS.length;
      room?.repaint(1, PAINTS[c2Idx].hex);
      renderText();
    } else if (act === 'evx') {
      evExtras = !evExtras;
      room?.toggleExtras(evExtras);
      btn.textContent = `⚡ EV Extras: ${evExtras ? 'ON' : 'OFF'}`;
      setText(traceEl, evExtras ? 'super() chassis + ElectricCar battery pack & carbon spoiler ON!' : 'Showing inherited Vehicle chassis only (extras hidden).');
    } else if (act === 'chg') {
      battery = Math.min(100, battery + 20);
      room?.flashShield(true);
      setText(traceEl, `✅ ev.charge(20) approved! ev.get_battery() -> ${battery}%.`);
      traceEl.style.color = '#86efac';
      renderText(true);
    } else if (act === 'hack') {
      room?.flashShield(false);
      setText(traceEl, `🛡️ Name-mangled! Setting ev.__battery=999 creates a decoy; ev.get_battery() stays ${battery}%.`);
      traceEl.style.color = '#fb7185';
    } else if (act === 'drv') {
      room?.triggerDrive();
      setText(traceEl, 'Sedan: "Smooth cruise!" · Coupe: "Turbo roar!" · EV: "Silent whoosh!"');
      traceEl.style.color = '#fde047';
    }
  });

  function renderText(keepTrace = false) {
    const s = STORIES[curMode];
    setText(lblEl, s.lbl);
    setText(chipEl, typeof s.chip === 'function' ? s.chip() : s.chip);
    setText(hudPill, s.hud);
    setText(codeEl, typeof s.code === 'function' ? s.code() : s.code);
    setText(noteEl, s.note);
    if (!keepTrace) {
      setText(traceEl, typeof s.trace === 'function' ? s.trace() : s.trace);
      traceEl.style.color = '#86efac';
    }
  }

  function switchMode(m) {
    curMode = m;
    room?.setMode(m, [PAINTS[c1Idx].hex, PAINTS[c2Idx].hex, 0x22c55e]);
    renderActions();
    renderText();
  }

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); switchMode(b.dataset.oop); }));
  doorsBtn?.addEventListener('click', () => { doorsOpen = !doorsOpen; room?.toggleDoors(doorsOpen); syncDoorsBtn(); setText(traceEl, doorsOpen ? 'car.open_doors() → Doors swung open revealing chairs & steering!' : 'car.close_doors() → Doors latched shut.'); });
  hoodBtn?.addEventListener('click', () => { hoodOpen = !hoodOpen; room?.toggleHood(hoodOpen); syncHoodBtn(); setText(traceEl, hoodOpen ? 'car.open_hood() → Hood lifted revealing engine block & radiator!' : 'car.close_hood() → Hood closed.'); });
  camBtn?.addEventListener('click', () => room?.resetCam());
  switchMode('objects');
}

/* ==================== EP 12: 3D WORD SCANNER CITY ==================== */
function initTextAnalyzer(el) {
  const host = el.querySelector('#ta-3d-stage');
  const input = el.querySelector('#ta-input');
  const query = el.querySelector('#ta-query');
  const qOut = el.querySelector('#ta-q-out');
  const codeEl = el.querySelector('#ta-code');
  const caseLbl = el.querySelector('#ta-case-lbl');
  const topChip = el.querySelector('#ta-top-chip');
  const hudPill = el.querySelector('#ta-hud-pill');
  const statsEl = el.querySelector('#ta-stats');
  const stopBtn = el.querySelector('#ta-stop-btn');
  const scanBtn = el.querySelector('#ta-scan-btn');
  const camBtn = el.querySelector('#ta-cam-btn');
  const caseBtns = [...el.querySelectorAll('[data-ta-case]')];
  const viewBtns = [...el.querySelectorAll('[data-ta-view]')];
  if (!host || !input || !query) return;

  const CASES = {
    reviews: {
      lbl: 'APP REVIEWS', hud: '3D WORD CLOUD · STORE ANALYTICS', q: 'fast',
      text: 'Fast app! Love fast UI, smooth design, great camera! Battery drain? Fast sync, love smooth speed, clean dark mode!',
    },
    spam: {
      lbl: 'SPAM FILTER', hud: '3D WORD CLOUD · SMS SPAM RADAR', q: 'free',
      text: 'FREE prize! Claim FREE cash now! Urgent bonus offer, win prize! Reply FREE gift link today, click instant cash!',
    },
    crash: {
      lbl: 'CRASH LOG', hud: '3D WORD CLOUD · SERVER MONITOR', q: 'error',
      text: 'ERROR: timeout! WARN: cpu spike, memory leak. ERROR: db socket reset! Retry failed; ERROR: auth crash, high latency!',
    },
  };
  const PUNCT_RE = /[.,!?;:()"'\/\-—]/g;
  const STOPWORDS = new Set(['the', 'is', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'and', 'or', 'for']);
  let curCase = 'reviews', stripStops = false;

  let scanner = null;
  try {
    scanner = mountTextScanner3D(host, {
      onSelectWord(w) { query.value = w; render(); },
    });
    addCleanup(() => scanner?.dispose());
  } catch (err) {
    console.error('[Ep12 3D scanner failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function render() {
    const raw = input.value;
    const punct = (raw.match(PUNCT_RE) || []).length;
    const tokens = raw.toLowerCase().replace(PUNCT_RE, ' ').split(/\s+/).filter(Boolean);
    const active = stripStops ? tokens.filter((w) => !STOPWORDS.has(w)) : tokens;
    const freq = {};
    active.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });
    const entries = Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

    const q = query.value.trim().toLowerCase();
    const hits = freq[q] || 0;
    const topWord = entries[0]?.[0] || '—';

    setText(qOut, `${hits}×`);
    setText(caseLbl, CASES[curCase].lbl);
    setText(hudPill, CASES[curCase].hud);
    setText(topChip, `TOP: ${topWord}`);
    setText(statsEl, `${active.length} words · ${entries.length} unique · ${punct} punct stripped`);
    setText(codeEl,
`class TextAnalyzer:
    def __init__(self, text):
        self.fmt = text.lower()  # -${punct} punct
    def freqAll(self):
        d = {}
        for w in self.fmt.split():
            d[w] = d.get(w, 0) + 1
        return d
    def freqOf(self, w):
        return self.freqAll().get(w, 0)
# -> t.freqOf("${q || 'word'}") == ${hits}`);

    scanner?.update({ entries, tokens: active, query: q });
  }

  caseBtns.forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.taCase;
    const preset = CASES[k];
    if (!preset) return;
    curCase = k; setActive(caseBtns, b);
    input.value = preset.text; query.value = preset.q;
    render(); scanner?.replayScan();
  }));
  stopBtn?.addEventListener('click', () => {
    stripStops = !stripStops;
    stopBtn.classList.toggle('is-active', stripStops);
    stopBtn.setAttribute('aria-pressed', String(stripStops));
    render();
  });
  viewBtns.forEach((b) => b.addEventListener('click', () => {
    setActive(viewBtns, b);
    scanner?.setView(b.dataset.taView);
  }));
  scanBtn?.addEventListener('click', () => scanner?.replayScan());
  camBtn?.addEventListener('click', () => scanner?.resetCam());
  input.addEventListener('input', render);
  query.addEventListener('input', render);
  render();
}

/* ==================== EP 13: EASY 3D diary.txt FILE HANDLING ==================== */
function initCleanFiles(el) {
  const host = el.querySelector('#fh-3d-stage');
  const btns = [...el.querySelectorAll('[data-fh]')];
  const lblEl = el.querySelector('#fh-lbl');
  const chipEl = el.querySelector('#fh-chip');
  const codeEl = el.querySelector('#fh-code');
  const actEl = el.querySelector('#fh-actions');
  const noteEl = el.querySelector('#fh-note');
  const outEl = el.querySelector('#fh-out');
  const hudPill = el.querySelector('#fh-hud-pill');
  const camBtn = el.querySelector('#fh-cam-btn');
  const flipBtn = el.querySelector('#fh-flip-btn');
  if (!host || !codeEl) return;

  let lines = ['Day 1: Hi Python!', 'Day 2: Made a file'];
  let curTab = 'w', cursorPos = 0, readIdx = 0, dayNum = 3, isOpen = true;

  let desk = null;
  try {
    desk = mountDiaryDesk3D(host);
    addCleanup(() => desk?.dispose());
  } catch (err) {
    console.error('[Ep13 3D diary desk failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  const fullText = () => (lines.length ? lines.join('\n') + '\n' : '');
  const modeOf = () => (curTab === 'rp' ? 'r+' : (curTab === 'seek' || curTab === 'with' ? 'r' : curTab));

  function sync3D(extra = {}) {
    desk?.setState({ lines, mode: modeOf(), cursorPos, open: isOpen, readHighlight: -1, ...extra });
    setText(chipEl, isOpen ? 'OPEN' : 'CLOSED');
    if (chipEl) chipEl.className = `tr-out-chip ${isOpen ? 'is-ok' : 'is-warn'}`;
    setText(hudPill, isOpen ? `MODE: "${modeOf()}"` : 'CLOSED & SAVED');
  }

  const TABS = {
    w: {
      lbl: '1. WRITE ("w")',
      code: 'with open("diary.txt", "w") as f:\n    f.write("Day 1: Hi Python!\\n")\n# Wipes old content first!',
      note: 'Real life: Rip out old pages and write a brand-new note from Line 1.',
      acts: `<button type="button" class="ui-btn is-active" data-fh-act="writeFresh">✍ Write Fresh</button>`,
    },
    a: {
      lbl: '2. APPEND ("a")',
      code: 'with open("diary.txt", "a") as f:\n    f.write("Day 3: Learned files!\\n")\n# Keeps old lines, adds at end!',
      note: 'Real life: Flip to the bottom line and add today’s entry without erasing.',
      acts: `<button type="button" class="ui-btn is-active" data-fh-act="append">➕ Add New Line</button>`,
    },
    r: {
      lbl: '3. READ ("r")',
      code: 'with open("diary.txt", "r") as f:\n    print(f.read())       # all text\n    # f.readline()      # 1 line\n    # f.readlines()     # list!',
      note: 'Real life: Read-only! You can read everything, one line, or get a Python list.',
      acts: `<button type="button" class="ui-btn is-active" data-fh-act="readAll">read()</button><button type="button" class="ui-btn" data-fh-act="readLine">readline()</button><button type="button" class="ui-btn" data-fh-act="readList">readlines()</button>`,
    },
    seek: {
      lbl: '4. seek() & tell()',
      code: 'with open("diary.txt", "r") as f:\n    f.seek(0)      # jump to start\n    f.read(5)      # read 5 chars\n    print(f.tell())  # byte cursor!',
      note: 'Real life: A bookmark ribbon! seek() moves it; tell() reports where it sits.',
      acts: `<button type="button" class="ui-btn" data-fh-act="seek0">seek(0)</button><button type="button" class="ui-btn is-active" data-fh-act="read5">read(5)</button><button type="button" class="ui-btn" data-fh-act="tell">tell()</button>`,
    },
    rp: {
      lbl: '5. READ + EDIT ("r+")',
      code: 'with open("diary.txt", "r+") as f:\n    f.seek(0)\n    f.write("Day 9")\n# Edits in place — no wipe!',
      note: 'Real life: Eyes AND pen! Updates characters right where the bookmark sits.',
      acts: `<button type="button" class="ui-btn is-active" data-fh-act="editInPlace">✏ Overwrite "Day 9"</button>`,
    },
    with: {
      lbl: '6. with & ERRORS',
      code: 'with open("diary.txt", "r") as f:\n    f.write("oops!")  # raises Error!\n# File STILL auto-closes safely!',
      note: 'Real life: with always snaps the cover shut & saves — even after an error!',
      acts: `<button type="button" class="ui-btn" data-fh-act="toggleClose">📕 Close / Open</button><button type="button" class="ui-btn is-active" data-fh-act="badWrite">⚠ Write in "r"</button><button type="button" class="ui-btn" data-fh-act="missing">⚠ Missing File</button>`,
    },
  };

  function showTab(key) {
    curTab = key; isOpen = true;
    const t = TABS[key];
    setText(lblEl, t.lbl);
    setText(codeEl, t.code);
    setText(noteEl, t.note);
    if (actEl) actEl.innerHTML = t.acts;
    if (key === 'r') readIdx = 0;
    if (key === 'seek') cursorPos = 0;
    if (key === 'a') cursorPos = fullText().length;
    setText(outEl, `Ready — diary.txt has ${lines.length} line(s).`);
    if (outEl) outEl.style.color = '#86efac';
    sync3D();
  }

  actEl?.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-fh-act]');
    if (!btn) return;
    const act = btn.dataset.fhAct;
    const txt = fullText();
    if (act === 'writeFresh') {
      isOpen = true; lines = ['Day 1: Fresh start!']; dayNum = 2; cursorPos = fullText().length;
      desk?.turnPage(true); desk?.pulsePen(); sync3D();
      setText(outEl, 'Old pages wiped → wrote "Day 1: Fresh start!"');
      outEl.style.color = '#fde047';
    } else if (act === 'append') {
      isOpen = true;
      const entry = `Day ${dayNum++}: Saved line!`;
      lines.push(entry); cursorPos = fullText().length;
      desk?.pulsePen(); sync3D();
      setText(outEl, `Kept old lines → appended "${entry}"`);
      outEl.style.color = '#4ade80';
    } else if (act === 'readAll') {
      isOpen = true; cursorPos = txt.length;
      desk?.pulseRead(); sync3D();
      setText(outEl, `read() → "${lines.join(' \\n ')}"`);
      outEl.style.color = '#7dd3fc';
    } else if (act === 'readLine') {
      isOpen = true;
      const idx = lines.length ? (readIdx % lines.length) : 0;
      const lineStr = lines[idx] || '';
      readIdx = idx + 1;
      cursorPos = lines.slice(0, idx + 1).join('\n').length + 1;
      desk?.pulseRead(); sync3D({ readHighlight: idx });
      setText(outEl, `readline() [line ${idx + 1}] → "${lineStr}\\n"`);
      outEl.style.color = '#7dd3fc';
    } else if (act === 'readList') {
      isOpen = true; cursorPos = txt.length;
      desk?.pulseRead(); sync3D();
      setText(outEl, `readlines() → ${JSON.stringify(lines.map((l) => l + '\\n'))}`);
      outEl.style.color = '#c4b5fd';
    } else if (act === 'seek0') {
      isOpen = true; cursorPos = 0; sync3D();
      setText(outEl, 'seek(0) → Bookmark jumped back to byte 0!');
      outEl.style.color = '#fde047';
    } else if (act === 'read5') {
      isOpen = true;
      const chunk = txt.slice(cursorPos, cursorPos + 5);
      cursorPos = Math.min(txt.length, cursorPos + 5);
      desk?.pulseRead(); sync3D();
      setText(outEl, `read(5) → "${chunk.replace(/\n/g, '\\n')}" (cursor now at byte ${cursorPos})`);
      outEl.style.color = '#7dd3fc';
    } else if (act === 'tell') {
      setText(outEl, `tell() → Bookmark is at byte ${cursorPos} of ${txt.length}.`);
      outEl.style.color = '#fde047';
    } else if (act === 'editInPlace') {
      isOpen = true;
      if (!lines.length) lines = ['Day 1: Hi Python!'];
      lines[0] = 'Day 9' + lines[0].slice(5);
      cursorPos = 5;
      desk?.pulsePen(); sync3D();
      setText(outEl, `f.seek(0); f.write("Day 9") → Line 1 is now "${lines[0]}"`);
      outEl.style.color = '#c4b5fd';
    } else if (act === 'toggleClose') {
      isOpen = !isOpen; sync3D();
      setText(outEl, isOpen ? 'Notebook opened!' : 'f.closed == True → Cover snapped shut & saved!');
      outEl.style.color = isOpen ? '#4ade80' : '#fde047';
    } else if (act === 'badWrite') {
      isOpen = false; desk?.flashError(); sync3D();
      setText(outEl, 'UnsupportedOperation: not writable in "r" mode! (with STILL closed the file safely!)');
      outEl.style.color = '#fb7185';
    } else if (act === 'missing') {
      isOpen = false; desk?.flashError(); sync3D();
      setText(outEl, 'FileNotFoundError: "ghost.txt" does not exist! (Check path or use "w"/"a".)');
      outEl.style.color = '#fb7185';
    }
  });

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); showTab(b.dataset.fh); desk?.turnPage(true); }));
  flipBtn?.addEventListener('click', () => desk?.turnPage(true));
  camBtn?.addEventListener('click', () => desk?.resetCam());
  showTab('w');
}

/* ==================== EP 14: 3D PANDAS CAFE SALES CRANE ==================== */
function initPandas(el) {
  const host = el.querySelector('#pd-3d-stage');
  const btns = [...el.querySelectorAll('[data-pd-op]')];
  const lblEl = el.querySelector('#pd-lbl');
  const shapeEl = el.querySelector('#pd-shape');
  const codeEl = el.querySelector('#pd-code');
  const noteEl = el.querySelector('#pd-note');
  const outEl = el.querySelector('#pd-out');
  const hudPill = el.querySelector('#pd-hud-pill');
  const resetBtn = el.querySelector('#pd-reset-btn');
  const camBtn = el.querySelector('#pd-cam-btn');
  if (!host || !codeEl) return;

  const OPS = {
    all: {
      lbl: 'FULL DATAFRAME', hud: 'CAFE ORDERS · SHAPE (6, 5)',
      code: 'import pandas as pd\ndf = pd.read_csv("orders.csv")\nprint(df.shape)  # (6, 5)\n# Red crate = missing NaN!',
      note: 'A DataFrame is a labeled 2D table of rows & columns. Notice the blinking red NaN crate in Rating!',
      out: 'Real cafe sales table ready — click any button above or any 3D crate to aim the crane!',
    },
    col: {
      lbl: '1D SERIES SELECT', hud: 'df["Price"] → 1D SERIES',
      code: 'prices = df["Price"]\nprint(type(prices))\n# <class pandas.Series>\nprint(prices.mean())  # 4.17',
      note: 'Grabbing ONE column gives a 1D Series (single vertical stack of values sharing the same index).',
      out: 'Series df["Price"] = [4, 5, 3, 5, 4, 4] · mean = $4.17',
    },
    loc: {
      lbl: '.loc (INCLUSIVE)', hud: 'df.loc[1:3, "Item":"Price"]',
      code: 'sub = df.loc[1:3, "Item":"Price"]\n# Labels 1, 2, AND 3!\n# Matcha, Croissant, Latte',
      note: '.loc selects by LABEL and INCLUDES the stop label (3 rows selected: r1, r2, r3!).',
      out: '.loc[1:3, "Item":"Price"] → 3 rows × 3 cols (stop label INCLUDED!)',
    },
    iloc: {
      lbl: '.iloc (EXCLUSIVE)', hud: 'df.iloc[0:2, 0:3]',
      code: 'sub = df.iloc[0:2, 0:3]\n# Positions 0 and 1 ONLY!\n# Stop index 2 excluded!',
      note: '.iloc selects by integer POSITION like Python slicing — stops BEFORE index 2 (only r0, r1!).',
      out: '.iloc[0:2, 0:3] → 2 rows × 3 cols (stop index EXCLUDED!)',
    },
    filter: {
      lbl: 'BOOLEAN FILTER', hud: 'df[df["Qty"] >= 10]',
      code: 'top = df[df["Qty"] >= 10]\n# Espresso (12), Croissant (15),\n# Latte (10) elevated!',
      note: 'Pass a True/False condition to lift only the best-selling items (Qty >= 10).',
      out: 'Matched 3 best-sellers: Espresso (12), Croissant (15), Latte (10)!',
    },
    sort: {
      lbl: 'SORT ROWS LIVE', hud: 'sort_values("Qty", asc=False)',
      code: 'df.sort_values(\n    "Qty", ascending=False\n)\n# Moves entire rows together!',
      note: 'Watch all 6 entire rows glide across the warehouse floor into top-selling order!',
      out: 'Sorted by Qty desc → Croissant (15) #1, Espresso (12) #2, Latte (10) #3!',
    },
    fillna: {
      lbl: 'CLEAN MISSING NaN', hud: 'fillna(df["Rating"].mean())',
      code: 'avg = df["Rating"].mean() # 4.64\ndf["Rating"] = (\n    df["Rating"].fillna(4.6)\n)',
      note: 'Replaces the broken red NaN rating on Croissant with a clean emerald average (4.6)!',
      out: 'Fixed Croissant Rating: NaN → 4.6 (0 missing values remaining!).',
    },
    addcol: {
      lbl: 'COMPUTED COLUMN', hud: 'df["Total"] = Price * Qty',
      code: 'df["Total"] = (\n    df["Price"] * df["Qty"]\n)\n# Vectorized across ALL rows!',
      note: 'Creates a brand-new gold 6th column multiplying Price × Qty without any for-loop!',
      out: 'Added column "Total" → [$48, $40, $45, $50, $24, $36]!',
    },
    groupby: {
      lbl: 'GROUPBY AGGREGATE', hud: 'groupby("Category")["Total"].sum()',
      code: 'df.groupby("Category")["Total"]\n  .sum()\n# Coffee: 98 | Tea: 76 | Pastry: 69',
      note: 'Splits rows into Coffee, Tea & Pastry islands and stacks their total revenue!',
      out: 'Grouped revenue → Coffee: $98 · Tea: $76 · Pastry: $69 (Total $243)!',
    },
  };

  let room = null;
  try {
    room = mountPandasWarehouse3D(host, {
      onCellClick(ud) {
        setText(outEl, `Clicked ${ud.item} → df.loc[${ud.r}, "${ud.col}"] == df.iloc[${ud.r}, ${ud.c}] == ${ud.val}`);
        if (outEl) outEl.style.color = '#38bdf8';
      },
      onState({ hasTotalCol }) {
        setText(shapeEl, `(6, ${hasTotalCol ? 6 : 5})`);
      },
    });
    addCleanup(() => room?.dispose());
  } catch (err) {
    console.error('[Ep14 3D pandas crane failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function applyOp(key) {
    const info = OPS[key] || OPS.all;
    setText(lblEl, info.lbl);
    setText(hudPill, info.hud);
    setText(codeEl, info.code);
    setText(noteEl, info.note);
    setText(outEl, info.out);
    if (outEl) outEl.style.color = '#86efac';
    room?.setOp(key);
  }

  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); applyOp(b.dataset.pdOp); }));
  resetBtn?.addEventListener('click', () => {
    const first = btns.find((b) => b.dataset.pdOp === 'all');
    if (first) setActive(btns, first);
    applyOp('all');
    room?.setOp('reset');
  });
  camBtn?.addEventListener('click', () => room?.resetCam());
  applyOp('all');
}

/* ==================== EP 15: 3D NUMPY MATRIX POWER LAB ==================== */
function initNumpy(el) {
  const host = el.querySelector('#np-3d-stage');
  const tabBtns = [...el.querySelectorAll('[data-np-tab]')];
  const row1d = el.querySelector('#np-1d-row');
  const rowNd = el.querySelector('#np-nd-row');
  const btns = [...el.querySelectorAll('[data-np-op]')];
  const lblEl = el.querySelector('#np-lbl');
  const shapeEl = el.querySelector('#np-shape');
  const codeEl = el.querySelector('#np-code');
  const noteEl = el.querySelector('#np-note');
  const outEl = el.querySelector('#np-out');
  const hudPill = el.querySelector('#np-hud-pill');
  const hintEl = el.querySelector('#np-hint');
  const camBtn = el.querySelector('#np-cam-btn');
  if (!host || !codeEl) return;

  const MODES = {
    /* ---------- SUB-SECTION 1: 1D ARRAY (Lab 19) ---------- */
    arr1d: {
      lbl: '1D · 1. CREATE & TYPE', shape: '(4,) · 1D', hud: '1D CONTIGUOUS VECTOR',
      code: 'import numpy as np\na = np.array([10, 20, 30, 40])\nprint(a.shape, a.ndim)\n# (4,) 1   dtype: int64',
      note: 'Real life: A row of 4 sensor readings or LED pixels stored side-by-side in C memory!',
      out: 'Created 1D NumPy array [10, 20, 30, 40] — shape (4,), ndim = 1.',
    },
    slice1d: {
      lbl: '1D · 2. SLICE a[1:3]', shape: '(2,) · 1D', hud: 'START INCLUSIVE · STOP EXCL',
      code: 'a = np.array([10, 20, 30, 40])\nmid = a[1:3]\n# -> [20, 30]  (stops before 3!)',
      note: 'Grab a slice of a 1D vector in O(1) time without copying data (like trimming audio clips!).',
      out: 'a[1:3] lit up indices 1 & 2 → [20, 30] (index 3 excluded!).',
    },
    add1d: {
      lbl: '1D · 3. u + v (ELEM)', shape: '(3,) · 1D', hud: 'SLOT + SLOT',
      code: 'u = np.array([1, 2, 3])\nv = np.array([4, 5, 6])\nu + v\n# -> [5, 7, 9]',
      note: 'Adds matching slots of two 1D vectors directly: [1+4, 2+5, 3+6]!',
      out: 'u + v (Element-wise): [1+4, 2+5, 3+6] = [5, 7, 9].',
    },
    mul1d: {
      lbl: '1D · 4. u * v (ELEM)', shape: '(3,) · 1D', hud: 'u * v  ≠  u · v',
      code: 'u = np.array([1, 2, 3])\nv = np.array([4, 5, 6])\nu * v   # np.multiply(u, v)\n# -> [4, 10, 18]  (3 values!)',
      note: 'Multiplies slot-by-slot and RETURNS A 1D ARRAY [4, 10, 18] — NOT a single number like np.dot!',
      out: 'u * v (Element-wise): [1×4, 2×5, 3×6] = [4, 10, 18]  (NOT 32!)',
    },
    dot1d: {
      lbl: '1D · 5. u · v (DOT)', shape: 'scalar · 1 NUM', hud: 'np.dot(u, v) = SUM(u*v)',
      code: 'u = np.array([1, 2, 3])\nv = np.array([4, 5, 6])\nnp.dot(u, v)  # or u @ v\n# 1*4 + 2*5 + 3*6 = 32',
      note: 'Multiplies matching slots AND ADDS them into ONE scalar number (32)! Compare with 4. u * v!',
      out: 'np.dot(u, v) = (1×4) + (2×5) + (3×6) = 32  (1 single scalar, NOT [4, 10, 18]!)',
    },
    stats1d: {
      lbl: '1D · 6. +10 & STATS', shape: '(4,) · 1D', hud: 'SCALAR BROADCAST & STATS',
      code: 'a = np.array([10, 20, 30, 40])\na + 10     # [20, 30, 40, 50]\na.mean()   # 25.0\na.std()    # 11.18  (max: 40)',
      note: 'Add a constant (+10) to every element at once, or summarize with sum(), mean(), max(), std()!',
      out: 'a + 10 = [20, 30, 40, 50] · sum=100 · mean=25.0 · max=40 · std=11.18',
    },
    linspace: {
      lbl: '1D · 7. np.linspace', shape: '(5,) · 1D', hud: 'EVENLY SPACED POINTS',
      code: 'x = np.linspace(0, 10, 5)\n# -> [0., 2.5, 5., 7.5, 10.]\n# Great for plotting sine waves!',
      note: 'Real life: Generates smooth time steps or x-axis points for Matplotlib charts!',
      out: 'np.linspace(0, 10, 5) → [0, 2.5, 5, 7.5, 10] (5 evenly spaced stops!).',
    },
    cross: {
      lbl: '1D · 8. CROSS PRODUCT', shape: '(3,) · ⊥ 90°', hud: 'RIGHT-HAND RULE (u × v)',
      code: 'u = np.array([1, 0, 0])\nv = np.array([0, 1, 0])\nnp.cross(u, v)\n# -> [0, 0, 1]  (area = 1)',
      note: 'Real life: 3D game surface normals (lighting) & physics torque (r × F)! Length = parallelogram area.',
      out: 'u × v = [0, 0, 1] — perpendicular (+Z) to both u and v! Click "v × u Flip"!',
    },
    cross_rev: {
      lbl: '1D · ANTI-COMMUTATIVE!', shape: '(3,) · REVERSED', hud: 'v × u = -(u × v)',
      code: 'u = np.array([1, 0, 0])\nv = np.array([0, 1, 0])\nnp.cross(v, u)\n# -> [0, 0, -1]  (flipped!)',
      note: 'Swapping order flips the result 180° opposite (right-hand rule): v × u = -(u × v)!',
      out: 'v × u = [0, 0, -1] — arrow flipped straight backward (-Z)!',
    },

    /* ---------- SUB-SECTION 2: 2D / ND ARRAY (Lab 20) ---------- */
    reshape: {
      lbl: 'ND · 1. reshape(2, 2)', shape: '(2, 2) · 2D', hud: 'ZERO-COPY MORPH',
      code: 'grid = a.reshape(2, 2)\n# [[10, 20],\n#  [30, 40]]\nprint(grid.ndim)  # 2',
      note: 'Watch the 4 cubes snap into a 2×2 grid! Same memory, just a brand-new 2D shape view.',
      out: 'Reshaped (4,) → (2, 2) without copying data!',
    },
    slice: {
      lbl: 'ND · 2. SLICE A[0, :]', shape: '(2,) · ROW 0', hud: 'FAST ROW/COL GRAB',
      code: 'A = np.array([[1, 2], [3, 4]])\nrow0 = A[0, :]  # [1, 2]\ncol1 = A[:, 1]  # [2, 4]',
      note: 'Use [row, col] with : to grab an entire row or column instantly (like cropping a photo!).',
      out: 'A[0, :] lit up Row 0 → [1, 2] (yellow)!',
    },
    broadcast: {
      lbl: 'ND · 3. BROADCAST +10', shape: '(2, 2) · SCALAR', hud: 'PHOTO BRIGHTNESS FILTER',
      code: 'bright = A + 10\n# [[11, 12],\n#  [13, 14]]\n# No for-loop needed!',
      note: 'Real life: Turning up photo brightness adds +10 to millions of pixels simultaneously!',
      out: 'Broadcasting fired +10 into all 4 cells → [[11, 12], [13, 14]]!',
    },
    add: {
      lbl: 'ND · 4. A + B (ELEM)', shape: 'Slot + Slot', hud: 'ELEMENT-WISE ADD',
      code: 'C = A + B\n# [[1+5, 2+6],\n#  [3+7, 4+8]]\n# -> [[6, 8], [10, 12]]',
      note: 'Pairs 1 matching slot from A with 1 matching slot from B at C speed! Click any yellow C cell.',
      out: 'A + B (Element-wise): C[0,0] = 1 + 5 = 6  (1 slot from A + 1 slot from B)',
    },
    mul: {
      lbl: 'ND · 5. A * B (ELEM)', shape: 'Slot × Slot', hud: 'A * B  ≠  A @ B',
      code: 'C = A * B   # np.multiply(A, B)\n# [[1*5, 2*6],\n#  [3*7, 4*8]]\n# -> [[5, 12], [21, 32]]',
      note: 'Multiplies MATCHING slots only (1×5=5)! NOT matrix/dot product! Click any yellow C cell & compare with 6. A @ B.',
      out: 'A * B (Element-wise): C[0,0] = 1 × 5 = 5  (NOT 19! Only matching slot!)',
    },
    dot: {
      lbl: 'ND · 6. A @ B (DOT)', shape: 'Row · Col', hud: 'A @ B  =  np.dot(A, B)',
      code: 'C = A @ B   # or np.dot(A, B)\n# C[r,c] = sum(A[r,:] * B[:,c])\n# C[0,0] = (1*5)+(2*7) = 19\n# -> [[19, 22], [43, 50]]',
      note: 'Multiplies ROW of A by COL of B and ADDS them! NOT A * B! (Try clicking any yellow C cell!)',
      out: 'A @ B (Dot / Matrix Mul): C[0,0] = (1×5) + (2×7) = 19  (NOT 5!)',
    },
    T: {
      lbl: 'ND · 7. A.T (TRANSPOSE)', shape: '(2, 2)', hud: 'DIAGONAL MIRROR FLIP',
      code: 'AT = A.T\n# [[1, 3],\n#  [2, 4]]\n# Rows become columns!',
      note: 'Watch [0,1] (2) and [1,0] (3) physically arc across the red diagonal mirror line!',
      out: 'Transposed A.T → [[1, 3], [2, 4]] (rows ↔ columns!).',
    },
    stats: {
      lbl: 'ND · 8. STATS & AXIS', shape: 'axis=0 / axis=1', hud: 'AGGREGATION LAB',
      code: 'A.sum(axis=0)  # [4, 6] cols\nA.sum(axis=1)  # [3, 7] rows\nA.mean()       # 2.5\nA.std()        # 1.12',
      note: 'axis=0 collapses DOWN columns; axis=1 collapses ACROSS rows!',
      out: 'col sum=[4, 6] · row sum=[3, 7] · mean=2.5 · max=4 · std=1.12',
    },
  };

  let lab = null;
  try {
    lab = mountNumpyLab3D(host, {
      onDotCell({ mode, formula }) {
        setText(outEl, formula);
        if (outEl) outEl.style.color = mode === 'add' ? '#86efac' : (mode === 'mul' ? '#fdba74' : '#fde047');
      },
    });
    addCleanup(() => lab?.dispose());
  } catch (err) {
    console.error('[Ep15 3D numpy lab failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function applyMode(key) {
    const m = MODES[key] || MODES.arr1d;
    setText(lblEl, m.lbl);
    setText(shapeEl, m.shape);
    setText(hudPill, m.hud);
    setText(codeEl, m.code);
    setText(noteEl, m.note);
    setText(outEl, m.out);
    const col = (key === 'add' || key === 'add1d' || key === 'linspace') ? '#86efac' : ((key === 'mul' || key === 'mul1d' || key === 'stats1d') ? '#fdba74' : '#fde047');
    if (outEl) outEl.style.color = col;
    lab?.setMode(key);
  }

  function switchTab(tab) {
    const is1d = tab === '1d';
    tabBtns.forEach((t) => t.classList.toggle('is-active', t.dataset.npTab === tab));
    if (row1d) row1d.style.display = is1d ? 'flex' : 'none';
    if (rowNd) rowNd.style.display = is1d ? 'none' : 'flex';
    setText(hintEl, is1d
      ? 'Drag to orbit · Compare 4. u * v (3 values) vs 5. u · v (1 scalar)!'
      : 'Drag to orbit · In A+B, A*B & A@B click any yellow C cell to compare beams!');
    const defaultKey = is1d ? 'arr1d' : 'reshape';
    const defBtn = btns.find((b) => b.dataset.npOp === defaultKey);
    if (defBtn) setActive(btns, defBtn);
    applyMode(defaultKey);
  }

  tabBtns.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.npTab)));
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); applyMode(b.dataset.npOp); }));
  camBtn?.addEventListener('click', () => lab?.resetCam());
  switchTab('1d');
}

/* ==================== EP 16: 3D CLOUD BISTRO API & REST ==================== */
function initApis(el) {
  const host = el.querySelector('#api-3d-stage');
  const tabBtns = [...el.querySelectorAll('[data-api-tab]')];
  const rowStory = el.querySelector('#api-story-row');
  const rowCrud = el.querySelector('#api-crud-row');
  const rowStatus = el.querySelector('#api-status-row');
  const btns = [...el.querySelectorAll('[data-api]')];
  const lblEl = el.querySelector('#api-lbl');
  const statusEl = el.querySelector('#api-status');
  const urlEl = el.querySelector('#api-url');
  const jsonEl = el.querySelector('#api-json');
  const noteEl = el.querySelector('#api-note');
  const outEl = el.querySelector('#api-out');
  const hudPill = el.querySelector('#api-hud-pill');
  const hintEl = el.querySelector('#api-hint');
  const camBtn = el.querySelector('#api-cam-btn');
  if (!host || !urlEl || !jsonEl) return;

  // Stateful miniature cafe database sitting on the 3D Server Shelf!
  const orders = [
    { id: 101, item: 'Espresso', qty: 1, status: 'done' },
    { id: 102, item: 'Latte', qty: 2, status: 'done' },
  ];
  const MENU_ADD = ['Matcha', 'Croissant', 'Mocha', 'Chai'];
  let nextId = 103;
  let addIdx = 0;

  let bistro = null;
  try {
    bistro = mountApiBistro3D(host, {
      onPhase({ phase, status }) {
        if (phase === 'sending') setText(statusEl, 'Sending…');
        else if (phase === 'returning') {
          const ok = status < 400;
          setText(statusEl, statusLabel(status));
          if (statusEl) statusEl.className = `tr-out-chip ${ok ? 'is-ok' : 'is-err'}`;
        }
      },
    });
    bistro.setOrders(orders);
    addCleanup(() => bistro?.dispose());
  } catch (err) {
    console.error('[Ep16 3D api bistro failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function statusLabel(code) {
    const map = { 200: '200 OK', 201: '201 CREATED', 204: '204 DELETED', 301: '301 MOVED', 401: '401 NO KEY', 404: '404 MISSING', 500: '500 CRASH' };
    return map[code] || String(code);
  }

  function buildScenario(key) {
    if (key === 'overview') {
      return {
        kind: 'overview', verb: 'GET', status: 200,
        lbl: '1. API = WAITER', hud: 'CLIENT ↔ API ↔ DB',
        code: '# Pandas is a local API too!\n# Web APIs talk over HTTP:\nr = requests.get("https://api.cafe.io/v1/menu")\nprint(r.status_code)  # 200',
        json: JSON.stringify({ menu: ['Espresso', 'Latte', 'Matcha'], tip: 'App never touches DB!' }, null, 2),
        note: 'Real life: You (Client) ask the Waiter (API) — you never walk into the Kitchen (Database)!',
        out: 'Round trip complete: Client → API Request → Server/DB → JSON Response (200 OK).',
      };
    }
    if (key === 'url') {
      return {
        kind: 'url', verb: 'GET', status: 200,
        lbl: '2. URL ANATOMY', hud: '4 PARTS OF A URL',
        code: 'https://api.cafe.io/v1/orders?limit=2\n# https://     → Scheme (encrypted TLS)\n# api.cafe.io  → Host (server address)\n# /v1/orders   → Endpoint (resource)\n# ?limit=2     → Query Parameter',
        json: JSON.stringify({ scheme: 'https', host: 'api.cafe.io', path: '/v1/orders', query: { limit: 2 } }, null, 2),
        note: 'Watch the drone fly through all 4 color-coded arches: Scheme → Host → Endpoint → Query!',
        out: 'Every REST URL pinpoints WHO (host), WHAT (endpoint), and WHICH filter (?query).',
      };
    }
    if (key === 'params') {
      return {
        kind: 'params', verb: 'GET', status: 200,
        lbl: '3. PARAMS & HEADERS', hud: 'AUTH GATE PASSED ✓',
        code: 'requests.get(\n  "https://api.cafe.io/v1/orders",\n  params={"status": "done", "limit": 2},\n  headers={"Authorization": "Bearer sk_live"}\n)',
        json: JSON.stringify({ auth: 'valid', count: orders.length, data: orders.slice(0, 2) }, null, 2),
        note: 'Params filter the data (?status=done). Headers carry metadata like your secret API key!',
        out: 'Security arch verified Bearer token → 200 OK with filtered JSON orders.',
      };
    }
    if (key === 'rest') {
      return {
        kind: 'rest', verb: 'GET', status: 200,
        lbl: '4. 6 REST RULES', hud: 'ARCHITECTURAL CONSTRAINTS',
        code: '# REST = Representational State Transfer\n# 1. Client-Server  (UI ≠ Backend)\n# 2. Stateless      (no server memory)\n# 3. Cacheable      (Cache-Control)\n# 4. Uniform API    (URL + HTTP verb)\n# 5. Layered        (CDN / proxy)\n# 6. JSON format    ({ "key": val })',
        json: JSON.stringify({ rest: true, stateless: true, format: 'application/json', verbs: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }, null, 2),
        note: 'Stateless is key: every request must carry its own token & data — the server forgets past trips!',
        out: 'REST keeps APIs simple, scalable, and predictable across web, mobile, and Python apps.',
      };
    }
    if (key === 'cache') {
      return {
        kind: 'overview', verb: 'GET', status: 200, cached: true,
        lbl: '5. CACHE HIT ⚡', hud: 'CACHE-CONTROL: MAX-AGE=60',
        code: '# Server previously sent header:\n# Cache-Control: max-age=60\nr = requests.get("https://api.cafe.io/v1/menu")\n# Served from nearby edge cache!',
        json: JSON.stringify({ source: 'edge-cache', latency_ms: 4, menu: ['Espresso', 'Latte'] }, null, 2),
        note: 'Watch the drone turn around early! Caching skips the DB trip for faster, cheaper APIs.',
        out: 'Cache HIT ⚡ — returned in 4ms without even reaching the origin server!',
      };
    }
    if (key === 'get') {
      return {
        kind: 'crud', verb: 'GET', status: 200,
        lbl: 'CRUD · GET (READ)', hud: 'SAFE & IDEMPOTENT',
        code: 'r = requests.get("https://api.cafe.io/v1/orders")\nprint(r.status_code)  # 200 OK\nitems = r.json()      # Read-only!',
        json: JSON.stringify(orders, null, 2),
        note: 'GET only reads — calling it 100 times never modifies the database shelf!',
        out: `GET /orders → 200 OK · ${orders.length} order crate(s) currently on the DB shelf.`,
      };
    }
    if (key === 'post') {
      const item = MENU_ADD[addIdx++ % MENU_ADD.length];
      const newOrd = { id: nextId++, item, qty: 1, status: 'done' };
      return {
        kind: 'crud', verb: 'POST', status: 201,
        lbl: 'CRUD · POST (CREATE)', hud: 'NOT IDEMPOTENT!',
        code: `payload = {"item": "${item}", "qty": 1}\nr = requests.post(\n  "https://api.cafe.io/v1/orders",\n  json=payload\n)  # -> 201 Created`,
        json: JSON.stringify(newOrd, null, 2),
        note: 'POST sends a JSON body and creates a brand-new row! Calling it twice creates 2 orders.',
        out: `POST /orders → 201 Created · added #${newOrd.id} ${item} to the 3D DB shelf!`,
        onArrive: () => {
          if (orders.length >= 4) orders.shift();
          orders.push(newOrd);
          bistro?.setOrders(orders);
        },
      };
    }
    if (key === 'put') {
      const target = orders[0];
      if (!target) {
        return {
          kind: 'status_404', verb: 'PUT', status: 404,
          lbl: 'CRUD · PUT (EMPTY)', hud: 'NO ORDER TO REPLACE',
          code: 'requests.put(".../orders/101", json={"item":"Oat Latte","qty":2})',
          json: JSON.stringify({ error: 'Order not found — click POST first!' }, null, 2),
          note: 'Server shelf is empty — click POST Create to add a crate first.',
          out: 'PUT /orders/101 → 404 Not Found (click POST first!).',
        };
      }
      const replaced = { id: target.id, item: 'OatLatte', qty: 3, status: 'updated' };
      return {
        kind: 'crud', verb: 'PUT', status: 200,
        lbl: 'CRUD · PUT (REPLACE)', hud: 'REPLACES FULL RECORD',
        code: `requests.put(\n  "https://api.cafe.io/v1/orders/${target.id}",\n  json={"item": "OatLatte", "qty": 3}\n)  # Full replace (idempotent!)`,
        json: JSON.stringify(replaced, null, 2),
        note: 'PUT replaces the ENTIRE resource at that URL. Running it twice leaves the exact same state.',
        out: `PUT /orders/${target.id} → 200 OK · replaced entire crate #${target.id} with OatLatte!`,
        onArrive: () => { orders[0] = replaced; bistro?.setOrders(orders); },
      };
    }
    if (key === 'patch') {
      const target = orders[0];
      if (!target) {
        return {
          kind: 'status_404', verb: 'PATCH', status: 404,
          lbl: 'CRUD · PATCH (EMPTY)', hud: 'NO ORDER TO EDIT',
          code: 'requests.patch(".../orders/101", json={"qty": 5})',
          json: JSON.stringify({ error: 'Order not found — click POST first!' }, null, 2),
          note: 'Server shelf is empty — click POST Create first.',
          out: 'PATCH → 404 Not Found (click POST first!).',
        };
      }
      const newQty = (target.qty || 1) + 1;
      return {
        kind: 'crud', verb: 'PATCH', status: 200,
        lbl: 'CRUD · PATCH (EDIT)', hud: 'PARTIAL UPDATE',
        code: `requests.patch(\n  "https://api.cafe.io/v1/orders/${target.id}",\n  json={"qty": ${newQty}}\n)  # Only qty changes!`,
        json: JSON.stringify({ ...target, qty: newQty, status: 'updated' }, null, 2),
        note: 'PATCH edits just 1 field (qty) without touching the rest of the record!',
        out: `PATCH /orders/${target.id} → 200 OK · updated qty → ${newQty}!`,
        onArrive: () => { orders[0] = { ...orders[0], qty: newQty, status: 'updated' }; bistro?.setOrders(orders); },
      };
    }
    if (key === 'delete') {
      if (!orders.length) {
        return {
          kind: 'status_404', verb: 'DELETE', status: 404,
          lbl: 'CRUD · DELETE (EMPTY)', hud: 'ALREADY GONE',
          code: 'requests.delete("https://api.cafe.io/v1/orders/101")\n# -> 404 Not Found',
          json: JSON.stringify({ error: 'No orders left to delete' }, null, 2),
          note: 'Nothing left on the DB shelf — click POST Create to add a new crate!',
          out: 'DELETE → 404 Not Found (shelf empty!).',
        };
      }
      const victim = orders[orders.length - 1];
      return {
        kind: 'crud', verb: 'DELETE', status: 204,
        lbl: 'CRUD · DELETE', hud: '204 NO CONTENT',
        code: `r = requests.delete(\n  "https://api.cafe.io/v1/orders/${victim.id}"\n)\nprint(r.status_code)  # 204`,
        json: '// 204 No Content (empty body — crate deleted!)',
        note: 'DELETE removes the resource from the DB shelf and usually returns 204 No Content.',
        out: `DELETE /orders/${victim.id} → 204 Deleted · removed crate #${victim.id}!`,
        onArrive: () => { orders.pop(); bistro?.setOrders(orders); },
      };
    }
    if (key === 'ok200') {
      return {
        kind: 'overview', verb: 'GET', status: 200,
        lbl: 'STATUS · 2xx SUCCESS', hud: '200 OK / 201 CREATED',
        code: 'r = requests.get("https://api.cafe.io/v1/orders")\nassert r.ok  # True for 200..299!\n# 200 OK · 201 Created · 204 No Content',
        json: JSON.stringify({ status: '2xx = Success!', examples: { 200: 'OK', 201: 'Created', 204: 'No Content' } }, null, 2),
        note: 'Green 2xx codes mean the server understood and succeeded! (3xx means redirect.)',
        out: '2xx Success — green beacon lit! Always check r.raise_for_status() in Python.',
      };
    }
    if (key === 'err401') {
      return {
        kind: 'status_401', verb: 'GET', status: 401, blocked: true,
        lbl: 'STATUS · 401 UNAUTH', hud: '4xx = CLIENT ERROR',
        code: 'requests.get("https://api.cafe.io/v1/admin")\n# Forgot headers={"Authorization": "Bearer ..."}!\n# -> 401 Unauthorized',
        json: JSON.stringify({ error: 'Unauthorized', fix: 'Add Authorization Bearer header' }, null, 2),
        note: 'Watch the drone bounce off the amber shield gate! Missing or invalid API key.',
        out: '401 Unauthorized — bounced at Security Gate! Add your Bearer token header.',
      };
    }
    if (key === 'err404') {
      return {
        kind: 'status_404', verb: 'GET', status: 404,
        lbl: 'STATUS · 404 MISSING', hud: '4xx = CLIENT ERROR',
        code: 'requests.get("https://api.cafe.io/v1/orders/999")\n# ID 999 does not exist!\n# -> 404 Not Found',
        json: JSON.stringify({ error: 'Not Found', path: '/v1/orders/999' }, null, 2),
        note: '4xx means something was wrong with YOUR request (typo in URL, missing ID, or auth).',
        out: '404 Not Found — server reached fine, but /orders/999 does not exist!',
      };
    }
    if (key === 'err500') {
      return {
        kind: 'status_500', verb: 'GET', status: 500,
        lbl: 'STATUS · 500 CRASH', hud: '5xx = SERVER ERROR',
        code: 'r = requests.get("https://api.cafe.io/v1/boom")\n# Backend threw an unhandled exception!\n# -> 500 Internal Server Error',
        json: JSON.stringify({ error: 'Internal Server Error', tip: 'Retry with backoff!' }, null, 2),
        note: '5xx means the SERVER broke (not your URL!). Watch the red beacon & smoke puffs.',
        out: '500 Internal Server Error — retry politely with exponential backoff!',
      };
    }
    // Original Lab 21 / 24 Public APIs!
    const s = API_SAMPLES[key] || API_SAMPLES.nba;
    return {
      kind: 'overview', verb: 'GET', status: 200,
      lbl: `LAB API · ${key.toUpperCase()}`, hud: 'REAL-WORLD PUBLIC API',
      code: `${s.url}\n${s.code}`,
      json: s.json,
      note: 'Same HTTP GET pattern works for NBA stats, RandomUser profiles, Fruityvice nutrition, and more!',
      out: `Fetched ${key} JSON via requests.get(url).json() → 200 OK!`,
    };
  }

  function runScenario(key) {
    const sc = buildScenario(key);
    setText(lblEl, sc.lbl);
    setText(hudPill, sc.hud);
    setText(urlEl, sc.code);
    setText(jsonEl, sc.json);
    setText(noteEl, sc.note);
    setText(outEl, sc.out);
    const ok = sc.status < 400;
    if (outEl) outEl.style.color = ok ? '#86efac' : '#fca5a5';
    bistro?.dispatch(sc);
  }

  function switchTab(tab) {
    tabBtns.forEach((t) => t.classList.toggle('is-active', t.dataset.apiTab === tab));
    if (rowStory) rowStory.style.display = tab === 'story' ? 'flex' : 'none';
    if (rowCrud) rowCrud.style.display = tab === 'crud' ? 'flex' : 'none';
    if (rowStatus) rowStatus.style.display = tab === 'status' ? 'flex' : 'none';
    setText(hintEl, tab === 'crud'
      ? 'Drag to orbit · Watch POST add crates, PUT/PATCH update, and DELETE remove them on the DB shelf!'
      : (tab === 'status'
        ? 'Drag to orbit · Compare 200 OK, 401 Shield Block, 404 Missing, 500 Smoke & Lab APIs!'
        : 'Drag to orbit · Click all 5 tabs to master APIs, URLs, Auth, REST & Caching!'));
    const defKey = tab === 'crud' ? 'get' : (tab === 'status' ? 'ok200' : 'overview');
    const defBtn = btns.find((b) => b.dataset.api === defKey);
    if (defBtn) setActive(btns, defBtn);
    runScenario(defKey);
  }

  tabBtns.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.apiTab)));
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); runScenario(b.dataset.api); }));
  camBtn?.addEventListener('click', () => bistro?.resetCam());
  switchTab('story');
}

/* ==================== EP 17: 3D GDP SPREADSHEET RESCUE ==================== */
function initGdp(el) {
  const host = el.querySelector('#gdp-3d-stage');
  const stepBtns = [...el.querySelectorAll('[data-gdp-step]')];
  const lblEl = el.querySelector('#gdp-lbl');
  const chipEl = el.querySelector('#gdp-chip');
  const hudPill = el.querySelector('#gdp-hud-pill');
  const codeEl = el.querySelector('#gdp-code');
  const ctrlEl = el.querySelector('#gdp-controls');
  const noteEl = el.querySelector('#gdp-note');
  const kpis = el.querySelector('#gdp-kpis');
  const playBtn = el.querySelector('#gdp-play-btn');
  const camBtn = el.querySelector('#gdp-cam-btn');
  if (!host || !codeEl) return;

  const ORDER = ['scrape', 'select', 'cast', 'convert', 'rename', 'csv'];
  let curStep = 'scrape';
  let tableIdx = 3;
  let dropWorld = true;
  let castFixed = true;
  let selectedRow = 0;
  let renameFixed = true;
  let csvIncludeIndex = true;
  let playTimer = null;

  const stopPlay = () => {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    if (playBtn) playBtn.textContent = '▶ Play All';
  };
  addCleanup(stopPlay);

  const fmtCsv = () => {
    const hdr = renameFixed ? 'Country,GDP (Billion USD)' : 'Country,GDP (Million USD)';
    const lines = [csvIncludeIndex ? `,${hdr}` : hdr];
    GDP_ROWS.forEach((r) => {
      const val = r.billions.toFixed(2);
      lines.push(csvIncludeIndex ? `${r.rank},${r.country},${val}` : `${r.country},${val}`);
    });
    return lines.join('\n');
  };

  let desk = null;
  try {
    desk = mountGdpDesk3D(host, GDP_ROWS, {
      onInteract(ev) {
        stopPlay();
        if (ev.type === 'table') tableIdx = ev.value;
        else if (ev.type === 'toggle-world') dropWorld = !dropWorld;
        else if (ev.type === 'toggle-cast') castFixed = !castFixed;
        else if (ev.type === 'select-row') selectedRow = ev.value;
        else if (ev.type === 'toggle-rename') renameFixed = !renameFixed;
        else if (ev.type === 'toggle-csv-idx') csvIncludeIndex = !csvIncludeIndex;
        else if (ev.type === 'copy-csv') {
          navigator.clipboard?.writeText(fmtCsv()).catch(() => {});
          if (kpis) kpis.innerHTML = '<span style="color:#4ade80;">✓ Copied Largest_economies.csv to clipboard!</span>';
          return;
        } else if (ev.type === 'next-step') {
          const nxt = ORDER[(ORDER.indexOf(curStep) + 1) % ORDER.length];
          const btn = stepBtns.find((b) => b.dataset.gdpStep === nxt);
          if (btn) setActive(stepBtns, btn);
          render(nxt);
          return;
        }
        render(curStep);
      },
    });
    addCleanup(() => desk?.dispose());
  } catch (err) {
    console.error('[Ep17 3D gdp desk failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function setControls(items) {
    if (!ctrlEl) return;
    ctrlEl.innerHTML = items.map((it) =>
      `<button type="button" class="ui-btn ${it.active ? 'is-active' : ''}" data-gdp-act="${it.id}" style="font-size:0.62rem; padding:4px 8px;">${esc(it.label)}</button>`
    ).join('');
    ctrlEl.querySelectorAll('[data-gdp-act]').forEach((b) => {
      b.addEventListener('click', () => {
        stopPlay();
        const id = b.dataset.gdpAct;
        if (id === 'tbl1') tableIdx = 1;
        else if (id === 'tbl2') tableIdx = 2;
        else if (id === 'tbl3') tableIdx = 3;
        else if (id === 'world-drop') dropWorld = true;
        else if (id === 'world-keep') dropWorld = false;
        else if (id === 'cast-err') castFixed = false;
        else if (id === 'cast-ok') castFixed = true;
        else if (id === 'ren-bug') renameFixed = false;
        else if (id === 'ren-fix') renameFixed = true;
        else if (id === 'csv-idx1') csvIncludeIndex = true;
        else if (id === 'csv-idx0') csvIncludeIndex = false;
        else if (id === 'csv-copy') {
          navigator.clipboard?.writeText(fmtCsv()).catch(() => {});
          b.textContent = '✓ Copied!';
          setTimeout(() => { b.textContent = 'Copy CSV'; }, 1100);
          return;
        }
        render(curStep);
      });
    });
  }

  function render(step) {
    curStep = step;
    if (step === 'scrape') {
      const ok = tableIdx === 3;
      setText(lblEl, '1. PICK tables[3]');
      setText(chipEl, ok ? 'tables[3] ✓' : `tables[${tableIdx}] ✗`);
      setText(hudPill, ok ? 'FOUND IMF GDP TABLE ✓' : (tableIdx === 1 ? 'JUST A CHART IMAGE!' : 'NO GDP IN tables[2]!'));
      if (chipEl) chipEl.className = `tr-out-chip ${ok ? 'is-ok' : 'is-err'}`;
      setText(codeEl, `tables = pd.read_html(URL)\ndf = tables[${tableIdx}]  # ${ok ? '✓ Countries GDP' : (tableIdx === 1 ? '✗ Bar Chart' : '✗ World Map')}`);
      setText(noteEl, 'Click Table 1, Table 2, or Table 3 right on the real Wikipedia page inside the 3D monitor!');
      setControls([
        { id: 'tbl1', label: 'Table 1', active: tableIdx === 1 },
        { id: 'tbl2', label: 'Table 2', active: tableIdx === 2 },
        { id: 'tbl3', label: 'Table 3 ✓', active: ok },
      ]);
      if (kpis) kpis.innerHTML = '<span>Tip: click directly on the <strong>Wikipedia tables</strong> inside the 3D monitor or tap the glowing <strong>lamp</strong>!</span>';
    } else if (step === 'select') {
      setText(lblEl, '2. REMOVE WORLD ROW');
      setText(chipEl, dropWorld ? 'iloc[1:11] ✓' : 'WORLD KEPT ⚠');
      setText(hudPill, dropWorld ? 'DROPPED ROW 0 ✓' : 'ROW 0 INCLUDED!');
      if (chipEl) chipEl.className = `tr-out-chip ${dropWorld ? 'is-ok' : 'is-err'}`;
      setText(codeEl, dropWorld
        ? `df.columns = range(df.shape[1])\ndf = df[[0, 2]].iloc[1:11, :]  # ✓ Skip Row 0!\ndf.columns = ['Country', 'GDP (Million USD)']`
        : `# ⚠ Using iloc[0:10] keeps "World"!\ndf = df[[0, 2]].iloc[0:10, :]`
      );
      setText(noteEl, 'Click Row 0 ("World") right on the 3D monitor to drop or restore it!');
      setControls([
        { id: 'world-keep', label: 'Keep World ⚠', active: !dropWorld },
        { id: 'world-drop', label: 'Drop World ✓', active: dropWorld },
      ]);
      if (kpis) kpis.innerHTML = dropWorld
        ? '<span>✓ <strong>iloc[1:11]</strong> cleanly drops Row 0 (World) → USA through Brazil!</span>'
        : '<span style="color:#fca5a5;">⚠ Keeping Row 0 skews charts — World (105T) dwarfs every country!</span>';
    } else if (step === 'cast') {
      setText(lblEl, '3. FIX TEXT → INT');
      setText(chipEl, castFixed ? 'int64 ✓' : 'ERROR (str)');
      setText(hudPill, castFixed ? 'MATH-READY NUMBERS ✓' : "CAN'T DIVIDE TEXT!");
      if (chipEl) chipEl.className = `tr-out-chip ${castFixed ? 'is-ok' : 'is-err'}`;
      setText(codeEl, castFixed
        ? `df['GDP (Million USD)'] = \\\n    df['GDP (Million USD)'].astype(int)`
        : `# Error: dividing text strings!\n"26854599" / 1000  # TypeError!`
      );
      setText(noteEl, 'Click the GDP column directly on the 3D monitor to toggle str ↔ int64!');
      setControls([
        { id: 'cast-err', label: 'Keep Text (Error) ✗', active: !castFixed },
        { id: 'cast-ok', label: 'Cast astype(int) ✓', active: castFixed },
      ]);
      if (kpis) kpis.innerHTML = '<span>Left-aligned red quotes = <strong>str</strong> · Green numbers = <strong>int64</strong>.</span>';
    } else if (step === 'convert') {
      const sel = GDP_ROWS[selectedRow] || GDP_ROWS[0];
      setText(lblEl, '4. ÷ 1000 & ROUND');
      setText(chipEl, 'np.round(2)');
      setText(hudPill, `#${sel.rank} ${sel.country.toUpperCase()}: ${sel.billions.toFixed(2)}B`);
      if (chipEl) chipEl.className = 'tr-out-chip is-ok';
      setText(codeEl, `df[['GDP (Million USD)']] /= 1000\ndf[['GDP (Million USD)']] = \\\n    np.round(df[['GDP (Million USD)']], 2)`);
      setText(noteEl, 'Click ANY country row right inside the 3D monitor to inspect its exact ÷1000 math!');
      setControls([]);
      if (kpis) kpis.innerHTML = `<span>#${sel.rank} <strong>${esc(sel.country)}</strong>: ${sel.millions.toLocaleString('en-US')} M ÷ 1000 = <strong style="color:#4ade80;">${sel.billions.toFixed(2)} B</strong></span>`;
    } else if (step === 'rename') {
      setText(lblEl, '5. FIX HEADER NAME');
      setText(chipEl, renameFixed ? 'FIXED ✓' : 'LAB 22 BUG!');
      setText(hudPill, renameFixed ? 'HEADER MATCHES ✓' : 'WRONG HEADER! ⚠');
      if (chipEl) chipEl.className = `tr-out-chip ${renameFixed ? 'is-ok' : 'is-err'}`;
      setText(codeEl, renameFixed
        ? `# ✓ Reassign df so header saves!\ndf = df.rename(columns={\n  'GDP (Million USD)': 'GDP (Billion USD)'\n})`
        : `# ⚠ Bug in Lab 22 (forgot df =):\ndf.rename(columns={\n  'GDP (Million USD)': 'GDP (Billion USD)'\n})`
      );
      setText(noteEl, 'Click the column HEADER bar on the 3D monitor to flip Million USD ⚠ ↔ Billion USD ✓!');
      setControls([
        { id: 'ren-bug', label: 'Forgot df = ⚠', active: !renameFixed },
        { id: 'ren-fix', label: 'Fixed df = ... ✓', active: renameFixed },
      ]);
      if (kpis) kpis.innerHTML = '<span>Watch the table header flip from red <strong>Million USD ⚠</strong> → green <strong>Billion USD ✓</strong>!</span>';
    } else if (step === 'csv') {
      setText(lblEl, '6. SAVE CSV FILE');
      setText(chipEl, csvIncludeIndex ? 'index=True' : 'index=False ✓');
      setText(hudPill, 'SAVED TO CSV ✓');
      if (chipEl) chipEl.className = 'tr-out-chip is-ok';
      setText(codeEl, csvIncludeIndex
        ? `df.to_csv('./Largest_economies.csv')`
        : `df.to_csv('./Largest_economies.csv',\n          index=False)  # Clean!`
      );
      setText(noteEl, 'Click the monitor to toggle index=True/False, or click the green sheet on the desk tray to Copy!');
      setControls([
        { id: 'csv-idx1', label: 'index=True', active: csvIncludeIndex },
        { id: 'csv-idx0', label: 'index=False ✓', active: !csvIncludeIndex },
        { id: 'csv-copy', label: 'Copy CSV', active: false },
      ]);
      if (kpis) kpis.innerHTML = '<span>Output: <strong>./Largest_economies.csv</strong> (click green desk sheet to copy!)</span>';
    }

    desk?.setState({ step, tableIdx, dropWorld, castFixed, selectedRow, renameFixed, csvIdx: csvIncludeIndex });
  }

  playBtn?.addEventListener('click', () => {
    if (playTimer) { stopPlay(); return; }
    tableIdx = 3; dropWorld = true; castFixed = true; renameFixed = true;
    let i = 0;
    playBtn.textContent = '⏸ Stop';
    const go = () => {
      const k = ORDER[i++];
      const btn = stepBtns.find((b) => b.dataset.gdpStep === k);
      if (btn) setActive(stepBtns, btn);
      render(k);
      if (i >= ORDER.length) stopPlay();
    };
    go();
    playTimer = setInterval(go, 2200);
  });

  stepBtns.forEach((b) => b.addEventListener('click', () => { stopPlay(); setActive(stepBtns, b); render(b.dataset.gdpStep); }));
  camBtn?.addEventListener('click', () => desk?.resetCam());
  render('scrape');
}

/* ==================== EP 18: EMBEDDED CODEVILLE BOOKS SCRAPING LAB ==================== */
function initBs4(el) {
  const btns = [...el.querySelectorAll('[data-bs]')];
  const viewBtns = [...el.querySelectorAll('[data-bs-view]')];
  const iframe = el.querySelector('#bs-iframe');
  const htmlView = el.querySelector('#bs-html-view');
  const lblEl = el.querySelector('#bs-lbl');
  const countEl = el.querySelector('#bs-count');
  const codeEl = el.querySelector('#bs-code');
  const outEl = el.querySelector('#bs-out');
  const noteEl = el.querySelector('#bs-note');
  const customBar = el.querySelector('#bs-custom-bar');
  const selInput = el.querySelector('#bs-sel-input');
  const runSelBtn = el.querySelector('#bs-run-sel');
  if (!iframe || !outEl) return;

  let curKey = 'parse';
  let curView = 'render';
  let rawSource = '';

  const getDoc = () => {
    try { return iframe.contentDocument || iframe.contentWindow?.document || null; } catch { return null; }
  };

  const clearHighlights = (doc) => {
    if (!doc) return;
    doc.querySelectorAll('.bs-hl-match, .bs-hl-parent, .bs-hl-child, .bs-hl-sib').forEach((n) => {
      n.classList.remove('bs-hl-match', 'bs-hl-parent', 'bs-hl-child', 'bs-hl-sib');
    });
  };

  const mark = (doc, nodes, cls = 'bs-hl-match', scrollFirst = true) => {
    if (!doc) return;
    nodes.forEach((n, i) => {
      n.classList.add(cls);
      if (scrollFirst && i === 0) n.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    });
  };

  function render(key) {
    curKey = key;
    if (customBar) customBar.style.display = key === 'custom' ? 'flex' : 'none';
    const doc = getDoc();
    clearHighlights(doc);

    if (key === 'parse') {
      const books = doc ? doc.querySelectorAll('article.book-card').length : 6;
      const imgs = doc ? doc.querySelectorAll('img').length : 6;
      const rows = doc ? doc.querySelectorAll('#bestsellers tbody tr').length : 4;
      setText(lblEl, '1. FETCH & PARSE');
      setText(countEl, `${books} books`);
      setText(codeEl, `from bs4 import BeautifulSoup\n\nsoup = BeautifulSoup(html, "html.parser")\nprint(soup.title.text)`);
      setText(outEl, `Title: "${doc?.title || 'Codeville Books — Demo Storefront'}"\nParsed DOM tree:\n• ${books} <article class="book-card">\n• ${imgs} <img> covers\n• ${rows} <tr> table rows\n• Switch to "Raw HTML" to see exact markup!`);
      setText(noteEl, 'BeautifulSoup parses raw HTML text into a searchable tree of tags — ready to query!');
      doc?.scrollingElement && (doc.scrollingElement.scrollTop = 0);
    } else if (key === 'find') {
      const first = doc?.querySelector('h3.book-title');
      if (first) mark(doc, [first]);
      setText(lblEl, '2. soup.find() (FIRST)');
      setText(countEl, '1 match');
      setText(codeEl, `first = soup.find("h3", class_="book-title")\nprint(first.text)`);
      setText(outEl, `FIRST match ONLY:\n"${first?.textContent?.trim() || 'Automate With Python'}"`);
      setText(noteEl, 'find() stops immediately at the FIRST matching tag on the page (highlighted in green!).');
    } else if (key === 'findall') {
      const allH3 = doc ? [...doc.querySelectorAll('h3.book-title')] : [];
      mark(doc, allH3);
      setText(lblEl, '3. soup.find_all()');
      setText(countEl, `${allH3.length || 6} matches`);
      setText(codeEl, `titles = soup.find_all("h3", class_="book-title")\n[t.text for t in titles]`);
      setText(outEl, allH3.length
        ? allH3.map((n, i) => `[${i}] ${n.textContent.trim()}`).join('\n')
        : '(iframe loading…)');
      setText(noteEl, 'find_all() returns a Python list of EVERY matching tag across the entire webpage!');
    } else if (key === 'filter') {
      const hot = doc ? [...doc.querySelectorAll('span.badge.hot')] : [];
      mark(doc, hot);
      setText(lblEl, '4. class_ FILTER');
      setText(countEl, `${hot.length} hits`);
      setText(codeEl, `# class_ has underscore (Python keyword!)\nbestsellers = soup.find_all("span", class_="hot")\n[b.parent.h3.text for b in bestsellers]`);
      setText(outEl, hot.length
        ? hot.map((b) => `• ${b.parentElement?.querySelector('h3')?.textContent?.trim() || 'Book'} (${b.textContent.trim()})`).join('\n')
        : '(iframe loading…)');
      setText(noteEl, 'Filter by tag + HTML attributes (class_, id, data-sku) to grab only specific items!');
    } else if (key === 'attrs') {
      const links = doc ? [...doc.querySelectorAll('a.btn-link')] : [];
      mark(doc, links);
      setText(lblEl, "5. tag['href'] ATTRS");
      setText(countEl, `${links.length} URLs`);
      setText(codeEl, `for a in soup.find_all("a", class_="btn-link"):\n    print(a["href"])  # or a.get("href")`);
      setText(outEl, links.length
        ? links.map((a) => `${a.getAttribute('href')}`).join('\n')
        : '(iframe loading…)');
      setText(noteEl, 'Bracket syntax a["href"] extracts hidden URLs, data-sku values, and attributes!');
    } else if (key === 'imgs') {
      const imgs = doc ? [...doc.querySelectorAll('img')] : [];
      mark(doc, imgs);
      setText(lblEl, '6. SCRAPE <img> TAGS');
      setText(countEl, `${imgs.length} images`);
      setText(codeEl, `for img in soup.find_all("img"):\n    print(img["alt"], "→", img["src"][:28])`);
      setText(outEl, imgs.length
        ? imgs.map((im) => `• ${im.getAttribute('alt')}\n  src=${(im.getAttribute('src') || '').slice(0, 32)}…`).join('\n')
        : '(iframe loading…)');
      setText(noteEl, 'img["alt"] gives the description and img["src"] gives the image URL / data URI!');
    } else if (key === 'text') {
      const p = doc?.querySelector('.price');
      if (p) mark(doc, [p]);
      const raw = p?.outerHTML?.replace(/\s*bs-hl-match\s*/g, '') || '<span class="price">$29.99</span>';
      const txt = p?.textContent?.trim() || '$29.99';
      setText(lblEl, '7. .text vs RAW TAG');
      setText(countEl, 'NavigableString');
      setText(codeEl, `tag = soup.find("span", class_="price")\nprint(repr(tag))       # full Tag\nprint(repr(tag.text))  # clean string`);
      setText(outEl, `Raw Tag object:\n${raw}\n\n.text (NavigableString):\n"${txt}"`);
      setText(noteEl, '.text / .string strips all HTML wrapper tags so you get clean data ready for math!');
    } else if (key === 'tree') {
      const h3 = doc?.querySelector('article.book-card h3.book-title');
      const card = h3?.parentElement;
      const sib = h3?.nextElementSibling;
      const kids = card ? [...card.children] : [];
      if (card) mark(doc, [card], 'bs-hl-parent', true);
      if (kids.length) mark(doc, kids, 'bs-hl-child', false);
      if (sib) mark(doc, [sib], 'bs-hl-sib', false);
      setText(lblEl, '8. DOM TREE NAV');
      setText(countEl, `${kids.length} children`);
      setText(codeEl, `h3 = soup.find("h3")\ncard = h3.parent         # Amber box\nkids = list(card.children)  # Dashed blue\nsib  = h3.next_sibling   # Purple <p>`);
      setText(outEl, `↑ .parent: <article class="book-card" data-sku="${card?.dataset?.sku || 'PY-101'}">\n↓ .children: ${kids.map((k) => `<${k.tagName.toLowerCase()}>`).join(', ')}\n→ .next_sibling: <p class="author">${sib?.textContent?.trim() || 'By Al Sweigart'}</p>`);
      setText(noteEl, 'Amber = .parent · Dashed cyan = .children · Purple = .next_sibling!');
    } else if (key === 'table') {
      const tbl = doc?.querySelector('table#bestsellers');
      const rows = doc ? [...doc.querySelectorAll('table#bestsellers tbody tr')] : [];
      if (tbl) mark(doc, [tbl], 'bs-hl-match', true);
      setText(lblEl, '9. SCRAPE HTML <table>');
      setText(countEl, `${rows.length} rows`);
      setText(codeEl, `for tr in soup.select("#bestsellers tbody tr"):\n    cols = [td.text for td in tr.find_all("td")]\n# Or shortcut: pd.read_html(url)[0]`);
      setText(outEl, rows.length
        ? 'Rank | Title                | Price\n' + '—'.repeat(36) + '\n' + rows.map((r) => {
          const c = [...r.querySelectorAll('td')].map((td) => td.textContent.trim());
          return ` ${c[0]}   | ${c[1].padEnd(20)} | ${c[3]}`;
        }).join('\n')
        : '(iframe loading…)');
      setText(noteEl, 'Scrape <table> rows with <tr> → <td> loops, or jump straight to pd.read_html(url)!');
    } else if (key === 'custom') {
      const sel = selInput?.value?.trim() || '.price';
      setText(lblEl, '10. CUSTOM SELECTOR');
      setText(codeEl, `hits = soup.select("${sel}")\n[el.get_text(strip=True) for el in hits]`);
      setText(noteEl, 'Try: .price · .badge.hot · .badge.sale · h3 · a.btn-link · #bestsellers td · nav a');
      if (doc) {
        try {
          const hits = [...doc.querySelectorAll(sel)];
          mark(doc, hits);
          setText(countEl, `${hits.length} hits`);
          setText(outEl, hits.length
            ? hits.slice(0, 16).map((h, i) => `[${i}] ${h.textContent.trim().replace(/\s+/g, ' ').slice(0, 48)}${h.getAttribute('href') ? ` (${h.getAttribute('href')})` : ''}`).join('\n')
            : '(0 matches — try .price, h3, .badge.hot, or td)');
        } catch (err) {
          setText(countEl, 'Error');
          setText(outEl, `Invalid selector: ${err.message}`);
        }
      }
    }
  }

  function setView(v) {
    curView = v;
    viewBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.bsView === v));
    if (iframe) iframe.style.display = v === 'render' ? 'block' : 'none';
    if (htmlView) {
      htmlView.style.display = v === 'html' ? 'block' : 'none';
      if (v === 'html' && rawSource && !htmlView.textContent) htmlView.textContent = rawSource;
    }
  }

  iframe.addEventListener?.('load', () => render(curKey));
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); render(b.dataset.bs); }));
  viewBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.bsView)));
  runSelBtn?.addEventListener('click', () => render('custom'));
  selInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') render('custom'); });

  if (typeof fetch === 'function') {
    const htmlUrl = new URL('../../assets/demo_bookstore.html', import.meta.url).href;
    fetch(htmlUrl).then((r) => (r.ok ? r.text() : '')).then((t) => {
      rawSource = t;
      if (htmlView && curView === 'html') htmlView.textContent = t;
    }).catch(() => {});
  }

  setView(curView);
  render('parse');
}

/* ==================== EP 19: 3D DATA ENGINEERING & ETL FACTORY ==================== */
function initEtl(el) {
  const host = el.querySelector('#etl-3d-stage');
  const tabBtns = [...el.querySelectorAll('[data-etl-tab]')];
  const rowEtl = el.querySelector('#etl-row-etl');
  const rowFmt = el.querySelector('#etl-row-formats');
  const rowClean = el.querySelector('#etl-row-clean');
  const rowCase = el.querySelector('#etl-row-case');
  const btns = [...el.querySelectorAll('[data-etl]')];
  const lblEl = el.querySelector('#etl-lbl');
  const chipEl = el.querySelector('#etl-chip');
  const hudPill = el.querySelector('#etl-hud-pill');
  const codeEl = el.querySelector('#etl-code');
  const sampleEl = el.querySelector('#etl-sample');
  const noteEl = el.querySelector('#etl-note');
  const outEl = el.querySelector('#etl-out');
  const camBtn = el.querySelector('#etl-cam-btn');
  if (!host || !codeEl) return;

  const MODES = {
    all: {
      focus: 'all', crate: 'all', lbl: 'FULL ETL PIPELINE', chip: 'E → T → L', hud: 'AUTOMATED ASSEMBLY LINE',
      code: 'raw   = extract("orders.csv", "api.json")\nclean = transform(raw)\nload(clean, "analytics.db")',
      sample: 'RAW (left):    NaN, dupes, "29.99"\nWASH (center): dropna, dedupe, float\nLOAD (right):  SQLite / CSV / Chart ✓',
      note: 'Watch RAW crates ride into the glowing amber Transform arch and emerge sparkling GREEN into the silo!',
      out: 'Extract gathers raw data → Transform cleans & reshapes → Load saves it for analysis.',
    },
    extract: {
      focus: 'extract', crate: 'all', lbl: '1. EXTRACT (INGEST)', chip: 'STAGE 1', hud: 'MULTI-SOURCE HOPPER',
      code: 'a = pd.read_csv("sales.csv")\nb = pd.read_json("users.json")\nc = pd.read_xml("catalog.xml")\nd = requests.get(url).json()',
      sample: 'Sources pulled into one pipeline:\n• CSV / XLSX spreadsheets\n• JSON REST APIs\n• XML feeds & Binary images',
      note: 'Extract collects data from many messy, different sources into Pandas DataFrames.',
      out: 'Stage 1 (Extract): pull raw data without modifying the original source!',
    },
    transform: {
      focus: 'transform', crate: 'xform', lbl: '2. TRANSFORM (CLEAN)', chip: 'STAGE 2', hud: 'WASH & RESHAPE ARCH',
      code: 'df = df.drop_duplicates()\ndf["price"] = df["price"].astype(float)\ndf["price"] = df["price"].fillna(df["price"].mean())\ndf["total"] = df["qty"] * df["price"]',
      sample: 'BEFORE:  price="29.99", qty=NaN, 2x dup\nAFTER:   price=29.99, qty=1, unique ✓',
      note: 'Transform fixes types, fills missing cells, drops duplicates, and creates computed columns.',
      out: 'Stage 2 (Transform): the quality wash — garbage in never reaches your dashboard!',
    },
    load: {
      focus: 'load', crate: 'csv', lbl: '3. LOAD (STORE)', chip: 'STAGE 3', hud: 'SILO FILLING UP',
      code: 'df.to_csv("clean.csv", index=False)\ndf.to_json("clean.json", orient="records")\ndf.to_excel("report.xlsx", index=False)\n# Or: df.to_sql("orders", conn)',
      sample: 'Destinations:\n• Clean CSV / JSON / XLSX files\n• SQLite / Postgres warehouse\n• BI Dashboard / ML Model',
      note: 'Load writes the finished, trusted table so analysts and apps can query it fast.',
      out: 'Stage 3 (Load): store clean data ready for dashboards, reports, and ML!',
    },
    csv: {
      focus: 'extract', crate: 'csv', lbl: 'FORMAT · CSV', chip: 'TEXT TABLE', hud: 'COMMA-SEPARATED VALUES',
      code: 'df = pd.read_csv("addresses.csv", header=None)\ndf.columns = ["First", "Last", "City"]\ndf.to_csv("out.csv", index=False)',
      sample: 'First,Last,City\nJohn,Doe,New York\nJane,Smith,Boston',
      note: 'Plain-text rows separated by commas — universal, tiny, and opens in Excel & Python!',
      out: 'CSV: best for simple flat tables (use header=None if the file lacks headers).',
    },
    json: {
      focus: 'extract', crate: 'json', lbl: 'FORMAT · JSON', chip: 'KEY: VALUE', hud: 'DUMP vs DUMPS',
      code: 'import json\n# dump()  -> writes straight to a FILE\nwith open("p.json", "w") as f:\n    json.dump(person, f, indent=2)\n# dumps() -> returns a JSON STRING\ns = json.dumps(person, indent=2)',
      sample: '{\n  "name": "Alice",\n  "skills": ["Python", "SQL"]\n}',
      note: 'Serialization converts Python dicts → JSON. Remember: dump = File, dumps = String!',
      out: 'JSON: standard format for REST APIs & nested tree data; load()/loads() reverses it.',
    },
    xlsx: {
      focus: 'extract', crate: 'xlsx', lbl: 'FORMAT · XLSX (EXCEL)', chip: 'WORKBOOK', hud: 'SHEETS + FORMULAS',
      code: 'df = pd.read_excel("sales.xlsx",\n                   sheet_name="Q1")\ndf.to_excel("clean.xlsx", index=False)',
      sample: 'Workbook: sales.xlsx\n├─ Sheet "Q1" (120 rows)\n├─ Sheet "Q2" (145 rows)',
      note: 'Binary Excel workbook supporting multiple sheets, styling, and formulas (needs openpyxl).',
      out: 'XLSX: great for business reports and multi-tab spreadsheets!',
    },
    xml: {
      focus: 'extract', crate: 'xml', lbl: 'FORMAT · XML', chip: '<TAGS>', hud: 'TREE MARKUP',
      code: 'import xml.etree.ElementTree as ET\ntree = ET.parse("sample.xml")\nroot = tree.getroot()\n# Or shortcut:\ndf = pd.read_xml("sample.xml")',
      sample: '<employee>\n  <name>Bob</name>\n  <salary>55000</salary>\n</employee>',
      note: 'Strict nested <tag>...</tag> format used in legacy banks, RSS feeds & configs.',
      out: 'XML: parse with ElementTree for fine control or pd.read_xml() for flat tables!',
    },
    bin: {
      focus: 'extract', crate: 'bin', lbl: 'FORMAT · BINARY (IMG)', chip: 'RAW BYTES', hud: 'NOT PLAIN TEXT',
      code: 'from PIL import Image\nimport numpy as np\nimg = Image.open("photo.jpg")\narr = np.asarray(img)  # (H, W, 3)',
      sample: '01101001 01101101 01100111\nImage shape: (480, 640, 3) RGB\nMode: "rb" (read binary)',
      note: 'Images, audio, PDFs & videos are raw bytes (0s & 1s), unreadable in Notepad without a library.',
      out: 'Binary files require specialized decoders like Pillow (PIL), soundfile, or open(f, "rb").',
    },
    nan: {
      focus: 'transform', crate: 'nan', lbl: 'TRANSFORM 1 · MISSING (NaN)', chip: 'isnull()', hud: 'SCRUBBING NULL CELLS',
      code: 'df.isnull().sum()           # count NaN\ndf["Age"] = df["Age"].fillna(df["Age"].mean())\n# or drop broken rows:\ndf = df.dropna(subset=["Email"])',
      sample: 'BEFORE: [25, NaN, 35, 30]  (mean=30)\nRULE:   fillna(mean) or dropna()\nAFTER:  [25, 30.0, 35, 30] ✓',
      note: 'Step 1 of Transform: never ignore NaN — impute with mean/median/mode or drop incomplete rows.',
      out: 'Missing values break ML models & sums — always inspect df.isnull().sum() first!',
    },
    dup: {
      focus: 'transform', crate: 'dup', lbl: 'TRANSFORM 2 · DEDUPLICATE', chip: 'dedupe()', hud: 'REMOVING 2x ROWS',
      code: 'print(df.duplicated().sum())  # 2\ndf = df.drop_duplicates()\n# Or keep 1 per key:\ndf = df.drop_duplicates(subset=["OrderID"])',
      sample: 'BEFORE: #101 Espresso | #101 Espresso | #102 Latte\nRULE:   drop_duplicates(subset=["OrderID"])\nAFTER:  #101 Espresso | #102 Latte ✓',
      note: 'Step 2 of Transform: duplicate rows double-count revenue — remove repeats cleanly!',
      out: 'Deduplication prevents inflated totals and skewed analytics.',
    },
    cast: {
      focus: 'transform', crate: 'cast', lbl: 'TRANSFORM 3 · TYPE CAST', chip: 'astype()', hud: 'TEXT → NUMERIC / DATE',
      code: 'df["price"] = df["price"].str.replace("$", "")\ndf["price"] = df["price"].astype(float)\ndf["date"]  = pd.to_datetime(df["date"])',
      sample: 'BEFORE: price="$5.00" (str), date="01/02/27"\nRULE:   strip "$", astype(float), to_datetime\nAFTER:  price=5.0 (float64), 2027-01-02 ✓',
      note: 'Step 3 of Transform: convert raw text strings into math-ready floats, ints & dates.',
      out: 'Type casting unlocks arithmetic, sorting by date, and aggregations!',
    },
    std: {
      focus: 'transform', crate: 'std', lbl: 'TRANSFORM 4 · STANDARDIZE', chip: 'normalize', hud: 'UNIFORM TEXT & UNITS',
      code: 'df["city"] = df["city"].str.strip().str.title()\ndf["city"] = df["city"].replace({"Nyc": "New York"})\ndf["wt_kg"] = (df["wt_g"] / 1000).round(2)',
      sample: 'BEFORE: "  nyc ", "BOSTON", "2500 g"\nRULE:   strip + title + replace + ÷1000\nAFTER:  "New York", "Boston", "2.50 kg" ✓',
      note: 'Step 4 of Transform: make casing, spelling, dates, and units 100% consistent across sources.',
      out: 'Without standardization, "nyc" and "New York" split into separate groups!',
    },
    filt: {
      focus: 'transform', crate: 'filt', lbl: 'TRANSFORM 5 · FILTER & PRUNE', chip: 'mask', hud: 'KEEP VALID ROWS/COLS',
      code: 'df = df[df["qty"] >= 2]          # row filter\ndf = df[["branch", "item", "price"]]  # cols\ndf = df.query("price > 0")       # drop bad',
      sample: 'BEFORE: 6 rows × 8 cols (incl. qty=0, notes)\nRULE:   qty >= 2 & keep 3 key cols\nAFTER:  3 rows × 3 cols ✓',
      note: 'Step 5 of Transform: drop invalid/negative records and unused columns early for speed!',
      out: 'Filtering & pruning shrinks memory and keeps analytics strictly relevant.',
    },
    xform: {
      focus: 'transform', crate: 'xform', lbl: 'TRANSFORM 6 · DERIVE / f(x)', chip: 'transform()', hud: 'COMPUTED COLUMNS',
      code: 'df["total"] = df["qty"] * df["price"]\n# Lab 26 transform() example:\ndef add_bonus(x): return x + 10\ndf["boost"] = df[["Score"]].transform(add_bonus)',
      sample: 'BEFORE: Score = [70, 82, 91]\nRULE:   transform(add_bonus) -> x + 10\nAFTER:  Score = [80, 92, 101] ✓',
      note: 'Step 6 of Transform: create derived features (total, tax, ratios) or run df.transform(fn).',
      out: 'Derived columns turn raw logs into meaningful business KPIs!',
    },
    agg: {
      focus: 'transform', crate: 'agg', lbl: 'TRANSFORM 7 · MERGE & GROUP', chip: 'groupby()', hud: 'ENRICH & ROLL UP',
      code: 'full = pd.merge(orders, menu, on="item")\nsummary = full.groupby("branch")["total"].agg(\n    orders="count", revenue="sum", avg="mean"\n)',
      sample: 'BEFORE: orders table + menu lookup table\nRULE:   merge(on="item") → groupby("branch")\nAFTER:  Mall $12.10 | Downtown $11.55 | Airport $11.00 ✓',
      note: 'Step 7 of Transform: combine tables with merge() and summarize KPIs with groupby()!',
      out: 'Aggregating rolls thousands of raw events into executive-ready summary rows.',
    },
    analyze: {
      focus: 'load', crate: 'all', lbl: 'ANALYZE & VISUALIZE', chip: 'describe()', hud: 'READY FOR CHARTS',
      code: 'df.info()                  # types & nulls\nprint(df.describe())       # count/mean/std\ndf["Category"].value_counts().plot(kind="bar")',
      sample: 'Coffee  ██████████ 12\nTea     ███████     8\nPastry  █████       6\nmean=4.17 · std=1.28 · 0 NaN ✓',
      note: 'Lab 26 ends with statistical overview (describe) + plots to uncover real patterns!',
      out: 'Clean data unlocks accurate stats, histograms, bar charts & ML predictions.',
    },
    case_ext: {
      focus: 'extract', crate: 'all', lbl: 'CASE · 1. EXTRACT (3 FILES)', chip: '6 raw rows', hud: 'BREWHUB: CSV + JSON + XML',
      code: 'd = pd.read_csv("downtown.csv")\na = pd.read_json("airport.json")\nm = pd.read_xml("mall.xml")\nraw = pd.concat([d, a, m], ignore_index=True)',
      sample: 'Downtown (CSV): #101 Espresso 2x 3.00\nDowntown (CSV): #102 Latte    1x 4.50\nDowntown (CSV): #102 Latte    1x 4.50 [DUP!]\nAirport (JSON): #201 Matcha   2x "$5.00" [STR!]\nMall (XML):     #301 Croissant 2x 3.50\nMall (XML):     #302 Muffin   1x NaN   [NULL!]',
      note: 'Real life: 3 cafe branches export nightly sales in 3 messy formats with 3 real data bugs!',
      out: 'BrewHub Step 1: 6 raw rows ingested — spotted 1 duplicate, 1 "$5.00" string, and 1 NaN!',
    },
    case_clean: {
      focus: 'transform', crate: 'nan', lbl: 'CASE · 2. SCRUB BUGS', chip: '5 clean rows', hud: 'DUPES · "$" · NaN FIXED!',
      code: 'df = raw.drop_duplicates(subset=["OrderID"])\ndf["price"] = df["price"].str.replace("$","").astype(float)\nmean_p = df["price"].mean()   # 4.00\ndf["price"] = df["price"].fillna(mean_p)',
      sample: '✓ Dropped dup #102 Latte (6 → 5 rows)\n✓ Parsed "$5.00" → 5.00 (float64)\n✓ Filled #302 Muffin NaN → 4.00\n   mean([3.00, 4.50, 5.00, 3.50]) = 4.00!',
      note: 'Every bug fixed automatically — no manual Excel editing needed ever again!',
      out: 'BrewHub Step 2: 5 unique, typed, 0-NaN rows ready for revenue math!',
    },
    case_calc: {
      focus: 'transform', crate: 'xform', lbl: 'CASE · 3. TOTAL + 10% TAX', chip: 'transform()', hud: 'COMPUTED COLUMNS',
      code: 'df["total"] = df["qty"] * df["price"]\ndf["with_tax"] = (df["total"] * 1.10).round(2)\n# Or: df["total"].transform(lambda x: round(x*1.1,2))',
      sample: '#101 Espresso  Downtown : $6.00  → $6.60\n#102 Latte     Downtown : $4.50  → $4.95\n#201 Matcha    Airport  : $10.00 → $11.00\n#301 Croissant Mall     : $7.00  → $7.70\n#302 Muffin    Mall     : $4.00  → $4.40',
      note: 'Vectorized business rules compute line totals and 10% sales tax across all branches at once.',
      out: 'BrewHub Step 3: Grand Total = $31.50 pre-tax ($34.65 including 10% tax)!',
    },
    case_load: {
      focus: 'load', crate: 'csv', lbl: 'CASE · 4. LOAD & REPORT', chip: 'groupby()', hud: 'DAILY REPORT READY ✓',
      code: 'df.to_csv("brewhub_daily.csv", index=False)\nreport = df.groupby("branch")["with_tax"].sum()\nreport.plot(kind="bar", title="Daily Revenue")',
      sample: 'Saved: brewhub_daily.csv (5 rows) ✓\n\nBranch Revenue (incl. 10% tax):\nMall      ████████████  $12.10\nDowntown  ███████████   $11.55\nAirport   ███████████   $11.00\nTotal:    $34.65 ✓',
      note: 'CEO opens one clean daily chart instead of juggling 3 broken CSV/JSON/XML attachments!',
      out: 'BrewHub Complete ✓ — Mall leads at $12.10, Downtown $11.55, Airport $11.00 (Total $34.65)!',
    },
  };

  let factory = null;
  try {
    factory = mountEtlFactory3D(host);
    addCleanup(() => factory?.dispose());
  } catch (err) {
    console.error('[Ep19 3D etl factory failed]', err);
    host.innerHTML = `<div class="mono" style="padding:20px;color:#7dd3fc;">WebGL unavailable (${esc(err?.message || 'error')})</div>`;
  }

  function applyMode(key) {
    const m = MODES[key] || MODES.all;
    setText(lblEl, m.lbl);
    setText(chipEl, m.chip);
    setText(hudPill, m.hud);
    setText(codeEl, m.code);
    setText(sampleEl, m.sample);
    setText(noteEl, m.note);
    setText(outEl, m.out);
    factory?.setMode({ focus: m.focus, crate: m.crate });
  }

  function switchTab(tab) {
    tabBtns.forEach((t) => t.classList.toggle('is-active', t.dataset.etlTab === tab));
    if (rowEtl) rowEtl.style.display = tab === 'etl' ? 'flex' : 'none';
    if (rowFmt) rowFmt.style.display = tab === 'formats' ? 'flex' : 'none';
    if (rowClean) rowClean.style.display = tab === 'clean' ? 'flex' : 'none';
    if (rowCase) rowCase.style.display = tab === 'case' ? 'flex' : 'none';
    const defKey = tab === 'formats' ? 'csv' : (tab === 'clean' ? 'nan' : (tab === 'case' ? 'case_ext' : 'all'));
    const defBtn = btns.find((b) => b.dataset.etl === defKey);
    if (defBtn) setActive(btns, defBtn);
    applyMode(defKey);
  }

  tabBtns.forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.etlTab)));
  btns.forEach((b) => b.addEventListener('click', () => { setActive(btns, b); applyMode(b.dataset.etl); }));
  camBtn?.addEventListener('click', () => factory?.resetCam());
  switchTab('etl');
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
/* ==================== EP 21: PY'S LIVE CODING ARCADE (MONACO IDE) ==================== */
let monacoLoadPromise = null;
function loadMonacoEditor() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.monaco?.editor) return Promise.resolve(window.monaco);
  if (monacoLoadPromise) return monacoLoadPromise;
  monacoLoadPromise = new Promise((resolve) => {
    const CDN = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs';
    const fail = () => resolve(null);
    const initAmd = () => {
      try {
        window.MonacoEnvironment = {
          getWorkerUrl: () => {
            const code = `self.MonacoEnvironment={baseUrl:'${CDN}/..'};importScripts('${CDN}/base/worker/workerMain.js');`;
            return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
          },
        };
        window.require.config({ paths: { vs: CDN } });
        window.require(['vs/editor/editor.main'], () => resolve(window.monaco || null), fail);
      } catch { fail(); }
    };
    if (window.require?.config) { initAmd(); return; }
    const s = document.createElement('script');
    s.src = `${CDN}/loader.js`;
    s.async = true;
    s.onload = initAmd;
    s.onerror = fail;
    document.head?.appendChild(s);
    setTimeout(() => { if (!window.monaco?.editor) fail(); }, 9000);
  });
  return monacoLoadPromise;
}

let pyodideLoadPromise = null;
function loadPyodideEngine(onStatus) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.__codevillePyodide) return Promise.resolve(window.__codevillePyodide);
  if (pyodideLoadPromise) return pyodideLoadPromise;
  const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';
  pyodideLoadPromise = new Promise((resolve) => {
    onStatus?.('Downloading Full Python 3 (Pyodide WASM)… first run only (~10 MB)');
    const init = async () => {
      try {
        const py = await window.loadPyodide({ indexURL: CDN });
        window.__codevillePyodide = py;
        resolve(py);
      } catch {
        pyodideLoadPromise = null;
        resolve(null);
      }
    };
    if (typeof window.loadPyodide === 'function') { init(); return; }
    const s = document.createElement('script');
    s.src = `${CDN}pyodide.js`;
    s.async = true;
    s.onload = init;
    s.onerror = () => { pyodideLoadPromise = null; resolve(null); };
    document.head?.appendChild(s);
  });
  return pyodideLoadPromise;
}

const CUSTOM_STORAGE_KEY = 'mypython_custom_scripts_v1';
const DEFAULT_SCRATCH = `# Write your own Python 3 script here!\n# Tip: Switch to "Full Python 3 (Pyodide)" above for math, json, re, f-strings & more.\n\nname = "Coder"\nscores = [85, 92, 78, 96]\navg = sum(scores) / len(scores)\nprint("Hello,", name)\nprint("Scores:", scores)\nprint("Average:", avg)\n`;

function loadCustomScripts() {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CUSTOM_STORAGE_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) return parsed;
  } catch {}
  return { 'scratch.py': DEFAULT_SCRATCH };
}

function saveCustomScripts(map) {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

function initPlayground(el) {
  const monacoHost = el.querySelector('#mp-pg-monaco');
  const editor = el.querySelector('#mp-pg-editor');
  const shell = el.querySelector('#mp-pg-shell');
  const runBtn = el.querySelector('#mp-pg-run');
  const newBtn = el.querySelector('#mp-pg-new');
  const dlBtn = el.querySelector('#mp-pg-dl');
  const copyBtn = el.querySelector('#mp-pg-copy');
  const resetBtn = el.querySelector('#mp-pg-reset');
  const clearBtn = el.querySelector('#mp-pg-clear');
  const runtimeSel = el.querySelector('#mp-pg-runtime');
  const customList = el.querySelector('#mp-pg-custom-list');
  const fileEl = el.querySelector('#mp-pg-file');
  const progEl = el.querySelector('#mp-pg-progress');
  const engineEl = el.querySelector('#mp-pg-engine');
  const savedEl = el.querySelector('#mp-pg-saved');
  const cursorEl = el.querySelector('#mp-pg-cursor');
  const termLbl = el.querySelector('#mp-pg-term-lbl');
  const preBtns = [...el.querySelectorAll('[data-mp-pre]')];
  const missions = [...el.querySelectorAll('[data-pm]')];
  if (!editor || !shell || !runBtn) return;

  const FILE_NAMES = {
    shopping: 'lab5_shop.py',
    words: 'lab11_words.py',
    except: 'lab12_try.py',
    vehicle: 'lab13_oop.py',
    analyzer: 'lab14_text.py',
    cleanfiles: 'lab16_comp.py',
  };
  let customScripts = loadCustomScripts();
  let curPreset = 'shopping';
  let curCustom = null;
  let monacoEd = null;
  let disposed = false;

  const activeFileName = () => curCustom || FILE_NAMES[curPreset] || 'lab.py';
  const getCode = () => (monacoEd ? monacoEd.getValue() : editor.value);
  const setCode = (val) => {
    editor.value = val;
    if (monacoEd && monacoEd.getValue() !== val) monacoEd.setValue(val);
  };

  function persistIfCustom() {
    if (!curCustom) return;
    customScripts[curCustom] = getCode();
    saveCustomScripts(customScripts);
    setText(savedEl, 'Saved ✓');
    setTimeout(() => { if (!disposed) setText(savedEl, ''); }, 900);
  }

  function renderCustomList() {
    if (!customList) return;
    const names = Object.keys(customScripts);
    customList.innerHTML = names.map((name) => {
      const act = curCustom === name ? 'is-active' : '';
      return `<div style="display:flex; gap:3px; align-items:center;">
        <button type="button" class="ui-btn ${act}" data-mp-custom="${esc(name)}" style="flex:1; min-width:0; justify-content:flex-start; font-size:0.63rem; padding:5px 7px; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">📝 ${esc(name)}</button>
        ${names.length > 1 ? `<button type="button" class="mono" data-mp-del="${esc(name)}" title="Delete ${esc(name)}" style="background:transparent; border:0; color:#94a3b8; cursor:pointer; font-size:0.75rem; padding:2px 4px;">×</button>` : ''}
      </div>`;
    }).join('');
    customList.querySelectorAll('[data-mp-custom]').forEach((b) => {
      b.addEventListener('click', () => openCustom(b.dataset.mpCustom));
    });
    customList.querySelectorAll('[data-mp-del]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const victim = b.dataset.mpDel;
        delete customScripts[victim];
        saveCustomScripts(customScripts);
        if (curCustom === victim) {
          const fallback = Object.keys(customScripts)[0];
          if (fallback) openCustom(fallback);
        } else renderCustomList();
      });
    });
  }

  function openCustom(name) {
    if (!(name in customScripts)) return;
    curCustom = name;
    preBtns.forEach((b) => b.classList.remove('is-active'));
    setCode(customScripts[name]);
    setText(fileEl, `📝 ${name}`);
    renderCustomList();
    showReady(name);
  }

  function markMissions(src) {
    const checks = {
      list: /\[.*\]|\.append\(|\.extend\(/.test(src),
      func: /\bdef\s+\w+\s*\(/.test(src),
      exc: /\btry\s*:/.test(src) && /\bexcept\b/.test(src),
      oop: /\bclass\s+\w+/.test(src),
      ta: /replace\(|lower\(|freqAll|freqOf/.test(src),
      comp: /\[\s*.+\s+for\s+\w+\s+in\s+.+\]/.test(src),
    };
    let done = 0;
    missions.forEach((m) => {
      if (checks[m.dataset.pm]) m.classList.add('is-done');
      const isDone = m.classList.contains('is-done');
      if (isDone) done++;
      const badge = m.querySelector?.('.mp-badge');
      if (badge) { badge.textContent = isDone ? '✓' : '○'; badge.style.color = isDone ? '#4ade80' : '#64748b'; }
    });
    setText(progEl, `${done} / ${missions.length} badges`);
  }

  const showReady = (label) => {
    shell.innerHTML = `<span style="color:#64748b;">Loaded ${esc(label)} — edit freely and press <strong style="color:#4ade80;">▶ Run Code</strong> or <strong style="color:#e2e8f0;">Ctrl+Enter</strong>.</span>`;
  };

  async function execute() {
    const src = getCode();
    persistIfCustom();
    const fname = activeFileName();
    const engine = runtimeSel?.value || 'offline';

    if (engine === 'pyodide') {
      shell.innerHTML = `<span style="color:#38bdf8;">&gt;&gt;&gt; %Run ${esc(fname)} (Full Python 3 · Pyodide)</span>\n<span style="color:#facc15;">Starting Python 3 WebAssembly runtime…</span>`;
      const py = await loadPyodideEngine((msg) => {
        shell.innerHTML = `<span style="color:#38bdf8;">&gt;&gt;&gt; %Run ${esc(fname)}</span>\n<span style="color:#facc15;">${esc(msg)}</span>`;
      });
      if (!py) {
        shell.innerHTML = `<span style="color:#fca5a5;">Could not load Pyodide (offline/blocked CDN). Switching to Fast Offline sandbox…</span>`;
        if (runtimeSel) runtimeSel.value = 'offline';
      } else {
        const t0 = performance.now();
        const lines = [`<span style="color:#38bdf8;">&gt;&gt;&gt; %Run ${esc(fname)} (CPython WASM)</span>`];
        let hadErr = false;
        try {
          py.globals.set('__user_code__', src);
          const out = await py.runPythonAsync(`
import sys, io, builtins, traceback
_buf_out, _buf_err = io.StringIO(), io.StringIO()
_orig_out, _orig_err, _orig_in = sys.stdout, sys.stderr, builtins.input
sys.stdout, sys.stderr = _buf_out, _buf_err
try:
    exec(compile(__user_code__, "${fname.replace(/"/g, '')}", "exec"), {"__name__": "__main__"})
except Exception:
    traceback.print_exc(file=_buf_err)
finally:
    sys.stdout, sys.stderr, builtins.input = _orig_out, _orig_err, _orig_in
(_buf_out.getvalue(), _buf_err.getvalue())
`);
          const [stdoutStr, stderrStr] = out.toJs();
          out.destroy?.();
          if (stdoutStr) stdoutStr.split(/\r?\n/).filter((l, i, a) => i < a.length - 1 || l !== '').forEach((l) => lines.push(`<span style="color:#86efac;">${esc(l)}</span>`));
          if (stderrStr) { hadErr = true; stderrStr.split(/\r?\n/).forEach((l) => lines.push(`<span style="color:#fca5a5;">${esc(l)}</span>`)); }
          if (!stdoutStr && !stderrStr) lines.push('<span style="color:#94a3b8;">(no output)</span>');
        } catch (err) {
          hadErr = true;
          lines.push(`<span style="color:#fca5a5;">${esc(err?.message || String(err))}</span>`);
        }
        lines.push(`<span style="color:#64748b;">&gt;&gt;&gt; Done (${(performance.now() - t0).toFixed(1)} ms)</span>`);
        shell.innerHTML = lines.join('\n');
        if (!hadErr) markMissions(src);
        return;
      }
    }

    const res = runPy(src);
    const lines = [`<span style="color:#38bdf8;">&gt;&gt;&gt; %Run ${esc(fname)}</span>`];
    res.stdout.forEach((l) => lines.push(`<span style="color:#86efac;">${esc(l)}</span>`));
    res.errors.forEach((e) => lines.push(`<span style="color:#fca5a5;">${esc(e)}</span>`));
    if (!res.stdout.length && !res.errors.length) lines.push('<span style="color:#94a3b8;">(no output)</span>');
    lines.push(`<span style="color:#64748b;">&gt;&gt;&gt; Done (${res.elapsedMs.toFixed(1)} ms)</span>`);
    shell.innerHTML = lines.join('\n');
    if (!res.errors.length) markMissions(src);
  }

  preBtns.forEach((btn) => btn.addEventListener('click', () => {
    const key = btn.dataset.mpPre;
    if (LAB_PRESETS[key]) {
      curCustom = null;
      curPreset = key;
      setActive(preBtns, btn);
      renderCustomList();
      setCode(LAB_PRESETS[key]);
      setText(fileEl, `🐍 ${FILE_NAMES[key] || 'lab.py'}`);
      showReady(FILE_NAMES[key] || btn.textContent.trim());
    }
  }));

  newBtn?.addEventListener('click', () => {
    const suggested = `script_${Object.keys(customScripts).length + 1}.py`;
    let name = (typeof window !== 'undefined' && typeof window.prompt === 'function')
      ? window.prompt('New Python script filename:', suggested)
      : suggested;
    if (!name) return;
    name = name.trim().replace(/[^a-zA-Z0-9_.-]/g, '_');
    if (!name.endsWith('.py')) name += '.py';
    if (!(name in customScripts)) {
      customScripts[name] = `# ${name}\nprint("Hello from ${name}!")\n`;
      saveCustomScripts(customScripts);
    }
    openCustom(name);
  });

  dlBtn?.addEventListener('click', () => {
    const blob = new Blob([getCode()], { type: 'text/x-python' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = activeFileName();
    a.click?.();
    setTimeout(() => URL.revokeObjectURL?.(a.href), 1000);
  });

  runtimeSel?.addEventListener('change', () => {
    const isPy = runtimeSel.value === 'pyodide';
    if (termLbl) termLbl.innerHTML = isPy
      ? '<strong style="color:#4ade80;">TERMINAL</strong> · Full Python 3 (Pyodide WASM)'
      : '<strong style="color:#38bdf8;">TERMINAL</strong> · Python 3 (Fast Offline Sandbox)';
  });

  runBtn.addEventListener('click', execute);
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(getCode()).catch(() => {});
    const prev = copyBtn.textContent;
    copyBtn.textContent = '✓ Copied';
    setTimeout(() => { copyBtn.textContent = prev; }, 900);
  });
  resetBtn?.addEventListener('click', () => {
    if (curCustom) {
      setCode(DEFAULT_SCRATCH);
      persistIfCustom();
      showReady(curCustom);
    } else {
      setCode(LAB_PRESETS[curPreset] || LAB_PRESETS.shopping);
      showReady(FILE_NAMES[curPreset] || 'lab.py');
    }
  });
  clearBtn?.addEventListener('click', () => {
    shell.innerHTML = '<span style="color:#64748b;">Terminal cleared.</span>';
  });

  editor.addEventListener('input', persistIfCustom);
  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); execute(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const s = editor.selectionStart, end = editor.selectionEnd;
      editor.value = editor.value.slice(0, s) + '    ' + editor.value.slice(end);
      editor.selectionStart = editor.selectionEnd = s + 4;
      persistIfCustom();
    }
  });

  renderCustomList();
  setCode(LAB_PRESETS.shopping);
  setText(fileEl, '🐍 lab5_shop.py');
  preBtns[0]?.classList.add('is-active');
  showReady('lab5_shop.py');

  // Upgrade seamlessly to real VS Code Monaco Editor!
  addCleanup(() => { disposed = true; try { monacoEd?.dispose(); } catch {} });
  if (monacoHost) {
    loadMonacoEditor().then((monaco) => {
      if (disposed || !monaco?.editor) {
        setText(engineEl, '● Fallback Editor (offline)');
        return;
      }
      try {
        monaco.editor.defineTheme('codeville-dark', {
          base: 'vs-dark',
          inherit: true,
          rules: [],
          colors: {
            'editor.background': '#0d1424',
            'editor.lineHighlightBackground': '#162036',
            'editorGutter.background': '#0a101d',
          },
        });
        monacoEd = monaco.editor.create(monacoHost, {
          value: editor.value,
          language: 'python',
          theme: 'codeville-dark',
          automaticLayout: true,
          fontSize: 13,
          lineHeight: 20,
          fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
          tabSize: 4,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          roundedSelection: true,
          bracketPairColorization: { enabled: true },
          padding: { top: 10, bottom: 10 },
          renderLineHighlight: 'all',
        });
        monacoEd.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, execute);
        monacoEd.onDidChangeModelContent(() => persistIfCustom());
        monacoEd.onDidChangeCursorPosition((e) => {
          setText(cursorEl, `Ln ${e.position.lineNumber}, Col ${e.position.column}`);
        });
        editor.style.display = 'none';
        setText(engineEl, '● Monaco Editor (VS Code)');
      } catch {
        setText(engineEl, '● Fallback Editor');
      }
    });
  }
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
  initStringsRegex(slideEl, router);
  initListsTuples(slideEl, router);
  initDictsSets(slideEl, router);
  initConditions(slideEl, router);
  initLoops(slideEl, router);
  initFunctions(slideEl, router);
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
