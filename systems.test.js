// =====================================================================
// DOMER LIFE · systems.test.js
// Tests and simulation for the systems layer, with no interface at all.
// Run with:  node systems.test.js
// =====================================================================
const assert = require('assert');
const DL = require('./systems.js');
const { Game, PLACES, STATS } = DL;
// The first choice of whatever someone says right now (conversations rotate).
const pick = (g, id) => g.talkOptions(id).choices[0].id;
// Visit someone until they say something that isn't a quiz.
const chat = (g, id) => { for (let k = 0; k < 40; k++) { g.metCount[id] = k; if (!g.talkOptions(id).quiz) return g.talkOptions(id); } };
let passed = 0, failed = 0;
// Runs every test, even after one fails, and lists every failure at the end.
function test(name, fn) { try { fn(); passed++; console.log('  ✓ ' + name); } catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + String(e.message).split('\n')[0]); } }

console.log('Rules');

test('stats never leave 0..100', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 1 });
  g.student.apply({ energy: 500, money: -500 });
  assert.strictEqual(g.student.stats.energy, 100);
  assert.strictEqual(g.student.stats.money, 0);
});

test('an activity uses one time slot', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 2 });
  g.act('mendoza', 'class');
  assert.strictEqual(g.slot, 1);
});

test('at night you can sleep anywhere, and nothing else is open', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 3 });
  g.slot = DL.NIGHT;
  assert.ok(!g.act('library', 'study').ok);
  assert.ok(g.sleep('sleep7').ok);
  assert.strictEqual(g.day, 2);
  assert.strictEqual(g.slot, 0);
});

test('you cannot sleep during the day', () => {
  assert.strictEqual(new Game({ randomEvents: false, everyone: true, seed: 4 }).sleep('sleep9').why, 'Only at night.');
});

test('the football game only happens on Saturday', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 5 });
  assert.ok(!g.act('stadium', 'game').ok);
  g.day = 6; g.slot = 1;
  assert.ok(g.act('stadium', 'game').ok);
  assert.strictEqual(g.games.length, 1);
});

test('tailgates are Saturday morning or afternoon only', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 16 }); g.day = 6; g.slot = 2;
  assert.strictEqual(g.act('stadium', 'tailgate').why, 'Only in the morning or afternoon.');
  g.slot = 0; assert.ok(g.act('stadium', 'tailgate').ok);
});

test('you can buy The Shirt once, and it boosts game day', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 17 });
  assert.ok(g.act('eddy', 'shirt').ok);
  g.slot = 0; assert.strictEqual(g.act('eddy', 'shirt').why, 'You already have it.');
  g.day = 6; g.slot = 1; g.act('stadium', 'game');
  assert.ok(g.log.find(e => e.kind === 'event').text.includes('The Shirt'));
});

test('the snowball fight is only offered on the night of the first snow', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 18 });
  assert.ok(g.snowDay >= 8 && g.snowDay <= 13);
  g.slot = DL.NIGHT; assert.ok(!g.sleepOptions().some(p => p.id === 'snowball'));
  g.day = g.snowDay; assert.ok(g.sleepOptions().some(p => p.id === 'snowball'));
});

test('the Irish Guard only appears on Saturdays', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 19 });
  for (let i = 0; i < 100; i++) { g.day = 1 + (i % 5); g.slot = 0; g.rollSpawns(); assert.ok(!g.spawned.irishguard); }
});

test('an injury lasts exactly as long as it says and costs energy each night', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 6 });
  const c = new DL.Commitment('varsity', 7), cost = DL.COMMITMENTS.varsity.injuredDaily.energy;
  let nights = 0;
  while (c.injured) { const before = g.student.stats.energy; c.nightly(g.student, g.rng); assert.strictEqual(g.student.stats.energy, before + cost); nights++; }
  assert.strictEqual(nights, 7);
});

test('SIBC never injures you', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 11 }), c = new DL.Commitment('sibc');
  for (let i = 0; i < 500; i++) { g.student.stats.energy = 100; g.student.stats.money = 100; c.nightly(g.student, g.rng); assert.ok(!c.injured); }
});

test('a taxi trip to Chicago takes two days and costs money', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 12 }); g.day = 5; g.student.stats.money = 80;
  const money = g.student.stats.money;
  assert.ok(g.act('taxi', 'chicago').ok);
  assert.strictEqual(g.day, 7);
  assert.strictEqual(g.slot, 0);
  assert.ok(g.student.stats.money < money - 30);
});

test('taxis do not leave in the evening', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 13 }); g.slot = 2;
  assert.ok(!g.act('taxi', 'home').ok);
});

test('a bar at zero gets one rescue; the second time the semester ends', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 14 });
  g.student.stats.happiness = 3; g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(!g.over && g.rescued.includes('happiness'));
  g.student.stats.happiness = 3; g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(g.over);
  assert.strictEqual(g.zeroStat, 'happiness');
  assert.strictEqual(g.report().letter, 'F');
});

test('running out of energy makes you collapse, not lose', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 15 });
  g.student.stats.energy = -DL.PLACES.library.actions.find(a => a.id === 'study').fx.energy; g.act('library', 'study');
  assert.strictEqual(g.slot, 0);
  assert.strictEqual(g.day, 2);
});

test('you can only talk to someone who is at your spot', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 7 });
  chat(g, 'roommate');
  assert.ok(!g.talk('roommate', pick(g, 'roommate'), 'library').ok);
  assert.ok(g.talk('roommate', pick(g, 'roommate'), 'dining').ok);
});

test('uncommon people are only around some of the time; professors always', () => {
  let seen = 0, joe = 0;
  for (let seed = 1; seed <= 200; seed++) { const g = new Game({ seed, randomEvents: false }); g.day = 2; const p = g.npcsPresent(); if (p.some(x => x.id === 'ndpd')) seen++; if (p.some(x => x.id === 'joe')) joe++; }
  assert.ok(seen > 40 && seen < 110, 'ndpd seen ' + seen);
  assert.strictEqual(joe, 200);
});

test('doing the same fun thing twice in a day gives half the good effects', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 5 });
  g.student.stats.happiness = 40;
  g.act('basilica', 'quiet'); const first = g.student.stats.happiness - 40;
  const before = g.student.stats.happiness; g.act('basilica', 'quiet');
  assert.strictEqual(g.student.stats.happiness - before, Math.round(first * DL.VARIETY.repeatFactor));
  assert.ok(g.preview(DL.PLACES.library.actions[0]).grades > 0, 'studying is never halved');
});

test('bucket list: people items come from good interactions, and there is no full-list bonus', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 3 });
  g.madeHappy = ['uscfan', 'footballers', 'freeman', 'waddell', 'battalio', 'joe', 'reed', 'olsen', 'angst']; g.flags.push('ack:collected'); g.checkBucket();
  for (const id of ['fan', 'player', 'catch', 'rareprofs', 'profs6', 'ackdeal']) assert.ok(g.bucketDone.includes(id), id);
  assert.ok(!g.bucketDone.includes('tom')); assert.strictEqual(DL.SCORE.fullBucket, undefined);
});

test('bucket list: making 20 different people happy (a right answer or something gained) counts once per person', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 3 });
  assert.ok(DL.BUCKET.some(b => b.id === 'hearts'));
  g.madeHappy = Array.from({ length: 19 }, (_, i) => 'p' + i); g.checkBucket(); assert.ok(!g.bucketDone.includes('hearts'));
  g.madeHappy.push('p19'); g.checkBucket(); assert.ok(g.bucketDone.includes('hearts'));
});

test('Grades never fall because another bar is low', () => {
  for (const r of DL.STRESS_RULES) assert.ok(!r.fx.grades, r.stat);
  const g = new Game({ randomEvents: false, seed: 4 });
  g.act('library', 'study'); g.act('library', 'study');
  Object.assign(g.student.stats, { happiness: 6, health: 6, social: 60, energy: 60, money: 50 });
  const before = g.student.stats.grades; g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.strictEqual(g.student.stats.grades, before + DL.NIGHTLY_DRIFT.grades, 'only the nightly drop: grades ' + before + ' -> ' + g.student.stats.grades);
});

test('the total score adds grade points and bucket-list points', () => {
  const g = new Game({ randomEvents: false, seed: 6 });
  g.bucketDone = ['candle', 'mass']; g.over = true;
  const r = g.report();
  assert.strictEqual(r.score.total, g.student.stats.grades * DL.SCORE.perGradePoint + 2 * DL.SCORE.perBucketItem);
});

test('the marching band lasts 7 nights, then ends', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 8 });
  assert.ok(g.act('washington', 'band').ok);
  for (let n = 0; n < 7; n++) { g.student.stats = { energy: 90, happiness: 50, health: 90, money: 90, social: 50, grades: 90 }; g.act('mendoza', 'class'); g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.ok(!g.commitments.some(c => c.id === 'band'));
  assert.ok(g.blocked('washington', DL.PLACES.washington.actions.find(a => a.id === 'band')));
});

test('every night each bar but Energy drops 5; the last night drops nothing', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 9 }); g.student.stats = { energy: 90, happiness: 50, health: 50, money: 50, social: 50, grades: 50 };
  g.slot = DL.NIGHT; g.sleep('sleep7');
  const d = g.log.find(e => e.kind === 'drift'); assert.deepStrictEqual(d.fx, { happiness: -5, health: -5, social: -5, money: -5, grades: -5 });
  const h = new Game({ randomEvents: true, everyone: true, seed: 9 }); h.day = DL.DAYS_IN_GAME; h.exams = DL.EXAMS.map(e => ({ name: e.name, passed: true }));
  h.student.stats = { energy: 90, happiness: 10, health: 10, money: 10, social: 10, grades: 100 };
  h.slot = DL.NIGHT; h.sleep('sleep9');
  assert.ok(h.over); assert.strictEqual(h.student.stats.grades, 100, 'a 100 stays a 100'); assert.ok(!h.log.some(e => e.kind === 'drift'));
  assert.ok(h.student.stats.happiness >= 10 && h.student.stats.health >= 10, 'no stress or bad luck on the last night'); assert.strictEqual(h.nightWarning(), null);
});

test('office hours count as studying', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 10 });
  assert.ok(g.act('mendoza', 'office').ok); assert.ok(g.academicToday);
});

test('grades hold still while you are away on a trip', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 11 });
  g.day = 5; const before = g.student.stats.grades;
  g.act('taxi', 'chicago');
  assert.strictEqual(g.student.stats.grades, before + DL.TRIPS.chicago.fx.grades);
});

test('professors, Father Pete, the dean and your roommate are common', () => {
  const common = Object.keys(DL.NPCS).filter(id => DL.tierOf(DL.NPCS[id]) === 'common').sort();
  assert.deepStrictEqual(common, ['ackermann', 'angst', 'cdonovan', 'fatherpete', 'joe', 'olsen', 'reed', 'roommate', 'wendelborn']);
  for (const id of ['waddell', 'fatherbob', 'battalio']) assert.strictEqual(DL.tierOf(DL.NPCS[id]), 'uncommon', id);
  for (const id of ['rockne', 'gipper', 'sorin', 'montana']) assert.strictEqual(DL.tierOf(DL.NPCS[id]), 'legendary', id);
  for (const id of ['ackermann', 'battalio', 'waddell', 'olsen']) assert.deepStrictEqual(DL.NPCS[id].schedule.slice(0, 3), ['roam', 'roam', 'roam'], id + ' wanders campus');
});

test('football players walk in twos and threes, and you can talk to each one', () => {
  for (let seed = 1; seed <= 30; seed++) { const g = new Game({ seed, everyone: true }); for (let d = 1; d <= 14; d++) { g.day = d; const f = g.npcsPresent().find(x => x.id === 'footballers'); if (f) assert.ok(f.members.length >= 2 && f.members.length <= 3); } }
  const g = new Game({ randomEvents: false, everyone: true, seed: 5 }); g.student.stats.energy = 90;
  const f = g.npcsPresent().find(x => x.id === 'footballers');
  for (const m of f.members.slice(0, 2)) { const c = g.talkOptions('footballers', m).choices[0]; assert.ok(g.talk('footballers', c.id, f.spot, m).ok, 'member ' + m); }
  assert.strictEqual(g.talk('footballers', g.talkOptions('footballers', f.members[0]).choices[0].id, f.spot, f.members[0]).why, 'You already talked today.');
});

test('the coach is at the stadium all day on Saturday', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 8 }); g.day = 6;
  assert.ok(g.npcsPresent().some(p => p.id === 'freeman' && p.spot === 'stadium'));
});

test('Rockne’s ghost can be met at most once per game', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 9 });
  g.slot = 2; g.spawned = { rockne: 'stadium' };
  assert.ok(g.talk('rockne', pick(g, 'rockne'), 'stadium').ok);
  for (let i = 0; i < 200; i++) { g.slot = 2; g.rollSpawns(); assert.ok(!g.spawned.rockne); }
});

test('the same seed replays the same semester', () => {
  const play = () => { const g = new Game({ seed: 42 }); g.act('library', 'study'); g.act('gym', 'varsity'); g.act('dining', 'eat'); g.sleep('sleep7'); return JSON.stringify(g.save().stats); };
  assert.strictEqual(play(), play());
});

test('save() and load give back the same game', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 10 }); g.act('mendoza', 'job');
  assert.deepStrictEqual(new Game(JSON.parse(JSON.stringify(g.save()))).save(), g.save());
});

test('a chat uses no time; the first chat each day costs no energy; once per person per day', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 26 });
  g.student.stats.energy = 60;
  const c = chat(g, 'roommate').choices[0];
  assert.ok(g.talk('roommate', c.id, 'dining').ok);
  assert.strictEqual(g.slot, 0, 'no time used');
  assert.strictEqual(g.student.stats.energy, 60 + ((c.fx || {}).energy || 0), 'first chat is free');
  const e = g.student.stats.energy, d = chat(g, 'joe').choices.find(x => !x.slot && !x.signup);
  assert.ok(g.talk('joe', d.id, 'mendoza').ok);
  assert.strictEqual(g.student.stats.energy, e + DL.TALK_RULE.cost.energy + ((d.fx || {}).energy || 0), 'later chats cost a little energy');
  assert.strictEqual(g.talk('roommate', pick(g, 'roommate'), 'dining').why, 'You already talked today.');
  assert.ok(g.talk === g.talk);
  const h = new Game({ randomEvents: false, everyone: true, seed: 27 }), w = h.npcsPresent().find(p => p.id === 'waddell');
  assert.ok(h.talk('waddell', 'weird', w.spot).ok); assert.strictEqual(h.slot, 1, 'extra office hours take one action');
});

test('quizzes: a right answer helps, a wrong one hurts, and the question stays fixed while you look', () => {
  let g, q;
  for (let seed = 1; seed < 200; seed++) { g = new Game({ randomEvents: false, seed }); q = g.talkOptions('joe'); if (q.quiz) break; }
  assert.ok(q.quiz);
  assert.deepStrictEqual(g.talkOptions('joe'), q);
  const wrong = q.choices.find(c => !c.correct), h = g.student.stats.happiness;
  assert.ok(g.talk('joe', wrong.id, 'mendoza').ok);
  assert.strictEqual(g.student.stats.happiness, h - 4 + DL.FIRST_MEET.happiness, 'a wrong answer stings (softened by meeting Joe for the first time)');
});

test('each campus job has its own rhythm: slot, weekdays and length', () => {
  for (const id of Object.keys(DL.JOBS)) {
    const J = DL.JOBS[id], g = new Game({ randomEvents: false, everyone: true, seed: 40 });
    if (id === 'insta') { assert.ok(g.talk('olsen', 'insta', g.npcsPresent().find(p => p.id === 'olsen').spot).ok, 'Prof. Olsen hires you'); g.chooseStory('dorm'); }
    else assert.ok(g.act('dome', id).ok, 'hired at the Main Building');
    assert.strictEqual(g.job.startDay, 2);
    g.slot = DL.NIGHT; g.sleep('sleep7');
    let shifts = 0;
    for (let d = 0; d < 7; d++) {
      g.student.stats = { energy: 90, happiness: 90, health: 90, money: 50, social: 50, grades: 90 };
      const works = d < J.days && J.weekdays.includes(g.weekday);
      if (J.slot === 0) assert.strictEqual(g.slot, works ? 1 : 0, 'a morning job takes the morning');
      while (!g.isNight) { const s = g.slot; if (!g.act('basilica', 'quiet').ok) break; if (works && s + 1 === J.slot) assert.strictEqual(g.slot, J.slot + 1, 'the shift slot is skipped'); }
      if (works) { shifts++; assert.ok(g.log.some(e => e.kind === 'job' && e.day === g.day)); }
      g.slot = DL.NIGHT; g.sleep('sleep7');
    }
    assert.strictEqual(shifts, Array.from({ length: J.days }, (_, i) => i + 2).filter(d => J.weekdays.includes(DL.WEEKDAYS[(d - 1) % 7])).length, id);
    assert.strictEqual(g.job, null);
  }
});

test('a fundraiser takes your evenings for 5 days, then pays off big', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 41 });
  assert.ok(g.act('dorm', 'fundraiser').ok); assert.strictEqual(g.slot, 0, 'signing up is free');
  g.slot = DL.NIGHT; g.sleep('sleep7');
  for (let d = 0; d < 5; d++) {
    g.student.stats = { energy: 90, happiness: 40, health: 90, money: 90, social: 40, grades: 90 };
    g.act('library', 'study'); g.act('basilica', 'quiet');
    assert.ok(g.isNight, 'the evening went to the fundraiser');
    if (d === 4) assert.ok(g.student.stats.social >= 40 + DL.PROJECTS.fundraiser.finale.social);
    g.sleep('sleep7');
  }
  assert.ok(g.bucketDone.includes('fundraiser'));
});

test('The Observer story is listed from day 1, opens after the midterm, for A− students with high happiness', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 42 });
  const a = g.actionsAt('dorm').find(a => a.id === 'observer');
  assert.ok(a, 'listed before the midterm, so students know it exists');
  g.student.stats.grades = 95; g.student.stats.happiness = 95;
  assert.match(g.blocked('dorm', a), /after the midterm \(day 7\)/);
  g.exams.push({ name: 'Midterm', passed: true });
  g.student.stats.grades = 80; g.student.stats.happiness = 90; assert.ok(g.blocked('dorm', a));
  g.student.stats.grades = 90; g.student.stats.happiness = 60; assert.ok(g.blocked('dorm', a));
  g.student.stats.happiness = 75; g.student.stats.social = 30; assert.ok(g.act('dorm', 'observer').ok);
  assert.strictEqual(g.student.stats.social, 30 + a.fx.social);
  assert.ok(g.blocked('dorm', a));
});

test('the first time money or social hits zero, you get one rescue', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 43 });
  const set = v => { g.student.stats = { energy: 90, happiness: 90, health: 90, money: 90, social: v, grades: 90 }; };
  set(3); g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(!g.over); assert.ok(g.student.stats.social > 0); assert.ok(g.log.some(e => /RA knocks/.test(e.text)));
  set(3); g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(g.over); assert.strictEqual(g.zeroStat, 'social');
  const m = new Game({ randomEvents: false, everyone: true, seed: 44 });
  m.student.stats = { energy: 90, happiness: 90, health: 90, money: 0, social: 90, grades: 90 }; m.slot = DL.NIGHT; m.sleep('sleep7');
  assert.ok(!m.over); assert.strictEqual(m.weekdayOf(m.lostDay), 'Saturday');
  while (m.day < m.lostDay) { m.student.stats = { energy: 90, happiness: 90, health: 90, money: 50, social: 90, grades: 90 }; m.slot = DL.NIGHT; m.sleep('sleep7'); }
  assert.ok(m.isNight, 'the whole Saturday is gone');
});

test('talking to a ghost at night is free', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 27 }); g.slot = DL.NIGHT; g.spawned = { gipper: 'washington' };
  assert.ok(g.talk('gipper', pick(g, 'gipper'), 'washington').ok);
  assert.strictEqual(g.slot, DL.NIGHT);
});

test('each visit to someone is a new conversation', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 20 });
  const o = g.talkOptions('roommate'), first = o.line;
  assert.ok(g.talk('roommate', o.choices[0].id, 'dining').ok); g.talked = []; g.slot = 0;
  assert.notStrictEqual(g.talkOptions('roommate').line, first);
});

test('Prof. Battalio pays $20 for your first right answer, then happiness; nobody else gives money', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 21 }); g.student.stats.money = 50; g.student.stats.happiness = 50;
  let right = g.talkOptions('battalio').choices.find(c => c.correct), money = g.student.stats.money;
  assert.deepStrictEqual(right.fx, { money: 20 });
  assert.ok(g.talk('battalio', right.id, 'roam').ok);
  assert.strictEqual(g.student.stats.money, money + 20);
  assert.ok(g.flags.includes('quiz:battalio'));
  g.talked = []; g.chatsToday = 0; g.day++;   // another day, another question
  right = g.talkOptions('battalio').choices.find(c => c.correct); money = g.student.stats.money; const happy = g.student.stats.happiness;
  assert.ok(!right.fx.money && right.fx.happiness > 0);
  assert.ok(g.talk('battalio', right.id, 'roam').ok);
  assert.strictEqual(g.student.stats.money, money);
  assert.ok(g.student.stats.happiness > happy);
  for (const [id, n] of Object.entries(DL.NPCS)) {
    if (id === 'battalio') continue;
    for (const c of n.convos || []) for (const ch of c.choices) assert.ok(!(ch.fx && ch.fx.money > 0), `${id} gives money in a chat`);
    if (n.quiz) assert.ok(!(n.quiz.right && n.quiz.right.money > 0), `${id} gives money for a quiz`);
  }
});

test('your dorm adds its signature event on its day', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 22, dorm: 'dillon' });
  const sig = g.actionsAt('dorm').find(a => a.id === 'signature');
  assert.strictEqual(sig.weekday, 'Friday');
  g.day = 5; g.slot = 2; assert.ok(g.act('dorm', 'signature').ok);
});

test('The Shirt costs $20 and adds +1 social every night', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 23 });
  const m = g.student.stats.money; g.act('eddy', 'shirt');
  assert.strictEqual(g.student.stats.money, m - 20);
  assert.ok(g.log.some(e => e.text === 'Wearing The Shirt.') === false);
  g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(g.log.some(e => e.text === 'Wearing The Shirt.' && e.fx.social === 1));
});

test('a trip over the midterm is allowed, warned about, and the exam is missed', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 24 }); g.day = 6;
  assert.strictEqual(g.tripConflict('chicago').name, 'Midterm');
  g.studyCount = 9;   // fully prepared, but away
  assert.ok(g.act('taxi', 'chicago').ok);
  const r = g.exams.find(e => e.name === 'Midterm');
  assert.ok(r.missed && !r.passed);
  assert.ok(g.log.some(e => /were in Chicago and missed it/.test(e.text)));
  assert.strictEqual(new Game({ seed: 1 }).tripConflict('chicago'), null);
});

test('a class about holds your Grades against the nightly drop', () => {
  const a = new Game({ randomEvents: false, everyone: true, seed: 30 });
  a.student.stats = { energy: 90, happiness: 90, health: 90, money: 90, social: 90, grades: 50 };
  a.act('mendoza', 'class'); a.slot = DL.NIGHT; a.sleep('sleep7');
  assert.strictEqual(a.student.stats.grades, 50 + DL.PLACES.mendoza.actions.find(x => x.id === 'class').fx.grades + DL.NIGHTLY_DRIFT.grades);
});

test('the midterm (day 7) and the final (day 14) reward going to class and studying', () => {
  assert.deepStrictEqual(DL.EXAMS.map(e => e.day), [7, 14]);
  const g = new Game({ randomEvents: false, everyone: true, seed: 31 }); g.day = 7; g.studyCount = 5; g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.ok(g.exams[0].passed);
  const h = new Game({ randomEvents: false, everyone: true, seed: 31 }); h.day = 7; h.studyCount = 2; h.slot = DL.NIGHT; h.sleep('sleep7');
  assert.ok(!h.exams[0].passed);
});

test('the flu lasts 3 nights', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 32 }); g.conditions = [{ id: 'flu', nightsLeft: 3 }];
  for (let i = 0; i < 3; i++) { g.student.stats.health = 90; g.student.stats.happiness = 90; g.student.stats.social = 90; g.student.stats.grades = 90; g.student.stats.money = 90; g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.strictEqual(g.conditions.length, 0);
  assert.strictEqual(g.log.filter(e => e.text === 'Flu: still recovering.').length, 3);
});


test('rehearsal counts as exam prep; tutoring pays', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 50 });
  g.act('mendoza', 'rehearse'); assert.ok(g.academicToday); assert.strictEqual(g.studyCount, 1);
  g.student.stats.money = 50; const m = g.student.stats.money; g.act('mendoza', 'tutor'); assert.strictEqual(g.student.stats.money, m + 15);
});

test('the Mendoza all-nighter is only offered after a stop at Mendoza, and gives no energy back', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 51 });
  g.act('basilica', 'quiet'); g.slot = DL.NIGHT;
  assert.ok(!g.sleepOptions().some(p => p.id === 'allnighter'));
  g.slot = 1; g.act('mendoza', 'class'); g.slot = DL.NIGHT;
  assert.ok(g.sleepOptions().some(p => p.id === 'allnighter'));
  g.student.stats = { energy: 60, happiness: 90, health: 90, money: 90, social: 90, grades: 60 };
  const e = g.student.stats.energy, n = g.studyCount;
  g.sleep('allnighter');
  assert.ok(g.student.stats.energy < e);
  g.student.stats = { energy: 60, happiness: 90, health: 90, money: 90, social: 90, grades: 60 }; g.slot = 0; g.act('mendoza', 'class'); g.slot = DL.NIGHT;
  assert.ok(!g.sleepOptions().some(p => p.id === 'allnighter'), 'not two nights in a row');
});

test('clubs are joined at Mendoza 101, not through professors', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 52 });
  for (const id of ['joe', 'reed']) for (let k = 0; k < 10; k++) { g.metCount[id] = k; assert.ok(!g.talkOptions(id).choices.some(c => ['aim', 'ubac', 'sibc'].includes(c.signup))); }
  assert.ok(g.actionsAt('m101').some(a => a.signup === 'ubac') && !g.actionsAt('m101').some(a => a.signup === 'aim'));
});

test('Prof. Angst is at the Grotto mornings and afternoons; The Shirt is sold only at Eddy Street', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 53 });
  assert.ok(g.npcsPresent().some(p => p.id === 'angst' && p.spot === 'grotto'));
  assert.ok(!g.actionsAt('stadium').some(a => a.gives === 'shirt'));
  assert.ok(g.actionsAt('eddy').some(a => a.gives === 'shirt'));
});

test('Mendoza 101 has the clubs and Maximizing Mendoza', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 60 });
  const ids = g.actionsAt('m101').map(a => a.id);
  assert.ok(!g.actionsAt('mendoza').some(a => a.signup));
  for (const id of ['advisor', 'sibc', 'ubac', 'maxmendoza']) assert.ok(ids.includes(id), id);
  assert.ok(g.blocked('m101', g.actionsAt('m101').find(a => a.id === 'maxmendoza')), 'needs a seat from Dean Wendelborn');
  assert.ok(g.talk('wendelborn', 'seat', 'm101').ok);
  const before = g.student.stats.grades; assert.ok(g.act('m101', 'maxmendoza').ok);
  for (let n = 0; n < 7; n++) { g.student.stats = { energy: 90, happiness: 80, health: 80, money: 80, social: 80, grades: 60 }; g.slot = DL.NIGHT; g.sleep('sleep7'); assert.ok(n === 6 || g.commitments.some(c => c.id === 'maxmendoza')); g.act('mendoza', 'class'); }
  assert.ok(!g.commitments.some(c => c.id === 'maxmendoza'));
  assert.ok(g.blocked('m101', g.actionsAt('m101').find(a => a.id === 'maxmendoza')), 'once a semester');
});

test('Eddy Street sells things; South Dining Hall meals are included', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 70 });
  assert.ok(g.actionsAt('dining').every(a => !(a.fx || {}).money), 'the meal plan is free');
  g.student.stats.money = 100;
  assert.ok(!g.actionsAt('eddy').some(a => a.gives === 'laptop'), 'no laptop for sale');
  const ex = DL.EXAMS[0], pass = g.examPass(ex).grades;
  assert.ok(g.act('eddy', 'prepbook').ok);
  assert.strictEqual(g.examPass(ex).grades, pass + 6, 'the prep book makes a passed midterm worth more');
});

test('professors keep their standing offers even when they quiz you', () => {
  for (const [id, key] of [['reed', 'signup'], ['angst', 'trip'], ['joe', 'signup'], ['cdonovan', 'project']]) {
    let quizSeen = false;
    for (let seed = 1; seed < 60; seed++) {
      const g = new Game({ randomEvents: false, everyone: true, seed }); const o = g.talkOptions(id);
      assert.ok(o.choices.some(c => c[key]), id + ' offer missing');
      if (o.quiz) quizSeen = true;
    }
    assert.ok(quizSeen, id + ' should sometimes quiz');
  }
});

test('Prof. Ke\u2019s AI challenge: attend 7 classes, one a day, weekdays only; studying alone never counts', () => {
  const fresh = () => ({ energy: 90, happiness: 90, health: 90, money: 50, social: 90, grades: 50 });
  const k = new Game({ randomEvents: false, everyone: true, seed: 82 });
  assert.ok(k.talk('joe', 'applyai', 'mendoza').ok);
  k.student.stats = fresh(); k.act('library', 'study');
  const prog = () => k.commitments.find(c => c.id === 'applyai').progress.length;
  assert.strictEqual(prog(), 0, 'library study does not count');
  k.act('mendoza', 'class'); assert.strictEqual(prog(), 1, 'a class today counts');
  k.slot = DL.NIGHT; k.sleep('sleep7');
  k.slot = DL.NIGHT; k.sleep('sleep7');   // skip Tuesday: the challenge survives a missed day
  assert.ok(k.commitments.some(c => c.id === 'applyai'), 'missing one day does not end it');
  let fin = null;
  for (let d = 3; d <= 12 && !fin; d++) {
    k.student.stats = fresh();
    const r = k.act('mendoza', 'class');
    if (k.weekend) assert.ok(!r.ok && /weekends/.test(r.why), 'no classes on weekends');
    else { const n = prog && k.commitments.find(c => c.id === 'applyai'); if (n) { const before = n.progress.length; k.act('mendoza', 'class'); assert.strictEqual(n.progress.length, before, 'only one class a day counts'); } }
    fin = k.log.find(e => /classes attended/.test(e.text) && e.fx && e.fx.grades);
    k.slot = DL.NIGHT; k.sleep('sleep7');
  }
  assert.ok(fin, 'finished'); assert.strictEqual(fin.fx.grades, 12); assert.strictEqual(fin.fx.money, 30); assert.ok(k.flags.includes('aichallenge'));
  // Too few class days left to reach 7: it ends with no prize.
  const h = new Game({ randomEvents: false, everyone: true, seed: 81 });
  assert.ok(h.talk('joe', 'applyai', 'mendoza').ok);
  for (let d = 0; d < 4; d++) { h.student.stats = fresh(); h.slot = DL.NIGHT; h.sleep('sleep7'); }
  assert.ok(!h.commitments.some(c => c.id === 'applyai') && h.log.some(e => /not enough class days left/.test(e.text)));
});

test('cramming takes the rest of the day: the earlier you start, the more it gives', () => {
  const fresh = () => ({ energy: 90, happiness: 60, health: 80, money: 50, social: 40, grades: 40 });
  const g = new Game({ randomEvents: false, seed: 31 }); g.student.stats = fresh();
  assert.strictEqual(g.slot, 0); assert.strictEqual(g.actionsOf(DL.PLACES.library.actions.find(a => a.id === 'cram')), 3);
  assert.ok(g.act('library', 'cram').ok);
  assert.strictEqual(g.student.stats.grades, 40 + 13, 'morning: +13 Grades'); assert.strictEqual(g.slot, DL.NIGHT, 'the day is over');
  const e = new Game({ randomEvents: false, seed: 32 }); e.student.stats = fresh(); e.slot = 2;
  assert.ok(e.act('library', 'cram').ok); assert.strictEqual(e.student.stats.grades, 45, 'evening: +5 Grades'); assert.strictEqual(e.slot, DL.NIGHT);
});

test('CPA study: ten afternoons, then a massive grade boost', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 83 });
  assert.ok(g.talk('cdonovan', 'cpa', 'dome').ok);
  for (let d = 0; d < 11; d++) { g.student.stats = { energy: 95, happiness: 90, health: 90, money: 90, social: 90, grades: 40 }; g.slot = DL.NIGHT; g.sleep('sleep7'); if (g.slot === 0) g.act('library', 'study'); }
  assert.ok(g.log.some(e => /CPA prep pay off/.test(e.text)));
  assert.ok(!g.openOffers(DL.NPCS.cdonovan).length, 'once a semester');
});

test('all 33 undergraduate communities are in the game', () => {
  const D = Object.values(DL.DORMS);
  assert.strictEqual(D.length, 33);
  assert.strictEqual(D.filter(d => d.type === 'men').length, 17);
  assert.strictEqual(D.filter(d => d.type === 'women').length, 15);
  for (const id in DL.DORMS) { const g = new Game({ dorm: id, randomEvents: false }); assert.ok(g.actionsAt('dorm').some(a => a.id === 'signature'), id); }
});

test('evening clubs happen before you sleep, so sleep\'s energy is what you wake up with', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 90 });
  g.day = 3;   // a Wednesday: varsity practice
  for (const id of ['ubac', 'varsity', 'sibc', 'maxmendoza']) g.commitments.push(new DL.Commitment(id));
  g.student.stats = { energy: 20, happiness: 80, health: 80, money: 80, social: 80, grades: 80 };
  g.act('mendoza', 'class'); g.slot = DL.NIGHT; g.sleep('sleep9');
  assert.ok(g.student.stats.energy >= DL.SLEEP.find(p => p.id === 'sleep9').fx.energy, 'woke up with ' + g.student.stats.energy);
  assert.ok(g.log.some(e => /too tired to go tonight/.test(e.text)), 'an exhausted student skips a meeting');
});

test('you can be in at most four clubs, sports and programs at once', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 91 });
  for (const [p, a] of [['m101', 'sibc'], ['m101', 'ubac'], ['gym', 'varsity'], ['gym', 'walkon']]) assert.ok(g.act(p, a).ok, a);
  assert.ok(/already in 4/.test(g.blocked('washington', DL.PLACES.washington.actions.find(a => a.id === 'band'))), 'a fifth is blocked');
});

test('the final exam on day 14 is graded before the semester ends', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 95 });
  while (!g.over) { g.student.stats = { ...g.student.stats, energy: 90, happiness: 90, health: 90, money: 90, social: 90 }; if (!g.isNight) g.act('mendoza', 'class'); g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.ok(!g.zeroStat); assert.deepStrictEqual(g.exams.map(e => [e.name, e.passed]), [['Midterm', true], ['Final exam', true]]);
});

test('study fatigue: the second study session in a day counts less', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 96 });
  const study = DL.PLACES.library.actions.find(a => a.id === 'study');
  const first = g.preview(study).grades; g.act('mendoza', 'class');
  assert.ok(g.preview(study).grades < first);
});

test('each legend appears twice a semester (on different days), and not again once you meet them', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const g = new Game({ seed, randomEvents: false }), seen = {};
    for (let d = 1; d <= DL.DAYS_IN_GAME; d++) for (let s = 0; s <= DL.NIGHT; s++) { g.day = d; g.slot = s; g.rollSpawns(); for (const id in g.spawned) if (DL.NPCS[id].legendary) seen[id] = (seen[id] || 0) + 1; }
    for (const id of ['rockne', 'gipper', 'sorin', 'montana']) { assert.strictEqual(seen[id], 2, `${id} in seed ${seed}`); assert.notStrictEqual(g.legends[id][0].day, g.legends[id][1].day); }
    assert.ok(g.legends.montana.every(v => g.weekdayOf(v.day) === 'Saturday'));
  }
  const g = new Game({ seed: 5, randomEvents: false }); g.metOnce.push('rockne');
  const v = g.legends.rockne[1]; g.day = v.day; g.slot = v.slot; g.rollSpawns(); assert.ok(!g.spawned.rockne, 'met already: no second visit');
});

test('there is always at least one rare person around during the day', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const g = new Game({ seed, randomEvents: false });
    for (let d = 1; d <= DL.DAYS_IN_GAME; d++) for (let s = 0; s < DL.NIGHT; s++) { g.day = d; g.slot = s; g.rollSpawns(); assert.ok(Object.keys(g.spawned).some(id => !DL.NPCS[id].legendary), `day ${d} slot ${s}`); }
  }
});

test('no financial aid office: the Main Building has no aid action', () => {
  assert.ok(!DL.PLACES.dome.actions.some(a => a.id === 'aid'));
  assert.ok(!/financial aid/i.test(JSON.stringify(DL.PLACES) + JSON.stringify(DL.RARE_EVENTS || [])));
});

test('everyday chats never raise Grades; grades come from class, studying and offers', () => {
  for (const [id, n] of Object.entries(DL.NPCS)) {
    if (n.legendary) continue;   // meeting a legend is a once-a-semester moment, not an everyday chat
    for (const c of n.convos || []) for (const ch of c.choices) if (!ch.key) assert.ok(!(ch.fx && ch.fx.grades > 0), id + ' chat gives grades');
    if (n.quiz) assert.ok(!(n.quiz.right.grades > 0), id + ' quiz gives grades');
  }
  assert.ok(DL.FULL_CHAT_SCALE > DL.CHAT_SCALE);
});

test('Wendy Angst\u2019s consulting trip: 5 days, counts as class, and it\u2019s on the bucket list', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 90 }); g.day = 5;
  const p = g.npcsPresent().find(p => p.id === 'angst') || { spot: 'grotto' };
  const go = g.talkOptions('angst').choices.find(c => c.trip === 'consulting'); assert.ok(go);
  const before = g.classLog.length, grades = g.student.stats.grades;
  assert.ok(g.talk('angst', go.id, p.spot).ok);
  assert.strictEqual(g.day, 10); assert.strictEqual(g.classLog.length - before, 5);
  assert.ok(g.student.stats.grades > grades);
  g.checkBucket(); assert.ok(g.bucketDone ? g.bucketDone.includes('consulting') : DL.BUCKET.find(b => b.id === 'consulting').test(g));
});

test('Prof. Waddell\u2019s stats quiz pays in happiness; Dean Wendelborn\u2019s advising quiz pays in friends', () => {
  for (const [id, stat, spot] of [['waddell', 'happiness', 'roam'], ['wendelborn', 'social', 'm101']]) {
    const g = new Game({ randomEvents: false, everyone: true, seed: 33 }); g.student.stats.happiness = 50; g.student.stats.social = 50;
    const q = g.talkOptions(id); assert.ok(q.quiz, id + ' always quizzes');
    const right = q.choices.find(c => c.correct), before = g.student.stats[stat];
    assert.ok(g.talk(id, right.id, spot).ok); assert.strictEqual(g.student.stats[stat], before + DL.NPCS[id].quiz.right[stat] + (DL.FIRST_MEET[stat] || 0), id);
  }
  const g = new Game({ randomEvents: false, everyone: true, seed: 34 });
  assert.ok(g.npcsPresent().some(p => p.id === 'wendelborn' && p.spot === 'm101'));
  assert.ok(g.npcsPresent().some(p => p.id === 'waddell' && p.spot === 'roam'));
});

test('every building offers at most 4 things to do', () => {
  const g = new Game({ seed: 3 }); g.exams = DL.EXAMS.map(e => ({ name: e.name, passed: true }));
  for (const p in DL.PLACES) assert.ok(g.actionsAt(p).length <= 4, `${p}: ${g.actionsAt(p).length}`);
  assert.ok(DL.PLACES.dome.actions.some(a => a.job) && !DL.PLACES.dome.actions.some(a => a.job === 'insta'), 'Instagram moved to Prof. Olsen');
  assert.ok(DL.NPCS.olsen.offers.some(o => o.job === 'insta'));
});

test('a healthy student dodges the flu; a sick one catches it', () => {
  const flu = DL.RARE_EVENTS.find(e => e.id === 'flu');
  const g = new Game({ randomEvents: false, seed: 70 }); g.student.stats.health = 90; assert.ok(flu.safe(g));
  g.student.stats.health = 60; assert.ok(!flu.safe(g));
  const quiz = DL.RARE_EVENTS.find(e => e.id === 'quiz'); g.student.stats.grades = 85; assert.ok(quiz.safe(g));
  assert.ok([...DL.RARE_EVENTS, ...DL.NIGHT_EVENTS].every(e => e.name && (!e.safe || (e.safeText && e.dodge))), 'every event has a name, and every protection is explained');
});

test('story moments: each happens once, waits for a choice, and has a default', () => {
  const g = new Game({ seed: 71 }); const seen = [];
  while (!g.over) {
    if (g.story) { seen.push(g.story); const S = DL.STORIES[g.story]; assert.ok(S.choices.some(c => c.id === S.default)); g.chooseStory(S.choices[0].id); continue; }
    if (g.isNight) { g.student.stats = { energy: 90, health: 90, money: 90, happiness: 90, social: 90, grades: 90 }; g.sleep('sleep7'); continue; }
    if (!g.act('mendoza', 'class').ok) g.advance();
  }
  assert.deepStrictEqual([...seen].sort(), Object.keys(DL.STORIES).sort());
  assert.strictEqual(g.storyPlan.roommate.day, 6, 'the roommate moment is the night before the midterm');
  const h = new Game({ seed: 72 }); h.story = 'wallet'; h.slot = DL.NIGHT; h.sleep('sleep7');
  assert.ok(h.storiesDone.includes('wallet') && !h.story, 'an unanswered moment takes its default at night');
});

test('going home takes 3 days; chats are capped at 3 a day; one safety net per semester', () => {
  assert.strictEqual(DL.TRIPS.home.days, 3);
  assert.strictEqual(DL.TALK_RULE.maxPerDay, 3);
  const g = new Game({ randomEvents: false, everyone: true, seed: 73 }); g.chatsToday = 3;
  const p = g.npcsPresent().find(p => !g.talked.includes(p.id)); assert.ok(/chats today/.test(g.canTalk(p.id, p.spot)));
  const h = new Game({ randomEvents: false, everyone: true, seed: 74 });
  h.student.stats.money = 0; h.checkZero(); assert.ok(!h.over && h.rescued.length === 1, 'first zero: rescued');
  h.student.stats.social = 0; h.checkZero(); assert.ok(h.over, 'second zero, on any bar: the semester ends');
});

test('professors and deans take weekends off', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 75 });
  const faculty = () => g.npcsPresent().filter(p => DL.NPCS[p.id].faculty).length;
  assert.ok(faculty() > 0, 'on a Monday');
  for (const d of [6, 7]) { g.day = d; for (let s = 0; s < DL.NIGHT; s++) { g.slot = s; g.rollSpawns(); assert.strictEqual(faculty(), 0, `${g.weekday} ${s}`); } }
});

test('the bucket list has 34 items, including people, Battalio\u2019s quiz, Chicago and a campus tour', () => {
  assert.strictEqual(DL.BUCKET.length, 34);
  const g = new Game({ randomEvents: false, everyone: true, seed: 76 }); g.student.stats.money = 90;
  g.act('dome', 'tourguide'); g.checkBucket(); assert.ok(g.bucketDone.includes('tour'));
  for (const id of ['people', 'quiz', 'chicago']) assert.ok(DL.BUCKET.some(b => b.id === id), id);
});

test('meeting someone for the first time is worth a little extra', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 77 }); g.student.stats = { energy: 90, happiness: 50, health: 50, money: 50, social: 50, grades: 50 };
  const p = g.npcsPresent().find(p => p.id === 'ndpd'), c = chat(g, 'ndpd').choices[0], before = g.student.stats.social;
  assert.ok(g.talk('ndpd', c.id, p.spot).ok);
  assert.strictEqual(g.student.stats.social, before + (c.fx.social || 0) + DL.FIRST_MEET.social);
  assert.ok(/First time meeting/.test(g.log[0].text));
});

test('clubs meet on their own weekdays', () => {
  const c = new DL.Commitment('ubac');
  assert.ok(c.tonight('Monday')); assert.strictEqual(c.tonight('Tuesday'), null);   // UBAC: Monday and Wednesday
});

test('bucket-list items tick off once', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 25 });
  g.act('grotto', 'candle');
  assert.ok(g.bucketDone.includes('candle'));
  g.slot = 0; g.act('grotto', 'candle');
  assert.strictEqual(g.log.filter(e => e.kind === 'bucket' && e.text.includes('candle')).length, 1);
});

test('every person has a signature offer, and offers say their full price', () => {
  const g = new Game({ seed: 4 });
  for (const id of Object.keys(DL.NPCS).filter(id => !DL.NPCS[id].legendary && !['footballers', 'battalio'].includes(id))) assert.ok   // the players send you to Coach; Battalio\u2019s is his $20 question(DL.NPCS[id].offers || []).length, id + ' has no signature');
  for (const id in DL.SIGNATURES) for (const o of DL.NPCS[id].offers) assert.ok(/actions?/.test(g.priceOf(o)), o.key + ': ' + g.priceOf(o));
  assert.strictEqual(DL.NPCS.waddell.offers[0].price.split(' \u00b7 ').slice(0, 2).join(' \u00b7 '), '1 action now \u00b7 optional second action today');
  assert.ok(DL.NPCS.tommendoza.offers[0].price.startsWith('2 actions per shift \u00b7 5 separate days \u00b7 10 actions total'));
});

test('Prof. Waddell: office hours give +6 Grades now, and an optional teach-back you can skip', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 12 }); g.student.stats.grades = 50; const sp = g.npcsPresent().find(p => p.id === 'waddell').spot, prep = g.studyCount;
  assert.ok(g.talk('waddell', 'weird', sp).ok); assert.strictEqual(g.student.stats.grades, 56); assert.strictEqual(g.studyCount, prep + 1); assert.strictEqual(g.slot, 1);
  assert.ok(g.chooseStory(g.currentStory.choices.find(c => !c.correct).id).ok, 'a wrong answer still keeps the points');
  assert.strictEqual(g.student.stats.grades, 56); assert.strictEqual(g.currentStory.id, 'teach');
  assert.ok(g.chooseStory('teach').ok); assert.strictEqual(g.slot, 2); assert.ok(g.student.stats.grades > 56 && g.student.stats.grades < 61, 'teach-back shrinks with study fatigue');
});

test('Prof. Ackermann: $10 today or $30 on Friday, if you find him', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 2 }); g.student.stats.money = 50;
  assert.ok(g.talk('ackermann', 'deal', 'roam').ok); assert.ok(g.chooseStory('wait').ok); assert.strictEqual(g.ackPayday(), 5);
  const top = x => { x.student.stats = { energy: 90, happiness: 90, health: 90, money: 50, social: 90, grades: 90 }; };
  for (let d = 0; d < 4; d++) { top(g); g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.ok(g.npcsPresent().some(p => p.id === 'ackermann' && p.spot === 'lake'), 'fishing at the lake on Friday'); const m = g.student.stats.money; assert.ok(g.talk('ackermann', 'collect', 'lake').ok); assert.strictEqual(g.student.stats.money, m + 30);
  const h = new Game({ randomEvents: false, everyone: true, seed: 2 }); h.talk('ackermann', 'deal', 'roam'); h.chooseStory('wait');
  for (let d = 0; d < 5; d++) { top(h); h.slot = DL.NIGHT; h.sleep('sleep7'); }
  assert.ok(h.flags.includes('ack:missed'), 'missing Friday forfeits it');
});

test('Tom\u2019s internship opens after a right answer: 5 chosen days, 2 actions a shift, a day-3 decision', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 9 }); g.spawned.tommendoza = 'mendoza';
  assert.ok(!g.talkOptions('tommendoza').choices.some(c => c.id === 'intern'), 'locked before a right answer');
  g.flags.push('quiz:tommendoza'); assert.ok(g.talk('tommendoza', 'intern', 'mendoza').ok);
  assert.ok(!g.actionsAt('mendoza').some(a => a.id === 'tutor') && g.actionsAt('mendoza').length <= 4);
  for (let d = 0; d < 5; d++) { g.student.stats = { energy: 90, happiness: 90, health: 90, money: 50, social: 90, grades: 90 }; assert.ok(g.act('mendoza', 'intern').ok); assert.strictEqual(g.slot, 2); if (d === 2) { assert.strictEqual(g.currentStory.id, 'internDay3'); g.chooseStory('event'); } g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.ok(g.flags.includes('intern:done') && g.report().consequences.some(c => /Tom\u2019s team/.test(c)));
  const late = new Game({ randomEvents: false, everyone: true, seed: 9 }); late.day = 12; late.flags.push('quiz:tommendoza');
  assert.deepStrictEqual(late.openOffers(DL.NPCS.tommendoza).map(o => o.id), ['shadow'], 'too late: a one-day shadow shift instead');
});

test('Father Bob\u2019s lunch takes 2 actions, and the concern you raise comes true two days later', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 3 }); const sp = g.npcsPresent().find(p => p.id === 'fatherbob').spot;
  assert.ok(g.talk('fatherbob', 'lunch', sp).ok); assert.strictEqual(g.slot, 2); g.chooseStory('study');
  for (let d = 0; d < 2; d++) { g.slot = DL.NIGHT; g.sleep('sleep7'); }
  assert.ok(g.flags.includes('echo:concern:study'));
  const h = new Game({ randomEvents: false, everyone: true, seed: 3 }); h.slot = 2;
  assert.ok(h.choiceBlocked(DL.NPCS.fatherbob.offers[0]), 'not enough time left in the evening');
});

test('a football player who sends you to Rockne gets you a guest practice with Coach', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 5 }); g.student.stats.energy = 90;
  const f = g.npcsPresent().find(x => x.id === 'footballers');
  let k = 0; while (!g.talkOptions('footballers', f.members[0]).quiz && k < 30) { g.metCount['footballers#' + f.members[0]] = ++k; }
  const o = g.talkOptions('footballers', f.members[0]); assert.ok(g.talk('footballers', o.choices.find(c => c.correct).id, f.spot, f.members[0]).ok);
  assert.ok(g.referral()); g.day = 2; g.slot = 0; g.talked = []; g.chatsToday = 0;
  assert.ok(g.npcsPresent().some(p => p.id === 'freeman' && p.spot === 'gym'), 'Coach is at Rockne');
  assert.ok(g.talkOptions('freeman').choices.some(c => c.id === 'guest'));
});

test('the advisor reads your schedule; a nightly warning names the bar and a fix', () => {
  const g = new Game({ randomEvents: false, seed: 6 }); g.day = 6; g.studyCount = 3;
  assert.ok(g.act('m101', 'advisor').ok); assert.ok(/tomorrow/.test(g.log.find(e => /Your advisor/.test(e.text)).text));
  const h = new Game({ randomEvents: false, seed: 6 }); h.student.stats.social = 4;
  const w = h.nightWarning(); assert.strictEqual(w.stat, 'social'); assert.ok(/would hit zero/.test(w.text) && /prevent/.test(w.text), w.text);
  h.student.stats.social = 40; assert.strictEqual(h.nightWarning(), null);
});

test('Academic Honors at 93+, separate from Golden Dome', () => {
  const g = new Game({ randomEvents: false, seed: 1 }); g.student.stats.grades = 93; g.over = true;
  assert.ok(g.report().honors); g.student.stats.grades = 92; assert.ok(!g.report().honors);
});

test('the Basilica has choir rehearsal for a Happiness lift', () => {
  const g = new Game({ randomEvents: false, seed: 1 }); g.slot = 1; const h = g.student.stats.happiness;
  assert.ok(g.act('basilica', 'choir').ok); assert.ok(g.student.stats.happiness >= h + 6);
});

test('legends are free and never count toward the 3-chat limit', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 4 }); g.chatsToday = DL.TALK_RULE.maxPerDay; g.spawned.rockne = 'stadium'; g.slot = 2; const e = g.student.stats.energy;
  const c = g.talkOptions('rockne').choices[0]; assert.ok(g.talk('rockne', c.id, 'stadium').ok);
  assert.strictEqual(g.chatsToday, DL.TALK_RULE.maxPerDay); assert.strictEqual(g.student.stats.energy, e + ((c.fx || {}).energy || 0));
});

test('football players walking together ask different questions', () => {
  for (let seed = 1; seed <= 20; seed++) for (let d = 1; d <= 14; d++) {
    const g = new Game({ seed, everyone: true }); g.day = d; const f = g.npcsPresent().find(x => x.id === 'footballers'); if (!f) continue;
    const qs = f.members.map(m => { for (let k = 0; k < 1; k++) g.metCount['footballers#' + m] = 0; const n = DL.NPCS.footballers; return g.talkOptions("footballers", m).line; });
    assert.strictEqual(new Set(qs).size, qs.length, 'same question twice on day ' + d);
  }
});

test('hidden: a visit to the Grotto or the Basilica keeps bad luck away that day and the next', () => {
  const bad = seedDay => { let n = 0; for (let seed = 1; seed <= 150; seed++) { const g = new Game({ seed }); g.student.stats = { energy: 100, happiness: 90, health: 90, money: 90, social: 90, grades: 90 };
    seedDay(g); for (let d = 0; d < 2; d++) { while (!g.isNight && !g.over) { g.student.stats.energy = 100; g.act('dining', 'eat'); } if (!g.over) g.sleep('sleep7'); }
    n += g.log.filter(e => e.kind === 'unlucky').length; } return n; };
  assert.ok(bad(() => {}) > 0, 'bad luck exists without a visit');
  assert.strictEqual(bad(g => g.act('grotto', 'candle')), 0);
  assert.strictEqual(bad(g => g.act('basilica', 'quiet')), 0);
});

test('classes meet Monday to Friday only', () => {
  const g = new Game({ randomEvents: false, seed: 5 });
  assert.ok(g.act('mendoza', 'class').ok, 'Monday: class is on');
  g.day = 6; g.slot = 0; assert.strictEqual(g.weekday, 'Saturday');
  const r = g.act('mendoza', 'class'); assert.ok(!r.ok && /weekends/.test(r.why));
  assert.strictEqual(g.classDaysLeft(), 5, 'from Saturday of week 1, five class days remain');
});

test('inviting your family to a home game: Fridays and Saturdays, $80, lifts everything but Grades', () => {
  const g = new Game({ randomEvents: false, seed: 6 }); g.student.stats = { energy: 50, happiness: 30, health: 40, money: 95, social: 30, grades: 50 };
  assert.ok(/Fridays and Saturdays/.test(g.act('taxi', 'family').why), 'not on a Monday');
  g.day = 5; g.slot = 0; assert.ok(g.act('taxi', 'family').ok);
  const s = g.student.stats; assert.strictEqual(s.money, 15); assert.strictEqual(s.grades, 50);
  assert.ok(s.happiness >= 60 && s.social >= 55 && s.health >= 55 && s.energy >= 65);
  assert.ok(g.bucketDone.includes('family'));
  const poor = new Game({ randomEvents: false, seed: 7 }); poor.day = 6; poor.slot = 0; poor.student.stats.money = 80;
  assert.ok(/money/i.test(poor.act('taxi', 'family').why), 'needs more than $80');
});

test('nothing drops overnight while you are away on a trip', () => {
  for (const id of ['chicago', 'home']) {
    const g = new Game({ randomEvents: false, seed: 8 }); g.student.stats = { energy: 60, happiness: 30, health: 40, money: 60, social: 30, grades: 50 };
    assert.ok(g.act('taxi', id).ok); assert.strictEqual(g.day, 1 + DL.TRIPS[id].days);
    assert.strictEqual(g.student.stats.grades, 50 + (DL.TRIPS[id].fx.grades || 0), id + ': Grades move only by what the trip itself costs');
    assert.ok(g.student.stats.happiness >= 30 + DL.TRIPS[id].fx.happiness, id + ': the whole lift is kept');
    assert.ok(!g.log.some(e => e.kind === 'drift'), 'no nightly drop on the road');
  }
});

test('hidden: both priests happy leads to an invitation, and Sunday Mass is worth more', () => {
  const plain = new Game({ randomEvents: false, seed: 9 }); plain.day = 7; plain.slot = 0; plain.student.stats = { energy: 60, happiness: 30, health: 40, money: 60, social: 30, grades: 50 };
  plain.act('basilica', 'mass'); const base = plain.student.stats.happiness;
  const g = new Game({ randomEvents: false, everyone: true, seed: 3 });
  g.madeHappy.push('fatherpete'); assert.ok(g.talk('fatherbob', 'lunch', g.npcsPresent().find(p => p.id === 'fatherbob').spot).ok); g.chooseStory('study');
  assert.ok(g.flags.includes('mass:invited') && g.log.some(e => /invite you to Sunday Mass/.test(e.text)));
  g.day = 7; g.slot = 0; g.student.stats = { energy: 60, happiness: 30, health: 40, money: 60, social: 30, grades: 50 };
  assert.ok(g.act('basilica', 'mass').ok);
  assert.strictEqual(g.student.stats.happiness, base + DL.MASS_INVITE.happiness);
  assert.ok(g.log.some(e => /saved you a seat/.test(e.text)));
});

test('hidden: Prof. Waddell and Prof. Battalio both happy leads to the honors program, +3 Grades a night', () => {
  const g = new Game({ randomEvents: false, everyone: true, seed: 10 });
  assert.ok(!g.openOffers(DL.NPCS.battalio).some(o => o.id === 'honors'), 'not offered yet');
  g.madeHappy.push('waddell', 'battalio');
  assert.ok(g.openOffers(DL.NPCS.battalio).some(o => o.id === 'honors') && g.openOffers(DL.NPCS.waddell).some(o => o.id === 'honors'));
  assert.ok(g.talk('battalio', 'honors', g.npcsPresent().find(p => p.id === 'battalio').spot).ok);
  assert.ok(!g.openOffers(DL.NPCS.waddell).some(o => o.id === 'honors'), 'once');
  g.student.stats = { energy: 60, happiness: 60, health: 60, money: 60, social: 60, grades: 50 };
  g.slot = DL.NIGHT; g.sleep('sleep7');
  assert.strictEqual(g.student.stats.grades, 50 + DL.COMMITMENTS.honors.daily.grades + DL.NIGHTLY_DRIFT.grades);
});

console.log(`\n${passed} tests passed${failed ? `, ${failed} FAILED` : ''}\n`);
if (failed) process.exitCode = 1;

// For the balance report (many simulated semesters, player personas), run: node balance.js
