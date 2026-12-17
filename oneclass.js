// "One class a day" check: a student who goes to one class every morning and
// does random other things the rest of the day. Do they pass, and with what?
// Run: node oneclass.js [semesters]
const DL = require('./systems.js');
const { Game, PLACES, NIGHT } = DL;
const N = +process.argv[2] || 1000;

function semester(seed, opts) {
  const g = new Game({ seed, dorm: Object.keys(DL.DORMS)[seed % 33] });
  const r = () => g.rng.next();
  let guard = 0;
  while (!g.over && guard++ < 800) {
    if (g.story) { const S = DL.STORIES[g.story]; g.chooseStory(S.choices[Math.floor(r() * S.choices.length)].id); continue; }
    if (g.isNight) { const p = ['sleep7', 'sleep7', 'sleep9', 'sleep5'][Math.floor(r() * 4)]; g.sleep(g.sleepOptions().some(o => o.id === p) ? p : 'sleep7'); continue; }
    // say hi to someone now and then (free), picking any choice
    const ppl = g.npcsPresent().filter(p => !g.canTalk(p.id, p.spot));
    if (ppl.length && r() < opts.chat) {
      const p = ppl[Math.floor(r() * ppl.length)], ch = g.talkOptions(p.id).choices.filter(c => !g.choiceBlocked(c) && !c.trip && !c.project && !c.job && !c.signup);
      if (ch.length) { g.talk(p.id, ch[Math.floor(r() * ch.length)].id, p.spot); continue; }
    }
    if (g.slot === 0 && !g.academicToday && g.act('mendoza', 'class').ok) continue;   // the one class
    const acts = [];
    for (const pid in PLACES) for (const a of g.actionsAt(pid)) {
      if (g.blocked(pid, a)) continue;
      if (a.trip || a.signup || a.project || a.gives) continue;             // no big commitments
      if (opts.noStudy && DL.ACADEMIC.includes(pid + '.' + a.id)) continue; // only the one class
      acts.push([pid, a.id]);
    }
    if (!acts.length) { g.slot = NIGHT; continue; }
    const [pid, id] = acts[Math.floor(r() * acts.length)];
    g.act(pid, id);
  }
  return g;
}

for (const [name, opts] of [['one class a day, random everything else', { chat: .5 }], ['one class a day, never any other studying', { chat: .5, noStudy: true }]]) {
  const letters = {}, reasons = {}; let sum = 0, pass = 0, survived = 0, rescues = 0, missedClass = 0;
  const grades = [];
  for (let seed = 1; seed <= N; seed++) {
    const g = semester(seed, opts), rep = g.report();
    letters[rep.letter] = (letters[rep.letter] || 0) + 1;
    if (rep.survived) { survived++; sum += rep.grades; grades.push(rep.grades); if (rep.grades >= 55) pass++; }
    else reasons[rep.reason.split('.')[0]] = (reasons[rep.reason.split('.')[0]] || 0) + 1;
    rescues += g.rescued.length;
    missedClass += g.history.length - g.log.filter(e => /Go to class/.test(e.text)).length;
  }
  grades.sort((a, b) => a - b);
  const pct = q => grades[Math.floor(q * (grades.length - 1))];
  console.log(`\n${name} (${N} semesters)`);
  console.log(`  finished all 14 days: ${Math.round(survived / N * 100)}%   passed (D or better): ${Math.round(pass / N * 100)}%`);
  console.log(`  average final grade: ${Math.round(sum / Math.max(1, survived))}   middle half: ${pct(.25)}–${pct(.75)}   lowest 10%: under ${pct(.1)}`);
  console.log('  letters: ' + ['A', 'A−', 'B+', 'B', 'B−', 'C+', 'C', 'D', 'F'].map(l => `${l} ${Math.round((letters[l] || 0) / N * 100)}%`).join(' · '));
  console.log(`  rescues used per semester: ${(rescues / N).toFixed(2)}`);
  if (Object.keys(reasons).length) console.log('  why some didn’t finish: ' + Object.entries(reasons).map(([k, v]) => `${k} ${Math.round(v / N * 100)}%`).join(', '));
}
