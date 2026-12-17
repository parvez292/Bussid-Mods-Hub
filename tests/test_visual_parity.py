"""
Visual parity: screenshot the ORIGINAL and the MIGRATED build at phone / tablet / desktop sizes for several
views (reached through the app's own navTo()), then pixel-diff them. Animated decoration (snow canvas, aurora)
is frozen via reduced-motion + hidden canvas so the diff measures layout/colour/typography, not randomness.
"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *
from PIL import Image, ImageChops
import io, os

VIEWPORTS = {'phone': (390, 844, True), 'tablet': (820, 1180, True), 'desktop': (1366, 800, False)}
VIEWS = ['home', 'search', 'create', 'about', 'privacy', 'contact', 'leaderboard']
FREEZE = "document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important} #bmh-snow,#bmh-aurora,#bmh-frost{display:none!important}'}))"

def shoot(p, port, vp, view):
    w, h, mob = VIEWPORTS[vp]
    b, c, page, errs, _ = open_page(p, f'http://127.0.0.1:{port}/index.html', viewport=(w, h), mobile=mob)
    page.emulate_media(reduced_motion='reduce')
    # settled = loading screen dismissed AND the offline auth callback has run (guest session); then a grace period
    page.wait_for_function("() => { const l = document.getElementById('loading-screen'); return l && (getComputedStyle(l).display === 'none' || l.classList.contains('hidden')) && document.body.classList.contains('guest-mode'); }", timeout=25000)
    page.wait_for_timeout(2500)
    page.evaluate(FREEZE)
    page.evaluate(f"() => {{ try {{ navTo('{view}') }} catch (e) {{}} }}")
    page.wait_for_timeout(1200)
    png = page.screenshot(full_page=False)
    b.close()
    return Image.open(io.BytesIO(png)).convert('RGB')

serve(ORIG_DIR, 8801); serve(DIST_DIR, 8802)
os.makedirs('/tmp/visual', exist_ok=True)
worst = 0; rows = []
with sync_playwright() as p:
    for vp in VIEWPORTS:
        for view in VIEWS:
            a = shoot(p, 8801, vp, view); m = shoot(p, 8802, vp, view)
            if a.size != m.size: rows.append((vp, view, 'SIZE MISMATCH', a.size, m.size)); worst = 100; continue
            diff = ImageChops.difference(a, m).convert('L').point(lambda v: 255 if v > 24 else 0)
            pct = 100 * sum(1 for v in diff.tobytes() if v) / (a.size[0] * a.size[1])
            worst = max(worst, pct); rows.append((vp, view, f'{pct:.3f}%'))
            if pct > 0.05:
                a.save(f'/tmp/visual/{vp}_{view}_orig.png'); m.save(f'/tmp/visual/{vp}_{view}_migr.png'); diff.save(f'/tmp/visual/{vp}_{view}_diff.png')
            elif (vp, view) in (('phone', 'home'), ('desktop', 'home')):
                a.save(f'/tmp/visual/{vp}_{view}_orig.png'); m.save(f'/tmp/visual/{vp}_{view}_migr.png')
for r in rows: print(*r)
print(f'worst differing-pixel ratio: {worst:.3f}%')
sys.exit(0 if worst < 0.5 else 1)
