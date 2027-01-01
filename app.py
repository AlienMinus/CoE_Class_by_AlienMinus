"""Flask router & landing hub for all MyClass interactive presentation modules."""

from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template_string, request, send_from_directory, url_for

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
        "slug": "python",
        "folder": "MyPython",
        "badge": "MODULE 03 · PYTHON BASICS",
        "title": "Codeville: Python Story",
        "subtitle": "22-episode animated visual storytelling deck following Py the robot through Labs 1–26, data factories, drones & coding arcade.",
        "accent": "#3b82f6",
        "slides": "22 Episodes",
        "tags": ["Visual Story", "26 Labs", "Live Arcade"],
        "icon": "py3",
        "svg": '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#3b82f6" d="M11.9 2C8.3 2 8.6 3.55 8.6 3.55V5.7h3.4v.65H7.25S4.9 6.08 4.9 9.7c0 3.6 2.05 3.47 2.05 3.47h1.22v-1.7s-.07-2.05 2.02-2.05h3.47s1.95.03 1.95-1.88V4.06S15.9 2 11.9 2zm-1.92 1.2a.68.68 0 1 1 0 1.36.68.68 0 0 1 0-1.36z"/><path fill="#facc15" d="M12.1 22c3.6 0 3.3-1.55 3.3-1.55V18.3H12v-.65h4.75s2.35.27 2.35-3.35c0-3.6-2.05-3.47-2.05-3.47h-1.22v1.7s.07 2.05-2.02 2.05h-3.47s-1.95-.03-1.95 1.88v3.48S8.1 22 12.1 22zm1.92-1.2a.68.68 0 1 1 0-1.36.68.68 0 0 1 0 1.36z"/></svg>',
    },
    {
        "slug": "micropython",
        "folder": "MicroPython",
        "badge": "MODULE 04 · EMBEDDED LOGIC",
        "title": "MicroPython & Logic",
        "subtitle": "Beginner logic building with 3D Raspberry Pi Pico models, flowcharts, PWM oscilloscope, and offline MicroPython lab.",
        "accent": "#06b6d4",
        "slides": "13 Slides",
        "tags": ["3D Pico 2 W", "PWM Scope", "Live Lab"],
        "icon": "µPy",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M4 7h3M4 11h3M4 15h3M4 19h3M17 7h3M17 11h3M17 15h3M17 19h3"/><circle cx="12" cy="8.5" r="1.4" fill="currentColor"/><rect x="10" y="13" width="4" height="4" rx="0.6"/></svg>',
    },
    {
        "slug": "sensors",
        "folder": "Sensors",
        "badge": "MODULE 05 · INPUTS",
        "title": "Sensors",
        "subtitle": "How microcontrollers perceive the physical world — ultrasonic, IR, DHT, LDR, gas, IMU & analog/digital reading.",
        "accent": "#f59e0b",
        "slides": "38 Slides",
        "tags": ["34 3D Models", "Live Sim", "Wiring"],
        "icon": "S",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="8" cy="12" r="2.6"/><circle cx="16" cy="12" r="2.6"/><path d="M8 4.2a6.5 6.5 0 0 1 8 0"/></svg>',
    },
    {
        "slug": "actuators",
        "folder": "Actuators",
        "badge": "MODULE 06 · OUTPUTS",
        "title": "Actuators",
        "subtitle": "Turning code into motion & power — servos, DC/stepper motors, relays, buzzers, PWM drivers & LED arrays.",
        "accent": "#a855f7",
        "slides": "Coming Soon",
        "tags": ["SG90 Servo", "Motors", "PWM Drive"],
        "icon": "A",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/><circle cx="12" cy="12" r="7.2" stroke-dasharray="2.5 2.5"/></svg>',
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
  <title>CoE Class by AlienMinus</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='6' y='6' width='56' height='56' rx='14' fill='%2318181b'/%3E%3Crect x='2' y='2' width='56' height='56' rx='14' fill='%23fde047' stroke='%2318181b' stroke-width='4'/%3E%3Ctext x='30' y='38' text-anchor='middle' font-family='monospace' font-size='22' font-weight='900' fill='%2318181b'%3ECoE%3C/text%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Space+Grotesk:wght@600;700&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #fffdf4;
      --surface: #ffffff;
      --ink: #18181b;
      --text: #18181b;
      --muted: #475569;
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
        radial-gradient(circle at 10% 12%, rgba(251, 113, 133, 0.24), transparent 36%),
        radial-gradient(circle at 90% 14%, rgba(56, 189, 248, 0.26), transparent 38%),
        radial-gradient(circle at 16% 88%, rgba(250, 204, 21, 0.24), transparent 38%),
        radial-gradient(circle at 86% 86%, rgba(74, 222, 128, 0.22), transparent 38%),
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
      background-image: radial-gradient(rgba(24, 24, 27, 0.14) 1.3px, transparent 1.3px);
      background-size: 24px 24px;
      pointer-events: none;
      z-index: 0;
    }

    .shell {
      position: relative;
      z-index: 1;
      width: min(1380px, 100%);
      height: min(calc(100dvh - 24px), 860px);
      display: flex;
      flex-direction: column;
      gap: clamp(10px, 1.5vh, 18px);
    }

    header {
      position: relative;
      flex: 0 0 auto;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    h1 {
      font-family: var(--display);
      font-size: clamp(1.75rem, 3.3vw, 2.65rem);
      font-weight: 700;
      letter-spacing: -0.025em;
      line-height: 1.08;
      color: var(--ink);
      text-shadow: 2px 2px 0 #fde047, 4px 4px 0 rgba(24, 24, 27, 0.14);
    }

    .lead {
      max-width: 68ch;
      color: var(--muted);
      font-weight: 500;
      font-size: clamp(0.82rem, 1.05vw, 0.94rem);
      line-height: 1.4;
    }

    .cards {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: clamp(12px, 1.4vw, 18px);
    }

    .card {
      position: relative;
      min-height: 0;
      border-radius: 18px;
      border: 2.5px solid var(--ink);
      background: var(--surface);
      padding: clamp(19px, 2.2vh, 23px) clamp(14px, 1.35vw, 18px) clamp(14px, 1.6vh, 17px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 10px;
      overflow: hidden;
      box-shadow: 5px 5px 0 var(--ink);
      transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .card::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 7px;
      background: var(--accent);
      border-bottom: 2px solid var(--ink);
    }

    .card:hover {
      transform: translate(-2px, -3px);
      box-shadow: 7px 8px 0 var(--ink);
    }

    .card-body {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: 1.08fr 0.92fr;
      gap: 11px;
      align-items: center;
      margin-top: 2px;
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
      width: 44px;
      height: 44px;
      border-radius: 12px;
      border: 2px solid var(--ink);
      background: color-mix(in srgb, var(--accent) 22%, #ffffff);
      color: var(--ink);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 3px 3px 0 var(--ink);
    }
    .icon-badge svg {
      width: 26px;
      height: 26px;
      display: block;
    }

    .meta-col {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
    }

    .badge {
      font-family: var(--mono);
      font-size: 0.59rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      color: color-mix(in srgb, var(--accent) 82%, #000000);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .slides-pill {
      align-self: flex-start;
      font-family: var(--mono);
      font-size: 0.58rem;
      font-weight: 700;
      color: var(--ink);
      padding: 1px 8px;
      border-radius: 999px;
      border: 1.5px solid var(--ink);
      background: #fef9c3;
    }

    .card h2 {
      font-family: var(--display);
      font-size: clamp(1.12rem, 1.5vw, 1.36rem);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.14;
      color: var(--ink);
    }

    .card p {
      font-size: clamp(0.75rem, 0.9vw, 0.83rem);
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
      background: #f1f5f9;
      border: 1.5px solid var(--ink);
      font-family: var(--mono);
      font-size: 0.59rem;
      font-weight: 700;
      color: var(--ink);
    }

    /* Dark mini CRT arcade viewport so 3D hardware pops crisply on light cards */
    .card-3d-wrap {
      position: relative;
      width: 100%;
      height: 100%;
      min-height: 120px;
      max-height: 190px;
      border-radius: 13px;
      border: 2.5px solid var(--ink);
      background: radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--accent) 32%, #0f172a), #070d18);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.45), 3px 3px 0 color-mix(in srgb, var(--accent) 35%, transparent);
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
      padding: 2px 7px;
      border-radius: 999px;
      background: #fde047;
      border: 1.5px solid var(--ink);
      color: var(--ink);
      pointer-events: none;
    }

    .open-btn {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: clamp(9px, 1.2vh, 11px) 16px;
      border-radius: 11px;
      border: 2.5px solid var(--ink);
      background: var(--accent);
      color: #ffffff;
      text-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
      font-family: var(--display);
      font-weight: 700;
      font-size: 0.88rem;
      text-decoration: none;
      box-shadow: 0 4px 0 var(--ink);
      transition: transform 110ms ease, box-shadow 110ms ease, filter 120ms ease;
    }

    .open-btn:hover {
      filter: brightness(1.06);
      transform: translateY(1px);
      box-shadow: 0 3px 0 var(--ink);
    }
    .open-btn:active {
      transform: translateY(4px);
      box-shadow: 0 0 0 var(--ink);
    }
    .open-btn:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }

    .ref-btn {
      position: absolute;
      top: 0;
      left: 0;
      height: 36px;
      padding: 0 13px;
      border-radius: 11px;
      border: 2px solid var(--ink);
      background: #fef08a;
      color: var(--ink);
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      z-index: 3;
      box-shadow: 3px 3px 0 var(--ink);
      transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease;
    }

    .ref-btn:hover {
      transform: translate(-1px, -1px);
      box-shadow: 4px 4px 0 var(--ink);
      background: #fde047;
    }
    .ref-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
    .ref-btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

    .socials {
      position: absolute;
      top: 0;
      right: 0;
      display: flex;
      align-items: center;
      gap: 7px;
      z-index: 3;
    }

    .soc-btn {
      width: 36px;
      height: 36px;
      border-radius: 11px;
      border: 2px solid var(--ink);
      background: #ffffff;
      color: var(--ink);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      box-shadow: 3px 3px 0 var(--ink);
      transition: transform 120ms ease, box-shadow 120ms ease, background 120ms ease, color 120ms ease;
    }

    .soc-btn:hover {
      transform: translate(-1px, -1px);
      box-shadow: 4px 4px 0 var(--ink);
      color: #ffffff;
      background: color-mix(in srgb, var(--sc, #18181b) 88%, #000000);
    }
    .soc-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
    .soc-btn:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }

    @media (max-width: 1160px) {
      .shell { height: auto; }
      .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto; }
    }

    @media (max-width: 900px) {
      .ref-btn { position: static; margin-bottom: 4px; }
      .socials { position: static; justify-content: center; margin-bottom: 6px; }
      .card-body { grid-template-columns: 1fr; }
      .card-3d-wrap { height: 145px; }
    }

    @media (max-width: 680px) {
      .cards { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="grid-bg" aria-hidden="true"></div>
  <main class="shell">
    <header>
      <a class="ref-btn" href="/reference/" title="Open Reference" aria-label="Open Reference">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        <span>Reference</span>
      </a>
      <nav class="socials" aria-label="Social links for AlienMinus">
        <a class="soc-btn" style="--sc:#f8fafc;" href="https://github.com/AlienMinus" target="_blank" rel="noopener noreferrer" title="GitHub — AlienMinus" aria-label="GitHub AlienMinus">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.13-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.19-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>
        </a>
        <a class="soc-btn" style="--sc:#0a66c2;" href="https://www.linkedin.com/in/manas-r-das/" target="_blank" rel="noopener noreferrer" title="LinkedIn — in/manas-r-das" aria-label="LinkedIn manas-r-das">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.26 2.37 4.26 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z"/></svg>
        </a>
        <a class="soc-btn" style="--sc:#e1306c;" href="https://www.instagram.com/the_minus_infinity/" target="_blank" rel="noopener noreferrer" title="Instagram — @the_minus_infinity" aria-label="Instagram the_minus_infinity">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1" fill="currentColor" stroke="none"/></svg>
        </a>
        <a class="soc-btn" style="--sc:#a6ce39;" href="https://orcid.org/0009-0003-3379-1320" target="_blank" rel="noopener noreferrer" title="ORCID — 0009-0003-3379-1320" aria-label="ORCID 0009-0003-3379-1320">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zM7.37 18.08H5.84V8.03h1.53v10.05zM6.6 6.82a.97.97 0 1 1 0-1.94.97.97 0 0 1 0 1.94zm11.98 6.23c0 2.98-1.95 5.03-5.22 5.03H9.52V8.03h3.95c3.52 0 5.11 2.27 5.11 5.02zm-1.58 0c0-2.16-1.2-3.64-3.64-3.64h-2.31v7.29h2.21c2.51 0 3.74-1.45 3.74-3.65z"/></svg>
        </a>
        <a class="soc-btn" style="--sc:#38bdf8;" href="https://manas-ranjan-das.vercel.app/" target="_blank" rel="noopener noreferrer" title="Portfolio — manas-ranjan-das.vercel.app" aria-label="Portfolio website">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        </a>
        <a class="soc-btn" style="--sc:#facc15;" href="mailto:dasmanasranjan2005@gmail.com" title="Email — dasmanasranjan2005@gmail.com" aria-label="Email dasmanasranjan2005@gmail.com">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><polyline points="3 6.5 12 13 21 6.5"/></svg>
        </a>
      </nav>
      <h1>CoE Class by AlienMinus</h1>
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
              depth: 0.28, bevelEnabled: true, bevelThickness: 0.055,
              bevelSize: 0.05, bevelSegments: 4, curveSegments: 20,
            });
            geo.translate(0, 0, -0.14);
            const mat = new THREE.MeshPhysicalMaterial({
              color: hex, roughness: 0.2, metalness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12,
            });
            const mesh = new THREE.Mesh(geo, mat);
            const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
            const eyeF = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), eyeMat);
            eyeF.position.set(-0.28, 0.72, 0.195);
            const eyeB = eyeF.clone(); eyeB.position.z = -0.195;
            const sg = new THREE.Group();
            sg.add(mesh, eyeF, eyeB);
            if (flip) sg.rotation.z = Math.PI;
            return sg;
          };
          // Distinct Z/Y stagger eliminates all coplanar z-fighting shimmer!
          const pyBlue = buildSnake(0x3776ab, false);
          pyBlue.position.set(0.08, 0.15, 0.045);
          const pyYellow = buildSnake(0xffd43b, true);
          pyYellow.position.set(-0.08, -0.15, -0.045);
          g.add(pyBlue, pyYellow);
          return fitGroup(g, 2.25);
        };

        const buildSensorHC = () => {
          // Hyper-realistic HC-SR04 Ultrasonic Sensor matching the Sensors 3D Lab
          const g = new THREE.Group();
          const makeTex = (w, h, fn) => {
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            fn(c.getContext('2d'), w, h);
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
            return t;
          };

          const frontTex = makeTex(512, 232, (ctx, w, h) => {
            ctx.fillStyle = '#1e4ed8'; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(186,230,253,0.18)'; ctx.lineWidth = 3;
            for (let y = 26; y < h; y += 34) {
              ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(w * 0.3, y); ctx.lineTo(w * 0.35, y + 12); ctx.lineTo(w - 20, y + 12); ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(248,250,252,0.72)'; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(w * 0.21, h * 0.46, 86, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(w * 0.79, h * 0.46, 86, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fef9c3'; ctx.font = '800 30px monospace'; ctx.textAlign = 'center';
            ctx.fillText('T', w * 0.10, h * 0.88); ctx.fillText('R', w * 0.90, h * 0.88);
            ctx.fillStyle = '#f8fafc'; ctx.font = '800 28px monospace';
            ctx.fillText('HC-SR04', w * 0.5, h * 0.24);
            ctx.fillStyle = '#fef9c3'; ctx.font = '800 18px monospace';
            ctx.fillText('VCC  TRIG  ECHO  GND', w * 0.5, h * 0.90);
          });
          const backTex = makeTex(512, 232, (ctx, w, h) => {
            ctx.fillStyle = '#1b45be'; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = 'rgba(248,250,252,0.85)'; ctx.font = '700 20px monospace'; ctx.textAlign = 'center';
            ctx.fillText('Y1 4.000MHz', w * 0.5, h * 0.22);
            ctx.fillText('LM324    STC11    MAX232', w * 0.5, h * 0.78);
          });
          const meshTex = makeTex(256, 256, (ctx, w, h) => {
            ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#090d14';
            for (let y = 12; y < h; y += 16) {
              for (let x = ((y / 16) % 2) * 8 + 8; x < w; x += 16) {
                ctx.beginPath(); ctx.arc(x, y, 5.2, 0, Math.PI * 2); ctx.fill();
              }
            }
            ctx.strokeStyle = 'rgba(226,232,240,0.28)'; ctx.lineWidth = 2;
            for (let y = 4; y < h; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
          });
          const brushTex = makeTex(256, 128, (ctx, w, h) => {
            const gr = ctx.createLinearGradient(0, 0, w, 0);
            gr.addColorStop(0, '#cbd5e1'); gr.addColorStop(0.32, '#f1f5f9'); gr.addColorStop(0.68, '#cfd8e3'); gr.addColorStop(1, '#94a3b8');
            ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 240; i++) {
              ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)';
              ctx.fillRect(0, Math.random() * h, w, 1);
            }
          });

          const edgeMat = new THREE.MeshStandardMaterial({ color: 0x9b8c59, roughness: 0.65 });
          const pcb = new THREE.Mesh(new THREE.BoxGeometry(3.26, 1.46, 0.14), [
            edgeMat, edgeMat, edgeMat, edgeMat,
            new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.30, metalness: 0.14 }),
            new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.34, metalness: 0.12 }),
          ]);
          g.add(pcb);

          const brushed = new THREE.MeshStandardMaterial({ map: brushTex, roughness: 0.20, metalness: 0.94 });
          const grilleMat = new THREE.MeshStandardMaterial({ map: meshTex, roughness: 0.55, metalness: 0.38 });
          const goldM = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.2, metalness: 0.94 });
          const darkM = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.45 });
          const holeM = new THREE.MeshBasicMaterial({ color: 0x05080f });

          // 4 ENIG corner mounting holes
          [[-1.42, 0.56], [1.42, 0.56], [-1.42, -0.56], [1.42, -0.56]].forEach(([mx, my]) => {
            const pad = new THREE.Mesh(new THREE.RingGeometry(0.068, 0.12, 18), goldM);
            pad.material.side = THREE.DoubleSide; pad.position.set(mx, my, 0.074); g.add(pad);
            const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.15, 16), holeM);
            bore.rotation.x = Math.PI / 2; bore.position.set(mx, my, 0); g.add(bore);
          });

          // Dual brushed-aluminum 40kHz cans w/ machined bezel lips & perforated grilles
          [-0.92, 0.92].forEach((tx) => {
            const can = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.80, 40), brushed);
            can.rotation.x = Math.PI / 2; can.position.set(tx, 0.05, 0.47); g.add(can);
            const lip = new THREE.Mesh(new THREE.TorusGeometry(0.515, 0.046, 14, 40), brushed);
            lip.position.set(tx, 0.05, 0.86); g.add(lip);
            const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.045, 36), grilleMat);
            grille.rotation.x = Math.PI / 2; grille.position.set(tx, 0.05, 0.84); g.add(grille);
            const collar = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.018, 8, 36), darkM);
            collar.position.set(tx, 0.05, 0.09); g.add(collar);
          });

          // Rounded HC-49S 4.000 MHz crystal oscillator between transducers
          const xBase = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.24, 0.06), brushed);
          xBase.position.set(0, -0.32, 0.09); g.add(xBase);
          const xCan = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.36, 8, 16), brushed);
          xCan.rotation.z = Math.PI / 2; xCan.position.set(0, -0.32, 0.16); g.add(xCan);

          // Rear SOIC ICs
          [-0.78, 0, 0.80].forEach((ix) => {
            const ic = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.30, 0.10), darkM);
            ic.position.set(ix, 0, -0.11); g.add(ic);
          });

          // 4-pin gold header + black shroud housing
          const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.18), darkM);
          shroud.position.set(0, -0.78, 0.0); g.add(shroud);
          [-0.36, -0.12, 0.12, 0.36].forEach((px) => {
            const pin = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.44, 0.048), goldM);
            pin.position.set(px, -0.96, 0.0); g.add(pin);
          });

          // Dual cyan TX & emerald Echo wavefront rings
          const waves = [0, 1, 2, 3].map((i) => {
            const isEcho = i >= 2;
            const wMat = new THREE.MeshBasicMaterial({
              color: isEcho ? 0x4ade80 : 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide
            });
            const ring = new THREE.Mesh(new THREE.RingGeometry(0.24 + (i % 2) * 0.11, 0.30 + (i % 2) * 0.11, 32), wMat);
            ring.position.set(isEcho ? 0.92 : -0.92, 0.05, 0.98 + (i % 2) * 0.30);
            ring.userData = { baseZ: 0.98, mat: wMat, phase: (i % 2) * 0.5, isEcho };
            g.add(ring);
            return ring;
          });

          const wrap = fitGroup(g, 2.85);
          wrap.rotation.x = 0.08;
          wrap.userData.waves = waves;
          return wrap;
        };

        const buildServoSG90 = () => {
          // Iconic SG90 Translucent Blue Micro Servo with sweeping white horn arm
          const g = new THREE.Group();
          const blueMat = new THREE.MeshPhysicalMaterial({
            color: 0x2563eb, transparent: true, opacity: 0.88, roughness: 0.18, clearcoat: 0.85, metalness: 0.05
          });
          const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
          const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.88 });

          const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.52, 0.82), blueMat);
          g.add(body);
          const ears = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 0.82), blueMat);
          ears.position.set(0, 0.38, 0);
          g.add(ears);
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.38, 24), blueMat);
          turret.position.set(0.36, 0.9, 0);
          g.add(turret);
          const subTur = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 20), blueMat);
          subTur.position.set(-0.04, 0.86, 0);
          g.add(subTur);
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 18), brassMat);
          shaft.position.set(0.36, 1.14, 0);
          g.add(shaft);

          const horn = new THREE.Group();
          horn.position.set(0.36, 1.24, 0);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 20), whiteMat);
          horn.add(hub);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.2), whiteMat);
          arm.position.set(0.5, 0, 0);
          horn.add(arm);
          const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 14), whiteMat);
          tip.position.set(1.08, 0, 0);
          horn.add(tip);
          g.add(horn);

          [[0x78350f, -0.09], [0xdc2626, 0], [0xf97316, 0.09]].forEach(([col, wz]) => {
            const wire = new THREE.Mesh(
              new THREE.CylinderGeometry(0.036, 0.036, 0.72, 10),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
            );
            wire.rotation.z = Math.PI / 2;
            wire.position.set(-1.12, -0.45, wz);
            g.add(wire);
          });

          const wrap = fitGroup(g, 2.55);
          wrap.rotation.x = 0.26;
          wrap.userData.horn = horn;
          return wrap;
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
          if (slug === 'sensors') return buildSensorHC();
          if (slug === 'actuators') return buildServoSG90();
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

          const startAngle = slug === 'linux-basics' ? -0.35 : (slug === 'python' ? 0.22 : 0.55);
          return { ctx: canvas.getContext('2d'), w: canvas.width, h: canvas.height, scene, camera, model, isHovered: () => hovered, angle: startAngle, phase: startAngle, hornAngle: 0, speed: 0.48 };
        });

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const clock = new THREE.Clock();
        let elapsed = 0;

        const renderAll = () => {
          const dt = Math.min(clock.getDelta(), 0.05);
          elapsed += dt;
          items.forEach((it) => {
            const targetSpeed = it.isHovered() ? 0.95 : 0.48;
            it.speed += (targetSpeed - it.speed) * 0.1;
            if (!reduced) it.angle += dt * it.speed;
            it.model.rotation.y = reduced ? it.phase : it.angle;
            it.model.position.y = reduced ? 0 : Math.sin(elapsed * 1.3 + it.phase) * 0.05;
            if (it.model.userData.horn && !reduced) {
              it.hornAngle += dt * (it.isHovered() ? 2.6 : 1.5);
              it.model.userData.horn.rotation.y = Math.sin(it.hornAngle) * 0.95;
            }
            if (it.model.userData.waves && !reduced) {
              it.model.userData.waves.forEach((rg) => {
                const p = (elapsed * 0.75 + rg.userData.phase) % 1;
                rg.position.z = rg.userData.isEcho ? (1.76 - p * 0.82) : (0.94 + p * 0.82);
                rg.scale.setScalar(0.82 + p * 0.82);
                rg.userData.mat.opacity = Math.sin(p * Math.PI) * 0.72;
              });
            }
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


@app.route("/reference")
def redirect_reference_slash():
    """Redirect bare /reference to /reference/."""
    return redirect(url_for("serve_reference"), code=302)


@app.route("/reference/")
def serve_reference():
    """Serve Reference/index.html (or clean placeholder when empty)."""
    ref_dir = ROOT_DIR / "Reference"
    index_file = ref_dir / "index.html"
    if not index_file.is_file():
        abort(404)
    if index_file.stat().st_size == 0:
        return render_template_string(
            """<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Reference — Empty</title>
            <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#060b10;color:#f1f5f9;font-family:system-ui,sans-serif;text-align:center;padding:24px;}
            a{color:#38bdf8;text-decoration:none;border:1px solid #38bdf8;padding:10px 18px;border-radius:10px;display:inline-block;margin-top:16px;}</style></head>
            <body><div><h1>Reference</h1><p><code>Reference/index.html</code> is currently empty (0 bytes).</p><a href="/">← Back to Hub</a></div></body></html>"""
        )
    return send_from_directory(ref_dir, "index.html")


@app.route("/reference/<path:filename>")
def serve_reference_asset(filename: str):
    """Serve static assets for Reference/."""
    ref_dir = ROOT_DIR / "Reference"
    target = ref_dir / filename
    if not target.is_file():
        abort(404)
    return send_from_directory(ref_dir, filename)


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


NOT_FOUND_HTML = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>404 — Page Not Found | CoE Class by AlienMinus</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='6' y='6' width='56' height='56' rx='14' fill='%2318181b'/%3E%3Crect x='2' y='2' width='56' height='56' rx='14' fill='%23fb7185' stroke='%2318181b' stroke-width='4'/%3E%3Ctext x='30' y='38' text-anchor='middle' font-family='monospace' font-size='20' font-weight='900' fill='%2318181b'%3E404%3C/text%3E%3C/svg%3E">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@600;700;800&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100dvh;
      display: grid;
      place-items: center;
      padding: 24px;
      color: #18181b;
      font-family: 'Inter', system-ui, sans-serif;
      background:
        radial-gradient(circle at 10% 12%, rgba(251, 113, 133, 0.24), transparent 36%),
        radial-gradient(circle at 90% 14%, rgba(56, 189, 248, 0.26), transparent 38%),
        radial-gradient(circle at 16% 88%, rgba(250, 204, 21, 0.24), transparent 38%),
        radial-gradient(circle at 86% 86%, rgba(74, 222, 128, 0.22), transparent 38%),
        #fffdf4;
      overflow-x: hidden;
    }
    .grid-bg {
      position: fixed;
      inset: 0;
      background-image: radial-gradient(rgba(24, 24, 27, 0.14) 1.3px, transparent 1.3px);
      background-size: 24px 24px;
      pointer-events: none;
      z-index: 0;
    }
    .card {
      position: relative;
      z-index: 1;
      width: min(580px, 100%);
      border-radius: 22px;
      border: 3px solid #18181b;
      background: #ffffff;
      padding: 36px 30px 28px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
      box-shadow: 7px 7px 0 #18181b;
    }
    .eyebrow {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      border: 2px solid #18181b;
      background: #fef08a;
      color: #18181b;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      box-shadow: 2px 2px 0 #18181b;
    }
    .code {
      font-family: 'Space Grotesk', sans-serif;
      font-size: clamp(3.8rem, 9vw, 5.2rem);
      font-weight: 700;
      line-height: 0.95;
      color: #fb7185;
      -webkit-text-stroke: 3px #18181b;
      text-shadow: 5px 5px 0 #18181b;
    }
    h1 {
      font-family: 'Space Grotesk', sans-serif;
      font-size: 1.55rem;
      letter-spacing: -0.025em;
      color: #18181b;
    }
    p {
      color: #52525b;
      font-size: 0.92rem;
      line-height: 1.55;
      max-width: 44ch;
    }
    .path {
      padding: 6px 14px;
      border-radius: 10px;
      border: 2px dashed #18181b;
      background: #fef9c3;
      color: #18181b;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.78rem;
      font-weight: 700;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 12px;
      margin-top: 6px;
    }
    .btn {
      padding: 10px 20px;
      border-radius: 12px;
      border: 2.5px solid #18181b;
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
      color: #18181b;
      box-shadow: 4px 4px 0 #18181b;
      transition: transform 120ms ease, box-shadow 120ms ease;
    }
    .btn:hover {
      transform: translate(-1.5px, -1.5px);
      box-shadow: 5.5px 5.5px 0 #18181b;
    }
    .btn:active {
      transform: translate(2.5px, 2.5px);
      box-shadow: 1.5px 1.5px 0 #18181b;
    }
    .btn-primary { background: #38bdf8; }
    .btn-ghost { background: #fffdf4; }
    .quick {
      margin-top: 10px;
      padding-top: 16px;
      border-top: 2px dashed rgba(24, 24, 27, 0.2);
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
    }
    .qlink {
      padding: 5px 11px;
      border-radius: 999px;
      border: 2px solid #18181b;
      background: #f4f4f5;
      color: #18181b;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.68rem;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 2px 2px 0 #18181b;
      transition: transform 120ms ease, background 120ms ease;
    }
    .qlink:hover {
      background: #fde047;
      transform: translate(-1px, -1px);
    }
  </style>
</head>
<body>
  <div class="grid-bg" aria-hidden="true"></div>
  <main class="card">
    <span class="eyebrow">Oops · Lost Signal</span>
    <div class="code">404</div>
    <h1>Route Not Found</h1>
    <p>That page or asset does not exist in <strong>CoE Class by AlienMinus</strong>.</p>
    <div class="path">{{ path }}</div>
    <div class="actions">
      <a class="btn btn-primary" href="/">← Back to Hub</a>
      <a class="btn btn-ghost" href="/reference/">Open Reference</a>
    </div>
    <div class="quick">
      {% for m in modules %}
      <a class="qlink" href="{{ url_for('serve_module', slug=m.slug) }}">{{ m.title }}</a>
      {% endfor %}
    </div>
  </main>
</body>
</html>
"""


@app.errorhandler(404)
def page_not_found(_err):
    """Return JSON for /api/* misses, or a themed 404 HTML page with hub & module links."""
    if request.path.startswith("/api/"):
        return jsonify({"error": "not_found", "path": request.path}), 404
    return render_template_string(NOT_FOUND_HTML, path=request.path, modules=MODULES), 404


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
