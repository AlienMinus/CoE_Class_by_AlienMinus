export const MYPYTHON_CHEATSHEET = [
  /* ==================== BASICS (Lab 1–3, Cheatsheet p.1) ==================== */
  { cmd: 'Types & Casting',     cat: 'Basics',   color: '#facc15', syntax: 'int(x) | float(x) | str(x) | bool(x)', example: 'type(12)          # int\nfloat(2)          # 2.0\nint("42")         # 42', desc: 'From Lab 2 & Cheatsheet p.1: check with type(obj).' },
  { cmd: 'Operators',           cat: 'Basics',   color: '#facc15', syntax: '+  -  *  /  //  %  **', example: '25 / 6   # 4.166...\n25 // 6  # 4 (floor)\n2 ** 3   # 8', desc: '/ always returns float; // performs integer floor division.' },
  { cmd: 'Comments & Version',  cat: 'Basics',   color: '#facc15', syntax: '# comment\nimport sys; sys.version', example: 'import sys\nprint(sys.version)', desc: 'From Lab 1 & Notes Ch. 4: use """docstrings""" for functions.' },
  { cmd: 'Comparisons',         cat: 'Basics',   color: '#facc15', syntax: '==  !=  <  <=  >  >=  is', example: '1 < x < 10  # chained!\na is None', desc: 'Notes Ch. 15: == checks value equality; `is` checks identity.' },

  /* ==================== STRINGS & REGEX (Lab 4, Notes Ch. 40–41/75) ==================== */
  { cmd: 'String Slicing',      cat: 'Strings',  color: '#06b6d4', syntax: 's[start:stop:step]', example: 's = "Michael Jackson"\nprint(s[0:4])   # Mich\nprint(s[::2])   # McalJcsn', desc: 'stop is exclusive. Negative index -1 reads from the end.' },
  { cmd: 'String Methods',      cat: 'Strings',  color: '#06b6d4', syntax: '.upper() .find() .replace() .split()', example: '"Hello".upper()      # HELLO\n"Hello".find("l")    # 2\n"Hi Bob".replace("Bob", "Ada")', desc: 'find() returns -1 if missing; strings are immutable.' },
  { cmd: 'f-Strings',           cat: 'Strings',  color: '#06b6d4', syntax: 'f"{val:.2f}"', example: 'name, score = "Ada", 97.456\nprint(f"{name}: {score:.1f}")', desc: 'Notes Ch. 40: clean inline formatting (Python 3.6+).' },
  { cmd: 'Regex (re)',          cat: 'Strings',  color: '#06b6d4', syntax: 're.search(pat, s) | re.findall()', example: 'import re\nre.findall(r"\\d+", "Lab 4 has 51 cells")', desc: 'From Lab 4 & Notes Ch. 75: use raw strings r"..." for patterns.' },

  /* ==================== COLLECTIONS (Lab 5–8) ==================== */
  { cmd: 'List Operations',     cat: 'Structs',  color: '#38bdf8', syntax: '.append() .extend() del(xs[i]) xs[:]', example: 'L = [1, 2]\nL.append(3)\nL.extend([4, 5])\nclone = L[:]', desc: 'From Lab 5 & Cheatsheet: L[:] clones instead of aliasing.' },
  { cmd: 'Tuple',               cat: 'Structs',  color: '#38bdf8', syntax: 't = (a, b, c)  # immutable', example: 't = (1, "Hi", False)\ns = sorted((3, 1, 2))', desc: 'From Lab 6: immutable sequences; sorted() returns a new list.' },
  { cmd: 'Dictionary',          cat: 'Structs',  color: '#38bdf8', syntax: 'd = {k: v}\nd.keys() | d.values() | d.get(k)', example: 'd = {"a": 1, "b": 2}\nprint(d.get("c", 0))', desc: 'From Lab 7 & Notes Ch. 19: keys must be immutable/hashable.' },
  { cmd: 'Set Operations',      cat: 'Structs',  color: '#38bdf8', syntax: 'a.union(b) | intersection() | difference()', example: 'A, B = {1, 2, 3}, {2, 3, 4}\nprint(A & B, A | B, A - B)', desc: 'From Lab 8: unordered unique items; supports issubset/issuperset.' },

  /* ==================== FLOW & FUNCTIONS (Lab 9–11) ==================== */
  { cmd: 'if / elif / else',    cat: 'Logic',    color: '#22c55e', syntax: 'if c1:\n    ...\nelif c2:\n    ...\nelse:\n    ...', example: 'if age > 18: print("Enter")\nelif age == 18: print("Floyd")\nelse: print("Wait")', desc: 'From Lab 9: combine tests with `and`, `or`, `not`.' },
  { cmd: 'for / while / enum',  cat: 'Logic',    color: '#22c55e', syntax: 'for i, v in enumerate(xs):\nwhile cond:', example: 'for i, c in enumerate(["R","Y","G"]):\n    print(i, c)', desc: 'From Lab 10: stop with `break`, skip with `continue`.' },
  { cmd: 'List Comprehension',  cat: 'Logic',    color: '#22c55e', syntax: '[expr for x in it if cond]', example: 'sq = [x*x for x in range(6) if x % 2 == 0]', desc: 'Notes Ch. 21: concise Pythonic loop-to-list builder.' },
  { cmd: 'Functions & *args',   cat: 'Logic',    color: '#22c55e', syntax: 'def fn(a, b=0, *args, **kwargs):', example: 'def add_all(*nums):\n    return sum(nums)\nprint(add_all(2, 4, 6))', desc: 'From Lab 11 & Notes Ch. 110: variable arguments & defaults.' },
  { cmd: 'lambda & Generator',  cat: 'Logic',    color: '#22c55e', syntax: 'lambda x: expr | yield val', example: 'def gen():\n    for i in range(3): yield i', desc: 'Notes Ch. 33 & 67: yield streams values lazily with low RAM.' },

  /* ==================== OOP & ERRORS (Lab 12–14) ==================== */
  { cmd: 'try / except / else', cat: 'OOP',      color: '#f97316', syntax: 'try: ...\nexcept Err: ...\nelse: ...\nfinally: ...', example: 'try:\n    x = 10 / 0\nexcept ZeroDivisionError:\n    print("Cannot divide by 0")', desc: 'From Lab 12: handles IndexError, NameError, SyntaxError, ZeroDivisionError.' },
  { cmd: 'Class & __init__',    cat: 'OOP',      color: '#f97316', syntax: 'class Name:\n    def __init__(self, x):\n        self.x = x', example: 'class Circle:\n    def __init__(self, r=1):\n        self.r = r\n    def area(self): return 3.14*self.r**2', desc: 'From Lab 13–14: self binds attributes to each instance.' },
  { cmd: 'Decorator',           cat: 'OOP',      color: '#f97316', syntax: '@decorator\ndef fn(): ...', example: 'from functools import lru_cache\n@lru_cache\ndef fib(n): ...', desc: 'Notes Ch. 37 & 56: reuse wrappers for logging/caching/timing.' },

  /* ==================== FILES, PANDAS & NUMPY (Lab 15–20) ==================== */
  { cmd: 'Read / Write Files',  cat: 'Data',     color: '#a78bfa', syntax: 'with open(path, "r|w|a") as f:\n    f.read() | f.write(s)', example: 'with open("log.txt", "a") as f:\n    f.write("new line\\n")', desc: 'ERRATA FIX: PDF shows file.append() — Python uses mode "a" + write()!' },
  { cmd: 'Pandas DataFrame',    cat: 'Data',     color: '#a78bfa', syntax: 'pd.read_csv(f)\ndf.loc[r, c] | df.iloc[i, j]', example: 'import pandas as pd\ndf = pd.DataFrame({"A":[1,2]})\ndf.head()', desc: 'From Lab 17–18: .loc uses labels, .iloc uses integer positions.' },
  { cmd: 'NumPy 1D & 2D',       cat: 'Data',     color: '#a78bfa', syntax: 'np.array([...])\nnp.dot(a, b) | a.shape', example: 'import numpy as np\na = np.array([1, 2])\nprint(np.dot(a, [3, 4]))  # 11', desc: 'From Lab 19–20: fast vectorized math & 2D matrix ops.' },

  /* ==================== APIS, SCRAPING & ETL (Lab 21–26) ==================== */
  { cmd: 'requests HTTP',       cat: 'Web',      color: '#14b8a6', syntax: 'r = requests.get(url, params=p)\nr.status_code | r.json()', example: 'import requests\nr = requests.get("https://httpbin.org/get")\nprint(r.status_code, r.headers["Date"])', desc: 'From Lab 23–24 & Cheatsheet p.2: also supports requests.post().' },
  { cmd: 'BeautifulSoup',       cat: 'Web',      color: '#14b8a6', syntax: 'BeautifulSoup(html, "html5lib")\nsoup.find(tag) | find_all()', example: 'from bs4 import BeautifulSoup\ns = BeautifulSoup("<h1>Hi</h1>", "html.parser")\nprint(s.find("h1").text)', desc: 'From Lab 25: navigate .parent, .children, and .next_sibling.' },
  { cmd: 'JSON / CSV / XML',    cat: 'Web',      color: '#14b8a6', syntax: 'json.loads(s) | json.dumps(d)', example: 'import json\nd = json.loads(\'{"ok": true}\')\nprint(json.dumps(d, indent=2))', desc: 'From Lab 26 & Notes Ch. 49: core ETL serialization formats.' },
  { cmd: 'Counter & asyncio',   cat: 'Web',      color: '#14b8a6', syntax: 'Counter(it) | async def / await', example: 'from collections import Counter\nprint(Counter("banana"))', desc: 'Notes Ch. 47 & 54: rapid counting & non-blocking concurrency.' }
];
