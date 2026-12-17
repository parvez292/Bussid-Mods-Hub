"""Shared helpers for the differential tests."""
import re, hashlib
from harness import *
SIG = r"""
() => {
  const vis = e => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const ids = sel => [...document.querySelectorAll(sel)].filter(vis).map(e => e.id || e.className).join(',');
  const lsKeys = Object.keys(localStorage).sort().map(k => k + '=' + String(localStorage.getItem(k)).slice(0, 40)).join('|');
  const vals = [...document.querySelectorAll('input,textarea,select')].map(e => (e.type==='checkbox'||e.type==='radio') ? +e.checked : e.value).join('\u0001');
  const hiddenIds = [...document.querySelectorAll('.hidden')].map(e => e.id).join(',');
  const toast = (document.getElementById('toast') || {}).textContent || '';
  return JSON.stringify({
    views: ids('.view.active, [id$="-view"].active'), modals: ids('.modal-backdrop'), screens: ids('[id$="-screen"]'),
    overlays: ids('#share-overlay,#lightbox,#fab-menu,#livesupport-view'),
    toast: toast.trim().slice(0, 80), htmlAttrs: [...document.documentElement.attributes].map(a => a.name + '=' + a.value).sort().join(';'),
    bodyClass: document.body.className, ls: lsKeys, vals, hiddenIds, hash: location.hash
  });
}
"""

CLICK = r"""
(sel) => { const el = document.querySelector(sel); if (!el) return 'notfound'; el.click(); return 'ok'; }
"""
def settle(page):
    page.wait_for_function("() => { const l = document.getElementById('loading-screen'); return l && (getComputedStyle(l).display === 'none' || l.classList.contains('hidden')) && document.body.classList.contains('guest-mode'); }", timeout=25000)
    page.wait_for_timeout(2500)

def run_clicks(p, port, items):
    nav = {'armed': False, 'attempts': []}
    b, c, page, errs, _ = open_page(p, f'http://127.0.0.1:{port}/index.html', nav=nav)
    settle(page); errs.clear(); nav['armed'] = True
    page.on('dialog', lambda d: d.dismiss())
    res = []
    for it in items:
        before = len(errs)
        try:
            r = page.evaluate(CLICK, it['sel']); page.wait_for_timeout(60); sig = page.evaluate(SIG)
        except Exception as e:
            r, sig = 'EVAL-FAIL ' + str(e)[:60], ''
        new = [re.sub(r'^Uncaught\s+', '', m)[:90] for k, m in errs[before:] if k == 'pageerror']
        res.append((r, hashlib.md5(sig.encode()).hexdigest()[:8], sig, new, len(nav['attempts'])))
    b.close()
    return res
