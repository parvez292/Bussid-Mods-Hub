"""
Shared Playwright harness: loads the ORIGINAL index.html and the MIGRATED dist/ build under identical,
offline-safe conditions so their behaviour can be compared.

External CDNs are answered from local npm copies (same pinned versions) so the page can boot without internet:
  firebase 10.14.0 compat SDKs, @emailjs/browser v3, Font Awesome 6.5.1 (CSS + webfonts).
All other third-party requests (Firebase backend, imgbb, postimg, onrender, Google Fonts) are aborted/stubbed.
"""
import http.server, socketserver, threading, os, re, mimetypes, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEPS = os.environ.get('TEST_DEPS', os.path.join(ROOT, 'tests', '.deps', 'node_modules'))   # created by tests/setup.sh
ORIG_DIR = os.environ.get('ORIG_DIR', os.path.join(ROOT, 'reference', 'original'))          # the untouched original index.html
DIST_DIR = os.environ.get('DIST_DIR', os.path.join(ROOT, 'dist'))                           # output of `npm run build`

def serve(directory, port):
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=directory, **k)
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', port), H)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

LOCAL = {
  r'gstatic\.com/firebasejs/10\.14\.0/(firebase-[a-z]+-compat\.js)': lambda m: f'{DEPS}/firebase/{m.group(1)}',
  r'cdn\.jsdelivr\.net/npm/@emailjs/browser@3/dist/email\.min\.js': lambda m: f'{DEPS}/@emailjs/browser/dist/email.min.js',
  r'cdnjs\.cloudflare\.com/ajax/libs/font-awesome/6\.5\.1/css/all\.min\.css': lambda m: f'{DEPS}/@fortawesome/fontawesome-free/css/all.min.css',
  r'cdnjs\.cloudflare\.com/ajax/libs/font-awesome/6\.5\.1/webfonts/(.+)$': lambda m: f'{DEPS}/@fortawesome/fontawesome-free/webfonts/{m.group(1)}',
}

def install_routes(context, log, nav=None):
    """nav: dict {'armed': bool, 'attempts': []} — when armed, any further main-frame document request
    (i.e. location.reload()/navigation by the app) is aborted and recorded instead of being performed."""
    def handler(route):
        url = route.request.url
        if url.startswith('http://127.0.0.1'):
            if nav is not None and nav['armed'] and route.request.is_navigation_request() and route.request.resource_type == 'document':
                nav['attempts'].append(url)
                return route.abort()
            return route.continue_()
        for pat, fn in LOCAL.items():
            m = re.search(pat, url)
            if m:
                p = fn(m)
                if os.path.exists(p):
                    ctype = mimetypes.guess_type(p)[0] or 'application/octet-stream'
                    return route.fulfill(status=200, body=open(p, 'rb').read(), content_type=ctype, headers={'access-control-allow-origin': '*'})
        if 'i.postimg.cc' in url:   # 1x1 transparent PNG so <img onerror> does not fire in offline tests
            png = bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082')
            return route.fulfill(status=200, body=png, content_type='image/png')
        if 'fonts.googleapis.com' in url:
            return route.fulfill(status=200, body='/* offline */', content_type='text/css')
        log.append(('blocked', url[:110]))
        return route.abort()
    context.route('**/*', handler)

def open_page(p, url, viewport=(390, 844), js=True, block=None, mobile=True, nav=None):
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={'width': viewport[0], 'height': viewport[1]}, java_script_enabled=js,
                              device_scale_factor=1, is_mobile=mobile, has_touch=mobile, service_workers='block')
    log = []
    install_routes(ctx, log, nav)
    if block:
        ctx.route(re.compile(block), lambda r: r.abort())
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(('pageerror', str(e)[:200])))
    page.on('console', lambda m: errors.append(('console.' + m.type, m.text[:200])) if m.type in ('error', 'warning') else None)
    page.goto(url, wait_until='load')
    return browser, ctx, page, errors, log
