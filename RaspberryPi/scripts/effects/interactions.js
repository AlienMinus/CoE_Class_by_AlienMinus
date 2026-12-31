import { BENCHMARK_DATA, PI5_HOTSPOTS, PICO_CHIPS } from '../data/specs.data.js';
import { BOARDS_CATALOG } from '../three/boards.catalog.js';
import { piViewer } from '../three/viewer.js';
import { getCachedThumb, renderBoardThumbnails } from '../three/thumbnails.js';

/**
 * Wires interactive Three.js 3D viewer, clickable model selectors,
 * exploded view controls, and per-slide visual widgets.
 */
export function wireSlideInteractions(slideEl, meta) {
  mountSlideViewer(slideEl, meta);
  wireBenchmarkCharts(slideEl);
  wirePi5Specs(slideEl);
  wirePicoDiePreview(slideEl);
  wireComparisonTable(slideEl);
}

function updateViewerHud(shell, modelId) {
  const spec = BOARDS_CATALOG[modelId];
  if (!spec || !shell) return;

  const nameEl = shell.querySelector('[data-v3d-name]');
  const badgeEl = shell.querySelector('[data-v3d-badge]');
  const cpuEl = shell.querySelector('[data-v3d-cpu]');
  const ramEl = shell.querySelector('[data-v3d-ram]');
  const ioEl = shell.querySelector('[data-v3d-io]');
  const gpioEl = shell.querySelector('[data-v3d-gpio]');

  if (nameEl) nameEl.textContent = `${spec.name} (${spec.year})`;
  if (badgeEl) badgeEl.textContent = spec.badge;
  if (cpuEl) cpuEl.textContent = spec.stats.cpu;
  if (ramEl) ramEl.textContent = spec.stats.ram;
  if (ioEl) ioEl.textContent = spec.stats.io;
  if (gpioEl) gpioEl.textContent = spec.stats.gpio;
}

function mountSlideViewer(slideEl, meta) {
  const shell = slideEl.querySelector('[data-v3d-shell]');
  if (!shell) return;

  const mount = shell.querySelector('[data-v3d-mount]');
  const defaultModel = shell.getAttribute('data-v3d-default') || 'pi5';
  const secondaryModel = shell.getAttribute('data-v3d-secondary') || null;
  const compareMode = shell.getAttribute('data-v3d-compare') || 'overlay';

  if (mount) {
    piViewer.mount(mount, {
      modelId: defaultModel,
      secondaryId: secondaryModel,
      compareMode,
      accent: meta?.accent || '#e31c58'
    });
  }
  updateViewerHud(shell, secondaryModel || defaultModel);

  // Wire viewer toolbar buttons: Labels (auto-injected), Explode, Auto-Rotate, Top, Reset
  const controlsBar = shell.querySelector('.viewer-3d-controls');
  if (controlsBar && !controlsBar.querySelector('[data-v3d-labels]')) {
    const lblBtn = document.createElement('button');
    lblBtn.type = 'button';
    lblBtn.className = 'v3d-btn is-active';
    lblBtn.setAttribute('data-v3d-labels', '');
    lblBtn.setAttribute('aria-pressed', 'true');
    lblBtn.textContent = 'Labels';
    controlsBar.prepend(lblBtn);
    piViewer.setLabelsVisible(true);

    lblBtn.addEventListener('click', () => {
      const next = lblBtn.getAttribute('aria-pressed') !== 'true';
      lblBtn.setAttribute('aria-pressed', String(next));
      lblBtn.classList.toggle('is-active', next);
      piViewer.setLabelsVisible(next);
    });
  }

  const explodeBtn = shell.querySelector('[data-v3d-explode]');
  const rotateBtn = shell.querySelector('[data-v3d-rotate]');
  const topBtn = shell.querySelector('[data-v3d-top]');
  const resetBtn = shell.querySelector('[data-v3d-reset]');

  explodeBtn?.addEventListener('click', () => {
    const next = explodeBtn.getAttribute('aria-pressed') !== 'true';
    explodeBtn.setAttribute('aria-pressed', String(next));
    explodeBtn.classList.toggle('is-active', next);
    piViewer.setExploded(next);
  });

  rotateBtn?.addEventListener('click', () => {
    const next = rotateBtn.getAttribute('aria-pressed') !== 'true';
    rotateBtn.setAttribute('aria-pressed', String(next));
    rotateBtn.classList.toggle('is-active', next);
    piViewer.setAutoRotate(next);
  });

  topBtn?.addEventListener('click', () => piViewer.setCameraPreset('top'));
  resetBtn?.addEventListener('click', () => {
    piViewer.setExploded(false);
    if (explodeBtn) {
      explodeBtn.setAttribute('aria-pressed', 'false');
      explodeBtn.classList.remove('is-active');
    }
    piViewer.resetCamera();
  });

  // Wire ALL clickable [data-model="..."] buttons anywhere on the slide!
  const modelButtons = slideEl.querySelectorAll('[data-model]');
  modelButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const modelId = btn.getAttribute('data-model');
      if (!modelId || !BOARDS_CATALOG[modelId]) return;

      modelButtons.forEach((b) => {
        const isMatch = b.getAttribute('data-model') === modelId;
        b.classList.toggle('is-active', isMatch);
        b.setAttribute('aria-pressed', String(isMatch));
      });

      // Slide 5 keeps full-size Model B+ on left/underneath when switching Zero variants
      if (secondaryModel) {
        piViewer.setModels(defaultModel, modelId);
      } else {
        piViewer.setModels(modelId, null);
      }
      updateViewerHud(shell, modelId);

      // Update Pico silicon die card automatically if present on Slide 8
      if (slideEl.querySelector('#die-chip-name')) {
        const chipKey = modelId.includes('2') ? 'rp2350' : 'rp2040';
        renderPicoDie(slideEl, chipKey);
      }

      // Update Alternatives takeaway card if present on Slide 13
      updateAlternativeInfo(slideEl, modelId);
    });
  });

  // Populate initial alternative info card on Slide 13
  updateAlternativeInfo(slideEl, defaultModel);

  // Wire Zero 3D Overlay / Side-by-Side mode toggle (Slide 5)
  const scaleButtons = slideEl.querySelectorAll('[data-scale-btn]');
  scaleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-scale-btn');
      scaleButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      piViewer.setCompareMode(mode);
    });
  });
}

/* Slide 8: Update RP2040 vs RP2350 silicon block */
function renderPicoDie(slideEl, key) {
  const data = PICO_CHIPS[key];
  if (!data) return;
  const chipName = slideEl.querySelector('#die-chip-name');
  const chipBadge = slideEl.querySelector('#die-chip-badge');
  const coresGrid = slideEl.querySelector('#die-cores-grid');
  const sramVal = slideEl.querySelector('#die-sram');
  const flashVal = slideEl.querySelector('#die-flash');

  if (chipName) chipName.textContent = data.chip;
  if (chipBadge) chipBadge.textContent = data.badge;
  if (sramVal) sramVal.textContent = data.sram;
  if (flashVal) flashVal.textContent = data.flash;

  if (coresGrid) {
    const blocks = [
      `<div class="core-block"><strong>${data.coreA.name}</strong><span>${data.coreA.meta}</span></div>`,
      `<div class="core-block"><strong>${data.coreB.name}</strong><span>${data.coreB.meta}</span></div>`
    ];
    if (data.coreC && data.coreD) {
      blocks.push(
        `<div class="core-block core-block--riscv"><strong>${data.coreC.name}</strong><span>${data.coreC.meta}</span></div>`,
        `<div class="core-block core-block--riscv"><strong>${data.coreD.name}</strong><span>${data.coreD.meta}</span></div>`
      );
    }
    coresGrid.innerHTML = blocks.join('');
  }
}

function wirePicoDiePreview(slideEl) {
  if (!slideEl.querySelector('#die-chip-name')) return;
  renderPicoDie(slideEl, 'rp2350');
}

/* Slide 9: Interactive feature highlight chips */
function wirePi5Specs(slideEl) {
  const buttons = slideEl.querySelectorAll('[data-hotspot]');
  if (!buttons.length) return;
  const eyebrow = slideEl.querySelector('#hotspot-eyebrow');
  const title = slideEl.querySelector('#hotspot-title');
  const desc = slideEl.querySelector('#hotspot-desc');

  function select(key) {
    const info = PI5_HOTSPOTS[key];
    if (!info) return;
    buttons.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-hotspot') === key));
    if (eyebrow) eyebrow.textContent = info.eyebrow;
    if (title) title.textContent = info.title;
    if (desc) desc.textContent = info.desc;
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => select(btn.getAttribute('data-hotspot')));
  });
  select('rp1');
}

/* Slide 11: Animated scaling benchmark bars */
function wireBenchmarkCharts(slideEl) {
  const barsContainer = slideEl.querySelector('#benchmark-bars');
  const caption = slideEl.querySelector('#benchmark-caption');
  const tabs = slideEl.querySelectorAll('[data-metric]');
  if (!barsContainer || !tabs.length) return;

  function renderMetric(metricKey) {
    const dataset = BENCHMARK_DATA[metricKey];
    if (!dataset) return;
    if (caption) caption.textContent = dataset.caption;

    barsContainer.innerHTML = dataset.rows
      .map(
        (row) => `
          <div class="bar-row${row.peak ? ' is-peak' : ''}">
            <div class="bar-label">
              <span class="bar-model">${row.model}</span>
              <span class="bar-year">${row.year}</span>
            </div>
            <div class="bar-track" role="img" aria-label="${row.model}: ${dataset.format(row.value)}">
              <div class="bar-fill" data-target-width="${Math.max(4, (row.value / dataset.max) * 100)}"></div>
            </div>
            <span class="bar-value">${dataset.format(row.value)}</span>
          </div>
        `
      )
      .join('');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        barsContainer.querySelectorAll('.bar-fill').forEach((fill, idx) => {
          const pct = fill.getAttribute('data-target-width');
          fill.style.transitionDelay = `${idx * 70}ms`;
          fill.style.width = `${pct}%`;
        });
      });
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const key = tab.getAttribute('data-metric');
      tabs.forEach((t) => t.classList.toggle('is-active', t === tab));
      renderMetric(key);
    });
  });

  renderMetric('ram');
}

/* Slide 13: Update Best For / vs Raspberry Pi card */
function updateAlternativeInfo(slideEl, modelId) {
  const bestEl = slideEl.querySelector('#alt-best-for');
  const vsEl = slideEl.querySelector('#alt-vs-rpi');
  const spec = BOARDS_CATALOG[modelId];
  if (!bestEl || !vsEl || !spec) return;
  bestEl.textContent = `BEST FOR · ${(spec.bestFor || 'SPECIALIZED BUILDS').toUpperCase()}`;
  vsEl.textContent = spec.vsRpi || '';
}

/* Slide 12: Detailed sortable, searchable, filterable 26-board comparison table */
const BOARD_USE_CASES = {
  'pi1-b': 'Learning Linux, basic Python, early media hubs',
  'pi1-a': 'Low-power robotics, offline sensors, battery builds',
  'cm1': 'Legacy industrial controllers, digital signage',
  'pi1-bplus': 'Education labs, retro gaming, print/file servers',
  'pi1-aplus': 'Compact robotics, headless sensor loggers',
  'pi2-b': 'OctoPrint, home servers, light coding desktops',
  'pi-zero': 'Ultra-cheap wearables, USB gadgets, DIY cameras',
  'pi-zero-w': 'Smart home sensors, Pi-hole, Wi-Fi time-lapse',
  'pi-zero-2w': 'Compact IoT, drones, RetroPie handhelds, cameras',
  'pi3-b': 'Home Assistant, wireless robotics, RetroPie',
  'cm3-plus': 'Digital signage, industrial kiosks, fleet displays',
  'pi3-bplus': 'PoE security cams, smart hubs, network monitors',
  'pi3-aplus': 'Compact smart speakers, embedded Wi-Fi displays',
  'pi4-b': 'Desktop PC, Docker/NAS, media center, Kubernetes',
  'cm4': 'Custom carrier boards, NAS appliances, routers',
  'cm4s': 'Drop-in upgrades for legacy CM3 industrial gear',
  'pi400': 'Student coding PC, classroom desks, thin client',
  'pico': 'Bare-metal control, motors, LED strips, keypads',
  'pico-w': 'Wi-Fi IoT nodes, weather stations, remote relays',
  'pico-2': 'High-speed PIO, audio DSP, RISC-V/ARM learning',
  'pico-2w': 'Secure wireless IoT, robotics telemetry, smart home',
  'pi5': 'Fast desktop, Home Assistant, edge AI, NVMe NAS',
  'pi5-16gb': 'Local LLMs, heavy Docker/VMs, dev workstation',
  'cm5': 'Commercial edge AI, industrial HMIs, medical gear',
  'pi500': 'All-in-one coding desktop, education & home office',
  'pi500-plus': 'NVMe developer workstation, tactile daily driver'
};

const MONTH_MAP = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

function getCategoryMeta(spec) {
  if (spec.form === 'zero') return { key: 'zero', label: 'Zero', color: '#10b981' };
  if (spec.form === 'pico') return { key: 'pico', label: 'Pico MCU', color: '#a78bfa' };
  if (spec.form === 'keyboard') return { key: 'keyboard', label: 'Keyboard PC', color: '#f472b6' };
  if (spec.form === 'sodimm' || spec.form === 'cm-modern') return { key: 'compute', label: 'Compute', color: '#f59e0b' };
  return { key: 'sbc', label: 'SBC', color: '#38bdf8' };
}

function parseYearSort(str) {
  const m = (str || '').match(/([A-Za-z]{3})\s+(\d{4})/);
  if (!m) return 999999;
  const mon = MONTH_MAP[m[1].toLowerCase()] || 1;
  return parseInt(m[2], 10) * 100 + mon;
}

function parseRamSort(ramStr) {
  const s = (ramStr || '').toUpperCase();
  const nums = s.match(/[\d.]+/g);
  if (!nums) return 0;
  const peak = parseFloat(nums[nums.length - 1]);
  if (s.includes('GB')) return peak * 1024 * 1024;
  if (s.includes('MB')) return peak * 1024;
  if (s.includes('KB')) return peak;
  return 0;
}

function parsePriceSort(priceStr) {
  const m = (priceStr || '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

function wireComparisonTable(slideEl) {
  const thead = slideEl.querySelector('#compare-thead');
  const tbody = slideEl.querySelector('#compare-tbody');
  if (!thead || !tbody) return;

  const filterBtns = slideEl.querySelectorAll('[data-filter]');
  const sortSelect = slideEl.querySelector('#compare-sort');
  const searchInput = slideEl.querySelector('#compare-search');
  const countEl = slideEl.querySelector('#compare-count');
  const modal = slideEl.querySelector('#table-3d-modal');
  const modalShell = slideEl.querySelector('[data-modal-v3d-shell]');
  const modalMount = slideEl.querySelector('[data-modal-v3d-mount]');

  const rows = Object.values(BOARDS_CATALOG)
    .filter((spec) => !spec.isAlternative)
    .map((spec) => {
    const cat = getCategoryMeta(spec);
    return {
      id: spec.id,
      spec,
      name: spec.name,
      year: spec.year,
      yearSort: parseYearSort(spec.year),
      category: cat.label,
      catKey: cat.key,
      catColor: cat.color,
      cpu: `${spec.soc?.label || spec.chipLabel || ''}${spec.soc?.label || spec.chipLabel ? ' · ' : ''}${spec.stats.cpu}`,
      ram: spec.stats.ram,
      ramSort: parseRamSort(spec.stats.ram),
      io: spec.stats.io,
      gpio: spec.stats.gpio,
      useCases: BOARD_USE_CASES[spec.id] || 'General maker & embedded builds',
      price: spec.price || '—',
      priceSort: parsePriceSort(spec.price),
      searchBlob: `${spec.name} ${spec.year} ${cat.label} ${spec.stats.cpu} ${spec.soc?.label || ''} ${spec.chipLabel || ''} ${spec.stats.ram} ${spec.stats.io} ${spec.stats.gpio} ${BOARD_USE_CASES[spec.id] || ''} ${spec.badge}`.toLowerCase()
    };
  });

  const ATTR_ROWS = [
    { label: 'Released', render: (r) => `<td class="td-mono">${r.year}</td>` },
    { label: 'Type', render: (r) => `<td style="--row-color:${r.catColor};"><span class="cat-pill">${r.category}</span></td>` },
    { label: 'SoC / CPU', render: (r) => `<td class="td-mono">${r.cpu}</td>` },
    { label: 'Memory', render: (r) => `<td class="td-mono" style="color:var(--text-primary); font-weight:700;">${r.ram}</td>` },
    { label: 'Key I/O', render: (r) => `<td>${r.io}</td>` },
    { label: 'GPIO / Form', render: (r) => `<td class="td-mono">${r.gpio}</td>` },
    { label: 'Use Cases', render: (r) => `<td class="td-uses">${r.useCases}</td>` },
    { label: 'Launch Price', render: (r) => `<td class="td-price">${r.price}</td>` }
  ];

  let activeFilter = 'all';
  let searchQuery = '';
  let sortMode = 'year-asc';

  function open3DModal(modelId) {
    if (!modal || !modalShell || !modalMount || !BOARDS_CATALOG[modelId]) return;
    const spec = BOARDS_CATALOG[modelId];
    modal.hidden = false;
    piViewer.mount(modalMount, {
      modelId,
      accent: getCategoryMeta(spec).color
    });
    updateViewerHud(modalShell, modelId);
    piViewer.setLabelsVisible(true);
    piViewer.setExploded(false);
    modalShell.querySelector('[data-modal-labels]')?.setAttribute('aria-pressed', 'true');
    modalShell.querySelector('[data-modal-labels]')?.classList.add('is-active');
    modalShell.querySelector('[data-modal-explode]')?.setAttribute('aria-pressed', 'false');
    modalShell.querySelector('[data-modal-explode]')?.classList.remove('is-active');
  }

  function close3DModal() {
    if (modal) modal.hidden = true;
  }

  modal?.querySelectorAll('[data-close-table-3d]').forEach((el) => {
    el.addEventListener('click', close3DModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) {
      close3DModal();
    }
  });

  modalShell?.querySelector('[data-modal-labels]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const next = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(next));
    btn.classList.toggle('is-active', next);
    piViewer.setLabelsVisible(next);
  });
  modalShell?.querySelector('[data-modal-explode]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const next = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(next));
    btn.classList.toggle('is-active', next);
    piViewer.setExploded(next);
  });
  modalShell?.querySelector('[data-modal-rotate]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const next = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(next));
    btn.classList.toggle('is-active', next);
    piViewer.setAutoRotate(next);
  });
  modalShell?.querySelector('[data-modal-reset]')?.addEventListener('click', () => {
    piViewer.setExploded(false);
    piViewer.resetCamera();
    modalShell.querySelector('[data-modal-explode]')?.setAttribute('aria-pressed', 'false');
    modalShell.querySelector('[data-modal-explode]')?.classList.remove('is-active');
  });

  function render() {
    const filtered = rows
      .filter((r) => activeFilter === 'all' || r.catKey === activeFilter)
      .filter((r) => !searchQuery || r.searchBlob.includes(searchQuery))
      .sort((a, b) => {
        if (sortMode === 'year-desc') return b.yearSort - a.yearSort;
        if (sortMode === 'ram-desc') return b.ramSort - a.ramSort;
        if (sortMode === 'price-asc') return a.priceSort - b.priceSort;
        if (sortMode === 'name-asc') return a.name.localeCompare(b.name);
        return a.yearSort - b.yearSort;
      });

    // Header row: sticky "Spec" corner + 1 column per board with 3D model ABOVE its name!
    thead.innerHTML = `
      <tr>
        <th class="sticky-corner">3D Model &amp; Spec</th>
        ${filtered
          .map((r) => {
            const cached = getCachedThumb(r.id);
            const media = cached
              ? `<img class="col-3d-thumb" src="${cached}" alt="${r.name} 3D model">`
              : `<span class="col-3d-loading" data-thumb-slot="${r.id}">3D...</span>`;
            return `
              <th style="--row-color:${r.catColor};">
                <button type="button" class="col-board-btn" data-inspect-3d="${r.id}" title="Inspect ${r.name} in interactive 3D">
                  <span class="col-3d-frame">${media}</span>
                  <span class="col-board-name"><span class="td-dot"></span>${r.name}</span>
                  <span class="col-3d-cta">Click for 3D</span>
                </button>
              </th>
            `;
          })
          .join('')}
      </tr>
    `;

    // Attribute rows across all visible board columns
    tbody.innerHTML = ATTR_ROWS.map(
      (attr) => `
        <tr>
          <th class="row-attr" scope="row">${attr.label}</th>
          ${filtered.map((r) => attr.render(r)).join('')}
        </tr>
      `
    ).join('');

    // Wire click-to-inspect live 3D modal on every board column header
    thead.querySelectorAll('[data-inspect-3d]').forEach((btn) => {
      btn.addEventListener('click', () => open3DModal(btn.getAttribute('data-inspect-3d')));
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${rows.length} boards · Click any 3D header to orbit live · Pi 6 expected early 2028+`;
    }

    // Generate any missing offscreen 3D thumbnails cleanly using 1 WebGL context
    renderBoardThumbnails(
      filtered.map((r) => r.id),
      (id, dataUrl) => {
        const slot = thead.querySelector(`[data-thumb-slot="${id}"]`);
        if (slot) {
          const img = document.createElement('img');
          img.className = 'col-3d-thumb';
          img.src = dataUrl;
          img.alt = `${BOARDS_CATALOG[id]?.name || id} 3D model`;
          slot.replaceWith(img);
        }
      }
    );
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-filter');
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    render();
  });

  sortSelect?.addEventListener('change', () => {
    sortMode = sortSelect.value;
    render();
  });

  render();
}
