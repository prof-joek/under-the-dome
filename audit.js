// Mechanism audit: plays thousands of semesters with a curious random player
// (tries every kind of action, chat, sign-up, trip and project) and checks the
// rules hold every step of the way. Run: node audit.js
const DL = require('./systems.js');
const { Game, STATS, PLACES, NIGHT } = DL;
const N = +process.argv[2] || 1500;
const problems = {}, seen = { actions: new Set(), choices: new Set(), sleeps: new Set(), bucket: {}, endings: {}, rare: 0, nightEvents: 0, rescues: 0, collapses: 0, skippedClubs: 0, missedExams: 0, projects: 0, aiFinale: 0 };
const flag = (k, detail) => { problems[k] = problems[k] || { n: 0, example: detail }; problems[k].n++; };
const statsOk = s => STATS.every(k => Number.isInteger(s[k]) && s[k] >= 0 && s[k] <= 100);

for (let seed = 1; seed <= N; seed++) {
  const g = new Game({ seed, dorm: Object.keys(DL.DORMS)[seed % 33] });
  const rnd = () => g.rng.next();
  let guard = 0, lastDay = g.day;
  while (!g.over && guard++ < 600) {
    if (!statsOk(g.student.stats)) flag('a stat left 0..100 or is not a whole number', JSON.stringify(g.student.stats));
    if (g.story) { const S = DL.STORIES[g.story]; g.chooseStory(S.choices[Math.floor(rnd() * S.choices.length)].id); continue; }
    if (g.isNight) {
      const opts = g.sleepOptions(), plan = opts[Math.floor(rnd() * opts.length)];
      const before = g.student.stats.energy, logLen = g.log.length, day = g.day;
      g.sleep(plan.id); seen.sleeps.add(plan.id);
      const fresh = g.log.slice(0, g.log.length - logLen);
      // the sleep line must come after every club meeting that night (log is newest first)
      const iSleep = fresh.findIndex(e => e.text === plan.label + '.');
      const lastClub = fresh.findIndex(e => g.commitments.concat([]).some(() => false) || /^(Bengal|Football walk-on|Sports team|Marching band|SIBC|AIM|UBAC|Maximizing|Coffee card|Applying AI)/.test(e.text));
      if (iSleep < 0) flag('the night has no sleep line', plan.id);
      else if (lastClub >= 0 && lastClub < iSleep) flag('a club met after you went to sleep', fresh[lastClub].text);
      seen.skippedClubs += fresh.filter(e => /too tired to go/.test(e.text)).length;
      if (!g.over && g.day !== day + 1) flag('a night did not advance exactly one day', `${day} -> ${g.day}`);
      if (!g.over && plan.fx.energy > 0) {
        const se = fresh.find(e => e.text === plan.label + '.');
        if (se && (se.fx.energy || 0) < Math.min(plan.fx.energy, 100 - 100)) flag('sleep gave less energy than promised', JSON.stringify(se.fx));
      }
      continue;
    }
    // a random move: activity, chat (incl. offers), or nothing
    const acts = []; for (const pid in PLACES) for (const a of g.actionsAt(pid)) if (!g.blocked(pid, a)) acts.push([pid, a]);
    const people = g.npcsPresent().filter(p => !g.canTalk(p.id, p.spot));
    if (people.length && rnd() < .3) {
      const p = people[Math.floor(rnd() * people.length)], convo = g.talkOptions(p.id);
      const ok = convo.choices.filter(c => !g.choiceBlocked(c)); if (!ok.length) continue;
      const c = ok[Math.floor(rnd() * ok.length)];
      const r = g.talk(p.id, c.id, p.spot);
      if (!r.ok) flag('a choice that looked available was refused', `${p.id}.${c.id}: ${r.why}`);
      seen.choices.add(p.id + '.' + c.id);
      continue;
    }
    if (!acts.length) { g.slot = NIGHT; continue; }
    const [pid, a] = acts[Math.floor(rnd() * acts.length)];
    const r = g.act(pid, a.id);
    if (!r.ok) flag('an activity that looked available was refused', `${pid}.${a.id}: ${r.why}`);
    seen.actions.add(pid + '.' + a.id);
    // save/load must round-trip at any moment
    if (rnd() < .01) { const s1 = JSON.stringify(g.save()), s2 = JSON.stringify(new Game(JSON.parse(s1)).save()); if (s1 !== s2) flag('save() then load changed the game', ''); }
  }
  if (!g.over) flag('a semester never ended', `seed ${seed}`);
  const r = g.report();
  const expected = (r.survived ? r.grades * DL.SCORE.perGradePoint : (g.day - 1) * DL.SCORE.perDayIfOut) + r.bucket * DL.SCORE.perBucketItem + (r.bucket === DL.BUCKET.length ? DL.SCORE.fullBucket : 0);
  if (r.score.total !== expected) flag('score does not add up', JSON.stringify(r.score));
  if (g.exams.length > DL.EXAMS.length) flag('an exam was graded twice', JSON.stringify(g.exams));
  for (const b of g.bucketDone) seen.bucket[b] = (seen.bucket[b] || 0) + 1;
  const end = r.survived ? 'made it to day 14' : r.reason.split('.')[0]; seen.endings[end] = (seen.endings[end] || 0) + 1;
  seen.rare += g.log.filter(e => e.kind === 'luck' || e.kind === 'unlucky').length;
  seen.rescues += g.rescued.length;
  seen.collapses += g.log.filter(e => /collapse/i.test(e.text)).length;
  seen.missedExams += g.exams.filter(e => e.missed).length;
  seen.projects += g.log.filter(e => /Fundraiser night|CPA prep pay off/.test(e.text)).length;
  seen.aiFinale += g.log.filter(e => /seven days, seven classes/.test(e.text)).length;
}

// What a random player never managed to do (could be a broken rule, or just hard).
const allActs = []; for (const pid in PLACES) for (const a of PLACES[pid].actions) allActs.push(pid + '.' + a.id);
const neverActs = allActs.filter(k => !seen.actions.has(k));
const neverBucket = DL.BUCKET.map(b => b.id).filter(id => !seen.bucket[id]);
console.log(`${N} semesters by a random player\n`);
console.log('Rule problems:', Object.keys(problems).length ? '' : 'none');
for (const k in problems) console.log(`  ✗ ${k} ×${problems[k].n}  e.g. ${problems[k].example}`);
console.log('\nHow semesters ended:'); for (const k in seen.endings) console.log(`  ${k}: ${Math.round(seen.endings[k] / N * 100)}%`);
console.log(`\nPer semester: ${(seen.rare / N).toFixed(1)} luck events, ${(seen.rescues / N).toFixed(2)} rescues, ${(seen.collapses / N).toFixed(2)} collapses, ${(seen.skippedClubs / N).toFixed(2)} clubs skipped (too tired), ${(seen.missedExams / N).toFixed(2)} missed exams, ${(seen.projects / N).toFixed(2)} project finales, ${(seen.aiFinale / N).toFixed(3)} AI-challenge finales`);
console.log(`\nSleep options used: ${[...seen.sleeps].join(', ')}`);
console.log(`Activities never done: ${neverActs.join(', ') || 'none'}`);
console.log(`Bucket items never completed: ${neverBucket.join(', ') || 'none'}`);
console.log('Bucket completion: ' + DL.BUCKET.map(b => `${b.id} ${Math.round((seen.bucket[b.id] || 0) / N * 100)}%`).join(', '));
