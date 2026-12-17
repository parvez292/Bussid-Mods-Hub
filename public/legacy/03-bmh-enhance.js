/* Migrated verbatim from inline <script id="bmh-enhance"> (original index.html line 24300). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ BMH ENHANCEMENTS — loaded after the main script; relies on its globals ($, db, currentUser, userProfile, viewHistory, LOADERS, showToast, escapeHTML, getBadge, makeAvatar, _isAdminUser) ═══ */
        (function() {
            'use strict';
            const root = document.documentElement;
            const rmMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {
                matches: false
            };
            /* Experience mode (High / Balanced / Lite) is chosen by the user in Settings and applied by the head script; it is never auto-detected. */
            const g = id => document.getElementById(id);
            const toast = (m, t) => {
                try {
                    showToast(m, t);
                } catch (_) {}
            };
            const pad = n => String(n).padStart(2, '0');

            /* ── F6: layered snowfall — far dust, mid flakes, rare detailed crystals, wind + gusts, sparkles. Canvas only; pointer-events:none; adaptive count ── */
            function initSnow() {
                const cv = g('bmh-snow');
                if (!cv || !cv.getContext) return;
                const ctx = cv.getContext('2d');
                let w = 0,
                    h = 0,
                    dpr = 1,
                    raf = 0,
                    last = 0,
                    t = 0,
                    gust = {
                        at: 8 + Math.random() * 8,
                        dur: 0,
                        amp: 0
                    };
                let far = [],
                    mid = [],
                    big = [],
                    sp = [],
                    spr = {};
                const rnd = (a, b) => a + Math.random() * (b - a);
                const sprite = (size, draw) => {
                    const c = document.createElement('canvas');
                    c.width = c.height = size;
                    draw(c.getContext('2d'), size);
                    return c;
                };
                const build = () => {
                    const dark = root.classList.contains('dark'),
                        col = dark ? '244,251,255' : '110,170,215';
                    spr.dot = sprite(24, (c, s) => {
                        const gr = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
                        gr.addColorStop(0, 'rgba(' + col + ',1)');
                        gr.addColorStop(.45, 'rgba(' + col + ',.55)');
                        gr.addColorStop(1, 'rgba(' + col + ',0)');
                        c.fillStyle = gr;
                        c.fillRect(0, 0, s, s);
                    });
                    spr.flakes = [34, 46, 60].map(sz => sprite(sz, (c, s) => {
                        c.translate(s / 2, s / 2);
                        const r = s / 2 - 3;
                        c.strokeStyle = 'rgba(' + (dark ? '244,251,255' : '90,160,210') + ',.95)';
                        c.lineWidth = Math.max(1, s / 22);
                        c.lineCap = 'round';
                        c.shadowColor = 'rgba(118,215,255,.9)';
                        c.shadowBlur = 4;
                        for (let i = 0; i < 6; i++) {
                            c.save();
                            c.rotate(i * Math.PI / 3);
                            c.beginPath();
                            c.moveTo(0, 0);
                            c.lineTo(0, -r);
                            [.42, .7].forEach((k, j) => {
                                const y = -r * k,
                                    l = r * (j ? .2 : .28);
                                c.moveTo(0, y);
                                c.lineTo(-l * .8, y - l * .8);
                                c.moveTo(0, y);
                                c.lineTo(l * .8, y - l * .8);
                            });
                            c.stroke();
                            c.restore();
                        }
                    }));
                };
                const mk = (L, init) => {
                    const p = {
                        s: rnd(L.s[0], L.s[1]),
                        v: rnd(L.v[0], L.v[1]),
                        a: rnd(L.a[0], L.a[1]),
                        ph: rnd(0, 6.28),
                        sw: rnd(4, 16),
                        rot: rnd(0, 6.28),
                        rv: rnd(-.6, .6),
                        k: Math.floor(rnd(0, 3))
                    };
                    place(p, init, L);
                    return p;
                };
                const place = (p, init, L) => {
                    p.x = rnd(-.1 * w, 1.1 * w);
                    p.y = init ? rnd(-h * .5, h) : -p.s - rnd(0, 60);
                };
                const LAYERS = {
                    far: {
                        s: [3, 6],
                        v: [16, 30],
                        a: [.3, .6],
                        wind: .35
                    },
                    mid: {
                        s: [7, 12],
                        v: [38, 68],
                        a: [.55, .9],
                        wind: 1
                    },
                    big: {
                        s: [1, 1],
                        v: [26, 46],
                        a: [.7, .95],
                        wind: .8
                    }
                };
                const populate = () => {
                    w = window.innerWidth;
                    h = window.innerHeight;
                    dpr = Math.min(window.devicePixelRatio || 1, root.classList.contains('bmh-lite') ? 1 : 1.5);
                    cv.width = Math.round(w * dpr);
                    cv.height = Math.round(h * dpr);
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    const lite = root.classList.contains('bmh-lite'),
                        sc = Math.min(1, w / 420),
                        f = lite ? .35 : root.classList.contains('bmh-balanced') ? .6 : 1;
                    const n = (base) => Math.max(2, Math.round(base * f * (.6 + .4 * sc)));
                    far = Array.from({
                        length: n(50)
                    }, () => mk(LAYERS.far, true));
                    mid = Array.from({
                        length: n(24)
                    }, () => mk(LAYERS.mid, true));
                    big = Array.from({
                        length: n(5)
                    }, () => {
                        const p = mk(LAYERS.big, true);
                        p.s = [34, 46, 60][p.k];
                        return p;
                    });
                    sp = Array.from({
                        length: n(9)
                    }, () => ({
                        x: rnd(0, w),
                        y: rnd(0, h),
                        life: rnd(0, 1.5),
                        max: rnd(.9, 1.7),
                        r: rnd(3, 6)
                    }));
                };
                const wind = () => {
                    let x = Math.sin(t * .25) * 16 + Math.sin(t * .63 + 1) * 8;
                    if (gust.dur > 0) x += gust.amp * Math.sin(Math.PI * (1 - gust.dur / 4));
                    return x;
                };
                const step = (arr, L, dt, wd, draw) => {
                    for (const p of arr) {
                        const swirl = gust.dur > 0 ? Math.sin(p.y * .012 + t * 2.2) * gust.amp * .35 : 0;
                        p.y += p.v * dt;
                        p.x += (wd * L.wind + swirl) * dt + Math.sin(t * .9 + p.ph) * p.sw * dt;
                        if (L === LAYERS.big) p.rot += p.rv * dt;
                        if (p.y > h + p.s || p.x < -80 || p.x > w + 80) place(p, false, L);
                        draw(p);
                    }
                };
                const frame = ts => {
                    raf = requestAnimationFrame(frame);
                    const lite = root.classList.contains('bmh-lite'),
                        minGap = lite ? 33 : root.classList.contains('bmh-balanced') ? 24 : 16;
                    if (ts - last < minGap) return;
                    const dt = Math.min((ts - last) / 1000, .1);
                    last = ts;
                    t += dt;
                    if (gust.dur > 0) gust.dur -= dt;
                    else if ((gust.at -= dt) <= 0) {
                        gust = {
                            at: rnd(12, 26),
                            dur: 4,
                            amp: rnd(60, 110) * (Math.random() < .5 ? -1 : 1)
                        };
                    }
                    const wd = wind();
                    ctx.clearRect(0, 0, w, h);
                    step(far, LAYERS.far, dt, wd, p => {
                        ctx.globalAlpha = p.a;
                        ctx.drawImage(spr.dot, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
                    });
                    step(mid, LAYERS.mid, dt, wd, p => {
                        ctx.globalAlpha = p.a;
                        ctx.drawImage(spr.dot, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
                    });
                    step(big, LAYERS.big, dt, wd, p => {
                        ctx.globalAlpha = p.a;
                        ctx.save();
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot);
                        ctx.drawImage(spr.flakes[p.k], -p.s / 2, -p.s / 2, p.s, p.s);
                        ctx.restore();
                    });
                    ctx.strokeStyle = '#B9F0FF';
                    ctx.lineWidth = 1;
                    ctx.lineCap = 'round';
                    for (const s of sp) {
                        s.life += dt;
                        if (s.life > s.max) {
                            s.life = 0;
                            s.max = rnd(.9, 1.7);
                            s.x = rnd(0, w);
                            s.y = rnd(0, h);
                            s.r = rnd(3, 6);
                        }
                        const k = Math.sin(Math.PI * s.life / s.max);
                        ctx.globalAlpha = k * .9;
                        const r = s.r * k;
                        ctx.beginPath();
                        ctx.moveTo(s.x - r, s.y);
                        ctx.lineTo(s.x + r, s.y);
                        ctx.moveTo(s.x, s.y - r);
                        ctx.lineTo(s.x, s.y + r);
                        ctx.stroke();
                    }
                    ctx.globalAlpha = 1;
                };
                const start = () => {
                    if (!raf && !document.hidden && !rmMq.matches && !root.classList.contains('bmh-nofx')) {
                        cv.style.display = '';
                        last = performance.now();
                        raf = requestAnimationFrame(frame);
                    }
                };
                const stop = () => {
                    if (raf) cancelAnimationFrame(raf);
                    raf = 0;
                };
                if (rmMq.matches) {
                    cv.style.display = 'none';
                }
                build();
                populate();
                let rt;
                window.addEventListener('resize', () => {
                    clearTimeout(rt);
                    rt = setTimeout(populate, 250);
                }, {
                    passive: true
                });
                document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
                new MutationObserver(build).observe(root, {
                    attributes: true,
                    attributeFilter: ['class']
                });
                if (rmMq.addEventListener) rmMq.addEventListener('change', () => {
                    if (rmMq.matches) {
                        stop();
                        cv.style.display = 'none';
                    } else start();
                });
                window.bmhSnowCtl = {
                    start,
                    stop,
                    repopulate: populate
                };
                start();
            }

            /* icy ripple on press (delegated, one listener) */
            function initRipple() {
                if (rmMq.matches) return;
                document.addEventListener('pointerdown', e => {
                    const b = e.target.closest && e.target.closest('.btn,.chat-send-btn');
                    if (!b || b.disabled || root.classList.contains('bmh-lite')) return;
                    const r = b.getBoundingClientRect(),
                        s = document.createElement('span');
                    s.className = 'bmh-ripple';
                    s.style.left = (e.clientX - r.left) + 'px';
                    s.style.top = (e.clientY - r.top) + 'px';
                    b.appendChild(s);
                    s.addEventListener('animationend', () => s.remove());
                    setTimeout(() => s.remove(), 800);
                }, {
                    passive: true
                });
            }

            /* ── F10: sanitize + display ban reason, best-effort audit helper ── */
            window.bmhSanitizeBanReason = function(v) {
                return String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, 200);
            };
            window.bmhShowBanReason = function(profile) {
                const el = g('banned-reason');
                if (!el) return;
                const r = window.bmhSanitizeBanReason(profile && profile.banReason);
                el.textContent = r ? 'কারণ: ' + r : 'কারণ উল্লেখ করা হয়নি। বিস্তারিত জানতে সাপোর্টের সাথে যোগাযোগ করুন।';
                el.classList.remove('hidden');
            };
            /* NOT tamper-proof: this is a client-written record. Firestore Rules (DEPLOYMENT.md) restrict create to admins, forbid update/delete, restrict read to admins.
               A compromised admin client can still skip or forge entries; the trusted path is the Cloud Function in DEPLOYMENT.md. */
            window.bmhAudit = async function(action, targetType, targetId, context) {
                try {
                    if (!db || !currentUser || !_isAdminUser()) return false;
                    await db.collection('auditLogs').add({
                        actorUid: currentUser.uid,
                        action: String(action),
                        targetType: String(targetType),
                        targetId: String(targetId),
                        context: window.bmhSanitizeBanReason(context || ''),
                        source: 'client',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    return true;
                } catch (e) {
                    console.warn('audit write failed', e && e.code);
                    return false;
                }
            };

            /* ── F4: daily login streak (Asia/Dhaka calendar day, UTC+6 fixed offset, transaction, once per uid per page load) ── */
            const TZ_MIN = 360;
            const dayKey = ms => new Date(ms + TZ_MIN * 60000).toISOString().slice(0, 10);
            const dayNum = k => Math.floor(Date.parse(k + 'T00:00:00Z') / 86400000);
            const validStreak = s => s && typeof s === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(s.lastDay || '') && Number.isInteger(s.current) && Number.isInteger(s.longest) && s.current >= 1 && s.longest >= s.current;
            let streakUid = null;
            window.initLoginStreak = async function() {
                if (!db || !currentUser || streakUid === currentUser.uid) return;
                const uid = currentUser.uid;
                streakUid = uid;
                try {
                    const ref = db.collection('users').doc(uid);
                    const today = dayKey(Date.now());
                    const res = await db.runTransaction(async tx => {
                        const snap = await tx.get(ref);
                        if (!snap.exists) return null;
                        const s = snap.data().loginStreak;
                        let cur = 1,
                            lon = 1;
                        if (validStreak(s)) {
                            const diff = dayNum(today) - dayNum(s.lastDay);
                            if (diff <= 0) return {
                                current: s.current,
                                longest: s.longest,
                                lastDay: s.lastDay
                            }; // same day (or clock behind): never double-count
                            cur = diff === 1 ? s.current + 1 : 1;
                            lon = Math.max(s.longest, cur);
                        }
                        tx.update(ref, {
                            loginStreak: {
                                current: cur,
                                longest: lon,
                                lastDay: today,
                                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                            }
                        });
                        return {
                            current: cur,
                            longest: lon,
                            lastDay: today
                        };
                    });
                    if (res && userProfile && currentUser && currentUser.uid === uid) {
                        userProfile.loginStreak = res;
                        renderStreakChip();
                    }
                } catch (e) {
                    console.warn('streak skipped', e && e.code);
                    streakUid = null;
                }
            };

            function renderStreakChip() {
                const pc = g('profile-content');
                if (!pc || !userProfile) return;
                const old = pc.querySelector('.bmh-streak');
                if (old) old.remove();
                const s = userProfile.loginStreak;
                if (!validStreak(s)) return;
                const chip = document.createElement('div');
                chip.className = 'bmh-streak';
                chip.setAttribute('role', 'status');
                chip.innerHTML = '🔥 <span></span> <small></small>';
                chip.children[0].textContent = s.current + '-day streak';
                chip.children[1].textContent = 'best ' + s.longest;
                const hero = pc.querySelector('.profile-hero');
                if (hero && hero.parentNode === pc) hero.after(chip);
                else pc.prepend(chip);
            }

            /* ── F2: dashboard layout (allowlisted widget IDs, persisted per user: users/{uid}.dashboardLayout / .adminDashboardLayout) ── */
            const LAYOUTS = {
                profile: {
                    field: 'dashboardLayout',
                    ids: ['completion', 'stats', 'progress', 'actions', 'more'],
                    hideable: ['completion', 'stats', 'progress'],
                    label: {
                        completion: 'Profile completion',
                        stats: 'Statistics',
                        progress: 'Level & missions',
                        actions: 'Actions',
                        more: 'More'
                    },
                    root: () => g('profile-content'),
                    find: {
                        completion: '.completion-bar-wrap',
                        stats: '.stat-grid',
                        progress: '.bmh-prog',
                        actions: '.profile-actions',
                        more: '.menu-section'
                    }
                },
                admin: {
                    field: 'adminDashboardLayout',
                    ids: ['stats', 'recent'],
                    hideable: ['stats', 'recent'],
                    label: {
                        stats: 'Overview stats',
                        recent: 'Recent posts'
                    },
                    root: () => g('adm-dashboard-view'),
                    find: {
                        stats: '.adm-stat-grid',
                        recent: '#bmh-recent-wrap'
                    }
                }
            };

            function readOrder(key) {
                const L = LAYOUTS[key],
                    saved = userProfile && userProfile[L.field];
                const o = saved && Array.isArray(saved.order) ? saved.order : null;
                if (!o || o.length > L.ids.length || new Set(o).size !== o.length || !o.every(x => typeof x === 'string' && L.ids.includes(x))) return L.ids.slice();
                return o.concat(L.ids.filter(x => !o.includes(x)));
            }
            /* visibility: only allowlisted hideable widgets; 'actions'/'more' (account, logout, security, delete-account) can never be hidden; admin keeps at least one widget visible */
            function readHidden(key) {
                const L = LAYOUTS[key],
                    saved = userProfile && userProfile[L.field],
                    h = saved && Array.isArray(saved.hidden) ? saved.hidden : [];
                const out = h.filter((x, i) => typeof x === 'string' && L.hideable.includes(x) && h.indexOf(x) === i);
                return out.length >= L.ids.filter(id => L.hideable.includes(id)).length && key === 'admin' ? [] : out;
            }

            function applyHidden(key, hidden, editing) {
                const els = widgets(key);
                Object.entries(els).forEach(([id, el]) => {
                    const hid = hidden.includes(id);
                    el.classList.toggle('bmh-w-hidden', hid && !editing);
                    el.classList.toggle('bmh-w-preview', hid && !!editing);
                });
            }

            function widgets(key) {
                const L = LAYOUTS[key],
                    r = L.root(),
                    out = {};
                if (!r) return out;
                L.ids.forEach(id => {
                    const el = r.querySelector(L.find[id]);
                    if (el) out[id] = el;
                });
                return out;
            }

            function applyOrder(key, order) {
                const els = widgets(key),
                    present = order.filter(id => els[id]);
                if (present.length < 2) return;
                const dom = present.slice().sort((a, b) => (els[a].compareDocumentPosition(els[b]) & 4) ? -1 : 1);
                const marks = dom.map(id => {
                    const m = document.createComment('slot');
                    els[id].parentNode.insertBefore(m, els[id]);
                    return m;
                });
                present.forEach((id, i) => marks[i].parentNode.insertBefore(els[id], marks[i]));
                marks.forEach(m => m.remove());
            }
            const editState = {};

            function mountLayoutBar(key) {
                const L = LAYOUTS[key],
                    r = L.root();
                if (!r || !currentUser) return;
                const old = r.querySelector(':scope > .bmh-layout-bar');
                if (old) old.remove();
                const els = widgets(key),
                    first = Object.values(els)[0];
                if (!first) return;
                const bar = document.createElement('div');
                bar.className = 'bmh-layout-bar';
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'btn btn-ghost';
                btn.textContent = '↕ Customize layout';
                btn.setAttribute('aria-expanded', 'false');
                bar.appendChild(btn);
                const panel = document.createElement('div');
                panel.style.cssText = 'display:none;width:100%';
                panel.setAttribute('aria-live', 'polite');
                bar.appendChild(panel);
                first.parentNode.insertBefore(bar, first.parentNode.firstChild === first ? first : first.parentNode.firstChild);
                const st = editState[key] = {
                    order: readOrder(key),
                    hidden: readHidden(key),
                    ctl: null,
                    saving: false
                };
                const rows = () => {
                    panel.textContent = '';
                    st.order.filter(id => els[id]).forEach((id, i, arr) => {
                        const row = document.createElement('div');
                        row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:4px 0';
                        const lab = document.createElement('span');
                        lab.style.cssText = 'flex:1;font-size:13px;font-weight:700;color:var(--t1)';
                        lab.textContent = L.label[id];
                        const mk = (txt, aria, d) => {
                            const b = document.createElement('button');
                            b.type = 'button';
                            b.textContent = txt;
                            b.setAttribute('aria-label', aria + ' ' + L.label[id]);
                            b.style.cssText = 'min-width:36px;min-height:36px;border-radius:10px;border:1px solid var(--border);background:var(--card);color:var(--t1)';
                            b.disabled = (d < 0 && i === 0) || (d > 0 && i === arr.length - 1);
                            b.onclick = () => move(id, d);
                            return b;
                        };
                        row.appendChild(lab);
                        if (L.hideable.includes(id)) {
                            const cb = document.createElement('input');
                            cb.type = 'checkbox';
                            cb.checked = !st.hidden.includes(id);
                            cb.id = 'bmh-vis-' + key + '-' + id;
                            cb.setAttribute('aria-label', 'Show ' + L.label[id]);
                            cb.style.cssText = 'width:22px;height:22px';
                            cb.onchange = () => {
                                const visibleCount = L.hideable.filter(x => !st.hidden.includes(x)).length;
                                if (!cb.checked && key === 'admin' && visibleCount <= 1) {
                                    cb.checked = true;
                                    toast('Keep at least one dashboard widget visible', 'warn');
                                    return;
                                }
                                st.hidden = cb.checked ? st.hidden.filter(x => x !== id) : st.hidden.concat(id);
                                applyHidden(key, st.hidden, true);
                            };
                            const lb = document.createElement('label');
                            lb.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:12px;color:var(--t2)';
                            lb.append(cb, 'Show');
                            row.appendChild(lb);
                        } else {
                            const es = document.createElement('span');
                            es.style.cssText = 'font-size:11px;color:var(--t3)';
                            es.textContent = 'Always shown';
                            row.appendChild(es);
                        }
                        row.append(mk('▲', 'Move up', -1), mk('▼', 'Move down', 1));
                        panel.appendChild(row);
                    });
                    const act = document.createElement('div');
                    act.style.cssText = 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap';
                    const mkb = (t, cls, fn) => {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'btn ' + cls;
                        b.textContent = t;
                        b.onclick = fn;
                        return b;
                    };
                    act.append(mkb('Save', 'btn-primary', save), mkb('Reset', 'btn-ghost', reset), mkb('Cancel', 'btn-ghost', () => exit(true)));
                    panel.appendChild(act);
                };
                const move = (id, d) => {
                    const o = st.order,
                        i = o.indexOf(id),
                        j = i + d;
                    if (j < 0 || j >= o.length) return;
                    [o[i], o[j]] = [o[j], o[i]];
                    applyOrder(key, o);
                    rows();
                };
                const dragTo = (from, to) => {
                    const o = st.order,
                        a = o.indexOf(from),
                        b = o.indexOf(to);
                    if (a < 0 || b < 0 || a === b) return;
                    o.splice(b, 0, o.splice(a, 1)[0]);
                    applyOrder(key, o);
                    rows();
                };
                const enter = () => {
                    st.ctl = typeof AbortController === 'function' ? new AbortController() : null;
                    const opt = st.ctl ? {
                        signal: st.ctl.signal
                    } : undefined;
                    Object.entries(els).forEach(([id, el]) => {
                        el.classList.add('bmh-editing');
                        el.draggable = true;
                        el.addEventListener('dragstart', e => {
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', id);
                            st.drag = id;
                        }, opt);
                        el.addEventListener('dragover', e => {
                            if (st.drag) {
                                e.preventDefault();
                                el.classList.add('bmh-over');
                            }
                        }, opt);
                        el.addEventListener('dragleave', () => el.classList.remove('bmh-over'), opt);
                        el.addEventListener('drop', e => {
                            e.preventDefault();
                            el.classList.remove('bmh-over');
                            if (st.drag) dragTo(st.drag, id);
                            st.drag = null;
                        }, opt);
                        el.addEventListener('dragend', () => {
                            st.drag = null;
                            Object.values(els).forEach(x => x.classList.remove('bmh-over'));
                        }, opt);
                    });
                    applyHidden(key, st.hidden, true);
                    rows();
                    panel.style.display = 'block';
                    btn.setAttribute('aria-expanded', 'true');
                };
                const exit = revert => {
                    if (st.ctl) st.ctl.abort();
                    st.ctl = null;
                    Object.values(els).forEach(el => {
                        el.classList.remove('bmh-editing', 'bmh-over');
                        el.draggable = false;
                    });
                    if (revert) {
                        st.order = readOrder(key);
                        st.hidden = readHidden(key);
                        applyOrder(key, st.order);
                    }
                    applyHidden(key, st.hidden, false);
                    panel.style.display = 'none';
                    btn.setAttribute('aria-expanded', 'false');
                };
                const persist = async val => {
                    if (st.saving) return;
                    st.saving = true;
                    try {
                        await db.collection('users').doc(currentUser.uid).update({
                            [L.field]: val
                        });
                        if (userProfile) {
                            if (val && val.order) userProfile[L.field] = val;
                            else delete userProfile[L.field];
                        }
                        toast('Layout saved', 'success');
                        exit(false);
                    } catch (e) {
                        toast('Could not save layout' + (e && e.code === 'permission-denied' ? ' (permission denied)' : ''), 'error');
                    } finally {
                        st.saving = false;
                    }
                };
                const save = () => persist({
                    order: st.order.filter(id => L.ids.includes(id)),
                    hidden: st.hidden.filter(id => L.hideable.includes(id)),
                    v: 2
                });
                const reset = async () => {
                    st.order = L.ids.slice();
                    st.hidden = [];
                    applyOrder(key, st.order);
                    await persist(firebase.firestore.FieldValue.delete());
                };
                btn.onclick = () => (st.ctl || panel.style.display === 'block') ? exit(true) : enter();
                applyOrder(key, st.order);
                applyHidden(key, st.hidden, false);
            }
            window.bmhAfterProfileRender = function() {
                try {
                    renderStreakChip();
                    if (window.bmhProfileExtras) window.bmhProfileExtras();
                    const pa = document.querySelector('#profile-content .profile-actions');
                    if (pa && currentUser && !pa.querySelector('[data-bmh-card]')) {
                        const b = document.createElement('button');
                        b.type = 'button';
                        b.className = 'btn btn-ghost btn-full';
                        b.dataset.bmhCard = '1';
                        b.innerHTML = '<i class="fas fa-id-card"></i> ';
                        b.append('View Trading Card');
                        b.onclick = () => viewUser(currentUser.uid);
                        pa.insertBefore(b, pa.children[3] || null);
                    }
                    mountLayoutBar('profile');
                } catch (e) {
                    console.warn('profile enhance failed', e);
                }
            };
            window.bmhInitAdminLayout = function() {
                try {
                    if (!_isAdminUser()) return;
                    const da = g('dash-activity');
                    if (da && !g('bmh-recent-wrap')) {
                        const prev = da.previousElementSibling,
                            wrap = document.createElement('div');
                        wrap.id = 'bmh-recent-wrap';
                        da.parentNode.insertBefore(wrap, prev && prev.classList.contains('adm-sec-title') ? prev : da);
                        if (prev && prev.classList.contains('adm-sec-title')) wrap.appendChild(prev);
                        wrap.appendChild(da);
                    }
                    if (window.bmhAdminExtras) window.bmhAdminExtras();
                    mountLayoutBar('admin');
                } catch (e) {
                    console.warn('admin layout failed', e);
                }
            };

            /* ── F5: shareable trading card on the public profile (no email/UID/ban data; no URL with UID — app has no public handle routing) ── */
            window.bmhRenderTradingCard = function(container, u, st) {
                if (!container || !u) return;
                const old = container.querySelector('.bmh-tcard');
                if (old) old.remove();
                const card = document.createElement('section');
                card.className = 'bmh-tcard';
                card.setAttribute('aria-label', 'Profile trading card');
                const top = document.createElement('div');
                top.className = 'tc-top';
                const img = document.createElement('img');
                img.alt = '';
                img.loading = 'lazy';
                const fb = () => {
                    try {
                        return makeAvatar(u.name || '?');
                    } catch (_) {
                        return '';
                    }
                };
                img.src = /^(https?:\/\/|data:image\/)/i.test(u.photoURL || '') ? u.photoURL : fb();
                img.onerror = () => {
                    img.onerror = null;
                    img.src = fb();
                };
                const info = document.createElement('div'),
                    nm = document.createElement('div'),
                    bd = document.createElement('div');
                nm.className = 'tc-name';
                nm.textContent = u.name || 'Player';
                bd.className = 'tc-badge';
                try {
                    const b = getBadge(u.role, u.badge);
                    bd.textContent = b && b.label ? b.label : '';
                } catch (_) {}
                info.append(nm, bd);
                top.append(img, info);
                card.appendChild(top);
                const stats = document.createElement('div');
                stats.className = 'tc-stats';
                [
                    ['Mods', st.posts],
                    ['Views', st.views],
                    ['Likes', st.likes],
                    ['Downloads', st.downloads]
                ].forEach(([l, v]) => {
                    const d = document.createElement('div'),
                        b = document.createElement('b');
                    b.textContent = String(Number(v) || 0);
                    d.append(b, l);
                    stats.appendChild(d);
                });
                card.appendChild(stats);
                if (validStreak(u.loginStreak)) {
                    const s = document.createElement('div');
                    s.className = 'tc-streak';
                    s.textContent = '🔥 ' + u.loginStreak.current + '-day streak · best ' + u.loginStreak.longest;
                    card.appendChild(s);
                }
                const share = document.createElement('button');
                share.type = 'button';
                share.className = 'btn btn-primary tc-share';
                share.textContent = 'Share card';
                const live = document.createElement('div');
                live.setAttribute('role', 'status');
                live.style.cssText = 'font-size:11.5px;margin-top:6px;color:#475569;min-height:14px';
                share.onclick = async () => {
                    const text = (u.name || 'A player') + ' on BUSSID Mods Hub — ' + (Number(st.posts) || 0) + ' mods, ' + (Number(st.likes) || 0) + ' likes',
                        url = location.origin + location.pathname;
                    try {
                        if (navigator.share) {
                            await navigator.share({
                                title: 'BUSSID Mods Hub',
                                text,
                                url
                            });
                            return;
                        }
                        throw new Error('no-share');
                    } catch (e) {
                        if (e && e.name === 'AbortError') return;
                        const full = text + '\n' + url;
                        try {
                            await navigator.clipboard.writeText(full);
                            live.textContent = 'Copied to clipboard';
                        } catch (_) {
                            const ta = document.createElement('textarea');
                            ta.value = full;
                            ta.style.cssText = 'position:fixed;opacity:0';
                            document.body.appendChild(ta);
                            ta.select();
                            let ok = false;
                            try {
                                ok = document.execCommand('copy');
                            } catch (__) {}
                            ta.remove();
                            live.textContent = ok ? 'Copied to clipboard' : 'Copy failed — please copy manually: ' + url;
                        }
                    }
                };
                card.append(share, live);
                const hero = container.querySelector('.user-hero');
                if (hero && hero.parentNode === container) hero.after(card);
                else container.prepend(card);
            };

            /* ── F9: admin-only live-support export (.txt) — fetches the FULL history by documentId pagination, sorts client-side so docs lacking createdAt are kept ── */
            window.admExportLiveSupportChat = async function() {
                if (!_isAdminUser()) {
                    toast('Admins only', 'error');
                    return;
                }
                const uid = typeof admLsCurrentUid !== 'undefined' ? admLsCurrentUid : null;
                if (!uid || window._bmhExporting) return;
                window._bmhExporting = true;
                const btn = g('ls-admin-export-btn'),
                    orig = btn ? btn.innerHTML : '';
                if (btn) {
                    btn.disabled = true;
                    btn.textContent = 'Exporting…';
                }
                try {
                    const base = db.collection('liveSupport').doc(uid),
                        msgs = [];
                    let last = null;
                    for (let page = 0; page < 20; page++) {
                        let q = base.collection('messages').orderBy(firebase.firestore.FieldPath.documentId()).limit(500);
                        if (last) q = q.startAfter(last);
                        const snap = await q.get();
                        snap.docs.forEach(d => msgs.push(d.data()));
                        if (snap.size < 500) {
                            last = null;
                            break;
                        }
                        last = snap.docs[snap.docs.length - 1];
                        if (page === 19) toast('Export capped at 10,000 messages', 'warn');
                    }
                    if (!msgs.length) {
                        toast('This chat has no messages to export', 'warn');
                        return;
                    }
                    const ms = m => m.createdAt && m.createdAt.toMillis ? m.createdAt.toMillis() : null;
                    msgs.map((m, i) => [m, i]).sort((a, b) => {
                        const x = ms(a[0]),
                            y = ms(b[0]);
                        return x === null && y === null ? a[1] - b[1] : x === null ? 1 : y === null ? -1 : x - y || a[1] - b[1];
                    }).forEach((p, i) => msgs[i] = p[0]);
                    const fmt = t => {
                        if (t === null) return '[time unknown]';
                        const d = new Date(t);
                        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
                    };
                    let sess = {};
                    try {
                        const s = await base.get();
                        if (s.exists) sess = s.data() || {};
                    } catch (_) {}
                    const title = (g('ls-admin-modal-title') && g('ls-admin-modal-title').textContent) || 'User';
                    const L = ['BUSSID Mods Hub — Live Support Chat Export', 'User: ' + title, 'Session status: ' + (sess.status || 'unknown'), 'Handled by: ' + (sess.claimedByName || 'n/a'), 'Messages: ' + msgs.length, 'Exported: ' + fmt(Date.now()) + ' (device local time, UTC' + (-new Date().getTimezoneOffset() >= 0 ? '+' : '-') + pad(Math.floor(Math.abs(new Date().getTimezoneOffset()) / 60)) + ':' + pad(Math.abs(new Date().getTimezoneOffset()) % 60) + ')', 'Note: exported content is untrusted user text.', '='.repeat(48), ''];
                    msgs.forEach(m => {
                        const role = m.senderRole === 'admin' ? 'Admin' : m.senderRole === 'ai' ? 'AI' : 'User';
                        const body = String(m.text || '').replace(/\r\n?/g, '\n').split('\n').join('\n    ') + (m.imageUrl ? (m.text ? '\n    ' : '') + '[image attached]' : '');
                        L.push('[' + fmt(ms(m)) + '] ' + (m.senderName || role) + ' (' + role + '):', '    ' + body, '');
                    });
                    const safe = title.replace(/[^\p{L}\p{N}_-]+/gu, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'support-chat';
                    const d = new Date(),
                        name = 'support-chat-' + safe + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '.txt';
                    const blob = new Blob(['\uFEFF' + L.join('\r\n').replace(/\r?\n/g, '\r\n')], {
                        type: 'text/plain;charset=utf-8'
                    });
                    const url = URL.createObjectURL(blob),
                        a = document.createElement('a');
                    a.href = url;
                    a.download = name;
                    a.rel = 'noopener';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    setTimeout(() => URL.revokeObjectURL(url), 2000);
                    toast('Chat exported', 'success');
                } catch (e) {
                    toast(e && e.code === 'permission-denied' ? 'Permission denied — admin rules required' : 'Export failed: ' + ((e && e.message) || 'network error'), 'error');
                } finally {
                    window._bmhExporting = false;
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = orig;
                    }
                }
            };

            /* ── F7: bus pull-to-refresh (touch only; replaces the old blind location.reload() handler) ── */
            function initPtr() {
                const el = document.createElement('div');
                el.id = 'bmh-ptr';
                el.setAttribute('aria-hidden', 'true');
                el.innerHTML = '<svg class="bus" viewBox="0 0 64 36" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="4" width="58" height="22" rx="6" fill="#38bdf8"/><rect x="8" y="9" width="10" height="8" rx="2" fill="#f0f9ff"/><rect x="21" y="9" width="10" height="8" rx="2" fill="#f0f9ff"/><rect x="34" y="9" width="10" height="8" rx="2" fill="#f0f9ff"/><rect x="47" y="9" width="10" height="10" rx="2" fill="#e0f2fe"/><circle cx="16" cy="28" r="5" fill="#334155"/><circle cx="46" cy="28" r="5" fill="#334155"/></svg><div class="lbl"></div>';
                document.body.appendChild(el);
                const lbl = el.querySelector('.lbl'),
                    TH = 70,
                    MAX = 110;
                let sy = 0,
                    sx = 0,
                    active = false,
                    tracking = false,
                    busy = false,
                    dist = 0;
                const blocked = t => !t || !t.closest || t.closest('input,textarea,select,[contenteditable="true"],.chat-messages,#chat-view,#livesupport-view,.modal-backdrop:not(.hidden),#auth-screen:not(.hidden),#banned-screen:not(.hidden)');
                const scrolledAncestor = t => {
                    for (let n = t; n && n !== document.body; n = n.parentElement) {
                        const o = getComputedStyle(n).overflowY;
                        if ((o === 'auto' || o === 'scroll') && n.scrollTop > 0) return true;
                    }
                    return false;
                };
                const cur = () => viewHistory[viewHistory.length - 1] || 'home';
                const set = d => {
                    dist = d;
                    el.style.height = d + 'px';
                    el.style.setProperty('--p', Math.min(1, d / TH).toFixed(2));
                    lbl.textContent = d >= TH ? 'Release to refresh' : 'Pull to refresh';
                };
                const reset = () => {
                    el.classList.remove('go', 'busy');
                    el.style.transition = 'height .2s';
                    set(0);
                    setTimeout(() => {
                        el.style.transition = '';
                    }, 220);
                };
                document.addEventListener('touchstart', e => {
                    tracking = false;
                    active = false;
                    if (busy || e.touches.length !== 1 || window.scrollY > 0 || blocked(e.target) || scrolledAncestor(e.target)) return;
                    sy = e.touches[0].clientY;
                    sx = e.touches[0].clientX;
                    tracking = true;
                }, {
                    passive: true
                });
                document.addEventListener('touchmove', e => {
                    if (!tracking) return;
                    const dy = e.touches[0].clientY - sy,
                        dx = e.touches[0].clientX - sx;
                    if (!active) {
                        if (window.scrollY > 0 || dy < -6 || Math.abs(dx) > Math.abs(dy)) {
                            tracking = false;
                            return;
                        }
                        if (dy < 12) return;
                        active = true;
                    }
                    if (e.cancelable) e.preventDefault();
                    set(Math.min(MAX, (dy - 12) * 0.55));
                }, {
                    passive: false
                });
                const end = async () => {
                    if (!tracking) return;
                    tracking = false;
                    if (!active) return;
                    active = false;
                    if (dist < TH || busy) {
                        reset();
                        return;
                    }
                    const name = cur(),
                        fn = LOADERS[name];
                    busy = true;
                    if (!fn || ['search', 'edit-profile', 'create', 'admin'].includes(name)) {
                        toast('Nothing to refresh here', 'info');
                        busy = false;
                        reset();
                        return;
                    }
                    el.classList.add('busy');
                    el.style.transition = 'height .2s';
                    set(56);
                    lbl.textContent = 'Refreshing…';
                    try {
                        await Promise.race([Promise.resolve(fn()), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000))]);
                        el.classList.remove('busy');
                        el.classList.add('go');
                        await new Promise(r => setTimeout(r, 560));
                    } catch (err) {
                        console.warn('PTR refresh failed', err);
                        toast('Refresh failed — check your connection', 'error');
                    } finally {
                        busy = false;
                        reset();
                    }
                };
                document.addEventListener('touchend', end, {
                    passive: true
                });
                document.addEventListener('touchcancel', () => {
                    if (active || tracking) {
                        tracking = false;
                        active = false;
                        if (!busy) reset();
                    }
                }, {
                    passive: true
                });
            }

            function boot() {
                initSnow();
                initRipple();
                initPtr();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        })();
    