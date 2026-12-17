/* Migrated verbatim from inline <script id="bmh-v6"> (original index.html line 25330). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ BUSSID Mods Hub V6.0 — Frozen Winter Edition: additive features (loaded after the main script and bmh-enhance) ═══ */
        (function() {
            'use strict';
            const root = document.documentElement,
                g = id => document.getElementById(id);
            const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {
                matches: false
            };
            const FINE = window.matchMedia ? window.matchMedia('(hover:hover) and (pointer:fine)') : {
                matches: false
            };
            const toast = (m, t) => {
                try {
                    showToast(m, t);
                } catch (_) {}
            };
            const lsGet = (k, d) => {
                try {
                    const v = localStorage.getItem(k);
                    return v === null ? d : JSON.parse(v);
                } catch (_) {
                    return d;
                }
            };
            const lsSet = (k, v) => {
                try {
                    localStorage.setItem(k, JSON.stringify(v));
                } catch (_) {}
            };
            const dayKey = () => new Date(Date.now() + 360 * 60000).toISOString().slice(0, 10); // Asia/Dhaka, same policy as the login streak
            const el = (tag, cls, txt) => {
                const e = document.createElement(tag);
                if (cls) e.className = cls;
                if (txt != null) e.textContent = txt;
                return e;
            };
            const editable = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'));

            /* 29 recently viewed — cache card data from renderCard (no extra reads), persist ≤10 validated entries */
            const cardCache = new Map();
            window.bmhStash = p => {
                if (!p || !p.id) return;
                if (cardCache.size > 300) cardCache.delete(cardCache.keys().next().value);
                cardCache.set(String(p.id), {
                    title: String(p.title || ''),
                    img: Array.isArray(p.images) && typeof p.images[0] === 'string' ? p.images[0] : ''
                });
            };
            const safeImg = u => /^https?:\/\//i.test(u || '') ? u : '';
            const recent = () => {
                const a = lsGet('bmh_recent', []);
                return Array.isArray(a) ? a.filter(x => x && typeof x.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x.id) && typeof x.title === 'string').slice(0, 10) : [];
            };

            function renderRecent() {
                const box = g('bmh-recent');
                if (!box) return;
                const r = recent();
                box.textContent = '';
                box.hidden = !r.length;
                if (!r.length) return;
                box.appendChild(el('h3', '', '❄ Recently viewed'));
                const row = el('div', 'row');
                r.forEach(x => {
                    const b = el('button');
                    b.type = 'button';
                    const u = safeImg(x.img);
                    if (u) {
                        const i = el('img');
                        i.alt = '';
                        i.loading = 'lazy';
                        i.src = u;
                        i.onerror = () => i.remove();
                        b.appendChild(i);
                    }
                    b.appendChild(el('span', '', x.title || 'Mod'));
                    b.onclick = () => openPost(x.id);
                    row.appendChild(b);
                });
                box.appendChild(row);
            }
            const missions = () => {
                const m = lsGet('bmh_missions', null);
                return m && m.day === dayKey() && Array.isArray(m.viewed) ? m : {
                    day: dayKey(),
                    viewed: [],
                    searched: false
                };
            };

            function recordView(id) {
                if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(id))) return;
                id = String(id);
                const c = cardCache.get(id) || {
                    title: '',
                    img: ''
                };
                const list = recent().filter(x => x.id !== id);
                list.unshift({
                    id,
                    title: c.title.slice(0, 80),
                    img: c.img
                });
                lsSet('bmh_recent', list.slice(0, 10));
                const m = missions();
                if (!m.viewed.includes(id)) m.viewed.push(id);
                m.viewed = m.viewed.slice(-20);
                lsSet('bmh_missions', m);
                renderRecent();
            }
            const _openPost = window.openPost;
            if (typeof _openPost === 'function') window.openPost = function(id, silent) {
                if (!silent) {
                    try {
                        recordView(id);
                    } catch (_) {}
                }
                return _openPost.apply(this, arguments);
            };
            const _doSearch = window.doSearch;
            if (typeof _doSearch === 'function') window.doSearch = function() {
                try {
                    const m = missions();
                    m.searched = true;
                    lsSet('bmh_missions', m);
                } catch (_) {}
                return _doSearch.apply(this, arguments);
            };

            /* 10/21 mist on view change, coordinated with existing transitions (decorative only) */
            const mist = el('div');
            mist.id = 'bmh-mist';
            mist.setAttribute('aria-hidden', 'true');
            document.body.appendChild(mist);
            const _sv = window._showView;
            if (typeof _sv === 'function') window._showView = function() {
                const r = _sv.apply(this, arguments);
                if (!RM.matches && !root.classList.contains('bmh-lite') && !root.classList.contains('bmh-nofx')) {
                    mist.classList.remove('on');
                    void mist.offsetWidth;
                    mist.classList.add('on');
                }
                return r;
            };

            /* 15 bus progress indicator on genuine upload <progress> elements only (indeterminate: no bus, no invented %) */
            function initBusProgress() {
                document.querySelectorAll('.upload-progress-wrap progress').forEach(p => {
                    if (p.dataset.bmhBus) return;
                    p.dataset.bmhBus = '1';
                    const bar = el('div', 'bmh-busbar');
                    bar.setAttribute('aria-hidden', 'true');
                    bar.innerHTML = '<svg viewBox="0 0 28 18" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="2" width="26" height="11" rx="3" fill="#38bdf8"/><rect x="4" y="5" width="5" height="4" fill="#F4FBFF"/><rect x="11" y="5" width="5" height="4" fill="#F4FBFF"/><rect x="18" y="5" width="6" height="5" fill="#B9F0FF"/><circle cx="7" cy="14" r="3" fill="#0b2640"/><circle cx="21" cy="14" r="3" fill="#0b2640"/></svg>';
                    p.after(bar);
                    const bus = bar.firstChild;
                    const upd = () => {
                        const max = Number(p.max) || 0,
                            v = p.hasAttribute('value') ? Number(p.value) : NaN;
                        bar.style.display = Number.isFinite(v) && max > 0 ? '' : 'none';
                        if (Number.isFinite(v) && max > 0) bus.style.left = Math.max(0, Math.min(100, v / max * 100)) + '%';
                    };
                    new MutationObserver(upd).observe(p, {
                        attributes: true,
                        attributeFilter: ['value', 'max']
                    });
                    upd();
                });
            }

            /* 16 tilt + 19 magnetic (fine-pointer desktop only, rAF-throttled) + 22 scroll lighting (IntersectionObserver) */
            function initPointerFx() {
                if (RM.matches) return;
                let raf = 0,
                    pend = null;
                const run = () => {
                    raf = 0;
                    if (!pend) return;
                    const {
                        t,
                        e
                    } = pend;
                    pend = null;
                    if (t.classList.contains('post-card')) {
                        const r = t.getBoundingClientRect();
                        t.style.setProperty('--ty', (((e.clientX - r.left) / r.width - .5) * 6).toFixed(2) + 'deg');
                        t.style.setProperty('--tx', ((.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2) + 'deg');
                    } else {
                        const r = t.getBoundingClientRect();
                        const dx = Math.max(-4, Math.min(4, (e.clientX - (r.left + r.width / 2)) * .1)),
                            dy = Math.max(-3, Math.min(3, (e.clientY - (r.top + r.height / 2)) * .1));
                        t.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
                    }
                };
                document.addEventListener('pointermove', e => {
                    if (!FINE.matches || e.pointerType !== 'mouse') return;
                    const t = e.target.closest && e.target.closest('.post-card,.btn-primary');
                    if (!t || t.disabled) return;
                    pend = {
                        t,
                        e
                    };
                    if (!raf) raf = requestAnimationFrame(run);
                }, {
                    passive: true
                });
                document.addEventListener('pointerout', e => {
                    const t = e.target.closest && e.target.closest('.post-card,.btn-primary');
                    if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
                    t.style.removeProperty('--tx');
                    t.style.removeProperty('--ty');
                    t.style.translate = '';
                }, {
                    passive: true
                });
                if ('IntersectionObserver' in window && !root.classList.contains('bmh-lite')) {
                    const io = new IntersectionObserver(es => es.forEach(en => en.target.classList.toggle('bmh-lit', en.isIntersecting)), {
                        rootMargin: '-30% 0px -30% 0px'
                    });
                    const seen = new WeakSet();
                    const scan = () => document.querySelectorAll('.post-card').forEach(c => {
                        if (!seen.has(c)) {
                            seen.add(c);
                            io.observe(c);
                        }
                    });
                    const _oc = window.observeCards;
                    if (typeof _oc === 'function') window.observeCards = function() {
                        const r = _oc.apply(this, arguments);
                        scan();
                        return r;
                    };
                    scan();
                }
            }

            /* 39 cursor glow, 40 scroll progress */
            function initChrome() {
                const bar = el('div');
                bar.id = 'bmh-scrollbar';
                bar.setAttribute('aria-hidden', 'true');
                document.body.appendChild(bar);
                let q = 0;
                const upd = () => {
                    q = 0;
                    const h = document.documentElement.scrollHeight - window.innerHeight;
                    bar.style.transform = 'scaleX(' + (h > 160 ? Math.min(1, window.scrollY / h) : 0).toFixed(3) + ')';
                };
                window.addEventListener('scroll', () => {
                    if (!q) q = requestAnimationFrame(upd);
                }, {
                    passive: true
                });
                if (FINE.matches && !RM.matches) {
                    const c = el('div');
                    c.id = 'bmh-cursor';
                    c.setAttribute('aria-hidden', 'true');
                    document.body.appendChild(c);
                    let cq = 0,
                        x = 0,
                        y = 0;
                    document.addEventListener('pointermove', e => {
                        if (e.pointerType !== 'mouse') return;
                        x = e.clientX;
                        y = e.clientY;
                        c.style.opacity = '1';
                        if (!cq) cq = requestAnimationFrame(() => {
                            cq = 0;
                            c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
                        });
                    }, {
                        passive: true
                    });
                    document.addEventListener('mouseleave', () => {
                        c.style.opacity = '0';
                    });
                }
            }

            /* 41 winter effects toggle (decorative layers only; light/dark theme untouched) */
            window.bmhApplyWinterFx = function() {
                const off = lsGet('bmh_winter_fx', 'on') === 'off';
                root.classList.toggle('bmh-nofx', off);
                if (window.bmhSnowCtl) off ? window.bmhSnowCtl.stop() : window.bmhSnowCtl.start();
            };
            window.bmhToggleWinterFx = function() {
                lsSet('bmh_winter_fx', lsGet('bmh_winter_fx', 'on') === 'off' ? 'on' : 'off');
                window.bmhApplyWinterFx();
                toast(lsGet('bmh_winter_fx', 'on') === 'off' ? 'Winter effects off' : 'Winter effects on', 'info');
            };

            /* 42 shared frosted toast: accessible, dismissible, text-only */
            let tt;
            window.showToast = function(msg, type, opts) {
                const t = g('toast');
                if (!t) return;
                type = type || 'info';
                const ic = {
                    success: '✅',
                    error: '❌',
                    warn: '⚠️',
                    info: 'ℹ️'
                };
                t.textContent = '';
                t.setAttribute('role', type === 'error' ? 'alert' : 'status');
                t.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
                t.appendChild(el('span', 'tx', (ic[type] || '') + ' ' + String(msg == null ? '' : msg).replace(/<[^>]*>/g, '')));
                if (opts && typeof opts.undo === 'function') {
                    const u = el('button', 'x', 'Undo');
                    u.type = 'button';
                    u.style.cssText = 'font-weight:800;text-decoration:underline;padding:0 6px';
                    u.onclick = () => {
                        t.className = '';
                        clearTimeout(tt);
                        try {
                            opts.undo();
                        } catch (_) {}
                    };
                    t.appendChild(u);
                }
                const x = el('button', 'x', '✕');
                x.type = 'button';
                x.setAttribute('aria-label', 'Dismiss notification');
                x.onclick = () => {
                    t.className = '';
                    clearTimeout(tt);
                };
                t.appendChild(x);
                t.className = 'show ' + type;
                clearTimeout(tt);
                tt = setTimeout(() => {
                    t.className = '';
                }, opts && opts.undo ? 6500 : Math.min(6500, Math.max(3400, String(msg).length * 60)));
            };

            /* generic modal helper with focus management + Esc */
            function modal(id, build) {
                let m = g(id);
                if (m) {
                    m.remove();
                }
                m = el('div', 'bmh-modal');
                m.id = id;
                m.setAttribute('role', 'dialog');
                m.setAttribute('aria-modal', 'true');
                const prev = document.activeElement;
                const panel = el('div', 'bmh-panel');
                m.appendChild(panel);
                build(panel);
                const close = () => {
                    m.remove();
                    document.removeEventListener('keydown', onKey, true);
                    if (prev && prev.focus) try {
                        prev.focus();
                    } catch (_) {}
                };
                const onKey = e => {
                    if (e.key === 'Escape') {
                        e.stopPropagation();
                        close();
                    }
                };
                const cb = el('button', 'btn btn-ghost btn-full', 'Close');
                cb.type = 'button';
                cb.style.marginTop = '10px';
                cb.onclick = close;
                panel.appendChild(cb);
                m.addEventListener('click', e => {
                    if (e.target === m) close();
                });
                document.addEventListener('keydown', onKey, true);
                document.body.appendChild(m);
                const f = panel.querySelector('input,button');
                if (f) f.focus();
                return {
                    close,
                    panel
                };
            }
            window.bmhModal = modal;

            /* 45 What's New — lists only what is implemented in this file */
            const NEW = [
                ['Frozen Winter UI', 'Frozen glass buttons, frosted navigation, cards and dialogs, corner frost, aurora and layered snowfall.'],
                ['Day & night', 'Appearance can follow your local time (Auto), or stay Light or Dark.'],
                ['Your experience', 'High Quality, Balanced or Lite — you choose, nothing is switched automatically.'],
                ['Motion', 'Cinematic view transitions, 3D card reveal, desktop tilt, magnetic primary buttons, icy ripple.'],
                ['Browsing', 'File-size chips, a two-mod compare tool, breadcrumbs and shareable mod links.'],
                ['Profile', 'Login streak, redesigned shareable profile card, drag-and-drop layout with show/hide, level and daily missions.'],
                ['Settings', 'One place for theme, experience, text size, reading mode, weather accents (optional) and exporting your data.'],
                ['Support & admin', 'Frosted support bubbles, full-history chat export, ban reasons, audit timeline and reports that show the exact reported post.']
            ];
            window.bmhShowWhatsNew = function() {
                modal('bmh-whatsnew', p => {
                    p.appendChild(el('h3', '', 'What’s New — V6.0 Frozen Winter Edition'));
                    const ol = el('ol', 'bmh-tl');
                    NEW.forEach(([h, d]) => {
                        const li = el('li');
                        li.appendChild(el('b', '', h));
                        li.appendChild(document.createTextNode(d));
                        ol.appendChild(li);
                    });
                    p.appendChild(ol);
                });
                lsSet('bmh_seen_whatsnew', '6.0');
            };

            /* 28 compare two mods — real fields only */
            const cmp = [];
            let tray;

            function updateTray() {
                if (!tray) {
                    tray = el('div');
                    tray.id = 'bmh-cmp-tray';
                    tray.hidden = true;
                    document.body.appendChild(tray);
                }
                tray.textContent = '';
                tray.hidden = !cmp.length;
                if (!cmp.length) return;
                tray.appendChild(el('span', '', cmp.length + '/2 selected'));
                const go = el('button', 'btn btn-primary btn-sm', 'Compare');
                go.type = 'button';
                go.disabled = cmp.length < 2;
                go.onclick = showCompare;
                const cl = el('button', 'btn btn-ghost btn-sm', 'Clear');
                cl.type = 'button';
                cl.onclick = () => {
                    cmp.length = 0;
                    document.querySelectorAll('.bmh-cmp-btn[aria-pressed="true"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
                    updateTray();
                };
                tray.append(go, cl);
            }
            window.bmhCompareToggle = function(id, btn) {
                id = String(id);
                const i = cmp.indexOf(id);
                if (i >= 0) {
                    cmp.splice(i, 1);
                    if (btn) btn.setAttribute('aria-pressed', 'false');
                } else {
                    if (cmp.length >= 2) {
                        toast('You can compare two mods at a time', 'warn');
                        return;
                    }
                    cmp.push(id);
                    if (btn) btn.setAttribute('aria-pressed', 'true');
                }
                updateTray();
            };
            async function showCompare() {
                if (cmp.length < 2) return;
                const ids = cmp.slice();
                const m = modal('bmh-compare', p => {
                    p.appendChild(el('h3', '', 'Compare mods'));
                    p.appendChild(el('div', '', 'Loading…'));
                });
                try {
                    const docs = await Promise.all(ids.map(i => db.collection('posts').doc(i).get()));
                    const ps = docs.map(d => d.exists ? d.data() : null);
                    const tb = el('table', 'bmh-cmp-table');
                    const row = (l, f) => {
                        const tr = el('tr');
                        tr.appendChild(el('th', '', l));
                        ps.forEach(p => tr.appendChild(el('td', '', p ? (f(p) || '—') : 'Unavailable')));
                        tb.appendChild(tr);
                    };
                    row('Title', p => p.title);
                    row('Category', p => p.category);
                    row('File size', p => p.fileSize);
                    row('Likes', p => String((p.likedBy || []).length || p.likes || 0));
                    row('Downloads', p => String(p.downloads || 0));
                    row('Creator', p => p.authorName);
                    row('Added', p => p.createdAt && p.createdAt.toDate ? p.createdAt.toDate().toLocaleDateString() : '');
                    row('Images', p => String(Array.isArray(p.images) ? p.images.length : 0));
                    const pn = m.panel;
                    pn.children[1].replaceWith(tb);
                    const note = el('p', '', 'Only fields stored on each post are shown. Compatibility is not rated.');
                    note.style.cssText = 'font-size:11.5px;color:var(--t3)';
                    pn.insertBefore(note, pn.lastElementChild);
                } catch (e) {
                    m.panel.children[1].textContent = 'Could not load these mods (' + ((e && e.code) || 'network') + ').';
                }
            }

            /* 44 command menu (Ctrl/⌘+K or "/"; desktop; never while typing) */
            function cmdItems() {
                const go = n => () => navTo(n);
                const a = [
                    ['Home', go('home')],
                    ['Search mods', go('search')],
                    ['Favorites', go('favorites')],
                    ['Notifications', go('notifications')],
                    ['Messages', go('messages')],
                    ['My profile', go('profile')],
                    ['What’s New in V6.0', window.bmhShowWhatsNew],
                    ['Toggle light / dark theme', () => toggleTheme(null)],
                    ['Toggle winter effects', window.bmhToggleWinterFx]
                ];
                return a;
            }

            function openCmd() {
                if (!currentUser) return;
                const items = cmdItems();
                let sel = 0,
                    shown = items;
                const m = modal('bmh-cmd', p => {
                    p.appendChild(el('h3', '', 'Quick actions'));
                });
                const inp = el('input', 'inp');
                inp.type = 'text';
                inp.placeholder = 'Type an action…';
                inp.setAttribute('aria-label', 'Filter actions');
                const ul = el('ul', 'bmh-cmd-list');
                ul.setAttribute('role', 'listbox');
                m.panel.insertBefore(inp, m.panel.children[1]);
                m.panel.insertBefore(ul, inp.nextSibling);
                const draw = () => {
                    ul.textContent = '';
                    shown.forEach((it, i) => {
                        const li = el('li', '', it[0]);
                        li.setAttribute('role', 'option');
                        li.setAttribute('aria-selected', String(i === sel));
                        li.onclick = () => {
                            m.close();
                            it[1]();
                        };
                        ul.appendChild(li);
                    });
                };
                inp.oninput = () => {
                    const q = inp.value.toLowerCase();
                    shown = items.filter(x => x[0].toLowerCase().includes(q));
                    sel = 0;
                    draw();
                };
                inp.onkeydown = e => {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        sel = Math.min(shown.length - 1, sel + 1);
                        draw();
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        sel = Math.max(0, sel - 1);
                        draw();
                    } else if (e.key === 'Enter' && shown[sel]) {
                        e.preventDefault();
                        m.close();
                        shown[sel][1]();
                    }
                };
                draw();
                inp.focus();
            }
            document.addEventListener('keydown', e => {
                if (!window.matchMedia('(min-width:900px)').matches || !FINE.matches || g('bmh-cmd')) return;
                if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !e.ctrlKey && !e.metaKey && !editable(e.target))) {
                    if (editable(e.target) && e.key === '/') return;
                    e.preventDefault();
                    openCmd();
                }
            });

            /* 48 admin audit timeline (read-only; requires admin read rule on auditLogs) */
            async function showAudit() {
                if (!_isAdminUser()) {
                    toast('Admins only', 'error');
                    return;
                }
                const m = modal('bmh-audit', p => {
                        p.appendChild(el('h3', '', 'Audit timeline'));
                        p.appendChild(el('div', '', 'Loading…'));
                    }),
                    body = m.panel.children[1];
                try {
                    const snap = await db.collection('auditLogs').orderBy('createdAt', 'desc').limit(50).get();
                    body.textContent = '';
                    if (snap.empty) {
                        body.textContent = 'No audit events recorded yet.';
                        return;
                    }
                    const ol = el('ol', 'bmh-tl');
                    snap.forEach(d => {
                        const a = d.data(),
                            li = el('li');
                        const t = a.createdAt && a.createdAt.toDate ? a.createdAt.toDate().toLocaleString() : 'time pending';
                        li.appendChild(el('b', '', String(a.action || 'unknown') + ' · ' + t));
                        li.appendChild(document.createTextNode('By ' + String(a.actorUid || '?').slice(0, 8) + '… → ' + String(a.targetType || '') + ' ' + String(a.targetId || '').slice(0, 20) + (a.context ? ' — ' + String(a.context).slice(0, 200) : '') + (a.source === 'client' ? ' (client-recorded)' : '')));
                        ol.appendChild(li);
                    });
                    body.appendChild(ol);
                } catch (e) {
                    body.textContent = e && e.code === 'permission-denied' ? 'Permission denied. Deploy the auditLogs rules from DEPLOYMENT.md.' : 'Could not load audit events.';
                }
            }
            window.bmhAdminExtras = function() {
                const v = g('adm-dashboard-view');
                if (!v || v.querySelector('[data-bmh-audit]')) return;
                const b = el('button', 'btn btn-ghost', 'Audit timeline');
                b.type = 'button';
                b.dataset.bmhAudit = '1';
                b.style.margin = '8px 16px';
                b.onclick = showAudit;
                const w = g('bmh-recent-wrap') || g('dash-activity');
                w.parentNode.insertBefore(b, w);
            };

            /* 33/34/37 profile: derived level, verifiable-counter achievements, local daily missions (display only — no rewards, nothing self-awarded) */
            window.bmhProfileExtras = function() {
                const pc = g('profile-content');
                if (!pc || !userProfile) return;
                const st = window._bmhProfileStats || {
                    approved: 0,
                    likes: 0,
                    downloads: 0
                };
                if (!pc.querySelector('.bmh-prog')) {
                    const card = el('section', 'bmh-prog');
                    card.setAttribute('aria-label', 'Creator level and achievements');
                    const xp = st.approved * 50 + Math.floor(Math.min(st.downloads, 5000) / 10) + Math.floor(Math.min(st.likes, 2000) / 5),
                        lvl = Math.floor(Math.sqrt(xp / 50)) + 1,
                        lo = 50 * (lvl - 1) * (lvl - 1),
                        hi = 50 * lvl * lvl;
                    card.appendChild(el('h4', 'bmh-lvl-h', 'Creator level ' + lvl));
                    const mt = el('div', 'bmh-meter'),
                        fi = el('i');
                    fi.style.width = Math.max(0, Math.min(100, (xp - lo) / (hi - lo) * 100)) + '%';
                    mt.appendChild(fi);
                    mt.setAttribute('role', 'progressbar');
                    mt.setAttribute('aria-valuenow', String(xp));
                    mt.setAttribute('aria-valuemin', String(lo));
                    mt.setAttribute('aria-valuemax', String(hi));
                    card.appendChild(mt);
                    card.appendChild(el('div', '', xp + ' / ' + hi + ' points — derived from approved mods, downloads and likes; it unlocks nothing.'));
                    card.lastChild.style.cssText = 'font-size:11.5px;color:var(--t3)';
                    card.lastChild.classList.add('bmh-lvl-t');
                    const ach = el('div', 'bmh-ach');
                    [
                        [st.approved >= 1, 'Community Contributor'],
                        [st.approved >= 5, 'Prolific Creator'],
                        [st.likes >= 100, 'Crowd Favorite']
                    ].forEach(([ok, n]) => {
                        if (ok) ach.appendChild(el('span', 'bmh-chip', '🏅 ' + n));
                    });
                    if (!ach.children.length) ach.appendChild(el('span', '', 'Publish an approved mod to earn your first achievement.'));
                    card.appendChild(ach);
                    /* V6.1: Daily Missions (verified + device-tracked) are rendered by the bmh-v9 script directly under the Creator Level area */
                    if (typeof window.bmhMissionsMount === 'function') {
                        try {
                            window.bmhMissionsMount(card);
                        } catch (e) {
                            console.warn('missions mount failed', e);
                        }
                    }
                    const pa = pc.querySelector('.profile-actions');
                    if (pa) pa.before(card);
                    else pc.appendChild(card);
                    if (card.__dmSec) card.after(card.__dmSec); /* V6.1.1: dedicated "Daily Mission" section, separate from Creator Level */
                    if (typeof bmhDeviceProfileCard === 'function') (card.__dmSec || card).after(bmhDeviceProfileCard()); /* Z+: My Devices */
                }
                if (window.bmhMenuExtras) window.bmhMenuExtras(pc);
            };

            /* 46 offline notice (non-blocking). The existing offline overlay stays; users can dismiss it and keep reading what is already loaded. No offline downloads are promised. */
            function initOffline() {
                const bar = el('div');
                bar.id = 'bmh-offline-bar';
                bar.hidden = true;
                bar.setAttribute('role', 'status');
                bar.textContent = 'You’re offline. Showing what’s already loaded — new data and downloads need a connection.';
                document.body.appendChild(bar);
                const ov = g('offline-screen');
                if (ov && !ov.querySelector('[data-bmh-continue]')) {
                    const b = el('button', 'btn btn-ghost', 'Continue with loaded content');
                    b.type = 'button';
                    b.dataset.bmhContinue = '1';
                    b.style.marginTop = '14px';
                    b.onclick = () => {
                        ov.classList.add('hidden');
                        bar.hidden = navigator.onLine;
                    };
                    ov.appendChild(b);
                }
                window.addEventListener('online', () => {
                    bar.hidden = true;
                });
                window.addEventListener('offline', () => {
                    if (ov && ov.classList.contains('hidden')) bar.hidden = false;
                });
            }

            /* 49 live-support error state for the admin viewer */
            window.bmhLsError = function() {
                const m = g('ls-admin-modal-messages');
                if (m && !m.children.length) m.textContent = 'Could not load messages. Check your connection or admin permissions.';
            };

            function boot() {
                window.bmhApplyWinterFx();
                initBusProgress();
                initPointerFx();
                initChrome();
                initOffline();
                if (typeof LOADERS === 'object' && LOADERS.home) {
                    const o = LOADERS.home;
                    LOADERS.home = async function() {
                        try {
                            return await o.apply(this, arguments);
                        } finally {
                            renderRecent();
                            if (currentUser && lsGet('bmh_seen_whatsnew', '') !== '6.0') setTimeout(() => {
                                if (!g('bmh-whatsnew')) window.bmhShowWhatsNew();
                            }, 900);
                        }
                    };
                }
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        })();
    