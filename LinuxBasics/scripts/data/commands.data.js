export const COMMANDS = [
  { cmd: 'pwd', cat: 'Files', color: '#22c55e', desc: 'Print current working directory path', ex: 'pwd' },
  { cmd: 'ls -la', cat: 'Files', color: '#22c55e', desc: 'List all files including hidden dotfiles with permissions & sizes', ex: 'ls -la /etc' },
  { cmd: 'cd <dir>', cat: 'Files', color: '#22c55e', desc: 'Change directory (~ = home, .. = parent, - = previous)', ex: 'cd /var/log' },
  { cmd: 'mkdir -p <path>', cat: 'Files', color: '#22c55e', desc: 'Create directory and any missing parent folders', ex: 'mkdir -p projects/web' },
  { cmd: 'touch <file>', cat: 'Files', color: '#22c55e', desc: 'Create empty file or update modified timestamp', ex: 'touch notes.txt' },
  { cmd: 'cp -r <src> <dst>', cat: 'Files', color: '#22c55e', desc: 'Copy files or entire folders recursively', ex: 'cp -r src/ backup/' },
  { cmd: 'mv <src> <dst>', cat: 'Files', color: '#22c55e', desc: 'Move or rename files and directories', ex: 'mv old.txt new.txt' },
  { cmd: 'rm -rf <path>', cat: 'Files', color: '#f43f5e', desc: 'Remove files/folders permanently (no trash bin!)', ex: 'rm -r temp_dir' },
  { cmd: 'find . -name "*.log"', cat: 'Files', color: '#22c55e', desc: 'Recursively search filesystem by filename or type', ex: 'find /var -name "*.log"' },

  { cmd: 'cat <file>', cat: 'Text', color: '#a78bfa', desc: 'Print entire file contents to stdout', ex: 'cat app.log' },
  { cmd: 'less <file>', cat: 'Text', color: '#a78bfa', desc: 'Scrollable pager for reading large files (q to quit)', ex: 'less /var/log/syslog' },
  { cmd: 'head -n 10 <file>', cat: 'Text', color: '#a78bfa', desc: 'Show first 10 lines of a file', ex: 'head -n 20 app.log' },
  { cmd: 'tail -f <file>', cat: 'Text', color: '#a78bfa', desc: 'Stream new lines live as a log file grows', ex: 'tail -f /var/log/syslog' },
  { cmd: 'grep -i "err" <file>', cat: 'Text', color: '#a78bfa', desc: 'Search lines matching a pattern (-i ignores case)', ex: 'grep -i error app.log' },
  { cmd: 'wc -l <file>', cat: 'Text', color: '#a78bfa', desc: 'Count total lines in a file or piped stream', ex: 'cat app.log | wc -l' },
  { cmd: 'echo "text" > file', cat: 'Text', color: '#a78bfa', desc: 'Write output to file (> overwrites, >> appends)', ex: 'echo "hi" >> notes.txt' },

  { cmd: 'chmod 755 <file>', cat: 'Permissions', color: '#f43f5e', desc: 'Set numeric rwx permissions (owner=7, group=5, other=5)', ex: 'chmod +x deploy.sh' },
  { cmd: 'chown user:group <f>', cat: 'Permissions', color: '#f43f5e', desc: 'Change owning user and group of a file', ex: 'sudo chown www-data:www-data site' },
  { cmd: 'sudo <command>', cat: 'Permissions', color: '#f43f5e', desc: 'Run a single command with elevated root privileges', ex: 'sudo systemctl restart nginx' },

  { cmd: 'ps aux', cat: 'Processes', color: '#eab308', desc: 'List all running processes with PIDs, CPU & RAM', ex: 'ps aux | grep python' },
  { cmd: 'htop', cat: 'Processes', color: '#eab308', desc: 'Interactive colorized CPU, memory & process monitor', ex: 'htop' },
  { cmd: 'kill -9 <PID>', cat: 'Processes', color: '#eab308', desc: 'Force-terminate process (try plain kill <PID> first)', ex: 'kill 1842' },
  { cmd: 'systemctl status <svc>', cat: 'Processes', color: '#eab308', desc: 'Inspect, start, stop, or enable systemd services', ex: 'systemctl status ssh' },
  { cmd: 'df -h', cat: 'Processes', color: '#eab308', desc: 'Show mounted disk space in human-readable units', ex: 'df -h' },
  { cmd: 'free -h', cat: 'Processes', color: '#eab308', desc: 'Display total, used, and available RAM & swap', ex: 'free -h' },

  { cmd: 'ip a', cat: 'Network', color: '#38bdf8', desc: 'Show network interfaces and assigned IP addresses', ex: 'ip a' },
  { cmd: 'ping -c 4 <host>', cat: 'Network', color: '#38bdf8', desc: 'Test ICMP reachability and round-trip latency', ex: 'ping -c 4 1.1.1.1' },
  { cmd: 'curl -I <url>', cat: 'Network', color: '#38bdf8', desc: 'Send HTTP requests or inspect response headers', ex: 'curl -I https://example.com' },
  { cmd: 'ssh user@host', cat: 'Network', color: '#38bdf8', desc: 'Encrypted remote terminal login to another machine', ex: 'ssh pi@raspberrypi.local' },
  { cmd: 'scp file user@host:', cat: 'Network', color: '#38bdf8', desc: 'Securely copy files over an SSH connection', ex: 'scp app.py pi@192.168.1.5:~/' },

  { cmd: 'sudo apt update', cat: 'Packages', color: '#f97316', desc: 'Refresh Debian/Ubuntu/Pi OS package index', ex: 'sudo apt install git' },
  { cmd: 'sudo dnf install <pkg>', cat: 'Packages', color: '#f97316', desc: 'Install software on Fedora / RHEL / Rocky Linux', ex: 'sudo dnf install htop' },
  { cmd: 'sudo pacman -Syu', cat: 'Packages', color: '#f97316', desc: 'Sync repos & upgrade entire Arch Linux system', ex: 'sudo pacman -S neovim' },
  { cmd: 'man <command>', cat: 'Packages', color: '#f97316', desc: 'Open built-in offline manual page for any command', ex: 'man chmod' }
];
