/* Panthers Help Panthers: story logic with no DOM, so the validator can run it in Node.
   Seeded randomness (mulberry32), cast selection with constraints, text templates. MIT License. */
(function () {
  'use strict';
  const PC = window.PC;
  const db = PC.db;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function newSeed() {
    try { const u = new Uint32Array(1); crypto.getRandomValues(u); return u[0] >>> 0; } catch (e) { return (Math.random() * 4294967296) >>> 0; }
  }
  const code = seed => (seed >>> 0).toString(36).toUpperCase();
  const parseCode = str => { const n = parseInt(String(str || '').trim().toLowerCase(), 36); return Number.isFinite(n) && n >= 0 ? (n >>> 0) : null; };
  function shuffle(arr, r) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // Which scenarios may appear. Sensitive content needs the player's opt-in AND institutional approval.
  function eligible(sc, opts = {}) {
    if (sc.level === 'standard') return true;
    return !!(opts.sensitive && sc.approved === true);
  }
  function byClaw(opts) {
    const out = {};
    for (const id of db.clawOrder) out[id] = [];
    for (const sc of Object.values(db.scenarios)) if (eligible(sc, opts) && out[sc.claw]) out[sc.claw].push(sc.id);
    for (const id of db.clawOrder) out[id].sort();
    return out;
  }
  // Every set of five scenarios that covers all five Claws with five different people.
  function combos(opts) {
    const lists = byClaw(opts), claws = db.clawOrder, res = [];
    const walk = (k, picked, people) => {
      if (k === claws.length) { res.push(picked.slice()); return; }
      for (const id of lists[claws[k]]) {
        const who = db.scenarios[id].who;
        if (people.has(who)) continue;
        picked.push(id); people.add(who);
        walk(k + 1, picked, people);
        picked.pop(); people.delete(who);
      }
    };
    walk(0, [], new Set());
    return res;
  }
  // A full story: one valid cast, a primary friend who goes first, the rest in seeded order.
  function plan(seed, opts) {
    const r = rng(seed);
    const all = combos(opts);
    if (!all.length) throw new Error('No valid five-Claw cast with the current content.');
    const pick = all[Math.floor(r() * all.length)];
    const first = pick[Math.floor(r() * pick.length)];
    const rest = shuffle(pick.filter(id => id !== first), r);
    return { seed: seed >>> 0, ids: [first, ...rest] };
  }
  // A new story (no story code) that opens with a friend who hasn't opened the last few stories.
  // recent: friend ids that opened recent stories, newest first. Story codes still replay exactly.
  function freshPlan(opts, recent = [], seedFn = newSeed, tries = 80) {
    let p = null;
    for (let k = 0; k < tries; k++) {
      p = plan(seedFn(), opts);
      if (!recent.includes(db.scenarios[p.ids[0]].who)) break;
    }
    return p;
  }
  // One Claw on its own, for a shared link. A named person wins if they have a scenario there.
  function single(clawId, seed, who, opts) {
    const ids = (byClaw(opts)[clawId] || []);
    if (!ids.length) return null;
    const named = who ? ids.find(id => db.scenarios[id].who === who) : null;
    return named || ids[Math.floor(rng(seed)() * ids.length)];
  }
  function fill(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  }
  // Options a player can see right now: needs are any-of note ids already uncovered.
  function visibleOptions(sc, asked) {
    return sc.advise.opts.filter(o => !o.needs || [].concat(o.needs).some(n => asked.has(n)));
  }

  PC.story = { rng, newSeed, code, parseCode, shuffle, eligible, byClaw, combos, plan, freshPlan, single, fill, visibleOptions };
})();
