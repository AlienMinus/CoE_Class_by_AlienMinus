export const MCU_BOARDS = {
  'pico': {
    name: 'Raspberry Pi Pico',
    chip: 'RP2040 · Dual M0+ @ 133 MHz',
    ram: '264 KB SRAM',
    flash: '2 MB Flash',
    wifi: 'None',
    price: '$4',
    best: 'First LED, button, servo & motor projects'
  },
  'pico-w': {
    name: 'Raspberry Pi Pico W',
    chip: 'RP2040 · Dual M0+ @ 133 MHz',
    ram: '264 KB SRAM',
    flash: '2 MB Flash',
    wifi: 'Wi-Fi 4 + BT 5.2',
    price: '$6',
    best: 'IoT dashboards, web buttons & weather nodes'
  },
  'pico-2': {
    name: 'Raspberry Pi Pico 2',
    chip: 'RP2350 · ARM M33 / RISC-V @ 150 MHz',
    ram: '520 KB SRAM',
    flash: '4 MB Flash',
    wifi: 'None',
    price: '$5',
    best: 'Faster math, PIO, robotics & audio synthesis'
  },
  'pico-2w': {
    name: 'Raspberry Pi Pico 2 W',
    chip: 'RP2350 · Dual M33 / RISC-V @ 150 MHz',
    ram: '520 KB SRAM',
    flash: '4 MB Flash',
    wifi: 'Wi-Fi 4 + BT 5.2',
    price: '$7',
    best: 'Secure connected sensors & wireless robotics'
  },
  'esp32-s3': {
    name: 'ESP32-S3 DevKit',
    chip: 'Dual Xtensa LX7 @ 240 MHz',
    ram: '512 KB + PSRAM',
    flash: '8–16 MB Flash',
    wifi: 'Wi-Fi + BLE 5',
    price: '$7',
    best: 'Displays, cameras, AI voice & smart home hubs'
  }
};

export const PICO_PIN_COLORS = {
  gpio: '#22c55e',
  adc:  '#38bdf8',
  pwr:  '#ef4444',
  gnd:  '#64748b',
  i2c:  '#a78bfa',
  spi:  '#f97316',
  uart: '#14b8a6',
  sys:  '#facc15'
};

export const PICO_PINS = [
  { p: 1,  label: 'GP0 · UART0 TX', kind: 'uart', desc: 'Digital I/O, PWM, I2C0 SDA, UART0 TX' },
  { p: 40, label: 'VBUS (5V USB)',  kind: 'pwr',  desc: '5V straight from the micro-USB port' },
  { p: 2,  label: 'GP1 · UART0 RX', kind: 'uart', desc: 'Digital I/O, PWM, I2C0 SCL, UART0 RX' },
  { p: 39, label: 'VSYS (1.8–5.5V)',kind: 'pwr',  desc: 'Main board power input (battery / USB diode)' },
  { p: 3,  label: 'GND',            kind: 'gnd',  desc: 'Ground reference (0V) — connect circuit return here' },
  { p: 38, label: 'GND',            kind: 'gnd',  desc: 'Ground reference (0V)' },
  { p: 4,  label: 'GP2 · SPI0 SCK', kind: 'spi',  desc: 'Digital I/O, PWM, SPI0 clock' },
  { p: 37, label: '3V3_EN',         kind: 'sys',  desc: 'Pull low to disable the onboard 3.3V regulator' },
  { p: 5,  label: 'GP3 · SPI0 TX',  kind: 'spi',  desc: 'Digital I/O, PWM, SPI0 data out' },
  { p: 36, label: '3V3 OUT',        kind: 'pwr',  desc: 'Regulated 3.3V supply for sensors (max ~300 mA)' },
  { p: 6,  label: 'GP4 · I2C0 SDA', kind: 'i2c',  desc: 'Digital I/O, I2C0 data line for OLED / sensors' },
  { p: 35, label: 'ADC_VREF',       kind: 'sys',  desc: 'Reference voltage for analog-to-digital converter' },
  { p: 7,  label: 'GP5 · I2C0 SCL', kind: 'i2c',  desc: 'Digital I/O, I2C0 clock line' },
  { p: 34, label: 'GP28 · ADC2',    kind: 'adc',  desc: 'Analog input 2 (0–3.3V -> 0–65535)' },
  { p: 8,  label: 'GND',            kind: 'gnd',  desc: 'Ground reference (0V)' },
  { p: 33, label: 'AGND',           kind: 'gnd',  desc: 'Clean analog ground for quiet ADC readings' },
  { p: 9,  label: 'GP6 · PWM3 A',   kind: 'gpio', desc: 'General digital I/O & PWM dimming' },
  { p: 32, label: 'GP27 · ADC1',    kind: 'adc',  desc: 'Analog input 1 (potentiometer / LDR)' },
  { p: 10, label: 'GP7 · PWM3 B',   kind: 'gpio', desc: 'General digital I/O & PWM dimming' },
  { p: 31, label: 'GP26 · ADC0',    kind: 'adc',  desc: 'Analog input 0 (used in our PWM lab!)' },
  { p: 20, label: 'GP15 · LED',     kind: 'gpio', desc: 'Popular output pin (LED / PWM / servo)' },
  { p: 25, label: 'LED (Onboard)',  kind: 'sys',  desc: 'GP25 on Pico, "LED" string on Pico W / 2 W' }
];
