/* Single source of truth for the authentic Indian Railways LHB Python 3 Express rake */

export const COACHES = [
  { code: 'WAP-7', kind: 'engine',    milestone: 'PYTHON 3',     color: '#3b82f6', body: '#1d4ed8', stripe: '#facc15', accent: '#f8fafc', irNote: 'WAP-7 Electric Loco · Overhead power pulls the entire rake!', isEngine: true, slide: 20, summary: 'Python 3 Interpreter — reads source code, compiles to bytecode, executes via the PVM, and pulls all 21 coaches!', labs: [] },
  { code: 'EOG',   kind: 'eog',       milestone: 'GOOGLE COLAB', color: '#facc15', body: '#a16207', stripe: '#fef08a', accent: '#1e293b', irNote: 'End-on-Generation Power Car · Supplies cloud notebook power to every coach', slide: 2, summary: 'Lab 1: Google Colab cloud notebook setup, first print(), comments & sys.version.', labs: [1] },
  { code: 'UR/GS', kind: 'coach',     milestone: 'TYPES',        color: '#fbbf24', body: '#854d0e', stripe: '#fde68a', accent: '#334155', irNote: 'General / Unreserved · Open to everyone, simplest fundamentals', slide: 2, summary: 'Labs 2–3: Parcel Shape Machine — int, float, str, bool, vars & math.', labs: [2, 3] },
  { code: '2S',    kind: 'coach',     milestone: 'STRINGS',      color: '#f59e0b', body: '#9a3412', stripe: '#fed7aa', accent: '#334155', irNote: 'Second Sitting · Ordered row of seats like characters on a string!', slide: 3, summary: 'Lab 4: Laser Slicer [start:stop:step], string methods & regex decoder.', labs: [4] },
  { code: 'S1·SL', kind: 'coach',     milestone: 'LISTS',        color: '#06b6d4', body: '#0e7490', stripe: '#a5f3fc', accent: '#1e293b', irNote: 'Sleeper Class (SL) · Everyday workhorse coach for ordered items', slide: 4, summary: 'Lab 5: Shopping Train — mutable lists, .append(), .pop() & cloning [:].', labs: [5] },
  { code: 'S2·SL', kind: 'coach',     milestone: 'TUPLES',       color: '#0891b2', body: '#155e75', stripe: '#cffafe', accent: '#1e293b', irNote: 'Sleeper Class (SL) · Reserved fixed berths that cannot be altered', slide: 4, summary: 'Lab 6: Locked vault crates — immutable tuples & sorted().', labs: [6] },
  { code: 'S3·SL', kind: 'coach',     milestone: 'DICTS',        color: '#22d3ee', body: '#0369a1', stripe: '#cffafe', accent: '#1e293b', irNote: 'Sleeper Class (SL) · Every passenger mapped by berth key → value', slide: 5, summary: 'Lab 7: Bank Locker Wall — key → value pairs & safe .get() lookups.', labs: [7] },
  { code: 'S4·SL', kind: 'coach',     milestone: 'SETS',         color: '#38bdf8', body: '#075985', stripe: '#bae6fd', accent: '#1e293b', irNote: 'Sleeper Class (SL) · Unique ticket holders only, zero duplicates!', slide: 5, summary: 'Lab 8: Two Campfires — unique items, union, intersection & diff.', labs: [8] },
  { code: 'M1·3E', kind: 'coach',     milestone: 'IF/ELSE',      color: '#22c55e', body: '#15803d', stripe: '#bbf7d0', accent: '#1e293b', irNote: 'AC 3-Tier Economy (3E) · Smart ticket checks & compact decisions', slide: 6, summary: 'Lab 9: Velvet Rope Bouncer — branching with if / elif / else & VIP logic.', labs: [9] },
  { code: 'B1·3A', kind: 'coach',     milestone: 'LOOPS',        color: '#4ade80', body: '#166534', stripe: '#dcfce7', accent: '#1e293b', irNote: 'AC 3-Tier (3A) · Repeating 3-tier rhythm across every bay', slide: 7, summary: 'Lab 10: Energy Conveyor — for, while, comprehensions & yield generators.', labs: [10] },
  { code: 'PC',    kind: 'pantry',    milestone: 'FUNCS',        color: '#10b981', body: '#047857', stripe: '#a7f3d0', accent: '#0f172a', irNote: 'Pantry Car (PC) · Onboard kitchen taking ingredients → serving meals!', slide: 8, summary: 'Lab 11: Magic Kitchen — def, return, scope, *args & **kwargs.', labs: [11] },
  { code: 'B2·3A', kind: 'coach',     milestone: 'EXCEPT',       color: '#f97316', body: '#c2410c', stripe: '#fed7aa', accent: '#1e293b', irNote: 'AC 3-Tier (3A) · LHB anti-telescopic safety cage protecting the ride', slide: 9, summary: 'Lab 12: Safety Net Trapeze — try / except / else / finally.', labs: [12] },
  { code: 'A1·2A', kind: 'coach',     milestone: 'OOP',          color: '#fb923c', body: '#9a3412', stripe: '#ffedd5', accent: '#1e293b', irNote: 'AC 2-Tier (2A) · Clean structured blueprints & private cabins', slide: 10, summary: 'Lab 13: Car Blueprint Factory — classes, __init__ & live objects.', labs: [13] },
  { code: 'A2·2A', kind: 'coach',     milestone: 'TEXTLAB',      color: '#f59e0b', body: '#b45309', stripe: '#fef08a', accent: '#1e293b', irNote: 'AC 2-Tier (2A) · Quiet reading lights to analyze clue text', slide: 11, summary: 'Lab 14: Word Detective Corkboard — TextAnalyzer practice project.', labs: [14] },
  { code: 'H1·1A', kind: 'coach',     milestone: 'FILES',        color: '#a78bfa', body: '#6d28d9', stripe: '#ddd6fe', accent: '#1e293b', irNote: 'First AC (1A) · Lockable private coupes like `with open()` files', slide: 12, summary: 'Labs 15–16: Gym Filing Room — with open() & cleanFiles() archiving.', labs: [15, 16] },
  { code: 'C1·CC', kind: 'coach',     milestone: 'PANDAS',       color: '#c084fc', body: '#7e22ce', stripe: '#f3e8ff', accent: '#1e293b', irNote: 'AC Chair Car (CC) · Rows & columns seating like a DataFrame!', slide: 13, summary: 'Labs 17–18: Spreadsheet Crane — DataFrames, .loc, .iloc & filtering.', labs: [17, 18] },
  { code: 'C2·CC', kind: 'coach',     milestone: 'NUMPY',        color: '#818cf8', body: '#4338ca', stripe: '#e0e7ff', accent: '#1e293b', irNote: 'AC Chair Car (CC) · Aligned seat grid for fast vectorized math', slide: 14, summary: 'Labs 19–20: Matrix Power Grid — 1D/2D arrays, @ dot product & .T.', labs: [19, 20] },
  { code: 'E1·EC', kind: 'coach',     milestone: 'APIS',         color: '#14b8a6', body: '#0f766e', stripe: '#99f6e4', accent: '#1e293b', irNote: 'Executive Chair Car (EC) · Priority link to cloud servers', slide: 15, summary: 'Labs 21, 23–24: Cloud Courier Drone — HTTP GET, 200 OK & JSON.', labs: [21, 23, 24] },
  { code: 'EV',    kind: 'vistadome', milestone: 'GDP',          color: '#2dd4bf', body: '#0d9488', stripe: '#ccfbf1', accent: '#0f172a', irNote: 'Vistadome (EV) · Glass roof for the panoramic world economy view!', slide: 16, summary: 'Lab 22: World Economy Bar Race — clean Millions→Billions & save CSV.', labs: [22] },
  { code: 'EA',    kind: 'coach',     milestone: 'SCRAPE',       color: '#f43f5e', body: '#be123c', stripe: '#fecdd3', accent: '#1e293b', irNote: 'Anubhuti (EA) · Premium entertainment screens → parsing web pages', slide: 17, summary: 'Lab 25: Webpage Spider-Bot — BeautifulSoup HTML parsing.', labs: [25] },
  { code: 'BCN',   kind: 'freight',   milestone: 'ETL',          color: '#fb7185', body: '#881337', stripe: '#ffe4e6', accent: '#334155', irNote: 'Covered Freight Wagon (BCN) · Heavy bulk data cargo & pipelines', slide: 18, summary: 'Lab 26: 3-Stage Data Factory — Extract → Transform → Load.', labs: [26] },
  { code: 'SLR',   kind: 'slr',       milestone: 'GUIDES',       color: '#e2e8f0', body: '#334155', stripe: '#facc15', accent: '#0f172a', irNote: 'SLR Guard Cabin & Red X Tail · Luggage toolkit & Cheat Sheet!', slide: 21, summary: 'Spellbook & Errata: Guard’s complete reference guide & PDF errata fixes.', labs: [] }
];

/* Shared world-space rail & coach dimensions (1 unit = 1 meter scaled for crisp perspective) */
export const TRAIN_SPEC = {
  railY: 0.24,
  railGauge: 1.58,      // Indian Railways broad gauge feel (1676 mm)
  platformY: 0.62,
  engineLen: 9.8,
  coachLen: 8.6,
  gapLen: 0.52,         // Rubber vestibule gangway between coaches
  bodyWidth: 2.95,
  bodyHeight: 2.68,
  bogieWheelR: 0.44
};
