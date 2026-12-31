import { createInitialFS } from '../data/filesystem.data.js';
import { COMMANDS } from '../data/commands.data.js';
import { runPython } from '../three/python-runner.js';

/**
 * Shared client-side virtual Linux environment persisting across slides.
 */
const fsRoot = createInitialFS();
let cwd = '/home/pi';
const history = [];
let histIdx = -1;
const commandListeners = new Set();
const envVars = {
  USER: 'pi',
  HOME: '/home/pi',
  SHELL: '/bin/bash',
  HOSTNAME: 'raspberrypi',
  LANG: 'en_US.UTF-8',
  PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'
};

const COMMAND_NAMES = [
  'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'less', 'more', 'head', 'tail',
  'echo', 'printf', 'cp', 'mv', 'rm', 'chmod', 'chown', 'sudo', 'grep', 'wc',
  'find', 'tree', 'stat', 'file', 'du', 'sort', 'uniq', 'cut', 'tr', 'diff',
  'whoami', 'id', 'groups', 'uname', 'hostname', 'uptime', 'date', 'cal',
  'ps', 'htop', 'top', 'kill', 'pkill', 'systemctl', 'service', 'df', 'free',
  'ip', 'ifconfig', 'ipconfig', 'ping', 'curl', 'wget', 'ssh', 'scp', 'ss',
  'netstat', 'nslookup', 'dig', 'apt', 'apt-get', 'dnf', 'yum', 'pacman',
  'pip', 'pip3', 'man', 'which', 'whereis', 'env', 'export', 'history',
  'vcgencmd', 'pinout', 'lsusb', 'lsblk', 'lscpu', 'lspci', 'raspi-config',
  'python', 'python3', 'neofetch', 'fastfetch', 'sleep', 'exit', 'clear', 'help'
];

export function onCommandRun(fn) {
  commandListeners.add(fn);
  return () => commandListeners.delete(fn);
}

export function getFsState() {
  return { fsRoot, cwd };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function resolvePath(inputPath = '') {
  let raw = inputPath.trim();
  if (!raw || raw === '~') return '/home/pi';
  if (raw.startsWith('~/')) raw = '/home/pi/' + raw.slice(2);
  const full = raw.startsWith('/') ? raw : `${cwd}/${raw}`;
  const parts = full.split('/').filter(Boolean);
  const out = [];
  for (const p of parts) {
    if (p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return '/' + out.join('/');
}

function getNode(absPath) {
  if (absPath === '/') return fsRoot;
  const parts = absPath.split('/').filter(Boolean);
  let cur = fsRoot;
  for (const p of parts) {
    if (!cur || cur.type !== 'dir' || !cur.children[p]) return null;
    cur = cur.children[p];
  }
  return cur;
}

function getParentAndName(absPath) {
  const parts = absPath.split('/').filter(Boolean);
  const name = parts.pop();
  const parentPath = '/' + parts.join('/');
  return { parent: getNode(parentPath), name, parentPath };
}

function tokenize(str) {
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  const out = [];
  let m;
  while ((m = re.exec(str))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

function octalToPerms(oct) {
  const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
  if (!/^[0-7]{3}$/.test(oct)) return null;
  return map[+oct[0]] + map[+oct[1]] + map[+oct[2]];
}

function runSingle(rawCmd, stdin = '') {
  const tokens = tokenize(rawCmd);
  if (!tokens.length) return { out: '', err: '' };
  const [cmd, ...args] = tokens;

  switch (cmd) {
    case 'help':
      return {
        out: [
          'Raspberry Pi OS (Raspbian Bookworm) sandbox — supported commands:',
          '  Files:   pwd ls cd mkdir touch cp mv rm find tree stat file du',
          '  Text:    cat less more head tail echo grep wc sort uniq cut tr diff',
          '  Perms:   chmod chown sudo whoami id groups',
          '  System:  uname hostname uptime date cal ps htop top kill systemctl df free',
          '  Network: ip ifconfig ipconfig ping curl wget ssh scp ss netstat nslookup dig',
          '  Pkg/Doc: apt dnf yum pacman pip3 man which whereis env export history',
          '  Pi / Py: vcgencmd pinout lsusb lsblk lscpu lspci raspi-config python3 neofetch'
        ].join('\n'),
        err: ''
      };

    case 'sudo':
      if (!args.length) return { out: '', err: 'usage: sudo <command> [args...]' };
      return runSingle(rawCmd.replace(/^sudo\s+/, ''), stdin);

    case 'chown':
      if (args.length < 2) return { out: '', err: 'chown: usage: chown user:group <file>' };
      return { out: `changed ownership of '${args[args.length - 1]}' to ${args[0]}`, err: '' };

    case 'id':
      return { out: 'uid=1000(pi) gid=1000(pi) groups=1000(pi),27(sudo),997(gpio),998(i2c),999(spi)', err: '' };

    case 'groups':
      return { out: 'pi adm dialout cdrom sudo audio video plugdev users input gpio i2c spi', err: '' };

    case 'hostname':
      return { out: args.includes('-I') ? '192.168.1.42 fe80::a8c1:abff:fe50:1234' : 'raspberrypi', err: '' };

    case 'date':
      return { out: new Date().toString().replace(/\s*\(.+\)$/, ''), err: '' };

    case 'uptime':
      return { out: ' 22:28:14 up 3 days,  4:12,  1 user,  load average: 0.18, 0.24, 0.19', err: '' };

    case 'cal':
      return {
        out: [
          '    December 2026',
          'Su Mo Tu We Th Fr Sa',
          '       1  2  3  4  5',
          ' 6  7  8  9 10 11 12',
          '13 14 15 16 17 18 19',
          '20 21 22 23 24 25 26',
          '27 28 29 30 31'
        ].join('\n'),
        err: ''
      };

    case 'history':
      return { out: history.slice(0, 15).reverse().map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join('\n') || '(empty)', err: '' };

    case 'env':
      return { out: Object.entries(envVars).map(([k, v]) => `${k}=${v}`).join('\n'), err: '' };

    case 'export':
      args.forEach((a) => {
        const eq = a.indexOf('=');
        if (eq > 0) envVars[a.slice(0, eq)] = a.slice(eq + 1);
      });
      return { out: '', err: '' };

    case 'which':
    case 'whereis':
      if (!args.length) return { out: '', err: `${cmd}: missing command` };
      return { out: args.map((a) => COMMAND_NAMES.includes(a) ? `/usr/bin/${a}` : `${a} not found`).join('\n'), err: '' };

    case 'man': {
      if (!args.length) return { out: '', err: 'What manual page do you want? Try: man ls' };
      const topic = args[0];
      const hit = COMMANDS.find((c) => c.cmd.split(' ')[0] === topic || c.ex?.startsWith(topic));
      if (hit) {
        return {
          out: [
            `${topic.toUpperCase()}(1) — Raspberry Pi OS Manual`,
            `  CATEGORY: ${hit.cat}`,
            `  SYNOPSIS: ${hit.cmd}`,
            `  SUMMARY:  ${hit.desc}`,
            `  EXAMPLE:  ${hit.ex}`
          ].join('\n'),
          err: ''
        };
      }
      return { out: `${topic}(1) — available in Raspberry Pi OS sandbox (type 'help')`, err: '' };
    }

    /* ==================== NETWORKING (incl. ipconfig / ifconfig / ip) ==================== */
    case 'ipconfig':
      return {
        out: [
          'Wireless LAN adapter Wi-Fi (wlan0) — [Windows alias -> simulated on Pi 500]',
          '   IPv4 Address . . . . . . : 192.168.1.42',
          '   Subnet Mask  . . . . . . : 255.255.255.0',
          '   Default Gateway  . . . . : 192.168.1.1',
          '   IPv6 Address . . . . . . : fe80::a8c1:abff:fe50:1234',
          'Ethernet adapter eth0: Media disconnected',
          'Tip: On Linux, prefer `ip a` or `ifconfig`.'
        ].join('\n'),
        err: ''
      };

    case 'ifconfig':
      return {
        out: [
          'eth0: flags=4099<UP,BROADCAST,MULTICAST>  mtu 1500',
          '        ether 2c:cf:67:50:12:34  txqueuelen 1000  (Ethernet)',
          'wlan0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500',
          '        inet 192.168.1.42  netmask 255.255.255.0  broadcast 192.168.1.255',
          '        inet6 fe80::a8c1:abff:fe50:1234  prefixlen 64  scopeid 0x20<link>',
          '        ether 2c:cf:67:50:12:35  txqueuelen 1000  (Ethernet)',
          'lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536',
          '        inet 127.0.0.1  netmask 255.0.0.0'
        ].join('\n'),
        err: ''
      };

    case 'ip':
      if (args[0] === 'route' || args[0] === 'r') {
        return { out: 'default via 192.168.1.1 dev wlan0 proto dhcp metric 600\n192.168.1.0/24 dev wlan0 proto kernel scope link src 192.168.1.42', err: '' };
      }
      return {
        out: [
          '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN',
          '    inet 127.0.0.1/8 scope host lo',
          '2: eth0: <NO-CARRIER,BROADCAST,MULTICAST,UP> mtu 1500 state DOWN',
          '    link/ether 2c:cf:67:50:12:34 brd ff:ff:ff:ff:ff:ff',
          '3: wlan0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP',
          '    inet 192.168.1.42/24 brd 192.168.1.255 scope global dynamic wlan0',
          '    inet6 fe80::a8c1:abff:fe50:1234/64 scope link'
        ].join('\n'),
        err: ''
      };

    case 'ping': {
      const host = args.filter((a) => !a.startsWith('-') && !/^\d+$/.test(a))[0] || '1.1.1.1';
      return {
        out: [
          `PING ${host} (${host}) 56(84) bytes of data.`,
          `64 bytes from ${host}: icmp_seq=1 ttl=57 time=11.4 ms`,
          `64 bytes from ${host}: icmp_seq=2 ttl=57 time=10.8 ms`,
          `64 bytes from ${host}: icmp_seq=3 ttl=57 time=12.1 ms`,
          `--- ${host} ping statistics ---`,
          '3 packets transmitted, 3 received, 0% packet loss, rtt avg = 11.4 ms'
        ].join('\n'),
        err: ''
      };
    }

    case 'curl': {
      const url = args.find((a) => a.startsWith('http')) || 'https://example.com';
      if (args.includes('-I') || args.includes('-i')) {
        return {
          out: `HTTP/2 200\ncontent-type: text/html; charset=UTF-8\nserver: simulated-pi500\ncache-control: max-age=3600\n# fetched ${url}`,
          err: ''
        };
      }
      return { out: `<!doctype html><title>${url}</title><h1>200 OK (simulated fetch)</h1>`, err: '' };
    }

    case 'wget':
      return { out: `--2026-12-29 22:28:14--  ${args[0] || 'https://example.com/file'}\nHTTP request sent, awaiting response... 200 OK (simulated)`, err: '' };

    case 'ssh':
      return { out: `Simulated SSH session -> ${args[0] || 'pi@raspberrypi.local'} (already on raspberrypi sandbox!)`, err: '' };

    case 'scp':
      return { out: `scp: simulated encrypted transfer complete (${args.join(' -> ')})`, err: '' };

    case 'ss':
    case 'netstat':
      return {
        out: [
          'Proto Recv-Q Send-Q Local Address     Foreign Address   State',
          'tcp        0      0 0.0.0.0:22        0.0.0.0:*         LISTEN (sshd)',
          'tcp        0      0 127.0.0.1:8000    0.0.0.0:*         LISTEN (python3)',
          'udp        0      0 0.0.0.0:5353      0.0.0.0:*         mdns (avahi)'
        ].join('\n'),
        err: ''
      };

    case 'nslookup':
    case 'dig': {
      const domain = args.find((a) => !a.startsWith('-')) || 'raspberrypi.com';
      return { out: `Server:  192.168.1.1\nName:    ${domain}\nAddress: 93.93.135.117 (simulated DNS)`, err: '' };
    }

    /* ==================== PROCESSES & SYSTEM ==================== */
    case 'htop':
    case 'top':
      return {
        out: [
          '  CPU[|||||       24.2%]   Tasks: 118, 2 running',
          '  Mem[||||        2.1G/8.0G]  Swp[0.0G/2.0G]  Temp: 46.8°C',
          '  PID USER    CPU%  MEM%  COMMAND',
          ' 1188 pi      14.5  11.6  chromium',
          '  640 pi       6.2   4.8  wayfire',
          ' 1205 pi       3.1   4.2  thonny',
          '  892 root     1.8   1.2  pigpiod'
        ].join('\n'),
        err: ''
      };

    case 'kill':
    case 'pkill':
      return { out: args.length ? `Sent termination signal to ${args[args.length - 1]} (simulated)` : '', err: args.length ? '' : `${cmd}: missing PID or name` };

    case 'systemctl':
    case 'service': {
      const action = args[0] || 'status';
      const svc = args[1] || 'ssh';
      return {
        out: [
          `● ${svc}.service - Simulated systemd unit (${action})`,
          '     Loaded: loaded (/lib/systemd/system/' + svc + '.service; enabled)',
          '     Active: active (running) since Tue 2026-12-29 18:16:04 IST',
          '   Main PID: 412 (' + svc + ')'
        ].join('\n'),
        err: ''
      };
    }

    case 'lsusb':
      return {
        out: [
          'Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub',
          'Bus 001 Device 002: ID 2e8a:0005 Raspberry Pi 500 Internal Keyboard',
          'Bus 001 Device 003: ID 093a:2510 Official Raspberry Pi Mouse',
          'Bus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub'
        ].join('\n'),
        err: ''
      };

    case 'lsblk':
      return {
        out: [
          'NAME        MAJ:MIN RM   SIZE RO TYPE MOUNTPOINTS',
          'mmcblk0     179:0    0  64.0G  0 disk',
          '├─mmcblk0p1 179:1    0   512M  0 part /boot/firmware',
          '└─mmcblk0p2 179:2    0  63.5G  0 part /'
        ].join('\n'),
        err: ''
      };

    case 'lscpu':
      return {
        out: [
          'Architecture:        aarch64',
          'Model name:          Cortex-A76 (BCM2712)',
          'CPU(s):              4 @ 2.4 GHz',
          'L2 cache:            2 MiB (4x 512 KiB)'
        ].join('\n'),
        err: ''
      };

    case 'lspci':
      return { out: '0000:01:00.0 PCI bridge: Raspberry Pi Ltd RP1 PCIe 2.0 South Bridge', err: '' };

    case 'raspi-config':
      return { out: 'Simulated raspi-config: SSH=enabled  I2C=enabled  SPI=enabled  VNC=disabled  Locale=en_US.UTF-8', err: '' };

    case 'neofetch':
    case 'fastfetch':
      return {
        out: [
          '   .~~.   .~~.      pi@raspberrypi',
          '  \'. \'.___.\' .\'     --------------',
          '   .~ .~~~..~.      OS: Raspberry Pi OS (Debian 12 bookworm) aarch64',
          '  : .~\'~\'.~.~ :     Host: Raspberry Pi 500 Rev 1.0',
          ' ~ (   ) (   ) ~    Kernel: 6.6.51+rpt-rpi-2712',
          ' ( : \'~\'.~\'~\' : )   CPU: BCM2712 (4) @ 2.4GHz',
          '  \'~ .~~~. .~\'      Memory: 2.1GiB / 8.0GiB',
          '      \'~~~\'         Temp: 46.8°C'
        ].join('\n'),
        err: ''
      };

    /* ==================== PACKAGES ==================== */
    case 'apt':
    case 'apt-get':
    case 'dnf':
    case 'yum':
    case 'pacman':
    case 'pip':
    case 'pip3':
      if (args[0] === 'update' || args[0] === '-Syu') {
        return { out: 'Hit:1 http://deb.debian.org/debian bookworm InRelease\nReading package lists... Done\nAll packages are up to date (simulated).', err: '' };
      }
      return { out: `${cmd} ${args.join(' ')}\nReading package lists... Done (simulated — no real network install)`, err: '' };

    /* ==================== PYTHON EXECUTION ==================== */
    case 'python':
    case 'python3': {
      let src = '';
      if (args[0] === '-c' && args[1]) src = args[1];
      else if (args[0]) {
        const node = getNode(resolvePath(args[0]));
        if (!node || node.type !== 'file') return { out: '', err: `python3: can't open file '${args[0]}': No such file or directory` };
        src = node.content || '';
      } else {
        return { out: 'Python 3.11.2 (use Thonny IDE or: python3 blink_pi500.py | python3 -c "print(2+2)")', err: '' };
      }
      const res = runPython(src, {
        getTemp: () => 46.8,
        getCwd: () => cwd,
        listDir: (p) => {
          const n = getNode(resolvePath(p === '.' ? cwd : p));
          return n?.children ? Object.keys(n.children).sort() : [];
        }
      });
      return { out: res.stdout.join('\n'), err: res.errors.join('\n') };
    }

    case 'sleep':
      return { out: '', err: '' };

    case 'exit':
      return { out: '(sandbox session active — cannot close tab)', err: '' };

    /* ==================== EXTRA TEXT & FILE TOOLS ==================== */
    case 'less':
    case 'more': {
      const f = args.find((a) => !a.startsWith('-'));
      if (!f) return { out: stdin, err: '' };
      const node = getNode(resolvePath(f));
      if (!node || node.type === 'dir') return { out: '', err: `${cmd}: ${f}: cannot read` };
      return { out: (node.content || '').replace(/\n$/, ''), err: '' };
    }

    case 'head':
    case 'tail': {
      const nIdx = args.indexOf('-n');
      const n = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) || 10 : 10;
      const file = args.find((a, idx) => !a.startsWith('-') && idx !== nIdx + 1);
      let text = stdin;
      if (file) {
        const node = getNode(resolvePath(file));
        if (!node || node.type === 'dir') return { out: '', err: `${cmd}: cannot open '${file}'` };
        text = node.content || '';
      }
      const lines = text.replace(/\n$/, '').split('\n');
      return { out: (cmd === 'head' ? lines.slice(0, n) : lines.slice(-n)).join('\n'), err: '' };
    }

    case 'sort': {
      let text = stdin;
      const f = args.find((a) => !a.startsWith('-'));
      if (f) { const n = getNode(resolvePath(f)); text = n?.content || ''; }
      const lines = text.split('\n').filter(Boolean).sort();
      if (args.includes('-r')) lines.reverse();
      return { out: lines.join('\n'), err: '' };
    }

    case 'uniq': {
      const lines = stdin.split('\n').filter(Boolean);
      return { out: lines.filter((l, i) => i === 0 || l !== lines[i - 1]).join('\n'), err: '' };
    }

    case 'tree': {
      const start = resolvePath(args[0] || cwd);
      const root = getNode(start);
      if (!root || root.type !== 'dir') return { out: '', err: `tree: ${args[0] || start}: not a directory` };
      const out = [start];
      const walkTree = (node, pref) => {
        const keys = Object.keys(node.children || {}).sort();
        keys.forEach((k, i) => {
          const last = i === keys.length - 1;
          out.push(`${pref}${last ? '└── ' : '├── '}${k}`);
          if (node.children[k].type === 'dir' && out.length < 40) {
            walkTree(node.children[k], pref + (last ? '    ' : '│   '));
          }
        });
      };
      walkTree(root, '');
      return { out: out.join('\n'), err: '' };
    }

    case 'stat':
    case 'file': {
      const f = args.find((a) => !a.startsWith('-'));
      if (!f) return { out: '', err: `${cmd}: missing operand` };
      const node = getNode(resolvePath(f));
      if (!node) return { out: '', err: `${cmd}: cannot stat '${f}': No such file or directory` };
      if (cmd === 'file') return { out: `${f}: ${node.type === 'dir' ? 'directory' : f.endsWith('.py') ? 'Python script text' : 'ASCII text'}`, err: '' };
      return { out: `  File: ${f}\n  Type: ${node.type}\n  Size: ${node.type === 'dir' ? 4096 : (node.content || '').length}\n  Mode: ${node.perms}`, err: '' };
    }

    case 'du':
      return { out: '4.0K\t.\n12K\t./home/pi\n18G\t/ (total simulated)', err: '' };

    case 'pwd':
      return { out: cwd, err: '' };

    case 'whoami':
      return { out: 'pi', err: '' };

    case 'uname':
      return { out: args.includes('-a') ? 'Linux raspberrypi 6.6.51+rpt-rpi-2712 #1 SMP aarch64 GNU/Linux' : 'Linux', err: '' };

    case 'vcgencmd':
      return {
        out: args[0] === 'measure_volts' ? 'volt=0.8750V' : args[0] === 'get_throttled' ? 'throttled=0x0' : "temp=46.8'C",
        err: ''
      };

    case 'pinout':
      return {
        out: [
          'Raspberry Pi 5 — 40-Pin Header (top 6 rows):',
          '   3V3 (1) (2) 5V        |  GPIO17 (11) (12) GPIO18',
          ' GPIO2 (3) (4) 5V        |  GPIO27 (13) (14) GND',
          ' GPIO3 (5) (6) GND       |  GPIO22 (15) (16) GPIO23',
          ' GPIO4 (7) (8) GPIO14    |     3V3 (17) (18) GPIO24',
          '   GND (9)(10) GPIO15    |  GPIO10 (19) (20) GND'
        ].join('\n'),
        err: ''
      };

    case 'ps':
      return {
        out: [
          '  PID TTY      TIME CMD',
          '    1 ?    00:00:02 systemd',
          '  412 ?    00:00:01 sshd',
          '  640 ?    00:00:09 wayfire',
          '  892 ?    00:00:05 pigpiod',
          ' 1042 pts0 00:00:00 bash'
        ].join('\n'),
        err: ''
      };

    case 'df':
      return { out: 'Filesystem  Size  Used Avail Use% Mounted on\n/dev/sda1    64G   18G   46G  29% /', err: '' };

    case 'free':
      return { out: '              total  used  free\nMem:          8.0Gi 2.1Gi 5.9Gi\nSwap:         2.0Gi 0.0Gi 2.0Gi', err: '' };

    case 'ls': {
      const flags = args.filter((a) => a.startsWith('-')).join('');
      const showAll = flags.includes('a');
      const longFmt = flags.includes('l');
      const targetArg = args.find((a) => !a.startsWith('-'));
      const abs = resolvePath(targetArg || cwd);
      const node = getNode(abs);
      if (!node) return { out: '', err: `ls: cannot access '${targetArg || abs}': No such file or directory` };
      if (node.type === 'file') return { out: longFmt ? `-${node.perms} pi ${abs.split('/').pop()}` : abs.split('/').pop(), err: '' };

      let names = Object.keys(node.children).sort();
      if (!showAll) names = names.filter((n) => !n.startsWith('.'));
      if (showAll && longFmt) names = ['.', '..', ...names];

      if (!longFmt) {
        return {
          out: names.map((n) => {
            const child = node.children[n];
            if (!child) return n;
            if (child.type === 'dir') return `<span class="term-dir">${escapeHtml(n)}/</span>`;
            if (child.perms?.includes('x')) return `<span class="term-exec">${escapeHtml(n)}*</span>`;
            return escapeHtml(n);
          }).join('  '),
          err: '',
          isHtml: true
        };
      }
      const lines = names.map((n) => {
        if (n === '.' || n === '..') return `drwxr-xr-x pi  4096 <span class="term-dir">${n}</span>`;
        const c = node.children[n];
        const prefix = c.type === 'dir' ? 'd' : '-';
        const size = c.type === 'dir' ? '4096' : String((c.content || '').length).padStart(4, ' ');
        const disp = c.type === 'dir' ? `<span class="term-dir">${escapeHtml(n)}/</span>` : c.perms?.includes('x') ? `<span class="term-exec">${escapeHtml(n)}*</span>` : escapeHtml(n);
        return `${prefix}${c.perms || 'rw-r--r--'} pi ${size} ${disp}`;
      });
      return { out: lines.join('\n'), err: '', isHtml: true };
    }

    case 'cd': {
      const target = resolvePath(args[0] || '~');
      const node = getNode(target);
      if (!node) return { out: '', err: `cd: ${args[0]}: No such file or directory` };
      if (node.type !== 'dir') return { out: '', err: `cd: ${args[0]}: Not a directory` };
      cwd = target;
      return { out: '', err: '' };
    }

    case 'mkdir': {
      const targets = args.filter((a) => !a.startsWith('-'));
      const pFlag = args.includes('-p');
      if (!targets.length) return { out: '', err: 'mkdir: missing operand' };
      for (const t of targets) {
        const abs = resolvePath(t);
        if (pFlag) {
          const parts = abs.split('/').filter(Boolean);
          let cur = fsRoot;
          for (const p of parts) {
            if (!cur.children[p]) cur.children[p] = { type: 'dir', perms: 'rwxr-xr-x', children: {} };
            cur = cur.children[p];
          }
        } else {
          const { parent, name } = getParentAndName(abs);
          if (!parent || parent.type !== 'dir') return { out: '', err: `mkdir: cannot create '${t}': Parent not found` };
          if (parent.children[name]) return { out: '', err: `mkdir: cannot create '${t}': File exists` };
          parent.children[name] = { type: 'dir', perms: 'rwxr-xr-x', children: {} };
        }
      }
      return { out: '', err: '' };
    }

    case 'touch': {
      if (!args.length) return { out: '', err: 'touch: missing file operand' };
      for (const t of args) {
        const abs = resolvePath(t);
        const { parent, name } = getParentAndName(abs);
        if (!parent || parent.type !== 'dir') return { out: '', err: `touch: cannot touch '${t}'` };
        if (!parent.children[name]) parent.children[name] = { type: 'file', perms: 'rw-r--r--', content: '' };
      }
      return { out: '', err: '' };
    }

    case 'cat': {
      if (!args.length) return { out: stdin, err: '' };
      const node = getNode(resolvePath(args[0]));
      if (!node) return { out: '', err: `cat: ${args[0]}: No such file or directory` };
      if (node.type === 'dir') return { out: '', err: `cat: ${args[0]}: Is a directory` };
      return { out: (node.content || '').replace(/\n$/, ''), err: '' };
    }

    case 'echo':
      return { out: args.join(' '), err: '' };

    case 'cp':
    case 'mv': {
      const files = args.filter((a) => !a.startsWith('-'));
      if (files.length < 2) return { out: '', err: `${cmd}: missing destination operand` };
      const srcAbs = resolvePath(files[0]);
      const dstAbs = resolvePath(files[1]);
      const srcInfo = getParentAndName(srcAbs);
      const srcNode = getNode(srcAbs);
      if (!srcNode) return { out: '', err: `${cmd}: cannot stat '${files[0]}': No such file or directory` };
      const dstNode = getNode(dstAbs);
      if (dstNode && dstNode.type === 'dir') {
        dstNode.children[srcInfo.name] = JSON.parse(JSON.stringify(srcNode));
      } else {
        const dstInfo = getParentAndName(dstAbs);
        if (!dstInfo.parent) return { out: '', err: `${cmd}: destination directory not found` };
        dstInfo.parent.children[dstInfo.name] = JSON.parse(JSON.stringify(srcNode));
      }
      if (cmd === 'mv') delete srcInfo.parent.children[srcInfo.name];
      return { out: '', err: '' };
    }

    case 'rm': {
      const recursive = args.some((a) => a.startsWith('-') && a.includes('r'));
      const targets = args.filter((a) => !a.startsWith('-'));
      if (!targets.length) return { out: '', err: 'rm: missing operand' };
      for (const t of targets) {
        const abs = resolvePath(t);
        if (abs === '/' || abs === '/home' || abs === '/home/pi') return { out: '', err: 'rm: protected path in sandbox!' };
        const { parent, name } = getParentAndName(abs);
        const node = parent?.children?.[name];
        if (!node) return { out: '', err: `rm: cannot remove '${t}': No such file or directory` };
        if (node.type === 'dir' && !recursive) return { out: '', err: `rm: cannot remove '${t}': Is a directory (use -r)` };
        delete parent.children[name];
      }
      return { out: '', err: '' };
    }

    case 'chmod': {
      if (args.length < 2) return { out: '', err: 'chmod: usage: chmod <mode> <file>' };
      const [mode, target] = args;
      const node = getNode(resolvePath(target));
      if (!node) return { out: '', err: `chmod: cannot access '${target}': No such file or directory` };
      if (mode === '+x') node.perms = 'rwxr-xr-x';
      else if (mode === '-x') node.perms = 'rw-r--r--';
      else {
        const conv = octalToPerms(mode);
        if (!conv) return { out: '', err: `chmod: invalid mode '${mode}'` };
        node.perms = conv;
      }
      return { out: '', err: '' };
    }

    case 'grep': {
      const ignoreCase = args.includes('-i');
      const rest = args.filter((a) => !a.startsWith('-'));
      const pattern = rest[0] || '';
      if (!pattern) return { out: '', err: 'grep: missing pattern' };
      let text = stdin;
      if (rest[1]) {
        const node = getNode(resolvePath(rest[1]));
        if (!node || node.type === 'dir') return { out: '', err: `grep: ${rest[1]}: cannot read` };
        text = node.content || '';
      }
      const rx = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ignoreCase ? 'i' : '');
      const matches = text.split('\n').filter((l) => l && rx.test(l));
      return { out: matches.join('\n'), err: '' };
    }

    case 'wc': {
      let text = stdin;
      const file = args.find((a) => !a.startsWith('-'));
      if (file) {
        const node = getNode(resolvePath(file));
        if (!node) return { out: '', err: `wc: ${file}: No such file or directory` };
        text = node.content || '';
      }
      const lines = text.trim() ? text.trim().split('\n').length : 0;
      return { out: `${lines}`, err: '' };
    }

    case 'find': {
      const start = resolvePath(args[0] || cwd);
      const startNode = getNode(start);
      if (!startNode) return { out: '', err: `find: '${args[0]}': No such file or directory` };
      const out = [];
      function walk(node, path) {
        out.push(path);
        if (node.type === 'dir') {
          Object.keys(node.children).sort().forEach((k) => {
            walk(node.children[k], path === '/' ? `/${k}` : `${path}/${k}`);
          });
        }
      }
      walk(startNode, start);
      return { out: out.slice(0, 40).join('\n'), err: '' };
    }

    default:
      return { out: '', err: `${cmd}: command not found (type 'help')` };
  }
}

export function executeCommandLine(rawInput) {
  const trimmed = rawInput.trim();
  if (!trimmed) return { out: '', err: '' };

  if (trimmed === 'clear') return { clear: true };

  // Handle simple output redirect > or >>
  let redirectFile = null;
  let append = false;
  let pipelineStr = trimmed;
  const redirMatch = trimmed.match(/^(.*?)\s*(>>|>)\s*(\S+)\s*$/);
  if (redirMatch) {
    pipelineStr = redirMatch[1];
    append = redirMatch[2] === '>>';
    redirectFile = redirMatch[3];
  }

  // Handle simple | pipelines
  const stages = pipelineStr.split('|').map((s) => s.trim()).filter(Boolean);
  let lastRes = { out: '', err: '', isHtml: false };
  for (const stage of stages) {
    lastRes = runSingle(stage, lastRes.out || '');
    if (lastRes.err) break;
  }

  if (redirectFile && !lastRes.err) {
    const abs = resolvePath(redirectFile);
    const { parent, name } = getParentAndName(abs);
    if (!parent || parent.type !== 'dir') {
      lastRes = { out: '', err: `bash: ${redirectFile}: No such directory` };
    } else {
      const existing = parent.children[name]?.content || '';
      const val = append ? existing + lastRes.out + '\n' : lastRes.out + '\n';
      parent.children[name] = { type: 'file', perms: parent.children[name]?.perms || 'rw-r--r--', content: val };
      lastRes = { out: '', err: '' };
    }
  }

  commandListeners.forEach((fn) => fn(trimmed, { fsRoot, cwd, result: lastRes }));
  return lastRes;
}

export function mountTerminal(containerEl) {
  const screen = containerEl.querySelector('.term-screen');
  const input = containerEl.querySelector('.term-input');
  const promptLabel = containerEl.querySelector('.term-live-prompt');
  if (!screen || !input) return;

  const shortCwd = () => (cwd === '/home/pi' ? '~' : cwd.replace('/home/pi', '~'));
  const syncPrompt = () => {
    if (promptLabel) promptLabel.innerHTML = `<span class="term-prompt">pi@raspberrypi</span>:<span class="term-path">${shortCwd()}</span>$`;
  };

  const printLine = (html, cls = '') => {
    const div = document.createElement('div');
    div.className = `term-line ${cls}`;
    div.innerHTML = html;
    screen.appendChild(div);
    screen.scrollTop = screen.scrollHeight;
  };

  function submit(cmdText) {
    const val = cmdText.trim();
    if (!val) return;
    history.unshift(val);
    histIdx = -1;
    printLine(`<span class="term-prompt">pi@raspberrypi</span>:<span class="term-path">${shortCwd()}</span>$ ${escapeHtml(val)}`);

    const res = executeCommandLine(val);
    if (res.clear) {
      screen.innerHTML = '';
    } else {
      if (res.out) printLine(res.isHtml ? res.out : escapeHtml(res.out));
      if (res.err) printLine(escapeHtml(res.err), 'term-err');
    }
    syncPrompt();
  }

  syncPrompt();
  if (!screen.children.length) {
    printLine('<span class="term-muted">Connected to <strong style="color:#fb7185">Raspberry Pi OS</strong> (Raspbian). Type <strong style="color:#22c55e">help</strong>, <strong style="color:#22c55e">vcgencmd</strong>, or <strong style="color:#22c55e">pinout</strong>.</span>');
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const v = input.value;
      input.value = '';
      submit(v);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        histIdx++;
        input.value = history[histIdx];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx > 0) { histIdx--; input.value = history[histIdx]; }
      else { histIdx = -1; input.value = ''; }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.value.split(/\s+/);
      const last = parts[parts.length - 1];
      if (parts.length === 1) {
        const hit = COMMAND_NAMES.find((c) => c.startsWith(last));
        if (hit) input.value = hit;
      } else {
        const dirNode = getNode(cwd);
        if (dirNode?.children) {
          const hit = Object.keys(dirNode.children).find((n) => n.startsWith(last));
          if (hit) {
            parts[parts.length - 1] = hit;
            input.value = parts.join(' ');
          }
        }
      }
    }
  });

  // Wire quick-run suggestion chips inside this terminal window
  containerEl.querySelectorAll('[data-run-cmd]').forEach((chip) => {
    chip.addEventListener('click', () => {
      submit(chip.getAttribute('data-run-cmd'));
      input.focus();
    });
  });

  return { submit };
}
