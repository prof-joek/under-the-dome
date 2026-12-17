# Under the Dome

A pixel-art campus life game for ITAO 20210 (Mendoza College of Business, University of Notre Dame). Keep every bar above zero for 14 days, pass the midterm and the final, and work through the bucket list.

**Play it:** https://YOUR-USERNAME.github.io/under-the-dome/

The people in the game are real members of the campus community, but everything they say in it is fictional.

## How the code is organized

The game is built in layers, with the rules first and the screen last:

| File | What it is |
|---|---|
| `systems.js` | The rules: state, actions, time, scoring. It never draws anything. |
| `systems.test.js` | Checks that the rules do what they claim. |
| `balance.js`, `audit.js`, `oneclass.js`, `value.js` | Simulated players that play thousands of semesters and report on balance. |
| `index.html` | The interface: menus, buttons, keyboard, music. |
| `world.js` | The campus map and everything drawn on it. |
| `guide/` | A from-zero guide to coding that rebuilds a small version of the game in Python. |

## Run the checks

You need [Node.js](https://nodejs.org) installed. From this folder:

```text
node systems.test.js     # every rule test
node balance.js          # simulated players and their results
node audit.js            # a random player, looking for broken rules
```

## Learn to code with it

Start with [`guide/learn-to-code-from-zero.md`](guide/learn-to-code-from-zero.md). It assumes no background and ends with a working simulation in Python (`guide/mini_dome.py`).
