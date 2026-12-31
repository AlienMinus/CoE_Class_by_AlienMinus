export const FLOWCHARTS = {
  traffic: {
    name: 'Traffic Light',
    steps: [
      { type: 'pill',    text: 'START (Power On)' },
      { type: 'box',     text: 'RED = ON, wait 3s' },
      { type: 'box',     text: 'YELLOW = ON, wait 1s' },
      { type: 'box',     text: 'GREEN = ON, wait 3s' },
      { type: 'diamond', text: 'Forever? -> Repeat loop' }
    ],
    pseudo: [
      'REPEAT FOREVER:',
      '  Turn RED light ON for 3 sec',
      '  Turn YELLOW light ON for 1 sec',
      '  Turn GREEN light ON for 3 sec'
    ],
    code: [
      'while True:',
      '    red.on();    time.sleep(3)',
      '    yellow.on(); time.sleep(1)',
      '    green.on();  time.sleep(3)'
    ]
  },
  lamp: {
    name: 'Smart Night Lamp',
    steps: [
      { type: 'pill',    text: 'START (Sensor Loop)' },
      { type: 'box',     text: 'Read light sensor (ADC)' },
      { type: 'diamond', text: 'Is room dark (< 30%)?' },
      { type: 'box',     text: 'YES -> Turn LAMP ON' },
      { type: 'box',     text: 'NO  -> Turn LAMP OFF' }
    ],
    pseudo: [
      'READ light level from sensor',
      'IF light < 30% THEN',
      '  Turn Lamp ON',
      'ELSE',
      '  Turn Lamp OFF'
    ],
    code: [
      'while True:',
      '    light = ldr.read_u16()',
      '    if light < 20000:',
      '        lamp.on()',
      '    else: lamp.off()'
    ]
  },
  alarm: {
    name: 'Door Open Alarm',
    steps: [
      { type: 'pill',    text: 'START (Watch Pin 14)' },
      { type: 'box',     text: 'Read door switch value' },
      { type: 'diamond', text: 'Door OPEN (value == 0)?' },
      { type: 'box',     text: 'Beep buzzer + flash RED' },
      { type: 'box',     text: 'Stay silent (ARMED)' }
    ],
    pseudo: [
      'CHECK magnetic door switch',
      'IF switch == OPEN THEN',
      '  Sound Buzzer & Blink LED',
      'ELSE',
      '  Keep LED solid green'
    ],
    code: [
      'while True:',
      '    if door.value() == 0:',
      '        buzzer.on(); red.toggle()',
      '    else:',
      '        buzzer.off(); green.on()'
    ]
  }
};

export const LAB_SCRIPTS = {
  blink: `# Mission 1: Blink Pico onboard LED + GP15
from machine import Pin
import time

onboard = Pin("LED", Pin.OUT)
green = Pin(15, Pin.OUT)

for i in range(4):
    onboard.on()
    green.on()
    print(f"Blink {i + 1}: LEDs HIGH")
    time.sleep_ms(250)
    onboard.off()
    green.off()
onboard.on()
print("Done! Onboard LED stays ON.")`,

  button: `# Mission 2: Read push button on GP14
from machine import Pin

btn = Pin(14, Pin.IN, Pin.PULL_UP)
amber = Pin(16, Pin.OUT)
red = Pin(17, Pin.OUT)

if btn.value() == 0:
    print("Button PRESSED! Turning amber ON")
    amber.on()
    red.off()
else:
    print("Button released. Red standby ON")
    amber.off()
    red.on()`,

  pwm: `# Mission 3: Read Potentiometer ADC(26) -> PWM(15)
from machine import ADC, PWM, Pin

knob = ADC(26)
led = PWM(Pin(15))
led.freq(1000)

raw = knob.read_u16()
pct = round((raw / 65535) * 100)
led.duty_u16(raw)
print(f"ADC raw = {raw}")
print(f"Brightness = {pct}%")
if pct > 70:
    print("HIGH brightness mode!")`,

  traffic: `# Mission 4: 3-LED Traffic Light Cycle
from machine import Pin

red = Pin(17, Pin.OUT)
amber = Pin(16, Pin.OUT)
green = Pin(15, Pin.OUT)

states = [("RED", 1, 0, 0), ("AMBER", 0, 1, 0), ("GREEN", 0, 0, 1)]
for name, r, a, g in states:
    red.value(r)
    amber.value(a)
    green.value(g)
    print(f"Signal -> {name}")
print("Cycle finished!")`
};
