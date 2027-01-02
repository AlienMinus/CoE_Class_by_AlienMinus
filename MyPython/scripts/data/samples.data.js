export const TRACK_COLORS = {
  'Basics':       '#facc15',
  'Structures':   '#06b6d4',
  'Logic & OOP':  '#f97316',
  'Files & Data': '#a78bfa',
  'APIs & ETL':   '#14b8a6'
};

export const DF_ROWS = [
  { id: 0, Name: 'Rose',   ID: 1, Dept: 'Architect Group', Salary: 100000 },
  { id: 1, Name: 'John',   ID: 2, Dept: 'Software Group',  Salary: 80000 },
  { id: 2, Name: 'Jane',   ID: 3, Dept: 'Design Team',     Salary: 50000 },
  { id: 3, Name: 'Mary',   ID: 4, Dept: 'Infrastructure',  Salary: 60000 }
];

export const GDP_ROWS = [
  { rank: 1,  country: 'United States',  millions: 26854599, billions: 26854.60 },
  { rank: 2,  country: 'China',          millions: 19373586, billions: 19373.59 },
  { rank: 3,  country: 'Japan',          millions: 4409738,  billions: 4409.74  },
  { rank: 4,  country: 'Germany',        millions: 4308854,  billions: 4308.85  },
  { rank: 5,  country: 'India',          millions: 3736882,  billions: 3736.88  },
  // Ranks 6–10 exact Billion USD values directly from Lab22.ipynb cell [20] output:
  { rank: 6,  country: 'United Kingdom', millions: 3158940,  billions: 3158.94  },
  { rank: 7,  country: 'France',         millions: 2923490,  billions: 2923.49  },
  { rank: 8,  country: 'Italy',          millions: 2169740,  billions: 2169.74  },
  { rank: 9,  country: 'Canada',         millions: 2089670,  billions: 2089.67  },
  { rank: 10, country: 'Brazil',         millions: 2081240,  billions: 2081.24  }
];

export const API_SAMPLES = {
  nba: {
    url: 'GET https://stats.nba.com/teams (nba_api)',
    status: '200 OK · application/json',
    code: 'from nba_api.stats.static import teams\nnba = teams.get_teams()\nprint(nba[0]["full_name"], nba[0]["city"])',
    json: '[\n  {"id": 1610612737, "full_name": "Atlanta Hawks", "abbreviation": "ATL", "city": "Atlanta"},\n  {"id": 1610612738, "full_name": "Boston Celtics", "abbreviation": "BOS", "city": "Boston"}\n]'
  },
  randomuser: {
    url: 'GET https://randomuser.me/api/?results=2',
    status: '200 OK · application/json',
    code: 'import requests\nr = requests.get("https://randomuser.me/api/")\ndata = r.json()["results"][0]\nprint(data["name"]["first"], data["email"])',
    json: '{\n  "results": [\n    {"name": {"first": "Maya", "last": "Lin"}, "email": "maya.lin@example.com", "nat": "US"}\n  ]\n}'
  },
  fruityvice: {
    url: 'GET https://fruityvice.com/api/fruit/all',
    status: '200 OK · application/json',
    code: 'import requests, pandas as pd\nr = requests.get("https://fruityvice.com/api/fruit/all")\ndf = pd.json_normalize(r.json())\nprint(df[["name", "nutritions.calories"]])',
    json: '[\n  {"name": "Strawberry", "family": "Rosaceae", "nutritions": {"calories": 29, "sugar": 5.4}},\n  {"name": "Banana", "family": "Musaceae", "nutritions": {"calories": 96, "sugar": 17.2}}\n]'
  }
};

export const INITIAL_MEMBERS = [
  { id: 1024, joined: '2018-4-12', active: 'yes' },
  { id: 2048, joined: '2019-9-3',  active: 'no' },
  { id: 3072, joined: '2021-1-19', active: 'yes' },
  { id: 4096, joined: '2017-6-28', active: 'no' },
  { id: 5120, joined: '2023-2-14', active: 'yes' },
  { id: 6144, joined: '2020-11-5', active: 'no' }
];

export const NOTES_POWER_TOOLS = {
  decorator: {
    title: '@Decorator (Notes Ch. 37)',
    desc: 'Wrap any function to add timing, logging, or caching without editing its body.',
    code: 'def log_call(fn):\n    def wrapper(*args):\n        print("Calling", fn.__name__)\n        return fn(*args)\n    return wrapper\n\n@log_call\ndef greet(name):\n    return f"Hi {name}!"'
  },
  counter: {
    title: 'collections.Counter (Notes Ch. 47)',
    desc: 'Instant frequency counts & top-N elements in one line.',
    code: 'from collections import Counter\nwords = ["py", "ai", "py", "ml", "py", "ai"]\nc = Counter(words)\nprint(c.most_common(2))\n# [("py", 3), ("ai", 2)]'
  },
  itertools: {
    title: 'itertools (Notes Ch. 53)',
    desc: 'Lazy memory-safe combinations, permutations, zip_longest & accumulate.',
    code: 'from itertools import combinations, accumulate\nlist(combinations(["A","B","C"], 2))\n# [("A","B"), ("A","C"), ("B","C")]\nlist(accumulate([1, 2, 3, 4]))\n# [1, 3, 6, 10]'
  },
  types: {
    title: 'Type Hints & @dataclass (Notes Ch. 87)',
    desc: 'Document contracts clearly and auto-generate __init__ / __repr__.',
    code: 'from dataclasses import dataclass\n\n@dataclass\nclass Product:\n    name: str\n    price: float\n\ndef total(items: list[Product]) -> float:\n    return sum(i.price for i in items)'
  },
  asyncio: {
    title: 'asyncio (Notes Ch. 54)',
    desc: 'Run concurrent I/O waits (APIs, DBs, sockets) without blocking the thread.',
    code: 'import asyncio\nasync def fetch(name):\n    await asyncio.sleep(1)\n    return f"{name} OK"\n\nasync def main():\n    res = await asyncio.gather(fetch("A"), fetch("B"))\n    print(res)'
  }
};

export const LAB_PRESETS = {
  shopping: `# Lab 5: Shopping List Scenario
shopping_list = ["Watch", "Laptop", "Shoes", "Pen", "Clothes"]
shopping_list.append("Football")
shopping_list[3] = "Notebook"
print("Total items:", len(shopping_list))
print("Last item:  ", shopping_list[-1])
print("List:", shopping_list)`,

  words: `# Lab 11: Word Frequency Counter Function
def freq(text):
    words = text.lower().split()
    counts = {}
    for w in words:
        counts[w] = counts.get(w, 0) + 1
    return counts

sample = "Mary had a little lamb Little lamb little lamb"
print(freq(sample))`,

  except: `# Lab 12: Safe Division with try / except / else / finally
def divide(a, b):
    try:
        out = a / b
    except ZeroDivisionError:
        print("Error: Cannot divide by zero!")
        return None
    else:
        print("Result:", out)
        return out
    finally:
        print("Done checking.")

divide(10, 2)
divide(10, 0)`,

  vehicle: `# Lab 13: Car Dealership Vehicle Class
class Vehicle:
    color = "white"
    def __init__(self, max_speed, mileage):
        self.max_speed = max_speed
        self.mileage = mileage
        self.seating = 0

    def assign_seating(self, seats):
        self.seating = seats

    def display(self):
        print(f"Speed={self.max_speed}, Mileage={self.mileage}, Seats={self.seating}")

car = Vehicle(200, 20)
car.assign_seating(5)
car.display()`,

  analyzer: `# Lab 14: TextAnalyzer Practice Lab
class TextAnalyzer:
    def __init__(self, text):
        cleaned = text.replace(".", "").replace(",", "").replace("!", "")
        self.fmtText = cleaned.lower()

    def freqAll(self):
        d = {}
        for w in self.fmtText.split():
            d[w] = d.get(w, 0) + 1
        return d

    def freqOf(self, word):
        return self.freqAll().get(word.lower(), 0)

t = TextAnalyzer("Lorem ipsum dolor, lorem ipsum! Lorem.")
print("All counts:", t.freqAll())
print("lorem count:", t.freqOf("lorem"))`,

  cleanfiles: `# Lab 16: cleanFiles() Member Filter (in-memory demo)
rows = [
    "1024  2018-4-12  yes",
    "2048  2019-9-3   no",
    "3072  2021-1-19  yes",
    "4096  2017-6-28  no"
]
active = [r for r in rows if r.endswith("yes")]
inactive = [r for r in rows if r.endswith("no")]
print("Active members:", len(active), active)
print("Inactive moved:", len(inactive), inactive)`
};
