/**
 * Ordered manifest of all presentation slides.
 * Adding or reordering a slide only requires updating this file and pages/.
 */
export const SLIDES = [
  {
    id: 'hero',
    file: 'pages/01-hero.html',
    title: 'Evolution of Raspberry Pi',
    subtitle: '2012 – 2025/2026 Hardware Journey',
    era: 'flagship',
    yearLabel: '2012 — 2025',
    accent: '#e31c58',
    notes:
      'Welcome the audience. Frame this deck as a 13+ year engineering story: how a $35 educational credit-card board grew into an ecosystem spanning flagship Linux SBCs, industrial Compute Modules, all-in-one keyboard PCs, and custom microcontrollers.'
  },
  {
    id: 'origins',
    file: 'pages/02-origins.html',
    title: 'The Genesis Vision',
    subtitle: 'Why Raspberry Pi Was Born',
    era: 'origins',
    yearLabel: '2006 — 2012',
    accent: '#f43f5e',
    notes:
      'Eben Upton and colleagues at Cambridge noticed fewer applicants arriving with hands-on programming experience. The goal was radically simple: build a bare-bones, durable, $35 computer kids could safely break and rebuild.'
  },
  {
    id: 'gen1',
    file: 'pages/03-gen1.html',
    title: 'Gen 1: The Credit-Card Pioneer',
    subtitle: 'Model B, A, B+, A+ & CM1',
    era: 'gen1',
    yearLabel: '2012 — 2014',
    accent: '#22c55e',
    notes:
      'Use the toggle to compare the original Model B (26-pin GPIO, full SD slot, 2× USB, RCA video) with the refined 2014 Model B+ (40-pin GPIO, microSD, 4× USB 2.0, cleaner layout) that established the modern Pi footprint.'
  },
  {
    id: 'gen2',
    file: 'pages/04-gen2.html',
    title: 'Gen 2: Going Multi-Core',
    subtitle: 'Raspberry Pi 2 Model B',
    era: 'gen2',
    yearLabel: 'FEB 2015',
    accent: '#eab308',
    notes:
      'Highlight the shift from single-core ARM11 (700 MHz) to quad-core Cortex-A7 (900 MHz) and 1 GB RAM—keeping the exact $35 price and B+ footprint while enabling real multitasking.'
  },
  {
    id: 'zero',
    file: 'pages/05-zero-series.html',
    title: 'The Zero Branch',
    subtitle: 'Shrinking Everything to $5',
    era: 'zero',
    yearLabel: '2015 — 2021',
    accent: '#10b981',
    notes:
      'Toggle between Overlay and Side-by-Side modes to show how the 65×30 mm Zero shrinks a full SBC dramatically. Zero 2 W (2021) later squeezed quad-core Pi 3-class silicon into that exact footprint.'
  },
  {
    id: 'gen3',
    file: 'pages/06-gen3.html',
    title: 'Gen 3: 64-Bit & Untethered',
    subtitle: 'Pi 3B, 3B+, 3A+ & CM3/3+',
    era: 'gen3',
    yearLabel: '2016 — 2019',
    accent: '#14b8a6',
    notes:
      '2016 brought the two features makers begged for: built-in Wi-Fi/Bluetooth and 64-bit ARM Cortex-A53 cores. The 3B+ pushed clocks to 1.4 GHz with dual-band 802.11ac and improved Gigabit Ethernet over USB.'
  },
  {
    id: 'gen4',
    file: 'pages/07-gen4.html',
    title: 'Gen 4: The Desktop Leap',
    subtitle: 'Pi 4B, CM4, CM4S & Pi 400',
    era: 'gen4',
    yearLabel: '2019 — 2022',
    accent: '#38bdf8',
    notes:
      'Pi 4 broke the 1 GB RAM ceiling—scaling up to 8 GB LPDDR4—with true Gigabit Ethernet, USB 3.0, and dual 4K micro-HDMI. CM4 also modernized industrial modules with board-to-board connectors.'
  },
  {
    id: 'pico',
    file: 'pages/08-pico-revolution.html',
    title: 'In-House Silicon: Pico Era',
    subtitle: 'RP2040 & Dual-Arch RP2350',
    era: 'pico',
    yearLabel: '2021 — 2024',
    accent: '#a78bfa',
    notes:
      'Switch between RP2040 (2021) and RP2350 (2024). This marked Raspberry Pi designing its own silicon—culminating in Pico 2/2 W with selectable dual ARM Cortex-M33 or Hazard3 RISC-V cores and doubled memory.'
  },
  {
    id: 'gen5',
    file: 'pages/09-gen5.html',
    title: 'Gen 5: Flagship Architecture',
    subtitle: 'Pi 5 (up to 16 GB) & CM5',
    era: 'gen5',
    yearLabel: '2023 — 2025',
    accent: '#e31c58',
    notes:
      'Click the numbered hotspots on the board blueprint to inspect the BCM2712 Cortex-A76 SoC, custom RP1 southbridge I/O chip, PCIe 2.0 FPC lane, RTC battery header, and integrated power button.'
  },
  {
    id: 'keyboard',
    file: 'pages/10-keyboard-pcs.html',
    title: 'All-in-One Keyboard PCs',
    subtitle: 'Pi 400 → Pi 500 → Pi 500+',
    era: 'keyboard',
    yearLabel: '2020 — 2025',
    accent: '#f472b6',
    notes:
      'Hit the X-Ray Chassis toggle to reveal the internal evolution—from the 4 GB Pi 400 (2020) to the 8 GB Pi 500 (Dec 2024) and the 16 GB, NVMe-equipped mechanical Pi 500+ (Sep 2025).'
  },
  {
    id: 'charts',
    file: 'pages/11-benchmarks.html',
    title: 'By the Numbers',
    subtitle: '13 Years of Hardware Scaling',
    era: 'charts',
    yearLabel: '2012 VS 2025',
    accent: '#2dd4bf',
    notes:
      'Switch between RAM, CPU Clock, and Core Count tabs to watch how the flagship board scaled: 64× more RAM (256 MB → 16 GB), 3.4× higher clock (700 MHz → 2.4 GHz), and 4× more CPU cores.'
  },
  {
    id: 'finale',
    file: 'pages/12-finale.html',
    title: 'Complete Board Comparison',
    subtitle: 'All 26 Models (2012–2025)',
    era: 'flagship',
    yearLabel: '2012 — 2025 SPEC SHEET',
    accent: '#e31c58',
    notes:
      'Use the filter pills or search bar to compare all 26 Raspberry Pi boards side-by-side across SBCs, Zero, Compute Modules, Pico microcontrollers, and Keyboard PCs. Click any column header to sort. Raspberry Pi 6 is not expected before early 2028.'
  },
  {
    id: 'alternatives',
    file: 'pages/13-alternatives.html',
    title: 'Alternative Dev Boards',
    subtitle: 'Banana Pi, Orange Pi, Arduino, ESP32 & More',
    era: 'alternatives',
    yearLabel: 'BEYOND RASPBERRY PI',
    accent: '#f97316',
    notes:
      'Raspberry Pi dominates education and ecosystem support, but alternatives often win on specific tasks: Orange Pi 5 & Rock 5B for raw 8-core RK3588 power, Banana Pi for networking/routers, Jetson Orin Nano for Edge AI CUDA workloads, BeagleBone for real-time industrial PRUs, Arduino Uno R4 for 5V beginner electronics, ESP32-S3 for ultra-cheap Wi-Fi/BT IoT, and Teensy 4.1 for high-speed audio DSP.'
  }
];
