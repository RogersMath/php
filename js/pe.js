/* Panthers Help Panthers: practice-engine shell.
   Adapted from the Fix-It practice engine (same author, same look): DOM helper, line icons,
   safe storage, settings, synthesized system-style sounds, one reusable paged modal, buttons.
   No network calls, no analytics, nothing leaves the browser. MIT License. */
(function () {
  'use strict';
  const PC = window.PC = window.PC || {};

  // ---------- content registry (data files call these) ----------
  PC.db = { claws: {}, clawOrder: [], chars: {}, resources: {}, research: {}, scenarios: {}, text: {}, config: {} };
  PC.claw = c => { PC.db.claws[c.id] = c; PC.db.clawOrder.push(c.id); };
  PC.character = c => { PC.db.chars[c.id] = c; };
  PC.resource = r => { PC.db.resources[r.id] = r; };
  PC.source = s => { PC.db.research[s.id] = s; };
  PC.scenario = s => { PC.db.scenarios[s.id] = s; };
  PC.configure = o => Object.assign(PC.db.config, o);
  PC.texts = o => Object.assign(PC.db.text, o);
  // Optional college brand pack (data/brand.js). null = the open edition with no college marks.
  // A pack may rename the guide, add art, replace shared text and carry a review notice shown on every screen.
  PC.brand = b => { PC.db.brand = b || null; if (b && b.texts) Object.assign(PC.db.text, b.texts); };
  if (typeof document === 'undefined') return; // data-only load (validator)

  // ---------- DOM helper ----------
  function h(tag, a, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(a || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v; // authored icon markup only, never content data
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  // ---------- icons (line, currentColor) ----------
  const P = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const I = {
    book: `<svg viewBox="0 0 24 24" ${P}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7M9 11.5h5"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" ${P}><path d="M4 6h16M4 12h16M4 18h16"/></svg>`,
    x: `<svg viewBox="0 0 24 24" ${P}><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    back: `<svg viewBox="0 0 24 24" ${P}><path d="M15 18l-6-6 6-6"/></svg>`,
    next: `<svg viewBox="0 0 24 24" ${P}><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
    out: `<svg viewBox="0 0 24 24" ${P}><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`,
    check: `<svg viewBox="0 0 24 24" ${P}><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
    copy: `<svg viewBox="0 0 24 24" ${P}><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>`,
    ask: `<svg viewBox="0 0 24 24" ${P}><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.8 9.5a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 2-2.2 3.3M12 16.5h.01"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" ${P}><circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>`
  };
  const icon = (name, extra) => h('span', { html: I[name], 'aria-hidden': 'true', class: 'vi' + (extra ? ' ' + extra : '') });

  // ---------- storage: localStorage when allowed, memory otherwise ----------
  const NS = 'panthers-help-panthers';
  const mem = {};
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(NS + ':' + k); if (v != null) return JSON.parse(v); } catch (e) { /* blocked */ }
      return k in mem ? JSON.parse(JSON.stringify(mem[k])) : d;
    },
    set(k, v) {
      mem[k] = JSON.parse(JSON.stringify(v));
      try { localStorage.setItem(NS + ':' + k, JSON.stringify(v)); } catch (e) { /* memory only */ }
    },
    del(k) { delete mem[k]; try { localStorage.removeItem(NS + ':' + k); } catch (e) { /* none */ } },
    clear() {
      for (const k of Object.keys(mem)) delete mem[k];
      try { Object.keys(localStorage).filter(k => k.startsWith(NS + ':')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* none */ }
    }
  };

  // ---------- settings ----------
  const systemCalm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { sound: true, vol: 0.45, calm: systemCalm, large: false, sensitive: false };
  function applySettings() {
    const r = document.documentElement;
    r.classList.toggle('calm', !!S.calm);
    r.classList.toggle('large', !!S.large);
  }
  function setSetting(k, v) { S[k] = v; store.set('settings', S); applySettings(); }

  // ---------- sound: familiar app-style cues, synthesized, no files ----------
  let ctx = null, master = null;
  function audio() {
    if (ctx) return ctx;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); master = ctx.createGain(); master.connect(ctx.destination); } catch (e) { ctx = null; }
    return ctx;
  }
  function tone(f, t, dur, o = {}) {
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.15, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.03);
  }
  const bell = (f, t, dur, gain) => { tone(f, t, dur, { gain }); tone(f * 2, t, dur * 0.6, { gain: gain * 0.25 }); };
  const CUES = {
    tap: t => tone(1700, t, 0.035, { type: 'triangle', gain: 0.05 }),
    open: t => tone(700, t, 0.11, { gain: 0.07, to: 1100 }),
    close: t => tone(1100, t, 0.1, { gain: 0.06, to: 700 }),
    good: t => { bell(1046.5, t, 0.28, 0.14); bell(1568, t + 0.1, 0.42, 0.12); },
    soft: t => bell(784, t, 0.34, 0.1),
    note: t => tone(1320, t, 0.09, { gain: 0.06, to: 1560 }),
    done: t => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, t + i * 0.085, 0.42, 0.1)),
    toggle: t => tone(1250, t, 0.03, { type: 'square', gain: 0.02 })
  };
  function play(name) {
    if (!S.sound) return;
    const c = audio(); if (!c) return;
    try { if (c.state !== 'running') c.resume(); master.gain.value = S.vol; CUES[name] && CUES[name](c.currentTime + 0.01); } catch (e) { /* ignore */ }
  }

  // ---------- shell ----------
  let stage = null, live = null, app = null, dlg = null, opener = null, bar = null, bgEl = null, bgSrc = null, art = {}, bgKey = null;
  // Swap the painted backdrop. key null = the title painting; otherwise art/scenes/<key>_wide|tall.webp.
  function setScene(key) {
    if (!bgEl || key === bgKey) return;
    bgKey = key;
    const wide = key ? 'art/scenes/' + key + '_wide.webp' : art.wide, tall = key ? 'art/scenes/' + key + '_tall.webp' : art.tall;
    bgEl.classList.toggle('place', !!key);
    bgSrc.querySelector('source').srcset = wide;
    bgSrc.querySelector('img').src = tall;
  }
  function preload(urls) { [].concat(urls).forEach(u => { const i = new Image(); i.decoding = 'async'; i.src = u; }); }
  function say(msg) { if (!live) return; live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 60); }

  function btn(label, onclick, o = {}) {
    return h('button', {
      type: 'button', class: 'btn ' + (o.kind || ''), id: o.id, 'aria-label': o.aria, disabled: o.disabled || null,
      onclick: e => { if (!o.quiet) play('tap'); onclick && onclick(e); }
    }, o.iconBefore ? icon(o.iconBefore) : null, label, o.icon ? icon(o.icon) : null);
  }

  // A screen replaces the stage. Focus goes to the element marked data-focus, else the first heading.
  function screen(kids, opts = {}) {
    closeDialog(true);
    app.classList.toggle('home', !!opts.home);
    document.body.classList.toggle('home', !!opts.home);
    stage.replaceChildren(...[].concat(kids).filter(Boolean));
    const target = stage.querySelector('[data-focus]') || stage.querySelector('h1, h2');
    if (target) { if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); }
    if (opts.announce) say(opts.announce);
  }

  // One reusable modal that never scrolls. Content is either pages (arrays) or, with o.pack, a flat list of
  // blocks that is packed into as many pages as the screen needs. BREAK forces a new page.
  const BREAK = { pageBreak: true };
  function openDialog(title, content, o = {}) {
    if (!dlg.open) opener = document.activeElement;
    let pages = o.pack ? null : (Array.isArray(content) && Array.isArray(content[0]) ? content : [content]);
    let i = 0;
    const shell = (kids, withNav) => {
      const h2 = h('h2', { id: 'pc-dlg-title', tabindex: '-1', text: title });
      const x = h('button', { class: 'xbtn', type: 'button', 'aria-label': 'Close', onclick: () => closeDialog() }, icon('x'));
      const n = pages ? pages.length : 2;
      const nav = withNav ? h('div', { class: 'pager' },
        btn('Back', () => { i--; render(); }, { kind: 'plain', iconBefore: 'back', disabled: i === 0 }),
        h('span', { class: 'pn' }, 'Page ' + (i + 1) + ' of ' + n),
        btn('Next', () => { i++; render(); }, { kind: 'plain', icon: 'next', disabled: i >= n - 1 })) : null;
      const body = h('div', { class: 'dlg-body' }, kids);
      dlg.replaceChildren(h('div', { class: 'dlg-in' },
        h('div', { class: 'dlg-head' }, h2, x),
        PC.notice ? h('p', { class: 'dlg-notice', role: 'note' }, PC.notice) : null,
        o.tabs ? o.tabs : null, body,
        (nav || o.foot) ? h('div', { class: 'dlg-foot' }, nav, o.foot || null) : null));
      return { body, h2 };
    };
    const pack = blocks => {
      const groups = [[]];
      blocks.flat(Infinity).filter(Boolean).forEach(b => (b === BREAK ? groups.push([]) : groups[groups.length - 1].push(b)));
      const out = [];
      for (const g of groups.filter(x => x.length)) {
        let s = 0;
        while (s < g.length) {
          let e = g.length;
          const { body } = shell(g.slice(s, e), true);
          while (e > s + 1 && body.scrollHeight > body.clientHeight + 1) { e--; body.replaceChildren(...g.slice(s, e)); }
          out.push(g.slice(s, e)); s = e;
        }
      }
      return out.length ? out : [[]];
    };
    const render = () => {
      const { h2 } = shell(pages[i], pages.length > 1);
      h2.focus();
      if (pages.length > 1) say('Page ' + (i + 1) + ' of ' + pages.length);
    };
    dlg.onclosed = o.onClose || null;
    if (!dlg.open) { shell([], false); dlg.showModal(); play('open'); }
    if (o.pack) pages = pack(content);
    i = Math.max(0, Math.min(o.page || 0, pages.length - 1));
    render();
  }
  function closeDialog(silent) {
    if (!dlg || !dlg.open) return;
    dlg.close();
    if (!silent) play('close');
    if (!silent && opener && document.contains(opener)) opener.focus();
  }

  function boot(cfg) {
    const start = () => {
      Object.assign(S, store.get('settings', {}));
      bar = h('header', { class: 'bar' });
      app = h('div', { class: 'app' }, bar,
        stage = h('main', { class: 'stage', id: 'main' }),
        live = h('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' }));
      dlg = h('dialog', { class: 'dlg', 'aria-labelledby': 'pc-dlg-title' });
      dlg.addEventListener('close', () => { if (dlg.onclosed) { const cb = dlg.onclosed; dlg.onclosed = null; cb(); } });
      art = cfg.art || {};
      bgEl = h('div', { class: 'bg', 'aria-hidden': 'true' },
        bgSrc = h('picture', null, h('source', { media: '(min-aspect-ratio: 1/1)', srcset: art.wide }),
          h('img', { src: art.tall, alt: '', decoding: 'async' })));
      const bg = bgEl;
      document.body.replaceChildren(bg, app, dlg);
      applySettings();
      // show the reading-position marker only to keyboard users
      addEventListener('keydown', e => { if (['Tab', 'Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) document.documentElement.classList.add('kbd'); }, true);
      addEventListener('pointerdown', () => document.documentElement.classList.remove('kbd'), true);
      cfg.ready();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }

  Object.assign(PC, { h, icon, I, store, S, setSetting, applySettings, play, say, btn, screen, openDialog, closeDialog, boot, BREAK, setScene, preload });
  // live references (Object.assign would copy today's null instead of the getter)
  Object.defineProperties(PC, { bar: { get: () => bar }, stage: { get: () => stage }, dlg: { get: () => dlg } });
})();
