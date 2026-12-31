/**
 * Structured technical dataset powering interactive widgets and charts.
 */

export const BENCHMARK_DATA = {
  ram: {
    unit: 'MB',
    max: 16384,
    format: (v) => (v >= 1024 ? `${(v / 1024).toFixed(v % 1024 === 0 ? 0 : 1)} GB` : `${v} MB`),
    caption: 'Maximum flagship onboard memory (256 MB → 16 GB = 64× jump)',
    rows: [
      { model: 'Pi 1 Model B', year: 'Feb 2012', value: 256 },
      { model: 'Pi 1 Model B+', year: 'Jul 2014', value: 512 },
      { model: 'Pi 2 Model B', year: 'Feb 2015', value: 1024 },
      { model: 'Pi 3 Model B+', year: 'Mar 2018', value: 1024 },
      { model: 'Pi 4 Model B', year: 'May 2020', value: 8192 },
      { model: 'Pi 5 (16 GB)', year: 'Jan 2025', value: 16384, peak: true }
    ]
  },
  clock: {
    unit: 'MHz',
    max: 2400,
    format: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} GHz` : `${v} MHz`),
    caption: 'Stock peak CPU frequency across flagship generations (3.4× higher clock)',
    rows: [
      { model: 'Pi 1 Model B', year: 'Feb 2012', value: 700 },
      { model: 'Pi 2 Model B', year: 'Feb 2015', value: 900 },
      { model: 'Pi 3 Model B', year: 'Feb 2016', value: 1200 },
      { model: 'Pi 3 Model B+', year: 'Mar 2018', value: 1400 },
      { model: 'Pi 4 Model B', year: 'Jun 2019', value: 1500 },
      { model: 'Pi 5', year: 'Oct 2023', value: 2400, peak: true }
    ]
  },
  cores: {
    unit: 'cores',
    max: 4,
    format: (v) => `${v} ${v === 1 ? 'Core' : 'Cores'}`,
    caption: 'CPU core count plus architecture evolution (ARM11 → Cortex-A76)',
    rows: [
      { model: 'Pi 1 (ARM11)', year: '2012', value: 1 },
      { model: 'Pi Zero (ARM11)', year: '2015', value: 1 },
      { model: 'Pi 2 (A7 32-bit)', year: '2015', value: 4 },
      { model: 'Pi 3 (A53 64-bit)', year: '2016', value: 4 },
      { model: 'Pi 4 (A72 64-bit)', year: '2019', value: 4 },
      { model: 'Pi 5 (A76 64-bit)', year: '2023', value: 4, peak: true }
    ]
  }
};

export const PI5_HOTSPOTS = {
  soc: {
    eyebrow: '01 · Main Application Processor',
    title: 'Broadcom BCM2712 (2.4 GHz)',
    desc: 'Quad-core 64-bit Arm Cortex-A76 delivering ~2–3× the CPU performance of Pi 4, paired with the VideoCore VII GPU for dual 4Kp60 display output.'
  },
  rp1: {
    eyebrow: '02 · Custom In-House Southbridge',
    title: 'Raspberry Pi RP1 I/O Controller',
    desc: 'First flagship board to offload USB 3.0, Gigabit Ethernet, cameras, and GPIO to custom Raspberry Pi silicon—doubling USB bandwidth over Pi 4.'
  },
  pcie: {
    eyebrow: '03 · High-Speed Expansion',
    title: 'PCIe 2.0 ×1 FPC Interface',
    desc: 'Dedicated single-lane PCI Express header supporting NVMe SSD M.2 HATs, AI accelerators, and fast networking cards without tying up USB ports.'
  },
  gpio: {
    eyebrow: '04 · Classic Maker Compatibility',
    title: '40-Pin GPIO Header (via RP1)',
    desc: 'Preserves the iconic 40-pin layout introduced in 2014 on the Model B+, maintaining broad compatibility with years of HATs and breadboard projects.'
  },
  power: {
    eyebrow: '05 · Everyday Quality of Life',
    title: 'Power Button & RTC Header',
    desc: 'Adds a physical soft-power button for safe shutdowns/wakes alongside a dedicated Real-Time Clock battery connector and PWM fan header.'
  }
};

export const PICO_CHIPS = {
  rp2040: {
    chip: 'RP2040 (2021)',
    badge: 'DUAL ARM CORTEX-M0+',
    coreA: { name: 'Cortex-M0+', meta: 'Core 0 · 133 MHz' },
    coreB: { name: 'Cortex-M0+', meta: 'Core 1 · 133 MHz' },
    coreC: null,
    coreD: null,
    sram: '264 KB',
    flash: '2 MB',
    extra: 'Introduced 8 programmable PIO state machines for custom bit-banged protocols.'
  },
  rp2350: {
    chip: 'RP2350 (2024)',
    badge: 'ARM + RISC-V DUAL ARCH',
    coreA: { name: 'Cortex-M33', meta: 'ARM Core 0 · 150 MHz' },
    coreB: { name: 'Cortex-M33', meta: 'ARM Core 1 · 150 MHz' },
    coreC: { name: 'Hazard3 RISC-V', meta: 'Open ISA Core 0' },
    coreD: { name: 'Hazard3 RISC-V', meta: 'Open ISA Core 1' },
    sram: '520 KB',
    flash: '4 MB',
    extra: 'Nearly doubled SRAM, doubled flash, added Arm TrustZone secure boot & 12 PIO state machines.'
  }
};
