/* Prints every string a student reads, as JSON lines: {where, kind, text}. Used by tools/readability.py.
   Run: node tools/dump-text.js [build folder] */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !s.endsWith('app.js'));
const ctx = { window: {}, console };
ctx.window = ctx; vm.createContext(ctx);
for (const s of scripts) vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s });
const db = ctx.PC.db, out = [];
const add = (where, kind, text) => { if (text) out.push({ where, kind, text }); };
const beats = (where, kind, list) => (list || []).forEach(b => add(where, b.s === 'guide' ? 'guide' : b.s === 'narrator' ? 'narration' : 'line', b.t));

for (const sc of Object.values(db.scenarios)) {
  if (sc.level !== 'standard') continue;
  const w = sc.id;
  add(w, 'hook', sc.hook);
  beats(w, 'intro', sc.intro);
  if (sc.meet) add(w, 'line', sc.meet.t);
  add(w, 'prompt', sc.ask.prompt);
  for (const q of sc.ask.qs) { add(w, 'question', q.q); beats(w, 'answer', q.a); add(w, 'note', q.note); }
  add(w, 'prompt', sc.advise.prompt);
  for (const o of sc.advise.opts) { add(w, 'option', o.t); beats(w, 'r', o.r); beats(w, 'g', o.g); beats(w, 'then', o.then); add(w, 'step', o.step); }
  beats(w, 'after', sc.after);
}
for (const c of Object.values(db.chars)) add('characters', 'handoff', c.handoff);
for (const c of Object.values(db.claws)) {
  add('paws', 'motto', c.motto); add('paws', 'principle', c.principle); add('paws', 'reflect', c.reflect.q);
  for (const o of c.reflect.opts) { add('paws', 'reflect', o.t); add('paws', 'guide', o.g); }
}
for (const r of Object.values(db.resources)) if (r.status === 'verified') add('resources', 'blurb', r.blurb);
for (const k of ['guideIntro', 'finale']) (db.text[k] || []).forEach(b => add('shared', k, b.t));
for (const p of (db.text.about && db.text.about.what) || []) add('shared', 'about', p);
console.log(JSON.stringify(out));
