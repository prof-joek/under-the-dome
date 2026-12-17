# Under the Dome: Domer Simulator

A pixel-art campus life game for ITAO 20210 (Mendoza College of Business, University of Notre Dame). Keep every bar above zero for 14 days, pass the midterm and the final, and work through the bucket list.

**Play it:** https://prof-joek.github.io/under-the-dome/

For educational use in ITAO 20210 only. Not affiliated with or endorsed by the University of Notre Dame. Some characters are named after real members of the campus community, but everything they say in it is fictional. No license to reuse, reproduce or sell any part of this project is granted: see [NOTICE.md](NOTICE.md).

## How the code is organized

The game is built in layers, with the rules first and the screen last:

| File | What it is |
|---|---|
| `systems.js` | The rules: state, actions, time, scoring. It never draws anything. |
| `systems.test.js` | Checks that the rules do what they claim. |
| `balance.js`, `audit.js`, `oneclass.js`, `value.js` | Simulated players that play thousands of semesters and report on balance. |
| `index.html` | The interface: menus, buttons, keyboard, music. |
| `world.js` | The campus map and everything drawn on it. |
| `leaderboard/Code.gs` | The class leaderboard: a Google Apps Script that stores each finished semester in a Google Sheet and checks that the score adds up. |
| `guide/` | A from-zero guide to coding that rebuilds a small version of the game in Python. |

## The class leaderboard

Players type a name on the title screen. When a semester ends, the game sends the name, score, grade, bucket-list count, hall and avatar colors to a Google Apps Script web app (`leaderboard/Code.gs`), which adds a row to a Google Sheet. The board shows each player's best semester.

The script recomputes the score from the grade and bucket list and rejects anything that doesn't add up, but a determined player could still send a fake grade from the browser. Checking scores on a server you trust is the real fix, and a good class discussion.

## Run the checks

You need [Node.js](https://nodejs.org) installed. From this folder:

```text
node systems.test.js     # every rule test
node balance.js          # simulated players and their results
node audit.js            # a random player, looking for broken rules
```

## Learn to code with it

Start with [`guide/learn-to-code-from-zero.md`](guide/learn-to-code-from-zero.md). It assumes no background and ends with a working simulation in Python (`guide/mini_dome.py`).

See [CHANGELOG.md](CHANGELOG.md) for every version and what changed.
