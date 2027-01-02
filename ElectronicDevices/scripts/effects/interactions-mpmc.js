import { ROADMAP, MPMC_COS, SELF_CHECK_QUIZ } from '../data/ed.data.js';
import { prepCanvas, drawLabel } from './lab-engine.js';

const setText = (el, t) => { if (el) el.textContent = t; };
const setHtml = (el, h) => { if (el) el.innerHTML = h; };

export function initMpmcSlide(slide, root, router, { onToast }) {
  /* ---- 34: 8086 Architecture, Registers, Pins & 20-Bit PA ---- */
  if (slide.id === '34-8086-arch') {
    const segEl = root.querySelector('#x86-seg'), offEl = root.querySelector('#x86-off');
    const outEl = root.querySelector('#x86-pa-out');
    const calc = () => {
      const s = parseInt((segEl?.value || '0').trim(), 16);
      const o = parseInt((offEl?.value || '0').trim(), 16);
      if (!Number.isFinite(s) || !Number.isFinite(o) || s < 0 || o < 0 || s > 0xFFFF || o > 0xFFFF) {
        setText(outEl, 'Enter valid 16-bit Hex (0000 – FFFF)');
        return;
      }
      const shifted = s * 16;
      const pa = (shifted + o) & 0xFFFFF;
      setText(outEl, `PA = ${shifted.toString(16).toUpperCase().padStart(5, '0')}H + ${o.toString(16).toUpperCase().padStart(4, '0')}H = ${pa.toString(16).toUpperCase().padStart(5, '0')}H`);
    };
    [segEl, offEl].forEach((e) => e?.addEventListener('input', calc));
    root.querySelector('#x86-seg-name')?.addEventListener('change', (e) => {
      const presets = { CS: ['1234', '0050'], DS: ['2000', '0120'], SS: ['3000', 'FFFE'], ES: ['4000', '0010'] };
      const [s, o] = presets[e.target.value] || ['1234', '0050'];
      if (segEl) segEl.value = s;
      if (offEl) offEl.value = o;
      calc();
    });
    root.querySelectorAll('[data-x86mode]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-x86mode]').forEach((x) => x.classList.toggle('is-active', x === b));
      setHtml(root.querySelector('#x86-mode-desc'), b.dataset.x86mode === 'min'
        ? "<strong>Minimum Mode (single CPU):</strong> 8086 drives <code>RD'</code>, <code>WR'</code>, <code>M/IO'</code>, <code>ALE</code>, <code>DT/R'</code>, <code>DEN'</code>, <code>HOLD/HLDA</code> directly!"
        : "<strong>Maximum Mode (multi-CPU / 8087):</strong> Uses 8288 Bus Controller via <code>S0'–S2'</code>, <code>LOCK'</code>, <code>RQ'/GT0'</code>, <code>QS0–QS1</code>!");
    }));
    calc();
    return true;
  }

  /* ---- 35: 8086 Addressing Modes, ASM Stepper & Interrupts ---- */
  if (slide.id === '35-8086-asm') {
    const PROG = [
      { code: 'MOV AX, 0005H', run: (s) => { s.ax = 5; } },
      { code: 'MOV BX, 0003H', run: (s) => { s.bx = 3; } },
      { code: 'MOV CX, 0002H', run: (s) => { s.cx = 2; } },
      { code: 'ADD AX, BX', run: (s) => { s.ax = (s.ax + s.bx) & 0xFFFF; s.zf = s.ax === 0 ? 1 : 0; } },
      { code: 'SHL AX, 1', run: (s) => { s.cf = (s.ax >> 15) & 1; s.ax = (s.ax << 1) & 0xFFFF; s.zf = s.ax === 0 ? 1 : 0; } },
    ];
    let pc = 0;
    let st = { ax: 0, bx: 0, cx: 0, zf: 0, cf: 0 };
    const hex4 = (v) => v.toString(16).toUpperCase().padStart(4, '0') + 'H';
    const render = () => {
      setText(root.querySelector('#asm-pc'), `LINE ${pc} / ${PROG.length}`);
      setText(root.querySelector('#asm-code'), PROG.map((l, i) => `${i === pc ? '► ' : '  '}${String(i + 1).padStart(2, '0')}  ${l.code}`).join('\n'));
      setText(root.querySelector('#asm-ax'), hex4(st.ax));
      setText(root.querySelector('#asm-bx'), hex4(st.bx));
      setText(root.querySelector('#asm-cx'), hex4(st.cx));
      setText(root.querySelector('#asm-fl'), `ZF=${st.zf} CF=${st.cf}`);
    };
    root.querySelector('#asm-step')?.addEventListener('click', () => {
      if (pc < PROG.length) { PROG[pc].run(st); pc++; render(); }
      else onToast?.('Program finished! Hit Reset to re-run.');
    });
    root.querySelector('#asm-rst')?.addEventListener('click', () => { pc = 0; st = { ax: 0, bx: 0, cx: 0, zf: 0, cf: 0 }; render(); });

    const AM = {
      imm: '<strong>Immediate:</strong> Operand lives inside the instruction — <code>MOV AX, 1234H</code> (fastest, 0 data-RAM read!).',
      reg: '<strong>Register:</strong> Both operands inside CPU registers — <code>MOV AX, BX</code>.',
      dir: '<strong>Direct:</strong> Offset address given literally — <code>MOV AL, [5000H]</code> → <code>PA = DS×10H + 5000H</code>.',
      ind: '<strong>Register Indirect:</strong> Pointer held in <code>BX/BP/SI/DI</code> — <code>MOV AX, [BX]</code>.',
      bi: '<strong>Based-Indexed:</strong> Great for 2D arrays — <code>MOV AL, [BX+SI+04H]</code> → <code>EA = BX + SI + Disp</code>.',
    };
    root.querySelectorAll('[data-am]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-am]').forEach((x) => x.classList.toggle('is-active', x === b));
      setHtml(root.querySelector('#am-desc'), AM[b.dataset.am]);
    }));
    render();
    return true;
  }

  /* ---- 36: 8255 PPI Control Word, 8253 PIT & 8279 ---- */
  if (slide.id === '36-8086-ppi') {
    let bits = [1, 0, 0, 0, 0, 0, 0, 0]; // D7..D0 (default 80H)
    const names = ['D7', 'D6', 'D5', 'D4:PA', 'D3:PCu', 'D2:GB', 'D1:PB', 'D0:PCl'];
    const render = () => {
      const wrap = root.querySelector('#ppi-bits');
      if (wrap) {
        wrap.innerHTML = bits.map((b, i) => `<button type="button" class="bit-btn ${b ? 'is-on' : ''}" style="width:auto;min-width:44px;padding:0 6px;font-size:0.68rem;" data-pbi="${i}">${names[i]}<br>${b}</button>`).join('');
        wrap.querySelectorAll('[data-pbi]').forEach((btn) => btn.addEventListener('click', () => {
          const i = parseInt(btn.dataset.pbi, 10);
          if (i === 0) return; // keep I/O mode D7=1
          bits[i] ^= 1;
          render();
        }));
      }
      const val = bits.reduce((acc, b) => (acc << 1) | b, 0);
      setText(root.querySelector('#ppi-hex'), `Control Word = ${val.toString(16).toUpperCase().padStart(2, '0')}H (${bits.join('')}B)`);
      const modeA = (bits[1] << 1) | bits[2];
      const mAStr = modeA === 0 ? 'Mode 0' : (modeA === 1 ? 'Mode 1' : 'Mode 2');
      setText(root.querySelector('#ppi-desc'), `Port A: ${mAStr} ${bits[3] ? 'IN' : 'OUT'} · Port B: Mode ${bits[5]} ${bits[6] ? 'IN' : 'OUT'} · Port C Upper: ${bits[4] ? 'IN' : 'OUT'} · Lower: ${bits[7] ? 'IN' : 'OUT'}.`);
    };
    const pitEl = root.querySelector('#pit-n');
    const renderPit = () => {
      const n = parseInt(pitEl?.value || '250', 10);
      setText(root.querySelector('#pit-nv'), String(n));
      setText(root.querySelector('#pit-out'), `With f_CLK = 1 MHz → Square Wave (Mode 3) = ${(1000 / n).toFixed(2)} kHz`);
    };
    pitEl?.addEventListener('input', renderPit);
    render(); renderPit();
    return true;
  }

  /* ---- 37: Stepper Motor, 8259 PIC, 8251 USART & ADC/DAC ---- */
  if (slide.id === '37-8086-periph') {
    const SEQ = {
      wave: ['1000', '0100', '0010', '0001'],
      full: ['1001', '1100', '0110', '0011'],
      half: ['1000', '1100', '0100', '0110', '0010', '0011', '0001', '1001'],
    };
    let mode = 'full', idx = 0, dir = 1;
    const cvs = root.querySelector('#stp-canvas');
    const drawMotor = () => {
      const seq = SEQ[mode];
      const pat = seq[idx % seq.length];
      const deg = Math.round(((idx % seq.length) / seq.length) * 360);
      setText(root.querySelector('#stp-chip'), `${mode.toUpperCase()}-STEP (${pat})`);
      setText(root.querySelector('#stp-ang'), `${deg}°`);
      const p = prepCanvas(cvs); if (!p) return;
      const { ctx, w, h } = p;
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.36;
      ctx.strokeStyle = 'rgba(148,163,184,0.4)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      const coils = [['A', 0, -R], ['B', R, 0], ['C', 0, R], ['D', -R, 0]];
      coils.forEach(([lbl, dx, dy], ci) => {
        const on = pat[ci] === '1';
        ctx.fillStyle = on ? '#f97316' : '#1e293b';
        ctx.strokeStyle = on ? '#fde047' : '#64748b';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawLabel(ctx, lbl, cx + dx, cy + dy + 4, '#fff', 'center', 11);
      });
      const ang = (deg - 90) * (Math.PI / 180);
      ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (R - 22), cy + Math.sin(ang) * (R - 22)); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
    };
    root.querySelectorAll('[data-stp]').forEach((b) => b.addEventListener('click', () => {
      mode = b.dataset.stp; idx = 0; root.querySelectorAll('[data-stp]').forEach((x) => x.classList.toggle('is-active', x === b)); drawMotor();
    }));
    root.querySelector('#stp-btn')?.addEventListener('click', () => {
      const len = SEQ[mode].length;
      idx = (idx + dir + len) % len;
      drawMotor();
    });
    root.querySelector('#stp-dir')?.addEventListener('click', (e) => { dir *= -1; e.currentTarget.textContent = `Dir: ${dir === 1 ? 'CW' : 'CCW'}`; });

    // 8259 PIC buttons
    const picWrap = root.querySelector('#pic-btns');
    if (picWrap) {
      picWrap.innerHTML = [0,1,2,3,4,5,6,7].map((i) => `<button type="button" class="arc-btn is-sm" data-ir="${i}">IR${i}</button>`).join('');
      picWrap.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => {
        const ir = parseInt(b.dataset.ir, 10);
        setText(root.querySelector('#pic-out'), `Active IRQ: IR${ir} (Priority ${ir === 0 ? 'HIGHEST!' : ir + 1}) → CPU jumps to ISR vector!`);
      }));
    }
    const adcEl = root.querySelector('#adc-n');
    const renderAdc = () => {
      const n = parseInt(adcEl?.value || '8', 10);
      const steps = (1 << n) - 1;
      setText(root.querySelector('#adc-nv'), `${n}-bit`);
      setText(root.querySelector('#adc-out'), `Vref = 5.0 V → ${steps} steps → ${((5000 / steps)).toFixed(2)} mV / LSB`);
    };
    adcEl?.addEventListener('input', renderAdc);
    drawMotor(); renderAdc();
    return true;
  }

  /* ---- 38: 8051 Architecture, ASM & Embedded C ---- */
  if (slide.id === '38-8051-arch') {
    const SNIPPETS = {
      asm: `ORG 0000H\nLOOP: SETB P1.0      ; LED ON (Bit op)\n      ACALL DELAY\n      CLR  P1.0      ; LED OFF\n      ACALL DELAY\n      SJMP LOOP      ; Branch\nDELAY: MOV R2, #255  ; Data transfer\nHERE:  DJNZ R2, HERE ; Loop until 0\n       RET\nEND`,
      c: `#include <reg51.h>\nsbit LED = P1^0;       // Bit-addressable pin\n\nvoid delay_ms(unsigned int ms) {\n  unsigned int i, j;\n  for (i = 0; i < ms; i++)\n    for (j = 0; j < 120; j++);\n}\n\nvoid main(void) {\n  while (1) {\n    LED = 1; delay_ms(500);\n    LED = 0; delay_ms(500);\n  }\n}`,
    };
    const show = (k) => setText(root.querySelector('#c51-code'), SNIPPETS[k]);
    root.querySelectorAll('[data-c51]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-c51]').forEach((x) => x.classList.toggle('is-active', x === b)); show(b.dataset.c51);
    }));
    show('asm');
    return true;
  }

  /* ---- 39: 8051 Timers, Interrupts & Live 16x2 LCD ---- */
  if (slide.id === '39-8051-if') {
    const l1 = root.querySelector('#lcd-l1'), l2 = root.querySelector('#lcd-l2'), disp = root.querySelector('#lcd-disp');
    const drawLcd = () => {
      const a = (l1?.value || '').padEnd(16, ' ').slice(0, 16);
      const b = (l2?.value || '').padEnd(16, ' ').slice(0, 16);
      setText(disp, `${a}\n${b}`);
    };
    [l1, l2].forEach((e) => e?.addEventListener('input', drawLcd));
    root.querySelectorAll('[data-lcdp]').forEach((btn) => btn.addEventListener('click', () => {
      const [a, b] = btn.dataset.lcdp.split('|');
      if (l1) l1.value = a;
      if (l2) l2.value = b;
      drawLcd();
    }));
    const BAUDS = {
      '9600': 'TH1 = 253 (0xFD / -3) · SCON = 0x50 · TMOD = 0x20',
      '4800': 'TH1 = 250 (0xFA / -6) · SCON = 0x50 · TMOD = 0x20',
      '2400': 'TH1 = 244 (0xF4 / -12) · SCON = 0x50 · TMOD = 0x20',
      '1200': 'TH1 = 232 (0xE8 / -24) · SCON = 0x50 · TMOD = 0x20',
    };
    root.querySelectorAll('[data-baud]').forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll('[data-baud]').forEach((x) => x.classList.toggle('is-active', x === b));
      setText(root.querySelector('#baud-out'), BAUDS[b.dataset.baud]);
    }));
    drawLcd();
    return true;
  }

  /* ---- 40: ARM RISC vs CISC & 5-Stage Pipeline ---- */
  if (slide.id === '40-arm-risc') {
    const stages = ['F', 'D', 'E', 'M', 'W'];
    const clsMap = { F: 'is-f', D: 'is-d', E: 'is-e', M: 'is-m', W: 'is-w', S: 'is-s' };
    const insts = ['ADD R0,R1', 'SUB R2,R3', 'BEQ LOOP', 'LDR R4,[R0]', 'STR R4,[R1]'];
    let cycle = 1, hazard = false;
    const render = () => {
      setText(root.querySelector('#pipe-clk'), `CYCLE: ${cycle}`);
      const wrap = root.querySelector('#pipe-wrap'); if (!wrap) return;
      const cols = 8;
      let html = `<div class="pipe-grid" style="grid-template-columns:86px repeat(${cols}, minmax(26px, 1fr));">`;
      html += `<div class="pipe-cell" style="background:transparent;color:#94a3b8;">Instr \\ Clk</div>`;
      for (let c = 1; c <= cols; c++) html += `<div class="pipe-cell" style="color:${c === cycle ? '#fde047' : '#94a3b8'};">C${c}</div>`;
      insts.forEach((ins, ri) => {
        html += `<div class="pipe-cell" style="text-align:left;color:#e2e8f0;padding-left:4px;">${ins}</div>`;
        for (let c = 1; c <= cols; c++) {
          const offset = (hazard && ri >= 3) ? 1 : 0;
          const sIdx = c - (ri + 1) - offset;
          let lbl = '·', cls = '';
          if (hazard && ri === 3 && c === 4) { lbl = 'STALL'; cls = clsMap.S; }
          else if (c <= cycle && sIdx >= 0 && sIdx < stages.length) { lbl = stages[sIdx]; cls = clsMap[lbl]; }
          html += `<div class="pipe-cell ${cls}">${lbl}</div>`;
        }
      });
      html += '</div>';
      wrap.innerHTML = html;
    };
    root.querySelector('#pipe-step')?.addEventListener('click', () => { cycle = cycle >= 8 ? 1 : cycle + 1; render(); });
    root.querySelector('#pipe-rst')?.addEventListener('click', () => { cycle = 1; render(); });
    root.querySelector('#pipe-haz')?.addEventListener('click', (e) => {
      hazard = !hazard;
      e.currentTarget.textContent = `Inject Branch Stall: ${hazard ? 'ON' : 'OFF'}`;
      render();
    });
    render();
    return true;
  }

  /* ---- 41: Final 16-Step Roadmap, MPMC COs & Self-Check Quiz ---- */
  if (slide.id === '41-roadmap-ref') {
    const rm = root.querySelector('#rm-grid');
    if (rm) {
      rm.innerHTML = ROADMAP.map((r) => `
        <button type="button" class="rm-card" data-goto="${r.slide}">
          <span class="rm-step">STEP ${String(r.step).padStart(2, '0')} / ${ROADMAP.length}</span>
          <strong>${r.title}</strong>
          <p>${r.desc}</p>
        </button>
      `).join('');
      rm.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => router.goTo(parseInt(b.dataset.goto, 10))));
    }
    const cos = root.querySelector('#mpmc-cos');
    if (cos) cos.innerHTML = MPMC_COS.map((c) => `<strong>${c.id}:</strong> ${c.text}`).join('<br>');
    let idx = 0, score = 0, answered = false;
    const renderQ = () => {
      answered = false;
      const q = SELF_CHECK_QUIZ[idx];
      setHtml(root.querySelector('#rq-prompt'), `<strong>Q${idx + 1}:</strong> ${q.p}`);
      setText(root.querySelector('#rq-score'), `Quiz: ${score} / ${SELF_CHECK_QUIZ.length}`);
      const opts = root.querySelector('#rq-opts'); if (!opts) return;
      opts.innerHTML = q.opts.map((o, i) => `<button type="button" class="quiz-btn" data-qi="${i}">${o}</button>`).join('');
      opts.querySelectorAll('[data-qi]').forEach((btn) => btn.addEventListener('click', () => {
        if (answered) return; answered = true;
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
