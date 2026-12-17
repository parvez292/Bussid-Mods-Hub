"""
Runtime-created / script-wired UI: after boot, collect every VISIBLE clickable element (buttons, role=button, chips,
in-page anchors, tabindex items) from the ORIGINAL page, click the same elements in the same order in both pages, and
compare observable state (same signature as test_handlers_differential) + uncaught errors + fenced reload attempts.
Also verifies the native `change` listener kept for #maint-end-inp (fires on commit, NOT on every keystroke).
"""
import sys, json, hashlib, re; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *
import diff_helpers as L

serve(ORIG_DIR, 8801); serve(DIST_DIR, 8802)
CLICKABLES = r"""
() => {
  const pathOf = (el) => { const parts = []; let n = el;
    while (n && n.nodeType === 1 && !n.id) { const i = [...n.parentNode.children].indexOf(n); parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${i+1})`); n = n.parentNode; }
    return n && n.id ? `#${CSS.escape(n.id)}` + (parts.length ? ' > ' + parts.join(' > ') : '') : null; };
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.pointerEvents !== 'none'; };
  const out = [];
  for (const el of document.querySelectorAll('button, [role=button], .chip, a[href^="#"], a:not([href]), [tabindex="0"], .bnav-item, .tab, .pill')) {
    if (!vis(el)) continue; if (el.closest('#toast')) continue;
    if (el.tagName === 'A' && el.getAttribute('target') === '_blank') continue;
    const p = pathOf(el); if (p) out.push({ sel: p, label: (el.textContent || el.getAttribute('aria-label') || el.className || '').trim().slice(0, 30) });
  }
  return out;
}
"""
with sync_playwright() as p:
    nav = {'armed': False, 'attempts': []}
    b, c, page, errs, _ = open_page(p, 'http://127.0.0.1:8801/index.html', nav=nav)
    L.settle(page); items = page.evaluate(CLICKABLES); b.close()
    print(f'visible clickable elements discovered on the original home screen: {len(items)}')
    O = L.run_clicks(p, 8801, items); M = L.run_clicks(p, 8802, items)

diff = 0
for it, o, m in zip(items, O, M):
    if o[:2] != m[:2] or o[3] != m[3] or o[4] != m[4]:
        diff += 1
        if diff <= 12:
            print(f'DIFF click "{it["label"]}" @ {it["sel"][-60:]}\n   orig: {o[0]} {o[1]} err={o[3]} reloads={o[4]}\n   migr: {m[0]} {m[1]} err={m[3]} reloads={m[4]}')
            if o[2] and m[2]:
                a, b2 = json.loads(o[2]), json.loads(m[2])
                for k in a:
                    if a[k] != b2[k]: print('      field', k, ':', str(a[k])[:70], '!=', str(b2[k])[:70])
fired = sum(1 for o in O if o[0] == 'ok')
print(f'\nresult: {len(items)-diff}/{len(items)} clicks behave identically ({fired} actually dispatched; reload attempts orig={O[-1][4]} migr={M[-1][4]})')

# ---- native change listener on #maint-end-inp ----
with sync_playwright() as p:
    b, c, page, errs, _ = open_page(p, 'http://127.0.0.1:8802/index.html')
    L.settle(page)
    r = page.evaluate("""() => { let n = 0; window.saveMaintenanceSettings = () => { n++; };
      const el = document.getElementById('maint-end-inp');
      const kinds = {}; kinds.type = el.type;
      el.dispatchEvent(new Event('input', { bubbles: true })); const afterInput = n;
      el.dispatchEvent(new Event('change', { bubbles: true })); const afterChange = n;
      return { type: el.type, afterInput, afterChange }; }""")
    print('native change listener (migrated):', r, '-> OK' if (r['afterInput'] == 0 and r['afterChange'] == 1) else '-> PROBLEM')
    b.close()
sys.exit(0 if diff == 0 and r['afterInput'] == 0 and r['afterChange'] == 1 else 1)
