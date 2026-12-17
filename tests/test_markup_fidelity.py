"""
Markup fidelity: the DOM React renders (legacy scripts blocked) must equal the DOM the browser builds
from the ORIGINAL index.html body markup (JavaScript disabled). Compared per element, in document order:
tag, every attribute (class/id/data-*/aria-*/…, inline style normalised through CSSOM), form default
values, and visible text (whitespace-normalised). Inline on* handlers are compared separately (see below).
"""
import sys, json; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *

WALK = r"""
(rootSel) => {
  const root = rootSel === 'body' ? document.body : document.querySelector(rootSel);
  const out = [], handlers = [];
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const walk = (el) => {
    if (el.tagName === 'SCRIPT') return;                      // original body contains the (non-rendered) script tags
    const attrs = {};
    for (const a of el.attributes) {
      if (/^on/.test(a.name)) { handlers.push([el.id || el.tagName, a.name, a.value.trim()]); continue; }
      if (a.name === 'style') { attrs.style = [...el.style].map(p => p + ':' + el.style.getPropertyValue(p) + (el.style.getPropertyPriority(p)?'!':'')).sort().join(';'); continue; }
      attrs[a.name] = a.value;
    }
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('');
    out.push({ tag: el.tagName, attrs, text: norm(own), val: ('value' in el && el.tagName!=='LI' && el.tagName!=='BUTTON' && el.tagName!=='OPTION') ? el.value : undefined,
               checked: el.checked, selectedIndex: el.tagName==='SELECT' ? el.selectedIndex : undefined });
    for (const c of el.children) walk(c);
  };
  for (const c of root.children) walk(c);
  return { out, handlers };
}
"""
serve(ORIG_DIR, 8801); serve(DIST_DIR, 8802)
with sync_playwright() as p:
    b, c, page, e1, _ = open_page(p, 'http://127.0.0.1:8801/index.html', js=False)
    orig = page.evaluate(WALK, 'body'); b.close()
    b, c, page, e2, _ = open_page(p, 'http://127.0.0.1:8802/index.html', block=r'/legacy/')
    page.wait_for_timeout(1500)
    mig = page.evaluate(WALK, '#root'); b.close()

O, M = orig['out'], mig['out']
print(f'elements: original={len(O)} migrated={len(M)}')
bad = 0
for i, (a, m) in enumerate(zip(O, M)):
    if a != m:
        bad += 1
        if bad <= 12:
            print(f'MISMATCH #{i} <{a["tag"]} id={a["attrs"].get("id")}> vs <{m["tag"]} id={m["attrs"].get("id")}>')
            for k in sorted(set(a['attrs']) | set(m['attrs'])):
                if a['attrs'].get(k) != m['attrs'].get(k): print('   attr', k, repr(a['attrs'].get(k))[:80], '!=', repr(m['attrs'].get(k))[:80])
            for k in ('text', 'val', 'checked', 'selectedIndex'):
                if a[k] != m[k]: print('   ', k, repr(a[k])[:80], '!=', repr(m[k])[:80])
print('element-level mismatches:', bad if len(O) == len(M) else f'{bad} (+ length differs)')
print('original inline handlers:', len(orig['handlers']), '| migrated DOM inline on* attributes:', len(mig['handlers']), '(expected 0: now React props)')
json.dump(orig['handlers'], open('/tmp/orig_handlers.json', 'w'))
sys.exit(0 if (bad == 0 and len(O) == len(M)) else 1)
