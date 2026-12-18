# Under the Dome (Domer Simulator): Learn to Code From Zero

*A guide for students who have never written a line of code. By the end you will have built a small version of the campus game in Python, tested it, and used code to find out whether its rules are fair.*

---

## How to use this guide

You don't need any background. Each chapter adds one idea, shows it in a few lines of Python, and ends with a short **Try it**. Type the examples yourself instead of copying them: typos and the error messages that follow are how you learn to read code.

You need somewhere to run Python. Any of these works:

- Python installed on your computer (from python.org), run from a terminal or an editor such as VS Code.
- A free online Python editor in your browser.
- A Jupyter notebook, if your class uses one.

When a block is labeled **Output**, that is exactly what the code above it prints.

The guide has five parts:

1. **Thinking before code:** what a program is, and the game as a system.
2. **Python basics:** variables, symbols, types, decisions, lists, dictionaries, loops and functions, each taught through the game.
3. **Building the game:** rules as data, the game loop, players and tests.
4. **Designing systems:** simulation, balance and incentives. This is the part most courses skip, and the most important one.
5. **From model to product:** how the real game is organized, and how to build with AI without losing control of your own project.

---

# Part 1: Thinking before code

## Chapter 0. What a program is

A program is a list of instructions a computer follows exactly, in order. The computer never guesses what you meant. That is annoying at first, and it is also the point: a program is a description precise enough that a machine can carry it out.

Every game, and most business software, is built from the same four pieces:

| Piece | In *Under the Dome* | In a business |
|---|---|---|
| **State**: what is true right now | Your bars: energy 75, happiness 30, grades 22 | Inventory, account balances, a customer's order status |
| **Rules**: how state changes | "Go to class: grades +6, energy −11" | "A sale lowers inventory by 1 and raises revenue by the price" |
| **Time**: when rules run | Morning, afternoon, evening, night; 14 days | Each transaction, each day, each quarter |
| **Goal**: what counts as doing well | Keep every bar above zero; score = grade × 10 + 25 per bucket item | Profit, customer satisfaction, on-time delivery |

The whole course is about this table. Python is the language you write it in.

**Try it.** Pick a board or card game you know. Write its state, rules, time and goal in four sentences, without code. If a friend could play from your four sentences alone, you just wrote a specification, which is the first job of every programmer.

---

# Part 2: Python basics, through the game

## Chapter 1. Values and `print`

A **value** is a single piece of data: a number like `75`, or text like `"Hesburgh Library"`. `print` shows a value on the screen.

```python
print("Welcome to campus!")
print(75)
print(10 + 5)
```

**Output**
```text
Welcome to campus!
75
15
```

Notice that `print(10 + 5)` shows `15`, not `10 + 5`. Python works out the value first, then prints it. Text goes inside quotes (single `'` or double `"`, as long as they match); numbers don't.

**Try it.** Print your name, then print how many days are in two weeks by writing `7 * 2` inside `print`.

## Chapter 2. Variables: giving a value a name

A **variable** is a name attached to a value, so you can use it later and change it. In the game, each bar is a variable.

```python
energy = 75
happiness = 40
print(energy)
print(happiness)
```

**Output**
```text
75
40
```

Read `energy = 75` as **"let energy be 75"** or **"store 75 in energy."** Think of a labeled box: the name is the label, and the value is what's inside. You can put something new in the box at any time:

```python
energy = 75
energy = 60
print(energy)
```

**Output**
```text
60
```

The box keeps only the latest value.

**Naming rules:**

- Names may use letters, digits and underscores (`_`), but can't start with a digit: `day_7` works, `7day` doesn't.
- No spaces: write `bucket_items`, not `bucket items`.
- Capitals matter: `Energy` and `energy` are two different variables.
- Choose names that say what they hold. `grades` beats `g`, because the next reader (often you, a week later) won't remember what `g` was.

**Try it.** Make variables for `money` and `social` with any starting values, then print both.

## Chapter 3. The equals sign, and the other symbols

This chapter matters more than its length suggests. Most beginner confusion comes from symbols that mean something different in code than in math class.

### `=` does not mean "equals"

In math, `x = 5` states a fact. In Python, `=` is an **action**: compute the right side, then store the result in the name on the left. That's why this line, which would be nonsense in algebra, is normal in code:

```python
energy = 75
energy = energy - 11     # go to class
print(energy)
```

**Output**
```text
64
```

Python reads the right side first (`energy - 11`, which is `75 - 11`, which is `64`), then stores `64` back into `energy`. Anything after a `#` is a **comment**: a note for humans that Python ignores.

### Shortcuts for changing a variable

Changing a variable by some amount is so common that it has a shorthand:

```python
grades = 58
grades += 6      # same as: grades = grades + 6
grades -= 5      # same as: grades = grades - 5   (a penalty)
print(grades)
```

**Output**
```text
59
```

### `==` asks a question

Two equals signs **compare** and give back `True` or `False`:

```python
day = 7
print(day == 7)     # is day equal to 7?
print(day == 14)
```

**Output**
```text
True
False
```

A good way to remember it: **one `=` tells, two `==` ask.**

### The symbol cheat sheet

| Symbol | Meaning | Example | Result |
|---|---|---|---|
| `=` | store a value in a name | `money = 60` | money now holds 60 |
| `+` `-` | add, subtract | `75 - 11` | `64` |
| `*` | multiply | `14 * 10` | `140` |
| `/` | divide (always gives a decimal) | `7 / 2` | `3.5` |
| `//` | divide and drop the remainder | `7 // 2` | `3` |
| `%` | the remainder | `7 % 2` | `1` |
| `**` | power | `2 ** 3` | `8` |
| `+=` `-=` | change a variable by an amount | `money += 15` | money goes up 15 |
| `==` | is equal to? | `day == 7` | `True` or `False` |
| `!=` | is not equal to? | `day != 7` | `True` or `False` |
| `<` `>` | less than? greater than? | `energy < 20` | `True` or `False` |
| `<=` `>=` | at most? at least? | `grades >= 88` | `True` or `False` |
| `#` | a comment | `# night` | ignored by Python |

Python follows the usual order of operations: `**` first, then `*` `/` `//` `%`, then `+` `-`. Parentheses go first of all. So the game's score formula needs no parentheses:

```python
grades = 92
bucket_items = 6
score = grades * 10 + bucket_items * 25
print(score)
```

**Output**
```text
1070
```

`%` looks odd but is useful: `day % 7` tells you where you are in the week, which is how a game knows a day is a Saturday.

**Try it.** Start with `energy = 50`. Eat at the dining hall (`+25`), go to class (`−11`) and study (`−9`), using `+=` and `-=`. Print the result, then check it with mental math. (You should get 55.)

## Chapter 4. Types: numbers, text and true/false

Every value has a **type**. Four types cover almost everything here:

| Type | Python name | Examples |
|---|---|---|
| Whole number | `int` | `75`, `-5`, `0` |
| Decimal number | `float` | `3.5`, `0.25` |
| Text ("string") | `str` | `"Mendoza"`, `'Go Irish'` |
| True or false ("boolean") | `bool` | `True`, `False` |

Types matter because they decide what an operation does. `+` adds numbers but **joins** text:

```python
print(5 + 5)
print("5" + "5")
```

**Output**
```text
10
55
```

Mixing them is an error. `"Energy: " + 75` fails with a `TypeError`, because Python won't guess whether you meant text or math. The clean way to put values inside text is an **f-string**: an `f` before the quotes, and variables inside `{ }`:

```python
name = "Sam"
energy = 64
print(f"{name} has {energy} energy left.")
```

**Output**
```text
Sam has 64 energy left.
```

**Try it.** Make a variable `day = 3` and print `Day 3 of 14` using an f-string.

## Chapter 5. Decisions: `if`, `elif`, `else`

Programs become interesting when they make choices. `if` runs some lines only when a condition is `True`.

```python
energy = 12
if energy < 20:
    print("Tip: you're exhausted. Eat or sleep before anything else.")
print("Done checking.")
```

**Output**
```text
Tip: you're exhausted. Eat or sleep before anything else.
Done checking.
```

Two details carry the meaning:

- The line ends with a **colon** `:`.
- The lines that belong to the `if` are **indented** (4 spaces). Indentation is not decoration in Python: it's how Python knows which lines are inside the `if`. The last `print` isn't indented, so it always runs.

`elif` ("else if") and `else` handle more than one case. Python checks from top to bottom and runs only the **first** branch that is true:

```python
grades = 91
if grades >= 93:
    letter = "A"
elif grades >= 88:
    letter = "A-"
elif grades >= 55:
    letter = "Pass"
else:
    letter = "Probation"
print(letter)
```

**Output**
```text
A-
```

The order matters. If `grades >= 55` came first, a 91 would be labeled "Pass", because Python stops at the first true branch.

Combine conditions with `and`, `or` and `not`:

```python
health = 85
has_shirt = True
if health > 80 and has_shirt:
    print("You dodge the cold going around the dorm.")
```

**Output**
```text
You dodge the cold going around the dorm.
```

**Try it.** Write the game's "is the semester over?" check: if `energy`, `happiness` or `money` is `0` or less, print `Game over`; otherwise print `Keep going`. You'll need `or`.

## Chapter 6. Lists: many values in order

A **list** holds several values in order, inside square brackets.

```python
bucket = ["candle", "game", "chicago"]
print(bucket[0])        # the first item
print(len(bucket))      # how many items
print("game" in bucket) # is "game" in the list?
```

**Output**
```text
candle
3
True
```

The first item is number **0**, not 1. Programmers count positions from zero, and it trips up everyone at first.

Lists can grow. `append` adds to the end, which is how the game records what you've done:

```python
done = []                # an empty list
done.append("class")
done.append("grotto")
print(done)
```

**Output**
```text
['class', 'grotto']
```

**Try it.** Make a list of three places on campus. Add a fourth with `append`, then print the list and its length.

## Chapter 7. Dictionaries: values with labels

Six separate variables for six bars gets clumsy. A **dictionary** keeps labeled values together. Each entry is a **key** (the label) and a **value**:

```python
stats = {"energy": 75, "happiness": 40, "grades": 58, "money": 60}
print(stats["grades"])
stats["grades"] += 6
print(stats["grades"])
```

**Output**
```text
58
64
```

Square brackets with a key look up or change one value. Dictionaries can hold other dictionaries, which is how the whole rulebook of the game is stored, one entry per activity:

```python
ACTIONS = {
    "class":   {"grades": 6, "energy": -10, "happiness": -2},
    "library": {"grades": 7, "energy": -9},
}
print(ACTIONS["library"]["grades"])
```

**Output**
```text
7
```

Read the last line from left to right: in `ACTIONS`, find `"library"`; in that, find `"grades"`.

The name is in capitals by convention, to say "this is a fixed rule, not something that changes during play."

**Try it.** Add a `"friends"` action to `ACTIONS` that raises happiness 8 and costs 6 energy and 4 money. Print its money effect.

## Chapter 8. Loops: doing something many times

A semester is 14 days. You don't write the same lines 14 times: you write them once inside a **loop**.

A `for` loop runs once for each item in a sequence. `range(1, 4)` produces 1, 2, 3 (it stops *before* the second number):

```python
for day in range(1, 4):
    print(f"Day {day}: wake up, go to class.")
```

**Output**
```text
Day 1: wake up, go to class.
Day 2: wake up, go to class.
Day 3: wake up, go to class.
```

You can loop over a list, or over a dictionary's keys and values together with `.items()`. This loop is the heart of the whole game: applying an action's effects, one bar at a time.

```python
stats = {"energy": 75, "happiness": 40, "grades": 58}
effects = {"grades": 6, "energy": -10, "happiness": -2}
for bar, change in effects.items():
    stats[bar] += change
print(stats)
```

**Output**
```text
{'energy': 65, 'happiness': 38, 'grades': 64}
```

A `while` loop repeats as long as a condition stays true. It's handy when you don't know the number of rounds in advance:

```python
money = 30
weeks = 0
while money > 0:
    money -= 12      # spending each week
    weeks += 1
print(f"Broke after {weeks} weeks.")
```

**Output**
```text
Broke after 3 weeks.
```

A `while` loop whose condition never becomes false runs forever. If your program freezes, check that something inside the loop moves it toward stopping.

**Try it.** Loop over `range(1, 15)` and print only the Saturdays. (Hint: with day 1 a Monday, a day is a Saturday when `day % 7 == 6`. You should get 6 and 13.)

## Chapter 9. Functions: naming a job so you can reuse it

A **function** is a named recipe: some inputs go in, a result comes out. You've already used functions: `print` and `len`. Now you'll write your own with `def`.

The game needs one small rule everywhere: a bar can't go below 0 or above 100.

```python
def clamp(value):
    """Keep a bar between 0 and 100."""
    return max(0, min(100, value))

print(clamp(130))
print(clamp(-8))
print(clamp(55))
```

**Output**
```text
100
0
55
```

The parts:

- `def clamp(value):` names the function and its **parameter**, the input it expects.
- The text in triple quotes is a **docstring**: one sentence saying what the function is for.
- `return` hands back the result. Without `return`, a function gives back nothing (the special value `None`).

Now a bigger function that uses the first one: apply an action's effects to a student's bars.

```python
def apply(stats, effects):
    """Return a new set of bars after an action's effects."""
    new_stats = dict(stats)              # a copy, so the original is untouched
    for bar, change in effects.items():
        new_stats[bar] = clamp(new_stats[bar] + change)
    return new_stats

before = {"energy": 75, "happiness": 98, "grades": 58}
after = apply(before, {"happiness": 8, "energy": -6})
print(before)
print(after)
```

**Output**
```text
{'energy': 75, 'happiness': 98, 'grades': 58}
{'energy': 69, 'happiness': 100, 'grades': 58}
```

Happiness stopped at 100 because `apply` uses `clamp`. That's the payoff of functions: you write a rule once, give it a name, and every part of the program uses the same rule. When the rule changes, you change it in one place.

A good habit: **each function does one job you can describe in one sentence.** If the sentence needs an "and", it's probably two functions.

**Try it.** Write `is_over(stats)` that returns `True` if any bar is 0 or less and `False` otherwise. Test it on two dictionaries, one healthy and one broke.

## Chapter 10. A sneaky bug: two names, one box

Why does `apply` start with `dict(stats)`? Try it without the copy:

```python
def apply_no_copy(stats, effects):
    for bar, change in effects.items():
        stats[bar] = clamp(stats[bar] + change)
    return stats

before = {"energy": 75}
after = apply_no_copy(before, {"energy": -10})
print(before, after)
```

**Output**
```text
{'energy': 65} {'energy': 65}
```

`before` changed too! A dictionary isn't copied when you pass it around: both names point at **the same** dictionary, so changing one changes "both". That's how a simulated player can accidentally change the real game while only "imagining" a move. `dict(stats)` makes a real, separate copy.

**Try it.** Make `a = [1, 2]`, then `b = a`, then `b.append(3)`, and print `a`. Then repeat with `b = list(a)` and compare.

## Chapter 11. Randomness, and making it repeatable

Games need luck: a flu, a lost wallet, a ghost by the lake. Python's `random` module provides it. You **import** a module to use it:

```python
import random

rng = random.Random(42)      # a random-number generator with seed 42
print(rng.random())          # a decimal between 0 and 1
print(rng.choice(["rain", "sun", "snow"]))
```

**Output**
```text
0.6394267984578837
rain
```

The **seed** (here 42) makes the "random" numbers come out the same every time. That sounds like cheating, but it's essential: when a semester goes wrong, you can replay exactly that semester to find the bug. The real game saves its seed for this reason.

A 10% chance of something happening is written like this:

```python
if rng.random() < 0.10:
    print("You lost your wallet.")
```

**Try it.** With `random.Random(1)`, count how many times out of 1,000 `rng.random() < 0.10` is true. It should be close to 100, but not exactly.

---

# Part 3: Building the game

## Chapter 12. Rules as data

Here is an idea that separates a quick script from a well-designed system: **keep the rules separate from the code that runs them.**

All the numbers that define the game live in one place, as data:

> **A note on the nightly drop.** The small game in this guide makes some bars drop a little every night (`NIGHTLY_DRIFT`). That's the simplest rule to code, so it's the right place to start. The real *Under the Dome* uses the same rule today: every bar except Energy drops 5 each night. For a while it tried a cleverer rule, where a bar only dropped if you neglected it that day, and then went back. Chapter 18 tells that story, and Appendix D asks you to build the cleverer rule yourself.

```python
START = {"energy": 70, "happiness": 50, "grades": 60, "money": 50}

NIGHTLY_DRIFT = {"happiness": -5, "grades": -5, "money": -3}

ACTIONS = {
    "class":    {"grades": 6, "energy": -10, "happiness": -2},
    "library":  {"grades": 7, "energy": -9},
    "friends":  {"happiness": 8, "energy": -6, "money": -4},
    "job":      {"money": 12, "energy": -12, "happiness": -2},
    "eat":      {"energy": 20, "money": -3},
    "grotto":   {"happiness": 5, "energy": 2},   # a bucket-list item
    "game":     {"happiness": 12, "energy": -8, "money": -10},  # a bucket-list item
}

BUCKET = ["grotto", "game"]   # do each of these at least once

SLOTS_PER_DAY = 3
DAYS = 14
```

Why bother? Because now **changing the balance of the game doesn't touch any logic.** To make the library more social, you edit one line of data. The functions that run the game don't change, so they can't break.

The real *Under the Dome* works the same way. Its file `systems.js` is mostly tables like this one, written in JavaScript instead of Python:

```text
{ id: 'study', label: 'Study alone', fx: { grades: 4, energy: -9, happiness: -2 } },
```

Same idea, slightly different punctuation. Once you can read one language, the next is mostly new spelling.

## Chapter 13. The game loop

Now put the pieces together. First, `is_over` (one answer to the Chapter 9 **Try it**). Then a semester: a loop over days. Inside it, a loop over time slots. After the slots, night: the drift and a little bad luck.

```python
def is_over(stats):
    """The semester ends early if any bar hits zero."""
    for bar, value in stats.items():
        if value <= 0:
            return True
    return False


def score(stats, done):
    """Grade points plus bucket-list points."""
    items = len([b for b in BUCKET if b in done])
    return stats["grades"] * 10 + items * 25


def play_semester(choose, seed):
    """Play 14 days. `choose` is a function that picks an action."""
    rng = random.Random(seed)
    stats = dict(START)
    done = []
    for day in range(1, DAYS + 1):
        for slot in range(SLOTS_PER_DAY):
            action = choose(stats, done, rng)
            stats = apply(stats, ACTIONS[action])
            done.append(action)
            if is_over(stats):
                return {"survived": False, "day": day, "stats": stats, "score": 0}
        stats = apply(stats, NIGHTLY_DRIFT)          # every night
        if rng.random() < 0.10:                        # a little bad luck
            stats = apply(stats, {"money": -10})
        if is_over(stats):
            return {"survived": False, "day": day, "stats": stats, "score": 0}
    return {"survived": True, "day": DAYS, "stats": stats, "score": score(stats, done)}
```

Read it slowly, one line at a time, and say out loud what each line does. That habit, **explaining every line**, is the most valuable skill in this guide.

Two new things here:

- `[b for b in BUCKET if b in done]` is a **list comprehension**: a one-line loop that builds a list. Read it as "every `b` in `BUCKET` that is also in `done`."
- A `return` in the middle of a function stops it right there. That's how the semester ends early when a bar hits zero.

## Chapter 14. Players are functions too

Look at the first parameter of `play_semester`: `choose`. It isn't a number or a list. It's a **function**: the thing that decides what to do next. That means the same game can be played by different "players" without changing the game.

A player who picks at random:

```python
def random_player(stats, done, rng):
    return rng.choice(list(ACTIONS))
```

A player who only studies:

```python
def studier(stats, done, rng):
    """Only studies (and eats when tired). What could go wrong?"""
    if stats["energy"] < 25:
        return "eat"
    return "library"
```

A sensible player who always fixes whichever bar is lowest:

```python
def planner(stats, done, rng):
    """Look after the lowest bar first."""
    lowest = min(stats, key=stats.get)
    if lowest == "energy":
        return "eat"
    if lowest == "happiness":
        return "friends"
    if lowest == "money":
        return "job"
    return "library"
```

`min(stats, key=stats.get)` finds the key with the smallest value: "which bar is lowest?"

Play one semester and look at it:

```python
result = play_semester(studier, seed=1)
print(result)
```

**Output**
```text
{'survived': False, 'day': 9, 'stats': {'energy': 30, 'happiness': 5, 'grades': 95, 'money': 0}, 'score': 0}
```

The studier had a 95 grade and went broke on day 9: eating costs money, and it never worked. Every bar matters.

## Chapter 15. Testing: let the computer check your rules

A **test** is a small piece of code that checks the program does what you said it does. Python's `assert` stops the program with an error if something is false:

```python
assert clamp(130) == 100
assert clamp(-8) == 0
assert apply({"energy": 50}, {"energy": -10}) == {"energy": 40}
assert is_over({"energy": 0, "money": 20}) == True
print("All tests passed.")
```

**Output**
```text
All tests passed.
```

If one of those were wrong, you'd see an `AssertionError` pointing at the exact line.

Why write tests for things you can see are right? Because programs change. Three weeks from now, someone (maybe an AI assistant) will "improve" `apply`, and the tests will tell you within a second whether something broke. The real game has 73 tests, with names like "every night, every bar but energy drops by the same 5" and "you can buy The Shirt once." Each test is a rule of the game written as a check. Run them all after every change.

**A test is a promise in code.** Writing it forces you to decide exactly what you're promising.

**Try it.** Write a test that the semester has 14 days by checking `DAYS == 14`. Then write one that checks the planner survives with seed 5.

---

# Part 4: Designing systems

## Chapter 16. Simulation: play a thousand semesters in a second

You can play your game yourself, but you're one player with one style, and you get tired. The computer can play a thousand semesters with each kind of player, then report how they did:

```python
def report(name, player, runs=1000):
    results = [play_semester(player, seed) for seed in range(runs)]
    survived = [r for r in results if r["survived"]]
    rate = len(survived) / runs * 100
    avg = sum(r["score"] for r in survived) / max(1, len(survived))
    grade = sum(r["stats"]["grades"] for r in survived) / max(1, len(survived))
    print(f"{name:14} survived {rate:5.1f}%   average grade {grade:5.1f}   average score {avg:6.0f}")

report("random", random_player)
report("studier", studier)
report("planner", planner)
```

**Output**
```text
random         survived   0.2%   average grade  58.0   average score    630
studier        survived   0.0%   average grade   0.0   average score      0
planner        survived 100.0%   average grade  45.0   average score    450
```

(`max(1, ...)` avoids dividing by zero when nobody survives. `{rate:5.1f}` prints a number 5 characters wide with 1 decimal place.)

This is **Monte Carlo simulation**: answering a question by running a random process many times and counting the outcomes. Banks use it for risk, airlines for overbooking, supply chains for inventory. You just used it on a game.

## Chapter 17. Balance: reading what the numbers say

Each row is evidence about the rules:

- **Random dies almost every time.** Good: the game asks for some thought.
- **The studier always dies.** Good: you can't win by maxing one bar. This was a deliberate design goal in the real game: *every bar should be able to end your semester if you ignore it.*
- **The planner always survives, but with a 45 grade.** Is that what we want? It depends on what passing should take. Maybe class should be worth more, or the nightly grade drop smaller. **The numbers don't decide; they show you the consequences of what you decided.**

A designer's loop looks like this:

1. **State a goal in words.** "Passing should be easy; a top score should be very hard."
2. **Turn it into a measurement.** "A sensible player should survive 95%+ of the time. A perfect player should reach the top rank rarely."
3. **Change one number.**
4. **Re-run the simulation and compare before and after.**
5. **Keep the change only if the numbers moved the way you predicted.** If they didn't, your mental model of your own system was wrong, and that's the most useful thing you can learn.

Changing one number at a time matters. Change three at once and you won't know which one did what.

## Chapter 18. Incentives: players do what you score, not what you meant

Add one more player, who looks after the bars but grabs bucket-list items whenever it's safe:

```python
def bucket_hunter(stats, done, rng):
    """Like the planner, but grab unfinished bucket items when it's safe."""
    for item in BUCKET:
        if item not in done and min(stats.values()) > 30:
            return item
    return planner(stats, done, rng)

report("bucket hunter", bucket_hunter)
```

**Output**
```text
bucket hunter  survived 100.0%   average grade  43.6   average score    486
```

A *lower* grade but a *higher* score. The hunter found that two quick bucket items are worth more points than the grades it gave up. Nobody told it to. It just followed the scoring rule.

This happened in the real game. The top rank, Golden Dome, was set at 1,300 points, meant to be "very hard." Every simulated player came in under it, so it looked hard. Then a bucket-hunting player was added, one that simply ticked off cheap bucket items (light a candle, go to Mass, lead a tour) whenever its bars were healthy. It reached 1,300 in **74%** of semesters. The rank wasn't hard. The earlier test players just hadn't tried. After rebalancing, the top rank moved to 1,400. A determined bucket hunter then got there in about 3 of 10 semesters. Later rule changes pushed that down to about 1 in 50. (Notice that this number moved when *other* rules changed. A balance number is never finished; you re-run the report after every change.)

There's a name for this: **Goodhart's law**, roughly *"when a measure becomes a target, it stops being a good measure."* It's one of the most important ideas in business:

- Pay call-center staff for short calls, and they hang up on hard problems.
- Reward salespeople on revenue alone, and they discount until margins disappear.
- Grade students only on final answers, and they copy final answers.

**Designing a scoring rule is designing behavior.** The only way to know what behavior you designed is to watch players (real or simulated) try to win.

A second real example: after an update made chatting more rewarding, simulated players spent **44%** of their moves talking to people, and chats became the main source of happiness and friends. The designer wanted activities to be the core of the game, with chats as a bonus. Chat rewards were cut and the library made more social. Afterward, activities gave more total bar points per semester than chats (218 to 180, where chats used to lead 230 to 204). The goal was in words; the check was in numbers.

A third real example, and the cleanest. A planner who never talked to anyone averaged a final grade of **78**; the same planner with two chats a day averaged **96**. The designer wanted chatting to be a small bonus, a few points at most. Measuring where the grade points came from (one line of code wrapped around each command) showed two causes: chats handed out Grades directly, and chats kept the other bars healthy, so the chatter had more time left to study. The fix had three parts: everyday chats no longer raise Grades at all (people matter through their offers: an internship, a referral, office hours), chat rewards shrank, and passing an exam became worth more. Result: **87** without chats, **94** with two. Bar points per semester then came mostly from activities (279) rather than chats (109). Notice the method: measure, find the cause, change the smallest thing, measure again.

A fourth real example changed the game's central rule. At first every bar dropped a few points every night, whatever the player did. Testers could not answer a simple question: *"Why did my Happiness go down?"* The honest answer was "because the game takes some every night," which teaches nothing. So the nightly drop was replaced with a **neglect rule**: nothing drops by itself, but go a whole day with no time with people, no fun, no real meal, or no studying, and that bar falls overnight. In code, it's one `if` per bar:

```text
if social_gained_today < 5:
    stats["social"] -= 25      # "You didn't spend real time with anyone today."
```

The first version of this rule made the game far too easy: penalties fired on only 2 to 24% of nights. Counting where the "gains" came from showed why. Sleeping and small talk were quietly counting as time with people. The fix was to count only real activities. After retuning, the right players struggled: a careful planner had a close call in **0%** of semesters (it had been 20%), while a player who only studied and patched bars at the last minute survived just **15%** of the time (it had been 42%). The new rule punishes neglect rather than everyone, and every drop now comes with a reason the player can name.

Then the rule was played by real people, and it was removed. The numbers were fine, but it felt like being punished: one missed meal cost 25 Health at once, and players said they hated it. The game went back to the simple rule, with one change: **every bar except Energy drops 5 each night, and nothing drops on the last night**, so the bars at the end of Day 14 are the bars on the report. The lesson is that a simulation can tell you a rule is balanced, but only players can tell you if it is fun. Both tests count.

Two lessons. A rule the player can explain is better than a rule that is merely balanced. And a new rule is never right the first time: you find out by measuring.

**Try it.** In `mini_dome.py`, change the bucket items to be worth 10 points instead of 25. Re-run the report. Does the hunter still beat the planner? What's the smallest value where it does?

## Chapter 19. Experiments you can run on your own game

Each of these is a real question a designer asks, answered with a few lines of code:

- **The neglect test.** Write a planner that ignores one bar (say, money). Does it lose? If ignoring a bar never loses, that bar doesn't matter, and players will learn to ignore it.
- **Where do the points come from?** Keep a running total of how much each action raised each bar over a semester. If one action supplies most of a bar, it's the only real choice, and the others are decoration.
- **The dead-option check.** Count how often each action is chosen across a thousand semesters. An action nobody picks is either too weak or not needed. Fix it or cut it.
- **The difficulty curve.** Plot how many players are still alive each day. Do they all die on day 9? Then day 9 has a problem.

None of these requires new Python. They're loops, dictionaries and counts, the tools you already have. What's new is the question.

---

# Part 5: From model to product

## Chapter 20. Interface last

Everything so far has been text in a terminal. The real *Under the Dome* has pixel art, music, a map and a keyboard-driven menu. It was built in an order worth copying:

| Layer | File in the real game | What it does | When to build it |
|---|---|---|---|
| Rules | `systems.js` | The state, rules, time and goal: everything in Part 3 | First |
| Tests | `systems.test.js` | 73 checks that the rules do what they claim | Alongside the rules |
| Analysis | `balance.js`, `audit.js` | Simulated players and reports: everything in Part 4 | Once the rules run |
| Interface | `index.html`, `world.js` | The screen: drawing, buttons, music, keyboard | Last |

The rules layer doesn't know the interface exists. It never draws anything; it only answers questions like "what happens if this student goes to class?" That's what made it possible to simulate thousands of semesters (no screen needed) and to test every rule in a fraction of a second.

**If your logic is tangled into your buttons, you can't test it, simulate it or reuse it.** This is true of games, and just as true of a pricing engine, a scheduling tool or a dashboard.

## Chapter 21. Building with AI without losing control

AI assistants can now write most of the typing in a project like this. The real game was built that way: the professor described rules and goals, and an AI wrote and ran the code. That doesn't make the skills in this guide less important. It changes which ones matter most:

| You do this | The AI can help with this |
|---|---|
| Decide the state, rules, time and goal | Turn your rules into code |
| Say what "fair" or "hard" means, as a number | Write the simulations that measure it |
| Write down what each test should check | Write the test code |
| Read every line and explain it back | Explain lines you don't understand yet |
| Decide whether a result is good | Run experiments and report numbers |

A prompt that works well has the same shape as a good specification:

```text
Goal: Make the library more social without making grades easier.
Rules to change: group study should raise social more; energy cost lower.
Don't change: class, exams, the nightly drop.
How we'll know it worked: run the balance report before and after.
  The planner's grade should stay within 2 points; library use should go up.
Tests: add a test that group study raises social by at least 6.
```

And a review checklist for anything the AI writes:

1. **Can I explain every line?** If not, ask until you can. Code you can't explain is code you can't fix.
2. **Do all the tests still pass?**
3. **Did the numbers move the way I predicted?** If not, find out why before going further.
4. **Did it change anything I didn't ask for?** Compare before and after.

The professor's rule for this course, in one line: *write the rules yourself, let the AI type, then explain every line back.*

---

# Appendix A. Glossary

| Word | Meaning |
|---|---|
| **Assignment** | Storing a value in a variable with `=`. |
| **Boolean** | A value that is either `True` or `False`. |
| **Bug** | Code that does something other than what you meant. |
| **Comment** | Text after `#` that Python ignores; a note for people. |
| **Dictionary** | A collection of labeled values: `{"energy": 75}`. |
| **Function** | A named, reusable recipe: inputs in, a result out. |
| **Incentive** | What a rule rewards, which is what players will chase. |
| **Indentation** | Spaces at the start of a line; in Python, they show which lines belong together. |
| **List** | An ordered collection: `["candle", "game"]`. Positions start at 0. |
| **Loop** | Code that repeats: `for` over a sequence, `while` until a condition is false. |
| **Monte Carlo simulation** | Running a random process many times and counting outcomes. |
| **Parameter** | A function's named input. |
| **Return value** | What a function hands back. |
| **Seed** | A starting number that makes "random" results repeatable. |
| **Specification** | A precise description of what a program should do, written before the code. |
| **State** | Everything that is true right now in a program. |
| **String** | Text: `"Hesburgh Library"`. |
| **Test** | Code that checks other code does what it promises. |
| **Type** | The kind of a value: `int`, `float`, `str`, `bool`, `list`, `dict`. |
| **Variable** | A name attached to a value. |

# Appendix B. Error messages you'll meet first

Errors are normal. The message tells you the **line** and the **kind** of problem. Read the last line first.

| Error | Usual cause | Fix |
|---|---|---|
| `NameError: name 'enrgy' is not defined` | A typo, or using a variable before creating it | Check spelling; make sure the `=` line ran first |
| `SyntaxError: invalid syntax` | Missing `:` after `if`/`for`/`def`, or unmatched quotes or brackets | Look at the line shown *and the one before it* |
| `IndentationError` | Lines inside an `if`/`for`/`def` aren't indented consistently | Use 4 spaces everywhere |
| `TypeError: can only concatenate str (not "int") to str` | Joining text and a number with `+` | Use an f-string: `f"Energy: {energy}"` |
| `KeyError: 'grade'` | Asking a dictionary for a key it doesn't have | Check the key's exact spelling (`'grades'`?) |
| `IndexError: list index out of range` | Asking for position 3 of a 3-item list | Positions run 0, 1, 2 |
| `AssertionError` | A test failed | Good: the test did its job. Find out which promise broke |

# Appendix C. The whole program

Here is `mini_dome.py` in one piece: every idea in the guide, about 120 lines. Run it with `python mini_dome.py`.

```python
# mini_dome.py: a tiny, text-only version of Under the Dome.
# Every idea in the guide shows up here once.

import random

# ---------- 1. The rules, written as data ----------
START = {"energy": 70, "happiness": 50, "grades": 60, "money": 50}

NIGHTLY_DRIFT = {"happiness": -5, "grades": -5, "money": -3}

ACTIONS = {
    "class":    {"grades": 6, "energy": -10, "happiness": -2},
    "library":  {"grades": 7, "energy": -9},
    "friends":  {"happiness": 8, "energy": -6, "money": -4},
    "job":      {"money": 12, "energy": -12, "happiness": -2},
    "eat":      {"energy": 20, "money": -3},
    "grotto":   {"happiness": 5, "energy": 2},   # a bucket-list item
    "game":     {"happiness": 12, "energy": -8, "money": -10},  # a bucket-list item
}

BUCKET = ["grotto", "game"]   # do each of these at least once

SLOTS_PER_DAY = 3
DAYS = 14


# ---------- 2. Small functions that each do one job ----------
def clamp(value):
    """Keep a bar between 0 and 100."""
    return max(0, min(100, value))


def apply(stats, effects):
    """Return a new set of bars after an action's effects."""
    new_stats = dict(stats)              # a copy, so the original is untouched
    for bar, change in effects.items():
        new_stats[bar] = clamp(new_stats[bar] + change)
    return new_stats


def is_over(stats):
    """The semester ends early if any bar hits zero."""
    for bar, value in stats.items():
        if value <= 0:
            return True
    return False


def score(stats, done):
    """Grade points plus bucket-list points."""
    items = len([b for b in BUCKET if b in done])
    return stats["grades"] * 10 + items * 25


# ---------- 3. One whole semester ----------
def play_semester(choose, seed):
    """Play 14 days. `choose` is a function that picks an action."""
    rng = random.Random(seed)
    stats = dict(START)
    done = []
    for day in range(1, DAYS + 1):
        for slot in range(SLOTS_PER_DAY):
            action = choose(stats, done, rng)
            stats = apply(stats, ACTIONS[action])
            done.append(action)
            if is_over(stats):
                return {"survived": False, "day": day, "stats": stats, "score": 0}
        stats = apply(stats, NIGHTLY_DRIFT)          # every night
        if rng.random() < 0.10:                        # a little bad luck
            stats = apply(stats, {"money": -10})
        if is_over(stats):
            return {"survived": False, "day": day, "stats": stats, "score": 0}
    return {"survived": True, "day": DAYS, "stats": stats, "score": score(stats, done)}


# ---------- 4. Simulated players ----------
def random_player(stats, done, rng):
    return rng.choice(list(ACTIONS))


def studier(stats, done, rng):
    """Only studies (and eats when tired). What could go wrong?"""
    if stats["energy"] < 25:
        return "eat"
    return "library"


def planner(stats, done, rng):
    """Look after the lowest bar first."""
    lowest = min(stats, key=stats.get)
    if lowest == "energy":
        return "eat"
    if lowest == "happiness":
        return "friends"
    if lowest == "money":
        return "job"
    return "library"


def bucket_hunter(stats, done, rng):
    """Like the planner, but grab unfinished bucket items when it's safe."""
    for item in BUCKET:
        if item not in done and min(stats.values()) > 30:
            return item
    return planner(stats, done, rng)


# ---------- 5. Run many semesters and report ----------
def report(name, player, runs=1000):
    results = [play_semester(player, seed) for seed in range(runs)]
    survived = [r for r in results if r["survived"]]
    rate = len(survived) / runs * 100
    avg = sum(r["score"] for r in survived) / max(1, len(survived))
    grade = sum(r["stats"]["grades"] for r in survived) / max(1, len(survived))
    print(f"{name:14} survived {rate:5.1f}%   average grade {grade:5.1f}   average score {avg:6.0f}")


if __name__ == "__main__":
    report("random", random_player)
    report("studier", studier)
    report("planner", planner)
    report("bucket hunter", bucket_hunter)
```

The line `if __name__ == "__main__":` near the end means "run this part only when the file is run directly." That lets another file `import mini_dome` and reuse its functions without the reports printing.

# Appendix D. Projects to try next

Each project uses only what's in this guide. Do them in order; each builds on the last.

1. **A better planner.** The planner survives but ends with a 45 grade. Write `planner2` that survives at least 95% of the time with an average grade above 70. Explain in two sentences why your rule works.
2. **Weekends.** Make Saturday (`day % 7 == 6`) the only day `"game"` is allowed. What does that do to the hunter?
3. **A health bar.** Add `health` to `START`, a nightly drop, and an action that raises it. Run the neglect test: does a player who ignores health lose?
4. **The neglect rule.** Replace `NIGHTLY_DRIFT` for happiness with a neglect rule: happiness drops 10 overnight only if nothing the player did that day raised it. You'll need to remember what was gained each day (a dictionary works). Run the report again. Who gets better, who gets worse, and why? This is the change the real game made.
5. **Luck with choices.** Add a random event where the player chooses: "A friend needs help moving. Help (−10 energy, +8 happiness) or skip (−4 happiness)?" Which choice do your players make, and is it the right one?
6. **Your own scoring rule.** Change `score` to reward something you think matters: balance between bars, say. Run every player. Did any of them find a strategy you didn't intend? Write one paragraph on what that teaches you about designing incentives at work.
