/* ==========================================================================
   Cyber Security & Cyber Laws Interactive Lab Controllers (Slides 21–26)
   ========================================================================== */

export function wireCyberLabs(root) {
  wireBasics(root);
  wireModels(root);
  wireBlockchain(root);
  wireForensics(root);
  wireCyberLaw(root);
  wireCyberQuiz(root);
}

/* ---- Slide 21: Password Entropy & Caesar Cipher ---- */
function wireBasics(root) {
  const pwEl = root.querySelector('#cy-pw'), shEl = root.querySelector('#cy-sh');
  if (!pwEl && !shEl) return;
  const calcPw = () => {
    const pw = pwEl?.value || '';
    let pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/[0-9]/.test(pw)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(pw)) pool += 32;
    const ent = pw.length && pool ? Math.round(pw.length * Math.log2(pool)) : 0;
    const rate = ent < 35 ? 'WEAK' : (ent < 55 ? 'FAIR' : (ent < 75 ? 'STRONG' : 'ELITE'));
    root.querySelector('#cy-ent').textContent = `${ent} bits`;
    const rEl = root.querySelector('#cy-rate');
    rEl.textContent = rate;
    rEl.style.color = ent < 35 ? '#f43f5e' : (ent < 55 ? '#f59e0b' : '#22c55e');
  };
  const calcSh = () => {
    const sh = parseInt(shEl?.value || '3', 10);
    root.querySelector('#cy-shv').textContent = String(sh);
    const plain = 'HELLO LINUX';
    const enc = plain.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + sh) % 26) + 65));
    root.querySelector('#cy-enc').textContent = `${plain} → ${enc}`;
  };
  pwEl?.addEventListener('input', calcPw);
  shEl?.addEventListener('input', calcSh);
  calcPw(); calcSh();
}

/* ---- Slide 22: Security Domain Switcher + XSS/SQLi Scanner ---- */
function wireModels(root) {
  const desc = root.querySelector('#sec-dom-desc');
  if (!desc) return;
  const DOMS = {
    info: '<strong>Information Security Models:</strong> <strong>Bell-LaPadula</strong> (Confidentiality: no read up, no write down) · <strong>Biba</strong> (Integrity: no read down, no write up) · <strong>Clark-Wilson</strong> &amp; <strong>RBAC</strong>.',
    net: '<strong>Network Security:</strong> Firewalls, DMZ segmentation, VPN/IPsec, TLS 1.3, IDS/IPS, zero-trust micro-segmentation &amp; DDoS scrubbing.',
    os: '<strong>OS Security:</strong> Least privilege, SELinux/AppArmor MAC, ASLR/DEP memory guards, kernel patching &amp; sandboxing (namespaces/cgroups).',
    web: '<strong>Web Security (OWASP Top 10):</strong> Defend against SQLi, XSS, CSRF, SSRF, broken auth &amp; insecure deserialization.',
    mail: '<strong>Mail Security:</strong> <strong>SPF</strong> (authorized IPs), <strong>DKIM</strong> (crypto signature), <strong>DMARC</strong> (policy) + PGP / S/MIME end-to-end encryption.',
    mob: '<strong>Mobile Device Security:</strong> App sandboxing, MDM remote wipe, signed APKs/IPAs, encrypted storage &amp; permission hygiene.',
    cloud: '<strong>Cloud Security:</strong> <strong>Shared Responsibility Model</strong> — provider secures physical/hypervisor; YOU secure IAM, data, buckets &amp; configs!',
  };
  root.querySelectorAll('[data-sdom]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-sdom]').forEach((x) => x.classList.toggle('is-active', x === b));
    desc.innerHTML = DOMS[b.dataset.sdom];
  }));

  const injEl = root.querySelector('#sec-inj'), out = root.querySelector('#sec-inj-out');
  const scan = () => {
    const v = injEl?.value || '';
    const isSqli = /('\s*or\s+|--|;\s*drop|union\s+select)/i.test(v);
    const isXss = /<\s*script|onerror\s*=|javascript:/i.test(v);
    if (isSqli) { out.textContent = '⚠ SQLi DETECTED! Use parameterized queries ($1 / ?).'; out.style.color = '#f43f5e'; }
    else if (isXss) { out.textContent = '⚠ XSS DETECTED! Escape HTML entities + set CSP header.'; out.style.color = '#f59e0b'; }
    else { out.textContent = '✓ CLEAN INPUT (no known SQLi/XSS pattern).'; out.style.color = '#22c55e'; }
  };
  injEl?.addEventListener('input', scan);
  root.querySelectorAll('[data-inj]').forEach((b) => b.addEventListener('click', () => { injEl.value = b.dataset.inj; scan(); }));
  scan();
}

/* ---- Slide 23: Live Mini-Blockchain Hash Chain ---- */
function miniHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).toUpperCase().padStart(8, '0');
}

function wireBlockchain(root) {
  const wrap = root.querySelector('#bc-chain');
  if (!wrap) return;
  const orig = ['Genesis: Alice→Bob 5', 'Bob→Cara 3', 'Cara→Dev 1'];
  let data = [...orig];
  const origHashes = [];
  let prev = '00000000';
  orig.forEach((d) => { const h = miniHash(prev + '|' + d); origHashes.push(h); prev = h; });

  const render = () => {
    let pHash = '00000000';
    let broken = false;
    wrap.innerHTML = data.map((d, i) => {
      const curHash = miniHash(pHash + '|' + d);
      const valid = curHash === origHashes[i];
      if (!valid) broken = true;
      const html = `<div class="net-card" style="padding:8px 10px;border-color:${valid ? '#22c55e' : '#f43f5e'};background:${valid ? 'rgba(34,197,94,0.08)' : 'rgba(244,63,94,0.12)'};">
        <div class="net-lbl"><span>Block #${i + 1}</span><span>${valid ? 'VALID ✓' : 'HASH MISMATCH ✕'}</span></div>
        <div class="net-mono" style="font-size:0.68rem;">Data: ${d}<br>Prev: ${pHash} → Hash: <strong>${curHash}</strong></div>
      </div>`;
      pHash = curHash;
      return html;
    }).join('');
    const st = root.querySelector('#bc-status');
    st.textContent = broken ? 'Chain Integrity: BROKEN ✕ (Cascade detected!)' : 'Chain Integrity: VALID ✓ (All hashes linked)';
    st.style.color = broken ? '#f43f5e' : '#22c55e';
  };
  root.querySelector('#bc-tamper')?.addEventListener('click', () => { data[0] = 'Genesis: Alice→Bob 5000'; render(); });
  root.querySelector('#bc-reset')?.addEventListener('click', () => { data = [...orig]; render(); });
  render();
}

/* ---- Slide 24: 6-Phase Incident Response + Stylometry ---- */
function wireForensics(root) {
  const irBtns = root.querySelector('#ir-btns'), irDesc = root.querySelector('#ir-desc');
  if (irBtns) {
    const PHASES = [
      ['1. Prep', '<strong>Preparation:</strong> Maintain IR playbooks, backups, SIEM logging &amp; forensic jump kits before a breach hits.'],
      ['2. Identify', '<strong>Identification:</strong> Detect anomaly via IDS/SIEM, triage scope, preserve volatile RAM &amp; timeline logs.'],
      ['3. Contain', '<strong>Containment:</strong> Isolate infected VLAN/host immediately — keep evidence intact (don’t blindly reboot!).'],
      ['4. Eradicate', '<strong>Eradication:</strong> Remove malware/rootkits, rotate compromised credentials &amp; patch root vulnerability.'],
      ['5. Recover', '<strong>Recovery:</strong> Restore from verified clean backups and monitor closely for re-infection.'],
      ['6. Lessons', '<strong>Lessons Learned:</strong> Hold blameless post-mortem, update controls, and finalize forensic evidence report.'],
    ];
    irBtns.innerHTML = PHASES.map(([t], i) => `<button type="button" class="net-chip${i===0?' is-active':''}" data-ir="${i}">${t}</button>`).join('');
    const show = (i) => {
      irBtns.querySelectorAll('[data-ir]').forEach((b, k) => b.classList.toggle('is-active', k === i));
      if (irDesc) irDesc.innerHTML = PHASES[i][1];
    };
    irBtns.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => show(parseInt(b.dataset.ir, 10))));
    show(0);
  }
  const sty = root.querySelector('#sty-in');
  if (sty) {
    const analyze = () => {
      const txt = sty.value || '';
      const words = txt.trim().split(/\s+/).filter(Boolean);
      const avgLen = words.length ? (words.reduce((s, w) => s + w.replace(/[^a-zA-Z]/g, '').length, 0) / words.length).toFixed(1) : '0.0';
      const ex = txt.length ? (((txt.match(/!/g) || []).length / txt.length) * 100).toFixed(1) : '0.0';
      const urg = (txt.match(/\b(urgent|immediately|verify|suspended|now|click|bank|password)\b/gi) || []).length;
      root.querySelector('#sty-wl').textContent = `${avgLen} ch`;
      root.querySelector('#sty-ex').textContent = ex;
      root.querySelector('#sty-ur').textContent = String(urg);
    };
    sty.addEventListener('input', analyze);
    analyze();
  }
}

/* ---- Slide 25: IT Act 2000 Explorer + Cyber Hygiene Checklist ---- */
function wireCyberLaw(root) {
  const btns = root.querySelector('#it-btns'), desc = root.querySelector('#it-desc');
  if (btns) {
    const SECS = [
      ['Sec 43', '<strong>Section 43 — Unauthorized Access / Damage:</strong> Civil compensation for hacking, viruses, denial of access, or data theft from any computer system.'],
      ['Sec 65', '<strong>Section 65 — Tampering Source Docs:</strong> Intentionally concealing, destroying or altering computer source code (up to 3 yrs / ₹2 lakh).'],
      ['Sec 66', '<strong>Section 66 — Computer-Related Offences:</strong> Dishonestly or fraudulently doing any act in Sec 43 (up to 3 yrs / ₹5 lakh).'],
      ['Sec 66C', '<strong>Section 66C — Identity Theft:</strong> Fraudulent use of another person’s password, digital signature, or unique ID.'],
      ['Sec 66D', '<strong>Section 66D — Cheating by Personation:</strong> Phishing &amp; impersonating someone using computer resources (up to 3 yrs / ₹1 lakh).'],
      ['Sec 66E', '<strong>Section 66E — Privacy Violation:</strong> Capturing or publishing private images without consent (up to 3 yrs / ₹2 lakh).'],
      ['Sec 66F', '<strong>Section 66F — Cyber Terrorism:</strong> Attacks threatening national unity, integrity, or critical infrastructure (up to life imprisonment).'],
      ['Sec 67', '<strong>Section 67 — Obscene Content:</strong> Publishing or transmitting obscene electronic material.'],
      ['Sec 69', '<strong>Section 69 — Interception &amp; Decryption:</strong> Lawful government interception/monitoring powers for national security.'],
    ];
    btns.innerHTML = SECS.map(([t], i) => `<button type="button" class="net-chip${i===0?' is-active':''}" data-sec="${i}">${t}</button>`).join('');
    const show = (i) => {
      btns.querySelectorAll('[data-sec]').forEach((b, k) => b.classList.toggle('is-active', k === i));
      if (desc) desc.innerHTML = SECS[i][1];
    };
    btns.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => show(parseInt(b.dataset.sec, 10))));
    show(0);
  }
  const hyg = root.querySelector('#hyg-list');
  if (hyg) {
    const ITEMS = [
      'Enable MFA (App/Hardware key) on email, GitHub & banking',
      'Use a password manager with unique 14+ char passwords',
      'Keep OS, browser & IoT router firmware auto-updated',
      'Verify sender domain & avoid clicking urgent phishing links',
      'Maintain encrypted 3-2-1 offline backups (ransomware shield)',
      'Lock screens & use VPN on untrusted public Wi-Fi',
    ];
    const done = new Set();
    hyg.innerHTML = ITEMS.map((t, i) => `<button type="button" class="net-quiz-btn" data-hyg="${i}">☐ ${t}</button>`).join('');
    hyg.querySelectorAll('[data-hyg]').forEach((b) => b.addEventListener('click', () => {
      const i = parseInt(b.dataset.hyg, 10);
      if (done.has(i)) { done.delete(i); b.classList.remove('is-right'); b.textContent = `☐ ${ITEMS[i]}`; }
      else { done.add(i); b.classList.add('is-right'); b.textContent = `☑ ${ITEMS[i]}`; }
      root.querySelector('#hyg-score').textContent = `${done.size} / ${ITEMS.length}`;
    }));
  }
}

/* ---- Slide 26: Cyber Security Self-Check Quiz ---- */
function wireCyberQuiz(root) {
  const promptEl = root.querySelector('#cq-prompt');
  if (!promptEl) return;
  const QS = [
    { p: 'What is the key difference between an IDS and an IPS?', opts: ['IDS blocks packets inline; IPS only logs', 'IDS detects & alerts; IPS actively blocks inline', 'Both only encrypt email', 'IPS replaces passwords'], ans: 1 },
    { p: 'In the Bell-LaPadula confidentiality model, users obey:', opts: ['No read up, no write down', 'No read down, no write up', 'Open read/write everywhere', 'Hash-only access'], ans: 0 },
    { p: 'Why is tampering with an older block in a Blockchain immediately detectable?', opts: ['Blocks are stored in plaintext email', 'Its hash changes, breaking the prevHash link in all subsequent blocks', 'Passwords expire daily', 'DNS deletes the block'], ans: 1 },
    { p: 'Which section of the Indian IT Act 2000 deals with identity theft (stealing passwords / digital signatures)?', opts: ['Section 43', 'Section 65', 'Section 66C', 'Section 67'], ans: 2 },
    { p: 'In Digital Forensics, what proves an acquired disk image was never altered?', opts: ['Renaming the file .bak', 'Matching cryptographic SHA-256 hashes + chain of custody', 'Compressing with ZIP', 'Printing screenshots'], ans: 1 },
  ];
  let idx = 0, score = 0, answered = false;
  const render = () => {
    answered = false;
    const q = QS[idx];
    promptEl.innerHTML = `<strong>Q${idx + 1}:</strong> ${q.p}`;
    root.querySelector('#cq-score').textContent = `${score} / ${QS.length}`;
    const opts = root.querySelector('#cq-opts');
    opts.innerHTML = q.opts.map((o, i) => `<button type="button" class="net-quiz-btn" data-ci="${i}">${o}</button>`).join('');
    opts.querySelectorAll('[data-ci]').forEach((btn) => btn.addEventListener('click', () => {
      if (answered) return; answered = true;
      const pick = parseInt(btn.dataset.ci, 10);
      if (pick === q.ans) { btn.classList.add('is-right'); score += 1; }
      else { btn.classList.add('is-wrong'); opts.querySelector(`[data-ci="${q.ans}"]`)?.classList.add('is-right'); }
      root.querySelector('#cq-score').textContent = `${score} / ${QS.length}`;
    }));
  };
  root.querySelector('#cq-next')?.addEventListener('click', () => { idx = (idx + 1) % QS.length; if (idx === 0) score = 0; render(); });
  render();
}
