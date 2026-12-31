/* Complete catalog of ALL 71 official Python 3.12 built-in functions (plus note on site helpers). */
export const BUILTIN_CATS = [
  'All',
  'Math',
  'Types',
  'I/O & Text',
  'Collections',
  'Iter & Async',
  'OOP & Attr',
  'Meta & Sys'
];

export const PYTHON_BUILTINS = [
  // ---- Math & Numbers (8) ----
  { n: 'abs', cat: 'Math', syn: 'abs(x)', ex: 'abs(-42)', out: '42', desc: 'Absolute (non-negative) value of a number.' },
  { n: 'divmod', cat: 'Math', syn: 'divmod(a, b)', ex: 'divmod(17, 5)', out: '(3, 2)', desc: 'Returns (quotient, remainder) tuple in one step.' },
  { n: 'max', cat: 'Math', syn: 'max(iterable, *[, key])', ex: 'max([4, 19, 7])', out: '19', desc: 'Largest item in an iterable or arguments.' },
  { n: 'min', cat: 'Math', syn: 'min(iterable, *[, key])', ex: 'min([4, 19, 7])', out: '4', desc: 'Smallest item in an iterable or arguments.' },
  { n: 'pow', cat: 'Math', syn: 'pow(base, exp[, mod])', ex: 'pow(2, 5)', out: '32', desc: 'Raises base to exp (optional modulo).' },
  { n: 'round', cat: 'Math', syn: 'round(num[, ndigits])', ex: 'round(3.14159, 2)', out: '3.14', desc: 'Rounds a number to ndigits decimal places.' },
  { n: 'sum', cat: 'Math', syn: 'sum(iterable, start=0)', ex: 'sum([10, 20, 30])', out: '60', desc: 'Adds all numbers in an iterable.' },
  { n: 'complex', cat: 'Math', syn: 'complex(real, imag)', ex: 'complex(3, 4)', out: '(3+4j)', desc: 'Creates a complex number from real and imaginary parts.' },

  // ---- Types & Conversions (13) ----
  { n: 'bool', cat: 'Types', syn: 'bool(x)', ex: 'bool(0), bool("hi")', out: '(False, True)', desc: 'Converts value to True or False.' },
  { n: 'int', cat: 'Types', syn: 'int(x, base=10)', ex: 'int("42") + 1', out: '43', desc: 'Converts string/float to an integer.' },
  { n: 'float', cat: 'Types', syn: 'float(x)', ex: 'float("9.5")', out: '9.5', desc: 'Converts string/int to floating-point number.' },
  { n: 'str', cat: 'Types', syn: 'str(obj)', ex: 'str(2026)', out: "'2026'", desc: 'Converts any object to a readable string.' },
  { n: 'bytes', cat: 'Types', syn: 'bytes(src[, enc])', ex: 'bytes("hi", "utf-8")', out: "b'hi'", desc: 'Creates an immutable sequence of bytes.' },
  { n: 'bytearray', cat: 'Types', syn: 'bytearray(src[, enc])', ex: 'bytearray(b"ab")', out: "bytearray(b'ab')", desc: 'Creates a mutable sequence of bytes.' },
  { n: 'memoryview', cat: 'Types', syn: 'memoryview(obj)', ex: 'memoryview(b"abc")[0]', out: '97', desc: 'Zero-copy buffer view of binary data.' },
  { n: 'list', cat: 'Types', syn: 'list([iterable])', ex: 'list("py")', out: "['p', 'y']", desc: 'Creates a mutable ordered list.' },
  { n: 'tuple', cat: 'Types', syn: 'tuple([iterable])', ex: 'tuple([1, 2])', out: '(1, 2)', desc: 'Creates an immutable ordered tuple.' },
  { n: 'dict', cat: 'Types', syn: 'dict(**kwargs)', ex: 'dict(a=1, b=2)', out: "{'a': 1, 'b': 2}", desc: 'Creates a key-value dictionary.' },
  { n: 'set', cat: 'Types', syn: 'set([iterable])', ex: 'set([1, 2, 2])', out: '{1, 2}', desc: 'Creates an unordered set of unique items.' },
  { n: 'frozenset', cat: 'Types', syn: 'frozenset([iterable])', ex: 'frozenset([1, 1, 2])', out: 'frozenset({1, 2})', desc: 'Creates an immutable (hashable) set.' },
  { n: 'object', cat: 'Types', syn: 'object()', ex: 'type(object())', out: "<class 'object'>", desc: 'Base featureless class of all Python classes.' },

  // ---- I/O, Strings & Number Bases (10) ----
  { n: 'print', cat: 'I/O & Text', syn: 'print(*objs, sep, end)', ex: 'print("Hi", "Py", sep="-")', out: 'Hi-Py', desc: 'Displays objects to stdout (returns None).' },
  { n: 'input', cat: 'I/O & Text', syn: 'input([prompt])', ex: 'name = input("Name: ")', out: "'Ada'  # always str", desc: 'Reads one line of text from the user.' },
  { n: 'open', cat: 'I/O & Text', syn: 'open(file, mode="r")', ex: 'open("a.txt", "r")', out: '<TextIOWrapper>', desc: 'Opens a file and returns a file object.' },
  { n: 'format', cat: 'I/O & Text', syn: 'format(val, spec)', ex: 'format(0.856, ".1%")', out: "'85.6%'", desc: 'Formats a value using a format specifier.' },
  { n: 'repr', cat: 'I/O & Text', syn: 'repr(obj)', ex: 'repr("hi\\n")', out: `"'hi\\\\n'"`, desc: 'Developer-friendly unambiguous string form.' },
  { n: 'ascii', cat: 'I/O & Text', syn: 'ascii(obj)', ex: 'ascii("chai ☕")', out: `"'chai \\\\u2615'"`, desc: 'Like repr() but escapes non-ASCII characters.' },
  { n: 'chr', cat: 'I/O & Text', syn: 'chr(code)', ex: 'chr(65)', out: "'A'", desc: 'Converts Unicode code point int to character.' },
  { n: 'ord', cat: 'I/O & Text', syn: 'ord(char)', ex: 'ord("A")', out: '65', desc: 'Converts a single character to its integer code.' },
  { n: 'bin', cat: 'I/O & Text', syn: 'bin(x)', ex: 'bin(10)', out: "'0b1010'", desc: 'Converts an integer to a binary string.' },
  { n: 'oct', cat: 'I/O & Text', syn: 'oct(x)', ex: 'oct(10)', out: "'0o12'", desc: 'Converts an integer to an octal string.' },
  { n: 'hex', cat: 'I/O & Text', syn: 'hex(x)', ex: 'hex(255)', out: "'0xff'", desc: 'Converts an integer to a hexadecimal string.' },

  // ---- Collections & Functional (9) ----
  { n: 'len', cat: 'Collections', syn: 'len(s)', ex: 'len("Codeville")', out: '9', desc: 'Returns number of items in a container.' },
  { n: 'range', cat: 'Collections', syn: 'range(start, stop, step)', ex: 'list(range(1, 6, 2))', out: '[1, 3, 5]', desc: 'Generates an immutable sequence of integers.' },
  { n: 'enumerate', cat: 'Collections', syn: 'enumerate(it, start=0)', ex: 'list(enumerate(["a","b"]))', out: "[(0, 'a'), (1, 'b')]", desc: 'Pairs each item with its loop index.' },
  { n: 'zip', cat: 'Collections', syn: 'zip(*iterables)', ex: 'list(zip([1,2],["a","b"]))', out: "[(1, 'a'), (2, 'b')]", desc: 'Walks multiple iterables together in tuples.' },
  { n: 'map', cat: 'Collections', syn: 'map(func, iterable)', ex: 'list(map(str.upper, ["a","b"]))', out: "['A', 'B']", desc: 'Applies func to every item lazily.' },
  { n: 'filter', cat: 'Collections', syn: 'filter(func, iterable)', ex: 'list(filter(lambda x:x>2,[1,3,4]))', out: '[3, 4]', desc: 'Keeps only items where func(item) is True.' },
  { n: 'sorted', cat: 'Collections', syn: 'sorted(it, key, reverse)', ex: 'sorted([3, 1, 2])', out: '[1, 2, 3]', desc: 'Returns a new sorted list (original unchanged).' },
  { n: 'reversed', cat: 'Collections', syn: 'reversed(seq)', ex: 'list(reversed([1, 2, 3]))', out: '[3, 2, 1]', desc: 'Returns an iterator yielding items backwards.' },
  { n: 'slice', cat: 'Collections', syn: 'slice(start, stop, step)', ex: '"Python"[slice(0, 2)]', out: "'Py'", desc: 'Creates a reusable slice object.' },
  { n: 'all', cat: 'Collections', syn: 'all(iterable)', ex: 'all([True, 1, "ok"])', out: 'True', desc: 'True only if every item is truthy.' },
  { n: 'any', cat: 'Collections', syn: 'any(iterable)', ex: 'any([0, "", "chai"])', out: 'True', desc: 'True if at least one item is truthy.' },

  // ---- Iterators & Async (4) ----
  { n: 'iter', cat: 'Iter & Async', syn: 'iter(obj[, sentinel])', ex: 'it = iter([10, 20])', out: '<list_iterator>', desc: 'Gets an iterator object from an iterable.' },
  { n: 'next', cat: 'Iter & Async', syn: 'next(it[, default])', ex: 'next(iter([10, 20]))', out: '10', desc: 'Pulls the next item from an iterator.' },
  { n: 'aiter', cat: 'Iter & Async', syn: 'aiter(async_iterable)', ex: 'ait = aiter(stream)', out: '<async_iterator>', desc: 'Returns an async iterator (Python 3.10+).' },
  { n: 'anext', cat: 'Iter & Async', syn: 'await anext(ait[, default])', ex: 'await anext(ait)', out: 'next async item', desc: 'Awaits the next item from an async iterator.' },

  // ---- OOP, Attributes & Inheritance (12) ----
  { n: 'type', cat: 'OOP & Attr', syn: 'type(obj)', ex: 'type(3.14)', out: "<class 'float'>", desc: 'Returns the class/type of an object (or creates a class).' },
  { n: 'isinstance', cat: 'OOP & Attr', syn: 'isinstance(obj, cls)', ex: 'isinstance(5, (int, float))', out: 'True', desc: 'Checks if obj is an instance of class/tuple.' },
  { n: 'issubclass', cat: 'OOP & Attr', syn: 'issubclass(cls, parent)', ex: 'issubclass(bool, int)', out: 'True', desc: 'Checks if a class inherits from another.' },
  { n: 'callable', cat: 'OOP & Attr', syn: 'callable(obj)', ex: 'callable(len), callable(5)', out: '(True, False)', desc: 'True if object can be called with ().' },
  { n: 'getattr', cat: 'OOP & Attr', syn: 'getattr(obj, name[, def])', ex: 'getattr("hi", "upper")()', out: "'HI'", desc: 'Reads an attribute by string name.' },
  { n: 'setattr', cat: 'OOP & Attr', syn: 'setattr(obj, name, val)', ex: 'setattr(cup, "hot", True)', out: 'sets cup.hot = True', desc: 'Sets an attribute on an object by name.' },
  { n: 'hasattr', cat: 'OOP & Attr', syn: 'hasattr(obj, name)', ex: 'hasattr([], "append")', out: 'True', desc: 'True if object has the named attribute.' },
  { n: 'delattr', cat: 'OOP & Attr', syn: 'delattr(obj, name)', ex: 'delattr(cup, "temp")', out: 'deletes cup.temp', desc: 'Deletes an attribute from an object.' },
  { n: 'property', cat: 'OOP & Attr', syn: '@property', ex: 'class C: @property def x(self)...', out: 'managed attr', desc: 'Turns a method into a managed attribute.' },
  { n: 'classmethod', cat: 'OOP & Attr', syn: '@classmethod', ex: 'def from_str(cls, s): ...', out: 'class-bound method', desc: 'Method receiving the class (cls) as first arg.' },
  { n: 'staticmethod', cat: 'OOP & Attr', syn: '@staticmethod', ex: 'def add(a, b): return a+b', out: 'plain function', desc: 'Method inside a class with no self or cls.' },
  { n: 'super', cat: 'OOP & Attr', syn: 'super().method()', ex: 'super().__init__()', out: 'calls parent init', desc: 'Delegates method calls to a parent class.' },

  // ---- Introspection, Meta & System (12) ----
  { n: 'id', cat: 'Meta & Sys', syn: 'id(obj)', ex: 'a=[1]; b=a; id(a)==id(b)', out: 'True', desc: 'Returns unique identity number of an object.' },
  { n: 'hash', cat: 'Meta & Sys', syn: 'hash(obj)', ex: 'hash("chai")', out: 'int hash value', desc: 'Returns hash integer (used by dict/set keys).' },
  { n: 'dir', cat: 'Meta & Sys', syn: 'dir([obj])', ex: 'dir([])[:3]', out: "['__add__', ...]", desc: 'Lists valid attributes and methods of an object.' },
  { n: 'vars', cat: 'Meta & Sys', syn: 'vars([obj])', ex: 'vars(my_obj)', out: 'obj.__dict__', desc: 'Returns __dict__ namespace mapping of object.' },
  { n: 'globals', cat: 'Meta & Sys', syn: 'globals()', ex: '"__name__" in globals()', out: 'True', desc: 'Returns dict of the current module global scope.' },
  { n: 'locals', cat: 'Meta & Sys', syn: 'locals()', ex: 'x=5; locals()["x"]', out: '5', desc: 'Returns dict of the current local symbol table.' },
  { n: 'help', cat: 'Meta & Sys', syn: 'help([obj])', ex: 'help(len)', out: 'prints docstring', desc: 'Opens interactive documentation for any object.' },
  { n: 'breakpoint', cat: 'Meta & Sys', syn: 'breakpoint()', ex: 'breakpoint()  # starts pdb', out: '(Pdb) prompt', desc: 'Drops execution into the Python debugger.' },
  { n: 'compile', cat: 'Meta & Sys', syn: 'compile(src, file, mode)', ex: 'compile("1+2", "<x>", "eval")', out: '<code object>', desc: 'Compiles source text into a bytecode object.' },
  { n: 'eval', cat: 'Meta & Sys', syn: 'eval(expr)', ex: 'eval("2 + 3 * 4")', out: '14', desc: 'Evaluates a single expression string and returns it.' },
  { n: 'exec', cat: 'Meta & Sys', syn: 'exec(code)', ex: 'exec("x=9; print(x)")', out: '9', desc: 'Executes dynamic Python statements (returns None).' },
  { n: '__import__', cat: 'Meta & Sys', syn: '__import__(name)', ex: '__import__("math").pi', out: '3.14159265...', desc: 'Low-level import hook (use importlib in app code).' }
];
