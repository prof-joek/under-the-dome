// Balance report: plays many semesters with a few "player personas" and prints
// what a designer needs to judge fun: grades, close calls, which actions get
// used, and how much each optional system (jobs, trips, sign-ups, NPCs) is worth.
// Run: node balance.js
const DL = require('./systems.js');
const { Game, STATS, PLACES } = DL;
const TOP = DL.SCORE.ranks[0][0];
const N = +process.argv[2] || 400, ONLY = process.argv[3], STRAT = process.env.STRAT;

function score(s) { let v = 0; for (const k of STATS) { const x = Math.max(1, s[k]); v += k === 'grades' ? 1.6 * Math.log(x) : Math.log(x) + (x < 25 ? -2 : 0); } return v; }
function after(s, fx) { const t = { ...s }; for (const k in fx || {}) t[k] = Math.max(0, Math.min(100, t[k] + fx[k])); return t; }
function options(g) { const o = []; for (const pid in PLACES) for (const a of g.actionsAt(pid)) if (!g.blocked(pid, a)) o.push([pid, a]); return o; }
const KNOWS = 0.6;

// A persona = a planner with preferences.
function persona(opts = {}) {
  return {
    day(o, g) {
      const find = id => { const x = o.find(x => x[1].id === id); return x && [...x, true]; };   // true = planned, don't swap for a chat
      for (const id of [].concat(opts.signup || [])) { if (g.day > 3) break; const s = o.find(x => x[1].signup === id); if (s && !g.commitments.some(c => c.id === id) && !g.did(s[0] + '.' + s[1].id)) return [...s, true]; }
      if (opts.job && !g.job && !g.jobOn() && g.day <= 4) { const j = o.find(x => x[1].job === opts.job); if (j) return [...j, true]; }
      if (opts.project && g.day >= 2 && !g.project && !g.flags.includes(opts.project)) { const p = o.find(x => x[1].project === opts.project); if (p) return [...p, true]; }
      for (const id of opts.shop || []) { const s = o.find(x => x[1].gives === id); if (s && !g.items.includes(id) && g.student.stats.money + s[1].fx.money >= 25) return [...s, true]; }
      // A bucket hunter grabs any unfinished bucket-list activity while its bars are healthy.
      if (opts.hunt) { const want = {'stadium.game':'game','stadium.tailgate':'tailgate','grotto.candle':'candle','basilica.mass':'mass','dorm.signature':'signature','dorm.observer':'observer','dome.tourguide':'tour'}; const S = g.student.stats; const okb = ['happiness','health','social','money'].every(k => S[k] >= 30) && S.energy >= 20; if (okb) { const h = o.find(x => want[x[0]+'.'+x[1].id] && !g.bucketDone.includes(want[x[0]+'.'+x[1].id]) && !(g.blocked && g.blocked(x[0], x[1]))); if (h) return [...h, true]; } }
      if (opts.cram && g.slot === 0) { const S = g.student.stats; if (['happiness', 'health', 'social', 'money'].every(k => S[k] >= opts.cram) && S.energy >= 45) { const c = find('cram'); if (c) return c; } }
      if (opts.casual && g.rng.next() < opts.casual) { const free = o.filter(x => !x[1].signup && !x[1].trip && !x[1].gives); return free[Math.floor(g.rng.next() * free.length)] || o[0]; }
      // A grade grinder studies every slot and only fixes a bar once it is nearly empty.
      if (opts.grind) { const S = g.student.stats, panic = ['happiness', 'health', 'money', 'social'].some(k => S[k] < opts.grind) || S.energy < 15; if (!panic) { const acad = o.filter(x => DL.ACADEMIC.includes(x[0] + '.' + x[1].id)); if (acad.length) return acad.reduce((a, b) => ((g.preview(b[1]).grades || 0) > (g.preview(a[1]).grades || 0) ? b : a)); } }
      if (opts.noStudy) return greedy(o.filter(x => !DL.ACADEMIC.includes(x[0] + '.' + x[1].id)), g) || o[0];
      if (opts.trip && g.day >= opts.tripDay && !g.trips.includes(opts.trip) && g.student.stats.money >= 55 && !g.tripConflict(opts.trip)) { const t = o.find(x => x[1].trip === opts.trip); if (t) return [...t, true]; }
      const ex = g.nextExam, need = ex && g.examNeed(ex), behind = ex && g.studyCount < need && (ex.day - g.day) * 1.5 < need - g.studyCount + 1;
      if (g.slot === 0 && find('class')) return find('class');
      if ((behind || !g.academicToday) && g.slot === 1) return find('group') || find('study') || greedy(o, g);
      // A good student turns spare energy and good moods into extra studying.
      const S = g.student.stats, ok = ['happiness', 'health', 'social', 'money'].every(k => S[k] >= 55) && S.energy >= 40;
      if (ok && !opts.noStudy) { const acad = o.filter(x => DL.ACADEMIC.includes(x[0] + '.' + x[1].id) && x[1].id !== 'cram'); if (acad.length) { const best = acad.filter(x => !g.blocked(x[0], x[1])).sort((p, q) => (g.preview(q[1]).grades + g.preview(q[1]).energy / 4) - (g.preview(p[1]).grades + g.preview(p[1]).energy / 4))[0]; if (best) return [...best, true]; } }
      return greedy(o, g);
    },
    night: g => { if (opts.hunt && g.student.stats.health >= 35 && g.student.stats.energy >= 25) { const ids = g.sleepOptions().map(p => p.id); if (ids.includes('drummers') && !g.bucketDone.includes('drummers')) return 'drummers'; if (ids.includes('snowball') && !g.bucketDone.includes('snow')) return 'snowball'; } let best = 'sleep7', bv = -1e9; for (const p of g.sleepOptions()) { const v = score(after(g.student.stats, p.id === 'sleep9' && !g.needs().health ? { ...p.fx, health: (p.fx.health || 0) + DL.NEGLECT.penalty } : p.fx)); if (v > bv) { bv = v; best = p.id; } } return best; },
    talks: opts.talks ?? 3, casual: opts.casual, tripOffer: opts.tripOffer, tripDay: opts.tripDay, job: opts.job, signups: [].concat(opts.signup || []),
  };
}
// A player who understands the needs rule: covering a need that is still open today is worth the drop it avoids.
function aware(g, fx) { fx = fx || {}; const G = g.student.gained, o = { ...fx }; for (const k of ['social', 'happiness', 'health']) if ((G[k] || 0) < DL.NEEDS[k].min && (G[k] || 0) + (fx[k] || 0) >= DL.NEEDS[k].min) o[k] = (o[k] || 0) + DL.NEGLECT.penalty; return o; }
function greedy(o, g) { let best = null, bv = -1e9; for (const x of o) { if (x[1].signup || x[1].trip) continue; const v = score(after(g.student.stats, aware(g, g.preview(x[1])))); if (v > bv) { bv = v; best = x; } } return best; }
function bestTalk(g, st) {
  let best = null, bv = -1e9;
  for (const p of g.npcsPresent()) {
    if (g.canTalk(p.id, p.spot)) continue;
    const convo = g.talkOptions(p.id);
    if (convo.quiz) {
      const right = convo.choices.find(c => c.correct), wrong = convo.choices.find(c => !c.correct);
      const v = KNOWS * score(after(g.student.stats, right.fx)) + (1 - KNOWS) * score(after(g.student.stats, wrong.fx));
      if (v > bv) { bv = v; best = { id: p.id, spot: p.spot, choice: g.rng.next() < KNOWS ? right.id : wrong.id, v }; }
      continue;
    }
    for (const c of convo.choices) {
      if (c.trip || c.signup || c.actions || g.choiceBlocked(c)) continue;   // offers that take time are activities, not chats
      if (c.job) { if (st.job === c.job && !g.job) return { id: p.id, spot: p.spot, choice: c.id, v: 1e9 }; continue; }
      const v = score(after(g.student.stats, c.fx));
      if (v > bv) { bv = v; best = { id: p.id, spot: p.spot, choice: c.id, v }; }
    }
  }
  return best;
}
function semester(seed, st, usage) {
  const g = new Game({ seed });
  let guard = 0, chats = 0, day = 1, minBar = 100, lowDays = 0, eve = 0, eves = 0;
  while (!g.over && guard++ < 3000) {
    if (g.day !== day) { day = g.day; chats = 0; const m = Math.min(...STATS.filter(k => k !== 'energy').map(k => g.student.stats[k])); minBar = Math.min(minBar, m); if (m < 20) lowDays++; }
    if (g.isNight) {
      eve += g.student.stats.energy; eves++;
      // a sensible student quits the most tiring club when running on empty
      if (g.student.stats.energy < 15 && g.commitments.length > 1) { const c = [...g.commitments].sort((a, b) => ((a.def.daily || Object.values(a.def.schedule || {})[0] || {}).energy || 0) - ((b.def.daily || Object.values(b.def.schedule || {})[0] || {}).energy || 0))[0]; g.drop(c.id); }
      const plan = st.night(g); if (usage) usage['sleep.' + plan] = (usage['sleep.' + plan] || 0) + 1; g.sleep(plan); continue;
    }
    // a story moment: pick the choice that leaves the bars in the best shape
    if (g.currentStory) { const S = g.currentStory; let best = S.choices.find(c => !c.actions) || S.choices[0], bv = -1e9; for (const c of S.choices) { if (c.actions && g.freeActions() < c.actions) continue; const v = score(after(g.student.stats, c.fx)) + (c.study ? 0.15 * c.study : 0); if (v > bv) { bv = v; best = c; } } g.chooseStory(best.id); continue; }
    const o = options(g);
    // A trip a professor offers (Wendy Angst's consulting trip): go talk to her for it when the time is right.
    if (st.tripOffer && g.day >= st.tripDay && !g.trips.includes(st.tripOffer) && !g.tripConflict(st.tripOffer)) {
      const p = g.npcsPresent().find(p => !g.canTalk(p.id, p.spot) && g.talkOptions(p.id).choices.some(c => c.trip === st.tripOffer));
      if (p && g.talk(p.id, g.talkOptions(p.id).choices.find(c => c.trip === st.tripOffer).id, p.spot).ok) continue;
    }
    // A sign-up a professor offers (AIM from Reed, UBAC from Joe Ke): go talk to them for it.
    if (!g.isNight && g.day <= 6) {
      let joined = false;
      for (const p of g.npcsPresent()) {
        if (g.canTalk(p.id, p.spot)) continue;
        const c = g.talkOptions(p.id).choices.find(c => ((c.signup && st.signups.includes(c.signup)) || (c.project && st.signups.includes(c.project))) && !g.choiceBlocked(c));
        if (c) { g.talk(p.id, c.id, p.spot); joined = true; break; }
      }
      if (joined) continue;
    }
    const t = st.talks && chats < st.talks ? bestTalk(g, st) : null;
    if (!o.length && !t) { g.slot = DL.NIGHT; continue; }
    const act = o.length ? st.day(o, g) : null;
    if (!act && !t) { g.slot = DL.NIGHT; continue; }
    const actScore = act ? score(after(g.student.stats, g.preview(act[1]))) : -1e9;
    // chats use no time slot: say hi whenever it helps (up to the persona's daily chat habit)
    if (t && (!act || t.v > score(g.student.stats))) { g.talk(t.id, t.choice, t.spot); chats++; if (usage) usage['talk ' + t.id] = (usage['talk ' + t.id] || 0) + 1; continue; }
    if (usage) usage[act[0] + '.' + act[1].id] = (usage[act[0] + '.' + act[1].id] || 0) + 1;
    g.act(act[0], act[1].id);
  }
  const r = g.report();
  return { ...r, minBar, lowDays, observer: g.did('dorm.observer'), skipped: g.log.filter(e => /too tired to go/.test(e.text)).length, collapses: g.log.filter(e => /collapse/i.test(e.text)).length, final: { ...g.student.stats, energy: eve / Math.max(1, eves) } };
}
const PERSONAS = {
  'casual (40% random moves)': persona({ casual: .4, talks: 2 }),
  'casual (25% random moves)': persona({ casual: .25, talks: 2 }),
  'planner': persona(),
  'planner, no NPCs': persona({ talks: 0 }),
  'planner, 2 chats': persona({ talks: 2 }),
  'grade grinder (fixes bars at 10)': persona({ grind: 10, talks: 2 }),
  'grade grinder (fixes bars at 20)': persona({ grind: 20, talks: 2 }),
  '+ Fighting Irish Media': persona({ job: 'media' }),
  '+ SIBC': persona({ signup: 'sibc' }),
  '+ varsity practice': persona({ signup: 'varsity' }),
  '+ football walk-on': persona({ signup: 'walkon' }),
  '+ marching band': persona({ signup: 'band' }),
  '+ fundraiser': persona({ project: 'fundraiser' }),
  '+ CPA study (day 1-3)': persona({ signup: 'cpa' }),
  '+ Joe’s AI challenge': persona({ signup: 'applyai' }),
  '+ Maximizing Mendoza': persona({ signup: 'maxmendoza' }),
  '+ job, then prep book': persona({ job: 'media', shop: ['prepbook'] }),
  '+ UBAC': persona({ signup: 'ubac' }),
  'involved: varsity+UBAC+job': persona({ signup: ['varsity', 'ubac'], job: 'media' }),
  'all in: 4 clubs + job': persona({ signup: ['walkon', 'band', 'sibc', 'ubac'], job: 'media' }),
  'involved, never studies': persona({ signup: ['varsity', 'ubac'], job: 'media', noStudy: true }),
  '+ Chicago day 6': persona({ trip: 'chicago', tripDay: 6 }),
  '+ home day 7': persona({ trip: 'home', tripDay: 7 }),
  '+ consulting day 5': persona({ tripOffer: 'consulting', tripDay: 5 }),
  // Players who chase the score: they tick off bucket-list items whenever they can.
  'bucket hunter': persona({ hunt: true, shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
  'bucket hunter + band, fundraiser': persona({ hunt: true, signup: 'band', project: 'fundraiser', shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
};
const STRATS = {
  'planner': persona(),
  'bucket hunter': persona({ hunt: true, shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
  'crammer (cram when bars >= 40)': persona({ cram: 40 }),
  'crammer (cram when bars >= 60)': persona({ cram: 60 }),
  'planner + AI challenge': persona({ signup: 'applyai' }),
  'planner + AI challenge + UBAC': persona({ signup: ['applyai', 'ubac'] }),
  'hunter + AI challenge': persona({ hunt: true, signup: 'applyai', shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
  'hunter + UBAC': persona({ hunt: true, signup: 'ubac', shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
  'hunter + AI challenge, 4 chats': persona({ hunt: true, signup: 'applyai', shop: ['shirt'], trip: 'chicago', tripDay: 6, talks: 4 }),
  'hunter + AI challenge + cram at 60': persona({ hunt: true, signup: 'applyai', shop: ['shirt'], trip: 'chicago', tripDay: 6, cram: 60 }),
  'hunter, no Chicago, + AI challenge': persona({ hunt: true, signup: 'applyai', shop: ['shirt'] }),
  'hunter + walk-on': persona({ hunt: true, signup: 'walkon', shop: ['shirt'], trip: 'chicago', tripDay: 6 }),
};

const usage = {}, places = {};
console.log(`${N} semesters each`);
console.log('persona'.padEnd(24) + 'survive'.padStart(8) + 'grade'.padStart(7) + '  A-range'.padStart(9) + ' close call'.padStart(11) + '  bedtime energy · final happy/health/money/social · min bar · score');
const LIST = STRAT ? STRATS : PERSONAS;
for (const name in LIST) { if (ONLY && !name.includes(ONLY)) continue; const why = {};
  let hon = 0, s = 0, gsum = 0, aR = 0, close = 0, mins = 0, sc = 0, bk = 0, obs = 0, col = 0, pass = 0, top = 0; const fin = {}; STATS.forEach(k => fin[k] = 0);
  for (let seed = 1; seed <= N; seed++) {
    const r = semester(seed, LIST[name], name === 'planner' ? usage : (places[name] = places[name] || {}));
    if (r.survived) { s++; gsum += r.grades; if (r.grades >= 88) aR++; STATS.forEach(k => fin[k] += r.final[k]); }
    if (r.survived && r.grades >= 55) pass++; if (r.honors) hon++; if (r.score.total >= TOP) top++;
    mins += r.minBar; sc += r.score.total; bk += r.bucket; obs += r.observer ? 1 : 0; col += r.collapses; if (r.minBar < 15) close++; if (!r.survived) why[r.reason] = (why[r.reason] || 0) + 1;
  }
  console.log(name.padEnd(24) + (Math.round(s / N * 100) + '%').padStart(8) + String(s ? Math.round(gsum / s) : '-').padStart(7) + (Math.round(aR / N * 100) + '%').padStart(9) + (Math.round(close / N * 100) + '%').padStart(11) + '  ' + ['energy', 'happiness', 'health', 'money', 'social'].map(k => s ? Math.round(fin[k] / s) : '-').join('/') + '  ' + Math.round(mins / N) + '  ' + Math.round(sc / N) + `  pass ${Math.round(pass / N * 100)}% · honors ${Math.round(hon / N * 100)}% · ${DL.SCORE.ranks[0][1]} ${Math.round(top / N * 100)}% · bucket ${(bk / N).toFixed(1)} · Observer ${Math.round(obs / N * 100)}% · collapses ${(col / N).toFixed(2)}`);
  for (const w in why) console.log('    out: ' + w + ' ×' + why[w]);
}
const tot = Object.values(usage).reduce((a, b) => a + b, 0);
console.log('\nWhat the planner spends its time on:');
console.log(Object.entries(usage).sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k.padEnd(22)} ${(v / tot * 100).toFixed(1)}%`).join('\n'));
const never = []; for (const pid in PLACES) for (const a of PLACES[pid].actions || []) if (!a.signup && !a.trip && !usage[pid + '.' + a.id]) never.push(pid + '.' + a.id);
console.log('\nNever chosen: ' + never.join(', '));

// Where people spend their time, by place (talks count where the person stands).
const byPlace = u => { const o = {}; let t = 0; for (const k in u) { const p = k.startsWith('talk ') ? 'talk' : k.split('.')[0]; o[p] = (o[p] || 0) + u[k]; t += u[k]; } return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${Math.round(n / t * 100)}%`).join(', '); };
console.log('\nPlaces, planner: ' + byPlace(usage));
for (const n of ['involved: varsity+UBAC+job', 'all in: 4 clubs + job']) if (places[n]) console.log(`Places, ${n}: ` + byPlace(places[n]));
