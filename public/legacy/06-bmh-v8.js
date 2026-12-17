/* Migrated verbatim from inline <script id="bmh-v8"> (original index.html line 26319). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ BUSSID Mods Hub V6.0 — settings hub, experience modes, weather accents, reports tracing, polish ═══ */
        (function() {
            'use strict';
            const root = document.documentElement,
                g = id => document.getElementById(id);
            const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {
                matches: false
            };
            const toast = (m, t, o) => {
                try {
                    showToast(m, t, o);
                } catch (_) {}
            };
            const el = (tag, cls, txt) => {
                const e = document.createElement(tag);
                if (cls) e.className = cls;
                if (txt != null) e.textContent = txt;
                return e;
            };
            const get = k => {
                try {
                    return localStorage.getItem(k);
                } catch (_) {
                    return null;
                }
            };
            const set = (k, v) => {
                try {
                    localStorage.setItem(k, v);
                } catch (_) {}
            };
            const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

            /* ── weather accents: opt-in, decorative only, never touches light/dark ── */
            const WX_TTL = 30 * 60000;
            const catOf = c => c <= 1 ? 'clear' : c <= 3 ? 'cloud' : (c === 45 || c === 48) ? 'fog' : ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) ? 'rain' : ((c >= 71 && c <= 77) || c === 85 || c === 86) ? 'snow' : c >= 95 ? 'storm' : 'cloud';
            const wxCache = () => {
                try {
                    const w = JSON.parse(get('bmh_wx') || 'null');
                    return w && typeof w.t === 'number' && /^(clear|cloud|fog|rain|snow|storm)$/.test(w.cat) ? w : null;
                } catch (_) {
                    return null;
                }
            };

            function wxApply(cat) {
                if (cat && get('bmh-weather') === 'on') root.setAttribute('data-weather', cat);
                else root.removeAttribute('data-weather');
            }
            async function wxFetch(lat, lon) {
                const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=weather_code';
                const ctl = typeof AbortController === 'function' ? new AbortController() : null,
                    to = setTimeout(() => ctl && ctl.abort(), 8000);
                try {
                    const r = await fetch(url, ctl ? {
                        signal: ctl.signal
                    } : undefined);
                    if (!r.ok) throw new Error('http ' + r.status);
                    const j = await r.json();
                    const code = j && j.current && Number(j.current.weather_code);
                    if (!Number.isFinite(code)) throw new Error('bad data');
                    const w = {
                        t: Date.now(),
                        cat: catOf(code),
                        lat,
                        lon
                    };
                    set('bmh_wx', JSON.stringify(w));
                    wxApply(w.cat);
                    return w;
                } finally {
                    clearTimeout(to);
                }
            }
            window.bmhSetWeather = async function(on) {
                if (!on) {
                    set('bmh-weather', 'off');
                    wxApply(null);
                    return true;
                }
                if (!navigator.geolocation) {
                    toast('Location is not available on this device', 'warn');
                    return false;
                }
                const pos = await new Promise(res => navigator.geolocation.getCurrentPosition(p => res(p), () => res(null), {
                    timeout: 8000,
                    maximumAge: 3600000
                }));
                if (!pos) {
                    toast('Location permission is needed for weather accents', 'warn');
                    return false;
                }
                const lat = Math.round(pos.coords.latitude * 10) / 10,
                    lon = Math.round(pos.coords.longitude * 10) / 10; // ~10 km precision
                set('bmh-weather', 'on');
                try {
                    await wxFetch(lat, lon);
                    return true;
                } catch (_) {
                    set('bmh-weather', 'off');
                    wxApply(null);
                    toast('Weather service unavailable — using the standard winter look', 'warn');
                    return false;
                }
            };

            function wxBoot() {
                if (get('bmh-weather') !== 'on') return;
                const w = wxCache();
                if (w && Date.now() - w.t < WX_TTL) {
                    wxApply(w.cat);
                    return;
                }
                if (w && typeof w.lat === 'number' && !document.hidden) wxFetch(w.lat, w.lon).catch(() => wxApply(null));
            }

            /* ── experience mode: user-selected only; device checks are advisory text, never applied ── */
            function applyQuality(q) {
                const v = window.BMHPrefs.quality(q);
                if (window.bmhSnowCtl && window.bmhSnowCtl.repopulate) window.bmhSnowCtl.repopulate();
                return v;
            }

            function sampleFrames() {
                return new Promise(res => {
                    const ts = [];
                    let n = 0;
                    const f = t => {
                        ts.push(t);
                        if (++n < 45) requestAnimationFrame(f);
                        else {
                            const d = (ts[ts.length - 1] - ts[5]) / (ts.length - 6);
                            res(d);
                        }
                    };
                    requestAnimationFrame(f);
                });
            }

            /* ── settings hub ── */
            function radioGroup(name, legend, opts, cur, onChange) {
                const fs = el('fieldset', 'bmh-fset');
                fs.appendChild(el('legend', '', legend));
                opts.forEach(([val, label, hint]) => {
                    const lb = el('label', 'bmh-opt');
                    const i = el('input');
                    i.type = 'radio';
                    i.name = name;
                    i.value = val;
                    i.checked = cur === val;
                    i.onchange = () => onChange(val);
                    const t = el('span');
                    t.appendChild(el('b', '', label));
                    if (hint) t.appendChild(el('small', '', hint));
                    lb.append(i, t);
                    fs.appendChild(lb);
                });
                return fs;
            }

            function switchRow(label, hint, checked, onChange) {
                const r = el('label', 'bmh-switchrow');
                const t = el('span');
                t.appendChild(el('b', '', label));
                if (hint) t.appendChild(el('small', '', hint));
                const sw = el('span', 'toggle-switch');
                const i = el('input');
                i.type = 'checkbox';
                i.setAttribute('role', 'switch');
                i.checked = checked;
                i.onchange = async () => {
                    const ok = await onChange(i.checked);
                    if (ok === false) i.checked = !i.checked;
                };
                sw.append(i, el('span', 'toggle-slider'));
                r.append(t, sw);
                return r;
            }

            function periodText() {
                const p = root.getAttribute('data-period') || '',
                    m = root.getAttribute('data-theme-mode') || 'auto';
                return m === 'auto' ? 'Auto follows your device clock: light 06:00–17:59, dark from 18:00. Right now: ' + p + '.' : 'Manual selection — time of day is ignored.';
            }
            window.bmhOpenSettings = function() {
                bmhModal('bmh-settings', p => {
                    p.appendChild(el('h3', '', 'Settings'));
                    /* V6.1: settings grouped into titled sections; every original control and handler is preserved */
                    const secs = [];
                    const sec = (id, icon, title, desc) => {
                        const w = el('section', 'bmh-sec');
                        w.id = 'bmh-sec-' + id;
                        w.setAttribute('aria-labelledby', 'bmh-sec-h-' + id);
                        const hd = el('div', 'bmh-sec-hd');
                        const ic = el('span', 'bmh-sec-ic');
                        ic.innerHTML = '<i class="fas ' + icon + '" aria-hidden="true"></i>';
                        const tx = el('div', 'bmh-sec-tx');
                        const h = el('h4', '', title);
                        h.id = 'bmh-sec-h-' + id;
                        tx.append(h, el('p', '', desc));
                        hd.append(ic, tx);
                        const body = el('div', 'bmh-sec-body');
                        w.append(hd, body);
                        secs.push([id, icon, title, w]);
                        return body;
                    };

                    /* 0 · Language (kept in sync with the homepage switcher via bmhSetLang) */
                    const lgs = sec('language', 'fa-language', 'Language', 'Choose the language of the whole app.');
                    lgs.appendChild(radioGroup('bmh-lang-r', 'Language', [
                        ['en', 'English', ''],
                        ['bn', 'বাংলা', '']
                    ], (window.bmhGetLang && window.bmhGetLang()) || 'en', v => {
                        if (window.bmhSetLang) window.bmhSetLang(v);
                    }));

                    /* 1 · Appearance */
                    const ap = sec('appearance', 'fa-palette', 'Appearance', 'Choose how the app looks day and night.');
                    const th = radioGroup('bmh-theme-r', 'Theme', [
                        ['auto', 'Auto', 'Light by day, dark at night (device time)'],
                        ['light', 'Light', ''],
                        ['dark', 'Dark', '']
                    ], root.getAttribute('data-theme-mode') || 'auto', v => {
                        BMHTheme.set(v);
                        note.textContent = periodText();
                    });
                    ap.appendChild(th);
                    const note = el('p', 'bmh-note', periodText());
                    ap.appendChild(note);

                    /* 2 · Experience & performance */
                    const ex2 = sec('experience', 'fa-gauge-high', 'Experience & performance', 'Pick the visual quality you prefer. Nothing is switched automatically.');
                    ex2.appendChild(radioGroup('bmh-q-r', 'Experience', [
                        ['high', 'High Quality', 'Full winter effects (default)'],
                        ['balanced', 'Balanced', 'Fewer snowflakes, calmer background'],
                        ['lite', 'Lite', 'Minimal decoration, maximum responsiveness']
                    ], get('bmh-quality') || 'high', v => {
                        applyQuality(v);
                        toast('Experience: ' + v, 'info');
                    }));
                    const chk = el('button', 'btn btn-ghost btn-sm', 'Check this device');
                    chk.type = 'button';
                    const res = el('p', 'bmh-note', 'Optional. Measures real frame timing for ~1 second and only suggests a mode — your choice is never changed automatically.');
                    chk.onclick = async () => {
                        chk.disabled = true;
                        res.textContent = 'Measuring…';
                        const d = await sampleFrames();
                        chk.disabled = false;
                        res.textContent = 'Average frame time ' + d.toFixed(1) + ' ms (~' + Math.round(1000 / d) + ' fps). ' + (d > 28 ? 'Suggestion: Balanced or Lite may feel smoother.' : 'This device handles High Quality well.') + ' (suggestion only)';
                    };
                    ex2.append(chk, res);
                    ex2.appendChild(switchRow('Winter effects', 'Snowfall, corner frost, aurora', !root.classList.contains('bmh-nofx'), async () => {
                        window.bmhToggleWinterFx();
                        return true;
                    }));
                    ex2.appendChild(switchRow('Weather accents', 'Optional. Uses your approximate location (~10 km) and open-meteo.com to tint the background. Off by default.', get('bmh-weather') === 'on', v => window.bmhSetWeather(v)));

                    /* 3 · Reading & accessibility */
                    const ac = sec('reading', 'fa-universal-access', 'Reading & accessibility', 'Make text comfortable to read.');
                    ac.appendChild(radioGroup('bmh-fs-r', 'Text size', [
                        ['100', 'Standard', ''],
                        ['112', 'Large', ''],
                        ['125', 'Extra large', '']
                    ], get('bmh-fs') || '100', v => BMHPrefs.fs(v)));
                    ac.appendChild(switchRow('Reading mode', 'Roomier line spacing and a narrower text column', get('bmh-reading') === '1', async v => {
                        BMHPrefs.reading(v);
                        return true;
                    }));
                    ac.appendChild(el('p', 'bmh-note', 'Animations automatically follow your device’s “reduce motion” setting.'));

                    /* 4 · Your data */
                    const da = sec('data', 'fa-shield-halved', 'Your data', 'Download your information or check your reports.');
                    const ex = el('button', 'btn btn-ghost btn-sm', 'Export my data (JSON)');
                    ex.type = 'button';
                    ex.onclick = () => window.bmhExportMyData(ex);
                    const mr = el('button', 'btn btn-ghost btn-sm', 'My report status');
                    mr.type = 'button';
                    mr.onclick = window.bmhShowMyReports;
                    const row = el('div', 'bmh-btnrow');
                    row.append(ex, mr);
                    da.appendChild(row);

                    /* 5 · Diagnostics */
                    const dg = sec('diag', 'fa-stethoscope', 'Diagnostics', 'Helpful details if you need support.');
                    const dl = el('dl', 'bmh-diag');
                    const add = (k, v) => {
                        dl.appendChild(el('dt', '', k));
                        dl.appendChild(el('dd', '', v));
                    };
                    add('Screen', window.innerWidth + '×' + window.innerHeight + ' @' + (window.devicePixelRatio || 1) + 'x');
                    add('Reduced motion', RM.matches ? 'on' : 'off');
                    add('Online', navigator.onLine ? 'yes' : 'no');
                    add('Theme', (root.getAttribute('data-theme-mode') || 'auto') + ' / ' + (root.classList.contains('dark') ? 'dark' : 'light'));
                    add('Experience', get('bmh-quality') || 'high');
                    add('Web Share', navigator.share ? 'yes' : 'no');
                    add('Frosted glass', (window.CSS && CSS.supports && (CSS.supports('backdrop-filter', 'blur(2px)') || CSS.supports('-webkit-backdrop-filter', 'blur(2px)'))) ? 'supported' : 'not supported');
                    add('Signed in', currentUser ? 'yes' : 'no');
                    dg.appendChild(dl);
                    const zb = el('button', 'btn btn-ghost btn-sm', 'Open Device Dashboard');
                    zb.type = 'button';
                    zb.onclick = () => {
                        const cb = document.querySelector('#bmh-settings .btn-full'); /* the dialog's own Close button (also removes its key listener) */
                        if (cb) cb.click();
                        if (window.bmhOpenDeviceDashboard) window.bmhOpenDeviceDashboard();
                    };
                    dg.appendChild(zb);

                    /* quick-jump chips + sections */
                    const nav = el('nav', 'bmh-sec-nav');
                    nav.setAttribute('aria-label', 'Settings sections');
                    secs.forEach(([id, icon, title]) => {
                        const b = el('button', 'bmh-sec-chip');
                        b.type = 'button';
                        b.innerHTML = '<i class="fas ' + icon + '" aria-hidden="true"></i>';
                        b.appendChild(document.createTextNode(' ' + title.split(' ')[0]));
                        b.onclick = () => {
                            const t = document.getElementById('bmh-sec-' + id);
                            if (t) t.scrollIntoView({
                                behavior: RM.matches ? 'auto' : 'smooth',
                                block: 'start'
                            });
                        };
                        nav.appendChild(b);
                    });
                    p.appendChild(nav);
                    secs.forEach(x => p.appendChild(x[3]));
                });
            };

            /* ── personal data export: only data this user can already read; no chats (they contain other people's messages) ── */
            const DENY = /token|fingerprint|password|otp|secret|deviceid/i;
            const plain = v => {
                if (v && typeof v.toDate === 'function') return v.toDate().toISOString();
                if (Array.isArray(v)) return v.slice(0, 200).map(plain);
                if (v && typeof v === 'object') {
                    const o = {};
                    Object.keys(v).slice(0, 80).forEach(k => {
                        if (!DENY.test(k)) o[k] = plain(v[k]);
                    });
                    return o;
                }
                return v;
            };
            window.bmhExportMyData = async function(btn) {
                if (!currentUser) return;
                if (btn) btn.disabled = true;
                try {
                    const uid = currentUser.uid,
                        ud = await db.collection('users').doc(uid).get();
                    const [posts, notifs, favs] = await Promise.all([db.collection('posts').where('authorId', '==', uid).limit(500).get(), db.collection('notifications').where('userId', '==', uid).limit(200).get(), db.collection('posts').where('favoritedBy', 'array-contains', uid).limit(200).get()]);
                    const out = {
                        exportedAt: new Date().toISOString(),
                        app: 'BUSSID Mods Hub V6.0',
                        profile: ud.exists ? plain(ud.data()) : null,
                        posts: posts.docs.map(d => ({
                            id: d.id,
                            ...plain({
                                title: d.data().title,
                                category: d.data().category,
                                status: d.data().status,
                                fileSize: d.data().fileSize,
                                views: d.data().views,
                                likes: d.data().likes,
                                downloads: d.data().downloads,
                                createdAt: d.data().createdAt
                            })
                        })),
                        savedMods: favs.docs.map(d => ({
                            id: d.id,
                            title: d.data().title
                        })),
                        notifications: notifs.docs.map(d => ({
                            id: d.id,
                            ...plain({
                                type: d.data().type,
                                title: d.data().title,
                                message: d.data().message,
                                read: d.data().read,
                                createdAt: d.data().createdAt
                            })
                        })),
                        note: 'Private chats are not included.'
                    };
                    const blob = new Blob([JSON.stringify(out, null, 2)], {
                            type: 'application/json'
                        }),
                        url = URL.createObjectURL(blob),
                        a = document.createElement('a');
                    a.href = url;
                    a.download = 'bussid-mods-hub-my-data.json';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 3000);
                    toast('Data exported', 'success');
                } catch (e) {
                    toast(e && e.code === 'permission-denied' ? 'Export blocked by permissions' : 'Export failed — try again', 'error');
                } finally {
                    if (btn) btn.disabled = false;
                }
            };
            window.bmhShowMyReports = async function() {
                if (!currentUser) return;
                const m = bmhModal('bmh-myreports', p => {
                        p.appendChild(el('h3', '', 'My reports'));
                        p.appendChild(el('div', '', 'Loading…'));
                    }),
                    body = m.panel.children[1];
                try {
                    const snap = await db.collection('reports').where('reporterId', '==', currentUser.uid).limit(30).get();
                    body.textContent = '';
                    if (snap.empty) {
                        body.textContent = 'You haven’t submitted any reports.';
                        return;
                    }
                    const rows = snap.docs.map(d => d.data()).sort((a, b) => (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0) - (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0));
                    rows.forEach(r => {
                        const d = el('div', 'bmh-rep');
                        d.appendChild(el('b', '', (r.type === 'user' ? 'User: ' + (r.reportedUserName || '') : (r.postTitle || 'Post'))));
                        d.appendChild(el('div', '', 'Reason: ' + (r.reason || '—')));
                        d.appendChild(el('div', 'bmh-note', (r.status === 'resolved' ? '✔ Resolved' : '⏳ Pending review') + (r.createdAt && r.createdAt.toDate ? ' · ' + r.createdAt.toDate().toLocaleDateString() : '')));
                        body.appendChild(d);
                    });
                } catch (e) {
                    body.textContent = e && e.code === 'permission-denied' ? 'Report history is not available (permission denied).' : 'Could not load your reports.';
                }
            };

            /* ── menu rows (profile → More): settings, winter switch, what's new; keyboard-activatable ── */
            function menuRow(iconCls, label, sub, onClick) {
                const r = el('div', 'menu-row');
                r.setAttribute('role', 'button');
                r.tabIndex = 0;
                const ic = el('div', 'menu-row-icon');
                ic.innerHTML = '<i class="fas ' + iconCls + '"></i>';
                const sp = el('span');
                sp.appendChild(document.createTextNode(label));
                if (sub) sp.appendChild(el('small', 'menu-sub', sub));
                r.append(ic, sp);
                r.onclick = onClick;
                return r;
            }
            window.bmhMenuExtras = function(pc) {
                const mc = pc.querySelector('.menu-card');
                if (!mc || mc.querySelector('[data-bmh-extra]')) return;
                const fx = el('div', 'menu-row');
                fx.dataset.bmhExtra = '1';
                fx.style.cursor = 'default';
                const ic = el('div', 'menu-row-icon');
                ic.innerHTML = '<i class="fas fa-snowflake"></i>';
                const sp = el('span');
                sp.appendChild(document.createTextNode('Winter effects'));
                sp.appendChild(el('small', 'menu-sub', 'Snow, frost and aurora'));
                const sw = el('label', 'toggle-switch');
                const inp = el('input');
                inp.type = 'checkbox';
                inp.setAttribute('role', 'switch');
                inp.setAttribute('aria-label', 'Winter effects');
                inp.checked = !root.classList.contains('bmh-nofx');
                inp.onchange = () => window.bmhToggleWinterFx();
                sw.append(inp, el('span', 'toggle-slider'));
                sw.onclick = e => e.stopPropagation();
                fx.append(ic, sp, sw);
                const st = menuRow('fa-sliders', 'Settings', 'Theme, experience, text size, your data', window.bmhOpenSettings);
                st.dataset.bmhExtra = '1';
                const wn = menuRow('fa-gift', 'What’s New in V6.0', 'Frozen Winter Edition', window.bmhShowWhatsNew);
                wn.dataset.bmhExtra = '1';
                mc.prepend(wn);
                mc.prepend(fx);
                mc.prepend(st);
                pc.querySelectorAll('.menu-row[onclick]').forEach(r => {
                    r.setAttribute('role', 'button');
                    r.tabIndex = 0;
                });
            };
            document.addEventListener('keydown', e => {
                const r = e.target && e.target.closest && e.target.closest('.menu-row[role="button"]');
                if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    r.click();
                }
            });

            /* ── deep links, crumbs, share ── */
            window.bmhCrumbs = function(p) {
                const esc = typeof escapeHTML === 'function' ? escapeHTML : String;
                const t = String(p.title || '').slice(0, 40) + (String(p.title || '').length > 40 ? '…' : '');
                return '<nav class="bmh-crumbs" aria-label="Breadcrumb"><button type="button" onclick="navTo(\'home\')">Home</button><span aria-hidden="true">›</span>' + (p.category ? '<span>' + esc(p.category) + '</span><span aria-hidden="true">›</span>' : '') + '<span aria-current="page">' + esc(t) + '</span></nav>';
            };
            window.bmhShareMod = async function(id, title) {
                if (!ID_RE.test(String(id))) return;
                const url = location.origin + location.pathname + '?mod=' + encodeURIComponent(id);
                try {
                    if (navigator.share) {
                        await navigator.share({
                            title: title || 'BUSSID Mods Hub',
                            url
                        });
                        return;
                    }
                    throw new Error('x');
                } catch (e) {
                    if (e && e.name === 'AbortError') return;
                    try {
                        await navigator.clipboard.writeText(url);
                        toast('Link copied', 'success');
                    } catch (_) {
                        const ta = el('textarea');
                        ta.value = url;
                        ta.style.cssText = 'position:fixed;opacity:0';
                        document.body.appendChild(ta);
                        ta.select();
                        let ok = false;
                        try {
                            ok = document.execCommand('copy');
                        } catch (__) {}
                        ta.remove();
                        toast(ok ? 'Link copied' : url, ok ? 'success' : 'info');
                    }
                }
            };

            /* ── admin reports: identify the exact reported post; legacy + deleted handled; bulk resolve with confirmation ── */
            const _ord = window.admOpenReportDetail;
            if (typeof _ord === 'function') window.admOpenReportDetail = async function() {
                await _ord.apply(this, arguments);
                try {
                    const r = window._bmhLastReport;
                    if (!r || r.type === 'user') return;
                    const host = g('adm-review-content');
                    if (!host) return;
                    const box = el('div', 'bmh-repbox');
                    const line = (k, v, code) => {
                        const d = el('div');
                        d.appendChild(el('b', '', k + ': '));
                        d.appendChild(code ? el('code', '', v) : document.createTextNode(v));
                        box.appendChild(d);
                    };
                    line('Reporter', r.reporterName || 'Unknown');
                    let missing = false;
                    if (!r.postId || !ID_RE.test(String(r.postId))) {
                        box.appendChild(el('div', 'bmh-note', 'Legacy report — no post reference was stored.'));
                        missing = true;
                    } else {
                        line('Post ID', String(r.postId), true);
                        let pd = null;
                        try {
                            pd = await db.collection('posts').doc(String(r.postId)).get();
                        } catch (_) {
                            box.appendChild(el('div', 'bmh-note', 'Could not check whether the post still exists.'));
                        }
                        if (pd && pd.exists) {
                            const p = pd.data();
                            line('Post (current title)', p.title || '—');
                            line('Post author', p.authorName || r.postAuthorName || 'Unknown');
                        } else if (pd) {
                            missing = true;
                            box.appendChild(el('div', 'bmh-warn', 'Post no longer available (report record retained).'));
                            if (r.postTitle) line('Title when reported', r.postTitle);
                            if (r.postAuthorName) line('Post author', r.postAuthorName);
                        }
                    }
                    host.appendChild(box);
                    if (missing) document.querySelectorAll('#adm-review-actions button').forEach(b => {
                        const oc = b.getAttribute('onclick') || '';
                        if (/openPost|admDeleteReportedPost|admOpenPostReview|admReview/i.test(oc)) {
                            b.disabled = true;
                            b.title = 'Post not available';
                        }
                    });
                } catch (e) {
                    console.warn('report enhance failed', e);
                }
            };
            const _lr = window.admLoadReports;
            if (typeof _lr === 'function') window.admLoadReports = async function() {
                const r = await _lr.apply(this, arguments);
                try {
                    const host = g('reports-content');
                    if (!host || !host.parentNode || g('bmh-bulk-bar') || !_isAdminUser()) return;
                    const bar = el('div');
                    bar.id = 'bmh-bulk-bar';
                    const b = el('button', 'btn btn-ghost btn-sm', 'Resolve all pending');
                    b.type = 'button';
                    b.onclick = async () => {
                        if (!_isAdminUser()) return;
                        const ok = await confirmDialog('Resolve all pending reports', 'Mark up to 100 pending reports as resolved without taking action on the posts or users?');
                        if (!ok) return;
                        b.disabled = true;
                        try {
                            const snap = await db.collection('reports').where('status', '==', 'pending').limit(100).get();
                            if (snap.empty) {
                                toast('No pending reports', 'info');
                                return;
                            }
                            const batch = db.batch();
                            snap.forEach(d => batch.update(d.ref, {
                                status: 'resolved',
                                resolvedAt: firebase.firestore.FieldValue.serverTimestamp(),
                                resolvedBy: currentUser.uid,
                                actionTaken: 'bulk_resolved'
                            }));
                            await batch.commit();
                            if (window.bmhAudit) window.bmhAudit('report.bulk_resolve', 'report', 'bulk', snap.size + ' reports');
                            toast(snap.size + ' reports resolved', 'success');
                            admLoadReports();
                        } catch (e) {
                            toast('Bulk resolve failed' + (e && e.code === 'permission-denied' ? ' (permission denied)' : ''), 'error');
                        } finally {
                            b.disabled = false;
                        }
                    };
                    bar.appendChild(b);
                    bar.style.cssText = 'padding:8px 16px';
                    host.parentNode.insertBefore(bar, host);
                } catch (_) {}
                return r;
            };

            /* pre-existing gap: the admin review modal's Reject button called an undefined function. Defined here with a confirmation. */
            window.admRejectPostModal = async function(id) {
                if (!_isAdminUser() || !ID_RE.test(String(id))) return;
                await admRejectPost(id); /* V6.2: opens the category-based rejection dialog (confirmation happens there) */
            };

            /* ── back-to-top, nav aria, deep link ── */
            function initBackToTop() {
                const b = el('button', 'bmh-top');
                b.type = 'button';
                b.setAttribute('aria-label', 'Back to top');
                b.innerHTML = '<i class="fas fa-arrow-up" aria-hidden="true"></i>';
                b.hidden = true;
                document.body.appendChild(b);
                b.onclick = () => window.scrollTo({
                    top: 0,
                    behavior: RM.matches ? 'auto' : 'smooth'
                });
                let q = 0;
                window.addEventListener('scroll', () => {
                    if (q) return;
                    q = requestAnimationFrame(() => {
                        q = 0;
                        b.hidden = window.scrollY < 900;
                    });
                }, {
                    passive: true
                });
            }

            function initNavAria() {
                const nav = g('bottomnav');
                if (!nav) return;
                const sync = () => nav.querySelectorAll('.nav-item').forEach(n => {
                    if (!n.hasAttribute('role')) {
                        n.setAttribute('role', 'button');
                        n.tabIndex = 0;
                        n.addEventListener('keydown', e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                n.click();
                            }
                        });
                    }
                    const t = (n.textContent || '').trim();
                    if (t && !n.getAttribute('aria-label')) n.setAttribute('aria-label', t);
                    n.classList.contains('active') ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
                });
                sync();
                new MutationObserver(sync).observe(nav, {
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['class']
                });
            }

            function boot() {
                wxBoot();
                /* V6.1: static back-to-top button removed (the #scroll-top progress ring remains) */
                initNavAria();
                if (typeof LOADERS === 'object' && LOADERS.home) {
                    const o = LOADERS.home;
                    let linked = false;
                    LOADERS.home = async function() {
                        try {
                            return await o.apply(this, arguments);
                        } finally {
                            if (!linked) {
                                linked = true;
                                try {
                                    const m = new URLSearchParams(location.search).get('mod');
                                    if (m && /^[A-Za-z0-9_-]{1,64}$/.test(m)) {
                                        history.replaceState(null, '', location.pathname);
                                        openPost(m);
                                    }
                                } catch (_) {}
                            }
                        }
                    };
                }
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
            else setTimeout(boot, 0);
        })();
    