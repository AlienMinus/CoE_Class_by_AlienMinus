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
      --bg: #060b10;
      --surface: rgba(13, 21, 29, 0.84);
      --border: rgba(255, 255, 255, 0.1);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --mono: 'JetBrains Mono', ui-monospace, monospace;
      --display: 'Space Grotesk', system-ui, sans-serif;
      --body: 'Inter', system-ui, sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      font-family: var(--body);
      color: var(--text);
      background:
        radial-gradient(circle at 18% 15%, rgba(225, 29, 72, 0.13), transparent 42%),
        radial-gradient(circle at 82% 18%, rgba(59, 130, 246, 0.15), transparent 44%),
        radial-gradient(circle at 50% 88%, rgba(34, 197, 94, 0.11), transparent 46%),
        var(--bg);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 24px;
    }

    .grid-bg {
      position: fixed;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px);
      background-size: 56px 56px;
      pointer-events: none;
      z-index: 0;
    }

    .shell {
      position: relative;
      z-index: 1;
      width: min(1140px, 100%);
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    header {
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .eyebrow {
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.04);
      font-family: var(--mono);
      font-size: 0.72rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #a7f3d0;
    }

    h1 {
      font-family: var(--display);
      font-size: clamp(2.1rem, 4.4vw, 3.4rem);
      letter-spacing: -0.03em;
      line-height: 1.08;
    }

    .lead {
      max-width: 60ch;
      color: var(--muted);
      font-size: clamp(0.95rem, 1.3vw, 1.08rem);
      line-height: 1.55;
    }

    .cards {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 18px;
    }

    .card {
      position: relative;
      border-radius: 20px;
      border: 1px solid var(--border);
      background: var(--surface);
      backdrop-filter: blur(12px);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 14px;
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
      transform: translateY(-4px);
      border-color: var(--accent);
      box-shadow: 0 22px 54px rgba(0, 0, 0, 0.5), 0 0 28px color-mix(in srgb, var(--accent) 22%, transparent);
    }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .icon-badge {
      width: 48px;
      height: 48px;
      border-radius: 13px;
      border: 1px solid color-mix(in srgb, var(--accent) 55%, transparent);
      background: color-mix(in srgb, var(--accent) 16%, transparent);
      color: var(--accent);
      font-family: var(--mono);
      font-weight: 700;
      font-size: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .meta-col {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }

    .badge {
      font-family: var(--mono);
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--accent);
    }

    .slides-pill {
      font-family: var(--mono);
      font-size: 0.65rem;
      color: var(--muted);
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .card h2 {
      font-family: var(--display);
      font-size: 1.4rem;
      letter-spacing: -0.02em;
    }

    .card p {
      font-size: 0.88rem;
      color: var(--muted);
      line-height: 1.52;
      flex: 1;
    }

    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .tag {
      padding: 3px 9px;
      border-radius: 6px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      font-family: var(--mono);
      font-size: 0.66rem;
      color: #e2e8f0;
    }

    .open-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 12px 16px;
      border-radius: 12px;
      border: 1px solid var(--accent);
      background: var(--accent);
      color: #061018;
      font-family: var(--display);
      font-weight: 700;
      font-size: 0.92rem;
      text-decoration: none;
      transition: filter 180ms ease, transform 180ms ease;
    }

    .open-btn:hover { filter: brightness(1.1); transform: scale(1.01); }
    .open-btn:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

    footer {
      text-align: center;
      color: var(--muted);
      font-family: var(--mono);
      font-size: 0.72rem;
    }

    @media (max-width: 780px) {
      .cards { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="grid-bg" aria-hidden="true"></div>
  <main class="shell">
    <header>
      <span class="eyebrow">Flask Module Router · 4 Interactive Decks</span>
      <h1>MyClass Presentation Hub</h1>
      <p class="lead">Select a module below to launch its full animated presentation, 3D hardware viewer, and interactive offline sandbox.</p>
    </header>

    <section class="cards" aria-label="Available presentation modules">
      {% for m in modules %}
      <article class="card" style="--accent: {{ m.accent }};">
        <div class="card-top">
          <div class="icon-badge" aria-hidden="true">{{ m.icon }}</div>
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
