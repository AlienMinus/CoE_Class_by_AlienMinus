/* ==========================================================================
   Offline MicroPython 3 Interpreter (for Slide 12 Live Lab)
   Supports full beginner Python logic + simulated Raspberry Pi Pico hardware:
   - from machine import Pin, PWM, ADC
   - Pin("LED", Pin.OUT) / Pin(15/16/17, Pin.OUT) / Pin(14, Pin.IN, Pin.PULL_UP)
   - PWM(Pin(id)).freq(hz) / .duty_u16(0..65535)
   - ADC(26).read_u16() -> reads live potentiometer slider
   - time.sleep / sleep_ms / ticks_ms / ticks_diff
   - variables, f-strings, lists, dicts, tuples, if/elif/else, for, while, def
   ========================================================================== */

const MAX_STEPS = 4000;

function formatPy(val, repr = false) {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'string') return repr ? `'${val}'` : val;
  if (Array.isArray(val)) return '[' + val.map((v) => formatPy(v, true)).join(', ') + ']';
  if (val && val.__pyPin) return `<Pin(${val.id})>`;
  if (typeof val === 'object') {
    return '{' + Object.entries(val).map(([k, v]) => `${formatPy(k, true)}: ${formatPy(v, true)}`).join(', ') + '}';
  }
  return String(val);
}

function pyTruthy(val) {
  if (val === null || val === undefined || val === false || val === 0 || val === '') return false;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true;
}

function splitTopLevel(str, sep = ',') {
  const parts = [];
  let cur = '', depth = 0, quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < str.length) cur += str[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch)) depth--;
    if (ch === sep && depth === 0) { parts.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  if (cur.trim() !== '') parts.push(cur.trim());
  return parts;
}

function stripInlineComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#') return line.slice(0, i);
  }
  return line;
}

function findTopLevelOp(expr, ops) {
  let depth = 0, quote = null;
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (quote) { if (ch === quote && expr[i - 1] !== '\\') quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (')]}'.includes(ch)) depth++;
    else if ('([{'.includes(ch)) depth--;
    if (depth !== 0) continue;

    for (const op of ops) {
      if (i - op.length + 1 < 0) continue;
      if (expr.slice(i - op.length + 1, i + 1) !== op) continue;
      const before = expr[i - op.length], after = expr[i + 1];
      if (/^[a-z]/.test(op) && ((before && /\w/.test(before)) || (after && /\w/.test(after)))) continue;
      if ((op === '+' || op === '-') && i === 0) continue;
      if (op === '+' || op === '-') {
        const prev = expr.slice(0, i).trimEnd().slice(-1);
        if (!prev || '+-*/%(=,[{:'.includes(prev)) continue;
      }
      if (op === '*' && (before === '*' || after === '*')) continue;
      if (op === '/' && (before === '/' || after === '/')) continue;
      if ((op === '<' || op === '>') && after === '=') continue;
      return { idx: i - op.length + 1, op };
    }
  }
  return null;
}

export function runMicroPython(source, { buttonPressed = false, adcRaw = 32768 } = {}) {
  const stdout = [];
  const errors = [];
  const events = [];
  const pins = { LED: 0, 15: 0, 16: 0, 17: 0 };
  const pwmDuty = {};
  let steps = 0;
  let fakeTicks = Math.floor(Date.now() % 100000);
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const recordPinState = () => {
    events.push({ type: 'pins', pins: { ...pins }, pwmDuty: { ...pwmDuty } });
  };

  const guardStep = (lineNo) => {
    if (++steps > MAX_STEPS) throw { type: 'RuntimeError', line: lineNo, msg: 'Loop limit reached (avoid infinite while True)' };
  };

  const PinCtor = function (id, mode = 'OUT') {
    const key = id === 'LED' || id === 25 ? 'LED' : Number(id);
    if (key in pins && mode === 'OUT') pins[key] = pins[key] || 0;
    return {
      __pyPin: true,
      id: key,
      on: () => { pins[key] = 1; recordPinState(); return null; },
      off: () => { pins[key] = 0; recordPinState(); return null; },
      high: () => { pins[key] = 1; recordPinState(); return null; },
      low: () => { pins[key] = 0; recordPinState(); return null; },
      toggle: () => { pins[key] = pins[key] ? 0 : 1; recordPinState(); return null; },
      value: (v) => {
        if (v !== undefined) { pins[key] = pyTruthy(v) ? 1 : 0; recordPinState(); return null; }
        if (key === 14 && mode === 'IN') return buttonPressed ? 0 : 1;
        return pins[key] || 0;
      }
    };
  };
  PinCtor.OUT = 'OUT';
  PinCtor.IN = 'IN';
  PinCtor.PULL_UP = 'PULL_UP';
  PinCtor.PULL_DOWN = 'PULL_DOWN';

  const PWMCtor = (pinObj) => {
    const key = pinObj?.id ?? 15;
    return {
      __pyPwm: true,
      freq: () => null,
      duty_u16: (v) => {
        const clamped = Math.max(0, Math.min(65535, Math.round(Number(v) || 0)));
        pwmDuty[key] = clamped;
        pins[key] = clamped > 1000 ? 1 : 0;
        recordPinState();
        return null;
      },
      duty: (v) => {
        const scaled = Math.max(0, Math.min(65535, Math.round((Number(v) || 0) * 64)));
        pwmDuty[key] = scaled;
        pins[key] = scaled > 1000 ? 1 : 0;
        recordPinState();
        return null;
      },
      deinit: () => null
    };
  };

  const ADCCtor = () => ({
    read_u16: () => Math.max(0, Math.min(65535, Math.round(Number(adcRaw) || 0)))
  });

  const modules = {
    machine: { Pin: PinCtor, PWM: PWMCtor, ADC: ADCCtor },
    time: {
      sleep: (s = 0) => { fakeTicks += Math.round((Number(s) || 0) * 1000); return null; },
      sleep_ms: (ms = 0) => { fakeTicks += Math.round(Number(ms) || 0); return null; },
      ticks_ms: () => fakeTicks,
      ticks_diff: (a, b) => a - b
    },
    utime: {
      sleep: (s = 0) => { fakeTicks += Math.round((Number(s) || 0) * 1000); return null; },
      sleep_ms: (ms = 0) => { fakeTicks += Math.round(Number(ms) || 0); return null; },
      ticks_ms: () => fakeTicks,
      ticks_diff: (a, b) => a - b
    },
    math: { pi: Math.PI, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, floor: Math.floor, ceil: Math.ceil },
    random: {
      random: () => Math.random(),
      randint: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
      choice: (arr) => arr[Math.floor(Math.random() * arr.length)]
    }
  };

  const builtins = {
    print: (...args) => {
      const msg = args.map((a) => formatPy(a)).join(' ');
      stdout.push(msg);
      events.push({ type: 'print', text: msg });
      return null;
    },
    len: (x) => (x == null ? 0 : typeof x === 'string' || Array.isArray(x) ? x.length : Object.keys(x).length),
    range: (...args) => {
      let start = 0, stop = 0, step = 1;
      if (args.length === 1) stop = args[0];
      else if (args.length === 2) { start = args[0]; stop = args[1]; }
      else { start = args[0]; stop = args[1]; step = args[2]; }
      const out = [];
      if (step === 0) throw { type: 'ValueError', msg: 'range() step must not be 0' };
      if (step > 0) for (let i = start; i < stop; i += step) out.push(i);
      else for (let i = start; i > stop; i += step) out.push(i);
      return out;
    },
    int: (x) => parseInt(x, 10),
    float: (x) => parseFloat(x),
    str: (x) => formatPy(x),
    bool: (x) => pyTruthy(x),
    abs: (x) => Math.abs(x),
    round: (x, d = 0) => Number(x.toFixed(d)),
    min: (...a) => Math.min(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    max: (...a) => Math.max(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    sum: (arr) => arr.reduce((a, b) => a + b, 0),
    type: (x) => (x === null ? "<class 'NoneType'>" : typeof x === 'boolean' ? "<class 'bool'>" : typeof x === 'number' ? (Number.isInteger(x) ? "<class 'int'>" : "<class 'float'>") : typeof x === 'string' ? "<class 'str'>" : Array.isArray(x) ? "<class 'list'>" : "<class 'object'>")
  };

  const parsed = String(source || '').replace(/\r\n/g, '\n').split('\n')
    .map((raw, idx) => {
      const noC = stripInlineComment(raw);
      const text = noC.trim();
      if (!text) return null;
      return { lineNo: idx + 1, indent: noC.match(/^\s*/)[0].replace(/\t/g, '    ').length, text };
    }).filter(Boolean);

  function parseBlock(startIdx, minIndent) {
    const stmts = [];
    let i = startIdx;
    while (i < parsed.length) {
      const ln = parsed[i];
      if (ln.indent < minIndent) break;
      if (ln.indent > minIndent) throw { type: 'IndentationError', line: ln.lineNo, msg: 'unexpected indent' };
      const hm = ln.text.match(/^(if|elif|else|for|while|def)\b(.*):$/);
      if (hm) {
        let body = [], nextIdx = i + 1;
        if (nextIdx < parsed.length && parsed[nextIdx].indent > ln.indent) {
          const res = parseBlock(nextIdx, parsed[nextIdx].indent);
          body = res.stmts; nextIdx = res.nextIdx;
        }
        stmts.push({ kind: hm[1], rest: hm[2].trim(), body, lineNo: ln.lineNo });
        i = nextIdx;
      } else {
        stmts.push({ kind: 'simple', text: ln.text, lineNo: ln.lineNo });
        i++;
      }
    }
    return { stmts, nextIdx: i };
  }

  function evalFString(inner, env, lineNo) {
    let out = '';
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === '{') {
        let d = 1, j = i + 1;
        while (j < inner.length && d > 0) { if (inner[j] === '{') d++; else if (inner[j] === '}') d--; j++; }
        out += formatPy(evalExpr(inner.slice(i + 1, j - 1), env, lineNo));
        i = j - 1;
      } else out += inner[i];
    }
    return out;
  }

  function evalExpr(raw, env, lineNo) {
    const expr = raw.trim();
    if (!expr) return null;

    if (expr[0] === '(' && expr[expr.length - 1] === ')') {
      let d = 0, wraps = true, q = null;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if (ch === '(') d++; else if (ch === ')') d--;
        if (d === 0 && i < expr.length - 1) { wraps = false; break; }
      }
      if (wraps) {
        // Tuple literal check e.g. ("RED", 1, 0, 0)
        const parts = splitTopLevel(expr.slice(1, -1));
        if (parts.length > 1) return parts.map((p) => evalExpr(p, env, lineNo));
        return evalExpr(expr.slice(1, -1), env, lineNo);
      }
    }

    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return expr.includes('.') ? parseFloat(expr) : parseInt(expr, 10);
    if ((expr[0] === 'f' || expr[0] === 'F') && (expr[1] === '"' || expr[1] === "'") && expr[expr.length - 1] === expr[1]) {
      return evalFString(expr.slice(2, -1), env, lineNo);
    }
    if ((expr[0] === '"' || expr[0] === "'") && expr[expr.length - 1] === expr[0]) {
      let closed = false;
      for (let i = 1; i < expr.length - 1; i++) {
        if (expr[i] === '\\') { i++; continue; }
        if (expr[i] === expr[0]) { closed = true; break; }
      }
      if (!closed) return expr.slice(1, -1).replace(/\\n/g, '\n');
    }

    const levels = [['or'], ['and'], ['not in', 'in', '==', '!=', '<=', '>=', '<', '>'], ['+', '-'], ['//', '*', '/', '%'], ['**']];
    for (const ops of levels) {
      const hit = findTopLevelOp(expr, ops);
      if (hit) {
        const l = evalExpr(expr.slice(0, hit.idx), env, lineNo);
        if (hit.op === 'and') return pyTruthy(l) ? evalExpr(expr.slice(hit.idx + 3), env, lineNo) : l;
        if (hit.op === 'or') return pyTruthy(l) ? l : evalExpr(expr.slice(hit.idx + 2), env, lineNo);
        const r = evalExpr(expr.slice(hit.idx + hit.op.length), env, lineNo);
        switch (hit.op) {
          case '==': return l === r;
          case '!=': return l !== r;
          case '<':  return l < r;
          case '<=': return l <= r;
          case '>':  return l > r;
          case '>=': return l >= r;
          case 'in': return Array.isArray(r) ? r.includes(l) : String(r).includes(l);
          case 'not in': return !(Array.isArray(r) ? r.includes(l) : String(r).includes(l));
          case '+':  return Array.isArray(l) && Array.isArray(r) ? [...l, ...r] : l + r;
          case '-':  return l - r;
          case '*':  return typeof l === 'string' ? l.repeat(Math.max(0, r)) : l * r;
          case '/':  if (r === 0) throw { type: 'ZeroDivisionError', line: lineNo, msg: 'division by zero' }; return l / r;
          case '//': if (r === 0) throw { type: 'ZeroDivisionError', line: lineNo, msg: 'integer division by zero' }; return Math.floor(l / r);
          case '%':  return l % r;
          case '**': return Math.pow(l, r);
        }
      }
    }

    if (/^not\s+/.test(expr)) return !pyTruthy(evalExpr(expr.replace(/^not\s+/, ''), env, lineNo));
    if (expr[0] === '-') return -evalExpr(expr.slice(1), env, lineNo);
    if (expr[0] === '[' && expr[expr.length - 1] === ']') {
      const inner = expr.slice(1, -1).trim();
      return inner ? splitTopLevel(inner).map((p) => evalExpr(p, env, lineNo)) : [];
    }

    let callIdx = -1, d = 0, q = null;
    for (let i = expr.length - 1; i >= 0; i--) {
      const ch = expr[i];
      if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ')' || ch === ']') d++;
      else if (ch === '(' || ch === '[') { d--; if (d === 0) { callIdx = i; break; } }
    }
    if (callIdx > 0 && expr[expr.length - 1] === ')' && expr[callIdx] === '(') {
      const fn = evalExpr(expr.slice(0, callIdx), env, lineNo);
      const argStr = expr.slice(callIdx + 1, -1).trim();
      const args = argStr ? splitTopLevel(argStr).map((a) => evalExpr(a, env, lineNo)) : [];
      if (typeof fn !== 'function') throw { type: 'TypeError', line: lineNo, msg: 'object is not callable' };
      return fn(...args);
    }
    if (callIdx > 0 && expr[expr.length - 1] === ']' && expr[callIdx] === '[') {
      const t = evalExpr(expr.slice(0, callIdx), env, lineNo);
      const idx = evalExpr(expr.slice(callIdx + 1, -1), env, lineNo);
      return Array.isArray(t) || typeof t === 'string' ? t[idx < 0 ? t.length + idx : idx] : t?.[idx];
    }

    let dotIdx = -1; d = 0; q = null;
    for (let i = expr.length - 1; i >= 0; i--) {
      const ch = expr[i];
      if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ')' || ch === ']') d++;
      else if (ch === '(' || ch === '[') d--;
      if (d === 0 && ch === '.') { dotIdx = i; break; }
    }
    if (dotIdx > 0) {
      const obj = evalExpr(expr.slice(0, dotIdx), env, lineNo);
      const attr = expr.slice(dotIdx + 1).trim();
      if (obj && (typeof obj === 'object' || typeof obj === 'function') && attr in obj) return obj[attr];
      if (Array.isArray(obj) && attr === 'append') return (v) => { obj.push(v); return null; };
      throw { type: 'AttributeError', line: lineNo, msg: `no attribute '${attr}'` };
    }

    if (/^[A-Za-z_]\w*$/.test(expr)) {
      if (expr in env) return env[expr];
      if (expr in builtins) return builtins[expr];
      throw { type: 'NameError', line: lineNo, msg: `name '${expr}' is not defined` };
    }
    throw { type: 'SyntaxError', line: lineNo, msg: `invalid syntax: '${expr}'` };
  }

  function execBlock(stmts, env) {
    for (let i = 0; i < stmts.length; i++) {
      const st = stmts[i];
      guardStep(st.lineNo);

      if (st.kind === 'if') {
        let matched = false;
        if (pyTruthy(evalExpr(st.rest, env, st.lineNo))) { const r = execBlock(st.body, env); if (r) return r; matched = true; }
        let j = i + 1;
        while (j < stmts.length && (stmts[j].kind === 'elif' || stmts[j].kind === 'else')) {
          const br = stmts[j];
          if (!matched && (br.kind === 'else' || pyTruthy(evalExpr(br.rest, env, br.lineNo)))) {
            const r = execBlock(br.body, env); if (r) return r; matched = true;
          }
          j++; if (br.kind === 'else') break;
        }
        i = j - 1; continue;
      }

      if (st.kind === 'for') {
        const m = st.rest.match(/^(.+?)\s+in\s+(.+)$/);
        if (!m) throw { type: 'SyntaxError', line: st.lineNo, msg: `invalid for loop: ${st.rest}` };
        const names = splitTopLevel(m[1]);
        const iter = evalExpr(m[2], env, st.lineNo);
        for (const item of iter || []) {
          guardStep(st.lineNo);
          if (names.length > 1 && Array.isArray(item)) names.forEach((n, idx) => { env[n] = item[idx]; });
          else env[names[0]] = item;
          const r = execBlock(st.body, env);
          if (r?.signal === 'break') break;
          if (r?.signal === 'return') return r;
        }
        continue;
      }

      if (st.kind === 'while') {
        while (pyTruthy(evalExpr(st.rest, env, st.lineNo))) {
          guardStep(st.lineNo);
          const r = execBlock(st.body, env);
          if (r?.signal === 'break') break;
          if (r?.signal === 'return') return r;
        }
        continue;
      }

      if (st.kind === 'def') {
        const m = st.rest.match(/^([A-Za-z_]\w*)\s*\((.*)\)$/);
        if (!m) throw { type: 'SyntaxError', line: st.lineNo, msg: `invalid def: ${st.rest}` };
        const params = m[2].trim() ? splitTopLevel(m[2]) : [];
        env[m[1]] = (...a) => {
          const local = Object.create(env);
          params.forEach((p, idx) => { local[p.trim()] = a[idx]; });
          const r = execBlock(st.body, local);
          return r?.signal === 'return' ? r.value : null;
        };
        continue;
      }

      const txt = st.text;
      if (txt === 'pass') continue;
      if (txt === 'break') return { signal: 'break' };
      if (txt === 'return' || txt.startsWith('return ')) {
        return { signal: 'return', value: txt === 'return' ? null : evalExpr(txt.slice(7), env, st.lineNo) };
      }

      const fm = txt.match(/^from\s+([A-Za-z_]\w*)\s+import\s+(.+)$/);
      if (fm) {
        const mod = modules[fm[1]];
        if (!mod) throw { type: 'ModuleNotFoundError', line: st.lineNo, msg: `No module named '${fm[1]}'` };
        splitTopLevel(fm[2]).forEach((n) => {
          if (!(n in mod)) throw { type: 'ImportError', line: st.lineNo, msg: `cannot import '${n}'` };
          env[n] = mod[n];
        });
        continue;
      }
      const im = txt.match(/^import\s+([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?$/);
      if (im) {
        const mod = modules[im[1]];
        if (!mod) throw { type: 'ModuleNotFoundError', line: st.lineNo, msg: `No module named '${im[1]}'` };
        env[im[2] || im[1]] = mod;
        continue;
      }

      const aug = txt.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
      if (aug) {
        const rhs = evalExpr(aug[3], env, st.lineNo);
        const cur = env[aug[1]];
        env[aug[1]] = aug[2] === '+=' ? cur + rhs : aug[2] === '-=' ? cur - rhs : aug[2] === '*=' ? cur * rhs : cur / rhs;
        continue;
      }

      let eqIdx = -1, d = 0, q = null;
      for (let k = 0; k < txt.length; k++) {
        const ch = txt[k];
        if (q) { if (ch === '\\') { k++; continue; } if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
        if (d === 0 && ch === '=' && txt[k + 1] !== '=' && !'!=<>'.includes(txt[k - 1] || '')) { eqIdx = k; break; }
      }
      if (eqIdx > 0) {
        const lhs = txt.slice(0, eqIdx).trim();
        const rhs = evalExpr(txt.slice(eqIdx + 1), env, st.lineNo);
        if (lhs.includes(',')) splitTopLevel(lhs).forEach((n, idx) => { env[n] = Array.isArray(rhs) ? rhs[idx] : rhs; });
        else env[lhs] = rhs;
        continue;
      }

      evalExpr(txt, env, st.lineNo);
    }
    return null;
  }

  try {
    const { stmts } = parseBlock(0, parsed[0]?.indent ?? 0);
    execBlock(stmts, {});
  } catch (err) {
    errors.push(`${err?.type || 'Error'}${err?.line ? ` (line ${err.line})` : ''}: ${err?.msg || String(err)}`);
  }

  return {
    stdout,
    errors,
    events,
    pins,
    pwmDuty,
    elapsedMs: Math.max(0.1, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)
  };
}
