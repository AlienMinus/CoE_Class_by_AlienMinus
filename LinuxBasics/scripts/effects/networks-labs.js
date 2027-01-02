/* ==========================================================================
   CSPC2007 Computer Networks Interactive Lab Controllers (Slides 14–20)
   ========================================================================== */

export function wireNetworksLabs(root) {
  wireOsiPhys(root);
  wireDllCrc(root);
  wireMacAloha(root);
  wireDevicesMux(root);
  wireRoutingDijkstra(root);
  wireIpTcp(root);
  wireAppQuiz(root);
}

/* ---- Slide 14: OSI 7-Layer + Nyquist/Shannon ---- */
function wireOsiPhys(root) {
  const stack = root.querySelector('#osi-stack');
  if (!stack) return;
  const LAYERS = [
    ['7. Application', 'TCP/IP: Application', 'Data', 'HTTP, FTP, DNS, SMTP, TELNET, SSH'],
    ['6. Presentation', 'TCP/IP: Application', 'Data', 'TLS/SSL encryption, compression, JPEG/UTF-8'],
    ['5. Session', 'TCP/IP: Application', 'Data', 'Dialog control, checkpoints, RPC sessions'],
    ['4. Transport', 'TCP/IP: Transport', 'Segment / Datagram', 'TCP, UDP — process-to-process delivery, ports'],
    ['3. Network', 'TCP/IP: Internet', 'Packet', 'IPv4, IPv6, ICMP, IGMP, OSPF, BGP, Routers'],
    ['2. Data Link', 'TCP/IP: Network Access', 'Frame', 'Ethernet 802.3, Wi-Fi 802.11, CRC, Switches'],
    ['1. Physical', 'TCP/IP: Network Access', 'Bits', 'UTP, Coax, Fiber, RF, voltage/light pulses'],
  ];
  const detail = root.querySelector('#osi-detail');
  stack.innerHTML = LAYERS.map(([n, m], i) => `<button type="button" class="osi-layer${i===3?' is-active':''}" data-oi="${i}"><span>${n}</span><small>${m}</small></button>`).join('');
  const show = (i) => {
    stack.querySelectorAll('.osi-layer').forEach((b, k) => b.classList.toggle('is-active', k === i));
    const [n, m, pdu, proto] = LAYERS[i];
    if (detail) detail.innerHTML = `<strong>${n}</strong> (${m}) · PDU: <code>${pdu}</code><br>${proto}`;
  };
  stack.querySelectorAll('[data-oi]').forEach((b) => b.addEventListener('click', () => show(parseInt(b.dataset.oi, 10))));
  show(3);

  const bEl = root.querySelector('#phy-b'), sEl = root.querySelector('#phy-s'), lEl = root.querySelector('#phy-l');
  const calc = () => {
    const B = parseInt(bEl?.value || '4', 10) * 1000;
    const snrDb = parseInt(sEl?.value || '30', 10);
    const L = parseInt(lEl?.value || '4', 10);
    const nyq = 2 * B * Math.log2(L);
    const shn = B * Math.log2(1 + Math.pow(10, snrDb / 10));
    root.querySelector('#phy-bv').textContent = String(B / 1000);
    root.querySelector('#phy-sv').textContent = String(snrDb);
    root.querySelector('#phy-lv').textContent = String(L);
    root.querySelector('#phy-nyq').textContent = `${(nyq / 1000).toFixed(1)} kbps`;
    root.querySelector('#phy-shn').textContent = `${(shn / 1000).toFixed(1)} kbps`;
  };
  [bEl, sEl, lEl].forEach((e) => e?.addEventListener('input', calc));
  calc();
}

/* ---- Slide 15: Live CRC Modulo-2 Division + ARQ Efficiency ---- */
function crcMod2(bits, gen) {
  const arr = bits.split('').map(Number);
  const g = gen.split('').map(Number);
  for (let i = 0; i <= arr.length - g.length; i++) {
    if (arr[i] === 1) {
      for (let j = 0; j < g.length; j++) arr[i + j] ^= g[j];
    }
  }
  return arr.slice(arr.length - g.length + 1).join('');
}

function wireDllCrc(root) {
  const dEl = root.querySelector('#crc-data'), gEl = root.querySelector('#crc-gen');
  if (!dEl || !gEl) return;
  let flipIdx = -1;
  const render = () => {
    const data = dEl.value.replace(/[^01]/g, '') || '1011';
    const gen = gEl.value.replace(/[^01]/g, '').replace(/^0+/, '') || '101';
    if (gen.length < 2) return;
    const rem = crcMod2(data + '0'.repeat(gen.length - 1), gen);
    let tx = data + rem;
    if (flipIdx >= 0 && flipIdx < tx.length) {
      const a = tx.split('');
      a[flipIdx] = a[flipIdx] === '1' ? '0' : '1';
      tx = a.join('');
    }
    const syn = crcMod2(tx, gen);
    const ok = /^0+$/.test(syn);
    root.querySelector('#crc-rem').textContent = rem;
    root.querySelector('#crc-chk').textContent = ok ? '0000 ✓ OK' : `${syn} ✕ ERR`;
    root.querySelector('#crc-chk').style.color = ok ? '#22c55e' : '#f43f5e';
    root.querySelector('#crc-tx').textContent = `Received Frame: ${tx}${flipIdx >= 0 ? ` (bit ${flipIdx} flipped!)` : ''}`;
  };
  dEl.addEventListener('input', () => { flipIdx = -1; render(); });
  gEl.addEventListener('input', () => { flipIdx = -1; render(); });
  root.querySelector('#crc-flip')?.addEventListener('click', () => { flipIdx = 2; render(); });
  root.querySelector('#crc-clean')?.addEventListener('click', () => { flipIdx = -1; render(); });

  const aEl = root.querySelector('#arq-a');
  const calcArq = () => {
    const a = parseInt(aEl?.value || '20', 10) / 10;
    const sw = 1 / (1 + 2 * a);
    const gbn = Math.min(1, 7 / (1 + 2 * a));
    root.querySelector('#arq-av').textContent = a.toFixed(1);
    root.querySelector('#arq-sw').textContent = `${(sw * 100).toFixed(1)}%`;
    root.querySelector('#arq-gbn').textContent = `${(gbn * 100).toFixed(1)}%`;
  };
  aEl?.addEventListener('input', calcArq);
  render(); calcArq();
}

/* ---- Slide 16: ALOHA Throughput Curve + MAC Descriptions ---- */
function wireMacAloha(root) {
  const cvs = root.querySelector('#aloha-canvas');
  const gEl = root.querySelector('#aloha-g');
  if (!cvs || !gEl) return;
  const draw = () => {
    const G = parseInt(gEl.value, 10) / 100;
    const sPure = G * Math.exp(-2 * G), sSlot = G * Math.exp(-G);
    root.querySelector('#aloha-gv').textContent = G.toFixed(2);
    root.querySelector('#aloha-pure').textContent = `${(sPure * 100).toFixed(1)}%`;
    root.querySelector('#aloha-slot').textContent = `${(sSlot * 100).toFixed(1)}%`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cvs.clientWidth || 460, h = cvs.clientHeight || 175;
    cvs.width = w * dpr; cvs.height = h * dpr;
    const ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060e14'; ctx.fillRect(0, 0, w, h);
    const padL = 32, padB = 22, padT = 18;
    const plot = (fn, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const g = (i / 120) * 3;
        const x = padL + (g / 3) * (w - padL - 14);
        const y = h - padB - (fn(g) / 0.42) * (h - padB - padT);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    plot((g) => g * Math.exp(-g), '#38bdf8');
    plot((g) => g * Math.exp(-2 * g), '#f59e0b');
    const gx = padL + (G / 3) * (w - padL - 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(gx, padT); ctx.lineTo(gx, h - padB); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e2e8f0'; ctx.font = '700 10px monospace';
    ctx.fillText('Slotted (36.8%)', 40, 18); ctx.fillStyle = '#f59e0b'; ctx.fillText('Pure (18.4%)', 160, 18);
  };
  gEl.addEventListener('input', draw);
  const MAC = {
    csmacd: '<strong>CSMA/CD (IEEE 802.3 Ethernet):</strong> Listen before talk + detect collisions mid-transmit → send jam signal → Binary Exponential Backoff!',
    csmaca: '<strong>CSMA/CA (IEEE 802.11 WLAN):</strong> Wireless radios cannot easily detect collisions while transmitting → uses <strong>RTS / CTS + NAV + ACK</strong> to solve hidden-node problem!',
    cfree: '<strong>Collision-Free Protocols:</strong> Bit-map protocol, Token passing, Binary countdown — deterministic turns, zero wasted collision slots!',
    switch: '<strong>Data Link Switching:</strong> Cut-through vs Store-and-Forward switching isolates collision domains per port with full-duplex ASIC tables.',
  };
  root.querySelectorAll('[data-mac]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-mac]').forEach((x) => x.classList.toggle('is-active', x === b));
    root.querySelector('#mac-desc').innerHTML = MAC[b.dataset.mac];
  }));
  draw();
}

/* ---- Slide 17: Devices & Multiplexing ---- */
function wireDevicesMux(root) {
  const tbl = root.querySelector('#dev-tbl');
  if (!tbl) return;
  const DEV = {
    rep: '<strong>Repeater / Hub (L1):</strong> Simply regenerates/broadcasts electrical bits to every port — single collision & broadcast domain.',
    br: '<strong>Learning Bridge (L2):</strong> Reads MAC addresses to filter traffic between two LAN segments (separates collision domains).',
    stp: '<strong>Spanning Tree Bridge (L2):</strong> Runs IEEE 802.1D STP to block redundant links and stop infinite broadcast loops.',
    sw: '<strong>Switch (L2):</strong> Multi-port ASIC bridge — full-duplex dedicated links, zero collisions (VLANs split broadcasts).',
    rtr: '<strong>Router (L3):</strong> Inspects IP headers and runs routing tables (OSPF/BGP) — stops broadcast domains cold!',
    gw: '<strong>Gateway (L4–L7):</strong> Translates completely different protocols (e.g., VoIP SIP, IoT MQTT ↔ HTTP).',
  };
  tbl.querySelectorAll('tbody tr').forEach((tr) => tr.addEventListener('click', () => {
    tbl.querySelectorAll('tbody tr').forEach((x) => x.classList.toggle('is-hi', x === tr));
    root.querySelector('#dev-desc').innerHTML = DEV[tr.dataset.dev] || '';
  }));
  const MUX = {
    fdm: '<strong>FDM (Frequency-Division):</strong> Analog channels separated by frequency guard bands (FM radio, cable TV).',
    tdm: '<strong>TDM (Time-Division):</strong> Digital users take fast round-robin time slots (Sync TDM vs Statistical TDM).',
    wdm: '<strong>WDM (Wavelength-Division):</strong> Multiple laser colors ride inside a single optical fiber simultaneously (Tbps!).',
    cdm: '<strong>CDM (Code-Division):</strong> Spread-spectrum orthogonal chip codes let all stations share full bandwidth at once.',
  };
  root.querySelectorAll('[data-mux]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-mux]').forEach((x) => x.classList.toggle('is-active', x === b));
    root.querySelector('#mux-desc').innerHTML = MUX[b.dataset.mux];
  }));
}

/* ---- Slide 18: Dijkstra Shortest-Path Simulator ---- */
function wireRoutingDijkstra(root) {
  const cvs = root.querySelector('#rt-canvas');
  const srcEl = root.querySelector('#rt-src'), dstEl = root.querySelector('#rt-dst');
  if (!cvs || !srcEl || !dstEl) return;
  const NODES = [['R1', 0.14, 0.5], ['R2', 0.40, 0.22], ['R3', 0.40, 0.78], ['R4', 0.68, 0.28], ['R5', 0.86, 0.56]];
  const EDGES = [[0,1,4],[0,2,2],[1,2,1],[1,3,5],[2,3,8],[2,4,10],[3,4,2]];

  const dijkstra = (s, t) => {
    const dist = Array(5).fill(Infinity), prev = Array(5).fill(-1), vis = Array(5).fill(false);
    dist[s] = 0;
    for (let k = 0; k < 5; k++) {
      let u = -1;
      for (let i = 0; i < 5; i++) if (!vis[i] && (u === -1 || dist[i] < dist[u])) u = i;
      if (u === -1 || dist[u] === Infinity) break;
      vis[u] = true;
      EDGES.forEach(([a, b, w]) => {
        if (a === u && dist[u] + w < dist[b]) { dist[b] = dist[u] + w; prev[b] = u; }
        if (b === u && dist[u] + w < dist[a]) { dist[a] = dist[u] + w; prev[a] = u; }
      });
    }
    const path = [];
    for (let c = t; c !== -1; c = prev[c]) path.unshift(c);
    return { cost: dist[t], path };
  };

  const draw = () => {
    const s = parseInt(srcEl.value, 10), t = parseInt(dstEl.value, 10);
    const { cost, path } = dijkstra(s, t);
    const inPath = (a, b) => {
      for (let i = 0; i < path.length - 1; i++) {
        if ((path[i] === a && path[i+1] === b) || (path[i] === b && path[i+1] === a)) return true;
      }
      return false;
    };
    root.querySelector('#rt-out').textContent = `Shortest Path: ${path.map((i) => NODES[i][0]).join(' → ')} (Total Cost = ${cost})`;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cvs.clientWidth || 460, h = cvs.clientHeight || 175;
    cvs.width = w * dpr; cvs.height = h * dpr;
    const ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#060e14'; ctx.fillRect(0, 0, w, h);
    EDGES.forEach(([a, b, wt]) => {
      const hi = inPath(a, b);
      ctx.strokeStyle = hi ? '#22c55e' : 'rgba(148,163,184,0.45)';
      ctx.lineWidth = hi ? 3.5 : 1.6;
      const ax = NODES[a][1]*w, ay = NODES[a][2]*h, bx = NODES[b][1]*w, by = NODES[b][2]*h;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = hi ? '#86efac' : '#cbd5e1'; ctx.font = '700 10px monospace';
      ctx.fillText(String(wt), (ax+bx)/2, (ay+by)/2 - 4);
    });
    NODES.forEach(([lbl, nx, ny], i) => {
      const x = nx*w, y = ny*h;
      ctx.fillStyle = i === s ? '#38bdf8' : (i === t ? '#f59e0b' : (path.includes(i) ? '#15803d' : '#1e293b'));
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 10px monospace'; ctx.textAlign = 'center';
      ctx.fillText(lbl, x, y + 4);
    });
  };
  srcEl.addEventListener('change', draw);
  dstEl.addEventListener('change', draw);
  draw();
}

/* ---- Slide 19: IPv4 / CIDR Subnet Calculator + TCP/UDP ---- */
function wireIpTcp(root) {
  const inEl = root.querySelector('#cidr-in');
  if (!inEl) return;
  const toIp = (n) => [24,16,8,0].map((s) => (n >>> s) & 255).join('.');
  const calc = () => {
    const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/.exec(inEl.value.trim());
    if (!m) { root.querySelector('#cidr-net').textContent = 'Invalid'; return; }
    const oct = [1,2,3,4].map((i) => parseInt(m[i], 10)), pfx = parseInt(m[5], 10);
    if (oct.some((x) => x > 255) || pfx < 0 || pfx > 32) { root.querySelector('#cidr-net').textContent = 'Out of range'; return; }
    const ip = (((oct[0]<<24)|(oct[1]<<16)|(oct[2]<<8)|oct[3]) >>> 0);
    const mask = pfx === 0 ? 0 : (0xFFFFFFFF << (32 - pfx)) >>> 0;
    const net = (ip & mask) >>> 0;
    const bc = (net | (~mask >>> 0)) >>> 0;
    const usable = pfx >= 31 ? (pfx === 32 ? 1 : 2) : Math.pow(2, 32 - pfx) - 2;
    root.querySelector('#cidr-mask').textContent = toIp(mask);
    root.querySelector('#cidr-net').textContent = toIp(net);
    root.querySelector('#cidr-bc').textContent = toIp(bc);
    root.querySelector('#cidr-hosts').textContent = usable.toLocaleString();
  };
  root.querySelector('#cidr-calc')?.addEventListener('click', calc);
  inEl.addEventListener('input', calc);
  const TCP = {
    hs: '1. Client ── SYN (seq=x) ──────────────► Server\n2. Client ◄── SYN+ACK (seq=y, ack=x+1) ── Server\n3. Client ── ACK (ack=y+1) ─────────────► Server\n✓ Full-duplex reliable byte stream OPEN!',
    cc: 'Slow Start : cwnd doubles every RTT (1 → 2 → 4 → 8 MSS)\nAIMD Avoid : cwnd += 1 MSS per RTT past ssthresh\nPacket Loss: Timeout → cwnd=1 | 3 Dup-ACK → Fast Recovery (cwnd/2)',
    udp: 'TCP: Connection-oriented, reliable, ordered, flow/congestion ctrl (HTTP, SSH, FTP)\nUDP: Connectionless, ultra-low overhead, best-effort (DNS, VoIP, Video, DHCP)',
  };
  root.querySelectorAll('[data-tcp]').forEach((b) => b.addEventListener('click', () => {
    root.querySelectorAll('[data-tcp]').forEach((x) => x.classList.toggle('is-active', x === b));
    root.querySelector('#tcp-view').textContent = TCP[b.dataset.tcp];
  }));
  calc();
}

/* ---- Slide 20: CSPC2007 Rapid Self-Check Quiz ---- */
function wireAppQuiz(root) {
  const promptEl = root.querySelector('#nq-prompt');
  if (!promptEl) return;
  const QS = [
    { p: 'What is the maximum theoretical efficiency of Pure ALOHA?', opts: ['18.4% (G=0.5)', '36.8% (G=1.0)', '50.0%', '100%'], ans: 0 },
    { p: 'Which OSI layer does a Router primarily operate at (breaking broadcast domains)?', opts: ['Layer 1 Physical', 'Layer 2 Data Link', 'Layer 3 Network', 'Layer 7 Application'], ans: 2 },
    { p: 'Which protocol maps a known IPv4 address to its hardware MAC address?', opts: ['DNS', 'ARP', 'RARP', 'ICMP'], ans: 1 },
    { p: 'Which routing protocol uses Link-State (Dijkstra shortest path)?', opts: ['RIP', 'OSPF', 'BGP', 'Flooding'], ans: 1 },
    { p: 'Which TCP congestion phase doubles cwnd every RTT until ssthresh is reached?', opts: ['Fast Recovery', 'Slow Start', 'FIN Wait', 'Stop-and-Wait'], ans: 1 },
  ];
  let idx = 0, score = 0, answered = false;
  const render = () => {
    answered = false;
    const q = QS[idx];
    promptEl.innerHTML = `<strong>Q${idx + 1}:</strong> ${q.p}`;
    root.querySelector('#nq-score').textContent = `${score} / ${QS.length}`;
    const opts = root.querySelector('#nq-opts');
    opts.innerHTML = q.opts.map((o, i) => `<button type="button" class="net-quiz-btn" data-ni="${i}">${o}</button>`).join('');
    opts.querySelectorAll('[data-ni]').forEach((btn) => btn.addEventListener('click', () => {
      if (answered) return; answered = true;
      const pick = parseInt(btn.dataset.ni, 10);
      if (pick === q.ans) { btn.classList.add('is-right'); score += 1; }
      else { btn.classList.add('is-wrong'); opts.querySelector(`[data-ni="${q.ans}"]`)?.classList.add('is-right'); }
      root.querySelector('#nq-score').textContent = `${score} / ${QS.length}`;
    }));
  };
  root.querySelector('#nq-next')?.addEventListener('click', () => { idx = (idx + 1) % QS.length; if (idx === 0) score = 0; render(); });
  render();
}
