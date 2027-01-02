"""Flask router & landing hub for all MyClass interactive presentation modules."""

from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template_string, request, send_from_directory, url_for

ROOT_DIR = Path(__file__).resolve().parent

MODULES = [
    {
        "slug": "electronic-devices",
        "folder": "ElectronicDevices",
        "badge": "MODULE 01 · FOUNDATIONS",
        "title": "Electronic Devices",
        "subtitle": "Core components — resistors, capacitors, diodes, LEDs, transistors & op-amps.",
        "accent": "#f97316",
        "slides": "Coming Soon",
        "tags": ["R · L · C", "Diodes", "Transistors"],
        "icon": "Ω",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l2-5 3 10 3-10 2 5h6"/></svg>',
    },
    {
        "slug": "power-electronics",
        "folder": "PowerElectronics",
        "badge": "MODULE 02 · POWER",
        "title": "Power Electronics",
        "subtitle": "Rectifiers, LDO & buck/boost regulators, PWM switching & MOSFET drivers.",
        "accent": "#ef4444",
        "slides": "24 Slides",
        "tags": ["3D Devices", "Live Scopes", "5 Missions"],
        "icon": "⚡",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    },
    {
        "slug": "raspberry-pi",
        "folder": "RaspberryPi",
        "badge": "MODULE 03 · HARDWARE",
        "title": "Evolution of Raspberry Pi",
        "subtitle": "2012–2026 3D timeline of 26 Pi models, Pi 500+, matrix & alternatives.",
        "accent": "#e11d48",
        "slides": "13 Slides",
        "tags": ["Three.js 3D", "26+ Models", "Matrix"],
        "icon": "Pi",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="8.5" y="9" width="7" height="6" rx="1"/><path d="M6 2.5V5M9 2.5V5M12 2.5V5M15 2.5V5M18 2.5V5M6 19v2.5M12 19v2.5M18 19v2.5"/></svg>',
    },
    {
        "slug": "linux-basics",
        "folder": "LinuxBasics",
        "badge": "MODULE 04 · OPERATING SYSTEM",
        "title": "Linux Basics",
        "subtitle": "Pi OS desktop, 3D Pi 500 desk kit, terminal sandbox & 60+ commands.",
        "accent": "#22c55e",
        "slides": "13 Slides",
        "tags": ["3D Desk Kit", "Live Shell", "60+ Cmds"],
        "icon": ">_",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="3"/><polyline points="7 9.5 10.5 12.5 7 15.5"/><line x1="12.5" y1="15.5" x2="17" y2="15.5"/></svg>',
    },
    {
        "slug": "python",
        "folder": "MyPython",
        "badge": "MODULE 05 · PYTHON BASICS",
        "title": "Codeville: Python Story",
        "subtitle": "22-episode visual story with Py the robot, Labs 1–26 & coding arcade.",
        "accent": "#3b82f6",
        "slides": "22 Episodes",
        "tags": ["Visual Story", "26 Labs", "Live Arcade"],
        "icon": "py3",
        "svg": '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true"><path fill="#3b82f6" d="M11.9 2C8.3 2 8.6 3.55 8.6 3.55V5.7h3.4v.65H7.25S4.9 6.08 4.9 9.7c0 3.6 2.05 3.47 2.05 3.47h1.22v-1.7s-.07-2.05 2.02-2.05h3.47s1.95.03 1.95-1.88V4.06S15.9 2 11.9 2zm-1.92 1.2a.68.68 0 1 1 0 1.36.68.68 0 0 1 0-1.36z"/><path fill="#facc15" d="M12.1 22c3.6 0 3.3-1.55 3.3-1.55V18.3H12v-.65h4.75s2.35.27 2.35-3.35c0-3.6-2.05-3.47-2.05-3.47h-1.22v1.7s.07 2.05-2.02 2.05h-3.47s-1.95-.03-1.95 1.88v3.48S8.1 22 12.1 22zm1.92-1.2a.68.68 0 1 1 0-1.36.68.68 0 0 1 0 1.36z"/></svg>',
    },
    {
        "slug": "micropython",
        "folder": "MicroPython",
        "badge": "MODULE 06 · EMBEDDED LOGIC",
        "title": "MicroPython & Logic",
        "subtitle": "3D Pico 2 W, logic flowcharts, PWM scope & offline MicroPython lab.",
        "accent": "#06b6d4",
        "slides": "13 Slides",
        "tags": ["3D Pico 2 W", "PWM Scope", "Live Lab"],
        "icon": "µPy",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M4 7h3M4 11h3M4 15h3M4 19h3M17 7h3M17 11h3M17 15h3M17 19h3"/><circle cx="12" cy="8.5" r="1.4" fill="currentColor"/><rect x="10" y="13" width="4" height="4" rx="0.6"/></svg>',
    },
    {
        "slug": "sensors",
        "folder": "Sensors",
        "badge": "MODULE 07 · INPUTS",
        "title": "Sensors",
        "subtitle": "34 interactive 3D sensors — ultrasonic, gas, IMU, optical, audio & I2S.",
        "accent": "#f59e0b",
        "slides": "38 Slides",
        "tags": ["34 3D Models", "Live Sim", "Wiring"],
        "icon": "S",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="2"/><circle cx="8" cy="12" r="2.6"/><circle cx="16" cy="12" r="2.6"/><path d="M8 4.2a6.5 6.5 0 0 1 8 0"/></svg>',
    },
    {
        "slug": "actuators",
        "folder": "Actuators",
        "badge": "MODULE 08 · OUTPUTS",
        "title": "Actuators",
        "subtitle": "Servos, DC/stepper motors, relays, buzzers, PWM drivers & LED arrays.",
        "accent": "#a855f7",
        "slides": "Coming Soon",
        "tags": ["SG90 Servo", "Motors", "PWM Drive"],
        "icon": "A",
        "svg": '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/><circle cx="12" cy="12" r="7.2" stroke-dasharray="2.5 2.5"/></svg>',
    },
]

MODULES_BY_SLUG = {m["slug"]: m for m in MODULES}
FOLDER_TO_SLUG = {m["folder"].lower(): m["slug"] for m in MODULES}
ROUTE_ALIASES = {
    "ed": "electronic-devices",
    "pe": "power-electronics",
}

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

    html {
      min-height: 100%;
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
      background-attachment: fixed;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: clamp(10px, 1.8vh, 22px) clamp(10px, 2.2vw, 28px);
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
      width: min(1440px, 100%);
      min-height: min(calc(100dvh - 28px), 840px);
      display: flex;
      flex-direction: column;
      gap: clamp(10px, 1.6vh, 18px);
    }

    header {
      flex: 0 0 auto;
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      grid-template-areas:
        "ref title soc"
        "lead lead lead";
      align-items: center;
      gap: 6px 14px;
      text-align: center;
    }

    header h1 { grid-area: title; }
    header .lead { grid-area: lead; justify-self: center; }

    h1 {
      font-family: var(--display);
      font-size: clamp(1.5rem, 2.9vw, 2.55rem);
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
      font-size: clamp(0.76rem, 1vw, 0.92rem);
      line-height: 1.38;
    }

    .cards {
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: clamp(10px, 1.15vw, 15px);
    }

    .card {
      position: relative;
      min-height: 0;
      border-radius: 16px;
      border: 2.5px solid var(--ink);
      background: var(--surface);
      padding: clamp(14px, 1.6vh, 17px) clamp(11px, 1vw, 14px) clamp(10px, 1.2vh, 12px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 7px;
      overflow: hidden;
      box-shadow: 5px 5px 0 var(--ink);
      transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .card::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 6px;
      background: var(--accent);
      border-bottom: 2px solid var(--ink);
    }

    @media (hover: hover) {
      .card:hover {
        transform: translate(-2px, -3px);
        box-shadow: 7px 8px 0 var(--ink);
      }
      .open-btn:hover {
        filter: brightness(1.06);
        transform: translateY(1px);
        box-shadow: 0 3px 0 var(--ink);
      }
    }

    .card-body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column-reverse;
      gap: 7px;
      align-items: stretch;
      margin-top: 2px;
    }

    .card-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .card-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .icon-badge {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 2px solid var(--ink);
      background: color-mix(in srgb, var(--accent) 22%, #ffffff);
      color: var(--ink);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 2.5px 2.5px 0 var(--ink);
    }
    .icon-badge svg {
      width: 21px;
      height: 21px;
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
      font-size: clamp(0.98rem, 1.18vw, 1.14rem);
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.12;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .card p {
      font-size: clamp(0.69rem, 0.78vw, 0.75rem);
      color: var(--muted);
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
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

    /* Sleek studio CRT arcade viewport matching each module's accent */
    .card-3d-wrap {
      position: relative;
      flex: 1 0 clamp(108px, 15.5vh, 148px);
      width: 100%;
      min-height: 108px;
      max-height: 180px;
      border-radius: 12px;
      border: 2.5px solid var(--ink);
      background:
        radial-gradient(circle at 50% 44%, color-mix(in srgb, var(--accent) 28%, #1e293b), #0c1424 78%),
        linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
      background-size: 100% 100%, 18px 18px, 18px 18px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: inset 0 2px 14px rgba(0, 0, 0, 0.42), 2.5px 2.5px 0 color-mix(in srgb, var(--accent) 30%, transparent);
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

    .open-btn:active {
      transform: translateY(4px);
      box-shadow: 0 0 0 var(--ink);
    }
    .open-btn:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }

    .ref-btn {
      grid-area: ref;
      justify-self: start;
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
      white-space: nowrap;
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
      grid-area: soc;
      justify-self: end;
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      align-items: center;
      gap: 6px;
      z-index: 3;
    }

    .soc-btn {
      width: 34px;
      height: 34px;
      border-radius: 10px;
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

    /* Ultra-wide desktops (≥1600px) */
    @media (min-width: 1600px) {
      .shell { width: min(1560px, 100%); min-height: min(calc(100dvh - 36px), 900px); }
      .card-3d-wrap { min-height: 140px; }
    }

    /* Compact laptops & tablets: clean 2-column balanced grid + non-overlapping header */
    @media (max-width: 1120px) {
      body { justify-content: flex-start; }
      .shell { min-height: auto; }
      header {
        grid-template-columns: 1fr 1fr;
        grid-template-areas:
          "ref soc"
          "title title"
          "lead lead";
        gap: 10px 12px;
      }
      .cards {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-rows: auto;
        gap: 14px;
      }
      .card-3d-wrap { flex: 0 0 156px; height: 156px; }
    }

    /* Short viewport heights (e.g. 1280×680 or split panes) */
    @media (min-width: 1121px) and (max-height: 760px) {
      body { justify-content: flex-start; }
      .shell { min-height: auto; gap: 10px; }
      .card-3d-wrap { flex: 0 0 110px; min-height: 104px; height: 110px; }
      .open-btn { padding: 8px 12px; font-size: 0.82rem; }
    }

    /* Mobile phones (≤640px): crisp single-column stack & touch-friendly targets */
    @media (max-width: 640px) {
      body { padding: 12px 12px 24px; }
      header {
        grid-template-columns: 1fr;
        grid-template-areas:
          "ref"
          "soc"
          "title"
          "lead";
        gap: 8px;
      }
      .ref-btn, .socials { justify-self: center; justify-content: center; }
      .soc-btn { width: 38px; height: 38px; }
      .cards { grid-template-columns: 1fr; gap: 14px; }
      .card { padding: 16px 14px 14px; gap: 9px; }
      .card h2 { white-space: normal; font-size: 1.12rem; }
      .card p { font-size: 0.8rem; -webkit-line-clamp: 3; }
      .card-3d-wrap { flex: 0 0 170px; height: 170px; }
      .open-btn { min-height: 44px; font-size: 0.9rem; }
    }

    /* Extra-narrow phones (≤360px) */
    @media (max-width: 360px) {
      h1 { font-size: 1.38rem; }
      .card-3d-wrap { flex: 0 0 148px; height: 148px; }
      .soc-btn { width: 34px; height: 34px; }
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
            <canvas class="card-3d" data-3d="{{ m.slug }}"></canvas>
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
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const measure = (canvas) => {
          const wrap = canvas.parentElement || canvas;
          const r = wrap.getBoundingClientRect();
          return { cw: Math.max(120, Math.round(r.width || 300)), ch: Math.max(80, Math.round(r.height || 132)) };
        };
        const firstSz = measure(canvases[0]);
        let rW = firstSz.cw, rH = firstSz.ch;
        renderer.setPixelRatio(dpr);
        renderer.setSize(rW, rH, false);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.28;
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

        const makeTexPbr = (w, h, fn, linear = false) => {
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          fn(c.getContext('2d'), w, h);
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
          t.anisotropy = 4;
          return t;
        };

        const makeBrushedPair = (base = '#e2e8f0', hi = '#f8fafc', lo = '#94a3b8') => ({
          map: makeTexPbr(256, 128, (ctx, w, h) => {
            const gr = ctx.createLinearGradient(0, 0, w, 0);
            gr.addColorStop(0, lo); gr.addColorStop(0.28, hi); gr.addColorStop(0.55, base);
            gr.addColorStop(0.82, hi); gr.addColorStop(1, lo);
            ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 360; i++) {
              ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
              ctx.fillRect(0, Math.random() * h, w, 1);
            }
          }),
          bumpMap: makeTexPbr(256, 128, (ctx, w, h) => {
            ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 420; i++) {
              const v = 96 + Math.floor(Math.random() * 64);
              ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, Math.random() * h, w, 1);
            }
          }, true),
        });

        const buildPythonLogo = () => {
          const g = new THREE.Group();
          const enBump = makeTexPbr(128, 128, (ctx, w, h) => {
            ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 900; i++) {
              const v = 112 + Math.floor(Math.random() * 32);
              ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 1.5);
            }
          }, true);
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
              color: hex, bumpMap: enBump, bumpScale: 0.004,
              roughness: 0.16, metalness: 0.32, clearcoat: 1.0, clearcoatRoughness: 0.08,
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
          // Hyper-realistic TowerPro SG90 9g Micro Servo (translucent shell + visible internal gears + real label!)
          const g = new THREE.Group();
          const blueMat = new THREE.MeshPhysicalMaterial({
            color: 0x1d4ed8, transparent: true, opacity: 0.80, roughness: 0.14,
            clearcoat: 1.0, clearcoatRoughness: 0.08, metalness: 0.06,
          });
          const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34, metalness: 0.04 });
          const brassMat = new THREE.MeshStandardMaterial({ color: 0xe2b857, roughness: 0.22, metalness: 0.92 });
          const steelGear = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.90 });

          // Internal visible gear train & DC motor can behind translucent blue case!
          const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 20), steelGear);
          motor.position.set(-0.28, -0.18, 0); g.add(motor);
          [[0.36, 0.34, 0.24], [0.02, 0.32, 0.18], [0.36, 0.08, 0.20]].forEach(([gx, gy, gr], idx) => {
            const gear = new THREE.Mesh(new THREE.CylinderGeometry(gr, gr, 0.16, 16), idx === 0 ? brassMat : whiteMat);
            gear.position.set(gx, gy, 0.06 - idx * 0.04); g.add(gear);
          });

          const body = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.52, 0.82), blueMat);
          g.add(body);
          const ears = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 0.82), blueMat);
          ears.position.set(0, 0.38, 0); g.add(ears);
          const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.40, 0.38, 24), blueMat);
          turret.position.set(0.36, 0.90, 0); g.add(turret);
          const subTur = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 20), blueMat);
          subTur.position.set(-0.04, 0.86, 0); g.add(subTur);

          // Authentic black/white/gold TowerPro SG90 side sticker decal!
          const lblTex = makeTexPbr(384, 192, (ctx, w, h) => {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.fillStyle = '#facc15'; ctx.font = '800 44px "Space Grotesk", sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('TowerPro™', w / 2, 64);
            ctx.fillStyle = '#f8fafc'; ctx.font = '700 32px monospace';
            ctx.fillText('Micro Servo 9g', w / 2, 114);
            ctx.fillStyle = '#38bdf8'; ctx.font = '800 42px monospace';
            ctx.fillText('SG90', w / 2, 162);
          });
          const lblMat = new THREE.MeshStandardMaterial({ map: lblTex, roughness: 0.36, metalness: 0.08 });
          const lblF = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.58), lblMat);
          lblF.position.set(-0.06, -0.18, 0.415); g.add(lblF);
          const lblB = lblF.clone(); lblB.rotation.y = Math.PI; lblB.position.z = -0.415; g.add(lblB);

          // Knurled brass spline shaft + white sweeping horn arm w/ tiny holes & chrome screw
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 18), brassMat);
          shaft.position.set(0.36, 1.14, 0); g.add(shaft);

          const horn = new THREE.Group();
          horn.position.set(0.36, 1.24, 0);
          horn.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 20), whiteMat));
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.10, 0.20), whiteMat);
          arm.position.set(0.50, 0, 0); horn.add(arm);
          const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.10, 14), whiteMat);
          tip.position.set(1.08, 0, 0); horn.add(tip);
          for (let i = 0; i < 4; i++) {
            const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 10), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
            mh.position.set(0.42 + i * 0.20, 0, 0); horn.add(mh);
          }
          const hScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.14, 16), steelGear);
          hScrew.position.y = 0.02; horn.add(hScrew);
          g.add(horn);

          [[0x78350f, -0.09], [0xdc2626, 0], [0xf97316, 0.09]].forEach(([col, wz]) => {
            const wire = new THREE.Mesh(
              new THREE.CylinderGeometry(0.036, 0.036, 0.72, 10),
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 })
            );
            wire.rotation.z = Math.PI / 2; wire.position.set(-1.12, -0.45, wz); g.add(wire);
          });

          const wrap = fitGroup(g, 2.55);
          wrap.rotation.x = 0.24;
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
          if (slug === 'electronic-devices') {
            // Hyper-realistic PBR R/C/LED trio: peanut resistor, clear-red LED w/ internal anvil, 470µF K-vent cap!
            const g = new THREE.Group();
            const alumPair = makeBrushedPair('#e2e8f0', '#f8fafc', '#94a3b8');
            const silver = new THREE.MeshStandardMaterial({ map: alumPair.map, bumpMap: alumPair.bumpMap, bumpScale: 0.006, roughness: 0.18, metalness: 0.95 });

            // 1. Glossy peanut-shaped 1/4W 10kΩ axial resistor (LatheGeometry + 4-band Brown/Black/Orange/Gold texture!)
            const resTex = makeTexPbr(256, 128, (ctx, w, h) => {
              ctx.fillStyle = '#e6c98e'; ctx.fillRect(0, 0, w, h);
              // Subtle lacquer micro-speckle
              for (let i = 0; i < 600; i++) { ctx.fillStyle = 'rgba(120,80,20,0.06)'; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
              // Authentic 4-band color code: Brown, Black, Orange, Gold
              [[48, '#7c2d12'], [92, '#18181b'], [136, '#ea580c'], [196, '#d4af37']].forEach(([y, col]) => {
                ctx.fillStyle = col; ctx.fillRect(0, y, w, 20);
              });
            });
            // Rotate UV along length by wrapping LatheGeometry profile along Y then rotating Z!
            const rPts = [
              new THREE.Vector2(0.0, -0.50), new THREE.Vector2(0.24, -0.46), new THREE.Vector2(0.26, -0.34),
              new THREE.Vector2(0.21, -0.18), new THREE.Vector2(0.21, 0.18),
              new THREE.Vector2(0.26, 0.34), new THREE.Vector2(0.24, 0.46), new THREE.Vector2(0.0, 0.50),
            ];
            const rMesh = new THREE.Mesh(
              new THREE.LatheGeometry(rPts, 28),
              new THREE.MeshPhysicalMaterial({ map: resTex, roughness: 0.24, clearcoat: 0.65, clearcoatRoughness: 0.16 })
            );
            rMesh.rotation.z = Math.PI / 2; rMesh.position.set(0, -0.38, 0.48); g.add(rMesh);
            [-0.74, 0.74].forEach((lx) => {
              const ld = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.56, 12), silver);
              ld.rotation.z = Math.PI / 2; ld.position.set(lx, -0.38, 0.48); g.add(ld);
            });

            // 2. Translucent ruby-red 5mm LED revealing real internal metallic anvil & cathode flag!
            const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.05), silver);
            anvil.position.set(-0.66, 0.36, -0.22); g.add(anvil);
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.05), silver);
            post.position.set(-0.54, 0.34, -0.22); g.add(post);
            const ledMat = new THREE.MeshPhysicalMaterial({
              color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.65,
              transparent: true, opacity: 0.78, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.06,
            });
            const ledC = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 26), ledMat);
            ledC.position.set(-0.62, 0.32, -0.22); g.add(ledC);
            const ledD = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 16), ledMat);
            ledD.position.set(-0.62, 0.60, -0.22); g.add(ledD);
            const ledRim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 26), ledMat);
            ledRim.position.set(-0.62, 0.03, -0.22); g.add(ledRim);
            [-0.72, -0.52].forEach((lx) => {
              const p = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.62, 0.042), silver);
              p.position.set(lx, -0.28, -0.22); g.add(p);
            });

            // 3. Royal-blue 470µF 25V Radial Electrolytic Cap w/ polarity stripe & stamped K-vent top!
            const capTex = makeTexPbr(512, 256, (ctx, w, h) => {
              ctx.fillStyle = '#1e40af'; ctx.fillRect(0, 0, w, h);
              // Iconic pale silver negative polarity stripe + minus signs
              ctx.fillStyle = '#cbd5e1'; ctx.fillRect(w * 0.14, 0, w * 0.14, h);
              ctx.fillStyle = '#0f172a'; ctx.font = '800 32px monospace'; ctx.textAlign = 'center';
              [55, 130, 205].forEach((y) => ctx.fillText('−', w * 0.21, y));
              // Printed rating markings
              ctx.fillStyle = '#f8fafc'; ctx.font = '800 40px "JetBrains Mono", monospace';
              ctx.fillText('470µF 25V', w * 0.62, 118);
              ctx.fillStyle = '#bfdbfe'; ctx.font = '700 26px monospace';
              ctx.fillText('105°C  LOW ESR', w * 0.62, 168);
            });
            const kVentTex = makeTexPbr(256, 256, (ctx, w, h) => {
              const cx = w / 2, cy = h / 2;
              const gr = ctx.createRadialGradient(cx, cy, 12, cx, cy, w * 0.5);
              gr.addColorStop(0, '#f8fafc'); gr.addColorStop(0.7, '#cbd5e1'); gr.addColorStop(1, '#94a3b8');
              ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
              // Authentic stamped K-vent explosion-safety score lines!
              ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6;
              ctx.beginPath(); ctx.moveTo(cx - 28, cy - 68); ctx.lineTo(cx - 28, cy + 68); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(cx - 28, cy); ctx.lineTo(cx + 58, cy - 62); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(cx - 28, cy); ctx.lineTo(cx + 58, cy + 62); ctx.stroke();
            });
            const cap = new THREE.Mesh(
              new THREE.CylinderGeometry(0.37, 0.37, 0.94, 32),
              new THREE.MeshPhysicalMaterial({ map: capTex, roughness: 0.24, clearcoat: 0.72, metalness: 0.14 })
            );
            cap.position.set(0.62, 0.30, -0.22); g.add(cap);
            const capTop = new THREE.Mesh(
              new THREE.CylinderGeometry(0.32, 0.32, 0.045, 32),
              new THREE.MeshStandardMaterial({ map: kVentTex, bumpMap: kVentTex, bumpScale: 0.014, roughness: 0.22, metalness: 0.90 })
            );
            capTop.position.set(0.62, 0.775, -0.22); g.add(capTop);
            [0.50, 0.74].forEach((lx) => {
              const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 10), silver);
              p.position.set(lx, -0.40, -0.22); g.add(p);
            });
            return fitGroup(g, 2.72);
          }
          if (slug === 'power-electronics') {
            // Hyper-realistic PBR IRLZ44N TO-220 MOSFET + Yellow-White Powdered-Iron Toroidal Inductor!
            const g = new THREE.Group();
            const alumPair = makeBrushedPair('#dde4ec', '#f8fafc', '#94a3b8');
            const alum = new THREE.MeshStandardMaterial({ map: alumPair.map, bumpMap: alumPair.bumpMap, bumpScale: 0.008, roughness: 0.18, metalness: 0.95 });

            // Laser-etched IRLZ44N TO-220 epoxy face texture + micro-grain bump
            const mosTex = makeTexPbr(256, 256, (ctx, w, h) => {
              ctx.fillStyle = '#2b303a'; ctx.fillRect(0, 0, w, h);
              for (let i = 0; i < 1600; i++) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
              // Molded ejector-pin dimples
              ctx.fillStyle = '#1f232b';
              ctx.beginPath(); ctx.arc(44, 46, 18, 0, Math.PI * 2); ctx.fill();
              ctx.beginPath(); ctx.arc(w - 44, 46, 18, 0, Math.PI * 2); ctx.fill();
              // Authentic laser-etched markings
              ctx.fillStyle = '#d1d5db'; ctx.textAlign = 'center';
              ctx.font = '800 38px "JetBrains Mono", monospace';
              ctx.fillText('IRLZ44N', w / 2, 118);
              ctx.font = '700 28px monospace'; ctx.fillStyle = '#9ca3af';
              ctx.fillText('IOR P312K', w / 2, 162);
              ctx.fillText('G   D   S', w / 2, 212);
            });
            const epoxySide = new THREE.MeshStandardMaterial({ color: 0x2b303a, roughness: 0.44, metalness: 0.12 });
            const body = new THREE.Mesh(
              new THREE.BoxGeometry(0.96, 0.90, 0.42),
              [epoxySide, epoxySide, epoxySide, epoxySide, new THREE.MeshStandardMaterial({ map: mosTex, roughness: 0.38, metalness: 0.14 }), epoxySide]
            );
            body.position.set(-0.66, 0.12, 0.10); g.add(body);
            // Stepped brushed aluminum heatsink tab + real punched hole
            const tabShape = new THREE.Shape();
            tabShape.moveTo(-0.48, 0); tabShape.lineTo(0.48, 0); tabShape.lineTo(0.48, 0.62);
            tabShape.lineTo(0.40, 0.72); tabShape.lineTo(-0.40, 0.72); tabShape.lineTo(-0.48, 0.62);
            tabShape.closePath();
            const tHole = new THREE.Path(); tHole.absarc(0, 0.42, 0.175, 0, Math.PI * 2, true);
            tabShape.holes.push(tHole);
            const tabGeo = new THREE.ExtrudeGeometry(tabShape, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
            const tab = new THREE.Mesh(tabGeo, alum);
            tab.position.set(-0.66, 0.56, -0.10); g.add(tab);
            // 3 stepped tinned shoulder leads (G, D, S)
            [-0.90, -0.66, -0.42].forEach((lx) => {
              const sh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.052), alum);
              sh.position.set(lx, -0.45, 0.10); g.add(sh);
              const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.048), alum);
              p.position.set(lx, -0.86, 0.10); g.add(p);
            });

            // Yellow/White -26 Iron-Powder Toroidal Core w/ stippled ceramic bump + 20 glossy enameled copper turns!
            const coreTex = makeTexPbr(256, 256, (ctx, w, h) => {
              ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, w, h);
              ctx.fillStyle = '#f1f5f9'; ctx.fillRect(0, h * 0.46, w, h * 0.24);
              for (let i = 0; i < 1800; i++) {
                ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(113,63,18,0.10)';
                ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
              }
            });
            const coreBump = makeTexPbr(256, 256, (ctx, w, h) => {
              ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
              for (let i = 0; i < 1800; i++) {
                const v = 90 + Math.floor(Math.random() * 76);
                ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
              }
            }, true);
            const core = new THREE.Mesh(
              new THREE.TorusGeometry(0.56, 0.24, 20, 40),
              new THREE.MeshStandardMaterial({ map: coreTex, bumpMap: coreBump, bumpScale: 0.012, roughness: 0.48, metalness: 0.14 })
            );
            core.position.set(0.68, 0.18, 0.0); g.add(core);
            const copper = new THREE.MeshPhysicalMaterial({ color: 0xc26a26, roughness: 0.18, metalness: 0.94, clearcoat: 0.85, clearcoatRoughness: 0.12 });
            for (let i = 0; i < 20; i++) {
              const a = (i / 20) * Math.PI * 2;
              const turn = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.044, 10, 20), copper);
              turn.position.set(0.68 + Math.cos(a) * 0.56, 0.18 + Math.sin(a) * 0.56, 0);
              turn.rotation.y = Math.PI / 2; turn.rotation.x = -a;
              g.add(turn);
            }
            return fitGroup(g, 2.82);
          }
          if (slug === 'sensors') return buildSensorHC();
          if (slug === 'actuators') return buildServoSG90();
          return buildPythonLogo();
        };

        const fitCam = (cam, box, aspect, slug) => {
          const sz = new THREE.Vector3();
          box.getSize(sz);
          const fovRad = THREE.MathUtils.degToRad(cam.fov);
          // Account for spinning diagonal radius so zero corners EVER clip!
          const maxHoriz = Math.max(sz.x, sz.z) * 0.98;
          const distV = (sz.y * 0.5) / Math.tan(fovRad * 0.5);
          const distH = (maxHoriz * 0.5) / (Math.tan(fovRad * 0.5) * aspect);
          const dist = Math.max(distV, distH) * 1.38 + Math.max(sz.x, sz.z) * 0.25;
          cam.aspect = aspect;
          cam.position.set(0, slug === 'linux-basics' ? dist * 0.24 : dist * 0.20, dist);
          cam.lookAt(0, 0, 0);
          cam.updateProjectionMatrix();
        };

        const items = canvases.map((canvas) => {
          const slug = canvas.dataset['3d'];
          const card = canvas.closest('.card');
          const accent = getComputedStyle(card).getPropertyValue('--accent').trim() || '#38bdf8';
          const scene = new THREE.Scene();
          scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 1.35));
          const key = new THREE.DirectionalLight(0xfff8ee, 2.35);
          key.position.set(4.5, 6.5, 6.5); scene.add(key);
          const rim = new THREE.DirectionalLight(new THREE.Color(accent), 1.45);
          rim.position.set(-4.5, 3.2, -4); scene.add(rim);
          const fill = new THREE.DirectionalLight(0xe0f2fe, 1.45);
          fill.position.set(-2.5, 2.0, 6.0); scene.add(fill);

          const model = buildModel(slug);
          scene.add(model);
          const bounds = new THREE.Box3().setFromObject(model);
          const center = new THREE.Vector3();
          bounds.getCenter(center);
          model.position.sub(center);
          const localBox = new THREE.Box3().setFromObject(model);

          const { cw, ch } = measure(canvas);
          canvas.width = Math.round(cw * dpr);
          canvas.height = Math.round(ch * dpr);
          const camera = new THREE.PerspectiveCamera(32, cw / ch, 0.1, 60);
          fitCam(camera, localBox, cw / ch, slug);

          let hovered = false;
          card.addEventListener('pointerenter', () => { hovered = true; });
          card.addEventListener('pointerleave', () => { hovered = false; });

          const startAngle = slug === 'sensors' ? -0.18 : (slug === 'linux-basics' ? -0.35 : (slug === 'python' ? 0.22 : 0.42));
          return { canvas, ctx: canvas.getContext('2d'), cw, ch, scene, camera, model, localBox, slug, isHovered: () => hovered, angle: startAngle, phase: startAngle, hornAngle: 0, speed: 0.48 };
        });

        // Keep every canvas & camera aspect ratio locked 1:1 on window resize!
        let rzTimer = 0;
        window.addEventListener('resize', () => {
          clearTimeout(rzTimer);
          rzTimer = setTimeout(() => {
            items.forEach((it) => {
              const { cw, ch } = measure(it.canvas);
              it.cw = cw; it.ch = ch;
              it.canvas.width = Math.round(cw * dpr);
              it.canvas.height = Math.round(ch * dpr);
              fitCam(it.camera, it.localBox, cw / ch, it.slug);
            });
          }, 120);
        });

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const clock = new THREE.Clock();
        let elapsed = 0;

        const renderAll = () => {
          const dt = Math.min(clock.getDelta(), 0.05);
          elapsed += dt;
          items.forEach((it) => {
            if (rW !== it.cw || rH !== it.ch) {
              rW = it.cw; rH = it.ch;
              renderer.setSize(rW, rH, false);
            }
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
            it.ctx.clearRect(0, 0, it.canvas.width, it.canvas.height);
            it.ctx.drawImage(renderer.domElement, 0, 0, it.canvas.width, it.canvas.height);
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
    """Redirect bare module paths (e.g. /linux-basics or /MyPython or /pe) to trailing-slash URLs."""
    key = slug.lower()
    if key in ROUTE_ALIASES:
        return redirect(url_for("serve_module", slug=ROUTE_ALIASES[key]), code=302)
    if key in MODULES_BY_SLUG:
        return redirect(url_for("serve_module", slug=key), code=302)
    if key in FOLDER_TO_SLUG:
        return redirect(url_for("serve_module", slug=FOLDER_TO_SLUG[key]), code=302)
    abort(404)


@app.route("/<slug>/")
def serve_module(slug: str):
    """Serve a module's index.html entry point."""
    key = slug.lower()
    if key in ROUTE_ALIASES:
        return redirect(url_for("serve_module", slug=ROUTE_ALIASES[key]), code=302)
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
    raw = slug.lower()
    key = ROUTE_ALIASES.get(raw, FOLDER_TO_SLUG.get(raw, raw))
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
