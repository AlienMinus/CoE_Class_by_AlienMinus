import { executeCommandLine, getFsState, onCommandRun } from '../effects/terminal-sim.js';
import { COMMANDS } from '../data/commands.data.js';
import { runPython } from './python-runner.js';

const ALL_LINUX_DOCS = [
  ...COMMANDS,
  { cmd: 'vcgencmd measure_temp', cat: 'Pi HW', color: '#fb7185', desc: 'Read live Raspberry Pi SoC die temperature', ex: 'vcgencmd measure_temp' },
  { cmd: 'pinout', cat: 'Pi HW', color: '#fb7185', desc: 'Print 40-pin Raspberry Pi GPIO header map', ex: 'pinout' },
  { cmd: 'raspi-config', cat: 'Pi HW', color: '#fb7185', desc: 'Enable I2C, SPI, SSH, camera & overclocking', ex: 'sudo raspi-config' },
  { cmd: 'lsusb', cat: 'Pi HW', color: '#fb7185', desc: 'List connected USB devices (keyboard, mouse, SSD)', ex: 'lsusb' }
];
const DOC_CATS = ['All', 'Files', 'Text', 'Permissions', 'Processes', 'Network', 'Packages', 'Pi HW'];

/* ==========================================================================
   Interactive Raspberry Pi 500 Desktop OS (rendered live at 1280x720)
   Runs directly on the 3D Raspberry Pi Monitor's CanvasTexture!
   Includes: 6 custom live wallpapers, real vector Raspberry & app icons,
   draggable windows, live LXTerminal, PCManFM with real folder/file icons,
   Mousepad editor, Thonny Python IDE, Chromium browser, htop & GPIO pinout.
   ========================================================================== */

const W = 1280;
const H = 720;
const BAR_H = 44;

export const WALLPAPERS = [
  { id: 'aurora',    name: 'Aurora Ridge',   accent: '#22c55e', light: '#34d399', desc: 'Northern lights & lake' },
  { id: 'cybergrid', name: 'Raspberry Grid', accent: '#f43f5e', light: '#fb7185', desc: 'Synthwave sun & grid' },
  { id: 'matrix',    name: 'Emerald Stream', accent: '#10b981', light: '#34d399', desc: 'Live terminal rain' },
  { id: 'dunes',     name: 'Solaris Dunes',  accent: '#f59e0b', light: '#fbbf24', desc: 'Twilight desert dunes' },
  { id: 'slate',     name: 'Obsidian Waves', accent: '#38bdf8', light: '#7dd3fc', desc: 'Dark ribbon waves' },
  { id: 'pios',      name: 'Classic Pi OS',  accent: '#c51a4a', light: '#fb7185', desc: 'Bookworm photo' }
];

const APP_META = {
  terminal:   { id: 'terminal',   label: 'Terminal',   color: '#22c55e' },
  files:      { id: 'files',      label: 'Files',      color: '#38bdf8' },
  editor:     { id: 'editor',     label: 'Editor',     color: '#f59e0b' },
  thonny:     { id: 'thonny',     label: 'Thonny IDE', color: '#60a5fa' },
  chromium:   { id: 'chromium',   label: 'Chromium',   color: '#3b82f6' },
  monitor:    { id: 'monitor',    label: 'Sys Mon',    color: '#10b981' },
  wallpapers: { id: 'wallpapers', label: 'Wallpapers', color: '#f43f5e' },
  gpio:       { id: 'gpio',       label: 'GPIO Pinout',color: '#ec4899' }
};

const THONNY_SCRIPTS = {
  'blink_pi500.py': [
    '# Blink an LED wired to GPIO 17 on Pi 500',
    'from gpiozero import LED',
    'from time import sleep',
    '',
    'led = LED(17)',
    'print("Starting GPIO 17 blink loop...")',
    'for cycle in range(1, 5):',
    '    led.on()',
    '    print(f"Cycle {cycle}: LED -> HIGH (3.3V)")',
    '    sleep(0.5)',
    '    led.off()',
    'print("Done! GPIO 17 released cleanly.")'
  ],
  'temp_watch.py': [
    '# Live BCM2712 SoC temperature monitor',
    'import subprocess',
    '',
    'def read_temp():',
    '    out = subprocess.check_output(["vcgencmd", "measure_temp"])',
    '    return out.decode().strip()',
    '',
    'print("Pi 500 Thermal Telemetry:")',
    'print("  CPU -> 4x Cortex-A76 @ 2.4 GHz")',
    'print(f"  SoC -> {read_temp()}")',
    'print("  Fan -> Active Cooler Idle OK")'
  ]
};

const GPIO_PINS = [
  [1,'3V3','pwr3'], [2,'5V','pwr5'],
  [3,'GPIO2 · SDA','i2c'], [4,'5V','pwr5'],
  [5,'GPIO3 · SCL','i2c'], [6,'GND','gnd'],
  [7,'GPIO4 · GPCLK','gpio'], [8,'GPIO14 · TXD','uart'],
  [9,'GND','gnd'], [10,'GPIO15 · RXD','uart'],
  [11,'GPIO17','gpio'], [12,'GPIO18 · PWM0','pwm'],
  [13,'GPIO27','gpio'], [14,'GND','gnd'],
  [15,'GPIO22','gpio'], [16,'GPIO23','gpio'],
  [17,'3V3','pwr3'], [18,'GPIO24','gpio'],
  [19,'GPIO10 · MOSI','spi'], [20,'GND','gnd'],
  [21,'GPIO9 · MISO','spi'], [22,'GPIO25','gpio'],
  [23,'GPIO11 · SCLK','spi'], [24,'GPIO8 · CE0','spi'],
  [25,'GND','gnd'], [26,'GPIO7 · CE1','spi'],
  [27,'ID_SD','i2c'], [28,'ID_SC','i2c'],
  [29,'GPIO5','gpio'], [30,'GND','gnd'],
  [31,'GPIO6','gpio'], [32,'GPIO12 · PWM0','pwm'],
  [33,'GPIO13 · PWM1','pwm'], [34,'GND','gnd'],
  [35,'GPIO19 · PCM','spi'], [36,'GPIO16','gpio'],
  [37,'GPIO26','gpio'], [38,'GPIO20 · MOSI','spi'],
  [39,'GND','gnd'], [40,'GPIO21 · SCLK','spi']
];

const PIN_COLORS = {
  pwr3: '#f59e0b',
  pwr5: '#ef4444',
  gnd:  '#475569',
  i2c:  '#38bdf8',
  spi:  '#a78bfa',
  uart: '#14b8a6',
  pwm:  '#ec4899',
  gpio: '#22c55e'
};

/* ==========================================================================
   Crisp Vector Icon Library (Raspberry Pi Berry, Real App Icons, Folder/File)
   ========================================================================== */

function drawRaspberryIcon(ctx, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Green leaves
  ctx.fillStyle = '#4ade80';
  ctx.beginPath(); ctx.ellipse(-4.5, -10.5, 5.2, 2.7, -0.48, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4.5, -10.5, 5.2, 2.7, 0.48, 0, Math.PI * 2); ctx.fill();
  // Dark leaf veins
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-1, -8.5); ctx.lineTo(-7, -11.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, -8.5); ctx.lineTo(7, -11.5); ctx.stroke();
  // Crimson berry cluster
  ctx.fillStyle = '#e11d48';
  const drupes = [
    [0, -4.6], [-4.8, -2.5], [4.8, -2.5],
    [-6.2, 2.2], [0, 1.4], [6.2, 2.2],
    [-4.2, 6.8], [4.2, 6.8], [0, 9.6]
  ];
  drupes.forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(dx, dy, 3.15, 0, Math.PI * 2); ctx.fill();
  });
  // Soft highlight pips
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  [[-4.8,-3.3],[0,-5.3],[4.8,-3.3],[-0.6,0.6]].forEach(([hx, hy]) => {
    ctx.beginPath(); ctx.arc(hx, hy, 0.9, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

function drawAppIcon(ctx, appId, cx, cy, size = 36) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 36;
  ctx.scale(s, s);

  if (appId === 'terminal') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-16, -13, 32, 26, 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-15, -12, 30, 5);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-3, 3); ctx.lineTo(-9, 8); ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(1, 6, 8, 2.6);
  } else if (appId === 'files') {
    drawFolderIcon(ctx, 0, 1, 0.88, '#38bdf8', '#0284c7');
  } else if (appId === 'editor') {
    // Paper sheet with folded corner + pencil
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-12, -15); ctx.lineTo(5, -15); ctx.lineTo(12, -8); ctx.lineTo(12, 15); ctx.lineTo(-12, 15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath(); ctx.moveTo(5, -15); ctx.lineTo(5, -8); ctx.lineTo(12, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#94a3b8';
    [-4, 1, 6].forEach((ly) => ctx.fillRect(-8, ly, 12, 2));
    // Yellow pencil angled across corner
    ctx.save();
    ctx.translate(6, 5);
    ctx.rotate(-0.75);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-10, -2.5, 16, 5);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath(); ctx.moveTo(6, -2.5); ctx.lineTo(12, 0); ctx.lineTo(6, 2.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-12, -2.5, 3, 5);
    ctx.restore();
  } else if (appId === 'thonny') {
    // Authentic Thonny IDE rounded badge with Python-inspired blue/gold serif "Th"
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-15, -15, 30, 30, 8); ctx.fill(); ctx.stroke();
    // Stylized blue/yellow python bar top
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath(); ctx.roundRect(-11, -11, 22, 6, 3); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(7, -8, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Th', 0, 10);
    ctx.textAlign = 'left';
  } else if (appId === 'chromium') {
    // Authentic Chromium 3-blue segmented wheel icon!
    const drawSlice = (a0, a1, color) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 15.5, a0, a1);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    drawSlice(-Math.PI * 0.9, -Math.PI * 0.22, '#1d4ed8');
    drawSlice(-Math.PI * 0.22, Math.PI * 0.45, '#3b82f6');
    drawSlice(Math.PI * 0.45, Math.PI * 1.1, '#93c5fd');
    // Inner white collar & cobalt sphere
    ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, Math.PI * 2); ctx.fillStyle = '#2563eb'; ctx.fill();
  } else if (appId === 'monitor') {
    ctx.fillStyle = '#0a1914';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-15, -13, 30, 26, 6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.lineTo(-6, 2); ctx.lineTo(-3, -7); ctx.lineTo(1, 8); ctx.lineTo(5, -2); ctx.lineTo(8, 2); ctx.lineTo(12, 2);
    ctx.stroke();
  } else if (appId === 'wallpapers') {
    const g = ctx.createLinearGradient(0, -14, 0, 14);
    g.addColorStop(0, '#be123c');
    g.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect(-15, -13, 30, 26, 6); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(7, -6, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-15, 13); ctx.lineTo(-5, -1); ctx.lineTo(3, 7); ctx.lineTo(8, 1); ctx.lineTo(15, 13);
    ctx.closePath(); ctx.fill();
  } else if (appId === 'gpio') {
    ctx.fillStyle = '#14532d';
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-15, -11, 30, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < 5; i++) {
      const px = -10 + i * 5;
      ctx.beginPath(); ctx.arc(px, -4, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px, 4, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.restore();
}

/** Realistic layered manila/blue folder icon with back tab, paper peek & shaded front flap */
function drawFolderIcon(ctx, cx, cy, s = 1, frontColor = '#38bdf8', backColor = '#0369a1') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Back tab panel
  ctx.fillStyle = backColor;
  ctx.beginPath();
  ctx.moveTo(-19, -12);
  ctx.lineTo(-19, -15);
  ctx.quadraticCurveTo(-19, -17, -16, -17);
  ctx.lineTo(-5, -17);
  ctx.lineTo(-1, -12);
  ctx.lineTo(17, -12);
  ctx.quadraticCurveTo(19, -12, 19, -10);
  ctx.lineTo(19, 13);
  ctx.quadraticCurveTo(19, 15, 16, 15);
  ctx.lineTo(-16, 15);
  ctx.quadraticCurveTo(-19, 15, -19, 13);
  ctx.closePath();
  ctx.fill();

  // Subtle white paper sheet peeking inside folder!
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-14, -10, 26, 6);

  // Shaded front flap
  const fg = ctx.createLinearGradient(0, -7, 0, 15);
  fg.addColorStop(0, frontColor);
  fg.addColorStop(1, backColor);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.roundRect(-20, -6, 40, 21, 4);
  ctx.fill();

  // Gloss lip along top edge of front flap
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-18, -5, 36, 2);
  ctx.restore();
}

/** Realistic dog-eared paper file icon with extension badge & ruled text lines */
function drawFileIcon(ctx, cx, cy, s = 1, fileName = 'file.txt', isExec = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  const ext = (fileName.includes('.') ? fileName.split('.').pop() : '').toLowerCase();
  let badge = '#64748b';
  let tag = 'TXT';
  if (ext === 'sh' || isExec) { badge = '#16a34a'; tag = 'SH'; }
  else if (ext === 'py') { badge = '#2563eb'; tag = 'PY'; }
  else if (ext === 'log') { badge = '#d97706'; tag = 'LOG'; }
  else if (ext === 'conf' || fileName === 'config.txt' || fileName === 'hosts') { badge = '#7c3aed'; tag = 'CFG'; }
  else if (ext === 'bashrc') { badge = '#0d9488'; tag = 'ENV'; }
  else if (!ext) { badge = '#475569'; tag = 'BIN'; }

  // Soft paper drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.roundRect(-13, -15, 29, 34, 3); ctx.fill();

  // White document body with folded top-right corner
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(-14, -17);
  ctx.lineTo(5, -17);
  ctx.lineTo(14, -8);
  ctx.lineTo(14, 17);
  ctx.lineTo(-14, 17);
  ctx.closePath();
  ctx.fill();

  // Folded dog-ear flap
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(5, -17);
  ctx.lineTo(5, -8);
  ctx.lineTo(14, -8);
  ctx.closePath();
  ctx.fill();

  // Subtle ruled text lines
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-9, -6, 15, 2);
  ctx.fillRect(-9, -1, 18, 2);
  ctx.fillRect(-9, 4, 12, 2);

  // Colored file extension pill ribbon at bottom
  ctx.fillStyle = badge;
  ctx.beginPath();
  ctx.roundRect(-11, 7, 22, 8.5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(tag, 0, 13.4);
  ctx.textAlign = 'left';

  ctx.restore();
}

function stripHtml(s) {
  return String(s).replace(/<[^>]+>/g, '');
}

function resolveFsNode(absPath) {
  const { fsRoot } = getFsState();
  if (absPath === '/' || !absPath) return fsRoot;
  const parts = absPath.split('/').filter(Boolean);
  let cur = fsRoot;
  for (const p of parts) {
    if (!cur || cur.type !== 'dir' || !cur.children[p]) return null;
    cur = cur.children[p];
  }
  return cur;
}

function getParentNode(absPath) {
  const parts = absPath.split('/').filter(Boolean);
  const name = parts.pop();
  const parentPath = '/' + parts.join('/');
  return { parent: resolveFsNode(parentPath), name, parentPath: parentPath || '/' };
}

export class Pi500DesktopOS {
  constructor({ onAccentChange } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.onAccentChange = onAccentChange || (() => {});

    this.wallpaper = 'aurora';
    this.piosImg = null;
    this.loadPiOsWallpaper();

    this.time = 0;
    this.menuOpen = false;
    this.osFocused = false;
    this.dirty = true;
    this.pointer = { x: W / 2, y: H / 2, inside: false };
    this.dragState = null;
    this.hitRegions = [];

    this.stars = Array.from({ length: 68 }, (_, i) => ({
      x: (i * 197.3) % W,
      y: (i * 73.1) % (H * 0.56),
      r: 0.9 + (i % 3) * 0.65,
      p: i * 0.8
    }));
    this.rainCols = Array.from({ length: 42 }, (_, i) => ({
      x: i * 31 + 8,
      y: (i * 97) % H,
      spd: 28 + (i % 7) * 14,
      len: 7 + (i % 6) * 2
    }));

    // Live shared terminal buffer
    this.termLines = [
      { text: 'Raspberry Pi OS (Debian 12 bookworm) — Pi 500 8GB', color: '#fb7185' },
      { text: 'Interactive 3D Desktop ready. Click here & type commands!', color: '#94a3b8' },
      { text: 'Try: ls -la | cat welcome.txt | vcgencmd measure_temp | pinout', color: '#38bdf8' }
    ];
    this.termInput = '';
    this.termHistory = [];
    this.termHistIdx = -1;

    // File manager state
    this.fmPath = '/home/pi';
    this.newCounter = 1;

    // Editor state
    this.editorPath = '/home/pi/welcome.txt';
    this.editorText = resolveFsNode(this.editorPath)?.content || '';
    this.editorNotice = '';

    // Thonny IDE state (reads, edits, writes & executes real .py files in /home/pi!)
    this.thonnyFile = 'blink_pi500.py';
    this.thonnyLines = (resolveFsNode('/home/pi/blink_pi500.py')?.content || 'print("Hello Pi 500!")\n').split('\n');
    this.thonnyCursor = { row: 0, col: 0 };
    this.thonnyDirty = false;
    this.thonnyNotice = '';
    this.thonnyFocusPane = 'editor'; // 'editor' | 'shell'
    this.thonnyShellInput = '';
    this.thonnyShell = [
      { text: 'Python 3.11 (offline Pi 500 runtime ready)', color: '#60a5fa' },
      { text: 'Edit code above, Save (Ctrl+S), or Run (F5).', color: '#94a3b8' }
    ];
    this.thonnyLedOn = false;
    this.thonnyRunTimer = 0;

    // Chromium browser state
    this.browserUrl = 'https://raspberrypi.com';
    this.docsCat = 'All';
    this.docsPage = 0;
    this.pi5Canvas = null;
    this.pi5Spin = true;
    this.pi5Explode = false;
    this.pi5YawOffset = 0;

    // System monitor state
    this.cpuCores = [22, 34, 18, 28];
    this.tempHistory = Array.from({ length: 28 }, (_, i) => 46 + Math.sin(i * 0.4) * 1.4);
    this.procs = [
      { pid: 1,    cmd: 'systemd',     cpu: 0.4, mem: 1.1, core: true },
      { pid: 412,  cmd: 'sshd',        cpu: 0.2, mem: 0.6, core: true },
      { pid: 640,  cmd: 'wayfire',     cpu: 6.2, mem: 4.8, core: false },
      { pid: 892,  cmd: 'pigpiod',     cpu: 1.8, mem: 1.2, core: false },
      { pid: 1042, cmd: 'lxterminal',  cpu: 2.1, mem: 2.4, core: false },
      { pid: 1188, cmd: 'chromium',    cpu: 14.5, mem: 11.6, core: false },
      { pid: 1205, cmd: 'thonny',      cpu: 3.1, mem: 4.2, core: false }
    ];
    this.lastStatTick = 0;

    // GPIO state
    this.selectedPin = GPIO_PINS[10]; // GPIO17

    // Multi-window stack (bottom -> top)
    this.windows = [
      { id: 'files',      x: 210, y: 98,  w: 560, h: 440, open: false, minimized: false },
      { id: 'editor',     x: 295, y: 116, w: 575, h: 420, open: false, minimized: false },
      { id: 'thonny',     x: 245, y: 86,  w: 710, h: 495, open: false, minimized: false },
      { id: 'chromium',   x: 215, y: 78,  w: 810, h: 525, open: false, minimized: false },
      { id: 'monitor',    x: 340, y: 92,  w: 615, h: 440, open: false, minimized: false },
      { id: 'wallpapers', x: 255, y: 96,  w: 690, h: 470, open: false, minimized: false },
      { id: 'gpio',       x: 225, y: 84,  w: 760, h: 495, open: false, minimized: false },
      { id: 'terminal',   x: 240, y: 105, w: 740, h: 445, open: true,  minimized: false }
    ];

    this.activeApp = 'terminal';
    onCommandRun(() => { this.dirty = true; });
  }

  loadPiOsWallpaper() {
    const img = new Image();
    img.onload = () => {
      this.piosImg = img;
      if (this.wallpaper === 'pios') this.dirty = true;
    };
    img.src = 'assets/wallpapers/pios.png';
  }

  getActiveWallpaperMeta() {
    return WALLPAPERS.find((w) => w.id === this.wallpaper) || WALLPAPERS[0];
  }

  setWallpaper(id) {
    if (!WALLPAPERS.some((w) => w.id === id)) return;
    this.wallpaper = id;
    this.dirty = true;
    this.onAccentChange(this.getActiveWallpaperMeta().accent);
  }

  cycleWallpaper() {
    const idx = WALLPAPERS.findIndex((w) => w.id === this.wallpaper);
    const next = WALLPAPERS[(idx + 1) % WALLPAPERS.length];
    this.setWallpaper(next.id);
    return next;
  }

  openApp(appId) {
    const win = this.windows.find((w) => w.id === appId);
    if (!win) return;
    win.open = true;
    win.minimized = false;
    this.focusWindow(appId);
    this.menuOpen = false;
    this.dirty = true;
  }

  closeApp(appId) {
    const win = this.windows.find((w) => w.id === appId);
    if (!win) return;
    win.open = false;
    const topOpen = [...this.windows].reverse().find((w) => w.open && !w.minimized);
    this.activeApp = topOpen ? topOpen.id : null;
    this.dirty = true;
  }

  focusWindow(appId) {
    const idx = this.windows.findIndex((w) => w.id === appId);
    if (idx === -1) return;
    const [win] = this.windows.splice(idx, 1);
    this.windows.push(win);
    this.activeApp = appId;
    this.dirty = true;
  }

  applyArchLayer(layer) {
    if (!layer) return;
    if (layer.id === 'hw') {
      this.openApp('gpio');
      this.runTerminalCmd(layer.cmd || 'vcgencmd measure_temp', true);
    } else if (layer.id === 'kernel') {
      this.openApp('monitor');
      this.runTerminalCmd(layer.cmd || 'uname -a', true);
    } else if (layer.id === 'apps') {
      this.openApp('chromium');
    } else {
      this.openApp('terminal');
      this.runTerminalCmd(layer.cmd || 'whoami', false);
    }
    this.dirty = true;
  }

  setPi5Canvas(canvas) {
    this.pi5Canvas = canvas;
  }

  shouldRenderPi5() {
    const win = this.windows.find((w) => w.id === 'chromium');
    return Boolean(win?.open && !win?.minimized && this.browserUrl === 'https://raspberrypi.com');
  }

  runTerminalCmd(cmd, silentOpen = false) {
    const clean = String(cmd || '').trim();
    if (!clean) return;
    if (!silentOpen) this.openApp('terminal');
    const shortCwd = () => {
      const c = getFsState().cwd;
      return c === '/home/pi' ? '~' : c.replace('/home/pi', '~');
    };
    this.termLines.push({ text: `pi@raspberrypi:${shortCwd()}$ ${clean}`, color: '#e2e8f0' });
    this.termHistory.unshift(clean);
    this.termHistIdx = -1;

    const res = executeCommandLine(clean);
    if (res.clear) this.termLines = [];
    else {
      if (res.out) stripHtml(res.out).split('\n').forEach((line) => this.termLines.push({ text: line, color: '#86efac' }));
      if (res.err) this.termLines.push({ text: res.err, color: '#fb7185' });
    }
    if (this.termLines.length > 160) this.termLines.splice(0, this.termLines.length - 160);
    this.dirty = true;
  }

  listThonnyScripts() {
    const home = resolveFsNode('/home/pi');
    if (!home?.children) return [this.thonnyFile];
    const py = Object.keys(home.children).filter((n) => n.endsWith('.py') && home.children[n].type === 'file').sort();
    if (!py.includes(this.thonnyFile)) py.unshift(this.thonnyFile);
    return py;
  }

  openThonnyFile(filePathOrName) {
    const abs = filePathOrName.startsWith('/') ? filePathOrName : `/home/pi/${filePathOrName}`;
    const name = abs.split('/').pop();
    const node = resolveFsNode(abs);
    if (!node || node.type !== 'file') return;
    this.thonnyFile = name;
    this.thonnyLines = (node.content || '').split('\n');
    this.thonnyCursor = { row: 0, col: 0 };
    this.thonnyDirty = false;
    this.thonnyNotice = `Opened ${name}`;
    this.thonnyFocusPane = 'editor';
    this.openApp('thonny');
  }

  saveThonnyFile() {
    const abs = `/home/pi/${this.thonnyFile}`;
    const { parent, name } = getParentNode(abs);
    if (parent && parent.type === 'dir' && name) {
      const existing = parent.children[name];
      parent.children[name] = {
        type: 'file',
        perms: existing?.perms || 'rw-r--r--',
        content: this.thonnyLines.join('\n')
      };
      this.thonnyDirty = false;
      this.thonnyNotice = `Saved ${name}`;
      this.dirty = true;
    }
  }

  newThonnyFile() {
    const home = resolveFsNode('/home/pi');
    let name = `script_${this.newCounter++}.py`;
    while (home?.children?.[name]) name = `script_${this.newCounter++}.py`;
    const starter = '# New Python script\nprint("Hello from Thonny on Pi 500!")\n';
    if (home?.children) {
      home.children[name] = { type: 'file', perms: 'rw-r--r--', content: starter };
    }
    this.thonnyFile = name;
    this.thonnyLines = starter.split('\n');
    this.thonnyCursor = { row: 1, col: this.thonnyLines[1].length };
    this.thonnyDirty = false;
    this.thonnyNotice = `Created ${name}`;
    this.thonnyFocusPane = 'editor';
    this.dirty = true;
  }

  runThonnyScript() {
    this.saveThonnyFile();
    const src = this.thonnyLines.join('\n');
    const res = runPython(src, {
      onLedChange: (v) => { this.thonnyLedOn = v; },
      getTemp: () => this.tempHistory[this.tempHistory.length - 1] || 46.8,
      getCwd: () => getFsState().cwd,
      listDir: (p) => {
        const target = p === '.' || !p ? getFsState().cwd : p;
        const node = resolveFsNode(target);
        return node?.children ? Object.keys(node.children).sort() : [];
      }
    });
    this.thonnyShell = [{ text: `>>> %Run ${this.thonnyFile}`, color: '#facc15' }];
    res.stdout.forEach((line) => this.thonnyShell.push({ text: line, color: '#86efac' }));
    res.errors.forEach((err) => this.thonnyShell.push({ text: err, color: '#fb7185' }));
    if (!res.errors.length) {
      this.thonnyShell.push({ text: `>>> Done (${res.elapsedMs.toFixed(1)} ms)`, color: '#94a3b8' });
    }
    if (res.ledState) this.thonnyRunTimer = 2.6;
    if (this.thonnyShell.length > 80) this.thonnyShell.splice(0, this.thonnyShell.length - 80);
    this.dirty = true;
  }

  runThonnyRepl(expr) {
    const code = expr.trim();
    if (!code) return;
    this.thonnyShell.push({ text: `>>> ${code}`, color: '#e2e8f0' });
    const res = runPython(code, {
      onLedChange: (v) => { this.thonnyLedOn = v; },
      getTemp: () => this.tempHistory[this.tempHistory.length - 1] || 46.8,
      getCwd: () => getFsState().cwd,
      listDir: (p) => {
        const node = resolveFsNode(p === '.' || !p ? getFsState().cwd : p);
        return node?.children ? Object.keys(node.children).sort() : [];
      }
    });
    res.stdout.forEach((line) => this.thonnyShell.push({ text: line, color: '#86efac' }));
    res.errors.forEach((err) => this.thonnyShell.push({ text: err, color: '#fb7185' }));
    // If bare expression returned no stdout/error, re-evaluate wrapped in print(...)
    if (!res.stdout.length && !res.errors.length && !/^(import |from |def |for |while |if |=)/.test(code)) {
      const evalRes = runPython(`print(${code})`, {
        onLedChange: (v) => { this.thonnyLedOn = v; },
        getTemp: () => this.tempHistory[this.tempHistory.length - 1] || 46.8
      });
      evalRes.stdout.forEach((line) => this.thonnyShell.push({ text: line, color: '#38bdf8' }));
    }
    if (this.thonnyShell.length > 80) this.thonnyShell.splice(0, this.thonnyShell.length - 80);
    this.dirty = true;
  }

  openFileInEditor(absPath) {
    const node = resolveFsNode(absPath);
    if (!node || node.type !== 'file') return;
    this.editorPath = absPath;
    this.editorText = node.content || '';
    this.editorNotice = '';
    this.openApp('editor');
  }

  saveEditorFile() {
    const { parent, name } = getParentNode(this.editorPath);
    if (parent && parent.type === 'dir' && name) {
      const existing = parent.children[name];
      parent.children[name] = { type: 'file', perms: existing?.perms || 'rw-r--r--', content: this.editorText };
      this.editorNotice = `Saved to ${this.editorPath}`;
      this.dirty = true;
    }
  }

  createFsItem(type) {
    const dir = resolveFsNode(this.fmPath);
    if (!dir || dir.type !== 'dir') return;
    const base = type === 'dir' ? `folder_${this.newCounter++}` : `script_${this.newCounter++}.py`;
    dir.children[base] = type === 'dir'
      ? { type: 'dir', perms: 'rwxr-xr-x', children: {} }
      : { type: 'file', perms: 'rw-r--r--', content: `# Created on Pi 500 Desktop\nprint("Hello Raspberry Pi 500!")\n` };
    this.dirty = true;
  }

  handleKeyDown(e) {
    if (!this.osFocused) return false;
    if (e.key === 'Escape') {
      this.osFocused = false;
      this.menuOpen = false;
      this.dirty = true;
      return true;
    }

    if (this.activeApp === 'terminal') {
      if (e.key === 'Enter') {
        const cmd = this.termInput;
        this.termInput = '';
        this.runTerminalCmd(cmd);
      } else if (e.key === 'Backspace') {
        this.termInput = this.termInput.slice(0, -1);
      } else if (e.key === 'ArrowUp') {
        if (this.termHistIdx < this.termHistory.length - 1) {
          this.termHistIdx++;
          this.termInput = this.termHistory[this.termHistIdx];
        }
      } else if (e.key === 'ArrowDown') {
        if (this.termHistIdx > 0) {
          this.termHistIdx--;
          this.termInput = this.termHistory[this.termHistIdx];
        } else {
          this.termHistIdx = -1;
          this.termInput = '';
        }
      } else if (e.key === 'l' && (e.ctrlKey || e.metaKey)) {
        this.termLines = [];
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        this.termInput += e.key;
      }
      this.dirty = true;
      return true;
    }

    if (this.activeApp === 'thonny') {
      // Shortcuts: F5 / Ctrl+Enter -> Run, Ctrl+S -> Save
      if (e.key === 'F5' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
        this.runThonnyScript();
        return true;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        this.saveThonnyFile();
        return true;
      }

      if (this.thonnyFocusPane === 'shell') {
        if (e.key === 'Enter') {
          const line = this.thonnyShellInput;
          this.thonnyShellInput = '';
          this.runThonnyRepl(line);
        } else if (e.key === 'Backspace') {
          this.thonnyShellInput = this.thonnyShellInput.slice(0, -1);
        } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          this.thonnyShellInput += e.key;
        }
        this.dirty = true;
        return true;
      }

      // Full code editor cursor editing
      let { row, col } = this.thonnyCursor;
      row = Math.max(0, Math.min(this.thonnyLines.length - 1, row));
      col = Math.max(0, Math.min(this.thonnyLines[row].length, col));
      const cur = this.thonnyLines[row];

      if (e.key === 'Enter') {
        const before = cur.slice(0, col);
        const after = cur.slice(col);
        const baseIndent = before.match(/^\s*/)[0];
        const extra = before.trimEnd().endsWith(':') ? '    ' : '';
        this.thonnyLines.splice(row, 1, before, baseIndent + extra + after);
        row += 1;
        col = (baseIndent + extra).length;
        this.thonnyDirty = true;
      } else if (e.key === 'Backspace') {
        if (col > 0) {
          this.thonnyLines[row] = cur.slice(0, col - 1) + cur.slice(col);
          col -= 1;
          this.thonnyDirty = true;
        } else if (row > 0) {
          const prev = this.thonnyLines[row - 1];
          col = prev.length;
          this.thonnyLines.splice(row - 1, 2, prev + cur);
          row -= 1;
          this.thonnyDirty = true;
        }
      } else if (e.key === 'Delete') {
        if (col < cur.length) {
          this.thonnyLines[row] = cur.slice(0, col) + cur.slice(col + 1);
          this.thonnyDirty = true;
        } else if (row < this.thonnyLines.length - 1) {
          this.thonnyLines.splice(row, 2, cur + this.thonnyLines[row + 1]);
          this.thonnyDirty = true;
        }
      } else if (e.key === 'Tab') {
        this.thonnyLines[row] = cur.slice(0, col) + '    ' + cur.slice(col);
        col += 4;
        this.thonnyDirty = true;
      } else if (e.key === 'ArrowLeft') {
        if (col > 0) col--;
        else if (row > 0) { row--; col = this.thonnyLines[row].length; }
      } else if (e.key === 'ArrowRight') {
        if (col < cur.length) col++;
        else if (row < this.thonnyLines.length - 1) { row++; col = 0; }
      } else if (e.key === 'ArrowUp') {
        if (row > 0) { row--; col = Math.min(col, this.thonnyLines[row].length); }
      } else if (e.key === 'ArrowDown') {
        if (row < this.thonnyLines.length - 1) { row++; col = Math.min(col, this.thonnyLines[row].length); }
      } else if (e.key === 'Home') {
        col = 0;
      } else if (e.key === 'End') {
        col = cur.length;
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
        this.thonnyLines[row] = cur.slice(0, col) + e.key + cur.slice(col);
        col += 1;
        this.thonnyDirty = true;
      }
      this.thonnyCursor = { row, col };
      this.dirty = true;
      return true;
    }

    if (this.activeApp === 'editor') {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') this.saveEditorFile();
      else if (e.key === 'Enter') this.editorText += '\n';
      else if (e.key === 'Backspace') this.editorText = this.editorText.slice(0, -1);
      else if (e.key === 'Tab') this.editorText += '  ';
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) this.editorText += e.key;
      this.editorNotice = 'Unsaved changes';
      this.dirty = true;
      return true;
    }
    return false;
  }

  onPointerMove(u, v) {
    const x = u * W, y = (1 - v) * H;
    this.pointer = { x, y, inside: true };
    if (this.dragState) {
      const win = this.windows.find((w) => w.id === this.dragState.winId);
      if (win) {
        win.x = Math.max(8, Math.min(W - 120, x - this.dragState.ox));
        win.y = Math.max(BAR_H + 4, Math.min(H - 60, y - this.dragState.oy));
        this.dirty = true;
      }
    }
  }

  onPointerLeave() { this.pointer.inside = false; this.dragState = null; }
  onPointerUp() { this.dragState = null; }

  onPointerDown(u, v) {
    const x = u * W, y = (1 - v) * H;
    this.pointer = { x, y, inside: true };
    this.osFocused = true;
    for (let i = this.hitRegions.length - 1; i >= 0; i--) {
      const r = this.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        r.action(x, y);
        this.dirty = true;
        return true;
      }
    }
    this.menuOpen = false;
    this.dirty = true;
    return true;
  }

  tick(dt) {
    this.time += dt;
    if (this.thonnyRunTimer > 0) {
      this.thonnyRunTimer = Math.max(0, this.thonnyRunTimer - dt);
      this.thonnyLedOn = Math.floor(this.time * 4) % 2 === 0;
      if (this.thonnyRunTimer === 0) this.thonnyLedOn = false;
    }
    if (this.time - this.lastStatTick > 1.2) {
      this.lastStatTick = this.time;
      this.cpuCores = this.cpuCores.map((c, idx) =>
        Math.max(6, Math.min(92, c + Math.sin(this.time * 1.7 + idx * 1.9) * 11 + (Math.random() - 0.5) * 10))
      );
      const avg = this.cpuCores.reduce((a, b) => a + b, 0) / 4;
      this.tempHistory.push(44.2 + avg * 0.14 + (Math.random() - 0.5) * 0.8);
      if (this.tempHistory.length > 28) this.tempHistory.shift();
      this.dirty = true;
    }
    return true;
  }

  addHit(x, y, w, h, action) {
    this.hitRegions.push({ x, y, w, h, action });
  }

  /* ======================= CUSTOM LIVE WALLPAPERS ======================= */
  drawWallpaper(ctx, wpOverride = null) {
    const t = this.time;
    const wp = wpOverride || this.wallpaper;

    if (wp === 'pios' && this.piosImg) {
      ctx.drawImage(this.piosImg, 0, 0, W, H);
      ctx.fillStyle = 'rgba(6, 12, 18, 0.2)';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    if (wp === 'cybergrid') {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#090314'); sky.addColorStop(0.52, '#2a0828');
      sky.addColorStop(0.62, '#6b1140'); sky.addColorStop(1, '#0b0414');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const sunGrad = ctx.createLinearGradient(0, 175, 0, 395);
      sunGrad.addColorStop(0, '#fde047'); sunGrad.addColorStop(0.55, '#fb7185'); sunGrad.addColorStop(1, '#be123c');
      ctx.save();
      ctx.beginPath(); ctx.arc(W / 2, 315, 130, 0, Math.PI * 2); ctx.fillStyle = sunGrad; ctx.fill(); ctx.clip();
      ctx.fillStyle = '#240722';
      for (let i = 0; i < 6; i++) ctx.fillRect(W / 2 - 140, 300 + i * 20, 280, 4 + i * 1.8);
      ctx.restore();
      const hz = 420;
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.52)'; ctx.lineWidth = 2;
      for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 32, hz); ctx.lineTo(W / 2 + i * 155, H); ctx.stroke(); }
      const scroll = (t * 0.65) % 1;
      for (let r = 0; r < 14; r++) {
        const p = (r + scroll) / 14;
        const gy = hz + Math.pow(p, 2.2) * (H - hz);
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.15 + p * 0.55})`;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }
      return;
    }
    if (wp === 'matrix') {
      ctx.fillStyle = '#05100c'; ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 17px "JetBrains Mono", monospace';
      const glyphs = '01πλ$#>_/\\';
      this.rainCols.forEach((c, idx) => {
        const headY = (c.y + t * c.spd) % (H + 220) - 100;
        for (let j = 0; j < c.len; j++) {
          const gy = headY - j * 22;
          if (gy < -20 || gy > H + 20) continue;
          const alpha = j === 0 ? 0.85 : Math.max(0.04, 0.42 - j * 0.045);
          ctx.fillStyle = j === 0 ? `rgba(187, 247, 208, ${alpha})` : `rgba(34, 197, 94, ${alpha})`;
          ctx.fillText(glyphs[(Math.floor(t * 2 + idx + j * 3)) % glyphs.length], c.x, gy);
        }
      });
      return;
    }
    if (wp === 'dunes') {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(0.45, '#581c4f');
      sky.addColorStop(0.75, '#c2410c'); sky.addColorStop(1, '#2d1208');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(930, 210, 12, 930, 210, 210);
      glow.addColorStop(0, 'rgba(254,243,199,0.96)'); glow.addColorStop(0.25, 'rgba(251,191,36,0.35)'); glow.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      const dune = (by, amp, freq, ph, col) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 24) ctx.lineTo(x, by + Math.sin(x * freq + ph + t * 0.08) * amp);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      };
      dune(430, 42, 0.0042, 0.4, '#6d2138'); dune(510, 36, 0.005, 2.0, '#4a1826'); dune(590, 30, 0.006, 4.1, '#260e14');
      return;
    }
    if (wp === 'slate') {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#070b12'); bg.addColorStop(0.55, '#0c192c'); bg.addColorStop(1, '#08111c');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        for (let x = 0; x <= W; x += 18) {
          const y = 340 + i * 56 + Math.sin(x * 0.0045 + t * (0.45 + i * 0.12) + i) * (54 + i * 12);
          i === 0 && x === 0 ? ctx.moveTo(x, y) : x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(167,139,250,0.24)';
        ctx.lineWidth = 3; ctx.stroke();
      }
      return;
    }

    // Default: AURORA RIDGE
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#040914'); sky.addColorStop(0.38, '#082032');
    sky.addColorStop(0.7, '#0f363c'); sky.addColorStop(1, '#040c10');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    this.stars.forEach((s) => {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + s.p));
      ctx.fillStyle = `rgba(241,245,249,${tw * 0.78})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    [
      { y: 170, color: 'rgba(34,197,94,0.36)', freq: 0.0048, spd: 0.42 },
      { y: 215, color: 'rgba(56,189,248,0.28)', freq: 0.0038, spd: -0.32 },
      { y: 145, color: 'rgba(167,139,250,0.22)', freq: 0.0055, spd: 0.28 }
    ].forEach((b, idx) => {
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, b.y + 120);
      for (let x = 0; x <= W; x += 28) ctx.lineTo(x, b.y + Math.sin(x * b.freq + t * b.spd + idx) * 44);
      ctx.lineTo(W, b.y + 160); ctx.closePath();
      const ag = ctx.createLinearGradient(0, b.y - 40, 0, b.y + 160);
      ag.addColorStop(0, 'rgba(0,0,0,0)'); ag.addColorStop(0.45, b.color); ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.fill(); ctx.restore();
    });
    const m1 = [[0,520],[140,420],[280,475],[430,360],[600,455],[760,340],[930,440],[1120,370],[1280,460],[1280,720],[0,720]];
    ctx.fillStyle = '#0d222e'; ctx.beginPath(); m1.forEach(([x,y],i) => i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath(); ctx.fill();
    const m2 = [[0,565],[190,468],[350,530],[540,430],[710,520],[890,455],[1080,535],[1280,480],[1280,720],[0,720]];
    ctx.fillStyle = '#06151d'; ctx.beginPath(); m2.forEach(([x,y],i) => i?ctx.lineTo(x,y):ctx.moveTo(x,y)); ctx.closePath(); ctx.fill();
    const lake = ctx.createLinearGradient(0, 560, 0, H);
    lake.addColorStop(0, 'rgba(14,116,144,0.25)'); lake.addColorStop(1, 'rgba(2,10,14,0.9)');
    ctx.fillStyle = lake; ctx.fillRect(0, 560, W, H - 560);
    ctx.fillStyle = 'rgba(52,211,153,0.14)';
    for (let i = 0; i < 6; i++) ctx.fillRect(200 + i * 165 + Math.sin(t + i) * 26, 585 + i * 22, 120, 4);
  }

  /* ======================= TOP PANEL & SHORTCUTS ======================= */
  drawTopBar(ctx) {
    const accent = this.getActiveWallpaperMeta().accent;
    ctx.fillStyle = 'rgba(10, 15, 22, 0.88)';
    ctx.fillRect(0, 0, W, BAR_H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(0, BAR_H - 1, W, 1);

    // Real Raspberry Pi Berry Icon Launcher Button (no "π Menu" text!)
    ctx.fillStyle = this.menuOpen ? 'rgba(225, 29, 72, 0.28)' : 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = this.menuOpen ? '#e11d48' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(10, 5, 42, 34, 9);
    ctx.fill();
    ctx.stroke();
    drawRaspberryIcon(ctx, 31, 23, 1.02);
    this.addHit(10, 5, 42, 34, () => { this.menuOpen = !this.menuOpen; });

    // Quick-launch REAL vector app icons on top panel
    let lx = 64;
    Object.values(APP_META).forEach((app) => {
      const win = this.windows.find((w) => w.id === app.id);
      const isActive = this.activeApp === app.id && win?.open && !win?.minimized;
      ctx.fillStyle = isActive ? 'rgba(255,255,255,0.16)' : win?.open ? 'rgba(255,255,255,0.06)' : 'transparent';
      ctx.beginPath();
      ctx.roundRect(lx, 5, 40, 34, 8);
      ctx.fill();
      if (win?.open) {
        ctx.fillStyle = isActive ? accent : 'rgba(255,255,255,0.45)';
        ctx.fillRect(lx + 10, 36, 20, 3);
      }
      drawAppIcon(ctx, app.id, lx + 20, 21, 24);
      this.addHit(lx, 5, 40, 34, () => this.openApp(app.id));
      lx += 44;
    });

    // Status tray
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const avgCpu = Math.round(this.cpuCores.reduce((a, b) => a + b, 0) / 4);
    const curTemp = this.tempHistory[this.tempHistory.length - 1].toFixed(1);
    ctx.textAlign = 'right';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`CPU ${avgCpu}%  ·  ${curTemp}°C  ·  Wi-Fi  ·  ${hh}:${mm}`, W - 18, 27);
    ctx.textAlign = 'left';

    if (this.osFocused) {
      ctx.fillStyle = 'rgba(34, 197, 94, 0.2)';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(W - 510, 8, 128, 28, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('● KEYBOARD LIVE', W - 446, 26);
      ctx.textAlign = 'left';
    }
  }

  drawDesktopIcons(ctx) {
    // Neat 2-column desktop icon grid on the left with REAL vector icons!
    const items = Object.values(APP_META);
    items.forEach((app, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ix = 18 + col * 92;
      const iy = BAR_H + 22 + row * 102;

      ctx.fillStyle = 'rgba(10, 16, 22, 0.56)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(ix + 10, iy, 58, 58, 15);
      ctx.fill();
      ctx.stroke();

      drawAppIcon(ctx, app.id, ix + 39, iy + 29, 36);

      ctx.fillStyle = 'rgba(248, 250, 252, 0.98)';
      ctx.font = '600 12.5px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.92)';
      ctx.shadowBlur = 5;
      ctx.fillText(app.label, ix + 39, iy + 78);
      ctx.shadowBlur = 0;
      ctx.textAlign = 'left';

      this.addHit(ix, iy, 82, 88, () => this.openApp(app.id));
    });
  }

  drawAppMenu(ctx) {
    if (!this.menuOpen) return;
    const mx = 10, my = BAR_H + 6, mw = 266, mh = 420;
    ctx.fillStyle = 'rgba(10, 16, 24, 0.96)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.fill(); ctx.stroke();

    drawRaspberryIcon(ctx, mx + 26, my + 24, 0.72);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('RASPBERRY PI OS', mx + 44, my + 28);

    Object.values(APP_META).forEach((app, i) => {
      const ry = my + 44 + i * 41;
      const hover = this.pointer.x >= mx + 8 && this.pointer.x <= mx + mw - 8 && this.pointer.y >= ry && this.pointer.y <= ry + 36;
      if (hover) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.roundRect(mx + 8, ry, mw - 16, 36, 8); ctx.fill();
      }
      drawAppIcon(ctx, app.id, mx + 30, ry + 18, 22);
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 14.5px "Inter", sans-serif';
      ctx.fillText(app.label, mx + 54, ry + 23);
      this.addHit(mx + 8, ry, mw - 16, 36, () => this.openApp(app.id));
    });

    const cy = my + mh - 36;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(mx + 12, cy - 10, mw - 24, 1);
    ctx.fillStyle = '#fb7185';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('↻  Switch Live Wallpaper', mx + 20, cy + 12);
    this.addHit(mx + 8, cy - 6, mw - 16, 32, () => { this.cycleWallpaper(); this.menuOpen = false; });
  }

  /* ======================= WINDOW FRAME & APPS ======================= */
  drawWindow(ctx, win) {
    if (!win.open || win.minimized) return;
    const meta = APP_META[win.id];
    const focused = this.activeApp === win.id;
    const { x, y, w, h } = win;

    this.addHit(x, y, w, h, () => this.focusWindow(win.id));

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.56)';
    ctx.shadowBlur = focused ? 28 : 16;
    ctx.fillStyle = 'rgba(10, 15, 22, 0.95)';
    ctx.strokeStyle = focused ? meta.color : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = focused ? 2.5 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = focused ? 'rgba(26, 35, 46, 0.98)' : 'rgba(18, 24, 32, 0.95)';
    ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, 38, [13, 13, 0, 0]); ctx.fill();

    this.addHit(x, y, w - 64, 38, (px, py) => {
      this.focusWindow(win.id);
      this.dragState = { winId: win.id, ox: px - win.x, oy: py - win.y };
    });

    drawAppIcon(ctx, win.id, x + 22, y + 20, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(meta.label, x + 40, y + 25);

    // Close button
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(x + w - 22, y + 20, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px "Inter", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('×', x + w - 22, y + 24); ctx.textAlign = 'left';
    this.addHit(x + w - 38, y + 4, 32, 32, () => this.closeApp(win.id));

    const cx = x + 12, cy = y + 48, cw = w - 24, ch = h - 58;
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 2, y + 40, w - 4, h - 42); ctx.clip();

    if (win.id === 'terminal') this.drawTerminalApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'files') this.drawFilesApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'editor') this.drawEditorApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'thonny') this.drawThonnyApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'chromium') this.drawChromiumApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'monitor') this.drawMonitorApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'wallpapers') this.drawWallpapersApp(ctx, cx, cy, cw, ch);
    else if (win.id === 'gpio') this.drawGpioApp(ctx, cx, cy, cw, ch);

    ctx.restore();
  }

  drawTerminalApp(ctx, x, y, w, h) {
    ctx.fillStyle = '#060a0e';
    ctx.beginPath(); ctx.roundRect(x, y, w, h - 40, 8); ctx.fill();

    ctx.font = '14px "JetBrains Mono", monospace';
    const lineH = 21;
    const maxVisible = Math.floor((h - 80) / lineH);
    const slice = this.termLines.slice(-maxVisible);
    let ly = y + 24;
    slice.forEach((l) => { ctx.fillStyle = l.color; ctx.fillText(l.text.slice(0, 78), x + 12, ly); ly += lineH; });

    const shortCwd = getFsState().cwd === '/home/pi' ? '~' : getFsState().cwd.replace('/home/pi', '~');
    const prompt = `pi@raspberrypi:${shortCwd}$ `;
    ctx.fillStyle = '#22c55e'; ctx.fillText(prompt, x + 12, ly + 4);
    const pw = ctx.measureText(prompt).width;
    ctx.fillStyle = '#f8fafc'; ctx.fillText(this.termInput, x + 12 + pw, ly + 4);
    if (Math.floor(this.time * 2) % 2 === 0 && this.activeApp === 'terminal') {
      ctx.fillStyle = '#22c55e'; ctx.fillRect(x + 14 + pw + ctx.measureText(this.termInput).width, ly - 10, 9, 17);
    }

    const chips = ['ls -la', 'vcgencmd measure_temp', 'pinout', 'cat app.log', 'uname -a', 'clear'];
    let bx = x; const by = y + h - 32;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    chips.forEach((cmd) => {
      const label = cmd.length > 12 ? cmd.split(' ')[0] : cmd;
      const bw = Math.max(58, ctx.measureText(label).width + 20);
      if (bx + bw > x + w) return;
      ctx.fillStyle = 'rgba(34,197,94,0.14)'; ctx.strokeStyle = 'rgba(34,197,94,0.45)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 28, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#86efac'; ctx.fillText(label, bx + 10, by + 18);
      this.addHit(bx, by, bw, 28, () => this.runTerminalCmd(cmd));
      bx += bw + 8;
    });
  }

  /** File Manager using REAL layered folder icons & dog-eared file icons! */
  drawFilesApp(ctx, x, y, w, h) {
    const btns = [
      { label: '← Up', fn: () => { const p = this.fmPath.split('/').filter(Boolean); p.pop(); this.fmPath = '/' + p.join('/'); } },
      { label: '⌂ Home', fn: () => { this.fmPath = '/home/pi'; } },
      { label: '+ Folder', fn: () => this.createFsItem('dir') },
      { label: '+ Script', fn: () => this.createFsItem('file') }
    ];
    let bx = x;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    btns.forEach((b) => {
      const bw = ctx.measureText(b.label).width + 18;
      ctx.fillStyle = 'rgba(56,189,248,0.15)'; ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.beginPath(); ctx.roundRect(bx, y, bw, 28, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7dd3fc'; ctx.fillText(b.label, bx + 9, y + 18);
      this.addHit(bx, y, bw, 28, b.fn);
      bx += bw + 6;
    });

    ctx.fillStyle = '#060a0e'; ctx.beginPath(); ctx.roundRect(x, y + 36, w, 28, 6); ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.fillText(this.fmPath || '/', x + 10, y + 54);

    const places = ['/home/pi', '/', '/boot/firmware', '/etc', '/dev', '/var/log'];
    let sy = y + 76;
    places.forEach((p) => {
      const active = this.fmPath === p;
      ctx.fillStyle = active ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.03)';
      ctx.beginPath(); ctx.roundRect(x, sy, 132, 30, 6); ctx.fill();
      drawFolderIcon(ctx, x + 16, sy + 15, 0.38, active ? '#7dd3fc' : '#38bdf8', '#0369a1');
      ctx.fillStyle = active ? '#7dd3fc' : '#cbd5e1';
      ctx.fillText(p === '/boot/firmware' ? '/boot/fw' : p, x + 32, sy + 19);
      this.addHit(x, sy, 132, 30, () => { this.fmPath = p; });
      sy += 35;
    });

    const node = resolveFsNode(this.fmPath || '/');
    const names = node?.children ? Object.keys(node.children).sort() : [];
    const gx0 = x + 148, gy0 = y + 78;
    const cols = Math.max(3, Math.floor((w - 152) / 96));
    names.forEach((name, idx) => {
      const child = node.children[name];
      const cx = gx0 + (idx % cols) * 96;
      const cy = gy0 + Math.floor(idx / cols) * 86;
      if (cy + 80 > y + h) return;

      const isDir = child.type === 'dir';
      const hover = this.pointer.x >= cx && this.pointer.x <= cx + 88 && this.pointer.y >= cy && this.pointer.y <= cy + 78;
      if (hover) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(cx, cy, 88, 78, 10); ctx.fill();
      }

      if (isDir) drawFolderIcon(ctx, cx + 44, cy + 28, 1.05, '#fbbf24', '#d97706');
      else drawFileIcon(ctx, cx + 44, cy + 28, 1.25, name, child.perms?.includes('x'));

      ctx.font = '500 11px "Inter", sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.fillText(name.length > 12 ? name.slice(0, 11) + '…' : name, cx + 44, cy + 68);
      ctx.textAlign = 'left';

      this.addHit(cx, cy, 88, 78, () => {
        const nextPath = this.fmPath === '/' ? `/${name}` : `${this.fmPath}/${name}`;
        if (isDir) this.fmPath = nextPath;
        else if (name.endsWith('.py')) this.openThonnyFile(nextPath);
        else this.openFileInEditor(nextPath);
      });
    });
  }

  /** Fully Functional Thonny Python IDE: Read, Write, Edit, Save & Execute real Python! */
  drawThonnyApp(ctx, x, y, w, h) {
    // Toolbar
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(x, y, w, 38, 8); ctx.fill();

    // Run ▶
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.roundRect(x + 8, y + 5, 68, 28, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('▶ Run', x + 17, y + 23);
    this.addHit(x + 8, y + 5, 68, 28, () => this.runThonnyScript());

    // Save
    ctx.fillStyle = this.thonnyDirty ? '#d97706' : '#334155';
    ctx.beginPath(); ctx.roundRect(x + 82, y + 5, 58, 28, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Save', x + 95, y + 23);
    this.addHit(x + 82, y + 5, 58, 28, () => this.saveThonnyFile());

    // + New
    ctx.fillStyle = '#2563eb';
    ctx.beginPath(); ctx.roundRect(x + 146, y + 5, 62, 28, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('+ New', x + 157, y + 23);
    this.addHit(x + 146, y + 5, 62, 28, () => this.newThonnyFile());

    // Clear Shell
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(x + 214, y + 5, 58, 28, 6); ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Clear', x + 225, y + 23);
    this.addHit(x + 214, y + 5, 58, 28, () => { this.thonnyShell = [{ text: '>>> Shell cleared', color: '#94a3b8' }]; });

    // Notice pill (e.g. Saved / Created)
    if (this.thonnyNotice) {
      ctx.fillStyle = '#86efac'; ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillText(this.thonnyNotice, x + 284, y + 23);
    }

    // Virtual live GPIO 17 LED indicator on right side
    const ledX = x + w - 82, ledY = y + 19;
    ctx.fillStyle = this.thonnyLedOn ? '#22c55e' : '#334155';
    if (this.thonnyLedOn) { ctx.shadowColor = '#22c55e'; ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.arc(ledX, ledY, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillText('GPIO17', ledX + 13, ledY + 4);

    // Dynamic .py file tabs loaded live from /home/pi/!
    const scripts = this.listThonnyScripts();
    let tx = x;
    ctx.font = '600 11.5px "JetBrains Mono", monospace';
    scripts.forEach((fname) => {
      const label = fname + (fname === this.thonnyFile && this.thonnyDirty ? ' •' : '');
      const tw = Math.min(165, Math.max(96, ctx.measureText(label).width + 20));
      if (tx + tw > x + w) return;
      const active = this.thonnyFile === fname;
      ctx.fillStyle = active ? '#1d4ed8' : 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(tx, y + 44, tw, 24, [7, 7, 0, 0]); ctx.fill();
      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      ctx.fillText(label.slice(0, 18), tx + 9, y + 60);
      this.addHit(tx, y + 44, tw, 24, () => this.openThonnyFile(fname));
      tx += tw + 4;
    });

    // Editable syntax-highlighted code editor pane
    const edY = y + 68;
    const edH = Math.floor(h * 0.48);
    const lineH = 19;
    ctx.fillStyle = '#0b1120';
    ctx.strokeStyle = this.thonnyFocusPane === 'editor' ? '#60a5fa' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, edY, w, edH, [0, 8, 8, 8]); ctx.fill(); ctx.stroke();

    const maxVis = Math.max(1, Math.floor((edH - 14) / lineH));
    const scrollRow = Math.max(0, Math.min(this.thonnyLines.length - maxVis, this.thonnyCursor.row - Math.floor(maxVis / 2)));

    // Click inside editor to focus & place exact blinking cursor!
    ctx.font = '13px "JetBrains Mono", monospace';
    const charW = ctx.measureText('M').width;
    this.addHit(x, edY, w, edH, (px, py) => {
      this.thonnyFocusPane = 'editor';
      const clickRow = Math.max(0, Math.min(this.thonnyLines.length - 1, scrollRow + Math.floor((py - (edY + 8)) / lineH)));
      const clickCol = Math.max(0, Math.min(this.thonnyLines[clickRow].length, Math.round((px - (x + 40)) / charW)));
      this.thonnyCursor = { row: clickRow, col: clickCol };
    });

    for (let i = 0; i < maxVis; i++) {
      const rIdx = scrollRow + i;
      if (rIdx >= this.thonnyLines.length) break;
      const ln = this.thonnyLines[rIdx];
      const ly = edY + 21 + i * lineH;

      // Active line highlight
      if (rIdx === this.thonnyCursor.row && this.thonnyFocusPane === 'editor') {
        ctx.fillStyle = 'rgba(59,130,246,0.14)';
        ctx.fillRect(x + 2, ly - 14, w - 4, lineH);
      }

      ctx.fillStyle = '#475569';
      ctx.fillText(String(rIdx + 1).padStart(2, ' '), x + 10, ly);

      let col = '#e2e8f0';
      if (ln.trim().startsWith('#')) col = '#64748b';
      else if (/\b(from|import|for|in|while|if|elif|else|def|return|pass|break)\b/.test(ln)) col = '#c084fc';
      else if (ln.includes('print(')) col = '#38bdf8';
      else if (/['"]/.test(ln)) col = '#fde68a';
      ctx.fillStyle = col;
      ctx.fillText(ln.slice(0, 74), x + 40, ly);

      // Blinking cursor bar
      if (rIdx === this.thonnyCursor.row && this.thonnyFocusPane === 'editor' && this.activeApp === 'thonny' && Math.floor(this.time * 2) % 2 === 0) {
        const prefix = ln.slice(0, this.thonnyCursor.col);
        const cx = x + 40 + ctx.measureText(prefix).width;
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(cx, ly - 12, 2, 16);
      }
    }

    // Interactive Python Shell + REPL pane at bottom
    const shY = edY + edH + 8;
    const shH = h - (edH + 76);
    ctx.fillStyle = '#060a0e';
    ctx.strokeStyle = this.thonnyFocusPane === 'shell' ? '#22c55e' : 'rgba(96,165,250,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, shY, w, shH, 8); ctx.fill(); ctx.stroke();
    this.addHit(x, shY, w, shH, () => { this.thonnyFocusPane = 'shell'; });

    ctx.fillStyle = '#60a5fa'; ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillText('Shell — Python 3.11 (click here for REPL · F5 to run script)', x + 12, shY + 17);

    ctx.font = '12.5px "JetBrains Mono", monospace';
    const shLineH = 18;
    const maxSh = Math.max(1, Math.floor((shH - 46) / shLineH));
    const shSlice = this.thonnyShell.slice(-maxSh);
    shSlice.forEach((item, i) => {
      const txt = typeof item === 'string' ? item : item.text;
      const clr = typeof item === 'string' ? '#86efac' : item.color;
      ctx.fillStyle = clr;
      ctx.fillText(txt.slice(0, 82), x + 12, shY + 36 + i * shLineH);
    });

    // Live REPL input prompt
    const ry = shY + shH - 12;
    ctx.fillStyle = '#facc15';
    ctx.fillText('>>> ', x + 12, ry);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(this.thonnyShellInput, x + 44, ry);
    if (this.thonnyFocusPane === 'shell' && this.activeApp === 'thonny' && Math.floor(this.time * 2) % 2 === 0) {
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(x + 45 + ctx.measureText(this.thonnyShellInput).width, ry - 11, 8, 15);
    }
  }

  /** Authentic Chromium Web Browser with tabs, address bar, bookmarks & live pages! */
  drawChromiumApp(ctx, x, y, w, h) {
    // Toolbar + Omnibox
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(x, y, w, 36, 8); ctx.fill();

    // Address bar
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(x + 12, y + 6, w - 24, 24, 999); ctx.fill();
    ctx.fillStyle = '#22c55e'; ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText('🔒', x + 24, y + 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(this.browserUrl, x + 46, y + 22);

    // Bookmarks bar
    const sites = [
      { label: 'Raspberry Pi', url: 'https://raspberrypi.com' },
      { label: 'Linux Docs', url: 'https://docs.linux.dev' },
      { label: 'Pi Dashboard (local)', url: 'http://localhost:8000' }
    ];
    let bx = x + 6;
    ctx.font = '600 12px "Inter", sans-serif';
    sites.forEach((s) => {
      const bw = ctx.measureText(s.label).width + 24;
      const active = this.browserUrl === s.url;
      ctx.fillStyle = active ? 'rgba(59,130,246,0.28)' : 'rgba(255,255,255,0.06)';
      ctx.beginPath(); ctx.roundRect(bx, y + 42, bw, 26, 6); ctx.fill();
      ctx.fillStyle = active ? '#93c5fd' : '#cbd5e1';
      ctx.fillText(s.label, bx + 12, y + 59);
      this.addHit(bx, y + 42, bw, 26, () => { this.browserUrl = s.url; });
      bx += bw + 8;
    });

    // Webpage viewport
    const py = y + 76, ph = h - 78;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.roundRect(x, py, w, ph, 10); ctx.fill();

    if (this.browserUrl === 'https://raspberrypi.com') {
      // Compact hero strip
      const hero = ctx.createLinearGradient(x, py, x + w, py + 76);
      hero.addColorStop(0, '#881337'); hero.addColorStop(1, '#c51a4a');
      ctx.fillStyle = hero;
      ctx.beginPath(); ctx.roundRect(x + 12, py + 10, w - 24, 66, 10); ctx.fill();
      drawRaspberryIcon(ctx, x + 46, py + 43, 1.15);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px "Space Grotesk", sans-serif';
      ctx.fillText('Raspberry Pi 5 — Official 3D Showcase', x + 78, py + 40);
      ctx.fillStyle = '#ffe4e6'; ctx.font = '12.5px "Inter", sans-serif';
      ctx.fillText('Quad Cortex-A76 · 2.4 GHz · RP1 I/O · PCIe 2.0 · Dual 4K60', x + 78, py + 60);

      // Left: LIVE Three.js Raspberry Pi 5 3D viewport!
      const vx = x + 12, vy = py + 88, vw = Math.floor((w - 36) * 0.64), vh = ph - 100;
      const vBg = ctx.createRadialGradient(vx + vw / 2, vy + vh / 2, 20, vx + vw / 2, vy + vh / 2, vw * 0.65);
      vBg.addColorStop(0, '#13262e'); vBg.addColorStop(1, '#070c10');
      ctx.fillStyle = vBg;
      ctx.strokeStyle = 'rgba(244,63,94,0.4)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(vx, vy, vw, vh, 12); ctx.fill(); ctx.stroke();

      if (this.pi5Canvas) {
        ctx.save();
        ctx.beginPath(); ctx.roundRect(vx + 2, vy + 2, vw - 4, vh - 4, 10); ctx.clip();
        ctx.drawImage(this.pi5Canvas, vx + 2, vy + 2, vw - 4, vh - 40);
        ctx.restore();
      } else {
        ctx.fillStyle = '#94a3b8'; ctx.font = '13px "JetBrains Mono", monospace';
        ctx.fillText('Loading 3D Raspberry Pi 5...', vx + 24, vy + vh / 2);
      }

      // Live controls inside 3D card footer
      ctx.fillStyle = this.pi5Explode ? '#e11d48' : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.roundRect(vx + 10, vy + vh - 34, 106, 25, 6); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
      ctx.fillText(this.pi5Explode ? 'Assemble' : 'Explode 3D', vx + 22, vy + vh - 17);
      this.addHit(vx + 10, vy + vh - 34, 106, 25, () => { this.pi5Explode = !this.pi5Explode; });

      ctx.fillStyle = this.pi5Spin ? '#22c55e' : 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.roundRect(vx + 122, vy + vh - 34, 72, 25, 6); ctx.fill();
      ctx.fillStyle = this.pi5Spin ? '#05140c' : '#ffffff';
      ctx.fillText(this.pi5Spin ? 'Spin ✓' : 'Paused', vx + 134, vy + vh - 17);
      this.addHit(vx + 122, vy + vh - 34, 72, 25, () => { this.pi5Spin = !this.pi5Spin; });

      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath(); ctx.roundRect(vx + 200, vy + vh - 34, 62, 25, 6); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('Rotate', vx + 210, vy + vh - 17);
      this.addHit(vx + 200, vy + vh - 34, 62, 25, () => { this.pi5YawOffset += 0.9; });

      ctx.fillStyle = '#94a3b8'; ctx.font = '10.5px "JetBrains Mono", monospace';
      ctx.fillText('LIVE 3D', vx + vw - 60, vy + 20);

      // Right: Raspberry Pi 5 key specs panel
      const sx = vx + vw + 12, sw = x + w - 12 - sx;
      const specs = [
        ['SoC', 'BCM2712 · 2.4 GHz A76', '#22c55e'],
        ['I/O Chip', 'Custom RP1 Silicon', '#38bdf8'],
        ['Memory', '2 / 4 / 8 / 16 GB', '#a78bfa'],
        ['Storage', 'μSD + PCIe 2.0 NVMe', '#f59e0b'],
        ['Display', '2× 4K60 micro-HDMI', '#fb7185'],
        ['Header', '40-Pin GPIO + RTC', '#10b981']
      ];
      specs.forEach(([k, v, c], i) => {
        const sy = vy + i * Math.floor((vh + 2) / 6);
        const sh = Math.floor((vh - 20) / 6);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8); ctx.fill();
        ctx.fillStyle = c; ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
        ctx.fillText(k.toUpperCase(), sx + 10, sy + 16);
        ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12px "Inter", sans-serif';
        ctx.fillText(v, sx + 10, sy + sh - 10);
      });
    } else if (this.browserUrl === 'https://docs.linux.dev') {
      ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 18px "Space Grotesk", sans-serif';
      ctx.fillText(`Linux Command Reference (${ALL_LINUX_DOCS.length} commands)`, x + 16, py + 28);

      // Category filter pills
      let cx = x + 16;
      ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
      DOC_CATS.forEach((cat) => {
        const cw = ctx.measureText(cat).width + 16;
        const active = this.docsCat === cat;
        ctx.fillStyle = active ? '#2563eb' : 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.roundRect(cx, py + 38, cw, 22, 6); ctx.fill();
        ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
        ctx.fillText(cat, cx + 8, py + 53);
        this.addHit(cx, py + 38, cw, 22, () => { this.docsCat = cat; this.docsPage = 0; });
        cx += cw + 5;
      });

      const list = this.docsCat === 'All'
        ? ALL_LINUX_DOCS
        : ALL_LINUX_DOCS.filter((c) => c.cat === this.docsCat);
      const perPage = 7;
      const totalPages = Math.max(1, Math.ceil(list.length / perPage));
      this.docsPage = Math.max(0, Math.min(totalPages - 1, this.docsPage));
      const slice = list.slice(this.docsPage * perPage, (this.docsPage + 1) * perPage);

      slice.forEach((item, i) => {
        const ry = py + 68 + i * 38;
        ctx.fillStyle = i % 2 === 0 ? '#1b2636' : '#16202e';
        ctx.beginPath(); ctx.roundRect(x + 14, ry, w - 28, 33, 7); ctx.fill();

        // Category pill
        ctx.fillStyle = item.color;
        ctx.fillRect(x + 14, ry + 4, 4, 25);

        ctx.fillStyle = '#4ade80'; ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(item.cmd, x + 26, ry + 21);

        ctx.fillStyle = '#cbd5e1'; ctx.font = '11.5px "Inter", sans-serif';
        ctx.fillText(item.desc.slice(0, 56), x + 228, ry + 21);

        // Quick "Run" button — ALL sandbox commands are now executable!
        const runCmd = item.ex || item.cmd;
        ctx.fillStyle = 'rgba(34,197,94,0.22)';
        ctx.beginPath(); ctx.roundRect(x + w - 74, ry + 5, 52, 23, 5); ctx.fill();
        ctx.fillStyle = '#86efac'; ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
        ctx.fillText('▶ Run', x + w - 68, ry + 20);
        this.addHit(x + w - 74, ry + 5, 52, 23, () => this.runTerminalCmd(runCmd));
      });

      // Pagination bar
      const pby = py + ph - 32;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(x + 16, pby, 68, 24, 6); ctx.fill();
      ctx.fillStyle = this.docsPage > 0 ? '#f8fafc' : '#475569';
      ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
      ctx.fillText('◀ Prev', x + 26, pby + 16);
      this.addHit(x + 16, pby, 68, 24, () => { if (this.docsPage > 0) this.docsPage--; });

      ctx.fillStyle = '#94a3b8'; ctx.textAlign = 'center';
      ctx.fillText(`Page ${this.docsPage + 1} / ${totalPages}  (${list.length} items)`, x + w / 2, pby + 16);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.roundRect(x + w - 84, pby, 68, 24, 6); ctx.fill();
      ctx.fillStyle = this.docsPage < totalPages - 1 ? '#f8fafc' : '#475569';
      ctx.fillText('Next ▶', x + w - 72, pby + 16);
      this.addHit(x + w - 84, pby, 68, 24, () => { if (this.docsPage < totalPages - 1) this.docsPage++; });
    } else {
      const avgCpu = Math.round(this.cpuCores.reduce((a, b) => a + b, 0) / 4);
      const curTemp = this.tempHistory[this.tempHistory.length - 1].toFixed(1);
      ctx.fillStyle = '#22c55e'; ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText('● localhost:8000 — Pi 500 Telemetry', x + 24, py + 44);
      [
        { k: 'CPU Load', v: `${avgCpu}%`, c: '#38bdf8' },
        { k: 'SoC Temp', v: `${curTemp}°C`, c: '#f59e0b' },
        { k: 'Memory', v: '2.1 / 8.0 GiB', c: '#a78bfa' },
        { k: 'GPIO17', v: this.thonnyLedOn ? 'HIGH (3.3V)' : 'LOW (0V)', c: this.thonnyLedOn ? '#22c55e' : '#94a3b8' }
      ].forEach((m, i) => {
        const cx = x + 24 + (i % 2) * ((w - 68) / 2 + 16);
        const cy = py + 74 + Math.floor(i / 2) * 116;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.roundRect(cx, cy, (w - 68) / 2, 98, 12); ctx.fill();
        ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(m.k, cx + 18, cy + 32);
        ctx.fillStyle = m.c; ctx.font = 'bold 26px "Space Grotesk", sans-serif';
        ctx.fillText(m.v, cx + 18, cy + 72);
      });
    }
  }

  drawEditorApp(ctx, x, y, w, h) {
    ctx.fillStyle = '#060a0e'; ctx.beginPath(); ctx.roundRect(x, y + 36, w, h - 40, 8); ctx.fill();
    ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.fillStyle = '#fbbf24';
    ctx.fillText(this.editorPath, x + 4, y + 20);
    ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(x + w - 92, y, 90, 28, 7); ctx.fill();
    ctx.fillStyle = '#06110c'; ctx.font = 'bold 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('Save File', x + w - 47, y + 18); ctx.textAlign = 'left';
    this.addHit(x + w - 92, y, 90, 28, () => this.saveEditorFile());
    if (this.editorNotice) { ctx.fillStyle = '#86efac'; ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.fillText(this.editorNotice, x + w - 280, y + 19); }
    const lines = this.editorText.split('\n');
    ctx.font = '14px "JetBrains Mono", monospace';
    lines.slice(0, 14).forEach((ln, i) => {
      ctx.fillStyle = '#475569'; ctx.fillText(String(i + 1).padStart(2, ' '), x + 10, y + 64 + i * 22);
      ctx.fillStyle = '#f1f5f9'; ctx.fillText(ln.slice(0, 56), x + 40, y + 64 + i * 22);
    });
    if (Math.floor(this.time * 2) % 2 === 0 && this.activeApp === 'editor') {
      const lastIdx = Math.min(13, lines.length - 1);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 42 + ctx.measureText(lines[lastIdx].slice(0, 56)).width, y + 50 + lastIdx * 22, 8, 17);
    }
  }

  drawMonitorApp(ctx, x, y, w, h) {
    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    this.cpuCores.forEach((pct, i) => {
      const by = y + i * 26;
      ctx.fillStyle = '#94a3b8'; ctx.fillText(`CPU${i}`, x, by + 16);
      ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x + 48, by + 4, 210, 15, 5); ctx.fill();
      ctx.fillStyle = pct > 70 ? '#f43f5e' : pct > 45 ? '#f59e0b' : '#22c55e';
      ctx.beginPath(); ctx.roundRect(x + 48, by + 4, Math.max(8, (pct / 100) * 210), 15, 5); ctx.fill();
      ctx.fillStyle = '#e2e8f0'; ctx.fillText(`${Math.round(pct)}%`, x + 266, by + 16);
    });
    const sx = x + 315, sy = y + 4, sw = w - 320, sh = 96;
    ctx.fillStyle = '#060a0e'; ctx.beginPath(); ctx.roundRect(sx, sy, sw, sh, 8); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5; ctx.beginPath();
    this.tempHistory.forEach((temp, i) => {
      const px = sx + 10 + (i / (this.tempHistory.length - 1)) * (sw - 20);
      const py = sy + sh - 18 - ((temp - 40) / 25) * (sh - 34);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.fillText(`BCM2712 Temp: ${this.tempHistory[this.tempHistory.length - 1].toFixed(1)}°C`, sx + 12, sy + 20);
    ctx.fillStyle = '#94a3b8'; ctx.fillText('RAM  2.1 / 8.0 GiB LPDDR4X', x, y + 126);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(x, y + 134, w, 14, 5); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(x, y + 134, w * 0.27, 14, 5); ctx.fill();
    let py = y + 178;
    ctx.fillStyle = '#64748b'; ctx.fillText('PID    COMMAND         CPU%   MEM%   ACTION', x + 4, py); py += 14;
    this.procs.forEach((p, idx) => {
      const ry = py + idx * 29;
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent'; ctx.fillRect(x, ry, w, 26);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`${String(p.pid).padEnd(6)} ${p.cmd.padEnd(15)} ${String(p.cpu.toFixed(1)).padEnd(6)} ${p.mem.toFixed(1)}%`, x + 4, ry + 18);
      if (!p.core) {
        ctx.fillStyle = 'rgba(244,63,94,0.2)'; ctx.beginPath(); ctx.roundRect(x + w - 66, ry + 2, 58, 22, 5); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.fillText('Kill', x + w - 50, ry + 17);
        this.addHit(x + w - 66, ry + 2, 58, 22, () => { this.procs = this.procs.filter((item) => item.pid !== p.pid); });
      }
    });
  }

  drawWallpapersApp(ctx, x, y, w, h) {
    ctx.fillStyle = '#f1f5f9'; ctx.font = 'bold 14px "Inter", sans-serif';
    ctx.fillText('Choose a live custom desktop wallpaper (updates 3D monitor & desk accent light):', x + 4, y + 20);
    const cardW = (w - 32) / 3, cardH = (h - 62) / 2;
    WALLPAPERS.forEach((wp, i) => {
      const cx = x + (i % 3) * (cardW + 16), cy = y + 38 + Math.floor(i / 3) * (cardH + 16);
      const active = this.wallpaper === wp.id;

      // Render ACTUAL live miniature preview of each wallpaper (matches desktop 1:1!)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, cardH, 12);
      ctx.clip();
      const thumbH = cardH - 44;
      const sx = cardW / W;
      const sy = thumbH / H;
      const scale = Math.max(sx, sy);
      const ox = cx + (cardW - W * scale) / 2;
      const oy = cy + (thumbH - H * scale) / 2;
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      this.drawWallpaper(ctx, wp.id);
      ctx.restore();

      // Label bar
      ctx.save();
      ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 12); ctx.clip();
      ctx.fillStyle = 'rgba(7,11,16,0.9)';
      ctx.fillRect(cx, cy + cardH - 44, cardW, 44);
      ctx.restore();

      // Card border
      ctx.strokeStyle = active ? '#ffffff' : 'rgba(255,255,255,0.22)';
      ctx.lineWidth = active ? 3 : 1.5;
      ctx.beginPath(); ctx.roundRect(cx, cy, cardW, cardH, 12); ctx.stroke();

      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px "Space Grotesk", sans-serif';
      ctx.fillText(wp.name + (active ? ' ✓' : ''), cx + 12, cy + cardH - 25);
      ctx.fillStyle = '#94a3b8'; ctx.font = '11px "Inter", sans-serif';
      ctx.fillText(wp.desc, cx + 12, cy + cardH - 10);
      this.addHit(cx, cy, cardW, cardH, () => this.setWallpaper(wp.id));
    });
  }

  drawGpioApp(ctx, x, y, w, h) {
    ctx.fillStyle = '#cbd5e1'; ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.fillText('Raspberry Pi 500 — Interactive 40-Pin Rear Header (Click any pin!)', x + 4, y + 18);
    const startY = y + 36, stepY = 17;
    for (let r = 0; r < 20; r++) {
      [0, 1].forEach((side) => {
        const pin = GPIO_PINS[r * 2 + side];
        const [num, name, kind] = pin;
        const selected = this.selectedPin?.[0] === num;
        const px = side === 0 ? x + 230 : x + 266;
        const py = startY + r * stepY;
        ctx.fillStyle = PIN_COLORS[kind]; ctx.strokeStyle = selected ? '#ffffff' : '#0f172a'; ctx.lineWidth = selected ? 2.5 : 1;
        ctx.beginPath(); ctx.arc(px, py, selected ? 7.5 : 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = selected ? 'bold 11px "JetBrains Mono", monospace' : '11px "JetBrains Mono", monospace';
        ctx.fillStyle = selected ? '#ffffff' : '#cbd5e1';
        if (side === 0) {
          ctx.textAlign = 'right'; ctx.fillText(`${name} (${num})`, px - 14, py + 4);
          this.addHit(x + 20, py - 8, 224, 16, () => { this.selectedPin = pin; });
        } else {
          ctx.textAlign = 'left'; ctx.fillText(`(${num}) ${name}`, px + 14, py + 4);
          this.addHit(px - 8, py - 8, 240, 16, () => { this.selectedPin = pin; });
        }
        ctx.textAlign = 'left';
      });
    }
    const bx = x + 465, by = y + 84, bw = w - 475, bh = 165;
    const [sNum, sName, sKind] = this.selectedPin;
    ctx.fillStyle = '#060a0e'; ctx.strokeStyle = PIN_COLORS[sKind]; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PIN_COLORS[sKind]; ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillText(`PHYSICAL PIN #${sNum}`, bx + 18, by + 34);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px "Space Grotesk", sans-serif';
    ctx.fillText(sName, bx + 18, by + 68);
    ctx.fillStyle = '#94a3b8'; ctx.font = '13px "Inter", sans-serif';
    ctx.fillText(`Type: ${sKind.toUpperCase()}`, bx + 18, by + 100);
    ctx.fillText(`Linux node: /dev/gpiochip0`, bx + 18, by + 124);
    ctx.fillText(`Accessible via gpiozero / libgpiod`, bx + 18, by + 146);
  }

  render() {
    this.hitRegions = [];
    const ctx = this.ctx;
    this.drawWallpaper(ctx);
    this.drawDesktopIcons(ctx);
    this.windows.forEach((win) => this.drawWindow(ctx, win));
    this.drawTopBar(ctx);
    this.drawAppMenu(ctx);
    if (this.pointer.inside) {
      const { x, y } = this.pointer;
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 18); ctx.lineTo(5, 13);
      ctx.lineTo(10, 22); ctx.lineTo(13, 20); ctx.lineTo(8, 12); ctx.lineTo(14, 11);
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    this.dirty = false;
  }
}
