import { DISTROS, ARCH_LAYERS, FHS_DIRS } from '../data/distros.data.js';
import { COMMANDS } from '../data/commands.data.js';
import { mountTerminal, onCommandRun, getFsState } from './terminal-sim.js';
import { pi500KitViewer } from '../three/pi500-kit-viewer.js';
import { wireNetworksLabs } from './networks-labs.js';
import { wireCyberLabs } from './cyber-labs.js';

let activeMissionUnsub = null;

export function wireSlideInteractions(slideEl) {
  if (activeMissionUnsub) { activeMissionUnsub(); activeMissionUnsub = null; }

  wireDistros(slideEl);
  wireArchLayers(slideEl);
  wireFhsTree(slideEl);
  wireTerminals(slideEl);
  wireChmodCalculator(slideEl);
  wirePipeDemo(slideEl);
  wireProcessMonitor(slideEl);
  wirePkgSwitcher(slideEl);
  wireMissions(slideEl);
  wireCheatSheet(slideEl);
  wireNetworksLabs(slideEl);
  wireCyberLabs(slideEl);
}

/* Slide 3: Distro explorer with live PC monitor screens per family */
function buildScreenInner(m) {
  const dots = `<span class="scr-dot-app scr-dot-app--accent"></span><span class="scr-dot-app"></span><span class="scr-dot-app"></span><span class="scr-dot-app"></span>`;
  const topBar = `<div class="scr-topbar"><span>${m.name}</span><span>${m.de}</span></div>`;

  if (m.style === 'tiling') {
    return `${topBar}<div class="scr-body"><div class="scr-tiles"><div class="scr-tile"><strong style="color:${m.accent};">$ fastfetch</strong><br>kernel 6.8<br>ram 620M</div><div class="scr-tile"><strong style="color:#22c55e;">nvim</strong><br>main.py<br>OK</div></div></div>`;
  }
  if (m.style === 'terminal') {
    return `${topBar}<div class="scr-body"><div class="scr-win" style="width:86%;"><span class="scr-win-title">${m.name}</span>$ uname -a<br>&gt; Linux 6.8 ok<br>$ <span style="color:#22c55e;">_</span></div></div>`;
  }
  if (m.style === 'console') {
    return `${topBar}<div class="scr-body"><div class="scr-console-grid"><div class="scr-game-card"></div><div class="scr-game-card"></div><div class="scr-game-card"></div></div></div>`;
  }
  if (m.style === 'server') {
    return `${topBar}<div class="scr-body"><div class="scr-win" style="width:84%;"><span class="scr-win-title">SYSTEM STATUS</span>CPU  ████░ 42%<br>MEM  ███░░ 58%<br>SVC  ● active</div></div>`;
  }
  if (m.style === 'dock-left') {
    return `${topBar}<div class="scr-body"><div class="scr-dock-left">${dots}</div><div class="scr-win" style="margin-left:12px;"><span class="scr-win-title">Files</span>Home · Docs</div></div>`;
  }
  if (m.style === 'dock-bottom') {
    return `${topBar}<div class="scr-body"><div class="scr-win"><span class="scr-win-title">${m.de}</span>Ready</div><div class="scr-dock-bottom">${dots}</div></div>`;
  }
  if (m.style === 'taskbar') {
    return `<div class="scr-body"><div class="scr-win"><span class="scr-win-title">${m.name}</span>${m.de}</div></div><div class="scr-taskbar">${dots}</div>`;
  }
  return `${topBar}<div class="scr-body"><div class="scr-win"><span class="scr-win-title">${m.name}</span>${m.de}</div></div>`;
}

function wireDistros(slideEl) {
  const btns = slideEl.querySelectorAll('[data-distro]');
  if (!btns.length) return;
  const title = slideEl.querySelector('#distro-name');
  const pkg = slideEl.querySelector('#distro-pkg');
  const cmd = slideEl.querySelector('#distro-cmd');
  const note = slideEl.querySelector('#distro-selected-note');
  const screens = slideEl.querySelector('#distro-screens');
  const modal = slideEl.querySelector('#distro-preview-modal');
  const modalTitle = slideEl.querySelector('#distro-modal-title');
  const modalImg = slideEl.querySelector('#distro-modal-img');
  const modalNote = slideEl.querySelector('#distro-modal-note');

  modal?.querySelectorAll('[data-close-distro-modal]').forEach((el) => {
    el.addEventListener('click', () => { modal.hidden = true; });
  });

  function show(key) {
    const d = DISTROS[key];
    if (!d) return;
    btns.forEach((b) => b.classList.toggle('is-active', b.dataset.distro === key));
    if (title) { title.textContent = d.name; title.style.color = d.color; }
    if (pkg) pkg.textContent = `${d.family} (${d.pkg})`;
    if (cmd) cmd.textContent = d.install;
    if (note) note.textContent = `${d.bestFor} · Click any screen to zoom`;

    if (screens && d.members) {
      screens.classList.toggle('pc-gallery--6', d.members.length > 4);
      screens.innerHTML = d.members.map((m, idx) => `
        <button type="button" class="pc-unit${idx === 0 ? ' is-selected' : ''}" data-idx="${idx}" style="--scr-accent:${m.accent};">
          <div class="pc-bezel">
            <div class="pc-screen" style="background:${m.bg};">
              ${m.img ? `<img class="pc-wallpaper" src="${m.img}" alt="${m.name} real desktop screenshot" loading="lazy"><span class="pc-screen-gloss" aria-hidden="true"></span>` : buildScreenInner(m)}
            </div>
          </div>
          <div class="pc-neck" aria-hidden="true"></div>
          <div class="pc-base" aria-hidden="true"></div>
          <span class="pc-label">${m.name}</span>
          <span class="pc-de">${m.de}</span>
        </button>
      `).join('');

      screens.querySelectorAll('.pc-unit').forEach((unit) => {
        unit.addEventListener('click', () => {
          const m = d.members[parseInt(unit.dataset.idx, 10)];
          screens.querySelectorAll('.pc-unit').forEach((u) => u.classList.toggle('is-selected', u === unit));
          if (note && m) note.textContent = `${m.name} (${m.de}) — ${m.note}`;
          if (m?.img && modal && modalImg) {
            if (modalTitle) modalTitle.textContent = `${m.name} — ${m.de}`;
            modalImg.src = m.img;
            modalImg.alt = `${m.name} desktop screenshot`;
            if (modalNote) modalNote.textContent = m.note;
            modal.hidden = false;
          }
        });
      });
    }
  }

  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.distro)));
  show('debian');
}

/* Slide 4: Exploded OS architecture layers + live interactive Three.js Pi 500 Desktop Kit */
function wireArchLayers(slideEl) {
  const btns = slideEl.querySelectorAll('[data-arch-layer]');
  const mount = slideEl.querySelector('#pi500-kit-mount');
  if (!btns.length) return;
  const tag = slideEl.querySelector('#arch-tag');
  const desc = slideEl.querySelector('#arch-desc');
  const shell = slideEl.querySelector('.kit-3d-shell');
  const osStatus = slideEl.querySelector('#kit-os-status');
  const osModeBtn = slideEl.querySelector('[data-kit-os-mode]');
  const wpBtn = slideEl.querySelector('[data-kit-wallpaper]');
  const explodeBtn = slideEl.querySelector('[data-kit-explode]');
  const rotateBtn = slideEl.querySelector('[data-kit-rotate]');

  const syncFocusUi = (focused) => {
    shell?.classList.toggle('is-os-focused', focused);
    if (osStatus) osStatus.hidden = !focused;
  };

  const initialLayer = ARCH_LAYERS.find((x) => x.id === 'kernel');
  if (mount) {
    pi500KitViewer.mount(mount, initialLayer, { onFocusChange: syncFocusUi });
  }

  function show(id) {
    const l = ARCH_LAYERS.find((x) => x.id === id);
    if (!l) return;
    btns.forEach((b) => b.classList.toggle('is-active', b.dataset.archLayer === id));
    if (tag) { tag.textContent = l.tag; tag.style.color = l.color; }
    if (desc) desc.textContent = l.desc;
    pi500KitViewer.drawMonitorScreen(l);
  }

  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.archLayer)));

  osModeBtn?.addEventListener('click', () => {
    const next = osModeBtn.getAttribute('aria-pressed') !== 'true';
    osModeBtn.setAttribute('aria-pressed', String(next));
    osModeBtn.classList.toggle('is-active', next);
    if (next && rotateBtn) {
      rotateBtn.setAttribute('aria-pressed', 'false');
      rotateBtn.classList.remove('is-active');
    }
    pi500KitViewer.setOsMode(next);
  });

  wpBtn?.addEventListener('click', () => {
    const wp = pi500KitViewer.cycleWallpaper();
    wpBtn.textContent = `Wall: ${wp.name.split(' ')[0]}`;
  });

  explodeBtn?.addEventListener('click', () => {
    const next = explodeBtn.getAttribute('aria-pressed') !== 'true';
    explodeBtn.setAttribute('aria-pressed', String(next));
    explodeBtn.classList.toggle('is-active', next);
    pi500KitViewer.setExploded(next);
  });

  rotateBtn?.addEventListener('click', () => {
    const next = rotateBtn.getAttribute('aria-pressed') !== 'true';
    rotateBtn.setAttribute('aria-pressed', String(next));
    rotateBtn.classList.toggle('is-active', next);
    pi500KitViewer.setAutoRotate(next);
  });

  slideEl.querySelectorAll('[data-kit-view]').forEach((vbtn) => {
    vbtn.addEventListener('click', () => {
      const preset = vbtn.dataset.kitView;
      if (osModeBtn && preset !== 'screen') {
        osModeBtn.setAttribute('aria-pressed', 'false');
        osModeBtn.classList.remove('is-active');
        pi500KitViewer.setOsMode(false);
      }
      if (preset === 'reset' && explodeBtn) {
        explodeBtn.setAttribute('aria-pressed', 'false');
        explodeBtn.classList.remove('is-active');
        pi500KitViewer.setExploded(false);
      }
      pi500KitViewer.setView(preset);
    });
  });

  slideEl.querySelectorAll('[data-kit-app]').forEach((abtn) => {
    abtn.addEventListener('click', () => {
      if (osModeBtn && osModeBtn.getAttribute('aria-pressed') !== 'true') {
        osModeBtn.setAttribute('aria-pressed', 'true');
        osModeBtn.classList.add('is-active');
        rotateBtn?.setAttribute('aria-pressed', 'false');
        rotateBtn?.classList.remove('is-active');
        pi500KitViewer.setOsMode(true);
      }
      pi500KitViewer.openApp(abtn.dataset.kitApp);
    });
  });

  show('kernel');
}

/* Slide 5: Interactive FHS filesystem tree */
function wireFhsTree(slideEl) {
  const nodes = slideEl.querySelectorAll('[data-fhs]');
  if (!nodes.length) return;
  const pathEl = slideEl.querySelector('#fhs-path');
  const descEl = slideEl.querySelector('#fhs-desc');
  const sampleEl = slideEl.querySelector('#fhs-sample');

  function show(p) {
    const info = FHS_DIRS[p];
    if (!info) return;
    nodes.forEach((n) => n.classList.toggle('is-active', n.dataset.fhs === p));
    if (pathEl) pathEl.textContent = p;
    if (descEl) descEl.textContent = info.desc;
    if (sampleEl) sampleEl.textContent = `$ ls ${p}\n${info.sample}`;
  }

  nodes.forEach((n) => n.addEventListener('click', () => show(n.dataset.fhs)));
  show('/etc');
}

/* Slides 6, 7, 12: Mount virtual Linux terminals */
function wireTerminals(slideEl) {
  slideEl.querySelectorAll('[data-terminal]').forEach((el) => mountTerminal(el));
}

/* Slide 8: Interactive chmod visual calculator */
function wireChmodCalculator(slideEl) {
  const toggles = slideEl.querySelectorAll('.perm-toggle');
  if (!toggles.length) return;
  const bits = { u: [1, 1, 1], g: [1, 0, 1], o: [1, 0, 1] }; // 755 default

  const octEl = slideEl.querySelector('#chmod-octal');
  const symEl = slideEl.querySelector('#chmod-symbolic');
  const cmdEl = slideEl.querySelector('#chmod-cmd');
  const noteEl = slideEl.querySelector('#chmod-note');

  function render() {
    const digit = (arr) => arr[0] * 4 + arr[1] * 2 + arr[2];
    const sym = (arr) => (arr[0] ? 'r' : '-') + (arr[1] ? 'w' : '-') + (arr[2] ? 'x' : '-');
    const oct = `${digit(bits.u)}${digit(bits.g)}${digit(bits.o)}`;
    const fullSym = `-${sym(bits.u)}${sym(bits.g)}${sym(bits.o)}`;

    toggles.forEach((btn) => {
      const who = btn.dataset.who;
      const idx = parseInt(btn.dataset.bit, 10);
      btn.classList.toggle('is-on', bits[who][idx] === 1);
      btn.setAttribute('aria-pressed', String(bits[who][idx] === 1));
    });

    if (octEl) octEl.textContent = oct;
    if (symEl) symEl.textContent = fullSym;
    if (cmdEl) cmdEl.textContent = `chmod ${oct} deploy.sh`;
    if (noteEl) {
      if (oct === '755') noteEl.textContent = 'Standard executable script / web directory: owner edits & runs, others read & run.';
      else if (oct === '644') noteEl.textContent = 'Standard regular file: owner reads/writes, everyone else read-only.';
      else if (oct === '600') noteEl.textContent = 'Private SSH key mode: only owner can read or write.';
      else if (oct === '777') noteEl.textContent = 'Warning: world-writable & executable by everyone — avoid in production!';
      else noteEl.textContent = `Owner=${digit(bits.u)}  Group=${digit(bits.g)}  Other=${digit(bits.o)}`;
    }
  }

  toggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const who = btn.dataset.who;
      const idx = parseInt(btn.dataset.bit, 10);
      bits[who][idx] = bits[who][idx] ? 0 : 1;
      render();
    });
  });

  slideEl.querySelectorAll('[data-preset]').forEach((p) => {
    p.addEventListener('click', () => {
      const oct = p.dataset.preset;
      const toArr = (n) => [(n & 4) ? 1 : 0, (n & 2) ? 1 : 0, (n & 1) ? 1 : 0];
      bits.u = toArr(+oct[0]);
      bits.g = toArr(+oct[1]);
      bits.o = toArr(+oct[2]);
      render();
    });
  });

  render();
}

/* Slide 9: Animated pipe & redirect demo */
function wirePipeDemo(slideEl) {
  const btns = slideEl.querySelectorAll('[data-pipe-mode]');
  if (!btns.length) return;
  const stage = slideEl.querySelector('#pipe-stage');
  const out = slideEl.querySelector('#pipe-output');

  const MODES = {
    pipe: {
      nodes: [['app.log', '6 lines'], ['grep ERROR', 'filter'], ['wc -l', 'count']],
      result: '$ cat app.log | grep ERROR | wc -l\n2'
    },
    overwrite: {
      nodes: [['echo "v2"', 'stdout'], ['>', 'overwrite'], ['ver.txt', 'file']],
      result: '$ echo "v2" > ver.txt   # Replaces previous contents'
    },
    append: {
      nodes: [['echo "ok"', 'stdout'], ['>>', 'append'], ['run.log', 'end of file']],
      result: '$ echo "ok" >> run.log  # Safely adds new line'
    }
  };

  function show(mode) {
    const m = MODES[mode];
    if (!m || !stage) return;
    btns.forEach((b) => b.classList.toggle('is-active', b.dataset.pipeMode === mode));
    stage.innerHTML = m.nodes.map(([t, s], i) => `
      <div class="pipe-node"><strong>${t}</strong><span>${s}</span></div>
      ${i < m.nodes.length - 1 ? '<div class="pipe-wire"><div class="pipe-packet"></div><div class="pipe-packet pipe-packet--d2"></div></div>' : ''}
    `).join('');
    if (out) out.textContent = m.result;
  }

  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.pipeMode)));
  show('pipe');
}

/* Slide 10: Interactive process kill simulator */
function wireProcessMonitor(slideEl) {
  const list = slideEl.querySelector('#proc-list');
  if (!list) return;
  const resetBtn = slideEl.querySelector('#proc-reset-btn');
  const statusEl = slideEl.querySelector('#proc-status');

  const initial = [
    { pid: 1, name: 'systemd', cpu: 1, mem: 4 },
    { pid: 412, name: 'sshd (pi)', cpu: 2, mem: 6 },
    { pid: 640, name: 'wayfire-pi', cpu: 9, mem: 18 },
    { pid: 892, name: 'pigpiod', cpu: 5, mem: 6 },
    { pid: 1842, name: 'python3_led', cpu: 94, mem: 62 }
  ];
  let procs = initial.map((p) => ({ ...p, alive: true }));

  function render() {
    list.innerHTML = procs.map((p) => `
      <div class="proc-row${p.alive ? '' : ' is-killed'}">
        <span style="color:var(--term-amber);">${p.pid}</span>
        <strong>${p.name}</strong>
        <span>${p.alive ? p.cpu : 0}% CPU</span>
        <div class="proc-bar-track proc-hide-sm"><div class="proc-bar-fill" style="width:${p.alive ? p.cpu : 0}%; background:${p.cpu > 80 ? '#f43f5e' : 'var(--era-accent)'};"></div></div>
        <button type="button" class="proc-kill-btn" data-kill="${p.pid}" ${p.pid === 1 || !p.alive ? 'disabled' : ''}>${p.pid === 1 ? 'PID 1' : p.alive ? 'kill' : 'stopped'}</button>
      </div>
    `).join('');

    list.querySelectorAll('[data-kill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = parseInt(btn.dataset.kill, 10);
        const target = procs.find((x) => x.pid === pid);
        if (target) {
          target.alive = false;
          if (statusEl) statusEl.textContent = `$ kill ${pid}  # Sent SIGTERM to ${target.name}`;
          render();
        }
      });
    });
  }

  resetBtn?.addEventListener('click', () => {
    procs = initial.map((p) => ({ ...p, alive: true }));
    if (statusEl) statusEl.textContent = '$ ps aux  # All processes restored';
    render();
  });

  render();
}

/* Slide 11: Package manager switcher */
function wirePkgSwitcher(slideEl) {
  const btns = slideEl.querySelectorAll('[data-pkg-mgr]');
  if (!btns.length) return;
  const code = slideEl.querySelector('#pkg-commands');

  const PKGS = {
    apt: '# Debian / Ubuntu / Raspberry Pi OS\nsudo apt update\nsudo apt install git htop curl\nsudo apt upgrade',
    dnf: '# Fedora / RHEL / Rocky Linux\nsudo dnf check-update\nsudo dnf install git htop curl\nsudo dnf upgrade',
    pacman: '# Arch Linux / Manjaro\nsudo pacman -Syu\nsudo pacman -S git htop curl\nsudo pacman -R <pkg>'
  };

  function show(k) {
    btns.forEach((b) => b.classList.toggle('is-active', b.dataset.pkgMgr === k));
    if (code) code.textContent = PKGS[k] || '';
  }

  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.pkgMgr)));
  show('apt');
}

/* Slide 12: 5 Hands-On Terminal Missions */
function wireMissions(slideEl) {
  const list = slideEl.querySelector('#mission-list');
  if (!list) return;

  const done = { pwd: false, mkdir: false, touch: false, chmod: false, grep: false };

  function updateUI() {
    Object.entries(done).forEach(([k, val]) => {
      const el = list.querySelector(`[data-mission="${k}"]`);
      if (el) el.classList.toggle('is-done', val);
    });
  }

  function check(cmdLine) {
    const { fsRoot } = getFsState();
    const home = fsRoot.children.home?.children.pi?.children || {};
    if (cmdLine.startsWith('pwd')) done.pwd = true;
    if (home.projects?.type === 'dir') done.mkdir = true;
    if (home['hello.txt']) done.touch = true;
    if (home['deploy.sh']?.perms?.includes('x')) done.chmod = true;
    if (cmdLine.includes('grep') && cmdLine.includes('ERROR')) done.grep = true;
    updateUI();
  }

  check('');
  activeMissionUnsub = onCommandRun((cmd) => check(cmd));
}

/* Slide 13: Filterable, searchable, click-to-copy cheat sheet */
function wireCheatSheet(slideEl) {
  const tbody = slideEl.querySelector('#cheat-tbody');
  if (!tbody) return;
  const filterBtns = slideEl.querySelectorAll('[data-cheat-filter]');
  const search = slideEl.querySelector('#cheat-search');
  const count = slideEl.querySelector('#cheat-count');
  const toast = document.getElementById('copy-toast');

  let activeCat = 'All';
  let q = '';
  let toastTimer = null;

  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 1600);
  }

  function render() {
    const rows = COMMANDS.filter((c) => activeCat === 'All' || c.cat === activeCat)
      .filter((c) => !q || `${c.cmd} ${c.cat} ${c.desc} ${c.ex}`.toLowerCase().includes(q));

    tbody.innerHTML = rows.map((c) => `
      <tr>
        <td><button type="button" class="copy-cmd-btn" data-copy="${c.ex}" title="Copy example">${c.cmd}</button></td>
        <td><span class="cheat-cat-pill" style="--pill-c:${c.color};">${c.cat}</span></td>
        <td>${c.desc}</td>
        <td class="mono" style="font-size:0.75rem; color:var(--text-primary);">${c.ex}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.copy;
        navigator.clipboard?.writeText(text).catch(() => {});
        showToast(`Copied: ${text}`);
      });
    });

    if (count) count.textContent = `Showing ${rows.length} of ${COMMANDS.length} essential commands · Click any command to copy`;
  }

  filterBtns.forEach((b) => {
    b.addEventListener('click', () => {
      activeCat = b.dataset.cheatFilter;
      filterBtns.forEach((x) => x.classList.toggle('is-active', x === b));
      render();
    });
  });

  search?.addEventListener('input', () => { q = search.value.trim().toLowerCase(); render(); });
  render();
}
