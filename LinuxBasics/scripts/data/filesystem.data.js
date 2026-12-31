/**
 * Virtual Raspberry Pi OS (Raspbian Bookworm) filesystem shared across all terminal slides.
 */
export function createInitialFS() {
  return {
    type: 'dir',
    perms: 'rwxr-xr-x',
    children: {
      boot: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          firmware: {
            type: 'dir', perms: 'rwxr-xr-x',
            children: {
              'config.txt': {
                type: 'file', perms: 'rw-r--r--',
                content: 'arm_64bit=1\ndtparam=i2c_arm=on\ndtparam=spi=on\ndtparam=audio=on\ncamera_auto_detect=1\n'
              }
            }
          }
        }
      },
      bin: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          ls: { type: 'file', perms: 'rwxr-xr-x', content: '[ARM64 binary]' },
          cat: { type: 'file', perms: 'rwxr-xr-x', content: '[ARM64 binary]' },
          grep: { type: 'file', perms: 'rwxr-xr-x', content: '[ARM64 binary]' },
          vcgencmd: { type: 'file', perms: 'rwxr-xr-x', content: '[Pi firmware tool]' }
        }
      },
      etc: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          hostname: { type: 'file', perms: 'rw-r--r--', content: 'raspberrypi\n' },
          'os-release': {
            type: 'file', perms: 'rw-r--r--',
            content: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Raspberry Pi OS"\nID=raspbian\nVERSION_ID="12"\n'
          },
          hosts: { type: 'file', perms: 'rw-r--r--', content: '127.0.0.1 localhost\n127.0.1.1 raspberrypi\n' }
        }
      },
      home: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          pi: {
            type: 'dir', perms: 'rwxr-xr-x',
            children: {
              'welcome.txt': {
                type: 'file', perms: 'rw-r--r--',
                content: 'Welcome to Raspberry Pi OS (Raspbian Bookworm) sandbox!\nTry: vcgencmd measure_temp, pinout, cat /boot/firmware/config.txt\n'
              },
              'app.log': {
                type: 'file', perms: 'rw-r--r--',
                content: [
                  '2026-12-29 10:01:02 INFO  pigpiod started on Raspberry Pi 5',
                  '2026-12-29 10:01:14 INFO  I2C bus /dev/i2c-1 ready',
                  '2026-12-29 10:02:09 WARN  SoC temp reached 68.4C',
                  '2026-12-29 10:03:22 ERROR Sensor timeout on GPIO 17',
                  '2026-12-29 10:04:01 INFO  Active cooler fan ramped to 60%',
                  '2026-12-29 10:05:17 ERROR NVMe /var usage exceeded 90%'
                ].join('\n') + '\n'
              },
              'deploy.sh': {
                type: 'file', perms: 'rw-r--r--',
                content: '#!/bin/bash\necho "Deploying GPIO service on Raspberry Pi..."\nvcgencmd measure_temp\n'
              },
              'blink_pi500.py': {
                type: 'file', perms: 'rw-r--r--',
                content: [
                  '# Blink an LED wired to GPIO 17 on Pi 500',
                  'from gpiozero import LED',
                  '',
                  'led = LED(17)',
                  'print("Starting GPIO 17 blink loop...")',
                  'for cycle in range(1, 5):',
                  '    led.on()',
                  '    print(f"Cycle {cycle}: LED -> HIGH (3.3V)")',
                  '    led.off()',
                  'led.on()',
                  'print("Done! LED stays ON.")'
                ].join('\n')
              },
              'temp_watch.py': {
                type: 'file', perms: 'rw-r--r--',
                content: [
                  '# Live BCM2712 SoC temperature monitor',
                  'import subprocess',
                  'import math',
                  '',
                  'def read_temp():',
                  '    out = subprocess.check_output(["vcgencmd", "measure_temp"])',
                  '    return out.decode().strip()',
                  '',
                  'print("Pi 500 Thermal Telemetry:")',
                  'print(f"  SoC -> {read_temp()}")',
                  'print(f"  sqrt(144) = {int(math.sqrt(144))}")'
                ].join('\n')
              },
              '.bashrc': {
                type: 'file', perms: 'rw-r--r--',
                content: 'export PS1="pi@raspberrypi:\\w$ "\nalias ll="ls -la"\n'
              }
            }
          }
        }
      },
      var: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          log: {
            type: 'dir', perms: 'rwxr-xr-x',
            children: {
              'syslog': { type: 'file', perms: 'rw-r-----', content: 'kernel: Linux version 6.6.51+rpt-rpi-2712 (aarch64)\nsystemd[1]: Started OpenSSH server on raspberrypi.\n' }
            }
          }
        }
      },
      tmp: { type: 'dir', perms: 'rwxrwxrwt', children: {} },
      dev: {
        type: 'dir', perms: 'rwxr-xr-x',
        children: {
          null: { type: 'file', perms: 'rw-rw-rw-', content: '' },
          gpiochip0: { type: 'file', perms: 'rw-rw----', content: '[RP1 GPIO controller]' },
          'i2c-1': { type: 'file', perms: 'rw-rw----', content: '[I2C serial bus]' },
          nvme0n1: { type: 'file', perms: 'rw-rw----', content: '[NVMe SSD]' }
        }
      },
      proc: {
        type: 'dir', perms: 'r-xr-xr-x',
        children: {
          cpuinfo: { type: 'file', perms: 'r--r--r--', content: 'Hardware   : BCM2712 (Cortex-A76)\nModel      : Raspberry Pi 5 Model B\n' },
          meminfo: { type: 'file', perms: 'r--r--r--', content: 'MemTotal:  8192000 kB\nMemFree:   5412000 kB\n' }
        }
      }
    }
  };
}
