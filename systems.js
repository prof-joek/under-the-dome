// =====================================================================
// UNDER THE DOME · systems.js
// Layers 1 and 2: DATA and SYSTEMS.
// No graphics, no buttons, no keyboard code. Runs in a browser, in Node
// (see systems.test.js) or could be ported to Python line by line.
// The interface only ever calls the public methods of Game.
//
// GOAL: keep every bar above zero for 14 days, and finish with the
// highest grade you can. If any bar reaches zero, the semester ends.
// =====================================================================
'use strict';

// ---------------------------------------------------------------------
// LAYER 1 · DATA. Every number that balances the game lives here.
// ---------------------------------------------------------------------

const STATS = ['energy', 'happiness', 'health', 'money', 'social', 'grades'];
const STAT_LABEL = { energy: 'Energy', happiness: 'Happiness', health: 'Health', money: 'Money', social: 'Social', grades: 'Grades' };
const START = { energy: 70, happiness: 30, health: 50, money: 45, social: 30, grades: 30 };   // Grades start low: you earn your grade over the semester

const SLOTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const NIGHT = 3;
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAYS_IN_GAME = 14;

// Spots are where things can be. Places are spots with activities.
const SPOTS = ['dorm', 'library', 'mendoza', 'grotto', 'dining', 'gym', 'stadium', 'dome', 'basilica', 'washington', 'quad', 'taxi', 'lake', 'roam'];

// Activities. fx = change to stats. Each one uses up a time slot.
// Optional keys: weekday (only that day), slots (only those time slots),
// signup (join a commitment), trip (take a taxi somewhere for days),
// gives + once (buy an item you keep), special (handled by a method).
const PLACES = {
  dorm: { name: 'Your dorm', blurb: 'Bunk beds, a common room and a microwave older than you.',
    actions: [
      { id: 'fundraiser', label: 'Organize a hall fundraiser', project: 'fundraiser', once: true },
      { id: 'nap', label: 'Take a nap', fx: { energy: 14, grades: -1, social: -2 } },
      { id: 'observer', label: 'Write your first campus story for The Observer', after: 'Midterm', needs: { grades: 88, happiness: 70 }, once: true, then: 'observer', fx: { social: 8, happiness: 3, energy: -15 }, note: 'Opens after the midterm (day 7), for students with an A− or better (88+ Grades) and high Happiness (70+). You pick what the story covers.' },
    ] },
  library: { name: 'Hesburgh Library', blurb: 'Fourteen floors of quiet. Mostly quiet.',
    actions: [
      { id: 'study', label: 'Study alone', fx: { grades: 8, energy: -9, happiness: -3 } },
      { id: 'group', label: 'Group study with friends', fx: { grades: 5, social: 5, happiness: 1, energy: -9 } },
      // Cramming takes the rest of your day. fx is what one action's worth gives (in the evening); each earlier action adds perAction.
      { id: 'cram', label: 'Cram with your floor until they close', restOfDay: true, note: 'Takes the rest of your day. Start earlier for a bigger payoff.', fx: { grades: 5, social: 3, energy: -22, health: -3, happiness: -3 }, perAction: { grades: 4, social: 2, energy: -10, health: -2, happiness: -1 } },
    ] },
  mendoza: { name: 'Mendoza College of Business', blurb: 'Classes, coffee and career fairs.',
    actions: [
      { id: 'class', label: 'Go to class', noWeekend: true, fx: { grades: 7, energy: -11, happiness: -4 } },
      { id: 'rehearse', label: 'Rehearse the group presentation', fx: { grades: 6, social: 5, energy: -28, happiness: -3 } },
      { id: 'tutor', label: 'Tutor a classmate in Excel', fx: { money: 15, grades: 4, energy: -18, happiness: -3 } },
      { id: 'intern', label: 'Internship shift with Tom\u2019s team', internship: true, actions: 2, fx: { money: 12, social: 5, happiness: 4, energy: -16 } },
      { id: 'office', label: 'Office hours with your professor', slots: [0, 1], fx: { grades: 6, social: 1, happiness: -2, energy: -13 } },
    ] },
  m101: { name: 'Mendoza 101', blurb: 'A small office next to Mendoza: advisors, clubs and Maximizing Mendoza.',
    actions: [
      { id: 'advisor', label: 'See your advisor', special: 'advisor', fx: { grades: 3, happiness: 2, energy: -5 }, note: 'Your advisor looks at your week and tells you what matters most right now.' },
      { id: 'maxmendoza', label: 'Enroll in Maximizing Mendoza', signup: 'maxmendoza', once: true, needsFlag: 'seat:maxmendoza', needsWhy: 'You need a seat first: ask Dean Wendelborn (mornings outside Mendoza 101, afternoon tea by South Dining Hall).' },
      { id: 'sibc', label: 'Join SIBC', note: 'Student International Business Council', signup: 'sibc' },
      { id: 'ubac', label: 'Join UBAC', note: 'Undergraduate Business Analytics Club', signup: 'ubac' },
    ] },
  grotto: { name: 'The Grotto', blurb: 'Candles flicker by the lake. A quiet place to breathe.',
    actions: [
      { id: 'candle', label: 'Light a candle', fx: { happiness: 7, health: 2, social: 1, money: -3, energy: -2 } },
      { id: 'lakes', label: 'Walk around the lakes', fx: { health: 8, happiness: 3, energy: -6 } },
    ] },
  dining: { name: 'South Dining Hall', blurb: 'Your meal plan: food is included here, and a full meal is the best way to refuel during the day.',
    actions: [
      { id: 'eat', label: 'A full meal on your meal plan', fx: { energy: 25, health: 3 } },
      { id: 'friends', label: 'Eat at the long tables with friends', fx: { social: 6, happiness: 2, health: 2, energy: 3 } },
      { id: 'trivia', label: 'Wednesday trivia night with your section', weekday: 'Wednesday', slots: [2], fx: { happiness: 5, social: 7, grades: 1, energy: -8 } },
    ] },
  eddy: { name: 'Eddy Street Commons', blurb: 'Shops, coffee and pizza just south of campus. This is where your paycheck goes.',
    actions: [
      // quick: buying it takes no time slot (walking there still does).
      { id: 'iced', label: 'Iced coffee to go', quick: true, fx: { energy: 10, money: -6 } },
      { id: 'pizza', label: 'Pizza and a booth with friends', fx: { happiness: 8, social: 6, energy: 4, health: -2, money: -14 } },
      { id: 'shirt', label: 'Buy this year’s The Shirt (game-day shirt)', gives: 'shirt', once: true, quick: true, note: 'You wear it from now on: +1 Social every night, plus a game-day bonus.', fx: { money: -20, happiness: 3 } },
      { id: 'prepbook', label: 'Exam prep book from the bookstore', gives: 'prepbook', once: true, quick: true, note: 'Pass an exam (the midterm or the final) and get +6 more Grades.', fx: { money: -20 } },
    ] },
  gym: { name: 'Rockne Memorial', blurb: 'Boxing ring upstairs, weights downstairs.',
    actions: [
      { id: 'workout', label: 'Work out', fx: { health: 11, happiness: 4, energy: -16 } },
      { id: 'peprally', label: 'Friday night pep rally', weekday: 'Friday', slots: [2], fx: { happiness: 7, social: 7, energy: -11 } },
      { id: 'varsity', label: 'Practice with a varsity team', signup: 'varsity' },
      { id: 'walkon', label: 'Try out as a football walk-on', signup: 'walkon' },
    ] },
  stadium: { name: 'Notre Dame Stadium', blurb: 'Nearly eighty thousand seats. Open on Saturdays.',
    actions: [
      { id: 'tailgate', label: 'Tailgate in the stadium lots', weekday: 'Saturday', slots: [0, 1], fx: { social: 9, happiness: 8, energy: -10, money: -10, health: -3, grades: -1 } },
      { id: 'game', label: 'Home football game (student section)', weekday: 'Saturday', slots: [1, 2], special: 'football', note: 'About a 70% chance the Irish win. A win is a huge happiness boost; a loss still counts. The Shirt adds a bonus.', fx: { energy: -38 } },
    ] },
  // The Main Building: student employment. A tour shift pays now; the others are week-long jobs that start tomorrow.
  dome: { name: 'Main Building', blurb: 'Student employment, under the Golden Dome. One job at a time.',
    actions: [
      { id: 'tourguide', label: 'Lead a campus tour for visiting families', fx: { money: 15, social: 4, energy: -12 } },
      { id: 'media', label: 'Join the Fighting Irish Media crew', job: 'media' },
      { id: 'manager', label: 'Be a sports team manager', job: 'manager' },
    ] },
  basilica: { name: 'Basilica of the Sacred Heart', blurb: 'Gold, blue and candlelight, right next to the Dome.',
    actions: [
      { id: 'mass', label: 'Sunday Mass', weekday: 'Sunday', slots: [0, 1, 2], fx: { happiness: 7, social: 4, health: 2, energy: -4 } },
      { id: 'quiet', label: 'Sit quietly for a while', fx: { happiness: 3, energy: 2 } },
      { id: 'choir', label: 'Listen to the Basilica choir rehearse', slots: [1, 2], fx: { happiness: 8, health: 1, energy: -3 }, note: 'Afternoons and evenings. The loft fills the whole church with sound.' },
    ] },
  washington: { name: 'Washington Hall', blurb: 'The old theater on God Quad. Students swear it’s haunted.',
    actions: [
      { id: 'play', label: 'Watch a student play', fx: { happiness: 9, social: 5, money: -10, energy: -5 } },
      { id: 'band', label: 'Join the Band of the Fighting Irish', signup: 'band', once: true },
    ] },
  taxi: { name: 'Taxi stand', blurb: 'Yellow cabs wait by the main gate. Chicago is two days away; home is three. On game weekends they bring families in from the airport.',
    actions: [
      { id: 'chicago', label: 'Trip to Chicago', trip: 'chicago' },
      { id: 'home', label: 'Visit family back home', trip: 'home' },
      { id: 'family', label: 'Invite your family to a home game', weekdays: ['Friday', 'Saturday'], daily: true, fx: { money: -80, happiness: 40, social: 35, health: 25, energy: 25 }, note: 'Fridays and Saturdays only. Flights, tickets and dinner are on you.' },
    ] },
};

// Trips skip whole days. fx is the total change for the whole trip;
// nothing drops overnight while you are away.
const TRIPS = {
  chicago: { name: 'Chicago', place: 'Chicago', days: 2, drift: false, fx: { happiness: 40, social: 30, health: 8, energy: 10, money: -40, grades: 0 }, text: 'Deep dish, the Bean and a night on the river walk.' },
  // excused: a school trip. Each day away counts as a day of class and of exam study.
  consulting: { name: 'an impact consulting project', place: 'the field with your consulting client', days: 5, drift: false, once: true, excused: true, fx: { grades: 30, social: 24, happiness: 20, money: 15, energy: -6, health: -2 }, text: 'Five days with a client: long days, work that matters, new friends, and travel and meals covered.' },
  home:    { name: 'home', place: 'your hometown', days: 3, drift: false, fx: { health: 30, happiness: 25, social: 8, energy: 45, money: 20, grades: -12 }, text: 'Three days of home cooking, your own bed and the people who know you best. Your parents slip you some cash, but campus moves on without you and you fall behind in class.' },
};

// Sleep: chosen each night, wherever you are.
// when: only offered on some nights.
const SLEEP = [
  { id: 'sleep9', label: 'Lights out early (9 hours)', fx: { energy: 42, health: 4, social: -3, grades: -1 } },
  { id: 'sleep7', label: 'A normal night (7 hours)', fx: { energy: 35, health: 1 } },
  { id: 'sleep5', label: 'Stay up with your section (5 hours)', fx: { energy: 20, social: 3, happiness: 3, health: -3 } },
  { id: 'drummers', label: 'Midnight Drummers’ Circle at the Dome (5 hours)', when: g => g.weekday === 'Friday', fx: { energy: 20, social: 7, happiness: 5, health: -3 } },
  { id: 'allnighter', label: 'All-nighter in Mendoza: fix the group\u2019s slide deck yourself', when: g => g.lastPlace === 'mendoza' && !g.did('sleep.allnighter@' + (g.day - 1)), fx: { grades: 11, energy: -16, happiness: -4, social: -3 }, note: 'No sleep, so no Energy back tonight. Not two nights in a row.' },
  { id: 'snowball', label: 'First snow! Midnight snowball fight on South Quad (4 hours)', when: g => g.snowing, fx: { energy: 20, social: 9, happiness: 9, health: -5 } },
];
// The first snow falls on one random evening in the second week.
const FIRST_SNOW = { from: 8, to: 13 };
// Home football games: a random score, and push-ups for every point.
const FOOTBALL = { winChance: 0.7, win: { happiness: 20, social: 12, health: 3 }, loss: { happiness: 6, social: 10, health: 3 }, shirtBonus: { happiness: 5, social: 3 } };

// People. schedule = where they are in [Morning, Afternoon, Evening, Night];
// uncommon: the chance they're actually around in a given time slot (their
// special day, like the coach on Saturday, always counts). Professors and the
// priests are common; everyone else is uncommon, rare or legendary (see TIERS).
// null means not around. A weekday name (e.g. Saturday) overrides it.
// 'roam' means walking the paths. Rare NPCs spawn by chance (see spawn).
// convos: each time you talk to someone you get their next conversation.
// Choices can carry fx, a trip, a signup or an item. Quiz NPCs ask a
// question from their quiz bank instead.
// Everything these characters say is fictional, written for this class game.
const NPCS = {
  joe: { faculty: true, name: 'Prof. Ke', title: 'Teaches Python and AI in Mendoza', about: 'Will ask if you can explain your own code. Always recruiting for a challenge: attend enough of his classes, and he makes it worth your while.',
    quiz: { chance: 0.6, right: { grades: 6, happiness: 2 }, wrong: { happiness: -4 },
      rightReply: 'Correct! See, you know more than you think.', wrongReply: a => `Not quite: it\u2019s ${a}. Run it in Python and see for yourself.`,
      bank: [
        { q: 'Pop quiz! What does len([3, 5, 7]) return?', options: ['3', '7', '15'], answer: 0 },
        { q: 'Which keyword starts a function definition in Python?', options: ['func', 'def', 'function'], answer: 1 },
        { q: 'for i in range(3): what values does i take?', options: ['1, 2, 3', '0, 1, 2', '0, 1, 2, 3'], answer: 1 },
        { q: 'In object-oriented programming, an object is...', options: ['an instance of a class', 'a kind of loop', 'a Python file'], answer: 0 },
        { q: 'x = {"a": 1}. What type is x?', options: ['a list', 'a tuple', 'a dictionary'], answer: 2 },
        { q: 'What is 10 // 3 in Python?', options: ['3', '3.33', '1'], answer: 0 },
        { q: 'Which of these is a Boolean?', options: ['"True"', 'True', '1.0'], answer: 1 },
      ] },
    schedule: ['mendoza', 'mendoza', 'library', null],
    convos: [
      { line: 'A loop is just a habit your code keeps.', choices: [
        { id: 'loops', label: 'Ask about loops and classes', fx: { grades: 3, energy: -4 }, reply: 'A class is a blueprint, an object is the house. Now go build three houses.' },
        { id: 'hi', label: 'Just say hi', fx: { happiness: 3 }, reply: 'Good to see you. Office hours are 2 to 3 if you get stuck.' } ] },
      { line: 'If the AI wrote it, can you explain it?', choices: [
        { id: 'ai', label: 'Ask how to get AI to help without doing it for you', full: true, fx: { grades: 4, happiness: 3 }, reply: 'Write the rules yourself, let the AI type. Then explain every line back to me.' },
        { id: 'bug', label: 'Show him a bug you can’t fix', fx: { grades: 4, happiness: -1 }, reply: 'Read the error out loud. Slowly. ...See? Line 12.' } ] },
      { line: 'Design the system first. The pixels can wait.', choices: [
        { id: 'design', label: 'Ask what “design the system” means', fx: { grades: 3 }, reply: 'Write down the nouns, the numbers and the rules. If it works on paper, it will work on screen.' },
        { id: 'pm', label: 'Admit you’re Project Manager this week', fx: { social: 3, happiness: 2 }, reply: 'Then your job is to make everyone else successful. Start by listening.' } ] },
    ] },
  ackermann: { faculty: true, name: 'Prof. Ackermann', about: 'Has a spreadsheet for his spreadsheets. Wanders campus early in the week with a little experiment about money and time. Patience, he says, is a skill.', title: 'Teaches finance; roams campus, fishes at the lake on Fridays',
    quiz: { chance: 0.4, right: { grades: 4, happiness: 3 }, wrong: { happiness: -3 },
      rightReply: 'Exactly right.', wrongReply: a => `Close, but it\u2019s ${a}. Review chapter two.`,
      bank: [
        { q: 'Quick check: which is worth more, $100 today or $100 a year from now?', options: ['$100 today', '$100 next year', 'They\u2019re the same'], answer: 0 },
        { q: 'A company\u2019s revenue minus its costs is its...', options: ['assets', 'profit', 'equity'], answer: 1 },
        { q: 'Higher expected return usually comes with...', options: ['lower risk', 'higher risk', 'no risk'], answer: 1 },
      ] },
    schedule: ['roam', 'roam', 'roam', null], Friday: ['lake', 'lake', 'lake', null],   // roams all week; Fridays he goes fishing at St. Mary's Lake (payday)
    convos: [
      { line: 'Time value of money: a dollar today beats a dollar tomorrow.', choices: [
        { id: 'intern', label: 'Ask about summer internships', fx: { social: 3, grades: 1 }, reply: 'Start your resume now. Recruiters remember the students who show up early.' },
        { id: 'budget', label: 'Ask for budgeting advice', fx: { happiness: 6 }, reply: 'Pay yourself first, even if it’s five dollars.' } ] },
      { line: 'Read the footnotes. That’s where the story is.', choices: [
        { id: 'ethics', label: 'Ask why ethics matters in finance', fx: { grades: 2, happiness: 2 }, reply: 'Because trust is the asset that doesn’t show up on the balance sheet.' },
        { id: 'class', label: 'Ask what to take next semester', fx: { grades: 3 }, reply: 'Take the class that scares you a little. That’s the one you’ll remember.' } ] },
    ] },
  freeman: { uncommon: 0.45, name: 'Coach Freeman', about: 'Gives pep talks at full volume, even indoors. If one of his players vouches for you, he\u2019ll find a helmet in your size.', title: 'Head football coach',
    schedule: ['gym', 'stadium', 'gym', null], Saturday: ['stadium', 'stadium', 'stadium', null],
    convos: [
      { line: 'Walk-on tryouts are open at the Rockne Memorial.', choices: [
        { id: 'pep', label: 'Ask for a pep talk', fx: { happiness: 6, energy: 6 }, reply: 'Pick one thing to get better at today. Then do it again tomorrow.' },
        { id: 'tryout', label: 'Ask about walk-on tryouts', fx: { happiness: 2 }, reply: 'Sign up at the Rockne Memorial. It costs you energy every day, so be ready.' } ] },
      { line: 'Bring your energy every single day.', choices: [
        { id: 'bad', label: 'Ask how to bounce back from a bad week', fx: { happiness: 6, health: 2 }, reply: 'Next play. You can’t fix the last one, but you can win the next one.' },
        { id: 'loud', label: 'Promise the student section will be loud', fx: { social: 4, happiness: 3 }, reply: 'Hold you to it. The team hears every bit of it.' } ] },
    ] },
  fatherbob: { uncommon: 0.5, name: 'Father Bob', about: 'Knows your name before you tell him. Has lunch with students and actually writes down what they say. Sometimes it comes true.', title: 'University president',
    schedule: ['dome', 'dome', 'grotto', null],
    convos: [
      { line: 'Take a moment. The semester will still be there.', choices: [
        { id: 'blessing', label: 'Ask for a blessing', fx: { happiness: 7, health: 2 }, reply: 'May your studies be fruitful and your friendships deep.' },
        { id: 'homesick', label: 'Admit you’re homesick', fx: { happiness: 9, social: 2 }, reply: 'Everyone is, at first. Find your people. They are closer than you think.' } ] },
      { line: 'Welcome home. How is your first semester going?', choices: [
        { id: 'honest', label: 'Tell him honestly: it’s hard', fx: { happiness: 8 }, reply: 'Hard and good can be true at the same time. Keep going.' },
        { id: 'great', label: 'Say it’s going great', fx: { happiness: 4, social: 2 }, reply: 'Wonderful. Pass some of that on to someone who’s struggling.' } ] },
    ] },
  fatherpete: { name: 'Father Pete', about: 'Calm in any storm, including finals week. On a hard day, his evenings at the Grotto are the surest way to feel like yourself again.', title: 'Campus ministry',
    schedule: [null, 'basilica', 'grotto', null], Sunday: ['basilica', 'basilica', 'basilica', null],
    convos: [
      { line: 'Good to see you! Coming to Mass on Sunday?', choices: [
        { id: 'yes', label: 'Say you’ll be there', fx: { happiness: 5, social: 3 }, reply: 'Great. Sit near the front, the choir is fantastic.' },
        { id: 'stress', label: 'Tell him you’re stressed about exams', fx: { happiness: 8, health: 2 }, reply: 'Do your best, then let the rest go. You are more than a grade.' } ] },
      { line: 'Have you lit a candle at the Grotto yet?', choices: [
        { id: 'notyet', label: 'Not yet', fx: { happiness: 4 }, reply: 'Go tonight. It’s the quietest place on a loud campus.' },
        { id: 'friend', label: 'Ask how to help a struggling friend', fx: { social: 6, happiness: 3 }, reply: 'Show up. Sit with them. You don’t need the right words.' } ] },
      { line: 'Gratitude is a muscle. Name three good things from today.', choices: [
        { id: 'three', label: 'Name three good things', fx: { happiness: 9 }, reply: 'See? Now do it again tomorrow.' } ] },
    ] },
  tommendoza: { name: 'Tom', about: 'A business leader who loves visiting Mendoza. Impress him with a sharp answer and his team might have a spot for you.', title: 'Business leader, visiting Mendoza', rare: true,
    spawn: { chance: 0.12, slots: [0, 1], spot: 'mendoza' },
    convos: [
      { line: 'Every time I walk past this building, I think about the people who make it work.', choices: [
        { id: 'career', label: 'Ask for one piece of career advice', fx: { grades: 3, happiness: 3 }, reply: 'Be the person others want on their team. Skills get you hired; that gets you trusted.' },
        { id: 'thanks', label: 'Ask what he learned from building a company', fx: { happiness: 4, grades: 2 }, reply: 'Catch people doing something right, and tell them. It costs nothing and it changes everything.' } ] },
      { line: 'I hear you are leading a lab team this week.', choices: [
        { id: 'lead', label: 'Ask how to lead a team well', fx: { social: 5, grades: 2 }, reply: 'Make it safe to disagree, then decide together.' } ] },
    ] },
  olsen: { faculty: true, name: 'Prof. Olsen', about: 'Can market anything, even 8 a.m. classes. Turns up anywhere on campus, and is always looking for someone to tell Mendoza\u2019s story.', title: 'Teaches marketing; walks all over campus',
    schedule: ['roam', 'roam', 'roam', null] },   // out and about all day, anywhere on the map
  reed: { faculty: true, name: 'Prof. Reed', title: 'Teaches investing in Mendoza', about: 'Thinks in compound interest. Ask about saving and he might talk you into letting your money work while you sleep.',
    schedule: ['library', 'mendoza', 'mendoza', null],
    convos: [
      { line: 'The best time to start investing was yesterday. The second best is today.', choices: [
        { id: 'compound', label: 'Ask how compound interest works', fx: { grades: 3 }, reply: 'You earn returns on your returns. Time does the heavy lifting.' } ] },
      { line: 'Markets go down sometimes. What do you do?', choices: [
        { id: 'stay', label: '“Stay the course”', fx: { grades: 3, happiness: 3 }, reply: 'Exactly. Panic is expensive.' },
        { id: 'sell', label: '“Sell everything!”', fx: { happiness: -2, grades: 1 }, reply: 'That locks in the loss. Come to class on Tuesday.' } ] },
      { line: 'Quick one: what\u2019s the most important number in investing?', choices: [
        { id: 'fees', label: '\u201cThe fees?\u201d', fx: { grades: 3, happiness: 2 }, reply: 'Yes! Low fees, held for a long time. Boring is beautiful.' },
        { id: 'price', label: '\u201cThe stock price?\u201d', fx: { grades: 1 }, reply: 'Price alone tells you almost nothing. Ask what you\u2019re getting for it.' } ] },
    ] },
  angst: { faculty: true, name: 'Prof. Angst', about: 'Thinks best by the Grotto. Knows about a week on the road with a client; students come back changed, and somehow caught up on class.',
    title: 'Teaches impact consulting; Grotto in the morning, Mendoza in the afternoon',
    schedule: ['grotto', 'mendoza', null, null],
    convos: [
      { line: 'Impact consulting: one client, one hard problem, five days on the ground. Want in?', choices: [
        { id: 'what', label: 'Ask what impact consulting is', full: true, fx: { grades: 3, social: 3, happiness: 2 }, reply: 'Using business tools to help organizations that help people.' } ] },
      { line: 'The best consultants I know are curious first and clever second.', choices: [
        { id: 'curious', label: 'Ask how to stay curious when you\u2019re busy', full: true, fx: { happiness: 4, social: 3 }, reply: 'Ask one person a day about their work. Then ask a follow-up question.' },
        { id: 'frame', label: 'Ask how she breaks down a big problem', full: true, fx: { grades: 4, happiness: 1 }, reply: 'Split it into pieces that don\u2019t overlap and cover everything. Then pick the piece that matters most.' } ] },
    ] },
  cdonovan: { faculty: true, name: 'Prof. Donovan', about: 'Everything must balance, including your schedule. Ask about the CPA and she\u2019ll tell you it\u2019s a marathon worth running.', title: 'Teaches accounting; usually outside the Main Building',
    schedule: ['dome', 'dome', null, null],
    convos: [
      { line: 'Accounting is just telling the truth with numbers. Everything has to balance, including your schedule.', choices: [
        { id: 'balance', label: 'Ask how she balances it all', fx: { happiness: 4, grades: 2 }, reply: 'Calendar every block. Even the fun ones. Especially the fun ones.' } ] },
      { line: 'John and I met in a tax seminar. Very romantic. Lots of depreciation.', choices: [
        { id: 'story', label: 'Ask for the full story', fx: { happiness: 5, social: 3 }, reply: 'He corrected my footnote. I corrected his. The rest is history.' } ] },
      { line: 'If your bank account doesn’t reconcile, neither will your soul.', choices: [
        { id: 'budget', label: 'Ask for a budgeting tip', fx: { happiness: 3, grades: 1 }, reply: 'Track every dollar for one week. You’ll be shocked at the waffle spending.' } ] },
    ],
    quiz: { chance: 0.5, right: { grades: 5, happiness: 2 }, wrong: { happiness: -3 },
      rightReply: 'Correct. You’d make a fine auditor.', wrongReply: a => `It’s ${a}. Debits on the left, remember?`,
      bank: [
        { q: 'The accounting equation: Assets = Liabilities + ...', options: ['Equity', 'Revenue', 'Expenses'], answer: 0 },
        { q: 'Debits go on which side of a T-account?', options: ['The left', 'The right', 'Whichever looks nicer'], answer: 0 },
        { q: 'Revenue earned but not yet paid in cash is...', options: ['Accounts receivable', 'Accounts payable', 'A gift'], answer: 0 },
        { q: 'Spreading a building’s cost over its useful life is called...', options: ['Depreciation', 'Amortized vibes', 'Inflation'], answer: 0 },
        { q: 'Which statement shows a company’s profit over a period?', options: ['The income statement', 'The balance sheet', 'The class syllabus'], answer: 0 },
      ] } },
  waddell: { faculty: true, uncommon: 0.35, fullRewards: true, name: 'Prof. Waddell', about: 'Sees a bell curve in everything, even lunch lines. Her office hours happen wherever she\u2019s standing, and the best ones end with you teaching her.', title: 'Stats questions, anywhere on campus',
    schedule: ['roam', 'roam', 'roam', null],
    quiz: {
      right: { happiness: 4 }, wrong: { happiness: -2 },
      rightReply: 'Yes! You just made a statistician very happy.', wrongReply: a => `So close: it\u2019s ${a}. Plot it and you\u2019ll see it.`,
      bank: [
        { q: 'Quick stats question! The data are 2, 3, 3, 8. What\u2019s the median?', options: ['3', '4', '8'], answer: 0 },
        { q: 'Which is pulled the most by one huge outlier?', options: ['The mean', 'The median', 'The mode'], answer: 0 },
        { q: 'Ice cream sales and sunburns rise together. That shows...', options: ['Correlation, not necessarily causation', 'Ice cream causes sunburns', 'Nothing at all'], answer: 0 },
        { q: 'A p-value below 0.05 usually means...', options: ['The result would be surprising if nothing were going on', 'The result is 95% true', 'The study is finished'], answer: 0 },
        { q: 'A bigger random sample usually gives...', options: ['A more precise estimate', 'A bigger average', 'More bias'], answer: 0 },
        { q: 'Standard deviation measures...', options: ['How spread out the data are', 'The middle value', 'The most common value'], answer: 0 },
        { q: 'You flip a fair coin and get 5 heads in a row. The next flip is heads with probability...', options: ['1/2', 'Less than 1/2, tails is due', '1/32'], answer: 0 },
        { q: 'A survey of only your friends is a problem because of...', options: ['Sampling bias', 'Too much data', 'Rounding'], answer: 0 },
      ] } },
  wendelborn: { faculty: true, fullRewards: true, name: 'Dean Wendelborn', about: 'Has advised more undeclared students than anyone alive. Mornings outside Mendoza 101, afternoon tea under an umbrella by South Dining Hall, and somehow always a seat saved for someone.', title: 'Advising: Mendoza 101 mornings, tea by the dining hall afternoons',
    schedule: ['m101', 'dining', null, null],   // afternoons: tea under an umbrella by South Dining Hall
    quiz: {
      right: { social: 4 }, wrong: { happiness: -2 },
      rightReply: 'Exactly. Come by anytime, and bring a friend.', wrongReply: a => `Not quite: ${a}. That\u2019s what advising is for.`,
      bank: [
        { q: 'You\u2019re torn between two majors. A good first step is...', options: ['Take an intro class in each and talk to students in them', 'Pick whichever sounds hardest', 'Wait until senior year'], answer: 0 },
        { q: 'A minor is...', options: ['A smaller set of classes in a second field', 'A major for first-years only', 'A failing grade'], answer: 0 },
        { q: 'The best time to meet your academic advisor is...', options: ['Before you register, not after', 'Only when something goes wrong', 'Never'], answer: 0 },
        { q: 'A prerequisite is...', options: ['A class you must take before another one', 'An optional extra class', 'A kind of exam'], answer: 0 },
        { q: 'You\u2019re struggling in a class mid-semester. You should...', options: ['Talk to the professor and your advisor early', 'Hope it fixes itself', 'Stop going'], answer: 0 },
        { q: 'Picking a major mostly because your friends did is...', options: ['Risky: pick what fits your interests and goals', 'The safest choice', 'Required'], answer: 0 },
        { q: 'Credit hours measure...', options: ['How much a class counts toward your degree', 'How hard a class is', 'Your GPA'], answer: 0 },
      ] } },
  battalio: { faculty: true, uncommon: 0.4, fullRewards: true, name: 'Prof. Battalio', about: 'Pop quizzes, anywhere on campus. Word is the first student to get one right walks away a little richer.', title: 'Pop quizzes, anywhere on campus',
    schedule: ['roam', 'roam', 'roam', null],
    quiz: {
      right: { happiness: 6 }, wrong: { happiness: -2 },
      firstRight: { money: 20 }, firstRightReply: 'Correct! Here’s $20 for knowing your stuff. First one’s on me.',
      rightReply: 'Correct again! Keep that up and you’ll be teaching this class.', wrongReply: a => `Not quite: it\u2019s ${a}. Come by office hours.`,
      bank: [
        { q: 'Quick question! The bid is $10.00 and the ask is $10.05. What’s the spread?', options: ['$0.05', '$10.025', '$20.05'], answer: 0 },
        { q: 'You invest $100 at 10% a year. About how much after two years?', options: ['$120', '$121', '$110'], answer: 1 },
        { q: 'Which is usually riskier: a single stock or a U.S. Treasury bond?', options: ['The Treasury bond', 'The single stock', 'They’re the same'], answer: 1 },
        { q: 'Rule of 72: at 8% a year, money doubles in about how many years?', options: ['6', '9', '12'], answer: 1 },
        { q: 'What does diversification mainly do?', options: ['Guarantees profit', 'Spreads out risk', 'Doubles returns'], answer: 1 },
      ] },
  },
  usher: { uncommon: 0.5, name: 'Stadium usher', about: 'Has worked every home game since before you were born. His stories make any Saturday better.', title: 'Has worked Gate D for forty years',
    quiz: { chance: 0.5, right: { happiness: 6, social: 3 }, wrong: { happiness: -3 },
      rightReply: 'Ha! You\u2019ve been paying attention.', wrongReply: a => `Nope, it\u2019s ${a}. Stick around, kid, you\u2019ll learn.`,
      bank: [
        { q: 'Test for you: why shouldn\u2019t a student walk up the Main Building steps?', options: ['They\u2019re slippery', 'Legend says you won\u2019t graduate', 'Only the president may'], answer: 1 },
        { q: 'What year was Notre Dame founded?', options: ['1842', '1887', '1920'], answer: 0 },
        { q: 'Which building is the Gipper\u2019s ghost said to haunt?', options: ['The Main Building', 'Washington Hall', 'The library'], answer: 1 },
        { q: 'What do students wear to games, redesigned every year?', options: ['The Jersey', 'The Hat', 'The Shirt'], answer: 2 },
      ] },
    schedule: ['stadium', 'stadium', null, null], Saturday: ['stadium', 'stadium', 'stadium', null],
    convos: [
      { line: 'Forty years at this gate. Want to know the secret to life?', choices: [
        { id: 'secret', label: '“What’s the secret?”', fx: { happiness: 5, social: 2 }, reply: 'Show up early, be kind to everybody, and never leave before the alma mater.' } ] },
      { line: 'Kid, you look tired.', choices: [
        { id: 'admit', label: 'Admit it', fx: { energy: 5, happiness: 2 }, reply: 'Sleep isn’t for the weak. It’s for the smart. Go to bed tonight.' },
        { id: 'deny', label: '“I’m fine!”', fx: { happiness: 1 }, reply: 'Sure you are. I’ve heard that forty years running.' } ] },
      { line: 'Did you call your mother this week?', choices: [
        { id: 'call', label: '“Not yet...”', fx: { happiness: 4, social: 3 }, reply: 'Call her tonight. Five minutes. Trust an old man.' } ] },
      { line: 'Best game I ever worked? The one where the students never sat down. That’s every game.', choices: [
        { id: 'story', label: 'Ask for one more story', fx: { happiness: 6 }, reply: 'Snow game, years back. Nobody could see the yard lines. Nobody left.' } ] },
    ] },
  ndpd: { uncommon: 0.35, name: 'NDPD officer', about: 'Waves at everyone, writes few tickets. A friendly face that makes campus feel like home.', title: 'Notre Dame Police, on patrol',
    schedule: ['roam', 'roam', 'roam', null],
    convos: [
      { line: 'Morning! Lock your bike, even for five minutes.', choices: [
        { id: 'thanks', label: 'Say thanks', fx: { happiness: 4, social: 3 }, reply: 'Anytime. Have a good one.' } ] },
      { line: 'Game day traffic is wild. Walk, don’t drive.', choices: [
        { id: 'busy', label: 'Ask about the busiest day of the year', fx: { social: 4, happiness: 2 }, reply: 'Home games. Eighty thousand guests. We still love it.' } ] },
      { line: 'If you ever need a safe walk home at night, just call.', choices: [
        { id: 'good', label: 'Say that’s good to know', fx: { happiness: 5, social: 2 }, reply: 'That’s what we’re here for.' } ] },
    ] },
  servicedog: { uncommon: 0.3, name: 'Service dog in training', about: 'A very good girl in training. Ask her handler first. Guaranteed to make your day.', title: 'Walking with her handler',
    schedule: ['roam', 'roam', null, null],
    convos: [
      { line: 'A golden retriever in a “service dog in training” vest trots by with her handler.', choices: [
        { id: 'ask', label: 'Ask the handler if you can say hi', fx: { happiness: 8, social: 3 }, reply: 'Handler: “She’s on a break, go ahead!” Best thirty seconds of your day.' },
        { id: 'work', label: 'Smile and let her keep working', fx: { happiness: 4 }, reply: 'The handler nods. Never distract a working dog.' } ] },
      { line: 'The same golden retriever spots you and wags. She remembers you.', choices: [
        { id: 'train', label: 'Ask what she’s training for', fx: { happiness: 6, social: 3 }, reply: 'Handler: “Mobility support. She’ll help someone open doors, literally.”' } ] },
    ] },
  uscfan: { name: 'Visiting USC fan', about: 'Lost, cold and very red. Point him the right way and you\u2019ll have a story for your friends.', title: 'Wandering campus in cardinal and gold', rare: true,
    spawn: { chance: 0.12, slots: [0, 1, 2], spot: 'roam' },
    convos: [
      { line: 'Nice campus. Notre Dame should just join a conference already.', choices: [
        { id: 'defend', label: 'Defend the Irish staying independent', fx: { happiness: 4, social: 2 }, reply: 'Fine, fine. See you at the rivalry game.' },
        { id: 'shillelagh', label: 'Remind him who has the Jeweled Shillelagh', fx: { happiness: 5, social: 2 }, reply: 'For now! ...Okay, the Grotto is beautiful. I’ll give you that.' } ] },
      { line: 'Our weather is better, you know.', choices: [
        { id: 'tailgate', label: 'Invite him to a tailgate anyway', fx: { social: 6, happiness: 2 }, reply: 'You people are too nice. It’s unsettling.' },
        { id: 'winter', label: 'Warn him about South Bend winters', fx: { happiness: 3 }, reply: 'Wait, it snows here? Like, actual snow?' } ] },
    ] },
  bandmember: { name: 'Band trumpeter', about: 'Practices the Victory March everywhere. Hum along and you\u2019ll make a friend.', title: 'Marching across campus with a trumpet', rare: true,
    spawn: { chance: 0.14, slots: [0, 1, 2], spot: 'roam' },
    quiz: { chance: 0.4, right: { happiness: 6, social: 4 }, wrong: { happiness: -2 },
      rightReply: 'Ha! You\u2019d make the band.', wrongReply: a => `Nope, it\u2019s ${a}. Come to Concert on the Steps.`,
      bank: [
        { q: 'The Band of the Fighting Irish is the oldest university band in the country. Founded in...', options: ['1845', '1912', '1960'], answer: 0 },
        { q: 'Before home games, the band plays a concert on the steps of which building?', options: ['Bond Hall', 'The library', 'The stadium'], answer: 0 },
        { q: 'What does the band play after every Irish touchdown?', options: ['The Notre Dame Victory March', 'Sweet Caroline', 'The Hokey Pokey'], answer: 0 },
      ] },
    convos: [
      { line: '*plays the first four notes of the Victory March, slightly off* ...I\u2019m warming up.', choices: [
        { id: 'hum', label: 'Hum the rest of it', fx: { happiness: 6, social: 3 }, reply: 'Cheer, cheer for old Notre Dame! Congrats, you\u2019re in the band now. Unofficially.' },
        { id: 'sleep', label: 'Ask if the trumpet section ever sleeps', fx: { happiness: 4, energy: 3 }, reply: 'Band camp was in August. We haven\u2019t slept since.' } ] },
      { line: 'On game day we march from Bond Hall to the stadium and thousands of people follow us. It\u2019s a parade with legs.', choices: [
        { id: 'follow', label: 'Promise to follow the band on Saturday', fx: { social: 6, happiness: 3 }, reply: 'Be loud during the Victory March. We can hear you. Mostly.' } ] },
      { line: 'My shako weighs more than my textbooks. The plume has its own Instagram.', choices: [
        { id: 'plume', label: 'Ask to touch the plume', fx: { happiness: 7 }, reply: 'Absolutely not. ...Okay, one touch.' },
        { id: 'join', label: 'Ask how to join the band', fx: { social: 4, happiness: 2 }, reply: 'Washington Hall. Bring your instrument and your lungs.' } ] },
    ] },
  miamifan: { name: 'Visiting Miami fan', about: 'Gold chain, orange everything, cold. Still not over 1988. Oddly good company.', title: 'Wandering campus in orange and green', rare: true,
    spawn: { chance: 0.12, slots: [0, 1, 2], spot: 'roam' },
    convos: [
      { line: 'It\u2019s all about the U! ...Why is it this cold? It\u2019s October.', choices: [
        { id: 'hoodie', label: 'Point her to the bookstore hoodies', fx: { social: 5, happiness: 3 }, reply: 'Navy and gold? I\u2019ll wear it inside out. Tell no one.' },
        { id: 'snow', label: 'Warn him about snow in South Bend', fx: { happiness: 5 }, reply: 'Snow? Like in the movies? Okay, now I\u2019m staying till November.' } ] },
      { line: 'Check the chain. We give it to whoever forces a turnover.', choices: [
        { id: 'chain', label: 'Ask to try on the turnover chain', fx: { happiness: 6, social: 3 }, reply: 'Careful, it weighs more than you. ...Okay, you look incredible.' },
        { id: 'history', label: 'Bring up 1988', fx: { happiness: 7, social: 2 }, reply: 'We don\u2019t talk about 1988. ...Fine. 31\u201330. Great game. I hate it.' } ] },
      { line: 'That mosaic on your library is way bigger than I thought.', choices: [
        { id: 'tailgate', label: 'Invite her to a tailgate anyway', fx: { social: 7, happiness: 2 }, reply: 'You people are suspiciously nice. Is this a trick? I\u2019m coming anyway.' } ] },
    ] },
  roommate: { name: 'Sam, your roommate', about: 'Steals your snacks, shares their notes. Always has a dinner plan, and some Wi-Fi drama.', title: 'Sophomore, chemistry major',
    schedule: ['dining', 'library', 'dorm', 'dorm'],
    convos: [
      { line: 'Did you take my charger?', choices: [
        { id: 'plans', label: 'Make dinner plans to make up for it', fx: { social: 6, happiness: 2 }, reply: 'Six o’clock, usual table. Don’t be late or the waffles go.' },
        { id: 'deny', label: 'Deny everything', fx: { happiness: 2, social: 1 }, reply: 'It’s literally plugged in on your side.' } ] },
      { line: 'North Dining Hall is better and you know it.', choices: [
        { id: 'south', label: 'Defend South Dining Hall', fx: { social: 4, happiness: 3 }, reply: 'We will never agree, and that’s our friendship.' } ] },
      { line: 'The dorm wifi is down again.', choices: [
        { id: 'vent', label: 'Complain together', fx: { happiness: 3, social: 3 }, reply: 'It’s not just you. It’s never just you.' },
        { id: 'study', label: 'Suggest studying at the library', fx: { grades: 3, social: 2 }, reply: 'Fine. But we’re getting snacks after.' } ] },
    ] },
  footballers: { uncommon: 0.5, name: 'Irish football players', about: 'They walk in packs of two or three. Know your Irish football and one of them might put in a word with Coach.', title: 'Walking to class between practices', group: ['Liam, #58 linebacker', 'Andre, #21 running back', 'Kieran, #77 left tackle', 'Mateo, #9 safety'],
    quiz: { chance: 0.6, right: { social: 6, happiness: 4 }, wrong: { social: -5, happiness: -4 },
      rightReply: 'Respect. You know your Irish football. Walk-on tryouts are at Rockne: tell Coach I sent you.', wrongReply: a => `Bro. It\u2019s ${a}. Come to more games.`,
      bank: [
        { q: 'Domer test: what do we tap on the way out to the field?', options: ['A horseshoe', 'The \u201cPlay Like a Champion Today\u201d sign', 'The Golden Dome'], answer: 1 },
        { q: 'How many Heisman Trophy winners has Notre Dame had?', options: ['3', '7', '12'], answer: 1 },
        { q: 'What\u2019s our fight song called?', options: ['Hail to the Victors', 'Notre Dame Victory March', 'Rocky Top'], answer: 1 },
        { q: 'What trophy goes to the winner of Notre Dame vs USC?', options: ['The Jeweled Shillelagh', 'The Golden Boot', 'The Old Oaken Bucket'], answer: 0 },
        { q: 'Who coached the Irish in the 1920s?', options: ['Knute Rockne', 'Lou Holtz', 'Ara Parseghian'], answer: 0 },
        { q: 'What are Notre Dame\u2019s colors?', options: ['Green and white', 'Blue and gold', 'Red and gold'], answer: 1 },
      ] },
    schedule: ['roam', 'roam', 'roam', null], Saturday: ['roam', 'stadium', null, null],
    convos: [
      { line: 'Coach says no waffles before practice. Tragic.', choices: [
        { id: 'tip', label: 'Ask for a workout tip', fx: { health: 4, energy: -2 }, reply: 'Squats. Then more squats. Then sleep.' },
        { id: 'selfie', label: 'Ask for a selfie', fx: { social: 5, happiness: 2 }, reply: 'Quick one, I’m late for film study.' } ] },
      { line: 'You coming Saturday? Students stand the whole game.', choices: [
        { id: 'luck', label: 'Wish them luck', fx: { happiness: 3, social: 3 }, reply: 'Appreciate it! Be loud in the student section.' } ] },
      { line: 'Got a stats exam tomorrow. Between practices.', choices: [
        { id: 'help', label: 'Offer to study together', fx: { grades: 3, social: 4, energy: -3 }, reply: 'Deal. Library, second floor, after lift.' } ] },
    ] },
  irishguard: { name: 'Irish Guard', about: 'Kilt, bearskin hat, zero smiles on duty. Game days only. Make him crack a grin if you can.', title: 'Kilted band guard, game days only', rare: true,
    spawn: { chance: 0.7, slots: [0, 1], spot: 'dome', weekday: 'Saturday' },
    convos: [
      { line: 'Stand tall. Taller than that.', choices: [
        { id: 'kilt', label: 'Ask about the kilt', fx: { happiness: 5, social: 3 }, reply: 'It’s a uniform, not a skirt. And yes, it’s cold.' } ] },
      { line: 'The band steps off from the Dome soon.', choices: [
        { id: 'march', label: 'Ask to march along', fx: { happiness: 6, energy: -3, social: 2 }, reply: 'Keep up, and keep in step.' } ] },
    ] },
  leprechaun: { name: 'The Leprechaun', about: 'Will challenge you to a jig. Hard to find, impossible to forget.', title: 'Wanders the quad', rare: true,
    quiz: { chance: 0.4, right: { happiness: 8 }, wrong: { happiness: -2 },
      rightReply: 'Ye know yer stuff! The luck o\u2019 the Irish is with ye.', wrongReply: a => `Ha! It\u2019s ${a}, ye goose.`,
      bank: [
        { q: 'Riddle me this: what\u2019s on top of the Golden Dome?', options: ['A statue of Mary', 'A clock', 'A leprechaun'], answer: 0 },
        { q: 'What\u2019s a \u201cDomer\u201d?', options: ['A roof tile', 'Any Notre Dame student', 'A football play'], answer: 1 },
      ] },
    spawn: { chance: 0.14, slots: [0, 1, 2], spot: 'quad' },
    convos: [
      { line: 'Top o’ the mornin’!', choices: [
        { id: 'five', label: 'High five!', fx: { happiness: 6, social: 6 }, reply: 'Now that’s the spirit!' },
        { id: 'gold', label: 'Ask for gold', fx: { happiness: 6 }, reply: 'Ha! Gold’s not for givin’. But here’s a wink and a good day to ye.' } ] },
      { line: 'Cheer loud on Saturday!', choices: [
        { id: 'jig', label: 'Dance the jig with him', fx: { happiness: 7, social: 4, energy: -3 }, reply: 'Ye’ve got the feet for it!' } ] },
    ] },
  rockne: { name: 'The Ghost of Knute Rockne', about: 'Still coaching, technically. Haunts the stadium after dark, only a couple of times a semester, and once you\u2019ve met him he\u2019s gone.', title: 'The stadium after dark', rare: true, legendary: true,
    spawn: { slots: [2, 3], spot: 'stadium', oncePerGame: true },
    convos: [
      { line: '...you can see me? Not many can. What are you building here?', choices: [
        { id: 'listen', label: 'Listen to the old coach', fx: { health: 10, happiness: 10 }, reply: 'Play for something bigger than yourself. Now go on, get some sleep.' },
        { id: 'play', label: 'Ask him to draw up a play', fx: { grades: 5, happiness: 5 }, reply: 'Same as any test: know your assignment, then outwork everyone.' } ] },
    ] },
  gipper: { name: 'The Ghost of George Gipp', about: 'Locked out since 1920. Some nights you can hear him at Washington Hall, a couple of times a semester at most.', title: 'Washington Hall at night', rare: true, legendary: true,
    spawn: { slots: [3], spot: 'washington', oncePerGame: true },
    convos: [
      { line: 'Locked out again. Curfew was stricter in 1920.', choices: [
        { id: 'curfew', label: 'Tell him curfew isn’t a thing anymore', fx: { happiness: 10, energy: 10 }, reply: 'No curfew? Then what am I doing out here? Go get some sleep, kid.' },
        { id: 'coat', label: 'Offer him your coat', fx: { social: 8, health: 6 }, reply: 'Kind of you. Keep it. You’ll need it more than I do.' } ] },
    ] },
  montana: { name: 'Joe Montana', about: 'Back on campus for a home-game Saturday or two. Catch him if you can; he won\u2019t wait around.', title: 'Back on campus for a home game', rare: true, legendary: true,
    spawn: { slots: [0, 1], spot: 'stadium', weekday: 'Saturday', oncePerGame: true },
    convos: [
      { line: 'Fourth quarter, down by a lot? That\u2019s just the part of the game where it gets fun.', choices: [
        { id: 'calm', label: 'Ask how he stays calm under pressure', fx: { happiness: 10, grades: 4 }, reply: 'Slow it down. One play at a time. Your midterm works the same way.' },
        { id: 'throw', label: 'Ask for a throwing tip', fx: { health: 6, happiness: 8, social: 4 }, reply: 'Feet first, then the arm. Most people forget the feet.' } ] },
      { line: 'People ask about the comebacks. I mostly remember the teammates.', choices: [
        { id: 'team', label: 'Ask what makes a great team', fx: { social: 10, happiness: 6 }, reply: 'Everybody knows their job, and nobody cares who gets the credit.' } ] },
    ] },
  sorin: { name: 'The Ghost of Father Sorin', about: 'Rebuilt the Main Building bigger after a fire, so a bad week won\u2019t scare him. Walks under the Dome after dark, a couple of times a semester.', title: 'The Main Building after dark', rare: true, legendary: true,
    spawn: { slots: [2, 3], spot: 'dome', oncePerGame: true },
    convos: [
      { line: 'When this building burned, we built it bigger.', choices: [
        { id: 'restart', label: 'Ask how to start over after a bad week', fx: { happiness: 10, grades: 4 }, reply: 'Count what is left, not what is lost. Then begin again, bigger.' } ] },
    ] },
};

// ---------------------------------------------------------------------
// More to talk about. Each entry adds conversations (convos) and quiz
// questions (quiz) to a person when the game loads, so a writer can add
// lines here without touching any rule. newQuiz gives a quiz to someone who
// didn't have one. All lines are fictional.
// ---------------------------------------------------------------------
const MORE_TALK = {
  joe: {
    convos: [
      { line: 'My code worked on the first try once. I still don’t trust it.', choices: [
        { id: 'trust', label: 'Ask how to test your code', fx: { grades: 4, energy: -3 }, reply: 'Write the test first. Then make it pass. Then make it pretty.' },
        { id: 'laugh', label: 'Laugh and say same', fx: { happiness: 4, social: 2 }, reply: 'Every programmer has that story. Most of us still have trust issues.' } ] },
      { line: 'If your game crashes in DeBart during your demo, that’s a feature called “live debugging.”', choices: [
        { id: 'demo', label: 'Ask how to survive demo day', fx: { grades: 3, happiness: 2 }, reply: 'Record a backup video. Then pray at the Grotto. In that order.' },
        { id: 'blame', label: 'Blame the DeBart Wi-Fi in advance', fx: { happiness: 5 }, reply: 'A classic. The Wi-Fi has been blamed for more bugs than I have.' } ] },
      { line: 'Tell the AI what you want, what you have and what “done” looks like. It’s not a mind reader. Neither am I.', choices: [
        { id: 'prompt', label: 'Ask for a prompt template', full: true, fx: { grades: 4, happiness: 2 }, reply: 'Goal, context, constraints, example, check. Tape it to your laptop.' },
        { id: 'chat', label: 'Ask if he talks to AI more than people', fx: { happiness: 3, social: 2 }, reply: 'Only during grading season.' } ] },
      { line: 'Most people use AI like a search box. Treat it like a teammate: give it a job, then check its work.', choices: [
        { id: 'quizme', label: 'Ask how to make AI quiz you before an exam', full: true, fx: { grades: 5, happiness: 2 }, reply: 'Paste your notes and ask it to quiz you, one question at a time, and to wait for your answer. Then ask what you keep getting wrong.' },
        { id: 'checkit', label: 'Ask how to tell when AI is wrong', full: true, fx: { grades: 3, happiness: 2, social: 2 }, reply: 'Ask it to show its steps, then test one step yourself. If it can\u2019t explain it, don\u2019t trust it.' } ] },
      { line: 'The best AI users I know are great at explaining what they want. That\u2019s a people skill.', choices: [
        { id: 'explain', label: 'Ask how to explain a task to AI', full: true, fx: { grades: 4, social: 2, happiness: 2 }, reply: 'Pretend it\u2019s a smart new teammate on day one: the goal, what you already have, and what “done” looks like.' },
        { id: 'habit', label: 'Ask how to make AI a daily habit', full: true, fx: { happiness: 4, energy: 4 }, reply: 'Start with your most boring task each day. Let AI do the first draft, you do the thinking.' } ] },
      { line: 'Variable names are love letters to future you. Please stop naming things “x2_final_FINAL.”', choices: [
        { id: 'rename', label: 'Promise to rename your variables', fx: { grades: 3 }, reply: 'Future you just felt a warm feeling and doesn’t know why.' },
        { id: 'confess', label: 'Confess you have a file called game_v7_real.py', fx: { happiness: 4, social: 2 }, reply: 'v7 is fine. It’s v8_real_REAL that worries me.' } ] },
    ],
    quiz: [
      { q: 'What does "hello".upper() return?', options: ['"HELLO"', '"Hello"', 'An error'], answer: 0 },
      { q: 'Which symbol starts a comment in Python?', options: ['//', '#', '<!--'], answer: 1 },
      { q: 'What does 2 ** 3 give in Python?', options: ['6', '8', '9'], answer: 1 },
      { q: 'list(range(1, 4)) is...', options: ['[1, 2, 3, 4]', '[0, 1, 2, 3]', '[1, 2, 3]'], answer: 2 },
      { q: 'You use a variable that doesn’t exist yet. Python raises a...', options: ['NameError', 'TypeError', 'Happy accident'], answer: 0 },
      { q: 'Which can you change after you make it: a list or a tuple?', options: ['A tuple', 'A list', 'Neither'], answer: 1 },
      { q: 'In this course, what do you build before the screen?', options: ['The data and the rules', 'The title screen', 'The theme song'], answer: 0 },
      { q: 'An AI gives you code you don’t understand. Best next step?', options: ['Ask it to explain each line, then test it', 'Paste it in and hope', 'Submit it immediately'], answer: 0 },
      { q: 'A good prompt to an AI includes...', options: ['Your goal, context and what “done” looks like', 'Only the word “fix”', 'As many emojis as possible'], answer: 0 },
      { q: 'An AI confidently cites a source you can’t find. That’s called a...', options: ['Hallucination', 'Compilation', 'Feature'], answer: 0 },
    ],
  },
  ackermann: {
    convos: [
      { line: 'A budget is just telling your money where to go instead of wondering where it went.', choices: [
        { id: 'plan', label: 'Ask for a 3-line student budget', fx: { happiness: 4, grades: 1 }, reply: 'Needs, wants, savings. Pay savings first. Pizza goes under wants. Mostly.' },
        { id: 'pizza', label: 'Ask if late-night pizza counts as a need', fx: { happiness: 4 }, reply: 'During finals week? I’ll allow it. Once.' } ] },
      { line: 'Recruiters remember two things: your handshake and whether you followed up.', choices: [
        { id: 'follow', label: 'Ask how to follow up without being weird', fx: { social: 4, grades: 1 }, reply: 'Short, specific, thankful. Three sentences. Never “per my last email.”' },
        { id: 'shake', label: 'Practice your handshake on him', fx: { social: 3, happiness: 2 }, reply: 'Firm. Not a bone crusher. You’re not trying out for Bengal Bouts.' } ] },
      { line: 'Compounding works on habits too. Read ten pages a day and see where you are in a year.', choices: [
        { id: 'read', label: 'Ask what to read first', fx: { grades: 3 }, reply: 'Start with an annual report. Then a good novel, to recover.' } ] },
    ],
    quiz: [
      { q: 'Assets = Liabilities + ...', options: ['Revenue', 'Equity', 'Cash'], answer: 1 },
      { q: 'If interest rates go up, existing bond prices usually...', options: ['Go up', 'Go down', 'Turn into gold'], answer: 1 },
      { q: 'What does ROI stand for?', options: ['Return on investment', 'Rate of inflation', 'Risk of interest'], answer: 0 },
      { q: 'Which statement shows cash coming in and going out?', options: ['The balance sheet', 'The cash flow statement', 'Your Venmo history'], answer: 1 },
    ],
  },
  freeman: {
    convos: [
      { line: 'Every player taps the “Play Like a Champion Today” sign. Students can play like champions in class too.', choices: [
        { id: 'class', label: 'Ask what that means for a student', fx: { grades: 3, happiness: 3 }, reply: 'Show up early, sit in the front, and ask the question everyone else is scared to ask.' },
        { id: 'tap', label: 'Ask if you can tap the sign', fx: { happiness: 7 }, reply: 'Earn it. Walk on, then we’ll talk.' } ] },
      { line: 'We lift at six in the morning. What time do you get up?', choices: [
        { id: 'truth', label: 'Tell the truth: 10:45', fx: { happiness: 4, social: 2 }, reply: 'Tomorrow, try 10:30. Small wins.' },
        { id: 'lie', label: 'Say “Six, Coach. Obviously.”', fx: { happiness: 2, energy: 4 }, reply: 'Great. I’ll see you at the Rockne at six then.' } ] },
      { line: 'Next play mentality. Bad quiz? Next play. Bad breakup? Next play.', choices: [
        { id: 'next', label: 'Ask how to stop replaying mistakes', fx: { happiness: 7, health: 1 }, reply: 'Learn one thing from it, write it down, then let it go. The scoreboard only cares about the next snap.' } ] },
      { line: 'The student section stood for four hours last week. You all were the twelfth man.', choices: [
        { id: 'pushups', label: 'Brag about your push-up count', fx: { social: 4, happiness: 3 }, reply: 'Score more points so you have to do more. Deal?' },
        { id: 'legs', label: 'Admit your legs still hurt', fx: { happiness: 4, health: 2 }, reply: 'Stretch. Hydrate. You’ll do it again Saturday.' } ] },
    ],
    newQuiz: { chance: 0.3, right: { happiness: 5, energy: 4 }, wrong: { happiness: -2 },
      rightReply: 'That’s right. You know your history.', wrongReply: a => `It’s ${a}. Every Domer should know that one.`,
      bank: [
        { q: 'Which Irish legend helped make the forward pass famous in 1913?', options: ['Knute Rockne', 'Lou Holtz', 'Ara Parseghian'], answer: 0 },
        { q: 'In 1928, the team was asked to “win one for” whom?', options: ['The Gipper', 'The Dome', 'The Leprechaun'], answer: 0 },
        { q: 'Notre Dame Stadium is nicknamed “The House that ___ Built.”', options: ['Sorin', 'Rockne', 'Hesburgh'], answer: 1 },
      ] },
  },
  fatherbob: {
    convos: [
      { line: 'Have you found your favorite spot on campus yet? Mine changes with the seasons.', choices: [
        { id: 'lakes', label: 'Say the lakes at sunset', fx: { happiness: 7, health: 2 }, reply: 'A good choice. St. Mary’s or St. Joseph’s, it’s hard to lose.' },
        { id: 'sdh', label: 'Say South Dining Hall, specifically the waffle bar', fx: { happiness: 6, social: 2 }, reply: 'An honest answer. I respect it.' } ] },
      { line: 'Every student here is more than a GPA. Do you remember that on hard days?', choices: [
        { id: 'remind', label: 'Admit you forget sometimes', fx: { happiness: 9 }, reply: 'Then let me remind you: you belong here.' },
        { id: 'proud', label: 'Tell him something you’re proud of', fx: { happiness: 6, social: 3 }, reply: 'That’s wonderful. Write it down for the next hard day.' } ] },
      { line: 'People ask what the president does all day. Mostly I say hello to people. It’s the best part.', choices: [
        { id: 'hello', label: 'Say hello properly, with a handshake', fx: { happiness: 5, social: 4 }, reply: 'A firm handshake! Professor Ackermann has been busy.' } ] },
    ],
  },
  fatherpete: {
    convos: [
      { line: 'Lent tip, even in the fall: give up complaining about the dining hall for one day.', choices: [
        { id: 'try', label: 'Accept the challenge', fx: { happiness: 6, social: 2 }, reply: 'Report back tomorrow. Honesty counts.' },
        { id: 'cant', label: 'Say that’s asking a lot', fx: { happiness: 4 }, reply: 'Start with lunch. Baby steps.' } ] },
      { line: 'The Basilica bells ring on the hour. Some students say they’re a reminder to breathe.', choices: [
        { id: 'breathe', label: 'Take a breath with him', fx: { happiness: 7, health: 2 }, reply: 'There. That one was free.' } ] },
      { line: 'Retreat this weekend? Phones off, good food, better conversations.', choices: [
        { id: 'retreat', label: 'Ask what happens on a retreat', fx: { happiness: 5, social: 4 }, reply: 'You talk, you listen, you sleep more than you have all semester.' },
        { id: 'phone', label: 'Ask if “phones off” is negotiable', fx: { happiness: 3 }, reply: 'It is not. You’ll survive. Probably thrive.' } ] },
      { line: 'Even the Grotto candles burn out. Then someone lights a new one. Rest is part of the plan.', choices: [
        { id: 'rest', label: 'Promise to sleep tonight', fx: { happiness: 6, energy: 4 }, reply: 'I’ll hold you to it. Nine hours. Doctor’s orders, and I’m not a doctor.' } ] },
    ],
  },
  tommendoza: {
    convos: [
      { line: 'A great company is just a lot of people who decided to help each other win.', choices: [
        { id: 'win', label: 'Ask how a team learns to win together', fx: { grades: 3, happiness: 3 }, reply: 'Celebrate the small wins out loud. People repeat what gets noticed.' },
        { id: 'sales', label: 'Ask how to get better at selling an idea', fx: { happiness: 4, social: 2 }, reply: 'Listen twice as long as you talk. Then solve the problem they actually have.' } ] },
      { line: 'Read widely. The best business ideas usually come from somewhere else.', choices: [
        { id: 'read', label: 'Ask for one book recommendation', fx: { grades: 4 }, reply: 'Anything that changes your mind. That’s the whole test.' } ] },
    ],
    newQuiz: { chance: 0.6, right: { grades: 5, social: 2 }, wrong: { happiness: -2 },
      rightReply: 'Exactly right. You’ll do well out there.', wrongReply: a => `Close, but it’s ${a}. Ask a classmate to walk you through it.`,
      bank: [
        { q: 'A company’s market capitalization is...', options: ['Share price × number of shares', 'Its total debt', 'Its yearly revenue'], answer: 0 },
        { q: 'Owning a share of stock means you own...', options: ['A loan to the company', 'A small slice of the company', 'A coupon'], answer: 1 },
      ] },
  },
  olsen: {
    newQuiz: { chance: 1, right: { grades: 4, social: 2 }, wrong: { happiness: -2 },
      rightReply: 'Nice. That’s exam material.', wrongReply: a => `It’s ${a}. We’ll cover it Thursday.`,
      bank: [
        { q: 'The Shirt sells out every year. The biggest reason?', options: ['Identity: it says who you are', 'It\u2019s the cheapest shirt', 'It\u2019s waterproof'], answer: 0 },
        { q: 'A brand is mostly...', options: ['What people say about you when you leave the room', 'Your logo', 'Your price'], answer: 0 },
        { q: 'A recruiter skims a résumé for about...', options: ['Six seconds', 'Six minutes', 'An hour'], answer: 0 },
        { q: 'The 4 Ps of marketing: Product, Price, Place and...', options: ['Promotion', 'Pizza', 'Profit'], answer: 0 },
        { q: 'An A/B test compares...', options: ['Two versions to see which works better', 'Two students’ grades', 'A and B dining halls'], answer: 0 },
        { q: 'In a social post, “CTA” stands for...', options: ['Call to action', 'Click the ad', 'Cute tailgate animal'], answer: 0 },
        { q: 'A target market is...', options: ['Everyone', 'The group of customers you most want to reach', 'A store at Eddy Street'], answer: 1 },
      ] },
  },
  reed: {
    convos: [
      { line: 'People spend more time picking a dorm room rug than picking a retirement fund.', choices: [
        { id: 'rug', label: 'Defend your rug choice', fx: { happiness: 4, social: 2 }, reply: 'It’s a nice rug. Invest anyway.' },
        { id: 'fund', label: 'Ask how to pick a fund', fx: { grades: 3 }, reply: 'Low fees, broad market, long time. Boring is beautiful.' } ] },
      { line: 'Time in the market beats timing the market. Ask anyone who tried to time it.', choices: [
        { id: 'time', label: 'Ask why timing is so hard', fx: { grades: 3 }, reply: 'You have to be right twice: when to leave and when to come back.' } ] },
    ],
    newQuiz: { chance: 0.3, right: { grades: 4, happiness: 2 }, wrong: { happiness: -2 },
      rightReply: 'Correct. You’d make a good AIM analyst.', wrongReply: a => `It’s ${a}. Fees and patience, remember?`,
      bank: [
        { q: 'An index fund tries to...', options: ['Beat the market every year', 'Track a market index like the S&P 500', 'Pick the hottest stock'], answer: 1 },
        { q: 'A 1% yearly fee on $10,000 costs about...', options: ['$1', '$10', '$100'], answer: 2 },
        { q: 'Over long periods, which has usually grown more?', options: ['Stocks', 'A savings account', 'A jar under your bed'], answer: 0 },
      ] },
  },
  angst: {
    newQuiz: { chance: 0.45, right: { grades: 4, social: 2 }, wrong: { happiness: -2 },
      rightReply: 'Exactly. You think like a strategist.', wrongReply: a => `It’s ${a}. We’ll workshop that in class.`,
      bank: [
        { q: 'SWOT stands for Strengths, Weaknesses, Opportunities and...', options: ['Threats', 'Targets', 'Timelines'], answer: 0 },
        { q: 'Porter’s Five Forces looks at...', options: ['How competitive an industry is', 'A company’s five best employees', 'Five-year plans'], answer: 0 },
        { q: 'A consultant’s first job on a project is usually to...', options: ['Understand the client’s actual problem', 'Make the slides pretty', 'Send the invoice'], answer: 0 },
        { q: 'A “competitive advantage” is...', options: ['Something you do better that rivals can’t easily copy', 'A lower price this week', 'A bigger office'], answer: 0 },
        { q: 'MECE, a consulting habit, means ideas should be...', options: ['Mutually exclusive, collectively exhaustive', 'Mostly easy, completely elegant', 'Made early, checked eventually'], answer: 0 },
      ] },
    convos: [
      { line: 'Consulting rule one: the client knows their problem better than you do. Your job is to listen first.', choices: [
        { id: 'listen', label: 'Ask how to listen better', fx: { social: 4, grades: 2 }, reply: 'Ask “why?” five times. Then shut up and write it down.' } ] },
    ],
  },
  battalio: {
    quiz: [
      { q: 'You buy at $50 and sell at $60. Your return is...', options: ['10%', '20%', '60%'], answer: 1 },
      { q: '“Liquidity” means...', options: ['How easily you can sell for cash', 'How much water the lakes hold', 'A company’s profit'], answer: 0 },
      { q: 'An order to buy only at $20 or less is a...', options: ['Market order', 'Limit order', 'Lucky order'], answer: 1 },
    ],
  },
  usher: {
    convos: [
      { line: 'I’ve seen students propose at Touchdown Jesus. I’ve seen them break up at First Down Moses. Location matters.', choices: [
        { id: 'where', label: 'Ask where the best date spot is', fx: { happiness: 5, social: 3 }, reply: 'The lakes at sunset. Or the Grotto, if you want her mom to like you.' } ] },
      { line: 'In my day the student section had one rule: don’t sit down. Still the rule.', choices: [
        { id: 'stand', label: 'Promise to stand the whole game', fx: { happiness: 4, social: 4 }, reply: 'Good. Stretch your calves. I’m serious.' } ] },
      { line: 'Gate D wisdom: an umbrella opens faster than a poncho, and the lines are shorter in the third quarter.', choices: [
        { id: 'more', label: 'Ask for more gate wisdom', fx: { happiness: 6 }, reply: 'Never trust a forecast from a visiting fan.' } ] },
    ],
    quiz: [
      { q: 'What do students call the mural on the library?', options: ['Touchdown Jesus', 'The Big Window', 'The Hesburgh Hello'], answer: 0 },
      { q: 'The Father Corby statue, hand raised, is nicknamed...', options: ['Fair Catch Corby', 'Stop Sign Corby', 'Taxi Corby'], answer: 0 },
      { q: 'In which year did a fire destroy the Main Building?', options: ['1879', '1929', '1968'], answer: 0 },
      { q: 'Who coached the Irish to the 1988 national title?', options: ['Lou Holtz', 'Knute Rockne', 'Frank Leahy'], answer: 0 },
    ],
  },
  ndpd: {
    convos: [
      { line: 'Biggest crime wave this month? Stolen dining hall cookies. We’re watching.', choices: [
        { id: 'confess', label: 'Nervously ask about the statute of limitations', fx: { happiness: 6, social: 2 }, reply: 'For cookies? One semester. You’re almost in the clear.' },
        { id: 'safe', label: 'Ask for a serious safety tip', fx: { happiness: 3, health: 2 }, reply: 'Walk with friends at night, and keep your phone charged.' } ] },
      { line: 'Lost and found update: forty-two water bottles, nine left shoes and one very confused goose.', choices: [
        { id: 'goose', label: 'Ask about the goose', fx: { happiness: 7 }, reply: 'He’s fine. He has a lawyer now.' } ] },
      { line: 'Snow’s coming. Walk like a penguin on the ice: small steps, weight forward.', choices: [
        { id: 'penguin', label: 'Practice the penguin walk with him', fx: { happiness: 5, social: 3, health: 1 }, reply: 'Perfect form. You’re ready for South Bend in January.' } ] },
    ],
  },
  servicedog: {
    convos: [
      { line: 'The golden retriever sits perfectly still while her handler says, “She’s working on ignoring squirrels.”', choices: [
        { id: 'squirrel', label: 'Ask how it’s going', fx: { happiness: 7, social: 2 }, reply: '“Better than me during finals.”' } ] },
      { line: 'The handler grins. “She’s going to the library today. She’s better at quiet floors than most students.”', choices: [
        { id: 'study', label: 'Ask if she wants a study buddy', fx: { happiness: 6, grades: 1 }, reply: '“She does great on the 10th floor. Very focused.”' },
        { id: 'wave', label: 'Wave and let them go', fx: { happiness: 4 }, reply: 'Her tail does a very professional little wag.' } ] },
      { line: 'The dog is wearing tiny booties for the snow. She looks deeply embarrassed.', choices: [
        { id: 'boots', label: 'Tell her the booties look great', fx: { happiness: 8, social: 1 }, reply: 'The handler laughs. “Don’t encourage her. She’ll want a matching scarf.”' } ] },
    ],
  },
  uscfan: {
    convos: [
      { line: 'Your football stadium is nice. Ours has a better view of the ocean.', choices: [
        { id: 'lake', label: 'Point out you have two lakes', fx: { happiness: 4, social: 2 }, reply: 'He mutters something about “ponds.”' },
        { id: 'tj', label: 'Show him Touchdown Jesus', fx: { happiness: 6 }, reply: 'He goes quiet. Even he has to admit that’s a view.' } ] },
      { line: 'Is it always this cold here? It’s October.', choices: [
        { id: 'coat', label: 'Lend him a Notre Dame scarf', fx: { social: 6, happiness: 3 }, reply: 'He takes it. He’s secretly one of us now.' } ] },
    ],
  },
  roommate: {
    convos: [
      { line: 'I labeled my milk in the hall fridge. Someone wrote “thanks” on it. The carton was empty.', choices: [
        { id: 'detective', label: 'Offer to investigate', fx: { social: 5, happiness: 3 }, reply: 'Finally, someone who takes dairy crime seriously.' },
        { id: 'guilty', label: 'Avoid eye contact', fx: { happiness: 2, social: -1 }, reply: 'Wait. WAIT.' } ] },
      { line: 'My chemistry lab smells like burnt popcorn and regret. How was your day?', choices: [
        { id: 'share', label: 'Tell them about your day', fx: { social: 5, happiness: 3 }, reply: 'That’s worse than my lab. Want to get food?' } ] },
      { line: 'Our SYR theme ideas: “Under the Sea,” “Under the Dome,” or “Under Pressure.” Thoughts?', choices: [
        { id: 'dome', label: 'Vote for “Under the Dome”', fx: { social: 5, happiness: 4 }, reply: 'Bold. Very on brand.' },
        { id: 'pressure', label: 'Vote for “Under Pressure” (it’s midterm season)', fx: { happiness: 5, social: 2 }, reply: 'Too true. I love it.' } ] },
      { line: 'Parietals tonight at midnight. Everyone in the common room has to clear out. You in for a movie before that?', choices: [
        { id: 'movie', label: 'Yes, movie night', fx: { social: 6, happiness: 4, energy: -3 }, reply: 'I’ll make the popcorn. Not the lab kind.' } ] },
    ],
    newQuiz: { chance: 0.25, right: { social: 4, happiness: 3 }, wrong: { happiness: -2 },
      rightReply: 'Okay, you actually know things.', wrongReply: a => `It’s ${a}! How do you not know that?`,
      bank: [
        { q: 'Trivia for my chem study group: which Notre Dame legend also taught chemistry here?', options: ['Knute Rockne', 'Father Sorin', 'The Leprechaun'], answer: 0 },
        { q: 'How many fraternities and sororities does Notre Dame have?', options: ['None, the halls are the community', 'Twelve', 'Just one, very exclusive'], answer: 0 },
        { q: 'What do Domers call a dorm?', options: ['A hall', 'A house', 'A pod'], answer: 0 },
        { q: 'What does “SYR” stand for?', options: ['Screw Your Roommate', 'See You Ready', 'Sophomore Year Rush'], answer: 0 },
      ] },
  },
  footballers: {
    convos: [
      { line: 'Linebacker problems: every desk in DeBart was built for someone half my size.', choices: [
        { id: 'desk', label: 'Offer to save them an aisle seat', fx: { social: 6, happiness: 2 }, reply: 'You’re the best. Front row of the student section on Saturday, look for us.' } ] },
      { line: 'We ate twelve thousand calories today. Coach says it’s not enough. South Dining Hall says it’s too much.', choices: [
        { id: 'eat', label: 'Ask what they eat', fx: { health: 3, happiness: 3 }, reply: 'Chicken, rice, more chicken. Waffles if the nutritionist is looking away.' },
        { id: 'race', label: 'Challenge them to a waffle-eating contest', fx: { happiness: 6, social: 4, health: -2 }, reply: 'You lost. Badly. But you earned our respect.' } ] },
      { line: 'Film study is basically a group project where the professor rewinds your mistakes in front of everyone.', choices: [
        { id: 'pain', label: 'Say that sounds terrifying', fx: { happiness: 4, social: 3 }, reply: 'It is. Ten out of ten, would not recommend. Makes you better though.' } ] },
    ],
    quiz: [
      { q: 'Which movie is about a walk-on who got into a game in 1975?', options: ['Rudy', 'Rocky', 'The Blind Side'], answer: 0 },
      { q: 'Which 1924 Notre Dame backfield got a famous nickname?', options: ['The Four Horsemen', 'The Three Amigos', 'The Fab Five'], answer: 0 },
      { q: 'After every Irish score, the student section...', options: ['Does push-ups, lifting a classmate for each point', 'Sits down', 'Throws marshmallows'], answer: 0 },
    ],
  },
  irishguard: {
    convos: [
      { line: 'People ask what’s under the kilt. The answer is: dedication.', choices: [
        { id: 'tall', label: 'Ask how tall you have to be', fx: { happiness: 5, social: 2 }, reply: 'Taller than you. No offense.' } ] },
      { line: 'We march off from Bond Hall. Then past the Dome. Then the whole campus follows. Every home game.', choices: [
        { id: 'follow', label: 'Follow the band to the stadium', fx: { happiness: 8, social: 3, energy: -4 }, reply: 'Keep up. And clap on the beat.' } ] },
    ],
  },
  leprechaun: {
    convos: [
      { line: 'I’ve been practicin’ me jig since dawn. Me calves are made of granite.', choices: [
        { id: 'calves', label: 'Ask to see the calves', fx: { happiness: 7, social: 3 }, reply: 'He flexes. A nearby tour group applauds.' } ] },
      { line: 'Tell ye a secret: the beard itches somethin’ fierce in September.', choices: [
        { id: 'beard', label: 'Ask why he wears it then', fx: { happiness: 6, social: 2 }, reply: 'Tradition, lad. And it keeps me chin warm by November.' } ] },
    ],
    quiz: [
      { q: 'How many lakes are on campus?', options: ['Two: St. Mary’s and St. Joseph’s', 'One', 'Seven, but two are hiding'], answer: 0 },
      { q: '“Notre Dame” is French for...', options: ['Our Lady', 'Our Dome', 'The Lady Wins'], answer: 0 },
      { q: 'Which college sits just across the road from Notre Dame?', options: ['Saint Mary’s College', 'Boston College', 'Hogwarts'], answer: 0 },
    ],
  },
  rockne: {
    convos: [
      { line: 'They tell me a game lasts three and a half hours now. In my day we played in under two, and nobody went to the bathroom.', choices: [
        { id: 'grit', label: 'Ask how they managed that', fx: { happiness: 10, health: 8 }, reply: 'Wool uniforms, iron will and very small water cups. Go on, take care of yourself. Times change.' },
        { id: 'chem', label: 'Tell him you heard he taught chemistry', fx: { grades: 8, happiness: 6 }, reply: 'Chemistry and football are the same. Mix the right parts and something explodes. Study your formulas.' } ] },
    ],
  },
  gipper: {
    convos: [
      { line: 'They still say “win one for the Gipper.” I never asked for that. But I don’t mind.', choices: [
        { id: 'one', label: 'Promise to win one for him this week', fx: { happiness: 12, energy: 8 }, reply: 'Do it in class. That counts too.' },
        { id: 'pool', label: 'Ask if it’s true he played pool downtown', fx: { social: 8, happiness: 6 }, reply: 'A gentleman never tells. A ghost even less.' } ] },
    ],
  },
  sorin: {
    convos: [
      { line: 'I came here in the winter of 1842 with a few brothers and very little money. Is your problem bigger than that?', choices: [
        { id: 'small', label: 'Admit it isn’t', fx: { happiness: 12, grades: 3 }, reply: 'Good. Then build something with what you have.' },
        { id: 'dome', label: 'Ask if it’s true he put gold on the Dome', fx: { happiness: 8, social: 6 }, reply: 'So the whole world could see where we were. Make sure they can see you too.' } ] },
    ],
  },
};
// ---------------------------------------------------------------------
// Even more to talk about (added so a returning player can't just memorize
// the answers). Same format as MORE_TALK. Quiz options are also shuffled
// each visit (see talkOptions), so the right answer moves around.
// ---------------------------------------------------------------------
const MORE_TALK_2 = {
  joe: {
    convos: [
      { line: 'Print statements are the flashlight of debugging. Fancy tools are great, but start with the flashlight.', choices: [
        { id: 'print', label: 'Ask where to put the prints', fx: { grades: 4, energy: -2 }, reply: 'Right before the line you think is wrong, and right after. Then compare.' },
        { id: 'tools', label: 'Ask about debuggers', fx: { grades: 3, happiness: 1 }, reply: 'Breakpoints let you pause time. It’s the closest thing to a superpower this class offers.' } ] },
      { line: 'Copying code is fine. Copying code you can’t explain is not.', choices: [
        { id: 'cite', label: 'Ask how to credit code you borrowed', fx: { grades: 3, happiness: 2 }, reply: 'A comment with where it came from. Takes five seconds and saves you a very awkward meeting.' },
        { id: 'own', label: 'Promise to rewrite it in your own words', fx: { grades: 4 }, reply: 'Good. If you can rewrite it, you understand it.' } ] },
      { line: 'Every big program is just small programs holding hands.', choices: [
        { id: 'split', label: 'Ask how to break a big project into pieces', fx: { grades: 4, energy: -2 }, reply: 'One function, one job. If you need the word “and” to describe it, split it.' },
        { id: 'cute', label: 'Say that’s weirdly sweet', fx: { happiness: 4, social: 2 }, reply: 'I contain multitudes. Mostly functions.' } ] },
      { line: 'Teams that ship write things down. Teams that don’t, argue about what they agreed.', choices: [
        { id: 'notes', label: 'Ask what to write down', fx: { grades: 2, social: 3 }, reply: 'Who does what, by when, and what “done” means. One page. Pin it.' },
        { id: 'team', label: 'Vent about a teammate who vanished', fx: { happiness: 3, social: 2 }, reply: 'Message them today, kindly, with a clear ask. Then tell me if it doesn’t work.' } ] },
      { line: 'Ask the AI for three different answers, then pick. The first answer is rarely the best one.', choices: [
        { id: 'three', label: 'Ask why three', full: true, fx: { grades: 3, happiness: 2 }, reply: 'Comparing teaches you what good looks like. That’s the skill employers want.' },
        { id: 'judge', label: 'Ask how to judge which one is best', full: true, fx: { grades: 4, social: 1 }, reply: 'Decide your test before you read them. Then grade them like I grade you.' } ] },
    ],
    quiz: [
      { q: 'What does "abc"[0] return?', options: ['"a"', '"c"', '"abc"'], answer: 0 },
      { q: 'What does len("Irish") return?', options: ['5', '6', '4'], answer: 0 },
      { q: 'What is 7 % 3 in Python?', options: ['1', '2', '2.33'], answer: 0 },
      { q: 'What does type(3.0) give?', options: ['float', 'int', 'str'], answer: 0 },
      { q: 'What does int("42") + 1 give?', options: ['43', '"421"', 'An error'], answer: 0 },
      { q: 'What does "Go" + "Irish" give?', options: ['"GoIrish"', '"Go Irish"', 'An error'], answer: 0 },
      { q: 'What does "ha" * 3 give?', options: ['"hahaha"', '"ha3"', 'An error'], answer: 0 },
      { q: 'nums = [4, 8, 15]. What is nums[-1]?', options: ['15', '4', 'An error'], answer: 0 },
      { q: 'Which operator checks if two values are equal?', options: ['==', '=', '=>'], answer: 0 },
      { q: 'What does [1, 2] + [3] give?', options: ['[1, 2, 3]', '[4, 2]', '[1, 2, [3]]'], answer: 0 },
      { q: 'x = 5, then x += 2. What is x now?', options: ['7', '5', '52'], answer: 0 },
      { q: 'Which keyword sends a value back out of a function?', options: ['return', 'print', 'send'], answer: 0 },
      { q: 'What is bool(0)?', options: ['False', 'True', '0'], answer: 0 },
      { q: 'd = {"a": 1}. What does d["a"] give?', options: ['1', '"a"', 'An error'], answer: 0 },
      { q: 'Which loop keeps going as long as a condition is true?', options: ['while', 'until', 'repeat'], answer: 0 },
      { q: 'What does sorted([3, 1, 2]) return?', options: ['[1, 2, 3]', '[3, 2, 1]', '[3, 1, 2]'], answer: 0 },
      { q: 'What does "a,b,c".split(",") return?', options: ['["a", "b", "c"]', '"abc"', '["a,b,c"]'], answer: 0 },
      { q: 'What is round(2.567, 1)?', options: ['2.6', '2.5', '3'], answer: 0 },
      { q: 'Which of these is a valid Python variable name?', options: ['my_score', '2nd_score', 'my-score'], answer: 0 },
      { q: 'What does 10 / 4 give in Python 3?', options: ['2.5', '2', '3'], answer: 0 },
      { q: 'What does "Domer".lower() return?', options: ['"domer"', '"DOMER"', '"Domer"'], answer: 0 },
      { q: 'An if/else lets your program...', options: ['Choose between paths based on a condition', 'Repeat forever', 'Save a file'], answer: 0 },
      { q: 'Before you trust a fact an AI gives you, you should...', options: ['Check it against a reliable source', 'Ask it if it’s sure, then trust it', 'Trust it if it sounds confident'], answer: 0 },
      { q: 'Pasting private data into a random AI tool is...', options: ['A privacy risk: check the rules first', 'Always fine', 'Required for good answers'], answer: 0 },
    ],
  },
  ackermann: {
    convos: [
      { line: 'Compound interest is the closest thing finance has to magic. Debt uses the same spell against you.', choices: [
        { id: 'early', label: 'Ask why starting early matters', fx: { grades: 3, happiness: 2 }, reply: 'Because the last years of growth are the biggest, and you only get them if you start.' },
        { id: 'debt', label: 'Ask about credit cards', fx: { happiness: 3, grades: 1 }, reply: 'Pay the full balance every month and they’re a tool. Don’t, and they’re a trap.' } ] },
      { line: 'Every number in a model is an opinion wearing a suit.', choices: [
        { id: 'assume', label: 'Ask how to check assumptions', fx: { grades: 4 }, reply: 'Change one number at a time and watch what moves. If one guess swings everything, that’s the one to research.' },
        { id: 'suit', label: 'Ask if his opinions wear suits too', fx: { happiness: 4, social: 2 }, reply: 'Only on recruiting days.' } ] },
      { line: 'The best finance students I know are curious, not just good at math.', choices: [
        { id: 'read', label: 'Ask what to read', fx: { grades: 3, happiness: 1 }, reply: 'One annual report, cover to cover. Start with the letter from the CEO, end with the footnotes.' },
        { id: 'math', label: 'Admit math scares you a little', fx: { happiness: 4 }, reply: 'Good news: most of finance is arithmetic and patience.' } ] },
      { line: 'Diversify your investments, your friendships and your lunch spots.', choices: [
        { id: 'lunch', label: 'Ask for his lunch rotation', fx: { happiness: 3, social: 2 }, reply: 'North, South, Duncan Student Center, repeat. Risk-adjusted, it’s excellent.' },
        { id: 'invest', label: 'Ask how to start investing small', fx: { grades: 2, happiness: 2 }, reply: 'A low-cost index fund and a lot of patience. Boring is a feature.' } ] },
    ],
    quiz: [
      { q: 'Interest earned on past interest is called...', options: ['Compound interest', 'Simple interest', 'A dividend'], answer: 0 },
      { q: 'A bond is basically...', options: ['A loan you make to a company or government', 'A slice of ownership', 'A savings account'], answer: 0 },
      { q: 'When interest rates rise, prices of existing bonds usually...', options: ['Fall', 'Rise', 'Stay the same'], answer: 0 },
      { q: 'Inflation means...', options: ['Prices rise, so a dollar buys less', 'Your savings grow faster', 'Prices fall'], answer: 0 },
      { q: 'A dividend is...', options: ['Cash a company pays its shareholders', 'A fee for buying stock', 'A kind of tax'], answer: 0 },
      { q: 'The APR on a credit card is...', options: ['The yearly interest rate on what you owe', 'Your credit limit', 'Your rewards rate'], answer: 0 },
      { q: 'Paying only the minimum on a credit card each month usually...', options: ['Costs a lot in interest', 'Saves money', 'Raises your limit for free'], answer: 0 },
      { q: 'An emergency fund is...', options: ['Savings set aside for surprises', 'A loan from your parents', 'A risky stock'], answer: 0 },
      { q: 'A project with a positive net present value (NPV) is expected to...', options: ['Add value', 'Lose money', 'Carry no risk'], answer: 0 },
      { q: 'Liquidity is how easily something can be...', options: ['Turned into cash', 'Stored', 'Taxed'], answer: 0 },
      { q: 'A 401(k) is a kind of...', options: ['Retirement savings account', 'Student loan', 'Credit card'], answer: 0 },
      { q: 'Your credit score mostly reflects...', options: ['How reliably you repay what you borrow', 'How much you earn', 'Your GPA'], answer: 0 },
    ],
  },
  freeman: {
    convos: [
      { line: 'Film doesn’t lie. Watch your own tape, in football and in life.', choices: [
        { id: 'tape', label: 'Ask how to “watch your tape” as a student', fx: { grades: 3, happiness: 2 }, reply: 'After every exam, look at what you missed and why. That’s your film session.' },
        { id: 'oops', label: 'Admit you’d rather not', fx: { happiness: 3 }, reply: 'Nobody likes it. Everybody who gets better does it anyway.' } ] },
      { line: 'Sleep is the most underrated part of any training plan.', choices: [
        { id: 'sleep', label: 'Ask how much sleep he wants players to get', fx: { health: 4, happiness: 2 }, reply: 'Eight hours. The guys who sleep are the guys who don’t pull hamstrings.' },
        { id: 'allnight', label: 'Confess to an all-nighter', fx: { happiness: 2, energy: 3 }, reply: 'One is a story. Two is a pattern. Don’t let it be a pattern.' } ] },
      { line: 'Leaders talk last in the huddle. Listen first.', choices: [
        { id: 'lead', label: 'Ask how to lead a group project', fx: { social: 4, grades: 1 }, reply: 'Ask everyone what they’re good at, then put them there. Same as a depth chart.' },
        { id: 'quiet', label: 'Say you’re the quiet one', fx: { happiness: 3, social: 2 }, reply: 'Quiet leaders are still leaders. Some of my best captains barely talked.' } ] },
      { line: 'Gameday starts on Tuesday. That’s when the work happens.', choices: [
        { id: 'week', label: 'Ask what Tuesday looks like for the team', fx: { happiness: 3, energy: 2 }, reply: 'Hardest practice of the week. Saturday should feel easy by comparison.' },
        { id: 'exam', label: 'Ask how that applies to exams', fx: { grades: 3 }, reply: 'Same idea. The exam is Saturday; the studying is Tuesday.' } ] },
    ],
    quiz: [
      { q: 'How many points is a touchdown, before the extra point?', options: ['6', '7', '3'], answer: 0 },
      { q: 'A field goal is worth...', options: ['3 points', '2 points', '1 point'], answer: 0 },
      { q: 'A safety is worth...', options: ['2 points', '1 point', '3 points'], answer: 0 },
      { q: 'How many yards does the offense need for a first down?', options: ['10', '5', '15'], answer: 0 },
      { q: 'How many downs does the offense get to make those yards?', options: ['4', '3', '5'], answer: 0 },
      { q: 'How many players per team are on the field at once?', options: ['11', '10', '12'], answer: 0 },
      { q: 'How long is the field between the goal lines?', options: ['100 yards', '120 yards', '80 yards'], answer: 0 },
      { q: 'How long is a college football game, not counting overtime?', options: ['60 minutes', '90 minutes', '48 minutes'], answer: 0 },
      { q: 'An interception is...', options: ['A defender catching a pass meant for the offense', 'A missed field goal', 'A penalty'], answer: 0 },
      { q: 'Which Notre Dame coach won national titles in 1966 and 1973?', options: ['Ara Parseghian', 'Lou Holtz', 'Knute Rockne'], answer: 0 },
    ],
  },
  fatherbob: {
    convos: [
      { line: 'The Basilica bells ring through the day. Some students set their whole schedule by them.', choices: [
        { id: 'bells', label: 'Say you’ve started noticing them', fx: { happiness: 4, health: 1 }, reply: 'Then you’re becoming a Domer. Let them remind you to breathe.' },
        { id: 'late', label: 'Admit they mostly tell you you’re late', fx: { happiness: 3, social: 1 }, reply: 'That counts too. Walk, don’t run. You’ll still make it.' } ] },
      { line: 'Gratitude is a muscle. Name three good things from today.', choices: [
        { id: 'three', label: 'Name three', fx: { happiness: 5 }, reply: 'See? Harder to name than you thought, and better once you did.' },
        { id: 'one', label: 'Manage one', fx: { happiness: 3, health: 1 }, reply: 'One is a start. Tomorrow, try for two.' } ] },
      { line: 'You don’t have to be at Mass to stop in and sit for a minute. The door is open.', choices: [
        { id: 'sit', label: 'Sit with him a minute', fx: { happiness: 4, health: 2 }, reply: 'A minute of quiet goes further than an hour of worry.' },
        { id: 'faith', label: 'Say you’re not sure what you believe', fx: { happiness: 3, social: 2 }, reply: 'Honest questions are welcome here. You don’t need answers to walk in.' } ] },
      { line: 'Call your grandmother. I promise you’ll both feel better.', choices: [
        { id: 'call', label: 'Promise you will', fx: { happiness: 4, social: 2 }, reply: 'Tell her I said hello. She won’t know who I am, but she’ll like it.' },
        { id: 'text', label: 'Ask if a text counts', fx: { happiness: 3 }, reply: 'A text is good. A voice is better.' } ] },
    ],
  },
  fatherpete: {
    convos: [
      { line: 'You can’t pour from an empty cup. When did you last rest?', choices: [
        { id: 'rest', label: 'Admit it’s been a while', fx: { health: 3, happiness: 2 }, reply: 'Then tonight, rest on purpose. That’s an order from a priest.' },
        { id: 'busy', label: 'List everything you have to do', fx: { happiness: 2, social: 1 }, reply: 'That’s a lot. Pick the one thing that matters most and let the rest wait a day.' } ] },
      { line: 'Failure isn’t the opposite of success here. It’s part of the curriculum.', choices: [
        { id: 'fail', label: 'Tell him about a bad grade', fx: { happiness: 4 }, reply: 'One grade is a chapter, not the book. What will you do differently next time?' },
        { id: 'fear', label: 'Ask how to stop fearing failure', fx: { happiness: 3, health: 1 }, reply: 'Fail small and often. It gets less scary each time.' } ] },
      { line: 'The Grotto has been lit with candles for over a century. Every one is somebody’s hope.', choices: [
        { id: 'candle', label: 'Ask if he lights one too', fx: { happiness: 4, social: 1 }, reply: 'Every week. Usually for my students. Probably one for you now.' },
        { id: 'whose', label: 'Wonder who lit the others', fx: { happiness: 3, health: 1 }, reply: 'Parents, alumni, scared first-years. You’re in good company.' } ] },
      { line: 'Find people who make you better, not just people who make you laugh. Ideally both.', choices: [
        { id: 'friends', label: 'Say your floor is like that', fx: { social: 4, happiness: 2 }, reply: 'Then hold on to them. Hall friends become wedding guests.' },
        { id: 'lonely', label: 'Admit you’re still looking', fx: { happiness: 3, social: 2 }, reply: 'Join one thing and show up three times. Friendships hide in repetition.' } ] },
    ],
  },
  tommendoza: {
    convos: [
      { line: 'The best salespeople I ever met were the best listeners.', choices: [
        { id: 'listen', label: 'Ask how to get better at listening', fx: { social: 5, grades: 2 }, reply: 'Ask a question, then stay quiet three seconds longer than feels comfortable.' },
        { id: 'sell', label: 'Ask if he still sells', fx: { happiness: 4, social: 2 }, reply: 'Everyone sells. Ideas, plans, themselves. Learn to do it honestly.' } ] },
      { line: 'Your first job isn’t your forever job. Pick one where you’ll learn the most.', choices: [
        { id: 'first', label: 'Ask how to tell where you’ll learn most', fx: { grades: 3, social: 3 }, reply: 'Look at the people, not the logo. Will they teach you?' },
        { id: 'pay', label: 'Ask about picking the highest pay', fx: { happiness: 3, grades: 2 }, reply: 'Pay matters. Early on, what you learn compounds faster.' } ] },
      { line: 'Treat everyone, from the CEO to the night custodian, with the same respect. People notice.', choices: [
        { id: 'respect', label: 'Agree completely', fx: { happiness: 4, social: 3 }, reply: 'Then you already have the hardest part of business figured out.' } ] },
    ],
    quiz: [
      { q: 'Revenue is...', options: ['Money a company brings in from sales', 'Profit after all costs', 'Money it borrows'], answer: 0 },
      { q: 'A startup’s first simple version of a product is often called an...', options: ['MVP: minimum viable product', 'IPO', 'ROI'], answer: 0 },
      { q: 'An IPO is when a company...', options: ['First sells shares to the public', 'Goes bankrupt', 'Hires its first employee'], answer: 0 },
      { q: 'ROI stands for...', options: ['Return on investment', 'Rate of inflation', 'Revenue over income'], answer: 0 },
      { q: 'A company’s culture is mostly...', options: ['How people there actually work and treat each other', 'The art in the lobby', 'Its logo'], answer: 0 },
      { q: 'Profit margin is...', options: ['Profit as a share of revenue', 'Total sales', 'The number of products sold'], answer: 0 },
      { q: 'Great customer service mostly builds...', options: ['Trust and repeat customers', 'Higher taxes', 'Shorter meetings'], answer: 0 },
    ],
  },
  olsen: {
    quiz: [
      { q: 'Customer acquisition cost is...', options: ['What you spend to win one new customer', 'Your product’s price', 'Your rent'], answer: 0 },
      { q: 'A value proposition says...', options: ['Why a customer should pick you', 'How much your company is worth', 'Your return policy'], answer: 0 },
      { q: 'Splitting customers into groups with similar needs is called...', options: ['Segmentation', 'Diversification', 'Depreciation'], answer: 0 },
      { q: 'A focus group is...', options: ['A small group asked for opinions on a product', 'A study group before finals', 'A team of designers'], answer: 0 },
      { q: 'Word of mouth is...', options: ['Customers telling other people about you', 'A radio ad', 'Your slogan'], answer: 0 },
      { q: 'Positioning is about...', options: ['The place your brand holds in customers’ minds', 'Where your product sits on a shelf', 'Your office address'], answer: 0 },
      { q: 'A website’s conversion rate is...', options: ['The share of visitors who do what you hoped', 'An exchange rate', 'How fast the page loads'], answer: 0 },
      { q: 'Brand loyalty means customers...', options: ['Keep coming back to you', 'Always pay the lowest price', 'Only shop on sale'], answer: 0 },
      { q: 'A customer persona is...', options: ['A made-up profile of a typical customer', 'Your personal brand', 'A celebrity ad'], answer: 0 },
      { q: 'Primary research means...', options: ['Collecting new data yourself', 'Reading what others found', 'Researching first thing in the morning'], answer: 0 },
      { q: 'Price skimming means...', options: ['Starting high, then lowering the price over time', 'Always charging the least', 'Hiding fees'], answer: 0 },
      { q: 'Influencer marketing works mostly through...', options: ['Trust in the person recommending it', 'Lower prices', 'Longer ads'], answer: 0 },
    ],
  },
  reed: {
    convos: [
      { line: 'The stock market is a device for moving money from the impatient to the patient. Somebody smarter than me said that first.', choices: [
        { id: 'patient', label: 'Ask how to stay patient when prices drop', fx: { happiness: 3, grades: 2 }, reply: 'Don’t check daily. Decide your plan when you’re calm, then follow it when you’re not.' },
        { id: 'who', label: 'Ask who said it', fx: { grades: 2, social: 2 }, reply: 'Usually credited to Warren Buffett. Look it up; checking sources is part of investing.' } ] },
      { line: 'Most people lose money in markets by doing something, not by doing nothing.', choices: [
        { id: 'nothing', label: 'Ask what “doing nothing” looks like', fx: { grades: 3, happiness: 1 }, reply: 'Buy a broad fund, keep adding, don’t panic-sell. Boring, on purpose.' },
        { id: 'trade', label: 'Mention a friend who day-trades', fx: { happiness: 3, social: 1 }, reply: 'Ask your friend to show you a full year of results. Not just the good weeks.' } ] },
      { line: 'Students who run actual money in AIM learn more from one mistake than from a whole textbook.', choices: [
        { id: 'aim', label: 'Ask what AIM students actually do', fx: { grades: 3, social: 2 }, reply: 'Research companies, pitch them, defend the pitch, and live with the result.' },
        { id: 'mistake', label: 'Ask about his biggest mistake', fx: { happiness: 4 }, reply: 'Falling in love with a stock. Companies don’t love you back.' } ] },
    ],
    quiz: [
      { q: 'An ETF is...', options: ['A fund that trades on an exchange like a stock', 'A type of bank account', 'A government bond'], answer: 0 },
      { q: 'The S&P 500 tracks about how many large U.S. companies?', options: ['500', '50', '5,000'], answer: 0 },
      { q: 'Dollar-cost averaging means...', options: ['Investing a fixed amount on a regular schedule', 'Buying only after prices drop', 'Investing everything at once'], answer: 0 },
      { q: 'A fund’s expense ratio is...', options: ['The yearly fee it charges', 'Its return', 'The number of stocks it owns'], answer: 0 },
      { q: 'A bear market is...', options: ['A long stretch of falling prices', 'A market for outdoor gear', 'A stretch of rising prices'], answer: 0 },
      { q: 'Rebalancing a portfolio means...', options: ['Moving back to your target mix of investments', 'Selling everything', 'Checking it daily'], answer: 0 },
      { q: 'Timing the market means...', options: ['Trying to predict moves to buy low and sell high', 'Investing on the same day each month', 'Holding forever'], answer: 0 },
      { q: 'Why do index funds usually charge low fees?', options: ['They follow a list instead of paying stock pickers', 'The government pays their fees', 'They never trade at all'], answer: 0 },
      { q: 'A P/E ratio compares a stock’s price to its...', options: ['Earnings per share', 'Number of employees', 'Expenses'], answer: 0 },
      { q: 'Your investing time horizon is...', options: ['How long until you need the money', 'The hour the market opens', 'Your age'], answer: 0 },
      { q: 'Which usually helps a long-term investor most?', options: ['Starting early and staying invested', 'Checking prices every hour', 'Following hot tips'], answer: 0 },
      { q: 'After a 2-for-1 stock split, each old share becomes...', options: ['Two shares worth about half as much each', 'Two shares worth the same each', 'Half a share'], answer: 0 },
    ],
  },
  angst: {
    convos: [
      { line: 'Answer first, then the reasons. Executives read the first line and maybe the second.', choices: [
        { id: 'pyramid', label: 'Ask how to structure an email that way', fx: { grades: 4 }, reply: 'Line one: what you recommend. Lines two to four: why. Then stop.' },
        { id: 'essays', label: 'Ask if that works for essays', fx: { grades: 3, happiness: 1 }, reply: 'Your thesis is your answer. Put it where nobody can miss it.' } ] },
      { line: 'Impact is measured by what changed for people, not by how many slides you made.', choices: [
        { id: 'measure', label: 'Ask how to measure impact', fx: { grades: 3, social: 2 }, reply: 'Pick one number that matters to the people you serve, measure it before, then after.' },
        { id: 'slides', label: 'Confess your last deck had 40 slides', fx: { happiness: 3 }, reply: 'Cut it to ten. The other thirty go in the appendix, where they belong.' } ] },
      { line: 'The client usually knows the problem. They just haven’t said it out loud yet.', choices: [
        { id: 'ask', label: 'Ask what question brings it out', fx: { social: 4, grades: 1 }, reply: '“If we fix one thing this year, what should it be?” Then listen.' },
        { id: 'hard', label: 'Ask what happens when they disagree', fx: { grades: 2, happiness: 2 }, reply: 'Then you show them the data gently. Being right is useless if nobody listens.' } ] },
    ],
    quiz: [
      { q: 'A hypothesis-driven approach means you...', options: ['Start with a best guess, then test it with data', 'Collect every piece of data before thinking', 'Let the client decide everything'], answer: 0 },
      { q: 'The 80/20 rule suggests...', options: ['A few causes often drive most of the results', '80% of projects fail', 'Work 80 hours, rest 20'], answer: 0 },
      { q: '“How many pianos are in Chicago?” is an example of a...', options: ['Market sizing estimate', 'Financial audit', 'Legal question'], answer: 0 },
      { q: 'A stakeholder is...', options: ['Anyone affected by or able to affect a project', 'Only the shareholders', 'A vampire hunter'], answer: 0 },
      { q: 'Scope creep is...', options: ['A project slowly growing past what was agreed', 'A software bug', 'A slow consultant'], answer: 0 },
      { q: 'An executive summary should come...', options: ['First, with the main answer up front', 'Last, after all the details', 'Only if asked'], answer: 0 },
      { q: 'A deliverable is...', options: ['Something you promised to hand the client', 'A food delivery', 'A training session'], answer: 0 },
      { q: 'A root cause is...', options: ['The underlying reason a problem keeps happening', 'The first symptom you notice', 'A gardening tool'], answer: 0 },
      { q: 'KPI stands for...', options: ['Key performance indicator', 'Known profit increase', 'Keep planning, iterate'], answer: 0 },
      { q: 'A pilot program is...', options: ['A small test before a full rollout', 'A flight school', 'The final launch'], answer: 0 },
      { q: 'Benchmarking means...', options: ['Comparing your results with others’ best practices', 'Building park benches', 'Setting a budget'], answer: 0 },
    ],
  },
  cdonovan: {
    convos: [
      { line: 'Accounting is the language of business. Fluency pays.', choices: [
        { id: 'learn', label: 'Ask how to get fluent fast', fx: { grades: 4, energy: -2 }, reply: 'Do the practice problems by hand. Your brain learns the T-accounts through your pencil.' },
        { id: 'boring', label: 'Ask if it ever gets exciting', fx: { happiness: 3, social: 1 }, reply: 'Wait until you find your first error in someone else’s numbers. Pure thrill.' } ] },
      { line: 'Cash is a fact. Profit is an opinion. Learn both.', choices: [
        { id: 'cash', label: 'Ask what that means', fx: { grades: 3 }, reply: 'Profit depends on estimates and timing. Cash is just what’s in the bank. Watch both.' },
        { id: 'quote', label: 'Write it down for the exam', fx: { grades: 2, happiness: 2 }, reply: 'Good instinct. It might show up. Might.' } ] },
      { line: 'The CPA exam is a marathon. Start training in your head now.', choices: [
        { id: 'cpa', label: 'Ask what a CPA does', fx: { grades: 2, social: 2 }, reply: 'Audits, taxes, advising. Basically, people trust your signature.' },
        { id: 'run', label: 'Ask if he’s run an actual marathon', fx: { happiness: 3, health: 1 }, reply: 'One. The CPA exam was harder.' } ] },
    ],
    quiz: [
      { q: 'Money a company owes its suppliers is...', options: ['Accounts payable', 'Accounts receivable', 'Equity'], answer: 0 },
      { q: 'Cash, inventory and equipment are all...', options: ['Assets', 'Liabilities', 'Expenses'], answer: 0 },
      { q: 'A loan the company must repay is a...', options: ['Liability', 'Asset', 'Revenue'], answer: 0 },
      { q: 'Which statement shows what a company owns and owes on one day?', options: ['The balance sheet', 'The income statement', 'The cash flow statement'], answer: 0 },
      { q: 'The cash flow statement groups cash into operating, investing and...', options: ['Financing', 'Marketing', 'Spending'], answer: 0 },
      { q: 'Gross profit is revenue minus...', options: ['Cost of goods sold', 'All taxes', 'Dividends'], answer: 0 },
      { q: 'In accrual accounting, revenue is recorded when...', options: ['It’s earned, even if cash comes later', 'The cash arrives', 'The year ends'], answer: 0 },
      { q: 'An audit is...', options: ['An independent check of financial statements', 'A tax payment', 'A sales forecast'], answer: 0 },
      { q: 'In the U.S., GAAP is...', options: ['The rulebook for financial reporting', 'A clothing store', 'A tax form'], answer: 0 },
      { q: 'Retained earnings are...', options: ['Profits kept in the business instead of paid out', 'Cash in a vault', 'Unpaid wages'], answer: 0 },
      { q: 'A company buys $100 of supplies on credit. Its liabilities...', options: ['Go up by $100', 'Go down by $100', 'Don’t change'], answer: 0 },
      { q: 'Credits go on which side of a T-account?', options: ['The right', 'The left', 'The bottom'], answer: 0 },
    ],
  },
  waddell: {
    quiz: [
      { q: 'The data are 4, 4, 5, 7. What’s the mode?', options: ['4', '5', '7'], answer: 0 },
      { q: 'The data are 2, 4, 6. What’s the mean?', options: ['4', '6', '12'], answer: 0 },
      { q: 'The data are 3, 9, 5. What’s the range?', options: ['6', '9', '5'], answer: 0 },
      { q: 'In a normal distribution, about what share of data falls within 1 standard deviation of the mean?', options: ['About 68%', 'About 50%', 'About 95%'], answer: 0 },
      { q: 'You roll a fair six-sided die. The chance of a 6 is...', options: ['1/6', '1/2', '1/3'], answer: 0 },
      { q: 'Two fair coins are flipped. The chance both land heads is...', options: ['1/4', '1/2', '1/3'], answer: 0 },
      { q: 'A histogram shows...', options: ['How often values fall in each range', 'Only change over time', 'Parts of a whole as slices'], answer: 0 },
      { q: 'A scatter plot is best for showing...', options: ['How two numeric variables relate', 'Parts of a whole', 'One category’s total'], answer: 0 },
      { q: 'Experiments assign people to groups at random so that...', options: ['The groups are alike except for the treatment', 'They cost less', 'The results come out bigger'], answer: 0 },
      { q: 'A correlation of −0.9 means...', options: ['A strong negative relationship', 'No relationship', 'A weak positive relationship'], answer: 0 },
      { q: 'A 95% confidence interval comes from a method that...', options: ['Captures the true value in about 95% of repeated samples', 'Contains 95% of the data', 'Is 95% likely to be a typo'], answer: 0 },
      { q: 'An outlier is...', options: ['A value far from the rest', 'The average value', 'A missing value'], answer: 0 },
      { q: 'The data are 1, 2, 3, 4. What’s the median?', options: ['2.5', '2', '3'], answer: 0 },
      { q: 'A probability can never be...', options: ['Greater than 1', 'Exactly 0', 'Exactly 1/2'], answer: 0 },
    ],
  },
  wendelborn: {
    quiz: [
      { q: 'Your GPA is...', options: ['An average of your grades, weighted by credit hours', 'The number of classes you take', 'Your class rank'], answer: 0 },
      { q: 'Office hours are for...', options: ['Any student with questions', 'Only students who are failing', 'Professors to grade in peace'], answer: 0 },
      { q: 'A good way to explore careers is to...', options: ['Talk to alumni and try internships', 'Pick the highest-paying job title', 'Wait until graduation'], answer: 0 },
      { q: 'Your four-year plan should be...', options: ['A draft you revisit each semester', 'Set in stone', 'Written senior year'], answer: 0 },
      { q: 'An elective is...', options: ['A class you choose, not one your major requires', 'A class you must take', 'A student election'], answer: 0 },
      { q: 'A double major means...', options: ['Completing the requirements of two majors', 'Taking every exam twice', 'Switching majors twice'], answer: 0 },
      { q: 'Before you switch majors, it helps to...', options: ['Check which of your credits still count', 'Drop all your classes', 'Tell no one'], answer: 0 },
      { q: 'A semester abroad is best planned...', options: ['Early, so the classes fit your degree plan', 'The week before you leave', 'After graduation'], answer: 0 },
      { q: 'Asking for help early in a semester is a sign of...', options: ['Good planning', 'Weakness', 'Failing'], answer: 0 },
      { q: 'A syllabus is...', options: ['The course plan: topics, deadlines and grading', 'A type of exam', 'A campus building'], answer: 0 },
    ],
  },
  battalio: {
    quiz: [
      { q: 'A stock goes from $50 to $60. What’s the percentage gain?', options: ['20%', '10%', '16.7%'], answer: 0 },
      { q: 'A stock falls 50%, then rises 50%. Compared with the start, you’re...', options: ['Down 25%', 'Back to even', 'Up 25%'], answer: 0 },
      { q: '$1,000 earns 5% simple interest for 3 years. Interest earned?', options: ['$150', '$50', '$15'], answer: 0 },
      { q: 'A bond pays $50 a year on a $1,000 face value. Its coupon rate is...', options: ['5%', '50%', '0.5%'], answer: 0 },
      { q: 'Inflation is 3% and your savings earn 1%. Your buying power...', options: ['Shrinks', 'Grows', 'Stays the same'], answer: 0 },
      { q: 'A company earns $2 a share and trades at $30. Its P/E ratio is...', options: ['15', '60', '32'], answer: 0 },
      { q: 'Opportunity cost is...', options: ['The value of the best option you gave up', 'What you paid in cash', 'A sales discount'], answer: 0 },
      { q: 'Supply stays the same and demand rises. The price usually...', options: ['Rises', 'Falls', 'Stays the same'], answer: 0 },
      { q: 'Rule of 72: at 6% a year, money doubles in about...', options: ['12 years', '6 years', '72 years'], answer: 0 },
      { q: '$100 grows 10% a year for 3 years. About how much?', options: ['$133', '$130', '$103'], answer: 0 },
      { q: 'If a company does extremely well, who usually gains the most?', options: ['Its stockholders', 'Its bondholders', 'Its landlord'], answer: 0 },
    ],
  },
  usher: {
    convos: [
      { line: 'Seen a lot of snow games. The students never leave. Not once.', choices: [
        { id: 'snow', label: 'Ask about the coldest game he’s worked', fx: { happiness: 4, social: 2 }, reply: 'So cold the hot chocolate froze in the cup. Students were still doing push-ups.' },
        { id: 'layers', label: 'Ask how many layers to wear', fx: { health: 3, happiness: 1 }, reply: 'More than you think, kid. Then one more.' } ] },
      { line: 'Every visiting fan gets a “welcome to Notre Dame” from me. Even the loud ones.', choices: [
        { id: 'why', label: 'Ask why', fx: { social: 4, happiness: 2 }, reply: 'Because we want them to go home and say we were good hosts. And that we won.' } ] },
      { line: 'My first game here, I got lost in the tunnel. Now I give directions to coaches.', choices: [
        { id: 'lost', label: 'Admit you got lost in DeBartolo yesterday', fx: { happiness: 4, social: 1 }, reply: 'Everybody does. It’s a rite of passage, like the steps.' },
        { id: 'tour', label: 'Ask for a secret stadium fact', fx: { happiness: 3, social: 2 }, reply: 'Can’t say. If I told you, it wouldn’t be a secret. Ask me after you graduate.' } ] },
    ],
    quiz: [
      { q: 'The Grotto on campus is modeled on the famous grotto at...', options: ['Lourdes, France', 'Rome, Italy', 'Dublin, Ireland'], answer: 0 },
      { q: 'Notre Dame Stadium opened in...', options: ['1930', '1880', '1975'], answer: 0 },
      { q: 'The church on campus is the Basilica of...', options: ['the Sacred Heart', 'St. Peter', 'St. Patrick'], answer: 0 },
      { q: 'Notre Dame is in which state?', options: ['Indiana', 'Illinois', 'Michigan'], answer: 0 },
      { q: 'Which city is right next to campus?', options: ['South Bend', 'Gary', 'Fort Wayne'], answer: 0 },
      { q: 'Who founded Notre Dame?', options: ['Father Edward Sorin', 'Knute Rockne', 'Father Ted Hesburgh'], answer: 0 },
      { q: 'The library is named for a president who led Notre Dame for 35 years. Who?', options: ['Father Ted Hesburgh', 'Father Edward Sorin', 'Father Corby'], answer: 0 },
      { q: 'Frank Leahy coached Notre Dame to national titles in which decade?', options: ['The 1940s', 'The 1990s', 'The 1880s'], answer: 0 },
    ],
  },
  ndpd: {
    convos: [
      { line: 'Most of our calls? Lost phones and locked-out students. You’d be amazed.', choices: [
        { id: 'phone', label: 'Ask what to do if you lose your phone', fx: { happiness: 3, social: 1 }, reply: 'Check the last place you sat down. Then lost and found. It’s almost always the dining hall.' },
        { id: 'locked', label: 'Admit you got locked out last week', fx: { happiness: 3 }, reply: 'Join the club. Membership is enormous.' } ] },
      { line: 'Icy sidewalks are the most dangerous thing on campus in January. Not even close.', choices: [
        { id: 'ice', label: 'Ask for winter walking tips', fx: { health: 3, happiness: 1 }, reply: 'Short steps, hands out of your pockets, and proper boots. Not the cute ones.' } ] },
      { line: 'If something feels off, it’s okay to call. That’s what we’re here for.', choices: [
        { id: 'save', label: 'Save the number in your phone', fx: { happiness: 3, health: 1 }, reply: 'Good. Hope you never need it.' },
        { id: 'friend', label: 'Ask what to do if a friend needs help', fx: { social: 3, happiness: 1 }, reply: 'Stay with them and call. You won’t get in trouble for getting someone help.' } ] },
    ],
  },
  servicedog: {
    convos: [
      { line: 'The golden retriever is practicing a down-stay outside the library. Her tail thumps once when she sees you.', choices: [
        { id: 'wave', label: 'Smile without distracting her', fx: { happiness: 4 }, reply: 'Her handler mouths “thank you.” The tail thumps again.' },
        { id: 'ask', label: 'Ask the handler how training is going', fx: { happiness: 2, social: 2 }, reply: '“Six more months. Then she goes to someone who needs her.”' } ] },
      { line: 'The golden retriever is learning to open doors. She is very proud of this.', choices: [
        { id: 'door', label: 'Applaud quietly', fx: { happiness: 4, social: 1 }, reply: 'She opens the door again, just to make sure you saw.' } ] },
      { line: 'It’s raining. The golden retriever is wearing a tiny raincoat and absolutely refusing to look embarrassed.', choices: [
        { id: 'coat', label: 'Compliment the raincoat', fx: { happiness: 5 }, reply: 'The handler laughs. “She picked the color herself. Sort of.”' } ] },
    ],
  },
  uscfan: {
    convos: [
      { line: 'Okay, I’ll admit it. The Dome is pretty impressive in person.', choices: [
        { id: 'tour', label: 'Point out the Basilica next door', fx: { social: 3, happiness: 2 }, reply: 'Okay, that’s also impressive. Don’t tell anyone back home I said so.' },
        { id: 'gloat', label: 'Say “told you”', fx: { happiness: 4 }, reply: 'You did not tell me. But fine.' } ] },
      { line: 'Is it always this cold here? It’s October!', choices: [
        { id: 'jacket', label: 'Tell them about November', fx: { happiness: 4, social: 1 }, reply: 'You’re joking. Please tell me you’re joking.' },
        { id: 'cocoa', label: 'Point them to hot chocolate', fx: { social: 3, happiness: 1 }, reply: 'Okay, Notre Dame hospitality is no joke. Thank you.' } ] },
    ],
  },
  miamifan: {
    convos: [
      { line: 'My dad still talks about the old Notre Dame versus Miami games. Like, every Thanksgiving.', choices: [
        { id: 'history', label: 'Say yours does too', fx: { social: 4, happiness: 2 }, reply: 'So we’re basically related now. Rivals, but related.' },
        { id: 'peace', label: 'Offer a peace handshake', fx: { happiness: 3, social: 2 }, reply: 'Fine. Truce. Until kickoff.' } ] },
      { line: 'Where do you even get good Cuban food around here?', choices: [
        { id: 'food', label: 'Admit it’s a tough search', fx: { happiness: 3, social: 1 }, reply: 'I’m packing croquetas next time. For both of us.' } ] },
    ],
  },
  irishguard: {
    convos: [
      { line: 'The Guard stands tall in kilts of Irish tartan. You ask if he’s cold.', choices: [
        { id: 'cold', label: 'Ask how they stay warm', fx: { happiness: 4, social: 2 }, reply: '“Marching. And pride. Mostly marching.”' } ] },
      { line: 'An Irish Guard is polishing his boots before the parade to the stadium.', choices: [
        { id: 'boots', label: 'Ask how long it takes', fx: { happiness: 3, social: 2 }, reply: '“An hour. Every game. The band looks at our boots before our faces.”' },
        { id: 'join', label: 'Ask how you join', fx: { social: 3, happiness: 2 }, reply: '“Tryouts happen every year. Bring good posture and patience.”' } ] },
    ],
  },
  bandmember: {
    convos: [
      { line: 'We rehearse almost every weekday afternoon. You can hear us from the quad.', choices: [
        { id: 'hear', label: 'Say you hum along on your walk', fx: { happiness: 4, social: 2 }, reply: 'That’s the best review we could get.' },
        { id: 'time', label: 'Ask how they fit in classes', fx: { grades: 2, social: 2 }, reply: 'Calendars. Color-coded. Militantly.' } ] },
      { line: 'The trumpeter is fixing a dent in her bell with gentle, careful taps.', choices: [
        { id: 'dent', label: 'Ask how it got dented', fx: { happiness: 4, social: 1 }, reply: '“A tuba turned around too fast. Tubas always win.”' } ] },
    ],
    quiz: [
      { q: 'How many lines are on a music staff?', options: ['5', '4', '6'], answer: 0 },
      { q: 'A trumpet belongs to which instrument family?', options: ['Brass', 'Woodwinds', 'Percussion'], answer: 0 },
      { q: 'In 4/4 time, how many beats are in a measure?', options: ['4', '3', '8'], answer: 0 },
      { q: 'In music, “forte” means play...', options: ['Loudly', 'Softly', 'Slowly'], answer: 0 },
      { q: 'In music, “piano” as a marking means play...', options: ['Softly', 'Loudly', 'Faster'], answer: 0 },
      { q: 'Tempo means...', options: ['How fast the music goes', 'How loud it is', 'Which key it’s in'], answer: 0 },
      { q: 'Which of these is a woodwind?', options: ['Clarinet', 'Trombone', 'Tuba'], answer: 0 },
    ],
  },
  roommate: {
    convos: [
      { line: 'I labeled my food in the fridge. Somebody ate the label.', choices: [
        { id: 'detective', label: 'Offer to investigate', fx: { happiness: 3, social: 2 }, reply: 'Finally, someone takes this seriously.' },
        { id: 'guilty', label: 'Look guilty', fx: { happiness: 2, social: 1 }, reply: 'I KNEW it. You owe me one yogurt.' } ] },
      { line: 'I have an orgo exam tomorrow and I’ve decided to become a different person.', choices: [
        { id: 'quiz', label: 'Offer to quiz them', fx: { social: 3, grades: 2 }, reply: 'You’re the best. Ask me the reactions. All of them.' },
        { id: 'snack', label: 'Bring a snack', fx: { social: 3, happiness: 2 }, reply: 'Okay, maybe I’ll stay the same person. With snacks.' } ] },
      { line: 'Should we decorate the room for the holidays? I’m thinking tasteful. Medium tasteful.', choices: [
        { id: 'lights', label: 'Vote for string lights', fx: { happiness: 4, social: 2 }, reply: 'String lights it is. Fire-safe ones. The RA is watching.' },
        { id: 'min', label: 'Vote for one small plant', fx: { happiness: 3, health: 1 }, reply: 'A minimalist. I respect it. The plant needs a name.' } ] },
      { line: 'My lab partner thinks “TA” stands for “Totally Awesome.” I didn’t correct him.', choices: [
        { id: 'laugh', label: 'Laugh', fx: { happiness: 4, social: 1 }, reply: 'Honestly, some of them are.' } ] },
    ],
    quiz: [
      { q: 'Chem trivia! What’s the symbol for gold, like on the Dome?', options: ['Au', 'Ag', 'Gd'], answer: 0 },
      { q: 'Table salt is sodium plus...', options: ['Chlorine', 'Carbon', 'Calcium'], answer: 0 },
      { q: 'The pH of pure water is about...', options: ['7', '1', '14'], answer: 0 },
      { q: 'Plants take in which gas for photosynthesis?', options: ['Carbon dioxide', 'Oxygen', 'Helium'], answer: 0 },
      { q: 'Which of these is a noble gas?', options: ['Neon', 'Nitrogen', 'Sodium'], answer: 0 },
      { q: 'The number of protons in an atom is its...', options: ['Atomic number', 'Atomic mass', 'Charge'], answer: 0 },
      { q: 'At sea level, water boils at...', options: ['212 °F', '100 °F', '180 °F'], answer: 0 },
      { q: 'The Golden Dome is covered in...', options: ['Gold leaf', 'Gold paint', 'Brass plates'], answer: 0 },
    ],
  },
  footballers: {
    convos: [
      { line: 'Six a.m. lift, class, practice, film, homework. Then repeat. You get used to it. Sort of.', choices: [
        { id: 'how', label: 'Ask how they keep up with class', fx: { grades: 2, social: 2 }, reply: 'Tutors on the road and planning every hour. No wasted time.' },
        { id: 'respect', label: 'Say you couldn’t do it', fx: { happiness: 3, social: 2 }, reply: 'You could. You’d just be tired. Like us.' } ] },
      { line: 'Coach says the season is won in the dining hall. We eat a LOT.', choices: [
        { id: 'eat', label: 'Ask how much', fx: { happiness: 4, social: 1 }, reply: 'Let’s just say the omelet guy knows our names.' } ] },
      { line: 'Running out of the tunnel with nearly eighty thousand people yelling? Never gets old.', choices: [
        { id: 'feel', label: 'Ask what it feels like', fx: { happiness: 4, social: 2 }, reply: 'Like your heart is a drum. Bring that energy to the student section.' },
        { id: 'nerves', label: 'Ask if they get nervous', fx: { happiness: 3, health: 1 }, reply: 'Every time. Nerves mean you care.' } ] },
    ],
    quiz: [
      { q: 'A punt usually happens on which down?', options: ['Fourth', 'First', 'Second'], answer: 0 },
      { q: 'Which position snaps the ball to start most plays?', options: ['The center', 'The quarterback', 'The kicker'], answer: 0 },
      { q: 'A “pick-six” is...', options: ['An interception returned for a touchdown', 'Six penalties in a row', 'A six-yard run'], answer: 0 },
      { q: 'A sack is...', options: ['Tackling the quarterback behind the line before he throws', 'A fumble', 'A long pass'], answer: 0 },
      { q: 'Notre Dame has played which service academy almost every year since 1927?', options: ['Navy', 'Air Force', 'Coast Guard'], answer: 0 },
      { q: 'Holding is a...', options: ['Penalty', 'Scoring play', 'Timeout'], answer: 0 },
    ],
  },
  leprechaun: {
    convos: [
      { line: 'The Leprechaun does a jig on the quad. Then stops. “Yer turn.”', choices: [
        { id: 'jig', label: 'Dance badly but proudly', fx: { happiness: 5, social: 3 }, reply: 'Terrible! Wonderful! That’s the spirit, ye are a Domer now.' },
        { id: 'no', label: 'Clap instead', fx: { happiness: 3, social: 2 }, reply: 'A clapper! Every jig needs one.' } ] },
      { line: '“Ye look like ye need some luck. Rub me hat. Gently, now.”', choices: [
        { id: 'hat', label: 'Rub the hat', fx: { happiness: 5 }, reply: '“There. Ye’ll ace the next one. Probably. Study anyway.”' } ] },
    ],
    quiz: [
      { q: 'What’s the capital of Ireland?', options: ['Dublin', 'Cork', 'Galway'], answer: 0 },
      { q: 'Which three-leafed plant is a symbol of Ireland?', options: ['The shamrock', 'The thistle', 'The rose'], answer: 0 },
      { q: 'St. Patrick’s Day falls in which month?', options: ['March', 'October', 'May'], answer: 0 },
      { q: 'The Irish flag is orange, white and...', options: ['Green', 'Blue', 'Gold'], answer: 0 },
      { q: 'Is every Notre Dame student “Fighting Irish,” Irish or not?', options: ['Yes, every last one', 'Only the Irish ones', 'Only on game days'], answer: 0 },
    ],
  },
  rockne: {
    convos: [
      { line: 'They say I made the forward pass famous. I just thought: why run through them when you can throw over them?', choices: [
        { id: 'over', label: 'Ask how that applies to your problems', fx: { happiness: 10, grades: 3 }, reply: 'Stuck? Try the other way around. The obvious play isn’t always the best one.' } ] },
    ],
  },
  gipper: {
    convos: [
      { line: 'Washington Hall gets lonely. Thanks for stopping by.', choices: [
        { id: 'stay', label: 'Ask if he ever leaves', fx: { happiness: 9, social: 5 }, reply: 'Game days, sometimes. You’ll hear me in the fourth quarter.' } ] },
    ],
  },
  montana: {
    convos: [
      { line: 'Down by a lot? The game isn’t over until the clock says zero.', choices: [
        { id: 'comeback', label: 'Ask how to come back from a bad midterm', fx: { happiness: 10, grades: 4 }, reply: 'One play at a time. One problem set at a time. Don’t try to win it all on one throw.' } ] },
    ],
  },
  sorin: {
    convos: [
      { line: 'I planted this place in the snow. Things grow if you tend them.', choices: [
        { id: 'tend', label: 'Ask what you should tend', fx: { happiness: 10, social: 4 }, reply: 'Your friendships, your mind and your faith in yourself. Water them often.' } ] },
    ],
  },
};
// ---------------------------------------------------------------------
// Campus in-jokes: things every Domer ends up saying at least once.
// ---------------------------------------------------------------------
const MORE_TALK_3 = {
  roommate: { convos: [
    { line: 'North Dining Hall people and South Dining Hall people cannot be friends. I don\u2019t make the rules.', choices: [
      { id: 'south', label: 'Defend South: it looks like Hogwarts', fx: { happiness: 4 }, reply: 'Correct. We eat in a castle. They eat in a food court.' },
      { id: 'north', label: 'Whisper that North has better stir-fry', fx: { social: 4 }, reply: 'I\u2019m going to pretend I didn\u2019t hear that. For the friendship.' } ] },
    { line: 'It\u2019s 11:58. Parietals. Everybody who doesn\u2019t live here has two minutes to become a pumpkin.', choices: [
      { id: 'run', label: 'Watch the hallway sprint', fx: { happiness: 5 }, reply: 'Olympic-level speed-walking. Every single night.' },
      { id: 'lounge', label: 'Suggest the 24-hour lounge', fx: { social: 4 }, reply: 'The 24-hour lounge: where group projects go to never end.' } ] },
    { line: 'I haven\u2019t seen the sun since October. I think South Bend just\u2026 turns it off.', choices: [
      { id: 'cloud', label: 'Explain the permacloud', fx: { happiness: 4 }, reply: 'So it comes back in April? You promise? Put it in writing.' },
      { id: 'lamp', label: 'Offer to share your desk lamp', fx: { social: 4 }, reply: 'You\u2019re my sunshine now. Don\u2019t make it weird.' } ] },
    { line: 'My aunt asked if I have a \u201cring by spring\u201d plan. I don\u2019t have a laundry plan.', choices: [
      { id: 'laugh', label: 'Laugh until it hurts', fx: { happiness: 5 }, reply: 'I told her I\u2019m engaged to my organic chemistry textbook. It\u2019s serious.' } ] },
    { line: 'I got lost in DeBart again. I\u2019ve had class there for a year.', choices: [
      { id: 'same', label: 'Admit every hallway looks the same', fx: { social: 4 }, reply: 'Room 101 and room 102 are on different planets. I\u2019m sure of it.' },
      { id: 'map', label: 'Offer to draw a map', fx: { happiness: 3 }, reply: 'Laminate it. I\u2019ll need it until graduation.' } ] },
  ] },
  usher: { convos: [
    { line: 'Folks ask me why the library mural has its arms up. I tell \u2019em it\u2019s been signaling touchdown since \u201964.', choices: [
      { id: 'td', label: 'Say you\u2019ve heard it called Touchdown Jesus', fx: { happiness: 5 }, reply: 'Everybody has, kid. And over by the library, there\u2019s a statue folks call First Down Moses.' },
      { id: 'ref', label: 'Ask if it ever gets a call wrong', fx: { social: 4 }, reply: 'Never once. Best official in college football.' } ] },
    { line: 'Don\u2019t walk up the front steps of the Main Building, kid. Not till you\u2019ve got the diploma.', choices: [
      { id: 'why', label: 'Ask what happens if you do', fx: { happiness: 4 }, reply: 'Legend says you won\u2019t graduate. I\u2019ve never seen anyone test it twice.' },
      { id: 'side', label: 'Promise to use the side door', fx: { social: 3 }, reply: 'Smart. Four years of side doors, one day of front steps.' } ] },
  ] },
  ndpd: { convos: [
    { line: 'Most dangerous thing on this campus? The squirrels. They fear nothing.', choices: [
      { id: 'squirrel', label: 'Report one that stole your granola bar', fx: { happiness: 5 }, reply: 'Description? Small, gray, zero remorse? We know him. We can\u2019t catch him.' },
      { id: 'geese', label: 'Ask about the geese by the lakes', fx: { social: 3 }, reply: 'We don\u2019t talk about the geese. We just give them the path.' } ] },
    { line: 'Had a student ask me for directions to \u201cStonehenge.\u201d Took me a second.', choices: [
      { id: 'stone', label: 'Admit you call the fountain that too', fx: { happiness: 4 }, reply: 'Everybody does. It\u2019s the war memorial fountain. Nice spot to sit, either way.' } ] },
  ] },
  footballers: { convos: [
    { line: 'People think football is hard. Try finding a seat in LaFun at noon.', choices: [
      { id: 'lafun', label: 'Share your secret table', fx: { social: 5 }, reply: 'Upstairs by the window? Respect. I\u2019m telling nobody.' },
      { id: 'huddle', label: 'Ask what he gets at the Huddle', fx: { happiness: 3 }, reply: 'Everything. Twice. Coach doesn\u2019t need to know.' } ] },
    { line: 'You playing Bookstore Basketball this spring? Biggest five-on-five tournament anywhere.', choices: [
      { id: 'team', label: 'Say your team name is still a secret', fx: { happiness: 4 }, reply: 'The name is the whole point. The basketball is optional.' },
      { id: 'no', label: 'Say you\u2019re more of a fan', fx: { social: 3 }, reply: 'Every team needs a sideline. Bring snacks.' } ] },
  ] },
  fatherpete: { convos: [
    { line: 'How is your Moreau reflection coming along? Be honest.', choices: [
      { id: 'due', label: 'Admit it\u2019s due at midnight', fx: { happiness: 4 }, reply: 'Then you have hours. Reflect quickly, but mean it.' },
      { id: 'done', label: 'Say it\u2019s done', fx: { social: 3 }, reply: 'A first-year who finishes early. I may need to sit down.' } ] },
    { line: 'I say the 10 p.m. hall Mass in my slippers some Sundays. The Lord understands.', choices: [
      { id: 'slippers', label: 'Say you come in pajamas', fx: { happiness: 5 }, reply: 'Then we are both dressed for the occasion.' } ] },
  ] },
  fatherbob: { convos: [
    { line: 'I\u2019m told the students have a name for the weather here. Something about a permanent cloud?', choices: [
      { id: 'cloud', label: 'Confirm: the permacloud', fx: { happiness: 4 }, reply: 'I\u2019ll bring it up with a higher authority. No promises before April.' },
      { id: 'sun', label: 'Say the Dome is your sunshine', fx: { social: 4 }, reply: 'Very good. You\u2019ll go far in fundraising.' } ] },
  ] },
  joe: { convos: [
    { line: 'My code has fewer bugs than South Quad has squirrels. Barely.', choices: [
      { id: 'squirrels', label: 'Ask how many squirrels that is', fx: { happiness: 4 }, reply: 'Nobody knows. They don\u2019t hold still long enough to count. Like a race condition.' },
      { id: 'debug', label: 'Ask if squirrels can be debugged', fx: { social: 3 }, reply: 'No. But they will take your lunch while you try.' } ] },
    { line: 'The Wi-Fi in DeBartolo dropped again. Consider it a lesson in handling exceptions.', choices: [
      { id: 'try', label: 'Say you wrapped your morning in try/except', fx: { happiness: 4 }, reply: 'Good. Now add a retry, and maybe a coffee.' } ] },
  ] },
  ackermann: { convos: [
    { line: 'A football ticket, a Shirt and one stadium hot dog. Tell me the true cost of a Saturday.', choices: [
      { id: 'priceless', label: '\u201cPriceless?\u201d', fx: { happiness: 4 }, reply: 'Wrong, but I admire the confidence. Put it in a spreadsheet.' },
      { id: 'voice', label: '\u201cMy voice on Sunday.\u201d', fx: { social: 4 }, reply: 'An intangible asset. Fully depreciated by the fourth quarter.' } ] },
  ] },
  uscfan: { convos: [
    { line: 'Is it true your library has a\u2026 touchdown mural? Pointing at the stadium?', choices: [
      { id: 'yes', label: 'Tell them it\u2019s always signaling for us', fx: { happiness: 5 }, reply: 'That feels unfair. We just have palm trees.' } ] },
    { line: 'Why is everyone doing push-ups in the stands?', choices: [
      { id: 'pushups', label: 'Explain: one for every point', fx: { social: 5 }, reply: 'So you\u2019re hoping for a low score? \u2026No? You people are intense.' } ] },
  ] },
  miamifan: { convos: [
    { line: 'I asked where the beach is. Somebody pointed at a lake with geese on it.', choices: [
      { id: 'lake', label: 'Recommend a walk around Saint Mary\u2019s Lake', fx: { social: 4 }, reply: 'It\u2019s pretty. It\u2019s also forty degrees. I miss my flip-flops.' },
      { id: 'regatta', label: 'Tell her about the Fisher Regatta', fx: { happiness: 5 }, reply: 'Homemade boats? That sink on purpose? Okay, that\u2019s actually very Miami.' } ] },
  ] },
  leprechaun: { convos: [
    { line: '\u201cDo ye know how many push-ups I\u2019ve done this season? Neither do I. I lost count in the second quarter.\u201d', choices: [
      { id: 'count', label: 'Offer to count next time', fx: { happiness: 5 }, reply: '\u201cBring a calculator. And pray for a shutout the other way.\u201d' } ] },
  ] },
  bandmember: { convos: [
    { line: 'We play the Victory March so often I hear it in my sleep. My roommate says I hum it.', choices: [
      { id: 'hum', label: 'Hum the first few notes', fx: { happiness: 5 }, reply: 'Stop. Now it\u2019s in there for a week. \u2026Okay, one more time.' },
      { id: 'steps', label: 'Ask about Concert on the Steps', fx: { social: 4 }, reply: 'Game-day tradition. Get there early or you\u2019re watching a tuba\u2019s back.' } ] },
  ] },
  freeman: { convos: [
    { line: 'I tap the sign every time. \u201cPlay Like a Champion Today.\u201d You got a sign in your dorm room?', choices: [
      { id: 'sign', label: 'Say yours reads \u201cStudy Like a Champion\u201d', fx: { happiness: 5 }, reply: 'I love that. Tap it before every exam.' },
      { id: 'poster', label: 'Admit it\u2019s a poster of the dining hall menu', fx: { social: 3 }, reply: 'Fuel matters. I respect the priorities.' } ] },
  ] },
  wendelborn: { convos: [
    { line: 'Every fall, a first-year tells me they\u2019re pre-med, pre-law and business. By October it\u2019s one. Sometimes none.', choices: [
      { id: 'me', label: 'Admit that was you last week', fx: { happiness: 4 }, reply: 'Good. Changing your mind is what the first year is for.' } ] },
  ] },
};
for (const more of [MORE_TALK, MORE_TALK_2, MORE_TALK_3]) for (const id in more) {
  const n = NPCS[id], m = more[id];
  if (m.convos) n.convos = [...(n.convos || []), ...m.convos];
  if (m.quiz) n.quiz.bank.push(...m.quiz);
  if (m.newQuiz) n.quiz = m.newQuiz;
}

// ---------------------------------------------------------------------
// SIGNATURE EXPERIENCES: the one thing each person is known for.
// An offer shows up as a gold "Offer" choice when you talk to them.
//   actions: how many time slots it takes (0 or missing = none)
//   once / daily: once a semester, or once a day
//   when: g => true while the offer is open (g is the Game)
//   then: a follow-up decision (see FOLLOW_UPS)
//   grant: a flag it gives you (like a saved seat)
//   where: the place where the work happens (for pinning on the map)
//   lastDay: the last day you can still start it and finish in time
//   academic: counts as studying for the next exam
// ---------------------------------------------------------------------
const SIGNATURES = {
  joe: [
    { id: 'applyai', label: 'Take the AI challenge: attend 7 classes', signup: 'applyai', lastDay: 4, when: g => g.classDaysLeft() >= 7,
      reply: 'Here\u2019s the deal: attend seven of my classes before the semester ends, and try one new way of using AI in each one. One class a day counts, and there are no classes on weekends. Class, not studying alone in the library. Make it, and there\u2019s a prize.' },
    { id: 'aisprint', label: 'Take the short AI challenge: attend 3 classes', signup: 'aisprint', lastDay: 10, when: g => g.classDaysLeft() < 7 && g.classDaysLeft() >= 3 && !g.flags.includes('joined:applyai'),
      reply: 'Not enough class days left for the full seven. Attend three of my classes, with AI, and I\u2019ll call it a win.' } ],
  ackermann: [
    { id: 'deal', label: 'Hear his one-time offer about money and time', once: true, then: 'ackDeal', when: g => ['Monday', 'Tuesday', 'Wednesday', 'Thursday'].includes(g.weekday) && g.day + (5 - (g.day - 1) % 7) <= DAYS_IN_GAME,
      reply: 'I have a little experiment for you.' },
    { id: 'collect', label: 'Collect your $30', fx: { money: 30 }, when: g => g.ackPayday() === g.day && !g.flags.includes('ack:collected'), grant: 'ack:collected',
      reply: 'Thirty dollars, as promised. You waited a few days and tripled your money. Remember that feeling.' } ],
  angst: [
    { id: 'go', label: 'Join the impact consulting trip', trip: 'consulting', lastDay: 9, reply: 'Pack tonight. Travel and meals are on us, and your professors know where you are.' } ],
  cdonovan: [
    { id: 'cpa', label: 'Start studying for the CPA', project: 'cpa', lastDay: 4, when: g => g.day <= 4, reply: 'Ten afternoons. No shortcuts. You\u2019ll thank me in May.' },
    { id: 'cpacrash', label: 'Take the CPA crash course', project: 'cpacrash', lastDay: 9, when: g => g.day > 4 && g.day <= 9 && !g.flags.includes('started:cpa'), reply: 'Too late for the full ten. Four afternoons of the basics, then. Debits on the left.' } ],
  olsen: [
    { id: 'insta', label: 'Run the Mendoza Instagram', job: 'insta', then: 'instaFocus', lastDay: 9, reply: 'You\u2019re hired. First question every marketer answers: who is this for, and what will they care about?' } ],
  reed: [
    { id: 'fund', label: 'Open a small index fund', signup: 'indexfund', fx: { money: -20 }, reply: 'Smart. It pays you back a little every day. Don\u2019t touch it.' } ],
  waddell: [
    { id: 'weird', label: 'Extra office hours: bring her your weirdest stats problem', actions: 1, optionalMore: 1, price: '1 action now \u00b7 optional second action today \u00b7 6 Energy', academic: true, fx: { grades: 6, social: 2, energy: -6 }, daily: true, then: 'weird',
      reply: 'Ooh. Okay. Sit down. Let\u2019s make it weirder first.' },
    { id: 'honors', label: 'Accept an invitation to the honors program', signup: 'honors', price: '0 actions now \u00b7 no Energy \u00b7 lifts your Grades a little every night', when: g => ['waddell', 'battalio'].every(id => g.madeHappy.includes(id)) && !g.flags.includes('joined:honors'),
      reply: 'Prof. Battalio and I both put your name forward. The honors program is small, strange and wonderful. Say yes.' } ],
  battalio: [
    { id: 'honors', label: 'Accept an invitation to the honors program', signup: 'honors', price: '0 actions now \u00b7 no Energy \u00b7 lifts your Grades a little every night', when: g => ['waddell', 'battalio'].every(id => g.madeHappy.includes(id)) && !g.flags.includes('joined:honors'),
      reply: 'Prof. Waddell and I both put your name forward for the honors program. Good students are a scarce asset. Say yes.' } ],
  wendelborn: [
    { id: 'seat', label: 'Ask for a seat in Maximizing Mendoza', grant: 'seat:maxmendoza', where: 'm101', when: g => !g.did('m101.maxmendoza'),
      reply: 'Done. Your seat is saved. Enroll at Mendoza 101 whenever you\u2019re ready.' } ],
  tommendoza: [
    { id: 'intern', label: 'Join his internship team at Mendoza', grant: 'intern:on', where: 'mendoza', lastDay: 10, price: '2 actions per shift \u00b7 5 separate days \u00b7 10 actions total \u00b7 16 Energy per shift \u00b7 any days you choose, by day 14',
      when: g => g.flags.includes('quiz:tommendoza') && g.daysLeft >= 5 && !g.flags.includes('intern:on'),
      reply: 'Welcome aboard. Come to Mendoza on any five days and give us two actions each time. You pick the days.' },
    { id: 'shadow', label: 'Shadow his team for the rest of today', actions: 2, once: true, fx: { money: 15, social: 6, happiness: 6, energy: -10 },
      when: g => g.flags.includes('quiz:tommendoza') && g.daysLeft < 5 && !g.flags.includes('intern:on'),
      reply: 'Not enough semester left for the full internship, so spend the day with us. We\u2019ll pay you for it.' } ],
  fatherbob: [
    { id: 'lunch', label: 'Student listening lunch with Father Bob', actions: 2, once: true, then: 'concern', fx: { happiness: 5, social: 6, energy: 6 },
      reply: 'Sit, eat. Tell me one thing you\u2019d change about this place.' } ],
  fatherpete: [
    { id: 'reflect', label: 'Walk with him to a candlelight reflection at the Grotto', actions: 2, daily: true, fx: { happiness: 15, health: 4, social: 3, energy: -4 },
      reply: 'Light one candle for something you\u2019re carrying, and one for someone else. Then just sit.' } ],
  freeman: [
    { id: 'guest', label: 'Guest practice with the team', actions: 1, once: true, fx: { health: 6, social: 8, happiness: 8, energy: -14 }, where: 'gym', when: g => g.referral() !== null,
      reply: 'You know my guy? Grab a helmet. You\u2019re running with the scout team today.' } ],
  bandmember: [
    { id: 'cadence', label: 'Learn a drumline cadence', actions: 1, once: true, fx: { happiness: 6, social: 5, energy: -6 },
      reply: 'Sticks up. Left, right, left-left. Again. Again! Okay, you\u2019re one of us now.' } ],
  usher: [
    { id: 'seat', label: 'Help him seat a visiting family', actions: 1, once: true, fx: { social: 6, happiness: 6, energy: -6 },
      reply: 'Grandma\u2019s first game. Walk them to row 40 and tell them about the Gipper on the way.' } ],
  ndpd: [
    { id: 'walk', label: 'Join a campus safety walk', actions: 1, once: true, fx: { health: 4, social: 3, happiness: 3, energy: -6 },
      reply: 'We check the lights on the paths every week. Tell me if you see a dark one.' } ],
  servicedog: [
    { id: 'train', label: 'Help with a training walk', actions: 1, daily: true, fx: { happiness: 8, health: 3, energy: -5 },
      reply: 'Hold the leash loose. If she stops at a curb, praise her. That\u2019s the whole job.' } ],
  uscfan: [
    { id: 'tour', label: 'Show them around campus', actions: 1, once: true, fx: { social: 6, happiness: 5, energy: -6 },
      reply: 'Okay, the Basilica is beautiful. Don\u2019t tell anyone in L.A. I said that.' } ],
  miamifan: [
    { id: 'grotto', label: 'Walk them to the Grotto', actions: 1, once: true, fx: { happiness: 5, social: 5, health: 2, energy: -5 },
      reply: 'I\u2019ll light one for my abuela. And maybe one for our defense.' } ],
  irishguard: [
    { id: 'step', label: 'Learn the Guard\u2019s march step', actions: 1, once: true, fx: { happiness: 6, social: 4, health: 2, energy: -6 },
      reply: 'Knees high. Chin higher. And never, ever smile on duty.' } ],
  leprechaun: [
    { id: 'cheer', label: 'Lead a cheer with him on the quad', actions: 1, once: true, fx: { happiness: 7, social: 6, energy: -7 },
      reply: 'On three, ye loud and proud. One, two...' } ],
  roommate: [
    { id: 'movie', label: 'Movie night in your room', actions: 1, daily: true, fx: { happiness: 6, social: 5, energy: -2 }, when: g => g.slot === 2,
      reply: 'I\u2019ve got popcorn and terrible taste in movies. Perfect.' } ],
};
for (const id in SIGNATURES) NPCS[id].offers = SIGNATURES[id].map(o => ({ ...o, npc: id, key: id + '.' + o.id }));

// Follow-up decisions: a moment that comes right after you take an offer (or do something).
// Each choice has fx, a result line, and optionally flags it sets or actions it uses.
// Some are built on the spot (see Game.followUp), like Prof. Waddell's problem.
const FOLLOW_UPS = {
  ackDeal: { title: 'Prof. Ackermann\u2019s offer', who: 'ackermann', default: 'now',
    text: 'Would you take $10 today, or $30 on Friday? If you wait, come find me on Friday to collect. Fridays I\u2019m fishing at St. Mary\u2019s Lake all day.',
    choices: [
      { id: 'now', label: 'Take $10 today', fx: { money: 10 }, flags: ['ack:took'], result: 'A bird in the hand. He hands you a ten and writes something in a tiny notebook.' },
      { id: 'wait', label: 'Wait for $30 on Friday', fx: {}, flags: ['ack:wait'], result: 'He nods. \u201cFriday, then. I\u2019ll be at the lake.\u201d' } ] },
  instaFocus: { title: 'What will your Instagram cover?', who: 'olsen', default: 'dorm',
    text: 'Prof. Olsen: \u201cPick one story to tell all week. Who is it for?\u201d',
    choices: [
      { id: 'dorm', label: 'Dorm events: the people and the parties (builds Social)', fx: {}, flags: ['insta:dorm'], result: 'Every post tags a hall. Your DMs fill up.' },
      { id: 'project', label: 'Student projects: what people are building (builds Grades)', fx: {}, flags: ['insta:project'], result: 'You interview teams about their work, and learn a lot doing it.' },
      { id: 'gameday', label: 'Game day: the build-up and the student section (builds Happiness)', fx: {}, flags: ['insta:gameday'], result: 'Pure joy, every post. The comments are all exclamation points.' } ] },
  observer: { title: 'What is your Observer story about?', default: 'dorm',
    text: 'The editor wants 600 words by tonight. Pick your angle.',
    choices: [
      { id: 'dorm', label: 'A dorm tradition nobody has written about', fx: { social: 4 }, flags: ['observer:dorm'], result: 'Your whole hall shares it. Twice.' },
      { id: 'project', label: 'A student research project', fx: { grades: 3 }, flags: ['observer:project'], result: 'The professor emails you to say you explained it better than she does.' },
      { id: 'gameday', label: 'The student section on game day', fx: { happiness: 4 }, flags: ['observer:gameday'], result: 'It runs on the front page the Monday after a win.' } ] },
  concern: { title: 'One thing you\u2019d change', who: 'fatherbob', default: 'dinner',
    text: 'Father Bob puts down his fork and listens. What do you bring up?',
    choices: [
      { id: 'dinner', label: 'The dinner line at South is 30 minutes long', fx: {}, flags: ['concern:dinner'], result: 'He writes it down. \u201cLet me see what I can do.\u201d' },
      { id: 'study', label: 'There\u2019s nowhere quiet to study after midnight', fx: {}, flags: ['concern:study'], result: 'He writes it down. \u201cLet me see what I can do.\u201d' },
      { id: 'lights', label: 'The path by the lakes is dark at night', fx: {}, flags: ['concern:lights'], result: 'He writes it down. \u201cLet me see what I can do.\u201d' } ] },
  internDay3: { title: 'Internship, day 3: your call', who: 'tommendoza', default: 'survey',
    text: 'The team has three ideas and one week. Tom turns to you: \u201cYou\u2019re closest to our customers. Which one do we build?\u201d',
    choices: [
      { id: 'survey', label: 'Survey 200 students first (builds Social)', fx: { social: 5 }, flags: ['intern:survey'], result: 'You spend the afternoon talking to people. The data is gold.' },
      { id: 'data', label: 'Dig through last year\u2019s sales data (builds Grades)', fx: { grades: 4 }, flags: ['intern:data'], result: 'You find a pattern nobody else saw.' },
      { id: 'event', label: 'Pitch a launch event on campus (builds Happiness)', fx: { happiness: 5 }, flags: ['intern:event'], result: 'The team loves it. You\u2019re already picking the music.' } ] },
};
// What a raised concern turns into, two days later.
const ECHOES = {
  'concern:dinner': { text: 'At South Dining Hall, a second dinner line opens. Someone behind you says a student raised it at Father Bob\u2019s lunch. That was you.', fx: { happiness: 4, social: 2 } },
  'concern:study': { text: 'A sign goes up at Hesburgh: a floor now stays open all night. Someone raised it at Father Bob\u2019s lunch. That was you.', fx: { happiness: 4, grades: 2 } },
  'concern:lights': { text: 'New lights line the path by the lakes. Someone raised it at Father Bob\u2019s lunch. That was you.', fx: { happiness: 4, health: 2 } },
};
// Tom's internship: what each of the five shifts feels like.
const INTERNSHIP = { shifts: 5, finale: { money: 25, social: 10, happiness: 12 },
  days: ['Day 1 of your internship: the team introduces themselves, and someone saves you a seat at lunch.',
    'Day 2: you sit in on a client call and take the best notes in the room.',
    null,   // day 3 is a decision (internDay3)
    'Day 4: you build the deck. Someone asks if you\u2019ve done this before.'],
  finaleText: { survey: 'what 200 students told you', data: 'the pattern you found in the sales data', event: 'your campus launch event' } };


// Talking takes time: a conversation uses up one time slot, just like an activity
// (at night it's free, since there is nothing else to do but sleep).
// You can talk to each person once a day.
// Saying hi is free: a chat uses no time slot, and your first chat each day
// costs no energy. After that each chat costs a little energy. The real cost sits
// on the choice: an offer like a stats session with Prof. Waddell (actions: 1) takes a time slot.
const TALK_RULE = { usesSlot: false, freePerDay: 1, maxPerDay: 3, cost: { energy: -5 } };
// Chats are small: the reward of an everyday chat or quiz answer is scaled by this.
const CHAT_SCALE = 0.08;
// Happiness and Social from activities and late nights are multiplied by this.
const FUN_SCALE = 0.8;
// Rare people's chats are bigger than everyday ones, but not free gifts either (legendary ones stay at full size).
const RARE_CHAT_SCALE = 0.2;
// Meeting someone for the first time this semester is worth a little extra.
const FIRST_MEET = { happiness: 1, social: 1 };
// Choices marked full (Joe’s AI tips, Angst’s chats) are trimmed less than everyday chats.
const FULL_CHAT_SCALE = 0.3;

// Dorms: picked at the start. Each has a mascot, a small nightly bonus
// and a signature event at the dorm on one day of the week.
// type: 'women' or 'men' (Notre Dame's halls are single-sex). The game treats every hall the same.
// All 33 undergraduate communities (residentiallife.nd.edu, 2026): 17 men's
// halls, 15 women's halls and the co-ed Undergraduate Community at Fischer.
// Signature events marked * are real traditions; the rest are game flavor.
const DORMS = {
  // women's halls
  badin:     { type: 'women', name: 'Badin Hall', mascot: 'Bullfrogs', colors: [0x2f8f3e, 0xf0ede4], nightly: { health: 1 }, event: { label: 'Bullfrog section breakfast on the balcony', weekday: 'Sunday', slots: [0, 1], fx: { happiness: 10, social: 8, energy: -5 } } },
  bp:        { type: 'women', short: 'Breen-Phillips', name: 'Breen-Phillips Hall', mascot: 'Babes', colors: [0x1b4f9c, 0xf0ede4], nightly: { social: 1 }, event: { label: 'Breen-Phillips section dinner', weekday: 'Tuesday', slots: [2], fx: { social: 11, happiness: 8, energy: -6 } } },
  cavanaugh: { type: 'women', name: 'Cavanaugh Hall', mascot: 'Chaos', colors: [0x1f7a3a, 0xf2c230], nightly: { happiness: 1 }, event: { label: 'Cavanaugh Chaos dance party', weekday: 'Friday', slots: [2], fx: { social: 12, happiness: 10, energy: -9 } } },
  farley:    { type: 'women', name: 'Farley Hall', mascot: 'Finest', colors: [0x6a3a9a, 0xf2c230], nightly: { social: 1 }, event: { label: 'Pop Farley Week party', real: true, weekday: 'Wednesday', slots: [2], fx: { social: 12, happiness: 8, energy: -6, money: -3 } } },
  flaherty:  { type: 'women', name: 'Flaherty Hall', mascot: 'Bears', colors: [0x0c2340, 0xe2b52a], nightly: { health: 1 }, event: { label: 'Flaherty Bears 5K fun run', weekday: 'Saturday', slots: [0], fx: { health: 6, happiness: 8, social: 6, energy: -10 } } },
  grojean:   { type: 'women', name: 'Grojean Hall', mascot: 'Penguins', colors: [0x1c2b4a, 0x9fc7e8], nightly: { happiness: 1 }, event: { label: 'Grojean Penguins first-year welcome night', weekday: 'Monday', slots: [2], fx: { social: 11, happiness: 9, energy: -6 } } },
  johnson:   { type: 'women', short: 'Johnson', name: 'Johnson Family Hall', mascot: 'Valkyries', colors: [0x0c2340, 0x7fb3e0], nightly: { social: 1 }, event: { label: 'Johnson Family Feud', real: true, weekday: 'Thursday', slots: [2], fx: { social: 10, happiness: 9, grades: 1, energy: -6 } } },
  lewis:     { type: 'women', name: 'Lewis Hall', mascot: 'Chicks', colors: [0x0c2340, 0xf2c230], nightly: { happiness: 1 }, event: { label: 'Lewis Chicks hall formal', weekday: 'Saturday', slots: [2], fx: { social: 12, happiness: 10, energy: -8, money: -5 } } },
  lyons:     { type: 'women', short: 'Lyons', name: 'Lyons Hall (in Zahm this year)', mascot: 'Lions', colors: [0x1b1b20, 0xe2b52a], nightly: { health: 1 }, event: { label: 'Lyons Spirit Week: yoga and movie night', weekday: 'Wednesday', slots: [2], fx: { happiness: 10, social: 8, health: 3, energy: -5 } } },
  mcglinn:   { type: 'women', name: 'McGlinn Hall', mascot: 'Shamrocks', colors: [0x2f8f3e, 0xc99700], nightly: { social: 1 }, event: { label: 'McGlinn Casino Night (play money only)', weekday: 'Friday', slots: [2], fx: { social: 12, happiness: 10, energy: -8 } } },
  pe:        { type: 'women', short: 'PE', name: 'Pasquerilla East', mascot: 'Pyros', colors: [0xc8322a, 0xf2c230], nightly: { happiness: 1 }, event: { label: 'Pyros bonfire-themed s\u2019mores night (no actual fire)', weekday: 'Tuesday', slots: [2], fx: { social: 10, happiness: 10, health: -1, energy: -5 } } },
  pw:        { type: 'women', short: 'PW', name: 'Pasquerilla West', mascot: 'Purple Weasels', colors: [0x6a3a9a, 0xf0ede4], nightly: { happiness: 1 }, event: { label: 'Queen Week section competition', weekday: 'Tuesday', slots: [2], fx: { social: 12, happiness: 9, energy: -8 } } },
  ryan:      { type: 'women', name: 'Ryan Hall', mascot: 'Wildcats', colors: [0x0c2340, 0x9a9ea8], nightly: { social: 1 }, event: { label: 'Wildcats interhall game watch party', weekday: 'Sunday', slots: [1], fx: { social: 10, happiness: 9, energy: -6 } } },
  walsh:     { type: 'women', name: 'Walsh Hall', mascot: 'Wild Women', colors: [0x2456c9, 0xf0ede4], nightly: { social: 1 }, event: { label: 'Walsh back-to-school pool party', real: true, weekday: 'Sunday', slots: [1], fx: { social: 12, happiness: 10, energy: -8, health: 1 } } },
  welsh:     { type: 'women', name: 'Welsh Family Hall', mascot: 'Whirlwinds', colors: [0x7fb3e0, 0xe8907a], nightly: { social: 1 }, event: { label: 'Whirlwinds section brunch', weekday: 'Sunday', slots: [0], fx: { social: 10, happiness: 9, health: 1, energy: -4 } } },
  // men's halls
  alumni:    { type: 'men', name: 'Alumni Hall', mascot: 'Dawgs', colors: [0x23262e, 0xc99700], nightly: { social: 1 }, event: { label: 'Alumni–Dillon Rivalry Week', real: true, weekday: 'Thursday', slots: [1, 2], fx: { social: 10, happiness: 10, energy: -8 } } },
  baumer:    { type: 'men', name: 'Baumer Hall', mascot: 'Buccaneers', colors: [0x0c2340, 0xc8322a], nightly: { happiness: 1 }, event: { label: 'Buccaneers pirate-themed hall dinner', weekday: 'Wednesday', slots: [2], fx: { social: 11, happiness: 9, energy: -6 } } },
  carroll:   { type: 'men', name: 'Carroll Hall', mascot: 'Vermin', colors: [0x9a1b2e, 0xe2b52a], nightly: { happiness: 1 }, event: { label: 'Carroll Hall caroling across the lake', weekday: 'Sunday', slots: [2], fx: { social: 10, happiness: 11, energy: -6 } } },
  coyle:     { type: 'men', name: 'Coyle Hall', mascot: null, colors: [0x1c2b4a, 0x2f8f3e], nightly: { social: 1 }, event: { label: 'Coyle Hall first-year founders\u2019 night', weekday: 'Monday', slots: [2], fx: { social: 11, happiness: 9, energy: -6 } } },
  dillon:    { type: 'men', name: 'Dillon Hall', mascot: 'Big Red', colors: [0xb3262e, 0xf0ede4], nightly: { social: 1 }, event: { label: 'The Dillon Hall pep rally', real: true, weekday: 'Friday', slots: [1, 2], fx: { happiness: 12, social: 10, energy: -10 } } },
  duncan:    { type: 'men', name: 'Duncan Hall', mascot: 'Highlanders', colors: [0x1f6b3a, 0xf0ede4], nightly: { happiness: 1 }, event: { label: 'Masters Week, in green blazers', real: true, weekday: 'Saturday', slots: [1], fx: { social: 11, happiness: 10, energy: -8 } } },
  dunne:     { type: 'men', name: 'Dunne Hall', mascot: 'Sentinels', colors: [0x0c2340, 0xe2b52a], nightly: { health: 1 }, event: { label: 'Sentinels pickup basketball night', weekday: 'Tuesday', slots: [2], fx: { health: 5, social: 8, happiness: 7, energy: -10 } } },
  graham:    { type: 'men', name: 'Graham Family Hall', mascot: 'Royals', colors: [0x5b2a86, 0xe2b52a], nightly: { social: 1 }, event: { label: 'Go and Do Likewise Dinner', real: true, weekday: 'Thursday', slots: [2], fx: { social: 10, happiness: 10, energy: -5 } } },
  keenan:    { type: 'men', name: 'Keenan Hall', mascot: 'Knights', colors: [0x1b4f9c, 0xf2c230], nightly: { happiness: 1 }, event: { label: 'Keenan Revue rehearsal', real: true, weekday: 'Thursday', slots: [2], fx: { social: 12, happiness: 10, energy: -10, grades: -2 } } },
  keough:    { type: 'men', name: 'Keough Hall', mascot: 'Kangaroos', colors: [0x0c2340, 0xe07a3f], nightly: { health: 1 }, event: { label: 'Keough Chariot Race', real: true, weekday: 'Thursday', slots: [1], fx: { social: 10, health: 4, happiness: 8, energy: -14 } } },
  knott:     { type: 'men', name: 'Knott Hall', mascot: 'Juggerknotts', colors: [0xe07a3f, 0x1c2b4a], nightly: { social: 1 }, event: { label: 'Knott on the Knoll concert', real: true, weekday: 'Saturday', slots: [2], fx: { social: 12, happiness: 11, energy: -8 } } },
  morrissey: { type: 'men', name: 'Morrissey Hall', mascot: 'Manorites', colors: [0x7a1b2e, 0xf2c230], nightly: { happiness: 1 }, event: { label: 'Manor section cookout', weekday: 'Sunday', slots: [1], fx: { social: 10, happiness: 9, health: -1, energy: -5 } } },
  oneill:    { type: 'men', short: 'O\u2019Neill', name: 'O\u2019Neill Family Hall', mascot: 'Angry Mob', colors: [0x2f6a44, 0xf0ede4], nightly: { social: 1 }, event: { label: 'Angry Mob interhall football tailgate', weekday: 'Sunday', slots: [0, 1], fx: { social: 11, happiness: 10, energy: -7 } } },
  siegfried: { type: 'men', name: 'Siegfried Hall', mascot: 'Ramblers', colors: [0x2f6a44, 0xd9b45a], nightly: { happiness: 1 }, event: { label: 'Day of Man (shorts all day, in the cold)', real: true, weekday: 'Wednesday', slots: [0, 1], fx: { happiness: 10, social: 9, health: -4 } } },
  sorin:     { type: 'men', name: 'Sorin Hall', mascot: 'Otters', colors: [0x0c2340, 0xc99700], nightly: { happiness: 1 }, event: { label: 'Otters porch-sitting night on the oldest hall on campus', weekday: 'Friday', slots: [2], fx: { social: 10, happiness: 10, energy: -5 } } },
  stanford:  { type: 'men', name: 'Stanford Hall', mascot: 'Griffins', colors: [0x1f7a3a, 0xf0ede4], nightly: { health: 1 }, event: { label: 'Griffins hall Mass and dinner', weekday: 'Sunday', slots: [2], fx: { happiness: 10, social: 8, health: 1, energy: -4 } } },
  stedwards: { type: 'men', short: 'St. Ed\u2019s', name: 'St. Edward\u2019s Hall', mascot: 'Gentlemen', colors: [0x9a1b2e, 0xf0ede4], nightly: { social: 1 }, event: { label: 'Gentlemen\u2019s jacket-and-tie hall dinner', weekday: 'Wednesday', slots: [2], fx: { social: 11, happiness: 9, energy: -6, money: -3 } } },
  // co-ed community
  fischer:   { type: 'mixed', short: 'Fischer', name: 'Undergraduate Community at Fischer', mascot: null, colors: [0x2b3b5c, 0xe2b52a], nightly: { health: 1 }, event: { label: 'Fischer community grill night', weekday: 'Friday', slots: [2], fx: { social: 10, happiness: 9, energy: -5 } } },
};


// How often you'll see someone. The interface colors names by tier.
const TIERS = {
  common:    { label: 'Common',    color: '#e9e4d8', note: 'On their schedule every day' },
  uncommon:  { label: 'Uncommon',  color: '#7fc4ff', note: 'On their schedule some of the time' },
  rare:      { label: 'Rare',      color: '#b77cff', note: 'Shows up by chance' },
  legendary: { label: 'Legendary', color: '#f2c230', note: 'Twice a semester, for one moment each; once you meet them, they\u2019re gone' },
};
// How often uncommon people turn up, as a share of their own chance (fewer people around on a normal day).
const UNCOMMON_RATE = 0.6;
const tierOf = n => n.legendary ? 'legendary' : n.rare ? 'rare' : n.uncommon ? 'uncommon' : 'common';

// Variety: doing the same non-academic activity again on the same day only
// gives half of its good effects (the costs stay the same).
// Class and real studying are exempt: those always work.
const VARIETY = { repeatFactor: 0.5, exempt: ['library.study', 'library.group', 'library.cram', 'mendoza.class', 'mendoza.office', 'mendoza.rehearse'] };

// Final score: what the end screen adds up.
// The hidden bonus at Sunday Mass once both priests have invited you.
const MASS_INVITE = { happiness: 10, social: 8, health: 4 };
const SCORE = {
  perGradePoint: 10,     // final grade × 10, only if you lasted all 14 days
  perBucketItem: 25,     // every bucket-list item you checked off
  perDayIfOut: 10,       // if a bar hit zero: 10 per full day you lasted
  // Score ranks on the report card. Gold takes an A and most of the bucket list.
  ranks: [[1350, 'Golden Dome'], [1150, 'Silver'], [950, 'Bronze'], [0, '']],
};

// Campus jobs (at the Main Building). Each lasts its own number of days (2, 3 or 5), starting the
// next day, and has its own rhythm: the time slot it takes and the weekdays it
// works. daily = what one shift does.
const MON_FRI = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const JOBS = {
  media:   { name: 'Fighting Irish Media crew', days: 2, slot: 2, weekdays: WEEKDAYS, rhythm: 'Evenings, every day',
    daily: { money: 10, social: 5, energy: -14 } },
  manager: { name: 'Sports team manager', days: 3, slot: 1, weekdays: [...MON_FRI, 'Saturday'], rhythm: 'Afternoons, Monday to Saturday',
    daily: { money: 8, social: 4, health: 2, happiness: -2, energy: -10 } },
  // Prof. Olsen hires you. You choose what your posts cover, and that decides what each shift builds.
  insta:   { name: 'Mendoza Instagram manager', days: 5, slot: 0, weekdays: ['Monday', 'Wednesday', 'Friday'], rhythm: 'Mornings, Monday, Wednesday and Friday',
    daily: { money: 12, social: 3, grades: 1, happiness: -2, energy: -10 },
    focus: { dorm: { money: 12, social: 6, happiness: 1, energy: -10 }, project: { money: 12, grades: 3, social: 1, energy: -10 }, gameday: { money: 12, happiness: 5, social: 2, energy: -10 } } },
};

// Projects: you sign up today and it takes one time slot a day for a few days,
// starting tomorrow. The payoff (finale) comes with the last day's work.
const PROJECTS = {
  // The hardest thing on campus: ten afternoons of CPA prep, then a massive payoff.
  cpa: { name: 'CPA study', days: 10, slot: 1, academic: true, once: true, rhythm: 'Afternoons, 10 days in a row, starting tomorrow',
    daily: { energy: -10, happiness: -3, social: -2 }, finale: { grades: 30, happiness: 10, social: 6 },
    finaleText: 'Ten days of CPA prep pay off. Debits on the left, credits on the right, and your grades way up.' },
  // Too late for the full ten days? Prof. Donovan offers a short version with a smaller payoff.
  cpacrash: { name: 'CPA crash course', days: 4, slot: 1, academic: true, once: true, rhythm: 'Afternoons, 4 days in a row, starting tomorrow',
    daily: { energy: -10, happiness: -3, social: -2 }, finale: { grades: 10, happiness: 4, social: 2 },
    finaleText: 'Four afternoons of CPA basics. Not the whole marathon, but your accounting grade feels it.' },
  fundraiser: { name: 'Fundraiser', days: 5, slot: 2, rhythm: 'Evenings, 5 days in a row, starting tomorrow',
    daily: { energy: -10 }, finale: { social: 22, happiness: 18 },
    finaleText: 'Fundraiser night! The room is packed, the cause is funded, and everyone knows your name now.' },
};

// One rescue per bar per semester: the first time a bar hits zero, this
// happens instead of the semester ending. The second time, it ends.
const RESCUES = {
  money: { text: 'Broke! A hallmate offers you a paid shift helping a professor move offices. You take it: $30 now, and it costs you your whole Saturday.', fx: { money: 30 }, costsSaturday: true,
    dayText: 'Your Saturday is gone: you spend all of it carrying boxes across God Quad, as promised.', dayFx: { energy: -15, health: -2 } },
  social: { text: 'Lonely, you settle in to study alone again, and your RA knocks. She drags you to the hall movie night. You lose a night of sleep to it, but you find your people.', fx: { social: 15, happiness: 4, energy: -8 } },
  happiness: { text: 'Burnout hits hard. Your section shows up with ice cream and a terrible movie and refuses to leave. You lose tomorrow morning, but you feel human again.', fx: { happiness: 15, social: 3, energy: -10 } },
  health: { text: 'You end up at the health center. A nurse sends you to bed with soup and strict orders. It takes the fun out of your week, but you\u2019re back on your feet.', fx: { health: 30, energy: 20, happiness: -4 } },
  grades: { text: 'Academic warning. Your advisor sets up an emergency study plan and a tutor. It\u2019s humbling, but it works.', fx: { grades: 20, happiness: -6, energy: -10 } }
};

// Things you can own. nightly: every night. studyBonus: added to every class or
// study session. examBonus: added when you pass an exam (the midterm or the final).
const ITEMS = {
  shirt: { name: 'The Shirt', nightly: { social: 1 } },
  prepbook: { name: 'Exam prep book', examBonus: { grades: 6 } },
};

// The bucket list: checked after every command. Each one you complete gives a small boost.
const BUCKET_REWARD = { happiness: 1 };
const FACULTY_IDS = ['joe', 'ackermann', 'olsen', 'reed', 'angst', 'cdonovan', 'waddell', 'wendelborn', 'battalio'];
// The bucket list: things a Domer does. Roughly: game day, faith and traditions, campus life, people and moments, professors, school.
const BUCKET = [
  // game day
  { id: 'game', text: 'Go to a home football game', test: g => g.games.length > 0 },
  { id: 'pushups', text: 'Do push-ups after an Irish win', test: g => g.games.some(x => x.win) },
  { id: 'tailgate', text: 'Tailgate before a game', test: g => g.did('stadium.tailgate') },
  { id: 'shirt', text: 'Buy and wear The Shirt', test: g => g.items.includes('shirt') },
  { id: 'band', text: 'March a full week with the Band of the Fighting Irish', test: g => g.did('washington.band') && !g.commitments.some(c => c.id === 'band') },
  // faith and traditions
  { id: 'candle', text: 'Light a candle at the Grotto', test: g => g.did('grotto.candle') },
  { id: 'mass', text: 'Go to Sunday Mass at the Basilica', test: g => g.did('basilica.mass') },
  { id: 'drummers', text: 'Stay up for the Midnight Drummers\u2019 Circle', test: g => g.did('sleep.drummers') },
  { id: 'snow', text: 'Fight in the first-snow snowball fight', test: g => g.did('sleep.snowball') },
  // campus life
  { id: 'signature', text: 'Go to your dorm\u2019s signature event', test: g => g.did('dorm.signature') },
  { id: 'observer', text: 'Get your first story into The Observer', test: g => g.did('dorm.observer') },
  { id: 'fundraiser', text: 'Pull off a hall fundraiser', test: g => g.flags.includes('fundraiser') },
  { id: 'consulting', text: 'Help a client on Prof. Angst\u2019s consulting trip', test: g => g.trips.includes('consulting') },
  // people and moments
  { id: 'legend', text: 'Meet a legend: Rockne, the Gipper, Father Sorin or Joe Montana', test: g => ['rockne', 'gipper', 'sorin', 'montana'].some(id => g.metEver.includes(id)) },
  { id: 'people', text: 'Talk to 15 different people', test: g => g.metEver.length >= 15 },
  { id: 'hearts', text: 'Make 20 different people happy', test: g => g.madeHappy.length >= 20 },
  { id: 'fan', text: 'Help a visiting football fan find their way', test: g => ['uscfan', 'miamifan'].some(id => g.madeHappy.includes(id)) },
  { id: 'player', text: 'Make friends with an Irish football player', test: g => g.madeHappy.includes('footballers') },
  { id: 'catch', text: 'Catch Coach Freeman\u2019s football and throw it back', test: g => g.madeHappy.includes('freeman') },
  { id: 'leprechaun', text: 'Make the Leprechaun laugh', test: g => g.madeHappy.includes('leprechaun') },
  { id: 'gameday3', text: 'Cheer up three game-day regulars: the usher, the trumpeter, the Irish Guard, the NDPD officer or the service dog', test: g => ['usher', 'bandmember', 'irishguard', 'ndpd', 'servicedog'].filter(id => g.madeHappy.includes(id)).length >= 3 },
  { id: 'priests', text: 'Have a good talk with both Father Bob and Father Pete', test: g => ['fatherbob', 'fatherpete'].every(id => g.madeHappy.includes(id)) },
  { id: 'family', text: 'Bring your family to campus for a home game', test: g => g.did('taxi.family') },
  { id: 'roommate', text: 'Be a good roommate to Sam three times', test: g => (g.metCount.roommate || 0) >= 3 && g.madeHappy.includes('roommate') },
  // professors
  { id: 'profs6', text: 'Impress six different professors', test: g => FACULTY_IDS.filter(id => g.madeHappy.includes(id)).length >= 6 },
  { id: 'rareprofs', text: 'Impress the hard-to-find ones: Prof. Waddell and Prof. Battalio', test: g => ['waddell', 'battalio'].every(id => g.madeHappy.includes(id)) },
  { id: 'tom', text: 'Catch Tom on a visit to Mendoza and impress him', test: g => g.madeHappy.includes('tommendoza') },
  { id: 'ackdeal', text: 'Collect on Prof. Ackermann\u2019s deal at the lake', test: g => g.flags.includes('ack:collected') },
  { id: 'kechallenge', text: 'Finish Prof. Ke\u2019s AI challenge', test: g => g.flags.includes('aichallenge') },
  { id: 'quiz', text: 'Answer Prof. Battalio\u2019s question correctly', test: g => g.flags.includes('quiz:battalio') },
  { id: 'chicago', text: 'Take a trip to Chicago', test: g => g.trips.includes('chicago') },
  { id: 'tour', text: 'Lead a campus tour for visiting families', test: g => g.did('dome.tourguide') },
  // school
  { id: 'midterms', text: 'Pass the midterm and the final', test: g => g.exams.length === EXAMS.length && g.exams.every(e => e.passed) },
  { id: 'deans', text: 'Finish with an A\u2212 or better', test: g => g.over && !g.zeroStat && g.student.stats.grades >= 88 },
];

// Weekly rhythm: schedule = what a night does on each weekday it meets (no
// entry: no meeting that night). Without a schedule, daily happens every night.
const on = (days, fx) => Object.fromEntries(days.map(d => [d, fx]));
const COMMITMENTS = {
  // involved: counts toward the sign-up cap (see INVOLVEMENT).
  varsity: { name: 'Varsity practice', involved: true, rhythm: 'Practice Monday, Wednesday and Friday',
    schedule: on(['Monday', 'Wednesday', 'Friday'], { health: 5, happiness: 3, social: 4, energy: -10 }), injuryChance: 0.04, injuryDays: 4, injuredDaily: { energy: -6, health: -1 } },
  walkon: { name: 'Football walk-on', involved: true, rhythm: 'Practice Monday to Friday, sideline on Saturday',
    schedule: { ...on(MON_FRI, { health: 3, social: 3, happiness: 2, energy: -9 }), Saturday: { happiness: 8, social: 5, energy: -5 } }, injuryChance: 0.05, injuryDays: 5, injuredDaily: { energy: -6, health: -1 } },
  indexfund: { name: 'Index fund', daily: { money: 3 }, injuryChance: 0 },
  // studyGoal: study on this many different days (any of AI_STUDY counts) before the semester ends.
  // studyGoal: study at the library on `days` different days within a window of `within` days, starting tomorrow. One session a day counts.
  applyai: { name: 'AI challenge', once: true, rhythm: 'Attend 7 classes at Mendoza before the semester ends (one a day counts; only class counts, not studying; no classes on weekends)', studyGoal: { days: 7, open: true, count: 'class', finale: { grades: 12, money: 30, happiness: 5, social: 3 } }, injuryChance: 0 },
  aisprint: { name: 'AI mini-challenge', once: true, rhythm: 'Attend 3 classes at Mendoza before the semester ends (one a day counts)', studyGoal: { days: 3, open: true, count: 'class', finale: { grades: 5, money: 10, happiness: 3, social: 1 } }, injuryChance: 0 },
  // The honors program: an invitation from Prof. Waddell and Prof. Battalio once both think well of you.
  honors: { name: 'Honors program', once: true, rhythm: 'A small seminar that lifts your Grades a little every night', daily: { grades: 3 }, injuryChance: 0 },
  maxmendoza: { name: 'Maximizing Mendoza', days: 7, daily: { grades: 1, energy: -4 }, injuryChance: 0 },
  // A commitment with days ends by itself after that many nights.
  band:   { name: 'Marching band', involved: true, days: 7, rhythm: 'Rehearsal every night; Friday pep rally and Saturday game day are the big ones',
    schedule: { ...on(['Sunday', ...MON_FRI.slice(0, 4)], { happiness: 5, social: 4, grades: -1, energy: -8 }), ...on(['Friday', 'Saturday'], { happiness: 9, social: 8, energy: -10 }) }, injuryChance: 0 },
  sibc:   { name: 'SIBC', involved: true, rhythm: 'Meets Wednesday and Sunday', schedule: on(['Wednesday', 'Sunday'], { social: 7, happiness: 4, energy: -8, money: -5 }), injuryChance: 0 },
  ubac:   { name: 'UBAC', involved: true, rhythm: 'Meets Monday and Wednesday', schedule: on(['Monday', 'Wednesday'], { grades: 2, social: 3, happiness: 1, energy: -18, money: -3 }), injuryChance: 0 },
};

// Small surprises, rolled once after each activity. Most never happen.
// Random events. They can happen after any activity (day) or overnight (night).
// safe: a condition that protects you (safeText says it in words). If it holds, you dodge the event.
const RARE_EVENTS = [
  // good luck
  { id: 'twenty', name: 'Found money', chance: 0.03, text: 'You find $12 in last winter\u2019s coat pocket.', fx: { money: 12 } },
  { id: 'freefood', name: 'Free food', chance: 0.04, text: 'A club meeting has leftover pizza. Free food!', fx: { energy: 6, happiness: 3 } },
  { id: 'package', name: 'Care package', chance: 0.02, text: 'Grandma mailed a care package: cookies and a little cash.', fx: { happiness: 6, money: 10 } },
  { id: 'curve', name: 'Curved quiz', chance: 0.02, text: 'Your professor curves the last quiz. Lucky!', fx: { grades: 5, happiness: 3 } },
  { id: 'interhall', name: 'Interhall win', chance: 0.02, text: 'Your dorm wins its interhall game. The whole hall celebrates.', fx: { social: 6, happiness: 6 } },
  { id: 'refund', name: 'Textbook buyback', chance: 0.01, text: 'The bookstore buys back last semester\u2019s textbooks.', fx: { money: 18, happiness: 4 } },
  { id: 'sunset', name: 'Golden hour', chance: 0.03, text: 'The Dome catches the sunset just right.', fx: { happiness: 4 } },
  { id: 'fallday', name: 'Perfect fall day', chance: 0.03, text: 'Sixty degrees, blue sky, leaves everywhere. Everyone is outside.', fx: { happiness: 5, social: 3 } },
  // bad luck, and what keeps you safe
  { id: 'flu', name: 'The flu', chance: 0.04, text: 'You caught the flu that\u2019s going around the dorm.', fx: { health: -10, energy: -8 }, condition: 'flu',
    safe: g => g.student.stats.health > 80, safeText: 'Health over 80', dodge: 'The flu is going around your dorm, but you\u2019re healthy enough to shake it off.' },
  { id: 'ankle', name: 'Rolled ankle', chance: 0.02, text: 'You roll your ankle on the library steps.', fx: { health: -6, happiness: -3 }, condition: 'ankle',
    safe: g => g.student.stats.health > 75, safeText: 'Health over 75', dodge: 'You trip on the library steps, but catch yourself. Fit and steady.' },
  { id: 'quiz', name: 'Pop quiz', chance: 0.05, text: 'Pop quiz you didn\u2019t see coming. It does not go well.', fx: { grades: -6, happiness: -3 },
    safe: g => g.student.stats.grades > 80, safeText: 'Grades over 80', dodge: 'Pop quiz! Good thing you\u2019ve been keeping up: you ace it.' },
  { id: 'laptop', name: 'Laptop crash', chance: 0.025, text: 'Your laptop crashes and eats half an essay.', fx: { grades: -6, happiness: -6 } },
  { id: 'overslept', name: 'Slept through the alarm', chance: 0.03, text: 'You sleep through your alarm and miss a lecture.', fx: { grades: -4, happiness: -2 },
    safe: g => g.student.stats.energy > 60, safeText: 'Energy over 60', dodge: 'Your alarm fails, but you\u2019re rested enough to wake up on time anyway.' },
  { id: 'phone', name: 'Cracked phone', chance: 0.025, text: 'You crack your phone screen. Repair shop on Eddy Street.', fx: { money: -20, happiness: -4 } },
  { id: 'idcard', name: 'Lost ID card', chance: 0.02, text: 'You lose your ID card. Replacement fee.', fx: { money: -10, happiness: -2 } },
  { id: 'drama', name: 'Group-chat drama', chance: 0.03, text: 'Group-chat drama. Everyone is mad at everyone.', fx: { social: -8, happiness: -4 },
    safe: g => g.student.stats.social > 75, safeText: 'Social over 75', dodge: 'Group-chat drama breaks out, but your friends have your back. You stay out of it.' },
  { id: 'rain', name: 'Downpour', chance: 0.03, text: 'Caught in a downpour without an umbrella.', fx: { health: -5, happiness: -3 },
    safe: g => g.student.stats.health > 70, safeText: 'Health over 70', dodge: 'Caught in the rain. You laugh it off and dry out.' },
  { id: 'wind', name: 'Lake-effect wind', chance: 0.03, text: 'A freezing wind comes off the lake and goes straight through your jacket.', fx: { health: -4, energy: -4 },
    safe: g => g.items.includes('shirt'), safeText: 'You own The Shirt', dodge: 'An icy wind off the lake. Good thing you\u2019re wearing The Shirt under your jacket.' },
  { id: 'squirrel', name: 'Bagel thief', chance: 0.03, text: 'A campus squirrel steals your bagel.', fx: { happiness: -3 } },
  { id: 'dulac', name: 'du Lac', chance: 0.02, text: 'Your RA quotes du Lac at you. You did not know there was a handbook.', fx: { happiness: -2 } },
];

// How many chances you get to meet each legend in a semester.
const LEGEND_VISITS = 2;

// Story moments: each happens once a semester, at a time picked when the semester starts.
// You choose what to do. study: the choice counts as that many study sessions for the next exam.
// If you never answer, the default choice happens that night.
const STORIES = {
  flake: { title: 'Your teammate goes quiet', days: [3, 12], slots: [1, 2], default: 'report',
    text: 'Your group project is due tomorrow. Your teammate Jordan hasn\u2019t answered in two days, and their slides are still blank.',
    choices: [
      { id: 'cover', label: 'Do their part yourself, tonight', fx: { grades: 7, energy: -20, happiness: -6 }, result: 'The deck is great. You are exhausted.' },
      { id: 'call', label: 'Call Jordan and finish it together', fx: { social: 9, happiness: 3, grades: 3, energy: -10 }, result: 'Jordan had a family emergency. You finish it together, and now you\u2019re friends.' },
      { id: 'report', label: 'Email the professor about it', fx: { grades: 3, social: -9 }, result: 'The professor adjusts the grades. Jordan hears about it.' },
    ] },
  roommate: { title: 'The night before the midterm', who: 'roommate', day: 6, slots: [2], default: 'study',
    text: 'Sam bursts in, upset: a breakup, out of nowhere. Your midterm is tomorrow.',
    choices: [
      { id: 'stay', label: 'Close the laptop and stay up talking', fx: { social: 14, happiness: 5, energy: -15, health: -3 }, result: 'Two hours, a box of tissues and a pizza. Sam won\u2019t forget it.' },
      { id: 'grotto', label: 'Walk Sam to the Grotto, then study', fx: { social: 7, happiness: 3, energy: -10 }, study: 1, result: 'A candle, a quiet walk back, then an hour with your notes.' },
      { id: 'study', label: 'Promise to talk tomorrow, and study', fx: { social: -10, happiness: -5 }, study: 2, result: 'You get through the whole review. Sam sleeps on the common-room couch.' },
    ] },
  leprechaun: { title: 'The Leprechaun needs a favor', who: 'leprechaun', days: [2, 13], slots: [0, 1], default: 'skip',
    text: '\u201cI\u2019ve lost me shillelagh before the pep rally! Help an old friend look?\u201d',
    choices: [
      { id: 'search', label: 'Search the whole quad with him', fx: { happiness: 9, social: 6, energy: -12 }, result: 'Found it under a bench on South Quad. He does a jig on the spot.' },
      { id: 'post', label: 'Post about it in your dorm group chat', fx: { social: 4, happiness: 3 }, result: 'Someone in Keough had it. The whole group chat feels heroic.' },
      { id: 'skip', label: '\u201cSorry, I\u2019m late for class\u201d', fx: { happiness: -4 }, result: 'He sighs. \u201cGood luck to ye anyway.\u201d You feel a little bad.' },
    ] },
  wallet: { title: 'A wallet on South Quad', days: [2, 13], slots: [0, 1, 2], default: 'return',
    text: 'A wallet in the grass: a student ID and $60 in cash.',
    choices: [
      { id: 'return', label: 'Walk it over to NDPD', fx: { happiness: 6, social: 4, money: 15, energy: -5 }, result: 'The owner sends a thank-you note and a $15 Eddy Street gift card.' },
      { id: 'keep', label: 'Keep the cash, leave the wallet at the dining hall', fx: { money: 40, happiness: -9 }, result: 'Forty dollars richer. Somehow you don\u2019t feel richer.' },
    ] },
};

// One knob for how often luck strikes: 1 = the chances above, 0.5 = half as often.
const EVENT_RATE = 0.75;

// Things that can happen overnight (one roll per night at most).
const NIGHT_EVENTS = [
  { id: 'firealarm', name: 'Fire alarm', chance: 0.05, text: 'Fire alarm at 3 a.m. Everyone stands outside in pajamas.', fx: { energy: -12, social: 2 } },
  { id: 'alarm', name: 'Roommate\u2019s alarm', chance: 0.05, text: 'Your roommate\u2019s 6 a.m. alarm. Snoozed. Four times.', fx: { energy: -7, happiness: -3 },
    safe: g => g.student.stats.social > 70, safeText: 'Social over 70', dodge: 'Your roommate\u2019s alarm goes off at 6, but you two have a deal: they turn it off fast.' },
  { id: 'heart', name: 'Late-night talk', chance: 0.05, text: 'A 1 a.m. heart-to-heart with your section. Worth it.', fx: { social: 7, happiness: 5, energy: -5 } },
  { id: 'cold', name: 'Dead radiator', chance: 0.04, text: 'The radiator dies. It\u2019s freezing.', fx: { health: -6, energy: -4 },
    safe: g => g.student.stats.health > 80, safeText: 'Health over 80', dodge: 'The radiator dies overnight. You barely notice.' },
  { id: 'nightmare', name: 'Exam nightmare', chance: 0.04, text: 'Nightmare: a chemistry exam in Stepan Center, and you never went to class.', fx: { happiness: -4, energy: -4 },
    safe: g => g.student.stats.happiness > 70, safeText: 'Happiness over 70', dodge: 'You dream about Stepan Center, but it\u2019s a concert this time.' },
];

// Conditions last several nights and hurt a little every night.
const CONDITIONS = {
  flu:   { name: 'Flu', nights: 3, daily: { health: -4, energy: -6, happiness: -1 } },
  ankle: { name: 'Sprained ankle', nights: 3, daily: { health: -2, energy: -4 } },
};

// Grades need daily work: a day with no class or study costs extra.
// Show up and you pass: going to class on at least this many days lifts a
// failing final grade to the floor (a D).
// Study fatigue: the 1st class or study session each day counts in full, the 2nd
// at 75% of its grade gain, the 3rd and later at 50%, never less than +2. Steady beats cramming.
const STUDY_FATIGUE = [1, 0.75, 0.5];
const ACADEMIC = ['library.study', 'library.group', 'library.cram', 'mendoza.class', 'mendoza.office', 'mendoza.rehearse'];
// What counts as studying for Prof. Ke\u2019s AI challenge (going to class is attendance, not studying).
const AI_STUDY = ['library.study', 'library.group', 'library.cram'];
// Prof. Ke's AI challenge counts going to class, nothing else: showing up every day is the point.
const AI_CLASS = ['mendoza.class'];
const goalKeys = G => G.count === 'class' ? AI_CLASS : AI_STUDY;

// You can be in at most this many clubs, sports and programs at once.
const INVOLVEMENT = { maxSignups: 4 };

// Exams: on the night of an exam day, did you go to class or study enough since the last one?
// need: classes or study sessions since the last exam. Go to enough of them and you pass.
const EXAMS = [
  { day: 7, name: 'Midterm', need: 5, pass: { grades: 6, happiness: 3 }, fail: { grades: -10, happiness: -8 } },
  { day: 14, name: 'Final exam', need: 5, pass: { grades: 8, happiness: 4 }, fail: { grades: -13, happiness: -8 } },
];


// Every night life pulls every bar down. This is what makes it a struggle.
const NIGHTLY_DRIFT = { happiness: -5, health: -5, social: -5, money: -5, grades: -5 };
// The last night is different: the semester is over, so nothing drifts and no bad luck or stress is applied.
// Once a week, Sunday night: a little money from home.
const WEEKLY = { Sunday: { text: 'Sunday call home. They Venmo you a little for groceries.', fx: { money: 15, happiness: 2 } } };

// Low bars drag other bars down with them (checked every night).
const STRESS_RULES = [
  // Grades are never touched here: they move only with studying, class, exams and academic luck.
  { stat: 'happiness', below: 30, fx: { health: -6, social: -3, energy: -4 }, text: 'Happiness is under 30. Stress is wearing you down.' },
  { stat: 'health', below: 30, fx: { energy: -10, happiness: -4 }, text: 'Health is under 30. Feeling run down, you wake up tired.' },
  { stat: 'social', below: 25, fx: { happiness: -7, health: -3 }, text: 'You feel lonely.' },
  { stat: 'money', below: 20, fx: { happiness: -6, health: -3 }, text: 'Money worries keep you up at night.' },
];

// Running out of energy makes you collapse; any other bar at zero ends the semester.
const COLLAPSE = { fx: { health: -10, happiness: -4 }, text: 'You run out of energy and collapse. Friends walk you home.' };
const ZERO_ENDINGS = {
  happiness: 'Burnout. You were so unhappy you went home for the rest of the term.',
  health: 'You ended up at the health center, then home to recover.',
  money: 'Broke. You could not pay for books or food and had to withdraw.',
  social: 'Isolated. With no one to lean on, you left campus.',
  grades: 'Academic probation. The dean’s letter sent you home.',
};

// The final grade comes from the Grades bar.
// Academic Honors: a final grade of 93 or more. Separate from the score ranks, which reward the whole campus life.
const ACADEMIC_HONORS = 93;
const GRADE_SCALE = [[93, 'A'], [88, 'A−'], [83, 'B+'], [78, 'B'], [73, 'B−'], [68, 'C+'], [63, 'C'], [55, 'D'], [0, 'F']];
const LEVELS = [[70, 'Thriving'], [45, 'Okay'], [25, 'Struggling'], [0, 'Critical']];
const LOW_NOTES = { energy: 'Exhausted', happiness: 'Close to burnout', health: 'Run down', money: 'Nearly broke', social: 'Lonely', grades: 'Falling behind' };
// Endings for a finished semester, checked in order: the first match wins.
const PROFILES = [
  { id: 'golden', title: 'The Golden Domer', test: s => s.grades >= 85 && minOther(s) >= 40, text: 'Top grades and a life worth living. This is the best ending.' },
  { id: 'cost', title: 'Top grades, at a cost', test: s => s.grades >= 80 && minOther(s) < 25, text: 'Your transcript looks great. You, less so.' },
  { id: 'scholar', title: 'Strong scholar', test: s => s.grades >= 80, text: 'Great grades, and you held the rest together.' },
  { id: 'balanced', title: 'Balanced and surviving', test: s => s.grades >= 63 && minOther(s) >= 35, text: 'Solid grades and steady bars. A good semester.' },
  { id: 'party', title: 'Life of the party, on thin ice', test: s => s.grades < 63 && s.social >= 65, text: 'Everybody knows your name, including your advisor.' },
  { id: 'hanging', title: 'Hanging on', test: () => true, text: 'You made it. Barely. Next semester, plan ahead.' },
];
function minOther(s) { return Math.min(...STATS.filter(k => k !== 'grades').map(k => s[k])); }

// ---------------------------------------------------------------------
// LAYER 2 · SYSTEMS. Nouns become classes; verbs become methods.
// ---------------------------------------------------------------------

// Seeded random numbers: the same seed replays the same semester.
// Hidden rule: after any activity at these places, no bad luck strikes that day or the next.
const BLESSED_PLACES = ['grotto', 'basilica'];
const badLuck = ev => Object.values(ev.fx || {}).reduce((a, v) => a + v, 0) < 0;
// Talking to one member of a group (like the football players) is its own conversation.
const talkKey = (id, member) => member == null ? id : id + '#' + member;
function hashText(t) { let h = 2166136261; for (const ch of t) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

class Random {
  constructor(seed, state) { this.seed = seed >>> 0; this.state = state != null ? state >>> 0 : this.seed; }
  next() {
    let t = (this.state = (this.state + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

class Student {
  constructor(stats) { this.stats = { ...START, ...stats }; this.gained = {}; this.counting = false; }
  // The only way stats change. Keeps every value in 0..100 and
  // returns what actually changed.
  apply(fx) {
    const changed = {};
    for (const key in fx || {}) {
      if (fx[key] > 0 && this.counting) this.gained[key] = (this.gained[key] || 0) + fx[key];   // what today's activities gave (for NEEDS)
      const before = this.stats[key];
      const after = Math.max(0, Math.min(100, before + fx[key]));
      if (after !== before) changed[key] = after - before;
      this.stats[key] = after;
    }
    return changed;
  }
}

class Commitment {
  constructor(id, injuredDaysLeft = 0, nightsLeft, missed = false, startDay = null, progress = []) { this.startDay = startDay; this.progress = progress;  this.id = id; this.def = COMMITMENTS[id]; this.injuredDaysLeft = injuredDaysLeft; this.nightsLeft = nightsLeft ?? this.def.days ?? null; this.missed = missed; }
  get done() { return this.nightsLeft !== null && this.nightsLeft <= 0; }
  get injured() { return this.injuredDaysLeft > 0; }
  // What one night does, on a given weekday; null when the group doesn't meet.
  tonight(weekday) { return this.def.schedule ? this.def.schedule[weekday] || null : this.def.daily; }
  nightly(student, rng, away, weekday) {
    if (this.nightsLeft !== null) this.nightsLeft--;
    const fxTonight = this.tonight(weekday);
    if (this.injured) {
      const fx = student.apply(this.def.injuredDaily);
      this.injuredDaysLeft--;
      return { text: `${this.def.name}: still injured (${this.injuredDaysLeft} nights left).`, fx, kind: 'bad' };
    }
    if (away) return { text: `${this.def.name}: missed while you were away.`, fx: {} };
    if (!fxTonight) return null;   // no meeting tonight
    if (fxTonight.energy < 0 && student.stats.energy + fxTonight.energy < 0) return { text: `${this.def.name}: too tired to go tonight, so you skipped it.`, fx: {}, kind: 'bad' };
    if (this.def.injuryChance && rng.next() < this.def.injuryChance) {
      this.injuredDaysLeft = this.def.injuryDays;
      return { text: `${this.def.name}: you got hurt in practice. Out for ${this.def.injuryDays} nights.`, fx: {}, kind: 'bad' };
    }
    return { text: `${this.def.name}.${this.nightsLeft === null ? '' : this.nightsLeft ? ` (${this.nightsLeft} more night${this.nightsLeft > 1 ? 's' : ''})` : ' Last night: all done!'}`, fx: student.apply(fxTonight) };
  }
  toJSON() { return { id: this.id, injuredDaysLeft: this.injuredDaysLeft, nightsLeft: this.nightsLeft, missed: this.missed, startDay: this.startDay, progress: [...this.progress] }; }
}

// Two names were misspelled in early versions; saves that used the old ids still load.
const RENAMED_IDS = { ackerman: 'ackermann', olson: 'olsen' };
function migrateSave(save) {
  if (!save || typeof save !== 'object') return save;
  const fix = id => RENAMED_IDS[id] || id, fixFlag = f => typeof f === 'string' && f.startsWith('quiz:') ? 'quiz:' + fix(f.slice(5)) : f;
  const out = { ...save };
  for (const k of ['talked', 'metOnce', 'metEver', 'rareSeen']) if (Array.isArray(out[k])) out[k] = out[k].map(fix);
  if (Array.isArray(out.flags)) out.flags = out.flags.map(fixFlag);
  for (const k of ['metCount', 'spawned']) if (out[k] && typeof out[k] === 'object') out[k] = Object.fromEntries(Object.entries(out[k]).map(([id, v]) => [fix(id), v]));
  return out;
}
class Game {
  constructor(save = {}) {
    save = migrateSave(save);
    this.seed = save.seed ?? Math.floor(Math.random() * 1e9);
    this.rng = new Random(this.seed, save.rngState);
    this.student = new Student(save.stats);
    this.commitments = (save.commitments || []).filter(c => COMMITMENTS[c.id]).map(c => new Commitment(c.id, c.injuredDaysLeft, c.nightsLeft, c.missed, c.startDay, c.progress || []));   // skips anything retired since the save
    this.day = save.day || 1;
    this.slot = save.slot || 0;
    this.spawned = save.spawned || {};     // rare NPC id -> spot, for this slot
    this.talked = save.talked || [];       // NPC ids talked to today
    this.metOnce = save.metOnce || [];     // once-per-game NPCs already met
    this.rareSeen = save.rareSeen || [];
    this.trips = save.trips || [];
    this.items = save.items || [];         // things you own, like The Shirt
    this.dorm = save.dorm || 'keenan';
    this.metCount = save.metCount || {};   // how many times you've talked to each NPC
    this.metEver = save.metEver || [];     // everyone you've ever talked to
    this.madeHappy = save.madeHappy || []; // everyone you've had a good interaction with (the big heart)
    this.today = save.today || [];
    this.chatsToday = save.chatsToday || 0;
    this.studiedToday = save.studiedToday || 0;
    this.classLog = save.classLog || [];         // days you went to class  // class or study sessions so far today  // chats so far today (the first is free)         // activities done today (for the variety rule)
    this.doneList = save.doneList || [];   // 'place.action' keys you've done
    this.flags = save.flags || [];         // one-off achievements, like 'quiz'
    this.bucketDone = save.bucketDone || [];
    this.randomEvents = save.randomEvents !== false;   // tests can switch luck off
    this.everyone = !!save.everyone;                    // tests can make uncommon people always show up
    this.conditions = save.conditions || [];
    this.job = save.job && JOBS[save.job.id] ? save.job : null;
    this.project = save.project || null;      // { id, startDay, done }
    this.rescued = save.rescued || [];        // stats that already used their one rescue
    this.lostDay = save.lostDay || 0;         // a day eaten by the money rescue
    this.awayAt = null;                       // where you are during a trip
    this.lastPlace = save.lastPlace || 'dorm';  // where your last activity or chat was              // { id, startDay }   // e.g. [{ id: 'flu', nightsLeft: 2 }]
    this.academicToday = save.academicToday || false;
    this.studyCount = save.studyCount || 0;    // academic activities since the last exam
    this.exams = save.exams || [];             // results: [{ name, passed }]
    this.games = save.games || [];         // football results you saw
    this.snowDay = save.snowDay ?? (FIRST_SNOW.from + Math.floor(this.rng.next() * (FIRST_SNOW.to - FIRST_SNOW.from + 1)));
    this.log = save.log || [];
    this.history = save.history || [{ day: 0, ...this.student.stats }];
    this.over = save.over || false;
    this.overReason = save.overReason || '';
    this.zeroStat = save.zeroStat || null;
    this.legends = save.legends || this.planLegends();   // when each legendary person shows up
    this.storyPlan = save.storyPlan || this.planStories();   // when each story moment happens
    this.storiesDone = save.storiesDone || [];
    this.storyChoices = save.storyChoices || {};   // which choice you made in each story moment
    this.story = save.story || null;                       // a story moment waiting for your choice
    this.prompt = save.prompt || null;                     // a follow-up decision waiting for your choice (plain data)
    this.echoes = save.echoes || [];                       // things you set in motion that come back later: [{ day, flag }]
    this.student.gained = save.gained || {};
    this.blessedUntil = save.blessedUntil || 0;            // hidden: a visit to the Grotto or the Basilica keeps bad luck away today and tomorrow
    this.internShifts = save.internShifts || [];           // days you worked a shift of Tom\u2019s internship
    if (!save.stats) this.rollSpawns();   // a brand-new game
  }

  // ---- questions the interface can ask ----
  get weekday() { return WEEKDAYS[(this.day - 1) % 7]; }
  // Class days (Monday to Friday) from today to the end of the semester; from = a later first day.
  classDaysLeft(from = this.day) { let n = 0; for (let d = from; d <= DAYS_IN_GAME; d++) if (MON_FRI.includes(this.weekdayOf(d))) n++; return n; }
  get weekend() { return this.weekday === 'Saturday' || this.weekday === 'Sunday'; }
  get slotName() { return SLOTS[this.slot]; }
  get isNight() { return this.slot === NIGHT; }
  get daysLeft() { return DAYS_IN_GAME - this.day + 1; }
  get snowing() { return this.day === this.snowDay && this.slot >= 2; }
  sleepOptions() { return SLEEP.filter(p => !p.when || p.when(this)); }
  did(key) { return this.doneList.includes(key); }
  // The next midterm, and how much studying you have done toward it.
  // How many involvements count tonight: sign-ups marked involved (not while injured) and a campus job.
  get involvement() { return this.commitments.filter(c => c.def.involved && !c.injured).length + (this.jobOn() ? 1 : 0) + (this.projectOn() ? 1 : 0); }
  get signupsFull() { return this.commitments.filter(c => c.def.involved).length >= INVOLVEMENT.maxSignups; }
  weekdayOf(day) { return WEEKDAYS[(day - 1) % 7]; }
  projectOn(day = this.day) { return !!this.project && day >= this.project.startDay && day < this.project.startDay + PROJECTS[this.project.id].days; }
  // What, if anything, already fills a time slot today: a job shift, a project or a lost day.
  blockAt(slot, day = this.day) {
    if (slot >= NIGHT) return null;
    if (this.lostDay === day) return { kind: 'lost' };
    if (this.jobOn(day)) { const J = JOBS[this.job.id]; if (J.slot === slot && J.weekdays.includes(this.weekdayOf(day))) return { kind: 'job', def: J }; }
    if (this.projectOn(day)) {
      const P = PROJECTS[this.project.id], jobThere = this.jobOn(day) && JOBS[this.job.id].slot === P.slot && JOBS[this.job.id].weekdays.includes(this.weekdayOf(day));
      if (slot === (jobThere ? P.slot + 1 : P.slot)) return { kind: 'project', def: P };   // a job in the same slot pushes it one later
    }
    return null;
  }
  // Play out every blocked slot from here on. Returns true if the semester ended.
  runBlocks() {
    while (!this.over && this.slot < NIGHT) {
      const b = this.blockAt(this.slot);
      if (!b) return false;
      if (b.kind === 'lost') { this.write(RESCUES.money.dayText, this.student.apply(RESCUES.money.dayFx), 'bad'); this.slot = NIGHT; return this.checkZero(); }
      if (b.kind === 'job') {
        const left = this.shiftsLeft();
        this.write(`${SLOTS[this.slot]} shift: ${b.def.name}${left ? ` (${left} more)` : ' (last shift!)'}.`, this.student.apply(this.jobDaily()), 'job');
      } else {
        this.project.done = (this.project.done || 0) + 1;
        const last = this.project.done >= b.def.days;
        this.write(`${b.def.name}: day ${this.project.done} of ${b.def.days}.`, this.student.apply(b.def.daily), last ? undefined : 'job');
        if (b.def.academic) { this.academicToday = true; this.studyCount++; }
        if (last) { this.write(b.def.finaleText, this.student.apply(b.def.finale), 'event'); this.flags.push(this.project.id); }
      }
      if (this.checkZero()) return true;
      this.slot++;
    }
    return false;
  }
  startProject(id) {
    const P = PROJECTS[id];
    this.project = { id, startDay: this.day + 1, done: 0 };
    this.flags.push('started:' + id);
    this.write(`Started: ${P.name}. ${P.rhythm}.`, {}, 'event');
  }
  // What one shift of your job does (Instagram depends on what you chose to cover).
  jobDaily(id = this.job && this.job.id) { const J = JOBS[id]; if (!J) return {}; const f = J.focus && ['dorm', 'project', 'gameday'].find(k => this.flags.includes(id + ':' + k)); return f ? J.focus[f] : J.daily; }
  // Job shifts still to come after today's.
  shiftsLeft() { const J = JOBS[this.job.id]; let n = 0; for (let d = this.day + 1; d < this.job.startDay + J.days; d++) if (J.weekdays.includes(this.weekdayOf(d))) n++; return n; }
  // An exam that a trip leaving today would make you miss.
  tripConflict(id) { const t = TRIPS[id]; return EXAMS.find(e => e.day >= this.day && e.day < this.day + t.days && !this.exams.some(r => r.name === e.name)) || null; }
  // Is your campus job running on this day? (Its shifts follow JOBS[id].weekdays.)
  jobOn(day = this.day) { return !!this.job && day >= this.job.startDay && day < this.job.startDay + JOBS[this.job.id].days; }
  get nextExam() { return EXAMS.find(e => e.day >= this.day && !this.exams.some(r => r.name === e.name)) || null; }

  get dormInfo() { return DORMS[this.dorm]; }
  // The activities at a place. Your dorm adds its signature event.
  actionsAt(placeId) {
    const list = PLACES[placeId].actions;
    // Everything is listed, even what isn't open yet (like The Observer before the midterm), so students know it exists.
    if (placeId === 'mendoza') return list.filter(a => a.internship ? this.interning : !(a.id === 'tutor' && this.interning));
    return placeId === 'dorm' ? [...list, { id: 'signature', key: 'dorm.signature', ...this.dormInfo.event }] : list;
  }
  // What someone says right now, and your choices. Each visit is a new conversation.
  // member: which one of a group (the football players) you're talking to.
  talkOptions(npcId, member) {
    const n = NPCS[npcId], who = talkKey(npcId, member), k = this.metCount[who] || 0;
    // Whether this visit is a quiz is decided by a hash of the game, the day and the visit,
    // so it stays the same while you look at it, but you can't predict it.
    const roll = (hashText(who + ':' + this.seed + ':' + this.day + ':' + k) % 1000) / 1000;
    if (n.quiz && (!n.convos || roll < (n.quiz.chance ?? 1))) {
      const Q = n.quiz.bank[(k + this.seed + this.day + (member || 0) * 4) % n.quiz.bank.length], ans = Q.options[Q.answer];   // each member of a group asks a different one
      const first = n.quiz.firstRight && !this.flags.includes('quiz:' + npcId);   // a one-time reward for the first right answer
      const answers = Q.options.map((o, i) => ({ id: 'a' + i, label: o, correct: i === Q.answer,
        fx: i === Q.answer ? (first ? n.quiz.firstRight : n.quiz.right) : n.quiz.wrong, reply: i === Q.answer ? (first ? n.quiz.firstRightReply : n.quiz.rightReply) : n.quiz.wrongReply(ans) }));
      // Shuffle the answers for this visit (fixed while you look, different next time), so you learn the answer, not its position.
      let h = hashText('order:' + who + ':' + this.seed + ':' + this.day + ':' + k);
      for (let i = answers.length - 1; i > 0; i--) { const j = h % (i + 1); h = Math.floor(h / (i + 1)) + 7 * i; [answers[i], answers[j]] = [answers[j], answers[i]]; }
      return { line: Q.q, quiz: true, choices: [...answers, ...this.openOffers(n)] };
    }
    const convo = n.convos[(k + this.seed + (member || 0) * 2) % n.convos.length];   // each semester starts somewhere different
    const offers = this.openOffers(n);
    return offers.length ? { ...convo, choices: [...convo.choices, ...offers] } : convo;
  }
  // A person's standing offers (a job, a fund, a trip, a project...) that you can still take.
  openOffers(n) {
    return (n.offers || []).filter(o => {
      if (o.when && !o.when(this)) return false;
      if (o.once && this.flags.includes('offer:' + o.key)) return false;
      if (o.daily && this.today.includes('offer:' + o.key)) return false;
      if (o.grant && this.flags.includes(o.grant)) return false;
      if (o.job) return !this.job && !this.flags.includes('offer:' + o.key);
      if (o.signup) return !this.commitments.some(c => c.id === o.signup) && !(COMMITMENTS[o.signup].once && this.flags.includes('joined:' + o.signup));
      if (o.trip) return !(TRIPS[o.trip].once && this.trips.includes(o.trip));
      if (o.project) return !this.project && !(PROJECTS[o.project].once && this.flags.includes('started:' + o.project));
      return true;
    });
  }
  previewChoice(c) { return c.trip ? TRIPS[c.trip].fx : c.job ? JOBS[c.job].daily : c.fx || {}; }
  // How many time slots a choice or activity takes (talking itself takes none).
  actionsOf(c) { return c.restOfDay ? Math.max(1, this.freeActions()) : c.actions || (c.slot ? 1 : 0); }
  // Free time slots left today, in a row from now (a job shift or project ahead stops the count).
  freeActions() { let n = 0; for (let s = this.slot; s < NIGHT && !(s > this.slot && this.blockAt(s)); s++) n++; return n; }
  choiceBlocked(c) {
    const need = this.actionsOf(c);
    if (need && this.isNight) return 'Not at night. Come back tomorrow.';
    if (need > 1 && this.freeActions() < need) return `Needs ${need} actions in a row today; you have ${this.freeActions()}.`;
    if (c.trip) { const t = TRIPS[c.trip]; if (this.daysLeft <= t.days) return 'Not enough semester left.'; if (t.once && this.trips.includes(c.trip)) return 'You already went.'; }
    if (c.signup && this.commitments.some(x => x.id === c.signup)) return 'Already done.';
    if (c.signup && COMMITMENTS[c.signup].involved && this.signupsFull) return `You\u2019re already in ${INVOLVEMENT.maxSignups} activities.`;
    if (c.job && this.job) return 'You already have a campus job.';
    if (c.project && this.project) return 'You’re already in the middle of a big project.';
    const fx = this.previewChoice(c);
    if (fx.money < 0 && this.student.stats.money + fx.money <= 0) return 'Not enough money.';
    return null;
  }

  // Who is where right now: scheduled NPCs plus rare spawns.
  npcsPresent() {
    const out = [];
    for (const id in NPCS) {
      const n = NPCS[id];
      if (n.faculty && this.weekend) continue;   // professors and deans take weekends off
      if (n.rare) { if (this.spawned[id]) out.push({ id, spot: this.spawned[id] }); continue; }
      const special = !!n[this.weekday], sched = n[this.weekday] || n.schedule;
      if (!sched[this.slot]) continue;
      const roll = (hashText(id + ':' + this.seed + ':' + this.day + ':' + this.slot) % 1000) / 1000;
      const sent = id === 'freeman' && this.referral() && sched[this.slot] === 'gym';   // someone told you to find him: he's there
      if (n.uncommon && !special && !this.everyone && !sent && roll >= n.uncommon * UNCOMMON_RATE) continue;
      const p = { id, spot: sched[this.slot] };
      // groups (the football players) send only one or two members at a time
      if (n.group) { p.count = 2 + (hashText(id + this.day + ':' + this.slot) % 2); p.offset = (this.day + this.slot) % n.group.length; p.members = Array.from({ length: p.count }, (_, i) => (p.offset + i) % n.group.length); }
      out.push(p);
    }
    return out;
  }

  // What an activity would do, for showing on its button.
  preview(action) {
    if (action.trip) return TRIPS[action.trip].fx;
    if (action.signup) return COMMITMENTS[action.signup].daily;
    if (action.job) return JOBS[action.job].daily;
    let fx = action.fx;
    if (action.restOfDay) { const n = Math.max(1, this.freeActions()); fx = { ...fx }; for (const k in action.perAction) fx[k] = (fx[k] || 0) + action.perAction[k] * (n - 1); }   // the earlier you start, the more you get (and spend)
    if (this.repeated(action)) fx = halveGood(fx);
    if (ACADEMIC.includes(action.key) && fx.grades > 0 && this.studiedToday > 0) {   // a tired brain learns less
      const f = STUDY_FATIGUE[Math.min(this.studiedToday, STUDY_FATIGUE.length - 1)];
      fx = { ...fx, grades: Math.max(2, Math.round(fx.grades * f)) };
    }
    if (ACADEMIC.includes(action.key)) for (const id of this.items) { const b = ITEMS[id] && ITEMS[id].studyBonus; if (b) { fx = { ...fx }; for (const k in b) fx[k] = (fx[k] || 0) + b[k]; } }
    return fx;
  }
  // Study sessions a midterm needs, after any exam help you own.
  examNeed(exam) { return exam.need; }
  // A passed midterm's reward, plus anything your items add.
  examPass(exam) { const fx = { ...exam.pass }; for (const id of this.items) { const b = ITEMS[id] && ITEMS[id].examBonus; if (b) for (const k in b) fx[k] = (fx[k] || 0) + b[k]; } return fx; }
  // Already done today (and not schoolwork)? Then the variety rule applies.
  repeated(action) { return !!action.key && !VARIETY.exempt.includes(action.key) && this.today.includes(action.key); }

  // Why an activity is not allowed, or null if it is.
  blocked(placeId, action) {
    if (this.over) return 'The semester is over.';
    if (this.isNight) return 'It’s night. Time to sleep.';
    if (action.weekday && action.weekday !== this.weekday) return `Only on ${action.weekday}s.`;
    if (action.weekdays && !action.weekdays.includes(this.weekday)) return 'Only on ' + action.weekdays.map(d => d + 's').join(' and ') + '.';
    if (action.noWeekend && this.weekend) return 'No classes on weekends.';
    if (action.slots && !action.slots.includes(this.slot)) return 'Only in the ' + action.slots.map(i => SLOTS[i].toLowerCase()).join(' or ') + '.';
    if (action.signup && this.commitments.some(c => c.id === action.signup)) return 'Already signed up.';
    if (action.job && this.job) return `You already have a job: ${JOBS[this.job.id].name}.`;
    if (action.signup && COMMITMENTS[action.signup].involved && this.signupsFull) return `You\u2019re already in ${INVOLVEMENT.maxSignups} activities. Drop one first.`;
    if (action.once && !action.gives && this.did(action.key)) return 'Once a semester.';
    if (action.daily && this.today.includes(action.key)) return 'Once a day. Come back tomorrow.';
    if (action.project && this.project && this.projectOn(Math.max(this.day, this.project.startDay))) return 'You’re already organizing one.';
    if (action.needsFlag && !this.flags.includes(action.needsFlag)) return action.needsWhy || 'Not open to you yet.';
    if (action.internship && this.internShifts.includes(this.day)) return 'One internship shift a day. Come back tomorrow.';
    if (this.actionsOf(action) > 1 && this.freeActions() < this.actionsOf(action)) return `Takes ${this.actionsOf(action)} actions in a row; you have ${this.freeActions()} left today.`;
    if (action.after && !this.exams.some(r => r.name === action.after)) { const ex = EXAMS.find(e => e.name === action.after); return `Opens after the ${action.after.toLowerCase()} (day ${ex ? ex.day : '?'}).`; }
    if (action.needs) { const miss = Object.entries(action.needs).filter(([k, v]) => this.student.stats[k] < v); if (miss.length) return 'Needs ' + miss.map(([k, v]) => `${STAT_LABEL[k]} ${v}+`).join(' and ') + ' right now.'; }
    if (action.once && this.items.includes(action.gives)) return 'You already have it.';
    if (action.trip) {
      const t = TRIPS[action.trip];
      if (this.slot > 1) return 'Taxis leave in the morning or afternoon.';
      if (this.daysLeft <= t.days) return 'Not enough semester left for the trip.';
    }
    const fx = this.preview(action) || {};
    if (!action.signup && fx.energy < 0 && this.student.stats.energy + fx.energy < 0) return 'Not enough energy.';
    if (fx.money < 0 && this.student.stats.money + fx.money <= 0) return 'Not enough money.';
    if (action.price && this.student.stats.money - action.price <= 0) return 'Not enough money.';
    return null;
  }

  // What the next chat costs: nothing for the first one today (or at night).
  // Legends are free too, and never count toward the daily chat limit: they often appear at night.
  chatCost(npcId) { return this.isNight || this.chatsToday < TALK_RULE.freePerDay || (npcId && NPCS[npcId].legendary) ? {} : TALK_RULE.cost; }
  canTalk(npcId, spot, member) {
    if (this.over) return 'The semester is over.';
    if (this.currentStory) return 'Finish your decision first.';
    if (!this.npcsPresent().some(p => p.id === npcId && p.spot === spot && (member == null || !p.members || p.members.includes(member)))) return 'They are not here.';
    if (this.talked.includes(talkKey(npcId, member))) return 'You already talked today.';
    if (this.chatsToday >= TALK_RULE.maxPerDay && !NPCS[npcId].legendary) return `That\u2019s ${TALK_RULE.maxPerDay} chats today. Time to get something done.`;
    if (this.chatCost(npcId).energy && this.student.stats.energy + this.chatCost(npcId).energy < 0) return 'Too tired to talk.';

    return null;
  }

  // ---- commands: the only ways the interface changes the game ----
  act(placeId, actionId) {
    const place = PLACES[placeId];
    const action = place && this.actionsAt(placeId).find(a => a.id === actionId);
    if (!action) return { ok: false, why: 'No such activity.' };
    const why = this.blocked(placeId, action);
    if (why) return { ok: false, why };
    const n0 = this.freeActions();   // actions left before this one (cramming uses them all)
    if (!this.did(placeId + '.' + actionId)) this.doneList.push(placeId + '.' + actionId);
    this.lastPlace = placeId;
    if (BLESSED_PLACES.includes(placeId)) this.blessedUntil = this.day + 1;
    if (ACADEMIC.includes(placeId + '.' + actionId)) this.studied(placeId + '.' + actionId);
    if (action.trip) { const r = this.travel(action.trip); this.checkBucket(); return r; }
    if (action.job) {   // hired: it starts tomorrow, and signing on takes no time
      this.job = { id: action.job, startDay: this.day + 1 };
      this.write(`Hired: ${JOBS[action.job].name}. ${JOBS[action.job].rhythm}, for ${JOBS[action.job].days} days, starting tomorrow.`, {}, 'event');
      this.checkBucket(); return { ok: true, free: true };
    }
    if (action.signup) {
      if (action.price) this.student.apply({ money: -action.price });
      this.commitments.push(new Commitment(action.signup));
      this.write(`Signed up: ${COMMITMENTS[action.signup].name}. It starts tonight.`);
    } else if (action.special === 'football') {
      this.footballGame(action);
    } else if (action.internship) {
      this.internShift(action);
    } else if (action.special === 'advisor') {
      this.write(`Your advisor: \u201c${this.advice().join(' ')}\u201d`, this.student.apply(action.fx), 'event');
    } else {
      if (action.gives) this.items.push(action.gives);
      const fx = this.preview(action), again = this.repeated(action);
      this.write(`${action.label} at ${place.name}.${again ? ' (Again today: only half the fun.)' : ''}`, this.student.apply(fx));
      if (action.key === 'basilica.mass' && this.flags.includes('mass:invited') && !again) this.write('Father Bob and Father Pete saved you a seat near the front, and you stay for doughnuts with them afterwards.', this.student.apply(MASS_INVITE), 'event');
    }
    if (action.key) this.today.push(action.key);
    if (ACADEMIC.includes(action.key)) this.studiedToday++;
    if (action.key === 'mendoza.class') this.classLog.push(this.day);
    if (action.project) { this.startProject(action.project); this.checkBucket(); return { ok: true, free: true }; }
    // Signing up and quick purchases don't use up a time slot.
    if (action.signup || action.quick) { this.checkBucket(); return { ok: true, free: true }; }
    this.rollRareEvent();
    if (!this.checkZero()) this.spend(action.restOfDay ? Math.max(1, n0) : action.actions || 1);
    if (!this.over && action.then) this.followUp(action.then);
    if (!this.over && action.internship && this.internShifts.length === 3) this.followUp('internDay3');
    this.checkBucket();
    return { ok: true };
  }

  // A tired brain learns less: grades from the 2nd and 3rd study session of the day shrink (STUDY_FATIGUE).
  fatigued(fx) { const f = STUDY_FATIGUE[Math.min(this.studiedToday, STUDY_FATIGUE.length - 1)]; return fx.grades > 0 ? { ...fx, grades: Math.max(2, Math.round(fx.grades * f)) } : { ...fx }; }
  // Which needs are covered so far today. earlyNight: sleeping 9 hours covers Health.
  get blessed() { return this.day <= this.blessedUntil; }
  // Use up n time slots (stops early at night or if the semester ends).
  spend(n) { for (let i = 0; i < n && !this.over && !this.isNight; i++) { if (this.checkZero()) return; this.advance(); } }
  // One class or study session: counts toward the next exam, and toward Prof. Ke\u2019s AI challenge if it\u2019s studying.
  studied(key) {
    this.academicToday = true; this.studyCount++;
    for (const c of this.commitments) {
      const G = c.def.studyGoal; if (!G || !goalKeys(G).includes(key) || c.progress.includes(this.day) || this.day < c.startDay || (!G.open && this.day >= c.startDay + G.within)) continue;
      c.progress.push(this.day);
      if (c.progress.length >= G.days) {
        c.nightsLeft = 0; this.flags.push('aichallenge');
        this.write(G.count === 'class' ? `${c.def.name}: ${G.days} classes attended. Prof. Ke is impressed: a prize, and it shows in your work.` : `${c.def.name}: ${G.days} different study days with AI. Prof. Ke is impressed, and it shows in your work.`, this.student.apply(G.finale), 'event');
      } else this.write(`${c.def.name}: ${G.count === 'class' ? 'class' : 'day'} ${c.progress.length} of ${G.days} counted.`, {}, 'good');
    }
    this.commitments = this.commitments.filter(c => !(c.def.studyGoal && c.done));
  }
  // Tom\u2019s internship: 5 shifts on days you choose, 2 actions each.
  get interning() { return this.flags.includes('intern:on') && !this.flags.includes('intern:done'); }
  internShift(action) {
    this.internShifts.push(this.day);
    const n = this.internShifts.length;
    if (n >= INTERNSHIP.shifts) {
      const pick = ['survey', 'data', 'event'].find(k => this.flags.includes('intern:' + k)) || 'survey';
      this.write(`Day 5: you present ${INTERNSHIP.finaleText[pick]} to Tom and the team. He shakes your hand: \u201cCome back next summer.\u201d`, this.student.apply({ ...action.fx, ...Object.fromEntries(Object.entries(INTERNSHIP.finale).map(([k, v]) => [k, v + (action.fx[k] || 0)])) }), 'event');
      this.flags.push('intern:done');
    } else this.write(INTERNSHIP.days[n - 1] || `Internship, day ${n}.`, this.student.apply(action.fx), n === 1 ? 'event' : 'job');
  }
  // Which football player sent you to Rockne (and on what day), while Coach\u2019s guest practice is still open.
  referral() {
    const f = this.flags.find(x => x.startsWith('referral:'));
    if (!f || this.flags.includes('offer:freeman.guest')) return null;
    const [m, d] = f.slice(9).split('@').map(Number);
    return { member: m, day: d, name: NPCS.footballers.group[m] };
  }
  // The Friday when Prof. Ackermann pays you, if you chose to wait.
  ackPayday() { const f = this.flags.find(x => x.startsWith('ack:due:')); return f ? +f.slice(8) : null; }
  nextFriday() { for (let d = this.day + 1; d <= DAYS_IN_GAME; d++) if (this.weekdayOf(d) === 'Friday') return d; return null; }

  // A follow-up decision waiting for you: a planned story moment, or one your own choices started.
  get currentStory() { return this.story ? STORIES[this.story] : this.prompt; }
  // Start a follow-up decision. Some are fixed (FOLLOW_UPS); some are built from the moment.
  followUp(id) {
    const copy = F => ({ ...F, id, choices: F.choices.map(c => ({ ...c })) });
    if (FOLLOW_UPS[id]) { this.prompt = copy(FOLLOW_UPS[id]); return; }
    if (id === 'weird') {   // Prof. Waddell poses a problem; you keep the points either way
      const bank = NPCS.waddell.quiz.bank, k = this.metCount.waddell || 0, Q = bank[(k * 7 + this.day + this.seed) % bank.length], ans = Q.options[Q.answer];
      const more = this.freeActions() >= 1 && !this.isNight;
      this.prompt = { id, title: 'Prof. Waddell\u2019s weird problem', who: 'waddell', text: Q.q, default: 'a0',
        choices: Q.options.map((o, i) => ({ id: 'a' + i, label: o, correct: i === Q.answer, fx: {}, then: more ? 'teach' : null,
          result: i === Q.answer ? 'Exactly! She\u2019s delighted. You keep the points.' : `She walks you through it: the answer is ${ans}. You keep the points.` })) };
      return;
    }
    if (id === 'teach') {
      this.prompt = { id, title: 'One more?', who: 'waddell', default: 'later',
        text: 'Prof. Waddell: \u201cGot time for one more? I think you can teach this one back to me.\u201d',
        choices: [
          { id: 'teach', label: 'Teach it back (counts as studying)', actions: 1, study: 'waddell.teach', fx: this.fatigued({ grades: 5, social: 3, energy: -4 }), result: 'You explain it slowly, then quickly. She nods: \u201cNow you own it.\u201d' },
          { id: 'later', label: 'Not today: leave with what you earned', fx: {}, result: 'She waves you off with a smile. \u201cBring me another one soon.\u201d' } ] };
      return;
    }
    if (id === 'internOffer') {
      const full = this.daysLeft >= INTERNSHIP.shifts;
      this.prompt = { id, title: 'Tom is impressed', who: 'tommendoza', default: 'later',
        text: full ? 'Sharp. My team has an internship spot this semester: five shifts at Mendoza, two actions each, on whatever days you choose. Interested?'
          : 'Sharp. There isn\u2019t enough semester left for my internship, but you could shadow the team for the rest of today. Paid.',
        choices: full ? [
          { id: 'join', label: 'Join the internship (5 shifts at Mendoza, your choice of days)', fx: {}, flags: ['intern:on'], result: 'Welcome aboard. Come to Mendoza on any five days.' },
          { id: 'later', label: 'Not right now', fx: {}, result: '\u201cThe offer stands. Find me again.\u201d' } ] : [
          { id: 'shadow', label: 'Shadow the team today (2 actions, paid)', actions: 2, fx: { money: 15, social: 6, happiness: 6, energy: -10 }, flags: ['offer:tommendoza.shadow'], need: 2, result: 'A day inside a working team. You leave with $15 and a business card.' },
          { id: 'later', label: 'Not today', fx: {}, result: '\u201cMaybe next time.\u201d' } ] };
    }
  }


  talk(npcId, choiceId, spot, member) {
    const why = this.canTalk(npcId, spot, member);
    if (why) return { ok: false, why };
    const npc = NPCS[npcId], convo = this.talkOptions(npcId, member), who = talkKey(npcId, member);
    if (PLACES[spot]) this.lastPlace = spot;
    const choice = convo.choices.find(c => c.id === choiceId);
    if (!choice) return { ok: false, why: 'No such choice.' };
    const cwhy = this.choiceBlocked(choice);
    if (cwhy) return { ok: false, why: cwhy };
    this.talked.push(who);
    this.metCount[who] = (this.metCount[who] || 0) + 1;
    const firstTime = !this.metEver.includes(who); if (firstTime) this.metEver.push(who);
    if (npc.spawn && npc.spawn.oncePerGame) { this.metOnce.push(npcId); delete this.spawned[npcId]; }
    const firstRight = convo.quiz && choice.correct && !this.flags.includes('quiz:' + npcId);
    if (firstRight) this.flags.push('quiz:' + npcId);
    if (convo.quiz && choice.correct && member != null && npcId === 'footballers' && !this.flags.some(f => f.startsWith('referral:'))) this.flags.push(`referral:${member}@${this.day}`);
    const answered = 'correct' in choice;   // a quiz answer, not one of their standing offers
    const fx = choice.academic ? this.fatigued(choice.fx) : { ...choice.fx };
    for (const [k, v] of Object.entries(this.chatCost(npcId))) fx[k] = (fx[k] || 0) + v;
    if (firstTime) for (const [k, v] of Object.entries(FIRST_MEET)) fx[k] = (fx[k] || 0) + v;
    if (!npc.legendary) this.chatsToday++;
    const speaker = member != null && npc.group ? npc.group[member].split(',')[0] : npc.name;
    if (choice.key) { if (choice.once || choice.job) this.flags.push('offer:' + choice.key); if (choice.daily) this.today.push('offer:' + choice.key); }
    if (choice.grant) this.flags.push(choice.grant);
    if (choice.key === 'fatherpete.reflect') this.blessedUntil = this.day + 1;
    const got = this.student.apply(fx);
    this.write(`${speaker}: \u201c${choice.reply}\u201d${firstTime ? ' (First time meeting!)' : ''}`, got, npc.rare ? 'rare' : answered ? (choice.correct ? 'right' : 'wrong') : '');
    // a positive interaction: a right answer, or (not a quiz) you came away with something
    const positive = answered ? !!choice.correct : Object.values(got).some(v => v > 0) || !!(choice.grant || choice.job || choice.signup || choice.project);
    if (positive && !this.madeHappy.includes(npcId)) this.madeHappy.push(npcId);
    if (!this.flags.includes('mass:invited') && ['fatherbob', 'fatherpete'].every(id => this.madeHappy.includes(id))) {
      this.flags.push('mass:invited');
      this.write('Father Bob and Father Pete have been comparing notes about you. They invite you to Sunday Mass at the Basilica and promise to save you a seat.', {}, 'event');
    }
    if (choice.academic) { this.studied(choice.key || npcId + '.' + choice.id); this.studiedToday++; }
    if (choice.project) this.startProject(choice.project);
    if (choice.job) { this.job = { id: choice.job, startDay: this.day + 1 }; this.write(`Hired: ${JOBS[choice.job].name}. ${JOBS[choice.job].rhythm}, for ${JOBS[choice.job].days} days, starting tomorrow.`, {}, 'event'); }
    if (choice.signup) { const goal = COMMITMENTS[choice.signup].studyGoal; this.commitments.push(new Commitment(choice.signup, 0, undefined, false, goal && !goal.open ? this.day + 1 : this.day)); this.flags.push('joined:' + choice.signup); this.write(`Started: ${COMMITMENTS[choice.signup].name}.${goal ? (goal.open ? ` Attend ${goal.days} classes at Mendoza before the semester ends. A class today counts.` : ` Library study on ${goal.days} of the ${goal.within} days from tomorrow (days ${this.day + 1} to ${this.day + goal.within}).`) : ''}`); }
    if (choice.trip && !this.checkZero()) { this.travel(choice.trip); this.checkBucket(); return { ok: true, reply: choice.reply, trip: choice.trip, positive }; }
    if (!this.checkZero() && !this.isNight) this.spend(this.actionsOf(choice) || (TALK_RULE.usesSlot ? 1 : 0));
    if (!this.over && choice.then) this.followUp(choice.then);
    if (!this.over && firstRight && npcId === 'tommendoza') this.followUp('internOffer');
    this.checkBucket();
    return { ok: true, reply: choice.reply, correct: answered ? choice.correct : undefined, positive };
  }

  sleep(id) {
    if (this.over) return { ok: false, why: 'The semester is over.' };
    if (!this.isNight) return { ok: false, why: 'Only at night.' };
    const plan = this.sleepOptions().find(s => s.id === id);
    if (!plan) return { ok: false, why: 'No such plan.' };
    if (!this.did('sleep.' + id)) this.doneList.push('sleep.' + id);
    if (id === 'allnighter') this.doneList.push('sleep.allnighter@' + this.day);   // remembers which night
    this.endNight(false, false, plan);
    this.checkBucket();
    return { ok: true };
  }

  drop(id) {
    if (!this.commitments.some(c => c.id === id)) return { ok: false, why: 'Not signed up.' };
    this.commitments = this.commitments.filter(c => c.id !== id);
    this.write(`You stepped away from ${COMMITMENTS[id].name}.`);
    return { ok: true };
  }

  // ---- internal steps ----
  write(text, fx = {}, kind = '') { this.log.unshift({ day: this.day, when: this.slotName, text, fx, kind }); }

  travel(id) {
    const t = TRIPS[id];
    this.trips.push(id);
    this.write(`You leave for ${t.name}. ${t.text}`, this.student.apply(t.fx), 'trip');
    this.awayAt = t.place || t.name;
    for (let d = 0; d < t.days && !this.over; d++) { if (t.excused) { this.classLog.push(this.day); this.studyCount++; } this.slot = NIGHT; this.endNight(true, t.drift === false); }
    this.awayAt = null;
    return { ok: true, trip: id };
  }

  advance() {
    this.slot = Math.min(NIGHT, this.slot + 1);
    if (this.runBlocks()) return;
    if (this.student.stats.energy <= 0) {
      this.write(COLLAPSE.text, this.student.apply(COLLAPSE.fx), 'bad');
      if (this.checkZero()) return;
      this.slot = NIGHT;
      this.write('You sleep where you land (5 hours).', this.student.apply(SLEEP.find(p => p.id === 'sleep5').fx));
      this.endNight(false);
      return;
    }
    this.rollSpawns();
  }

  rollSpawns() {
    this.checkStory();
    this.spawned = {};
    for (const id in NPCS) {
      const s = NPCS[id].spawn;
      if (!s || !s.slots.includes(this.slot) || (s.weekday && s.weekday !== this.weekday)) continue;
      if (NPCS[id].faculty && this.weekend) continue;   // professors and deans take weekends off
      if (s.oncePerGame && this.metOnce.includes(id)) continue;
      if (s.when && !s.when(this)) continue;
      if (NPCS[id].legendary) {   // exactly once a semester, at their planned day and time
        const plan = [].concat(this.legends[id] || []);   // (older saves stored a single visit)
        if (plan.some(v => v.day === this.day && v.slot === this.slot)) { this.spawned[id] = s.spot; this.write(`Legendary! ${NPCS[id].name} is here at ${PLACES[s.spot] ? PLACES[s.spot].name.replace(/^The /, 'the ') : s.spot}, for this ${SLOTS[this.slot].toLowerCase()} only.`, {}, 'legendary'); }
        continue;
      }
      if (this.rng.next() < s.chance) this.spawned[id] = s.spot;
    }
    // There's always someone rare around during the day.
    if (this.slot < NIGHT && !Object.keys(this.spawned).some(id => !NPCS[id].legendary)) {
      const pool = Object.keys(NPCS).filter(id => { const N = NPCS[id], s = N.spawn; return N.rare && !N.legendary && !(N.faculty && this.weekend) && s.slots.includes(this.slot) && (!s.weekday || s.weekday === this.weekday) && (!s.when || s.when(this)); });
      if (pool.length) { const id = pool[Math.floor(this.rng.next() * pool.length)]; this.spawned[id] = NPCS[id].spawn.spot; }
    }
  }
  // Pick a day and time for each story moment.
  planStories() {
    const plan = {};
    for (const id in STORIES) {
      const S = STORIES[id];
      const day = S.day || S.days[0] + Math.floor(this.rng.next() * (S.days[1] - S.days[0] + 1));
      plan[id] = { day, slot: S.slots[Math.floor(this.rng.next() * S.slots.length)] };
    }
    return plan;
  }
  // Is a story moment due right now?
  checkStory() {
    if (this.story || this.prompt || this.over || !this.randomEvents) return;
    for (const id in STORIES) if (!this.storiesDone.includes(id) && this.storyPlan[id].day === this.day && this.storyPlan[id].slot === this.slot) { this.story = id; return; }
  }
  // Your answer to a story moment.
  chooseStory(choiceId) {
    if (!this.story && this.prompt) return this.choosePrompt(choiceId);
    const S = STORIES[this.story], c = S && S.choices.find(c => c.id === choiceId);
    if (!c) return { ok: false, why: 'No such choice.' };
    this.storiesDone.push(this.story); this.storyChoices[this.story] = c.id; this.story = null;
    this.write(`${S.title}: ${c.result}`, this.student.apply(c.fx), 'story');
    if (c.study) { this.academicToday = true; this.studyCount += c.study; }
    this.checkZero(); this.checkBucket(); if (this.slot < NIGHT) this.checkStory();   // two moments could share a time
    return { ok: true, result: c.result };
  }
  choosePrompt(choiceId) {
    const P = this.prompt, c = P.choices.find(c => c.id === choiceId);
    if (!c) return { ok: false, why: 'No such choice.' };
    if (c.actions && (this.isNight || this.freeActions() < c.actions)) return { ok: false, why: 'Not enough time left today.' };
    this.prompt = null;
    for (const f of c.flags || []) this.flags.push(f);
    if (P.id === 'ackDeal' && c.id === 'wait') this.flags.push('ack:due:' + this.nextFriday());
    if (P.id === 'concern') this.echoes.push({ day: Math.min(DAYS_IN_GAME, this.day + 2), flag: c.flags[0] });
    this.write(`${P.title}: ${c.result}`, this.student.apply(c.fx || {}), P.id === 'weird' ? (c.correct ? 'right' : 'wrong') : 'story');
    if (c.study) { this.studied(c.study); this.studiedToday++; }
    if (c.actions) this.spend(c.actions);
    if (!this.over && c.then && !this.isNight && this.freeActions() >= 1) this.followUp(c.then);
    this.checkZero(); this.checkBucket();
    return { ok: true, result: c.result };
  }
  // ---- reading your situation (for the advisor, the offers list and the report card) ----
  // Your advisor looks at your week and says the two most useful things.
  advice() {
    const out = [], ex = this.nextExam, left = this.freeActions() - 1;   // actions left after this visit
    if (ex) {
      const need = this.examNeed(ex) - this.studyCount, days = ex.day - this.day;
      if (need > 0 && days === 0) out.push(`${ex.name} is tonight and you\u2019re ${need} study session${need > 1 ? 's' : ''} short. ${left > 0 ? `You have ${left} action${left > 1 ? 's' : ''} left today: study.` : 'There\u2019s no time left today, so tonight it\u2019s on your notes.'}`);
      else if (need > 0 && days === 1) out.push(`Your ${ex.name.toLowerCase()} is tomorrow and you still need ${need} more class or study session${need > 1 ? 's' : ''}. ${left > 0 ? `This ${left > 1 ? 'afternoon and evening are' : 'is your last'} ${left > 1 ? 'your best chance' : 'chance today'}.` : 'Tomorrow morning is your last chance.'}`);
      else if (need > 0) out.push(`${ex.name} on day ${ex.day}: you need ${need} more class or study session${need > 1 ? 's' : ''} in ${days} days.`);
      else out.push(`You\u2019ve done enough for the ${ex.name.toLowerCase()}. Keep showing up anyway.`);
    }
    if (this.interning) { const done = this.internShifts.length, need = INTERNSHIP.shifts - done; out.push(`Your internship needs ${need} more shift${need > 1 ? 's' : ''}, and each takes two actions in a row. ${this.daysLeft - need <= 0 ? 'You have exactly enough days left, so don\u2019t skip one.' : `You have ${this.daysLeft} days to do it.`}`); }
    for (const c of this.commitments) if (c.def.studyGoal) { const G = c.def.studyGoal, need = G.days - c.progress.length, left = c.startDay + G.within - this.day; if (this.day >= c.startDay) out.push(G.count === 'class' ? `${c.def.name}: ${need} more class${need > 1 ? 'es' : ''}, with ${this.classDaysLeft(this.day + 1)} class day${this.classDaysLeft(this.day + 1) === 1 ? '' : 's'} left after today.${c.progress.includes(this.day) ? ' Today already counts.' : this.weekend ? ' No classes on weekends.' : ' Go to class at Mendoza today and it counts.'}` : `${c.def.name}: ${need} more library day${need > 1 ? 's' : ''} in the next ${left} days.${c.progress.includes(this.day) ? ' Today already counts.' : ' Study at the library today and it counts.'}`); }
    if (this.ackPayday() && !this.flags.includes('ack:collected') && this.ackPayday() >= this.day) out.push(`Don\u2019t forget Prof. Ackermann\u2019s $30 ${this.ackPayday() === this.day ? 'today' : 'on Friday'}: he\u2019s fishing at St. Mary\u2019s Lake all day.`);
    const low = STATS.filter(k => k !== 'grades' && k !== 'energy' && this.student.stats[k] < 30);
    if (low.length) out.push(`Your ${low.map(k => STAT_LABEL[k]).join(' and ')} ${low.length > 1 ? 'are' : 'is'} low. Fix that before it ends your semester.`);
    if (!out.length) out.push('You\u2019re on track. Try something new this week.');
    return out.slice(0, 2);
  }
  // The full price of a choice or activity, always in the same order: actions, energy, timing.
  // chatEnergy: what the conversation itself costs (talking is free the first time each day).
  priceOf(o, chatEnergy = 0) {
    const at = n => SLOTS.slice(this.slot, this.slot + n).join(' + '), days = ds => ds.length === 7 ? 'every day' : ds.join() === MON_FRI.join() ? 'Mon\u2013Fri' : ds.map(d => d.slice(0, 3)).join(', ');
    const nrg = e => e > 0 ? `${e} Energy` : 'no Energy';
    if (o.price) return o.price + (chatEnergy ? ` (+${chatEnergy} Energy to chat)` : '');
    if (o.trip) { const T = TRIPS[o.trip]; return `0 actions now \u00b7 ${nrg(-(T.fx.energy || 0))} \u00b7 leaves now, ${T.days} days away`; }
    if (o.job) { const J = JOBS[o.job]; return `0 actions now \u00b7 ${nrg(-(this.jobDaily(o.job).energy || J.daily.energy || 0))} per shift \u00b7 reserves your ${SLOTS[J.slot].toLowerCase()}s, ${days(J.weekdays)}, for ${J.days} days from tomorrow`; }
    if (o.project) { const P = PROJECTS[o.project]; return `0 actions now \u00b7 ${nrg(-(P.daily.energy || 0))} a day \u00b7 reserves your ${SLOTS[P.slot].toLowerCase()}s for ${P.days} days from tomorrow`; }
    if (o.signup) {
      const C = COMMITMENTS[o.signup];
      if (C.studyGoal) return C.studyGoal.count === 'class' ? `0 actions now \u00b7 no extra Energy \u00b7 ${C.studyGoal.days} classes, one a day, with ${this.classDaysLeft()} class days left` : `0 actions now \u00b7 no extra Energy \u00b7 library study on ${C.studyGoal.days} of days ${this.day + 1}\u2013${this.day + C.studyGoal.within}`;
      if (!C.schedule && !(C.daily && C.daily.energy < 0) && !C.days) return '0 actions now \u00b7 no Energy \u00b7 pays you every night';
      const nights = C.schedule ? Object.keys(C.schedule) : null, e = Math.max(0, ...Object.values(C.schedule || { x: C.daily || {} }).map(f => -(f.energy || 0)));
      return `0 actions now \u00b7 ${nrg(e)} each night it meets \u00b7 ${nights ? days(WEEKDAYS.filter(d => nights.includes(d))) + ' nights' : 'every night'}${C.days ? `, for ${C.days} nights` : ''}`;
    }
    const n = o.quick ? 0 : this.actionsOf(o) || (o.key && o.key.includes('.') && PLACES[o.key.split('.')[0]] ? 1 : 0);
    const fx = o.key && PLACES[o.key.split('.')[0]] ? this.preview(o) : (o.fx || {});
    const e = -(fx.energy || 0) + chatEnergy;
    return n ? `${n} action${n > 1 ? 's' : ''} \u00b7 ${nrg(e)} \u00b7 ${this.isNight ? 'tomorrow' : at(n)}` : `0 actions \u00b7 ${nrg(e)} \u00b7 now`;
  }
  // The one warning worth acting on before tonight: which bar will cross a stress line, and what would fix it now.
  // Warns when tonight's drift would empty a bar (which ends the semester), and names something that would prevent it.
  nightWarning() {
    if (this.over || this.day >= DAYS_IN_GAME) return null;
    const S = this.student.stats, risk = Object.keys(NIGHTLY_DRIFT).filter(k => S[k] + NIGHTLY_DRIFT[k] <= 0);
    if (!risk.length) return null;
    const k = risk.reduce((a, b) => S[b] < S[a] ? b : a);
    let fix = null;
    if (!this.isNight && this.freeActions() > 0) for (const pid in PLACES) for (const a of this.actionsAt(pid)) {
      if (a.signup || a.trip || a.job || a.project || this.blocked(pid, a)) continue;
      const v = this.preview(a)[k] || 0;
      if (v > 0 && (!fix || v > fix.v)) fix = { v, label: a.label, place: PLACES[pid].name };
    }
    const tail = fix ? ` ${fix.label} (${fix.place}) would prevent it.` : this.isNight ? ' It is too late to fix today.' : ' Find something that raises it before you sleep.';
    return { stat: k, missed: risk, text: `${STAT_LABEL[k]} is at ${Math.round(S[k])} and every bar drops ${-NIGHTLY_DRIFT[k]} tonight: it would hit zero.${tail}` };
  }
  // Tags for an activity button: what it counts toward.
  studyTags(key) {
    const out = [], ex = this.nextExam;
    if (ACADEMIC.includes(key) && ex) out.push(`${key === 'mendoza.class' ? 'Class' : 'Studying'} \u00b7 ${ex.name} ${Math.min(this.studyCount, ex.need)}/${ex.need}`);
    if (this.day === 1) return out;   // Day 1 keeps it simple: just the midterm
    if (key === 'mendoza.class') out.push(`Attendance \u00b7 ${new Set(this.classLog).size} day${new Set(this.classLog).size === 1 ? '' : 's'}${this.classLog.includes(this.day) ? ' \u00b7 here today' : ''}`);
    for (const c of this.commitments) if (c.def.studyGoal && goalKeys(c.def.studyGoal).includes(key)) { const G = c.def.studyGoal, left = c.startDay + G.within - this.day; out.push(this.day < c.startDay ? `${c.def.name} \u00b7 starts tomorrow` : G.open ? `${c.def.name} \u00b7 ${c.progress.length}/${G.days} classes${c.progress.includes(this.day) ? ' \u00b7 counted today' : ''}` : `${c.def.name} \u00b7 ${c.progress.length}/${G.days} study days \u00b7 ${left} day${left === 1 ? '' : 's'} remaining${c.progress.includes(this.day) ? ' \u00b7 counted today' : ''}`); }
    return out;
  }
  // Every signature offer you know about: who, where, what it costs, how far along you are, and the last day to start it.
  offerBoard() {
    const rows = [];
    for (const id in SIGNATURES) for (const o of NPCS[id].offers) {
      const met = this.metEver.some(m => m === id || m.startsWith(id + '#')), open = this.openOffers(NPCS[id]).includes(o);
      let status = null, progress = '';
      if (o.signup) { const c = this.commitments.find(c => c.id === o.signup); if (c) { status = 'active'; progress = c.def.studyGoal ? `${c.progress.length}/${c.def.studyGoal.days} ${c.def.studyGoal.count === 'class' ? 'classes' : 'study days'}` : 'Pays every night'; } else if (this.flags.includes('joined:' + o.signup)) status = 'done'; }
      if (o.job) { if (this.job && this.job.id === o.job) { status = 'active'; progress = this.day < this.job.startDay ? 'Starts tomorrow' : `${this.shiftsLeft()} shifts left`; } else if (this.flags.includes('offer:' + o.key)) status = 'done'; }
      if (o.project) { if (this.project && this.project.id === o.project && (this.project.done || 0) < PROJECTS[o.project].days) { status = 'active'; progress = `Day ${this.project.done || 0} of ${PROJECTS[o.project].days}`; } else if (this.flags.includes('started:' + o.project)) status = 'done'; }
      if (o.trip && this.trips.includes(o.trip)) status = 'done';
      if (o.key === 'tommendoza.intern') { if (this.interning) { status = 'active'; progress = `${this.internShifts.length}/${INTERNSHIP.shifts} shifts`; } else if (this.flags.includes('intern:done')) status = 'done'; else if (!this.flags.includes('quiz:tommendoza')) progress = 'Opens after you answer his question right'; }
      if (o.key === 'wendelborn.seat' && this.flags.includes(o.grant)) { status = this.did('m101.maxmendoza') ? 'done' : 'active'; progress = status === 'active' ? 'Seat saved: enroll at Mendoza 101' : ''; }
      if (o.key === 'ackermann.deal' && this.flags.includes('offer:' + o.key)) { status = this.flags.includes('ack:wait') && !this.flags.includes('ack:collected') && !this.flags.includes('ack:missed') ? 'active' : 'done'; progress = status === 'active' ? `Collect $15 outside Mendoza on Friday, day ${this.ackPayday()}` : this.flags.includes('ack:missed') ? 'Missed' : ''; }
      if (o.key === 'freeman.guest' && !this.referral() && !this.flags.includes('offer:' + o.key)) progress = 'A football player has to send you';
      if (!status && o.once && this.flags.includes('offer:' + o.key)) status = 'done';
      if (o.key === 'ackermann.collect' || o.key === 'tommendoza.shadow' && !open || o.key === 'joe.aisprint' && !open || o.key === 'cdonovan.cpacrash' && !open) if (status !== 'active') continue;
      if (!status) status = open ? 'open' : (o.lastDay && this.day > o.lastDay) ? 'missed' : 'later';
      if (!met && status !== 'active' && status !== 'done') { rows.push({ npc: id, hidden: true }); continue; }
      const money = (o.fx && o.fx.money < 0) ? `$${-o.fx.money} \u00b7 ` : '', cost = money + this.priceOf(o);
      const where = o.where || (this.interning && o.key === 'tommendoza.intern' ? 'mendoza' : null);
      rows.push({ npc: id, who: NPCS[id].name, key: o.key, label: o.label, status, progress, cost, lastDay: o.lastDay || null, where, note: this.offerNote(o) });
    }
    return rows;
  }
  // Offers whose value depends on when you take them, the way the index fund does.
  offerNote(o) {
    const nights = DAYS_IN_GAME - this.day + 1;
    if (o.key === 'reed.fund') return `Start today: about $${3 * nights} back by day ${DAYS_IN_GAME} (net ${3 * nights - 20 >= 0 ? '+' : '\u2212'}$${Math.abs(3 * nights - 20)}). Every day you wait, it earns $3 less.`;
    if (o.key === 'ackermann.deal') return 'Mondays to Thursdays only. Waiting pays $5 more: collect it at St. Mary\u2019s Lake on Friday, where he goes fishing.';
    if (o.lastDay) return this.day > o.lastDay ? 'Too late to finish it this semester.' : `Last day to start: day ${o.lastDay}${o.lastDay === this.day ? ' (today!)' : ''}.`;
    return '';
  }
  // Two or three things this particular semester will be remembered for.
  consequences() {
    const f = x => this.flags.includes(x), out = [];
    const concern = ['dinner', 'study', 'lights'].find(k => f('echo:concern:' + k));
    if (concern) out.push({ dinner: 'Your idea at Father Bob\u2019s lunch changed the dinner line at South.', study: 'Your idea at Father Bob\u2019s lunch keeps a library floor open all night.', lights: 'Your idea at Father Bob\u2019s lunch put new lights along the lakes.' }[concern]);
    const ref = this.flags.find(x => x.startsWith('referral:'));
    if (ref && f('offer:freeman.guest')) { const [m, d] = ref.slice(9).split('@').map(Number), [nm, role] = NPCS.footballers.group[m].split(', '); out.push(`${nm} (${role}), who sent you to Rockne on ${this.weekdayOf(d)}, spotted you on the sideline and waved.`); }
    if (f('intern:done')) out.push(`Tom\u2019s team is still using ${INTERNSHIP.finaleText[['survey', 'data', 'event'].find(k => f('intern:' + k)) || 'survey']}.`);
    if (f('aichallenge')) out.push('Prof. Ke is using your AI study notes as an example for next year\u2019s class.');
    const insta = ['dorm', 'project', 'gameday'].find(k => f('insta:' + k)); if (insta) out.push(`Your Instagram posts about ${{ dorm: 'dorm events', project: 'student projects', gameday: 'game day' }[insta]} were Mendoza\u2019s most-liked of the semester.`);
    const obs = ['dorm', 'project', 'gameday'].find(k => f('observer:' + k)); if (obs) out.push(`Your Observer story on ${{ dorm: 'a dorm tradition', project: 'a student research project', gameday: 'the student section' }[obs]} is pinned on your hall\u2019s bulletin board.`);
    if (f('ack:collected')) out.push('You waited for Prof. Ackermann\u2019s $30 instead of taking $10. Patience tripled your money.');
    if (f('ack:missed')) out.push('Prof. Ackermann\u2019s $30 is still waiting. You never went to collect it.');
    if (f('offer:usher.seat')) out.push('The family you helped seat at the stadium mailed a thank-you postcard to your hall.');
    if (f('offer:bandmember.cadence')) out.push('The drumline still plays the cadence they taught you when you walk by.');
    if (this.storyChoices.roommate === 'stay') out.push('Sam still talks about the night you stayed up before the midterm.');
    if (this.trips.includes('consulting')) out.push('Prof. Angst\u2019s client wrote to say your team\u2019s plan is working.');
    if (this.commitments.some(c => c.id === 'indexfund')) out.push('Your index fund is still quietly paying you every night.');
    return out.slice(0, 3);
  }
  // Plan each legendary person's one appearance: a day and time they can come.
  // Each legend gets LEGEND_VISITS chances a semester, on different days. Meet them once and they don't come back.
  planLegends() {
    const plan = {};
    for (const id in NPCS) {
      const N = NPCS[id]; if (!N.legendary) continue;
      const days = []; for (let d = 2; d <= DAYS_IN_GAME; d++) if (!N.spawn.weekday || this.weekdayOf(d) === N.spawn.weekday) days.push(d);
      plan[id] = [];
      for (let k = 0; k < LEGEND_VISITS && days.length; k++) {
        const day = days.splice(Math.floor(this.rng.next() * days.length), 1)[0];
        plan[id].push({ day, slot: N.spawn.slots[Math.floor(this.rng.next() * N.spawn.slots.length)] });
      }
      plan[id].sort((a, b) => a.day - b.day);
    }
    return plan;
  }

  // A random score; the student section does push-ups for every Irish point.
  footballGame(action) {
    const win = this.rng.next() < FOOTBALL.winChance;
    const nd = 14 + Math.floor(this.rng.next() * 6) * 7, opp = win ? Math.max(0, nd - 3 - Math.floor(this.rng.next() * 4) * 7) : nd + 3 + Math.floor(this.rng.next() * 3) * 4;
    const fx = { ...action.fx };
    for (const [k, v] of Object.entries(win ? FOOTBALL.win : FOOTBALL.loss)) fx[k] = (fx[k] || 0) + v;
    if (this.items.includes('shirt')) for (const [k, v] of Object.entries(FOOTBALL.shirtBonus)) fx[k] = (fx[k] || 0) + v;
    this.games.push({ day: this.day, win, nd, opp });
    const text = win ? `Irish win ${nd}–${opp}! You did ${nd} push-ups on your friends’ shoulders. The team sings the alma mater with the student section.`
      : `Irish lose ${nd}–${opp}. You still did ${nd} push-ups, and still sang the alma mater.`;
    this.write(text + (this.items.includes('shirt') ? ' The Shirt makes the student section one color.' : ''), this.student.apply(fx), 'event');
  }

  // Tick off any bucket-list items that are now true.
  checkBucket() {
    for (const b of BUCKET) {
      if (this.bucketDone.includes(b.id) || !b.test(this)) continue;
      this.bucketDone.push(b.id);
      this.write(`Bucket list: ${b.text}!`, this.over ? {} : this.student.apply(BUCKET_REWARD), 'bucket');
    }
  }

  rollRareEvent() {
    if (!this.randomEvents) return null;
    for (const ev of RARE_EVENTS) {
      if (this.rng.next() < ev.chance * EVENT_RATE) {
        if (this.blessed && badLuck(ev)) return null;   // quietly, nothing happens
        this.rareSeen.push(ev.id);
        if (ev.safe && ev.safe(this)) { this.write(ev.dodge, {}, 'good'); return ev; }   // protected
        this.write(ev.text, this.student.apply(ev.fx), Object.values(ev.fx).reduce((a, v) => a + v, 0) < 0 ? 'unlucky' : 'luck');
        if (ev.condition && !this.conditions.some(c => c.id === ev.condition)) this.conditions.push({ id: ev.condition, nightsLeft: CONDITIONS[ev.condition].nights });
        return ev;
      }
    }
    return null;
  }

  // The night loop: each commitment, the drift, the stress rules, then a new day.
  // plan: the sleep option chosen. Evening clubs and sign-ups happen first, then you sleep.
  endNight(away, noDrift, plan) {
    if (this.story) { const S = STORIES[this.story]; this.write(`${S.title}: you never decided.`, {}, 'story'); this.chooseStory(S.default); }
    if (this.prompt) { const P = this.prompt, c = P.choices.find(x => x.id === P.default && !x.actions) || P.choices.find(x => !x.actions) || P.choices[0]; this.write(`${P.title}: you never decided.`, {}, 'story'); this.choosePrompt(c.id); }
    this.slot = NIGHT;
    for (const c of this.commitments) {
      const n = c.nightly(this.student, this.rng, away && !['indexfund', 'honors'].includes(c.id), this.weekday); if (n) this.write(n.text, n.fx, n.kind);
      const G = c.def.studyGoal;   // a study goal ends once it can no longer be reached in its window
      if (G && G.days - c.progress.length > (G.open ? this.classDaysLeft(this.day + 1) : c.startDay + G.within - 1 - this.day)) { c.nightsLeft = 0; this.write(G.count === 'class' ? `${c.def.name}: not enough class days left to reach ${G.days}. It\u2019s over, with no prize this time.` : `${c.def.name}: not enough days left in the window to reach ${G.days}. It\u2019s over, with no grade boost this time.`, {}, 'bad'); }
    }
    if (this.ackPayday() === this.day && !this.flags.includes('ack:collected') && !this.flags.includes('ack:missed')) {
      this.flags.push('ack:missed');
      this.write('You never went to see Prof. Ackermann at the lake today, so the $30 is gone. A promise only pays if you show up to collect it.', {}, 'bad');
    }
    this.commitments = this.commitments.filter(c => !c.done);
    for (const id of this.items) if (ITEMS[id] && ITEMS[id].nightly) this.write(`Wearing ${ITEMS[id].name}.`, this.student.apply(ITEMS[id].nightly));
    if (!away && ['Friday', 'Saturday', 'Sunday'].includes(this.weekday)) this.write(`${this.dormInfo.name} weekend spirit.`, this.student.apply(this.dormInfo.nightly));   // dorm life peaks on weekends
    if (WEEKLY[this.weekday]) this.write(WEEKLY[this.weekday].text, this.student.apply(WEEKLY[this.weekday].fx), 'good');
    if (plan) {
      const pfx = { ...plan.fx }; if (this.day >= DAYS_IN_GAME && pfx.grades < 0) delete pfx.grades;   // the last night cannot cost Grades
      this.write(plan.label + '.', this.student.apply(pfx));
      if (plan.academic) { this.academicToday = true; this.studyCount++; }
    }
    // Away on a trip, your grades hold still (no class to miss), but everything else drifts.
    // Neglect: each need you didn't cover today costs you tonight. (Not on trips: a trip's effects are its own.)
    const lastNight = this.day >= DAYS_IN_GAME;
    if (!noDrift && !lastNight) {
      const d = { ...NIGHTLY_DRIFT }; if (away) delete d.grades;   // no class to miss while you are away
      this.write('Another day gone: every bar slips a little overnight.', this.student.apply(d), 'drift');
    }
    for (const c of this.conditions) { const C = CONDITIONS[c.id]; this.write(`${C.name}: still recovering.`, this.student.apply(C.daily), 'bad'); c.nightsLeft--; }
    this.conditions = this.conditions.filter(c => c.nightsLeft > 0);
    const exam = EXAMS.find(e => e.day === this.day);
    if (exam && !this.exams.some(r => r.name === exam.name)) {
      const passed = !away && this.studyCount >= this.examNeed(exam);
      this.exams.push({ name: exam.name, passed, studied: this.studyCount, missed: !!away });
      if (away) this.write(`${exam.name}: you were in ${this.awayAt || 'another city'} and missed it. A missed exam counts as a fail.`, this.student.apply(exam.fail), 'event');
      else this.write(passed ? `${exam.name}: you studied ${this.studyCount} times and it shows. Nailed it!` : `${exam.name}: you studied only ${this.studyCount} of the ${this.examNeed(exam)} times you needed. Rough.`, this.student.apply(passed ? this.examPass(exam) : exam.fail), passed ? 'event' : 'event');
      this.studyCount = 0;
    }
    if (this.checkZero()) { this.history.push({ day: this.day, ...this.student.stats }); return; }
    if (!away && this.randomEvents && !lastNight) for (const ev of NIGHT_EVENTS) if (this.rng.next() < ev.chance * EVENT_RATE * 1.5) { if (this.blessed && badLuck(ev)) break; if (ev.safe && ev.safe(this)) { this.write(ev.dodge, {}, 'good'); break; } this.write(ev.text, this.student.apply(ev.fx), Object.values(ev.fx).reduce((a, v) => a + v, 0) < 0 ? 'unlucky' : 'luck'); break; }
    if (!lastNight) for (const r of STRESS_RULES) if (this.student.stats[r.stat] < r.below) this.write(r.text, this.student.apply(r.fx), 'bad');
    this.history.push({ day: this.day, ...this.student.stats });
    if (this.checkZero()) return;
    if (this.day >= DAYS_IN_GAME) {
      return this.finish('You made it through all 14 days.');
    }
    this.day++;
    for (const e of this.echoes.filter(e => e.day === this.day)) { const E = ECHOES[e.flag]; if (E) { this.write(E.text, this.student.apply(E.fx), 'luck'); this.flags.push('echo:' + e.flag); } }
    this.slot = 0;
    this.talked = [];
    this.chatsToday = 0;
    this.studiedToday = 0;
    this.today = [];
    this.academicToday = false; this.student.gained = {};
    if (this.job && !this.jobOn() && this.day >= this.job.startDay) { this.write(`Your job as ${JOBS[this.job.id].name} is done. Nice work.`); this.job = null; }
    if (this.project && !this.projectOn() && this.day >= this.project.startDay) this.project = null;
    if (this.runBlocks()) return;
    this.rollSpawns();
  }

  // Any bar but energy at zero ends the semester early.
  checkZero() {
    if (this.over) return true;
    for (const k of STATS) {
      if (k === 'energy' || this.student.stats[k] > 0) continue;
      const R = RESCUES[k];
      if (R && !this.rescued.length) {   // one safety net per semester, for whichever bar hits zero first
        this.rescued.push(k);
        this.write(R.text, this.student.apply(R.fx), 'event');
        if (R.costsSaturday) this.lostDay = this.nextSaturday();
        continue;
      }
      this.zeroStat = k; this.finish(ZERO_ENDINGS[k]); return true;
    }
    return false;
  }

  // The next Saturday after today (or tomorrow, if no Saturday is left).
  nextSaturday() { for (let d = this.day + 1; d <= DAYS_IN_GAME; d++) if (this.weekdayOf(d) === 'Saturday') return d; return Math.min(DAYS_IN_GAME, this.day + 1); }

  finish(reason) { this.over = true; this.overReason = reason; if (this.history.at(-1).day !== this.day) this.history.push({ day: this.day, ...this.student.stats }); }

  // The end-of-semester report: plain data the interface can show.
  report() {
    const s = this.student.stats, survived = !this.zeroStat;
    const letter = survived ? GRADE_SCALE.find(([min]) => s.grades >= min)[1] : 'F';
    const profile = survived ? PROFILES.find(p => p.test(s)) : { id: 'out', title: 'Semester over on day ' + this.day, text: this.overReason };
    const rows = STATS.map(k => {
      const level = LEVELS.find(([min]) => s[k] >= min)[1];
      return { stat: k, label: STAT_LABEL[k], value: s[k], level, note: s[k] < 25 ? LOW_NOTES[k] : '' };
    });
    const bucket = this.bucketDone.length;
    const score = {
      grade: survived ? s.grades * SCORE.perGradePoint : 0,
      days: survived ? 0 : (this.day - 1) * SCORE.perDayIfOut,
      bucket: bucket * SCORE.perBucketItem,
    };
    score.total = score.grade + score.days + score.bucket;
    const honors = survived && s.grades >= ACADEMIC_HONORS;
    return { honors, consequences: this.consequences(), score, survived, letter, grades: s.grades, title: profile.title, text: profile.text, reason: this.overReason, daysCompleted: survived ? DAYS_IN_GAME : this.day - 1, rows, bucket: this.bucketDone.length, bucketTotal: BUCKET.length, trips: this.trips.length, rare: this.metOnce.length + this.rareSeen.length };
  }

  // Everything needed to rebuild the game: plain data, no classes.
  save() {
    return {
      seed: this.seed, rngState: this.rng.state, day: this.day, slot: this.slot,
      stats: { ...this.student.stats }, commitments: this.commitments.map(c => c.toJSON()),
      spawned: { ...this.spawned }, talked: [...this.talked], metOnce: [...this.metOnce], legends: JSON.parse(JSON.stringify(this.legends)), storyPlan: JSON.parse(JSON.stringify(this.storyPlan)), storiesDone: [...this.storiesDone], storyChoices: { ...this.storyChoices }, story: this.story,
      prompt: this.prompt && JSON.parse(JSON.stringify(this.prompt)), echoes: this.echoes.map(e => ({ ...e })), internShifts: [...this.internShifts], blessedUntil: this.blessedUntil, gained: { ...this.student.gained },
      rareSeen: [...this.rareSeen], trips: [...this.trips], items: [...this.items], games: [...this.games], snowDay: this.snowDay,
      conditions: this.conditions.map(c => ({ ...c })), job: this.job && { ...this.job }, project: this.project && { ...this.project }, rescued: [...this.rescued], lostDay: this.lostDay, lastPlace: this.lastPlace, academicToday: this.academicToday, studyCount: this.studyCount, exams: [...this.exams],
      dorm: this.dorm, metCount: { ...this.metCount }, metEver: [...this.metEver], madeHappy: [...this.madeHappy], doneList: [...this.doneList], today: [...this.today], chatsToday: this.chatsToday, studiedToday: this.studiedToday, classLog: [...this.classLog], flags: [...this.flags], bucketDone: [...this.bucketDone], over: this.over, overReason: this.overReason, zeroStat: this.zeroStat,
      history: this.history, log: this.log,
    };
  }
}

// Positive numbers shrink by the variety factor; costs stay.
function halveGood(fx) { const out = {}; for (const k in fx) out[k] = fx[k] > 0 ? Math.round(fx[k] * VARIETY.repeatFactor) : fx[k]; return out; }
// Fun is scaled down a little: every activity's Happiness and Social gain is multiplied by FUN_SCALE
// (the family home game and trips keep their full size). One number makes the whole game easier or harder.
for (const pid in PLACES) for (const a of PLACES[pid].actions) if (a.fx && !(pid === 'taxi')) for (const k of ['happiness', 'social']) if (a.fx[k] > 0) a.fx[k] = Math.max(1, Math.round(a.fx[k] * FUN_SCALE));
for (const p of SLEEP) for (const k of ['happiness', 'social']) if (p.fx[k] > 0) p.fx[k] = Math.max(1, Math.round(p.fx[k] * FUN_SCALE));
// Give every activity a 'place.action' key.
for (const pid in PLACES) for (const a of PLACES[pid].actions) a.key = pid + '.' + a.id;

// Everyday chats and quiz answers are small, now that saying hi is nearly free
// (rare people are special and keep their full rewards).
(function scaleChats() {
  const sc = (fx, f) => { const o = {}; for (const k in fx) o[k] = fx[k] > 0 ? Math.max(1, Math.round(fx[k] * f)) : fx[k]; return o; };
  for (const id in NPCS) {
    const n = NPCS[id];
    if (n.legendary || n.fullRewards) continue;   // legends (and Battalio\u2019s $20 quiz) keep their full rewards
    const f = n.rare ? RARE_CHAT_SCALE : CHAT_SCALE;
    for (const c of n.convos || []) for (const ch of c.choices) if (ch.fx && ch.full && !ch.signup && !ch.job && !ch.trip && !ch.project) ch.fx = sc(ch.fx, FULL_CHAT_SCALE); else if (ch.fx && !ch.full && !ch.signup && !ch.job && !ch.trip && !ch.project && !ch.academic) ch.fx = sc(ch.fx, f);
    if (n.quiz) n.quiz.right = sc(n.quiz.right, f);
    // Everyday chats don't raise Grades: grades come from class and studying. People matter through their offers.
    for (const c of n.convos || []) for (const ch of c.choices) if (ch.fx && !ch.key) delete ch.fx.grades;
    if (n.quiz) { delete n.quiz.right.grades; if (!Object.keys(n.quiz.right).length) n.quiz.right = { happiness: 1 }; }
    // An everyday chat lifts just one bar (its biggest): people help, but they can't hold your whole semester up.
    const one = fx => { const ks = Object.keys(fx).filter(k => fx[k] > 0 && k !== 'energy'); if (ks.length < 2) return fx; const top = ks.reduce((a, b) => fx[b] > fx[a] ? b : a); const o = {}; for (const k in fx) if (fx[k] < 0 || k === top || k === 'energy') o[k] = fx[k]; return o; };
    for (const c of n.convos || []) for (const ch of c.choices) if (ch.fx && !ch.key) ch.fx = one(ch.fx);
    if (n.quiz) n.quiz.right = one(n.quiz.right);
  }
})();

// Needs are covered by things you DO: activities, offers that take an action, job shifts and club meetings.
{ const counted = (proto, name, when) => { const f = proto[name]; proto[name] = function (...a) { const st = this.student || a[0], on = !when || when.apply(this, a), was = st.counting; if (on) st.counting = true; try { return f.apply(this, a); } finally { st.counting = was; } }; };
  counted(Game.prototype, 'act');
  counted(Game.prototype, 'talk', function (id, cid, spot, m) { try { const c = this.talkOptions(id, m).choices.find(c => c.id === cid); return !!c && this.actionsOf(c) > 0; } catch (e) { return false; } });
  counted(Game.prototype, 'choosePrompt', function (cid) { const c = this.prompt && this.prompt.choices.find(c => c.id === cid); return !!c && !!c.actions; });
  counted(Commitment.prototype, 'nightly');
  const en = Game.prototype.endNight; Game.prototype.endNight = function (...a) { const was = this.student.counting; this.student.counting = false; try { return en.apply(this, a); } finally { this.student.counting = was; } }; }
const DomerLife = { FUN_SCALE, MASS_INVITE, STRESS_RULES, ACADEMIC_HONORS, SIGNATURES, FOLLOW_UPS, AI_STUDY, INTERNSHIP, ECHOES, talkKey, FIRST_MEET, FULL_CHAT_SCALE, STORIES, STUDY_FATIGUE, WEEKLY, CHAT_SCALE, PROJECTS, RESCUES, MON_FRI, INVOLVEMENT, VARIETY, SCORE, STATS, STAT_LABEL, START, SLOTS, NIGHT, WEEKDAYS, DAYS_IN_GAME, SPOTS, PLACES, TRIPS, SLEEP, NPCS, TALK_RULE, JOBS, TIERS, tierOf, EVENT_RATE, NIGHT_EVENTS, CONDITIONS, ACADEMIC, EXAMS, DORMS, ITEMS, BUCKET, COMMITMENTS, RARE_EVENTS, FIRST_SNOW, FOOTBALL, NIGHTLY_DRIFT, STRESS_RULES, ZERO_ENDINGS, GRADE_SCALE, PROFILES, Random, Student, Commitment, Game };
if (typeof module !== 'undefined' && module.exports) module.exports = DomerLife;
else window.DomerLife = DomerLife;
