/* Migrated verbatim from inline <script id="bmh-v7"> (original index.html line 26053). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ V6.0 completion layer — detail meta, safe URLs, favorites hardening, notification filter, public-only offline list ═══ */
        (function() {
            'use strict';
            const g = id => document.getElementById(id);
            const el = (tag, cls, txt) => {
                const e = document.createElement(tag);
                if (cls) e.className = cls;
                if (txt != null) e.textContent = txt;
                return e;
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

            /* shared URL guard: http(s) only (blocks javascript:/data: in hrefs built from stored data) */
            window.bmhSafeUrl = function(u) {
                if (typeof u !== 'string') return '';
                const t = u.trim();
                if (!/^https?:\/\//i.test(t)) return '';
                try {
                    return new URL(t).href;
                } catch (_) {
                    return '';
                }
            };

            /* safe value for a single-quoted JS string inside an inline HTML handler attribute */
            window.bmhJsArg = function(s) {
                const e = typeof escapeHTML === 'function' ? escapeHTML : (x => String(x));
                return e(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' '));
            };

            /* #25 detail metadata — only fields that really exist on the post; nothing invented (there is no version field) */
            window.bmhDetailMeta = function(p) {
                try {
                    const rows = [],
                        add = (k, v) => {
                            if (v !== undefined && v !== null && String(v).trim() !== '') rows.push([k, String(v)]);
                        };
                    add('Category', p.category);
                    if (p.createdAt && p.createdAt.toDate) add('Posted', p.createdAt.toDate().toLocaleDateString());
                    if (p.updatedAt && p.updatedAt.toDate && p.createdAt && p.createdAt.toDate && p.updatedAt.toMillis() - p.createdAt.toMillis() > 60000) add('Updated', p.updatedAt.toDate().toLocaleDateString());
                    if (Number.isFinite(Number(p.views)) && Number(p.views) > 0) add('Views', Number(p.views));
                    if (Array.isArray(p.images) && p.images.length) add('Photos', p.images.length);
                    if (Array.isArray(p.keywords) && p.keywords.length) add('Keywords', p.keywords.filter(k => typeof k === 'string').slice(0, 10).join(', '));
                    const sha = typeof p.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(p.sha256) ? p.sha256.toLowerCase() : '';
                    const idOk = typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(p.id);
                    const esc = typeof escapeHTML === 'function' ? escapeHTML : (x => String(x));
                    let h = '<div class="bmh-meta"><dl>' + rows.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>';
                    if (sha) h += '<div class="note">Uploader-published SHA-256: <code>' + esc(sha) + '</code><br>Supplied by the uploader and not verified by BUSSID Mods Hub. Compare it yourself after downloading.</div>';
                    if (idOk) h += '<div style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" onclick="bmhShareMod(\'' + p.id + '\')"><i class="fas fa-link"></i> Copy link</button></div>';
                    if (!rows.length && !sha && !idOk) return '';
                    return h + '</div>';
                } catch (_) {
                    return '';
                }
            };

            /* #27 favorites: index-missing fallback (no orderBy; sorted in the browser). Same atomic favoritedBy model, never writes arrays wholesale. */
            window.bmhFavFallback = async function(box) {
                try {
                    if (!currentUser) return;
                    const snap = await db.collection('posts').where('favoritedBy', 'array-contains', currentUser.uid).limit(100).get();
                    const rows = snap.docs.map(d => ({
                        id: d.id,
                        ...d.data()
                    })).filter(p => p.status === 'approved').sort((a, b) => (b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0) - (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0));
                    if (!rows.length) {
                        box.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-bookmark"></i></div><h3>No saved mods</h3><p>Tap bookmark on any mod to save it here.</p><button class="btn btn-primary" style="margin-top:12px" onclick="navTo(\'home\')">Browse mods</button></div>';
                        return;
                    }
                    box.innerHTML = rows.map(p => renderCard(p)).join('');
                } catch (e) {
                    window.bmhFavError(box, e);
                }
            };
            window.bmhFavError = function(box, e) {
                box.textContent = '';
                const w = el('div', 'empty');
                w.appendChild(el('h3', '', e && e.code === 'permission-denied' ? 'Saved mods are not available (permission denied)' : 'Could not load saved mods'));
                const b = el('button', 'btn btn-primary', 'Try again');
                b.type = 'button';
                b.style.marginTop = '12px';
                b.onclick = () => {
                    try {
                        loadFavorites();
                    } catch (_) {}
                };
                w.appendChild(b);
                box.appendChild(w);
            };
            let saving = false;
            const _ts = window.toggleSave;
            if (typeof _ts === 'function') window.toggleSave = async function() {
                if (saving) return;
                saving = true;
                try {
                    return await _ts.apply(this, arguments);
                } finally {
                    saving = false;
                }
            };

            /* #36 notification center: All / Unread filter over the existing `read` flag; state only changes after the write succeeds */
            let nf = 'all';

            function applyNotifFilter() {
                const list = g('notif-list');
                if (!list) return;
                const items = list.querySelectorAll('.notif-item'),
                    unread = list.querySelectorAll('.notif-item.unread').length;
                items.forEach(i => {
                    i.hidden = nf === 'unread' && !i.classList.contains('unread');
                });
                let none = g('bmh-notif-none');
                if (nf === 'unread' && items.length && !unread) {
                    if (!none) {
                        none = el('div');
                        none.id = 'bmh-notif-none';
                        none.textContent = 'You’re all caught up — no unread notifications.';
                        list.appendChild(none);
                    }
                } else if (none) none.remove();
                const bar = g('bmh-notif-filter');
                if (bar) {
                    bar.children[1].textContent = 'Unread (' + unread + ')';
                    bar.children[0].setAttribute('aria-pressed', String(nf === 'all'));
                    bar.children[1].setAttribute('aria-pressed', String(nf === 'unread'));
                }
            }

            function setupNotifFilter() {
                const list = g('notif-list');
                if (!list || !list.parentNode) return;
                if (!g('bmh-notif-filter')) {
                    const bar = el('div');
                    bar.id = 'bmh-notif-filter';
                    bar.setAttribute('role', 'group');
                    bar.setAttribute('aria-label', 'Filter notifications');
                    [
                        ['All', 'all'],
                        ['Unread', 'unread']
                    ].forEach(([t, k]) => {
                        const b = el('button', '', t);
                        b.type = 'button';
                        b.onclick = () => {
                            nf = k;
                            applyNotifFilter();
                        };
                        bar.appendChild(b);
                    });
                    list.parentNode.insertBefore(bar, list);
                    let q = 0;
                    new MutationObserver(() => {
                        if (q) return;
                        q = setTimeout(() => {
                            q = 0;
                            applyNotifFilter();
                        }, 50);
                    }).observe(list, {
                        subtree: true,
                        childList: true,
                        attributes: true,
                        attributeFilter: ['class']
                    });
                }
                applyNotifFilter();
            }

            /* #46 offline: persist ONLY public approved card summaries (id/title/category/size/first image), max 20, 7-day expiry, validated on read. No chats, notifications, profile, admin or auth data. */
            const KEY = 'bmh_public_cache',
                TTL = 7 * 864e5;
            let pend = null,
                t = 0;
            const _stash = window.bmhStash;
            if (typeof _stash === 'function') window.bmhStash = function(p) {
                _stash.apply(this, arguments);
                try {
                    if (!p || p.status !== 'approved' || !/^[A-Za-z0-9_-]{1,64}$/.test(String(p.id))) return;
                    pend = pend || [];
                    pend = pend.filter(x => x.id !== p.id);
                    pend.push({
                        id: String(p.id),
                        title: String(p.title || '').slice(0, 100),
                        cat: String(p.category || '').slice(0, 40),
                        size: String(p.fileSize || '').slice(0, 20)
                    });
                    clearTimeout(t);
                    t = setTimeout(() => {
                        const old = readPublic();
                        const merged = pend.concat(old.filter(o => !pend.some(x => x.id === o.id))).slice(0, 20);
                        lsSet(KEY, {
                            v: 1,
                            at: Date.now(),
                            items: merged
                        });
                        pend = null;
                    }, 1500);
                } catch (_) {}
            };

            function readPublic() {
                const c = lsGet(KEY, null);
                if (!c || c.v !== 1 || !Array.isArray(c.items) || typeof c.at !== 'number' || Date.now() - c.at > TTL) return [];
                return c.items.filter(x => x && typeof x.id === 'string' && typeof x.title === 'string').slice(0, 20);
            }

            function showSaved() {
                const items = readPublic();
                bmhModal('bmh-offline-list', pn => {
                    pn.appendChild(el('h3', '', 'Mods seen on this device'));
                    pn.appendChild(el('p', '', 'Titles only, saved from public mods you viewed. Opening a mod or downloading needs a connection.')).style.cssText = 'font-size:12px;color:var(--t3)';
                    if (!items.length) pn.appendChild(el('p', '', 'Nothing saved yet — browse while online and entries will appear here.'));
                    items.forEach(x => {
                        const r = el('div');
                        r.style.cssText = 'padding:8px 0;border-bottom:1px solid rgba(118,215,255,.25);font-size:13px';
                        r.appendChild(el('b', '', x.title || 'Mod'));
                        r.appendChild(el('div', '', [x.cat, x.size].filter(Boolean).join(' · '))).style.cssText = 'font-size:11.5px;color:var(--t3)';
                        pn.appendChild(r);
                    });
                });
            }

            function offlineButton() {
                const bar = g('bmh-offline-bar');
                if (!bar || bar.querySelector('[data-bmh-seen]')) return;
                const b = el('button', '', 'Show saved titles');
                b.type = 'button';
                b.dataset.bmhSeen = '1';
                b.onclick = showSaved;
                bar.appendChild(b);
            }

            function boot() {
                if (typeof LOADERS === 'object' && LOADERS.notifications) {
                    const o = LOADERS.notifications;
                    LOADERS.notifications = async function() {
                        try {
                            return await o.apply(this, arguments);
                        } finally {
                            setupNotifFilter();
                        }
                    };
                }
                offlineButton();
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 0));
            else setTimeout(boot, 0);
        })();
    