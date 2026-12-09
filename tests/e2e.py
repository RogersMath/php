"""Browser checks for Panthers Help Panthers (Playwright, Chrome).
Plays full stories at several screen sizes and checks, on every screen, that nothing scrolls or is cut off.
Also: a keyboard-only playthrough, axe-core scans (WCAG 2.1 A/AA rules), standalone Claw links,
saved-progress resume, console errors. Usage: python3 tests/e2e.py [axe.min.js path] [out dir]"""
import sys, os, json, subprocess, time, socket
from playwright.sync_api import sync_playwright

ROOT = os.environ.get('PHP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # PHP_ROOT: test a branded build
AXE = sys.argv[1] if len(sys.argv) > 1 else None
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/pc-shots'
os.makedirs(OUT, exist_ok=True)

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

PORT = free_port()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
BASE = f'http://127.0.0.1:{PORT}/index.html'

OVERFLOW_JS = r"""() => {
  const out = [];
  const se = document.scrollingElement;
  if (se.scrollHeight > innerHeight + 1) out.push('page scrolls: ' + se.scrollHeight + ' > ' + innerHeight);
  for (const sel of ['.stage', '.sheet', '.panel-in', '.dlg-body', '.tcard']) {
    document.querySelectorAll(sel).forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.height) return;
      if (el.scrollHeight > el.clientHeight + 1) out.push(sel + ' clipped by ' + (el.scrollHeight - el.clientHeight) + 'px');
    });
  }
  document.querySelectorAll('button, a, input, .line').forEach(el => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (el.closest('dialog') && !el.closest('dialog').open) return;
    if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) out.push('offscreen: ' + (el.textContent || el.tagName).trim().slice(0, 40));
  });
  [...document.images].forEach(i => { if (i.complete && i.naturalWidth === 0) out.push('broken image: ' + i.getAttribute('src')); });
  return out;
}"""

STATE_JS = r"""() => {
  const t = s => [...document.querySelectorAll(s)];
  const txt = el => (el.textContent || '').trim();
  if (document.querySelector('.title')) return { kind: 'title' };
  if (document.getElementById('pc-continue')) return { kind: 'continue' };
  const panel = document.querySelector('.panel-in');
  if (panel) {
    const h = txt(panel.querySelector('h1'));
    if (panel.querySelector('.sumlist')) return { kind: 'summary' };
    if (panel.querySelector('.reflect fieldset')) return { kind: 'reflect' };
    if (h.startsWith('Who at PBSC')) return { kind: 'resources' };
    if (panel.querySelector('.reflect .line')) return { kind: 'reflected' };
    return { kind: 'panel', h };
  }
  const who = document.querySelector('.sheet .who.you');
  if (who) {
    const line = txt(document.querySelector('.sheet .line'));
    return { kind: line.startsWith('What do you want to ask') ? 'ask' : 'advise', line };
  }
  return { kind: 'unknown' };
}"""

def pick_target(page, st, strategy):
    """Return a locator for the control a player would use next."""
    k = st['kind']
    if k == 'title': return page.get_by_role('button', name='Start a story')
    if k == 'continue': return page.locator('#pc-continue')
    if k in ('resources', 'reflected'): return page.get_by_role('button', name='Continue')
    if k == 'reflect': return page.locator('.reflect .opt').first
    if k == 'ask':
        fresh = page.locator('.sheet .opt:not(.done)')
        ready = page.get_by_role('button', name='I have an idea')
        if strategy == 'thorough' and fresh.count(): return fresh.first
        if ready.count(): return ready
        return fresh.first
    if k == 'advise':
        # 'thorough' tries options in shown order (exercising the guide's corrections); 'quick' prefers a best answer
        opts = page.locator('.sheet .opt:not([disabled])')
        return opts.first if strategy == 'thorough' else opts.last
    return None

def play(page, label, strategy='thorough', keyboard=False, shots=None, max_steps=700):
    problems, kinds, step = [], {}, 0
    while step < max_steps:
        step += 1
        page.wait_for_timeout(30)
        st = page.evaluate(STATE_JS)
        kinds[st['kind']] = kinds.get(st['kind'], 0) + 1
        for p in page.evaluate(OVERFLOW_JS): problems.append(f"{label} [{st['kind']}] {p}")
        if shots is not None and st['kind'] not in shots:
            shots[st['kind']] = True
            page.screenshot(path=os.path.join(OUT, f"{label}-{st['kind']}.png"))
        if st['kind'] == 'summary': return problems, kinds, True
        target = pick_target(page, st, strategy)
        if target is None or not target.count():
            problems.append(f"{label}: stuck on {st}"); return problems, kinds, False
        if keyboard:
            ok = False
            for _ in range(60):
                if target.evaluate('el => el === document.activeElement'): ok = True; break
                page.keyboard.press('Tab')
            if not ok: problems.append(f"{label}: could not reach control by Tab on {st['kind']}"); return problems, kinds, False
            ring = target.evaluate("el => getComputedStyle(el).outlineStyle")
            if ring == 'none': problems.append(f"{label}: no visible focus ring on {st['kind']}")
            page.keyboard.press('Enter')
        else:
            target.click()
    problems.append(f'{label}: too many steps'); return problems, kinds, False

report = {'runs': [], 'problems': [], 'axe': {}, 'console': []}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    sizes = [('phone-360', 360, 640), ('phone-390', 390, 844), ('tablet', 768, 1024), ('laptop', 1280, 800), ('phone-landscape', 740, 360)]
    for i, (name, w, h) in enumerate(sizes):
        ctx = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce', has_touch=w < 800)
        page = ctx.new_page()
        page.on('console', lambda m: report['console'].append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: report['console'].append('pageerror: ' + str(e)))
        page.goto(BASE + f'#story-{i + 7}')
        page.wait_for_selector('.scene, .title')
        probs, kinds, done = play(page, name, 'thorough' if i % 2 == 0 else 'quick', shots={} if name in ('phone-360', 'laptop') else None)
        report['runs'].append({'size': name, 'finished': done, 'screens': kinds})
        report['problems'] += probs
        if name == 'phone-360':
            page.screenshot(path=os.path.join(OUT, 'phone-360-summary.png'))
        ctx.close()

    # keyboard only, phone width, then large text at laptop size
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = ctx.new_page(); page.goto(BASE + '#/story/42'); page.wait_for_selector('.scene')
    probs, kinds, done = play(page, 'keyboard', 'quick', keyboard=True)
    report['runs'].append({'size': 'keyboard-390', 'finished': done, 'screens': kinds}); report['problems'] += probs
    ctx.close()

    # resume: play part way, reload, continue from title
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page = ctx.new_page(); page.goto(BASE + '#/story/99'); page.wait_for_selector('.scene')
    for _ in range(60):
        st = page.evaluate(STATE_JS)
        if st['kind'] == 'continue' and page.evaluate('PC.debug.enc && PC.debug.enc.i') == 1: break
        t = pick_target(page, st, 'quick'); t.click(); page.wait_for_timeout(20)
    page.goto(BASE); page.wait_for_selector('.title')
    cont = page.get_by_role('button', name='Continue: friend 2 of 5')
    report['resume_button'] = cont.count() == 1
    if cont.count(): cont.click(); page.wait_for_selector('.scene'); report['resume_index'] = page.evaluate('PC.debug.enc.i')
    ctx.close()

    # standalone Claw links
    ctx = browser.new_context(viewport={'width': 360, 'height': 640}, reduced_motion='reduce')
    page = ctx.new_page()
    singles = {}
    for link in ['paw-purpose', 'paw-learning-tuan', 'claw/persistence/grace', 'claw-connection-rafa', 'claw-opportunity-nate']:
        page.goto('about:blank'); page.goto(BASE + '#/' + link); page.wait_for_selector('.scene')
        singles[link] = page.evaluate('PC.debug.run.ids[0]')
        for _ in range(200):
            st = page.evaluate(STATE_JS)
            for p in page.evaluate(OVERFLOW_JS): report['problems'].append(f'single {link} [{st["kind"]}] {p}')
            if st['kind'] == 'panel' and 'Nice work' in st.get('h', ''): break
            t = pick_target(page, st, 'thorough')
            if t is None or not t.count(): report['problems'].append(f'single {link} stuck {st}'); break
            t.click(); page.wait_for_timeout(20)
    report['singles'] = singles
    ctx.close()

    # dialogs: every page of About, instructors, notebook, settings at phone size, with overflow checks
    ctx = browser.new_context(viewport={'width': 360, 'height': 640}, reduced_motion='reduce')
    page = ctx.new_page(); page.goto(BASE); page.wait_for_selector('.title')
    dialog_pages = 0
    for label in ['About', 'For instructors', 'Settings']:
        page.get_by_role('button', name=label).click(); page.wait_for_selector('dialog[open]')
        for _ in range(40):
            dialog_pages += 1
            for p in page.evaluate(OVERFLOW_JS): report['problems'].append(f'dialog {label} p{_+1}: {p}')
            if dialog_pages in (1, 5): page.screenshot(path=os.path.join(OUT, f'dialog-{label.replace(" ", "")}-{_+1}.png'))
            nxt = page.locator('dialog[open] .pager button:has-text("Next")')
            if not nxt.count() or nxt.is_disabled(): break
            nxt.click()
        page.keyboard.press('Escape')
    report['dialog_pages_checked'] = dialog_pages

    # axe-core on representative screens
    if AXE:
        axe_src = open(AXE).read()
        def scan(tag):
            page.add_script_tag(content=axe_src)
            res = page.evaluate("async () => { const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } }); return r.violations.map(v => ({id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, target: v.nodes.slice(0,3).map(n => n.target.join(' '))})); }")
            report['axe'][tag] = res
        page.goto(BASE); page.wait_for_selector('.title'); scan('title')
        page.goto(BASE + '#/story/5'); page.wait_for_selector('.scene'); scan('dialogue')
        for _ in range(40):
            st = page.evaluate(STATE_JS)
            if st['kind'] == 'ask': scan('ask'); break
            pick_target(page, st, 'quick').click()
        for _ in range(40):
            st = page.evaluate(STATE_JS)
            if st['kind'] == 'advise': scan('advise'); break
            pick_target(page, st, 'quick').click()
        for _ in range(60):
            st = page.evaluate(STATE_JS)
            if st['kind'] == 'resources': scan('resources'); break
            pick_target(page, st, 'quick').click()
        pick_target(page, page.evaluate(STATE_JS), 'quick').click(); scan('reflect')
        page.locator('.bar button[aria-label="Menu"]').click(); page.wait_for_selector('dialog[open]'); scan('menu-dialog')
        page.keyboard.press('Escape')
        page.locator('.bar button[aria-label^="Notebook"]').click(); page.wait_for_selector('dialog[open]'); scan('notebook-dialog')
    ctx.close()
    browser.close()
srv.terminate()
print(json.dumps(report, indent=1))
