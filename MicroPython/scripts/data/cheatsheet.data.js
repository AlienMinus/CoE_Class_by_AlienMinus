export const MP_CHEATSHEET = [
  /* ==================== LOGIC & CONTROL FLOW ==================== */
  {
    cmd: 'Variables',
    cat: 'Logic',
    color: '#facc15',
    syntax: 'name = value',
    example: 'count = 5\ntemp_c = 27.4\nboard = "Pico 2 W"\nled_on = True',
    desc: 'Assign int, float, str, or bool values; Python infers types automatically.'
  },
  {
    cmd: 'f-Strings',
    cat: 'Logic',
    color: '#facc15',
    syntax: 'f"text {expr}"',
    example: 'print(f"Temp: {temp_c:.1f} C")',
    desc: 'Embed live variables & expressions cleanly inside double-quoted strings.'
  },
  {
    cmd: 'if / elif / else',
    cat: 'Logic',
    color: '#f43f5e',
    syntax: 'if cond:\n    ...\nelif cond2:\n    ...\nelse:\n    ...',
    example: 'if temp_c > 30:\n    fan.on()\nelif temp_c < 18:\n    heater.on()\nelse:\n    fan.off()',
    desc: 'Decision branching. Always end headers with : and indent body by 4 spaces.'
  },
  {
    cmd: 'Comparison Ops',
    cat: 'Logic',
    color: '#f43f5e',
    syntax: '==  !=  <  <=  >  >=',
    example: 'if btn.value() == 0 and temp_c >= 25:',
    desc: 'Combine conditions with logical operators: and, or, not.'
  },
  {
    cmd: 'for Loop',
    cat: 'Logic',
    color: '#22c55e',
    syntax: 'for var in range(start, stop, step):',
    example: 'for i in range(0, 10, 2):\n    print(i)  # 0, 2, 4, 6, 8',
    desc: 'Finite loop. stop is excluded (range(5) yields 0, 1, 2, 3, 4).'
  },
  {
    cmd: 'while Loop',
    cat: 'Logic',
    color: '#22c55e',
    syntax: 'while condition:\n    ...',
    example: 'while True:\n    led.toggle()\n    time.sleep_ms(500)',
    desc: 'Runs while condition is True. while True: is the standard MCU main loop.'
  },
  {
    cmd: 'break / continue',
    cat: 'Logic',
    color: '#22c55e',
    syntax: 'break | continue',
    example: 'for i in range(10):\n    if i == 3: continue\n    if i == 7: break',
    desc: 'break exits the loop immediately; continue skips straight to the next iteration.'
  },
  {
    cmd: 'Function (def)',
    cat: 'Logic',
    color: '#38bdf8',
    syntax: 'def name(arg1, arg2=default):\n    return result',
    example: 'def c_to_f(c):\n    return round(c * 9 / 5 + 32, 1)',
    desc: 'Package reusable logic. Call with c_to_f(25) -> 77.0.'
  },
  {
    cmd: 'try / except',
    cat: 'Logic',
    color: '#f43f5e',
    syntax: 'try:\n    ...\nexcept Exception as e:\n    ...',
    example: 'try:\n    sensor.measure()\nexcept OSError:\n    print("Sensor read failed")',
    desc: 'Catch hardware glitches safely so your microcontroller does not crash.'
  },

  /* ==================== DATA STRUCTURES ==================== */
  {
    cmd: 'List',
    cat: 'Data',
    color: '#f97316',
    syntax: 'items = [v0, v1, v2]',
    example: 'leds = [1, 0, 1, 0]\nleds.append(1)\nprint(leds[0], len(leds))',
    desc: 'Ordered, mutable sequence (0-indexed). Use leds[-1] for the last item.'
  },
  {
    cmd: 'Tuple',
    cat: 'Data',
    color: '#f97316',
    syntax: 'pair = (a, b)',
    example: 'rgb = (255, 120, 0)\nr, g, b = rgb  # unpack',
    desc: 'Ordered, immutable sequence — ideal for fixed RGB colors or pin groups.'
  },
  {
    cmd: 'Dictionary',
    cat: 'Data',
    color: '#f97316',
    syntax: 'd = {"key": value}',
    example: 'cfg = {"pin": 15, "ms": 250}\nprint(cfg["pin"])',
    desc: 'Key-value lookup table — matches JSON payloads from Wi-Fi APIs.'
  },
  {
    cmd: 'Type Casting',
    cat: 'Data',
    color: '#facc15',
    syntax: 'int(x) | float(x) | str(x) | bool(x)',
    example: 'pct = int((raw / 65535) * 100)\nlabel = str(pct) + "%"',
    desc: 'Convert safely between numbers, text strings, and booleans.'
  },
  {
    cmd: 'Built-in Math',
    cat: 'Data',
    color: '#a78bfa',
    syntax: 'abs() min() max() sum() round(x, n)',
    example: 'avg = round(sum([21, 23, 25]) / 3, 1)',
    desc: 'Fast built-ins for smoothing noisy sensor readings.'
  },

  /* ==================== DIGITAL GPIO ==================== */
  {
    cmd: 'Import machine',
    cat: 'GPIO',
    color: '#10b981',
    syntax: 'from machine import Pin, PWM, ADC',
    example: 'from machine import Pin\nimport time',
    desc: 'Core MicroPython hardware module giving direct access to microcontroller pins.'
  },
  {
    cmd: 'Onboard LED',
    cat: 'GPIO',
    color: '#10b981',
    syntax: 'led = Pin("LED", Pin.OUT)',
    example: 'led = Pin("LED", Pin.OUT)\nled.on()\nled.off()\nled.toggle()',
    desc: 'Use "LED" on Pico W / Pico 2 W (or Pin(25, Pin.OUT) on classic Pico).'
  },
  {
    cmd: 'Digital Output',
    cat: 'GPIO',
    color: '#10b981',
    syntax: 'p = Pin(num, Pin.OUT, value=0)',
    example: 'red = Pin(15, Pin.OUT)\nred.value(1)  # 3.3V HIGH\nred.value(0)  # 0V LOW',
    desc: 'Drives GP0–GP28 at 3.3V logic (never exceed 3.3V or ~12 mA per pin!).'
  },
  {
    cmd: 'Button Input',
    cat: 'GPIO',
    color: '#38bdf8',
    syntax: 'Pin(num, Pin.IN, Pin.PULL_UP)',
    example: 'btn = Pin(14, Pin.IN, Pin.PULL_UP)\nif btn.value() == 0:\n    print("Pressed!")',
    desc: 'Wire button between GP14 and GND. Internal pull-up keeps idle at 1, press = 0.'
  },
  {
    cmd: 'Pull-Down Input',
    cat: 'GPIO',
    color: '#38bdf8',
    syntax: 'Pin(num, Pin.IN, Pin.PULL_DOWN)',
    example: 'pir = Pin(16, Pin.IN, Pin.PULL_DOWN)\nactive = pir.value() == 1',
    desc: 'Use with active-HIGH sensors like PIR motion detectors (wire to 3V3).'
  },
  {
    cmd: 'Pin Interrupt (IRQ)',
    cat: 'GPIO',
    color: '#10b981',
    syntax: 'pin.irq(trigger=..., handler=fn)',
    example: 'btn.irq(trigger=Pin.IRQ_FALLING,\n        handler=lambda p: led.toggle())',
    desc: 'Reacts instantly to button edges without blocking inside a loop.'
  },

  /* ==================== ANALOG: ADC & PWM ==================== */
  {
    cmd: 'ADC Read (16-bit)',
    cat: 'Analog',
    color: '#38bdf8',
    syntax: 'adc = ADC(Pin(26 | 27 | 28))\nval = adc.read_u16()',
    example: 'knob = ADC(26)\nraw = knob.read_u16()          # 0..65535\nvolts = raw * 3.3 / 65535',
    desc: 'Pico ADC pins are GP26 (ADC0), GP27 (ADC1), GP28 (ADC2). Max input: 3.3V.'
  },
  {
    cmd: 'Internal Temp Sensor',
    cat: 'Analog',
    color: '#38bdf8',
    syntax: 'ADC(4).read_u16()',
    example: 'v = ADC(4).read_u16() * 3.3 / 65535\ntemp_c = 27 - (v - 0.706) / 0.001721',
    desc: 'Reads the RP2040 / RP2350 built-in silicon temperature diode directly.'
  },
  {
    cmd: 'PWM Dimming',
    cat: 'Analog',
    color: '#14b8a6',
    syntax: 'pwm = PWM(Pin(n))\npwm.freq(hz)\npwm.duty_u16(0..65535)',
    example: 'led = PWM(Pin(15))\nled.freq(1000)\nled.duty_u16(32768)  # 50%',
    desc: 'Controls LED brightness or DC motor speed via rapid ON/OFF duty cycle.'
  },
  {
    cmd: 'Servo Control',
    cat: 'Analog',
    color: '#14b8a6',
    syntax: 'pwm.freq(50)\npwm.duty_u16(1638..8192)',
    example: 'servo = PWM(Pin(16))\nservo.freq(50)\nservo.duty_u16(4915)  # ~90°',
    desc: 'Standard hobby servos expect 50 Hz pulses (0.5 ms ≈ 0°, 2.5 ms ≈ 180°).'
  },

  /* ==================== TIMING ==================== */
  {
    cmd: 'Blocking Sleep',
    cat: 'Timing',
    color: '#a78bfa',
    syntax: 'time.sleep(s) | sleep_ms(ms) | sleep_us(us)',
    example: 'time.sleep(1.5)\ntime.sleep_ms(200)\ntime.sleep_us(50)',
    desc: 'Pauses the whole CPU for that duration — simple, best for basic scripts.'
  },
  {
    cmd: 'Non-Blocking Timer',
    cat: 'Timing',
    color: '#a78bfa',
    syntax: 't0 = time.ticks_ms()\ntime.ticks_diff(now, t0)',
    example: 'if time.ticks_diff(time.ticks_ms(), t0) >= 500:\n    t0 = time.ticks_ms()\n    led.toggle()',
    desc: 'Always use ticks_diff() instead of subtraction so wrap-around never breaks.'
  },
  {
    cmd: 'Hardware Timer',
    cat: 'Timing',
    color: '#a78bfa',
    syntax: 'Timer(period=ms, mode=..., callback=fn)',
    example: 'from machine import Timer\nTimer(freq=2, mode=Timer.PERIODIC,\n      callback=lambda t: led.toggle())',
    desc: 'Runs a callback automatically in the background at a fixed interval.'
  },

  /* ==================== BUSES: I2C, SPI, UART ==================== */
  {
    cmd: 'I2C Bus',
    cat: 'Bus',
    color: '#f97316',
    syntax: 'I2C(id, scl=Pin(n), sda=Pin(n), freq=400000)',
    example: 'from machine import I2C, Pin\ni2c = I2C(0, scl=Pin(5), sda=Pin(4))\nprint(i2c.scan())  # list addresses',
    desc: '2-wire bus for OLED screens, BME280, RTC clocks & accelerometers.'
  },
  {
    cmd: 'SPI Bus',
    cat: 'Bus',
    color: '#f97316',
    syntax: 'SPI(id, baudrate, sck=..., mosi=..., miso=...)',
    example: 'from machine import SPI, Pin\nspi = SPI(0, baudrate=10_000_000,\n          sck=Pin(2), mosi=Pin(3))',
    desc: 'Fast 4-wire bus for TFT displays, SD cards & LED matrices.'
  },
  {
    cmd: 'UART Serial',
    cat: 'Bus',
    color: '#f97316',
    syntax: 'UART(id, baudrate=115200, tx=..., rx=...)',
    example: 'from machine import UART, Pin\nu = UART(0, 115200, tx=Pin(0), rx=Pin(1))\nu.write(b"PING\\n")',
    desc: 'Asynchronous TX/RX link for GPS modules, HC-05 Bluetooth & another MCU.'
  },

  /* ==================== WI-FI & FILE I/O (PICO W / 2 W) ==================== */
  {
    cmd: 'Wi-Fi Connect',
    cat: 'Wi-Fi',
    color: '#06b6d4',
    syntax: 'wlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwlan.connect(ssid, pw)',
    example: 'import network\nwlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwlan.connect("MyWiFi", "secret")\nprint(wlan.ifconfig())',
    desc: 'Joins a 2.4 GHz network on Pico W, Pico 2 W, or ESP32-S3.'
  },
  {
    cmd: 'HTTP GET (urequests)',
    cat: 'Wi-Fi',
    color: '#06b6d4',
    syntax: 'r = urequests.get(url)\ndata = r.json(); r.close()',
    example: 'import urequests\nr = urequests.get("https://api.example.com")\nprint(r.status_code, r.text)\nr.close()',
    desc: 'Always call r.close() to free limited microcontroller RAM!'
  },
  {
    cmd: 'Save Data to Flash',
    cat: 'Data',
    color: '#2dd4bf',
    syntax: 'with open("log.txt", "a") as f:\n    f.write(line)',
    example: 'with open("temp.csv", "a") as f:\n    f.write(f"{temp_c}\\n")',
    desc: 'Logs sensor data permanently to onboard flash memory across reboots.'
  }
];

export const STARTER_PROJECTS = [
  { title: 'Traffic Light',     level: 'Level 1', color: '#22c55e', parts: '3 LEDs + 3× 330Ω resistors', goal: 'Loops + timing + Pin.OUT' },
  { title: 'Reaction Game',     level: 'Level 2', color: '#facc15', parts: '1 LED + 1 Push Button',      goal: 'Random + ticks_ms() + if/else' },
  { title: 'Smart Plant Care',  level: 'Level 3', color: '#06b6d4', parts: 'Moisture ADC + Relay Pump',  goal: 'ADC thresholds + functions' },
  { title: 'Wi-Fi Weather Box', level: 'Level 4', color: '#a78bfa', parts: 'Pico 2 W + BME280 + OLED',   goal: 'I2C + Wi-Fi + JSON' }
];
