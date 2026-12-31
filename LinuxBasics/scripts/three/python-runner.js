/* ==========================================================================
   Offline Educational Python 3 Interpreter for the 3D Pi 500 Desktop OS
   Executes real Python code inside Thonny IDE (no network / no CDN needed):
   - variables, assignments (+=, -=, *=, /=, tuple unpacking)
   - ints, floats, strings, f-strings, booleans, None, lists, dicts
   - if / elif / else, for ... in ..., while, break, continue, pass
   - def func(args): with return & recursion guard
   - built-ins: print, range, len, int, float, str, sum, min, max, abs,
                round, sorted, enumerate, type, list, dict, bool, reversed
   - Pi/stdlib modules: math, random, time, subprocess (vcgencmd), gpiozero (LED), os
   - Clear line-numbered Python errors (SyntaxError, NameError, etc.)
   ========================================================================== */

const MAX_STEPS = 4000;

function formatPy(val, repr = false) {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'string') return repr ? `'${val}'` : val;
  if (Array.isArray(val)) return '[' + val.map((v) => formatPy(v, true)).join(', ') + ']';
  if (val && typeof val === 'object' && val.__pyLed) return `<gpiozero.LED object on pin GPIO${val.pin}>`;
  if (typeof val === 'object') {
    const entries = Object.entries(val).map(([k, v]) => `${formatPy(k, true)}: ${formatPy(v, true)}`);
    return '{' + entries.join(', ') + '}';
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
  let cur = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && i + 1 < str.length) cur += str[++i];
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === sep && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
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
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '#') {
      return line.slice(0, i);
    }
  }
  return line;
}

function findTopLevelOp(expr, ops) {
  let depth = 0;
  let quote = null;
  // Scan right-to-left for left-associative binary operators
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (quote) {
      if (ch === quote && expr[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === ')' || ch === ']' || ch === '}') depth++;
    else if (ch === '(' || ch === '[' || ch === '{') depth--;
    if (depth !== 0) continue;

    for (const op of ops) {
      if (i - op.length + 1 < 0) continue;
      const seg = expr.slice(i - op.length + 1, i + 1);
      if (seg !== op) continue;
      const before = expr[i - op.length];
      const after = expr[i + 1];
      // Ensure word operators (and, or, not, in) have boundaries
      if (/^[a-z]/.test(op)) {
        if ((before && /\w/.test(before)) || (after && /\w/.test(after))) continue;
      }
      // Avoid matching unary +/- or double operators (==, !=, <=, >=, **, //)
      if ((op === '+' || op === '-') && i === 0) continue;
      if (op === '+' || op === '-') {
        const prevNonSpace = expr.slice(0, i).trimEnd().slice(-1);
        if (!prevNonSpace || '+-*/%(=,[{:'.includes(prevNonSpace)) continue;
      }
      if (op === '*' && (before === '*' || after === '*')) continue;
      if (op === '/' && (before === '/' || after === '/')) continue;
      if ((op === '<' || op === '>') && after === '=') continue;
      if (op === 'not in' && before && /\w/.test(before)) continue;
      return { idx: i - op.length + 1, op };
    }
  }
  return null;
}

export function runPython(source, { onLedChange, getTemp, getCwd, listDir } = {}) {
  const stdout = [];
  const errors = [];
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let steps = 0;
  let ledState = false;

  const setLed = (v) => {
    ledState = Boolean(v);
    onLedChange?.(ledState);
  };

  const guardStep = (lineNo) => {
    if (++steps > MAX_STEPS) {
      throw { type: 'RuntimeError', line: lineNo, msg: 'Execution limit reached (possible infinite loop)' };
    }
  };

  const modules = {
    math: {
      pi: Math.PI, e: Math.E,
      sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan,
      floor: Math.floor, ceil: Math.ceil, pow: Math.pow, log: Math.log, abs: Math.abs
    },
    random: {
      random: () => Math.random(),
      randint: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
      choice: (arr) => arr[Math.floor(Math.random() * arr.length)]
    },
    time: {
      time: () => Date.now() / 1000,
      sleep: () => null
    },
    subprocess: {
      check_output: (cmdArgs) => {
        const cmd = Array.isArray(cmdArgs) ? cmdArgs.join(' ') : String(cmdArgs);
        if (cmd.includes('vcgencmd')) {
          const temp = typeof getTemp === 'function' ? getTemp() : 46.8;
          return { __pyBytes: true, text: `temp=${Number(temp).toFixed(1)}'C\n`, decode: () => `temp=${Number(temp).toFixed(1)}'C\n` };
        }
        if (cmd.includes('uname')) {
          return { __pyBytes: true, text: 'Linux raspberrypi 6.6.51+rpt-rpi-2712 aarch64\n', decode: () => 'Linux raspberrypi 6.6.51+rpt-rpi-2712 aarch64\n' };
        }
        return { __pyBytes: true, text: '', decode: () => '' };
      }
    },
    gpiozero: {
      LED: (pin = 17) => ({
        __pyLed: true,
        pin,
        on: () => { setLed(true); return null; },
        off: () => { setLed(false); return null; },
        toggle: () => { setLed(!ledState); return null; },
        is_lit: () => ledState
      })
    },
    os: {
      getcwd: () => (typeof getCwd === 'function' ? getCwd() : '/home/pi'),
      listdir: (p = '.') => (typeof listDir === 'function' ? listDir(p) : [])
    }
  };

  const builtins = {
    print: (...args) => {
      stdout.push(args.map((a) => (a && a.__pyBytes ? a.text : formatPy(a))).join(' '));
      return null;
    },
    len: (x) => (x == null ? 0 : typeof x === 'string' || Array.isArray(x) ? x.length : Object.keys(x).length),
    range: (...args) => {
      let start = 0, stop = 0, step = 1;
      if (args.length === 1) stop = args[0];
      else if (args.length === 2) { start = args[0]; stop = args[1]; }
      else { start = args[0]; stop = args[1]; step = args[2]; }
      const out = [];
      if (step === 0) throw { type: 'ValueError', msg: 'range() arg 3 must not be zero' };
      if (step > 0) for (let i = start; i < stop; i += step) out.push(i);
      else for (let i = start; i > stop; i += step) out.push(i);
      return out;
    },
    int: (x) => parseInt(x, 10),
    float: (x) => parseFloat(x),
    str: (x) => (x && x.__pyBytes ? x.text : formatPy(x)),
    bool: (x) => pyTruthy(x),
    list: (x = []) => (typeof x === 'string' ? x.split('') : Array.from(x)),
    abs: (x) => Math.abs(x),
    round: (x, d = 0) => Number(x.toFixed(d)),
    min: (...a) => Math.min(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    max: (...a) => Math.max(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    sum: (arr) => arr.reduce((a, b) => a + b, 0),
    sorted: (arr) => [...arr].sort((a, b) => (a > b ? 1 : a < b ? -1 : 0)),
    reversed: (arr) => [...arr].reverse(),
    enumerate: (arr, start = 0) => arr.map((v, i) => [i + start, v]),
    type: (x) => {
      if (x === null) return "<class 'NoneType'>";
      if (typeof x === 'boolean') return "<class 'bool'>";
      if (typeof x === 'number') return Number.isInteger(x) ? "<class 'int'>" : "<class 'float'>";
      if (typeof x === 'string') return "<class 'str'>";
      if (Array.isArray(x)) return "<class 'list'>";
      return "<class 'object'>";
    },
    input: () => ''
  };

  // Preprocess lines with indentation
  const rawLines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  const parsed = rawLines
    .map((raw, idx) => {
      const noComment = stripInlineComment(raw);
      const trimmed = noComment.trim();
      if (!trimmed) return null;
      const indent = noComment.match(/^\s*/)[0].replace(/\t/g, '    ').length;
      return { lineNo: idx + 1, indent, text: trimmed };
    })
    .filter(Boolean);

  function parseBlock(startIdx, minIndent) {
    const stmts = [];
    let i = startIdx;
    while (i < parsed.length) {
      const ln = parsed[i];
      if (ln.indent < minIndent) break;
      if (ln.indent > minIndent) {
        throw { type: 'IndentationError', line: ln.lineNo, msg: 'unexpected indent' };
      }

      const txt = ln.text;
      const headerMatch = txt.match(/^(if|elif|else|for|while|def)\b(.*):$/);
      if (headerMatch) {
        const kind = headerMatch[1];
        const rest = headerMatch[2].trim();
        let body = [];
        let nextIdx = i + 1;
        if (nextIdx < parsed.length && parsed[nextIdx].indent > ln.indent) {
          const res = parseBlock(nextIdx, parsed[nextIdx].indent);
          body = res.stmts;
          nextIdx = res.nextIdx;
        }
        stmts.push({ kind, rest, body, lineNo: ln.lineNo });
        i = nextIdx;
      } else {
        stmts.push({ kind: 'simple', text: txt, lineNo: ln.lineNo });
        i++;
      }
    }
    return { stmts, nextIdx: i };
  }

  function lookup(name, env) {
    if (name in env) return env[name];
    if (name in builtins) return builtins[name];
    throw { type: 'NameError', msg: `name '${name}' is not defined` };
  }

  function evalFString(inner, env, lineNo) {
    let out = '';
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === '{') {
        if (inner[i + 1] === '{') { out += '{'; i++; continue; }
        let depth = 1;
        let j = i + 1;
        while (j < inner.length && depth > 0) {
          if (inner[j] === '{') depth++;
          else if (inner[j] === '}') depth--;
          j++;
        }
        const expr = inner.slice(i + 1, j - 1).trim();
        const val = evalExpr(expr, env, lineNo);
        out += val && val.__pyBytes ? val.text : formatPy(val);
        i = j - 1;
      } else if (inner[i] === '\\' && i + 1 < inner.length) {
        const nx = inner[++i];
        out += nx === 'n' ? '\n' : nx === 't' ? '\t' : nx;
      } else out += inner[i];
    }
    return out;
  }

  function evalExpr(raw, env, lineNo) {
    const expr = raw.trim();
    if (!expr) return null;

    // Strip matching outer parentheses
    if (expr[0] === '(' && expr[expr.length - 1] === ')') {
      let depth = 0, wrapsAll = true, quote = null;
      for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (quote) { if (ch === quote && expr[i - 1] !== '\\') quote = null; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (depth === 0 && i < expr.length - 1) { wrapsAll = false; break; }
      }
      if (wrapsAll) return evalExpr(expr.slice(1, -1), env, lineNo);
    }

    // Literals
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return expr.includes('.') ? parseFloat(expr) : parseInt(expr, 10);

    // F-string or normal string
    if ((expr[0] === 'f' || expr[0] === 'F') && (expr[1] === '"' || expr[1] === "'") && expr[expr.length - 1] === expr[1]) {
      return evalFString(expr.slice(2, -1), env, lineNo);
    }
    if ((expr[0] === '"' || expr[0] === "'") && expr[expr.length - 1] === expr[0]) {
      // Confirm it is a single string literal (not `"a" + "b"`)
      let quote = expr[0], closedEarly = false;
      for (let i = 1; i < expr.length - 1; i++) {
        if (expr[i] === '\\') { i++; continue; }
        if (expr[i] === quote) { closedEarly = true; break; }
      }
      if (!closedEarly) {
        return expr.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\'/g, "'").replace(/\\"/g, '"');
      }
    }

    // Logical / comparison / arithmetic operators by precedence (lowest first)
    const opLevels = [
      ['or'],
      ['and'],
      ['not in', 'in', '==', '!=', '<=', '>=', '<', '>'],
      ['+', '-'],
      ['//', '*', '/', '%'],
      ['**']
    ];
    for (const ops of opLevels) {
      const hit = findTopLevelOp(expr, ops);
      if (hit) {
        const left = evalExpr(expr.slice(0, hit.idx), env, lineNo);
        if (hit.op === 'and') return pyTruthy(left) ? evalExpr(expr.slice(hit.idx + 3), env, lineNo) : left;
        if (hit.op === 'or') return pyTruthy(left) ? left : evalExpr(expr.slice(hit.idx + 2), env, lineNo);
        const right = evalExpr(expr.slice(hit.idx + hit.op.length), env, lineNo);
        switch (hit.op) {
          case '==': return left === right;
          case '!=': return left !== right;
          case '<':  return left < right;
          case '<=': return left <= right;
          case '>':  return left > right;
          case '>=': return left >= right;
          case 'in': return typeof right === 'string' ? right.includes(left) : Array.isArray(right) ? right.includes(left) : left in right;
          case 'not in': return !(typeof right === 'string' ? right.includes(left) : Array.isArray(right) ? right.includes(left) : left in right);
          case '+':
            if (Array.isArray(left) && Array.isArray(right)) return [...left, ...right];
            return left + right;
          case '-':  return left - right;
          case '*':
            if (typeof left === 'string' && typeof right === 'number') return left.repeat(Math.max(0, right));
            if (typeof right === 'string' && typeof left === 'number') return right.repeat(Math.max(0, left));
            return left * right;
          case '/':
            if (right === 0) throw { type: 'ZeroDivisionError', line: lineNo, msg: 'division by zero' };
            return left / right;
          case '//':
            if (right === 0) throw { type: 'ZeroDivisionError', line: lineNo, msg: 'integer division by zero' };
            return Math.floor(left / right);
          case '%':  return left % right;
          case '**': return Math.pow(left, right);
        }
      }
    }

    // Unary not / minus
    if (/^not\s+/.test(expr)) return !pyTruthy(evalExpr(expr.replace(/^not\s+/, ''), env, lineNo));
    if (expr[0] === '-') return -evalExpr(expr.slice(1), env, lineNo);

    // List literal
    if (expr[0] === '[' && expr[expr.length - 1] === ']') {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      return splitTopLevel(inner).map((p) => evalExpr(p, env, lineNo));
    }

    // Dict literal
    if (expr[0] === '{' && expr[expr.length - 1] === '}') {
      const inner = expr.slice(1, -1).trim();
      const obj = {};
      if (inner) {
        splitTopLevel(inner).forEach((pair) => {
          const ci = pair.indexOf(':');
          if (ci === -1) throw { type: 'SyntaxError', line: lineNo, msg: `invalid dict item: ${pair}` };
          const k = evalExpr(pair.slice(0, ci), env, lineNo);
          obj[k] = evalExpr(pair.slice(ci + 1), env, lineNo);
        });
      }
      return obj;
    }

    // Chained calls / attribute access / indexing (e.g. out.decode().strip(), LED(17).on(), items[0])
    const callIdx = (() => {
      let depth = 0, quote = null;
      for (let i = expr.length - 1; i >= 0; i--) {
        const ch = expr[i];
        if (quote) { if (ch === quote && expr[i - 1] !== '\\') quote = null; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === ')' || ch === ']') depth++;
        else if (ch === '(' || ch === '[') {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    })();

    if (callIdx > 0 && expr[expr.length - 1] === ')' && expr[callIdx] === '(') {
      const target = expr.slice(0, callIdx).trim();
      const argStr = expr.slice(callIdx + 1, -1).trim();
      const args = argStr ? splitTopLevel(argStr).map((a) => evalExpr(a, env, lineNo)) : [];
      const fn = evalExpr(target, env, lineNo);
      if (typeof fn !== 'function') throw { type: 'TypeError', line: lineNo, msg: `'${target}' is not callable` };
      return fn(...args);
    }

    if (callIdx > 0 && expr[expr.length - 1] === ']' && expr[callIdx] === '[') {
      const target = evalExpr(expr.slice(0, callIdx), env, lineNo);
      const index = evalExpr(expr.slice(callIdx + 1, -1), env, lineNo);
      if (Array.isArray(target) || typeof target === 'string') {
        const idx = index < 0 ? target.length + index : index;
        return target[idx];
      }
      return target?.[index];
    }

    // Attribute access (obj.attr)
    const dotIdx = (() => {
      let depth = 0, quote = null;
      for (let i = expr.length - 1; i >= 0; i--) {
        const ch = expr[i];
        if (quote) { if (ch === quote && expr[i - 1] !== '\\') quote = null; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === ')' || ch === ']') depth++;
        else if (ch === '(' || ch === '[') depth--;
        if (depth === 0 && ch === '.') return i;
      }
      return -1;
    })();
    if (dotIdx > 0) {
      const obj = evalExpr(expr.slice(0, dotIdx), env, lineNo);
      const attr = expr.slice(dotIdx + 1).trim();
      if (typeof obj === 'string') {
        if (attr === 'strip') return () => obj.trim();
        if (attr === 'upper') return () => obj.toUpperCase();
        if (attr === 'lower') return () => obj.toLowerCase();
        if (attr === 'split') return (sep = ' ') => obj.split(sep);
        if (attr === 'replace') return (a, b) => obj.split(a).join(b);
      }
      if (Array.isArray(obj)) {
        if (attr === 'append') return (v) => { obj.push(v); return null; };
        if (attr === 'pop') return () => obj.pop();
      }
      if (obj && typeof obj === 'object' && attr in obj) {
        const v = obj[attr];
        return typeof v === 'function' ? v.bind(obj) : v;
      }
      throw { type: 'AttributeError', line: lineNo, msg: `object has no attribute '${attr}'` };
    }

    if (/^[A-Za-z_]\w*$/.test(expr)) return lookup(expr, env);
    throw { type: 'SyntaxError', line: lineNo, msg: `invalid syntax: '${expr}'` };
  }

  function execBlock(stmts, env) {
    let i = 0;
    while (i < stmts.length) {
      const st = stmts[i];
      guardStep(st.lineNo);

      if (st.kind === 'if') {
        let matched = false;
        if (pyTruthy(evalExpr(st.rest, env, st.lineNo))) {
          const r = execBlock(st.body, env);
          if (r) return r;
          matched = true;
        }
        let j = i + 1;
        while (j < stmts.length && (stmts[j].kind === 'elif' || stmts[j].kind === 'else')) {
          const br = stmts[j];
          if (!matched) {
            if (br.kind === 'else' || pyTruthy(evalExpr(br.rest, env, br.lineNo))) {
              const r = execBlock(br.body, env);
              if (r) return r;
              matched = true;
            }
          }
          j++;
          if (br.kind === 'else') break;
        }
        i = j;
        continue;
      }

      if (st.kind === 'for') {
        const m = st.rest.match(/^([A-Za-z_]\w*)\s+in\s+(.+)$/);
        if (!m) throw { type: 'SyntaxError', line: st.lineNo, msg: `invalid for loop: ${st.rest}` };
        const iter = evalExpr(m[2], env, st.lineNo);
        const arr = typeof iter === 'string' ? iter.split('') : Array.isArray(iter) ? iter : Object.keys(iter || {});
        for (const item of arr) {
          guardStep(st.lineNo);
          env[m[1]] = item;
          const r = execBlock(st.body, env);
          if (r?.signal === 'break') break;
          if (r?.signal === 'return') return r;
        }
        i++;
        continue;
      }

      if (st.kind === 'while') {
        while (pyTruthy(evalExpr(st.rest, env, st.lineNo))) {
          guardStep(st.lineNo);
          const r = execBlock(st.body, env);
          if (r?.signal === 'break') break;
          if (r?.signal === 'return') return r;
        }
        i++;
        continue;
      }

      if (st.kind === 'def') {
        const m = st.rest.match(/^([A-Za-z_]\w*)\s*\((.*)\)$/);
        if (!m) throw { type: 'SyntaxError', line: st.lineNo, msg: `invalid function def: ${st.rest}` };
        const fname = m[1];
        const params = m[2].trim() ? splitTopLevel(m[2]) : [];
        const fnBody = st.body;
        env[fname] = (...callArgs) => {
          const local = Object.create(env);
          params.forEach((p, idx) => { local[p.trim()] = callArgs[idx]; });
          const r = execBlock(fnBody, local);
          return r?.signal === 'return' ? r.value : null;
        };
        i++;
        continue;
      }

      // Simple statements
      const txt = st.text;
      if (txt === 'pass') { i++; continue; }
      if (txt === 'break') return { signal: 'break' };
      if (txt === 'continue') return { signal: 'continue' };
      if (txt === 'return' || txt.startsWith('return ')) {
        const val = txt === 'return' ? null : evalExpr(txt.slice(7), env, st.lineNo);
        return { signal: 'return', value: val };
      }

      // Imports
      const fromMatch = txt.match(/^from\s+([A-Za-z_]\w*)\s+import\s+(.+)$/);
      if (fromMatch) {
        const mod = modules[fromMatch[1]];
        if (!mod) throw { type: 'ModuleNotFoundError', line: st.lineNo, msg: `No module named '${fromMatch[1]}'` };
        splitTopLevel(fromMatch[2]).forEach((name) => {
          if (!(name in mod)) throw { type: 'ImportError', line: st.lineNo, msg: `cannot import name '${name}'` };
          env[name] = mod[name];
        });
        i++;
        continue;
      }
      const impMatch = txt.match(/^import\s+([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?$/);
      if (impMatch) {
        const mod = modules[impMatch[1]];
        if (!mod) throw { type: 'ModuleNotFoundError', line: st.lineNo, msg: `No module named '${impMatch[1]}'` };
        env[impMatch[2] || impMatch[1]] = mod;
        i++;
        continue;
      }

      // Augmented assignments (+=, -=, *=, /=)
      const aug = txt.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
      if (aug) {
        const rhs = evalExpr(aug[3], env, st.lineNo);
        const cur = lookup(aug[1], env);
        if (aug[2] === '+=') env[aug[1]] = cur + rhs;
        if (aug[2] === '-=') env[aug[1]] = cur - rhs;
        if (aug[2] === '*=') env[aug[1]] = cur * rhs;
        if (aug[2] === '/=') env[aug[1]] = cur / rhs;
        i++;
        continue;
      }

      // Assignment (=) (skip ==, !=, <=, >=)
      let assignIdx = -1, depth = 0, quote = null;
      for (let k = 0; k < txt.length; k++) {
        const ch = txt[k];
        if (quote) { if (ch === '\\') { k++; continue; } if (ch === quote) quote = null; continue; }
        if (ch === '"' || ch === "'") { quote = ch; continue; }
        if (ch === '(' || ch === '[' || ch === '{') depth++;
        else if (ch === ')' || ch === ']' || ch === '}') depth--;
        if (depth === 0 && ch === '=' && txt[k + 1] !== '=' && !'!=<>'.includes(txt[k - 1] || '')) {
          assignIdx = k;
          break;
        }
      }
      if (assignIdx > 0) {
        const lhs = txt.slice(0, assignIdx).trim();
        const rhs = evalExpr(txt.slice(assignIdx + 1), env, st.lineNo);
        if (lhs.includes(',')) {
          const names = splitTopLevel(lhs);
          names.forEach((n, idx) => { env[n] = Array.isArray(rhs) ? rhs[idx] : rhs; });
        } else {
          env[lhs] = rhs;
        }
        i++;
        continue;
      }

      // Expression statement
      evalExpr(txt, env, st.lineNo);
      i++;
    }
    return null;
  }

  try {
    const globalEnv = {};
    const { stmts } = parseBlock(0, parsed[0]?.indent ?? 0);
    execBlock(stmts, globalEnv);
  } catch (err) {
    const lineInfo = err?.line ? ` (line ${err.line})` : '';
    errors.push(`${err?.type || 'Error'}${lineInfo}: ${err?.msg || err?.message || String(err)}`);
  }

  const elapsedMs = Math.max(0.1, ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
  return { stdout, errors, ledState, elapsedMs };
}
