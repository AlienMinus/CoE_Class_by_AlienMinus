/* Offline Python 3 Interpreter for Slide 21 (supports all 6 Lab-based presets!) */
const MAX_STEPS = 4000;

function formatPy(v, repr = false) {
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'string') return repr ? `'${v}'` : v;
  if (v instanceof Set) return '{' + [...v].map((x) => formatPy(x, true)).join(', ') + '}';
  if (Array.isArray(v)) return '[' + v.map((x) => formatPy(x, true)).join(', ') + ']';
  if (typeof v === 'object') {
    if (v.__cls) return `<class '${v.__cls}'>`;
    if (v.__inst) return `<${v.__inst} object>`;
    return '{' + Object.entries(v).map(([k, val]) => `${formatPy(k, true)}: ${formatPy(val, true)}`).join(', ') + '}';
  }
  return String(v);
}

function truthy(v) {
  if (v === null || v === undefined || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof Set) return v.size > 0;
  if (typeof v === 'object') return Object.keys(v).length > 0;
  return true;
}

function splitTop(str, sep = ',') {
  const out = []; let cur = '', d = 0, q = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (q) { cur += ch; if (ch === '\\' && i + 1 < str.length) cur += str[++i]; else if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
    if (ch === sep && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim() !== '') out.push(cur.trim());
  return out;
}

function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '\\') { i++; continue; } if (ch === q) q = null; }
    else if (ch === '"' || ch === "'") q = ch;
    else if (ch === '#') return line.slice(0, i);
  }
  return line;
}

function findOp(expr, ops) {
  let d = 0, q = null;
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; continue; }
    if (')]}'.includes(ch)) d++; else if ('([{'.includes(ch)) d--;
    if (d !== 0) continue;
    for (const op of ops) {
      if (i - op.length + 1 < 0 || expr.slice(i - op.length + 1, i + 1) !== op) continue;
      const b = expr[i - op.length], a = expr[i + 1];
      if (/^[a-z]/.test(op) && ((b && /\w/.test(b)) || (a && /\w/.test(a)))) continue;
      if ((op === '+' || op === '-') && (i === 0 || '+-*/%(=,[{:'.includes(expr.slice(0, i).trimEnd().slice(-1) || '('))) continue;
      if (op === '*' && (b === '*' || a === '*')) continue;
      if (op === '/' && (b === '/' || a === '/')) continue;
      if ((op === '<' || op === '>') && a === '=') continue;
      return { idx: i - op.length + 1, op };
    }
  }
  return null;
}

export function sliceSeq(seq, start, stop, step = 1) {
  const isStr = typeof seq === 'string';
  const arr = isStr ? seq.split('') : Array.from(seq);
  const len = arr.length, st = step == null ? 1 : Number(step);
  if (st === 0) throw { type: 'ValueError', msg: 'slice step cannot be zero' };
  const norm = (v, def) => {
    if (v == null || v === '') return def;
    let n = Number(v); if (n < 0) n += len;
    return st > 0 ? Math.max(0, Math.min(len, n)) : Math.max(-1, Math.min(len - 1, n));
  };
  const s0 = norm(start, st > 0 ? 0 : len - 1), s1 = norm(stop, st > 0 ? len : -1), out = [];
  if (st > 0) for (let i = s0; i < s1; i += st) out.push(arr[i]);
  else for (let i = s0; i > s1; i += st) out.push(arr[i]);
  return isStr ? out.join('') : out;
}

export function runPy(source, { vfs = {} } = {}) {
  const stdout = [], errors = [];
  let steps = 0;
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const guard = (ln) => { if (++steps > MAX_STEPS) throw { type: 'RuntimeError', line: ln, msg: 'Loop limit exceeded' }; };

  const mods = {
    math: { pi: Math.PI, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, floor: Math.floor, ceil: Math.ceil },
    json: { loads: (s) => JSON.parse(s), dumps: (o) => JSON.stringify(o) }
  };
  const builtins = {
    print: (...a) => { stdout.push(a.map((x) => formatPy(x)).join(' ')); return null; },
    len: (x) => (x instanceof Set ? x.size : x == null ? 0 : typeof x === 'string' || Array.isArray(x) ? x.length : Object.keys(x).length),
    range: (...a) => {
      let s = 0, e = 0, st = 1;
      if (a.length === 1) e = a[0]; else if (a.length === 2) { s = a[0]; e = a[1]; } else { s = a[0]; e = a[1]; st = a[2]; }
      const out = [];
      if (st > 0) for (let i = s; i < e; i += st) out.push(i); else if (st < 0) for (let i = s; i > e; i += st) out.push(i);
      return out;
    },
    sum: (x) => [...x].reduce((a, b) => a + b, 0),
    min: (...a) => Math.min(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    max: (...a) => Math.max(...(a.length === 1 && Array.isArray(a[0]) ? a[0] : a)),
    abs: (x) => Math.abs(x),
    round: (x, d = 0) => Number(x.toFixed(d)),
    int: (x) => { const n = parseInt(x, 10); if (Number.isNaN(n)) throw { type: 'ValueError', msg: `bad int: ${x}` }; return n; },
    float: (x) => parseFloat(x),
    str: (x) => formatPy(x),
    list: (x = []) => (x instanceof Set ? [...x] : Array.from(x)),
    set: (x = []) => new Set(x),
    sorted: (x) => [...x].sort((a, b) => (a > b ? 1 : a < b ? -1 : 0)),
    open: (fname, mode = 'r') => ({
      read: () => vfs[fname] ?? '',
      write: (txt) => { vfs[fname] = mode.includes('a') ? (vfs[fname] || '') + txt : String(txt); return String(txt).length; },
      close: () => null
    })
  };

  function bracketDelta(str) {
    let d = 0, q = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (q) { if (ch === '\\') { i++; continue; } if (ch === q) q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if ('([{'.includes(ch)) d++;
      else if (')]}'.includes(ch)) d--;
    }
    return d;
  }

  const parsed = [];
  const rawLines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  for (let idx = 0; idx < rawLines.length; idx++) {
    const nc = stripComment(rawLines[idx]);
    const text = nc.trim();
    if (!text) continue;
    const indent = nc.match(/^\s*/)[0].replace(/\t/g, '    ').length;
    let combined = text;
    let depth = bracketDelta(text);
    const startLine = idx + 1;
    while (depth > 0 && idx + 1 < rawLines.length) {
      idx++;
      const nextText = stripComment(rawLines[idx]).trim();
      if (!nextText) continue;
      combined += ' ' + nextText;
      depth += bracketDelta(nextText);
    }
    parsed.push({ lineNo: startLine, indent, text: combined });
  }

  function parseBlock(idx, minInd) {
    const stmts = []; let i = idx;
    while (i < parsed.length) {
      const ln = parsed[i];
      if (ln.indent < minInd) break;
      if (ln.indent > minInd) throw { type: 'IndentationError', line: ln.lineNo, msg: 'unexpected indent' };
      const hm = ln.text.match(/^(if|elif|else|for|while|def|class|try|except|finally|with)\b(.*):$/);
      if (hm) {
        let body = [], next = i + 1;
        if (next < parsed.length && parsed[next].indent > ln.indent) {
          const r = parseBlock(next, parsed[next].indent); body = r.stmts; next = r.nextIdx;
        }
        stmts.push({ kind: hm[1], rest: hm[2].trim(), body, lineNo: ln.lineNo }); i = next;
      } else { stmts.push({ kind: 'simple', text: ln.text, lineNo: ln.lineNo }); i++; }
    }
    return { stmts, nextIdx: i };
  }

  function evalFString(inner, env, ln) {
    let out = '';
    for (let i = 0; i < inner.length; i++) {
      if (inner[i] === '{') {
        let d = 1, j = i + 1;
        while (j < inner.length && d > 0) { if (inner[j] === '{') d++; else if (inner[j] === '}') d--; j++; }
        out += formatPy(evalExpr(inner.slice(i + 1, j - 1), env, ln)); i = j - 1;
      } else out += inner[i];
    }
    return out;
  }

  function evalExpr(raw, env, ln) {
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
      if (wraps) { const p = splitTop(expr.slice(1, -1)); return p.length > 1 ? p.map((x) => evalExpr(x, env, ln)) : evalExpr(expr.slice(1, -1), env, ln); }
    }
    if (expr === 'True') return true; if (expr === 'False') return false; if (expr === 'None') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return expr.includes('.') ? parseFloat(expr) : parseInt(expr, 10);
    if ((expr[0] === 'f' || expr[0] === 'F') && (expr[1] === '"' || expr[1] === "'") && expr[expr.length - 1] === expr[1]) return evalFString(expr.slice(2, -1), env, ln);
    if ((expr[0] === '"' || expr[0] === "'") && expr[expr.length - 1] === expr[0]) {
      let closed = false;
      for (let i = 1; i < expr.length - 1; i++) { if (expr[i] === '\\') { i++; continue; } if (expr[i] === expr[0]) { closed = true; break; } }
      if (!closed) return expr.slice(1, -1).replace(/\\n/g, '\n');
    }
    if (expr[0] === '[' && expr[expr.length - 1] === ']') {
      const inner = expr.slice(1, -1).trim();
      const cm = inner.match(/^(.+?)\s+for\s+([A-Za-z_]\w*)\s+in\s+(.+?)(?:\s+if\s+(.+))?$/);
      if (cm) {
        const [, me, vn, ie, ce] = cm, seq = evalExpr(ie, env, ln), out = [];
        for (const it of seq) { guard(ln); const loc = Object.create(env); loc[vn] = it; if (!ce || truthy(evalExpr(ce, loc, ln))) out.push(evalExpr(me, loc, ln)); }
        return out;
      }
      return inner ? splitTop(inner).map((p) => evalExpr(p, env, ln)) : [];
    }
    if (expr[0] === '{' && expr[expr.length - 1] === '}') {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return {};
      const items = splitTop(inner);
      if (items[0].includes(':')) {
        const o = {}; items.forEach((p) => { const ci = p.indexOf(':'); o[evalExpr(p.slice(0, ci), env, ln)] = evalExpr(p.slice(ci + 1), env, ln); });
        return o;
      }
      return new Set(items.map((p) => evalExpr(p, env, ln)));
    }
    for (const ops of [['or'], ['and'], ['not in', 'in', '==', '!=', '<=', '>=', '<', '>'], ['+', '-'], ['//', '*', '/', '%'], ['**']]) {
      const hit = findOp(expr, ops);
      if (hit) {
        const l = evalExpr(expr.slice(0, hit.idx), env, ln);
        if (hit.op === 'and') return truthy(l) ? evalExpr(expr.slice(hit.idx + 3), env, ln) : l;
        if (hit.op === 'or') return truthy(l) ? l : evalExpr(expr.slice(hit.idx + 2), env, ln);
        const r = evalExpr(expr.slice(hit.idx + hit.op.length), env, ln);
        if (hit.op === '==') return l === r; if (hit.op === '!=') return l !== r;
        if (hit.op === '<') return l < r; if (hit.op === '<=') return l <= r;
        if (hit.op === '>') return l > r; if (hit.op === '>=') return l >= r;
        if (hit.op === 'in') return r instanceof Set ? r.has(l) : Array.isArray(r) ? r.includes(l) : String(r).includes(l);
        if (hit.op === 'not in') return !(r instanceof Set ? r.has(l) : Array.isArray(r) ? r.includes(l) : String(r).includes(l));
        if (hit.op === '+') return Array.isArray(l) && Array.isArray(r) ? [...l, ...r] : l + r;
        if (hit.op === '-') return l - r; if (hit.op === '*') return typeof l === 'string' ? l.repeat(Math.max(0, r)) : l * r;
        if (hit.op === '/') { if (r === 0) throw { type: 'ZeroDivisionError', line: ln, msg: 'division by zero' }; return l / r; }
        if (hit.op === '//') { if (r === 0) throw { type: 'ZeroDivisionError', line: ln, msg: 'division by zero' }; return Math.floor(l / r); }
        if (hit.op === '%') return l % r; if (hit.op === '**') return Math.pow(l, r);
      }
    }
    if (/^not\s+/.test(expr)) return !truthy(evalExpr(expr.replace(/^not\s+/, ''), env, ln));
    if (expr[0] === '-') return -evalExpr(expr.slice(1), env, ln);

    let ci = -1, d = 0, q = null;
    for (let i = expr.length - 1; i >= 0; i--) {
      const ch = expr[i];
      if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ')' || ch === ']') d++; else if (ch === '(' || ch === '[') { d--; if (d === 0) { ci = i; break; } }
    }
    if (ci > 0 && expr[expr.length - 1] === ')' && expr[ci] === '(') {
      const fn = evalExpr(expr.slice(0, ci), env, ln), as = expr.slice(ci + 1, -1).trim();
      const args = as ? splitTop(as).map((a) => evalExpr(a, env, ln)) : [];
      if (typeof fn !== 'function') throw { type: 'TypeError', line: ln, msg: 'not callable' };
      return fn(...args);
    }
    if (ci > 0 && expr[expr.length - 1] === ']' && expr[ci] === '[') {
      const t = evalExpr(expr.slice(0, ci), env, ln), inside = expr.slice(ci + 1, -1).trim();
      if (inside.includes(':')) { const sp = inside.split(':').map((p) => (p.trim() === '' ? null : evalExpr(p, env, ln))); return sliceSeq(t, sp[0], sp[1], sp[2] ?? 1); }
      const k = evalExpr(inside, env, ln);
      return Array.isArray(t) || typeof t === 'string' ? t[k < 0 ? t.length + k : k] : t?.[k];
    }

    let di = -1; d = 0; q = null;
    for (let i = expr.length - 1; i >= 0; i--) {
      const ch = expr[i];
      if (q) { if (ch === q && expr[i - 1] !== '\\') q = null; continue; }
      if (ch === '"' || ch === "'") { q = ch; continue; }
      if (ch === ')' || ch === ']') d++; else if (ch === '(' || ch === '[') d--;
      if (d === 0 && ch === '.') { di = i; break; }
    }
    if (di > 0) {
      const obj = evalExpr(expr.slice(0, di), env, ln), attr = expr.slice(di + 1).trim();
      if (typeof obj === 'string') {
        if (attr === 'lower') return () => obj.toLowerCase();
        if (attr === 'upper') return () => obj.toUpperCase();
        if (attr === 'strip') return () => obj.trim();
        if (attr === 'split') return (sep) => (sep === undefined ? obj.trim().split(/\s+/).filter(Boolean) : obj.split(sep));
        if (attr === 'replace') return (a, b) => obj.split(a).join(b);
        if (attr === 'endswith') return (s) => obj.endsWith(s);
        if (attr === 'startswith') return (s) => obj.startsWith(s);
      }
      if (Array.isArray(obj)) {
        if (attr === 'append') return (v) => { obj.push(v); return null; };
        if (attr === 'extend') return (vs) => { obj.push(...vs); return null; };
        if (attr === 'pop') return () => obj.pop();
      }
      if (obj && typeof obj === 'object' && !(obj instanceof Set)) {
        if (attr === 'get') return (k, def = null) => (k in obj ? obj[k] : def);
        if (attr === 'keys') return () => Object.keys(obj);
        if (attr === 'values') return () => Object.values(obj);
        if (attr in obj) return obj[attr];
      }
      throw { type: 'AttributeError', line: ln, msg: `no attribute '${attr}'` };
    }
    if (/^[A-Za-z_]\w*$/.test(expr)) {
      if (expr in env) return env[expr]; if (expr in builtins) return builtins[expr];
      throw { type: 'NameError', line: ln, msg: `name '${expr}' is not defined` };
    }
    throw { type: 'SyntaxError', line: ln, msg: `invalid syntax: ${expr}` };
  }

  function bindDef(st, env, isMethod = false) {
    const m = st.rest.match(/^([A-Za-z_]\w*)\s*\((.*)\)$/);
    const params = m[2].trim() ? splitTop(m[2]).map((p) => { const eq = p.indexOf('='); return eq > 0 ? { n: p.slice(0, eq).trim(), d: p.slice(eq + 1).trim() } : { n: p.trim(), d: null }; }) : [];
    const fn = (...a) => {
      const loc = Object.create(env);
      params.forEach((p, i) => { loc[p.n] = i < a.length ? a[i] : p.d !== null ? evalExpr(p.d, env, st.lineNo) : null; });
      const r = execBlock(st.body, loc); return r?.sig === 'ret' ? r.val : null;
    };
    if (!isMethod) env[m[1]] = fn;
    return { name: m[1], fn };
  }

  function execBlock(stmts, env) {
    for (let i = 0; i < stmts.length; i++) {
      const st = stmts[i]; guard(st.lineNo);
      if (st.kind === 'if') {
        let matched = false;
        if (truthy(evalExpr(st.rest, env, st.lineNo))) { const r = execBlock(st.body, env); if (r) return r; matched = true; }
        let j = i + 1;
        while (j < stmts.length && (stmts[j].kind === 'elif' || stmts[j].kind === 'else')) {
          const br = stmts[j];
          if (!matched && (br.kind === 'else' || truthy(evalExpr(br.rest, env, br.lineNo)))) { const r = execBlock(br.body, env); if (r) return r; matched = true; }
          j++; if (br.kind === 'else') break;
        }
        i = j - 1; continue;
      }
      if (st.kind === 'try') {
        const hs = []; let eb = null, fb = null, j = i + 1;
        while (j < stmts.length && ['except', 'else', 'finally'].includes(stmts[j].kind)) {
          if (stmts[j].kind === 'except') hs.push(stmts[j]); else if (stmts[j].kind === 'else') eb = stmts[j]; else fb = stmts[j]; j++;
        }
        let ret = null, threw = false;
        try { ret = execBlock(st.body, env); }
        catch (err) {
          threw = true; const match = hs.find((h) => !h.rest || h.rest.startsWith(err?.type || 'Exception'));
          if (match) ret = execBlock(match.body, env); else { if (fb) execBlock(fb.body, env); throw err; }
        }
        if (!threw && eb && !ret) ret = execBlock(eb.body, env);
        if (fb) execBlock(fb.body, env);
        if (ret) return ret; i = j - 1; continue;
      }
      if (st.kind === 'with') {
        const m = st.rest.match(/^(.+?)\s+as\s+([A-Za-z_]\w*)$/);
        const obj = evalExpr(m[1], env, st.lineNo); env[m[2]] = obj;
        const r = execBlock(st.body, env); obj?.close?.(); if (r) return r; continue;
      }
      if (st.kind === 'for') {
        const m = st.rest.match(/^(.+?)\s+in\s+(.+)$/);
        for (const it of evalExpr(m[2], env, st.lineNo)) {
          guard(st.lineNo); env[m[1].trim()] = it;
          const r = execBlock(st.body, env); if (r?.sig === 'brk') break; if (r?.sig === 'ret') return r;
        }
        continue;
      }
      if (st.kind === 'while') {
        while (truthy(evalExpr(st.rest, env, st.lineNo))) {
          guard(st.lineNo); const r = execBlock(st.body, env); if (r?.sig === 'brk') break; if (r?.sig === 'ret') return r;
        }
        continue;
      }
      if (st.kind === 'def') { bindDef(st, env); continue; }
      if (st.kind === 'class') {
        const cname = st.rest.split('(')[0].trim(), methods = {}, clsAttrs = {};
        st.body.forEach((bst) => {
          if (bst.kind === 'def') { const { name, fn } = bindDef(bst, env, true); methods[name] = fn; }
          else if (bst.kind === 'simple' && bst.text.includes('=')) {
            const ei = bst.text.indexOf('='); clsAttrs[bst.text.slice(0, ei).trim()] = evalExpr(bst.text.slice(ei + 1), env, bst.lineNo);
          }
        });
        const ctor = (...args) => {
          const inst = { __inst: cname, ...clsAttrs };
          Object.entries(methods).forEach(([mn, mf]) => { inst[mn] = (...ma) => mf(inst, ...ma); });
          if (methods.__init__) methods.__init__(inst, ...args);
          return inst;
        };
        ctor.__cls = cname; env[cname] = ctor; continue;
      }
      const txt = st.text;
      if (txt === 'pass') continue; if (txt === 'break') return { sig: 'brk' };
      if (txt === 'return' || txt.startsWith('return ')) return { sig: 'ret', val: txt === 'return' ? null : evalExpr(txt.slice(7), env, st.lineNo) };
      const im = txt.match(/^import\s+([A-Za-z_]\w*)$/); if (im && mods[im[1]]) { env[im[1]] = mods[im[1]]; continue; }

      // Index or attribute or plain assignment
      let eq = -1, d = 0, q = null;
      for (let k = 0; k < txt.length; k++) {
        const ch = txt[k];
        if (q) { if (ch === '\\') { k++; continue; } if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'") { q = ch; continue; }
        if ('([{'.includes(ch)) d++; else if (')]}'.includes(ch)) d--;
        if (d === 0 && ch === '=' && txt[k + 1] !== '=' && !'!=<>'.includes(txt[k - 1] || '')) { eq = k; break; }
      }
      if (eq > 0) {
        const lhs = txt.slice(0, eq).trim(), rhs = evalExpr(txt.slice(eq + 1), env, st.lineNo);
        const br = lhs.indexOf('[');
        if (br > 0 && lhs.endsWith(']')) {
          const obj = evalExpr(lhs.slice(0, br), env, st.lineNo), key = evalExpr(lhs.slice(br + 1, -1), env, st.lineNo);
          obj[key] = rhs;
        } else if (lhs.lastIndexOf('.') > 0) {
          const di = lhs.lastIndexOf('.'), obj = evalExpr(lhs.slice(0, di), env, st.lineNo);
          obj[lhs.slice(di + 1).trim()] = rhs;
        } else env[lhs] = rhs;
        continue;
      }
      evalExpr(txt, env, st.lineNo);
    }
    return null;
  }

  try { const { stmts } = parseBlock(0, parsed[0]?.indent ?? 0); execBlock(stmts, {}); }
  catch (err) { errors.push(`${err?.type || 'Error'}${err?.line ? ` (line ${err.line})` : ''}: ${err?.msg || String(err)}`); }
  return { stdout, errors, elapsedMs: Math.max(0.1, (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) };
}
