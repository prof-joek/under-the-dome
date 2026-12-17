// Under the Dome: Domer Simulator: class leaderboard.
// A Google Apps Script web app. Every finished semester is one row in the sheet below.
//   POST {name, score, ...}  -> adds a row (after checking the score adds up)
//   GET  ?n=10               -> each player's best semester, highest first
// Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.

const SHEET_ID = '10Q9o7aN7HMrDH7-65AbXbv-TpFKcMJPB0ft7W-586d8';
const HEADERS = ['Time', 'Name', 'Score', 'Grade', 'Bucket items', 'Lasted all 14 days', 'Days', 'Rank', 'Hall', 'Avatar', 'Version'];
const COL = Object.fromEntries(HEADERS.map((h, i) => [h, i]));

function sheet_() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold'); }
  return sh;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
const int_ = v => Math.round(Number(v));
const text_ = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

// Same rule as the game: grade x 10 if you lasted, else 10 per day; 25 per bucket item; 100 for all 20.
function expectedScore_(d) {
  return (d.survived ? d.grade * 10 : d.days * 10) + d.bucket * 25 + (d.bucket === 20 ? 100 : 0);
}

function doPost(e) {
  try {
    const raw = JSON.parse(e.postData.contents);
    const d = {
      name: text_(raw.name, 20).replace(/[^\p{L}\p{N} ._'-]/gu, ''),
      score: int_(raw.score), grade: int_(raw.grade), bucket: int_(raw.bucket),
      survived: raw.survived === true, days: int_(raw.days),
      rank: text_(raw.rank, 20), hall: text_(raw.hall, 20), version: text_(raw.version, 20),
      look: raw.look && typeof raw.look === 'object' ? raw.look : {},
    };
    if (!d.name) return json_({ ok: false, error: 'Please enter a name.' });
    if (!(d.grade >= 0 && d.grade <= 100 && d.bucket >= 0 && d.bucket <= 20 && d.days >= 0 && d.days <= 14)) return json_({ ok: false, error: 'Out of range.' });
    if (d.score !== expectedScore_(d)) return json_({ ok: false, error: 'Score does not add up.' });
    const look = {};
    for (const k of ['shirt', 'hair', 'skin', 'pants', 'hatColor', 'pack']) if (Number.isInteger(raw.look && raw.look[k])) look[k] = raw.look[k] & 0xffffff;
    if (d.look.long) look.long = 1;
    if (d.look.glasses) look.glasses = 1;
    if (d.look.shades) look.shades = 1;
    // style choices: only names from the game's own lists are kept
    const pick = (k, ok) => { if (ok.indexOf(raw.look && raw.look[k]) >= 0) look[k] = raw.look[k]; };
    pick('hs', ['short', 'long', 'bob', 'bun', 'pony', 'curly', 'buzz']); pick('bottom', ['pants', 'shorts', 'skirt']); pick('hat', ['none', 'cap', 'beanie', 'bucket']);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow([new Date(), d.name, d.score, d.grade, d.bucket, d.survived ? 'yes' : 'no', d.days, d.rank, d.hall, JSON.stringify(look), d.version]);
    } finally { lock.releaseLock(); }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  const n = Math.max(1, Math.min(50, int_((e && e.parameter && e.parameter.n) || 10)));
  const rows = sheet_().getDataRange().getValues().slice(1).filter(r => r[COL.Name] !== '');
  const best = {};
  for (const r of rows) {
    const key = String(r[COL.Name]).toLowerCase();
    if (!best[key] || r[COL.Score] > best[key][COL.Score]) best[key] = r;
  }
  const top = Object.values(best)
    .sort((a, b) => b[COL.Score] - a[COL.Score] || new Date(a[COL.Time]) - new Date(b[COL.Time]))
    .slice(0, n)
    .map(r => {
      let look = {};
      try { look = JSON.parse(r[COL.Avatar] || '{}'); } catch (err) {}
      return { name: r[COL.Name], score: r[COL.Score], grade: r[COL.Grade], bucket: r[COL['Bucket items']], survived: r[COL['Lasted all 14 days']] === 'yes', rank: r[COL.Rank], hall: r[COL.Hall], look, when: new Date(r[COL.Time]).toISOString() };
    });
  return json_({ ok: true, top, players: Object.keys(best).length, semesters: rows.length });
}
