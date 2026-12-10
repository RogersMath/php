/* Panthers Help Panthers: screens, encounters, menus and saved progress. MIT License.
   Flow of one encounter: intro -> ask questions -> suggest -> (guide steps in, try again) -> next steps
   -> who at PBSC can help -> reflect -> the friend introduces the next friend. */
(function () {
  'use strict';
  const PC = window.PC, db = PC.db, ST = PC.story;
  const { h, icon, btn, screen, openDialog, closeDialog, play, say, store, S } = PC;
  const cfg = () => db.config;
  const T = k => db.text[k];
  const B = () => db.brand || null;
  // the guide: config placeholder, replaced by the brand pack's guide when one is loaded
  const G = () => Object.assign({}, cfg().guide, (B() && B().guide) || {});
  const RECENT_OPENERS = 4;
  const ch = id => db.chars[id];
  const clawOf = id => db.claws[id];
  const MOOD_BADGE = { neutral: '🙂', worried: '😟', doubtful: '🤨', hopeful: '😊' };
  const portrait = (id, mood) => ST.fill(cfg().portraitPath, { id, mood: mood || 'neutral' });
  // Paw emblem (decorative; the Paw's name is always in the text beside it)
  const clawIcon = id => { const c = clawOf(id);
    const img = h('img', { class: 'cicon', src: 'art/icons/' + id + '.webp', alt: '', 'aria-hidden': 'true', decoding: 'async' });
    img.addEventListener('error', () => img.replaceWith(h('span', { 'aria-hidden': 'true' }, c.emoji)), { once: true });
    return img; };
  // round face crop from the neutral portrait, emoji if portraits are off or missing
  function face(id) {
    const c = ch(id), box = h('span', { class: 'face', 'aria-hidden': 'true' });
    if (!cfg().portraits) { box.append(c.emoji); return box; }
    const img = h('img', { class: 'facecrop', src: portrait(id, 'neutral'), alt: '', decoding: 'async' });
    img.addEventListener('error', () => img.replaceWith(c.emoji), { once: true });
    box.append(img); return box;
  }

  let run = null;   // the story in progress
  let enc = null;   // the encounter in progress

  // ---------- small helpers ----------
  const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function paginate(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out.length ? out : [[]]; }
  const hash = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
  function vars(extra) {
    const v = { friend: enc && enc.sc && ch(enc.sc.who) ? ch(enc.sc.who).short : '', ref: enc && enc.ref ? enc.ref : '', guide: G().name };
    if (run && run.ids && run.ids[0]) v.primary = ch(db.scenarios[run.ids[0]].who).short;
    if (run && run.helped != null) v.count = run.helped;
    return Object.assign(v, extra || {});
  }
  const fill = (t, extra) => ST.fill(t, vars(extra));
  function save() { if (run && run.mode === 'full') store.set('run', run); }
  function loadRun() {
    const r = store.get('run', null);
    if (!r || !Array.isArray(r.ids) || r.ids.length !== 5 || !r.ids.every(id => db.scenarios[id])) return null;
    return r;
  }
  const baseUrl = () => location.href.split('#')[0];
  const { BREAK } = PC;

  // ---------- no-scroll fitting ----------
  // If a screen doesn't fit, first tighten spacing, then split its list into pages with a small pager.
  let refit = null;
  function fit(box, list, label) {
    const items = list ? [...list.children] : null;
    let per = items ? items.length : 0, page = 0, nav = null;
    if (list) { nav = h('div', { class: 'pager inline', hidden: true }); list.after(nav); }
    const pages = () => Math.ceil(items.length / per);
    const draw = () => {
      if (!list) return;
      list.replaceChildren(...items.slice(page * per, (page + 1) * per));
      if (per >= items.length) { nav.hidden = true; nav.replaceChildren(); return; }
      nav.hidden = false;
      const go = d => { page = (page + d + pages()) % pages(); draw(); const f = list.querySelector('button:not([disabled]), a'); if (f) f.focus(); say(label + ' ' + (page + 1) + ' of ' + pages()); };
      nav.replaceChildren(
        btn('', () => go(-1), { kind: 'plain small', iconBefore: 'back', aria: 'Previous ' + label.toLowerCase() }),
        h('span', { class: 'pn' }, label + ' ' + (page + 1) + ' of ' + pages()),
        btn('', () => go(1), { kind: 'plain small', icon: 'next', aria: 'More ' + label.toLowerCase() }));
    };
    const over = () => box.scrollHeight > box.clientHeight + 1;
    const run = () => {
      if (!document.contains(box)) return;
      box.classList.remove('tight'); per = items ? items.length : 0; page = 0; draw();
      if (over()) box.classList.add('tight');
      while (list && per > 1 && over()) { per--; draw(); }
    };
    run();
    refit = run;
  }
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => refit && refit(), 120); });

  // ---------- top bar ----------
  function updateBar() {
    const bar = PC.bar; if (!bar) return;
    const brand = h('button', { class: 'brand', type: 'button', 'aria-label': 'Panthers Help Panthers title screen', onclick: () => { play('tap'); home(); } },
      h('span', { class: 'paw', 'aria-hidden': 'true' }, '🐾'), h('span', { class: 'bname' }, 'Panthers Help Panthers'));
    let prog = h('div', { class: 'prog' });
    if (run) {
      const n = run.ids.length, i = enc && enc.i != null ? enc.i : run.i;
      const sc = db.scenarios[run.ids[Math.min(i, n - 1)]];
      const label = run.mode === 'single' ? 'One Paw: ' + clawOf(sc.claw).name : 'Friend ' + (Math.min(i, n - 1) + 1) + ' of ' + n + ': ' + clawOf(sc.claw).name;
      prog = h('div', { class: 'prog' },
        h('ol', { class: 'dots', 'aria-hidden': 'true' }, run.ids.map((id, k) => h('li', { class: k < i ? 'done' : k === i ? 'now' : '' }, clawIcon(db.scenarios[id].claw)))),
        h('span', { class: 'plabel' }, label));
    }
    const nNotes = enc && enc.notes ? enc.notes.length : 0;
    const notes = h('button', { class: 'rbtn', type: 'button', 'aria-label': 'Notebook, ' + nNotes + (nNotes === 1 ? ' note' : ' notes'), onclick: () => { play('tap'); openNotebook(); } },
      icon('book'), h('span', { class: 'count', 'aria-hidden': 'true' }, String(nNotes)));
    const menu = h('button', { class: 'rbtn', type: 'button', 'aria-label': 'Menu', onclick: () => { play('tap'); openMenu(); } }, icon('menu'));
    const logo = B() && B().logo ? h('img', { class: 'blogo', src: B().logo.src, alt: B().logo.alt }) : null;
    bar.replaceChildren(brand, prog, logo, run ? notes : null, menu);
  }

  // ---------- the conversation scene ----------
  function figure(id, mood) {
    const c = ch(id); if (!c) return null;
    const medal = () => h('div', { class: 'medal' }, h('span', { class: 'emo' }, c.emoji),
      h('span', { class: 'mood', title: mood }, MOOD_BADGE[mood] || ''));
    if (cfg().portraits) {
      const img = h('img', { src: portrait(id, mood), alt: '', decoding: 'async' });
      img.addEventListener('error', () => img.replaceWith(medal()), { once: true });
      return h('div', { class: 'fig' }, img);
    }
    return h('div', { class: 'fig' }, medal());
  }
  function guideFace() {
    const box = h('span', { class: 'face', 'aria-hidden': 'true' });
    if (!G().avatar) { box.append(G().emoji); return box; }
    const img = h('img', { class: 'gface', src: G().avatar, alt: '', decoding: 'async' });
    img.addEventListener('error', () => img.replaceWith(G().emoji), { once: true });
    box.append(img); return box;
  }
  // the guide in full, for the lines where the guide is the one on screen (the welcome and the finale)
  function guideFigure() {
    const img = h('img', { src: G().figure, alt: '', decoding: 'async' });
    img.addEventListener('error', () => img.remove(), { once: true });
    return h('div', { class: 'fig guidefig' }, img);
  }
  function whoRow(s) {
    if (s === 'narrator') return h('div', { class: 'who narr' }, h('span', { class: 'wn' }, h('b', null, 'Scene')));
    if (s === 'you') return h('div', { class: 'who you' }, h('span', { class: 'face' }, icon('ask')), h('span', { class: 'wn' }, h('b', null, 'You'), h('span', null, 'Your turn')));
    if (s === 'guide') return h('div', { class: 'who guide' }, guideFace(),
      h('span', { class: 'wn' }, h('b', null, G().name), h('span', null, G().role)));
    const c = ch(s);
    const role = enc && enc.sc && enc.sc.claw ? 'Friend · ' + clawOf(enc.sc.claw).name + ' Paw' : 'Friend';
    return h('div', { class: 'who' }, face(s), h('span', { class: 'wn' }, h('b', null, c.short), h('span', null, role)));
  }
  function render(beat, body, acts, o = {}) {
    const friend = enc.sc.who, s = beat.s;
    if (s === friend && beat.m) enc.mood = beat.m;
    const line = beat.t ? h('p', { class: 'line' + (s === 'narrator' ? ' narr' : ''), tabindex: '-1', 'data-focus': '' }, fill(beat.t)) : null;
    if (line && o.onEnter) line.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play('tap'); o.onEnter(); } });
    const sheet = h('section', { class: 'sheet glass', 'aria-label': 'Conversation' }, whoRow(s), line, body || null, acts || null);
    const onStage = beat.fig === 'guide' && G().figure;
    const cast = h('div', { class: 'cast' + (onStage || s === friend ? '' : ' dim') }, onStage ? guideFigure() : figure(friend, enc.mood));
    screen(h('div', { class: 'scene' + (o.choosing ? ' choosing' : '') }, cast, sheet));
    fit(sheet, sheet.querySelector('ul.opts'), 'Choices');
  }
  function extras(b) {
    const out = [];
    if (b.res) {
      const ids = [].concat(b.res);
      ids.forEach(id => enc.found.add(id));
      out.push(h('div', { class: 'lookup' }, ids.map(id => reslink(db.resources[id]))));
    }
    if (b.src) out.push(h('div', { class: 'why' }, btn('Why this works', () => openResearch([].concat(b.src)), { kind: 'plain small' })));
    return out;
  }
  function reslink(r) {
    return h('a', { class: 'reslink', href: r.url, target: '_blank', rel: 'noopener' }, icon('out'), h('span', null, 'Official page: ' + r.name), h('span', { class: 'sr-only' }, ' (opens in a new tab)'));
  }
  function showBeat(b, next) {
    enc.log.push({ s: b.s, t: fill(b.t) });
    render(b, extras(b), h('div', { class: 'acts' }, btn('Continue', next, { kind: 'go', icon: 'next', id: 'pc-continue' })), { onEnter: next });
  }
  function talk(beats, done) {
    let k = 0;
    const step = () => { if (k >= beats.length) return done(); showBeat(beats[k++], step); };
    step();
  }

  // ---------- one encounter ----------
  function encounter(i) {
    const sc = db.scenarios[run.ids[i]];
    const prev = i > 0 ? db.scenarios[run.ids[i - 1]] : null;
    enc = { i, sc, asked: new Set(), tried: new Set(), notes: [], found: new Set(), tries: 0, pick: null, mood: 'neutral', ref: prev ? ch(prev.who).short : null, log: [] };
    const r = ST.rng((run.seed ^ hash(sc.id)) >>> 0);
    enc.order = ST.shuffle(sc.advise.opts.map(o => o.id), r);
    run.i = i; save(); updateBar();
    PC.setScene(sc.scene || null);
    if (cfg().portraits) PC.preload(cfg().moods.map(m => portrait(sc.who, m)));
    const nextSc = run.ids[i + 1] && db.scenarios[run.ids[i + 1]];
    if (nextSc && nextSc.scene) PC.preload(['art/scenes/' + nextSc.scene + '_wide.webp', 'art/scenes/' + nextSc.scene + '_tall.webp']);
    const intro = sc.intro.slice();
    if (enc.ref && sc.meet) intro.splice(1, 0, sc.meet);
    const pre = !run.introDone ? T('guideIntro').map(b => Object.assign({ fig: 'guide' }, b)) : [];
    talk([...pre, ...intro], () => { run.introDone = true; save(); askMenu(); });
  }
  function askMenu() {
    const sc = enc.sc, min = sc.ask.min || 2, ready = enc.asked.size >= min;
    const list = h('ul', { class: 'opts' }, sc.ask.qs.map(q => {
      const done = enc.asked.has(q.id);
      return h('li', null, h('button', { type: 'button', class: 'opt' + (done ? ' done' : ''), onclick: () => { play('tap'); ask(q); } },
        icon(done ? 'check' : 'ask', 'tick'), h('span', null, q.q), done ? h('span', { class: 'sr-only' }, ' (asked)') : null));
    }));
    const acts = h('div', { class: 'acts' },
      ready ? btn(sc.advise.ready || 'I have an idea', adviseMenu, { kind: 'go', icon: 'next' })
        : h('p', { class: 'hint' }, 'Ask at least ' + min + ' questions before you suggest anything.'));
    render({ s: 'you', t: sc.ask.prompt }, [list], acts, { choosing: true });
  }
  function ask(q) {
    const first = !enc.asked.has(q.id);
    enc.asked.add(q.id);
    talk(q.a, () => {
      if (first && q.note) { enc.notes.push(q.note); play('note'); say('Added to your notebook.'); updateBar(); }
      askMenu();
    });
  }
  function adviseMenu() {
    const sc = enc.sc;
    const vis = ST.visibleOptions(sc, enc.asked).sort((a, b) => enc.order.indexOf(a.id) - enc.order.indexOf(b.id));
    const list = h('ul', { class: 'opts' }, vis.map(o => {
      const tried = enc.tried.has(o.id);
      return h('li', null, h('button', { type: 'button', class: 'opt' + (tried ? ' tried' : ''), disabled: tried || null, onclick: () => { play('tap'); advise(o); } },
        h('span', null, o.t), tried ? h('span', { class: 'tag' }, 'Tried') : null));
    }));
    const more = sc.ask.qs.some(q => !enc.asked.has(q.id));
    const acts = h('div', { class: 'acts' }, more ? btn('Ask more questions', askMenu, { kind: 'plain', iconBefore: 'back' }) : null);
    render({ s: 'you', t: fill(sc.advise.prompt) }, [list], acts, { choosing: true });
  }
  function advise(o) {
    const sc = enc.sc;
    enc.tried.add(o.id); enc.tries++;
    if (o.fit === 'best') {
      enc.pick = o; play('good');
      talk([...o.r, ...o.g, ...(o.then || []), ...(sc.after || [])], resourcesScreen);
    } else {
      play('soft');
      talk([...o.r, ...o.g], adviseMenu);
    }
  }

  // ---------- after the conversation ----------
  function resCard(r, headingLevel = 'h2', tag = 'li', brief = false) {
    const stale = r.reviewBy && today() > r.reviewBy;
    return h(tag, { class: 'rescard' },
      h(headingLevel, null, r.name),
      brief ? h('p', null, r.unit) : h('p', null, r.blurb),
      reslink(r),
      h('p', { class: 'checked' + (stale ? ' stale' : '') }, 'Link checked ' + fmtDate(r.verified) + (stale ? '. This page may have changed since; the official site is always current.' : '.')));
  }
  function resourcesScreen() {
    const ids = [...new Set([...(enc.sc.res || [])])].filter(id => db.resources[id] && db.resources[id].status === 'verified');
    ids.forEach(id => enc.found.add(id));
    const list = h('ul', { class: 'reslist' }, ids.map(id => resCard(db.resources[id])));
    const panel = h('div', { class: 'glass panel-in' },
      h('h1', { class: 'h' }, 'Who at PBSC can help'),
      h('p', { class: 'lede res-lede' }, 'These are official college pages. Hours, deadlines and rules change, so the page itself is the place to check.'),
      list, h('div', { class: 'acts' }, btn('Continue', reflectScreen, { kind: 'go', icon: 'next' })));
    screen(h('div', { class: 'panel-screen' }, panel));
    fit(panel, list, 'Resources');
  }
  function reflectScreen() {
    const c = clawOf(enc.sc.claw), rf = c.reflect;
    play('done');
    const box = h('div', { class: 'reflect' });
    const askIt = () => box.replaceChildren(
      h('fieldset', null, h('legend', null, rf.q),
        h('ul', { class: 'opts' }, rf.opts.map(o => h('li', null, h('button', { type: 'button', class: 'opt', onclick: () => { play('tap'); answer(o); } }, o.t))))));
    const answer = o => {
      box.replaceChildren(whoRow('guide'), h('p', { class: 'line', tabindex: '-1' }, o.g));
      box.querySelector('.line').focus();
      acts.replaceChildren(btn('Continue', finishEncounter, { kind: 'go', icon: 'next' }));
    };
    const acts = h('div', { class: 'acts' }, btn('Skip', finishEncounter, { kind: 'plain' }));
    askIt();
    const panel = h('div', { class: 'glass panel-in' },
      h('p', { class: 'kicker' }, clawIcon(c.id), 'The ' + c.name + ' Paw'),
      h('h1', { class: 'h' }, c.motto),
      h('p', { class: 'lede' }, c.principle),
      box, acts);
    screen(h('div', { class: 'panel-screen' }, panel), { announce: c.name + ' Paw complete.' });
    fit(panel, box.querySelector('ul.opts'), 'Choices');
  }
  function finishEncounter() {
    const sc = enc.sc;
    const result = { id: sc.id, pick: enc.pick ? enc.pick.id : null, step: enc.pick ? enc.pick.step : '', tries: enc.tries, asked: [...enc.asked], found: [...enc.found], notes: enc.notes };
    run.results = run.results || [];
    run.results[enc.i] = result;
    if (run.mode === 'single') return singleEnd();
    const nextI = enc.i + 1;
    if (nextI >= run.ids.length) { run.helped = run.ids.length; run.done = true; run.i = nextI; save(); return finale(); }
    run.i = nextI; save();
    const nsc = db.scenarios[run.ids[nextI]], nc = ch(nsc.who), c = ch(sc.who);
    talk([{ s: sc.who, m: 'hopeful', t: ST.fill(c.handoff, { next: nc.short, nobj: nc.pron.obj, nsub: nc.pron.sub, hook: nsc.hook }) }], () => encounter(nextI));
  }
  function finale() {
    const first = db.scenarios[run.ids[0]];
    enc = { i: run.ids.length - 1, sc: { who: first.who, claw: null }, asked: new Set(), tried: new Set(), notes: [], found: new Set(), mood: 'hopeful', log: [] };
    updateBar(); PC.setScene('courtyard');
    talk(T('finale').map(b => (b.s === '{primary}' ? Object.assign({}, b, { s: first.who }) : b.s === 'guide' ? Object.assign({ fig: 'guide' }, b) : b)), summaryScreen);
  }
  function summaryScreen() {
    if (!run || !run.results) return home();
    play('done');
    const rows = run.results.map(r => { const sc = db.scenarios[r.id], c = ch(sc.who), cl = clawOf(sc.claw);
      return h('li', null, face(sc.who), h('span', null, h('b', null, c.short + ' · ' + cl.name + '. '), r.step)); });
    const list = h('ul', { class: 'sumlist' }, rows);
    const panel = h('div', { class: 'glass panel-in' },
      h('p', { class: 'kicker' }, 'Story complete'),
      h('h1', { class: 'h' }, 'Your network'),
      list,
      h('p', { class: 'motto' }, 'Panthers help Panthers.'),
      h('div', { class: 'acts' },
        btn('Resources you found', () => openResources(allFound()), { kind: 'plain' }),
        btn('Title screen', home),
        btn('New story', () => startFull(), { kind: 'go' })));
    screen(h('div', { class: 'panel-screen' }, panel), { announce: 'Story complete.' });
    fit(panel, list, 'Friends');
  }
  function singleEnd() {
    const c = clawOf(enc.sc.claw);
    run = null; updateBar();
    screen(h('div', { class: 'panel-screen' }, h('div', { class: 'glass panel-in' },
      h('p', { class: 'kicker' }, clawIcon(c.id), c.name + ' Paw complete'),
      h('h1', { class: 'h' }, 'Nice work.'),
      h('p', { class: 'lede' }, 'The full story has five friends, one for each Paw, and a different cast each time you play.'),
      h('div', { class: 'acts' },
        btn('Title screen', home, { kind: 'plain' }),
        btn('Another Paw', openClawPicker),
        btn('Play the full story', () => startFull(), { kind: 'go', icon: 'next' })))));
  }
  function allFound() {
    const s = new Set();
    (run && run.results || []).forEach(r => r && r.found.forEach(id => s.add(id)));
    if (enc && enc.found) enc.found.forEach(id => s.add(id));
    return [...s].filter(id => db.resources[id]);
  }

  // ---------- starting points ----------
  function startFull(seed) {
    const go = () => {
      const opts = { sensitive: S.sensitive };
      let p;
      if (seed != null) p = ST.plan(seed, opts);
      else {
        const recent = store.get('openers', []);
        p = ST.freshPlan(opts, recent);
        store.set('openers', [db.scenarios[p.ids[0]].who, ...recent.filter(w => w !== db.scenarios[p.ids[0]].who)].slice(0, RECENT_OPENERS));
      }
      run = { mode: 'full', seed: p.seed, ids: p.ids, i: 0, results: [], introDone: false, done: false, v: 1 };
      save(); encounter(0);
    };
    const saved = loadRun();
    if (saved && !saved.done && seed != null && saved.seed === seed) return resume();
    if (saved && !saved.done) {
      openDialog('Start a new story?', [h('p', null, 'You have a story in progress. A new story replaces it. This can’t be undone.')],
        { foot: [btn('Cancel', () => closeDialog()), btn('Start a new story', () => { closeDialog(true); go(); }, { kind: 'dark' })] });
    } else go();
  }
  function startSingle(clawId, who) {
    const seed = ST.newSeed();
    const id = ST.single(clawId, seed, who, { sensitive: S.sensitive });
    if (!id) return home();
    run = { mode: 'single', seed, ids: [id], i: 0, results: [], introDone: false };
    encounter(0);
  }
  function resume() {
    run = loadRun(); if (!run) return home();
    if (run.done) return summaryScreen();
    encounter(Math.min(run.i, run.ids.length - 1));
  }

  // ---------- title screen ----------
  function home() {
    enc = null;
    const saved = loadRun();
    run = null; updateBar(); PC.setScene(null);
    const cont = saved && !saved.done ? btn('Continue: friend ' + (saved.i + 1) + ' of 5', resume, { kind: 'go', icon: 'next' }) : null;
    const badge = B() && G().avatar ? h('img', { class: 'tbadge', src: G().avatar, alt: '', 'aria-hidden': 'true' }) : null;
    const tlogo = B() && B().logo ? h('img', { class: 'tlogo', src: B().logo.src, alt: B().logo.alt }) : null;
    screen(h('div', { class: 'title' }, h('div', { class: 'tcard' + (badge || tlogo ? ' badged' : '') }, tlogo, badge,
      h('h1', { class: 'display' }, 'Panthers Help Panthers'),
      h('p', { class: 'lede' }, 'Help five friends get unstuck at college. Ask good questions, give honest advice, and find out who at PBSC can help.'),
      h('div', { class: 'vstack tacts' },
        cont,
        btn(saved && saved.done ? 'Start a new story' : cont ? 'New story' : 'Start a story', () => startFull(), { kind: cont ? '' : 'go', icon: cont ? null : 'next' }),
        btn('Play one Paw', openClawPicker)),
      h('div', { class: 'tlinks' },
        btn('For instructors', openInstructors, { kind: 'plain' }),
        btn('About', openAbout, { kind: 'plain' }),
        btn('Settings', openSettings, { kind: 'plain' })),
      h('p', { class: 'fine' }, (B() && B().fine) || 'An independent, open project. Not an official Palm Beach State College product.'))), { home: true });
  }

  // ---------- dialogs ----------
  function openClawPicker() {
    openDialog('Play one Paw', [h('p', { class: 'muted small' }, 'Each Paw is one conversation, about 6 to 8 minutes.'),
      ...db.clawOrder.map(id => { const c = clawOf(id);
        return h('button', { type: 'button', class: 'opt', onclick: () => { play('tap'); closeDialog(true); startSingle(id); } },
          clawIcon(c.id), h('span', null, h('b', null, c.name + '. '), c.motto)); })], { pack: true });
  }
  function openNotebook(tab = 'notes') {
    const tabs = [['notes', 'Notes'], ['res', 'Resources'], ['log', 'Conversation']];
    const tabbar = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Notebook sections' }, tabs.map(([k, l]) =>
      h('button', { type: 'button', class: 'tab', 'aria-pressed': String(k === tab), onclick: () => { play('tap'); openNotebook(k); } }, l)));
    let blocks;
    if (tab === 'notes') {
      const notes = enc && enc.notes ? enc.notes : [];
      blocks = [h('p', { class: 'muted small' }, enc && enc.sc && ch(enc.sc.who) ? 'What ' + ch(enc.sc.who).short + ' told you.' : 'Notes from this conversation.'),
        ...(notes.length ? notes.map(n => h('p', { class: 'note' }, n)) : [h('p', null, 'Nothing yet. Ask questions and the important parts land here.')])];
    } else if (tab === 'res') {
      const ids = allFound();
      blocks = ids.length ? ids.map(id => h('div', { class: 'reslist compact' }, resCard(db.resources[id], 'h3', 'div')))
        : [h('p', null, 'No resources yet. When the conversation points to an official PBSC page, it lands here.')];
    } else {
      const log = enc && enc.log ? enc.log : [];
      blocks = log.length ? log.map(l => h('p', { class: 'logline' }, h('b', null, l.s === 'guide' ? G().name + ': ' : (ch(l.s) ? ch(l.s).short + ': ' : '')), l.t))
        : [h('p', null, 'The conversation will show up here.')];
    }
    openDialog('Notebook', blocks, { tabs: tabbar, pack: true, page: tab === 'log' ? 999 : 0 });
  }
  function openMenu() {
    const items = [
      run && run.mode === 'full' ? h('p', { class: 'small muted' }, 'Story code: ', h('b', null, ST.code(run.seed)), '. Share it to replay this exact cast and order.') : null,
      h('div', { class: 'vstack' },
        btn('Settings', openSettings),
        btn('For instructors', openInstructors),
        btn('About and research', openAbout),
        run && run.mode === 'full' ? btn('Copy a link to this story', e => copyText(baseUrl() + '#story-' + ST.code(run.seed), e.currentTarget)) : null,
        btn('New story', () => { closeDialog(true); startFull(); }),
        btn('Title screen', () => { closeDialog(true); home(); }, { kind: 'plain' }))];
    openDialog('Menu', items);
  }
  function openSettings() {
    const body = [
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: S.sound || null, onchange: e => { PC.setSetting('sound', e.target.checked); play('toggle'); } }), 'Sound effects'),
      h('div', null, h('label', { class: 'lab', for: 'pc-vol' }, 'Volume'),
        h('input', { type: 'range', id: 'pc-vol', min: '0', max: '1', step: '0.05', value: String(S.vol), onchange: e => { PC.setSetting('vol', +e.target.value); play('good'); } })),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: S.calm || null, onchange: e => PC.setSetting('calm', e.target.checked) }), 'Reduce motion'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: S.large || null, onchange: e => PC.setSetting('large', e.target.checked) }), 'Larger text'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: S.sensitive || null, 'aria-describedby': 'pc-sens', onchange: e => PC.setSetting('sensitive', e.target.checked) }), 'Include sensitive topics'),
      h('p', { class: 'small muted', id: 'pc-sens' }, 'Off by default. None are published yet. Future stories on harder topics will appear only after college specialists review them, and only if this is on.'),
      h('div', { class: 'acts left' }, btn('Clear saved data', confirmClear, { kind: 'plain' }))];
    openDialog('Settings', body);
  }
  function confirmClear() {
    openDialog('Clear saved data?', [h('p', null, 'This removes your saved story and settings from this browser. Nothing is stored anywhere else. This can’t be undone.')],
      { foot: [btn('Cancel', openSettings), btn('Clear data', () => { store.clear(); Object.assign(S, { sound: true, vol: 0.45, calm: false, large: false, sensitive: false }); PC.applySettings(); closeDialog(true); say('Saved data cleared.'); home(); }, { kind: 'dark' })] });
  }
  async function copyText(text, el) {
    try { await navigator.clipboard.writeText(text); say('Link copied.'); play('good'); if (el) { const old = el.textContent; el.textContent = 'Copied'; setTimeout(() => { el.textContent = old; }, 1600); } }
    catch (e) { openDialog('Copy this link', [h('p', null, 'Your browser blocked copying. Select the link and copy it.'), h('input', { type: 'text', readonly: true, value: text, 'aria-label': 'Link', onfocus: ev => ev.target.select() })]); }
  }
  function openInstructors() {
    const blocks = [h('p', null, T('instructorsIntro')), ...T('instructorsPoints').map(p => h('p', { class: 'bullet' }, p))];
    db.clawOrder.forEach(id => { const c = clawOf(id);
      const people = Object.values(db.scenarios).filter(s => s.claw === id && s.level === 'standard').map(s => ch(s.who).short + ' (' + s.topic + ')');
      blocks.push(BREAK,
        h('h3', null, clawIcon(c.id), ' Paw ' + c.n + ': ' + c.name + '. ', h('span', { class: 'muted' }, c.motto)),
        h('p', null, h('b', null, 'Students practice: '), c.outcome),
        h('p', null, h('b', null, 'Possible friends: '), people.join(' or ')),
        h('p', null, h('b', null, 'Talk about it: '), c.discuss),
        h('p', { class: 'small muted' }, 'Link: add ', h('code', null, '#paw-' + id), ' to the end of the game’s web address.'),
        h('div', { class: 'acts left' },
          btn('Play it now', () => { closeDialog(true); startSingle(id); }, { kind: 'go' }),
          btn('Copy link', e => copyText(baseUrl() + '#paw-' + id, e.currentTarget), { iconBefore: 'copy' }))); });
    openDialog('For instructors and staff', blocks, { pack: true });
  }
  function researchBlocks(s) {
    return [BREAK, h('h3', { class: 'src-h' }, s.title),
      s.kind === 'hypothesis' ? h('p', { class: 'flag' }, 'Design hypothesis, not an established finding') : h('p', { class: 'ref' }, s.ama),
      h('p', null, h('b', null, s.kind === 'hypothesis' ? 'The idea: ' : 'What it found: '), s.finding),
      h('p', null, h('b', null, 'Limits: '), s.limits),
      h('p', null, h('b', null, 'In the game: '), s.use),
      s.url ? h('p', null, h('a', { href: s.url, target: '_blank', rel: 'noopener', class: 'reslink' }, icon('out'), h('span', null, s.link || 'Open source'), h('span', { class: 'sr-only' }, ' (opens in a new tab)'))) : null];
  }
  function openResearch(ids) { openDialog('Why this works', ids.map(id => researchBlocks(db.research[id])), { pack: true }); }
  function openResources(ids) {
    openDialog('Resources you found', ids.length ? ids.map(id => h('div', { class: 'reslist compact' }, resCard(db.resources[id], 'h3', 'div'))) : [h('p', null, 'None yet.')], { pack: true });
  }
  function openAbout() {
    const A = T('about');
    const research = Object.values(db.research).sort((a, b) => (a.kind === 'hypothesis') - (b.kind === 'hypothesis') || a.title.localeCompare(b.title));
    const resources = Object.values(db.resources).sort((a, b) => a.name.localeCompare(b.name));
    openDialog('About Panthers Help Panthers', [
      B() && B().logo ? h('img', { class: 'alogo', src: B().logo.src, alt: B().logo.alt }) : null,
      h('h3', null, 'What this is'), A.what.map(p => h('p', null, p)),
      BREAK, h('h3', null, 'Privacy and access'), A.privacy.map(p => h('p', null, p)),
      BREAK, h('h3', null, 'Research behind it'), h('p', null, 'Each source below says what it found, where it falls short, and how the game uses it. The last one is an idea the game still needs to test.'),
      research.map(researchBlocks),
      BREAK, h('h3', null, 'Official resources in the game'), h('p', null, 'Each link was checked by hand. Dialogue never repeats hours, deadlines or eligibility rules, since those change.'),
      resources.map(r => h('div', { class: 'reslist compact' }, resCard(r, 'h3', 'div', true))),
      BREAK, h('h3', null, 'Credits and license'), A.credits.map(p => h('p', null, p)), B() && B().credits ? B().credits.map(p => h('p', null, p)) : null], { pack: true });
  }

  // ---------- routing and boot ----------
  // Links use plain #names so they survive being shared: #paw-learning, #paw-learning-tuan, #story-K3F9.
  // Older #claw-learning and #/claw/learning links still work.
  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const parts = raw.includes('/') ? raw.split('/') : raw.split('-');
    if ((parts[0] === 'paw' || parts[0] === 'claw') && db.claws[parts[1]]) return startSingle(parts[1], parts[2]);
    if (parts[0] === 'story') { const s = ST.parseCode(parts[1]); if (s != null) { run = null; return startFull(s); } }
    home();
  }
  // brand review notice: a strip on every screen, and a line inside every dialog
  function addNotice() {
    if (!B() || !B().notice) return;
    PC.notice = B().notice;
    const strip = h('p', { class: 'review-notice', role: 'note' }, h('b', null, 'Review copy. '), B().notice);
    PC.bar.parentNode.classList.add('has-notice');
    PC.bar.before(strip);
  }
  window.addEventListener('hashchange', route);
  PC.boot({ art: { tall: 'art/tall.webp', wide: 'art/wide.webp' }, ready: () => { addNotice(); route(); } });
  // test hook: lets automated tests read state; never used by the game itself
  PC.debug = { get run() { return run; }, get enc() { return enc; } };
})();
