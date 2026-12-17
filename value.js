// Action value report: plays semesters, and at every daytime moment scores every
// activity and every chat choice on offer by how much it would improve the bars
// (the same "how good is this state" score balance.js uses). Shows which choices
// are the strongest (overpowered?) and which are rarely worth it (underused?).
// Run: node value.js [semesters]
const DL = require('./systems.js');
const { Game, STATS, PLACES } = DL;
const N = +process.argv[2] || 200;
function score(s) { let v = 0; for (const k of STATS) { const x = Math.max(1, s[k]); v += k === 'grades' ? 1.6 * Math.log(x) : Math.log(x) + (x < 25 ? -2 : 0); } return v; }
function after(s, fx) { const t = { ...s }; for (const k in fx || {}) t[k] = Math.max(0, Math.min(100, t[k] + fx[k])); return t; }
// Plain "points": every bar point counts 1, grades 1.5 (they are also your score), money and energy 0.5 (easier to get back).
const W = { grades: 1.5, money: 0.5, energy: 0.5 };
const pts = fx => Object.entries(fx || {}).reduce((s, [k, v]) => s + v * (W[k] ?? 1), 0);
const R = {};
function rec(key, gain, p, best, slot) { const r = R[key] = R[key] || { n: 0, gain: 0, best: 0, pts: 0, slot }; r.n++; r.gain += gain; r.pts += p; if (best) r.best++; }
for (let seed = 1; seed <= N; seed++) {
  const g = new Game({ seed }); let guard = 0;
  while (!g.over && guard++ < 3000) {
    if (g.isNight) { g.sleep('sleep7'); continue; }
    const S = g.student.stats, base = score(S), opts = [];
    for (const pid in PLACES) for (const a of g.actionsAt(pid)) {
      if (a.signup || a.trip || a.gives || a.project || a.special || !a.fx || g.blocked(pid, a)) continue;
      const fx = g.preview(a); opts.push({ key: pid + '.' + a.id, gain: score(after(S, fx)) - base, p: pts(fx), slot: !a.quick, fx, pid, id: a.id });
    }
    for (const p of g.npcsPresent()) { if (g.canTalk(p.id, p.spot)) continue; const c = g.talkOptions(p.id);
      for (const ch of c.choices) { if (!ch.fx || ch.job || ch.signup || ch.trip || ch.project || g.choiceBlocked(ch)) continue; if (c.quiz && !ch.correct) continue;
        opts.push({ key: 'talk ' + p.id + (c.quiz ? ' (quiz, right)' : ''), gain: score(after(S, ch.fx)) - base, p: pts(ch.fx), slot: !!ch.slot, talk: true }); } }
    const slotOpts = opts.filter(o => o.slot), top = slotOpts.reduce((m, o) => Math.max(m, o.gain), -1e9);
    const seen = new Set(); for (const o of opts) { if (seen.has(o.key)) continue; seen.add(o.key); rec(o.key, o.gain, o.p, o.slot && o.gain === top, o.slot); }
    // play on: a mix of sensible and random so we visit many kinds of states
    const pick = g.rng.next() < 0.5 ? slotOpts.find(o => o.gain === top) : slotOpts[Math.floor(g.rng.next() * slotOpts.length)];
    if (!pick) { g.slot = DL.NIGHT; continue; }
    if (g.slot === 0 && g.rng.next() < 0.7 && !g.blocked('mendoza', PLACES.mendoza.actions[0])) g.act('mendoza', 'class'); else g.act(pick.pid, pick.id);
  }
}
const rows = Object.entries(R).map(([k, r]) => ({ k, n: r.n, gain: r.gain / r.n * 100, best: r.best / r.n * 100, pts: r.pts / r.n, slot: r.slot }));
const fmt = r => `  ${r.k.padEnd(34)} value ${r.gain.toFixed(1).padStart(5)}   points ${r.pts.toFixed(1).padStart(5)}${r.slot ? `   best pick ${r.best.toFixed(0).padStart(3)}% of the time` : '   (no time slot)'}`;
console.log(`${N} semesters. "value" = how much it raises the overall state (x100), averaged over every moment it was available.\n`);
console.log('Activities that take a time slot, strongest first:');
console.log(rows.filter(r => r.slot && !r.k.startsWith('talk')).sort((a, b) => b.gain - a.gain).map(fmt).join('\n'));
console.log('\nFree (no time slot): quick buys and chats, strongest first:');
console.log(rows.filter(r => !r.slot || r.k.startsWith('talk')).sort((a, b) => b.gain - a.gain).slice(0, 40).map(fmt).join('\n'));
