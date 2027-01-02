/** Digital Electronics Engine: Base Conversion, Complements, Binary Math, K-Map & Quine-McCluskey */

export function parseInBase(str, base) {
  const clean = String(str || '').trim().toUpperCase();
  if (!clean) return NaN;
  const valid = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9A-F]+$/ }[base];
  if (!valid || !valid.test(clean)) return NaN;
  return parseInt(clean, base);
}

export function conversionSteps(val, targetBase) {
  if (!Number.isFinite(val) || val < 0) return [];
  const n = Math.floor(val);
  if (n === 0) return [`0 ÷ ${targetBase} = 0  R 0`];
  const digits = '0123456789ABCDEF';
  const steps = [];
  let cur = n;
  while (cur > 0) {
    const q = Math.floor(cur / targetBase);
    const r = cur % targetBase;
    steps.push(`${cur} ÷ ${targetBase} = ${q}  R ${digits[r]}`);
    cur = q;
  }
  return steps;
}

export function signedReps(val, bits = 8) {
  const minS = -(1 << (bits - 1));
  const maxS = (1 << (bits - 1)) - 1;
  const clamped = Math.max(minS, Math.min(maxS, Math.trunc(val)));
  const magMax = (1 << (bits - 1)) - 1;
  const mag = Math.min(Math.abs(clamped), magMax);
  const magBin = mag.toString(2).padStart(bits - 1, '0');
  const signMag = (clamped < 0 ? '1' : '0') + magBin;
  const ones = clamped < 0
    ? magBin.split('').map((b) => (b === '0' ? '1' : '0')).join('').padStart(bits, '1')
    : '0' + magBin;
  const twosVal = ((clamped % (1 << bits)) + (1 << bits)) % (1 << bits);
  const twos = twosVal.toString(2).padStart(bits, '0');
  return { clamped, signMag, ones, twos };
}

export function binaryToGray(n, bits = 4) {
  return (n ^ (n >> 1)).toString(2).padStart(bits, '0');
}

export function grayToBinary(g, bits = 4) {
  let n = g;
  for (let mask = g >> 1; mask !== 0; mask >>= 1) n ^= mask;
  return n.toString(2).padStart(bits, '0');
}

/* ---- Quine-McCluskey + Exact Implicant Solver (2, 3, or 4 variables) ---- */
const VAR_NAMES = ['A', 'B', 'C', 'D'];

function countOnes(pat) {
  let c = 0;
  for (const ch of pat) if (ch === '1') c++;
  return c;
}

function combinePatterns(a, b) {
  let diff = 0, out = '';
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) out += a[i];
    else { diff++; out += '-'; }
    if (diff > 1) return null;
  }
  return diff === 1 ? out : null;
}

function covers(pat, minterm, nVars) {
  const bin = minterm.toString(2).padStart(nVars, '0');
  for (let i = 0; i < nVars; i++) {
    if (pat[i] !== '-' && pat[i] !== bin[i]) return false;
  }
  return true;
}

export function patternToSopTerm(pat) {
  const parts = [];
  for (let i = 0; i < pat.length; i++) {
    if (pat[i] === '1') parts.push(VAR_NAMES[i]);
    else if (pat[i] === '0') parts.push(VAR_NAMES[i] + "'");
  }
  return parts.length ? parts.join('') : '1';
}

export function patternToPosClause(pat) {
  const parts = [];
  for (let i = 0; i < pat.length; i++) {
    if (pat[i] === '0') parts.push(VAR_NAMES[i]);
    else if (pat[i] === '1') parts.push(VAR_NAMES[i] + "'");
  }
  return parts.length ? `(${parts.join('+')})` : '0';
}

/**
 * Minimize a Boolean function using Quine-McCluskey + greedy essential cover.
 * states: array of length 2^nVars with values 0, 1, or 2 (don't-care X).
 */
export function solveKMap(states, nVars) {
  const minterms = [];
  const dontCares = [];
  const maxterms = [];
  states.forEach((v, i) => {
    if (v === 1) minterms.push(i);
    else if (v === 2) dontCares.push(i);
    else maxterms.push(i);
  });

  if (minterms.length === 0) {
    return {
      minterms, dontCares, maxterms,
      sopExpr: '0', posExpr: '0',
      primes: [], chosen: [], qmRounds: ['No minterms (all 0s or X) → F = 0'],
    };
  }
  if (maxterms.length === 0) {
    return {
      minterms, dontCares, maxterms,
      sopExpr: '1', posExpr: '1',
      primes: [{ pat: '-'.repeat(nVars), terms: [...minterms, ...dontCares] }],
      chosen: [{ pat: '-'.repeat(nVars), terms: [...minterms, ...dontCares] }],
      qmRounds: [`All cells are 1/X → F = 1`],
    };
  }

  const allOn = [...minterms, ...dontCares];
  let cur = allOn.map((m) => ({ pat: m.toString(2).padStart(nVars, '0'), terms: [m], used: false }));
  const primesMap = new Map();
  const qmRounds = [];
  let round = 0;

  while (cur.length) {
    qmRounds.push(`Round ${round}: ${cur.map((c) => `${c.pat}(${c.terms.join(',')})`).slice(0, 8).join(' · ')}${cur.length > 8 ? ' …' : ''}`);
    const nextMap = new Map();
    for (let i = 0; i < cur.length; i++) {
      for (let j = i + 1; j < cur.length; j++) {
        if (Math.abs(countOnes(cur[i].pat) - countOnes(cur[j].pat)) !== 1) continue;
        const comb = combinePatterns(cur[i].pat, cur[j].pat);
        if (comb) {
          cur[i].used = true;
          cur[j].used = true;
          if (!nextMap.has(comb)) {
            const merged = [...new Set([...cur[i].terms, ...cur[j].terms])].sort((a, b) => a - b);
            nextMap.set(comb, { pat: comb, terms: merged, used: false });
          }
        }
      }
    }
    cur.forEach((c) => { if (!c.used && !primesMap.has(c.pat)) primesMap.set(c.pat, c); });
    cur = [...nextMap.values()];
    round++;
  }

  const primes = [...primesMap.values()];
  const uncovered = new Set(minterms);
  const chosen = [];

  // 1) Essential prime implicants
  for (const m of minterms) {
    const cov = primes.filter((p) => covers(p.pat, m, nVars));
    if (cov.length === 1 && !chosen.includes(cov[0])) {
      chosen.push(cov[0]);
      cov[0].terms.forEach((t) => uncovered.delete(t));
    }
  }
  // 2) Greedy cover for remaining minterms (prefer fewest literals, then most covered)
  while (uncovered.size > 0) {
    let best = null, bestScore = -1;
    for (const p of primes) {
      if (chosen.includes(p)) continue;
      const gain = [...uncovered].filter((m) => covers(p.pat, m, nVars)).length;
      const dashes = (p.pat.match(/-/g) || []).length;
      const score = gain * 100 + dashes * 10;
      if (gain > 0 && score > bestScore) { best = p; bestScore = score; }
    }
    if (!best) break;
    chosen.push(best);
    best.terms.forEach((t) => uncovered.delete(t));
  }

  const sopExpr = chosen.map((p) => patternToSopTerm(p.pat)).join(' + ');

  // Compute dual POS from maxterms (swap 0<->1)
  const dualStates = states.map((v) => (v === 0 ? 1 : (v === 1 ? 0 : 2)));
  const dualRes = solveKMapCore(dualStates, nVars);
  const posExpr = dualRes.length ? dualRes.map((p) => patternToPosClause(p.pat)).join('') : '1';

  return { minterms, dontCares, maxterms, sopExpr, posExpr, primes, chosen, qmRounds };
}

function solveKMapCore(states, nVars) {
  const minterms = [];
  const allOn = [];
  states.forEach((v, i) => {
    if (v === 1) { minterms.push(i); allOn.push(i); }
    else if (v === 2) allOn.push(i);
  });
  if (!minterms.length) return [];
  let cur = allOn.map((m) => ({ pat: m.toString(2).padStart(nVars, '0'), terms: [m], used: false }));
  const primesMap = new Map();
  while (cur.length) {
    const nextMap = new Map();
    for (let i = 0; i < cur.length; i++) {
      for (let j = i + 1; j < cur.length; j++) {
        if (Math.abs(countOnes(cur[i].pat) - countOnes(cur[j].pat)) !== 1) continue;
        const comb = combinePatterns(cur[i].pat, cur[j].pat);
        if (comb) {
          cur[i].used = true; cur[j].used = true;
          if (!nextMap.has(comb)) nextMap.set(comb, { pat: comb, terms: [...new Set([...cur[i].terms, ...cur[j].terms])], used: false });
        }
      }
    }
    cur.forEach((c) => { if (!c.used && !primesMap.has(c.pat)) primesMap.set(c.pat, c); });
    cur = [...nextMap.values()];
  }
  const primes = [...primesMap.values()];
  const uncovered = new Set(minterms);
  const chosen = [];
  for (const m of minterms) {
    const cov = primes.filter((p) => covers(p.pat, m, nVars));
    if (cov.length === 1 && !chosen.includes(cov[0])) {
      chosen.push(cov[0]);
      cov[0].terms.forEach((t) => uncovered.delete(t));
    }
  }
  while (uncovered.size > 0) {
    let best = null, bestScore = -1;
    for (const p of primes) {
      if (chosen.includes(p)) continue;
      const gain = [...uncovered].filter((m) => covers(p.pat, m, nVars)).length;
      const dashes = (p.pat.match(/-/g) || []).length;
      const score = gain * 100 + dashes * 10;
      if (gain > 0 && score > bestScore) { best = p; bestScore = score; }
    }
    if (!best) break;
    chosen.push(best);
    best.terms.forEach((t) => uncovered.delete(t));
  }
  return chosen;
}
