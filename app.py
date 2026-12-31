"""Flask router & landing hub for all MyClass interactive presentation modules."""

from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template_string, send_from_directory, url_for

ROOT_DIR = Path(__file__).resolve().parent

MODULES = [
    {
        "slug": "raspberry-pi",
        "folder": "RaspberryPi",
        "badge": "MODULE 01 · HARDWARE",
        "title": "Evolution of Raspberry Pi",
        "subtitle": "2012–2026 interactive 3D timeline featuring 26 Pi models, Pi 500+, 3D comparison matrix, and alternative boards.",
        "accent": "#e11d48",
        "slides": "13 Slides",
        "tags": ["Three.js 3D", "26+ Models", "Matrix"],
        "icon": "Pi",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="8.5" y="9" width="7" height="6" rx="1"/><path d="M6 2.5V5M9 2.5V5M12 2.5V5M15 2.5V5M18 2.5V5M6 19v2.5M12 19v2.5M18 19v2.5"/></svg>',
    },
    {
        "slug": "linux-basics",
        "folder": "LinuxBasics",
        "badge": "MODULE 02 · OPERATING SYSTEM",
        "title": "Linux Basics",
        "subtitle": "Raspberry Pi OS desktop showcase, 3D Pi 500 desk kit with live OS, real distro screens, terminal sandbox & cheat sheet.",
        "accent": "#22c55e",
        "slides": "13 Slides",
        "tags": ["3D Desk Kit", "Live Shell", "60+ Cmds"],
        "icon": ">_",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="3"/><polyline points="7 9.5 10.5 12.5 7 15.5"/><line x1="12.5" y1="15.5" x2="17" y2="15.5"/></svg>',
    },
    {
        "slug": "micropython",
        "folder": "MicroPython",
        "badge": "MODULE 03 · EMBEDDED LOGIC",
        "title": "MicroPython & Logic",
        "subtitle": "Beginner logic building with 3D Raspberry Pi Pico models, flowcharts, PWM oscilloscope, and offline MicroPython lab.",
        "accent": "#06b6d4",
        "slides": "13 Slides",
        "tags": ["3D Pico 2 W", "PWM Scope", "Live Lab"],
        "icon": "µPy",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M4 7h3M4 11h3M4 15h3M4 19h3M17 7h3M17 11h3M17 15h3M17 19h3"/><circle cx="12" cy="8.5" r="1.4" fill="currentColor"/><rect x="10" y="13" width="4" height="4" rx="0.6"/></svg>',
    },
    {
        "slug": "python",
        "folder": "MyPython",
        "badge": "MODULE 04 · VISUAL STORY",
        "title": "Codeville: Python Story",
        "subtitle": "22-episode animated visual storytelling deck following Py the robot through Labs 1–26, data factories, drones & coding arcade.",
        "accent": "#3b82f6",
        "slides": "22 Episodes",
        "tags": ["Visual Story", "26 Labs", "Live Arcade"],
        "icon": "py3",
        "svg": '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#3b82f6" d="M11.9 2C8.3 2 8.6 3.55 8.6 3.55V5.7h3.4v.65H7.25S4.9 6.08 4.9 9.7c0 3.6 2.05 3.47 2.05 3.47h1.22v-1.7s-.07-2.05 2.02-2.05h3.47s1.95.03 1.95-1.88V4.06S15.9 2 11.9 2zm-1.92 1.2a.68.68 0 1 1 0 1.36.68.68 0 0 1 0-1.36z"/><path fill="#facc15" d="M12.1 22c3.6 0 3.3-1.55 3.3-1.55V18.3H12v-.65h4.75s2.35.27 2.35-3.35c0-3.6-2.05-3.47-2.05-3.47h-1.22v1.7s.07 2.05-2.02 2.05h-3.47s-1.95-.03-1.95 1.88v3.48S8.1 22 12.1 22zm1.92-1.2a.68.68 0 1 1 0-1.36.68.68 0 0 1 0 1.36z"/></svg>',
    },
]

MODULES_BY_SLUG = {m["slug"]: m for m in MODULES}
FOLDER_TO_SLUG = {m["folder"].lower(): m["slug"] for m in MODULES}

app = Flask(__name__)

# Ensure ES module scripts always get a strict JS MIME type on Windows.
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MyClass — Interactive Learning Hub</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23070d14' stroke='%2322c55e' stroke-width='2.5'/%3E%3Ctext x='32' y='40' text-anchor='middle' font-family='monospace' font-size='26' font-weight='700' fill='%2322c55e'%3EMC%3C/text%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #050a10;
      --surface: rgba(11, 18, 28, 0.86);
      --border: rgba(255, 255, 255, 0.1);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --mono: 'JetBrains Mono', ui-monospace, monospace;
      --display: 'Space Grotesk', system-ui, sans-serif;
      --body: 'Inter', system-ui, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
      height: 100%;
    }

    body {
      min-height: 100dvh;
      font-family: var(--body);
      color: var(--text);
      background:
        radial-gradient(circle at 15% 16%, rgba(225, 29, 72, 0.15), transparent 40%),
        radial-gradient(circle at 86% 18%, rgba(59, 130, 246, 0.16), transparent 42%),
        radial-gradient(circle at 52% 90%, rgba(34, 197, 94, 0.12), transparent 44%),
        var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: clamp(12px, 2vh, 22px) clamp(14px, 2.4vw, 28px);
      overflow-x: hidden;
    }

    .grid-bg {
      position: fixed;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
      background-size: 48px 48px;
      pointer-events: none;
      z-index: 0;
    }

    .shell {
      position: relative;
      z-index: 1;
      width: min(1240px, 100%);
      height: min(calc(100dvh - 24px), 840px);
      display: flex;
      flex-direction: column;
      gap: clamp(12px, 1.8vh, 20px);
    }

    header {
      flex: 0 0 auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .eyebrow {
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.04);
      font-family: var(--mono);
      font-size: 0.66rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #a7f3d0;
    }

    h1 {
      font-family: var(--display);
      font-size: clamp(1.65rem, 3.2vw, 2.55rem);
      letter-spacing: -0.03em;
      line-height: 1.06;
    }

    .lead {
      max-width: 68ch;
      color: var(--muted);
      font-size: clamp(0.82rem, 1.05vw, 0.94rem);
      line-height: 1.4;
    }

    .cards {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: clamp(12px, 1.6vw, 18px);
    }

    .card {
      position: relative;
      min-height: 0;
      border-radius: 18px;
      border: 1px solid var(--border);
      background: var(--surface);
      backdrop-filter: blur(12px);
      padding: clamp(14px, 1.8vh, 20px) clamp(16px, 1.8vw, 22px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      overflow: hidden;
      transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease, box-shadow 220ms ease;
    }

    .card::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 3px;
      background: var(--accent);
    }

    .card:hover {
      transform: translateY(-3px);
      border-color: var(--accent);
      box-shadow: 0 20px 44px rgba(0, 0, 0, 0.52), 0 0 26px color-mix(in srgb, var(--accent) 26%, transparent);
    }

    .card-body {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1.18fr 0.82fr;
      gap: 14px;
      align-items: center;
    }

    .card-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .card-head {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .icon-badge {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--accent) 60%, transparent);
      background: color-mix(in srgb, var(--accent) 16%, transparent);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 0 18px color-mix(in srgb, var(--accent) 22%, transparent);
    }

    .meta-col {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .badge {
      font-family: var(--mono);
      font-size: 0.6rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--accent);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .slides-pill {
      align-self: flex-start;
      font-family: var(--mono);
      font-size: 0.6rem;
      color: #cbd5e1;
      padding: 1px 7px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
    }

    .card h2 {
      font-family: var(--display);
      font-size: clamp(1.12rem, 1.55vw, 1.38rem);
      letter-spacing: -0.02em;
      line-height: 1.15;
    }

    .card p {
      font-size: clamp(0.76rem, 0.92vw, 0.84rem);
      color: var(--muted);
      line-height: 1.44;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
    }

    .tag {
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.09);
      font-family: var(--mono);
      font-size: 0.61rem;
      color: #e2e8f0;
    }

    .card-3d-wrap {
      position: relative;
      width: 100%;
      height: 100%;
      min-height: 120px;
      max-height: 190px;
      border-radius: 14px;
      border: 1px solid color-mix(in srgb, var(--accent) 28%, rgba(255, 255, 255, 0.08));
      background: radial-gradient(circle at 50% 44%, color-mix(in srgb, var(--accent) 22%, #0a1422), rgba(5, 10, 18, 0.92));
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .card-3d {
      width: 100%;
      height: 100%;
      display: block;
    }

    .card-3d-tag {
      position: absolute;
      right: 7px;
      bottom: 6px;
      font-family: var(--mono);
      font-size: 0.52rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(2, 6, 23, 0.72);
      border: 1px solid color-mix(in srgb, var(--accent) 45%, transparent);
      color: #e2e8f0;
      pointer-events: none;
    }

    .open-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: clamp(9px, 1.25vh, 11px) 16px;
      border-radius: 11px;
      border: 1px solid var(--accent);
      background: var(--accent);
      color: #061018;
      font-family: var(--display);
      font-weight: 700;
      font-size: 0.88rem;
      text-decoration: none;
      transition: filter 180ms ease, transform 180ms ease;
    }

    .open-btn:hover { filter: brightness(1.1); transform: scale(1.01); }
    .open-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

    footer {
      flex: 0 0 auto;
      text-align: center;
      color: var(--muted);
      font-family: var(--mono);
      font-size: 0.66rem;
    }

    @media (max-width: 900px) {
      .shell { height: auto; }
      .cards { grid-template-columns: 1fr; grid-template-rows: auto; }
      .card-body { grid-template-columns: 1fr; }
      .card-3d-wrap { height: 150px; }
    }
  </style>
</head>
<body>
  <div class="grid-bg" aria-hidden="true"></div>
  <main class="shell">
    <header>
      <span class="eyebrow">Flask Module Router · 4 Interactive 3D Decks</span>
      <h1>MyClass Presentation Hub</h1>
      <p class="lead">Select a module below to launch its animated presentation, 3D hardware viewer, and offline interactive lab.</p>
    </header>

    <section class="cards" aria-label="Available presentation modules">
      {% for m in modules %}
      <article class="card" data-slug="{{ m.slug }}" style="--accent: {{ m.accent }};">
        <div class="card-body">
          <div class="card-info">
            <div class="card-head">
              <div class="icon-badge" aria-hidden="true">{{ m.svg | safe }}</div>
              <div class="meta-col">
                <span class="badge">{{ m.badge }}</span>
                <span class="slides-pill">{{ m.slides }}</span>
              </div>
            </div>
            <h2>{{ m.title }}</h2>
            <p>{{ m.subtitle }}</p>
            <div class="tags">
              {% for tag in m.tags %}
              <span class="tag">{{ tag }}</span>
              {% endfor %}
            </div>
          </div>

          <div class="card-3d-wrap" aria-hidden="true">
            <canvas class="card-3d" data-3d="{{ m.slug }}" width="260" height="190"></canvas>
            <span class="card-3d-tag">3D</span>
          </div>
        </div>

        <a class="open-btn" href="{{ url_for('serve_module', slug=m.slug) }}">
          Open {{ m.title }} <span aria-hidden="true">→</span>
        </a>
      </article>
      {% endfor %}
    </section>

    <footer>
      API index: <code>/api/modules</code> · Routes: <code>/raspberry-pi/</code> · <code>/linux-basics/</code> · <code>/micropython/</code> · <code>/python/</code>
    </footer>
  </main>

  <script type="importmap">
    { "imports": { "three": "/python/scripts/vendor/three.module.min.js" } }
  </script>
  <script type="module">
    import * as THREE from 'three';
    import { BOARDS_CATALOG } from '/raspberry-pi/scripts/three/boards.catalog.js';
    import { buildBoard3D } from '/raspberry-pi/scripts/three/board-builder.js';
    import { buildPiMonitor, buildPiMouse, buildRpiCoffeeMug } from '/linux-basics/scripts/three/pi500-kit-viewer.js';

    const canvases = [...document.querySelectorAll('canvas[data-3d]')];
    if (canvases.length) {
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      } catch {
        renderer = null;
      }

      if (renderer) {
        const W = 380, H = 270;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.setSize(W, H, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.24;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const makeTermTex = () => {
          const c = document.createElement('canvas');
          c.width = 512; c.height = 300;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#07140d';
          ctx.fillRect(0, 0, 512, 300);
          // Top desktop taskbar
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, 0, 512, 30);
          ctx.fillStyle = '#e11d48';
          ctx.beginPath(); ctx.arc(20, 15, 8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.font = 'bold 14px monospace';
          ctx.fillText('Raspberry Pi OS · Desktop', 42, 20);
          // Terminal window inside desktop
          ctx.fillStyle = '#0b1912';
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 3;
          ctx.fillRect(36, 54, 440, 212);
          ctx.strokeRect(36, 54, 440, 212);
          ctx.fillStyle = '#22c55e';
          ctx.font = 'bold 26px monospace';
          ctx.fillText('pi@raspberrypi:~$ ls -la', 56, 108);
          ctx.fillStyle = '#86efac';
          ctx.font = '24px monospace';
          ctx.fillText('labs/  scripts/  notes.md', 56, 152);
          ctx.fillStyle = '#22c55e';
          ctx.fillText('pi@raspberrypi:~$ uname -a', 56, 198);
          ctx.fillStyle = '#fde047';
          ctx.fillText('Linux pi500 6.6 arm64 ✓', 56, 238);
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = THREE.SRGBColorSpace;
          return t;
        };

        // Normalize any real model cleanly to center at (0,0,0) with ideal framing radius
        const fitGroup = (rawObj, targetSize = 2.65) => {
          const wrap = new THREE.Group();
          const box = new THREE.Box3().setFromObject(rawObj);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = targetSize / maxDim;
          rawObj.scale.setScalar(scale);
          rawObj.position.copy(center).multiplyScalar(-scale);
          wrap.add(rawObj);
          return wrap;
        };

        const buildPythonLogo = () => {
          const g = new THREE.Group();
          const buildSnake = (hex, flip) => {
            const s = new THREE.Shape();
            s.moveTo(-0.08, 1.02);
            s.quadraticCurveTo(-0.56, 1.02, -0.56, 0.56);
            s.lineTo(-0.56, 0.34);
            s.lineTo(0.06, 0.34);
            s.lineTo(0.06, 0.22);
            s.lineTo(-0.84, 0.22);
            s.quadraticCurveTo(-1.12, 0.22, -1.12, -0.26);
            s.quadraticCurveTo(-1.12, -0.68, -0.78, -0.68);
            s.lineTo(-0.54, -0.68);
            s.lineTo(-0.54, -0.32);
            s.quadraticCurveTo(-0.54, 0.04, -0.14, 0.04);
            s.lineTo(0.46, 0.04);
            s.quadraticCurveTo(0.76, 0.04, 0.76, 0.34);
            s.lineTo(0.76, 0.68);
            s.quadraticCurveTo(0.76, 1.02, -0.08, 1.02);
            const geo = new THREE.ExtrudeGeometry(s, {
              depth: 0.34, bevelEnabled: true, bevelThickness: 0.085,
              bevelSize: 0.065, bevelSegments: 5, curveSegments: 18,
            });
            geo.translate(0, 0, -0.17);
            const mat = new THREE.MeshPhysicalMaterial({
              color: hex, roughness: 0.2, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12,
            });
            const mesh = new THREE.Mesh(geo, mat);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
            const eyeF = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), eyeMat);
            eyeF.position.set(-0.28, 0.72, 0.245);
            const eyeB = eyeF.clone(); eyeB.position.z = -0.245;
            const sg = new THREE.Group();
            sg.add(mesh, eyeF, eyeB);
            if (flip) sg.rotation.z = Math.PI;
            return sg;
          };
          const pyBlue = buildSnake(0x3776ab, false);
          pyBlue.position.set(0.06, 0.09, 0);
          const pyYellow = buildSnake(0xffd43b, true);
          pyYellow.position.set(-0.06, -0.09, 0);
          g.add(pyBlue, pyYellow);
          return fitGroup(g, 2.25);
        };

        const buildModel = (slug) => {
          if (slug === 'raspberry-pi') {
            // REAL Raspberry Pi 5 3D model from /raspberry-pi/
            const board = buildBoard3D(BOARDS_CATALOG['pi5']);
            const wrap = fitGroup(board, 2.75);
            wrap.rotation.x = 0.42;
            return wrap;
          }
          if (slug === 'micropython') {
            // REAL Raspberry Pi Pico 2 W 3D model from /raspberry-pi/ (same model used in MicroPython!)
            const board = buildBoard3D(BOARDS_CATALOG['pico-2w']);
            const led = new THREE.Mesh(
              new THREE.SphereGeometry(0.14, 14, 14),
              new THREE.MeshBasicMaterial({ color: 0x22d3ee })
            );
            led.position.set(-2.05, 0.24, -0.58);
            board.add(led);
            const wrap = fitGroup(board, 2.75);
            wrap.rotation.x = 0.5;
            return wrap;
          }
          if (slug === 'linux-basics') {
            // REAL Pi 500 Desktop Kit (Official Monitor + Pi 500 + Mouse + Coffee Mug!) from /linux-basics/
            const kit = new THREE.Group();
            const deskMat = new THREE.Mesh(
              new THREE.BoxGeometry(14.8, 0.16, 10.6),
              new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.85, metalness: 0.08 })
            );
            deskMat.position.set(0.6, -0.08, -0.1);
            kit.add(deskMat);

            const mon = buildPiMonitor(makeTermTex());
            mon.group.position.set(-0.2, 0, -3.55);
            kit.add(mon.group);

            const pi500 = buildBoard3D(BOARDS_CATALOG['pi500']);
            pi500.position.set(-0.4, 0.36, 2.95);
            kit.add(pi500);

            const mouse = buildPiMouse();
            mouse.position.set(5.65, 0, 3.05);
            kit.add(mouse);

            const mug = buildRpiCoffeeMug();
            mug.position.set(6.1, 0, -1.25);
            kit.add(mug);

            const wrap = fitGroup(kit, 3.15);
            wrap.rotation.x = 0.2;
            return wrap;
          }
          return buildPythonLogo();
        };

        const items = canvases.map((canvas) => {
          const slug = canvas.dataset['3d'];
          const card = canvas.closest('.card');
          const accent = getComputedStyle(card).getPropertyValue('--accent').trim() || '#38bdf8';
          const scene = new THREE.Scene();
          scene.add(new THREE.HemisphereLight(0xffffff, 0x13202c, 1.15));
          const key = new THREE.DirectionalLight(0xfff8ee, 2.35);
          key.position.set(4.5, 6.5, 6); scene.add(key);
          const rim = new THREE.DirectionalLight(new THREE.Color(accent), 1.6);
          rim.position.set(-4.5, 3, -4); scene.add(rim);
          const fill = new THREE.DirectionalLight(0xbae6fd, 0.9);
          fill.position.set(-2, 1.5, 5); scene.add(fill);

          const model = buildModel(slug);
          scene.add(model);

          const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 40);
          camera.position.set(0, slug === 'linux-basics' ? 0.55 : 0.72, slug === 'linux-basics' ? 4.4 : 4.25);
          camera.lookAt(0, 0, 0);

          let hovered = false;
          card.addEventListener('pointerenter', () => { hovered = true; });
          card.addEventListener('pointerleave', () => { hovered = false; });

          return { ctx: canvas.getContext('2d'), w: canvas.width, h: canvas.height, scene, camera, model, isHovered: () => hovered, phase: slug === 'linux-basics' ? -0.35 : (slug === 'python' ? 0 : 0.55) };
        });

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const clock = new THREE.Clock();

        const renderAll = () => {
          const t = clock.getElapsedTime();
          items.forEach((it) => {
            const boost = it.isHovered() ? 1.8 : 1.0;
            it.model.rotation.y = reduced ? it.phase : t * 0.48 * boost + it.phase;
            it.model.position.y = reduced ? 0 : Math.sin(t * 1.3 + it.phase) * 0.05;
            renderer.render(it.scene, it.camera);
            it.ctx.clearRect(0, 0, it.w, it.h);
            it.ctx.drawImage(renderer.domElement, 0, 0, it.w, it.h);
          });
          if (!reduced) requestAnimationFrame(renderAll);
        };
        renderAll();
      }
    }
  </script>
</body>
</html>
"""


@app.route("/")
def home():
    """Render the landing hub with button links to every presentation module."""
    return render_template_string(INDEX_HTML, modules=MODULES)


@app.route("/api/modules")
def api_modules():
    """Return metadata and canonical route URLs for all modules."""
    data = [
        {
            **m,
            "url": url_for("serve_module", slug=m["slug"]),
            "available": (
                (ROOT_DIR / m["folder"] / "index.html").is_file()
                and (ROOT_DIR / m["folder"] / "index.html").stat().st_size > 0
            ),
        }
        for m in MODULES
    ]
    return jsonify(data)


@app.route("/<slug>")
def redirect_module_slash(slug: str):
    """Redirect bare module paths (e.g. /linux-basics or /MyPython) to trailing-slash URLs."""
    key = slug.lower()
    if key in MODULES_BY_SLUG:
        return redirect(url_for("serve_module", slug=key), code=302)
    if key in FOLDER_TO_SLUG:
        return redirect(url_for("serve_module", slug=FOLDER_TO_SLUG[key]), code=302)
    abort(404)


@app.route("/<slug>/")
def serve_module(slug: str):
    """Serve a module's index.html entry point."""
    key = slug.lower()
    if key in FOLDER_TO_SLUG and key not in MODULES_BY_SLUG:
        return redirect(url_for("serve_module", slug=FOLDER_TO_SLUG[key]), code=302)
    module = MODULES_BY_SLUG.get(key)
    if not module:
        abort(404)
    module_dir = ROOT_DIR / module["folder"]
    index_file = module_dir / "index.html"
    if not index_file.is_file():
        abort(404)
    if index_file.stat().st_size == 0:
        return render_template_string(
            """<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>{{ title }} — Empty</title>
            <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060b10;color:#f1f5f9;font-family:system-ui,sans-serif;text-align:center;padding:24px;}
            a{color:#38bdf8;text-decoration:none;border:1px solid #38bdf8;padding:10px 18px;border-radius:10px;display:inline-block;margin-top:16px;}</style></head>
            <body><div><h1>{{ title }}</h1><p><code>{{ folder }}/index.html</code> is currently empty (0 bytes).</p><a href="/">← Back to Hub</a></div></body></html>""",
            title=module["title"],
            folder=module["folder"],
        )
    return send_from_directory(module_dir, "index.html")


@app.route("/<slug>/<path:filename>")
def serve_module_asset(slug: str, filename: str):
    """Serve static assets (HTML partials, CSS, JS modules, images) for a module."""
    key = FOLDER_TO_SLUG.get(slug.lower(), slug.lower())
    module = MODULES_BY_SLUG.get(key)
    if not module:
        abort(404)
    module_dir = ROOT_DIR / module["folder"]
    target = module_dir / filename
    if not target.is_file():
        abort(404)
    return send_from_directory(module_dir, filename)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
