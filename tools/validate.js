#!/usr/bin/env node
/* Content and generator checks for Panthers Help Panthers. Run: node tools/validate.js [build folder]
   (no folder = this repository; give a branded build folder to check its brand pack too)
   Loads the same data files the game loads (order taken from index.html) in a sandbox, then checks
   references, sensitivity, text limits, placeholders, Paw coverage and the seeded story generator. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !s.endsWith('app.js'));
const ctx = { console }; ctx.window = ctx; ctx.crypto = require('crypto').webcrypto;
vm.createContext(ctx);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
const PC = ctx.PC, db = PC.db, ST = PC.story;
const ST_FILL = (t, id, mood) => ST.fill(t, { id, mood });

const errors = [], warns = [];
const err = (m) => errors.push(m), warn = (m) => warns.push(m);
const LIMIT = { line: 230, option: 95, question: 60, hook: 90, step: 110 };
const SPEAKERS = new Set(['guide', 'narrator', 'you', ...Object.keys(db.chars)]);
const MOODS = new Set(db.config.moods);
const SCENES = new Set(fs.readdirSync(path.join(root, 'art/scenes')).filter(f => f.endsWith('_wide.webp')).map(f => f.replace('_wide.webp', '')));
// every portrait, scene and emblem the game can ask for must exist
for (const c of Object.keys(db.chars)) for (const m of MOODS) { const f = path.join(root, ST_FILL(db.config.portraitPath, c, m)); if (db.config.portraits && !fs.existsSync(f)) errors.push('Missing portrait ' + f); }
for (const s of SCENES) if (!fs.existsSync(path.join(root, 'art/scenes', s + '_tall.webp'))) errors.push('Missing tall scene ' + s);
for (const id of db.clawOrder) if (!fs.existsSync(path.join(root, 'art/icons', id + '.webp'))) errors.push('Missing emblem ' + id);
const today = new Date().toISOString().slice(0, 10);

// ---- Paws, characters ----
if (db.clawOrder.length !== 5) err('Expected 5 Paws, found ' + db.clawOrder.length);
for (const c of Object.values(db.claws)) {
  for (const k of ['name', 'emoji', 'motto', 'principle', 'outcome', 'discuss']) if (!c[k]) err(`Paw ${c.id}: missing ${k}`);
  if (!c.reflect || c.reflect.opts.length < 2 || c.reflect.opts.length > 4) err(`Paw ${c.id}: reflect needs 2-4 options`);
}
const chars = Object.values(db.chars);
if (chars.length !== 8) err('Expected 8 characters, found ' + chars.length);
const she = chars.filter(c => c.pron.sub === 'she').length, he = chars.filter(c => c.pron.sub === 'he').length;
if (she !== 4 || he !== 4) err(`Roster must be four women and four men (found ${she} she, ${he} he)`);
for (const c of chars) {
  for (const k of ['name', 'short', 'emoji', 'goal', 'strengths', 'interests', 'handoff']) if (!c[k] || (Array.isArray(c[k]) && !c[k].length)) err(`Character ${c.id}: missing ${k}`);
  for (const v of ['{next}', '{hook}', '{nobj}']) if (!String(c.handoff).includes(v)) err(`Character ${c.id}: handoff lacks ${v}`);
}

// ---- resources, research ----
for (const r of Object.values(db.resources)) {
  for (const k of ['name', 'unit', 'blurb', 'url', 'verified', 'status', 'review']) if (!r[k]) err(`Resource ${r.id}: missing ${k}`);
  if (!/^https:\/\//.test(r.url)) err(`Resource ${r.id}: URL must be https`);
  if (r.reviewBy && today > r.reviewBy) warn(`Resource ${r.id}: past its review date (${r.reviewBy}); re-verify the link`);
  if (/\b\d{3}[-.)\s]\d{3}[-.]\d{4}\b/.test(r.blurb)) err(`Resource ${r.id}: blurb contains a phone number`);
  if (/\b\d{1,2}(:\d{2})?\s?(a\.m\.|p\.m\.)/i.test(r.blurb)) err(`Resource ${r.id}: blurb contains hours`);
}
for (const s of Object.values(db.research)) {
  for (const k of ['title', 'finding', 'limits', 'use']) if (!s[k]) err(`Source ${s.id}: missing ${k}`);
  if (s.kind !== 'hypothesis' && !s.ama) err(`Source ${s.id}: missing AMA citation`);
  if (s.kind !== 'hypothesis' && !s.url && !s.isbn) err(`Source ${s.id}: needs a DOI/URL or ISBN`);
}

// ---- scenarios ----
const used = { res: new Set(), src: new Set(), chars: new Set() };
function checkBeat(b, where, sc) {
  if (!SPEAKERS.has(b.s)) err(`${where}: unknown speaker "${b.s}"`);
  if (!b.t) err(`${where}: empty line`);
  if (b.t && b.t.length > LIMIT.line) err(`${where}: line is ${b.t.length} chars (max ${LIMIT.line})`);
  if (b.m && !MOODS.has(b.m)) err(`${where}: unknown mood "${b.m}"`);
  if (db.chars[b.s] && b.s !== sc.who) err(`${where}: ${b.s} speaks in ${sc.who}'s scenario`);
  for (const id of [].concat(b.res || [])) { used.res.add(id); const r = db.resources[id]; if (!r) err(`${where}: unknown resource ${id}`); else if (r.status !== 'verified') err(`${where}: unverified resource ${id}`); }
  for (const id of [].concat(b.src || [])) { used.src.add(id); if (!db.research[id]) err(`${where}: unknown source ${id}`); }
  const vars = (b.t || '').match(/\{(\w+)\}/g) || [];
  for (const v of vars) if (!['{ref}'].includes(v)) err(`${where}: unexpected placeholder ${v}`);
  if (/\b\d{3}[-.)\s]\d{3}[-.]\d{4}\b/.test(b.t || '')) err(`${where}: phone number in dialogue`);
  if (/\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/.test(b.t || '')) err(`${where}: a specific date in dialogue`);
  if (/\$\d/.test(b.t || '')) warn(`${where}: dollar amount in dialogue; make sure it isn't institutional`);
}
const byClaw = {};
for (const sc of Object.values(db.scenarios)) {
  const W = `Scenario ${sc.id}`;
  if (!db.claws[sc.claw]) err(`${W}: unknown claw ${sc.claw}`);
  if (!db.chars[sc.who]) err(`${W}: unknown character ${sc.who}`); else used.chars.add(sc.who);
  if (!['standard', 'elevated', 'sensitive'].includes(sc.level)) err(`${W}: bad level ${sc.level}`);
  if (sc.level !== 'standard' && sc.approved !== true) warn(`${W}: ${sc.level} scenario is unapproved, so it is excluded from play`);
  if (sc.level === 'standard') (byClaw[sc.claw] = byClaw[sc.claw] || []).push(sc.id);
  for (const k of ['title', 'topic', 'hook']) if (!sc[k]) err(`${W}: missing ${k}`);
  if (sc.hook && sc.hook.length > LIMIT.hook) err(`${W}: hook is too long`);
  if (!sc.meet || !sc.meet.t.includes('{ref}')) err(`${W}: meet line must use {ref}`);
  sc.intro.forEach((b, i) => checkBeat(b, `${W} intro[${i}]`, sc));
  if (sc.meet) checkBeat(sc.meet, `${W} meet`, sc);
  const qs = sc.ask.qs, qids = new Set(qs.map(q => q.id));
  if (qs.length < 2 || qs.length > 4) err(`${W}: needs 2-4 questions`);
  if ((sc.ask.min || 2) > qs.length) err(`${W}: min questions exceeds questions`);
  for (const q of qs) {
    if (q.q.length > LIMIT.question) err(`${W} q ${q.id}: question is ${q.q.length} chars (max ${LIMIT.question})`);
    if (!q.note) err(`${W} q ${q.id}: missing note`);
    q.a.forEach((b, i) => checkBeat(b, `${W} q ${q.id}[${i}]`, sc));
  }
  const opts = sc.advise.opts;
  if (opts.length < 3 || opts.length > 4) err(`${W}: needs 3-4 suggestions`);
  const best = opts.filter(o => o.fit === 'best');
  if (best.length < 2) err(`${W}: needs two defensible best suggestions (found ${best.length})`);
  if (!best.some(o => !o.needs)) err(`${W}: at least one best suggestion must not depend on questions asked`);
  if (!opts.some(o => o.fit !== 'best')) err(`${W}: needs at least one suggestion that the guide corrects`);
  for (const o of opts) {
    const OW = `${W} opt ${o.id}`;
    if (!['best', 'partial', 'miss'].includes(o.fit)) err(`${OW}: bad fit ${o.fit}`);
    if (o.t.length > LIMIT.option) err(`${OW}: text is ${o.t.length} chars (max ${LIMIT.option})`);
    for (const n of [].concat(o.needs || [])) if (!qids.has(n)) err(`${OW}: needs unknown question ${n}`);
    if (!o.r || !o.r.length || !o.g || !o.g.length) err(`${OW}: needs a reply and guide feedback`);
    [...(o.r || []), ...(o.g || []), ...(o.then || [])].forEach((b, i) => checkBeat(b, `${OW}[${i}]`, sc));
    if (o.fit === 'best') { if (!o.then || !o.then.length) err(`${OW}: best option needs a resolution`); if (!o.step) err(`${OW}: best option needs a step`); if (o.step && o.step.length > LIMIT.step) err(`${OW}: step too long`); }
    if (!(o.g || []).some(b => b.s === 'guide')) err(`${OW}: guide must respond`);
  }
  (sc.after || []).forEach((b, i) => checkBeat(b, `${W} after[${i}]`, sc));
  if (!sc.res || !sc.res.length || sc.res.length > 3) err(`${W}: list 1-3 resources`);
  if (!SCENES.has(sc.scene)) err(`${W}: scene must be one of ${[...SCENES].join(', ')}`);
  for (const id of sc.res || []) { used.res.add(id); if (!db.resources[id] || db.resources[id].status !== 'verified') err(`${W}: resource ${id} missing or unverified`); }
}
for (const id of db.clawOrder) if (!(byClaw[id] || []).length) err(`Paw ${id} has no standard scenario`); else if (byClaw[id].length < 2) warn(`Paw ${id} has only one scenario`);
for (const c of chars) if (!used.chars.has(c.id)) err(`Character ${c.id} has no scenario`);
for (const id of Object.keys(db.research)) if (!used.src.has(id) && db.research[id].kind !== 'hypothesis') warn(`Source ${id} is not cited in any scenario`);

// ---- generator ----
const combos = ST.combos({});
if (!combos.length) err('Generator: no valid cast');
const seen = new Set(), primaries = {};
for (let seed = 1; seed <= 5000; seed++) {
  const p = ST.plan(seed, {}), p2 = ST.plan(seed, {});
  if (JSON.stringify(p) !== JSON.stringify(p2)) { err('Generator: not deterministic for seed ' + seed); break; }
  const scs = p.ids.map(id => db.scenarios[id]);
  if (scs.length !== 5) err('Generator: plan length ' + scs.length);
  if (new Set(scs.map(s => s.claw)).size !== 5) err('Generator: duplicate Paw for seed ' + seed);
  if (new Set(scs.map(s => s.who)).size !== 5) err('Generator: repeated character for seed ' + seed);
  seen.add([...p.ids].sort().join('|'));
  primaries[scs[0].who] = (primaries[scs[0].who] || 0) + 1;
}
if (seen.size !== combos.length) err(`Generator: reached ${seen.size} of ${combos.length} casts in 5000 seeds`);
for (const c of chars) if (!primaries[c.id]) err(`Generator: ${c.id} never appears as the primary friend`);
for (const clawId of db.clawOrder) for (const sc of Object.values(db.scenarios).filter(s => s.claw === clawId)) {
  if (ST.single(clawId, 1, sc.who, {}) !== sc.id) err(`Standalone link for ${clawId}/${sc.who} does not pick ${sc.id}`);
}
// sensitive gating: a fake unapproved sensitive scenario must never be planned
db.scenarios.__probe = { id: '__probe', claw: 'learning', who: 'tuan', level: 'sensitive', approved: false, advise: { opts: [] } };
if (ST.combos({ sensitive: true }).some(c => c.includes('__probe'))) err('Sensitive gating: unapproved scenario reachable');
delete db.scenarios.__probe;

// replay variety: with the last 4 openers avoided, 5 new stories in a row open with 5 different friends
{ let ok = 0; const trials = 200;
  for (let t = 0; t < trials; t++) {
    const r = ST.rng(1000 + t), seedFn = () => (r() * 4294967296) >>> 0, recent = [], openers = [];
    for (let k = 0; k < 5; k++) { const w = db.scenarios[ST.freshPlan({}, recent, seedFn).ids[0]].who; openers.push(w); recent.unshift(w); recent.splice(4); }
    if (new Set(openers).size === 5) ok++;
  }
  if (ok < trials) err(`Replay variety: only ${ok} of ${trials} runs of 5 stories had 5 different openers`);
  if (ST.plan(12345, {}).ids.join() !== ST.plan(12345, {}).ids.join()) err('Story codes must replay exactly');
}
// brand pack (branded builds only): notice, guide art and names must be present
const brand = db.brand;
if (brand) {
  if (!brand.notice || !/not cleared for distribution/i.test(brand.notice)) err('Brand pack: notice must say it is not cleared for distribution');
  for (const k of ['name', 'role', 'avatar', 'figure']) if (!brand.guide || !brand.guide[k]) err('Brand pack: guide.' + k + ' missing');
  for (const k of ['avatar', 'figure']) if (brand.guide && brand.guide[k] && !fs.existsSync(path.join(root, brand.guide[k]))) err('Brand pack: missing file ' + brand.guide[k]);
  if (brand.logo && (!brand.logo.alt || !fs.existsSync(path.join(root, brand.logo.src)))) err('Brand pack: logo file or alt text missing');
  if (JSON.stringify(db.text).includes('placeholder')) err('Brand pack: shared text still calls the guide a placeholder');
}

// ---- report ----
const words = Object.values(db.scenarios).reduce((n, sc) => n + JSON.stringify(sc).split(/\s+/).length, 0);
console.log(`Panthers Help Panthers content check: ${Object.keys(db.scenarios).length} scenarios, ${chars.length} characters, ${Object.keys(db.resources).length} resources, ${Object.keys(db.research).length} sources`);
console.log(`Generator: ${combos.length} valid casts, all reached; primary friend counts over 5000 seeds: ` + Object.entries(primaries).map(([k, v]) => k + ' ' + v).join(', '));
console.log(`Approx. words of scenario content: ${words}`);
console.log(brand ? `Brand pack: ${brand.id}, guide ${brand.guide.name}` : 'Open edition: no brand pack');
warns.forEach(w => console.log('WARN  ' + w));
errors.forEach(e => console.log('ERROR ' + e));
console.log(errors.length ? `FAILED with ${errors.length} error(s)` : 'PASSED');
process.exit(errors.length ? 1 : 0);
