import { ROADMAP, SELF_CHECK_QUIZ } from '../data/ed.data.js';
import { prepCanvas, drawTrace, drawZeroLine, drawLabel, startAnim } from './lab-engine.js';
import { parseInBase, conversionSteps, signedReps, binaryToGray, solveKMap } from './digital-engine.js';

const setText = (el, t) => { if (el) el.textContent = t; };
const setHtml = (el, h) => { if (el) el.innerHTML = h; };

export function initDigitalSlide(slide, root, router, { onToast, addCleanup }) {
  /* ---- 22: Number Systems, Complements & Binary Math ---- */
  if (slide.id === '22-num-systems') {
    const baseEl = root.querySelector('#ns-base'), inEl = root.querySelector('#ns-in');
    const svalEl = root.querySelector('#ns-sval');
    const bmA = root.querySelector('#bm-a'), bmB = root.querySelector('#bm-b'), bmOp = root.querySelector('#bm-op');
    const renderConv = () => {
      const val = parseInBase(inEl?.value, parseInt(baseEl?.value || '10', 10));
      if (!Number.isFinite(val)) {
        ['#ns-dec', '#ns-bin', '#ns-oct', '#ns-hex'].forEach((id) => setText(root.querySelector(id), 'ERR'));
        setText(root.querySelector('#ns-steps'), 'Enter a valid integer for the selected base.');
        return;
      }
      setText(root.querySelector('#ns-dec'), String(val));
      setText(root.querySelector('#ns-bin'), val.toString(2));
      setText(root.querySelector('#ns-oct'), val.toString(8));
      setText(root.querySelector('#ns-hex'), val.toString(16).toUpperCase());
      setText(root.querySelector('#ns-steps'), conversionSteps(val, 2).join('\n'));
    };
    const renderSigned = () => {
      const v = parseInt(svalEl?.value || '-25', 10);
      const r = signedReps(v, 8);
      setText(root.querySelector('#ns-svv'), String(r.clamped));
      setText(root.querySelector('#ns-sm'), r.signMag);
      setText(root.querySelector('#ns-1c'), r.ones);
      setText(root.querySelector('#ns-2c'), r.twos);
    };
    const renderMath = () => {
      const a = parseInBase(bmA?.value, 2), b = parseInBase(bmB?.value, 2), op = bmOp?.value || '+';
      if (!Number.isFinite(a) || !Number.isFinite(b)) { setText(root.querySelector('#bm-out'), 'Invalid binary!'); return; }
      let res = 0;
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*') res = a * b;
      else res = b === 0 ? NaN : Math.floor(a / b);
      setText(root.querySelector('#bm-out'), Number.isFinite(res) ? `Result: ${(res < 0 ? '-' : '') + Math.abs(res).toString(2)} (${res})` : 'Divide by 0!');
    };
    [baseEl, inEl].forEach((e) => e?.addEventListener('input', renderConv));
    svalEl?.addEventListener('input', renderSigned);
    [bmA, bmB, bmOp].forEach((e) => e?.addEventListener('input', renderMath));
    renderConv(); renderSigned(); renderMath();
    return true;
  }

  /* ---- 23: Logic Gates & De Morgan ---- */
  if (slide.id === '23-gates-bool') {
    let gate = 'AND', A = 0, B = 0;
    const fn = {
      AND: (a, b) => a & b, OR: (a, b) => a | b, NOT: (a) => a ^ 1,
      NAND: (a, b) => (a & b) ^ 1, NOR: (a, b) => (a | b) ^ 1,
      XOR: (a, b) => a ^ b, XNOR: (a, b) => (a ^ b) ^ 1,
    };
    const eq = {
      AND: 'Y = A · B', OR: 'Y = A + B', NOT: "Y = A'",
      NAND: "Y = (A · B)'", NOR: "Y = (A + B)'", XOR: 'Y = A ⊕ B', XNOR: 'Y = (A ⊕ B)\'',
    };
    const render = () => {
      const y = fn[gate](A, B);
      const bA = root.querySelector('#g-a'), bB = root.querySelector('#g-b'), lY = root.querySelector('#g-y');
      setText(bA, String(A)); bA?.classList.toggle('is-on', A === 1);
      setText(bB, String(B)); bB?.classList.toggle('is-on', B === 1);
      setText(lY, String(y)); lY?.classList.toggle('is-on', y === 1);
      setText(root.querySelector('#g-eq'), eq[gate]);
    };
    root.querySelectorAll('[data-gate]').forEach((b) => b.addEventListener('click', () => {
      gate = b.dataset.gate; root.querySelectorAll('[data-gate]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    root.querySelector('#g-a')?.addEventListener('click', () => { A ^= 1; render(); });
    root.querySelector('#g-b')?.addEventListener('click', () => { B ^= 1; render(); });
    const tb = root.querySelector('#dm-tbl tbody');
    if (tb) {
      tb.innerHTML = [[0,0],[0,1],[1,0],[1,1]].map(([a,b]) => `<tr><td>${a}</td><td>${b}</td><td>${(a&b)^1}</td><td>${(a^1)|(b^1)}</td><td>${(a|b)^1}</td><td>${(a^1)&(b^1)}</td></tr>`).join('');
    }
    render();
    return true;
  }

  /* ---- 24: K-Map & Quine-McCluskey ---- */
  if (slide.id === '24-kmap-qm') {
    let nVars = 4;
    let states = Array(16).fill(0);
    const loadPreset = () => {
      states = Array(1 << nVars).fill(0);
      if (nVars === 2) [1, 2, 3].forEach((i) => { states[i] = i === 2 ? 2 : 1; });
      else if (nVars === 3) [0, 2, 5, 7].forEach((i) => { states[i] = 1; });
      else { [0, 2, 5, 7, 8, 10, 13, 15].forEach((i) => { states[i] = 1; }); states[14] = 2; }
    };
    const render = () => {
      setText(root.querySelector('#km-chip'), `${nVars}-VAR K-MAP`);
      const wrap = root.querySelector('#kmap-wrap');
      if (wrap) {
        const gray2 = [0, 1, 3, 2];
        const rows = nVars === 2 ? [0, 1] : (nVars === 3 ? [0, 1] : gray2);
        const cols = nVars === 2 ? [0, 1] : gray2;
        const rLbls = nVars === 2 ? ['0', '1'] : (nVars === 3 ? ['0', '1'] : ['00', '01', '11', '10']);
        const cLbls = nVars === 2 ? ['0', '1'] : ['00', '01', '11', '10'];
        const corner = nVars === 2 ? 'A\\B' : (nVars === 3 ? 'A\\BC' : 'AB\\CD');
        let html = `<div class="kmap-grid" style="grid-template-columns:46px repeat(${cols.length},54px);">`;
        html += `<div class="kmap-hdr">${corner}</div>` + cLbls.map((c) => `<div class="kmap-hdr">${c}</div>`).join('');
        rows.forEach((r, ri) => {
          html += `<div class="kmap-hdr">${rLbls[ri]}</div>`;
          cols.forEach((c) => {
            const idx = nVars === 2 ? (r << 1) | c : (r << 2) | c;
            const v = states[idx];
            html += `<button type="button" class="kmap-cell ${v===1?'is-one':(v===2?'is-dc':'')}" data-km="${idx}"><span>${v===2?'X':v}</span><small>m${idx}</small></button>`;
          });
        });
        html += '</div>';
        wrap.innerHTML = html;
        wrap.querySelectorAll('[data-km]').forEach((b) => b.addEventListener('click', () => {
          const i = parseInt(b.dataset.km, 10);
          states[i] = (states[i] + 1) % 3;
          render();
        }));
      }
      const res = solveKMap(states, nVars);
      setText(root.querySelector('#km-sop'), `F = ${res.sopExpr}`);
      setText(root.querySelector('#km-mterms'), `Σm(${res.minterms.join(', ')}) + d(${res.dontCares.join(', ')})`);
      setText(root.querySelector('#km-pos'), `F = ${res.posExpr}`);
      setText(root.querySelector('#km-Mterms'), `ΠM(${res.maxterms.join(', ')})`);
      setText(root.querySelector('#km-qm'), res.qmRounds.join('\n') || 'Add minterms to see rounds.');
    };
    root.querySelectorAll('[data-kvar]').forEach((b) => b.addEventListener('click', () => {
      nVars = parseInt(b.dataset.kvar, 10);
      root.querySelectorAll('[data-kvar]').forEach((x) => x.classList.toggle('is-active', x === b));
      loadPreset(); render();
    }));
    root.querySelector('#km-preset')?.addEventListener('click', () => { loadPreset(); render(); });
    root.querySelector('#km-clear')?.addEventListener('click', () => { states = Array(1 << nVars).fill(0); render(); });
    loadPreset(); render();
    return true;
  }

  /* ---- 25: Adders, Multipliers & Comparator ---- */
  if (slide.id === '25-arith-comp') {
    let a = 5, b = 3;
    const render = () => {
      const mkBits = (id, val, setter) => {
        const el = root.querySelector(id); if (!el) return;
        el.innerHTML = [3,2,1,0].map((bit) => `<button type="button" class="bit-btn ${(val>>bit)&1?'is-on':''}" data-b="${bit}">${(val>>bit)&1}</button>`).join('');
        el.querySelectorAll('[data-b]').forEach((btn) => btn.addEventListener('click', () => { setter(1 << parseInt(btn.dataset.b, 10)); render(); }));
      };
      mkBits('#alu-a', a, (m) => { a ^= m; });
      mkBits('#alu-b', b, (m) => { b ^= m; });
      setText(root.querySelector('#alu-ad'), `(${a})`);
      setText(root.querySelector('#alu-bd'), `(${b})`);
      const sum = a + b;
      setText(root.querySelector('#alu-sum'), `Sum = ${sum.toString(2).padStart(5, '0')} (${sum})`);
      setText(root.querySelector('#alu-cin'), `Carry Out = ${sum > 15 ? 1 : 0}`);
      root.querySelector('#cmp-gt')?.classList.toggle('is-on', a > b);
      root.querySelector('#cmp-eq')?.classList.toggle('is-on', a === b);
      root.querySelector('#cmp-lt')?.classList.toggle('is-on', a < b);
      const ab = a.toString(2).padStart(4, '0');
      const lines = [0,1,2,3].map((k) => `  ${((b>>k)&1 ? ab : '0000')}${'0'.repeat(k)}`.padStart(10, ' '));
      setText(root.querySelector('#alu-mul'), `${ab.padStart(10,' ')}\n× ${b.toString(2).padStart(4,'0').padStart(8,' ')}\n----------\n${lines.join('\n')}\n----------\n${(a*b).toString(2).padStart(8,'0').padStart(10,' ')} (${a*b})`);
    };
    render();
    return true;
  }

  /* ---- 26: Decoder, Encoder, MUX, DEMUX & Codes ---- */
  if (slide.id === '26-mux-demux') {
    let mx = 'mux', sel = 1, ins = [1, 0, 1, 0], binVal = 5;
    const DESC = {
      mux: '<strong>4:1 MUX:</strong> Select lines <code>S1 S0</code> connect one input <code>I0–I3</code> to output <code>Y</code>!',
      demux: '<strong>1:4 DEMUX:</strong> Routes a single serial bit onto the selected output line <code>Y0–Y3</code>.',
      dec: '<strong>2→4 Decoder:</strong> Activates exactly 1 of 4 output lines matching binary <code>S1 S0</code>.',
      penc: '<strong>4→2 Priority Encoder:</strong> Highest active input bit wins and encodes its binary index!',
      code: '<strong>Code Converter:</strong> Binary ↔ Gray (single-bit step, glitch-free encoders) & BCD digits.',
    };
    const render = () => {
      setHtml(root.querySelector('#mx-desc'), DESC[mx]);
      const p = root.querySelector('#mx-panel'); if (!p) return;
      if (mx === 'mux' || mx === 'penc') {
        const y = mx === 'mux' ? ins[sel] : [3,2,1,0].find((k) => ins[k]) ?? -1;
        p.innerHTML = `<div class="bit-row">${ins.map((v,i) => `<button class="bit-btn ${v?'is-on':''}" data-mi="${i}">I${i}:${v}</button>`).join('')}</div>`
          + (mx === 'mux' ? `<div class="btn-row" style="margin-top:10px;"><span class="mono" style="color:#94a3b8;font-size:0.7rem;">Select:</span>${[0,1,2,3].map((k)=>`<button class="arc-btn is-sm ${sel===k?'is-active':''}" data-ms="${k}">S=${k.toString(2).padStart(2,'0')}</button>`).join('')}</div><p class="mono" style="color:#86efac;margin-top:10px;">Y = I${sel} = <strong>${y}</strong></p>`
            : `<p class="mono" style="color:#fde047;margin-top:10px;">Highest Active: <strong>${y < 0 ? 'NONE (Valid=0)' : `I${y} → ${y.toString(2).padStart(2,'0')} (Valid=1)`}</strong></p>`);
        p.querySelectorAll('[data-mi]').forEach((b) => b.addEventListener('click', () => { ins[parseInt(b.dataset.mi,10)] ^= 1; render(); }));
        p.querySelectorAll('[data-ms]').forEach((b) => b.addEventListener('click', () => { sel = parseInt(b.dataset.ms,10); render(); }));
      } else if (mx === 'demux' || mx === 'dec') {
        p.innerHTML = `<div class="btn-row">${[0,1,2,3].map((k)=>`<button class="arc-btn is-sm ${sel===k?'is-active':''}" data-ms="${k}">Addr=${k.toString(2).padStart(2,'0')}</button>`).join('')}</div><div class="led-row" style="margin-top:12px;">${[0,1,2,3].map((k)=>`<span class="led-pill ${k===sel?'is-on':''}">Y${k}=${k===sel?1:0}</span>`).join('')}</div>`;
        p.querySelectorAll('[data-ms]').forEach((b) => b.addEventListener('click', () => { sel = parseInt(b.dataset.ms,10); render(); }));
      } else {
        p.innerHTML = `<div class="stim-grp"><span class="stim-lbl" style="color:#fff;">Binary 0–15</span><input id="cd-val" type="range" class="arc-range" min="0" max="15" value="${binVal}"><span class="stim-val">${binVal}</span></div><p class="mono" style="color:#7dd3fc;margin-top:10px;line-height:1.8;">Binary : <strong>${binVal.toString(2).padStart(4,'0')}</strong><br>Gray   : <strong>${binaryToGray(binVal,4)}</strong><br>BCD    : <strong>${String(binVal).padStart(2,'0').split('').map((d)=>parseInt(d,10).toString(2).padStart(4,'0')).join(' ')}</strong></p>`;
        p.querySelector('#cd-val')?.addEventListener('input', (e) => { binVal = parseInt(e.target.value, 10); render(); });
      }
    };
    root.querySelectorAll('[data-mx]').forEach((b) => b.addEventListener('click', () => {
      mx = b.dataset.mx; root.querySelectorAll('[data-mx]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    render();
    return true;
  }

  /* ---- 27: Parity Generator & Checker ---- */
  if (slide.id === '27-parity') {
    let mode = 'even', tx = [1, 0, 1, 0], noise = [0, 0, 0, 0, 0];
    const render = () => {
      const ones = tx.reduce((s, x) => s + x, 0);
      const pBit = mode === 'even' ? (ones % 2) : (ones % 2 === 0 ? 1 : 0);
      const frame = [...tx, pBit];
      const txEl = root.querySelector('#par-tx');
      if (txEl) {
        txEl.innerHTML = tx.map((b, i) => `<button class="bit-btn ${b?'is-on':''}" data-pt="${i}">${b}</button>`).join('');
        txEl.querySelectorAll('[data-pt]').forEach((btn) => btn.addEventListener('click', () => { tx[parseInt(btn.dataset.pt, 10)] ^= 1; render(); }));
      }
      setText(root.querySelector('#par-bit'), String(pBit));
      const rx = frame.map((b, i) => b ^ noise[i]);
      const rxEl = root.querySelector('#par-rx');
      if (rxEl) rxEl.innerHTML = rx.map((b, i) => `<span class="bit-btn ${noise[i]?'is-err':(b?'is-on':'')}" style="cursor:default;display:grid;place-items:center;">${b}</span>`).join('');
      const rxOnes = rx.reduce((s, x) => s + x, 0);
      const ok = mode === 'even' ? (rxOnes % 2 === 0) : (rxOnes % 2 === 1);
      const flips = noise.reduce((s, x) => s + x, 0);
      setText(root.querySelector('#par-status'), ok ? (flips === 2 ? '⚠ FOOLED! (2 flips look valid!)' : '✓ CLEAN FRAME (0 errors)') : '✕ ERROR DETECTED! (Parity Fail)');
      setText(root.querySelector('#par-exp'), `Received ${rxOnes} ones (${flips} wire flip${flips===1?'':'s'}).`);
    };
    root.querySelectorAll('[data-par]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.par; root.querySelectorAll('[data-par]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    root.querySelector('#par-flip1')?.addEventListener('click', () => { noise = [0,0,0,0,0]; noise[Math.floor(Math.random()*5)] = 1; render(); });
    root.querySelector('#par-flip2')?.addEventListener('click', () => { noise = [1,0,0,1,0]; render(); });
    root.querySelector('#par-rst')?.addEventListener('click', () => { noise = [0,0,0,0,0]; render(); });
    render();
    return true;
  }

  /* ---- 28: Latches & Flip-Flops ---- */
  if (slide.id === '28-latches-ff') {
    let ff = 'sr', q = 0, a = 0, b = 0;
    const TBL = {
      sr: [['0','0','Hold (Q)'],['0','1','0 (Reset)'],['1','0','1 (Set)'],['1','1','INVALID!']],
      d: [['0','—','0 (Reset)'],['1','—','1 (Set)']],
      jk: [['0','0','Hold (Q)'],['0','1','0 (Reset)'],['1','0','1 (Set)'],['1','1',"Toggle (Q')"]],
      t: [['0','—','Hold (Q)'],['1','—',"Toggle (Q')"]],
      ms: [['0','0','Hold (Q)'],['0','1','0 (Reset)'],['1','0','1 (Set)'],['1','1',"Safe Toggle!"]],
    };
    const render = () => {
      const inp = root.querySelector('#ff-inputs');
      const lblA = ff === 'd' ? 'D' : (ff === 't' ? 'T' : (ff === 'sr' ? 'S' : 'J'));
      const lblB = ff === 'sr' ? 'R' : 'K';
      const two = ff === 'sr' || ff === 'jk' || ff === 'ms';
      if (inp) {
        inp.innerHTML = `<button class="bit-btn ${a?'is-on':''}" id="ff-a">${lblA}=${a}</button>` + (two ? `<button class="bit-btn ${b?'is-on':''}" id="ff-b">${lblB}=${b}</button>` : '');
        inp.querySelector('#ff-a')?.addEventListener('click', () => { a ^= 1; render(); });
        inp.querySelector('#ff-b')?.addEventListener('click', () => { b ^= 1; render(); });
      }
      const lQ = root.querySelector('#ff-q'), lQb = root.querySelector('#ff-qb');
      setText(lQ, String(q)); lQ?.classList.toggle('is-on', q === 1);
      setText(lQb, String(q ^ 1)); lQb?.classList.toggle('is-on', (q ^ 1) === 1);
      const th = root.querySelector('#ff-tbl thead'), tb = root.querySelector('#ff-tbl tbody');
      if (th) th.innerHTML = `<tr><th>${lblA}</th><th>${two?lblB:'—'}</th><th>Q(next)</th></tr>`;
      if (tb) tb.innerHTML = TBL[ff].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
    };
    root.querySelector('#ff-clk')?.addEventListener('click', () => {
      let note = 'Clocked!';
      if (ff === 'd') q = a;
      else if (ff === 't') { if (a) q ^= 1; }
      else if (ff === 'sr') { if (a && b) note = '⚠ INVALID SR=11!'; else if (a) q = 1; else if (b) q = 0; }
      else { if (a && b) { q ^= 1; note = 'Toggled!'; } else if (a) q = 1; else if (b) q = 0; }
      setText(root.querySelector('#ff-note'), note); render();
    });
    root.querySelectorAll('[data-ff]').forEach((btn) => btn.addEventListener('click', () => {
      ff = btn.dataset.ff; root.querySelectorAll('[data-ff]').forEach((x) => x.classList.toggle('is-active', x === btn)); render();
    }));
    render();
    return true;
  }

  /* ---- 29: Counters & Timing Diagram ---- */
  if (slide.id === '29-counters') {
    const cvs = root.querySelector('#cnt-canvas');
    let mode = 'async', count = 0, hist = [0], timer = null;
    const render = () => {
      setText(root.querySelector('#cnt-chip'), mode === 'async' ? 'ASYNC RIPPLE (SKEW VISIBLE)' : 'SYNCHRONOUS (ALIGNED)');
      setText(root.querySelector('#cnt-val'), `COUNT: ${count} (${count.toString(2).padStart(4, '0')})`);
      const leds = root.querySelector('#cnt-leds');
      if (leds) leds.innerHTML = [3,2,1,0].map((b) => `<span class="led-pill ${(count>>b)&1?'is-on':''}">Q${b}=${(count>>b)&1}</span>`).join('');
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const rows = ['CLK', 'Q0', 'Q1', 'Q2', 'Q3'];
      const rh = (h - 24) / 5;
      const stepW = Math.min(36, (w - 60) / Math.max(8, hist.length));
      rows.forEach((lbl, ri) => {
        const baseY = 16 + (ri + 1) * rh - 8;
        drawLabel(ctx, lbl, 10, baseY - 4, '#cbd5e1', 'left', 9);
        const pts = [];
        hist.forEach((val, idx) => {
          const lag = mode === 'async' && ri > 0 ? (ri - 1) * 4 : 0;
          const x0 = 44 + idx * stepW + lag, x1 = 44 + (idx + 1) * stepW + lag;
          if (ri === 0) {
            pts.push([x0, baseY], [x0, baseY - 14], [x0 + stepW / 2, baseY - 14], [x0 + stepW / 2, baseY], [x1, baseY]);
          } else {
            const bit = (val >> (ri - 1)) & 1;
            const y = bit ? baseY - 14 : baseY;
            pts.push([x0, y], [x1, y]);
          }
        });
        drawTrace(ctx, pts, ['#fde047','#4ade80','#38bdf8','#f97316','#c084fc'][ri], 2.2);
      });
    };
    const step = () => { count = (count + 1) & 15; hist.push(count); if (hist.length > 16) hist.shift(); render(); };
    root.querySelectorAll('[data-cnt]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.cnt; root.querySelectorAll('[data-cnt]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    root.querySelector('#cnt-step')?.addEventListener('click', step);
    root.querySelector('#cnt-rst')?.addEventListener('click', () => { count = 0; hist = [0]; render(); });
    root.querySelector('#cnt-auto')?.addEventListener('click', (e) => {
      if (timer) { clearInterval(timer); timer = null; e.currentTarget.textContent = 'Auto: OFF'; }
      else { timer = setInterval(step, 550); e.currentTarget.textContent = 'Auto: ON'; }
    });
    addCleanup(() => { if (timer) clearInterval(timer); });
    render();
    return true;
  }

  /* ---- 30: Shift Registers ---- */
  if (slide.id === '30-registers') {
    let mode = 'siso', sin = 1, bits = [0, 0, 0, 0];
    const DESC = {
      siso: '<strong>SISO:</strong> Serial bits march through FF3 → FF0 one clock at a time (delay line).',
      sipo: '<strong>SIPO:</strong> Shift bits in serially, read all 4 LEDs simultaneously (74HC595)!',
      piso: '<strong>PISO:</strong> Parallel load <code>1011</code> in 1 clock, shift out 1 bit at a time (UART/SPI).',
      pipo: '<strong>PIPO:</strong> Load and read all 4 bits in a single clock edge (CPU latch buffer).',
    };
    const render = () => {
      setHtml(root.querySelector('#reg-desc'), DESC[mode]);
      const leds = root.querySelector('#reg-leds');
      if (leds) leds.innerHTML = bits.map((b, i) => `<span class="led-pill ${b?'is-on':''}">Q${3-i}=${b}</span>`).join('');
      setText(root.querySelector('#reg-out'), mode === 'sipo' || mode === 'pipo' ? `Parallel Out: ${bits.join('')}` : `Serial Out (Q0): ${bits[3]}`);
    };
    root.querySelectorAll('[data-reg]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.reg; root.querySelectorAll('[data-reg]').forEach((x) => x.classList.toggle('is-active', x === b)); render();
    }));
    root.querySelector('#reg-sin')?.addEventListener('click', (e) => { sin ^= 1; e.currentTarget.textContent = `Serial In = ${sin}`; });
    root.querySelector('#reg-shift')?.addEventListener('click', () => { bits = [sin, bits[0], bits[1], bits[2]]; render(); });
    root.querySelector('#reg-load')?.addEventListener('click', () => { bits = [1, 0, 1, 1]; render(); });
    root.querySelector('#reg-clr')?.addEventListener('click', () => { bits = [0, 0, 0, 0]; render(); });
    render();
    return true;
  }

  /* ---- 31: Measurement Target Lab ---- */
  if (slide.id === '31-measurement') {
    const cvs = root.querySelector('#ms-canvas');
    const bEl = root.querySelector('#ms-bias'), sEl = root.querySelector('#ms-spr');
    let seed = 1;
    const render = () => {
      const bias = parseInt(bEl?.value || '10', 10), spr = parseInt(sEl?.value || '14', 10);
      setText(root.querySelector('#ms-bv'), `${bias}%`);
      setText(root.querySelector('#ms-sv'), `${spr}%`);
      const acc = bias < 35 ? 'HIGH ACC' : 'LOW ACC', prec = spr < 35 ? 'HIGH PREC' : 'LOW PREC';
      setText(root.querySelector('#ms-chip'), `${acc} · ${prec}`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42;
      [1, 0.72, 0.46, 0.2].forEach((f, i) => {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(248,250,252,0.14)' : 'rgba(249,115,22,0.34)';
        ctx.beginPath(); ctx.arc(cx, cy, R * f, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke();
      });
      const ox = cx + (bias / 100) * R * 0.75, oy = cy - (bias / 100) * R * 0.35;
      for (let i = 0; i < 10; i++) {
        const a = Math.sin(i * 12.9898 + seed * 4.1) * 43758.5453;
        const r1 = (a - Math.floor(a)) * 2 - 1;
        const b = Math.sin(i * 78.233 + seed * 9.7) * 24634.6345;
        const r2 = (b - Math.floor(b)) * 2 - 1;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(ox + r1 * (spr / 100) * R * 0.65, oy + r2 * (spr / 100) * R * 0.65, 5, 0, Math.PI * 2); ctx.fill();
      }
    };
    bEl?.addEventListener('input', render); sEl?.addEventListener('input', render);
    root.querySelector('#ms-fire')?.addEventListener('click', () => { seed += 1; render(); });
    render();
    return true;
  }

  /* ---- 32: Communication Systems & Modulation ---- */
  if (slide.id === '32-comm-systems') {
    const cvs = root.querySelector('#cm-canvas');
    const nEl = root.querySelector('#cm-noi');
    let mod = 'am';
    root.querySelectorAll('[data-mod]').forEach((b) => b.addEventListener('click', () => {
      mod = b.dataset.mod; root.querySelectorAll('[data-mod]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(root.querySelector('#cm-chip'), `${mod.toUpperCase()} MODULATION`);
    }));
    startAnim((t) => {
      const noi = parseInt(nEl?.value || '8', 10) / 100;
      setText(root.querySelector('#cm-nv'), `${Math.round(noi * 100)}%`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const mid = h / 2, pts = [];
      for (let i = 0; i <= 220; i++) {
        const u = i / 220, x = 14 + u * (w - 28);
        const msg = Math.sin(u * Math.PI * 4 - t * 1.4);
        const bit = Math.sin(u * Math.PI * 6) > 0 ? 1 : 0;
        let y = 0;
        if (mod === 'am') y = (0.55 + 0.4 * msg) * Math.sin(u * 68 - t * 4);
        else if (mod === 'fm') y = 0.85 * Math.sin(u * 50 + msg * 5.5 - t * 3.5);
        else if (mod === 'ask') y = (bit ? 0.9 : 0.14) * Math.sin(u * 64 - t * 4);
        else y = 0.85 * Math.sin(u * 58 + (bit ? 0 : Math.PI) - t * 4);
        y += (Math.sin(i * 47 + t * 20) * 0.5) * noi;
        pts.push([x, mid - y * (h * 0.36)]);
      }
      drawZeroLine(ctx, w, mid);
      drawTrace(ctx, pts, '#38bdf8', 2.4);
    }, addCleanup);
    return true;
  }

  /* ---- 33: Capstone Build the Smart Sensor Node! ---- */
  if (slide.id === '33-chip-lab') {
    const STAGES = [
      { title: '1. AC Mains → DC Power', opts: ['Bridge Rectifier + Cap', 'XOR Gate', 'Crystal Osc'], ans: 0 },
      { title: '2. Clean Sensor Bias', opts: ['Fixed Base Bias', 'Voltage-Divider + RE', 'Open Circuit'], ans: 1 },
      { title: '3. Tiny µV Signal Boost', opts: ['LM741 Op-Amp', '2-Bit Decoder', 'Parity Checker'], ans: 0 },
      { title: '4. Logic Minimization', opts: ['Depletion Zone', 'K-Map / Quine-McCluskey', 'Zener Breakdown'], ans: 1 },
      { title: '5. Event Counting Memory', opts: ['Synchronous Counter', 'Half-Wave Diode', 'Class A Heat Sink'], ans: 0 },
      { title: '6. Wireless Transmission', opts: ['Sign-Magnitude', 'RF Modulator (ASK/PSK)', 'Series Resistor'], ans: 1 },
    ];
    let picks = Array(6).fill(-1);
    const grid = root.querySelector('#cap-grid');
    const draw = (checked = false) => {
      if (!grid) return;
      grid.innerHTML = STAGES.map((st, si) => {
        const cls = checked ? (picks[si] === st.ans ? 'is-ok' : 'is-bad') : '';
        return `<div class="chain-slot ${cls}"><strong class="mono" style="font-size:0.65rem;">${st.title}</strong>`
          + st.opts.map((o, oi) => `<button type="button" class="quiz-btn ${picks[si]===oi?'is-right':''}" style="${picks[si]===oi&&!checked?'background:#fde047;':''}" data-si="${si}" data-oi="${oi}">${o}</button>`).join('') + `</div>`;
      }).join('');
      grid.querySelectorAll('[data-si]').forEach((b) => b.addEventListener('click', () => {
        picks[parseInt(b.dataset.si, 10)] = parseInt(b.dataset.oi, 10);
        draw(false);
      }));
    };
    root.querySelector('#cap-check')?.addEventListener('click', () => {
      const score = STAGES.reduce((s, st, i) => s + (picks[i] === st.ans ? 1 : 0), 0);
      setText(root.querySelector('#cap-score'), `Score: ${score} / 6`);
      setText(root.querySelector('#cap-msg'), score === 6 ? '★ NODE ONLINE! Si completed SiliconQuest!' : `${score}/6 correct — fix the red stages & retry!`);
      draw(true);
      onToast?.(score === 6 ? 'Smart Sensor Node ONLINE! ★' : `${score} / 6 correct`);
    });
    root.querySelector('#cap-reset')?.addEventListener('click', () => { picks = Array(6).fill(-1); setText(root.querySelector('#cap-score'), 'Score: 0 / 6'); setText(root.querySelector('#cap-msg'), 'Select one component per stage!'); draw(false); });
    draw(false);
    return true;
  }

  /* ---- 34: 13-Step Roadmap & Self-Check Quiz ---- */
  if (slide.id === '34-roadmap-ref') {
    const rm = root.querySelector('#rm-grid');
    if (rm) {
      rm.innerHTML = ROADMAP.map((r) => `
        <button type="button" class="rm-card" data-goto="${r.slide}">
          <span class="rm-step">STEP ${String(r.step).padStart(2, '0')} / 13</span>
          <strong>${r.title}</strong>
          <p>${r.desc}</p>
        </button>
      `).join('');
      rm.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10))));
    }
    let idx = 0, score = 0, answered = false;
    const renderQ = () => {
      answered = false;
      const q = SELF_CHECK_QUIZ[idx];
      setHtml(root.querySelector('#rq-prompt'), `<strong>Q${idx + 1}:</strong> ${q.p}`);
      setText(root.querySelector('#rq-score'), `Quiz: ${score} / ${SELF_CHECK_QUIZ.length}`);
      const opts = root.querySelector('#rq-opts');
      if (!opts) return;
      opts.innerHTML = q.opts.map((o, i) => `<button type="button" class="quiz-btn" data-qi="${i}">${o}</button>`).join('');
      opts.querySelectorAll('[data-qi]').forEach((btn) => btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const pick = parseInt(btn.dataset.qi, 10);
        if (pick === q.ans) { btn.classList.add('is-right'); score += 1; onToast?.('Correct! ★'); }
        else { btn.classList.add('is-wrong'); opts.querySelector(`[data-qi="${q.ans}"]`)?.classList.add('is-right'); }
        setText(root.querySelector('#rq-score'), `Quiz: ${score} / ${SELF_CHECK_QUIZ.length}`);
      }));
    };
    root.querySelector('#rq-next')?.addEventListener('click', () => { idx = (idx + 1) % SELF_CHECK_QUIZ.length; if (idx === 0) score = 0; renderQ(); });
    renderQ();
    return true;
  }

  return false;
}
