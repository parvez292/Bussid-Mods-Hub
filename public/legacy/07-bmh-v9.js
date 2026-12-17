/* Migrated verbatim from inline <script id="bmh-v9"> (original index.html line 27024). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ BUSSID Mods Hub V6.1 — help FAB menu, global profile sync, daily missions, desktop tooltips ═══ */
        (function() {
            'use strict';
            const g = id => document.getElementById(id);
            const RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : {
                matches: false
            };
            const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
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

            /* ───────────── 3 · logo FAB + radial menu (Live Support · Tutorial · Daily Mission · Settings) ───────────── */
            let fabOpen = false;
            const fab = () => g('live-support-fab'),
                menu = () => g('fab-menu');
            const FAB_DOTS = {
                support: 'ls-unread-dot',
                tutorial: 'tut-unread-dot',
                mission: 'dm-unread-dot',
                settings: 'set-unread-dot'
            };

            function fabSound() {
                /* soft, short, optional: silently skipped when the browser blocks audio */
                try {
                    if (typeof _getAudioCtx !== 'function') return;
                    const ctx = _getAudioCtx();
                    if (!ctx) return;
                    const play = () => {
                        const t0 = ctx.currentTime,
                            o = ctx.createOscillator(),
                            gn = ctx.createGain();
                        o.type = 'sine';
                        o.frequency.setValueAtTime(520, t0);
                        o.frequency.exponentialRampToValueAtTime(780, t0 + 0.09);
                        gn.gain.setValueAtTime(0.0001, t0);
                        gn.gain.exponentialRampToValueAtTime(0.07, t0 + 0.015);
                        gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
                        o.connect(gn);
                        gn.connect(ctx.destination);
                        o.start(t0);
                        o.stop(t0 + 0.17);
                    };
                    if (ctx.state === 'running') play();
                    else if (ctx.resume) ctx.resume().then(() => {
                        if (ctx.state === 'running') play();
                    }).catch(() => {});
                } catch (_) {}
            }

            function setFab(open, withSound) {
                const f = fab(),
                    m = menu();
                if (!f || !m) return;
                if (open && f.classList.contains('hidden')) return;
                const hadFocus = m.contains(document.activeElement);
                fabOpen = !!open;
                m.classList.toggle('open', fabOpen);
                m.setAttribute('aria-hidden', fabOpen ? 'false' : 'true');
                f.setAttribute('aria-expanded', fabOpen ? 'true' : 'false');
                document.body.classList.toggle('bmh-fab-open', fabOpen);
                m.querySelectorAll('.fab-item').forEach(b => {
                    b.tabIndex = fabOpen ? 0 : -1;
                });
                if (withSound) fabSound();
                if (!fabOpen && hadFocus) f.focus({
                    preventScroll: true
                });
            }
            window.bmhToggleFabMenu = function(e) {
                if (e && e.preventDefault) e.preventDefault();
                if (e && e.stopPropagation) e.stopPropagation();
                setFab(!fabOpen, true);
                if (fabOpen && e && e.detail === 0) {
                    const first = menu().querySelector('.fab-item');
                    if (first) first.focus({
                        preventScroll: true
                    });
                }
            };
            window.bmhOpenDailyMission = function() {
                if (typeof currentUser === 'undefined' || !currentUser) {
                    if (typeof promptGuestLogin === 'function') promptGuestLogin('Daily Mission দেখতে লগইন করুন');
                    return;
                }
                if (typeof navTo === 'function') navTo('profile');
                let n = 0;
                const t = setInterval(() => {
                    const s = g('bmh-dm-section');
                    if (s && s.isConnected) {
                        clearInterval(t);
                        if (typeof s.__open === 'function') s.__open();
                        s.scrollIntoView({
                            behavior: RM.matches ? 'auto' : 'smooth',
                            block: 'start'
                        });
                    } else if (++n > 40) clearInterval(t);
                }, 150);
            };
            window.bmhFabGo = function(which) {
                setFab(false, false);
                if (which === 'support') {
                    if (typeof openLiveSupport === 'function') openLiveSupport();
                } else if (which === 'tutorial') {
                    /* NOT marked as seen here — a tutorial counts as viewed only when it is actually opened */
                    if (typeof navTo === 'function') navTo('tutorialList');
                } else if (which === 'mission') window.bmhOpenDailyMission();
                else if (which === 'settings') {
                    if (typeof window.bmhOpenSettings === 'function') window.bmhOpenSettings();
                }
            };
            document.addEventListener('click', e => {
                if (fabOpen && !(e.target.closest && e.target.closest('#fab-menu, #live-support-fab'))) setFab(false, false);
            });
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape' && fabOpen) setFab(false, false);
            });
            window.addEventListener('resize', () => {
                if (fabOpen) setFab(false, false);
            }, {
                passive: true
            });

            /* the main logo button glows green when any menu option (or a private message) has something unread/actionable */
            function refreshMainDot() {
                const main = g('fab-main-dot');
                if (!main) return;
                let on = Object.values(FAB_DOTS).some(id => {
                    const d = g(id);
                    return d && !d.classList.contains('hidden');
                });
                const md = g('msg-notif-dot');
                if (md && md.classList.contains('visible')) on = true;
                main.classList.toggle('hidden', !on);
            }

            function initFab() {
                const f = fab(),
                    m = menu();
                if (!f || !m) return;
                new MutationObserver(() => {
                    if (f.classList.contains('hidden') && fabOpen) setFab(false, false);
                }).observe(f, {
                    attributes: true,
                    attributeFilter: ['class']
                });
                const watch = id => {
                    const d = g(id);
                    if (d) new MutationObserver(refreshMainDot).observe(d, {
                        attributes: true,
                        attributeFilter: ['class']
                    });
                };
                Object.values(FAB_DOTS).forEach(watch);
                watch('msg-notif-dot');
                refreshMainDot();
            }

            /* ───────────── 4 · global real-time profile sync ───────────── */
            const cache = new Map(); // uid -> {exists,name,photo,t}
            const subs = new Map(); // uid -> unsubscribe (insertion order = age)
            const MAX_LIVE = 60,
                TTL = 5 * 60000;
            const onceInflight = new Set();

            function applyUid(uid, root) {
                const rec = cache.get(uid);
                if (!rec || !rec.exists) return; /* deleted / unavailable → leave the stored snapshot untouched */
                (root || document).querySelectorAll('[data-uid="' + uid + '"]').forEach(n => {
                    if (n.tagName === 'IMG') {
                        if (rec.name) n.dataset.name = rec.name;
                        const want = rec.photo || (typeof makeAvatar === 'function' ? makeAvatar(rec.name || '?') : '');
                        if (want && n.getAttribute('src') !== want) {
                            n.onerror = function() {
                                if (typeof onImgError === 'function') onImgError(this);
                            };
                            n.src = want;
                        }
                    } else if (n.hasAttribute('data-uname') && rec.name && n.textContent !== rec.name) {
                        n.textContent = rec.name;
                    }
                });
            }

            function record(uid, doc) {
                if (!doc.exists) {
                    cache.set(uid, {
                        exists: false,
                        t: Date.now()
                    });
                    return;
                }
                const d = doc.data() || {};
                const rec = {
                    exists: true,
                    name: typeof d.name === 'string' ? d.name.trim().slice(0, 80) : '',
                    photo: typeof d.photoURL === 'string' && /^https?:\/\//i.test(d.photoURL) ? d.photoURL : '',
                    t: Date.now()
                };
                cache.set(uid, rec);
                /* keep the signed-in user's in-memory profile in step (no extra read) */
                try {
                    if (currentUser && uid === currentUser.uid && userProfile) {
                        if (rec.name) userProfile.name = rec.name;
                        userProfile.photoURL = d.photoURL || '';
                    }
                } catch (_) {}
            }

            function hasDom(uid) {
                return !!document.querySelector('[data-uid="' + uid + '"]');
            }

            function evictOne() {
                for (const [uid, un] of subs) {
                    if (!hasDom(uid)) {
                        try {
                            un();
                        } catch (_) {}
                        subs.delete(uid);
                        return true;
                    }
                }
                return false;
            }

            function fetchOnce(uid) {
                const c = cache.get(uid);
                if (c && Date.now() - c.t < TTL || onceInflight.has(uid)) return;
                onceInflight.add(uid);
                db.collection('users').doc(uid).get().then(d => {
                    record(uid, d);
                    applyUid(uid);
                }).catch(() => {}).finally(() => onceInflight.delete(uid));
            }

            function ensure(uid) {
                if (!ID_RE.test(uid) || typeof db === 'undefined' || !db || typeof currentUser === 'undefined' || !currentUser) return;
                if (subs.has(uid)) return;
                if (subs.size >= MAX_LIVE && !evictOne()) {
                    fetchOnce(uid);
                    return;
                }
                const c = cache.get(uid);
                if (c) applyUid(uid);
                try {
                    const un = db.collection('users').doc(uid).onSnapshot(doc => {
                        record(uid, doc);
                        applyUid(uid);
                    }, () => {
                        subs.delete(uid);
                    });
                    subs.set(uid, un);
                } catch (_) {}
            }
            let scanQueued = false;
            const pending = new Set();

            function scan(rootNode) {
                const list = [];
                if (rootNode.nodeType !== 1) return;
                if (rootNode.hasAttribute && rootNode.hasAttribute('data-uid')) list.push(rootNode);
                rootNode.querySelectorAll && rootNode.querySelectorAll('[data-uid]').forEach(n => list.push(n));
                list.forEach(n => pending.add(n.getAttribute('data-uid')));
            }

            function flush() {
                scanQueued = false;
                pending.forEach(uid => ensure(uid));
                pending.clear();
            }
            const queue = () => {
                if (!scanQueued) {
                    scanQueued = true;
                    requestAnimationFrame(flush);
                }
            };

            function initProfileSync() {
                new MutationObserver(muts => {
                    let any = false;
                    muts.forEach(m => m.addedNodes.forEach(n => {
                        if (n.nodeType === 1) {
                            scan(n);
                            any = true;
                        }
                    }));
                    if (any) queue();
                }).observe(document.body, {
                    childList: true,
                    subtree: true
                });
                scan(document.body);
                queue();
                /* release listeners for people no longer on screen */
                setInterval(() => {
                    for (const [uid, un] of subs) {
                        if (!hasDom(uid) && !(typeof currentUser !== 'undefined' && currentUser && uid === currentUser.uid)) {
                            try {
                                un();
                            } catch (_) {}
                            subs.delete(uid);
                        }
                    }
                }, 90000);
                /* sign-in → scan the screen; sign-out → drop every listener and cached profile */
                let tries = 0;
                const hookAuth = () => {
                    try {
                        if (typeof auth !== 'undefined' && auth && auth.onAuthStateChanged) {
                            auth.onAuthStateChanged(u => {
                                if (!u) {
                                    subs.forEach(un => {
                                        try {
                                            un();
                                        } catch (_) {}
                                    });
                                    subs.clear();
                                    cache.clear();
                                } else {
                                    scan(document.body);
                                    queue();
                                }
                            });
                            return;
                        }
                    } catch (_) {}
                    if (++tries < 40) setTimeout(hookAuth, 500);
                };
                hookAuth();
            }
            window.bmhProfiles = {
                get: uid => cache.get(uid) || null,
                ensure
            };
            /* open a chat with the freshest known name/photo, and tag the chat header so it keeps syncing */
            const _startChat = window.startChat;
            if (typeof _startChat === 'function') window.startChat = function(otherId, otherName, otherPhoto) {
                const c = cache.get(otherId);
                if (c && c.exists) {
                    if (c.name) otherName = c.name;
                    otherPhoto = c.photo || otherPhoto || '';
                }
                const r = _startChat.call(this, otherId, otherName, otherPhoto);
                try {
                    const av = g('chat-other-avatar'),
                        nm = g('chat-other-name');
                    if (av && ID_RE.test(otherId)) av.setAttribute('data-uid', otherId);
                    if (nm && ID_RE.test(otherId)) {
                        nm.setAttribute('data-uid', otherId);
                        nm.setAttribute('data-uname', '1');
                    }
                    ensure(otherId);
                } catch (_) {}
                return r;
            };

            /* ───────────── 1/5 · daily missions (Asia/Dhaka) — state lives in users/{uid}.missionState (same document the app already writes: loginStreak, dashboardLayout) ───────────── */
            const TZ_MIN = 360;
            const dayKey = ms => new Date(ms + TZ_MIN * 60000).toISOString().slice(0, 10);
            const dayStart = k => Date.parse(k + 'T00:00:00+06:00');
            const hash = str => {
                let h = 5381;
                for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
                return h;
            };
            const isObj = o => o && typeof o === 'object' && !Array.isArray(o);
            const num = n => Number.isFinite(n) ? Math.max(0, Math.min(1e6, n)) : 0;
            /* kind "verified": progress comes from records the server can confirm and carries XP.
               kind "local": tracked in this browser only → shown with progress but NEVER grants XP. */
            const POOL = {
                login: {
                    kind: 'verified',
                    icon: 'fa-calendar-check',
                    title: 'Daily check-in',
                    desc: 'Open the app today (recorded by your login streak).',
                    target: 1,
                    xp: 10
                },
                like: {
                    kind: 'verified',
                    icon: 'fa-heart',
                    title: 'Spread the love',
                    desc: 'Like 1 post today.',
                    target: 1,
                    xp: 15
                },
                upload: {
                    kind: 'verified',
                    icon: 'fa-cloud-arrow-up',
                    title: 'Share a mod',
                    desc: 'Submit a new mod for review today.',
                    target: 1,
                    xp: 40
                },
                message: {
                    kind: 'verified',
                    icon: 'fa-comments',
                    title: 'Say hello',
                    desc: 'Send a private message to another creator today.',
                    target: 1,
                    xp: 20
                },
                view3: {
                    kind: 'local',
                    icon: 'fa-eye',
                    title: 'Explorer',
                    desc: 'Open 3 different mods.',
                    target: 3
                },
                search: {
                    kind: 'local',
                    icon: 'fa-magnifying-glass',
                    title: 'Treasure hunter',
                    desc: 'Search for a mod.',
                    target: 1
                },
                ranks: {
                    kind: 'local',
                    icon: 'fa-trophy',
                    title: 'Rank watcher',
                    desc: 'Visit the leaderboard.',
                    target: 1
                },
                tutorials: {
                    kind: 'local',
                    icon: 'fa-graduation-cap',
                    title: 'Learn something',
                    desc: 'Open the tutorials list.',
                    target: 1
                }
            };

            function pickToday(day) {
                const h = hash('bmh-dm:' + day);
                const locals = ['view3', 'search', 'ranks', 'tutorials'];
                const i = (h >>> 1) % 4,
                    step = 1 + ((h >>> 3) % 3);
                return ['login', 'like', (h & 1) ? 'upload' : 'message', locals[i], locals[(i + step) % 4]];
            }
            const lsGet = (k, d) => {
                try {
                    const v = JSON.parse(localStorage.getItem(k));
                    return v == null ? d : v;
                } catch (_) {
                    return d;
                }
            };
            const lsSet = (k, v) => {
                try {
                    localStorage.setItem(k, JSON.stringify(v));
                } catch (_) {}
            };
            const localState = () => {
                const day = dayKey(Date.now());
                const m = lsGet('bmh_missions', null);
                return m && m.day === day && Array.isArray(m.viewed) ? m : {
                    day,
                    viewed: [],
                    searched: false
                };
            };
            const track = key => {
                try {
                    const m = localState();
                    m.nav = m.nav || {};
                    m.nav[key] = true;
                    lsSet('bmh_missions', m);
                } catch (_) {}
            };
            const _navTo = window.navTo;
            if (typeof _navTo === 'function') window.navTo = function(name) {
                if (name === 'leaderboard') track('ranks');
                else if (name === 'tutorialList') track('tutorials');
                return _navTo.apply(this, arguments);
            };

            function localProgress(id) {
                const m = localState();
                if (id === 'view3') return Math.min(3, m.viewed.length);
                if (id === 'search') return m.searched ? 1 : 0;
                return m.nav && m.nav[id] ? 1 : 0;
            }
            const uidNow = () => (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : null;
            const streakOk = day => !!(typeof userProfile !== 'undefined' && userProfile && userProfile.loginStreak && userProfile.loginStreak.lastDay === day);

            /* today's normalised mission state, read from the already-loaded profile (no Firestore read) */
            function msToday() {
                const day = dayKey(Date.now());
                const raw = (typeof userProfile !== 'undefined' && userProfile && isObj(userProfile.missionState)) ? userProfile.missionState : {};
                const same = raw.day === day;
                return {
                    day,
                    claimed: same && isObj(raw.claimed) ? raw.claimed : {},
                    progress: same && isObj(raw.progress) ? raw.progress : {},
                    totalXp: num(raw.totalXp),
                    claims: num(raw.claims)
                };
            }
            /* atomic read-modify-write of users/{uid}.missionState. The mutator edits `st` and returns a value; `false` = nothing to write. */
            async function msWrite(mutator) {
                const uid = uidNow();
                if (!uid || !db) throw new Error('not-signed-in');
                const ref = db.collection('users').doc(uid),
                    day = dayKey(Date.now());
                let out, saved = null;
                await db.runTransaction(async tx => {
                    const snap = await tx.get(ref);
                    if (!snap.exists) throw new Error('no-user-doc');
                    const raw = isObj((snap.data() || {}).missionState) ? snap.data().missionState : {};
                    const same = raw.day === day;
                    const st = {
                        day,
                        claimed: same && isObj(raw.claimed) ? JSON.parse(JSON.stringify(raw.claimed)) : {},
                        progress: same && isObj(raw.progress) ? JSON.parse(JSON.stringify(raw.progress)) : {},
                        totalXp: num(raw.totalXp),
                        claims: num(raw.claims)
                    };
                    out = mutator(st);
                    saved = null;
                    if (out === false) return;
                    tx.update(ref, {
                        missionState: {
                            day: st.day,
                            claimed: st.claimed,
                            progress: st.progress,
                            totalXp: st.totalXp,
                            claims: st.claims,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        }
                    });
                    saved = st;
                });
                if (saved && typeof userProfile !== 'undefined' && userProfile) userProfile.missionState = {
                    day: saved.day,
                    claimed: saved.claimed,
                    progress: saved.progress,
                    totalXp: saved.totalXp,
                    claims: saved.claims
                };
                return out;
            }

            async function verifyFresh(id, day) {
                const uid = uidNow();
                if (!uid || !db) return 0;
                const from = dayStart(day),
                    srv = {
                        source: 'server'
                    };
                if (id === 'login') return streakOk(day) ? 1 : 0;
                if (id === 'like') {
                    /* a like only counts if the post STILL lists this user in likedBy right now (unlike ⇒ not counted) */
                    const ids = (msToday().progress.like || []).filter(x => ID_RE.test(x)).slice(0, 5);
                    let n = 0;
                    for (const pid of ids) {
                        try {
                            const s = await db.collection('posts').doc(pid).get(srv);
                            if (s.exists && (s.data().likedBy || []).includes(uid)) n++;
                        } catch (_) {}
                    }
                    return n;
                }
                if (id === 'upload') {
                    const s = await db.collection('posts').where('authorId', '==', uid).orderBy('createdAt', 'desc').limit(50).get(srv);
                    return s.docs.filter(d => {
                        const x = d.data(),
                            c = x.createdAt;
                        return x.status !== 'rejected' && c && c.toMillis && c.toMillis() >= from;
                    }).length;
                }
                if (id === 'message') {
                    const s = await db.collection('chats').where('participants', 'array-contains', uid).orderBy('updatedAt', 'desc').limit(30).get(srv);
                    return s.docs.filter(d => {
                        const x = d.data(),
                            c = x.updatedAt;
                        return x.lastSenderId === uid && c && c.toMillis && c.toMillis() >= from;
                    }).length;
                }
                return 0;
            }

            /* ── like mission: counted only after a REAL successful like, confirmed by a server read of the post ── */
            async function recordLike(pid) {
                try {
                    const uid = uidNow();
                    if (!uid || !db || !ID_RE.test(String(pid))) return;
                    const s0 = msToday();
                    if (!pickToday(s0.day).includes('like') || s0.claimed.like) return;
                    const arr0 = Array.isArray(s0.progress.like) ? s0.progress.like : [];
                    const snap = await db.collection('posts').doc(pid).get({
                        source: 'server'
                    });
                    const liked = snap.exists && (snap.data().likedBy || []).includes(uid); /* actual like state from the post itself */
                    const known = arr0.includes(pid);
                    if (liked && !known && arr0.length < 5) {
                        await msWrite(st => {
                            const a = Array.isArray(st.progress.like) ? st.progress.like.slice(0, 5) : [];
                            if (a.includes(pid) || a.length >= 5) return false;
                            a.push(pid);
                            st.progress.like = a;
                            return true;
                        });
                    } else if (!liked && known) { /* unliked → this like no longer counts */
                        await msWrite(st => {
                            const a = (Array.isArray(st.progress.like) ? st.progress.like : []).filter(x => x !== pid);
                            if (a.length === (st.progress.like || []).length) return false;
                            st.progress.like = a;
                            return true;
                        });
                    }
                    refreshDmDot();
                    if (activeDm) activeDm.repaint();
                } catch (e) {
                    console.warn('like mission record skipped', e && e.code);
                }
            }
            const _toggleLike = window.toggleLike;
            if (typeof _toggleLike === 'function') window.toggleLike = async function(pid) {
                const r = await _toggleLike.apply(this, arguments);
                recordLike(pid);
                return r;
            };
            const _doubleTap = window.doubleTapLike;
            if (typeof _doubleTap === 'function') window.doubleTapLike = async function(pid) {
                const r = await _doubleTap.apply(this, arguments);
                recordLike(pid);
                return r;
            };

            /* ── level helpers (same formula as the existing Creator Level card) ── */
            const baseXp = st => st.approved * 50 + Math.floor(Math.min(st.downloads, 5000) / 10) + Math.floor(Math.min(st.likes, 2000) / 5);

            function levelInfo(xp) {
                const lvl = Math.floor(Math.sqrt(xp / 50)) + 1,
                    lo = 50 * (lvl - 1) * (lvl - 1),
                    hi = 50 * lvl * lvl;
                return {
                    lvl,
                    lo,
                    hi,
                    pct: Math.max(0, Math.min(100, (xp - lo) / (hi - lo) * 100))
                };
            }

            function refreshLevel(card, bonus) {
                const st = window._bmhProfileStats;
                if (!st || !card) return;
                const xp = baseXp(st) + bonus,
                    L = levelInfo(xp);
                const h = card.querySelector('.bmh-lvl-h'),
                    fi = card.querySelector('.bmh-meter i'),
                    mt = card.querySelector('.bmh-meter'),
                    tx = card.querySelector('.bmh-lvl-t');
                if (h) h.textContent = 'Creator level ' + L.lvl;
                if (fi) fi.style.width = L.pct + '%';
                if (mt) {
                    mt.setAttribute('aria-valuenow', String(xp));
                    mt.setAttribute('aria-valuemin', String(L.lo));
                    mt.setAttribute('aria-valuemax', String(L.hi));
                }
                if (tx) tx.textContent = xp + ' / ' + L.hi + ' points — derived from approved mods, downloads and likes' + (bonus ? ' plus ' + bonus + ' mission XP' : '') + '; it unlocks nothing.';
            }
            const fmtLeft = ms => {
                const t = Math.max(0, Math.floor(ms / 1000)),
                    p = n => String(n).padStart(2, '0');
                return p(Math.floor(t / 3600)) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60);
            };

            /* ── green indicator for the Daily Mission menu option: new day not yet viewed, or a completed reward not yet claimed ── */
            function dmDoneCheap(id, s) {
                if (id === 'login') return streakOk(s.day);
                if (id === 'like') return Array.isArray(s.progress.like) && s.progress.like.length >= 1;
                return num(s.progress[id]) >= POOL[id].target;
            }

            function dmAttention() {
                const uid = uidNow();
                if (!uid || typeof userProfile === 'undefined' || !userProfile) return false;
                const s = msToday();
                if (lsGet('bmh_dm_seen:' + uid, '') !== s.day) return true;
                return pickToday(s.day).some(id => POOL[id].kind === 'verified' && !s.claimed[id] && dmDoneCheap(id, s));
            }

            function refreshDmDot() {
                const d = g('dm-unread-dot');
                if (!d) return;
                d.classList.toggle('hidden', !dmAttention());
                refreshMainDot();
            }
            let activeDm = null;

            function mountMissions(card) {
                const uid = uidNow();
                if (!card || !uid) return;
                const sec = el('section', 'bmh-dm bmh-dm-sec');
                sec.id = 'bmh-dm-section';
                card.__dmSec = sec; /* the profile code inserts it right after the Creator Level card */
                const head = el('button', 'bmh-dm-toggle');
                head.type = 'button';
                head.setAttribute('aria-expanded', 'true');
                head.setAttribute('aria-controls', 'bmh-dm-body');
                const body = el('div', 'bmh-dm-body');
                body.id = 'bmh-dm-body';
                sec.append(head, body);
                let day = dayKey(Date.now()),
                    prog = {},
                    timerEl = null,
                    busy = null,
                    iv = null,
                    denied = false,
                    cacheMsgAt = 0,
                    open = true;
                refreshLevel(card, msToday().totalXp);

                function setOpen(v) {
                    open = !!v;
                    head.setAttribute('aria-expanded', open ? 'true' : 'false');
                    body.hidden = !open;
                    sec.classList.toggle('collapsed', !open);
                    if (open) markSeen();
                }
                sec.__open = () => setOpen(true);
                head.onclick = () => setOpen(!open);

                function markSeen() {
                    lsSet('bmh_dm_seen:' + uid, dayKey(Date.now()));
                    refreshDmDot();
                }
                const levelCard = () => document.querySelector('#profile-content .bmh-prog') || card;

                async function compute() {
                    const s = msToday(),
                        ids = pickToday(day);
                    for (const id of ids) {
                        const def = POOL[id];
                        if (def.kind === 'local') prog[id] = localProgress(id);
                        else if (id === 'login') prog[id] = streakOk(day) ? 1 : 0;
                        else if (id === 'like') prog[id] = Math.min(1, (Array.isArray(s.progress.like) ? s.progress.like.length : 0));
                        else prog[id] = num(s.progress[id]);
                    }
                    /* upload / message: confirm from stored records, then keep the result so a later reply can't undo it */
                    const learned = {};
                    if (ids.includes('upload') && !prog.upload) {
                        const n = window._bmhProfileStats && typeof window._bmhProfileStats.todayUploads === 'number' ? window._bmhProfileStats.todayUploads : 0;
                        if (n >= 1) learned.upload = 1;
                    }
                    if (ids.includes('message') && !prog.message && Date.now() - cacheMsgAt > 60000) {
                        cacheMsgAt = Date.now();
                        try {
                            if (await verifyFresh('message', day) >= 1) learned.message = 1;
                        } catch (_) {}
                    }
                    const keys = Object.keys(learned);
                    if (keys.length && !denied) {
                        try {
                            await msWrite(st => {
                                keys.forEach(k => {
                                    st.progress[k] = 1;
                                });
                                return true;
                            });
                            keys.forEach(k => {
                                prog[k] = 1;
                            });
                        } catch (e) {
                            if (e && e.code === 'permission-denied') denied = true;
                        }
                    }
                }

                function paint() {
                    const s = msToday(),
                        ids = pickToday(day);
                    const doneN = ids.filter(id => (prog[id] || 0) >= POOL[id].target).length;
                    const ready = ids.filter(id => POOL[id].kind === 'verified' && !s.claimed[id] && (prog[id] || 0) >= POOL[id].target).length;
                    head.textContent = '';
                    const ic = el('span', 'bmh-dm-hic');
                    ic.innerHTML = '<i class="fas fa-bolt" aria-hidden="true"></i>';
                    const tx = el('span', 'bmh-dm-htx');
                    tx.appendChild(el('b', '', 'Daily Mission'));
                    tx.appendChild(el('small', '', doneN + ' / ' + ids.length + ' done' + (ready ? ' · ' + ready + ' ready to claim' : '')));
                    const chev = el('span', 'bmh-dm-chev');
                    chev.innerHTML = '<i class="fas fa-chevron-down" aria-hidden="true"></i>';
                    head.append(ic, tx);
                    if (ready) {
                        const gd = el('span', 'bmh-dm-gdot');
                        gd.setAttribute('aria-label', 'Reward ready');
                        head.appendChild(gd);
                    }
                    head.appendChild(chev);
                    body.textContent = '';
                    const hd = el('div', 'bmh-dm-hd');
                    hd.appendChild(el('span', 'bmh-dm-sub', 'Resets every day at midnight (Bangladesh time)'));
                    timerEl = el('span', 'bmh-dm-timer');
                    timerEl.setAttribute('role', 'timer');
                    timerEl.setAttribute('aria-label', 'Time until missions reset, Bangladesh time');
                    hd.appendChild(timerEl);
                    body.appendChild(hd);
                    tick();
                    ids.forEach(id => {
                        const def = POOL[id],
                            n = Math.min(prog[id] || 0, def.target),
                            done = n >= def.target,
                            claimed = !!s.claimed[id];
                        const row = el('div', 'bmh-dm-row' + (done ? ' done' : '') + (claimed ? ' claimed' : ''));
                        row.dataset.mission = id;
                        const mic = el('div', 'bmh-dm-ic');
                        mic.innerHTML = '<i class="fas ' + def.icon + '" aria-hidden="true"></i>';
                        const bd = el('div', 'bmh-dm-bd');
                        bd.appendChild(el('div', 'bmh-dm-t', def.title));
                        bd.appendChild(el('div', 'bmh-dm-d', def.desc));
                        const bar = el('div', 'bmh-dm-bar'),
                            fi = el('i');
                        fi.style.width = Math.round(n / def.target * 100) + '%';
                        bar.setAttribute('role', 'progressbar');
                        bar.setAttribute('aria-valuemin', '0');
                        bar.setAttribute('aria-valuemax', String(def.target));
                        bar.setAttribute('aria-valuenow', String(n));
                        bar.setAttribute('aria-label', def.title);
                        bar.appendChild(fi);
                        bd.appendChild(bar);
                        bd.appendChild(el('div', 'bmh-dm-pr', n + ' / ' + def.target + ' · ' + (claimed ? 'claimed' : done ? 'completed' : 'in progress')));
                        const side = el('div', 'bmh-dm-side');
                        if (def.kind === 'verified') {
                            side.appendChild(el('span', 'bmh-dm-rw', '+' + def.xp + ' XP'));
                            if (claimed) side.appendChild(el('span', 'bmh-dm-ok', '✔ Claimed'));
                            else {
                                const b = el('button', 'bmh-dm-btn', busy === id ? 'Claiming…' : done ? 'Claim' : 'Locked');
                                b.type = 'button';
                                b.dataset.claim = id;
                                b.disabled = !done || !!busy;
                                if (busy === id) b.classList.add('loading');
                                b.addEventListener('click', () => claim(id));
                                side.appendChild(b);
                            }
                        } else {
                            side.appendChild(el('span', 'bmh-dm-rw dev', 'No XP'));
                            if (done) side.appendChild(el('span', 'bmh-dm-ok', '✔ Done'));
                        }
                        row.append(mic, bd, side);
                        body.appendChild(row);
                    });
                    body.appendChild(el('div', 'bmh-dm-note', denied ?
                        'Your progress could not be saved because Firestore rules block users/{uid}.missionState. Allow the signed-in user to update that field to enable rewards.' :
                        'XP is given only for verified missions (check-in, likes, uploads, messages). “No XP” missions are tracked on this device and are just for fun.'));
                    body.hidden = !open;
                    refreshDmDot();
                }

                let offTicks = 0;

                function tick() {
                    if (!sec.isConnected) {
                        /* the profile code inserts the section right after mount, so give it a moment before treating it as gone */
                        if (++offTicks < 5 && !sec.__wasIn) return;
                        clearInterval(iv);
                        if (activeDm && activeDm.sec === sec) activeDm = null;
                        return;
                    }
                    sec.__wasIn = true;
                    offTicks = 0;
                    const now = Date.now();
                    if (dayKey(now) !== day) {
                        clearInterval(iv);
                        day = dayKey(now);
                        run();
                        return;
                    }
                    if (timerEl) timerEl.textContent = 'Resets in ' + fmtLeft(dayStart(day) + 86400000 - now);
                }
                async function claim(id) {
                    const def = POOL[id];
                    if (!def || def.kind !== 'verified' || busy) return;
                    if (msToday().claimed[id]) {
                        paint();
                        return;
                    }
                    busy = id;
                    paint();
                    try {
                        if (dayKey(Date.now()) !== day) {
                            day = dayKey(Date.now());
                            await run();
                            toast('A new day started — missions were refreshed.', 'info');
                            return;
                        }
                        if (!pickToday(day).includes(id)) return;
                        if (!navigator.onLine) {
                            toast('You are offline — reconnect to claim.', 'error');
                            return;
                        }
                        if (!streakOk(day)) {
                            toast('Please reload the app so today’s check-in is recorded, then claim again.', 'warn');
                            return;
                        }
                        let n = 0;
                        try {
                            n = id === 'upload' || id === 'message' ? Math.max(await verifyFresh(id, day), num(msToday().progress[id])) : await verifyFresh(id, day);
                        } catch (e) {
                            toast('Could not verify this mission right now. Please try again.', 'error');
                            return;
                        }
                        if (n < def.target) {
                            prog[id] = n;
                            if (id === 'like') {
                                try {
                                    await msWrite(st => {
                                        st.progress.like = [];
                                        return true;
                                    });
                                } catch (_) {}
                            }
                            toast(id === 'like' ? 'Your like is no longer active — like a post again to complete this mission.' : 'This mission is not completed yet.', 'info');
                            return;
                        }
                        const res = await msWrite(st => {
                            if (st.claimed[id]) return 'already';
                            st.claimed[id] = {
                                xp: def.xp,
                                at: Date.now()
                            };
                            st.totalXp = num(st.totalXp + def.xp);
                            st.claims = num(st.claims + 1);
                            return 'ok';
                        });
                        if (res === 'already') toast('This reward was already claimed today.', 'info');
                        else {
                            refreshLevel(levelCard(), msToday().totalXp);
                            toast('+' + def.xp + ' XP claimed! ❄', 'success');
                        }
                    } catch (e) {
                        console.warn('claim failed', e);
                        if (e && e.code === 'permission-denied') {
                            denied = true;
                            toast('Could not save your claim: Firestore rules do not allow updating missionState.', 'error');
                        } else toast('Claim failed — please try again.', 'error');
                    } finally {
                        busy = null;
                        paint();
                    }
                }
                async function run() {
                    day = dayKey(Date.now());
                    paint();
                    await compute();
                    paint();
                    clearInterval(iv);
                    iv = setInterval(tick, 1000);
                }
                activeDm = {
                    sec,
                    repaint: () => {
                        compute().then(paint);
                        paint();
                    }
                };
                setOpen(true);
                run();
            }
            window.bmhMissionsMount = mountMissions;
            /* once the login streak has been written, repaint the profile + indicator so "Daily check-in" turns complete */
            const _il = window.initLoginStreak;
            if (typeof _il === 'function') window.initLoginStreak = async function() {
                const r = await _il.apply(this, arguments);
                try {
                    refreshDmDot();
                    const pv = g('profile-view');
                    if (activeDm && activeDm.sec.isConnected) activeDm.repaint();
                } catch (_) {}
                return r;
            };
            setInterval(() => {
                try {
                    refreshDmDot();
                } catch (_) {}
            }, 30000);

            /* ───────────── 6 · Creator Level on every public profile (derived from the profile owner's own stats) ───────────── */
            window.bmhRenderPublicLevel = function(root, u, stats) {
                try {
                    if (!root || !u) return;
                    const old = root.querySelector('.bmh-publvl');
                    if (old) old.remove();
                    const st = {
                        approved: num(stats && stats.approved),
                        likes: num(stats && stats.likes),
                        downloads: num(stats && stats.downloads)
                    };
                    const bonus = isObj(u.missionState) ? num(u.missionState.totalXp) : 0;
                    const xp = baseXp(st) + bonus,
                        L = levelInfo(xp);
                    const card = el('section', 'bmh-publvl');
                    card.setAttribute('aria-label', 'Creator level');
                    const badge = el('div', 'bmh-publvl-badge');
                    badge.appendChild(el('small', '', 'LEVEL'));
                    badge.appendChild(el('b', '', String(L.lvl)));
                    const bd = el('div', 'bmh-publvl-bd');
                    const t = el('div', 'bmh-publvl-t');
                    t.innerHTML = '<i class="fas fa-snowflake" aria-hidden="true"></i> ';
                    t.appendChild(document.createTextNode('Creator Level'));
                    const bar = el('div', 'bmh-publvl-bar'),
                        fi = el('i');
                    fi.style.width = L.pct + '%';
                    bar.setAttribute('role', 'progressbar');
                    bar.setAttribute('aria-label', 'Creator level progress');
                    bar.setAttribute('aria-valuemin', String(L.lo));
                    bar.setAttribute('aria-valuemax', String(L.hi));
                    bar.setAttribute('aria-valuenow', String(xp));
                    bar.appendChild(fi);
                    const meta = el('div', 'bmh-publvl-m');
                    meta.appendChild(el('span', '', xp + ' XP'));
                    meta.appendChild(el('span', '', (L.hi - xp) + ' XP to level ' + (L.lvl + 1)));
                    bd.append(t, bar, meta);
                    card.append(badge, bd);
                    const hero = root.querySelector('.user-hero');
                    if (hero) hero.after(card);
                    else root.prepend(card);
                } catch (e) {
                    console.warn('public level skipped', e);
                }
            };

            /* ───────────── 4 · block the F2 key (cannot protect against dev tools — browsers/menus expose those separately) ───────────── */
            window.addEventListener('keydown', e => {
                if (e.key === 'F2' || e.code === 'F2' || e.keyCode === 113) {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }, true);

            /* ───────────── 9 · desktop tooltips (replace native title on hover-capable wide screens) ───────────── */
            const mqD = window.matchMedia ? window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)') : {
                matches: false
            };

            function tips() {
                if (!mqD.matches) return;
                document.querySelectorAll('#topbar [title], .page-hdr [title]').forEach(b => {
                    const t = b.getAttribute('title');
                    if (!t) return;
                    if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', t);
                    b.setAttribute('data-tip', t);
                    b.removeAttribute('title');
                });
            }

            function boot() {
                initFab();
                initProfileSync();
                tips();
                if (mqD.addEventListener) mqD.addEventListener('change', tips);
                new MutationObserver(() => {
                    if (mqD.matches) tips();
                }).observe(g('topbar') || document.body, {
                    subtree: true,
                    childList: true
                });
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        })();
    