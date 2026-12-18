# Change log

Every version of Under the Dome: Domer Simulator, newest first. Times are Eastern (Notre Dame) time. The same log is in the game under Menu > Developer mode > Under the hood > Changes.

## v1.30 · Home costs Grades; fun is harder to come by

_2026-12-17 23:40_

- **Changed:** The trip home is smaller and you fall behind in class: +30 Health, +25 Happiness, +8 Social, $20 and −12 Grades (was +45, +40, +15, $30 and no Grades cost).
- **Changed:** Inviting your family to a home game gives more: +40 Happiness, +35 Social, +25 Health and +25 Energy for $80. It rewards players who earn money early.
- **Changed:** Happiness and Social are harder to gain: every activity and late night gives 20% less of both (one number, FUN_SCALE), and everyday chats give a little less too.

## v1.29 · Weekdays, family and hidden invitations

_2026-12-17 23:10_

- **New:** Taxi stand: invite your family to a home game. Fridays and Saturdays only, $80, and a large lift to Energy, Happiness, Health and Social. It is also a new bucket-list item (34 in all).
- **New:** Hidden: make both Father Bob and Father Pete happy and they invite you to Sunday Mass, which then gives +10 Happiness, +8 Social and +4 Health on top.
- **New:** Hidden: make both Prof. Waddell and Prof. Battalio happy and the next time you see either one they invite you to the honors program: +3 Grades every night for the rest of the semester.
- **Changed:** Classes meet Monday to Friday only. Prof. Ke’s AI challenge is now “attend 7 classes” (one a day counts, no need for a streak), for +12 Grades and $30 (was +16 and $40). The short version is 3 classes for +5 Grades and $10.
- **Changed:** Trips are worth taking: nothing drops overnight while you are away. Chicago gives +40 Happiness, +30 Social, +8 Health for $40. Home gives +45 Health, +40 Happiness, +15 Social and $30. Prof. Angst’s consulting trip gives +30 Grades, +24 Social, +20 Happiness and $15.
- **Changed:** Prof. Ackermann pays $30 on Friday if you wait (was $15).
- **Changed:** Harder to survive. Bars start lower (Happiness 30, Health 50, Money 45, Social 30). Eating with friends, group study and everyday chats give less Social and Happiness; studying and class cost a little more Happiness. A bar under 30 (Social 25, Money 20) now drags the others down, and harder than before.
- **Changed:** Golden Dome is at 1,350 points (was 1,400), Silver at 1,150 and Bronze at 950.
- **Changed:** How-to text no longer mentions the last night, and the wording across the game was cleaned up.

## v1.28 · Back to a nightly drop

_2026-12-17 21:50_

- **Changed:** The neglect rule and its 25-point penalty are gone. Every night Happiness, Health, Social, Money and Grades each drop 5. Energy still comes from sleep.
- **Changed:** Nothing drops on the last night, and no bad luck or stress is applied, so the bars you have at the end of Day 14 are the bars on your report. A 100 stays a 100.
- **Changed:** Study pays more to keep up with the drop: study alone +8, class +7, office hours and rehearsal +6, group study +5. Exams give +6 and +8. Bars start at Energy 70, Happiness 35, Health 60, Money 50, Social 35, Grades 30.
- **Changed:** Cramming is weaker: +5 Grades plus 4 for each earlier action (+13 from the morning, was +15), and it costs more Health and Happiness. Three separate study sessions now beat it.
- **New:** Twelve new bucket-list items about people: help a visiting fan, befriend a football player, catch Coach Freeman’s football, make the Leprechaun laugh, cheer up game-day regulars, both priests, your roommate, six professors, the hard-to-find professors, Tom, Prof. Ackermann’s deal and Prof. Ke’s challenge. The list has 33 items.
- **Changed:** The 100-point bonus for finishing the whole bucket list is removed. Every item is worth 25.

## v1.27 · Grades stand on their own

_2026-12-17 21:35_

- **Changed:** Grades no longer drop because another bar is low. Low Happiness now costs Health, People and Energy; low Health costs Energy and Happiness. The health-center and lonely-night rescues, and the flu, no longer cost Grades. Grades move only with class, studying, exams and academic luck (a pop quiz, a laptop crash, sleeping through a lecture).
- **New:** Bucket list: Make 20 different people happy. A right answer, or anything you gain from someone, counts once per person. The list now has 21 items.
- **New:** The balance simulation can play a cramming player and mixed strategies (run with STRAT=1).

## v1.26 · Why Grades dropped

_2026-12-17 21:15_

- **Bug fixed:** Grades could drop overnight even on a day you studied, with no warning. The cause: a full-day cram leaves no time for fun or a meal, so Happiness and Health each drop 25, and when either falls under 25 the stress rules take 2 and 4 Grades. The night warning disappeared as soon as the day ended, which a full-day cram does at once. It now shows at night too, and says how many Grades a low bar will cost.
- **Changed:** The overnight messages name the cause: “Health is under 25”, “Happiness is under 25”. The cram button says it leaves no time for fun or a meal.
- **Bug fixed:** The camera, Diary, Guide and Menu buttons overlapped the clock when it grew extra lines for a job or a project. They now always sit just under it.

## v1.25 · Quiet start

_2026-12-17 12:10_

- **Changed:** Music is off every time the game loads, including on the title screen, even if it was on last time. Turn it on with the Music button or M.

## v1.24 · Study pays more

_2026-12-17 12:05_

- **Changed:** Studying alone now gives +4 Grades; class, office hours, group study and the group presentation give +3 (were +3 and +2).
- **Changed:** The same-day penalty is gentler: your 2nd academic session that day counts 75% and your 3rd 50% (were 70% and 40%), and nothing academic ever shows less than +2.
- **Changed:** Grades now start at 22 instead of 42, so the extra points are earned over the semester. In 400 simulated semesters, final grades stayed about the same: casual 80, planner 92 (was 88), bucket-list hunter 77.

## v1.23 · All-day cram

_2026-12-17 11:52_

- **Changed:** Cramming with your floor now takes the rest of your day and pays more the earlier you start: +5 Grades and +3 Social in the evening, up to +15 Grades and +9 Social if you start in the morning (Energy −22 to −42). It still counts as one study session for exam prep.

## v1.22 · Free football

_2026-12-17 11:45_

- **Changed:** The home football game no longer costs money ($18 before). It costs 38 Energy instead of 20: four quarters in the student section, standing the whole time.

## v1.21 · Less tagging along

_2026-12-17 11:40_

- **Changed:** People who roam walk together far less often: when two meet, they team up half the time, for 10 to 18 seconds, then neither does it again for over a minute. In a simulation, time spent walking together fell from about 36% to about 8%.
- **Changed:** A walking partner trails a bit farther back, and people step further aside when they pass, so each one is easier to click.

## v1.20 · Developer mode off by default; Tom

_2026-12-17 11:20_

- **Changed:** Tom Mendoza is now just “Tom”, a business leader who loves visiting Mendoza.
- **Changed:** Developer mode is off every time the game loads, even if you turned it on last time. Turn it on from the Menu (or add ?dev=1 to the address).

## v1.19 · Cooler emotes

_2026-12-17 11:18_

- **Changed:** The green money-eyes face is gone; Prof. Reed and Prof. Ackermann show the cool sunglasses face instead.

## v1.18 · Skin tone

_2026-12-17 11:15_

- **Changed:** The character creator says “Skin tone” instead of “Skin”.

## v1.17 · Class streak challenge, no more circling

_2026-12-17 11:10_

- **Changed:** Prof. Ke’s AI challenge: go to class at Mendoza 7 days in a row (studying alone in the library no longer counts; miss one day and it ends). The prize is now +16 Grades and $40 (was +12 Grades). The short version: class 3 days in a row for +7 Grades and $15.
- **Bug fixed:** Two people walking together could still run around each other when the leader turned back at the end of a path. Followers now trail at a set distance, aimed only by where the two of them stand, and people step aside instead of walking through each other.

## v1.16 · Hearts, pull-ups and high fives

_2026-12-17 11:05_

- **New:** A big red heart pops up beside a person after a good interaction: a right answer, or anything you gain from them. The visiting USC and Miami fans show a green one.
- **New:** Prof. Reed and Prof. Battalio do pull-ups on a little bar, counting reps.
- **New:** Themed animations: Prof. Olsen’s megaphone (marketing), Prof. Donovan’s adding machine (accounting), Prof. Ackermann’s coin flip (finance), Father Pete’s candle, Father Bob’s dove, and Prof. Angst dances.
- **New:** The football players play catch as they walk; the football is football-shaped and tumbles in the air.
- **New:** Face emojis (smiling, cool, laughing, winking, heart eyes, star eyes, nerd, money eyes and more), chosen to fit each person.
- **New:** Chatting pairs share moments: laughs, high fives, a surprised “!?”, hearts, an idea, a thumbs up, a toast, a song.
- **Changed:** Emotes last 4.5 to 9.5 seconds with random pauses between, instead of changing every 3 seconds.
- **Bug fixed:** Two people walking together could circle each other: the follower aimed for a spot behind where the leader was facing, and the leader kept turning to face the follower. Followers now stop when the leader stops.

## v1.15 · Personal emotes

_2026-12-17 10:55_

- **Changed:** Prof. Reed’s stock chart only pops up for a moment while he reads, instead of hanging beside him all the time.
- **Changed:** Far fewer newspapers: only Prof. Reed and Prof. Battalio read one, now and then. Everyone else mostly shows what is on their mind.
- **New:** Each person has their own emotes: Prof. Ke code and AI, Prof. Waddell a bell curve and percentages, Prof. Reed stocks and coins, Prof. Battalio A+ and a 4.0 GPA, Dean Wendelborn a graduation cap, Coach Freeman a helmet and a whistle, the Leprechaun clovers and gold, Father Bob the Dome and ND, and more.

## v1.14 · Simpler leaderboard

_2026-12-17 10:45_

- **Changed:** The leaderboard lists rank, name, hall, grade and score, without avatar pictures. The game no longer sends avatar details at all.

## v1.13 · Campus comes alive

_2026-12-17 10:40_

- **New:** People do things when you are not talking to them: chat (with a picture of what is on their mind), laugh, read the paper, check their phone or think.
- **New:** People who roam stop now and then, and two who meet sometimes walk on together.
- **New:** Signature scenes: Prof. Ackermann fishes at St. Mary’s Lake on Fridays (collect his deal there); Dean Wendelborn takes afternoon tea under an umbrella by South Dining Hall; Prof. Ke codes at a table in the afternoon.
- **New:** Coach Freeman plays catch with whoever is near; Prof. Waddell plays tennis; Prof. Reed reads a pink financial paper with a little stock chart; Prof. Battalio reads the paper; Prof. Olsen checks his phone; the Leprechaun dances a jig.
- **New:** Character creator with Body, Clothes and Extras tabs: seven hairstyles, pants, shorts or a skirt in six colors, a cap, beanie or bucket hat in six colors, glasses or sunglasses, and a backpack.
- **Bug fixed:** A comment in the new lake code swallowed the next line, so the page stopped loading. Caught by the screenshot check before it shipped.

## v1.12 · Change log

_2026-12-17 10:20_

- **New:** Developer mode: this change log, with every version, its time and what changed.

## v1.11 · Notre Dame music, one font, actions left

_2026-12-17 10:06_

- **New:** New campus music: Basilica bells, "The Irish Washerwoman" (traditional, public domain), the band playing a hymn with brass, timpani and bells.
- **New:** Game day: the band plays the Washerwoman as a jig, with piccolos the second time.
- **New:** The clock shows how many actions you have left today.
- **Changed:** Time-of-day music changes take about half a second instead of a few seconds.
- **Changed:** Stat labels, Diary, Guide and Menu use the same font as the clock.
- **Changed:** New semester is red in the menu, so nobody picks it by accident.
- **Bug fixed:** The faster music change restarted the song on every frame, so the music went almost silent. The track check now compares the right names.

## v1.10 · More Irish music

_2026-12-17 09:52_

- **Changed:** Irish ornaments (cuts and rolls), fiddle, uilleann-pipe drones, bodhrán and low whistle; pipes over the game-day drumline.

## v1.9 · Menu dropdown

_2026-12-17 09:49_

- **Bug fixed:** Menu opened a long list of buttons instead of a compact menu. It is now a dropdown that closes on an outside click, Esc, or after you pick.

## v1.8 · Under the Dome: Domer Simulator

_2026-12-17 09:46_

- **Changed:** Under the Dome stays the title; Domer Simulator is the subtitle.

## v1.7 · Under the hood

_2026-12-17 09:42_

- **New:** Developer mode: Under the hood tour (layers, actions, people, luck, rules, simulation) and x-ray views on places and people.
- **New:** Legal notice in the game, README and NOTICE.md.
- **Bug fixed:** An escaped apostrophe in the new tour broke the whole page: the title screen never loaded. Replaced with a typographic apostrophe.
- **Bug fixed:** The Rules tab showed an empty code box, because the function it printed was wrapped by another one. It now shows a written-out version.
- **Bug fixed:** Code boxes in the tour were squashed flat when the drawer was short.

## v1.6 · Readable badges

_2026-12-17 09:34_

- **Bug fixed:** Grey text on gold time badges in the Events guide was hard to read. It is now dark.

## v1.5 · The neglect rule

_2026-12-17 09:26_

- **New:** Bars no longer drop every night. A bar drops 25 only on a day you neglected it (no people, no fun, no exercise or sleep, no class or study).
- **New:** Simpler screen: Diary, Guide and Menu toolbar; developer mode; offers inside the Guide; bigger clock; tip under the bars.
- **Changed:** Grades start at 42 and are earned; fun costs money.
- **Bug fixed:** The first version counted sleep and small talk as looking after a need, so nothing ever dropped. Only activities count now.

## v1.4 · Cleaner text

_2026-12-17 09:09_

- **Changed:** Time-of-day badges instead of extra dots; shorter labels and names ("Visiting USC fan").
- **Changed:** "Trip to Chicago" and "Visit family back home" replace the taxi rides.
- **New:** More campus in-jokes in conversations.
- **Bug fixed:** People at Mendoza and Mendoza 101 stood on top of each other. They now stand further apart.

## v1.3 · A hidden blessing

_2026-12-17 09:01_

- **New:** Hidden rule: a visit to the Grotto or the Basilica keeps bad luck away that day and the next.
- **Changed:** Action buttons show badges instead of small lines of text.

## v1.2 · Harder bars, varied footballers

_2026-12-17 08:48_

- **Bug fixed:** Football players walking together all asked the same question: two of them landed on the same question number. Each now starts 4 questions apart.
- **Changed:** Lower starting bars; chats lift one bar. About half of casual semesters now have a close call.

## v1.1 · Fridays and the bucket list

_2026-12-17 08:43_

- **Bug fixed:** Prof. Ackermann could miss Friday, the day his deal pays. He now stands outside Mendoza all Friday.
- **Changed:** Bucket list: talk to 15 people. Fewer tags on Day 1; offers from people you have not met are hidden.
- **Bug fixed:** A sample name was removed from the leaderboard.

## v1.0 · Signature offers

_2026-12-17 08:25_

- **New:** Every person has a signature offer: deals, jobs, an internship, the AI challenge, office hours, lunch with Father Bob and more.
- **New:** My offers list with a map pin; full prices on every choice; a warning at night about what will drop.
- **Changed:** Legends are free to talk to; music is off by default.

## v0.9 · Controls panel

_2026-12-17 00:11_

- **New:** Title screen: a Controls panel for mouse, keyboard, or both.

## v0.8 · Game day planes

_2026-12-16 23:53_

- **New:** Banner planes on game day; about 270 quiz questions and 167 conversations; answers shuffle on each visit.

## v0.7 · Consistency pass

_2026-12-16 23:14_

- **Bug fixed:** Olsen and Ackermann were misspelled in places.
- **Bug fixed:** Stale text that described old rules was updated.
- **Changed:** Professors by last name; the People guide hints instead of listing stats.

## v0.6 · Pausing banners

_2026-12-16 23:03_

- **Bug fixed:** Event banners disappeared before you could read them. The game now pauses until you confirm.
- **New:** Professors and other characters stroll around their spots.

## v0.5 · Money rules

_2026-12-16 22:48_

- **Changed:** Only Prof. Battalio gives money: $20 for the first right answer.
- **Changed:** Up to 3 chats a day.

## v0.4 · Halls and title screen

_2026-12-16 22:39_

- **New:** Your residence hall flies your hall’s banners.
- **Changed:** Title screen: three columns, larger text, hall dropdown with pennant.

## v0.3 · Class leaderboard

_2026-12-16 22:21_

- **New:** Class leaderboard, saved to a Google Sheet.

## v0.1 · First version

_2026-12-16 22:01_

- **New:** Under the Dome: the game, its tests, balance simulations and a beginner’s coding guide.
