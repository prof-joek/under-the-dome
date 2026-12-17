# mini_dome.py: a tiny, text-only version of Domer Simulator.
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
