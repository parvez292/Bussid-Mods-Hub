"""
PWA test: serve dist/ under the GitHub-Pages sub-path (/Bussid-Mods-Hub/), then check
manifest + icons, service-worker registration/scope/activation, Chrome's own installability verdict,
precache contents, and that the app boots OFFLINE (server shut down). CDN SDKs are swapped for local copies
of the same pinned versions so the page can run fully offline in the sandbox.
"""
import sys, os, re, json, shutil; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from harness import *
from PIL import Image

SUB = 'Bussid-Mods-Hub'
site = '/tmp/pwa_root'; shutil.rmtree(site, ignore_errors=True)
shutil.copytree(DIST_DIR, f'{site}/{SUB}')
os.makedirs(f'{site}/{SUB}/vendor')
for f in ('app', 'auth', 'firestore', 'analytics'):
    shutil.copy(f'{DEPS}/firebase/firebase-{f}-compat.js', f'{site}/{SUB}/vendor/')
shutil.copy(f'{DEPS}/@emailjs/browser/dist/email.min.js', f'{site}/{SUB}/vendor/')
idx = open(f'{site}/{SUB}/index.html', encoding='utf-8').read()
idx = re.sub(r'https://www\.gstatic\.com/firebasejs/10\.14\.0/', './vendor/', idx)
idx = idx.replace('https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js', './vendor/email.min.js')
open(f'{site}/{SUB}/index.html', 'w', encoding='utf-8').write(idx)

ok = True
def check(name, cond, detail=''):
    global ok; ok &= bool(cond); print(('PASS ' if cond else 'FAIL ') + name + (f'  [{detail}]' if detail else ''))

srv = serve(site, 8810)
base = f'http://127.0.0.1:8810/{SUB}/'
with sync_playwright() as p:
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='allow')
    ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1).*'), lambda r: r.fulfill(status=200, body='/* offline-stub */', content_type='text/css') if 'fonts.googleapis' in r.request.url else r.abort())
    page = ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)[:160]))
    page.goto(base, wait_until='load')

    # --- manifest + icons
    href = page.evaluate("document.querySelector('link[rel=manifest]').href")
    man = json.loads(page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.text())"))
    check('manifest is linked and parses', href.endswith(f'/{SUB}/manifest.json'), href)
    check('manifest has name/short_name/start_url/scope/display', all(k in man for k in ('name', 'short_name', 'start_url', 'scope', 'display')) and man['display'] == 'standalone')
    sizes = {}
    for ic in man['icons']:
        u = base + ic['src']; r = page.evaluate("u => fetch(u).then(r => r.status)", u)
        im = Image.open(f"{site}/{SUB}/{ic['src']}"); sizes[ic['src']] = (r, im.size)
        check(f"icon {ic['src']} ({ic['purpose']}) served 200 and is {ic['sizes']}", r == 200 and f'{im.size[0]}x{im.size[1]}' == ic['sizes'])
    check('has 192, 512 and a maskable icon', {'any', 'maskable'} <= {i['purpose'] for i in man['icons']} and {'192x192', '512x512'} <= {i['sizes'] for i in man['icons']})
    for ref in re.findall(r'(?:href|content)="(\./icons/[^"]+|\./icon-192\.png)"', idx):
        check(f'index.html reference {ref} exists', os.path.exists(f'{site}/{SUB}/{ref[2:]}'))

    # --- service worker
    reg = page.evaluate("""async () => { const r = await navigator.serviceWorker.ready;
        for (let i = 0; i < 50 && r.active && r.active.state !== 'activated'; i++) await new Promise(res => setTimeout(res, 100));
        return { scope: r.scope, state: r.active && r.active.state, script: r.active && r.active.scriptURL }; }""")
    check('service worker active', reg['state'] == 'activated', reg['state'])
    check('scope is the GitHub-Pages sub-path', reg['scope'] == base, reg['scope'])
    check('script is sw.js', reg['script'].endswith(f'/{SUB}/sw.js'))
    page.wait_for_timeout(1500)
    cached = page.evaluate("""async () => { const out = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname); return out; }""")
    shell = next((v for k, v in cached.items() if k.startswith('bmh-shell-')), [])
    check('app shell precached', len(shell) >= 24, f'{len(shell)} entries')
    check('index, bundle, legacy core, manifest, icons all cached',
          all(any(x.endswith(s) for x in shell) for s in (f'/{SUB}/', 'legacy/01-app-core.js', 'legacy/10-bmh-i18n.js', 'manifest.json', 'icons/icon-512.png', 'icon-192.png')) and any('/assets/index-' in x and x.endswith('.js') for x in shell))

    # --- Chrome's own installability verdict (same check that drives the install prompt)
    page.reload(wait_until='load')
    cdp = ctx.new_cdp_session(page)
    cdp.send('Page.enable')
    inst = cdp.send('Page.getInstallabilityErrors')['installabilityErrors']
    check('Chrome installability errors', len(inst) == 0, 'none' if not inst else inst)
    manifest_cdp = cdp.send('Page.getAppManifest')
    check('Chrome parsed manifest without errors', not [e for e in manifest_cdp.get('errors', []) if e.get('critical')], [e['message'] for e in manifest_cdp.get('errors', [])][:3])
    check('page is controlled by the service worker', page.evaluate("!!navigator.serviceWorker.controller"))

    # --- OFFLINE: shut the web server down completely, then reload
    srv.shutdown(); srv.server_close()
    page.reload(wait_until='load')
    page.wait_for_function("() => document.body.classList.contains('guest-mode') || document.getElementById('app')", timeout=20000)
    page.wait_for_timeout(2500)
    off = page.evaluate("""() => ({ root: document.getElementById('root').children.length, app: !!document.getElementById('app'),
        css: [...document.styleSheets].length, fn: typeof navTo, home: !!document.getElementById('home-view') })""")
    check('OFFLINE reload (server stopped): React shell rendered', off['root'] == 29 and off['app'] and off['home'], off)
    check('OFFLINE reload: stylesheets + legacy app logic loaded from cache', off['css'] >= 1 and off['fn'] == 'function')
    page.screenshot(path='/tmp/pwa_offline.png')
    check('no uncaught JS errors during offline boot', not errs, errs[:3])
    browser.close()
print('\nPWA TEST', 'PASSED' if ok else 'FAILED'); sys.exit(0 if ok else 1)
