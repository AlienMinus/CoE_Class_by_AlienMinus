export const DISTROS = {
  debian: {
    name: 'Debian / Ubuntu Family',
    family: 'DEB',
    pkg: 'apt',
    release: 'Stable / LTS',
    bestFor: 'Beginners, desktops, cloud servers & AI/ML workstations',
    install: 'sudo apt update && sudo apt install nginx',
    color: '#f97316',
    members: [
      { name: 'Ubuntu 24.04', de: 'GNOME', img: 'assets/wallpapers/ubuntu.png', style: 'dock-left', bg: 'linear-gradient(135deg,#77216f 0%,#e95420 100%)', accent: '#e95420', note: 'Most popular desktop & cloud LTS' },
      { name: 'Debian 12', de: 'GNOME / XFCE', img: 'assets/wallpapers/debian.png', style: 'top-bar', bg: 'linear-gradient(135deg,#0f172a 0%,#a80030 100%)', accent: '#d70a53', note: 'Rock-solid universal server base' },
      { name: 'Linux Mint', de: 'Cinnamon', img: 'assets/wallpapers/mint.png', style: 'taskbar', bg: 'linear-gradient(135deg,#134e4a 0%,#65a30d 100%)', accent: '#87cf3e', note: 'Windows-familiar beginner desktop' },
      { name: 'Zorin OS', de: 'GNOME Custom', img: 'assets/wallpapers/zorin.png', style: 'taskbar', bg: 'linear-gradient(135deg,#0c2c4d 0%,#15a6f0 100%)', accent: '#38bdf8', note: 'Polished macOS/Windows switcher OS' },
      { name: 'Pop!_OS', de: 'COSMIC', img: 'assets/wallpapers/popos.png', style: 'tiling', bg: 'linear-gradient(135deg,#0f2936 0%,#2aa198 100%)', accent: '#48b9c7', note: 'Auto-tiling dev & GPU workstation' },
      { name: 'elementary OS', de: 'Pantheon', img: 'assets/wallpapers/elementary.png', style: 'dock-bottom', bg: 'linear-gradient(135deg,#1e293b 0%,#38bdf8 100%)', accent: '#64baff', note: 'Clean, macOS-inspired design OS' }
    ]
  },
  security: {
    name: 'Security & Pentest',
    family: 'DEB / Arch',
    pkg: 'apt / pacman',
    release: 'Rolling Tools',
    bestFor: 'Ethical hacking, DFIR forensics, privacy & red-teaming',
    install: 'sudo apt install nmap wireshark metasploit-framework',
    color: '#22d3ee',
    members: [
      { name: 'Kali Linux', de: 'XFCE (Debian)', img: 'assets/wallpapers/kali.png', style: 'tiling', bg: 'linear-gradient(135deg,#08121f 0%,#0369a1 100%)', accent: '#38bdf8', note: 'Industry-standard pentesting & 600+ tools' },
      { name: 'Parrot OS', de: 'MATE (Debian)', img: 'assets/wallpapers/parrot.png', style: 'top-bar', bg: 'linear-gradient(135deg,#052626 0%,#06b6d4 100%)', accent: '#2dd4bf', note: 'Security + privacy + coding daily driver' },
      { name: 'Tails OS', de: 'GNOME (Tor)', img: 'assets/wallpapers/tails.png', style: 'terminal', bg: 'linear-gradient(135deg,#24103a 0%,#6d28d9 100%)', accent: '#c084fc', note: 'Live USB OS routing all traffic via Tor' },
      { name: 'BlackArch', de: 'WM (Arch)', img: 'assets/wallpapers/blackarch.png', style: 'tiling', bg: 'linear-gradient(135deg,#14080a 0%,#991b1b 100%)', accent: '#ef4444', note: 'Arch-based distro with 2,800+ sec tools' }
    ]
  },
  fedora: {
    name: 'Red Hat / Fedora / SUSE',
    family: 'RPM',
    pkg: 'dnf / zypper',
    release: '6-mo / 10-yr Enterprise',
    bestFor: 'Enterprise data centers, SELinux security & workstations',
    install: 'sudo dnf install nginx',
    color: '#ef4444',
    members: [
      { name: 'Red Hat (RHEL 9)', de: 'Cockpit / GNOME', img: 'assets/wallpapers/rhel.png', style: 'server', bg: 'linear-gradient(135deg,#1c1917 0%,#991b1b 100%)', accent: '#ee0000', note: 'Commercial enterprise 10-yr standard' },
      { name: 'Fedora 41', de: 'GNOME', img: 'assets/wallpapers/fedora.png', style: 'dock-bottom', bg: 'linear-gradient(135deg,#0c2d5c 0%,#3c6eb4 100%)', accent: '#51a2da', note: 'Leading-edge developer workstation' },
      { name: 'CentOS Stream', de: 'Server', img: 'assets/wallpapers/centos.png', style: 'server', bg: 'linear-gradient(135deg,#1a1030 0%,#7e22ce 100%)', accent: '#a855f7', note: 'Upstream rolling preview for RHEL' },
      { name: 'Rocky Linux', de: 'Server / GNOME', img: 'assets/wallpapers/rocky.png', style: 'top-bar', bg: 'linear-gradient(135deg,#062c22 0%,#10b981 100%)', accent: '#10b981', note: '1:1 RHEL-compatible community OS' },
      { name: 'AlmaLinux', de: 'Server / KDE', style: 'taskbar', bg: 'linear-gradient(135deg,#0f172a 0%,#1d4ed8 100%)', accent: '#38bdf8', note: 'Enterprise cloud & hosting clone' },
      { name: 'openSUSE', de: 'KDE / YaST', img: 'assets/wallpapers/opensuse.png', style: 'dock-left', bg: 'linear-gradient(135deg,#0c2419 0%,#65a30d 100%)', accent: '#73ba25', note: 'Rolling Tumbleweed + Btrfs snapshots' }
    ]
  },
  arch: {
    name: 'Arch Linux Family',
    family: 'Pacman',
    pkg: 'pacman / AUR',
    release: 'Rolling Release',
    bestFor: 'Power users, gaming handhelds & bleeding-edge kernels',
    install: 'sudo pacman -Syu nginx',
    color: '#06b6d4',
    members: [
      { name: 'Arch + Hyprland', de: 'Wayland Tiler', img: 'assets/wallpapers/arch.png', style: 'tiling', bg: 'linear-gradient(135deg,#08121f 0%,#0891b2 100%)', accent: '#1793d1', note: 'DIY minimal rolling distro + wiki' },
      { name: 'Manjaro', de: 'KDE Plasma', img: 'assets/wallpapers/manjaro.png', style: 'taskbar', bg: 'linear-gradient(135deg,#0b2e26 0%,#35bf5c 100%)', accent: '#35bf5c', note: 'Beginner-friendly Arch with installers' },
      { name: 'EndeavourOS', de: 'i3 / KDE', img: 'assets/wallpapers/endeavour.png', style: 'terminal', bg: 'linear-gradient(135deg,#1e1038 0%,#7c3aed 100%)', accent: '#a78bfa', note: 'Terminal-centric Arch made easy' },
      { name: 'Garuda Linux', de: 'KDE Dr460nized', img: 'assets/wallpapers/garuda.png', style: 'dock-bottom', bg: 'linear-gradient(135deg,#1f0d33 0%,#ec4899 100%)', accent: '#f472b6', note: 'Gaming-tuned Arch w/ neon Plasma UI' },
      { name: 'CachyOS', de: 'KDE / Hyprland', style: 'tiling', bg: 'linear-gradient(135deg,#062026 0%,#14b8a6 100%)', accent: '#2dd4bf', note: 'Performance-compiled Arch kernels' },
      { name: 'SteamOS 3', de: 'GameScope', style: 'console', bg: 'linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%)', accent: '#66c0f4', note: 'Immutable Arch gaming OS (Steam Deck)' }
    ]
  },
  alpine: {
    name: 'Alpine & Minimal',
    family: 'APK',
    pkg: 'apk',
    release: 'Tiny (~5 MB base)',
    bestFor: 'Docker containers, Kubernetes pods & embedded edge',
    install: 'apk add nginx',
    color: '#a78bfa',
    members: [
      { name: 'Alpine Base', de: 'BusyBox / ash', style: 'terminal', bg: 'linear-gradient(135deg,#0c1824 0%,#0d597f 100%)', accent: '#38bdf8', note: '5 MB musl + hardened container OS' },
      { name: 'Docker Runtime', de: 'OCI Node', style: 'server', bg: 'linear-gradient(135deg,#0b192c 0%,#0284c7 100%)', accent: '#0ea5e9', note: 'Default base for lean microservices' },
      { name: 'K8s Edge Pod', de: 'Headless', style: 'terminal', bg: 'linear-gradient(135deg,#1b1433 0%,#6366f1 100%)', accent: '#a78bfa', note: 'Minimal attack-surface cluster pod' },
      { name: 'postmarketOS', de: 'Phosh Mobile', style: 'dock-bottom', bg: 'linear-gradient(135deg,#07291e 0%,#009900 100%)', accent: '#22c55e', note: 'Alpine powering Linux smartphones' }
    ]
  },
  pios: {
    name: 'Raspberry Pi OS',
    family: 'DEB (Debian)',
    pkg: 'apt',
    release: 'Debian-based ARM',
    bestFor: 'Raspberry Pi SBCs, GPIO robotics, IoT & classrooms',
    install: 'sudo apt install python3-gpiozero',
    color: '#e31c58',
    members: [
      { name: 'Pi OS Bookworm', de: 'Wayfire / Labwc', img: 'assets/wallpapers/pios.png', style: 'top-bar', bg: 'linear-gradient(135deg,#2a1024 0%,#e31c58 100%)', accent: '#f43f5e', note: 'Official ARM desktop for Pi 1–5' },
      { name: 'Pi OS Lite', de: 'Headless SSH', style: 'terminal', bg: 'linear-gradient(135deg,#07110d 0%,#14532d 100%)', accent: '#22c55e', note: 'No GUI — ideal for servers & IoT' },
      { name: 'RetroPie', de: 'EmulationStation', style: 'console', bg: 'linear-gradient(135deg,#2b0d14 0%,#d97706 100%)', accent: '#fbbf24', note: 'Classic console arcade launcher' },
      { name: 'LibreELEC', de: 'Kodi Media', style: 'server', bg: 'linear-gradient(135deg,#0f172a 0%,#0284c7 100%)', accent: '#38bdf8', note: 'Just-enough OS for 4K HTPCs' }
    ]
  }
};

export const ARCH_LAYERS = [
  {
    id: 'apps',
    color: '#38bdf8',
    title: 'User Applications',
    tag: 'RING 3 · RASPBIAN USER SPACE',
    desc: 'Apps installed on Raspberry Pi OS like Thonny Python, Chromium, VS Code, Node-RED, and GPIO Zero — isolated so one crash never halts the Pi.',
    cmd: 'python3 blink_led.py',
    out: 'LED on GPIO 17 toggling every 0.5s via gpiozero'
  },
  {
    id: 'shell',
    color: '#22c55e',
    title: 'Shell & Pi Utilities',
    tag: 'BASH · LXTERMINAL · RASPI-CONFIG',
    desc: 'GNU coreutils + Raspberry Pi OS helpers (raspi-config, vcgencmd, pinout, apt) turn human commands into hardware & OS actions.',
    cmd: 'sudo raspi-config nonint get_ssh',
    out: '0   # SSH server enabled on raspberrypi.local'
  },
  {
    id: 'syscalls',
    color: '#a78bfa',
    title: 'System Calls & glibc',
    tag: 'USER ↔ KERNEL BRIDGE',
    desc: 'Strictly controlled gateway (openat, ioctl, read, write) letting Python/C scripts safely request GPIO, I2C, SPI, or file access from the kernel.',
    cmd: 'strace -e openat python3 blink_led.py',
    out: 'openat(AT_FDCWD, "/dev/gpiochip0", O_RDWR) = 3'
  },
  {
    id: 'kernel',
    color: '#f59e0b',
    title: 'Linux Kernel (rpi-2712)',
    tag: 'RING 0 · ARM64 PRIVILEGED',
    desc: 'Raspberry Pi Foundation kernel managing CPU scheduling, virtual memory, ext4/FAT32 filesystems, RP1/BCM drivers & Device Tree overlays.',
    cmd: 'uname -a',
    out: 'Linux raspberrypi 6.6.51+rpt-rpi-2712 #1 SMP aarch64 GNU/Linux'
  },
  {
    id: 'hw',
    color: '#f43f5e',
    title: 'Raspberry Pi Hardware',
    tag: 'BCM2712 · RP1 · 40-PIN GPIO',
    desc: 'Quad-core Cortex-A76 silicon, RP1 I/O southbridge, LPDDR4X RAM, microSD/NVMe storage, cameras & 40-pin header driven solely by kernel modules.',
    cmd: 'vcgencmd measure_temp',
    out: "temp=46.8'C   # Live SoC diode readout from VideoCore"
  }
];

export const FHS_DIRS = {
  '/': { desc: 'Single root of the entire Raspberry Pi OS tree — microSD, USB drives, NVMe & virtual hardware all mount beneath /.', sample: 'bin  boot  dev  etc  home  proc  tmp  usr  var' },
  '/bin': { desc: 'Essential user binaries needed to boot and rescue Raspbian (symlinked to /usr/bin on Bookworm).', sample: 'bash  ls  cp  mv  grep  python3  vcgencmd' },
  '/etc': { desc: 'Plain-text system config files — SSH, hostname, Wi-Fi/NetworkManager, cron jobs & systemd units.', sample: 'hostname  os-release  fstab  NetworkManager/  ssh/sshd_config' },
  '/home': { desc: 'Personal folder for your Pi user (/home/pi) holding Python scripts, Desktop, SSH keys & dotfiles.', sample: 'pi/welcome.txt  pi/deploy.sh  pi/app.log  pi/.bashrc' },
  '/var': { desc: 'Variable runtime data: logs, apt package cache, web roots & Home Assistant / Docker volumes.', sample: 'log/syslog  cache/apt/  www/html/  lib/docker/' },
  '/tmp': { desc: 'RAM-backed or scratch temp space readable by all users — automatically wiped on every reboot.', sample: 'gpio_lock  camera_frame.jpg  pip-build/' },
  '/dev': { desc: 'Device files representing real Pi hardware — "everything in Linux is a file".', sample: 'gpiochip0  i2c-1  spidev0.0  mmcblk0p1  nvme0n1  null' },
  '/proc': { desc: 'Virtual kernel filesystem exposing live CPU temperature, Device Tree & Pi revision info.', sample: 'cpuinfo  meminfo  device-tree/model  uptime  1/' },
  '/usr': { desc: 'Installed software, shared libraries, Python packages & Raspberry Pi OS documentation.', sample: 'bin/raspi-config  lib/aarch64-linux-gnu/  share/' }
};
