/* Migrated verbatim from inline <script id="bmh-zplus"> (original index.html line 29878). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ Z+ Device Intelligence — consent-based device information, optional lightweight benchmark and a transparent 0–100 rating.
           Nothing here runs a benchmark automatically, nothing is written to Firestore without the user's consent, and no value is invented:
           anything the browser does not expose is reported as "Not Available" and is left out of the score (never counted as zero). ═══ */
        (function() {
            'use strict';
            const g = id => document.getElementById(id);
            const el = (tag, cls, txt) => {
                const e = document.createElement(tag);
                if (cls) e.className = cls;
                if (txt != null) e.textContent = txt;
                return e;
            };
            const lang = () => window.bmhLang === 'bn' ? 'bn' : 'en';
            const tx = (en, bn) => lang() === 'bn' ? bn : en;
            const toast = (m, t) => {
                try {
                    showToast(m, t);
                } catch (_) {}
            };
            const uid = () => (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : null;
            const isAdmin = () => {
                try {
                    return typeof _isAdminUser === 'function' && _isAdminUser();
                } catch (_) {
                    return false;
                }
            };
            const clamp = (x, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 100 : b, x));
            const CONSENT_V = 1,
                LS_CONSENT = 'bmh-dev-consent',
                LS_ID = 'bmh-dev-id',
                LS_LAST = 'bmh-dev-last-test',
                LS_SAVED = 'bmh-dev-saved-at',
                LS_NAG = 'bmh-dev-nag';
            const lsGet = k => {
                try {
                    return localStorage.getItem(k);
                } catch (_) {
                    return null;
                }
            };
            const lsSet = (k, v) => {
                try {
                    localStorage.setItem(k, v);
                    return true;
                } catch (_) {
                    return false;
                }
            };
            const lsDel = k => {
                try {
                    localStorage.removeItem(k);
                } catch (_) {}
            };
            const safe = (fn, d) => {
                try {
                    const v = fn();
                    return v === undefined ? d : v;
                } catch (_) {
                    return d;
                }
            };

            /* ───────────── 1 · detection (read-only, no permissions, no fingerprint hash) ───────────── */
            const S_DET = 'detected',
                S_EST = 'estimated',
                S_NA = 'unavailable';
            const row = (label, value, src, note) => ({
                label,
                value: value == null || value === '' ? null : value,
                src: (value == null || value === '') ? S_NA : (src || S_DET),
                note: note || ''
            });
            const mb = n => n == null ? null : (Math.round(n / 1048576 * 10) / 10);

            function parseBrowser(ua, uad, hi) {
                let name = null,
                    ver = null,
                    src = S_EST;
                const brands = (hi && hi.fullVersionList) || (uad && uad.brands) || [];
                const pick = brands.find(b => /Microsoft Edge|Opera|Samsung|Brave|Vivaldi/i.test(b.brand)) || brands.find(b => /Google Chrome|Chrome/i.test(b.brand)) || brands.find(b => /Chromium/i.test(b.brand));
                if (pick) {
                    name = pick.brand.replace(/^Google /, '');
                    ver = pick.version;
                    src = S_DET;
                } else {
                    let m;
                    if ((m = /EdgA?\/([\d.]+)/.exec(ua))) {
                        name = 'Edge';
                        ver = m[1];
                    } else if ((m = /OPR\/([\d.]+)/.exec(ua))) {
                        name = 'Opera';
                        ver = m[1];
                    } else if ((m = /SamsungBrowser\/([\d.]+)/.exec(ua))) {
                        name = 'Samsung Internet';
                        ver = m[1];
                    } else if ((m = /(?:Firefox|FxiOS)\/([\d.]+)/.exec(ua))) {
                        name = 'Firefox';
                        ver = m[1];
                    } else if ((m = /(?:Chrome|CriOS)\/([\d.]+)/.exec(ua))) {
                        name = 'Chrome';
                        ver = m[1];
                    } else if ((m = /Version\/([\d.]+).*Safari/.exec(ua))) {
                        name = 'Safari';
                        ver = m[1];
                    }
                }
                return {
                    name,
                    ver,
                    src
                };
            }

            function parseOS(ua, uad, hi) {
                const plat = uad && uad.platform;
                let name = null,
                    ver = null,
                    src = S_EST,
                    note = '';
                let m;
                if (plat) {
                    name = plat;
                    src = S_DET;
                }
                if (/Android/.test(ua)) {
                    name = 'Android';
                    ver = (/Android ([\d.]+)/.exec(ua) || [])[1] || null;
                } else if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1)) {
                    name = 'iOS / iPadOS';
                    m = /OS (\d+)[_.](\d+)/.exec(ua);
                    ver = m ? m[1] + '.' + m[2] : null;
                    if (/Macintosh/.test(ua)) note = 'iPadOS reports itself as macOS';
                } else if (/Windows NT/.test(ua)) {
                    name = 'Windows';
                    ver = (/Windows NT ([\d.]+)/.exec(ua) || [])[1] || null;
                    if (hi && hi.platformVersion) {
                        ver = parseInt(hi.platformVersion, 10) >= 13 ? '11 or newer' : '10';
                        src = S_DET;
                    } else if (ver === '10.0') {
                        ver = '10 / 11 (browser does not distinguish)';
                    }
                } else if (/Mac OS X/.test(ua)) {
                    name = 'macOS';
                    ver = hi && hi.platformVersion ? hi.platformVersion : null;
                    if (!ver) note = 'Browsers freeze the macOS version in the user agent';
                } else if (/CrOS/.test(ua)) name = 'ChromeOS';
                else if (/Linux/.test(ua) && !name) name = 'Linux';
                if (plat && hi && hi.platformVersion && !ver) ver = hi.platformVersion;
                return {
                    name,
                    ver,
                    src,
                    note
                };
            }

            function webglInfo() {
                const out = {
                    supported: false
                };
                try {
                    const c = document.createElement('canvas');
                    let gl = c.getContext('webgl2'),
                        v = 2;
                    if (!gl) {
                        gl = c.getContext('webgl') || c.getContext('experimental-webgl');
                        v = 1;
                    }
                    if (!gl) return out;
                    out.supported = true;
                    out.version = v;
                    out.versionString = safe(() => gl.getParameter(gl.VERSION), null);
                    out.maxTexture = safe(() => gl.getParameter(gl.MAX_TEXTURE_SIZE), null);
                    out.extensions = safe(() => (gl.getSupportedExtensions() || []).length, null);
                    const ext = safe(() => gl.getExtension('WEBGL_debug_renderer_info'), null);
                    if (ext) {
                        out.vendor = safe(() => gl.getParameter(ext.UNMASKED_VENDOR_WEBGL), null);
                        out.renderer = safe(() => gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), null);
                    }
                    const lose = safe(() => gl.getExtension('WEBGL_lose_context'), null);
                    if (lose) lose.loseContext();
                } catch (_) {}
                return out;
            }

            async function detect() {
                const nav = navigator,
                    scr = window.screen || {},
                    ua = nav.userAgent || '';
                const uad = nav.userAgentData || null;
                let hi = null;
                if (uad && uad.getHighEntropyValues) {
                    /* only version-level hints; the device model / architecture / bitness are deliberately NOT requested */
                    try {
                        hi = await uad.getHighEntropyValues(['platformVersion', 'fullVersionList']);
                    } catch (_) {}
                }
                const touch = nav.maxTouchPoints || 0;
                let type = 'Desktop',
                    typeSrc = S_EST;
                if (uad && typeof uad.mobile === 'boolean' && uad.mobile) {
                    type = 'Mobile';
                    typeSrc = S_DET;
                } else if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Macintosh/.test(ua) && touch > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) type = 'Tablet';
                else if (/Mobi|iPhone|iPod|Android/i.test(ua)) type = 'Mobile';
                const br = parseBrowser(ua, uad, hi),
                    os = parseOS(ua, uad, hi);
                const engine = /Firefox|FxiOS/.test(ua) ? 'Gecko' : (/iPhone|iPad|iPod/.test(ua) ? 'WebKit' : (/Chrome|CriOS|Edg|OPR|SamsungBrowser/.test(ua) ? 'Blink' : (/AppleWebKit/.test(ua) ? 'WebKit' : null)));
                const dpr = window.devicePixelRatio || 1;
                const mq = q => safe(() => window.matchMedia(q).matches, null);
                const gl = webglInfo();
                const conn = nav.connection || nav.mozConnection || nav.webkitConnection || null;
                let est = null;
                if (nav.storage && nav.storage.estimate) {
                    try {
                        est = await nav.storage.estimate();
                    } catch (_) {}
                }
                const navT = safe(() => performance.getEntriesByType('navigation')[0], null);
                const fcp = safe(() => (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime, null);
                const tz = safe(() => Intl.DateTimeFormat().resolvedOptions().timeZone, null);
                const off = -new Date().getTimezoneOffset();
                const utc = 'UTC' + (off >= 0 ? '+' : '-') + String(Math.floor(Math.abs(off) / 60)).padStart(2, '0') + ':' + String(Math.abs(off) % 60).padStart(2, '0');
                const memHeap = safe(() => performance.memory && performance.memory.jsHeapSizeLimit, null);
                const test = (fn) => safe(() => {
                    fn();
                    return true;
                }, false);
                const feat = {
                    serviceWorker: 'serviceWorker' in nav,
                    indexedDB: typeof indexedDB !== 'undefined',
                    localStorage: test(() => {
                        localStorage.setItem('__t', '1');
                        localStorage.removeItem('__t');
                    }),
                    sessionStorage: test(() => {
                        sessionStorage.setItem('__t', '1');
                        sessionStorage.removeItem('__t');
                    }),
                    webWorker: typeof Worker !== 'undefined',
                    wasm: typeof WebAssembly === 'object',
                    webgl: gl.supported,
                    fetch: typeof fetch === 'function',
                    promise: typeof Promise === 'function',
                    intl: typeof Intl === 'object',
                    matchMedia: typeof window.matchMedia === 'function',
                    intersectionObserver: typeof IntersectionObserver === 'function',
                    resizeObserver: typeof ResizeObserver === 'function',
                    backdropFilter: safe(() => CSS.supports('backdrop-filter', 'blur(2px)') || CSS.supports('-webkit-backdrop-filter', 'blur(2px)'), false),
                    cssGrid: safe(() => CSS.supports('display', 'grid'), false),
                    aspectRatio: safe(() => CSS.supports('aspect-ratio', '1 / 1'), false),
                    cryptoRandom: !!(window.crypto && crypto.getRandomValues),
                    notifications: 'Notification' in window,
                    share: !!nav.share
                };
                const d = {
                    deviceType: type,
                    browser: br.name,
                    browserVersion: br.ver,
                    operatingSystem: os.name,
                    operatingSystemVersion: os.ver,
                    platform: (uad && uad.platform) || nav.platform || null,
                    engine,
                    userAgent: ua,
                    touch: touch > 0,
                    maxTouchPoints: touch,
                    screen: {
                        w: scr.width || null,
                        h: scr.height || null,
                        aw: scr.availWidth || null,
                        ah: scr.availHeight || null
                    },
                    viewport: {
                        w: window.innerWidth,
                        h: window.innerHeight
                    },
                    pixelRatio: dpr,
                    orientation: safe(() => screen.orientation.type, null) || (window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait'),
                    colorDepth: scr.colorDepth || null,
                    pixelDepth: scr.pixelDepth || null,
                    colorGamut: mq('(color-gamut: p3)') ? 'P3' : (mq('(color-gamut: srgb)') ? 'sRGB' : null),
                    hdr: mq('(dynamic-range: high)'),
                    scheme: mq('(prefers-color-scheme: dark)') ? 'dark' : 'light',
                    reducedMotion: mq('(prefers-reduced-motion: reduce)'),
                    hardwareConcurrency: nav.hardwareConcurrency || null,
                    deviceMemory: nav.deviceMemory || null,
                    heapLimitMB: memHeap ? Math.round(memHeap / 1048576) : null,
                    gl,
                    net: conn ? {
                        effectiveType: conn.effectiveType || null,
                        downlink: typeof conn.downlink === 'number' ? conn.downlink : null,
                        rtt: typeof conn.rtt === 'number' ? conn.rtt : null,
                        saveData: !!conn.saveData
                    } : null,
                    online: nav.onLine,
                    language: nav.language || null,
                    languages: (nav.languages || []).slice(0, 5),
                    timezone: tz,
                    utc,
                    cookies: nav.cookieEnabled,
                    storage: est ? {
                        usageMB: mb(est.usage),
                        quotaMB: mb(est.quota)
                    } : null,
                    feat,
                    timing: {
                        dcl: navT ? Math.round(navT.domContentLoadedEventEnd) : null,
                        load: navT && navT.loadEventEnd ? Math.round(navT.loadEventEnd) : null,
                        fcp: fcp ? Math.round(fcp) : null,
                        resources: safe(() => performance.getEntriesByType('resource').length, null)
                    },
                    _src: {
                        browser: br.src,
                        os: os.src,
                        osNote: os.note,
                        type: typeSrc
                    }
                };
                return d;
            }

            /* groups used by the "Technical information" panel (every row is labelled detected / estimated / unavailable) */
            function techGroups(d) {
                const yn = v => v == null ? null : (v ? tx('Yes', 'হ্যাঁ') : tx('No', 'না'));
                const gpu = d.gl.supported ? (d.gl.renderer ? (d.gl.vendor ? d.gl.vendor + ' — ' : '') + d.gl.renderer : null) : null;
                const f = d.feat;
                return [{
                    title: tx('Device & browser', 'ডিভাইস ও ব্রাউজার'),
                    rows: [
                        row(tx('Device category', 'ডিভাইসের ধরন'), tx(d.deviceType, ({
                            Mobile: 'মোবাইল',
                            Tablet: 'ট্যাবলেট',
                            Desktop: 'ডেস্কটপ'
                        })[d.deviceType]), d._src.type, tx('Estimated from touch support, screen and user agent', 'টাচ, স্ক্রিন ও ইউজার এজেন্ট থেকে অনুমান')),
                        row(tx('Browser', 'ব্রাউজার'), d.browser ? d.browser + (d.browserVersion ? ' ' + d.browserVersion : '') : null, d._src.browser),
                        row(tx('Browser engine', 'ব্রাউজার ইঞ্জিন'), d.engine, S_EST),
                        row(tx('Operating system', 'অপারেটিং সিস্টেম'), d.operatingSystem ? d.operatingSystem + (d.operatingSystemVersion ? ' ' + d.operatingSystemVersion : '') : null, d._src.os, d._src.osNote),
                        row(tx('Platform', 'প্ল্যাটফর্ম'), d.platform, S_DET),
                        row(tx('Touch screen', 'টাচ স্ক্রিন'), d.touch ? tx('Yes — up to ', 'হ্যাঁ — সর্বোচ্চ ') + d.maxTouchPoints + tx(' touch points', ' টাচ পয়েন্ট') : tx('No', 'না'), S_DET),
                        row('User Agent', d.userAgent, S_DET, tx('User agents can be changed by the browser or the user; treat them as hints', 'ইউজার এজেন্ট ব্রাউজার বা ব্যবহারকারী বদলাতে পারে; এটি শুধু ইঙ্গিত'))
                    ]
                }, {
                    title: tx('Display', 'ডিসপ্লে'),
                    rows: [
                        row(tx('Screen resolution', 'স্ক্রিন রেজোলিউশন'), d.screen.w ? d.screen.w + ' × ' + d.screen.h : null),
                        row(tx('Available screen', 'ব্যবহারযোগ্য স্ক্রিন'), d.screen.aw ? d.screen.aw + ' × ' + d.screen.ah : null),
                        row(tx('Browser viewport', 'ব্রাউজার ভিউপোর্ট'), d.viewport.w + ' × ' + d.viewport.h),
                        row(tx('Pixel ratio', 'পিক্সেল অনুপাত'), d.pixelRatio),
                        row(tx('Orientation', 'ওরিয়েন্টেশন'), d.orientation),
                        row(tx('Color depth / pixel depth', 'রঙের গভীরতা / পিক্সেল গভীরতা'), d.colorDepth ? d.colorDepth + ' / ' + d.pixelDepth + ' bit' : null),
                        row(tx('Color gamut', 'রঙের পরিসর'), d.colorGamut, S_DET),
                        row(tx('HDR display', 'এইচডিআর ডিসপ্লে'), yn(d.hdr)),
                        row(tx('Preferred color scheme', 'পছন্দের রঙের স্কিম'), d.scheme),
                        row(tx('Reduced motion', 'কম নড়াচড়া'), yn(d.reducedMotion))
                    ]
                }, {
                    title: tx('Hardware hints', 'হার্ডওয়্যার ইঙ্গিত'),
                    rows: [
                        row(tx('CPU threads', 'সিপিইউ থ্রেড'), d.hardwareConcurrency, S_EST, tx('Logical cores as reported by the browser; some browsers round or cap this value', 'ব্রাউজারের জানানো লজিক্যাল কোর; কিছু ব্রাউজার মান কমিয়ে বা সীমিত করে দেখায়')),
                        row(tx('Device memory', 'ডিভাইস মেমোরি'), d.deviceMemory ? d.deviceMemory + ' GB' : null, S_EST, tx('Rounded and capped by the browser (Chromium only)', 'ব্রাউজার মানটি গোল ও সীমিত করে (শুধু ক্রোমিয়াম)')),
                        row(tx('JS heap limit', 'JS হিপ সীমা'), d.heapLimitMB ? d.heapLimitMB + ' MB' : null, S_EST, tx('Browser memory limit, not total RAM', 'ব্রাউজারের মেমোরি সীমা, মোট র‍্যাম নয়')),
                        row('WebGL', d.gl.supported ? 'WebGL ' + d.gl.version : tx('Not supported', 'সমর্থিত নয়'), S_DET),
                        row(tx('Graphics (as exposed)', 'গ্রাফিক্স (ব্রাউজার যা দেখায়)'), gpu, S_DET, tx('Only shown if the browser exposes it; privacy modes may hide or generalise it', 'ব্রাউজার দেখালেই পাওয়া যায়; প্রাইভেসি মোডে লুকানো বা সাধারণ করা হতে পারে')),
                        row(tx('Max texture size', 'সর্বোচ্চ টেক্সচার সাইজ'), d.gl.maxTexture),
                        row(tx('WebGL extensions', 'ওয়েবজিএল এক্সটেনশন'), d.gl.extensions)
                    ]
                }, {
                    title: tx('Network (approximate)', 'নেটওয়ার্ক (আনুমানিক)'),
                    rows: [
                        row(tx('Online', 'অনলাইন'), yn(d.online)),
                        row(tx('Connection type', 'সংযোগের ধরন'), d.net && d.net.effectiveType, S_EST, tx('Network estimates are approximate and change over time', 'নেটওয়ার্কের মান আনুমানিক এবং সময়ের সাথে বদলায়')),
                        row(tx('Downlink', 'ডাউনলিংক'), d.net && d.net.downlink != null ? d.net.downlink + ' Mbps' : null, S_EST),
                        row(tx('Round-trip time', 'রাউন্ড-ট্রিপ সময়'), d.net && d.net.rtt != null ? d.net.rtt + ' ms' : null, S_EST),
                        row(tx('Data saver', 'ডেটা সেভার'), d.net ? yn(d.net.saveData) : null)
                    ]
                }, {
                    title: tx('Browser environment', 'ব্রাউজার পরিবেশ'),
                    rows: [
                        row(tx('Language', 'ভাষা'), d.language), row(tx('Preferred languages', 'পছন্দের ভাষা'), d.languages.join(', ')),
                        row(tx('Time zone', 'টাইম জোন'), d.timezone ? d.timezone + ' (' + d.utc + ')' : d.utc),
                        row(tx('Cookies enabled', 'কুকি চালু'), yn(d.cookies)), row(tx('Local storage', 'লোকাল স্টোরেজ'), yn(f.localStorage)), row(tx('Session storage', 'সেশন স্টোরেজ'), yn(f.sessionStorage)),
                        row('Service Worker', yn(f.serviceWorker)), row('Web Worker', yn(f.webWorker)), row('WebAssembly', yn(f.wasm)), row('IndexedDB', yn(f.indexedDB)),
                        row(tx('Site storage used / quota', 'সাইটের স্টোরেজ ব্যবহার / কোটা'), d.storage ? d.storage.usageMB + ' MB / ' + d.storage.quotaMB + ' MB' : null, S_DET, tx('Browser storage for this website only — not your phone\'s total storage', 'শুধু এই ওয়েবসাইটের ব্রাউজার স্টোরেজ — ফোনের মোট স্টোরেজ নয়'))
                    ]
                }, {
                    title: tx('Page performance (from this visit)', 'পেজ পারফরম্যান্স (এই ভিজিট থেকে)'),
                    rows: [
                        row(tx('DOM ready', 'ডিওএম প্রস্তুত'), d.timing.dcl != null ? d.timing.dcl + ' ms' : null, S_DET, tx('Includes network time — not a device property', 'নেটওয়ার্ক সময়সহ — ডিভাইসের বৈশিষ্ট্য নয়')),
                        row(tx('Page load', 'পেজ লোড'), d.timing.load != null ? d.timing.load + ' ms' : null),
                        row(tx('First paint (FCP)', 'প্রথম পেইন্ট (FCP)'), d.timing.fcp != null ? d.timing.fcp + ' ms' : null),
                        row(tx('Resources loaded', 'লোড হওয়া রিসোর্স'), d.timing.resources)
                    ]
                }];
            }

            /* ───────────── 2 · lightweight, cancellable benchmark (~3 s, yields to the UI, never automatic) ───────────── */
            const CANCEL = {
                cancelled: true
            };
            const sleep = () => new Promise(r => setTimeout(r, 0));
            const median = a => {
                const s = a.slice().sort((x, y) => x - y);
                return s.length ? s[Math.floor(s.length / 2)] : null;
            };
            async function runBenchmark(onProgress, ctl) {
                const t0 = performance.now();
                const R = {
                    notes: []
                };
                const chk = () => {
                    if (ctl && ctl.cancelled) throw CANCEL;
                };
                const step = async (pct, label, fn) => {
                    chk();
                    onProgress && onProgress(pct, label);
                    await sleep();
                    try {
                        return await fn();
                    } catch (e) {
                        if (e === CANCEL) throw e;
                        return null;
                    }
                };
                /* 1 · integer/float loop throughput (iterations per ms), time-boxed to ~300 ms in short slices */
                R.cpu = await step(5, tx('Processing: calculation speed…', 'প্রসেসিং: গণনার গতি…'), async () => {
                    let x = 1.0001,
                        s = 0,
                        iters = 0;
                    const start = performance.now();
                    while (performance.now() - start < 300) {
                        for (let i = 0; i < 100000; i++) {
                            x = x * 1.0000001 + Math.sqrt(i & 1023);
                            s ^= (x | 0);
                        }
                        iters += 100000;
                        chk();
                        if ((iters / 100000) % 4 === 0) await sleep();
                    }
                    R._sink = s;
                    return iters / (performance.now() - start);
                });
                R.sort = await step(22, tx('Processing: sorting data…', 'প্রসেসিং: ডেটা সাজানো…'), async () => {
                    const t = [];
                    for (let k = 0; k < 3; k++) {
                        const a = Array.from({
                            length: 25000
                        }, () => Math.random());
                        const s = performance.now();
                        a.sort((p, q) => p - q);
                        t.push(performance.now() - s);
                        chk();
                        await sleep();
                    }
                    return median(t);
                });
                R.json = await step(36, tx('Processing: data parsing…', 'প্রসেসিং: ডেটা পার্সিং…'), async () => {
                    const o = {};
                    for (let i = 0; i < 3000; i++) o['k' + i] = {
                        a: i,
                        b: 'value ' + i,
                        c: [i, i + 1, i + 2]
                    };
                    const t = [];
                    for (let k = 0; k < 4; k++) {
                        const s = performance.now();
                        JSON.parse(JSON.stringify(o));
                        t.push(performance.now() - s);
                        await sleep();
                    }
                    return median(t);
                });
                R.dom = await step(50, tx('Browser: page layout…', 'ব্রাউজার: পেজ লেআউট…'), async () => {
                    const t = [];
                    for (let k = 0; k < 3; k++) {
                        const box = document.createElement('div');
                        box.style.cssText = 'position:absolute;left:-99999px;top:0;width:600px;visibility:hidden;contain:layout';
                        const s = performance.now();
                        for (let i = 0; i < 1200; i++) {
                            const d = document.createElement('div');
                            d.style.cssText = 'display:inline-flex;padding:2px 6px;margin:1px;border:1px solid #888';
                            d.textContent = 'Item ' + i;
                            box.appendChild(d);
                        }
                        document.body.appendChild(box);
                        void box.offsetHeight;
                        box.style.width = '420px';
                        void box.offsetHeight;
                        t.push(performance.now() - s);
                        box.remove();
                        await sleep();
                    }
                    return median(t);
                });
                R.canvas = await step(62, tx('Browser: 2D drawing…', 'ব্রাউজার: ২ডি ড্রয়িং…'), async () => {
                    const c = document.createElement('canvas');
                    c.width = 400;
                    c.height = 300;
                    const ctx = c.getContext('2d');
                    if (!ctx) {
                        R.notes.push('canvas2d-unavailable');
                        return null;
                    }
                    const t = [];
                    for (let k = 0; k < 3; k++) {
                        const s = performance.now();
                        for (let i = 0; i < 2500; i++) {
                            ctx.fillStyle = 'hsl(' + (i % 360) + ',70%,50%)';
                            ctx.fillRect(i % 380, (i * 7) % 280, 18, 14);
                        }
                        for (let i = 0; i < 600; i++) {
                            ctx.beginPath();
                            ctx.arc((i * 13) % 400, (i * 5) % 300, 9, 0, 6.283);
                            ctx.fill();
                        }
                        ctx.getImageData(0, 0, 40, 40);
                        t.push(performance.now() - s);
                        await sleep();
                    }
                    return median(t);
                });
                R.gl = await step(74, tx('Graphics: 3D drawing…', 'গ্রাফিক্স: ৩ডি ড্রয়িং…'), async () => {
                    const c = document.createElement('canvas');
                    c.width = 256;
                    c.height = 256;
                    const gl = c.getContext('webgl') || c.getContext('webgl2');
                    if (!gl) return null;
                    const sh = (t, src) => {
                        const s = gl.createShader(t);
                        gl.shaderSource(s, src);
                        gl.compileShader(s);
                        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
                    };
                    const vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;uniform vec2 o;void main(){gl_Position=vec4(p*0.5+o,0.,1.);}');
                    const fs = sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}');
                    if (!vs || !fs) return null;
                    const pr = gl.createProgram();
                    gl.attachShader(pr, vs);
                    gl.attachShader(pr, fs);
                    gl.linkProgram(pr);
                    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
                    gl.useProgram(pr);
                    const b = gl.createBuffer();
                    gl.bindBuffer(gl.ARRAY_BUFFER, b);
                    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 0, 1]), gl.STATIC_DRAW);
                    const loc = gl.getAttribLocation(pr, 'p');
                    gl.enableVertexAttribArray(loc);
                    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
                    const uo = gl.getUniformLocation(pr, 'o'),
                        uc = gl.getUniformLocation(pr, 'c');
                    const px = new Uint8Array(4);
                    let draws = 0;
                    const start = performance.now();
                    while (performance.now() - start < 250) {
                        for (let i = 0; i < 40; i++) {
                            gl.uniform2f(uo, ((i % 10) - 5) / 12, (Math.floor(i / 10) - 2) / 6);
                            gl.uniform4f(uc, (i % 7) / 7, (i % 5) / 5, 0.5, 1);
                            gl.drawArrays(gl.TRIANGLES, 0, 3);
                        }
                        draws += 40;
                        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); /* forces the GPU work to finish so the time is real */
                        chk();
                    }
                    const per = draws / (performance.now() - start);
                    const lose = gl.getExtension('WEBGL_lose_context');
                    if (lose) lose.loseContext();
                    return per;
                });
                R.frames = await step(86, tx('Responsiveness: animation frames…', 'রেসপন্সিভনেস: অ্যানিমেশন ফ্রেম…'), () => new Promise(res => {
                    if (document.hidden || typeof requestAnimationFrame !== 'function') {
                        res(null);
                        return;
                    }
                    const ds = [];
                    let last = 0;
                    const start = performance.now();
                    const tick = ts => {
                        if (ctl && ctl.cancelled) {
                            res(null);
                            return;
                        }
                        if (last) ds.push(ts - last);
                        last = ts;
                        if (ts - start < 900 && ds.length < 120) requestAnimationFrame(tick);
                        else {
                            if (ds.length < 8) {
                                res(null);
                                return;
                            }
                            const m = median(ds),
                                s = ds.slice().sort((a, b) => a - b);
                            res({
                                median: m,
                                p95: s[Math.floor(s.length * 0.95)],
                                hz: 1000 / m
                            });
                        }
                    };
                    requestAnimationFrame(tick);
                }));
                chk();
                onProgress && onProgress(100, tx('Done', 'সম্পন্ন'));
                R.durationMs = Math.round(performance.now() - t0);
                R.at = Date.now();
                delete R._sink;
                return R;
            }

            /* ───────────── 3 · Z+ Combined Device Rating (transparent weighted model) ───────────── */
            /* Normalisation anchors (documented in the dashboard). Logarithmic between a "weak" and a "strong" reference so that
               one extreme value cannot dominate. They are starting anchors for relative scoring — not official hardware rankings. */
            const ANCH = {
                cpu: [20000, 300000],
                sort: [80, 5],
                json: [120, 6],
                dom: [150, 6],
                canvas: [200, 8],
                gl: [1.5, 40],
                mem: [0.5, 8],
                heap: [256, 4096]
            };
            const lgUp = (x, lo, hi) => clamp((Math.log(x) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)) * 100);
            const lgDown = (ms, best, worst) => clamp((Math.log(worst) - Math.log(Math.max(ms, 0.01))) / (Math.log(worst) - Math.log(best)) * 100);
            const WEIGHTS = {
                processing: 25,
                graphics: 20,
                browser: 15,
                memory: 10,
                display: 10,
                compat: 20
            };
            const REQUIRED = ['fetch', 'promise', 'localStorage', 'serviceWorker', 'indexedDB', 'matchMedia', 'cssGrid', 'cryptoRandom', 'intl'];
            const OPTIONAL = ['backdropFilter', 'aspectRatio', 'webgl', 'intersectionObserver', 'resizeObserver', 'notifications', 'share', 'wasm', 'webWorker', 'sessionStorage'];

            function labelOf(s) {
                if (s == null) return {
                    en: 'Not Available',
                    bn: 'পাওয়া যায়নি',
                    key: 'na'
                };
                if (s >= 90) return {
                    en: 'Excellent',
                    bn: 'চমৎকার',
                    key: 'excellent'
                };
                if (s >= 80) return {
                    en: 'Very Good',
                    bn: 'অতি ভালো',
                    key: 'vgood'
                };
                if (s >= 70) return {
                    en: 'Good',
                    bn: 'ভালো',
                    key: 'good'
                };
                if (s >= 60) return {
                    en: 'Average',
                    bn: 'মাঝারি',
                    key: 'avg'
                };
                if (s >= 40) return {
                    en: 'Basic',
                    bn: 'প্রাথমিক',
                    key: 'basic'
                };
                return {
                    en: 'Limited',
                    bn: 'সীমিত',
                    key: 'limited'
                };
            }
            const r1 = x => x == null ? null : Math.round(x);

            function frameScore(f) {
                if (!f) return null;
                const m = f.median,
                    j = f.p95 / f.median;
                let s = m <= 8.5 ? 100 : m <= 17 ? 100 - (m - 8.5) / 8.5 * 15 : m <= 34 ? 85 - (m - 17) / 17 * 35 : m <= 60 ? 50 - (m - 34) / 26 * 40 : 10;
                if (j > 1.6) s -= clamp((j - 1.6) * 20, 0, 20);
                return clamp(s);
            }

            function scoreAll(d, B) {
                const C = {};
                const meas = !!B;
                /* Processing */
                if (meas && (B.cpu != null || B.sort != null || B.json != null)) {
                    const parts = [
                        [B.cpu != null ? lgUp(B.cpu, ANCH.cpu[0], ANCH.cpu[1]) : null, 0.5],
                        [B.sort != null ? lgDown(B.sort, ANCH.sort[1], ANCH.sort[0]) : null, 0.3],
                        [B.json != null ? lgDown(B.json, ANCH.json[1], ANCH.json[0]) : null, 0.2]
                    ].filter(p => p[0] != null);
                    const w = parts.reduce((a, p) => a + p[1], 0);
                    C.processing = {
                        score: r1(parts.reduce((a, p) => a + p[0] * p[1], 0) / w),
                        evidence: 1,
                        basis: 'measured'
                    };
                } else C.processing = {
                    score: null,
                    evidence: 0,
                    basis: 'na'
                };
                /* Graphics: capability only counts together with a measured draw test */
                if (meas && (B.gl != null || B.canvas != null)) {
                    if (d.gl.supported && B.gl != null) {
                        const tex = d.gl.maxTexture >= 16384 ? 100 : d.gl.maxTexture >= 8192 ? 75 : d.gl.maxTexture >= 4096 ? 50 : 25;
                        const ext = d.gl.extensions != null ? clamp(d.gl.extensions / 30 * 100) : null;
                        const parts = [
                            [lgUp(B.gl, ANCH.gl[0], ANCH.gl[1]), 0.55],
                            [tex, 0.2],
                            [d.gl.version === 2 ? 100 : 60, 0.15],
                            [ext, 0.10]
                        ].filter(p => p[0] != null);
                        const w = parts.reduce((a, p) => a + p[1], 0);
                        C.graphics = {
                            score: r1(parts.reduce((a, p) => a + p[0] * p[1], 0) / w),
                            evidence: 1,
                            basis: 'measured'
                        };
                    } else if (B.canvas != null) {
                        C.graphics = {
                            score: r1(Math.min(40, lgDown(B.canvas, ANCH.canvas[1], ANCH.canvas[0]) * 0.4)),
                            evidence: 0.6,
                            basis: 'canvas-only'
                        };
                    } else C.graphics = {
                        score: null,
                        evidence: 0,
                        basis: 'na'
                    };
                } else C.graphics = {
                    score: null,
                    evidence: 0,
                    basis: 'na'
                };
                /* Browser performance */
                if (meas && (B.dom != null || B.canvas != null || B.frames)) {
                    const parts = [
                        [B.dom != null ? lgDown(B.dom, ANCH.dom[1], ANCH.dom[0]) : null, 0.35],
                        [B.canvas != null ? lgDown(B.canvas, ANCH.canvas[1], ANCH.canvas[0]) : null, 0.35],
                        [frameScore(B.frames), 0.30]
                    ].filter(p => p[0] != null);
                    const w = parts.reduce((a, p) => a + p[1], 0);
                    C.browser = {
                        score: r1(parts.reduce((a, p) => a + p[0] * p[1], 0) / w),
                        evidence: 1,
                        basis: 'measured'
                    };
                } else C.browser = {
                    score: null,
                    evidence: 0,
                    basis: 'na'
                };
                /* Memory (browser hints only → half weight of evidence) */
                {
                    const p = [];
                    if (d.deviceMemory) p.push(lgUp(d.deviceMemory, ANCH.mem[0], ANCH.mem[1]));
                    if (d.heapLimitMB) p.push(lgUp(d.heapLimitMB, ANCH.heap[0], ANCH.heap[1]));
                    C.memory = p.length ? {
                        score: r1(p.reduce((a, b) => a + b, 0) / p.length),
                        evidence: 0.5,
                        basis: 'hint'
                    } : {
                        score: null,
                        evidence: 0,
                        basis: 'na'
                    };
                }
                /* Display */
                {
                    const parts = [];
                    if (d.screen.w) {
                        const mp = d.screen.w * d.screen.h * d.pixelRatio * d.pixelRatio / 1e6;
                        parts.push([lgUp(Math.max(mp, 0.1), 0.5, 8), 0.4]);
                    }
                    parts.push([d.pixelRatio >= 3 ? 100 : d.pixelRatio >= 2 ? 80 : d.pixelRatio >= 1.5 ? 60 : 40, 0.2]);
                    if (d.colorDepth) parts.push([(d.colorGamut === 'P3' || d.hdr) ? 100 : d.colorDepth >= 24 ? 70 : 40, 0.2]);
                    if (B && B.frames) parts.push([B.frames.hz >= 110 ? 100 : B.frames.hz >= 85 ? 85 : B.frames.hz >= 55 ? 70 : 40, 0.2]);
                    const w = parts.reduce((a, p) => a + p[1], 0);
                    C.display = parts.length ? {
                        score: r1(parts.reduce((a, p) => a + p[0] * p[1], 0) / w),
                        evidence: 1,
                        basis: 'detected'
                    } : {
                        score: null,
                        evidence: 0,
                        basis: 'na'
                    };
                }
                /* Website compatibility (feature detection) */
                {
                    const f = d.feat,
                        rq = REQUIRED.filter(k => f[k]).length / REQUIRED.length,
                        op = OPTIONAL.filter(k => f[k]).length / OPTIONAL.length;
                    C.compat = {
                        score: r1(rq * 85 + op * 15),
                        evidence: 1,
                        basis: 'detected',
                        missingRequired: REQUIRED.filter(k => !f[k]),
                        missingOptional: OPTIONAL.filter(k => !f[k])
                    };
                }
                /* Network — shown separately, never part of the Combined score */
                {
                    const n = d.net;
                    let s = null,
                        basis = 'na';
                    if (n) {
                        const a = [];
                        if (n.downlink != null && n.downlink > 0) a.push(n.downlink >= 10 ? 100 : n.downlink >= 5 ? 80 : n.downlink >= 1.5 ? 50 : n.downlink >= 0.5 ? 25 : 10);
                        if (n.rtt != null && n.rtt > 0) a.push(n.rtt <= 50 ? 100 : n.rtt <= 100 ? 80 : n.rtt <= 300 ? 40 : n.rtt <= 700 ? 20 : 10);
                        if (a.length) {
                            s = a.reduce((x, y) => x + y, 0) / a.length;
                            basis = 'estimated';
                        } else if (n.effectiveType) {
                            s = ({
                                '4g': 80,
                                '3g': 45,
                                '2g': 20,
                                'slow-2g': 8
                            })[n.effectiveType];
                            basis = 'estimated';
                        }
                        if (s != null && n.saveData) s = Math.max(0, s - 10);
                    }
                    C.network = {
                        score: s == null ? null : r1(s),
                        evidence: 0,
                        basis
                    };
                }
                const keys = Object.keys(WEIGHTS);
                const agg = ks => {
                    const sc = ks.filter(k => C[k].score != null);
                    const w = sc.reduce((a, k) => a + WEIGHTS[k], 0);
                    return w ? r1(sc.reduce((a, k) => a + C[k].score * WEIGHTS[k], 0) / w) : null;
                };
                const total = keys.reduce((a, k) => a + WEIGHTS[k], 0);
                const covered = keys.reduce((a, k) => a + (C[k].score != null ? WEIGHTS[k] * C[k].evidence : 0), 0);
                const confidence = Math.round(covered / total * 100);
                return {
                    cats: C,
                    combined: agg(keys),
                    performance: agg(['processing', 'graphics', 'browser', 'memory', 'display']),
                    compat: C.compat.score,
                    network: C.network.score,
                    confidence,
                    confidenceLabel: confidence >= 75 ? 'High' : confidence >= 45 ? 'Medium' : 'Low',
                    measured: meas,
                    weights: WEIGHTS
                };
            }
            window.bmhZPlus = {
                detect,
                runBenchmark,
                scoreAll,
                labelOf,
                techGroups,
                WEIGHTS,
                ANCH
            };

            /* ───────────── 4 · consent, Firestore storage (deviceProfiles/{uid}/devices/{deviceId}) ───────────── */
            const S = {
                info: null,
                B: null,
                R: null,
                running: false,
                ctl: null,
                prog: {
                    pct: 0,
                    label: ''
                },
                devices: null,
                devErr: null,
                busy: false,
                open: false,
                admin: null
            };
            const getConsent = () => {
                try {
                    const c = JSON.parse(lsGet(LS_CONSENT) || 'null');
                    if (c && c.v === CONSENT_V && typeof c.granted === 'boolean') return c;
                } catch (_) {}
                return {
                    v: CONSENT_V,
                    granted: null
                };
            };
            const randHex = n => {
                const a = new Uint8Array(n);
                (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => {
                    a[i] = Math.floor(Math.random() * 256);
                });
                return Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
            };
            const devCol = () => db.collection('deviceProfiles').doc(uid()).collection('devices');
            const histLocal = () => {
                try {
                    const a = JSON.parse(lsGet(LS_LAST) || 'null');
                    return a || {
                        B: null,
                        history: []
                    };
                } catch (_) {
                    return {
                        B: null,
                        history: []
                    };
                }
            };
            const nn = x => x == null || (typeof x === 'number' && !isFinite(x)) ? null : x;

            function buildDoc(d, R, B, hist) {
                const gl = d.gl.supported ? {
                    version: nn(d.gl.version),
                    vendor: nn(d.gl.vendor),
                    renderer: nn(d.gl.renderer),
                    maxTexture: nn(d.gl.maxTexture),
                    extensions: nn(d.gl.extensions)
                } : null;
                const meas = !!(R && B); /* a rating is stored only after the measured test — never a preliminary guess */
                const ps = meas ? {} : null;
                if (meas) ['processing', 'graphics', 'browser', 'memory', 'display', 'compat', 'network'].forEach(k => {
                    ps[k] = nn(R.cats[k].score);
                });
                return {
                    deviceType: d.deviceType,
                    browser: nn(d.browser),
                    browserVersion: nn(d.browserVersion),
                    operatingSystem: nn(d.operatingSystem),
                    operatingSystemVersion: nn(d.operatingSystemVersion),
                    platform: nn(d.platform),
                    userAgent: String(d.userAgent || '').slice(0, 400),
                    screenResolution: d.screen.w ? d.screen.w + 'x' + d.screen.h : null,
                    viewportSize: d.viewport.w + 'x' + d.viewport.h,
                    pixelRatio: nn(d.pixelRatio),
                    orientation: nn(d.orientation),
                    timezone: nn(d.timezone),
                    language: nn(d.language),
                    hardwareConcurrency: nn(d.hardwareConcurrency),
                    deviceMemory: nn(d.deviceMemory),
                    webglSupported: !!d.gl.supported,
                    gpuInformation: gl,
                    networkInformation: d.net ? {
                        effectiveType: nn(d.net.effectiveType),
                        downlink: nn(d.net.downlink),
                        rtt: nn(d.net.rtt),
                        saveData: !!d.net.saveData
                    } : null,
                    storageEstimate: d.storage ? {
                        usageMB: nn(d.storage.usageMB),
                        quotaMB: nn(d.storage.quotaMB)
                    } : null,
                    performanceScores: ps,
                    compatibilityScore: R ? nn(R.compat) : null,
                    combinedRating: meas ? nn(R.combined) : null,
                    performanceRating: meas ? nn(R.performance) : null,
                    ratingConfidence: meas ? R.confidence : null,
                    benchmarkMs: B ? nn(B.durationMs) : null,
                    testedAt: B ? nn(B.at) : null,
                    history: (hist || []).slice(-5),
                    consentVersion: CONSENT_V,
                    lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
                };
            }
            let saveBusy = false;
            async function saveDevice(reason) {
                if (!uid() || typeof db === 'undefined' || !db) return {
                    ok: false,
                    why: 'signed-out'
                };
                if (!getConsent().granted) return {
                    ok: false,
                    why: 'no-consent'
                };
                if (!navigator.onLine) return {
                    ok: false,
                    why: 'offline'
                };
                if (saveBusy) return {
                    ok: false,
                    why: 'busy'
                };
                saveBusy = true;
                try {
                    const d = S.info || await detect();
                    S.info = d;
                    const loc = histLocal();
                    const Bm = S.B || loc.B;
                    const doc = buildDoc(d, S.R || window.bmhZPlus.scoreAll(d, Bm), Bm, loc.history);
                    let id = lsGet(LS_ID);
                    if (!/^[a-f0-9]{32}$/.test(id || '')) {
                        id = null;
                        const sr = doc.screenResolution;
                        try {
                            /* storage was cleared on a device that already has a record → re-use it instead of creating a duplicate */
                            const s = await devCol().limit(10).get();
                            s.forEach(x => {
                                const v = x.data();
                                if (!id && v.userAgent === doc.userAgent && v.screenResolution === sr && v.timezone === doc.timezone) id = x.id;
                            });
                        } catch (_) {}
                        if (id) lsSet('bmh-dev-created', id);
                        else id = randHex(16);
                        lsSet(LS_ID, id);
                    }
                    if (lsGet('bmh-dev-created') !== id) {
                        doc.detectedAt = firebase.firestore.FieldValue.serverTimestamp();
                    }
                    await devCol().doc(id).set(doc, {
                        merge: true
                    });
                    lsSet('bmh-dev-created', id);
                    lsSet(LS_SAVED, String(Date.now()));
                    S.devices = null;
                    return {
                        ok: true,
                        id
                    };
                } catch (e) {
                    return {
                        ok: false,
                        why: e && e.code === 'permission-denied' ? 'denied' : 'error',
                        e
                    };
                } finally {
                    saveBusy = false;
                }
            }
            async function loadDevices() {
                S.devErr = null;
                if (!uid() || !db) {
                    S.devices = [];
                    return;
                }
                try {
                    const s = await devCol().limit(10).get();
                    const a = [];
                    s.forEach(x => a.push({
                        id: x.id,
                        ...x.data()
                    }));
                    a.sort((p, q) => ((q.lastUpdated && q.lastUpdated.toMillis ? q.lastUpdated.toMillis() : 0) - (p.lastUpdated && p.lastUpdated.toMillis ? p.lastUpdated.toMillis() : 0)));
                    S.devices = a;
                } catch (e) {
                    S.devices = [];
                    S.devErr = e && e.code === 'permission-denied' ? 'denied' : 'error';
                }
            }
            async function deleteDevice(id) {
                await devCol().doc(id).delete();
                if (lsGet(LS_ID) === id) {
                    lsDel(LS_ID);
                    lsDel('bmh-dev-created');
                    lsDel(LS_SAVED);
                }
                S.devices = (S.devices || []).filter(x => x.id !== id);
            }
            async function deleteAll() {
                const s = await devCol().limit(50).get();
                const b = db.batch();
                s.forEach(x => b.delete(x.ref));
                await b.commit();
                lsDel(LS_ID);
                lsDel('bmh-dev-created');
                lsDel(LS_SAVED);
                S.devices = [];
            }
            async function setConsent(granted) {
                lsSet(LS_CONSENT, JSON.stringify({
                    v: CONSENT_V,
                    granted: !!granted,
                    t: Date.now()
                }));
                hideNag();
                if (granted) {
                    if (!uid()) {
                        toast(tx('Sign in to save device information to your account.', 'ডিভাইসের তথ্য অ্যাকাউন্টে সংরক্ষণ করতে সাইন ইন করুন।'), 'info');
                    } else {
                        const r = await saveDevice('consent');
                        toast(r.ok ? tx('Device Analytics turned on — thank you!', 'ডিভাইস অ্যানালিটিক্স চালু হয়েছে — ধন্যবাদ!') : (r.why === 'denied' ? tx('Could not save: Firestore rules for deviceProfiles are not deployed.', 'সংরক্ষণ করা যায়নি: deviceProfiles-এর Firestore রুল চালু নেই।') : tx('Could not save right now.', 'এখন সংরক্ষণ করা যাচ্ছে না।')), r.ok ? 'success' : 'warn');
                    }
                } else toast(tx('Device Analytics turned off. Nothing new will be saved.', 'ডিভাইস অ্যানালিটিক্স বন্ধ হয়েছে। নতুন কিছু সংরক্ষণ হবে না।'), 'info');
                if (S.open) render();
                refreshProfCard();
            }
            /* weekly refresh of basic info — only with consent, signed in, online, and at most once every 7 days */
            let autoDone = false;
            async function maybeAutoRefresh() {
                if (autoDone || !uid() || !getConsent().granted) return;
                autoDone = true;
                const last = +lsGet(LS_SAVED) || 0;
                if (Date.now() - last < 7 * 86400000) return;
                try {
                    S.info = await detect();
                    await saveDevice('auto');
                } catch (_) {}
            }

            /* ───────────── 5 · dashboard UI ───────────── */
            const KEYS = ['processing', 'graphics', 'browser', 'memory', 'display', 'compat'];
            const CAT_T = {
                processing: ['Processing Performance', 'প্রসেসিং পারফরম্যান্স', 'fa-microchip'],
                graphics: ['Graphics Capability', 'গ্রাফিক্স সক্ষমতা', 'fa-cube'],
                browser: ['Browser Performance', 'ব্রাউজার পারফরম্যান্স', 'fa-gauge-high'],
                memory: ['Memory Capability', 'মেমোরি সক্ষমতা', 'fa-memory'],
                display: ['Display Capability', 'ডিসপ্লে সক্ষমতা', 'fa-display'],
                compat: ['Website Compatibility', 'ওয়েবসাইট সামঞ্জস্য', 'fa-puzzle-piece'],
                network: ['Network Performance', 'নেটওয়ার্ক পারফরম্যান্স', 'fa-wifi']
            };
            const COLORS = {
                excellent: '#22d3ee',
                vgood: '#38bdf8',
                good: '#34d399',
                avg: '#fbbf24',
                basic: '#fb923c',
                limited: '#f87171',
                na: '#94a3b8'
            };
            const fmtTime = ms => {
                try {
                    return new Date(ms).toLocaleString(lang() === 'bn' ? 'bn-BD' : 'en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                    });
                } catch (_) {
                    return '—';
                }
            };
            const lbl = s => {
                const l = window.bmhZPlus.labelOf(s);
                return lang() === 'bn' ? l.bn : l.en;
            };
            const lblKey = s => window.bmhZPlus.labelOf(s).key;
            const confT = c => c === 'High' ? tx('High', 'উচ্চ') : c === 'Medium' ? tx('Medium', 'মাঝারি') : tx('Low', 'কম');
            const fmt1 = x => x == null ? '—' : (Math.round(x * 10) / 10).toLocaleString();

            function explain(k, d, B, R) {
                const c = R.cats[k];
                const need = tx('Not Available — run the Device Performance Test to measure this. It is left out of the rating (not counted as zero).', 'পাওয়া যায়নি — এটি মাপতে ডিভাইস পারফরম্যান্স টেস্ট চালান। রেটিং থেকে বাদ রাখা হয়েছে (শূন্য ধরা হয়নি)।');
                if (k === 'processing') {
                    if (c.score == null) return need;
                    return tx('Calculation loop: ', 'গণনার লুপ: ') + fmt1(B.cpu / 1000) + tx(' million steps per second; sorting 25,000 numbers: ', ' মিলিয়ন ধাপ/সেকেন্ড; ২৫,০০০ সংখ্যা সাজাতে: ') + fmt1(B.sort) + tx(' ms; parsing data: ', ' ms; ডেটা পার্সিং: ') + fmt1(B.json) + ' ms. ' + tx('A short browser test — not a full CPU benchmark.', 'এটি একটি ছোট ব্রাউজার টেস্ট — সম্পূর্ণ সিপিইউ বেঞ্চমার্ক নয়।');
                }
                if (k === 'graphics') {
                    if (c.score == null) return need;
                    if (c.basis === 'canvas-only') return tx('WebGL is not available in this browser, so the score is limited to 2D drawing speed (score capped at 40).', 'এই ব্রাউজারে WebGL নেই, তাই স্কোর শুধু ২ডি ড্রয়িং গতির ওপর নির্ভর করছে (সর্বোচ্চ ৪০)।');
                    return 'WebGL ' + d.gl.version + ', ' + tx('max texture ', 'সর্বোচ্চ টেক্সচার ') + (d.gl.maxTexture || '—') + tx('; measured ', '; মাপা হয়েছে ') + fmt1(B.gl) + tx(' draw calls per ms. A browser test, not a full GPU benchmark.', ' ড্র কল/ms। এটি ব্রাউজার টেস্ট, সম্পূর্ণ জিপিইউ বেঞ্চমার্ক নয়।');
                }
                if (k === 'browser') {
                    if (c.score == null) return need;
                    const f = B.frames;
                    return tx('Page layout: ', 'পেজ লেআউট: ') + fmt1(B.dom) + tx(' ms; 2D drawing: ', ' ms; ২ডি ড্রয়িং: ') + fmt1(B.canvas) + ' ms' + (f ? tx('; animation frames: ', '; অ্যানিমেশন ফ্রেম: ') + fmt1(f.median) + ' ms (~' + Math.round(f.hz) + ' Hz)' : tx('; frame test unavailable (tab hidden)', '; ফ্রেম টেস্ট হয়নি (ট্যাব লুকানো)')) + '.';
                }
                if (k === 'memory') {
                    if (c.score == null) return tx('Not Available — this browser does not expose memory hints (Chromium browsers do). Not counted as zero.', 'পাওয়া যায়নি — এই ব্রাউজার মেমোরির ইঙ্গিত দেয় না (ক্রোমিয়াম ব্রাউজার দেয়)। শূন্য ধরা হয়নি।');
                    return (d.deviceMemory ? tx('Reported device memory: ', 'ব্রাউজারের জানানো মেমোরি: ') + d.deviceMemory + ' GB. ' : '') + (d.heapLimitMB ? tx('JS heap limit: ', 'JS হিপ সীমা: ') + d.heapLimitMB + ' MB. ' : '') + tx('These are browser hints (rounded/capped), so they count with half weight in the confidence.', 'এগুলো ব্রাউজারের ইঙ্গিত (গোল/সীমিত), তাই কনফিডেন্সে অর্ধেক গুরুত্ব পায়।');
                }
                if (k === 'display') {
                    const f = B && B.frames;
                    return d.screen.w + '×' + d.screen.h + ' @' + d.pixelRatio + 'x, ' + (d.colorDepth || '—') + '-bit' + (d.colorGamut ? ', ' + d.colorGamut : '') + (f ? ', ~' + Math.round(f.hz) + ' Hz' : '') + '.';
                }
                if (k === 'compat') {
                    const miss = c.missingRequired.concat(c.missingOptional);
                    return tx('Supports ', 'সমর্থিত ') + (9 + 10 - miss.length) + tx(' of 19 features this website can use.', '/১৯টি ফিচার যা এই ওয়েবসাইট ব্যবহার করতে পারে।') + (miss.length ? tx(' Missing: ', ' অনুপস্থিত: ') + miss.join(', ') + '.' : tx(' Nothing missing.', ' কিছুই বাদ নেই।'));
                }
                if (k === 'network') {
                    if (c.score == null) return tx('Not Available — this browser does not expose connection estimates.', 'পাওয়া যায়নি — এই ব্রাউজার সংযোগের অনুমান দেয় না।');
                    const n = d.net;
                    return (n.effectiveType || '—') + (n.downlink != null ? ', ' + n.downlink + ' Mbps' : '') + (n.rtt != null ? ', ' + n.rtt + ' ms RTT' : '') + '. ' + tx('Approximate and changes over time — shown separately and not part of the Combined rating.', 'আনুমানিক এবং সময়ের সাথে বদলায় — আলাদাভাবে দেখানো হয়, কম্বাইন্ড রেটিংয়ে ধরা হয় না।');
                }
                return '';
            }

            function ring(score) {
                const wrap = el('div', 'zp-ring');
                const key = lblKey(score),
                    col = COLORS[key];
                const R = 52,
                    C = 2 * Math.PI * R;
                wrap.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="' + R + '" class="zp-ring-bg"/><circle cx="60" cy="60" r="' + R + '" class="zp-ring-fg" style="stroke:' + col + ';stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + C.toFixed(1) + '" transform="rotate(-90 60 60)"/></svg>';
                const n = el('div', 'zp-ring-n');
                const num = el('b', '', score == null ? '—' : '0');
                n.append(num, el('small', '', '/ 100'));
                wrap.appendChild(n);
                wrap.setAttribute('role', 'img');
                wrap.setAttribute('aria-label', tx('Combined rating ', 'কম্বাইন্ড রেটিং ') + (score == null ? tx('not available', 'পাওয়া যায়নি') : score + ' / 100'));
                if (score != null) {
                    const fg = wrap.querySelector('.zp-ring-fg');
                    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
                    if (reduce) {
                        fg.style.strokeDashoffset = (C * (1 - score / 100)).toFixed(1);
                        num.textContent = String(score);
                    } else {
                        requestAnimationFrame(() => requestAnimationFrame(() => {
                            fg.style.strokeDashoffset = (C * (1 - score / 100)).toFixed(1);
                        }));
                        const t0 = performance.now();
                        const tick = t => {
                            const p = Math.min(1, (t - t0) / 900);
                            num.textContent = String(Math.round(score * (1 - Math.pow(1 - p, 3))));
                            if (p < 1 && num.isConnected) requestAnimationFrame(tick);
                        };
                        requestAnimationFrame(tick);
                    }
                }
                return wrap;
            }
            const card = (title, icon) => {
                const c = el('section', 'zp-card');
                if (title) {
                    const h = el('h3', 'zp-h');
                    if (icon) h.innerHTML = '<i class="fas ' + icon + '" aria-hidden="true"></i> ';
                    h.appendChild(document.createTextNode(title));
                    c.appendChild(h);
                }
                return c;
            };
            const srcBadge = s => {
                const b = el('span', 'zp-src zp-src-' + s, s === 'detected' ? tx('Detected', 'শনাক্ত') : s === 'estimated' ? tx('Estimated', 'অনুমান') : tx('Not Available', 'পাওয়া যায়নি'));
                return b;
            };

            function reportText() {
                const d = S.info,
                    R = S.R;
                if (!d) return '';
                const L = [];
                L.push('Z+ Device Report — BUSSID Mods Hub — ' + new Date().toISOString());
                if (R) {
                    L.push('Combined: ' + (R.combined == null ? 'N/A' : R.combined) + '/100 (' + window.bmhZPlus.labelOf(R.combined).en + '), Performance: ' + (R.performance == null ? 'N/A' : R.performance) + ', Compatibility: ' + R.compat + ', Confidence: ' + R.confidence + '% (' + R.confidenceLabel + ')');
                    KEYS.concat(['network']).forEach(k => L.push('  ' + CAT_T[k][0] + ': ' + (R.cats[k].score == null ? 'Not Available' : R.cats[k].score)));
                }
                window.bmhZPlus.techGroups(d).forEach(gp => {
                    L.push('', '[' + gp.title + ']');
                    gp.rows.forEach(r => L.push(r.label + ': ' + (r.value == null ? 'Not Available' : r.value) + ' (' + r.src + ')'));
                });
                return L.join('\n');
            }
            async function copyReport() {
                const t = reportText();
                try {
                    await navigator.clipboard.writeText(t);
                    toast(tx('Device report copied', 'ডিভাইস রিপোর্ট কপি হয়েছে'), 'success');
                } catch (_) {
                    const ta = el('textarea');
                    ta.value = t;
                    ta.style.cssText = 'position:fixed;left:-9999px';
                    document.body.appendChild(ta);
                    ta.select();
                    try {
                        document.execCommand('copy');
                        toast(tx('Device report copied', 'ডিভাইস রিপোর্ট কপি হয়েছে'), 'success');
                    } catch (e) {
                        toast(tx('Copy failed', 'কপি করা যায়নি'), 'error');
                    }
                    ta.remove();
                }
            }

            function shell() {
                let m = g('bmh-zp-modal');
                if (m) return m;
                m = el('div', 'modal-backdrop hidden');
                m.id = 'bmh-zp-modal';
                m.setAttribute('role', 'dialog');
                m.setAttribute('aria-modal', 'true');
                m.setAttribute('aria-label', 'Z+ Device Intelligence');
                const sh = el('div', 'modal-sheet zp-sheet');
                m.appendChild(sh);
                m.addEventListener('mousedown', e => {
                    if (e.target === m) closeDash();
                });
                document.body.appendChild(m);
                document.addEventListener('keydown', e => {
                    if (e.key === 'Escape' && S.open) closeDash();
                });
                return m;
            }

            function closeDash() {
                if (S.running && S.ctl) S.ctl.cancelled = true;
                S.open = false;
                const m = g('bmh-zp-modal');
                if (m) m.classList.add('hidden');
            }

            function render() {
                const m = shell(),
                    sh = m.querySelector('.zp-sheet');
                const keepScroll = sh.querySelector('.zp-body') ? sh.querySelector('.zp-body').scrollTop : 0;
                sh.textContent = '';
                const d = S.info,
                    R = S.R || (d ? window.bmhZPlus.scoreAll(d, S.B) : null);
                const hd = el('div', 'zp-hd');
                const t = el('div', 'zp-title');
                t.innerHTML = '<span class="zp-logo">Z<sup>+</sup></span> ';
                t.appendChild(document.createTextNode('Device Intelligence'));
                const x = el('button', 'icon-btn');
                x.type = 'button';
                x.setAttribute('aria-label', tx('Close', 'বন্ধ করুন'));
                x.innerHTML = '<i class="fas fa-times"></i>';
                x.onclick = closeDash;
                hd.append(t, x);
                const body = el('div', 'zp-body');
                sh.append(hd, body);
                if (!d || !R) {
                    body.appendChild(el('div', 'zp-sub', tx('Reading your browser information…', 'আপনার ব্রাউজারের তথ্য পড়া হচ্ছে…')));
                    m.classList.remove('hidden');
                    return;
                }
                /* A · overview */
                const ov = card(tx('Device overview', 'ডিভাইসের সারসংক্ষেপ'), 'fa-mobile-screen');
                const grid = el('div', 'zp-grid');
                const kv = (k, v, src) => {
                    const c = el('div', 'zp-kv');
                    c.appendChild(el('small', '', k));
                    const b = el('b', '', v == null || v === '' ? tx('Not Available', 'পাওয়া যায়নি') : v);
                    c.appendChild(b);
                    if (src) c.appendChild(srcBadge(v == null || v === '' ? 'unavailable' : src));
                    return c;
                };
                const dt = ({
                    Mobile: tx('Mobile', 'মোবাইল'),
                    Tablet: tx('Tablet', 'ট্যাবলেট'),
                    Desktop: tx('Desktop', 'ডেস্কটপ')
                })[d.deviceType];
                grid.append(kv(tx('Category', 'ধরন'), dt, d._src.type), kv(tx('Browser', 'ব্রাউজার'), d.browser ? d.browser + (d.browserVersion ? ' ' + String(d.browserVersion).split('.')[0] : '') : null, d._src.browser),
                    kv(tx('System', 'সিস্টেম'), d.operatingSystem ? d.operatingSystem + (d.operatingSystemVersion ? ' ' + d.operatingSystemVersion : '') : null, d._src.os),
                    kv(tx('Screen', 'স্ক্রিন'), d.screen.w ? d.screen.w + '×' + d.screen.h : null, 'detected'),
                    kv(tx('CPU threads (hint)', 'সিপিইউ থ্রেড (ইঙ্গিত)'), d.hardwareConcurrency, 'estimated'),
                    kv(tx('Memory (hint)', 'মেমোরি (ইঙ্গিত)'), d.deviceMemory ? '≥ ' + d.deviceMemory + ' GB' : null, 'estimated'),
                    kv(tx('Graphics', 'গ্রাফিক্স'), d.gl.supported ? 'WebGL ' + d.gl.version : tx('No WebGL', 'WebGL নেই'), 'detected'));
                ov.appendChild(grid);
                body.appendChild(ov);
                /* B · combined rating */
                const rc = card('Z+ Combined Device Rating', 'fa-ranking-star');
                const top = el('div', 'zp-ratetop');
                top.appendChild(ring(R.combined));
                const side = el('div', 'zp-rateside');
                const lab = el('div', 'zp-label zp-l-' + lblKey(R.combined), lbl(R.combined));
                side.appendChild(lab);
                if (!S.B || !R.measured) side.appendChild(el('div', 'zp-sub', tx('Preliminary — run the Device Performance Test for a measured rating.', 'প্রাথমিক — মাপা রেটিংয়ের জন্য ডিভাইস পারফরম্যান্স টেস্ট চালান।')));
                const mini = el('div', 'zp-mini');
                [
                    [tx('Performance', 'পারফরম্যান্স'), R.performance],
                    [tx('Compatibility', 'সামঞ্জস্য'), R.compat]
                ].forEach(([k, v]) => {
                    const c = el('div', 'zp-minic');
                    c.appendChild(el('small', '', k));
                    c.appendChild(el('b', 'zp-l-' + lblKey(v), v == null ? tx('Not Available', 'পাওয়া যায়নি') : v + ' · ' + lbl(v)));
                    mini.appendChild(c);
                });
                const cf = el('div', 'zp-minic');
                cf.appendChild(el('small', '', tx('Rating confidence', 'রেটিং কনফিডেন্স')));
                cf.appendChild(el('b', '', R.confidence + '% · ' + confT(R.confidenceLabel)));
                mini.appendChild(cf);
                side.appendChild(mini);
                const cb = el('div', 'zp-bar zp-conf');
                const ci = el('i');
                ci.style.width = R.confidence + '%';
                cb.setAttribute('role', 'progressbar');
                cb.setAttribute('aria-valuenow', String(R.confidence));
                cb.setAttribute('aria-valuemin', '0');
                cb.setAttribute('aria-valuemax', '100');
                cb.setAttribute('aria-label', tx('Rating confidence', 'রেটিং কনফিডেন্স'));
                cb.appendChild(ci);
                side.appendChild(cb);
                top.appendChild(side);
                rc.appendChild(top);
                if (S.B) rc.appendChild(el('div', 'zp-sub', tx('Tested: ', 'টেস্টের সময়: ') + fmtTime(S.B.at) + ' · ' + tx('Benchmark duration: ', 'বেঞ্চমার্কের সময়: ') + (S.B.durationMs / 1000).toFixed(1) + ' s'));
                rc.appendChild(el('div', 'zp-note', tx('Labels are descriptive, not official hardware rankings. This is a short browser-based test, not a complete CPU/GPU benchmark.', 'লেবেলগুলো বর্ণনামূলক, অফিসিয়াল হার্ডওয়্যার র‍্যাংকিং নয়। এটি একটি ছোট ব্রাউজার-ভিত্তিক টেস্ট, সম্পূর্ণ সিপিইউ/জিপিইউ বেঞ্চমার্ক নয়।')));
                body.appendChild(rc);
                /* C · breakdown */
                const bd = card(tx('Performance breakdown', 'পারফরম্যান্স বিশ্লেষণ'), 'fa-chart-simple');
                KEYS.concat(['network']).forEach(k => {
                    const c = R.cats[k];
                    const r = el('div', 'zp-cat');
                    const hd2 = el('div', 'zp-cat-h');
                    hd2.innerHTML = '<i class="fas ' + CAT_T[k][2] + '" aria-hidden="true"></i> ';
                    hd2.appendChild(document.createTextNode(tx(CAT_T[k][0], CAT_T[k][1])));
                    if (k !== 'network') hd2.appendChild(el('span', 'zp-w', R.weights[k] + '%'));
                    else hd2.appendChild(el('span', 'zp-w', tx('separate', 'আলাদা')));
                    const sc = el('b', 'zp-cat-s zp-l-' + lblKey(c.score), c.score == null ? tx('Not Available', 'পাওয়া যায়নি') : c.score);
                    hd2.appendChild(sc);
                    const bar = el('div', 'zp-bar'),
                        fi = el('i');
                    fi.style.width = (c.score || 0) + '%';
                    fi.style.background = COLORS[lblKey(c.score)];
                    bar.setAttribute('role', 'progressbar');
                    bar.setAttribute('aria-valuenow', String(c.score == null ? 0 : c.score));
                    bar.setAttribute('aria-valuemin', '0');
                    bar.setAttribute('aria-valuemax', '100');
                    bar.setAttribute('aria-label', tx(CAT_T[k][0], CAT_T[k][1]));
                    bar.appendChild(fi);
                    r.append(hd2, bar, el('p', 'zp-expl', explain(k, d, S.B || {}, R)));
                    bd.appendChild(r);
                });
                body.appendChild(bd);
                /* D · test */
                const tc = card(tx('Device Performance Test', 'ডিভাইস পারফরম্যান্স টেস্ট'), 'fa-stopwatch');
                tc.appendChild(el('p', 'zp-sub', tx('A short test (about 3 seconds) that measures how fast this browser runs calculations, draws pages and graphics. It runs only when you press the button, never automatically, and you can cancel at any time. You can keep browsing normally afterwards.', 'একটি ছোট টেস্ট (প্রায় ৩ সেকেন্ড) যা মাপে এই ব্রাউজার কত দ্রুত গণনা, পেজ ও গ্রাফিক্স আঁকে। এটি শুধু আপনি বোতাম চাপলেই চলে, নিজে নিজে নয়, এবং যেকোনো সময় বাতিল করা যায়।')));
                if (S.running) {
                    const pb = el('div', 'zp-bar zp-prog'),
                        pi = el('i');
                    pi.style.width = S.prog.pct + '%';
                    pb.setAttribute('role', 'progressbar');
                    pb.setAttribute('aria-valuenow', String(Math.round(S.prog.pct)));
                    pb.setAttribute('aria-valuemin', '0');
                    pb.setAttribute('aria-valuemax', '100');
                    pb.appendChild(pi);
                    pb.id = 'zp-prog-bar';
                    tc.append(pb, el('div', 'zp-sub', S.prog.label));
                    tc.lastChild.id = 'zp-prog-label';
                    const cn = el('button', 'btn btn-ghost', tx('Cancel', 'বাতিল'));
                    cn.type = 'button';
                    cn.onclick = () => {
                        if (S.ctl) S.ctl.cancelled = true;
                    };
                    tc.appendChild(cn);
                } else {
                    const rb = el('button', 'btn btn-primary zp-run');
                    rb.type = 'button';
                    rb.innerHTML = '<i class="fas fa-play"></i> ';
                    rb.appendChild(document.createTextNode(S.B ? tx('Run test again', 'আবার টেস্ট চালান') : tx('Run Device Performance Test', 'ডিভাইস পারফরম্যান্স টেস্ট চালান')));
                    rb.onclick = startTest;
                    tc.appendChild(rb);
                }
                body.appendChild(tc);
                /* E · technical info + report */
                const tcard = card(tx('Technical information', 'প্রযুক্তিগত তথ্য'), 'fa-list-check');
                const cp = el('button', 'btn btn-ghost zp-copy');
                cp.type = 'button';
                cp.innerHTML = '<i class="fas fa-copy"></i> ';
                cp.appendChild(document.createTextNode(tx('Copy device report', 'ডিভাইস রিপোর্ট কপি করুন')));
                cp.onclick = copyReport;
                tcard.appendChild(cp);
                const legend = el('div', 'zp-legend');
                ['detected', 'estimated', 'unavailable'].forEach(s => legend.appendChild(srcBadge(s)));
                tcard.appendChild(legend);
                window.bmhZPlus.techGroups(d).forEach((gp, i) => {
                    const dtl = el('details', 'zp-det');
                    if (i === 0) dtl.open = true;
                    dtl.appendChild(el('summary', '', gp.title));
                    const dl = el('dl', 'zp-dl');
                    gp.rows.forEach(r => {
                        const dtE = el('dt', '', r.label);
                        const dd = el('dd');
                        dd.appendChild(el('span', 'zp-val', r.value == null ? tx('Not Available', 'পাওয়া যায়নি') : String(r.value)));
                        dd.appendChild(srcBadge(r.src));
                        if (r.note) dd.appendChild(el('small', 'zp-rn', r.note));
                        dl.append(dtE, dd);
                    });
                    dtl.appendChild(dl);
                    tcard.appendChild(dtl);
                });
                body.appendChild(tcard);
                /* F · my devices, previous results, consent */
                body.appendChild(devicesCard());
                /* G · how scoring works + privacy */
                const hw = card(tx('How the rating works', 'রেটিং কীভাবে হিসাব হয়'), 'fa-scale-balanced');
                hw.appendChild(el('p', 'zp-sub', tx('Overall score = weighted average of the categories below. A category that cannot be measured is shown as "Not Available" and left out — it is never counted as zero. Hardware hints alone never decide a score: processing, graphics and browser scores need the measured test.', 'মোট স্কোর = নিচের ক্যাটাগরিগুলোর ওজনভিত্তিক গড়। যে ক্যাটাগরি মাপা যায় না সেটি "পাওয়া যায়নি" দেখায় এবং বাদ পড়ে — কখনো শূন্য ধরা হয় না। শুধু হার্ডওয়্যারের ইঙ্গিত কখনো স্কোর ঠিক করে না: প্রসেসিং, গ্রাফিক্স ও ব্রাউজার স্কোরের জন্য মাপা টেস্ট দরকার।')));
                const ul = el('ul', 'zp-ul');
                Object.keys(WEIGHTS).forEach(k => ul.appendChild(el('li', '', tx(CAT_T[k][0], CAT_T[k][1]) + ' — ' + WEIGHTS[k] + '%')));
                hw.appendChild(ul);
                hw.appendChild(el('p', 'zp-sub', tx('Scores are normalised on a logarithmic scale between a weak and a strong reference value (for example 20,000 → 300,000 loop steps per millisecond). Confidence = share of the weights backed by real measurements (browser hints count half). Network is approximate, changes over time and is shown separately.', 'স্কোর একটি দুর্বল ও একটি শক্তিশালী রেফারেন্স মানের মধ্যে লগারিদমিক স্কেলে স্বাভাবিক করা হয় (যেমন প্রতি মিলিসেকেন্ডে ২০,০০০ → ৩,০০,০০০ লুপ ধাপ)। কনফিডেন্স = আসল মাপের ওপর ভিত্তি করা ওজনের অংশ (ব্রাউজারের ইঙ্গিত অর্ধেক ধরা হয়)। নেটওয়ার্ক আনুমানিক, সময়ের সাথে বদলায় এবং আলাদাভাবে দেখানো হয়।')));
                body.appendChild(hw);
                m.classList.remove('hidden');
                body.scrollTop = keepScroll;
            }

            function devicesCard() {
                const c = card(tx('My Devices', 'আমার ডিভাইস'), 'fa-mobile-screen-button');
                const cons = getConsent();
                const pn = el('div', 'zp-consent');
                pn.appendChild(el('b', '', tx('Device Analytics (optional)', 'ডিভাইস অ্যানালিটিক্স (ঐচ্ছিক)')));
                pn.appendChild(el('p', 'zp-sub', tx('If you agree, the device information shown here and your rating are saved to YOUR account (deviceProfiles → your user → this device) so you can compare tests and so admins can see anonymous-style statistics about which devices the app runs on. We never access IMEI, phone number, files, installed apps, passwords or your location, and we do not create a tracking ID — the record uses a random ID that you can delete at any time. Nothing is saved without your consent.', 'আপনি রাজি হলে এখানে দেখানো ডিভাইসের তথ্য ও রেটিং আপনার অ্যাকাউন্টে সংরক্ষিত হবে (deviceProfiles → আপনার ইউজার → এই ডিভাইস), যাতে আপনি টেস্ট তুলনা করতে পারেন এবং অ্যাডমিনরা কোন ডিভাইসে অ্যাপ চলছে তার পরিসংখ্যান দেখতে পারেন। আমরা কখনো IMEI, ফোন নম্বর, ফাইল, ইনস্টল করা অ্যাপ, পাসওয়ার্ড বা লোকেশন অ্যাক্সেস করি না, এবং কোনো ট্র্যাকিং আইডি তৈরি করি না — রেকর্ডে একটি র‍্যান্ডম আইডি ব্যবহার হয় যা আপনি যেকোনো সময় মুছতে পারেন। সম্মতি ছাড়া কিছুই সংরক্ষণ হয় না।')));
                const st = el('div', 'zp-sub zp-cst', tx('Status: ', 'অবস্থা: ') + (cons.granted === true ? tx('allowed', 'অনুমোদিত') : cons.granted === false ? tx('not allowed', 'অনুমোদিত নয়') : tx('not decided', 'সিদ্ধান্ত হয়নি')));
                pn.appendChild(st);
                const bt = el('div', 'zp-btns');
                if (!uid()) bt.appendChild(el('div', 'zp-sub', tx('Sign in to save device information to your account. You can still use everything on this page without signing in.', 'অ্যাকাউন্টে ডিভাইসের তথ্য সংরক্ষণ করতে সাইন ইন করুন। সাইন ইন ছাড়াও এই পেজের সবকিছু ব্যবহার করা যায়।')));
                else {
                    const a = el('button', 'btn ' + (cons.granted ? 'btn-ghost' : 'btn-primary'), cons.granted ? tx('Turn off Device Analytics', 'ডিভাইস অ্যানালিটিক্স বন্ধ করুন') : tx('Allow Device Analytics', 'ডিভাইস অ্যানালিটিক্স অনুমতি দিন'));
                    a.type = 'button';
                    a.onclick = () => setConsent(!cons.granted);
                    bt.appendChild(a);
                    if (cons.granted) {
                        const u = el('button', 'btn btn-ghost', tx('Update device information', 'ডিভাইসের তথ্য হালনাগাদ করুন'));
                        u.type = 'button';
                        u.onclick = async () => {
                            u.disabled = true;
                            S.info = await detect();
                            const r = await saveDevice('manual');
                            toast(r.ok ? tx('Device information updated', 'ডিভাইসের তথ্য হালনাগাদ হয়েছে') : tx('Could not save right now.', 'এখন সংরক্ষণ করা যাচ্ছে না।'), r.ok ? 'success' : 'warn');
                            S.R = null;
                            await loadDevices();
                            render();
                        };
                        bt.appendChild(u);
                    }
                }
                pn.appendChild(bt);
                c.appendChild(pn);
                /* previous tests (this device) */
                const loc = histLocal();
                c.appendChild(el('h4', 'zp-h4', tx('Previous test results (this device)', 'আগের টেস্টের ফলাফল (এই ডিভাইস)')));
                if (!loc.history.length) c.appendChild(el('p', 'zp-sub', tx('No tests yet. Run the Device Performance Test to create one.', 'এখনো কোনো টেস্ট নেই। একটি তৈরি করতে ডিভাইস পারফরম্যান্স টেস্ট চালান।')));
                else {
                    const ul = el('ul', 'zp-hist');
                    loc.history.slice().reverse().forEach(h => {
                        const li = el('li');
                        li.appendChild(el('span', '', fmtTime(h.t)));
                        li.appendChild(el('b', 'zp-l-' + lblKey(h.combined), (h.combined == null ? '—' : h.combined) + ' · ' + lbl(h.combined)));
                        li.appendChild(el('small', '', tx('Perf ', 'পারফ ') + (h.performance == null ? '—' : h.performance) + ' · ' + tx('Compat ', 'সামঞ্জস্য ') + (h.compat == null ? '—' : h.compat) + ' · ' + h.confidence + '%'));
                        ul.appendChild(li);
                    });
                    c.appendChild(ul);
                }
                if (uid()) {
                    c.appendChild(el('h4', 'zp-h4', tx('Devices saved to my account', 'আমার অ্যাকাউন্টে সংরক্ষিত ডিভাইস')));
                    if (S.devices == null) {
                        c.appendChild(el('p', 'zp-sub', tx('Loading…', 'লোড হচ্ছে…')));
                        loadDevices().then(() => {
                            if (S.open) render();
                        });
                    } else if (S.devErr) c.appendChild(el('p', 'zp-sub', S.devErr === 'denied' ? tx('Saved devices are not available: Firestore rules for deviceProfiles are not deployed yet.', 'সংরক্ষিত ডিভাইস পাওয়া যাচ্ছে না: deviceProfiles-এর Firestore রুল এখনো চালু হয়নি।') : tx('Could not load saved devices.', 'সংরক্ষিত ডিভাইস লোড করা যায়নি।')));
                    else if (!S.devices.length) c.appendChild(el('p', 'zp-sub', tx('No device saved. Allow Device Analytics to save this device.', 'কোনো ডিভাইস সংরক্ষিত নেই। এই ডিভাইস সংরক্ষণ করতে ডিভাইস অ্যানালিটিক্স অনুমতি দিন।')));
                    else {
                        const ul = el('ul', 'zp-devs');
                        S.devices.forEach(v => {
                            const li = el('li');
                            const me = v.id === lsGet(LS_ID);
                            const t = el('div', 'zp-dev-t');
                            t.appendChild(el('b', '', (v.browser || '—') + ' · ' + (v.operatingSystem || '—')));
                            if (me) t.appendChild(el('span', 'zp-cur', tx('This device', 'এই ডিভাইস')));
                            li.appendChild(t);
                            li.appendChild(el('small', '', (v.deviceType || '—') + ' · ' + (v.screenResolution || '—') + ' · ' + tx('Rating ', 'রেটিং ') + (v.combinedRating == null ? tx('not tested', 'টেস্ট হয়নি') : v.combinedRating) + ' · ' + (v.lastUpdated && v.lastUpdated.toMillis ? fmtTime(v.lastUpdated.toMillis()) : '—')));
                            const rm = el('button', 'btn btn-ghost btn-sm zp-rm');
                            rm.type = 'button';
                            rm.innerHTML = '<i class="fas fa-trash"></i> ';
                            rm.appendChild(document.createTextNode(tx('Remove', 'সরান')));
                            rm.onclick = async () => {
                                rm.disabled = true;
                                try {
                                    await deleteDevice(v.id);
                                    toast(tx('Device record removed', 'ডিভাইস রেকর্ড সরানো হয়েছে'), 'success');
                                } catch (e) {
                                    toast(tx('Could not remove the record', 'রেকর্ড সরানো যায়নি'), 'error');
                                    rm.disabled = false;
                                }
                                render();
                            };
                            li.appendChild(rm);
                            ul.appendChild(li);
                        });
                        c.appendChild(ul);
                        const da = el('button', 'btn btn-ghost zp-delall', tx('Delete all my device records', 'আমার সব ডিভাইস রেকর্ড মুছুন'));
                        da.type = 'button';
                        da.onclick = async () => {
                            da.disabled = true;
                            try {
                                await deleteAll();
                                toast(tx('All device records deleted', 'সব ডিভাইস রেকর্ড মুছে ফেলা হয়েছে'), 'success');
                            } catch (e) {
                                toast(tx('Could not delete', 'মুছে ফেলা যায়নি'), 'error');
                            }
                            render();
                        };
                        c.appendChild(da);
                    }
                }
                return c;
            }
            async function startTest() {
                if (S.running) return;
                S.running = true;
                S.ctl = {
                    cancelled: false
                };
                S.prog = {
                    pct: 0,
                    label: tx('Starting…', 'শুরু হচ্ছে…')
                };
                render();
                try {
                    const B = await runBenchmark((pct, label) => {
                        S.prog = {
                            pct,
                            label
                        };
                        const bar = g('zp-prog-bar');
                        if (bar) {
                            bar.firstChild.style.width = pct + '%';
                            bar.setAttribute('aria-valuenow', String(Math.round(pct)));
                        }
                        const lb = g('zp-prog-label');
                        if (lb) lb.textContent = label;
                    }, S.ctl);
                    S.B = B;
                    S.info = await detect();
                    S.R = window.bmhZPlus.scoreAll(S.info, B);
                    const loc = histLocal();
                    loc.B = B;
                    loc.history = (loc.history || []).concat([{
                        t: B.at,
                        combined: S.R.combined,
                        performance: S.R.performance,
                        compat: S.R.compat,
                        confidence: S.R.confidence
                    }]).slice(-5);
                    lsSet(LS_LAST, JSON.stringify(loc));
                    toast(tx('Test finished', 'টেস্ট সম্পন্ন হয়েছে'), 'success');
                    if (uid() && getConsent().granted) {
                        const r = await saveDevice('test');
                        if (!r.ok && r.why === 'denied') toast(tx('Could not save: Firestore rules for deviceProfiles are not deployed.', 'সংরক্ষণ করা যায়নি: deviceProfiles-এর Firestore রুল চালু নেই।'), 'warn');
                    }
                } catch (e) {
                    if (e === CANCEL || (e && e.cancelled)) toast(tx('Test cancelled', 'টেস্ট বাতিল করা হয়েছে'), 'info');
                    else {
                        console.warn('device test failed', e);
                        toast(tx('The test could not finish on this browser.', 'এই ব্রাউজারে টেস্ট শেষ করা যায়নি।'), 'warn');
                    }
                } finally {
                    S.running = false;
                    S.ctl = null;
                    S.devices = null;
                    if (S.open) render();
                    refreshProfCard();
                }
            }
            window.bmhOpenDeviceDashboard = async function() {
                S.open = true;
                shell();
                render();
                try {
                    S.info = await detect();
                    const loc = histLocal();
                    if (!S.B && loc.B) {
                        S.B = loc.B;
                    }
                    S.R = window.bmhZPlus.scoreAll(S.info, S.B);
                } catch (e) {
                    console.warn('detect failed', e);
                }
                render();
            };
            document.addEventListener('bmh:langchange', () => {
                if (S.open) render();
                refreshProfCard();
                if (g('adm-devices-body') && S.admin) renderAdmin();
            });

            /* consent banner (once a day until decided; never covers the logo menu) */
            function hideNag() {
                const n = g('bmh-dev-nag');
                if (n) n.remove();
            }

            function maybeNag() {
                if (!uid() || getConsent().granted !== null || g('bmh-dev-nag')) return;
                const today = new Date().toISOString().slice(0, 10);
                if (lsGet(LS_NAG) === today) return;
                const n = el('div', 'zp-nag');
                n.id = 'bmh-dev-nag';
                n.setAttribute('role', 'dialog');
                n.setAttribute('aria-label', 'Device Analytics');
                n.appendChild(el('b', '', tx('Help improve BUSSID Mods Hub?', 'BUSSID Mods Hub আরও ভালো করতে সাহায্য করবেন?')));
                n.appendChild(el('p', '', tx('Optional Device Analytics saves basic browser/device info and a performance rating to your account — only if you agree. Never IMEI, phone number, files or apps.', 'ঐচ্ছিক ডিভাইস অ্যানালিটিক্স আপনার অনুমতি পেলে ব্রাউজার/ডিভাইসের মৌলিক তথ্য ও পারফরম্যান্স রেটিং আপনার অ্যাকাউন্টে সংরক্ষণ করে। কখনো IMEI, ফোন নম্বর, ফাইল বা অ্যাপ নয়।')));
                const r = el('div', 'zp-btns');
                const a = el('button', 'btn btn-primary btn-sm', tx('Allow', 'অনুমতি দিন'));
                a.type = 'button';
                a.onclick = () => setConsent(true);
                const l = el('button', 'btn btn-ghost btn-sm', tx('Learn more', 'আরও জানুন'));
                l.type = 'button';
                l.onclick = () => {
                    lsSet(LS_NAG, today);
                    hideNag();
                    window.bmhOpenDeviceDashboard();
                };
                const no = el('button', 'btn btn-ghost btn-sm', tx('Not now', 'এখন নয়'));
                no.type = 'button';
                no.onclick = () => {
                    lsSet(LS_NAG, today);
                    hideNag();
                };
                r.append(a, l, no);
                n.appendChild(r);
                document.body.appendChild(n);
            }

            /* profile card (own profile only) */
            window.bmhDeviceProfileCard = function() {
                const c = el('section', 'zp-profcard');
                c.id = 'bmh-zp-profcard';
                fillProfCard(c);
                return c;
            };

            function fillProfCard(c) {
                c.textContent = '';
                const loc = histLocal(),
                    last = (loc.history || []).slice(-1)[0];
                const h = el('div', 'zp-pc-h');
                h.innerHTML = '<span class="zp-logo">Z<sup>+</sup></span> ';
                h.appendChild(document.createTextNode(tx('My Devices', 'আমার ডিভাইস')));
                c.appendChild(h);
                const cons = getConsent();
                c.appendChild(el('p', 'zp-sub', last ? tx('Last test: ', 'শেষ টেস্ট: ') + fmtTime(last.t) + ' — ' + (last.combined == null ? '—' : last.combined + '/100 · ' + lbl(last.combined)) : tx('See your device information and rating. Nothing is saved without your consent.', 'আপনার ডিভাইসের তথ্য ও রেটিং দেখুন। সম্মতি ছাড়া কিছুই সংরক্ষণ হয় না।')));
                c.appendChild(el('p', 'zp-sub', tx('Device Analytics: ', 'ডিভাইস অ্যানালিটিক্স: ') + (cons.granted === true ? tx('allowed', 'অনুমোদিত') : cons.granted === false ? tx('not allowed', 'অনুমোদিত নয়') : tx('not decided', 'সিদ্ধান্ত হয়নি'))));
                const b = el('button', 'btn btn-primary');
                b.type = 'button';
                b.innerHTML = '<i class="fas fa-gauge-high"></i> ';
                b.appendChild(document.createTextNode(tx('Open Device Dashboard', 'ডিভাইস ড্যাশবোর্ড খুলুন')));
                b.onclick = window.bmhOpenDeviceDashboard;
                c.appendChild(b);
            }

            function refreshProfCard() {
                const c = g('bmh-zp-profcard');
                if (c && c.isConnected) fillProfCard(c);
            }

            /* ───────────── 6 · admin dashboard (reads via a collection-group query; Firestore rules allow admins only) ───────────── */
            const bucketOf = s => s == null ? tx('Not tested', 'টেস্ট হয়নি') : lbl(s);
            async function adminLoad() {
                const host = g('adm-devices-body');
                if (!host) return;
                if (!isAdmin()) {
                    host.textContent = tx('Admin access required!', 'অ্যাডমিন অ্যাক্সেস প্রয়োজন!');
                    return;
                }
                host.textContent = '';
                host.appendChild(el('div', 'zp-sub', tx('Loading device records…', 'ডিভাইস রেকর্ড লোড হচ্ছে…')));
                try {
                    const s = await db.collectionGroup('devices').limit(500).get();
                    const a = [];
                    s.forEach(d => {
                        const path = d.ref.path.split('/');
                        if (path[0] !== 'deviceProfiles') return;
                        a.push({
                            uid: path[1],
                            id: d.id,
                            ...d.data()
                        });
                    });
                    S.admin = {
                        rows: a,
                        capped: s.size >= 500,
                        err: null
                    };
                } catch (e) {
                    S.admin = {
                        rows: [],
                        err: e && e.code === 'permission-denied' ? 'denied' : 'error'
                    };
                }
                renderAdmin();
            }

            function dist(rows, fn) {
                const m = {};
                rows.forEach(r => {
                    const k = fn(r) || tx('Unknown', 'অজানা');
                    m[k] = (m[k] || 0) + 1;
                });
                return Object.entries(m).sort((a, b) => b[1] - a[1]);
            }

            function distCard(title, entries, total) {
                const c = card(title);
                if (!entries.length) c.appendChild(el('p', 'zp-sub', '—'));
                entries.slice(0, 8).forEach(([k, n]) => {
                    const r = el('div', 'zp-drow');
                    r.appendChild(el('span', 'zp-dk', k));
                    const b = el('div', 'zp-bar'),
                        i = el('i');
                    i.style.width = Math.round(n / total * 100) + '%';
                    b.appendChild(i);
                    r.append(b, el('b', '', String(n)));
                    c.appendChild(r);
                });
                return c;
            }

            function renderAdmin() {
                const host = g('adm-devices-body');
                if (!host || !S.admin) return;
                host.textContent = '';
                const A = S.admin;
                const rf = el('button', 'btn btn-ghost btn-sm', tx('Refresh', 'রিফ্রেশ'));
                rf.type = 'button';
                rf.onclick = adminLoad;
                host.appendChild(rf);
                if (A.err) {
                    host.appendChild(el('p', 'zp-sub', A.err === 'denied' ? tx('Permission denied. Deploy the Firestore rules for deviceProfiles (admin read on the collection group "devices").', 'অনুমতি নেই। deviceProfiles-এর Firestore রুল চালু করুন (collection group "devices"-এ অ্যাডমিন রিড)।') : tx('Could not load device records.', 'ডিভাইস রেকর্ড লোড করা যায়নি।')));
                    return;
                }
                const rows = A.rows,
                    n = rows.length;
                const top = el('div', 'zp-grid');
                const kv = (k, v) => {
                    const c = el('div', 'zp-kv');
                    c.append(el('small', '', k), el('b', '', String(v)));
                    return c;
                };
                const rated = rows.filter(r => r.combinedRating != null).map(r => r.combinedRating).sort((a, b) => a - b);
                const comp = rows.filter(r => r.compatibilityScore != null).map(r => r.compatibilityScore);
                const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '—';
                top.append(kv(tx('Consented device records', 'সম্মতিপ্রাপ্ত ডিভাইস রেকর্ড'), n + (A.capped ? '+' : '')), kv(tx('Tested devices', 'টেস্ট হওয়া ডিভাইস'), rated.length), kv(tx('Average combined rating', 'গড় কম্বাইন্ড রেটিং'), avg(rated)),
                    kv(tx('Median combined rating', 'মিডিয়ান কম্বাইন্ড রেটিং'), rated.length ? rated[Math.floor(rated.length / 2)] : '—'), kv(tx('Average compatibility', 'গড় সামঞ্জস্য'), avg(comp)),
                    kv(tx('Distinct users', 'আলাদা ব্যবহারকারী'), new Set(rows.map(r => r.uid)).size));
                host.appendChild(top);
                if (A.capped) host.appendChild(el('p', 'zp-sub', tx('Statistics are based on the first 500 records.', 'পরিসংখ্যান প্রথম ৫০০টি রেকর্ডের ওপর ভিত্তি করে।')));
                if (!n) {
                    host.appendChild(el('p', 'zp-sub', tx('No consented device records yet.', 'এখনো কোনো সম্মতিপ্রাপ্ত ডিভাইস রেকর্ড নেই।')));
                    return;
                }
                const g2 = el('div', 'zp-admgrid');
                g2.append(distCard(tx('Device type', 'ডিভাইসের ধরন'), dist(rows, r => r.deviceType), n), distCard(tx('Browser', 'ব্রাউজার'), dist(rows, r => r.browser), n), distCard(tx('Operating system', 'অপারেটিং সিস্টেম'), dist(rows, r => r.operatingSystem), n),
                    distCard(tx('Combined rating', 'কম্বাইন্ড রেটিং'), dist(rows, r => bucketOf(r.combinedRating)), n), distCard(tx('Compatibility', 'সামঞ্জস্য'), dist(rows, r => bucketOf(r.compatibilityScore)), n),
                    distCard(tx('Memory hint (GB)', 'মেমোরি ইঙ্গিত (GB)'), dist(rows, r => r.deviceMemory ? r.deviceMemory + ' GB' : null), n));
                host.appendChild(g2);
                const pc = card(tx('Category averages (tested devices)', 'ক্যাটাগরি গড় (টেস্ট হওয়া ডিভাইস)'));
                ['processing', 'graphics', 'browser', 'memory', 'display', 'compat', 'network'].forEach(k => {
                    const v = rows.map(r => r.performanceScores && r.performanceScores[k]).filter(x => x != null);
                    const r = el('div', 'zp-drow');
                    r.appendChild(el('span', 'zp-dk', tx(CAT_T[k][0], CAT_T[k][1])));
                    const b = el('div', 'zp-bar'),
                        i = el('i');
                    i.style.width = (v.length ? avg(v) : 0) + '%';
                    b.appendChild(i);
                    r.append(b, el('b', '', v.length ? avg(v) + ' (' + v.length + ')' : '—'));
                    pc.appendChild(r);
                });
                host.appendChild(pc);
                const rc = card(tx('Recently updated', 'সম্প্রতি হালনাগাদ'));
                rows.slice().sort((a, b) => ((b.lastUpdated && b.lastUpdated.toMillis ? b.lastUpdated.toMillis() : 0) - (a.lastUpdated && a.lastUpdated.toMillis ? a.lastUpdated.toMillis() : 0))).slice(0, 12).forEach(v => {
                    const r = el('button', 'zp-arow');
                    r.type = 'button';
                    r.onclick = () => {
                        if (typeof viewUser === 'function') viewUser(v.uid);
                    };
                    r.appendChild(el('b', '', (v.browser || '—') + ' · ' + (v.operatingSystem || '—')));
                    r.appendChild(el('small', '', (v.deviceType || '—') + ' · ' + (v.screenResolution || '—') + ' · ' + tx('Rating ', 'রেটিং ') + (v.combinedRating == null ? '—' : v.combinedRating) + ' · ' + (v.lastUpdated && v.lastUpdated.toMillis ? fmtTime(v.lastUpdated.toMillis()) : '—')));
                    rc.appendChild(r);
                });
                host.appendChild(rc);
            }
            window.bmhDeviceAdminLoad = adminLoad;

            function boot() {
                try {
                    if (typeof ADMIN_LOADERS !== 'undefined') ADMIN_LOADERS.devices = adminLoad;
                } catch (_) {}
                let n = 0;
                const iv = setInterval(() => {
                    n++;
                    if (uid()) {
                        clearInterval(iv);
                        setTimeout(maybeAutoRefresh, 6000);
                        setTimeout(maybeNag, 9000);
                    } else if (n > 20) clearInterval(iv);
                }, 1500);
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        })();
    