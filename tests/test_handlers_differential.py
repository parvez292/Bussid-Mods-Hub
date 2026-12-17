"""
Differential behaviour test. Every inline event handler that existed in the original markup is fired
(same order, same target element) in BOTH the original page and the migrated page; after each one we
capture an observable-state signature and any uncaught JS error, then compare the two runs.
Signature = visible views/modals/overlays, toast text, <html>/<body> attributes, localStorage,
form values, element count. Offline (no backend) – both sides see identical conditions.
"""
import sys, json, hashlib, re; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *

COLLECT = r"""
() => {
  const pathOf = (el) => { const parts = []; let n = el;
    while (n && n.nodeType === 1 && !n.id) { const i = [...n.parentNode.children].indexOf(n); parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${i+1})`); n = n.parentNode; }
    return n && n.id ? `#${CSS.escape(n.id)}` + (parts.length ? ' > ' + parts.join(' > ') : '') : null; };
  const out = [];
  for (const el of document.body.querySelectorAll('*')) for (const a of el.attributes) if (/^on/.test(a.name)) out.push({ sel: pathOf(el), ev: a.name.slice(2), code: a.value.trim(), tag: el.tagName, type: el.type||'' });
  return out;
}
"""
from diff_helpers import SIG, settle
FIRE = r"""
([sel, ev, key]) => {
  const el = document.querySelector(sel); if (!el) return 'notfound';
  if (ev === 'click') { el.click(); return 'ok'; }
  if (ev.startsWith('key')) { el.dispatchEvent(new KeyboardEvent(ev, { key: key || 'Enter', bubbles: true, cancelable: true })); return 'ok'; }
  el.dispatchEvent(new Event(ev, { bubbles: ev !== 'error' && ev !== 'scroll' && ev !== 'blur' && ev !== 'focus', cancelable: true })); return 'ok';
}
"""
def run(p, port, items):
    nav = {'armed': False, 'attempts': []}
    b, c, page, errs, _ = open_page(p, f'http://127.0.0.1:{port}/index.html', nav=nav)
    settle(page)
    errs.clear(); nav['armed'] = True      # from now on, reloads/navigations by the app are fenced + recorded
    page.on('dialog', lambda d: d.dismiss())
    navs = []
    page.on('framenavigated', lambda f: navs.append((len(res), f.url[:90])) if f == page.main_frame else None)
    res = []
    for it in items:
        before = len(errs)
        try:
            r = page.evaluate(FIRE, [it['sel'], it['ev'], 'Enter'])
            page.wait_for_timeout(40)
            sig = page.evaluate(SIG)
        except Exception as e:
            r, sig = 'EVAL-FAIL ' + str(e)[:60], ''
        new = [re.sub(r'^Uncaught\s+', '', m)[:90] for k, m in errs[before:] if k == 'pageerror']
        res.append((r, hashlib.md5(sig.encode()).hexdigest()[:8], sig, new, len(nav['attempts'])))
    b.close()
    return res

serve(ORIG_DIR, 8801); serve(DIST_DIR, 8802)
with sync_playwright() as p:
    b, c, page, _, _ = open_page(p, 'http://127.0.0.1:8801/index.html', js=False)
    items = [i for i in page.evaluate(COLLECT) if i['sel']]; b.close()
    # skip handlers that would navigate the page away / sign out in a way that makes the sequence non-comparable
    skip = re.compile(r'location\.|reload\(|window\.open', re.I)   # page reloads performed by the app are fenced by the harness and compared, not skipped
    runnable = [i for i in items if not skip.search(i['code'])]
    print(f'handlers: {len(items)} total, {len(runnable)} fired, {len(items)-len(runnable)} skipped (navigation/sign-out)')
    import os
    O = run(p, 8801, runnable)
    # CONTROL=1 -> compare the original with a second run of the ORIGINAL (measures the app's own run-to-run nondeterminism)
    M = run(p, 8801 if os.environ.get('CONTROL') else 8802, runnable)

diff = 0; same_err = 0; err_total = 0
for it, o, m in zip(runnable, O, M):
    if o[3]: err_total += 1
    if o[3] == m[3] and o[3]: same_err += 1
    if o[0] != m[0] or o[1] != m[1] or o[3] != m[3] or o[4] != m[4]:
        diff += 1
        if diff <= 15:
            print(f'DIFF {it["ev"]}@{it["sel"][-50:]}  code={it["code"][:50]!r}\n   orig: {o[0]} {o[1]} err={o[3]}\n   migr: {m[0]} {m[1]} err={m[3]}')
            if o[2] and m[2] and o[2] != m[2]:
                a, b2 = json.loads(o[2]), json.loads(m[2])
                for k in a:
                    if a[k] != b2[k]: print('      field', k, ':', str(a[k])[:70], '!=', str(b2[k])[:70])
# reload parity: cumulative count of reload attempts must evolve identically
ro = [r[4] for r in O]; rm = [r[4] for r in M]
steps = [i for i in range(len(ro)) if ro[i] != (ro[i-1] if i else 0)]
print(f'\nreload/navigation attempts fenced: original={ro[-1]}, migrated={rm[-1]}; first at step(s) {steps[:6]} -> ' + ('IDENTICAL' if ro == rm else 'DIFFERENT'))
print(f'\nresult: {len(runnable)-diff}/{len(runnable)} handlers behave identically; handlers raising JS errors in original: {err_total} (identical error in migrated: {same_err})')
sys.exit(0 if diff == 0 else 1)
