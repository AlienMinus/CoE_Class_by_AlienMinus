/* Single source of truth for Power Electronics — VoltForge (24 Slides, Modules I–V, 30 Hours) */
export const SLIDES = [
  { id: '01-hero', file: 'pages/01-hero.html', cat: 'PROLOGUE', title: 'VoltForge: Energy Shaping Odyssey', notes: 'Kick off the 30-hour course! Frame Power Electronics as shaping raw energy across 4 conversions (AC->DC, DC->DC, DC->AC, AC->AC) using the 5 Missions of VoltForge City.' },
  { id: '02-devices-3d', file: 'pages/02-devices-3d.html', cat: 'MOD I · 1.1', title: 'Power Semiconductor Arena (3D)', notes: 'Orbit all 5 3D PBR devices: Power Diode, BJT, IRLZ44N MOSFET, IGBT, and Stud SCR. Emphasize voltage-controlled (MOSFET/IGBT) vs current-controlled (BJT) vs latching (SCR) gates!' },
  { id: '03-device-iv', file: 'pages/03-device-iv.html', cat: 'MOD I · 1.1', title: 'Device I–V Characteristics Lab', notes: 'Sweep forward voltage and compare knee voltage, saturation region, RDS(on), and IGBT tail current. Run the 3-scenario "Pick the Valve" quiz live in class!' },
  { id: '04-rect-1ph', file: 'pages/04-rect-1ph.html', cat: 'MOD I · 1.2', title: 'Single-Phase Uncontrolled Rectifiers', notes: 'Compare Half-Wave, Center-Tap Full-Wave, and Bridge across R vs RL loads! Highlight why RL loads stretch conduction past 180 deg and lower ripple factor.' },
  { id: '05-rect-3ph', file: 'pages/05-rect-3ph.html', cat: 'MOD I · 1.2', title: 'Three-Phase Uncontrolled Rectifiers', notes: 'Show how 3-phase Bridge (B6) cuts ripple factor down to 4.2% (FF = 1.0009!) without massive filter capacitors.' },
  { id: '06-scr', file: 'pages/06-scr.html', cat: 'MOD I · 1.3', title: 'Thyristor (SCR) & Two-Transistor Model', notes: 'Click Fire Gate Pulse to trigger the PNP+NPN positive feedback latch! Explain why removing the gate pulse does NOT turn off the SCR once current exceeds holding current IH.' },
  { id: '07-snubber', file: 'pages/07-snubber.html', cat: 'MOD I · 1.4', title: 'SCR Protection, Snubber & Sharing', notes: 'Trigger a dv/dt voltage spike without protection -> false turn-on! Then tune Rs and Cs to damp the spike safely. Walk through series (voltage) & parallel (current) sharing.' },
  { id: '08-commutation', file: 'pages/08-commutation.html', cat: 'MOD I · 1.5', title: 'Natural vs Forced Commutation', notes: 'Contrast AC line zero-crossing turn-off (Natural) with DC circuits needing a reverse-bias capacitor pulse (Forced Class A–D). Play the "Turn It Off!" reaction game.' },
  { id: '09-phase-ctrl', file: 'pages/09-phase-ctrl.html', cat: 'MOD II · 2.1', title: 'Principle of Phase Control (α)', notes: 'Use the Dam Sluice Gate analogy! Holding the SCR closed until firing angle α cleanly meters average output power without burning heat like a resistor.' },
  { id: '10-ctrl-1ph', file: 'pages/10-ctrl-1ph.html', cat: 'MOD II · 2.2', title: '1φ Controlled Rectifiers', notes: 'Compare Half-Wave, Center-Tap, Bridge Semiconverter (1-quadrant, cannot invert!) vs Full Converter (2-quadrant, Vdc goes negative for α > 90 deg!).' },
  { id: '11-ctrl-1ph-loads', file: 'pages/11-ctrl-1ph-loads.html', cat: 'MOD II · 2.3', title: '1φ Loads: R, RL, RLE & Freewheeling Diode', notes: 'Toggle Freewheeling Diode ON on an RL load — watch the negative voltage spike vanish immediately and input Power Factor improve! Toggle Continuous vs Discontinuous conduction.' },
  { id: '12-ctrl-3ph', file: 'pages/12-ctrl-3ph.html', cat: 'MOD II · 2.4', title: '3φ Controlled Rectifiers', notes: 'Sweep α from 0 to 180 deg across 3φ Half-Wave, Semiconverter, and Full Converter. Highlight the 6-pulse sequence and why inversion happens for α > 90 deg on full converters.' },
  { id: '13-ctrl-3ph-ls', file: 'pages/13-ctrl-3ph-ls.html', cat: 'MOD II · 2.5–2.6', title: '3φ Load Lab & Source Impedance (μ)', notes: 'Increase source inductance Ls! Real AC mains cannot flip current instantaneously, causing commutation overlap angle μ, line notches, and reduced Vdc.' },
  { id: '14-dual-conv', file: 'pages/14-dual-conv.html', cat: 'MOD II · 2.6', title: 'Dual Converter & 4-Quadrant Hoist', notes: 'Keep α1 + α2 = 180 deg! Show how two back-to-back converters hoist, brake, lower, and regenerate a heavy industrial DC crane smoothly.' },
  { id: '15-dcdc-intro', file: 'pages/15-dcdc-intro.html', cat: 'MOD III · 3.1–3.2', title: 'DC-DC Principle & Duty Cycle (PWM)', notes: 'Use the Slingshot Coil / Water Flywheel analogy! Explain why switching + LC filtering achieves 90–96% efficiency vs ~40% for linear resistors.' },
  { id: '16-dcdc-lab', file: 'pages/16-dcdc-lab.html', cat: 'MOD III · 3.3–3.4', title: 'Buck · Boost · Buck-Boost Sandbox', notes: 'Sweep duty cycle D, L, C, and R! Watch inductor current ripple ΔIL, output voltage Vo, and the CCM/DCM warning banner respond instantly.' },
  { id: '17-choppers', file: 'pages/17-choppers.html', cat: 'MOD III · 3.5', title: '1-, 2- & 4-Quadrant EV Chopper Lab', notes: 'Drive the EV wheel across Q1 Motoring, Q2 Regen Braking, Q3 Reverse Motoring, and Q4 Reverse Regen! Highlight how Thyristor Choppers (Jones/Morgan) pioneered rail traction.' },
  { id: '18-inv-1ph', file: 'pages/18-inv-1ph.html', cat: 'MOD IV · 4.1–4.2', title: '1φ VSI H-Bridge Switching Game', notes: 'Let students click S1–S4 manually first (dare them not to trigger shoot-through!). Then switch to Auto Run to inspect the square-wave RMS, THD, and odd harmonics (3rd, 5th, 7th).' },
  { id: '19-inv-3ph', file: 'pages/19-inv-3ph.html', cat: 'MOD IV · 4.3', title: '3φ Bridge Inverter: 180° vs 120° Mode', notes: 'Step through all 6 switching sectors! Contrast 180° conduction (3 switches ON, 6-step phase voltage) vs 120° conduction (2 switches ON, 60° dead-time safety margin against shoot-through!).' },
  { id: '20-csi', file: 'pages/20-csi.html', cat: 'MOD IV · 4.4', title: 'Current Source Inverter (CSI) vs VSI', notes: 'Compare stiff current source (big series inductor Ldc, series blocking diodes) vs stiff voltage source (big shunt capacitor Cdc, antiparallel freewheeling diodes).' },
  { id: '21-spwm', file: 'pages/21-spwm.html', cat: 'MOD IV · 4.5–4.6', title: 'PWM · Single-PWM & 1φ / 3φ SPWM Lab', notes: 'Sweep modulation index ma (0.2–1.2, show overmodulation!) and carrier ratio mf (3–21). Watch low-order harmonics shift out to mf ± 2 in real time on the FFT spectrum!' },
  { id: '22-ac-ctrl', file: 'pages/22-ac-ctrl.html', cat: 'MOD V · 5.1–5.2', title: '1φ AC Voltage Controller (Dimmer)', notes: 'Contrast Phase Control (ceiling fan dimmer, sharp spikes/EMI) vs Integral Cycle Control (industrial heater/oven, zero-cross switching, ultra-low EMI!).' },
  { id: '23-cyclo', file: 'pages/23-cyclo.html', cat: 'MOD V · 5.3', title: 'Single-Phase Cycloconverter Lab', notes: 'Demonstrate direct AC->AC frequency step-down (50 Hz -> 25 / 16.7 / 12.5 Hz) with NO intermediate DC link! Show P-group and N-group conduction halves.' },
  { id: '24-drives-ref', file: 'pages/24-drives-ref.html', cat: 'MOD V · 5.4 & REF', title: 'Electric Drives Capstone, COs & Books', notes: 'Close the course by having students assemble powertrains for EV Traction, Ceiling Fan, Solar Home, and Laptop Charger. Review CO1–CO5 and textbooks (Bimbhra 7e, Rashid 4e, Mohan 3e, Hart).' },
];

export const CO_LIST = [
  { id: 'CO1', level: 'L2 · Understanding', title: 'Power Devices & Uncontrolled Rectifiers', desc: 'Explain principles, characteristics & applications of power diodes, BJTs, MOSFETs, IGBTs, SCRs & uncontrolled rectifiers.' },
  { id: 'CO2', level: 'L4 · Analyzing', title: 'Phase-Controlled Rectifiers', desc: 'Analyze & design 1φ/3φ controlled rectifiers with R, RL & RLE loads under continuous/discontinuous conduction & overlap.' },
  { id: 'CO3', level: 'L3/L4 · Applying/Analyzing', title: 'DC-DC Converters & Choppers', desc: 'Describe operating principles, PWM control strategies & evaluate Buck, Boost, Buck-Boost and 1/2/4-quadrant choppers.' },
  { id: 'CO4', level: 'L3 · Applying', title: 'DC-AC Inverters', desc: 'Analyze VSI/CSI characteristics and apply Single-PWM & 1φ/3φ SPWM control to single- and three-phase bridge inverters.' },
  { id: 'CO5', level: 'L2/L3 · Understanding/Applying', title: 'AC-AC Converters & Drives', desc: 'Explain phase & integral-cycle AC voltage controllers, cycloconverters, and demonstrate electric drive applications.' },
];

export const BOOKS = {
  textbooks: [
    'P. S. Bimbhra — Power Electronics (7th Ed., Khanna Publishers, 2022)',
    'Muhammad H. Rashid — Power Electronics: Devices, Circuits & Applications (4th Ed., Pearson, 2014)',
  ],
  references: [
    'Ned Mohan, T. M. Undeland & W. P. Robbins — Power Electronics (3rd Ed., Wiley, 2022)',
    'Daniel W. Hart — Power Electronics (McGraw Hill, 2011)',
  ],
};

export const DEVICE_SPECS = {
  diode:  { name: 'Power Diode', ctrl: 'Uncontrolled (Anode > Cathode)', speed: 'Low–Fast (1–20 kHz)', v: '100–5000 V', i: '1–5000 A', use: 'Rectifiers, freewheeling, clamping', story: 'Pure <strong>one-way check valve</strong>: opens automatically when forward pressure exceeds ~0.7 V.' },
  bjt:    { name: 'Power BJT', ctrl: 'Current-driven (Base IB)', speed: 'Medium (10–30 kHz)', v: '100–1200 V', i: '5–400 A', use: 'Legacy SMPS, audio amplifiers', story: 'A <strong>heavy mechanical lever</strong>: needs continuous holding current on the base to stay open.' },
  mosfet: { name: 'Power MOSFET (IRLZ44N)', ctrl: 'Voltage-driven (Gate VGS)', speed: 'Ultra-Fast (50 kHz–2 MHz)', v: '20–900 V', i: '5–200 A', use: 'Buck/Boost SMPS, laptop chargers, drones', story: 'A <strong>feather-light electric switch</strong>: almost zero gate current, blazing switching speed!' },
  igbt:   { name: 'IGBT Module', ctrl: 'Voltage-driven (Gate VGE)', speed: 'Fast (5–50 kHz)', v: '600–6500 V', i: '10–3000 A', use: 'EV traction inverters, VFD drives, metro rail', story: '<strong>Hybrid superhero</strong>: MOSFET easy gate input + BJT heavy-current muscle at high voltage!' },
  scr:    { name: 'Thyristor (Stud SCR)', ctrl: 'Latching pulse (Gate IG)', speed: 'Slow (50–400 Hz)', v: '400–8500 V', i: '10–5000 A', use: 'HVDC, controlled rectifiers, industrial heaters', story: 'A <strong>trapdoor latch</strong>: one tiny gate pulse locks it ON until current drops to zero!' },
};
