/* Migrated verbatim from inline <script> (original index.html line 13691). Classic script: shares global scope with the other legacy scripts. */
        /* ═══════════════════════════════════
           FIREBASE CONFIG 
        ═══════════════════════════════════ */
        const FB = {
            apiKey: "AIzaSyCTxSS7k6R3aA3kWR6r6YUWzrNkahjptwQ",
            authDomain: "bussid-mods-hub.firebaseapp.com",
            projectId: "bussid-mods-hub",
            storageBucket: "bussid-mods-hub.firebasestorage.app",
            messagingSenderId: "235067322832",
            appId: "1:235067322832:web:2bbcf9f37c92487e32c9d5",
            measurementId: "G-7BCMQMMN58"
        };
        const IMGBB = "ae035fee1535172e50" + "bab0ad8d417031";

        /* ═══════════════════════════════════
           PUSH NOTIFICATIONS (feature 11 — Firebase Cloud Messaging)
           This handles the CLIENT side fully: asking permission, getting
           an FCM token, and saving it to the user's profile. Actually
           SENDING a push (so it arrives even with the app fully closed)
           requires a small server-side piece — see the companion
           functions/index.js file and the setup notes in the summary.
        ═══════════════════════════════════ */
        // Get this from Firebase Console → Project Settings → Cloud Messaging →
        // Web Push certificates → "Generate key pair". Paste the key here.
        const FCM_VAPID_KEY = "PASTE_YOUR_VAPID_PUBLIC_KEY_HERE";
        let _fcmMessaging = null;

        function _pushSupported() {
            return 'serviceWorker' in navigator && 'PushManager' in window && !!firebase.messaging && firebase.messaging.isSupported && firebase.messaging.isSupported();
        }

        async function initPushMessaging() {
            if (!_pushSupported()) return;
            try {
                if (!firebase.apps.length) return;
                _fcmMessaging = firebase.messaging();
                // Foreground messages (app open right now) — show as an in-app toast
                // instead of a native OS notification, matching normal web app behavior.
                _fcmMessaging.onMessage(payload => {
                    const title = payload.notification?.title || payload.data?.title || 'New notification';
                    const body = payload.notification?.body || payload.data?.body || '';
                    showToast(`🔔 ${title}${body?' — '+body:''}`, 'info');
                    playPopSound();
                });
            } catch (e) {
                console.warn('FCM init failed', e);
            }
        }

        function pushNotificationStatus() {
            if (!_pushSupported()) return 'unsupported';
            return Notification.permission; // 'default' | 'granted' | 'denied'
        }

        async function enablePushNotifications() {
            if (!currentUser) {
                promptGuestLogin('Push Notification চালু করতে লগইন করুন');
                return;
            }
            if (!_pushSupported()) {
                showToast('এই ব্রাউজার Push Notification সাপোর্ট করে না', 'error');
                return;
            }
            if (FCM_VAPID_KEY.startsWith('PASTE_')) {
                showToast('Push Notifications এখনো সেটআপ করা হয়নি (VAPID key মিসিং) — অ্যাডমিনকে জানান', 'warn');
                return;
            }
            try {
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') {
                    showToast('নোটিফিকেশন পারমিশন দেওয়া হয়নি', 'warn');
                    _refreshPushToggleUI();
                    return;
                }
                const reg = await navigator.serviceWorker.ready;
                const token = await _fcmMessaging.getToken({
                    vapidKey: FCM_VAPID_KEY,
                    serviceWorkerRegistration: reg
                });
                if (!token) throw new Error('Could not get an FCM token');
                await db.collection('users').doc(currentUser.uid).update({
                    fcmTokens: firebase.firestore.FieldValue.arrayUnion(token)
                });
                showToast('Push Notification চালু হয়েছে ✅', 'success');
                _refreshPushToggleUI();
            } catch (e) {
                console.error(e);
                showToast('Push Notification চালু করা যায়নি: ' + e.message, 'error');
            }
        }

        async function disablePushNotifications() {
            if (!currentUser || !_fcmMessaging) return;
            try {
                const reg = await navigator.serviceWorker.ready;
                const token = await _fcmMessaging.getToken({
                    vapidKey: FCM_VAPID_KEY,
                    serviceWorkerRegistration: reg
                }).catch(() => null);
                if (token) {
                    await db.collection('users').doc(currentUser.uid).update({
                        fcmTokens: firebase.firestore.FieldValue.arrayRemove(token)
                    });
                    await _fcmMessaging.deleteToken();
                }
                showToast('Push Notification বন্ধ করা হয়েছে', 'info');
                _refreshPushToggleUI();
            } catch (e) {
                showToast('Failed: ' + e.message, 'error');
            }
        }

        function _refreshPushToggleUI() {
            const row = $('push-notif-toggle-row');
            if (!row) return;
            const status = pushNotificationStatus();
            const label = $('push-notif-status-label');
            const toggle = $('push-notif-toggle');
            if (status === 'unsupported') {
                row.classList.add('hidden');
                return;
            }
            row.classList.remove('hidden');
            if (label) label.textContent = status === 'granted' ? 'চালু আছে' : status === 'denied' ? 'ব্রাউজার থেকে ব্লক করা' : 'বন্ধ আছে';
            if (toggle) toggle.checked = status === 'granted';
        }

        function togglePushNotifications(checked) {
            if (checked) enablePushNotifications();
            else disablePushNotifications();
        }

        /* ═══════════════════════════════════
           FILE PASSWORD ENCRYPTION (AES-256-GCM)
           Uploaders' file passwords are encrypted before being stored in
           Firestore, so the raw database (backups, exports, anyone with
           read access to the console) never holds them in plain text.
           They're decrypted client-side wherever the app legitimately
           needs to show them (post detail page, admin review).
           Note: since this is a static front-end app with no private
           server-side secret store, the key material lives in this file
           like the ImgBB key above — this protects the data at rest in
           the database, not against someone who fully reverse-engineers
           the client app itself.
        ═══════════════════════════════════ */
        const _FP_KEY_MATERIAL = "bmh-" + "file-pass-" + "v1-" + "9f3c7a1e";
        let _fpCryptoKey = null;

        async function _getFpKey() {
            if (_fpCryptoKey) return _fpCryptoKey;
            const enc = new TextEncoder().encode(_FP_KEY_MATERIAL);
            const hash = await crypto.subtle.digest('SHA-256', enc);
            _fpCryptoKey = await crypto.subtle.importKey('raw', hash, {
                name: 'AES-GCM'
            }, false, ['encrypt', 'decrypt']);
            return _fpCryptoKey;
        }

        function _bufToB64(buf) {
            return btoa(String.fromCharCode(...new Uint8Array(buf)));
        }

        function _b64ToBuf(b64) {
            return Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        }

        async function encryptFilePassword(plainText) {
            if (!plainText) return null;
            try {
                const key = await _getFpKey();
                const iv = crypto.getRandomValues(new Uint8Array(12));
                const ct = await crypto.subtle.encrypt({
                    name: 'AES-GCM',
                    iv
                }, key, new TextEncoder().encode(plainText));
                return {
                    iv: _bufToB64(iv),
                    ct: _bufToB64(ct)
                };
            } catch (e) {
                console.warn('Encryption failed, storing unencrypted as fallback', e);
                return null;
            }
        }

        async function decryptFilePassword(encObj) {
            if (!encObj || !encObj.iv || !encObj.ct) return '';
            try {
                const key = await _getFpKey();
                const iv = _b64ToBuf(encObj.iv);
                const ctBuf = _b64ToBuf(encObj.ct);
                const plainBuf = await crypto.subtle.decrypt({
                    name: 'AES-GCM',
                    iv
                }, key, ctBuf);
                return new TextDecoder().decode(plainBuf);
            } catch (e) {
                console.warn('Decryption failed', e);
                return '';
            }
        }

        /* Reads whichever password field a post has (new encrypted format,
           or the older plain-text field for posts saved before this
           system existed) and returns the plain text. */
        async function resolveFilePassword(p) {
            if (p.filePasswordEnc) return await decryptFilePassword(p.filePasswordEnc);
            if (p.filePassword) return p.filePassword; // legacy plain-text posts
            return '';
        }

        /* Accounts created before this date belong to the "old" data
           center and cannot be messaged from the new system (feature: legacy
           account messaging restriction). Their posts remain untouched. */
        const NEW_DATACENTER_CUTOFF = new Date('2026-08-25T00:00:00');

        function _isLegacyAccount(joinDate) {
            if (!joinDate) return true; // no join date at all → treat as legacy
            const ms = joinDate.toMillis ? joinDate.toMillis() : new Date(joinDate).getTime();
            return ms < NEW_DATACENTER_CUTOFF.getTime();
        }

        /* Given an "authors" map keyed by uid (as built by the leaderboard /
           Hall of Fame aggregation code), removes any author whose account
           predates the new data-center cutoff, or whose account no longer
           exists at all (e.g. permanently deleted) — feature 10: legacy
           accounts don't appear on any leaderboard. */
        async function _filterOutLegacyAuthors(authorsMap) {
            const ids = Object.keys(authorsMap);
            if (!ids.length) return authorsMap;
            const legacySet = new Set();
            for (let i = 0; i < ids.length; i += 30) {
                const chunk = ids.slice(i, i + 30);
                try {
                    const snap = await db.collection('users').where(firebase.firestore.FieldPath.documentId(), 'in', chunk).get();
                    const foundIds = new Set();
                    snap.forEach(d => {
                        foundIds.add(d.id);
                        if (_isLegacyAccount(d.data().joinDate)) legacySet.add(d.id);
                    });
                    chunk.forEach(id => {
                        if (!foundIds.has(id)) legacySet.add(id); // account no longer exists
                    });
                } catch (e) {
                    console.warn('Legacy author filter chunk failed', e);
                }
            }
            const filtered = {};
            Object.keys(authorsMap).forEach(id => {
                if (!legacySet.has(id)) filtered[id] = authorsMap[id];
            });
            return filtered;
        }

        /* ═══════════════════════════════════
           POPUP NOTICE CHECKER
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           POPUP NOTICE & SPECIAL EVENTS
        ═══════════════════════════════════ */
        async function checkSpecialPopups() {
            if (!currentUser) return false;

            // ১. নতুন একাউন্টে লগইন (Welcome Message)
            if (!localStorage.getItem('welcome_shown_' + currentUser.uid)) {
                $('notice-title').innerHTML = '🎉 স্বাগতম!';
                $('notice-msg').textContent = 'Bussid Mods Hub-এ আপনাকে স্বাগতম। চমৎকার সব মোড ডাউনলোড করুন এবং আপনার নিজের মোড শেয়ার করুন!';
                $('notice-action-btn').classList.add('hidden');
                $('notice-modal').classList.remove('hidden');
                localStorage.setItem('welcome_shown_' + currentUser.uid, 'true');
                return true;
            }

            // ২. লিডারবোর্ড পপ-আপ (শুক্রবার হলে চেক করবে)
            const today = new Date();
            if (today.getDay() === 5) { // 5 মানে শুক্রবার 
                const weekKey = 'lb_popup_' + today.getFullYear() + '_' + Math.ceil(today.getDate() / 7);
                if (!localStorage.getItem(weekKey + '_' + currentUser.uid)) {
                    try {
                        const wa = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                        const snap = await db.collection('posts').where('status', '==', 'approved').where('createdAt', '>=', firebase.firestore.Timestamp.fromDate(wa)).get();
                        const authors = {};
                        snap.forEach(d => {
                            const p = d.data();
                            if (p.authorId) {
                                authors[p.authorId] = (authors[p.authorId] || 0) + ((p.downloads || 0) * 2) + (p.likes || 0);
                            }
                        });
                        const sorted = Object.entries(authors).sort((a, b) => b[1] - a[1]).slice(0, 10);
                        const myRank = sorted.findIndex(x => x[0] === currentUser.uid);

                        // টপ ১০-এ থাকলে পপ-আপ দেখাবে
                        if (myRank !== -1) {
                            $('notice-title').innerHTML = '🏆 লিডারবোর্ড আপডেট!';
                            $('notice-msg').textContent = `অভিনন্দন! এই সপ্তাহে আপনি লিডারবোর্ডে #${myRank + 1} পজিশনে আছেন! আপনার পয়েন্ট: ${sorted[myRank][1]}`;
                            const btn = $('notice-action-btn');
                            btn.href = '#';
                            btn.textContent = 'লিডারবোর্ড দেখুন';
                            btn.onclick = (e) => {
                                e.preventDefault();
                                navTo('leaderboard');
                                $('notice-modal').classList.add('hidden');
                            };
                            btn.classList.remove('hidden');
                            $('notice-modal').classList.remove('hidden');
                            localStorage.setItem(weekKey + '_' + currentUser.uid, 'true');
                            return true;
                        }
                    } catch (e) {}
                }
            }
            return false;
        }

        async function checkLatestNotice() {
            if (!currentUser) return;

            // আগে স্পেশাল পপ-আপ (Welcome/Leaderboard) চেক করবে
            const specialShown = await checkSpecialPopups();
            if (specialShown) return; // স্পেশাল পপ-আপ দেখালে সাধারণ নোটিশ আপাতত দেখাবে না

            try {
                // ১. প্রথমে এডমিনের গ্লোবাল/স্পেশাল ব্রডকাস্ট নোটিশ চেক করা হচ্ছে
                const snap = await db.collection('notifications')
                    .where('userId', '==', currentUser.uid)
                    .orderBy('createdAt', 'desc')
                    .limit(1).get();

                if (!snap.empty) {
                    const doc = snap.docs[0];
                    const n = doc.data();
                    if (n.target === 'all' || n.isPopup === true) {
                        const lastSeen = localStorage.getItem('last_popup_id');
                        if (lastSeen !== doc.id) {
                            showBigNoticePopup(n, 'admin');
                            localStorage.setItem('last_popup_id', doc.id);
                            return; // এডমিন ব্রডকাস্ট দেখানো হলে এই সাইকেলে আর কিছু দেখানো হবে না
                        }
                    }
                }

                // ২. এডমিন ব্রডকাস্ট না থাকলে — নিজের সাম্প্রতিক পার্সোনাল অ্যাকশন নোটিফিকেশন
                //    (পোস্ট এপ্রুভ/রিজেক্ট, লাইক, রি-আপলোড রিকোয়েস্ট) বড় পপ-আপ আকারে দেখানো হয়
                const actionTypes = ['approved', 'rejected', 'like', 'reupload_request'];
                const snap2 = await db.collection('notifications')
                    .where('userId', '==', currentUser.uid)
                    .where('read', '==', false)
                    .orderBy('createdAt', 'desc')
                    .limit(8).get();
                if (snap2.empty) return;
                const actionDoc = snap2.docs.find(d => actionTypes.includes(d.data().type));
                if (!actionDoc) return;
                const lastSeenAction = localStorage.getItem('last_action_popup_id');
                if (lastSeenAction === actionDoc.id) return;
                showBigNoticePopup(actionDoc.data(), 'action');
                localStorage.setItem('last_action_popup_id', actionDoc.id);
            } catch (e) {
                console.warn('Notice popup failed:', e);
            }
        }

        /* বড় সেন্টার পপ-আপ (অ্যাডমিন ব্রডকাস্ট বা পার্সোনাল অ্যাকশন নোটিফিকেশন — অ্যাপ ফ্রেশ ওপেন করলে দেখা যায়) */
        function showBigNoticePopup(n, kind) {
            const iconMap = {
                approved: 'fa-check-circle',
                rejected: 'fa-times-circle',
                like: 'fa-heart',
                reupload_request: 'fa-image',
                admin: 'fa-bullhorn'
            };
            const bgMap = {
                approved: 'rgba(5,150,105,.12)',
                rejected: 'rgba(220,38,38,.12)',
                like: 'rgba(220,38,38,.12)',
                reupload_request: 'rgba(217,119,6,.12)',
                admin: 'var(--accent-light)'
            };
            const colorMap = {
                approved: 'var(--success)',
                rejected: 'var(--danger)',
                like: 'var(--danger)',
                reupload_request: '#d97706',
                admin: 'var(--accent)'
            };
            const type = kind === 'admin' ? 'admin' : (n.type || 'system');
            const iconWrap = $('notice-icon-wrap');
            const iconEl = $('notice-icon');
            if (iconWrap && iconEl) {
                iconEl.className = `fas ${iconMap[type]||'fa-bell'}`;
                iconWrap.style.background = bgMap[type] || 'var(--accent-light)';
                iconWrap.style.color = colorMap[type] || 'var(--accent)';
            }
            $('notice-title').innerHTML = n.title || 'Notification';
            $('notice-msg').textContent = n.message || '';

            const actionBtn = $('notice-action-btn');
            actionBtn.onclick = null;
            if (n.btnText && n.btnLink) {
                actionBtn.textContent = n.btnText;
                actionBtn.href = n.btnLink;
                actionBtn.target = '_blank';
                actionBtn.classList.remove('hidden');
            } else if (type === 'reupload_request' && n.postId) {
                actionBtn.textContent = 'Re-upload Now';
                actionBtn.href = '#';
                actionBtn.removeAttribute('target');
                actionBtn.onclick = (e) => {
                    e.preventDefault();
                    $('notice-modal').classList.add('hidden');
                    openEditPost(n.postId)
                };
                actionBtn.classList.remove('hidden');
            } else if ((type === 'like' || type === 'approved') && n.postId) {
                actionBtn.textContent = 'View Post';
                actionBtn.href = '#';
                actionBtn.removeAttribute('target');
                actionBtn.onclick = (e) => {
                    e.preventDefault();
                    $('notice-modal').classList.add('hidden');
                    openPost(n.postId)
                };
                actionBtn.classList.remove('hidden');
            } else {
                actionBtn.classList.add('hidden');
            }
            $('notice-modal').classList.remove('hidden');
        }

        /* ═══════════════════════════════════
           STATE
        ═══════════════════════════════════ */
        let db, auth, currentUser = null,
            userProfile = null;
        let unsubNotif = null,
            unsubChat = null,
            viewHistory = [],
            scrollMemory = {},
            currentCat = 'All',
            lbType = 'weekly';
        let searchTimer = null,
            confirmResolve = null,
            currentSort = 'newest',
            currentPostId = null;
        let currentChatId = null,
            currentChatOther = null,
            lbImgs = [],
            lbIdx = 0;
        let recentSearches = JSON.parse(localStorage.getItem('bmh-rs') || '[]');
        let searchCat = 'All',
            searchSort = 'newest',
            _searchPostsCache = null,
            _lastSearchQuery = '';
        let featuredPostIds = []; // Featured এ থাকা পোস্টের আইডিগুলো এখানে সেভ থাকবে
        const $ = id => document.getElementById(id);

        /* ডিভাইস আইডি — কোডে ব্যবহার হচ্ছিল কিন্তু ফাংশনটি ডিফাইন করা ছিল না (ReferenceError) */
        function getDeviceId() {
            const KEY = 'bmh_device_id';
            const gen = () => 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
            try {
                let id = localStorage.getItem(KEY);
                if (!id) {
                    id = gen();
                    localStorage.setItem(KEY, id);
                }
                return id;
            } catch (_) {
                if (!window._tmpDeviceId) window._tmpDeviceId = gen();
                return window._tmpDeviceId;
            }
        }

        /* স্ক্রল/ইনপুট ইভেন্ট প্রতি ফ্রেমে সর্বোচ্চ একবার চালানোর জন্য */
        function rafThrottle(fn) {
            let pending = false;
            return function(...a) {
                if (pending) return;
                pending = true;
                requestAnimationFrame(() => {
                    pending = false;
                    fn.apply(this, a);
                });
            };
        }

        /* পুরোনো পোস্টে `description`, নতুন পোস্টে `desc` — দুটোই সাপোর্ট করবে */
        const postDesc = p => (p && (p.description ?? p.desc)) || '';

        /* ═══════════════════════════════════
           NEW FEATURE STATE (maintenance / chat seen / etc.)
        ═══════════════════════════════════ */
        let unsubMaintenance = null,
            isMaintenanceOn = false,
            maintenanceEndsAtMs = null,
            maintenanceCountdownInterval = null;
        /* AI Reply মাস্টার সুইচ — অ্যাডমিন সেটিংস থেকে অন না করা পর্যন্ত এটি false-ই থাকবে,
           এবং কোনো ইউজারকে AI রিপ্লাই দেওয়া হবে না (config/app ডকুমেন্ট থেকে লাইভ সিঙ্ক হয়) */
        let isAiReplyEnabled = false;
        /* গেস্ট (লগইন-বিহীন) ইউজার শুধুমাত্র এই ভিউগুলোতে যেতে পারবে — বাকি সব জায়গায়
           যাওয়ার চেষ্টা করলে লগইন প্রম্পট দেখানো হবে (navTo() দেখুন) */
        const GUEST_ALLOWED_VIEWS = ['home', 'detail'];
        let unsubChatDoc = null,
            currentChatOtherSeenAt = null,
            lastMsgDocsCache = [];
        let _isAdminUser = () => !!(userProfile && (userProfile.role === 'admin' || userProfile.badge === 'admin'));

        /* ═══════════════════════════════════
           BAD-WORD AUTO CENSOR FILTER (feature 2)
        ═══════════════════════════════════ */
        const BAD_WORDS = [
            // English
            'fuck', 'fucking', 'fucker', 'shit', 'bullshit', 'bitch', 'bastard', 'asshole', 'ass', 'dick',
            'pussy', 'cunt', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'retard', 'rape', 'porn', 'sex',
            'cock', 'dumbass', 'motherfucker', 'wanker', 'prick',
            // Bangla / Banglish common slurs & abuses (kept mild-representative; extend as needed)
            'choda', 'chodar', 'choda', 'choti', 'magi', 'magir', 'khanki', 'khankir', 'madarchod', 'madarchood',
            'baal', 'baler', 'harami', 'haramzada', 'harami', 'shala', 'shalar', 'kutta', 'kuttar', 'chuda',
            'chudi', 'lund', 'gud', 'guder', 'boka', 'gandu', 'gandmara', 'chagol', 'kutti'
        ].filter((v, i, a) => v && a.indexOf(v) === i);

        function censorText(str) {
            if (!str) return str;
            let out = String(str);
            BAD_WORDS.forEach(w => {
                if (!w || w.length < 2) return;
                try {
                    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
                    out = out.replace(re, m => m[0] + '*'.repeat(Math.max(1, m.length - 1)));
                } catch (e) {}
            });
            return out;
        }

        /* Returns a lowercase rank key ('admin'|'legend'|'veteran'|'regular'|'rookie'|'newbie') used for avatar frames */
        function badgeKeyOf(role, badgeStr) {
            if (role === 'admin' || badgeStr === 'admin') return 'admin';
            return badgeStr || 'newbie';
        }
        /* Same, but derived from a stored "b-xxx" class string (used on posts/leaderboard snapshots) */
        function badgeKeyFromClass(cls) {
            if (!cls) return 'newbie';
            return String(cls).replace(/^b-/, '');
        }

        /* ═══════════════════════════════════
           SOUND EFFECTS (feature 1)
        ═══════════════════════════════════ */
        let _audioCtx = null;

        function _getAudioCtx() {
            if (!_audioCtx) {
                try {
                    _audioCtx = new(window.AudioContext || window.webkitAudioContext)();
                } catch (e) {
                    return null
                }
            }
            if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});
            return _audioCtx;
        }

        function playPopSound() {
            try {
                const ctx = _getAudioCtx();
                if (!ctx) return;
                const t0 = ctx.currentTime;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(720, t0);
                osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.09);
                gain.gain.setValueAtTime(0.0001, t0);
                gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.012);
                gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t0);
                osc.stop(t0 + 0.14);
            } catch (e) {}
        }

        function playNotifSound() {
            try {
                const ctx = _getAudioCtx();
                if (!ctx) return;
                const t0 = ctx.currentTime;
                [660, 880].forEach((freq, i) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, t0 + i * 0.09);
                    gain.gain.setValueAtTime(0.0001, t0 + i * 0.09);
                    gain.gain.exponentialRampToValueAtTime(0.2, t0 + i * 0.09 + 0.015);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.16);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(t0 + i * 0.09);
                    osc.stop(t0 + i * 0.09 + 0.17);
                });
            } catch (e) {}
        }

        /* Unlock audio on first user interaction (mobile autoplay policies) */
        document.addEventListener('click', () => {
            _getAudioCtx();
        }, {
            once: true
        });

        /* ═══════════════════════════════════
           NOTIFICATION BUMP BANNER (feature 2)
        ═══════════════════════════════════ */
        // ── NOTIFICATION BUMP BANNER (FIXED DUPLICATE) ──
        let lastShownMsgKey = null;
        let lastShownMsgTime = 0;

        function showBump(type, title, message, opts = {}) {
            // একই মেসেজ বা নোটিফিকেশন ৩ সেকেন্ডের মধ্যে ডাবল আসলে তা ব্লক করবে
            if (type === 'message' || type === 'admin') {
                const key = title + ':' + message;
                const now = Date.now();
                if (lastShownMsgKey === key && (now - lastShownMsgTime) < 3000) {
                    return;
                }
                lastShownMsgKey = key;
                lastShownMsgTime = now;
            }

            const stack = $('bump-stack');
            if (!stack) return;
            const el = document.createElement('div');
            const cls = type === 'admin' ? 'admin' : (type === 'like' ? 'like' : 'message');
            el.className = `bump-card bump-${cls}`;
            const iconHTML = opts.photo ? `<img src="${opts.photo}" alt="">` : `<i class="fas ${type==='admin'?'fa-bullhorn':(type==='like'?'fa-heart':'fa-comment-dots')}"></i>`;
            el.innerHTML = `<div class="bump-icon">${iconHTML}</div><div class="bump-body"><div class="bump-title">${escapeHTML(title)}</div><div class="bump-msg">${escapeHTML(message)}</div></div>`;
            el.onclick = () => {
                el.remove();
                if (opts.onClick) opts.onClick();
            };
            stack.appendChild(el);
            requestAnimationFrame(() => el.classList.add('show'));
            setTimeout(() => {
                el.classList.remove('show');
                setTimeout(() => el.remove(), 400);
            }, 4200);
            if (type === 'admin') playNotifSound();
            else playPopSound();
        }

        /* ═══════════════════════════════════
           DEVICE ACCOUNT LIMIT (feature 3)
           Max 3 distinct non-admin accounts may ever log in from one
           device. Admin accounts are exempt entirely (both from the
           count and from the limit).
        ═══════════════════════════════════ */
        const MAX_ACCOUNTS_PER_DEVICE = 3;

        async function checkDeviceAccountLimit() {
            try {
                if (_isAdminUser()) return true; // admins are unlimited
                const deviceId = getDeviceId();
                const ref = db.collection('deviceAccounts').doc(deviceId);
                const doc = await ref.get();
                const uids = doc.exists ? (doc.data().uids || []) : [];
                if (uids.includes(currentUser.uid)) return true; // already known on this device
                if (uids.length >= MAX_ACCOUNTS_PER_DEVICE) {
                    _showDeviceLimitScreen();
                    return false;
                }
                await ref.set({
                    uids: firebase.firestore.FieldValue.arrayUnion(currentUser.uid),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                }, {
                    merge: true
                });
                return true;
            } catch (e) {
                console.warn('Device limit check failed', e);
                return true; // fail-open so a Firestore hiccup never locks out a legit user
            }
        }

        function _showDeviceLimitScreen() {
            $('device-limit-screen').classList.remove('hidden');
            $('app').style.display = 'none';
            $('auth-screen').classList.add('hidden');
        }

        async function _dismissDeviceLimitScreen() {
            try {
                await auth.signOut();
            } catch (e) {}
            $('device-limit-screen').classList.add('hidden');
            location.reload();
        }

        /* ═══════════════════════════════════
           THEME
        ═══════════════════════════════════ */
        function initTheme() {
            if (window.BMHTheme) window.BMHTheme.apply();
            updateThemeIcon()
        }

        function toggleTheme(event) {
            const isDark = document.documentElement.classList.contains('dark');

            // যদি ব্রাউজার View Transition সাপোর্ট না করে, তবে নরমাল কাজ করবে
            if (!document.startViewTransition) {
                document.documentElement.classList.toggle('dark');
                localStorage.setItem('bmh-theme', !isDark ? 'dark' : 'light');
                updateThemeIcon();
                showToast(isDark ? '☀️ Light mode on' : '🌙 Dark mode on', 'info');
                return;
            }

            // ক্লিক করার জায়গার কোঅর্ডিনেট বের করা
            const x = event ? event.clientX : window.innerWidth / 2;
            const y = event ? event.clientY : 20;
            const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

            // View Transition শুরু
            document.startViewTransition(() => {
                document.documentElement.classList.toggle('dark');
                localStorage.setItem('bmh-theme', !isDark ? 'dark' : 'light');
                updateThemeIcon();
            }).ready.then(() => {
                const clipPath = [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`];
                document.documentElement.animate({
                    clipPath: isDark ? [...clipPath].reverse() : clipPath
                }, {
                    duration: 600, // ০.৬ সেকেন্ড সময় নেবে
                    easing: "ease-in-out",
                    pseudoElement: isDark ? "::view-transition-old(root)" : "::view-transition-new(root)",
                });
            });
        }


        function updateThemeIcon() {
            $('theme-ico').className = document.documentElement.classList.contains('dark') ? 'fas fa-sun' : 'fas fa-moon'
        }

        /* ═══════════════════════════════════
           PUBLISH CONFETTI (feature 3)
           Lightweight canvas-based confetti burst — no external library.
        ═══════════════════════════════════ */
        function fireConfetti() {
            try {
                let canvas = $('confetti-canvas');
                if (!canvas) {
                    canvas = document.createElement('canvas');
                    canvas.id = 'confetti-canvas';
                    canvas.style.cssText = 'position:fixed;inset:0;z-index:99998;pointer-events:none;width:100%;height:100%';
                    document.body.appendChild(canvas);
                }
                const ctx = canvas.getContext('2d');
                const dpr = window.devicePixelRatio || 1;
                canvas.width = window.innerWidth * dpr;
                canvas.height = window.innerHeight * dpr;
                ctx.scale(dpr, dpr);
                const W = window.innerWidth,
                    H = window.innerHeight;
                const colors = ['#6d4aff', '#6d28d9', '#f59e0b', '#059669', '#dc2626', '#0891b2', '#ec4899'];
                const count = 140;
                const pieces = [];
                for (let i = 0; i < count; i++) {
                    pieces.push({
                        x: Math.random() * W,
                        y: -20 - Math.random() * H * 0.4,
                        w: 6 + Math.random() * 6,
                        h: 8 + Math.random() * 10,
                        color: colors[Math.floor(Math.random() * colors.length)],
                        rot: Math.random() * 360,
                        rotSpeed: (Math.random() - 0.5) * 12,
                        vy: 2.5 + Math.random() * 3.5,
                        vx: (Math.random() - 0.5) * 2.5,
                        shape: Math.random() > 0.5 ? 'rect' : 'circle'
                    });
                }
                const startTime = Date.now();
                const duration = 3200;

                function frame() {
                    const elapsed = Date.now() - startTime;
                    ctx.clearRect(0, 0, W, H);
                    let stillFalling = false;
                    pieces.forEach(p => {
                        p.x += p.vx;
                        p.y += p.vy;
                        p.rot += p.rotSpeed;
                        if (p.y < H + 30) stillFalling = true;
                        ctx.save();
                        ctx.translate(p.x, p.y);
                        ctx.rotate(p.rot * Math.PI / 180);
                        ctx.fillStyle = p.color;
                        if (p.shape === 'rect') {
                            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                        } else {
                            ctx.beginPath();
                            ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        ctx.restore();
                    });
                    if (elapsed < duration && stillFalling) {
                        requestAnimationFrame(frame);
                    } else {
                        ctx.clearRect(0, 0, W, H);
                    }
                }
                requestAnimationFrame(frame);
            } catch (e) {
                console.warn('Confetti failed', e);
            }
        }

        /* ═══════════════════════════════════
           TOAST
        ═══════════════════════════════════ */
        let toastT;

        function showToast(msg, type = 'info') {
            const el = $('toast');
            const ic = {
                success: '✅',
                error: '❌',
                warn: '⚠️',
                info: 'ℹ️'
            };
            el.innerHTML = `${ic[type]||''} ${msg}`;
            el.className = `show ${type}`;
            clearTimeout(toastT);
            const duration = Math.min(6500, Math.max(3400, msg.length * 60));
            toastT = setTimeout(() => {
                el.className = ''
            }, duration)
        }

        /* ═══════════════════════════════════
           HELPERS
        ═══════════════════════════════════ */
        function timeAgo(ts) {
            if (!ts) return '';
            const d = ts.toDate ? ts.toDate() : new Date(ts);
            const s = Math.floor((Date.now() - d) / 1000);
            if (s < 60) return 'just now';
            if (s < 3600) return `${Math.floor(s/60)}m ago`;
            if (s < 86400) return `${Math.floor(s/3600)}h ago`;
            if (s < 604800) return `${Math.floor(s/86400)}d ago`;
            return fmtDate(ts)
        }

        function fmtDate(ts) {
            if (!ts) return '—';
            const d = ts.toDate ? ts.toDate() : new Date(ts);
            return d.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            })
        }

        function makeAvatar(name = '?') {
            const n = String(name || '?').trim();
            const ini = n.split(/\s+/).map(w => w[0] || '').join('').toUpperCase().substring(0, 2) || '?';
            const cols = ['#6d4aff', '#6d28d9', '#059669', '#d97706', '#dc2626', '#0891b2', '#db2777'];
            const c = cols[(n.codePointAt(0) || 0) % cols.length];
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="${c}" width="100" height="100" rx="50"/><text x="50" y="50" text-anchor="middle" dominant-baseline="central" fill="white" font-size="40" font-weight="bold" font-family="Arial,sans-serif">${ini}</text></svg>`;
            return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)))
        }

        function onImgError(img) {
            img.onerror = null;
            img.src = makeAvatar(img.dataset.name || '?')
        }

        function escapeHTML(s) {
            return String(s == null ? '' : s)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
        }

        function getBadge(role, badgeStr) {
            if (role === 'admin' || badgeStr === 'admin') return {
                label: 'Admin',
                cls: 'b-admin',
                icon: 'fa-shield-alt'
            };
            const m = {
                legend: {
                    label: 'Legend',
                    cls: 'b-legend',
                    icon: 'fa-crown'
                },
                veteran: {
                    label: 'Veteran',
                    cls: 'b-veteran',
                    icon: 'fa-medal'
                },
                regular: {
                    label: 'Regular',
                    cls: 'b-regular',
                    icon: 'fa-check-circle'
                },
                rookie: {
                    label: 'Rookie',
                    cls: 'b-rookie',
                    icon: 'fa-fire'
                },
                newbie: {
                    label: 'Newbie',
                    cls: 'b-newbie',
                    icon: 'fa-star'
                }
            };
            return m[badgeStr] || m.newbie;
        }


        function badgeHTML(b) {
            if (!b) return '';
            return `<span class="badge ${b.cls}"><i class="fas ${b.icon}"></i> ${b.label}</span>`
        }

        function friendlyErr(c) {
            const m = {
                'auth/email-already-in-use': 'This email is already registered.',
                'auth/invalid-email': 'Invalid email address.',
                'auth/user-not-found': 'No account found.',
                'auth/wrong-password': 'Incorrect password.',
                'auth/invalid-credential': 'Email or password is incorrect.',
                'auth/weak-password': 'Password must be at least 6 characters.',
                'auth/too-many-requests': 'Too many attempts. Try again later.',
                'auth/network-request-failed': 'Network error. Check your connection.'
            };
            return m[c] || 'Something went wrong. Please try again.'
        }

        function isValidUrl(s) {
            try {
                const u = new URL(s);
                return u.protocol === 'http:' || u.protocol === 'https:'
            } catch (_) {
                return false
            }
        }

        function togglePwd(id, btn) {
            const inp = $(id);
            const show = inp.type === 'password';
            inp.type = show ? 'text' : 'password';
            btn.innerHTML = `<i class="fas fa-eye${show?'-slash':''}"></i>`
        }

        /* ═══════════════════════════════════
           PASSWORD STRENGTH METER (feature 6)
        ═══════════════════════════════════ */
        function updatePasswordStrength(pwd) {
            const wrap = $('pwd-strength-wrap');
            const fill = $('pwd-strength-fill');
            const label = $('pwd-strength-label');
            if (!wrap || !fill || !label) return;
            if (!pwd) {
                wrap.style.display = 'none';
                return
            }
            wrap.style.display = 'block';
            let score = 0;
            if (pwd.length >= 6) score++;
            if (pwd.length >= 10) score++;
            if (/[A-Z]/.test(pwd)) score++;
            if (/[0-9]/.test(pwd)) score++;
            if (/[^A-Za-z0-9]/.test(pwd)) score++;
            const levels = [{
                    pct: 15,
                    color: '#dc2626',
                    label: 'Very Weak'
                },
                {
                    pct: 35,
                    color: '#ef4444',
                    label: 'Weak'
                },
                {
                    pct: 55,
                    color: '#f59e0b',
                    label: 'Fair'
                },
                {
                    pct: 75,
                    color: '#eab308',
                    label: 'Good'
                },
                {
                    pct: 90,
                    color: '#22c55e',
                    label: 'Strong'
                },
                {
                    pct: 100,
                    color: '#059669',
                    label: 'Very Strong'
                }
            ];
            const lvl = levels[Math.min(score, levels.length - 1)];
            fill.style.width = lvl.pct + '%';
            fill.style.background = lvl.color;
            label.textContent = lvl.label;
            label.style.color = lvl.color;
        }

        function setBtnLoading(id, loading, def) {
            const btn = $(id);
            if (!btn) return;
            btn.disabled = loading;
            if (loading) {
                btn.classList.add('btn-loading');
                btn.dataset.orig = btn.innerHTML;
                btn.innerHTML = '&nbsp;'
            } else {
                btn.classList.remove('btn-loading');
                btn.innerHTML = def || btn.dataset.orig || ''
            }
        }

        function showErrMsg(id) {
            const el = $(id);
            if (el) el.classList.add('show')
        }

        function loadingHTML(msg = '') {
            return `<div role="status" aria-live="polite" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:72px 0;gap:18px"><div class="spin bmh-flake"></div>${msg?`<div style="font-size:13px;color:var(--t3);font-weight:600">${msg}</div>`:''}</div>`
        }

        /* স্কেলেটন লোডিং হেল্পার — স্পিনারের বদলে কনটেন্টের আকৃতির শেপ দেখায় যাতে লোডিং স্মুথ ও প্রফেশনাল লাগে */
        function skeletonGridHTML(n = 4) {
            let h = '<div class="post-grid">';
            for (let i = 0; i < n; i++) {
                h += `<div class="card" style="overflow:hidden">
          <div class="sk" style="height:150px;border-radius:0"></div>
          <div style="padding:14px">
            <div class="sk" style="height:13px;width:${60 + (i % 3) * 8}%;margin-bottom:9px"></div>
            <div class="sk" style="height:11px;width:${75 - (i % 4) * 5}%;margin-bottom:9px"></div>
            <div class="sk" style="height:11px;width:40%"></div>
          </div>
        </div>`
            }
            h += '</div>';
            return h;
        }

        function skeletonListHTML(n = 6) {
            let h = '';
            for (let i = 0; i < n; i++) {
                h += `<div style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid var(--border)">
          <div class="sk" style="width:48px;height:48px;border-radius:14px;flex-shrink:0"></div>
          <div style="flex:1;min-width:0">
            <div class="sk" style="height:13px;width:${50 + (i % 3) * 12}%;margin-bottom:8px"></div>
            <div class="sk" style="height:11px;width:${35 + (i % 4) * 10}%"></div>
          </div>
        </div>`
            }
            return h;
        }

        function skeletonDetailHTML() {
            return `<div class="sk" style="height:280px;border-radius:0"></div>
      <div style="padding:18px">
        <div class="sk" style="height:20px;width:70%;margin-bottom:14px"></div>
        <div class="sk" style="height:12px;width:40%;margin-bottom:22px"></div>
        <div style="display:flex;gap:10px;margin-bottom:22px">
          <div class="sk" style="height:56px;flex:1;border-radius:16px"></div>
          <div class="sk" style="height:56px;flex:1;border-radius:16px"></div>
          <div class="sk" style="height:56px;flex:1;border-radius:16px"></div>
        </div>
        <div class="sk" style="height:64px;width:100%;margin-bottom:14px;border-radius:16px"></div>
        <div class="sk" style="height:12px;width:100%;margin-bottom:8px"></div>
        <div class="sk" style="height:12px;width:92%;margin-bottom:8px"></div>
        <div class="sk" style="height:12px;width:80%"></div>
      </div>`;
        }

        function getPlatformInfo(p) {
            const m = {
                // নতুন প্ল্যাটফর্ম
                drive: {
                    icon: 'fa-brands fa-google-drive',
                    label: 'Google Drive',
                    color: '#1b9c40',
                    bg: '#e8f5e9'
                },
                mediafire: {
                    icon: 'fas fa-fire-flame-curved',
                    label: 'MediaFire',
                    color: '#007aff',
                    bg: '#e6f2ff'
                },
                sharemods: {
                    icon: 'fas fa-share-nodes',
                    label: 'ShareMods',
                    color: '#d97706',
                    bg: '#fef3c7'
                },
                proton: {
                    icon: 'fas fa-shield-halved',
                    label: 'Proton Drive',
                    color: '#6d28d9',
                    bg: '#f3e8ff'
                },
                // পুরোনো পোস্ট ঠিক রাখার জন্য (Backwards Compatibility)
                telegram: {
                    icon: 'fab fa-telegram',
                    label: 'Telegram',
                    color: '#0088cc',
                    bg: '#e3f2fd'
                },
                discord: {
                    icon: 'fab fa-discord',
                    label: 'Discord',
                    color: '#5865f2',
                    bg: '#ede7f6'
                }
            };
            return m[p] || {
                icon: 'fas fa-download',
                label: 'Download',
                color: '#6d4aff',
                bg: '#e8f0ff'
            }
        }

        function updateCounter(inputId, counterId, max) {
            const inp = $(inputId);
            const ctr = $(counterId);
            if (!inp || !ctr) return;
            const len = inp.value.length;
            ctr.textContent = `${len} / ${max}`;
            ctr.className = 'char-counter' + (len > max * .9 ? (len >= max ? ' danger' : ' warn') : '')
        }

        /* V6.1.2: size shown on post cards. Mods are hosted on external links (Drive, MediaFire, …), so the app never receives the file itself;
           the only size on record is the one the uploader typed in the upload form (post.fileSize). It is shown in MB, never estimated. */
        function bmhSizeMB(p) {
            const raw = p && p.fileSize != null ? String(p.fileSize).trim() : '';
            const m = /^([0-9]+(?:[.,][0-9]+)?)\s*(B|KB|MB|GB|TB)?$/i.exec(raw);
            if (!m) return null;
            const v = parseFloat(m[1].replace(',', '.'));
            if (!isFinite(v) || v <= 0) return null;
            const f = {
                B: 1 / 1048576,
                KB: 1 / 1024,
                MB: 1,
                GB: 1024,
                TB: 1048576
            }[(m[2] || 'MB').toUpperCase()];
            const mb = v * f;
            return (mb >= 100 ? Math.round(mb) : Math.round(mb * 10) / 10) + ' MB';
        }

        function bmhSizeTag(p) {
            const sz = bmhSizeMB(p);
            return `<span style="margin-left:auto" class="read-time-tag bmh-size-tag"><i class="fas fa-hdd"></i> ${sz ? sz : 'Size unavailable'}</span>`;
        }

        function estimateRead(text) {
            const w = (text || '').split(/\s+/).filter(Boolean).length;
            return `${Math.max(1,Math.round(w/200))} min read`
        }

        function addRipple(btn) {
            btn.addEventListener('click', function(e) {
                const r = document.createElement('span');
                const rect = this.getBoundingClientRect();
                r.className = 'ripple-effect';
                const size = Math.max(rect.width, rect.height);
                r.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
                this.appendChild(r);
                setTimeout(() => r.remove(), 500)
            }, {
                passive: true
            })
        }

        /* ═══════════════════════════════════
           SCROLL TOP
        ═══════════════════════════════════ */
        function initScrollTop() {
            const btn = document.getElementById('scroll-top');
            const ringFill = document.querySelector('.scroll-ring-fill');
            if (!btn) return;
            let wasVisible = false;

            window.addEventListener('scroll', rafThrottle(() => {
                const scrolled = window.scrollY;
                const vis = scrolled > 300;
                if (vis !== wasVisible) {
                    wasVisible = vis;
                    btn.classList.toggle('visible', vis);
                }
                if (ringFill && vis) {
                    const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                    const percent = Math.min(1, Math.max(0, scrolled / docHeight));
                    ringFill.style.strokeDashoffset = 132 - (132 * percent);
                }
            }), {
                passive: true
            });
        }

        /* ═══════════════════════════════════
           SHARE SHEET
        ═══════════════════════════════════ */
        function openShareSheet(pid) {
            if (pid) currentPostId = pid;
            $('share-overlay').classList.remove('hidden')
        }

        function closeShareSheet(e) {
            if (!e || e.target === $('share-overlay')) $('share-overlay').classList.add('hidden')
        }
        async function shareTo(m) {
            const url = window.location.href + (currentPostId ? `#post-${currentPostId}` : '');
            const title = 'Check out this mod on Bussid Mods Hub!';
            if (m === 'copy') {
                try {
                    await navigator.clipboard.writeText(url);
                    showToast('Link copied! 🔗', 'success')
                } catch (_) {
                    showToast('Copy failed', 'error')
                }
            } else if (m === 'whatsapp') {
                window.open(`https://wa.me/?text=${encodeURIComponent(title+'\n'+url)},'_blank'`)
            } else if (m === 'telegram') {
                window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`, '_blank')
            } else if (m === 'native') {
                if (navigator.share) {
                    try {
                        await navigator.share({
                            title,
                            url
                        })
                    } catch (_) {}
                } else {
                    showToast('Use another option', 'warn')
                }
            }
            closeShareSheet()
        }

        /* ═══════════════════════════════════
           REPORT SYSTEM (feature 6)
        ═══════════════════════════════════ */
        let reportSelectedReason = 'Spam or misleading';

        function openReportModal(postId, postTitle) {
            if (!currentUser) {
                promptGuestLogin('রিপোর্ট করতে লগইন করুন');
                return;
            }
            $('report-type').value = 'post';
            $('report-post-id').value = postId;
            $('report-user-id').value = '';
            $('report-user-name').value = '';
            $('report-modal-title').innerHTML = '<i class="fas fa-flag" style="color:var(--danger)"></i> Report Post';
            $('report-post-title-lbl').textContent = 'Reporting: ' + (postTitle || 'this post');
            $('report-details').value = '';
            reportSelectedReason = 'Spam or misleading';
            document.querySelectorAll('.report-reason-opt').forEach((el, i) => el.classList.toggle('active', i === 0));
            $('report-modal').classList.remove('hidden');
        }

        function openReportUserModal(userId, userName) {
            if (!currentUser) {
                promptGuestLogin('রিপোর্ট করতে লগইন করুন');
                return;
            }
            $('report-type').value = 'user';
            $('report-post-id').value = '';
            $('report-user-id').value = userId;
            $('report-user-name').value = userName || 'this user';
            $('report-modal-title').innerHTML = '<i class="fas fa-flag" style="color:var(--danger)"></i> Report User';
            $('report-post-title-lbl').textContent = 'Reporting: ' + (userName || 'this user');
            $('report-details').value = '';
            reportSelectedReason = 'Spam or misleading';
            document.querySelectorAll('.report-reason-opt').forEach((el, i) => el.classList.toggle('active', i === 0));
            $('report-modal').classList.remove('hidden');
            closeChatOptionsSheet();
        }

        function selectReportReason(el) {
            document.querySelectorAll('.report-reason-opt').forEach(e => e.classList.remove('active'));
            el.classList.add('active');
            reportSelectedReason = el.dataset.reason;
        }

        async function submitReport() {
            const type = $('report-type').value || 'post';
            const details = $('report-details').value.trim();
            if (!currentUser) return;
            setBtnLoading('report-submit-btn', true);
            try {
                if (type === 'user') {
                    const targetUserId = $('report-user-id').value;
                    if (!targetUserId) return;
                    await db.collection('reports').add({
                        type: 'user',
                        reportedUserId: targetUserId,
                        reportedUserName: $('report-user-name').value || 'Unknown',
                        reporterId: currentUser.uid,
                        reporterName: userProfile?.name || 'Unknown',
                        reason: reportSelectedReason,
                        details,
                        status: 'pending',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                } else {
                    const postId = $('report-post-id').value;
                    if (!postId) return;
                    if (!/^[A-Za-z0-9_-]{1,128}$/.test(postId)) {
                        showToast('Invalid post reference', 'error');
                        return;
                    }
                    let postTitle = '',
                        postAuthorId = '',
                        postAuthorName = '';
                    try {
                        const pd = await db.collection('posts').doc(postId).get();
                        if (!pd.exists) {
                            showToast('This post is no longer available', 'warn');
                            return;
                        }
                        const pdd = pd.data();
                        postTitle = String(pdd.title || '').slice(0, 200);
                        postAuthorId = typeof pdd.authorId === 'string' ? pdd.authorId : '';
                        postAuthorName = String(pdd.authorName || '').slice(0, 100);
                    } catch (_) {}
                    await db.collection('reports').add({
                        type: 'post',
                        postId,
                        postTitle,
                        postAuthorId,
                        postAuthorName,
                        reporterId: currentUser.uid,
                        reporterName: userProfile?.name || 'Unknown',
                        reason: reportSelectedReason,
                        details,
                        status: 'pending',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
                showToast('Report submitted. Thank you! 🚩', 'success');
                $('report-modal').classList.add('hidden');
            } catch (e) {
                showToast('Failed to submit report: ' + e.message, 'error');
            } finally {
                setBtnLoading('report-submit-btn', false, '<i class="fas fa-flag"></i> Submit Report');
            }
        }

        /* ═══════════════════════════════════
           LIGHTBOX
        ═══════════════════════════════════ */
        function openLightbox(url, imgs) {
            lbImgs = imgs || [url];
            lbIdx = lbImgs.indexOf(url);
            if (lbIdx < 0) lbIdx = 0;
            $('lb-img').src = lbImgs[lbIdx];
            $('lightbox').classList.remove('hidden')
        }

        function closeLightbox() {
            $('lightbox').classList.add('hidden');
            $('lb-img').src = '';
            lbImgs = []
        }

        function lbPrev() {
            if (!lbImgs.length) return;
            lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length;
            $('lb-img').src = lbImgs[lbIdx]
        }

        function lbNext() {
            if (!lbImgs.length) return;
            lbIdx = (lbIdx + 1) % lbImgs.length;
            $('lb-img').src = lbImgs[lbIdx]
        }

        /* ═══════════════════════════════════
           SORT
        ═══════════════════════════════════ */
        function setSort(btn) {
            document.querySelectorAll('.sort-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentSort = btn.dataset.sort;
            loadHome()
        }

        /* ═══════════════════════════════════
           RECENT SEARCHES
        ═══════════════════════════════════ */
        function addRecentSearch(q) {
            recentSearches = [q, ...recentSearches.filter(s => s !== q)].slice(0, 5);
            localStorage.setItem('bmh-rs', JSON.stringify(recentSearches))
        }

        function renderRecentSearches() {
            const s = $('recent-searches-section');
            const l = $('recent-searches-list');
            if (!recentSearches.length) {
                s.style.display = 'none';
                return
            }
            s.style.display = 'block';
            l.innerHTML = `<div style="font-size:11px;font-weight:800;color:var(--t3);letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px;font-family:var(--fd)">Recent</div>` + recentSearches.map(q => `<div onclick="quickSearch('${q.replace(/'/g,"\\'")}')" style="display:flex;align-items:center;gap:10px;padding:9px 0;cursor:pointer;border-bottom:1px solid var(--border);color:var(--t2)"><i class="fas fa-history" style="color:var(--t3);font-size:13px"></i><span style="font-size:14px;font-weight:500;flex:1">${q}</span></div>`).join('')
        }

        function quickSearch(q) {
            $('search-inp').value = q;
            $('recent-searches-section').style.display = 'none';
            $('trending-searches-section').style.display = 'none';
            onSearch()
        }

        /* ═══════════════════════════════════
           TRENDING SEARCHES (feature 8)
        ═══════════════════════════════════ */
        function trackSearchTrend(query) {
            const q = (query || '').trim().toLowerCase();
            if (!db || q.length < 2) return;
            db.collection('searchStats').doc(q).set({
                term: query.trim(),
                count: firebase.firestore.FieldValue.increment(1),
                lastSearched: firebase.firestore.FieldValue.serverTimestamp()
            }, {
                merge: true
            }).catch(() => {});
        }

        async function loadTrendingSearches() {
            const sec = $('trending-searches-section');
            const list = $('trending-searches-list');
            if (!sec || !list || !db) return;
            try {
                const snap = await db.collection('searchStats').orderBy('count', 'desc').limit(8).get();
                if (snap.empty) {
                    sec.style.display = 'none';
                    return
                }
                list.innerHTML = snap.docs.map(d => {
                    const t = d.data().term || d.id;
                    return `<div class="trending-chip" onclick="quickSearch('${t.replace(/'/g,"\\'")}')"><i class="fas fa-fire"></i> ${escapeHTML(t)}</div>`
                }).join('');
                sec.style.display = $('search-inp') && $('search-inp').value ? 'none' : 'block';
            } catch (e) {
                sec.style.display = 'none';
            }
        }

        /* ═══════════════════════════════════
           IMAGE PREVIEW
        ═══════════════════════════════════ */
        function onImagesSelected(input) {
            const row = $('img-preview-row');
            row.innerHTML = '';
            if (!input.files.length) {
                renderExistingImagePreviews();
                return;
            }
            Array.from(input.files).slice(0, 5).forEach(f => {
                const r = new FileReader();
                r.onload = e => {
                    const img = document.createElement('img');
                    img.src = e.target.result;
                    img.className = 'img-preview-thumb';
                    row.appendChild(img)
                };
                r.readAsDataURL(f)
            })
        }

        function previewProfilePhoto(input) {
            const f = input.files[0];
            if (!f) return;
            const r = new FileReader();
            r.onload = e => {
                $('ep-photo-preview').src = e.target.result;
                $('ep-photo-preview').style.display = 'block';
                $('ep-photo-placeholder').style.display = 'none'
            };
            r.readAsDataURL(f)
        }

        /* ═══════════════════════════════════
           NAVIGATION
        ═══════════════════════════════════ */
        const NAV_TABS = ['home', 'leaderboard', 'messages', 'profile'];
        const LOADERS = {
            home: loadHome,
            profile: loadProfile,
            leaderboard: loadLeaderboard,
            favorites: loadFavorites,
            notifications: loadNotifications,
            messages: loadMessages,
            tutorialList: loadTutorials,
            search: () => setTimeout(() => {
                $('search-inp') && $('search-inp').focus();
                renderRecentSearches();
                loadTrendingSearches();
                if ($('search-inp').value) {
                    $('recent-searches-section').style.display = 'none';
                    $('trending-searches-section').style.display = 'none';
                }
            }, 120),
            'edit-profile': openEditProfileForm,
            myposts: loadMyPosts,
            admin: loadAdminEntry
        };

        /* Restore a view's remembered scroll position (or top if none saved) */
        function restoreScrollFor(name) {
            const y = scrollMemory[name];
            requestAnimationFrame(() => {
                window.scrollTo(0, typeof y === 'number' ? y : 0)
            })
        }

        async function navTo(name) {
            // গেস্ট (লগইন-বিহীন) ইউজার শুধু হোম আর পোস্ট ডিটেইলে যেতে পারবে —
            // অন্য যেকোনো সেকশনে যাওয়ার চেষ্টা করলে লগইন প্রম্পট দেখানো হবে।
            if (!currentUser && !GUEST_ALLOWED_VIEWS.includes(name)) {
                promptGuestLogin();
                return;
            }
            const prev = viewHistory[viewHistory.length - 1];
            if (prev === name && Date.now() - (navTo._t || 0) < 300) return; // double-tap guard
            navTo._t = Date.now();
            document.documentElement.dataset.navDir = 'fwd';
            if (prev) scrollMemory[prev] = window.scrollY;
            if (prev === 'home' && typeof bmhSaveHomeState === 'function') bmhSaveHomeState(); /* V6.2: remember loaded pages for Back */
            if (prev !== name) viewHistory.push(name);
            if (name === 'create') {
                // এডিট থেকে এলে ডেটা রাখবে; অন্য যেকোনো পথ (+ বাটন ইত্যাদি) দিয়ে এলে ফর্ম পুরোপুরি রিসেট
                if (window._editIntent) window._editIntent = false;
                else resetCreateForm();
            }
            _showView(name);
            if (LOADERS[name]) await LOADERS[name]();
            requestAnimationFrame(() => window.scrollTo(0, 0));
        }

        /* ── গেস্ট মোড: লগইন ছাড়াই হোম পেজ ব্রাউজ করা যাবে ──
           লগইন-বিহীন ইউজার প্রথমবার এই ফাংশনের মাধ্যমে অ্যাপে ঢোকে (শুধু Home + পোস্ট ডিটেইল)। */
        let _guestModeEntered = false;

        function enterGuestMode() {
            document.body.classList.add('guest-mode');
            $('auth-screen').classList.add('hidden');
            $('app').style.display = 'block';
            if (!_guestModeEntered) {
                _guestModeEntered = true;
                navTo('home');
                loadFeaturedMods();
                loadMarqueeNotice();
            }
        }

        /* ── গেস্ট মোড: লগইন ওভারলে ওপেন/ক্লোজ করার হেল্পার ── */
        function showLoginScreen(mode) {
            switchAuth(mode || 'login');
            $('auth-screen').classList.remove('hidden');
        }

        function promptGuestLogin(msg) {
            showToast(msg || 'পুরো অভিজ্ঞতা পেতে (লাইক, সেভ, ডাউনলোড, চ্যাট ইত্যাদি) অনুগ্রহ করে লগইন করুন', 'warn');
            showLoginScreen('login');
        }

        function closeAuthOverlay() {
            // মেইনটেন্যান্স চালু থাকলে (এবং ইউজার অ্যাডমিন না হলে) স্ক্রিনটা জোর করে খোলাই থাকবে
            if (typeof _isMaintenanceEffective === 'function' && _isMaintenanceEffective() && !_isAdminUser()) return;
            if (currentUser) return; // লগইন করা অবস্থায় এই স্ক্রিন এমনিতেই দেখানো হয় না
            $('auth-screen').classList.add('hidden');
        }

        async function goBack() {
            viewHistory.pop();
            const prev = viewHistory[viewHistory.length - 1] || 'home';
            document.documentElement.dataset.navDir = 'back';
            _showView(prev);
            /* V6.2: coming back to the feed must NOT reload page 1 (that was the Load-More back-navigation bug) */
            if (prev === 'home' && typeof bmhHomeKeepOnBack === 'function' && await bmhHomeKeepOnBack()) {
                restoreScrollFor(prev);
                return;
            }
            if (LOADERS[prev]) await LOADERS[prev]();
            restoreScrollFor(prev);
        }

        function _showView(name) {
            /* hide chat too */
            const chatEl = $('chat-view');
            if (chatEl) {
                chatEl.style.display = 'none';
                chatEl.classList.remove('active');
            }
            const lsEl = $('livesupport-view');
            if (lsEl) {
                lsEl.style.display = 'none';
                lsEl.classList.remove('active');
            }

            // Hide all main views
            document.querySelectorAll('#main > .view').forEach(v => v.classList.remove('active'));

            // Hide all admin sub-views specifically if we are navigating away from them
            document.querySelectorAll('.adm-sub').forEach(sub => sub.classList.remove('active'));

            const el = $(`${name}-view`);
            if (el) el.classList.add('active');
            document.querySelectorAll('#main > .view').forEach(v => {
                v.setAttribute('aria-hidden', v === el ? 'false' : 'true');
                if ('inert' in v) v.inert = v !== el;
            });

            NAV_TABS.forEach(t => {
                const btn = $(`nav-${t}`);
                if (btn) btn.classList.toggle('active', t === name);
            });

            // ── STOP TUTORIAL VIDEO ON EXIT ──
            if (name !== 'tutorialVideo') {
                const iframe = $('tv-iframe');
                if (iframe) iframe.src = '';
            }

            // ── Floating Action Buttons (FABs) Control ──
            const lsFab = $('live-support-fab');
            const tutFab = $('tutorial-fab');
            const bottomNavEl = $('bottomnav');

            if (name === 'admin') {
                if (lsFab) lsFab.classList.add('hidden');
                if (tutFab) tutFab.classList.add('hidden');
                if (bottomNavEl) bottomNavEl.classList.add('hidden');

                // Ensure a default admin sub-view is active if none is currently active
                const activeAdminSub = document.querySelector('.adm-sub.active');
                if (!activeAdminSub) {
                    const defaultSub = $('adm-dashboard-view');
                    if (defaultSub) defaultSub.classList.add('active');
                }
            } else {
                if (lsFab) lsFab.classList.remove('hidden');
                if (tutFab) tutFab.classList.remove('hidden');
                if (bottomNavEl) bottomNavEl.classList.remove('hidden');
            }

            updateReadingProgress();
        }


        /* ═══════════════════════════════════
           READING PROGRESS BAR (feature 2)
           Shows a thin colorful bar at the top that fills as the
           user scrolls through a mod's description/detail page.
        ═══════════════════════════════════ */
        function updateReadingProgress() {
            const bar = $('reading-progress-bar');
            if (!bar) return;
            const detailView = $('detail-view');
            if (!detailView || !detailView.classList.contains('active')) {
                bar.style.width = '0%';
                return;
            }
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const docHeight = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
            const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
            bar.style.width = pct + '%';
        }

        function initReadingProgressBar() {
            window.addEventListener('scroll', rafThrottle(updateReadingProgress), {
                passive: true
            });
        }

        /* ═══════════════════════════════════
           KEYBOARD-AWARE CHAT VIEWS
           Keeps the message input bar visible above the on-screen keyboard
           (Messenger-style) by shrinking the fixed full-screen chat/live-
           support overlays to match the actual visible viewport height.
           The `interactive-widget=resizes-content` viewport meta tag already
           handles this on modern browsers; this listener is the fallback
           for WebViews that don't yet support it.
        ═══════════════════════════════════ */
        function initKeyboardAwareViews() {
            if (!window.visualViewport) return;
            const targets = ['chat-view', 'livesupport-view'];
            const applyViewportHeight = () => {
                const vh = window.visualViewport.height;
                targets.forEach(id => {
                    const el = $(id);
                    if (el && el.classList.contains('active')) {
                        el.style.height = vh + 'px';
                        const msgsEl = el.querySelector('.chat-messages, #ls-messages');
                        if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;
                    }
                });
            };
            window.visualViewport.addEventListener('resize', applyViewportHeight);
            window.visualViewport.addEventListener('scroll', applyViewportHeight);
            // Also re-check right when either input is focused, since the
            // keyboard animation can lag slightly behind the resize event.
            ['chat-inp', 'ls-inp'].forEach(id => {
                const inp = $(id);
                if (inp) inp.addEventListener('focus', () => setTimeout(applyViewportHeight, 250));
            });
        }

        /* ═══════════════════════════════════
           FIREBASE INIT
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           FIREBASE INIT
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           MAINTENANCE MODE (feature 1)
        ═══════════════════════════════════ */
        function initMaintenanceListener() {
            if (unsubMaintenance || !db) return;
            unsubMaintenance = db.collection('config').doc('app').onSnapshot(doc => {
                const data = doc.exists ? doc.data() : {};
                isMaintenanceOn = !!data.maintenance;
                maintenanceEndsAtMs = (data.maintenanceEndsAt && data.maintenanceEndsAt.toMillis) ? data.maintenanceEndsAt.toMillis() : null;
                const msgEl = $('maintenance-screen-msg');
                if (msgEl && data.maintenanceMsg) msgEl.textContent = data.maintenanceMsg;
                applyMaintenanceState();

                // AI Reply মাস্টার সুইচ — লাইভ সিঙ্ক
                isAiReplyEnabled = !!data.aiReplyEnabled;
                const aiToggle = $('ai-reply-toggle');
                if (aiToggle) aiToggle.checked = isAiReplyEnabled;
            }, () => {});
        }

        /* True only while maintenance is on AND (no scheduled end time, or that time hasn't passed yet) */
        function _isMaintenanceEffective() {
            if (!isMaintenanceOn) return false;
            if (maintenanceEndsAtMs && Date.now() >= maintenanceEndsAtMs) return false;
            return true;
        }

        function _stopMaintenanceCountdown() {
            if (maintenanceCountdownInterval) {
                clearInterval(maintenanceCountdownInterval);
                maintenanceCountdownInterval = null;
            }
        }

        let _lastCountdownDigits = ['', '', '', '', '', ''];

        function _setFlipDigit(id, newVal, idx) {
            const el = $(id);
            if (!el) return;
            if (_lastCountdownDigits[idx] !== newVal) {
                el.textContent = newVal;
                el.classList.remove('rolling');
                void el.offsetWidth; // restart animation
                el.classList.add('rolling');
                _lastCountdownDigits[idx] = newVal;
            }
        }

        function _startMaintenanceCountdown() {
            const wrap = $('maintenance-countdown-wrap');
            _stopMaintenanceCountdown();
            if (!maintenanceEndsAtMs) {
                if (wrap) wrap.classList.add('hidden');
                return;
            }
            if (wrap) wrap.classList.remove('hidden');
            _lastCountdownDigits = ['', '', '', '', '', ''];
            const tick = async () => {
                const remaining = maintenanceEndsAtMs - Date.now();
                if (remaining <= 0) {
                    _stopMaintenanceCountdown();
                    // Auto-disable maintenance once the scheduled window ends (feature 9) —
                    // whichever admin client happens to be running turns it off for everyone.
                    if (_isAdminUser()) {
                        try {
                            await db.collection('config').doc('app').update({
                                maintenance: false,
                                maintenanceEndsAt: null
                            });
                        } catch (e) {
                            console.warn('Auto-disable maintenance failed', e);
                        }
                    }
                    applyMaintenanceState();
                    return;
                }
                const h = Math.floor(remaining / 3600000);
                const m = Math.floor((remaining % 3600000) / 60000);
                const s = Math.floor((remaining % 60000) / 1000);
                const hh = String(h).padStart(2, '0');
                const mm = String(m).padStart(2, '0');
                const ss = String(s).padStart(2, '0');
                _setFlipDigit('fd-h1', hh[0], 0);
                _setFlipDigit('fd-h2', hh[1], 1);
                _setFlipDigit('fd-m1', mm[0], 2);
                _setFlipDigit('fd-m2', mm[1], 3);
                _setFlipDigit('fd-s1', ss[0], 4);
                _setFlipDigit('fd-s2', ss[1], 5);
            };
            tick();
            maintenanceCountdownInterval = setInterval(tick, 1000);
        }

        /* Single source of truth for whether the maintenance screen is shown.
           Safe to call any time (auth changes, snapshot updates, countdown expiry). */
        function applyMaintenanceState() {
            const screen = $('maintenance-screen');
            if (!screen) return;
            const bypass = _isAdminUser();
            const effective = _isMaintenanceEffective();
            if (effective && !bypass) {
                screen.classList.remove('hidden');
                $('app').style.display = 'none';
                $('auth-screen').classList.add('hidden');
                _startMaintenanceCountdown();
            } else {
                screen.classList.add('hidden');
                _stopMaintenanceCountdown();
                // Maintenance just ended/was lifted (or was never on) — logged-out users
                // are no longer forced to a login wall; they land on guest browsing
                // instead (see onAuthStateChanged's else-branch / enterGuestMode()).
                if (!currentUser && typeof enterGuestMode === 'function') {
                    enterGuestMode();
                }
            }
        }

        async function saveMaintenanceSettings() {
            try {
                const endVal = $('maint-end-inp') ? $('maint-end-inp').value : '';
                const endsAt = endVal ? firebase.firestore.Timestamp.fromDate(new Date(endVal)) : null;
                await db.collection('config').doc('app').set({
                    maintenance: !!($('maint-toggle') && $('maint-toggle').checked),
                    maintenanceMsg: $('maint-msg-inp') ? ($('maint-msg-inp').value.trim() || "We're doing some quick upgrades to make Bussid Mods Hub even better. Please check back soon!") : undefined,
                    maintenanceEndsAt: endsAt
                }, {
                    merge: true
                });
                showToast($('maint-toggle').checked ? 'Maintenance mode saved 🔧' : 'Maintenance mode OFF ✅', $('maint-toggle').checked ? 'warn' : 'success');
            } catch (e) {
                console.error(e);
                showToast('Failed to update maintenance mode', 'error');
            }
        }

        async function saveAiReplySettings() {
            try {
                const on = !!($('ai-reply-toggle') && $('ai-reply-toggle').checked);
                await db.collection('config').doc('app').set({
                    aiReplyEnabled: on
                }, {
                    merge: true
                });
                showToast(on ? 'AI Reply চালু করা হয়েছে ✅' : 'AI Reply বন্ধ করা হয়েছে 🔕', on ? 'success' : 'warn');
            } catch (e) {
                console.error(e);
                showToast('Failed to update AI Reply setting', 'error');
            }
        }

        function initFirebase() {
            try {
                if (!firebase.apps.length) firebase.initializeApp(FB);
                db = firebase.firestore();
                auth = firebase.auth();
                try {
                    if (firebase.analytics) firebase.analytics();
                } catch (e) {
                    console.warn('Analytics init skipped', e);
                }
                initMaintenanceListener();
                auth.onAuthStateChanged(async user => {
                    $('loading-screen').classList.add('hidden');
                    if (user) {
                        currentUser = user;
                        document.body.classList.remove('guest-mode');
                        _guestModeEntered = false;
                        try {
                            const doc = await db.collection('users').doc(user.uid).get();
                            if (doc.exists) {
                                userProfile = {
                                    id: doc.id,
                                    ...doc.data()
                                };
                                if (userProfile.banned) {
                                    const banUntil = userProfile.banUntil;
                                    const stillBanned = !banUntil || (banUntil.toMillis ? banUntil.toMillis() > Date.now() : true);
                                    if (stillBanned) {
                                        showBannedScreen(userProfile);
                                        return;
                                    } else {
                                        // ব্যানের মেয়াদ শেষ — অটোমেটিক আনব্যান
                                        await db.collection('users').doc(user.uid).update({
                                            banned: false,
                                            banUntil: null
                                        }).catch(() => {});
                                        if (userProfile.deviceId) {
                                            db.collection('bannedDevices').doc(userProfile.deviceId).delete().catch(() => {});
                                        }
                                        userProfile.banned = false;
                                        userProfile.banUntil = null;
                                    }
                                }
                                // +++ ব্যান চেকের ঠিক নিচে এই কোড বসবে +++
                                if (userProfile.needsVerification || userProfile.otpBlocked || (userProfile.otpLockedUntil && userProfile.otpLockedUntil > Date.now())) {
                                    showVerificationScreen(userProfile);
                                    return;
                                }
                            }
                        } catch (e) {
                            console.warn(e);
                        }
                        // Device account limit check (feature 3) — admins are exempt.
                        const deviceOk = await checkDeviceAccountLimit();
                        if (!deviceOk) return;
                        applyMaintenanceState();
                        if (_isMaintenanceEffective() && !_isAdminUser()) {
                            return;
                        }
                        $('auth-screen').classList.add('hidden');
                        $('app').style.display = 'block';

                        initNotifListener();
                        initMsgListener();
                        watchLiveSupportUnreadForUser();
                        startPresence();
                        startAdminLiveWatcher();
                        checkSeasonRollover();
                        if (typeof initLoginStreak === 'function') initLoginStreak();
                        navTo('home');
                        loadFeaturedMods();
                        loadMarqueeNotice(); // <-- মার্কিউ নোটিশ বোর্ড থেকে সর্বশেষ নোটিশ লোড করার ফাংশন কল করা হলো

                        checkLatestNotice(); // <-- পপ-আপ নোটিশ চেক করার ফাংশন এখানে কল করা হলো
                        watchNewTutorials();
                    } else {
                        stopPresence();
                        currentUser = null;
                        userProfile = null;
                        _guestModeEntered = false; // লগআউটের পর হোমটা ফ্রেশ করে আবার লোড হবে
                        if (unsubNotif) {
                            unsubNotif();
                            unsubNotif = null;
                        }
                        if (unsubChat) {
                            unsubChat();
                            unsubChat = null;
                        }
                        $('app').style.display = 'none';
                        // Single source of truth: shows the maintenance screen if still in
                        // effect, otherwise reveals guest-browsing mode (home + post detail
                        // only, no login required) via applyMaintenanceState → enterGuestMode().
                        applyMaintenanceState();
                    }
                });
            } catch (e) {
                console.error(e);
                $('loading-screen').classList.add('hidden');
                showToast('Firebase error. Refresh.', 'error');
            }
        }

        /* ═══════════════════════════════════
           PRESENCE (online / last seen)
        ═══════════════════════════════════ */
        let presenceInterval = null;

        function startPresence() {
            if (!currentUser || !db) return;
            const touch = () => {
                db.collection('users').doc(currentUser.uid).update({
                    online: true,
                    lastSeen: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(() => {});
            };
            touch();
            if (presenceInterval) clearInterval(presenceInterval);
            presenceInterval = setInterval(touch, 25000);
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && currentUser) touch();
            });
            window.addEventListener('beforeunload', () => {
                if (currentUser && db) {
                    db.collection('users').doc(currentUser.uid).update({
                        online: false,
                        lastSeen: firebase.firestore.FieldValue.serverTimestamp()
                    }).catch(() => {});
                }
            });
        }

        function stopPresence() {
            if (presenceInterval) {
                clearInterval(presenceInterval);
                presenceInterval = null;
            }
            if (currentUser && db) {
                db.collection('users').doc(currentUser.uid).update({
                    online: false,
                    lastSeen: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(() => {});
            }
        }

        /* ═══════════════════════════════════
           ADMIN LIVE INDICATOR (green dot: pending post or report exists)
        ═══════════════════════════════════ */
        let adminLivePendingCount = 0;
        let unsubAdminLivePosts = null,
            unsubAdminLiveReports = null,
            unsubAdminLiveSupportWatch = null,
            unsubAdminSecurityWatch = null;

        function startAdminLiveWatcher() {
            if (!userProfile || unsubAdminLivePosts) return;
            const isAdmin = userProfile.role === 'admin' || userProfile.badge === 'admin';
            if (!isAdmin) return;

            let pPosts = 0,
                pReports = 0,
                pLiveSupport = 0,
                pSecurity = 0;

            const recompute = () => {
                adminLivePendingCount = pPosts + pReports + pLiveSupport + pSecurity;
                syncAdminLiveDotUI();
            };

            unsubAdminLivePosts = db.collection('posts').where('status', '==', 'pending').onSnapshot(s => {
                pPosts = s.size;
                recompute();
            }, () => {});

            unsubAdminLiveReports = db.collection('reports').where('status', '==', 'pending').onSnapshot(s => {
                pReports = s.size;
                recompute();
            }, () => {});

            unsubAdminLiveSupportWatch = db.collection('liveSupport').where('unreadForAdmin', '==', true).onSnapshot(s => {
                pLiveSupport = s.size;
                _updateLsAdminBadge(s.size);
                recompute();
            }, () => {});

            // +++ Security Logs Watcher +++
            unsubAdminSecurityWatch = db.collection('users').where('otpBlocked', '==', true).onSnapshot(s => {
                const lastSeen = Number(localStorage.getItem('last_seen_sec_logs')) || 0;
                let hasNew = false;
                s.forEach(d => {
                    const data = d.data();
                    if ((data.otpRequestedAt || 0) > lastSeen) hasNew = true;
                });

                pSecurity = hasNew ? 1 : 0;

                // Security বাটনের ওপর বাতি জ্বালানো বা নেভানো
                const secBadge = $('sec-admin-badge');
                if (secBadge) {
                    secBadge.classList.toggle('hidden', !hasNew);
                }

                recompute();
            }, () => {});
        }


        function stopAdminLiveWatcher() {
            if (unsubAdminLivePosts) {
                unsubAdminLivePosts();
                unsubAdminLivePosts = null
            }
            if (unsubAdminLiveReports) {
                unsubAdminLiveReports();
                unsubAdminLiveReports = null
            }
            if (unsubAdminLiveSupportWatch) {
                unsubAdminLiveSupportWatch();
                unsubAdminLiveSupportWatch = null
            }
            adminLivePendingCount = 0;
            syncAdminLiveDotUI();
        }

        function syncAdminLiveDotUI() {
            const on = adminLivePendingCount > 0;
            document.querySelectorAll('#admin-live-dot, #admin-live-dot-2').forEach(el => el && el.classList.toggle('visible', on));
        }

        /* ═══════════════════════════════════
           BAN SCREEN + COUNTDOWN (feature 7)
        ═══════════════════════════════════ */
        let banCountdownInterval = null;

        function showBannedScreen(profile) {
            if (typeof bmhShowBanReason === 'function') bmhShowBanReason(profile);
            $('banned-screen').classList.remove('hidden');
            $('app').style.display = 'none';
            $('auth-screen').classList.add('hidden');
            const msgEl = $('banned-screen-msg');
            const cdEl = $('banned-countdown');
            if (banCountdownInterval) {
                clearInterval(banCountdownInterval);
                banCountdownInterval = null;
            }
            const banUntilMs = profile.banUntil && profile.banUntil.toMillis ? profile.banUntil.toMillis() : null;
            if (!banUntilMs) {
                msgEl.textContent = 'আপনার অ্যাকাউন্ট স্থায়ীভাবে সাসপেন্ড করা হয়েছে। বিস্তারিত জানতে সাপোর্টের সাথে যোগাযোগ করুন।';
                cdEl.classList.add('hidden');
                return;
            }
            msgEl.textContent = 'আপনার অ্যাকাউন্ট সাময়িকভাবে সাসপেন্ড করা হয়েছে। নিচে সময় শেষ হলে আবার লগইন করতে পারবেন:';
            cdEl.classList.remove('hidden');
            const tick = () => {
                const diff = banUntilMs - Date.now();
                if (diff <= 0) {
                    clearInterval(banCountdownInterval);
                    banCountdownInterval = null;
                    cdEl.textContent = '00:00:00';
                    // পেজ রিফ্রেশ করে অটো-আনব্যান চেক করানো
                    setTimeout(() => location.reload(), 800);
                    return;
                }
                const h = Math.floor(diff / 3600000);
                const m = Math.floor((diff % 3600000) / 60000);
                const s = Math.floor((diff % 60000) / 1000);
                cdEl.textContent = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
            };
            tick();
            banCountdownInterval = setInterval(tick, 1000);
        }

        /* Best-effort per-device ban check (used at registration to block ban evasion) */
        async function isDeviceBanned() {
            try {
                const devId = getDeviceId();
                const doc = await db.collection('bannedDevices').doc(devId).get();
                if (!doc.exists) return null;
                const data = doc.data();
                if (data.banUntil && data.banUntil.toMillis && data.banUntil.toMillis() < Date.now()) {
                    db.collection('bannedDevices').doc(devId).delete().catch(() => {});
                    return null;
                }
                return data;
            } catch (e) {
                return null;
            }
        }




        /* ═══════════════════════════════════
           NOTIFICATION LISTENER
        ═══════════════════════════════════ */
        function initNotifListener() {
            if (!currentUser || !db) return;
            let firstNotifSnap = true;
            try {
                unsubNotif = db.collection('notifications').where('userId', '==', currentUser.uid).where('read', '==', false).onSnapshot(snap => {
                    const dot = $('notif-dot');
                    if (dot) dot.classList.toggle('visible', !snap.empty);
                    if (!firstNotifSnap) {
                        snap.docChanges().forEach(ch => {
                            if (ch.type === 'added') {
                                const n = ch.doc.data();
                                if (n.type === 'like') {
                                    showBump('like', n.title || '❤️ New Like', n.message || '', {
                                        photo: n.fromUserPhoto || '',
                                        onClick: () => n.postId ? openPost(n.postId) : navTo('notifications')
                                    });
                                } else {
                                    showBump('admin', n.title || '📢 Notification', n.message || '', {
                                        onClick: () => navTo('notifications')
                                    });
                                }
                            }
                        });
                    }
                    firstNotifSnap = false;
                }, err => console.warn(err))
            } catch (e) {
                console.warn(e)
            }
        }

        /* ═══════════════════════════════════
           MSG LISTENER (unread dot)
        ═══════════════════════════════════ */
        function initMsgListener() {
            if (!currentUser || !db) return;
            let firstChatSnap = true;
            const lastPreviewCache = {};
            try {
                db.collection('chats').where('participants', 'array-contains', currentUser.uid).onSnapshot(snap => {
                    let unread = false;
                    snap.forEach(d => {
                        const data = d.data();
                        if (data.lastSenderId && data.lastSenderId !== currentUser.uid && data.unread && data.unread[currentUser.uid]) {
                            unread = true
                        }
                    });
                    const dot = $('msg-notif-dot');
                    if (dot) dot.classList.toggle('visible', unread);

                    if (!firstChatSnap) {
                        snap.docChanges().forEach(async ch => {
                            const data = ch.doc.data();
                            const isNewIncoming = (ch.type === 'added' || ch.type === 'modified') &&
                                data.lastSenderId && data.lastSenderId !== currentUser.uid &&
                                data.lastMessage && lastPreviewCache[ch.doc.id] !== data.lastMessage &&
                                (!currentChatId || currentChatId !== ch.doc.id);
                            if (isNewIncoming) {
                                lastPreviewCache[ch.doc.id] = data.lastMessage;
                                let senderName = 'New message',
                                    senderPhoto = '';
                                try {
                                    const ud = await db.collection('users').doc(data.lastSenderId).get();
                                    if (ud.exists) {
                                        senderName = ud.data().name || senderName;
                                        senderPhoto = ud.data().photoURL || '';
                                    }
                                } catch (_) {}
                                showBump('message', senderName, data.lastMessage, {
                                    photo: senderPhoto,
                                    onClick: () => startChat(data.lastSenderId, senderName, senderPhoto)
                                });
                            } else {
                                lastPreviewCache[ch.doc.id] = data.lastMessage;
                            }
                        });
                    } else {
                        snap.forEach(d => {
                            lastPreviewCache[d.id] = d.data().lastMessage;
                        });
                    }
                    firstChatSnap = false;
                }, err => console.warn(err))
            } catch (e) {
                console.warn(e)
            }
        }

        /* ═══════════════════════════════════
           AUTH
        ═══════════════════════════════════ */
        function switchAuth(m) {
            $('login-form').style.display = m === 'login' ? 'block' : 'none';
            $('register-form').style.display = m === 'register' ? 'block' : 'none';
            $('forgot-form').style.display = m === 'forgot' ? 'block' : 'none';
            if (m === 'forgot') {
                $('fp-email').value = $('li-email').value || '';
                $('fp-succ').style.display = 'none';
            }
            clearAuthErrors()
        }

        async function doForgotPassword() {
            clearAuthErrors();
            const email = $('fp-email').value.trim();
            if (!email || !email.includes('@')) {
                $('fp-email').classList.add('inp-error');
                showAuthErr('fp-err', 'Please enter a valid email address');
                return;
            }
            setBtnLoading('fp-btn', true);
            try {
                await auth.sendPasswordResetEmail(email);
                $('fp-succ').style.display = 'block';
                showToast('Reset link sent! Check your inbox (and Spam folder) 📧', 'success');
            } catch (e) {
                let msg = 'Failed to send reset link. Please try again.';
                if (e.code === 'auth/user-not-found') msg = 'No account found with this email.';
                else if (e.code === 'auth/invalid-email') msg = 'Please enter a valid email address.';
                else if (e.code === 'auth/too-many-requests') msg = 'Too many attempts. Please wait a bit and try again.';
                showAuthErr('fp-err', msg);
            } finally {
                setBtnLoading('fp-btn', false, '<i class="fas fa-paper-plane"></i> Send Reset Link')
            }
        }

        function showAuthErr(id, msg) {
            const el = $(id);
            if (el) {
                el.textContent = msg;
                el.classList.add('show')
            }
        }

        function clearAuthErrors() {
            document.querySelectorAll('.auth-err,.err-msg').forEach(e => {
                e.classList.remove('show');
                e.textContent = ''
            });
            document.querySelectorAll('.inp-error').forEach(e => e.classList.remove('inp-error'))
        }
        async function doLogin() {
            clearAuthErrors();
            const email = $('li-email').value.trim();
            const pass = $('li-pass').value;
            let ok = true;
            if (!email) {
                $('li-email').classList.add('inp-error');
                ok = false
            }
            if (!pass) {
                $('li-pass').classList.add('inp-error');
                ok = false
            }
            if (!ok) {
                showAuthErr('li-err', 'Please fill in all fields');
                return
            }
            setBtnLoading('li-btn', true);
            try {
                await auth.signInWithEmailAndPassword(email, pass);
                $('li-email').value = '';
                $('li-pass').value = ''
            } catch (e) {
                showAuthErr('li-err', friendlyErr(e.code))
            } finally {
                setBtnLoading('li-btn', false, '<i class="fas fa-sign-in-alt"></i> Sign In')
            }
        }
        async function loginWithGoogle() {
            setBtnLoading('google-login-btn', true);
            try {
                const provider = new firebase.auth.GoogleAuthProvider();
                const res = await auth.signInWithPopup(provider);
                const user = res.user;

                // চেক করা হচ্ছে ইউজার ডাটাবেজে আগে থেকে আছে কি না
                const userDoc = await db.collection('users').doc(user.uid).get();

                // যদি নতুন ইউজার হয়, তবে ডাটাবেজে তার প্রোফাইল তৈরি করা হবে
                if (!userDoc.exists) {
                    await db.collection('users').doc(user.uid).set({
                        name: user.displayName || 'Unknown',
                        email: user.email,
                        photoURL: user.photoURL || '',
                        coverURL: '',
                        dob: '',
                        role: 'user',
                        badge: 'newbie',
                        banned: false,
                        banUntil: null,
                        deviceId: getDeviceId(),
                        online: true,
                        lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                        joinDate: firebase.firestore.FieldValue.serverTimestamp(),
                        socialLinks: {
                            facebook: '',
                            whatsapp: '',
                            telegram: '',
                            youtube: ''
                        }
                    });
                }

                showToast('Google Sign-In Successful! 🎉', 'success');
                switchAuth('login'); // লগইন ফর্ম হাইড করে অ্যাপে ঢুকিয়ে দেবে
            } catch (e) {
                showToast('Google Sign-In Failed: ' + e.message, 'error');
                console.error(e);
            } finally {
                setBtnLoading('google-login-btn', false, '<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" style="width:18px; height:18px; margin-right:8px;"> Sign in with Google');
            }
        }

        async function doRegister() {
            clearAuthErrors();
            const name = $('rg-name').value.trim();
            const email = $('rg-email').value.trim();
            const pass = $('rg-pass').value;
            let ok = true;
            if (!name) {
                $('rg-name').classList.add('inp-error');
                showErrMsg('rg-name-err');
                ok = false
            }
            if (!email || !email.includes('@')) {
                $('rg-email').classList.add('inp-error');
                showErrMsg('rg-email-err');
                ok = false
            }
            if (pass.length < 6) {
                $('rg-pass').classList.add('inp-error');
                showErrMsg('rg-pass-err');
                ok = false
            }
            if (!ok) return;
            setBtnLoading('rg-btn', true);
            try {
                const devBan = await isDeviceBanned();
                if (devBan) {
                    showToast('এই ডিভাইস থেকে নতুন অ্যাকাউন্ট খোলা যাবে না (ব্যান করা হয়েছে)।', 'error');
                    setBtnLoading('rg-btn', false, 'Create Account');
                    return;
                }
                const res = await auth.createUserWithEmailAndPassword(email, pass);
                await db.collection('users').doc(res.user.uid).set({
                    name,
                    email,
                    photoURL: '',
                    coverURL: '',
                    dob: '',
                    role: 'user',
                    badge: 'newbie',
                    banned: false,
                    banUntil: null,
                    deviceId: getDeviceId(),
                    online: true,
                    lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                    joinDate: firebase.firestore.FieldValue.serverTimestamp(),
                    socialLinks: {
                        facebook: '',
                        whatsapp: '',
                        telegram: '',
                        youtube: ''
                    }
                });
                $('rg-name').value = '';
                $('rg-email').value = '';
                $('rg-pass').value = '';
                showToast('Welcome! 🎉', 'success');
                switchAuth('login')
            } catch (e) {
                showAuthErr('rg-err', friendlyErr(e.code))
            } finally {
                setBtnLoading('rg-btn', false, '<i class="fas fa-user-plus"></i> Create Account')
            }
        }
        async function doLogout() {
            try {
                stopPresence();
                stopAdminLiveWatcher();
                if (unsubNotif) {
                    unsubNotif();
                    unsubNotif = null
                }
                if (unsubChat) {
                    unsubChat();
                    unsubChat = null
                }
                if (unsubLsUnreadWatch) {
                    unsubLsUnreadWatch();
                    unsubLsUnreadWatch = null
                }
                await auth.signOut();
                viewHistory = [];
                showToast('Logged out', 'info')
            } catch (e) {
                showToast('Logout failed', 'error')
            }
        }

        /* ═══════════════════════════════════
           PERMANENT ACCOUNT DELETION
        ═══════════════════════════════════ */
        function openDeleteAccountModal() {
            $('del-acc-confirm-inp').value = '';
            $('del-acc-confirm-btn').disabled = true;
            $('del-acc-pass-inp').value = '';
            $('del-acc-step-1').classList.remove('hidden');
            $('del-acc-step-2').classList.add('hidden');
            $('delete-account-modal').classList.remove('hidden');
        }

        function closeDeleteAccountModal() {
            $('delete-account-modal').classList.add('hidden');
        }

        async function confirmDeleteAccount() {
            if ($('del-acc-confirm-inp').value.trim() !== 'DELETE') return;
            await _performAccountDeletion();
        }

        async function reauthAndDeleteAccount() {
            const pass = $('del-acc-pass-inp').value;
            if (!pass) {
                showToast('Enter your password', 'warn');
                return;
            }
            const btn = $('del-acc-reauth-btn');
            setBtnLoading('del-acc-reauth-btn', true);
            try {
                const cred = firebase.auth.EmailAuthProvider.credential(currentUser.email, pass);
                await currentUser.reauthenticateWithCredential(cred);
                await _performAccountDeletion();
            } catch (e) {
                showToast('পাসওয়ার্ড ভুল হয়েছে অথবা ব্যর্থ হয়েছে: ' + e.message, 'error');
            } finally {
                setBtnLoading('del-acc-reauth-btn', false, '<i class="fas fa-trash-can"></i> Confirm & Delete');
            }
        }

        async function _performAccountDeletion() {
            const uid = currentUser.uid;
            try {
                // পোস্টগুলো কখনোই ডিলিট করা হয় না — শুধু ফ্ল্যাগ বসানো হয়, পোস্ট সাইটে থেকেই যাবে
                try {
                    const postsSnap = await db.collection('posts').where('authorId', '==', uid).get();
                    if (!postsSnap.empty) {
                        const batch = db.batch();
                        postsSnap.forEach(doc => {
                            batch.update(doc.ref, {
                                authorDeleted: true,
                                authorDeletedAt: firebase.firestore.FieldValue.serverTimestamp()
                            });
                        });
                        await batch.commit();
                    }
                } catch (e) {
                    console.warn('Could not flag user posts', e);
                }
                // Clean up Firestore data first (works regardless of auth session state after)
                try {
                    await db.collection('users').doc(uid).delete();
                } catch (e) {
                    console.warn('Could not delete user doc', e);
                }
                try {
                    await db.collection('liveSupport').doc(uid).delete();
                } catch (e) {}

                await currentUser.delete();
                showToast('অ্যাকাউন্ট স্থায়ীভাবে ডিলিট হয়েছে (আপনার পোস্টগুলো সাইটে থেকে যাবে)', 'success');
                closeDeleteAccountModal();
                setTimeout(() => location.reload(), 1200);
            } catch (e) {
                if (e.code === 'auth/requires-recent-login') {
                    $('del-acc-step-1').classList.add('hidden');
                    $('del-acc-step-2').classList.remove('hidden');
                } else {
                    showToast('ডিলিট ব্যর্থ হয়েছে: ' + e.message, 'error');
                }
            }
        }

        /* ═══════════════════════════════════
           RENDER CARD
        ═══════════════════════════════════ */
        function renderCard(p) {
            if (typeof bmhStash === 'function') bmhStash(p);
            const imgs = Array.isArray(p.images) ? p.images : [];
            const img = imgs[0] || '';
            const av = p.authorPhoto || makeAvatar(p.authorName);
            const bdg = p.authorBadgeLabel ? `<span class="badge ${escapeHTML(p.authorBadgeClass)}"><i class="fas ${escapeHTML(p.authorBadgeIcon)}"></i> ${escapeHTML(p.authorBadgeLabel)}</span>` : '';
            const imgCount = imgs.length;
            const trending = (p.downloads || 0) > 50;
            const rt = estimateRead(postDesc(p));
            const imgAreaHTML = imgCount > 1 ?
                imgs.map((im, i) => `<img src="${im}" class="pc-slide ${i===0?'active':''}" loading="lazy" onerror="this.onerror=null;this.src=makeAvatar('?')">`).join('') :
                (img ? `<img src="${img}" class="post-card-img" loading="lazy" onerror="this.onerror=null;this.src=makeAvatar('?')">` : `<div class="post-card-img-empty"><i class="fas fa-image"></i></div>`);

            // ✅ আগে এই ভেরিয়েবলটি এখানে ডিফাইনই করা ছিল না → ReferenceError → "Failed to load"
            let keywordsHTML = '';
            if (Array.isArray(p.keywords) && p.keywords.length > 0) {
                keywordsHTML = `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">` +
                    p.keywords.map(kw => `<span style="font-size:10.5px;font-weight:700;padding:2px 8px;background:var(--accent-light);color:var(--accent);border-radius:6px;font-family:var(--fd);">#${escapeHTML(kw)}</span>`).join('') +
                    `</div>`;
            }

            return `<div class="card card-hover post-card" onclick="openPost('${p.id}')">
    <div class="post-card-img-wrap" ${imgCount>1?'data-multi="1" data-idx="0"':''}>
      ${imgAreaHTML}
      ${imgCount>1?`<div class="img-count-pill"><i class="fas fa-images"></i> ${imgCount}</div>`:''}
    </div>
    <div class="post-card-body">
      <div class="author-row">
        <img src="${av}" class="avatar" style="width:40px;height:40px" data-uid="${escapeHTML(p.authorId||'')}" data-name="${escapeHTML(p.authorName)}" data-badge="${badgeKeyFromClass(p.authorBadgeClass)}" onerror="onImgError(this)">
        <div class="author-info">
          <div class="author-name"><span class="c1" data-uid="${escapeHTML(p.authorId||'')}" data-uname="1">${escapeHTML(p.authorName || 'Unknown')}</span>${bdg}</div>
          <div class="author-meta">${timeAgo(p.createdAt)}</div>
        </div>
        ${trending?`<span class="trending-badge"><i class="fas fa-fire"></i> Hot</span>`:''}
      </div>
      <div class="post-cat-pill">${escapeHTML(p.category || 'General')}</div>
      ${keywordsHTML}
      <div class="post-title c2">${escapeHTML(p.title)}</div>
      <div class="post-desc c2">${escapeHTML(postDesc(p))}</div>
      <div class="post-stats">
        <span><i class="fas fa-heart" style="color:#dc2626"></i> ${p.likes||0}</span>
        <span><i class="fas fa-download" style="color:var(--accent)"></i> ${p.downloads||0}</span>
        <button type="button" class="bmh-cmp-btn" aria-pressed="false" aria-label="Compare this mod" onclick="event.stopPropagation();bmhCompareToggle('${escapeHTML(p.id)}',this)"><i class="fas fa-columns"></i></button>
        ${bmhSizeTag(p)}
      </div>
    </div>
  </div>`
        }

        /* Optimized Auto-Slide: Only runs when the user is on the Home page */
        setInterval(() => {
            if (document.getElementById('home-view').classList.contains('active')) {
                document.querySelectorAll('#home-posts .post-card-img-wrap[data-multi="1"]').forEach(wrap => {
                    const slides = wrap.querySelectorAll('.pc-slide');
                    if (slides.length < 2) return;
                    let idx = parseInt(wrap.dataset.idx || '0');
                    slides[idx].classList.remove('active');
                    idx = (idx + 1) % slides.length;
                    slides[idx].classList.add('active');
                    wrap.dataset.idx = idx;
                });
            }
        }, 4000); // ৩ সেকেন্ডের বদলে ৪ সেকেন্ড করা হলো যাতে ল্যাগ কম হয়


        /* ═══════════════════════════════════
           HOME
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           HOME & FEATURED MODS
        ═══════════════════════════════════ */
        let homeLastDoc = null,
            homeHasMore = true,
            homeLoadingMore = false;
        let HOME_PAGE_SIZE = 15; // V6.1: 30 on wide desktop viewports (viewport-based), 15 otherwise; fixed per feed load so cursor paging stays consistent
        function _bmhPickHomePageSize() {
            try {
                return window.matchMedia('(min-width: 1024px) and (hover: hover)').matches || window.matchMedia('(min-width: 1280px)').matches ? 30 : 15;
            } catch (_) {
                return 15;
            }
        }
        let _homeLoadToken = 0;

        function _homeBaseQuery() {
            let q = db.collection('posts').where('status', '==', 'approved');

            // যদি "All Mods" ক্যাটাগরি না হয়, তবে ক্যাটাগরি ফিল্টার যোগ করা হবে
            if (currentCat !== 'All') {
                q = q.where('category', '==', currentCat);
            }

            // সর্টিং লজিক
            if (currentSort === 'popular') {
                q = q.orderBy('views', 'desc');
            } else if (currentSort === 'downloads') {
                q = q.orderBy('downloads', 'desc');
            } else if (currentSort === 'liked') {
                q = q.orderBy('likes', 'desc');
            } else {
                // ডিফল্ট বা Newest সর্টিং
                q = q.orderBy('createdAt', 'desc');
            }
            return q;
        }


        /* ── একটি হোম কার্ডের HTML ── */
        function homeCardHTML(id, p) {
            const img = (p.images && p.images.length > 0) ? p.images[0] : '';
            const imgCount = p.images ? p.images.length : 0;

            let keywordsHTML = '';
            if (p.keywords && p.keywords.length > 0) {
                keywordsHTML = `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;">` +
                    p.keywords.map(kw => `<span style="font-size:10.5px;font-weight:700;padding:2px 8px;background:var(--accent-light);color:var(--accent);border-radius:6px;font-family:var(--fd);">#${escapeHTML(kw)}</span>`).join('') +
                    `</div>`;
            }

            return `
            <div class="card card-hover post-card" onclick="openPost('${id}')" id="post-${id}">
                <div class="post-card-img-wrap">
                    ${img ? `<img src="${img}" class="post-card-img lazy-img" onload="this.classList.add('loaded')" onerror="onImgError(this)" alt="">` : `<div class="post-card-img-empty"><i class="fas fa-image"></i></div>`}
                    ${imgCount > 1 ? `<div class="img-count-pill"><i class="fas fa-images"></i> ${imgCount}</div>` : ''}
                </div>
                <div class="post-card-body">
                    <div class="author-row" onclick="event.stopPropagation(); viewUser('${p.authorId}')">
                        <img src="${p.authorPhoto || makeAvatar(p.authorName)}" class="avatar" style="width:36px;height:36px" data-uid="${escapeHTML(p.authorId||'')}" data-name="${escapeHTML(p.authorName||'')}" data-badge="${badgeKeyOf('', p.authorBadge)}" onerror="onImgError(this)">
                        <div class="author-info">
                            <div class="author-name"><span data-uid="${escapeHTML(p.authorId||'')}" data-uname="1">${escapeHTML(p.authorName)}</span> ${badgeHTML(getBadge('', p.authorBadge))}</div>
                            <div class="author-meta">${timeAgo(p.createdAt)}</div>
                        </div>
                    </div>
                    <div class="post-cat-pill">${escapeHTML(p.category)}</div>
                    ${keywordsHTML}
                    <div class="post-title c2">${escapeHTML(p.title)}</div>
                    <div class="post-desc c2">${escapeHTML(postDesc(p))}</div>
                    <div class="post-stats">
                        <span><i class="fas fa-heart" style="color:var(--danger)"></i> ${p.likes || 0}</span>
                        <span><i class="fas fa-download" style="color:var(--success)"></i> ${p.downloads || 0}</span>
                        ${bmhSizeTag(p)}
                    </div>
                </div>
            </div>`;
        }

        function _appendHomeSnap(snap, container) {
            let html = '';
            snap.forEach(d => {
                html += homeCardHTML(d.id, d.data());
            });
            container.insertAdjacentHTML('beforeend', html);
            requestAnimationFrame(() => {
                try {
                    observeCards();
                } catch (_) {
                    container.querySelectorAll('.post-card').forEach(c => c.classList.add('show-card', 'card-done'));
                }
            });
        }

        function _fadeHideSkeleton(el) {
            if (!el) return;
            el.classList.add('sk-out');
            setTimeout(() => {
                el.style.display = 'none';
                el.classList.remove('sk-out');
            }, 260);
        }

        /* ═══════════════════════════════════
           HERO STATS + CATEGORY CAROUSেL COUNTS
           (গেস্টসহ সবাই দেখতে পারবে — শুধু approved posts থেকে গোনা হয়,
           কোনো ব্যক্তিগত ডাটা এখানে নেই)
        ═══════════════════════════════════ */
        let _catCountsLoaded = false;

        /* The app uses the Firebase *compat* SDK (firebase-firestore-compat.js 10.14.0). Aggregation queries (count()) exist only in the
           modular SDK (getCountFromServer), so `Query.count` is undefined here — that was the "count is not a function" error.
           Strategy: use count() when a build exposes it; otherwise ONE capped query + client-side tally. Result cached for 10 minutes. */
        const CAT_COUNT_KEY = 'bmh-cat-counts',
            CAT_COUNT_TTL = 10 * 60 * 1000,
            CAT_COUNT_CAP = 1000;
        const CAT_NAMES = ['Car Mods', 'Road Mods', 'Skins', 'Templates', 'Codenames', 'Creator Tools', 'OBB'];

        function _paintCategoryCounts(counts, capped) {
            document.querySelectorAll('[data-cc-count]').forEach(el => {
                const cat = el.getAttribute('data-cc-count');
                if (counts[cat] !== undefined) el.textContent = Number(counts[cat]).toLocaleString() + (capped && cat === 'All' ? '+' : '');
            });
        }
        async function loadCategoryCounts() {
            if (_catCountsLoaded || !db) return;
            try {
                const c = JSON.parse(sessionStorage.getItem(CAT_COUNT_KEY) || 'null');
                if (c && c.t && Date.now() - c.t < CAT_COUNT_TTL && c.counts) {
                    _catCountsLoaded = true;
                    _paintCategoryCounts(c.counts, !!c.capped);
                    return;
                }
            } catch (_) {}
            _catCountsLoaded = true;
            try {
                const base = () => db.collection('posts').where('status', '==', 'approved');
                let counts = {},
                    capped = false;
                if (typeof base().count === 'function') {
                    /* builds that expose aggregation queries */
                    const qs = [base()].concat(CAT_NAMES.map(n => base().where('category', '==', n)));
                    const res = await Promise.all(qs.map(q => q.count().get()));
                    counts.All = res[0].data().count;
                    CAT_NAMES.forEach((n, i) => {
                        counts[n] = res[i + 1].data().count;
                    });
                } else {
                    /* compat SDK: a single query, capped, tallied locally (no 8 separate full reads) */
                    const snap = await base().limit(CAT_COUNT_CAP).get();
                    counts.All = snap.size;
                    CAT_NAMES.forEach(n => {
                        counts[n] = 0;
                    });
                    snap.forEach(d => {
                        const c = d.data().category;
                        if (counts[c] !== undefined) counts[c]++;
                    });
                    capped = snap.size >= CAT_COUNT_CAP;
                }
                _paintCategoryCounts(counts, capped);
                try {
                    sessionStorage.setItem(CAT_COUNT_KEY, JSON.stringify({
                        t: Date.now(),
                        counts,
                        capped
                    }));
                } catch (_) {}
            } catch (e) {
                _catCountsLoaded = false; /* allow a later retry (e.g. after login) instead of staying empty forever */
                if (!loadCategoryCounts._warned) {
                    loadCategoryCounts._warned = true;
                    console.warn('Category counts unavailable:', e && (e.code || e.message));
                }
            }
        }

        /* প্রথম ১৫টি পোস্ট লোড */
        async function loadHome() {
            const container = $('home-posts');
            const loading = $('home-loading');
            const empty = $('home-empty');
            if (!container) return;
            loadCategoryCounts();

            const token = ++_homeLoadToken; // দ্রুত ক্যাটাগরি/সর্ট বদলালে পুরোনো রিকোয়েস্ট বাতিল
            homeLastDoc = null;
            homeHasMore = true;
            homeLoadingMore = false;
            window._bmhHomeKey = '';
            HOME_PAGE_SIZE = _bmhPickHomePageSize();
            const oldBtn = document.getElementById('home-load-more-btn');
            if (oldBtn) oldBtn.remove();

            if (loading) loading.style.display = 'block';
            if (empty) empty.style.display = 'none';
            container.innerHTML = '';

            try {
                const snap = await _homeBaseQuery().limit(HOME_PAGE_SIZE).get();
                if (token !== _homeLoadToken) return;
                if (loading) _fadeHideSkeleton(loading);

                if (snap.empty) {
                    homeHasMore = false;
                    if (empty) empty.style.display = 'flex';
                    return;
                }

                _appendHomeSnap(snap, container);
                homeLastDoc = snap.docs[snap.docs.length - 1];
                homeHasMore = snap.docs.length === HOME_PAGE_SIZE;
                _renderHomeLoadMoreBtn();
                window._bmhHomeKey = currentCat + '|' + currentSort;
            } catch (e) {
                if (token !== _homeLoadToken) return;
                if (loading) loading.style.display = 'none';
                console.error(e);
                showToast('পোস্ট লোড করতে সমস্যা হয়েছে', 'error');
            }
        }

        function _renderHomeLoadMoreBtn() {
            const old = document.getElementById('home-load-more-btn');
            if (old) old.remove();
            if (!homeHasMore) return;
            const btn = document.createElement('button');
            btn.id = 'home-load-more-btn';
            btn.className = 'load-more-btn';
            btn.innerHTML = '<i class="fas fa-arrow-down"></i> Load More Mods';
            btn.onclick = loadMoreHome;
            $('home-posts').insertAdjacentElement('afterend', btn);
        }

        /* Load More চাপলে পরের ১৫টি — এভাবে চলতে থাকবে */
        async function loadMoreHome() {
            if (!homeHasMore || homeLoadingMore || !homeLastDoc) return;

            homeLoadingMore = true;
            const token = _homeLoadToken;
            const btn = document.getElementById('home-load-more-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<div class="spin spin-sm" style="display:inline-block"></div> Loading…';
            }

            try {
                const snap = await _homeBaseQuery().startAfter(homeLastDoc).limit(HOME_PAGE_SIZE).get();
                if (token !== _homeLoadToken) return;

                if (!snap.empty) {
                    _appendHomeSnap(snap, $('home-posts'));
                    homeLastDoc = snap.docs[snap.docs.length - 1];
                }
                homeHasMore = snap.docs.length === HOME_PAGE_SIZE;
            } catch (e) {
                console.error("Load More Error: ", e);
                showToast('Failed to load more posts', 'error');
            } finally {
                homeLoadingMore = false;
                if (token === _homeLoadToken) _renderHomeLoadMoreBtn();
            }
        }


        function setCatCarousel(btn) {
            const cat = btn.dataset.cat;
            if (!currentUser && cat !== 'All') {
                promptGuestLogin('নির্দিষ্ট ক্যাটেগরি ফিল্টার করতে লগইন করুন');
                return;
            }
            document.querySelectorAll('.cc-card').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCat = cat;
            loadHome();

            setTimeout(() => {
                const sortBar = document.querySelector('.sort-bar');
                if (sortBar) {
                    const y = sortBar.getBoundingClientRect().top + window.scrollY - 70;
                    window.scrollTo({
                        top: y,
                        behavior: 'smooth'
                    });
                }
            }, 100);
        }

        let autoSlideInterval;
        let marqueeLinkUrl = ''; // মার্কিউ লিংকের জন্য গ্লোবাল ভ্যারিয়েবল

        async function loadFeaturedMods() {
            const wrapper = $('featured-wrapper');
            const slider = $('featured-slider');
            if (!slider) return;

            featuredPostIds = []; // রিসেট

            try {
                let slides = [];

                // শুধুমাত্র অ্যাডমিনের নিজস্ব আপলোড করা কাস্টম স্লাইডার ছবি ফেচ করা হবে
                try {
                    const customSnap = await db.collection('sliderImages').orderBy('order', 'asc').limit(20).get();
                    customSnap.forEach(doc => slides.push({
                        _type: 'custom',
                        id: doc.id,
                        ...doc.data()
                    }));
                } catch (e) {
                    console.warn('sliderImages query failed:', e);
                }

                // যদি কোনো কাস্টম স্লাইডার না থাকে, তবে স্লাইডার এরিয়াটি হাইড থাকবে
                if (!slides.length) {
                    wrapper.style.display = 'none';
                    return;
                }

                wrapper.style.display = 'block';
                let html = '';
                let dotsHtml = '<div class="slider-dots" id="slider-dots">';
                let index = 0;

                slides.forEach(s => {
                    const img = s.imageUrl || '';
                    const clickAction = s.link ? `window.open('${s.link}','_blank')` : '';

                    html += `
                    <div class="featured-card" ${clickAction ? `onclick="${clickAction}"` : ''}>
                        <div class="featured-img-container">
                            ${img ? `<img src="${img}" class="featured-img" onerror="this.style.display='none'">` : `<i class="fas fa-image" style="font-size:42px;color:var(--t3)"></i>`}
                        </div>
                    </div>`;

                    dotsHtml += `<div class="dot ${index === 0 ? 'active' : ''}" id="dot-${index}"></div>`;
                    index++;
                });

                dotsHtml += '</div>';
                slider.innerHTML = html;

                let existingDots = $('slider-dots');
                if (existingDots) existingDots.remove();
                wrapper.insertAdjacentHTML('beforeend', dotsHtml);

                startAutoSlide(slider);

                slider.addEventListener('touchstart', () => clearInterval(autoSlideInterval), {
                    passive: true
                });
                slider.addEventListener('touchend', () => startAutoSlide(slider), {
                    passive: true
                });
                slider.addEventListener('mousedown', () => clearInterval(autoSlideInterval));
                slider.addEventListener('mouseup', () => startAutoSlide(slider));

            } catch (e) {
                console.error("Featured Mods Error: ", e);
                if (wrapper) wrapper.style.display = 'none';
            }
        }


        // মার্কিউ নোটিশ লোড করার ফাংশন — নোটিশ বোর্ডে থাকা সর্বশেষ নোটিশটি মার্কিউতে দেখাবে
        /* The marquee used to query the whole `notifications` collection for target=='all'. That collection is private per user
           (each broadcast is fanned out as one document per recipient), so a query not restricted to the caller's own userId is
           always refused by Firestore ("Missing or insufficient permissions") — for guests and signed-in users alike.
           Now: (1) read the single public document publicNotices/marquee (written by the admin when a broadcast is sent),
           (2) fall back to the signed-in user's OWN broadcast copies (userId + target filters, equality only → no composite index).
           A failure never reaches the user and is logged once. */
        let _marqueeAt = 0,
            _marqueeBusy = false,
            _marqueeWarned = false;

        function _showMarquee(n) {
            const title = n.title ? String(n.title) : '',
                msg = n.message ? String(n.message) : '';
            if (!title && !msg) return;
            const text = `🔥 ${title}${msg ? ' — ' + msg : ''}`;
            $('marquee-text').textContent = text;
            $('marquee-text-dup').textContent = text;
            marqueeLinkUrl = n.btnLink || '';
            $('marquee-container').style.display = 'block';
            requestAnimationFrame(() => {
                const track = $('marquee-track');
                if (track) {
                    const singleWidth = track.scrollWidth / 2;
                    const duration = Math.max(8, Math.min(40, singleWidth / 45));
                    track.style.setProperty('--mq-dur', duration + 's');
                }
            });
        }
        async function loadMarqueeNotice() {
            if (_marqueeBusy || !db || Date.now() - _marqueeAt < 60000) return;
            _marqueeBusy = true;
            try {
                let shown = false;
                try {
                    const d = await db.collection('publicNotices').doc('marquee').get();
                    if (d.exists) {
                        _showMarquee(d.data());
                        shown = true;
                    }
                } catch (e) {
                    if (!_marqueeWarned) {
                        _marqueeWarned = true;
                        console.info('Marquee: publicNotices/marquee is not readable yet (see Firestore rules note).', e && e.code);
                    }
                }
                if (!shown && currentUser) {
                    try {
                        const snap = await db.collection('notifications').where('userId', '==', currentUser.uid).where('target', '==', 'all').limit(20).get();
                        let best = null,
                            bt = -1;
                        snap.forEach(x => {
                            const n = x.data(),
                                t = n.createdAt && n.createdAt.toMillis ? n.createdAt.toMillis() : 0;
                            if (t >= bt) {
                                bt = t;
                                best = n;
                            }
                        });
                        if (best) _showMarquee(best);
                    } catch (e) {
                        if (!_marqueeWarned) {
                            _marqueeWarned = true;
                            console.info('Marquee notice unavailable:', e && e.code);
                        }
                    }
                }
                _marqueeAt = Date.now();
            } finally {
                _marqueeBusy = false;
            }
        }

        // মার্কিউতে ক্লিক করলে অ্যাক্টিভিটি দেখাবে
        function handleMarqueeClick() {
            if (marqueeLinkUrl && isValidUrl(marqueeLinkUrl)) {
                window.open(marqueeLinkUrl, '_blank');
            } else {
                navTo('notifications');
            }
        }

        function updateSliderDots(slider) {
            const scrollLeft = slider.scrollLeft;
            const cardWidth = slider.offsetWidth;
            const activeIndex = Math.round(scrollLeft / cardWidth);

            document.querySelectorAll('.dot').forEach((dot, idx) => {
                dot.classList.toggle('active', idx === activeIndex);
            });
        }

        function startAutoSlide(slider) {
            clearInterval(autoSlideInterval);
            autoSlideInterval = setInterval(() => {
                if (!slider) return;
                const cardWidth = slider.offsetWidth;
                const maxScrollLeft = slider.scrollWidth - slider.clientWidth;

                if (slider.scrollLeft >= maxScrollLeft - 10) {
                    slider.scrollTo({
                        left: 0,
                        behavior: 'smooth'
                    });
                } else {
                    slider.scrollTo({
                        left: slider.scrollLeft + cardWidth,
                        behavior: 'smooth'
                    });
                }
            }, 3000);
        }

        /* ═══════════════════════════════════
           POST DETAIL
        ═══════════════════════════════════ */
        /* silent = true হলে (লাইক/সেভ এর পর রি-রেন্ডার) ভিউ কাউন্ট বাড়বে না, স্কেলেটনও ফ্ল্যাশ করবে না */
        async function openPost(postId, silent = false) {
            currentPostId = postId;
            if (!silent) {
                navTo('detail');
                $('detail-content').innerHTML = skeletonDetailHTML();
            }

            try {
                const ref = db.collection('posts').doc(postId);
                const doc = await ref.get();
                if (!doc.exists) {
                    $('detail-content').innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-search"></i></div><h3>Post not found</h3></div>';
                    return
                }
                const p = {
                    id: doc.id,
                    ...doc.data()
                };
                const isOwner = currentUser && p.authorId === currentUser.uid;
                const uid = currentUser ? currentUser.uid : '__guest__';
                const isLiked = (p.likedBy || []).includes(uid);
                const isSaved = (p.favoritedBy || []).includes(uid);
                // ✅ স্ট্যাটস: ডেটাবেস থেকে আসা আসল সংখ্যাকে Number এ কনভার্ট করা হচ্ছে (মিসম্যাচ হবে না)
                const stLikes = Number(p.likes) || 0;
                const stDownloads = Number(p.downloads) || 0;
                const av = p.authorPhoto || makeAvatar(p.authorName);
                const bdg = p.authorBadgeLabel ? `<span class="badge ${escapeHTML(p.authorBadgeClass)}"><i class="fas ${escapeHTML(p.authorBadgeIcon)}"></i> ${escapeHTML(p.authorBadgeLabel)}</span>` : '';
                const imgs = (Array.isArray(p.images) ? p.images : []).filter(u => typeof u === 'string' && /^(https?:\/\/|data:image\/)/i.test(u)).map(u => u.replace(/'/g, '%27').replace(/"/g, '%22').replace(/</g, '%3C').replace(/>/g, '%3E'));
                const rt = estimateRead(postDesc(p));
                const trending = (p.downloads || 0) > 50;
                const imgsJSON = JSON.stringify(imgs).replace(/"/g, '&quot;');
                let dlHTML = '';
                if (p.downloadLinks && p.downloadLinks.length) {
                    dlHTML = p.downloadLinks.filter(l => l && bmhSafeUrl(l.url)).map(l => {
                        const pi = getPlatformInfo(l.platform);
                        return `<a href="${bmhSafeUrl(l.url)}" target="_blank" rel="noopener" onclick="return handleDownloadClick('${p.id}')" class="dl-btn"><i class="${pi.icon}"></i> Download Now<span class="platform-tag">${pi.label}</span></a>`
                    }).join('')
                } else if (p.downloadLink && bmhSafeUrl(p.downloadLink)) {
                    dlHTML = `<a href="${bmhSafeUrl(p.downloadLink)}" target="_blank" rel="noopener" onclick="return handleDownloadClick('${p.id}')" class="dl-btn"><i class="fas fa-download"></i> Download</a>`
                } else {
                    dlHTML = `<p style="text-align:center;color:var(--t3);font-size:13px;padding:12px;font-weight:500">No download link</p>`
                }
                if (!dlHTML) dlHTML = `<p style="text-align:center;color:var(--t3);font-size:13px;padding:12px;font-weight:500">No download link</p>`;
                const fileSizeHTML = (typeof bmhVersionHTML === 'function' && p.bussidVersion ? `<div style="text-align:center;margin-top:8px">${bmhVersionHTML(p)}</div>` : '') + (p.fileSize ? `<div style="display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;color:var(--t3);font-weight:700;margin-top:8px"><i class="fas fa-hdd"></i> File Size: <span style="color:var(--t1)">${escapeHTML(p.fileSize)}</span></div>` : '');

                const filePassPlain = await resolveFilePassword(p);

                const filePasswordHTML = filePassPlain ? `
    <div class="file-pass-box" style="position:relative; overflow:hidden;">
        <!-- 🌟 স্ক্র্যাচ ক্যানভাস (ওপরে থাকবে) -->
        <canvas id="scratch-pad" style="position:absolute; inset:0; z-index:10; width:100%; height:100%; cursor:pointer; border-radius:18px;"></canvas>
        
        <div class="file-pass-inner">
            <div class="file-pass-icon"><i class="fas fa-key"></i></div>
            <div style="flex:1;min-width:0">
                <div class="file-pass-label">ফাইল পাসওয়ার্ড</div>
                <div class="file-pass-value">
                    <span id="file-pass-text">${escapeHTML(filePassPlain)}</span>
                    <button type="button" onclick="copyFilePassword('${escapeHTML(filePassPlain).replace(/'/g,"\\'")}')"><i class="fas fa-copy"></i> Copy</button>
                </div>
            </div>
        </div>
    </div>` : '';

                const galHTML = imgs.length > 1 ? `<div style="padding:0 18px 16px"><div class="sec-div" style="padding:0 0 10px">Gallery (${imgs.length})</div><div class="img-gallery">${imgs.map(i=>`<img src="${i}" onerror="onImgError(this)" onclick="openLightbox('${i}',${imgsJSON})" loading="lazy">`).join('')}</div></div>` : '';
                const editBtn = isOwner ? `<button onclick="openEditPost('${p.id}')" class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px;border:1.5px dashed var(--border)"><i class="fas fa-edit"></i> Edit Post ${p.status==='approved'?'(Re-approval needed)':''}</button>` : '';
                // Message poster button (not shown to self)
                const msgBtn = (!isOwner && p.authorId && !p.authorDeleted) ? `<button onclick="startChat('${p.authorId}','${bmhJsArg(p.authorName)}','${bmhJsArg(p.authorPhoto)}')" class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px"><i class="fas fa-comment-dots"></i> Message Poster</button>` : '';
                const promoBtnHTML = (p.promoLink && isValidUrl(p.promoLink)) ? `<a href="${bmhSafeUrl(p.promoLink)}" target="_blank" rel="noopener" class="btn btn-ghost btn-full" style="margin-top:10px; border:1.5px dashed var(--accent); color:var(--accent)"><i class="fas fa-external-link-alt"></i> Promotional Link / Video</a>` : '';
                $('detail-content').innerHTML = `
${imgs[0] ? `
<div style="position:relative; overflow:hidden;" class="dtl-wrap" ondblclick="doubleTapLike('${p.id}', this, event)">
    
    <!-- 🌟 Ambient Glow Effect (নতুন যুক্ত করা হয়েছে) -->
    <img src="${imgs[0]}" style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; filter:blur(25px) saturate(200%); opacity:0.6; transform:scale(1.1); z-index:-1; pointer-events:none;" onerror="onImgError(this)" alt="glow">
    
    <!-- অরিজিনাল মেইন ছবি -->
    <img src="${imgs[0]}" class="detail-hero" onerror="onImgError(this)" onclick="openLightbox('${imgs[0]}',${imgsJSON})">
    
    <div class="dtl-heart"><i class="fas fa-heart"></i></div>
    
    ${imgs.length > 1 ? `<div class="img-count-pill"><i class="fas fa-images"></i> ${imgs.length} photos</div>` : ''}
</div>
` : `<div class="detail-hero-empty"><i class="fas fa-image"></i></div>`}

<div class="detail-body">
    <div>
        ${trending ? `<span class="trending-badge" style="margin-bottom:10px;display:inline-flex"><i class="fas fa-fire"></i> Trending</span>` : ''}
        ${typeof bmhCrumbs === 'function' ? bmhCrumbs(p) : ''}
        <div class="detail-title">${escapeHTML(p.title || '')}</div>
        
        <!-- 🌟 Animated Counters এর জন্য একটু মডিফাই করা হয়েছে -->
        <div class="detail-stats" style="margin-top:8px">
            <span title="Likes"><i class="fas fa-heart" style="color:#dc2626"></i> <span class="num-anim" id="stat-likes" data-val="${stLikes}">${stLikes}</span></span>
            <span title="Downloads"><i class="fas fa-download" style="color:var(--accent)"></i> <span class="num-anim" id="stat-downloads" data-val="${stDownloads}">${stDownloads}</span></span>
            <span><i class="fas fa-clock" style="color:var(--t3)"></i> ${rt}</span>
        </div>
    </div>

    ${!currentUser ? `
    <div class="guest-post-banner">
        <div class="gpb-title"><i class="fas fa-lock" style="color:var(--accent)"></i> লাইক, সেভ, ডাউনলোড ও চ্যাট করতে লগইন করুন — ফুল এক্সপেরিয়েন্সের জন্য একটি অ্যাকাউন্ট প্রয়োজন।</div>
        <div class="gpb-row">
            <button class="btn btn-primary btn-sm" style="flex:1" onclick="showLoginScreen('login')"><i class="fas fa-sign-in-alt"></i> Login</button>
            <button class="btn btn-outline btn-sm" style="flex:1" onclick="showLoginScreen('register')"><i class="fas fa-user-plus"></i> Creator Account</button>
        </div>
    </div>` : ''}

        <div class="detail-action-bar">
          <button id="like-btn" onclick="toggleLike('${p.id}')" class="dab ${isLiked?'liked':''}"><div class="dab-icon"><i class="fas fa-heart"></i></div><div class="dab-label">${isLiked?'Liked':'Like'} (${stLikes})</div></button>
          <button id="save-btn" onclick="toggleSave('${p.id}')" class="dab ${isSaved?'saved':''}"><div class="dab-icon"><i class="fas fa-bookmark"></i></div><div class="dab-label">${isSaved?'Saved':'Save'}</div></button>
         <button onclick="downloadPostImage()" class="dab"><div class="dab-icon"><i class="fas fa-image"></i></div><div class="dab-label">Get Image</div></button>
   ${!isOwner?`<button onclick="openReportModal('${p.id}','${bmhJsArg(p.title)}')" class="dab"><div class="dab-icon"><i class="fas fa-flag"></i></div><div class="dab-label">Report</div></button>`:''}
        </div>
        <div class="author-card" onclick="${p.authorDeleted ? '' : `viewUser('${p.authorId}')`}" style="${p.authorDeleted?'cursor:default':''}">
          <img src="${av}" class="avatar" style="width:54px;height:54px" data-uid="${escapeHTML(p.authorId||'')}" data-name="${escapeHTML(p.authorName||'')}" data-badge="${badgeKeyFromClass(p.authorBadgeClass)}" onerror="onImgError(this)">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px">
              <span style="font-weight:800;color:var(--t1);font-family:var(--fd)" data-uid="${escapeHTML(p.authorId||'')}" data-uname="1">${escapeHTML(p.authorName||'Unknown')}</span>${bdg}
              ${p.authorDeleted ? `<span style="font-size:10px;font-weight:700;color:var(--t3);background:var(--bg2);border:1px solid var(--border);padding:2px 8px;border-radius:10px"><i class="fas fa-user-slash"></i> Deleted Account</span>` : ''}
            </div>
            <div style="font-size:12px;color:var(--t3);font-weight:500">Posted ${fmtDate(p.createdAt)}</div>
          </div>
          ${p.authorDeleted ? '' : '<i class="fas fa-chevron-right" style="color:var(--t3);font-size:13px"></i>'}
        </div>
        <div class="desc-box">
          <div class="desc-box-label">Description</div>
          <div class="desc-text">${escapeHTML(postDesc(p) || '') || 'No description.'}</div>
        </div>
        ${typeof bmhDetailMeta === 'function' ? bmhDetailMeta(p) : ''}
        ${filePasswordHTML}
             <div class="dl-buttons">${dlHTML}</div>${fileSizeHTML}
        ${promoBtnHTML}
        ${msgBtn}${editBtn}
      </div>${galHTML}`;
                // ✅ ভিউ কাউন্ট এখন শুধু একবার বাড়বে (আগে দুইবার বাড়ত)
                if (!silent) {
                    ref.update({
                        views: firebase.firestore.FieldValue.increment(1)
                    }).catch(() => {});
                }
                animateCounters($('detail-content'));
            } catch (e) {
                console.error(e);
                $('detail-content').innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-exclamation-circle"></i></div><h3 style="color:var(--danger)">Failed to load</h3></div>'
            }
        }

        /* ── Animated counters: আসল সংখ্যা সবসময় টেক্সটে থাকে, অ্যানিমেশন শুধু 0 থেকে গুনে ওঠে ── */
        function animateCounters(root) {
            const els = (root || document).querySelectorAll('.num-anim');
            const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
            els.forEach(el => {
                const target = parseInt(el.dataset.val, 10) || 0;
                el.textContent = String(target);
                if (target <= 0 || reduce) return;
                const dur = Math.min(1200, 450 + Math.log10(target + 1) * 260);
                const t0 = performance.now();
                el.textContent = '0';
                const step = now => {
                    const k = Math.min(1, (now - t0) / dur);
                    const eased = 1 - Math.pow(1 - k, 4);
                    el.textContent = String(k < 1 ? Math.round(target * eased) : target);
                    if (k < 1) requestAnimationFrame(step);
                };
                requestAnimationFrame(step);
            });
        }

        /* Copies the file password to clipboard (feature 4) */
        function copyFilePassword(pass) {
            const done = () => showToast('পাসওয়ার্ড কপি হয়েছে ✅', 'success');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(pass).then(done).catch(() => {
                    const ta = document.createElement('textarea');
                    ta.value = pass;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                    done();
                });
            } else {
                const ta = document.createElement('textarea');
                ta.value = pass;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
                done();
            }
        }
        /* গেস্ট হলে ডাউনলোড লিংকে ক্লিক করলে নতুন ট্যাবে যাওয়ার আগেই লগইন প্রম্পট দেখাবে (return false → নেভিগেশন আটকে যাবে) */
        function handleDownloadClick(postId) {
            if (!currentUser) {
                promptGuestLogin('মড ডাউনলোড করতে লগইন করুন');
                return false;
            }
            trackDownload(postId);
            return true;
        }

        async function trackDownload(postId) {
            // Only increment if user hasn't downloaded recently (anti-fake via localStorage)
            const key = `dl-${postId}-${currentUser?.uid||'anon'}`;
            const last = localStorage.getItem(key);
            const now = Date.now();
            if (last && now - parseInt(last) < 3600000) return; // 1hr cooldown
            localStorage.setItem(key, now.toString());
            await db.collection('posts').doc(postId).update({
                downloads: firebase.firestore.FieldValue.increment(1)
            }).catch(() => {});
        }
        /* পোস্টে লাইক পড়লে পোস্টকারীকে নোটিফিকেশন পাঠানো (অনলাইনে থাকলে সরাসরি বাম্প দেখাবে initNotifListener এর মাধ্যমে) */
        async function notifyPostLike(postData, postId) {
            try {
                if (!postData.authorId || postData.authorId === currentUser.uid) return; // নিজের পোস্টে নিজে লাইক দিলে নোটিফাই করা হবে না
                await db.collection('notifications').add({
                    userId: postData.authorId,
                    title: '❤️ New Like',
                    message: `${userProfile?.name||'Someone'} liked your post "${(postData.title||'').substring(0,60)}"`,
                    read: false,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    type: 'like',
                    postId,
                    fromUserId: currentUser.uid,
                    fromUserName: userProfile?.name || '',
                    fromUserPhoto: userProfile?.photoURL || ''
                });
            } catch (e) {
                console.warn('notifyPostLike failed', e)
            }
        }

        async function toggleLike(pid) {
            if (!currentUser) {
                promptGuestLogin('লাইক করতে লগইন করুন');
                return;
            }
            const btn = $('like-btn');
            if (btn) btn.style.opacity = '.5';
            try {
                const ref = db.collection('posts').doc(pid);
                const doc = await ref.get();
                if (!doc.exists) return;
                const postData = doc.data();
                const liked = (postData.likedBy || []).includes(currentUser.uid);
                if (liked) await ref.update({
                    likedBy: firebase.firestore.FieldValue.arrayRemove(currentUser.uid),
                    likes: firebase.firestore.FieldValue.increment(-1)
                });
                else {
                    await ref.update({
                        likedBy: firebase.firestore.FieldValue.arrayUnion(currentUser.uid),
                        likes: firebase.firestore.FieldValue.increment(1)
                    });
                    notifyPostLike(postData, pid);
                }
                openPost(pid, true)
            } catch (e) {
                showToast('Failed to update like', 'error');
                if (btn) btn.style.opacity = '1'
            }
        }

        /* Instagram-style double tap to like (feature 9) */
        async function doubleTapLike(pid, wrapEl, ev) {
            if (ev) ev.preventDefault();
            const heart = wrapEl.querySelector('.dtl-heart');
            if (heart) {
                heart.classList.remove('pop');
                void heart.offsetWidth; // force reflow to restart animation
                heart.classList.add('pop');
            }
            if (!currentUser) return;
            try {
                const ref = db.collection('posts').doc(pid);
                const doc = await ref.get();
                if (!doc.exists) return;
                const postData = doc.data();
                const liked = (postData.likedBy || []).includes(currentUser.uid);
                if (!liked) {
                    await ref.update({
                        likedBy: firebase.firestore.FieldValue.arrayUnion(currentUser.uid),
                        likes: firebase.firestore.FieldValue.increment(1)
                    });
                    notifyPostLike(postData, pid);
                    _bumpLikeUIAfterDoubleTap();
                }
            } catch (e) {}
        }

        function _bumpLikeUIAfterDoubleTap() {
            const likeBtn = $('like-btn');
            if (likeBtn && !likeBtn.classList.contains('liked')) {
                likeBtn.classList.add('liked');
                const stat = $('stat-likes');
                const next = (stat ? (parseInt(stat.dataset.val, 10) || 0) : 0) + 1;
                const label = likeBtn.querySelector('.dab-label');
                if (label) label.textContent = `Liked (${next})`;
                if (stat) {
                    stat.dataset.val = next;
                    stat.textContent = next;
                }
            }
        }

        async function toggleSave(pid) {
            if (!currentUser) {
                promptGuestLogin('সেভ করতে লগইন করুন');
                return;
            }
            const btn = $('save-btn');
            if (btn) btn.style.opacity = '.5';
            try {
                const ref = db.collection('posts').doc(pid);
                const doc = await ref.get();
                if (!doc.exists) {
                    if (btn) btn.style.opacity = '1';
                    return;
                }
                const saved = (doc.data().favoritedBy || []).includes(currentUser.uid);
                if (saved) {
                    await ref.update({
                        favoritedBy: firebase.firestore.FieldValue.arrayRemove(currentUser.uid)
                    });
                    showToast('Removed from saved', 'info', {
                        undo: () => toggleSave(pid)
                    })
                } else {
                    await ref.update({
                        favoritedBy: firebase.firestore.FieldValue.arrayUnion(currentUser.uid)
                    });
                    showToast('Saved! 🔖', 'success')
                }
                openPost(pid, true)
            } catch (e) {
                showToast(e && e.code === 'permission-denied' ? 'Saving is not permitted for this mod' : 'Could not update saved mods — try again', 'error');
                if (btn) btn.style.opacity = '1'
            }
        }

        /* ═══════════════════════════════════
           NOTIFICATIONS
        ═══════════════════════════════════ */
        async function loadNotifications() {
            const list = $('notif-list');
            list.innerHTML = skeletonListHTML(6);
            try {
                const snap = await db.collection('notifications').where('userId', '==', currentUser.uid).orderBy('createdAt', 'desc').limit(50).get();
                if (snap.empty) {
                    list.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-bell-slash"></i></div><h3>No notifications</h3><p>You're all caught up!</p></div>`;
                    return
                }
                const im = {
                    approved: 'fa-check-circle',
                    rejected: 'fa-times-circle',
                    like: 'fa-heart',
                    comment: 'fa-comment',
                    system: 'fa-info-circle',
                    reupload_request: 'fa-image'
                };
                const cm = {
                    approved: '#059669',
                    rejected: '#dc2626',
                    like: '#dc2626',
                    comment: 'var(--accent)',
                    system: 'var(--warn)',
                    reupload_request: '#d97706'
                };
                let html = '';
                snap.forEach(d => {
                    const n = {
                        id: d.id,
                        ...d.data()
                    };
                    const ic = im[n.type] || ((n.fromAdmin || n.type === 'admin') ? 'fa-user-shield' : 'fa-bell');
                    const co = cm[n.type] || 'var(--accent)';

                    // 🔔 নতুন যুক্ত করা হলো: বাটন থাকলে সেটি লিস্টে শো করানোর কোড
                    const actionButton = (n.btnText && bmhSafeUrl(n.btnLink)) ?
                        `<a href="${bmhSafeUrl(n.btnLink)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" class="btn btn-primary btn-sm" style="margin-top:8px; padding:6px 14px; font-size:11.5px; text-decoration:none;"><i class="fas fa-link"></i> ${escapeHTML(n.btnText)}</a>` :
                        (n.type === 'reupload_request' && n.postId ? `<button onclick="event.stopPropagation();markOneRead('${n.id}');openEditPost('${n.postId}')" class="btn btn-primary btn-sm" style="margin-top:8px; padding:6px 14px; font-size:11.5px;"><i class="fas fa-upload"></i> Re-upload Now</button>` : '');

                    let clickAction = '';
                    if (n.type === 'like' && n.postId) clickAction = `openPost('${n.postId}')`;
                    else if (n.type === 'reupload_request' && n.postId) clickAction = `openEditPost('${n.postId}')`;
                    else if (n.type === 'rejected' && n.postId) clickAction = `bmhShowRejection('${n.postId}')`;

                    html += `<div class="notif-item ${n.read?'':'unread'}" onclick="markOneRead('${n.id}');${clickAction}">
                        <div class="notif-icon" style="color:${co}"><i class="fas ${ic}"></i></div>
                        <div style="flex:1;min-width:0">
                            <div style="font-size:14px;font-weight:800;color:var(--t1);margin-bottom:3px;font-family:var(--fd)">${(typeof bmhNotifLabel === 'function' ? bmhNotifLabel(n) : '') + escapeHTML((typeof bmhNotifPick === 'function' ? bmhNotifPick(n, 'title') : n.title) || 'Notification')}</div>
                            <div style="font-size:13px;color:var(--t2);line-height:1.55;font-weight:400">${escapeHTML((typeof bmhNotifPick === 'function' ? bmhNotifPick(n, 'message') : n.message) || '')}</div>
                            ${actionButton}
                            <div style="font-size:11px;color:var(--t3);margin-top:5px;font-weight:600">${timeAgo(n.createdAt)}</div>
                        </div>
                        ${!n.read?'<div class="notif-dot"></div>':''}
                    </div>`
                });
                list.innerHTML = html;
                const dot = $('notif-dot');
                if (dot) dot.classList.remove('visible')
            } catch (e) {
                console.error(e);
                list.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load</h3></div>`
            }
        }

        async function markOneRead(id) {
            try {
                await db.collection('notifications').doc(id).update({
                    read: true
                });
                const el = document.querySelector(`.notif-item[onclick="markOneRead('${id}')"]`);
                if (el) {
                    el.classList.remove('unread');
                    const dot = el.querySelector('.notif-dot');
                    if (dot) dot.remove()
                }
            } catch (e) {
                console.error(e);
                showToast('Could not mark as read', 'error')
            }
        }

        async function markAllRead() {
            if (!currentUser) return;
            try {
                const snap = await db.collection('notifications').where('userId', '==', currentUser.uid).where('read', '==', false).get();
                if (snap.empty) return;
                const batch = db.batch();
                snap.forEach(d => batch.update(d.ref, {
                    read: true
                }));
                await batch.commit();
                document.querySelectorAll('.notif-item.unread').forEach(el => {
                    el.classList.remove('unread');
                    const dot = el.querySelector('.notif-dot');
                    if (dot) dot.remove()
                });
                const badge = $('notif-dot');
                if (badge) badge.classList.remove('visible');
                showToast('All notifications marked as read', 'success')
            } catch (e) {
                console.error(e);
                showToast('Failed to mark as read', 'error')
            }
        }

        /* ═══════════════════════════════════
           SEARCH
        ═══════════════════════════════════ */
        function onSearch() {
            const q = $('search-inp').value.trim();
            if (!q) {
                $('search-hint').style.display = 'flex';
                $('search-results').innerHTML = '';
                $('search-filter-bar').style.display = 'none';
                $('search-sort-bar').style.display = 'none';
                hideSearchSuggestions();
                renderRecentSearches();
                loadTrendingSearches();
                return
            }
            $('search-hint').style.display = 'none';
            $('recent-searches-section').style.display = 'none';
            $('trending-searches-section').style.display = 'none';
            renderSearchSuggestions(q);
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => doSearch(q), 360)
        }

        /* ── লাইভ সার্চ সাজেশন — টাইপ করার সাথে সাথে ম্যাচিং টাইটেলগুলো দেখাবে ── */
        async function _ensureSearchPostsCache() {
            if (_searchPostsCache) return _searchPostsCache;
            try {
                const snap = await db.collection('posts').where('status', '==', 'approved').orderBy('createdAt', 'desc').limit(200).get();
                _searchPostsCache = [];
                snap.forEach(d => _searchPostsCache.push({
                    id: d.id,
                    ...d.data()
                }));
            } catch (e) {
                _searchPostsCache = [];
            }
            return _searchPostsCache;
        }

        async function renderSearchSuggestions(q) {
            const box = $('search-suggest-box');
            const posts = await _ensureSearchPostsCache();
            const ql = q.toLowerCase();
            const matches = posts.filter(p => (p.title || '').toLowerCase().includes(ql)).slice(0, 5);
            if (!matches.length || $('search-inp').value.trim() !== q) {
                box.classList.add('hidden');
                box.innerHTML = '';
                return;
            }
            box.innerHTML = matches.map(p => `<div class="search-suggest-row" onclick="quickSearch('${bmhJsArg(p.title)}')"><i class="fas fa-search" style="color:var(--t3);font-size:12px"></i><span>${escapeHTML(p.title || '')}</span><span class="search-suggest-cat">${escapeHTML(p.category || '')}</span></div>`).join('');
            box.classList.remove('hidden');
        }

        function hideSearchSuggestions() {
            const box = $('search-suggest-box');
            if (box) {
                box.classList.add('hidden');
                box.innerHTML = '';
            }
        }

        function setSearchCat(btn) {
            document.querySelectorAll('#search-filter-bar .filter-chip').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            searchCat = btn.dataset.scat;
            if (_lastSearchQuery) doSearch(_lastSearchQuery, true);
        }

        function setSearchSort(btn) {
            document.querySelectorAll('#search-sort-bar .sort-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            searchSort = btn.dataset.ssort;
            if (_lastSearchQuery) doSearch(_lastSearchQuery, true);
        }

        async function doSearch(query, isRefine) {
            hideSearchSuggestions();
            _lastSearchQuery = query;
            const el = $('search-results');
            el.innerHTML = loadingHTML('Searching…');
            $('search-filter-bar').style.display = 'flex';
            $('search-sort-bar').style.display = 'flex';
            const q = query.toLowerCase();
            if (!isRefine) {
                addRecentSearch(query);
                trackSearchTrend(query);
            }
            try {
                const posts = await _ensureSearchPostsCache();
                let res = posts.filter(p => {
                    const matchesQ = (p.title || '').toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q) || (p.authorName || '').toLowerCase().includes(q) || postDesc(p).toLowerCase().includes(q);
                    const matchesCat = searchCat === 'All' || p.category === searchCat;
                    return matchesQ && matchesCat;
                });
                if (searchSort === 'downloads') res.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
                else if (searchSort === 'liked') res.sort((a, b) => ((b.likedBy || []).length || b.likes || 0) - ((a.likedBy || []).length || a.likes || 0));
                else res.sort((a, b) => {
                    const at = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
                    const bt = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
                    return bt - at;
                });
                if (!res.length) {
                    el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-search-minus"></i></div><h3>No results</h3><p>Try different keywords or filters</p></div>`;
                    return
                }
                el.innerHTML = `<div style="font-size:12px;font-weight:700;color:var(--t3);margin-bottom:12px;font-family:var(--fd)">${res.length} result${res.length!==1?'s':''} for "<strong>${escapeHTML(query)}</strong>"</div>` + res.map((p, i) => renderCard(p, i)).join('')
            } catch (e) {
                console.error(e);
                el.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Search failed</h3></div>`
            }
        }

        /* ═══════════════════════════════════
           LEADERBOARD
        ═══════════════════════════════════ */
        async function loadLeaderboard() {
            loadLB(lbType, null)
        }
        async function loadLB(type, btn) {
            lbType = type;
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            const btnMap = {
                season: 'lb-s-btn',
                weekly: 'lb-w-btn',
                alltime: 'lb-a-btn',
                halloffame: 'lb-h-btn',
                members: 'lb-m-btn'
            };
            if (btn) btn.classList.add('active');
            else {
                const b = $(btnMap[type] || 'lb-s-btn');
                if (b) b.classList.add('active')
            }
            if (type === 'members') {
                await loadMembersDirectory();
                return;
            }
            if (type === 'halloffame') {
                await loadHallOfFame();
                return;
            }
            const content = $('lb-content');
            content.innerHTML = loadingHTML();
            try {
                let q;
                if (type === 'weekly') {
                    const wa = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                    q = db.collection('posts').where('status', '==', 'approved').where('createdAt', '>=', firebase.firestore.Timestamp.fromDate(wa)).orderBy('createdAt', 'desc')
                } else if (type === 'season') {
                    const now = new Date();
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                    q = db.collection('posts').where('status', '==', 'approved').where('createdAt', '>=', firebase.firestore.Timestamp.fromDate(monthStart)).orderBy('createdAt', 'desc')
                } else {
                    q = db.collection('posts').where('status', '==', 'approved').orderBy('createdAt', 'desc')
                }
                const snap = await q.limit(300).get();
                const authors = {};
                snap.forEach(d => {
                    const p = d.data();
                    if (!p.authorId) return;
                    if (!authors[p.authorId]) authors[p.authorId] = {
                        uid: p.authorId,
                        name: p.authorName || 'Unknown',
                        photo: p.authorPhoto || '',
                        badgeClass: p.authorBadgeClass || '',
                        badgeLabel: p.authorBadgeLabel || '',
                        badgeIcon: p.authorBadgeIcon || '',
                        score: 0,
                        posts: 0,
                        downloads: 0,
                        likes: 0
                    };
                    authors[p.authorId].downloads += p.downloads || 0;
                    authors[p.authorId].likes += p.likes || 0;
                    authors[p.authorId].score += (p.downloads || 0) * 2 + (p.likes || 0);
                    authors[p.authorId].posts++
                });
                // Legacy (pre-cutoff) or deleted accounts never appear on any leaderboard (feature 10)
                const filteredAuthors = await _filterOutLegacyAuthors(authors);
                const sorted = Object.values(filteredAuthors).sort((a, b) => b.score - a.score).slice(0, 20);
                if (!sorted.length) {
                    const emptyMsg = type === 'weekly' ? 'No mods this week.' : type === 'season' ? 'No mods posted this month yet.' : 'No mods available.';
                    content.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-trophy"></i></div><h3>No data yet</h3><p>${emptyMsg}</p></div>`;
                    return
                }
                // Progress bar: how close the current user is to entering the Hall of Fame (top 3) this season
                let progressHTML = '';
                if (type === 'season' && currentUser) {
                    const thirdScore = sorted[Math.min(2, sorted.length - 1)].score || 1;
                    const me = sorted.find(a => a.uid === currentUser.uid);
                    const myScore = me ? me.score : 0;
                    const myRank = me ? sorted.indexOf(me) + 1 : null;
                    const pct = myRank && myRank <= 3 ? 100 : Math.min(100, Math.round((myScore / thirdScore) * 100));
                    progressHTML = `<div class="season-progress-card">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;color:var(--t1);font-family:var(--fd)">
              <span><i class="fas fa-star" style="color:var(--warn)"></i> Your Hall of Fame Progress</span>
              <span style="color:var(--accent)">${pct}%</span>
            </div>
            <div class="season-progress-track"><div class="season-progress-fill" style="width:${pct}%"></div></div>
            <div style="font-size:11.5px;color:var(--t3);margin-top:8px;font-weight:500">${myRank&&myRank<=3?'🎉 You are currently in the Hall of Fame zone this month!':myRank?`You're ranked #${myRank} this month · ${myScore} pts (need ${Math.max(0,thirdScore-myScore)} more to reach Top 3)`:"Post & get downloads/likes this month to climb toward the Hall of Fame!"}</div>
          </div>`;
                }
                const medals = ['🥇', '🥈', '🥉'];
                const pc = ['gold', 'silver', 'bronze'];
                const top3 = sorted.slice(0, 3);
                let podHTML = '<div class="lb-podium">';
                const order = top3.length === 1 ? [0] : top3.length === 2 ? [1, 0] : [1, 0, 2];
                order.forEach(i => {
                    if (!top3[i]) {
                        podHTML += '<div></div>';
                        return
                    }
                    const a = top3[i];
                    const av = a.photo || makeAvatar(a.name);
                    podHTML += `<div class="lb-card ${pc[i]||''}" onclick="viewUser('${a.uid}')"><div class="lb-rank">${medals[i]||i+1}</div><img src="${av}" class="avatar" style="width:54px;height:54px;border:2px solid var(--border)" data-uid="${escapeHTML(a.uid||'')}" data-name="${escapeHTML(a.name||'')}" data-badge="${badgeKeyFromClass(a.badgeClass)}" onerror="onImgError(this)"><div style="font-size:13px;font-weight:800;color:var(--t1);font-family:var(--fd)" class="c1" data-uid="${escapeHTML(a.uid||'')}" data-uname="1">${a.name}</div>${a.badgeLabel?`<span class="badge ${a.badgeClass}"><i class="fas ${a.badgeIcon}"></i> ${a.badgeLabel}</span>`:''}<div style="font-size:14px;font-weight:900;color:var(--accent);font-family:var(--fd)">${a.score} pts</div><div style="font-size:10px;color:var(--t3);font-weight:600">${a.posts} mod${a.posts!==1?'s':''}</div></div>`
                });
                podHTML += '</div>';
                let listHTML = '';
                sorted.slice(3).forEach((a, i) => {
                    const av = a.photo || makeAvatar(a.name);
                    listHTML += `<div class="lb-row" onclick="viewUser('${a.uid}')"><div class="lb-rank-num">#${i+4}</div><img src="${av}" class="avatar" style="width:46px;height:46px;border:1.5px solid var(--border)" data-uid="${escapeHTML(a.uid||'')}" data-name="${escapeHTML(a.name||'')}" data-badge="${badgeKeyFromClass(a.badgeClass)}" onerror="onImgError(this)"><div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:800;color:var(--t1);font-family:var(--fd)" class="c1" data-uid="${escapeHTML(a.uid||'')}" data-uname="1">${a.name}</div><div style="font-size:12px;color:var(--t3);margin-top:2px;font-weight:600">${a.posts} mod${a.posts!==1?'s':''} · ↓${a.downloads} · ♥${a.likes}</div></div><div style="text-align:right"><div style="font-size:16px;font-weight:900;color:var(--accent);font-family:var(--fd)">${a.score}</div><div style="font-size:10px;color:var(--t3);font-weight:600">pts</div></div></div>`
                });
                const periodLabel = type === 'weekly' ? 'Weekly' : type === 'season' ? 'This Month' : 'All-time';
                content.innerHTML = progressHTML + podHTML + `<div class="sec-div" style="margin:4px 0 8px">Rankings</div>` + (listHTML || '') + `<div style="text-align:center;padding:18px 0 8px;font-size:12px;color:var(--t3);font-weight:500">Score = Downloads × 2 + Likes · ${periodLabel}</div>`;
            } catch (e) {
                console.error(e);
                content.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load</h3></div>`
            }
        }

        /* ═══════════════════════════════════
           SEASONAL LEADERBOARD → HALL OF FAME (feature 5)
           When a new calendar month begins, the top creators from the
           PREVIOUS month get archived into the `hallOfFame` collection.
           This check runs client-side (whichever logged-in user opens the
           app first after month-rollover triggers the archive, since this
           is a static front-end app with no server cron).
        ═══════════════════════════════════ */
        function _seasonKeyFor(date) {
            return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`
        }

        /* Computes the top-3 creators for a given month directly from posts
           (read-only, works for any signed-in user regardless of admin
           write permissions). Used both by the admin-triggered archiver
           and as a live fallback so Hall of Fame is never empty just
           because no admin has opened the app yet this month. */
        async function computeMonthTop3(year, month) {
            const start = new Date(year, month, 1);
            const end = new Date(year, month + 1, 1);
            const snap = await db.collection('posts')
                .where('status', '==', 'approved')
                .where('createdAt', '>=', firebase.firestore.Timestamp.fromDate(start))
                .where('createdAt', '<', firebase.firestore.Timestamp.fromDate(end))
                .get();
            const authors = {};
            snap.forEach(d => {
                const p = d.data();
                if (!p.authorId) return;
                if (!authors[p.authorId]) authors[p.authorId] = {
                    uid: p.authorId,
                    name: p.authorName || 'Unknown',
                    photo: p.authorPhoto || '',
                    badgeClass: p.authorBadgeClass || '',
                    badgeLabel: p.authorBadgeLabel || '',
                    score: 0,
                    posts: 0
                };
                authors[p.authorId].score += (p.downloads || 0) * 2 + (p.likes || 0);
                authors[p.authorId].posts++
            });
            const filteredAuthors = await _filterOutLegacyAuthors(authors);
            return Object.values(filteredAuthors).sort((a, b) => b.score - a.score).slice(0, 3);
        }

        async function checkSeasonRollover() {
            if (!db) return;
            try {
                const now = new Date();
                const currentSeason = _seasonKeyFor(now);
                const cfgRef = db.collection('config').doc('app');
                const cfgDoc = await cfgRef.get();
                const lastProcessed = cfgDoc.exists ? cfgDoc.data().lastSeasonProcessed : null;
                if (lastProcessed === currentSeason) return; // Already archived for this month

                // Compute previous month's date range
                const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const prevSeason = _seasonKeyFor(prevMonthDate);

                // Don't re-archive a season that's already saved
                const hofDoc = await db.collection('hallOfFame').doc(prevSeason).get();
                if (!hofDoc.exists) {
                    const top3 = await computeMonthTop3(prevMonthDate.getFullYear(), prevMonthDate.getMonth());
                    if (top3.length) {
                        await db.collection('hallOfFame').doc(prevSeason).set({
                            season: prevSeason,
                            top: top3,
                            archivedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    }
                }
                await cfgRef.set({
                    lastSeasonProcessed: currentSeason
                }, {
                    merge: true
                });
            } catch (e) {
                console.warn('Season rollover check failed', e);
            }
        }

        async function loadHallOfFame() {
            const content = $('lb-content');
            content.innerHTML = loadingHTML('Loading Hall of Fame…');
            try {
                const snap = await db.collection('hallOfFame').orderBy('season', 'desc').limit(12).get();
                const archived = [];
                snap.forEach(d => archived.push(d.data()));

                // If the most recently completed month hasn't been archived yet
                // (e.g. no admin has opened the app since the month rolled over),
                // compute it live so Hall of Fame is never wrongly empty.
                const now = new Date();
                const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const prevSeason = _seasonKeyFor(prevMonthDate);
                if (!archived.some(a => a.season === prevSeason)) {
                    try {
                        const liveTop3 = await computeMonthTop3(prevMonthDate.getFullYear(), prevMonthDate.getMonth());
                        if (liveTop3.length) {
                            archived.unshift({
                                season: prevSeason,
                                top: liveTop3,
                                _live: true
                            });
                        }
                    } catch (e) {
                        console.warn('Live Hall of Fame fallback failed', e);
                    }
                }
                archived.sort((a, b) => b.season.localeCompare(a.season));

                if (!archived.length) {
                    content.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-trophy"></i></div><h3>Hall of Fame is empty</h3><p>Top creators are archived here at the start of each new month.</p></div>`;
                    return
                }
                const medals = ['🥇', '🥈', '🥉'];
                const rankCls = ['gold', 'silver', 'bronze'];
                let html = '<div class="hof-wrap">';
                archived.forEach((data, seasonIdx) => {
                    const seasonLabel = new Date(data.season + '-01').toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long'
                    });
                    html += `<div class="hof-season-title">${seasonIdx===0?'<i class="fas fa-crown"></i> ':''}${seasonLabel}${data._live?' <span class="hof-live-tag">LIVE</span>':''}</div>`;
                    (data.top || []).forEach((a, i) => {
                        const av = a.photo || makeAvatar(a.name);
                        html += `<div class="hof-card hof-${rankCls[i]||'other'}" onclick="viewUser('${a.uid}')">
              <div class="hof-medal">${medals[i]||'🏅'}</div>
              <div class="hof-avatar-wrap">
                <img src="${av}" class="avatar hof-avatar" data-uid="${escapeHTML(a.uid||'')}" data-name="${escapeHTML(a.name||'')}" data-badge="${badgeKeyFromClass(a.badgeClass)}" onerror="onImgError(this)">
              </div>
              <div class="hof-info">
                <div class="hof-name c1">${escapeHTML(a.name)}</div>
                <div class="hof-stats">${a.posts} mod${a.posts!==1?'s':''} · <strong>${a.score}</strong> pts</div>
              </div>
              <i class="fas fa-chevron-right hof-arrow"></i>
            </div>`
                    });
                });
                html += '</div>';
                content.innerHTML = html;
            } catch (e) {
                console.error(e);
                content.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load Hall of Fame</h3></div>`
            }
        }

        /* ═══════════════════════════════════
           MEMBERS DIRECTORY (admins + badge holders, ranked)
        ═══════════════════════════════════ */
        const RANK_ORDER = {
            admin: 5,
            legend: 4,
            veteran: 3,
            regular: 2,
            rookie: 1,
            newbie: 0
        };

        async function loadMembersDirectory() {
            const content = $('lb-content');
            content.innerHTML = loadingHTML('Loading members…');
            try {
                const snap = await db.collection('users').get();
                const members = [];
                snap.forEach(d => {
                    const u = {
                        id: d.id,
                        ...d.data()
                    };
                    const isAdmin = u.role === 'admin' || u.badge === 'admin';
                    const rankKey = isAdmin ? 'admin' : (u.badge || 'newbie');
                    if (rankKey === 'newbie') return; // newbie বাদ
                    members.push({
                        ...u,
                        rankKey,
                        rankVal: RANK_ORDER[rankKey] ?? 0
                    });
                });
                members.sort((a, b) => {
                    if (b.rankVal !== a.rankVal) return b.rankVal - a.rankVal;
                    return (a.name || '').localeCompare(b.name || '')
                });
                if (!members.length) {
                    content.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-medal"></i></div><h3>No promoted members yet</h3><p>Admins and badge-holders will appear here.</p></div>`;
                    return
                }
                let html = '<div style="display:flex;flex-direction:column;gap:8px">';
                members.forEach(u => {
                    const av = u.photoURL || makeAvatar(u.name);
                    const bdg = getBadge(u.role, u.badge);
                    const isMe = currentUser && u.id === currentUser.uid;
                    html += `<div class="card" style="display:flex;align-items:center;gap:12px;padding:12px 14px">
            <img src="${av}" class="avatar msg-avatar-click" style="width:50px;height:50px;flex-shrink:0" data-uid="${escapeHTML(u.id||'')}" data-name="${escapeHTML(u.name||'')}" data-badge="${u.rankKey}" onerror="onImgError(this)" onclick="viewUser('${u.id}')">
            <div style="flex:1;min-width:0" class="msg-name-click" onclick="viewUser('${u.id}')">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span style="font-size:14px;font-weight:800;color:var(--t1);font-family:var(--fd)" class="c1">${escapeHTML(u.name||'Unknown')}</span>
                ${badgeHTML(bdg)}
              </div>
              <div style="font-size:11.5px;color:var(--t3);margin-top:2px;font-weight:500">Member since ${fmtDate(u.joinDate)}</div>
            </div>
            ${!isMe?`<button class="icon-btn" title="Message" onclick="event.stopPropagation();startChat('${u.id}','${bmhJsArg(u.name)}','${u.photoURL||''}')"><i class="fas fa-comment-dots"></i></button>`:''}
          </div>`
                });
                html += '</div>';
                content.innerHTML = html;
            } catch (e) {
                console.error(e);
                content.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load members</h3></div>`
            }
        }


        /* ═══════════════════════════════════
           FAVORITES
        ═══════════════════════════════════ */
        async function loadFavorites() {
            const el = $('fav-content');
            el.innerHTML = skeletonGridHTML(4);
            try {
                const snap = await db.collection('posts').where('status', '==', 'approved').where('favoritedBy', 'array-contains', currentUser.uid).orderBy('createdAt', 'desc').get();
                if (snap.empty) {
                    el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-bookmark"></i></div><h3>No saved mods</h3><p>Tap bookmark on any mod to save it here.</p><button class="btn btn-primary" style="margin-top:12px" onclick="navTo('home')">Browse mods</button></div>`;
                    return
                }
                let html = '';
                snap.forEach(d => html += renderCard({
                    id: d.id,
                    ...d.data()
                }));
                el.innerHTML = html
            } catch (e) {
                if (e && e.code === 'failed-precondition' && typeof bmhFavFallback === 'function') return bmhFavFallback(el);
                bmhFavError(el, e)
            }
        }

        /* ═══════════════════════════════════
           VIEW USER
        ═══════════════════════════════════ */
        /* ইউজারের অ্যাপ্রুভড পোস্ট: কম্পোজিট ইনডেক্স না থাকলেও যেন কাজ করে (ফলব্যাক কুয়েরি) */
        async function _fetchUserApprovedPosts(uid) {
            try {
                const s = await db.collection('posts').where('authorId', '==', uid).where('status', '==', 'approved').orderBy('createdAt', 'desc').limit(20).get();
                return s.docs;
            } catch (e) {
                console.warn('Indexed user-posts query failed, using fallback:', e);
                const s = await db.collection('posts').where('authorId', '==', uid).where('status', '==', 'approved').limit(50).get();
                const ms = t => (t && t.toMillis) ? t.toMillis() : (t ? new Date(t).getTime() || 0 : 0);
                return s.docs.sort((a, b) => ms(b.data().createdAt) - ms(a.data().createdAt)).slice(0, 20);
            }
        }

        async function viewUser(uid, isRetry) {
            if (!uid || uid === 'undefined' || uid === 'null') {
                showToast('এই ইউজারের প্রোফাইল পাওয়া যায়নি', 'warn');
                return;
            }
            if (!isRetry) navTo('user');
            const el = $('user-content');
            el.innerHTML = skeletonListHTML(5);
            try {
                const [udoc, psDocs] = await Promise.all([db.collection('users').doc(String(uid)).get(), _fetchUserApprovedPosts(String(uid))]);
                const ps = {
                    forEach: fn => psDocs.forEach(fn)
                };
                if (!udoc.exists) {
                    el.innerHTML = '<div class="empty"><h3>User not found</h3></div>';
                    return
                }
                const u = {
                    id: udoc.id,
                    ...udoc.data()
                };
                const bdg = getBadge(u.role, u.badge);

                const av = u.photoURL || makeAvatar(u.name);
                let tv = 0,
                    tl = 0,
                    td = 0;
                const posts = [];
                ps.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    tv += p.views || 0;
                    tl += p.likes || 0;
                    td += p.downloads || 0;
                    posts.push(p)
                });
                const isMe = currentUser && uid === currentUser.uid;
                const soc = u.socialLinks || {};
                let socHTML = '';
                if (soc.facebook || soc.whatsapp || soc.telegram || soc.youtube) {
                    socHTML = '<div class="social-links">';
                    if (soc.facebook) socHTML += `<a href="${soc.facebook}" target="_blank" rel="noopener" class="sl-btn sl-facebook"><i class="fab fa-facebook-f"></i> Facebook</a>`;
                    if (soc.whatsapp) socHTML += `<a href="${soc.whatsapp}" target="_blank" rel="noopener" class="sl-btn sl-whatsapp"><i class="fab fa-whatsapp"></i> WhatsApp</a>`;
                    if (soc.telegram) socHTML += `<a href="${soc.telegram}" target="_blank" rel="noopener" class="sl-btn sl-telegram"><i class="fab fa-telegram-plane"></i> Telegram</a>`;
                    if (soc.youtube) socHTML += `<a href="${soc.youtube}" target="_blank" rel="noopener" class="sl-btn sl-youtube"><i class="fab fa-youtube"></i> YouTube</a>`;
                    socHTML += '</div>'
                }
                const msgBtn = !isMe ? `<div style="padding:0 16px 10px"><button onclick="startChat('${uid}','${bmhJsArg(u.name)}','${u.photoURL||''}')" class="btn btn-outline btn-full"><i class="fas fa-comment-dots"></i> Send Message</button></div>` : '';
                const coverHTML = u.coverURL ? `<div class="cover-photo-wrap"><img src="${u.coverURL}" onerror="this.parentElement.style.display='none'"></div>` : '';
                const heroCls = u.coverURL ? 'user-hero has-cover' : 'user-hero';
                el.innerHTML = `${coverHTML}<div class="${heroCls}"><img src="${av}" class="avatar" style="width:96px;height:96px;margin-bottom:14px;box-shadow:0 8px 28px rgba(109, 74, 255,.28)" data-uid="${escapeHTML(u.id||uid||'')}" data-name="${escapeHTML(u.name||'')}" data-badge="${badgeKeyOf(u.role,u.badge)}" onerror="onImgError(this)"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:5px"><span style="font-size:24px;font-weight:900;color:var(--t1);letter-spacing:-.4px;font-family:var(--fd)" data-uid="${escapeHTML(u.id||uid||'')}" data-uname="1">${u.name||'User'}</span>${badgeHTML(bdg)}</div>${u.dob?`<div style="font-size:12px;color:var(--t3);margin-top:4px;font-weight:500"><i class="fas fa-birthday-cake"></i> ${u.dob}</div>`:''}<div style="font-size:12px;color:var(--t3);margin-top:4px;font-weight:500">Member since ${fmtDate(u.joinDate)}</div>${u.bio?`<div style="font-size:13px;color:var(--t2);margin-top:10px;max-width:320px;line-height:1.6;font-weight:500;text-align:center">${escapeHTML(u.bio)}</div>`:''}${!isMe?socHTML:''}</div><div class="stat-grid" style="padding:16px">${[['📝',posts.length,'Mods'],['👁️',tv,'Views'],['❤️',tl,'Likes'],['📥',td,'Downloads']].map(([i,v,l])=>`<div class="stat-box"><div class="si">${i}</div><div class="sv">${v}</div><div class="sl">${l}</div></div>`).join('')}</div>${msgBtn}<div style="padding:0 16px 20px">${posts.length?`<div class="sec-div" style="padding:0 0 10px">Published Mods</div>${posts.map(p=>{ try { return renderCard(p) } catch (err) { console.error('renderCard failed for', p.id, err); return '' } }).join('')}`:`<div class="empty" style="padding:32px 0"><div class="empty-icon"><i class="fas fa-inbox"></i></div><h3>No mods yet</h3></div>`}</div>`
                if (typeof bmhRenderTradingCard === 'function') bmhRenderTradingCard(el, u, {
                    posts: posts.length,
                    views: tv,
                    likes: tl,
                    downloads: td
                });
                /* V6.1.1: Creator Level of THIS profile's owner (approved mods, downloads, likes + their verified mission XP) */
                if (typeof bmhRenderPublicLevel === 'function') bmhRenderPublicLevel(el, u, {
                    approved: posts.length,
                    likes: tl,
                    downloads: td
                });
                if (typeof bmhAdminProfileTools === 'function') bmhAdminProfileTools(el, u, posts); /* V6.2: admin-only inspection card + Send Notification */
            } catch (e) {
                console.error('viewUser failed:', e);
                el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-exclamation-circle"></i></div><h3 style="color:var(--danger)">Failed to load</h3><p style="margin:6px 0 14px;color:var(--t3);font-size:13px">সাময়িক সমস্যা হয়েছে। আবার চেষ্টা করুন।</p><button class="btn btn-primary btn-sm" onclick="viewUser('${String(uid).replace(/'/g, '')}', true)"><i class="fas fa-rotate"></i> Try Again</button></div>`
            }
        }

        /* ═══════════════════════════════════
           MY PROFILE
        ═══════════════════════════════════ */
        async function loadProfile() {
            if (!currentUser) return;
            $('profile-content').innerHTML = skeletonListHTML(5);
            try {
                const ud = await db.collection('users').doc(currentUser.uid).get();
                if (!ud.exists) {
                    $('profile-content').innerHTML = '<div class="empty"><h3>Profile not found</h3></div>';
                    return;
                }
                userProfile = {
                    id: ud.id,
                    ...ud.data()
                };
                const snap = await db.collection('posts').where('authorId', '==', currentUser.uid).orderBy('createdAt', 'desc').get();
                let views = 0,
                    likes = 0,
                    dls = 0,
                    appr = 0,
                    pend = 0,
                    rej = 0;
                snap.forEach(d => {
                    const pd = d.data();
                    views += pd.views || 0;
                    likes += pd.likes || 0;
                    dls += pd.downloads || 0;
                    if (pd.status === 'approved') appr++;
                    else if (pd.status === 'pending') pend++;
                    else rej++
                });
                const photo = userProfile.photoURL || makeAvatar(userProfile.name || '?');
                const bdg = getBadge(userProfile.role, userProfile.badge);

                const total = appr + pend + rej;
                const _bmhDayStart = Date.parse(new Date(Date.now() + 360 * 60000).toISOString().slice(0, 10) + 'T00:00:00+06:00'); // Asia/Dhaka midnight
                window._bmhProfileStats = {
                    todayUploads: snap.docs.filter(d => {
                        const c = d.data().createdAt;
                        return d.data().status !== 'rejected' && c && typeof c.toMillis === 'function' && c.toMillis() >= _bmhDayStart;
                    }).length,
                    posts: total,
                    approved: appr,
                    views: views,
                    likes: likes,
                    downloads: dls
                };
                const soc = userProfile.socialLinks || {};
                let cs = 0;
                if (userProfile.name) cs += 30;
                if (userProfile.photoURL) cs += 30;
                if (userProfile.dob) cs += 20;
                if (soc.facebook || soc.whatsapp || soc.telegram || soc.youtube) cs += 20;
                let socHTML = '';
                if (soc.facebook || soc.whatsapp || soc.telegram || soc.youtube) {
                    socHTML = '<div class="social-links">';
                    if (soc.facebook) socHTML += `<a href="${soc.facebook}" target="_blank" rel="noopener" class="sl-btn sl-facebook"><i class="fab fa-facebook-f"></i> Facebook</a>`;
                    if (soc.whatsapp) socHTML += `<a href="${soc.whatsapp}" target="_blank" rel="noopener" class="sl-btn sl-whatsapp"><i class="fab fa-whatsapp"></i> WhatsApp</a>`;
                    if (soc.telegram) socHTML += `<a href="${soc.telegram}" target="_blank" rel="noopener" class="sl-btn sl-telegram"><i class="fab fa-telegram-plane"></i> Telegram</a>`;
                    if (soc.youtube) socHTML += `<a href="${soc.youtube}" target="_blank" rel="noopener" class="sl-btn sl-youtube"><i class="fab fa-youtube"></i> YouTube</a>`;
                    socHTML += '</div>'
                }
                const isAdmin = userProfile.role === 'admin' || userProfile.badge === 'admin';
                const coverHTML = userProfile.coverURL ? `<div class="cover-photo-wrap"><img src="${userProfile.coverURL}" onerror="this.parentElement.style.display='none'"></div>` : '';
                const heroCls = userProfile.coverURL ? 'profile-hero has-cover' : 'profile-hero';
                $('profile-content').innerHTML = `${coverHTML}<div class="${heroCls}"><img src="${photo}" class="avatar" style="width:100px;height:100px;margin-bottom:16px;box-shadow:0 8px 30px rgba(109, 74, 255,.3)" data-uid="${escapeHTML(currentUser.uid)}" data-name="${escapeHTML(userProfile.name||'')}" data-badge="${badgeKeyOf(userProfile.role,userProfile.badge)}" onerror="onImgError(this)"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:7px"><span class="profile-name" data-uid="${escapeHTML(currentUser.uid)}" data-uname="1">${userProfile.name||'User'}</span>${badgeHTML(bdg)}</div><div class="profile-email">${userProfile.email||''}</div>${userProfile.dob?`<div style="font-size:12px;color:var(--t3);margin-top:5px;font-weight:500"><i class="fas fa-birthday-cake"></i> ${userProfile.dob}</div>`:''}<div style="font-size:12px;color:var(--t3);margin-top:5px;font-weight:500">Member since ${fmtDate(userProfile.joinDate)}</div>${userProfile.bio?`<div style="font-size:13px;color:var(--t2);margin-top:10px;max-width:320px;line-height:1.6;font-weight:500">${escapeHTML(userProfile.bio)}</div>`:''}${socHTML}</div>
<div class="completion-bar-wrap"><div class="completion-label"><span><i class="fas fa-user-check"></i> Profile Completion</span><span style="color:${cs===100?'var(--success)':'var(--accent)'};font-family:var(--fd)">${cs}%</span></div><div class="completion-track"><div class="completion-fill" style="width:${cs}%"></div></div>${cs<100?`<div style="font-size:11px;color:var(--t3);margin-top:6px;font-weight:500"><i class="fas fa-lightbulb"></i> Complete your profile for a better experience</div>`:`<div style="font-size:11px;color:var(--success);margin-top:6px;font-weight:700">🎉 Profile complete!</div>`}</div>
<div class="stat-grid" style="padding:0 16px 16px">${[['📝',total,'Posts'],['👁️',views,'Views'],['❤️',likes,'Likes'],['📥',dls,'Downloads']].map(([i,v,l])=>`<div class="stat-box"><div class="si">${i}</div><div class="sv">${v}</div><div class="sl">${l}</div></div>`).join('')}</div>
<div style="display:flex;flex-direction:column;gap:8px;padding:0 16px 16px">${pend>0?`<div class="alert-box alert-warn"><i class="fas fa-clock"></i> ${pend} post${pend>1?'s':''} pending review</div>`:''}${rej>0?`<div class="alert-box alert-danger"><i class="fas fa-times-circle"></i> ${rej} post${rej>1?'s':''} rejected</div>`:''}</div>
<div class="profile-actions">
  <button onclick="navTo('edit-profile')" class="btn btn-outline btn-full"><i class="fas fa-edit"></i> Edit Profile</button>
  <button onclick="loadMyPosts()" class="btn btn-ghost btn-full"><i class="fas fa-list"></i> My Posts (${total})</button>
  <button onclick="navTo('favorites')" class="btn btn-ghost btn-full"><i class="fas fa-bookmark"></i> Saved Mods</button>
  <button onclick="shareProfileCard()" class="btn btn-ghost btn-full" id="share-profile-card-btn"><i class="fas fa-share-square"></i> Share Profile Card</button>
  ${isAdmin?`<button onclick="openAdminPanel()" class="btn btn-ghost btn-full" id="profile-admin-panel-btn" style="color:var(--accent);border-color:rgba(109, 74, 255,.3);position:relative"><i class="fas fa-shield-alt"></i> Admin Panel<span id="admin-live-dot-2" class="notif-badge notif-badge-live" style="top:-4px;right:-4px"></span></button>`:''}
  <button onclick="doLogout()" class="btn btn-full" style="background:var(--danger-light);color:var(--danger);border:1.5px solid rgba(220,38,38,.2)"><i class="fas fa-sign-out-alt"></i> Sign Out</button>
</div>

<div class="menu-section">
  <div class="menu-section-title">More</div>
  <div class="menu-card">
    <div class="menu-row hidden" id="push-notif-toggle-row" style="cursor:default">
      <div class="menu-row-icon"><i class="fas fa-bell"></i></div>
      <span>Push Notifications<div style="font-size:10.5px;color:var(--t3);font-weight:600" id="push-notif-status-label">বন্ধ আছে</div></span>
      <label class="toggle-switch" style="flex-shrink:0" onclick="event.stopPropagation()">
        <input type="checkbox" id="push-notif-toggle" onchange="togglePushNotifications(this.checked)">
        <span class="toggle-slider"></span>
      </label>
    </div>
    <div class="menu-row" onclick="navTo('about')"><div class="menu-row-icon"><i class="fas fa-circle-info"></i></div><span>About Us<small class="menu-sub">Our story and mission</small></span><i class="fas fa-chevron-right menu-row-arrow"></i></div>
    <div class="menu-row" onclick="navTo('contact')"><div class="menu-row-icon"><i class="fas fa-headset"></i></div><span>Contact Us<small class="menu-sub">Get help or send feedback</small></span><i class="fas fa-chevron-right menu-row-arrow"></i></div>
    <div class="menu-row" onclick="navTo('privacy')"><div class="menu-row-icon"><i class="fas fa-shield-halved"></i></div><span>Privacy Policy<small class="menu-sub">How your data is handled</small></span><i class="fas fa-chevron-right menu-row-arrow"></i></div>
    <div class="menu-row" onclick="navTo('terms')"><div class="menu-row-icon"><i class="fas fa-file-contract"></i></div><span>Terms &amp; Conditions<small class="menu-sub">Community rules</small></span><i class="fas fa-chevron-right menu-row-arrow"></i></div>
  </div>
  <div class="about-card" style="margin:14px 0 0"><div class="about-card-title"><i class="fas fa-bus" style="color:var(--accent)"></i> About Bussid Mods Hub</div><p>A community platform for Bus Simulator Indonesia mod creators and enthusiasts. Share skins, car mods, road mods, templates, and codenames.</p><div style="margin-top:10px;display:inline-flex;align-items:center;gap:7px;background:var(--grd);padding:5px 14px;border-radius:50px;box-shadow:0 4px 14px rgba(109, 74, 255,.3)"><i class="fas fa-rocket" style="color:#fff;font-size:11px"></i><span style="color:#fff;font-weight:800;font-size:12px;font-family:var(--fd)">V6.0 — Frozen Winter Edition</span></div></div>
  <div class="menu-card bmh-danger-card" style="margin-top:14px">
    <div class="menu-row bmh-danger-row" role="button" tabindex="0" aria-label="Delete account" onclick="openDeleteAccountModal()"><div class="menu-row-icon"><i class="fas fa-trash-can"></i></div><span style="color:var(--danger)">Delete Account Permanently</span><i class="fas fa-chevron-right menu-row-arrow"></i></div>
  </div>
</div>`
                _refreshPushToggleUI();
                syncAdminLiveDotUI();
                if (typeof bmhAfterProfileRender === 'function') bmhAfterProfileRender();
            } catch (e) {
                $('profile-content').innerHTML = '<div class="empty"><h3 style="color:var(--danger)">Failed to load</h3></div>'
            }
        }

        /* ═══════════════════════════════════
           PROFILE CARD SHARE (feature 3)
           Draws a nice image card with avatar, name, badge & stats,
           then lets the user save it to their gallery / share it.
        ═══════════════════════════════════ */
        function _loadImgForCanvas(url) {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = () => resolve(img);
                img.onerror = () => reject(new Error('load failed'));
                img.src = url;
            });
        }

        function _roundRectPath(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        }

        let _profileCardBlob = null;

        async function shareProfileCard() {
            if (!userProfile || !currentUser) return;
            const btn = $('share-profile-card-btn');
            const origHTML = btn ? btn.innerHTML : '';
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<div class="spin spin-sm"></div> Generating…';
            }
            try {
                await new Promise(r => setTimeout(r, 0)); // let the spinner paint before drawing
                try {
                    if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('900 48px Merriweather'), document.fonts.load('700 22px "Merriweather Sans"')]), new Promise(r => setTimeout(r, 900))]);
                } catch (_) {}
                const W = 900,
                    H = 1250;
                const canvas = document.createElement('canvas');
                canvas.width = W;
                canvas.height = H;
                const ctx = canvas.getContext('2d');
                const SERIF = "'Merriweather', Georgia, 'Times New Roman', serif";
                const SANS = "'Merriweather Sans', 'Helvetica Neue', Arial, sans-serif";
                const fit = (text, weight, maxSize, minSize, maxW, family) => {
                    let size = maxSize;
                    ctx.font = `${weight} ${size}px ${family}`;
                    while (size > minSize && ctx.measureText(text).width > maxW) {
                        size -= 2;
                        ctx.font = `${weight} ${size}px ${family}`;
                    }
                    if (ctx.measureText(text).width > maxW) {
                        let t = text;
                        while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
                        text = t + '…';
                    }
                    return text;
                };
                const wrapLines = (text, maxW, maxLines) => {
                    const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
                    const lines = [];
                    let cur = '';
                    for (const w of words) {
                        const t = cur ? cur + ' ' + w : w;
                        if (ctx.measureText(t).width <= maxW) cur = t;
                        else {
                            if (cur) lines.push(cur);
                            cur = w;
                            if (lines.length === maxLines) break;
                        }
                    }
                    if (cur && lines.length < maxLines) lines.push(cur);
                    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
                        let l = lines[maxLines - 1];
                        while (l.length > 1 && ctx.measureText(l + '…').width > maxW) l = l.slice(0, -1);
                        lines[maxLines - 1] = l + '…';
                    }
                    return lines;
                };
                const flake = (cx, cy, r, alpha, lw) => {
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.strokeStyle = `rgba(185,240,255,${alpha})`;
                    ctx.lineWidth = lw;
                    ctx.lineCap = 'round';
                    for (let i = 0; i < 6; i++) {
                        ctx.rotate(Math.PI / 3);
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(0, -r);
                        ctx.moveTo(0, -r * .55);
                        ctx.lineTo(-r * .22, -r * .78);
                        ctx.moveTo(0, -r * .55);
                        ctx.lineTo(r * .22, -r * .78);
                        ctx.stroke();
                    }
                    ctx.restore();
                };
                const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(n);

                // Background: midnight navy → frozen blue, aurora wash, deterministic snow
                const bg = ctx.createLinearGradient(0, 0, W * .35, H);
                bg.addColorStop(0, '#061626');
                bg.addColorStop(.55, '#0b2640');
                bg.addColorStop(1, '#102B45');
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, W, H);
                [
                    [140, 120, 420, 'rgba(118,215,255,.26)'],
                    [780, 260, 380, 'rgba(185,240,255,.14)'],
                    [700, 1180, 460, 'rgba(58,168,224,.2)']
                ].forEach(([x, y, r, c]) => {
                    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
                    g.addColorStop(0, c);
                    g.addColorStop(1, 'rgba(0,0,0,0)');
                    ctx.fillStyle = g;
                    ctx.fillRect(0, 0, W, H);
                });
                let seed = 7;
                const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
                for (let i = 0; i < 70; i++) {
                    ctx.fillStyle = `rgba(244,251,255,${.1 + rnd() * .4})`;
                    ctx.beginPath();
                    ctx.arc(rnd() * W, rnd() * H, .8 + rnd() * 2.2, 0, 6.283);
                    ctx.fill();
                }
                // Frame + corner crystals
                ctx.strokeStyle = 'rgba(185,240,255,.7)';
                ctx.lineWidth = 3;
                _roundRectPath(ctx, 22, 22, W - 44, H - 44, 36);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,.22)';
                ctx.lineWidth = 1;
                _roundRectPath(ctx, 34, 34, W - 68, H - 68, 28);
                ctx.stroke();
                [
                    [62, 62],
                    [W - 62, 62],
                    [62, H - 62],
                    [W - 62, H - 62]
                ].forEach(([x, y]) => flake(x, y, 20, .75, 2));

                // Header
                ctx.textAlign = 'center';
                ctx.fillStyle = '#F4FBFF';
                ctx.font = `800 24px ${SANS}`;
                if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
                ctx.fillText('BUSSID MODS HUB', W / 2 + 3, 108);
                ctx.fillStyle = '#76D7FF';
                ctx.font = `700 16px ${SANS}`;
                ctx.letterSpacing = '4px';
                ctx.fillText('V6.0 — FROZEN WINTER EDITION', W / 2 + 2, 140);
                if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
                const dl = ctx.createLinearGradient(150, 0, W - 150, 0);
                dl.addColorStop(0, 'rgba(185,240,255,0)');
                dl.addColorStop(.5, 'rgba(185,240,255,.7)');
                dl.addColorStop(1, 'rgba(185,240,255,0)');
                ctx.fillStyle = dl;
                ctx.fillRect(150, 166, W - 300, 1.5);
                flake(W / 2, 166, 11, .9, 1.6);

                // Glass panel
                const pg = ctx.createLinearGradient(0, 200, 0, 1056);
                pg.addColorStop(0, 'rgba(244,251,255,.13)');
                pg.addColorStop(1, 'rgba(244,251,255,.05)');
                ctx.fillStyle = pg;
                _roundRectPath(ctx, 70, 200, W - 140, 856, 40);
                ctx.fill();
                ctx.strokeStyle = 'rgba(185,240,255,.4)';
                ctx.lineWidth = 1.5;
                ctx.stroke();

                // Avatar with icy ring
                const avSize = 200,
                    avCy = 352;
                let avImg = null;
                try {
                    avImg = await _loadImgForCanvas(userProfile.photoURL || makeAvatar(userProfile.name || '?'));
                } catch (e) {
                    try {
                        avImg = await _loadImgForCanvas(makeAvatar(userProfile.name || '?'));
                    } catch (_) {}
                }
                const rg = ctx.createLinearGradient(W / 2 - 110, avCy - 110, W / 2 + 110, avCy + 110);
                rg.addColorStop(0, '#F4FBFF');
                rg.addColorStop(.5, '#76D7FF');
                rg.addColorStop(1, '#3fb4ec');
                ctx.beginPath();
                ctx.arc(W / 2, avCy, avSize / 2 + 12, 0, 6.283);
                ctx.lineWidth = 8;
                ctx.strokeStyle = rg;
                ctx.shadowColor = 'rgba(118,215,255,.8)';
                ctx.shadowBlur = 26;
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.save();
                ctx.beginPath();
                ctx.arc(W / 2, avCy, avSize / 2, 0, 6.283);
                ctx.closePath();
                ctx.fillStyle = '#0b2640';
                ctx.fill();
                ctx.clip();
                if (avImg) ctx.drawImage(avImg, W / 2 - avSize / 2, avCy - avSize / 2, avSize, avSize);
                ctx.restore();

                // Name + badge
                ctx.fillStyle = '#F4FBFF';
                ctx.textAlign = 'center';
                const nm = fit(userProfile.name || 'User', 900, 54, 30, 640, SERIF);
                ctx.fillText(nm, W / 2, 536);
                const bdg = getBadge(userProfile.role, userProfile.badge);
                let y = 572;
                if (bdg && bdg.label) {
                    const bt = fit(String(bdg.label).toUpperCase(), 800, 22, 14, 520, SANS);
                    const bw = ctx.measureText(bt).width + 56;
                    const bgp = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0);
                    bgp.addColorStop(0, '#B9F0FF');
                    bgp.addColorStop(1, '#76D7FF');
                    ctx.fillStyle = bgp;
                    _roundRectPath(ctx, W / 2 - bw / 2, y, bw, 46, 23);
                    ctx.fill();
                    ctx.fillStyle = '#04203a';
                    ctx.fillText(bt, W / 2, y + 31);
                    y += 74;
                } else y += 16;
                // Optional bio
                const bio = typeof userProfile.bio === 'string' ? userProfile.bio.trim() : '';
                if (bio) {
                    ctx.font = `500 22px ${SANS}`;
                    ctx.fillStyle = '#C9D9E5';
                    wrapLines(bio, 600, 2).forEach((ln, i) => ctx.fillText(ln, W / 2, y + 22 + i * 34));
                    y += 90;
                }

                // Real stats (own approved posts); "—" if the query fails — never invented
                let stats;
                try {
                    const snap = await db.collection('posts').where('authorId', '==', currentUser.uid).get();
                    let posts = 0,
                        views = 0,
                        likes = 0,
                        dls = 0;
                    snap.forEach(d => {
                        const p = d.data();
                        if (p.status === 'approved') posts++;
                        views += Number(p.views) || 0;
                        likes += Number(p.likes) || 0;
                        dls += Number(p.downloads) || 0;
                    });
                    stats = [
                        ['MODS', fmt(posts)],
                        ['VIEWS', fmt(views)],
                        ['LIKES', fmt(likes)],
                        ['DOWNLOADS', fmt(dls)]
                    ];
                } catch (_) {
                    stats = [
                        ['MODS', '—'],
                        ['VIEWS', '—'],
                        ['LIKES', '—'],
                        ['DOWNLOADS', '—']
                    ];
                }
                const sy = Math.max(y + 10, 760),
                    sh = 150,
                    sx = 100,
                    sw = W - 200;
                ctx.fillStyle = 'rgba(4,22,38,.55)';
                _roundRectPath(ctx, sx, sy, sw, sh, 26);
                ctx.fill();
                ctx.strokeStyle = 'rgba(185,240,255,.32)';
                ctx.lineWidth = 1.2;
                ctx.stroke();
                const cw = sw / 4;
                stats.forEach((s, i) => {
                    const cx = sx + cw * i + cw / 2;
                    if (i > 0) {
                        ctx.strokeStyle = 'rgba(185,240,255,.2)';
                        ctx.beginPath();
                        ctx.moveTo(sx + cw * i, sy + 34);
                        ctx.lineTo(sx + cw * i, sy + sh - 34);
                        ctx.stroke();
                    }
                    ctx.fillStyle = '#F4FBFF';
                    ctx.font = `900 ${String(s[1]).length > 4 ? 34 : 42}px ${SERIF}`;
                    ctx.fillText(s[1], cx, sy + 74);
                    ctx.fillStyle = '#B9F0FF';
                    ctx.font = `700 ${s[0].length > 6 ? 14 : 16}px ${SANS}`;
                    ctx.fillText(s[0], cx, sy + 112);
                });
                // Optional streak (only when the profile has valid streak data)
                const st = userProfile.loginStreak;
                if (st && Number.isInteger(st.current) && Number.isInteger(st.longest) && st.current >= 1 && sy + sh + 66 < 1040) {
                    const txt = `🔥 ${st.current}-day streak · best ${st.longest}`;
                    ctx.font = `700 20px ${SANS}`;
                    const tw = ctx.measureText(txt).width + 44;
                    ctx.fillStyle = 'rgba(118,215,255,.16)';
                    _roundRectPath(ctx, W / 2 - tw / 2, sy + sh + 24, tw, 42, 21);
                    ctx.fill();
                    ctx.fillStyle = '#F4FBFF';
                    ctx.fillText(txt, W / 2, sy + sh + 52);
                }

                // Footer
                flake(W / 2, 1104, 12, .8, 1.6);
                ctx.fillStyle = '#F4FBFF';
                ctx.font = `800 26px ${SERIF}`;
                ctx.fillText('bussidmodshub', W / 2, 1156);
                ctx.fillStyle = '#C9D9E5';
                ctx.font = `500 16px ${SANS}`;
                ctx.fillText('Community for BUSSID creators', W / 2, 1190);

                canvas.toBlob(blob => {
                    if (!blob) {
                        showToast('Failed to generate profile card', 'error');
                        if (btn) {
                            btn.disabled = false;
                            btn.innerHTML = origHTML;
                        }
                        return;
                    }
                    _profileCardBlob = blob;
                    const prev = $('profile-card-preview-img');
                    if (prev.src && prev.src.startsWith('blob:')) URL.revokeObjectURL(prev.src);
                    prev.src = URL.createObjectURL(blob);
                    prev.alt = 'Your BUSSID Mods Hub profile card';
                    $('profile-card-modal').classList.remove('hidden');
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = origHTML;
                    }
                }, 'image/png');
            } catch (e) {
                console.error(e);
                showToast('Failed to generate profile card', 'error');
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = origHTML;
                }
            }
        }

        function closeProfileCardModal() {
            $('profile-card-modal').classList.add('hidden');
            const img = $('profile-card-preview-img');
            if (img.src) URL.revokeObjectURL(img.src);
        }

        function downloadProfileCard() {
            if (!_profileCardBlob) return;
            const fileName = `bmh-profile-${(userProfile.name || 'card').replace(/[^a-z0-9]/gi,'_')}.png`;
            const url = URL.createObjectURL(_profileCardBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            showToast('Profile card saved 📥', 'success');
        }

        async function shareProfileCardImage() {
            if (!_profileCardBlob) return;
            const fileName = `bmh-profile-${(userProfile.name || 'card').replace(/[^a-z0-9]/gi,'_')}.png`;
            const file = new File([_profileCardBlob], fileName, {
                type: 'image/png'
            });
            try {
                if (navigator.canShare && navigator.canShare({
                        files: [file]
                    })) {
                    await navigator.share({
                        files: [file],
                        title: 'My Bussid Mods Hub Profile',
                        text: 'Check out my profile on Bussid Mods Hub!'
                    });
                    showToast('Shared! 🎉', 'success');
                } else {
                    downloadProfileCard();
                }
            } catch (e) {
                if (e && e.name !== 'AbortError') downloadProfileCard();
            }
        }

        /* ═══════════════════════════════════
           EDIT PROFILE
        ═══════════════════════════════════ */
        function openEditProfileForm() {
            if (!userProfile) return;
            $('ep-name').value = userProfile.name || '';
            $('ep-dob').value = userProfile.dob || '';
            $('ep-bio').value = userProfile.bio || '';
            updateCounter('ep-bio', 'ep-bio-count', 200);
            $('ep-photo-file').value = '';
            $('ep-cover-file').value = '';
            const s = userProfile.socialLinks || {};
            $('ep-facebook').value = s.facebook || '';
            $('ep-whatsapp').value = s.whatsapp || '';
            $('ep-telegram').value = s.telegram || '';
            $('ep-youtube').value = s.youtube || '';
            if (userProfile.photoURL && isValidUrl(userProfile.photoURL)) {
                $('ep-photo-preview').src = userProfile.photoURL;
                $('ep-photo-preview').style.display = 'block';
                $('ep-photo-placeholder').style.display = 'none'
            } else {
                $('ep-photo-preview').style.display = 'none';
                $('ep-photo-placeholder').style.display = 'flex'
            }
            if (userProfile.coverURL && isValidUrl(userProfile.coverURL)) {
                $('ep-cover-preview').src = userProfile.coverURL;
                $('ep-cover-preview').style.display = 'block';
                $('ep-cover-placeholder').style.display = 'none'
            } else {
                $('ep-cover-preview').style.display = 'none';
                $('ep-cover-placeholder').style.display = 'flex'
            }
        }

        function previewCoverPhoto(inputEl) {
            const file = inputEl.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                $('ep-cover-preview').src = e.target.result;
                $('ep-cover-preview').style.display = 'block';
                $('ep-cover-placeholder').style.display = 'none';
            };
            reader.readAsDataURL(file);
        }

        async function uploadToImgBB(file) {
            const fd = new FormData();
            fd.append('key', IMGBB);
            fd.append('image', file);
            fd.append('expiration', '0');
            const res = await fetch('https://api.imgbb.com/1/upload', {
                method: 'POST',
                body: fd
            });
            const data = await res.json();
            if (data && data.data && data.data.url) return data.data.url;
            throw new Error(data.error?.message || 'Upload failed')
        }

        /* Fetches an already-hosted image URL back down as a File, so it
           can be run through the same addWatermark() pipeline used for
           fresh uploads (used by the retroactive watermarking tool). */
        async function fetchUrlAsFile(url, filename) {
            const res = await fetch(url, {
                mode: 'cors'
            });
            if (!res.ok) throw new Error('Failed to fetch image (' + res.status + ')');
            const blob = await res.blob();
            return new File([blob], filename || 'image.jpg', {
                type: blob.type || 'image/jpeg'
            });
        }
        async function saveProfileWithImage() {
            document.querySelectorAll('.err-msg').forEach(e => e.classList.remove('show'));
            document.querySelectorAll('.inp-error').forEach(e => e.classList.remove('inp-error'));
            const name = $('ep-name').value.trim();
            const dob = $('ep-dob').value;
            const bio = $('ep-bio').value.trim();
            const file = $('ep-photo-file').files[0];
            const coverFile = $('ep-cover-file').files[0];
            const facebook = $('ep-facebook').value.trim();
            const whatsapp = $('ep-whatsapp').value.trim();
            const telegram = $('ep-telegram').value.trim();
            const youtube = $('ep-youtube').value.trim();
            if (!name) {
                $('ep-name').classList.add('inp-error');
                showErrMsg('ep-name-err');
                showToast('Name cannot be empty', 'warn');
                return
            }
            // Bio must not contain any links (feature 2)
            const linkRegex = /(https?:\/\/)|(www\.)|([a-z0-9-]+\.(com|net|org|io|me|link|xyz|info|co|bd|in|gg|tk|ru|cc|to|ly))/i;
            if (bio && linkRegex.test(bio)) {
                $('ep-bio').classList.add('inp-error');
                showErrMsg('ep-bio-err');
                showToast('বায়োতে কোনো লিংক দেওয়া যাবে না', 'error');
                return
            }
            setBtnLoading('ep-btn', true);
            try {
                const wasComplete = !!(userProfile.name && userProfile.dob && userProfile.photoURL && userProfile.socialLinks && (userProfile.socialLinks.facebook || userProfile.socialLinks.whatsapp || userProfile.socialLinks.telegram || userProfile.socialLinks.youtube));
                let photoURL = userProfile.photoURL || '';
                if (file) {
                    $('profile-upload-progress').style.display = 'block';
                    $('profile-upload-status').textContent = 'Uploading photo…';
                    photoURL = await uploadToImgBB(file);
                    $('profile-upload-progress').style.display = 'none'
                }
                let coverURL = userProfile.coverURL || '';
                if (coverFile) {
                    $('cover-upload-progress').style.display = 'block';
                    $('cover-upload-status').textContent = 'Uploading cover…';
                    coverURL = await uploadToImgBB(coverFile);
                    $('cover-upload-progress').style.display = 'none'
                }
                await db.collection('users').doc(currentUser.uid).update({
                    name,
                    dob,
                    bio,
                    photoURL,
                    coverURL,
                    socialLinks: {
                        facebook,
                        whatsapp,
                        telegram,
                        youtube
                    }
                });
                userProfile = {
                    ...userProfile,
                    name,
                    dob,
                    bio,
                    photoURL,
                    coverURL,
                    socialLinks: {
                        facebook,
                        whatsapp,
                        telegram,
                        youtube
                    }
                };
                showToast('Profile updated! ✅', 'success');
                const isNowComplete = !!(name && dob && photoURL && (facebook || whatsapp || telegram || youtube));
                if (isNowComplete && !wasComplete) {
                    fireConfetti();
                    setTimeout(() => showToast('🎊 Profile complete! Looking great!', 'success'), 500);
                }
                goBack();
                loadProfile()
            } catch (e) {
                showToast('Failed: ' + e.message, 'error')
            } finally {
                setBtnLoading('ep-btn', false, '<i class="fas fa-save"></i> Save Changes');
                $('profile-upload-progress').style.display = 'none';
                $('cover-upload-progress').style.display = 'none'
            }
        }

        /* ═══════════════════════════════════
           MY POSTS
        ═══════════════════════════════════ */
        async function loadMyPosts() {
            const prevV = viewHistory[viewHistory.length - 1];
            if (prevV) scrollMemory[prevV] = window.scrollY;
            _showView('myposts');
            if (viewHistory[viewHistory.length - 1] !== 'myposts') viewHistory.push('myposts');
            requestAnimationFrame(() => window.scrollTo(0, 0));
            const el = $('mp-content');
            el.innerHTML = skeletonGridHTML(4);
            try {
                const snap = await db.collection('posts').where('authorId', '==', currentUser.uid).orderBy('createdAt', 'desc').get();
                if (snap.empty) {
                    el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-inbox"></i></div><h3>No posts yet</h3><p>Upload your first mod!</p><button class="btn btn-primary" onclick="openNewPost()" style="margin-top:8px"><i class="fas fa-plus"></i> Upload Mod</button></div>`;
                    return
                }
                const ST = {
                    approved: {
                        label: 'Approved',
                        cls: 'chip-ok',
                        icon: 'fa-check-circle'
                    },
                    pending: {
                        label: 'Pending Review',
                        cls: 'chip-pend',
                        icon: 'fa-clock'
                    },
                    rejected: {
                        label: 'Rejected',
                        cls: 'chip-rej',
                        icon: 'fa-times-circle'
                    },
                    pending_edit: {
                        label: 'Edit Pending',
                        cls: 'chip-edit',
                        icon: 'fa-pen-clock'
                    }
                };
                if (typeof bmhLoadMyRejections === 'function') await bmhLoadMyRejections();
                let html = '';
                snap.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    const sk = p.pendingEdit ? 'pending_edit' : (p.status || 'pending');
                    const s = ST[sk] || ST.pending;
                    const img = p.images && p.images[0] ? p.images[0] : '';
                    const canEdit = p.status === 'pending' || p.status === 'approved' || p.status === 'rejected';
                    html += `<div class="card" data-st="${escapeHTML(p.status || 'pending')}" style="margin-bottom:10px"><div class="mp-card">${img?`<img src="${img}" style="width:86px;height:86px;border-radius:16px;object-fit:cover;flex-shrink:0" onerror="onImgError(this)">`:`<div style="width:86px;height:86px;border-radius:16px;background:var(--bg2);display:flex;align-items:center;justify-content:center;color:var(--t3);flex-shrink:0"><i class="fas fa-image" style="font-size:26px"></i></div>`}<div style="flex:1;min-width:0"><div class="mp-title c2">${escapeHTML(p.title||'')}</div><div class="mp-meta">${escapeHTML(p.category||'')} · ${timeAgo(p.createdAt)}</div><span class="chip ${s.cls}"><i class="fas ${s.icon}"></i> ${s.label}</span><div class="mp-stats"><span><i class="fas fa-heart"></i> ${p.likes||0}</span><span><i class="fas fa-download"></i> ${p.downloads||0}</span></div></div></div><div class="mp-actions"><button onclick="openPost('${p.id}')" class="btn btn-ghost btn-sm" style="flex:1"><i class="fas fa-eye"></i> View</button>${canEdit&&!p.pendingEdit?`<button onclick="openEditPost('${p.id}')" class="btn btn-sm" style="flex:1;background:var(--accent-light);color:var(--accent);border:1.5px solid rgba(109, 74, 255,.2)"><i class="fas fa-edit"></i> Edit</button>`:''}<button onclick="deleteMyPost('${p.id}')" class="btn btn-sm" style="flex:1;background:var(--danger-light);color:var(--danger);border:1.5px solid rgba(220,38,38,.2)"><i class="fas fa-trash"></i> Delete</button></div>${p.status==='rejected'&&typeof bmhRejectBlockHTML==='function'?bmhRejectBlockHTML(p):''}</div>`
                });
                el.innerHTML = html;
                if (typeof bmhMyPostsDecorate === 'function') bmhMyPostsDecorate(el)
            } catch (e) {
                el.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load</h3></div>`
            }
        }
        async function deleteMyPost(pid) {
            const ok = await confirmDialog('Delete Post', 'This post will be permanently deleted.');
            if (!ok) return;
            try {
                await db.collection('posts').doc(pid).delete();
                showToast('Post deleted', 'success');
                loadMyPosts()
            } catch (e) {
                showToast('Failed', 'error')
            }
        }

        /* ═══════════════════════════════════
           OPEN EDIT POST
        ═══════════════════════════════════ */
        /* নতুন পোস্ট: সবসময় ক্লিন ফর্ম দিয়ে শুরু */
        function openNewPost() {
            window._editIntent = false;
            resetCreateForm();
            navTo('create');
        }

        /* এডিট মোডে বর্তমান ছবিগুলোর প্রিভিউ */
        function renderExistingImagePreviews() {
            const row = $('img-preview-row');
            if (!row) return;
            row.innerHTML = '';
            (window._currentEditImages || []).forEach(u => {
                const img = document.createElement('img');
                img.src = u;
                img.className = 'img-preview-thumb';
                row.appendChild(img);
            });
        }

        async function openEditPost(pid) {
            try {
                const doc = await db.collection('posts').doc(pid).get();
                if (!doc.exists) {
                    showToast('Post not found', 'error');
                    return
                }
                const p = {
                    id: doc.id,
                    ...doc.data()
                };
                // আগের যেকোনো ডেটা মুছে পরিষ্কার করে তারপর এডিটের ডেটা বসানো হবে
                resetCreateForm();
                $('edit-post-id').value = pid;
                $('cr-title').value = p.title || '';
                $('cr-cat').value = p.category || '';
                $('cr-desc').value = postDesc(p);
                if ($('cr-promo-link')) $('cr-promo-link').value = p.promoLink || '';
                if ($('cr-keywords')) $('cr-keywords').value = (p.keywords || []).join(', ');
                if (p.fileSize) {
                    const parts = String(p.fileSize).split(' ');
                    $('cr-filesize-val').value = parts[0] || '';
                    $('cr-filesize-unit').value = parts[1] || 'MB';
                } else {
                    $('cr-filesize-val').value = '';
                    $('cr-filesize-unit').value = 'MB';
                }
                $('cr-filepass-val').value = await resolveFilePassword(p);
                updateCounter('cr-title', 'cr-title-count', 100);
                updateCounter('cr-desc', 'cr-desc-count', 1000);
                if ($('cr-version')) $('cr-version').value = p.bussidVersion || '';

                const c = $('download-links-container');
                c.innerHTML = '';
                const links = (p.downloadLinks && p.downloadLinks.length) ? p.downloadLinks :
                    (p.downloadLink ? [{
                        platform: '',
                        url: p.downloadLink
                    }] : []);
                if (!links.length) addDownloadLink('', '', true);
                else links.slice(0, MAX_LINKS).forEach(l => addDownloadLink(l.platform, l.url, true));
                updateAddBtn();

                // বিদ্যমান ছবি রেখে দেওয়া হচ্ছে (নতুন ছবি সিলেক্ট না করলে এগুলোই থাকবে)
                window._currentEditImages = (p.images || []).slice();
                renderExistingImagePreviews();

                $('edit-pending-notice').style.display = p.status === 'approved' ? 'flex' : 'none';
                $('create-view-title').textContent = 'Edit Mod';
                $('cr-btn').innerHTML = CR_BTN_EDIT;
                window._editIntent = true; // navTo যেন ফর্ম রিসেট না করে
                if (typeof bmhWizardRefresh === 'function') bmhWizardRefresh(p);
                navTo('create')
            } catch (e) {
                console.error(e);
                showToast('Failed to load for editing', 'error')
            }
        }

        /* ═══════════════════════════════════
           CONFIRM DIALOG
        ═══════════════════════════════════ */
        function confirmDialog(title, msg) {
            return new Promise(resolve => {
                $('confirm-title').textContent = title;
                $('confirm-msg').textContent = msg;
                $('confirm-modal').classList.remove('hidden');
                confirmResolve = resolve
            })
        }

        function resolveConfirm(val) {
            $('confirm-modal').classList.add('hidden');
            if (confirmResolve) {
                confirmResolve(val);
                confirmResolve = null
            }
        }

        /* ═══════════════════════════════════
              DOWNLOAD LINKS CONFIGURATION
           ═══════════════════════════════════ */
        const MAX_LINKS = 4; // ৪টি লিংক সাপোর্ট করার জন্য
        const CR_BTN_NEW = '<i class="fas fa-paper-plane"></i> Submit for Admin Review';
        const CR_BTN_EDIT = '<i class="fas fa-paper-plane"></i> Submit Edit';
        const PLATFORMS = [{
            value: 'drive',
            label: 'Google Drive',
            icon: 'fa-brands fa-google-drive',
            cls: 'drive'
        }, {
            value: 'mediafire',
            label: 'MediaFire',
            icon: 'fas fa-fire-flame-curved',
            cls: 'mediafire'
        }, {
            value: 'sharemods',
            label: 'ShareMods',
            icon: 'fas fa-share-nodes',
            cls: 'sharemods'
        }, {
            value: 'proton',
            label: 'Proton Drive',
            icon: 'fas fa-shield-halved',
            cls: 'proton'
        }];

        /* URL দেখে প্ল্যাটফর্ম অটো-ডিটেক্ট */
        function detectPlatformFromUrl(u) {
            const s = (u || '').toLowerCase();
            if (s.includes('drive.google.com') || s.includes('docs.google.com')) return 'drive';
            if (s.includes('mediafire.com')) return 'mediafire';
            if (s.includes('sharemods.com')) return 'sharemods';
            if (s.includes('proton.me') || s.includes('drive.proton')) return 'proton';
            if (s.includes('t.me/') || s.includes('telegram.')) return 'telegram';
            return '';
        }

        function addDownloadLink(platform, url, silent) {
            const container = document.getElementById('download-links-container');
            if (!container) return;
            // inline onclick থেকে event আসলে সেটাকে ইগনোর করা
            if (typeof platform !== 'string') platform = '';
            if (typeof url !== 'string') url = '';

            if (container.querySelectorAll('.dl-group').length >= MAX_LINKS) {
                showToast(`সর্বোচ্চ ${MAX_LINKS}টি ডাউনলোড লিংক দেওয়া যাবে`, 'warn');
                return;
            }

            const div = document.createElement('div');
            div.className = 'dl-group' + (silent ? '' : ' dl-enter');
            div.innerHTML = `
                <div class="dl-group-header">
                    <div class="dl-platform-icon drive" style="display:none"></div>
                    <div style="flex:1;min-width:0">
                        <select class="inp dl-platform-sel" style="padding:10px 14px;font-size:13.5px">
                            <option value="">— প্ল্যাটফর্ম সিলেক্ট করুন —</option>
                            <option value="drive">Google Drive</option>
                            <option value="mediafire">MediaFire</option>
                            <option value="sharemods">ShareMods</option>
                            <option value="proton">Proton Drive</option>
                        </select>
                    </div>
                </div>
                <input type="url" class="inp dl-url-inp" placeholder="https://... (ডাউনলোড লিংক দিন)" style="padding:11px 14px;font-size:13.5px">
                <button type="button" class="remove-link" title="রিমুভ করুন">
                    <i class="fas fa-times"></i>
                </button>
            `;
            const sel = div.querySelector('.dl-platform-sel');
            const inp = div.querySelector('.dl-url-inp');
            const rm = div.querySelector('.remove-link');

            sel.value = platform || '';
            inp.value = url || '';

            const paintIcon = () => {
                const ic = div.querySelector('.dl-platform-icon');
                const info = PLATFORMS.find(x => x.value === sel.value) ||
                    (sel.value === 'telegram' ? {
                        cls: 'telegram',
                        icon: 'fab fa-telegram'
                    } : null);
                if (info) {
                    ic.className = 'dl-platform-icon ' + info.cls;
                    ic.innerHTML = `<i class="${info.icon}"></i>`;
                    ic.style.display = 'flex';
                } else {
                    ic.style.display = 'none';
                }
            };
            sel.addEventListener('change', () => {
                div.classList.remove('has-error');
                paintIcon();
            });
            inp.addEventListener('input', () => {
                div.classList.remove('has-error');
                // লিংক পেস্ট করলে প্ল্যাটফর্ম খালি থাকলে নিজে থেকেই বেছে নেবে
                if (!sel.value) {
                    const d = detectPlatformFromUrl(inp.value);
                    if (d) {
                        sel.value = d;
                        paintIcon();
                    }
                }
                const err = document.getElementById('cr-dl-err');
                if (err && inp.value.trim()) err.classList.remove('show');
            });
            rm.addEventListener('click', () => removeDownloadLink(rm));

            container.appendChild(div);
            paintIcon();
            const err = document.getElementById('cr-dl-err');
            if (err) err.classList.remove('show');
            updateAddBtn();
            updateRemoveBtns();
            if (!silent) setTimeout(() => sel.focus({
                preventScroll: false
            }), 60);
        }

        /* ফাঁকা সারি অগ্রাহ্য হবে, শুধু আধা-পূরণ করা ভুল সারিতে সুনির্দিষ্ট মেসেজ দেখাবে */
        function collectDownloadLinks() {
            const links = [];
            const seen = new Set();
            let errorMsg = '';
            let errorRow = null;
            document.querySelectorAll('#download-links-container .dl-group').forEach(row => {
                row.classList.remove('has-error');
                const sel = row.querySelector('.dl-platform-sel');
                const inp = row.querySelector('.dl-url-inp');
                if (!sel || !inp) return;
                let u = inp.value.trim();
                let p = sel.value;
                if (!u) return; // ✅ লিংক ফাঁকা = সারিটি স্কিপ, কোনো এরর নয়
                if (typeof bmhCheckDownloadUrl === 'function') {
                    const chk = bmhCheckDownloadUrl(u); /* V6.2: hostname-based YouTube / Telegram block, also re-checked right before submit */
                    if (!chk.ok) {
                        if (!errorMsg) {
                            errorMsg = (typeof t === 'function' ? t(chk.msg) : chk.msg);
                            errorRow = row;
                        }
                        return;
                    }
                }
                if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
                if (!isValidUrl(u)) {
                    if (!errorMsg) {
                        errorMsg = 'একটি ডাউনলোড লিংক সঠিক নয়। পুরো লিংকটি (https://...) দিন।';
                        errorRow = row;
                    }
                    return;
                }
                if (!p) p = detectPlatformFromUrl(u);
                if (!p) {
                    if (!errorMsg) {
                        errorMsg = 'লিংকের প্ল্যাটফর্ম সিলেক্ট করুন।';
                        errorRow = row;
                    }
                    return;
                }
                if (seen.has(u)) return;
                seen.add(u);
                links.push({
                    platform: p,
                    url: u
                });
            });
            if (errorRow) errorRow.classList.add('has-error');
            return {
                links,
                errorMsg,
                errorRow
            };
        }

        function updatePlatformIcon(sel) {
            const pInfo = PLATFORMS.find(p => p.value === sel.value);
            const h = sel.closest('.dl-group-header');
            let ic = h.querySelector('.dl-platform-icon');
            if (!ic) {
                ic = document.createElement('div');
                ic.className = 'dl-platform-icon';
                h.insertBefore(ic, sel)
            }
            if (pInfo) {
                ic.className = `dl-platform-icon ${pInfo.cls}`;
                ic.innerHTML = `<i class="${pInfo.icon}"></i>`;
                ic.style.display = 'flex'
            } else {
                ic.style.display = 'none'
            }
        }

        function removeDownloadLink(btn) {
            const c = $('download-links-container');
            const row = btn.closest('.dl-group');
            if (!row) return;
            row.classList.add('dl-leave');
            setTimeout(() => {
                row.remove();
                // সব সারি মুছে গেলে একটি ফাঁকা সারি রেখে দেওয়া হবে
                if (!c.querySelector('.dl-group')) addDownloadLink('', '', true);
                updateAddBtn();
                updateRemoveBtns();
            }, 220);
        }

        function updateAddBtn() {
            const c = $('download-links-container');
            const btn = $('add-dl-btn');
            if (btn) btn.style.display = c.querySelectorAll('.dl-group').length >= MAX_LINKS ? 'none' : ''
        }

        function updateRemoveBtns() {
            const gs = document.querySelectorAll('#download-links-container .dl-group');
            gs.forEach(g => {
                const b = g.querySelector('.remove-link');
                if (b) b.style.display = gs.length > 1 ? 'flex' : 'none'
            })
        }

        function getDownloadLinks() {
            return collectDownloadLinks().links;
        }

        function resetCreateForm() {
            window._editIntent = false;
            window._currentEditImages = [];
            if (typeof bmhWizardReset === 'function') bmhWizardReset();
            const setV = (id, v) => {
                const el = $(id);
                if (el) el.value = v;
            };
            setV('edit-post-id', '');
            setV('cr-title', '');
            setV('cr-cat', '');
            setV('cr-desc', '');
            setV('cr-promo-link', '');
            setV('cr-keywords', '');
            setV('cr-filesize-val', '');
            setV('cr-filesize-unit', 'MB');
            setV('cr-filepass-val', '');
            const pn = $('edit-pending-notice');
            if (pn) pn.style.display = 'none';
            const vt = $('create-view-title');
            if (vt) vt.textContent = 'Upload Mod';
            const btn = $('cr-btn');
            if (btn) {
                btn.innerHTML = CR_BTN_NEW;
                btn.disabled = false;
                btn.classList.remove('btn-loading');
                delete btn.dataset.orig;
            }
            const c = $('download-links-container');
            if (c) {
                c.innerHTML = '';
                addDownloadLink('', '', true);
            }
            const pi = $('post-images');
            if (pi) pi.value = '';
            const pr = $('img-preview-row');
            if (pr) pr.innerHTML = '';
            const up = $('upload-progress');
            if (up) up.style.display = 'none';
            document.querySelectorAll('#create-view .err-msg').forEach(e => e.classList.remove('show'));
            updateCounter('cr-title', 'cr-title-count', 100);
            updateCounter('cr-desc', 'cr-desc-count', 1000)
        }

        /* ═══════════════════════════════════
           UPLOAD IMAGES
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           AUTO WATERMARK (feature 7)
           Stamps "Bussid Mods Hub" diagonally across uploaded mod images
           so they can't be re-used/stolen without credit.
        ═══════════════════════════════════ */
        /* Returns a Promise that resolves to a watermarked File, or REJECTS
           if watermarking couldn't be completed for any reason — post
           images must never silently upload without the watermark. */
        function addWatermark(file) {
            return new Promise((resolve, reject) => {
                const nameLower = (file.name || '').toLowerCase();
                if (file.type === 'image/heic' || file.type === 'image/heif' || nameLower.endsWith('.heic') || nameLower.endsWith('.heif')) {
                    reject(new Error('HEIC/HEIF ছবি সাপোর্ট করা হয় না। অনুগ্রহ করে JPG বা PNG ফরম্যাটে কনভার্ট করে আবার আপলোড করুন।'));
                    return;
                }
                const reader = new FileReader();
                reader.onload = e => {
                    const img = new Image();
                    img.onload = () => {
                        try {
                            if (!img.width || !img.height) {
                                reject(new Error('ছবিটি পড়া যায়নি (corrupt বা unsupported ফরম্যাট)। অন্য ছবি ব্যবহার করুন।'));
                                return;
                            }
                            const MAX = 1600;
                            let w = img.width,
                                h = img.height;
                            if (w > MAX || h > MAX) {
                                const scale = MAX / Math.max(w, h);
                                w = Math.round(w * scale);
                                h = Math.round(h * scale)
                            }
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);

                            // Repeating diagonal watermark (hard to crop out)
                            ctx.save();
                            ctx.translate(w / 2, h / 2);
                            ctx.rotate(-Math.PI / 8);
                            const fontSize = Math.max(16, Math.round(Math.min(w, h) / 16));
                            ctx.font = `700 ${fontSize}px Arial, sans-serif`;
                            ctx.fillStyle = 'rgba(255,255,255,0.28)';
                            ctx.strokeStyle = 'rgba(0,0,0,0.18)';
                            ctx.lineWidth = 1;
                            ctx.textAlign = 'center';
                            const text = 'BUSSID MODS HUB';
                            const stepX = ctx.measureText(text).width + fontSize * 3;
                            const stepY = fontSize * 4;
                            const diag = Math.sqrt(w * w + h * h);
                            for (let y = -diag / 2; y < diag / 2; y += stepY) {
                                for (let x = -diag / 2; x < diag / 2; x += stepX) {
                                    ctx.fillText(text, x, y);
                                    ctx.strokeText(text, x, y);
                                }
                            }
                            ctx.restore();

                            // Bold corner label
                            ctx.font = `800 ${Math.max(14, Math.round(w / 28))}px Arial, sans-serif`;
                            ctx.textAlign = 'right';
                            ctx.fillStyle = 'rgba(255,255,255,0.85)';
                            ctx.strokeStyle = 'rgba(0,0,0,0.35)';
                            ctx.lineWidth = 3;
                            ctx.strokeText('Bussid Mods Hub', w - 16, h - 16);
                            ctx.fillText('Bussid Mods Hub', w - 16, h - 16);

                            canvas.toBlob(blob => {
                                if (!blob) {
                                    reject(new Error('ওয়াটারমার্ক বসানো যায়নি (canvas export failed)। অন্য ছবি দিয়ে চেষ্টা করুন।'));
                                    return;
                                }
                                resolve(new File([blob], file.name, {
                                    type: 'image/jpeg'
                                }));
                            }, 'image/jpeg', 0.92);
                        } catch (err) {
                            console.warn('Watermark failed', err);
                            reject(new Error('এই ছবিতে ওয়াটারমার্ক বসানো যায়নি। অন্য ছবি ব্যবহার করুন বা ফরম্যাট পরিবর্তন করে আবার চেষ্টা করুন।'));
                        }
                    };
                    img.onerror = () => reject(new Error('ছবিটি ব্রাউজার পড়তে পারছে না। অনুগ্রহ করে JPG/PNG ফরম্যাটে আবার আপলোড করুন।'));
                    img.src = e.target.result;
                };
                reader.onerror = () => reject(new Error('ছবিটি পড়া যায়নি। আবার চেষ্টা করুন।'));
                reader.readAsDataURL(file);
            });
        }

        async function uploadMultipleImages(files) {
            const urls = [];
            const total = files.length;
            const pd = $('upload-progress');
            const pb = $('upload-bar');
            const st = $('upload-status');
            pd.style.display = 'block';
            pb.value = 0;
            for (let i = 0; i < total; i++) {
                st.textContent = `Watermarking image ${i+1} of ${total}…`;
                try {
                    const watermarked = await addWatermark(files[i]);
                    st.textContent = `Uploading image ${i+1} of ${total}…`;
                    const url = await uploadToImgBB(watermarked);
                    urls.push(url)
                } catch (err) {
                    pd.style.display = 'none';
                    showToast(`Image ${i+1} failed: ${err.message}`, 'error');
                    throw err
                }
                pb.value = ((i + 1) / total) * 100
            }
            st.textContent = `${total} image${total!==1?'s':''} uploaded!`;
            setTimeout(() => {
                pd.style.display = 'none'
            }, 1400);
            return urls
        }

        /* ═══════════════════════════════════
           SUBMIT POST
        ═══════════════════════════════════ */
        /* ═══════════════════════════════════
           DOWNLOAD LINK DOMAIN FILTER (feature 6)
           Only the 4 approved platforms' own domains are accepted —
           picking "MediaFire" but pasting some other link (or any
           YouTube link, ever) gets rejected with a clear message.
        ═══════════════════════════════════ */
        const PLATFORM_DOMAINS = {
            drive: ['drive.google.com', 'docs.google.com'],
            mediafire: ['mediafire.com'],
            sharemods: ['sharemods.com'],
            proton: ['proton.me']
        };

        function validateDownloadLinkDomain(platform, url) {
            const lu = url.toLowerCase();
            if (lu.includes('youtube.com') || lu.includes('youtu.be')) {
                return {
                    ok: false,
                    msg: 'YouTube লিংক ডাউনলোড লিংক হিসেবে গ্রহণযোগ্য নয়। সঠিক লিংক দিন।'
                };
            }
            const allowedDomains = PLATFORM_DOMAINS[platform];
            if (!allowedDomains) return {
                ok: true
            };
            const matches = allowedDomains.some(d => lu.includes(d));
            if (!matches) {
                const pi = getPlatformInfo(platform);
                return {
                    ok: false,
                    msg: `আপনি "${pi.label}" সিলেক্ট করেছেন কিন্তু লিংকটি ${pi.label}-এর নয়। অনুগ্রহ করে সঠিক ${pi.label} লিংক দিন।`
                };
            }
            return {
                ok: true
            };
        }
        async function submitPost() {
            if (!currentUser) {
                promptGuestLogin('মড আপলোড করতে লগইন করুন');
                return;
            }

            // ১. ইনপুট এলিমেন্টগুলো সেফলি রিড করা
            const titleEl = $('cr-title');
            const catEl = $('cr-cat');
            const descEl = $('cr-desc');

            const title = titleEl ? titleEl.value.trim() : '';
            const cat = catEl ? catEl.value : '';
            const desc = descEl ? descEl.value.trim() : '';
            const promoLink = $('cr-promo-link') ? $('cr-promo-link').value.trim() : '';
            const filePass = $('cr-filepass-val') ? $('cr-filepass-val').value.trim() : '';
            const fileSizeVal = $('cr-filesize-val') ? $('cr-filesize-val').value.trim() : '';
            const fileSizeUnit = $('cr-filesize-unit') ? $('cr-filesize-unit').value : 'MB';
            const fileSize = fileSizeVal ? `${fileSizeVal} ${fileSizeUnit}` : '';
            const editId = $('edit-post-id') ? $('edit-post-id').value : '';

            // কিওয়ার্ড / ট্যাগ হ্যান্ডলিং
            const keywordsRaw = $('cr-keywords') ? $('cr-keywords').value : '';
            const keywords = keywordsRaw ? keywordsRaw.split(',').map(k => k.trim()).filter(Boolean) : [];

            // ২. ভ্যালিডেশন চেক
            let hasErr = false;
            if (!title) {
                showErrMsg('cr-title-err');
                hasErr = true;
            } else {
                $('cr-title-err').classList.remove('show');
            }
            if (!cat) {
                showErrMsg('cr-cat-err');
                hasErr = true;
            } else {
                $('cr-cat-err').classList.remove('show');
            }
            if (!desc || desc.length < 10) {
                showErrMsg('cr-desc-err');
                hasErr = true;
            } else {
                $('cr-desc-err').classList.remove('show');
            }

            // ডাউনলোড লিংক সংগ্রহ করা
            // ডাউনলোড লিংক সংগ্রহ: ফাঁকা সারি নীরবে বাদ যাবে, শুধু ভুল লিংকে নির্দিষ্ট মেসেজ
            const dlResult = collectDownloadLinks();
            const downloadLinks = dlResult.links;

            if (dlResult.errorMsg) {
                hasErr = true;
                showToast(dlResult.errorMsg, 'warn');
                if (dlResult.errorRow) dlResult.errorRow.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center'
                });
            } else if (downloadLinks.length === 0) {
                showErrMsg('cr-dl-err');
                hasErr = true;
            } else {
                $('cr-dl-err').classList.remove('show');
            }

            if (hasErr) {
                if (!dlResult.errorMsg) showToast('দয়া করে প্রয়োজনীয় ঘরগুলো পূরণ করুন', 'warn');
                return;
            }

            setBtnLoading('cr-btn', true);

            try {
                // ৩. পাসওয়ার্ড এনক্রিপশন
                let filePasswordEnc = null;
                if (filePass && typeof encryptFilePassword === 'function') {
                    filePasswordEnc = await encryptFilePassword(filePass);
                }

                // ৪. ছবি আপলোড (ImgBB API)
                const imgInput = $('post-images');
                let imageUrls = (window._currentEditImages || []).slice();

                if (imgInput && imgInput.files.length > 0) {
                    imageUrls = [];
                    const files = Array.from(imgInput.files).slice(0, 5);
                    const progressWrap = $('upload-progress');
                    const progressBar = $('upload-bar');
                    const statusLbl = $('upload-status');
                    if (progressWrap) progressWrap.style.display = 'block';

                    for (let i = 0; i < files.length; i++) {
                        if (statusLbl) statusLbl.textContent = `Uploading image ${i+1} of ${files.length}…`;
                        if (progressBar) progressBar.value = Math.round(((i) / files.length) * 100);

                        const formData = new FormData();
                        formData.append('image', files[i]);
                        const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB}`, {
                            method: 'POST',
                            body: formData
                        });
                        const data = await res.json();
                        if (data && data.success) {
                            imageUrls.push(data.data.url);
                        }
                    }
                    if (progressWrap) progressWrap.style.display = 'none';
                    if (imageUrls.length < files.length) throw new Error('Image upload failed (' + imageUrls.length + ' of ' + files.length + '). Please try again.');
                }

                if (imageUrls.length === 0) {
                    showErrMsg('cr-img-err');
                    setBtnLoading('cr-btn', false);
                    showToast('কমপক্ষে একটি ছবি আপলোড করুন', 'warn');
                    return;
                } else {
                    $('cr-img-err').classList.remove('show');
                }

                const cleanTitle = typeof censorText === 'function' ? censorText(title) : title;
                const cleanDesc = typeof censorText === 'function' ? censorText(desc) : desc;

                // ৫. ফায়ারবেসে ডেটা প্রস্তুত করা
                const postPayload = {
                    title: cleanTitle,
                    category: cat,
                    desc: cleanDesc,
                    description: cleanDesc,
                    keywords: keywords,
                    promoLink: promoLink || '',
                    filePasswordEnc: filePasswordEnc,
                    filePassword: '',
                    fileSize: fileSize || '',
                    bussidVersion: ($('cr-version') ? $('cr-version').value.trim() : ''),
                    images: imageUrls,
                    downloadLinks: downloadLinks,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                };

                if (editId) {
                    const docRef = db.collection('posts').doc(editId);
                    const docSnap = await docRef.get();
                    if (docSnap.exists && docSnap.data().status === 'approved') {
                        const pendingCopy = {
                            ...postPayload
                        };
                        delete pendingCopy.updatedAt;
                        await docRef.update({
                            pendingEdit: pendingCopy
                        });
                        showToast('এডিট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে! ⏳', 'success');
                    } else {
                        if (docSnap.exists && docSnap.data().status === 'rejected') {
                            /* corrected rejected post → back to admin review (never auto-approved) */
                            postPayload.status = 'pending';
                            postPayload.resubmittedAt = firebase.firestore.FieldValue.serverTimestamp();
                        }
                        await docRef.update(postPayload);
                        showToast(postPayload.status === 'pending' && docSnap.exists && docSnap.data().status === 'rejected' ? 'Post resubmitted for admin review ⏳' : 'পোস্ট সফলভাবে আপডেট হয়েছে! ✅', 'success');
                    }
                } else {
                    postPayload.authorId = currentUser.uid;
                    postPayload.authorName = userProfile?.name || 'Unknown';
                    postPayload.authorPhoto = userProfile?.photoURL || userProfile?.photo || '';
                    postPayload.authorBadge = userProfile?.badge || 'newbie';
                    postPayload.status = 'pending';
                    postPayload.views = 0;
                    postPayload.likes = 0;
                    postPayload.downloads = 0;
                    postPayload.createdAt = firebase.firestore.FieldValue.serverTimestamp();

                    await db.collection('posts').add(postPayload);

                    if (typeof fireConfetti === 'function') fireConfetti();
                    if (typeof playSuccessAnimation === 'function') {
                        playSuccessAnimation('পোস্ট সফলভাবে জমা হয়েছে!');
                    } else {
                        showToast('পোস্ট সফলভাবে জমা হয়েছে! ✅', 'success');
                    }
                }

                if (typeof resetCreateForm === 'function') resetCreateForm();
                navTo('home');

            } catch (e) {
                console.error('Submit Error:', e);
                showToast('আপলোড করতে সমস্যা হয়েছে: ' + e.message, 'error');
            } finally {
                const stillEditing = $('edit-post-id') && $('edit-post-id').value;
                setBtnLoading('cr-btn', false, stillEditing ? CR_BTN_EDIT : CR_BTN_NEW);
            }
        }

        /* ═══════════════════════════════════
             ── MESSAGING ──
          ═══════════════════════════════════ */
        /* Chat ID = sorted UIDs joined by _ */
        function getChatId(uid1, uid2) {
            return [uid1, uid2].sort().join('_')
        }

        async function loadMessages() {
            const c = $('msg-threads-container');
            c.innerHTML = loadingHTML();
            try {
                const snap = await db.collection('chats').where('participants', 'array-contains', currentUser.uid).orderBy('updatedAt', 'desc').limit(30).get();
                if (snap.empty) {
                    c.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-comment-slash"></i></div><h3>No messages yet</h3><p>Message a mod poster or search for users below.</p><button class="btn btn-primary" onclick="openNewMsgSheet()" style="margin-top:8px"><i class="fas fa-edit"></i> New Message</button></div>`;
                    return
                }
                let html = '<div class="msg-threads-list">';
                const others = [];
                snap.forEach(d => {
                    const data = d.data();
                    const otherId = data.participants.find(id => id !== currentUser.uid);
                    if (otherId) others.push({
                        chatId: d.id,
                        ...data,
                        otherId
                    })
                });
                // Fetch other user details
                const userCache = {};
                for (const t of others) {
                    if (!userCache[t.otherId]) {
                        try {
                            const ud = await db.collection('users').doc(t.otherId).get();
                            userCache[t.otherId] = ud.exists ? {
                                id: ud.id,
                                ...ud.data()
                            } : {
                                name: 'Unknown',
                                photoURL: ''
                            }
                        } catch (_) {
                            userCache[t.otherId] = {
                                name: 'Unknown',
                                photoURL: ''
                            }
                        }
                    }
                }
                others.forEach(t => {
                    const u = userCache[t.otherId] || {};
                    const av = u.photoURL || makeAvatar(u.name || '?');
                    const unread = t.unread && t.unread[currentUser.uid];
                    const safeName = (u.name || 'Unknown').replace(/'/g, "\\'");
                    html += `<div class="msg-thread-item" onclick="startChat('${t.otherId}','${safeName}','${u.photoURL||''}')"><img src="${av}" class="avatar" style="width:52px;height:52px;flex-shrink:0" data-uid="${escapeHTML(t.otherId||'')}" data-name="${escapeHTML(u.name||'')}" data-badge="${badgeKeyOf(u.role,u.badge)}" onerror="onImgError(this)"><div class="msg-thread-body"><div class="msg-thread-name" data-uid="${escapeHTML(t.otherId||'')}" data-uname="1">${escapeHTML(u.name||'Unknown')}${unread?`<span class="msg-unread-dot"></span>`:''}</div><div class="msg-thread-preview c1">${escapeHTML(t.lastMessage||'Say hello!')}</div></div><div class="msg-thread-time">${timeAgo(t.updatedAt)}</div></div>`
                });
                html += '</div>';
                c.innerHTML = html;
            } catch (e) {
                console.error(e);
                c.innerHTML = `<div class="empty"><h3 style="color:var(--danger)">Failed to load</h3><p>${e.message}</p></div>`
            }
        }

        let unsubChatUserStatus = null;

        let iBlockedThem = false,
            theyBlockedMe = false;

        async function startChat(otherId, otherName, otherPhoto) {
            if (!currentUser) {
                promptGuestLogin('মেসেজ পাঠাতে লগইন করুন');
                return;
            }
            if (otherId === currentUser.uid) {
                showToast("Can't message yourself", 'warn');
                return
            }
            // Legacy-account messaging restriction (feature 1)
            try {
                const otherDoc = await db.collection('users').doc(otherId).get();
                if (otherDoc.exists && _isLegacyAccount(otherDoc.data().joinDate)) {
                    showToast('একাউন্ট টি নতুন ডাটা সেন্টারের আওতাভুক্ত না। অনুগ্রহ করে উক্ত ব্যক্তির নতুন একাউন্টে মেসেজ করুন।', 'warn');
                    return;
                }
            } catch (e) {
                console.warn('Legacy account check failed', e);
            }
            const chatId = getChatId(currentUser.uid, otherId);
            currentChatId = chatId;
            currentChatOther = {
                id: otherId,
                name: otherName,
                photo: otherPhoto
            };
            // Show chat view
            document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
            const chatEl = $('chat-view');
            chatEl.style.display = 'flex';
            chatEl.classList.add('active');
            $('live-support-fab')?.classList.add('hidden');
            // Set header
            const av = otherPhoto || makeAvatar(otherName);
            $('chat-other-avatar').src = av;
            $('chat-other-avatar').dataset.name = otherName;
            $('chat-other-name').textContent = otherName;
            $('chat-status-text').textContent = '…';
            iBlockedThem = (userProfile?.blockedUsers || []).includes(otherId);
            theyBlockedMe = false;
            updateChatBlockUI();
            // Real-time online / last-seen status + block status
            if (unsubChatUserStatus) {
                unsubChatUserStatus();
                unsubChatUserStatus = null
            }
            unsubChatUserStatus = db.collection('users').doc(otherId).onSnapshot(doc => {
                const statusEl = $('chat-status-text');
                if (!statusEl || !doc.exists) return;
                const u = doc.data();
                const bKey = badgeKeyOf(u.role, u.badge);
                if (currentChatOther) currentChatOther.badge = bKey;
                const avEl = $('chat-other-avatar');
                if (avEl) avEl.dataset.badge = bKey;
                theyBlockedMe = (u.blockedUsers || []).includes(currentUser.uid);
                updateChatBlockUI();
                const isOnline = u.online === true && u.lastSeen && (Date.now() - (u.lastSeen.toMillis ? u.lastSeen.toMillis() : 0)) < 60000;
                if (isOnline) {
                    statusEl.textContent = '● Online';
                    statusEl.style.color = 'var(--success)';
                } else if (u.lastSeen) {
                    statusEl.textContent = 'Last seen ' + timeAgo(u.lastSeen);
                    statusEl.style.color = '';
                } else {
                    statusEl.textContent = '';
                }
            }, () => {});
            // Ensure chat doc exists
            const chatRef = db.collection('chats').doc(chatId);
            const chatDoc = await chatRef.get();
            if (!chatDoc.exists) {
                await chatRef.set({
                    participants: [currentUser.uid, otherId],
                    lastMessage: '',
                    lastSenderId: '',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    unread: {}
                })
            }
            // Mark as read + record "seen" timestamp for read-receipts (feature 4)
            await chatRef.update({
                [`unread.${currentUser.uid}`]: false,
                [`seenAt.${currentUser.uid}`]: firebase.firestore.FieldValue.serverTimestamp()
            }).catch(() => {});
            // Listen to messages
            if (unsubChat) {
                unsubChat();
                unsubChat = null
            }
            if (unsubChatDoc) {
                unsubChatDoc();
                unsubChatDoc = null
            }
            currentChatOtherSeenAt = null;
            const msgsEl = $('chat-messages');
            msgsEl.innerHTML = loadingHTML();
            let firstMsgSnap = true;

            function renderChatMessages() {
                msgsEl.innerHTML = '';
                lastMsgDocsCache.forEach(m => {
                    const isMe = m.senderId === currentUser.uid;
                    const time = timeAgo(m.createdAt);
                    if (m.deleted) {
                        msgsEl.innerHTML += `<div class="msg-bubble-wrap ${isMe?'me':''}"><img src="${isMe?'':(currentChatOther.photo||makeAvatar(currentChatOther.name))}" class="avatar msg-avatar ${isMe?'hidden':''}" data-uid="${isMe?'':escapeHTML(currentChatOther.id||'')}" data-name="${escapeHTML(currentChatOther.name||'')}" data-badge="${currentChatOther.badge||'newbie'}" onerror="onImgError(this)" style="${isMe?'display:none':''}"><div class="msg-bubble ${isMe?'me':'them'}"><div class="msg-deleted"><i class="fas fa-ban"></i> This message was deleted</div><span class="msg-time ${isMe?'me':''}">${time}</span></div></div>`;
                        return;
                    }
                    const imgHTML = m.imageUrl ? `<img src="${m.imageUrl}" class="msg-img" loading="lazy" onerror="onImgError(this)" onclick="openLightbox('${m.imageUrl}',['${m.imageUrl}'])">` : '';
                    const textHTML = m.text ? `<div class="${m.imageUrl?'msg-img-caption':''}">${escapeHTML(m.text)}</div>` : '';
                    let tickHTML = '';
                    if (isMe) {
                        const seen = m.createdAt && currentChatOtherSeenAt && (m.createdAt.toMillis ? m.createdAt.toMillis() : 0) <= currentChatOtherSeenAt;
                        tickHTML = `<span class="msg-tick ${seen?'seen':''}"><i class="fas fa-check${seen?'-double':''}"></i></span>`;
                    }
                    const editedTag = m.edited ? `<span class="msg-edited-tag">(edited)</span>` : '';
                    const menuBtn = isMe ? `<button class="msg-menu-btn" onclick="openMsgActionModal('${m.id}',${!m.imageUrl})"><i class="fas fa-ellipsis-vertical"></i></button>` : '';
                    msgsEl.innerHTML += `<div class="msg-bubble-wrap ${isMe?'me':''}"><img src="${isMe?'':(currentChatOther.photo||makeAvatar(currentChatOther.name))}" class="avatar msg-avatar ${isMe?'hidden':''}" data-uid="${isMe?'':escapeHTML(currentChatOther.id||'')}" data-name="${escapeHTML(currentChatOther.name||'')}" data-badge="${currentChatOther.badge||'newbie'}" onerror="onImgError(this)" style="${isMe?'display:none':''}"><div class="msg-bubble ${isMe?'me':'them'} ${m.imageUrl?'has-img':''}">${imgHTML}${textHTML}<span class="msg-time ${isMe?'me':''}">${editedTag}${time}${tickHTML}</span></div>${menuBtn}</div>`
                });
                msgsEl.scrollTop = msgsEl.scrollHeight;
            }
            window._renderChatMessages = renderChatMessages;

            unsubChat = db.collection('chats').doc(chatId).collection('messages').orderBy('createdAt', 'asc').limit(100).onSnapshot(snap => {
                lastMsgDocsCache = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                }));
                renderChatMessages();
                if (!firstMsgSnap) {
                    snap.docChanges().forEach(ch => {
                        if (ch.type === 'added' && ch.doc.data().senderId !== currentUser.uid) {
                            playPopSound();
                            // Immediately mark as seen since chat is open
                            chatRef.update({
                                [`seenAt.${currentUser.uid}`]: firebase.firestore.FieldValue.serverTimestamp()
                            }).catch(() => {});
                        }
                    });
                }
                firstMsgSnap = false;
            }, err => console.warn(err));

            // Listen to the chat doc itself for the other participant's "seen" timestamp
            unsubChatDoc = chatRef.onSnapshot(doc => {
                if (!doc.exists) return;
                const data = doc.data();
                const otherSeen = data.seenAt && data.seenAt[otherId];
                currentChatOtherSeenAt = otherSeen && otherSeen.toMillis ? otherSeen.toMillis() : null;
                renderChatMessages();
            }, () => {});

            if (viewHistory[viewHistory.length - 1] !== 'chat') viewHistory.push('chat');
        }

        /* ═══════════════════════════════════
           BLOCK / UNBLOCK (feature 3)
        ═══════════════════════════════════ */
        function updateChatBlockUI() {
            const banner = $('chat-blocked-banner');
            const blockBtn = $('chat-block-btn');
            const inputBar = document.querySelector('.chat-input-bar');
            if (!banner) return;
            if (blockBtn) blockBtn.innerHTML = iBlockedThem ?
                '<i class="fas fa-user-check" style="color:var(--success)"></i> Unblock User' :
                '<i class="fas fa-ban" style="color:var(--danger)"></i> Block User';
            if (iBlockedThem) {
                banner.classList.remove('hidden');
                banner.innerHTML = `<i class="fas fa-ban"></i> You have blocked this user <button onclick="toggleBlockUser()">Unblock</button>`;
                if (inputBar) inputBar.style.display = 'none';
            } else if (theyBlockedMe) {
                banner.classList.remove('hidden');
                banner.innerHTML = `<i class="fas fa-lock"></i> You can't message this user`;
                if (inputBar) inputBar.style.display = 'none';
            } else {
                banner.classList.add('hidden');
                if (inputBar) inputBar.style.display = 'flex';
            }
        }

        async function toggleBlockUser() {
            if (!currentChatOther || !currentUser) return;
            closeChatOptionsSheet();
            try {
                if (iBlockedThem) {
                    await db.collection('users').doc(currentUser.uid).update({
                        blockedUsers: firebase.firestore.FieldValue.arrayRemove(currentChatOther.id)
                    });
                    if (userProfile) userProfile.blockedUsers = (userProfile.blockedUsers || []).filter(u => u !== currentChatOther.id);
                    iBlockedThem = false;
                    showToast('User unblocked ✅', 'success');
                } else {
                    const ok = await confirmDialog('Block User', `Block ${currentChatOther.name}? They won't be able to message you anymore.`);
                    if (!ok) return;
                    await db.collection('users').doc(currentUser.uid).update({
                        blockedUsers: firebase.firestore.FieldValue.arrayUnion(currentChatOther.id)
                    });
                    if (userProfile) userProfile.blockedUsers = [...(userProfile.blockedUsers || []), currentChatOther.id];
                    iBlockedThem = true;
                    showToast('User blocked 🚫', 'success');
                }
                updateChatBlockUI();
            } catch (e) {
                showToast('Action failed: ' + e.message, 'error');
            }
        }

        function openChatOptionsSheet() {
            $('chat-options-modal').classList.remove('hidden');
        }

        function closeChatOptionsSheet() {
            $('chat-options-modal').classList.add('hidden');
        }

        /* ═══════════════════════════════════
           MESSAGE EDIT / DELETE FOR EVERYONE (feature 3)
        ═══════════════════════════════════ */
        let msgActionTargetId = null;

        function openMsgActionModal(msgId, canEdit) {
            msgActionTargetId = msgId;
            $('msg-edit-opt-btn').style.display = canEdit ? 'flex' : 'none';
            $('msg-action-modal').classList.remove('hidden');
        }

        function closeMsgActionModal() {
            $('msg-action-modal').classList.add('hidden');
            $('msg-edit-modal').classList.add('hidden');
        }

        function openEditMessageModal() {
            const m = lastMsgDocsCache.find(x => x.id === msgActionTargetId);
            if (!m) return;
            $('msg-action-modal').classList.add('hidden');
            $('msg-edit-inp').value = m.text || '';
            $('msg-edit-modal').classList.remove('hidden');
        }

        async function saveEditedMessage() {
            if (!msgActionTargetId || !currentChatId) return;
            let newText = $('msg-edit-inp').value.trim();
            if (!newText) {
                showToast('Message cannot be empty', 'warn');
                return;
            }
            newText = censorText(newText);
            try {
                const chatRef = db.collection('chats').doc(currentChatId);
                await chatRef.collection('messages').doc(msgActionTargetId).update({
                    text: newText,
                    edited: true,
                    editedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                // Keep the chat list preview in sync if this was the latest message
                const latest = lastMsgDocsCache[lastMsgDocsCache.length - 1];
                if (latest && latest.id === msgActionTargetId) {
                    await chatRef.update({
                        lastMessage: newText
                    }).catch(() => {});
                }
                closeMsgActionModal();
                showToast('Message updated ✅', 'success');
            } catch (e) {
                showToast('Failed to edit: ' + e.message, 'error');
            }
        }

        async function deleteMessageForEveryone() {
            if (!msgActionTargetId || !currentChatId) return;
            const ok = await confirmDialog('Delete Message', 'Delete this message for everyone? This cannot be undone.');
            if (!ok) {
                closeMsgActionModal();
                return;
            }
            try {
                const chatRef = db.collection('chats').doc(currentChatId);
                await chatRef.collection('messages').doc(msgActionTargetId).update({
                    text: '',
                    imageUrl: firebase.firestore.FieldValue.delete(),
                    deleted: true,
                    deletedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                closeMsgActionModal();
                showToast('Message deleted', 'success');
            } catch (e) {
                showToast('Failed to delete: ' + e.message, 'error');
            }
        }

        /* Auto-grow chat textarea up to 3 lines; Enter sends, Shift+Enter = newline */
        function autoGrowChatInput(el) {
            el.style.height = 'auto';
            const lineHeight = 20; // approx px per line at current font/line-height
            const maxH = lineHeight * 3 + 20;
            el.style.height = Math.min(el.scrollHeight, maxH) + 'px';
        }

        function handleChatInputKeydown(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMsg();
            }
        }

        async function sendMsg() {
            const inp = $('chat-inp');
            let text = inp.value.trim();
            if (!text || !currentChatId) return;
            if (iBlockedThem) {
                showToast('আপনি এই ইউজারকে ব্লক করেছেন। মেসেজ পাঠাতে হলে আগে আনব্লক করুন।', 'warn');
                return;
            }
            if (theyBlockedMe) {
                showToast('এই ইউজার আপনাকে ব্লক করেছে, মেসেজ পাঠানো সম্ভব নয়।', 'error');
                return;
            }
            text = censorText(text);
            inp.value = '';
            inp.style.height = 'auto';
            playPopSound();
            try {
                const chatRef = db.collection('chats').doc(currentChatId);
                await chatRef.collection('messages').add({
                    text,
                    senderId: currentUser.uid,
                    senderName: userProfile?.name || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                await chatRef.update({
                    lastMessage: text,
                    lastSenderId: currentUser.uid,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    [`unread.${currentChatOther?.id}`]: true
                });
            } catch (e) {
                showToast('Failed to send', 'error');
                console.error(e)
            }
        }

        async function handleChatImageSelect(file) {
            const inp = $('chat-img-inp');
            if (!file || !currentChatId) {
                if (inp) inp.value = '';
                return
            }
            if (iBlockedThem || theyBlockedMe) {
                showToast('মেসেজ পাঠানো সম্ভব নয়', 'error');
                if (inp) inp.value = '';
                return
            }
            if (!file.type.startsWith('image/')) {
                showToast('Please select an image file', 'warn');
                if (inp) inp.value = '';
                return
            }
            if (file.size > 8 * 1024 * 1024) {
                showToast('Image is too large (max 8MB)', 'warn');
                if (inp) inp.value = '';
                return
            }
            if (inp) inp.value = '';
            const msgsEl = $('chat-messages');
            const tempId = 'chat-upload-' + Date.now();
            msgsEl.insertAdjacentHTML('beforeend', `<div class="msg-bubble-wrap me" id="${tempId}"><div class="msg-bubble me"><div class="msg-img-uploading"><div class="spin spin-sm"></div> Sending photo…</div></div></div>`);
            msgsEl.scrollTop = msgsEl.scrollHeight;
            try {
                const url = await uploadToImgBB(file);
                const chatRef = db.collection('chats').doc(currentChatId);
                await chatRef.collection('messages').add({
                    text: '',
                    imageUrl: url,
                    senderId: currentUser.uid,
                    senderName: userProfile?.name || '',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                playPopSound();
                await chatRef.update({
                    lastMessage: '📷 Photo',
                    lastSenderId: currentUser.uid,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    [`unread.${currentChatOther?.id}`]: true
                });
            } catch (e) {
                showToast('Failed to send photo', 'error');
                console.error(e)
            } finally {
                const t = $(tempId);
                if (t) t.remove()
            }
        }

        function closeChat() {
            if (unsubChat) {
                unsubChat();
                unsubChat = null
            }
            if (unsubChatUserStatus) {
                unsubChatUserStatus();
                unsubChatUserStatus = null
            }
            if (unsubChatDoc) {
                unsubChatDoc();
                unsubChatDoc = null
            }
            currentChatId = null;
            currentChatOther = null;
            currentChatOtherSeenAt = null;
            lastMsgDocsCache = [];
            iBlockedThem = false;
            theyBlockedMe = false;
            closeChatOptionsSheet();
            closeMsgActionModal();
            const chatEl = $('chat-view');
            chatEl.style.display = 'none';
            chatEl.classList.remove('active');
            chatEl.style.height = '';
            // 'chat' কে হিস্ট্রি থেকে বাদ দেওয়ার পরে prev বের করা হচ্ছে,
            // নাহলে prev ভুলবশত 'chat' হয়ে যায় এবং স্ক্রিন সাদা দেখায়
            viewHistory = viewHistory.filter(v => v !== 'chat');
            const prev = viewHistory[viewHistory.length - 1] || 'messages';
            _showView(prev);
            Promise.resolve(LOADERS[prev] ? LOADERS[prev]() : null).then(() => restoreScrollFor(prev));
        }

        /* ═══════════════════════════════════
           LIVE SUPPORT — USER SIDE (feature 1)
        ═══════════════════════════════════ */
        let unsubLsSession = null,
            unsubLsMessages = null,
            lsMsgCache = [],
            lsSessionData = null,
            unsubLsUnreadWatch = null;

        /* Lightweight always-on listener (independent of the chat view being
           open) that shows/hides the green dot on the floating Live Support
           button whenever the admin sends a new reply. */
        // লাইভ সাপোর্টে অ্যাডমিনের নতুন মেসেজ চেক করার ফাংশন
        function watchLiveSupportUnreadForUser() {
            if (!currentUser || !db) return;

            db.collection('liveSupport').doc(currentUser.uid).onSnapshot(doc => {
                const dot = document.getElementById('ls-unread-dot');
                if (!dot) return;

                // যদি ডাটাবেসে unreadForUser ট্রু (true) থাকে, শুধুমাত্র তখনই সবুজ বাতি জ্বলবে
                if (doc.exists && doc.data().unreadForUser === true) {
                    dot.classList.remove('hidden'); // অ্যাডমিন রিপ্লাই দিয়েছে, বাতি জ্বলবে
                } else {
                    dot.classList.add('hidden'); // কোনো নতুন মেসেজ নেই, বাতি বন্ধ থাকবে
                }
            }, err => console.warn("Live Support Dot Error:", err));
        }


        function _todayStr() {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        }

        async function openLiveSupport() {
            if (!currentUser || !userProfile) {
                promptGuestLogin('Live Support ব্যবহার করতে লগইন করুন');
                return;
            }
            const dot = document.getElementById('ls-unread-dot');
            if (dot) dot.classList.add('hidden'); // সাথে সাথে বাতি নিভিয়ে দেবে

            if (currentUser && db) {
                // ডাটাবেসে আপডেট করে দেবে যে ইউজার মেসেজ দেখে ফেলেছে
                db.collection('liveSupport').doc(currentUser.uid).update({
                    unreadForUser: false
                }).catch(() => {});
            }
            _lastLsStatus = null; // force the message list to render fresh for this session
            try {
                const ref = db.collection('liveSupport').doc(currentUser.uid);
                const doc = await ref.get();
                const today = _todayStr();
                const data = doc.exists ? doc.data() : null;

                if (data && data.lastRequestDate === today && (data.status === 'closed' || data.status === 'resolved')) {
                    showToast('আজকের জন্য আপনার Live Support লিমিট শেষ হয়ে গেছে। আগামীকাল আবার চেষ্টা করুন।', 'warn');
                    return;
                }

                let sessionCreatedAt;
                if (!data || data.lastRequestDate !== today) {
                    // Start a fresh session — AI প্রথমে হ্যান্ডেল করে (যদি অ্যাডমিন AI Reply অন করে থাকে),
                    // প্রয়োজনে অ্যাডমিন যুক্ত হয়। AI Reply অফ থাকলে সরাসরি অ্যাডমিনের জন্য অপেক্ষা করবে।
                    sessionCreatedAt = firebase.firestore.Timestamp.now();
                    await ref.set({
                        userId: currentUser.uid,
                        userName: userProfile.name || 'User',
                        userPhoto: userProfile.photoURL || '',
                        status: isAiReplyEnabled ? 'active_ai' : 'waiting_for_admin',
                        statusText: isAiReplyEnabled ? null : 'অ্যাডমিনের জন্য অপেক্ষা করা হচ্ছে...',
                        awaitingClosureConfirm: false,
                        aiFailCount: 0,
                        claimedBy: null,
                        claimedByName: null,
                        createdAt: sessionCreatedAt,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                        closedAt: null,
                        lastRequestDate: today,
                        unreadForAdmin: !isAiReplyEnabled
                    });
                    await ref.collection('messages').add(isAiReplyEnabled ? {
                        senderId: 'ai',
                        senderRole: 'ai',
                        senderType: 'ai',
                        senderName: AI_ASSISTANT_NAME,
                        text: 'আসসালামু আলাইকুম! আমি Bussid Mods Hub এর AI সহায়ক। মড ডাউনলোড, আপলোড, অ্যাকাউন্ট বা অ্যাপ সংক্রান্ত যেকোনো প্রশ্ন করতে পারেন। 😊',
                        isAutoMsg: true,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    } : {
                        senderId: 'system',
                        senderRole: 'system',
                        senderType: 'system',
                        senderName: 'Bussid Mods Hub',
                        text: 'আসসালামু আলাইকুম! আপনার মেসেজ পাওয়া গেছে, একজন অ্যাডমিন শীঘ্রই যুক্ত হবেন। 😊',
                        isAutoMsg: true,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                } else {
                    sessionCreatedAt = data.createdAt;
                    // পুরোনো ডেটায় থাকা লিগ্যাসি 'waiting' স্ট্যাটাসকে নতুন সিস্টেমে মাইগ্রেট করা
                    if (data.status === 'waiting') {
                        await ref.update({
                            status: 'waiting_for_admin',
                            statusText: null
                        });
                    }
                }

                _showLiveSupportView();
                _listenLsSession();
                _listenLsMessages(sessionCreatedAt);
                if (viewHistory[viewHistory.length - 1] !== 'livesupport') viewHistory.push('livesupport');
            } catch (e) {
                showToast('Failed to open Live Support: ' + e.message, 'error');
            }
        }

        function _showLiveSupportView() {
            document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
            const el = $('livesupport-view');
            el.style.display = 'flex';
            el.classList.add('active');
            $('live-support-fab')?.classList.add('hidden');
        }

        let _lastLsStatus = null;

        function _listenLsSession() {
            if (unsubLsSession) {
                unsubLsSession();
                unsubLsSession = null
            }
            unsubLsSession = db.collection('liveSupport').doc(currentUser.uid).onSnapshot(doc => {
                if (!doc.exists) return;
                lsSessionData = doc.data();
                _renderLsHeaderAndInput();
                // We're actively looking at this conversation, so clear the green dot right away.
                if (lsSessionData.unreadForUser) {
                    doc.ref.update({
                        unreadForUser: false
                    }).catch(() => {});
                }
                $('ls-unread-dot')?.classList.add('hidden');
            }, () => {});
        }

        function _listenLsMessages(sessionCreatedAt) {
            if (unsubLsMessages) {
                unsubLsMessages();
                unsubLsMessages = null
            }
            const msgsEl = $('ls-messages');
            msgsEl.innerHTML = loadingHTML();
            let firstSnap = true;
            let q = db.collection('liveSupport').doc(currentUser.uid).collection('messages').orderBy('createdAt', 'asc');
            // Only show messages from the CURRENT session onward — otherwise a
            // brand-new conversation would show old, already-closed history.
            if (sessionCreatedAt) q = q.where('createdAt', '>=', sessionCreatedAt);
            q = q.limit(200);
            unsubLsMessages = q.onSnapshot(snap => {
                lsMsgCache = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                }));
                _renderLsMessages();
                if (!firstSnap) {
                    snap.docChanges().forEach(ch => {
                        if (ch.type === 'added' && ch.doc.data().senderRole === 'admin') {
                            playPopSound();
                            // View is open right now — immediately mark as seen instead of showing the dot.
                            db.collection('liveSupport').doc(currentUser.uid).update({
                                unreadForUser: false
                            }).catch(() => {});
                            $('ls-unread-dot')?.classList.add('hidden');
                        }
                    });
                }
                firstSnap = false;
            }, () => {});
        }

        function _renderLsHeaderAndInput() {
            const statusEl = $('ls-status-text');
            const inp = $('ls-inp');
            const attachBtn = $('ls-attach-btn');
            if (!lsSessionData || !statusEl || !inp) return;
            const escBtn = $('ls-escalate-btn');
            const st = lsSessionData.status;

            if (st === 'active_ai' || st === 'waiting' /* legacy */ ) {
                statusEl.textContent = lsSessionData.statusText || `${AI_ASSISTANT_NAME} • অনলাইন`;
                inp.readOnly = false;
                inp.classList.remove('locked');
                inp.placeholder = 'মেসেজ লিখুন…';
                if (attachBtn) attachBtn.style.opacity = '1';
                if (escBtn) escBtn.disabled = false;
            } else if (st === 'waiting_for_admin') {
                statusEl.textContent = lsSessionData.statusText || 'অ্যাডমিনের জন্য অপেক্ষা করা হচ্ছে…';
                inp.readOnly = false;
                inp.classList.remove('locked');
                inp.placeholder = 'মেসেজ লিখুন…';
                if (attachBtn) attachBtn.style.opacity = '1';
                if (escBtn) escBtn.disabled = true;
            } else if (st === 'active') {
                statusEl.textContent = lsSessionData.statusText || (lsSessionData.claimedByName ? `${lsSessionData.claimedByName} — Support Agent` : 'Admin connected');
                inp.readOnly = false;
                inp.classList.remove('locked');
                inp.placeholder = 'Type a message…';
                if (attachBtn) attachBtn.style.opacity = '1';
                if (escBtn) escBtn.disabled = true;
            } else if (st === 'closed' || st === 'resolved') {
                statusEl.textContent = st === 'resolved' ? 'সমাধান হয়েছে ✓' : 'Conversation ended';
                inp.readOnly = true;
                inp.classList.add('locked');
                inp.placeholder = 'This conversation has ended';
                if (attachBtn) attachBtn.style.opacity = '.4';
                if (escBtn) escBtn.disabled = true;
            }
            // Only rebuild the (potentially long) message list when the status actually
            // changes — the waiting/closed banner depends on it. Re-rendering on every
            // minor session-doc touch (unreadForUser toggles, updatedAt bumps, etc.)
            // was destroying and recreating every bubble each time, which restarted
            // their CSS animations and looked like the whole chat was "blinking".
            if (lsSessionData.status !== _lastLsStatus) {
                _lastLsStatus = lsSessionData.status;
                _renderLsMessages();
            }
        }

        function _renderLsMessages() {
            const msgsEl = $('ls-messages');
            if (!msgsEl || !lsSessionData) return;
            let msgsHTML = '';
            lsMsgCache.forEach(m => {
                const isMe = m.senderRole === 'user';
                const isAi = m.senderRole === 'ai';
                const time = timeAgo(m.createdAt);
                const imgHTML = m.imageUrl ? `<img src="${m.imageUrl}" class="msg-img" loading="lazy" onerror="onImgError(this)" onclick="openLightbox('${m.imageUrl}',['${m.imageUrl}'])">` : '';
                const textHTML = m.text ? `<div class="${m.imageUrl?'msg-img-caption':''}">${escapeHTML(m.text)}</div>` : '';
                const nameTag = !isMe ? `<div style="font-size:11px;font-weight:800;color:${isAi?'#6d4aff':'var(--accent)'};margin-bottom:3px;font-family:var(--fd)">${escapeHTML(m.senderName||(isAi?AI_ASSISTANT_NAME:'Support Agent'))}</div>` : '';
                const avatar = isMe ? '' : isAi ?
                    `<div class="ls-ai-icon"><i class="fas fa-robot"></i></div>` :
                    `<div class="ls-support-icon" style="width:30px;height:30px;font-size:13px;flex-shrink:0"><i class="fas fa-headset"></i></div>`;
                msgsHTML += `<div class="msg-bubble-wrap ${isMe?'me':''}">${avatar}<div class="msg-bubble ${isMe?'me':(isAi?'ai':'them')} ${m.imageUrl?'has-img':''}">${nameTag}${imgHTML}${textHTML}<span class="msg-time ${isMe?'me':''}">${time}</span></div></div>`
            });
            let bannerHTML = '';
            if (lsSessionData.status === 'waiting_for_admin') {
                bannerHTML = `<div class="ls-waiting-banner"><div class="spin"></div><div style="font-size:11px;color:var(--t2);font-weight:600">একজন অ্যাডমিন এজেন্টের জন্য অপেক্ষা করা হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন।</div></div>`;
            } else if (lsSessionData.status === 'closed' || lsSessionData.status === 'resolved') {
                bannerHTML = `<div class="ls-closed-banner"><i class="fas fa-lock"></i> এই কনভারসেশনটি শেষ হয়েছে</div>`;
            }
            msgsEl.innerHTML = msgsHTML + bannerHTML;
            _renderAiTypingBubble();
            msgsEl.scrollTop = msgsEl.scrollHeight;
        }

        function lsInputClickGuard() {
            if (lsSessionData && (lsSessionData.status === 'closed' || lsSessionData.status === 'resolved')) {
                showToast('এই কনভারসেশনটি শেষ হয়ে গেছে', 'warn');
            }
        }

        /* ── ক্ষুদ্র লোকাল "..." টাইপিং বাবল — Firestore-এ কিছু লেখা হয় না,
           তাই এটা মুহূর্তেই দেখা যায় এবং অতিরিক্ত রাউন্ড-ট্রিপ ছাড়াই সরানো যায় ── */
        let _aiTyping = false;

        function _renderAiTypingBubble() {
            const msgsEl = $('ls-messages');
            if (!msgsEl) return;
            const old = document.getElementById('ls-ai-typing-wrap');
            if (old) old.remove();
            if (!_aiTyping) return;
            const wrap = document.createElement('div');
            wrap.id = 'ls-ai-typing-wrap';
            wrap.className = 'msg-bubble-wrap';
            wrap.innerHTML = `<div class="ls-ai-icon"><i class="fas fa-robot"></i></div>
                <div class="typing-indicator"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>`;
            msgsEl.appendChild(wrap);
            msgsEl.scrollTop = msgsEl.scrollHeight;
        }

        function setAiTyping(on) {
            _aiTyping = on;
            _renderAiTypingBubble();
        }

        function handleLiveSupportInputKeydown(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendLiveSupportMsg();
            }
        }

        const LS_OPEN_STATUSES = ['active_ai', 'waiting_for_admin', 'active', 'waiting'];

        async function sendLiveSupportMsg() {
            if (!lsSessionData || !LS_OPEN_STATUSES.includes(lsSessionData.status)) {
                lsInputClickGuard();
                return;
            }
            const inp = $('ls-inp');
            let text = inp.value.trim();
            if (!text) return;
            text = censorText(text);
            inp.value = '';
            inp.style.height = 'auto';
            playPopSound();
            const wasActiveAi = lsSessionData.status === 'active_ai';
            const wasAwaitingClosure = !!lsSessionData.awaitingClosureConfirm;
            try {
                const ref = db.collection('liveSupport').doc(currentUser.uid);
                await ref.collection('messages').add({
                    senderId: currentUser.uid,
                    senderRole: 'user',
                    senderType: 'user',
                    senderName: userProfile?.name || 'User',
                    text,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                await ref.update({
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    unreadForAdmin: lsSessionData.status !== 'active_ai'
                });

                if (wasActiveAi) {
                    if (isHumanEscalationRequest(text)) {
                        await escalateToHuman(true);
                    } else if (wasAwaitingClosure && isNegativeClosure(text)) {
                        // ✅ "আর কিছু লাগবে?" -এর পর নেগেটিভ ক্লোজার → রেজলভড হিসেবে মার্ক ও ইনপুট লক
                        await ref.update({
                            status: 'resolved',
                            statusText: null,
                            awaitingClosureConfirm: false,
                            closedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                        await ref.collection('messages').add({
                            senderId: 'ai',
                            senderRole: 'ai',
                            senderType: 'ai',
                            senderName: AI_ASSISTANT_NAME,
                            text: 'ধন্যবাদ! ভালো থাকবেন। 😊',
                            createdAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    } else {
                        if (wasAwaitingClosure) await ref.update({
                            awaitingClosureConfirm: false
                        });
                        await triggerAiReply(text);
                    }
                }
            } catch (e) {
                showToast('Failed to send', 'error');
            }
        }

        /* ── AI-কে কল করা: টাইপিং বাবল তাৎক্ষণিক দেখায়, রেসপন্স এলে সরিয়ে দেয়।
           যতবারই admin মাঝপথে চ্যাট নিয়ে নিক (status বদলে যাক), রেসপন্স ফিরে
           আসার পর স্ট্যাটাস আবার চেক করা হয় — active_ai না থাকলে ফল প্রয়োগ হয় না
           (এটাই "Absolute Sleep" — AI লুপ থেমে যায়)। ── */
        async function triggerAiReply(userText) {
            const ref = db.collection('liveSupport').doc(currentUser.uid);

            // মাস্টার সুইচ বন্ধ থাকলে AI কখনোই রিপ্লাই দেবে না — সরাসরি অ্যাডমিনের জন্য পাঠিয়ে দেওয়া হয়
            if (!isAiReplyEnabled) {
                try {
                    await ref.update({
                        status: 'waiting_for_admin',
                        statusText: 'অ্যাডমিনের জন্য অপেক্ষা করা হচ্ছে...',
                        unreadForAdmin: true
                    });
                } catch (e) {}
                return;
            }

            setAiTyping(true);
            ref.update({
                statusText: `${AI_ASSISTANT_NAME} লিখছে...`
            }).catch(() => {});

            const history = lsMsgCache
                .filter(m => m.text && (m.senderRole === 'user' || m.senderRole === 'ai'))
                .slice(-12)
                .map(m => ({
                    role: m.senderRole === 'user' ? 'user' : 'assistant',
                    content: m.text
                }));

            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 20000);
            let replyText = null;
            try {
                const res = await fetch(AI_CHAT_ENDPOINT, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        message: userText,
                        history,
                        roomId: currentUser.uid
                    }),
                    signal: controller.signal
                });
                if (!res.ok) throw new Error('AI proxy returned ' + res.status);
                const data = await res.json();
                replyText = (data && (data.reply || data.text)) ? String(data.reply || data.text).trim() : '';
                if (!replyText) throw new Error('Empty AI reply');
            } catch (e) {
                console.error('AI reply failed:', e);
                replyText = null;
            } finally {
                clearTimeout(timer);
            }

            // Absolute Sleep check: এই সময়ে অ্যাডমিন চ্যাটটি টেনে নিয়ে থাকতে পারে
            let fresh;
            try {
                fresh = await ref.get();
            } catch (_) {
                fresh = null;
            }
            const stillAi = fresh && fresh.exists && fresh.data().status === 'active_ai';
            setAiTyping(false);
            if (!stillAi) return; // admin ইতিমধ্যে টেক-ওভার করেছে — AI নীরবে থেমে যায়

            if (replyText === null) {
                const fails = (fresh.data().aiFailCount || 0) + 1;
                if (fails >= MAX_AI_FAILS) {
                    await ref.update({
                        status: 'waiting_for_admin',
                        statusText: 'অ্যাডমিনের জন্য অপেক্ষা করা হচ্ছে...',
                        unreadForAdmin: true,
                        aiFailCount: 0
                    });
                    await ref.collection('messages').add({
                        senderId: 'ai',
                        senderRole: 'ai',
                        senderType: 'ai',
                        senderName: AI_ASSISTANT_NAME,
                        text: 'দুঃখিত, আপনাকে এখন একজন অ্যাডমিনের সাথে সংযুক্ত করা হচ্ছে।',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                } else {
                    await ref.update({
                        statusText: null,
                        aiFailCount: fails
                    });
                    await ref.collection('messages').add({
                        senderId: 'ai',
                        senderRole: 'ai',
                        senderType: 'ai',
                        senderName: AI_ASSISTANT_NAME,
                        text: AI_FALLBACK_REPLY,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
                return;
            }

            const hitEndingHook = replyText.includes(AI_ENDING_HOOK);
            await ref.collection('messages').add({
                senderId: 'ai',
                senderRole: 'ai',
                senderType: 'ai',
                senderName: AI_ASSISTANT_NAME,
                text: replyText,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            await ref.update({
                statusText: null,
                aiFailCount: 0,
                awaitingClosureConfirm: hitEndingHook,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }

        /* ইউজার নিজে থেকে "admin"/"human" লিখলে, বা AI দুবার ব্যর্থ হলে — সরাসরি
           একজন মানুষ এজেন্টের কাছে পাঠিয়ে দেয়। এই মুহূর্তে status active_ai থেকে
           waiting_for_admin-এ বদলে যায়, যা AI লুপকে চিরতরে থামিয়ে দেয়। */
        async function escalateToHuman(silent) {
            if (!lsSessionData || lsSessionData.status !== 'active_ai') return;
            try {
                const ref = db.collection('liveSupport').doc(currentUser.uid);
                await ref.update({
                    status: 'waiting_for_admin',
                    statusText: 'অ্যাডমিনের জন্য অপেক্ষা করা হচ্ছে...',
                    unreadForAdmin: true,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                if (!silent) {
                    await ref.collection('messages').add({
                        senderId: 'ai',
                        senderRole: 'ai',
                        senderType: 'ai',
                        senderName: AI_ASSISTANT_NAME,
                        text: 'ঠিক আছে, আপনাকে একজন অ্যাডমিন এজেন্টের সাথে সংযুক্ত করা হচ্ছে। অনুগ্রহ করে অপেক্ষা করুন।',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
            } catch (e) {
                showToast('Failed to connect to an admin', 'error');
            }
        }

        async function handleLiveSupportImageSelect(file) {
            const inp = $('ls-img-inp');
            if (!file) return;
            if (!lsSessionData || !LS_OPEN_STATUSES.includes(lsSessionData.status)) {
                lsInputClickGuard();
                if (inp) inp.value = '';
                return;
            }
            if (!file.type.startsWith('image/')) {
                showToast('Please select an image file', 'warn');
                if (inp) inp.value = '';
                return
            }
            if (file.size > 8 * 1024 * 1024) {
                showToast('Image is too large (max 8MB)', 'warn');
                if (inp) inp.value = '';
                return
            }
            if (inp) inp.value = '';
            try {
                const url = await uploadToImgBB(file);
                const ref = db.collection('liveSupport').doc(currentUser.uid);
                await ref.collection('messages').add({
                    senderId: currentUser.uid,
                    senderRole: 'user',
                    senderType: 'user',
                    senderName: userProfile?.name || 'User',
                    text: '',
                    imageUrl: url,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                playPopSound();
                await ref.update({
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    unreadForAdmin: lsSessionData.status !== 'active_ai'
                });
            } catch (e) {
                showToast('Failed to send photo', 'error');
            }
        }

        function closeLiveSupport() {
            _aiTyping = false;
            if (unsubLsSession) {
                unsubLsSession();
                unsubLsSession = null
            }
            if (unsubLsMessages) {
                unsubLsMessages();
                unsubLsMessages = null
            }
            lsSessionData = null;
            lsMsgCache = [];
            _lastLsStatus = null;
            const el = $('livesupport-view');
            el.style.display = 'none';
            el.classList.remove('active');
            el.style.height = '';
            viewHistory = viewHistory.filter(v => v !== 'livesupport');
            const prev = viewHistory[viewHistory.length - 1] || 'home';
            _showView(prev);
            Promise.resolve(LOADERS[prev] ? LOADERS[prev]() : null).then(() => restoreScrollFor(prev));
        }

        /* New message — load ALL users, search filters locally */
        let _allUsersCache = [];
        async function openNewMsgSheet() {
            $('new-msg-modal').classList.remove('hidden');
            $('new-msg-search').value = '';
            _allUsersCache = [];
            $('user-search-results').innerHTML = loadingHTML('Loading users…');
            try {
                // Only accounts on/after the new data center cutoff are searchable
                // here (feature 1) — legacy accounts are filtered out entirely.
                const cutoffTs = firebase.firestore.Timestamp.fromDate(NEW_DATACENTER_CUTOFF);
                const snap = await db.collection('users')
                    .where('joinDate', '>=', cutoffTs)
                    .orderBy('joinDate', 'desc')
                    .limit(150)
                    .get();
                snap.forEach(d => {
                    if (d.id === currentUser.uid) return;
                    _allUsersCache.push({
                        id: d.id,
                        ...d.data()
                    })
                });
                _allUsersCache.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
                _renderUserPicker(_allUsersCache);
            } catch (e) {
                $('user-search-results').innerHTML = `<div style="text-align:center;padding:24px;color:var(--danger);font-size:13.5px">Failed to load users</div>`
            }
            setTimeout(() => $('new-msg-search').focus(), 120);
        }

        function _renderUserPicker(users) {
            const el = $('user-search-results');
            if (!users.length) {
                el.innerHTML = `<div style="text-align:center;padding:28px;color:var(--t3);font-size:13.5px"><i class="fas fa-users-slash" style="font-size:28px;display:block;margin-bottom:8px"></i>No users found</div>`;
                return
            }
            let html = '';
            users.forEach(u => {
                const av = u.photoURL || makeAvatar(u.name);
                const safeN = (u.name || '').replace(/'/g, "\\'");
                const safeP = (u.photoURL || '').replace(/'/g, "\\'");
                html += `<div onclick="$('new-msg-modal').classList.add('hidden');startChat('${u.id}','${safeN}','${safeP}')"
      style="display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .15s;border-radius:10px"
      onmouseenter="this.style.background='var(--bg2)'" onmouseleave="this.style.background=''">
      <img src="${av}" class="avatar" style="width:46px;height:46px;flex-shrink:0;border:2px solid var(--border)" data-name="${escapeHTML(u.name||'')}" data-badge="${badgeKeyOf(u.role,u.badge)}" onerror="onImgError(this)">
      <div style="flex:1;min-width:0">
        <div style="font-size:14.5px;font-weight:700;color:var(--t1);font-family:var(--fd);overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${escapeHTML(u.name||'Unknown')}</div>
        <div style="font-size:12px;color:var(--t3);margin-top:2px">${u.email||''}</div>
      </div>
      <i class="fas fa-comment-dots" style="color:var(--accent);font-size:16px;flex-shrink:0"></i>
    </div>`;
            });
            el.innerHTML = html;
        }
        async function searchUsersForMsg(q) {
            if (!q.trim()) {
                _renderUserPicker(_allUsersCache);
                return
            }
            const lq = q.toLowerCase();
            const filtered = _allUsersCache.filter(u => (u.name || '').toLowerCase().includes(lq) || (u.email || '').toLowerCase().includes(lq));
            _renderUserPicker(filtered);
        }

        /* ═══════════════════════════════════════════════════
           ADMIN PANEL (embedded — reuses main app auth/db)
        ═══════════════════════════════════════════════════ */
        let admPostTab = 'pending',
            admNotifTarget = 'all',
            admNotifTargetUserId = null,
            admNotifTargetUserName = '';
        let admAllUsersCache = [],
            admAllUsersFetched = false;
        let admEditUserId = null,
            admChatModalId = null,
            admCurrentSub = 'dashboard';
        let admPostsCache = {},
            admReviewPostId = null,
            admReviewReportedUserId = null;

        const ADMIN_LOADERS = {
            dashboard: admLoadDashboard,
            posts: admLoadPosts,
            users: admLoadUsersView,
            reports: admLoadReports,
            imgscan: admLoadImgScanView,
            notifications: admLoadNotifHistory,
            messages: admLoadAllChats,
            livesupport: admLoadLiveSupportSessions,
            settings: admLoadSettings
        };

        async function admLoadSettings() {
            try {
                const doc = await db.collection('config').doc('app').get();
                const data = doc.exists ? doc.data() : {};
                $('maint-toggle').checked = !!data.maintenance;
                $('maint-msg-inp').value = data.maintenanceMsg || '';
                if (data.maintenanceEndsAt && data.maintenanceEndsAt.toDate) {
                    const d = data.maintenanceEndsAt.toDate();
                    // Format as local datetime-local value (YYYY-MM-DDTHH:MM)
                    const pad = n => String(n).padStart(2, '0');
                    $('maint-end-inp').value = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
                } else {
                    $('maint-end-inp').value = '';
                }
            } catch (e) {
                console.warn('Failed to load settings', e);
            }
            admLoadSliderImages();
        }

        /* ═══════════════════════════════════
           HOME SLIDER MANAGEMENT (feature 7)
           Custom banner images admin can add to the home slider,
           independent of any post. Full control: add, reorder, delete.
        ═══════════════════════════════════ */
        async function admLoadSliderImages() {
            const list = $('slider-admin-list');
            if (!list) return;
            list.innerHTML = loadingHTML();
            try {
                const snap = await db.collection('sliderImages').orderBy('order', 'asc').get();
                if (snap.empty) {
                    list.innerHTML = `<div style="text-align:center;padding:14px;color:var(--t3);font-size:12.5px">এখনো কোনো কাস্টম স্লাইড যোগ করা হয়নি</div>`;
                    return;
                }
                const rows = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                }));
                list.innerHTML = rows.map((s, i) => `
          <div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--bg2);border-radius:14px;border:1px solid var(--border)">
            <img src="${s.imageUrl}" style="width:60px;height:36px;object-fit:cover;border-radius:8px;flex-shrink:0" onerror="onImgError(this)">
            <div style="flex:1;min-width:0;font-size:11.5px;color:var(--t3);font-weight:600" class="c1">${s.link?escapeHTML(s.link):'কোনো লিংক নেই'}</div>
            <button class="icon-btn" style="width:32px;height:32px" ${i===0?'disabled style="opacity:.3"':''} onclick="admMoveSliderImage('${s.id}',-1)"><i class="fas fa-arrow-up" style="font-size:12px"></i></button>
            <button class="icon-btn" style="width:32px;height:32px" ${i===rows.length-1?'disabled style="opacity:.3"':''} onclick="admMoveSliderImage('${s.id}',1)"><i class="fas fa-arrow-down" style="font-size:12px"></i></button>
            <button class="icon-btn" style="width:32px;height:32px;color:var(--danger)" onclick="admDeleteSliderImage('${s.id}')"><i class="fas fa-trash" style="font-size:12px"></i></button>
          </div>`).join('');
            } catch (e) {
                list.innerHTML = `<div style="text-align:center;padding:14px;color:var(--danger);font-size:12.5px">${escapeHTML(e.message)}</div>`;
            }
        }

        /* Runs an async action while explicitly preserving the current
           scroll position — guards against any unrelated re-render (e.g.
           refreshing the home slider in the background) knocking the
           admin's current scroll position back to the top. */
        async function _withScrollPreserved(fn) {
            const scroller = document.scrollingElement || document.documentElement;
            const y = scroller.scrollTop || window.scrollY || 0;
            const restore = () => {
                scroller.scrollTop = y;
                window.scrollTo(0, y);
            };
            try {
                await fn();
            } finally {
                restore();
                requestAnimationFrame(restore);
                setTimeout(restore, 60);
            }
        }

        async function admAddSliderImage() {
            const file = $('slider-img-file').files[0];
            const link = $('slider-img-link').value.trim();
            if (!file) {
                showToast('একটি ছবি সিলেক্ট করুন', 'warn');
                return;
            }
            setBtnLoading('slider-add-btn', true);
            await _withScrollPreserved(async () => {
                try {
                    const url = await uploadToImgBB(file);
                    const snap = await db.collection('sliderImages').orderBy('order', 'desc').limit(1).get();
                    const maxOrder = snap.empty ? 0 : (snap.docs[0].data().order || 0);
                    await db.collection('sliderImages').add({
                        imageUrl: url,
                        link: link || null,
                        order: maxOrder + 1,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    $('slider-img-file').value = '';
                    $('slider-img-link').value = '';
                    showToast('স্লাইড যোগ করা হয়েছে ✅', 'success');
                    await admLoadSliderImages();
                    loadFeaturedMods();
                } catch (e) {
                    showToast('Failed: ' + e.message, 'error');
                } finally {
                    setBtnLoading('slider-add-btn', false, '<i class="fas fa-plus"></i> Add Slide');
                }
            });
        }

        async function admMoveSliderImage(id, dir) {
            await _withScrollPreserved(async () => {
                try {
                    const snap = await db.collection('sliderImages').orderBy('order', 'asc').get();
                    const rows = snap.docs.map(d => ({
                        id: d.id,
                        ...d.data()
                    }));
                    const idx = rows.findIndex(r => r.id === id);
                    const swapIdx = idx + dir;
                    if (idx === -1 || swapIdx < 0 || swapIdx >= rows.length) return;
                    const a = rows[idx],
                        b = rows[swapIdx];
                    const batch = db.batch();
                    batch.update(db.collection('sliderImages').doc(a.id), {
                        order: b.order
                    });
                    batch.update(db.collection('sliderImages').doc(b.id), {
                        order: a.order
                    });
                    await batch.commit();
                    await admLoadSliderImages();
                    loadFeaturedMods();
                } catch (e) {
                    showToast('Failed: ' + e.message, 'error');
                }
            });
        }

        async function admDeleteSliderImage(id) {
            const ok = await confirmDialog('Delete Slide', 'Remove this slide from the home slider?');
            if (!ok) return;
            await _withScrollPreserved(async () => {
                try {
                    await db.collection('sliderImages').doc(id).delete();
                    showToast('Slide removed', 'success');
                    await admLoadSliderImages();
                    loadFeaturedMods();
                } catch (e) {
                    showToast('Failed: ' + e.message, 'error');
                }
            });
        }

        /* ═══════════════════════════════════
           RETROACTIVE WATERMARKING (admin one-time batch tool)
           Finds every post whose images haven't been through the
           watermark pipeline yet (old posts from before the feature
           existed, or ones that slipped through due to the fixed bug)
           and re-uploads a watermarked version of each image.
        ═══════════════════════════════════ */
        async function admWatermarkAllPosts() {
            const ok = await confirmDialog('Watermark All Old Posts', 'This scans every post and adds a watermark to any image that doesn\'t have one yet. It can take a while for a large library — keep this tab open until it finishes. Continue?');
            if (!ok) return;

            const btn = $('watermark-all-btn');
            const wrap = $('watermark-progress-wrap');
            const fill = $('watermark-progress-fill');
            const text = $('watermark-progress-text');
            btn.disabled = true;
            wrap.classList.remove('hidden');
            fill.style.width = '0%';
            text.textContent = 'Scanning posts…';

            try {
                const snap = await db.collection('posts').get();
                const targets = [];
                snap.forEach(d => {
                    const p = d.data();
                    if (!p.watermarked && p.images && p.images.length) targets.push({
                        id: d.id,
                        ...p
                    });
                });

                if (!targets.length) {
                    text.textContent = 'All posts already watermarked ✅';
                    showToast('Nothing to do — every post is already watermarked', 'success');
                    return;
                }

                let done = 0,
                    failed = 0;
                const total = targets.length;

                for (const post of targets) {
                    text.textContent = `Processing post ${done + failed + 1} of ${total}: ${post.title || 'Untitled'}`;
                    try {
                        const newUrls = [];
                        for (let i = 0; i < post.images.length; i++) {
                            const oldUrl = post.images[i];
                            try {
                                const file = await fetchUrlAsFile(oldUrl, `img-${i}.jpg`);
                                const watermarkedFile = await addWatermark(file);
                                const newUrl = await uploadToImgBB(watermarkedFile);
                                newUrls.push(newUrl);
                            } catch (imgErr) {
                                console.warn('Skipping one image (kept original):', post.id, imgErr);
                                newUrls.push(oldUrl); // keep the original rather than losing the image entirely
                            }
                        }
                        await db.collection('posts').doc(post.id).update({
                            images: newUrls,
                            watermarked: true
                        });
                        done++;
                    } catch (postErr) {
                        console.error('Failed to process post', post.id, postErr);
                        failed++;
                    }
                    fill.style.width = Math.round(((done + failed) / total) * 100) + '%';
                }

                text.textContent = `Done — ${done} posts updated${failed ? `, ${failed} failed` : ''} ✅`;
                showToast(`Watermarking complete: ${done} updated${failed ? `, ${failed} failed` : ''}`, failed ? 'warn' : 'success');
            } catch (e) {
                console.error(e);
                text.textContent = 'Failed: ' + e.message;
                showToast('Watermarking batch failed: ' + e.message, 'error');
            } finally {
                btn.disabled = false;
            }
        }

        /* ═══════════════════════════════════
   ADMIN: DIRECT DATA EXPORT (JSON BACKUP)
═══════════════════════════════════ */
        async function executeAutoDataExport() {
            if (typeof _isAdminUser === 'function' && !_isAdminUser()) {
                showToast('Admin access required!', 'error');
                return;
            }

            // বাটনে লোডিং স্পিনার দেখানো
            const btn = document.getElementById('direct-export-btn');
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<div class="spin spin-sm" style="display:inline-block; margin-right:8px; border-top-color:var(--accent);"></div> Preparing Backup...';
            }

            showToast('🔄 ডেটা প্রস্তুত করা হচ্ছে, দয়া করে অপেক্ষা করুন...', 'info');

            try {
                const collectionsToExport = [
                    'users', 'posts', 'reports', 'notifications',
                    'chats', 'liveSupport', 'sliderImages', 'config', 'searchStats',
                    'bannedDevices', 'deviceAccounts'
                ];
                const exportData = {};

                for (const colName of collectionsToExport) {
                    const snap = await db.collection(colName).get();
                    exportData[colName] = {};
                    snap.forEach(doc => {
                        exportData[colName][doc.id] = doc.data();
                    });
                }

                exportData._exportedAt = new Date().toISOString();
                exportData._exportedBy = currentUser ? currentUser.uid : 'admin';

                // ফায়ারবেস টাইমস্ট্যাম্প কনভার্ট করে JSON তৈরি করা
                const jsonString = JSON.stringify(exportData, (key, value) => {
                    if (value && typeof value === 'object' && typeof value.toDate === 'function') {
                        return value.toDate().toISOString();
                    }
                    return value;
                }, 2);

                const blob = new Blob([jsonString], {
                    type: "application/json"
                });
                const url = URL.createObjectURL(blob);

                // অটোমেটিক ডাউনলোড ট্রিগার করা
                const a = document.createElement('a');
                a.href = url;
                const dateStr = new Date().toISOString().split('T')[0];
                a.download = `BMH_Full_Backup_${dateStr}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);

                setTimeout(() => URL.revokeObjectURL(url), 5000);

                showToast('✅ ব্যাকআপ JSON ফাইল সফলভাবে ডাউনলোড শুরু হয়েছে!', 'success');

            } catch (e) {
                console.error("Export Error: ", e);
                showToast('❌ ডেটা এক্সপোর্ট করতে সমস্যা হয়েছে: ' + e.message, 'error');
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-download"></i> Download All Data (JSON)';
                }
            }
        }

        function openAdminPanel() {
            const isAdmin = userProfile && (userProfile.role === 'admin' || userProfile.badge === 'admin');
            if (!isAdmin) {
                showToast('Access denied — admin only', 'error');
                return
            }
            navTo('admin')
        }

        function switchToUserPanel() {
            navTo('home')
        }

        function loadAdminEntry() {
            adminNavTo(admCurrentSub || 'dashboard');
            admLoadPendingBadge()
        }

        function adminNavTo(name) {
            admCurrentSub = name;
            document.querySelectorAll('#admin-view .adm-sub').forEach(v => v.classList.remove('active'));
            const el = $(`adm-${name}-view`);
            if (el) el.classList.add('active');
            ['dashboard', 'posts', 'users', 'reports', 'imgscan', 'notifications', 'messages', 'livesupport', 'settings', 'tutorials', 'devices', 'security'].forEach(t => {
                const b = $(`adm-nav-${t}`);
                if (b) b.classList.toggle('active', t === name)
            });
            window.scrollTo(0, 0);
            if (ADMIN_LOADERS[name]) ADMIN_LOADERS[name]()
            if (name === 'tutorials') admLoadTutorials();
        }


        /* ── PENDING BADGE COUNT ── */
        async function admLoadPendingBadge() {
            try {
                const snap = await db.collection('posts').where('status', '==', 'pending').get();
                const badge = $('adm-pending-badge');
                if (!badge) return;
                if (snap.size > 0) {
                    badge.textContent = snap.size;
                    badge.classList.remove('hidden')
                } else badge.classList.add('hidden')
            } catch (_) {}
            try {
                const rsnap = await db.collection('reports').where('status', '==', 'pending').get();
                const rbadge = $('adm-reports-badge');
                if (!rbadge) return;
                if (rsnap.size > 0) {
                    rbadge.textContent = rsnap.size;
                    rbadge.classList.remove('hidden')
                } else rbadge.classList.add('hidden')
            } catch (_) {}
        }

        /* ── DASHBOARD ── */
        let admDashLastDoc = null,
            admDashHasMore = true,
            admDashLoadingMore = false;
        const ADM_DASH_PAGE_SIZE = 20;

        function _admDashItemHTML(d, p) {
            const dotColor = {
                approved: 'var(--success)',
                pending: 'var(--warn)',
                rejected: 'var(--danger)'
            } [p.status] || 'var(--t3)';
            const chipClass = {
                approved: 'chip-ok',
                pending: 'chip-pend',
                rejected: 'chip-rej'
            } [p.status] || 'chip-pend';
            return `<div class="adm-activity-item">
            <div class="adm-act-dot" style="background:${dotColor}"></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:13.5px;font-weight:700;color:var(--t1);font-family:var(--fd);overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${escapeHTML(p.title||'Untitled')}</div>
              <div style="font-size:11.5px;color:var(--t3);margin-top:3px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span>by <span data-uid="${escapeHTML(p.authorId||'')}" data-uname="1">${escapeHTML(p.authorName||'Unknown')}</span></span>
                <span>·</span><span>${escapeHTML(p.category||'')}</span>
                <span>·</span><span>${timeAgo(p.createdAt)}</span>
                <span class="chip ${chipClass}">${p.status}</span>
              </div>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="admOpenPostEdit('${d}')"><i class="fas fa-edit"></i></button>
          </div>`;
        }

        async function admLoadDashboard() {
            if (typeof bmhInitAdminLayout === 'function') bmhInitAdminLayout();
            const el = $('dash-activity');
            el.innerHTML = loadingHTML('Loading dashboard…');
            admDashLastDoc = null;
            admDashHasMore = true;
            try {
                const [usersSnap, postsSnap, pendSnap, chatsSnap] = await Promise.all([
                    db.collection('users').get(),
                    db.collection('posts').get(),
                    db.collection('posts').where('status', '==', 'pending').get(),
                    db.collection('chats').get()
                ]);
                $('ds-users').textContent = usersSnap.size;
                $('ds-posts').textContent = postsSnap.size;
                $('ds-pending').textContent = pendSnap.size;
                $('ds-chats').textContent = chatsSnap.size;
                const badge = $('adm-pending-badge');
                if (badge) {
                    if (pendSnap.size > 0) {
                        badge.textContent = pendSnap.size;
                        badge.classList.remove('hidden')
                    } else badge.classList.add('hidden')
                }
                const recentSnap = await db.collection('posts').orderBy('createdAt', 'desc').limit(ADM_DASH_PAGE_SIZE).get();
                if (recentSnap.empty) {
                    el.innerHTML = '<div class="empty" style="padding:32px 0"><div class="empty-icon"><i class="fas fa-inbox"></i></div><p>No posts yet</p></div>';
                    admDashHasMore = false;
                    return;
                }
                let html = '<div id="adm-dash-list">';
                recentSnap.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    html += _admDashItemHTML(d.id, p);
                });
                html += '</div>';
                admDashLastDoc = recentSnap.docs[recentSnap.docs.length - 1];
                admDashHasMore = recentSnap.docs.length === ADM_DASH_PAGE_SIZE;
                html += `<div id="adm-dash-loadmore-wrap" style="padding:18px;text-align:center">${admDashHasMore?'<button class="btn btn-outline" id="adm-dash-loadmore-btn" onclick="admLoadMoreDashboard()"><i class="fas fa-rotate"></i> Load More</button>':'<div style="font-size:12px;color:var(--t3);font-weight:600">— শেষ —</div>'}</div>`;
                el.innerHTML = html;
            } catch (e) {
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`;
                console.error(e)
            }
        }

        async function admLoadMoreDashboard() {
            if (admDashLoadingMore || !admDashHasMore || !admDashLastDoc) return;
            admDashLoadingMore = true;
            const wrap = $('adm-dash-loadmore-wrap');
            if (wrap) wrap.innerHTML = '<div class="spin spin-sm" style="margin:0 auto"></div>';
            try {
                const snap = await db.collection('posts').orderBy('createdAt', 'desc').startAfter(admDashLastDoc).limit(ADM_DASH_PAGE_SIZE).get();
                const list = $('adm-dash-list');
                let html = '';
                snap.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    html += _admDashItemHTML(d.id, p);
                });
                if (list) list.insertAdjacentHTML('beforeend', html);
                admDashLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : admDashLastDoc;
                admDashHasMore = snap.docs.length === ADM_DASH_PAGE_SIZE;
                if (wrap) wrap.innerHTML = admDashHasMore ? '<button class="btn btn-outline" id="adm-dash-loadmore-btn" onclick="admLoadMoreDashboard()"><i class="fas fa-rotate"></i> Load More</button>' : '<div style="font-size:12px;color:var(--t3);font-weight:600">— শেষ —</div>';
            } catch (e) {
                if (wrap) wrap.innerHTML = `<div style="color:var(--danger);font-size:12px">Failed to load more</div>`;
            } finally {
                admDashLoadingMore = false;
            }
        }

        /* ── POSTS ── */
        function admSetPostTab(btn) {
            btn.closest('.adm-tab-row').querySelectorAll('.adm-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            admPostTab = btn.dataset.pt;
            admLoadPosts()
        }

        let admPostsLastDoc = null,
            admPostsHasMore = true,
            admPostsLoadingMore = false;
        const ADM_POSTS_PAGE_SIZE = 20;

        function _admPostRowHTML(d, p) {
            const img = p.images && p.images[0] ? p.images[0] : '';
            const chipCls = {
                approved: 'chip-ok',
                pending: 'chip-pend',
                rejected: 'chip-rej'
            } [p.status] || 'chip-pend';
            return `<div class="adm-post-row-wrap">
            <div class="adm-post-row" onclick="admReviewPost('${d}')" style="cursor:pointer">
              ${img?`<img src="${img}" class="adm-post-thumb" onerror="this.onerror=null;this.src=makeAvatar('?')" loading="lazy">`:`<div class="adm-post-thumb"><i class="fas fa-image" style="font-size:22px;color:var(--t3)"></i></div>`}
              <div class="adm-post-row-body">
                <div class="adm-post-row-title c2">${escapeHTML(p.title||'Untitled')}</div>
                <div class="adm-post-row-meta">
                  <span style="font-weight:700;color:var(--t2)" data-uid="${escapeHTML(p.authorId||'')}" data-uname="1">${escapeHTML(p.authorName||'Unknown')}</span>
                  · ${escapeHTML(p.category||'—')} · ${timeAgo(p.createdAt)}
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="chip ${chipCls}"><i class="fas fa-circle" style="font-size:7px"></i> ${p.status}</span>
                  ${p.pendingEdit?'<span class="chip chip-edit"><i class="fas fa-pen"></i> Edit Pending</span>':''}
                  ${p.featuredInSlider?'<span class="chip" style="background:rgba(109, 74, 255,.12);color:var(--accent)"><i class="fas fa-images"></i> In Slider</span>':''}
                  <span style="font-size:11px;color:var(--t3);font-weight:600"><i class="fas fa-eye"></i> ${p.views||0}
                  <i class="fas fa-heart" style="margin-left:6px;color:var(--danger)"></i> ${p.likes||0}
                  <i class="fas fa-download" style="margin-left:6px;color:var(--accent)"></i> ${p.downloads||0}</span>
                </div>
              </div>
            </div>
            <div class="adm-post-actions">
              <button class="btn btn-sm" style="background:var(--accent-light);color:var(--accent);border:1.5px solid rgba(109, 74, 255,.2)" onclick="event.stopPropagation();admReviewPost('${d}')"><i class="fas fa-magnifying-glass"></i> Review</button>
              ${p.status==='pending'?`
                <button class="btn btn-sm bmh62-viewauth" onclick="event.stopPropagation();admViewAuthorProfile('${escapeHTML(p.authorId||'')}')"><i class="fas fa-user"></i> View Author Profile</button>
                <button class="btn btn-success btn-sm" onclick="event.stopPropagation();admApprovePost('${d}')"><i class="fas fa-check"></i> Approve</button>
                <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();admRejectPost('${d}')"><i class="fas fa-times"></i> Reject</button>
              `:''}
              ${p.pendingEdit?`
                <button class="btn btn-sm" style="background:var(--accent-light);color:var(--accent);border:1.5px solid rgba(109, 74, 255,.2)" onclick="event.stopPropagation();admApproveEdit('${d}')"><i class="fas fa-check-double"></i> Approve Edit</button>
                <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();admRejectEdit('${d}')"><i class="fas fa-times"></i> Reject Edit</button>
              `:''}
              <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();admOpenPostEdit('${d}')"><i class="fas fa-edit"></i> Edit</button>
              <button class="btn btn-sm" style="background:var(--danger-light);color:var(--danger);border:1.5px solid rgba(220,38,38,.2)" onclick="event.stopPropagation();admDeletePost('${d}')"><i class="fas fa-trash"></i></button>
            </div>
          </div>`;
        }

        function _admPostsBaseQuery() {
            if (admPostTab === 'pending') return db.collection('posts').where('status', '==', 'pending').orderBy('createdAt', 'desc');
            if (admPostTab === 'approved') return db.collection('posts').where('status', '==', 'approved').orderBy('createdAt', 'desc');
            if (admPostTab === 'pending_edit') return db.collection('posts').where('pendingEdit', '!=', null);
            return db.collection('posts').orderBy('createdAt', 'desc');
        }

        async function admLoadPosts() {
            const el = $('posts-content');
            el.innerHTML = skeletonListHTML(6);
            admPostsLastDoc = null;
            admPostsHasMore = true;
            admPostsCache = {};
            try {
                const snap = await _admPostsBaseQuery().limit(ADM_POSTS_PAGE_SIZE).get();
                if (snap.empty) {
                    el.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-inbox"></i></div><h3>Nothing here</h3><p>No posts in this category</p></div>';
                    admPostsHasMore = false;
                    return
                }
                let html = '<div id="adm-posts-list">';
                snap.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    admPostsCache[d.id] = p;
                    html += _admPostRowHTML(d.id, p);
                });
                html += '</div>';
                admPostsLastDoc = snap.docs[snap.docs.length - 1];
                admPostsHasMore = snap.docs.length === ADM_POSTS_PAGE_SIZE;
                html += `<div id="adm-posts-loadmore-wrap" style="padding:18px;text-align:center">${admPostsHasMore?'<button class="btn btn-outline" id="adm-posts-loadmore-btn" onclick="admLoadMorePosts()"><i class="fas fa-rotate"></i> Load More</button>':'<div style="font-size:12px;color:var(--t3);font-weight:600">— শেষ —</div>'}</div>`;
                el.innerHTML = html
            } catch (e) {
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`;
                console.error(e)
            }
        }

        async function admLoadMorePosts() {
            if (admPostsLoadingMore || !admPostsHasMore || !admPostsLastDoc) return;
            admPostsLoadingMore = true;
            const wrap = $('adm-posts-loadmore-wrap');
            if (wrap) wrap.innerHTML = '<div class="spin spin-sm" style="margin:0 auto"></div>';
            try {
                const snap = await _admPostsBaseQuery().startAfter(admPostsLastDoc).limit(ADM_POSTS_PAGE_SIZE).get();
                const list = $('adm-posts-list');
                let html = '';
                snap.forEach(d => {
                    const p = {
                        id: d.id,
                        ...d.data()
                    };
                    admPostsCache[d.id] = p;
                    html += _admPostRowHTML(d.id, p);
                });
                if (list) list.insertAdjacentHTML('beforeend', html);
                admPostsLastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : admPostsLastDoc;
                admPostsHasMore = snap.docs.length === ADM_POSTS_PAGE_SIZE;
                if (wrap) wrap.innerHTML = admPostsHasMore ? '<button class="btn btn-outline" id="adm-posts-loadmore-btn" onclick="admLoadMorePosts()"><i class="fas fa-rotate"></i> Load More</button>' : '<div style="font-size:12px;color:var(--t3);font-weight:600">— শেষ —</div>';
            } catch (e) {
                if (wrap) wrap.innerHTML = `<div style="color:var(--danger);font-size:12px">Failed to load more</div>`;
            } finally {
                admPostsLoadingMore = false;
            }
        }



        /* অ্যাডমিন রিভিউ: ছবি/লিংক কেটে বাদ দেওয়ার স্টেট (আগে ডিফাইন করা ছিল না) */
        let admReviewImagesState = [];
        let admReviewLinksState = [];

        function admRenderReviewGallery() {
            const wrap = document.getElementById('adm-review-gallery-wrap');
            if (!wrap) return;
            if (!admReviewImagesState.length) {
                wrap.innerHTML = '<div class="adm-review-noimg">No images provided</div>';
                return;
            }
            wrap.innerHTML = '<div class="adm-review-gallery">' + admReviewImagesState.map((im, i) =>
                `<div class="pm-img-wrap ${im.removed ? 'removed' : ''}" style="position:relative;display:inline-block">
                    <img src="${im.url}" onerror="onImgError(this)" style="${im.removed ? 'opacity:.35;filter:grayscale(1)' : ''}">
                    <button class="pm-link-x" onclick="toggleReviewImageRemove(${i})" title="${im.removed ? 'Restore' : 'Cut this image'}"><i class="fas ${im.removed ? 'fa-undo' : 'fa-times'}"></i></button>
                </div>`).join('') + '</div>';
        }

        /* অ্যাপ্রুভের আগে কেটে ফেলা ছবি/লিংক পোস্ট থেকে সরানো — কিছু কাটা না হলে কিছুই করে না */
        async function admApplyReviewTrim(id) {
            try {
                const upd = {};
                if (admReviewImagesState.some(x => x.removed)) upd.images = admReviewImagesState.filter(x => !x.removed).map(x => x.url);
                if (admReviewLinksState.some(x => x.removed)) upd.downloadLinks = admReviewLinksState.filter(x => !x.removed).map(x => ({
                    platform: x.platform,
                    url: x.url
                }));
                if (Object.keys(upd).length) await db.collection('posts').doc(id).update(upd);
            } catch (e) {
                console.error('Trim apply failed', e);
            } finally {
                admReviewImagesState = [];
                admReviewLinksState = [];
            }
        }

        function toggleReviewImageRemove(i) {
            admReviewImagesState[i].removed = !admReviewImagesState[i].removed;
            admRenderReviewGallery();
        }

        function admRenderReviewLinks() {
            const wrap = document.getElementById('adm-review-links-wrap');
            if (!wrap) return;
            if (!admReviewLinksState.length) {
                wrap.innerHTML = `<div class="adm-review-noimg"><i class="fas fa-link-slash"></i> No download links provided</div>`;
                return;
            }
            wrap.innerHTML = admReviewLinksState.map((l, i) => {
                const pi = getPlatformInfo(l.platform);
                return `<div class="pm-link-row ${l.removed?'removed':''}">
            <div class="adm-review-link-info" style="flex:1;min-width:0">
              <i class="${pi.icon}" style="color:${pi.color}"></i>
              <span class="c1">${escapeHTML(l.url)}</span>
            </div>
            <button class="btn btn-sm" style="background:var(--accent-light);color:var(--accent);border:1.5px solid rgba(109, 74, 255,.2);flex-shrink:0" onclick="window.open('${l.url.replace(/'/g,"\\'")}','_blank','noopener')"><i class="fas fa-arrow-up-right-from-square"></i></button>
            <button class="pm-link-x" onclick="toggleReviewLinkRemove(${i})" title="${l.removed?'Restore':'Cut this link'}"><i class="fas ${l.removed?'fa-undo':'fa-times'}"></i></button>
          </div>`
            }).join('');
        }

        function toggleReviewLinkRemove(i) {
            admReviewLinksState[i].removed = !admReviewLinksState[i].removed;
            admRenderReviewLinks();
        }
        async function admReviewPost(pid) {
            try {
                const doc = await db.collection('posts').doc(pid).get();
                if (!doc.exists) {
                    showToast('Post not found!', 'error');
                    return;
                }
                const p = {
                    id: doc.id,
                    ...doc.data()
                };

                // 🌟 কিওয়ার্ড / ট্যাগ রেন্ডারিং জেনারেটর
                let reviewKeywordsHTML = '';
                if (p.keywords && p.keywords.length > 0) {
                    reviewKeywordsHTML = `
            <div style="margin: 12px 18px 0;">
                <div style="font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;margin-bottom:6px;font-family:var(--fd)">Keywords / Tags</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                        p.keywords.map(kw => `<span style="font-size:11px;font-weight:700;padding:3px 10px;background:var(--accent-light);color:var(--accent);border-radius:8px;font-family:var(--fd);">#${escapeHTML(kw)}</span>`).join('') +
                        `</div>
            </div>`;
                }

                // ইমেইজ লোড
                let imgsHtml = '<div class="adm-review-noimg">কোনো ছবি নেই</div>';
                if (p.images && p.images.length) {
                    imgsHtml = `<div class="adm-review-gallery">` + p.images.map(url => `<img src="${url}" onclick="openLightbox('${url}')" onerror="onImgError(this)">`).join('') + `</div>`;
                }

                // ডাউনলোড লিংক লোড
                let linksHtml = '';
                if (p.downloadLinks && p.downloadLinks.length) {
                    linksHtml = `<div style="padding:16px 18px">
                <div style="font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;margin-bottom:8px;font-family:var(--fd)">Download Links</div>
                <div class="adm-review-links">` + p.downloadLinks.map(l => {
                        const pi = getPlatformInfo(l.platform);
                        return `<div class="adm-review-link-row">
                        <div class="adm-review-link-info"><i class="${pi.icon}" style="color:${pi.color}"></i><span>${escapeHTML(l.url)}</span></div>
                        <a href="${l.url}" target="_blank" class="btn btn-ghost btn-sm" style="padding:5px 12px">Test</a>
                    </div>`;
                    }).join('') + `</div></div>`;
                }

                // ফাইল পাসওয়ার্ড রিড করা
                const filePass = await resolveFilePassword(p);

                // রিভিউ মোডালের কন্টেন্ট এবং অ্যাকশন বাটন সেট করা
                const contentEl = $('adm-review-content');
                const actionsEl = $('adm-review-actions');

                if (contentEl) {
                    contentEl.innerHTML = `
                ${imgsHtml}
                <div style="padding:16px 18px">
                    <div class="post-cat-pill" style="margin-bottom:6px">${escapeHTML(p.category)}</div>
                    <div style="font-size:18px;font-weight:900;color:var(--t1);font-family:var(--fd);margin-bottom:8px">${escapeHTML(p.title)}</div>
                    <div style="font-size:13px;color:var(--t3);margin-bottom:12px">Author ID: <strong>${escapeHTML(p.authorId)}</strong> (${timeAgo(p.createdAt)})</div>
                    <button type="button" class="btn btn-full bmh62-viewauth bmh62-viewauth-lg" onclick="admViewAuthorProfile('${escapeHTML(p.authorId||'')}')"><i class="fas fa-user"></i> View Author Profile</button>
                    
                    <!-- 🌟 কিওয়ার্ড প্যানেল এখানে রেন্ডার হচ্ছে -->
                    ${reviewKeywordsHTML}

                    <div class="desc-box" style="margin-top:12px">
                        <div class="desc-box-label">Description</div>
                        <div class="desc-text">${escapeHTML(postDesc(p))}</div>
                    </div>
                    ${filePass ? `<div style="margin-top:12px;padding:12px 14px;background:var(--bg2);border-radius:12px;font-size:13.5px"><strong>File Password:</strong> <code style="color:var(--accent);font-weight:bold">${escapeHTML(filePass)}</code></div>` : ''}
                </div>
                ${linksHtml}
            `;
                }

                if (actionsEl) {
                    actionsEl.innerHTML = `
                <button class="btn btn-danger" style="flex:1" onclick="admRejectPostModal('${pid}')"><i class="fas fa-times"></i> Reject</button>
                <button class="btn btn-success" style="flex:1" onclick="admApprovePost('${pid}')"><i class="fas fa-check"></i> Approve</button>
            `;
                }

                // মোডাল পপআপ ওপেন করা
                const modal = $('adm-review-modal');
                if (modal) modal.classList.remove('hidden');

                window._currentReviewPostId = pid;

            } catch (e) {
                console.error('Review load error:', e);
                showToast('রিভিউ লোড করতে সমস্যা হয়েছে', 'error');
            }
        }

        async function admReviewAction(action) {
            const id = admReviewPostId;
            if (!id) return;
            admCloseReviewModal();
            if (action === 'approve') {
                await admApplyReviewTrim(id);
                await admApprovePost(id);
            } else if (action === 'reject') await admRejectPost(id);
            else if (action === 'approveEdit') await admApproveEdit(id);
            else if (action === 'rejectEdit') await admRejectEdit(id);
        }


        function admCloseReviewModal() {
            $('adm-review-modal').classList.add('hidden');
            admReviewPostId = null;
        }

        async function admApprovePost(id) {
            try {
                await db.collection('posts').doc(id).update({
                    status: 'approved',
                    approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    approvedBy: currentUser.uid
                });
                const doc = await db.collection('posts').doc(id).get();
                if (doc.exists && doc.data().authorId) {
                    await db.collection('notifications').add({
                        userId: doc.data().authorId,
                        title: '🎉 Post Approved!',
                        message: `Your post "${doc.data().title||'your post'}" has been approved and is now live!`,
                        read: false,
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                        sentBy: currentUser.uid
                    }).catch(() => {})
                }
                showToast('Post approved ✅', 'success');
                admLoadPosts();
                admLoadPendingBadge()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        /* V6.2: rejecting always goes through the category + reason dialog (bmhOpenRejectDialog); the old one-click reject is gone */
        async function admRejectPost(id) {
            if (typeof bmhOpenRejectDialog === 'function') return bmhOpenRejectDialog(id);
            showToast('Rejection dialog is unavailable', 'error');
        }

        async function admApproveEdit(id) {
            try {
                const doc = await db.collection('posts').doc(id).get();
                if (!doc.exists) return;
                const edit = doc.data().pendingEdit;
                if (!edit) {
                    showToast('No pending edit found', 'warn');
                    return
                }
                const newDesc = postDesc(edit);
                await db.collection('posts').doc(id).update({
                    title: edit.title || '',
                    category: edit.category || '',
                    description: newDesc,
                    desc: newDesc,
                    keywords: edit.keywords || [],
                    promoLink: edit.promoLink || '',
                    fileSize: edit.fileSize || '',
                    filePasswordEnc: edit.filePasswordEnc || null,
                    filePassword: '',
                    downloadLinks: edit.downloadLinks || [],
                    images: edit.images || [],
                    pendingEdit: firebase.firestore.FieldValue.delete(),
                    status: 'approved',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showToast('Edit approved ✅', 'success');
                admLoadPosts()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        async function admRejectEdit(id) {
            try {
                await db.collection('posts').doc(id).update({
                    pendingEdit: firebase.firestore.FieldValue.delete()
                });
                showToast('Edit rejected', 'warn');
                admLoadPosts()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        async function admDeletePost(id) {
            const ok = await confirmDialog('Delete Post', 'Delete this post permanently? This cannot be undone.');
            if (!ok) return;
            try {
                await db.collection('posts').doc(id).delete();
                bmhAudit('post.delete', 'post', id, '');
                showToast('Post deleted', 'success');
                admLoadPosts();
                admLoadPendingBadge()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        /* ═══════════════════════════════════
           ADMIN: REPORTS (feature 6)
        ═══════════════════════════════════ */
        let admReportTab = 'pending';

        function admSetReportTab(btn) {
            btn.closest('.adm-tab-row').querySelectorAll('.adm-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            admReportTab = btn.dataset.rt;
            admLoadReports()
        }

        async function admLoadReports() {
            const el = $('reports-content');
            if (!el) return;
            el.innerHTML = skeletonListHTML(6);
            try {
                let q = db.collection('reports').orderBy('createdAt', 'desc');
                if (admReportTab === 'pending') q = q.where('status', '==', 'pending');
                else if (admReportTab === 'resolved') q = q.where('status', '==', 'resolved');
                const snap = await q.limit(100).get();
                if (snap.empty) {
                    el.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-flag"></i></div><h3>No reports</h3><p>No reports found for this filter.</p></div>';
                    return
                }
                let html = '';
                snap.forEach(d => {
                    const r = {
                        id: d.id,
                        ...d.data()
                    };
                    const resolved = r.status === 'resolved';
                    const isUserReport = r.type === 'user';
                    html += `<div class="adm-report-row" onclick="admOpenReportDetail('${d.id}')">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="chip ${resolved?'chip-resolved':'chip-report'}"><i class="fas ${resolved?'fa-check':'fa-flag'}"></i> ${resolved?'Resolved':'Pending'}</span>
              ${isUserReport?'<span class="chip" style="background:var(--danger-light);color:var(--danger)"><i class="fas fa-user-slash"></i> User Report</span>':''}
              <span style="font-size:12px;color:var(--t3);font-weight:600">${timeAgo(r.createdAt)}</span>
            </div>
            <div style="font-size:14px;font-weight:800;color:var(--t1);font-family:var(--fd)" class="c1">${isUserReport?escapeHTML(r.reportedUserName||'Unknown user'):escapeHTML(r.postTitle||'(Untitled post)')}</div>
            <div style="font-size:12.5px;color:var(--t2);font-weight:600">Reason: ${escapeHTML(r.reason||'—')}</div>
            ${r.details?`<div style="font-size:12px;color:var(--t3)" class="c2">${escapeHTML(r.details)}</div>`:''}
            <div style="font-size:11.5px;color:var(--t3);font-weight:500">Reported by ${escapeHTML(r.reporterName||'Unknown')}</div>
            ${!isUserReport ? (r.postId ? `<div style="font-size:11.5px;color:var(--t3);font-weight:500">Post ID: <code>${escapeHTML(String(r.postId).slice(0,14))}${String(r.postId).length>14?'…':''}</code>${r.postAuthorName?' · Post author: '+escapeHTML(r.postAuthorName):''}</div>` : `<div style="font-size:11.5px;color:var(--t3);font-weight:500">Legacy report — no post reference</div>`) : ''}
          </div>`
                });
                el.innerHTML = html
            } catch (e) {
                console.error(e);
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`
            }
        }

        async function admOpenReportDetail(reportId) {
            try {
                const doc = await db.collection('reports').doc(reportId).get();
                if (!doc.exists) return;
                const r = doc.data();
                window._bmhLastReport = {
                    id: reportId,
                    ...r
                };
                const isUserReport = r.type === 'user';
                admReviewPostId = r.postId;
                admReviewReportedUserId = r.reportedUserId || null;
                $('adm-review-content').innerHTML = `<div style="padding:18px">
          <div style="font-size:15px;font-weight:800;color:var(--t1);font-family:var(--fd);margin-bottom:6px">${isUserReport?'👤 '+escapeHTML(r.reportedUserName||'Unknown user'):escapeHTML(r.postTitle||'(Untitled post)')}</div>
          <div style="font-size:13px;color:var(--t2);margin-bottom:4px"><strong>Reason:</strong> ${escapeHTML(r.reason||'—')}</div>
          ${r.details?`<div style="font-size:13px;color:var(--t2);margin-bottom:4px"><strong>Details:</strong> ${escapeHTML(r.details)}</div>`:''}
          <div style="font-size:12px;color:var(--t3);margin-top:8px">Reported by ${escapeHTML(r.reporterName||'Unknown')} · ${timeAgo(r.createdAt)}</div>
          <div style="font-size:12px;color:var(--t3);margin-top:4px">Status: ${r.status}</div>
        </div>`;
                $('adm-review-actions').innerHTML = `
          <button class="btn btn-ghost" style="flex:1" onclick="admCloseReviewModal()"><i class="fas fa-times"></i> Close</button>
          ${r.status!=='resolved'?`<button class="btn btn-outline" style="flex:1" onclick="admResolveReport('${reportId}')"><i class="fas fa-check"></i> Mark Resolved</button>`:''}
          ${isUserReport?`<button class="btn btn-danger" style="flex:1" onclick="admCloseReviewModal();viewUser('${r.reportedUserId}')"><i class="fas fa-user"></i> View Profile</button>`:`<button class="btn btn-danger" style="flex:1" onclick="admDeleteReportedPost('${reportId}','${r.postId}')"><i class="fas fa-trash"></i> Delete Post</button>`}
        `;
                $('adm-review-modal').classList.remove('hidden');
            } catch (e) {
                showToast('Failed to load report', 'error')
            }
        }

        async function admResolveReport(reportId) {
            try {
                await db.collection('reports').doc(reportId).update({
                    status: 'resolved',
                    resolvedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    resolvedBy: currentUser.uid
                });
                showToast('Report marked as resolved ✅', 'success');
                admCloseReviewModal();
                admLoadReports();
                admLoadPendingBadge()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        async function admDeleteReportedPost(reportId, postId) {
            const ok = await confirmDialog('Delete Post', 'Delete the reported post permanently? This cannot be undone.');
            if (!ok) return;
            try {
                if (postId) await db.collection('posts').doc(postId).delete().catch(() => {});
                await db.collection('reports').doc(reportId).update({
                    status: 'resolved',
                    resolvedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    resolvedBy: currentUser.uid,
                    actionTaken: 'post_deleted'
                });
                showToast('Post deleted and report resolved', 'success');
                admCloseReviewModal();
                admLoadReports();
                admLoadPendingBadge()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        /* ═══════════════════════════════════
           BROKEN IMAGE SCANNER (admin)
        ═══════════════════════════════════ */
        let imgScanResults = []; // { postId, title, authorId, authorName, category, images, brokenUrls, reviewUrls }
        let imgScanRunning = false;

        function admLoadImgScanView() {
            // শুধু UI প্রস্তুত রাখা হচ্ছে — স্ক্যান বাটনে চাপ দিলে তবেই আসল স্ক্যান শুরু হবে
            if (imgScanResults.length && !imgScanRunning) admRenderImgScanResults();
        }

        /* ধাপ ১: <img> onload/onerror দিয়ে সত্যিকারের নেটওয়ার্ক-লেভেল ব্যর্থতা যাচাই করা —
           এটা ১০০% নির্ভরযোগ্য এবং CORS-এর উপর নির্ভর করে না। রঙ/ক্যানভাস-ভিত্তিক অনুমান
           বাদ দেওয়া হয়েছে কারণ বাস স্কিন/লিভারিতে প্রায়ই সলিড নীল রঙ থাকে যা ভুলভাবে
           "ব্রোকেন" হিসেবে ধরা পড়ছিল। */
        function checkImageLoad(url) {
            return new Promise(resolve => {
                const img = new Image();
                let settled = false;
                const finish = (status) => {
                    if (settled) return;
                    settled = true;
                    resolve(status);
                };
                const timer = setTimeout(() => finish('ok'), 15000); // টাইমআউট হলে সন্দেহের সুযোগ না দিয়ে 'ok' ধরা হয়
                img.onload = () => {
                    clearTimeout(timer);
                    finish('ok');
                };
                img.onerror = () => {
                    clearTimeout(timer);
                    finish('broken'); // সত্যিকারের ৪০৪/নেটওয়ার্ক এরর — নিশ্চিত
                };
                img.src = url;
            });
        }

        /* ধাপ ২: সফলভাবে লোড হওয়া ছবিগুলোর বাইট-সাইজ বের করার চেষ্টা করা (best-effort, CORS ব্লক
           থাকলে null রিটার্ন করবে, তখন সেটাকে নিরাপদে 'ok' ধরে নেওয়া হবে) */
        async function fetchByteSize(url) {
            try {
                const res = await fetch(url, {
                    method: 'GET',
                    cache: 'no-store'
                });
                if (!res.ok) return null;
                const lenHeader = res.headers.get('content-length');
                if (lenHeader) return parseInt(lenHeader);
                const blob = await res.blob();
                return blob.size;
            } catch (e) {
                return null; // CORS বা নেটওয়ার্ক লেয়ারে আটকে গেছে — নিশ্চিতভাবে বলা যাচ্ছে না
            }
        }

        /* একসাথে সীমিত সংখ্যক কাজ চালানোর হেল্পার (নেটওয়ার্ক ওভারলোড এড়াতে) */
        async function runWithConcurrency(items, limit, worker) {
            const results = new Array(items.length);
            let idx = 0;

            async function next() {
                while (idx < items.length) {
                    const cur = idx++;
                    results[cur] = await worker(items[cur], cur);
                }
            }
            const runners = Array.from({
                length: Math.min(limit, items.length)
            }, next);
            await Promise.all(runners);
            return results;
        }

        async function admStartImageScan() {
            if (imgScanRunning) return;
            imgScanRunning = true;
            imgScanResults = [];
            const startBtn = $('imgscan-start-btn');
            if (startBtn) {
                startBtn.disabled = true;
                startBtn.innerHTML = '<div class="spin spin-sm" style="display:inline-block"></div> Scanning…';
            }
            $('imgscan-summary').style.display = 'none';
            $('imgscan-results').innerHTML = '';
            $('imgscan-progress-wrap').style.display = 'block';
            $('imgscan-progress-fill').style.width = '0%';
            $('imgscan-progress-label').textContent = 'Loading posts…';

            try {
                const snap = await db.collection('posts').get();
                const posts = [];
                snap.forEach(d => posts.push({
                    id: d.id,
                    ...d.data()
                }));

                // সব ছবিকে একটা ফ্ল্যাট লিস্টে জড়ো করা হচ্ছে (পোস্ট রেফারেন্স সহ)
                const allImgs = [];
                posts.forEach(p => (p.images || []).forEach(url => allImgs.push({
                    postId: p.id,
                    url
                })));
                const totalImgs = allImgs.length;
                let checkedImgs = 0;
                const updateProgress = (label) => {
                    const pct = totalImgs ? Math.round((checkedImgs / totalImgs) * 100) : 100;
                    const fillEl = $('imgscan-progress-fill');
                    const lblEl = $('imgscan-progress-label');
                    if (fillEl) fillEl.style.width = Math.min(pct, 100) + '%';
                    if (lblEl) lblEl.textContent = label;
                };

                // ── ধাপ ১: নেটওয়ার্ক-লেভেল ব্রোকেন চেক (নির্ভরযোগ্য) ──
                $('imgscan-progress-label').textContent = 'Checking network status…';
                const loadResults = await runWithConcurrency(allImgs, 6, async (item) => {
                    const st = await checkImageLoad(item.url);
                    checkedImgs++;
                    updateProgress(`Checked ${checkedImgs}/${totalImgs} images (network)…`);
                    return {
                        ...item,
                        st
                    };
                });

                const confirmedBroken = loadResults.filter(r => r.st === 'broken');
                const loadedOk = loadResults.filter(r => r.st === 'ok');

                // ── ধাপ ২: সফলভাবে লোড হওয়া ছবিগুলোর মধ্যে ডুপ্লিকেট বাইট-সাইজ ফিঙ্গারপ্রিন্ট যাচাই ──
                // (ImgBB-এর "not found" প্লেসহোল্ডার সবসময় একই ফাইল, তাই একাধিক আলাদা পোস্টে
                //  হুবহু একই বাইট-সাইজ থাকলে সেটা প্রকৃত ছবি হওয়ার সম্ভাবনা প্রায় নেই)
                checkedImgs = 0;
                const sizeResults = await runWithConcurrency(loadedOk, 4, async (item) => {
                    const size = await fetchByteSize(item.url);
                    checkedImgs++;
                    updateProgress(`Verifying ${checkedImgs}/${loadedOk.length} images (integrity)…`);
                    return {
                        ...item,
                        size
                    };
                });

                const sizeBuckets = {};
                sizeResults.forEach(r => {
                    if (r.size == null) return;
                    (sizeBuckets[r.size] = sizeBuckets[r.size] || []).push(r);
                });
                const duplicateBroken = [];
                Object.values(sizeBuckets).forEach(bucket => {
                    if (bucket.length >= 3 && bucket[0].size < 300000) {
                        duplicateBroken.push(...bucket);
                    }
                });
                const duplicateUrls = new Set(duplicateBroken.map(r => r.url));

                // ── ফলাফল একত্র করা (পোস্ট ধরে ধরে) ──
                const byPost = {};
                confirmedBroken.forEach(r => {
                    (byPost[r.postId] = byPost[r.postId] || {
                        broken: new Set(),
                        review: new Set()
                    }).broken.add(r.url);
                });
                duplicateBroken.forEach(r => {
                    (byPost[r.postId] = byPost[r.postId] || {
                        broken: new Set(),
                        review: new Set()
                    }).broken.add(r.url);
                });
                // যেসব ছবির সাইজ CORS-এর কারণে যাচাই করা যায়নি সেগুলো নিরাপদে 'ok' ধরে নেওয়া হচ্ছে —
                // শুধুমাত্র নেটওয়ার্ক-এরর বা ডুপ্লিকেট-ফিঙ্গারপ্রিন্ট প্রমাণিত হলেই 'broken' দেখানো হবে।

                let brokenCount = 0;
                const postsScanned = posts.length;
                imgScanResults = [];
                posts.forEach(p => {
                    const info = byPost[p.id];
                    if (!info || !info.broken.size) return;
                    imgScanResults.push({
                        postId: p.id,
                        title: p.title || 'Untitled',
                        authorId: p.authorId || '',
                        authorName: p.authorName || 'Unknown',
                        category: p.category || '',
                        images: p.images || [],
                        brokenUrls: Array.from(info.broken),
                        reviewUrls: []
                    });
                    brokenCount += info.broken.size;
                });

                $('imgscan-progress-wrap').style.display = 'none';
                $('imgscan-summary').style.display = 'flex';
                $('imgscan-summary').innerHTML = `
          <div class="imgscan-summary-pill"><span class="n">${postsScanned}</span><span class="l">Posts Scanned</span></div>
          <div class="imgscan-summary-pill"><span class="n" style="color:var(--danger)">${brokenCount}</span><span class="l">Broken Images</span></div>
          <div class="imgscan-summary-pill"><span class="n">${totalImgs}</span><span class="l">Total Images</span></div>
        `;
                admRenderImgScanResults();
                showToast(`Scan complete: ${brokenCount} confirmed broken image(s) found`, brokenCount ? 'warn' : 'success');
            } catch (e) {
                console.error(e);
                $('imgscan-progress-wrap').style.display = 'none';
                showToast('Scan failed: ' + e.message, 'error');
            } finally {
                imgScanRunning = false;
                if (startBtn) {
                    startBtn.disabled = false;
                    startBtn.innerHTML = '<i class="fas fa-magnifying-glass"></i> Re-scan All Posts';
                }
            }
        }


        function admRenderImgScanResults() {
            const el = $('imgscan-results');
            if (!el) return;
            if (!imgScanResults.length) {
                el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-circle-check"></i></div><h3>No issues found</h3><p>All post images look healthy! 🎉</p></div>`;
                return;
            }
            el.innerHTML = imgScanResults.map(r => {
                const thumbUrl = r.images.find(u => !r.brokenUrls.includes(u)) || '';
                const thumbHTML = thumbUrl ? `<img src="${thumbUrl}" onerror="this.style.display='none'">` : `<i class="fas fa-image"></i>`;
                const badges = [];
                if (r.brokenUrls.length) badges.push(`<span class="chip chip-report"><i class="fas fa-triangle-exclamation"></i> ${r.brokenUrls.length} broken</span>`);
                if (r.reviewUrls.length) badges.push(`<span class="chip" style="background:rgba(217,119,6,.12);color:#d97706"><i class="fas fa-eye"></i> ${r.reviewUrls.length} review</span>`);
                return `<div class="imgscan-result-card" id="imgscan-card-${r.postId}">
          <div class="imgscan-thumb">${thumbHTML}</div>
          <div class="imgscan-body">
            <div style="font-size:13.5px;font-weight:800;color:var(--t1);font-family:var(--fd)" class="c1">${escapeHTML(r.title)}</div>
            <div style="font-size:11.5px;color:var(--t3);font-weight:600;margin-top:2px">By ${escapeHTML(r.authorName)} · ${escapeHTML(r.category)}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${badges.join('')}</div>
            <div class="imgscan-actions">
              <button class="imgscan-action-btn primary" onclick="admOpenPostEdit('${r.postId}')"><i class="fas fa-scissors"></i> Trim Images</button>
              <button class="imgscan-action-btn warn" onclick="admNotifyReupload('${r.postId}','${r.authorId}','${bmhJsArg(r.title)}')"><i class="fas fa-paper-plane"></i> Ask Reupload</button>
              <button class="imgscan-action-btn" onclick="admReportBrokenImages('${r.postId}','${bmhJsArg(r.title)}',${r.brokenUrls.length+r.reviewUrls.length})"><i class="fas fa-flag"></i> Report</button>
              <button class="imgscan-action-btn danger" onclick="admDeletePostFromScan('${r.postId}')"><i class="fas fa-trash"></i> Delete Post</button>
            </div>
          </div>
        </div>`
            }).join('');
        }

        async function admDeletePostFromScan(postId) {
            const ok = await confirmDialog('Delete Post', 'Delete this post permanently? This cannot be undone.');
            if (!ok) return;
            try {
                await db.collection('posts').doc(postId).delete();
                bmhAudit('post.delete', 'post', postId, 'image scan');
                imgScanResults = imgScanResults.filter(x => x.postId !== postId);
                admRenderImgScanResults();
                showToast('Post deleted', 'success');
                admLoadPendingBadge()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        async function admNotifyReupload(postId, authorId, title) {
            if (!authorId) {
                showToast('Author not found for this post', 'error');
                return;
            }
            try {
                await db.collection('notifications').add({
                    userId: authorId,
                    title: '⚠️ Please Re-upload Your Images',
                    message: `আপনার "${title}" পোস্টের কিছু ছবি ImgBB থেকে মুছে গেছে বা লোড হচ্ছে না। দয়া করে ছবিগুলো আবার আপলোড করুন।`,
                    read: false,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    type: 'reupload_request',
                    postId,
                    sentBy: currentUser.uid
                });
                showToast('Re-upload request sent to author ✅', 'success');
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        async function admReportBrokenImages(postId, title, count) {
            try {
                await db.collection('reports').add({
                    postId,
                    postTitle: title,
                    reporterId: currentUser.uid,
                    reporterName: 'System (Image Scanner)',
                    reason: 'Broken image (auto-detected)',
                    details: `${count} image(s) appear broken or missing from ImgBB.`,
                    status: 'pending',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showToast('Added to Reports for tracking 🚩', 'success');
                admLoadPendingBadge();
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        let pmImagesState = [];
        let pmLinksState = [];

        function admRenderPmImages() {
            const el = $('pm-images-list');
            if (!el) return;
            if (!pmImagesState.length) {
                el.innerHTML = `<div class="adm-review-noimg" style="margin:0">No images uploaded</div>`;
                return;
            }
            el.innerHTML = pmImagesState.map((im, i) => `<div class="pm-img-thumb ${im.removed?'removed':''}"><img src="${im.url}" onerror="onImgError(this)" loading="lazy"><div class="pm-img-x" onclick="togglePmImageRemove(${i})" title="${im.removed?'Restore':'Cut this image'}"><i class="fas ${im.removed?'fa-undo':'fa-times'}"></i></div></div>`).join('');
        }

        function togglePmImageRemove(i) {
            pmImagesState[i].removed = !pmImagesState[i].removed;
            admRenderPmImages();
        }

        function admRenderPmLinks() {
            const el = $('pm-links-list');
            if (!el) return;
            if (!pmLinksState.length) {
                el.innerHTML = `<div class="adm-review-noimg" style="margin:0">No download links</div>`;
                return;
            }
            el.innerHTML = pmLinksState.map((l, i) => {
                const pi = getPlatformInfo(l.platform);
                return `<div class="pm-link-row ${l.removed?'removed':''}">
            <div class="pm-link-info"><i class="${pi.icon}" style="color:${pi.color};margin-right:6px"></i>${escapeHTML(l.url)}</div>
            <button class="pm-link-x" onclick="togglePmLinkRemove(${i})" title="${l.removed?'Restore':'Cut this link'}"><i class="fas ${l.removed?'fa-undo':'fa-times'}"></i></button>
          </div>`
            }).join('');
        }

        function togglePmLinkRemove(i) {
            pmLinksState[i].removed = !pmLinksState[i].removed;
            admRenderPmLinks();
        }

        async function admOpenPostEdit(id) {
            try {
                const doc = await db.collection('posts').doc(id).get();
                if (!doc.exists) {
                    showToast('Post not found', 'error');
                    return
                }
                const p = {
                    id: doc.id,
                    ...doc.data()
                };
                $('pm-post-id').value = id;
                $('pm-title').value = p.title || '';
                $('pm-cat').value = p.category || 'Skins';
                $('pm-desc').value = postDesc(p);
                $('pm-status').value = p.status || 'pending';

                pmImagesState = (p.images || []).map(url => ({
                    url,
                    removed: false
                }));
                admRenderPmImages();

                let links = [];
                if (p.downloadLinks && p.downloadLinks.length) {
                    links = p.downloadLinks.map(l => ({
                        url: l.url,
                        platform: l.platform
                    }));
                } else if (p.downloadLink) {
                    links = [{
                        url: p.downloadLink,
                        platform: ''
                    }];
                }
                pmLinksState = links.map(l => ({
                    ...l,
                    removed: false
                }));
                admRenderPmLinks();

                if (p.pendingEdit) {
                    const diff = $('pm-diff-content');
                    diff.innerHTML = `
            <div class="adm-diff-box">
              <div style="font-size:12px;font-weight:800;color:var(--t3);margin-bottom:8px;font-family:var(--fd)">TITLE</div>
              <div><span class="adm-diff-old">${escapeHTML(p.title||'')}</span> → <span class="adm-diff-new">${escapeHTML(p.pendingEdit.title||'')}</span></div>
              <div style="font-size:12px;font-weight:800;color:var(--t3);margin:10px 0 6px;font-family:var(--fd)">DESCRIPTION (first 200 chars)</div>
              <div style="font-size:12.5px"><span class="adm-diff-old">${escapeHTML((p.description||'').substring(0,200))}</span></div>
              <div style="font-size:12.5px;margin-top:5px"><span class="adm-diff-new">${escapeHTML(postDesc(p.pendingEdit).substring(0,200))}</span></div>
            </div>
            <div style="display:flex;gap:8px;margin-top:10px">
              <button class="btn btn-success btn-sm" style="flex:1" onclick="admApproveEdit('${id}');admClosePostModal()"><i class="fas fa-check"></i> Approve Edit</button>
              <button class="btn btn-ghost btn-sm" style="flex:1" onclick="admRejectEdit('${id}');admClosePostModal()"><i class="fas fa-times"></i> Reject Edit</button>
            </div>`;
                    $('pm-edit-diff').style.display = 'block'
                } else {
                    $('pm-edit-diff').style.display = 'none'
                }
                $('post-modal').classList.remove('hidden')
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        function admClosePostModal() {
            $('post-modal').classList.add('hidden');
            $('pm-post-id').value = '';
            pmImagesState = [];
            pmLinksState = [];
        }

        async function admSavePostChanges() {
            const id = $('pm-post-id').value;
            if (!id) return;
            setBtnLoading('pm-save', true);
            try {
                const images = pmImagesState.filter(i => !i.removed).map(i => i.url);
                const downloadLinks = pmLinksState.filter(l => !l.removed).map(l => ({
                    url: l.url,
                    platform: l.platform || ''
                }));
                await db.collection('posts').doc(id).update({
                    title: $('pm-title').value.trim(),
                    category: $('pm-cat').value,
                    description: $('pm-desc').value.trim(),
                    status: $('pm-status').value,
                    images,
                    downloadLinks,
                    downloadLink: firebase.firestore.FieldValue.delete(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showToast('Post updated ✅', 'success');
                admClosePostModal();
                admLoadPosts();
                admLoadPendingBadge()

                // ======= টেলিগ্রাম অটো-পোস্টের কোড এখান থেকে শুরু =======
                const postStatus = $('pm-status').value;
                const postTitle = $('pm-title').value.trim();

                if (postStatus === "approved") {
                    let firstImageUrl = "https://i.ibb.co/default-placeholder.png";
                    const firstImgEl = document.querySelector("#pm-images-list img");
                    if (firstImgEl && firstImgEl.src) {
                        firstImageUrl = firstImgEl.src;
                    }

                    const postData = {
                        title: postTitle,
                        image_url: firstImageUrl,
                        link: window.location.origin + "/?mod=" + id
                    };

                    fetch("https://webhostbot-2.onrender.com/api/auto-post", {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify(postData)
                        })
                        .then(response => response.json())
                        .then(data => console.log("Telegram Auto Post:", data))
                        .catch(error => console.error("Auto Post Error:", error));
                }
                // ======= টেলিগ্রাম অটো-পোস্টের কোড এখানে শেষ =======


            } catch (e) {
                showToast(e.message, 'error')
            } finally {
                setBtnLoading('pm-save', false, '<i class="fas fa-save"></i> Save')
            }
        }

        /* ── USERS ── */
        async function admLoadUsersView() {
            if (admAllUsersFetched && admAllUsersCache.length) {
                admRenderUserList(admAllUsersCache);
                return
            }
            const el = $('users-content');
            el.innerHTML = skeletonListHTML(6);
            try {
                const snap = await db.collection('users').orderBy('name').get();
                admAllUsersCache = [];
                snap.forEach(d => admAllUsersCache.push({
                    id: d.id,
                    ...d.data()
                }));
                admAllUsersFetched = true;
                $('user-count').textContent = `${admAllUsersCache.length} users`;
                admRenderUserList(admAllUsersCache)
            } catch (e) {
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`
            }
        }

        function admFilterAndSortUsers() {
            const q = $('user-search-inp').value.toLowerCase().trim();
            const sortType = $('adm-user-sort').value;

            // ফিল্টার
            let filtered = q ? admAllUsersCache.filter(u =>
                (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)
            ) : [...admAllUsersCache];

            // সর্টিং (সাজানো)
            filtered.sort((a, b) => {
                if (sortType === 'name-asc') {
                    return (a.name || '').localeCompare(b.name || '');
                } else if (sortType === 'role') {
                    if (a.role === b.role) return 0;
                    return a.role === 'admin' ? -1 : 1;
                } else if (sortType === 'date-asc') {
                    const tA = a.joinDate?.seconds || 0;
                    const tB = b.joinDate?.seconds || 0;
                    return tA - tB;
                } else {
                    const tA = a.joinDate?.seconds || 0;
                    const tB = b.joinDate?.seconds || 0;
                    return tB - tA;
                }
            });

            $('user-count').textContent = `${filtered.length} users`;
            admRenderUserList(filtered);
        }


        function admRenderUserList(users) {
            const el = $('users-content');
            if (!users.length) {
                el.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-users-slash"></i></div><h3>No users found</h3></div>';
                return
            }
            let html = '';
            users.forEach(u => {
                const av = u.photoURL || makeAvatar(u.name);
                const banned = u.banned === true;
                html += `<div class="adm-user-row" onclick="admOpenUserEdit('${u.id}')">
          <img src="${av}" class="avatar" style="width:48px;height:48px;border:2px solid var(--border)" data-name="${escapeHTML(u.name||'')}" onerror="onImgError(this)" loading="lazy">
          <div class="adm-user-info">
            <div class="adm-user-name">
              <span class="adm-user-name-text">${escapeHTML(u.name||'Unknown')}</span>
              ${badgeHTML(getBadge(u.role,u.badge))}
              ${banned?'<span class="chip chip-ban"><i class="fas fa-ban"></i> Banned</span>':''}
            </div>
            <div class="adm-user-meta">${escapeHTML(u.email||'')} · Joined ${fmtDate(u.joinDate)}</div>
          </div>
          <i class="fas fa-chevron-right" style="color:var(--t3);font-size:12px;flex-shrink:0"></i>
        </div>`
            });
            el.innerHTML = html
        }

        let selectedBanHours = 0; // 0 = permanent

        function admOpenUserEdit(uid) {
            const u = admAllUsersCache.find(x => x.id === uid);
            if (!u) return;
            admEditUserId = uid;
            document.getElementById('user-modal-uid').value = uid;
            const av = u.photoURL || makeAvatar(u.name);
            $('user-modal-photo').src = av;
            $('user-modal-photo').dataset.name = u.name || '';
            $('user-modal-name').textContent = u.name || 'Unknown';
            $('user-modal-email').textContent = u.email || '';
            $('user-modal-name-inp').value = u.name || '';
            $('user-modal-role').value = u.role || 'user';
            $('user-modal-badge').value = u.badge || 'newbie';
            const tog = $('user-modal-ban-toggle');
            const isBanned = u.banned === true;
            tog.classList.toggle('on', isBanned);
            $('ban-duration-wrap').style.display = isBanned ? 'block' : 'none';
            if ($('user-modal-ban-reason')) $('user-modal-ban-reason').value = isBanned ? (u.banReason || '') : '';
            selectedBanHours = 0;
            document.querySelectorAll('.ban-dur-btn').forEach(b => b.classList.toggle('active', b.dataset.h === '0'));
            $('user-modal').classList.remove('hidden')
        }

        function admCloseUserModal() {
            $('user-modal').classList.add('hidden');
            admEditUserId = null
        }

        function admToggleBanToggle() {
            const on = $('user-modal-ban-toggle').classList.toggle('on');
            $('ban-duration-wrap').style.display = on ? 'block' : 'none';
        }

        function selectBanDuration(el) {
            document.querySelectorAll('.ban-dur-btn').forEach(b => b.classList.remove('active'));
            el.classList.add('active');
            selectedBanHours = parseInt(el.dataset.h) || 0;
        }
        async function admSaveUserChanges() {
            if (!admEditUserId) return;
            setBtnLoading('user-modal-save', true);
            try {
                // আগের ডেটা চেক করার জন্য
                const oldUser = admAllUsersCache.find(x => x.id === admEditUserId);
                const name = $('user-modal-name-inp').value.trim();
                const role = $('user-modal-role').value;
                const badge = $('user-modal-badge').value;
                const banned = $('user-modal-ban-toggle').classList.contains('on');
                const banUntil = banned ? (selectedBanHours > 0 ? firebase.firestore.Timestamp.fromMillis(Date.now() + selectedBanHours * 3600000) : null) : null;
                const banReason = banned ? bmhSanitizeBanReason($('user-modal-ban-reason') ? $('user-modal-ban-reason').value : '') : null;

                if (!name) {
                    showToast('Please enter a name', 'warn');
                    setBtnLoading('user-modal-save', false, '<i class="fas fa-save"></i> Save Changes');
                    return;
                }

                // কী কী পরিবর্তন হলো তা ডিটেক্ট করা
                const nameChanged = oldUser && oldUser.name !== name;
                const roleChanged = oldUser && oldUser.role !== role;
                const badgeChanged = oldUser && oldUser.badge !== badge;
                const gotUnbanned = oldUser && (oldUser.banned === true && !banned);
                const gotBanned = oldUser && (!oldUser.banned && banned);

                if (gotBanned) {
                    const okBan = await confirmDialog('Ban user', 'Ban ' + name + (selectedBanHours > 0 ? ' for ' + selectedBanHours + ' hours' : ' permanently') + '? They will lose access immediately.');
                    if (!okBan) {
                        setBtnLoading('user-modal-save', false, '<i class="fas fa-save"></i> Save Changes');
                        return;
                    }
                }

                // ১. ইউজারের প্রোফাইল আপডেট করা (নাম সহ)
                await db.collection('users').doc(admEditUserId).update({
                    name,
                    role,
                    badge,
                    banned,
                    banUntil,
                    banReason
                });

                // ডিভাইস-লেভেল ব্যান — একই ডিভাইস থেকে নতুন আইডি খোলা ঠেকাতে
                if (oldUser && oldUser.deviceId) {
                    if (gotBanned) {
                        await db.collection('bannedDevices').doc(oldUser.deviceId).set({
                            bannedUserId: admEditUserId,
                            banUntil,
                            bannedAt: firebase.firestore.FieldValue.serverTimestamp()
                        }).catch(() => {});
                    } else if (gotUnbanned) {
                        await db.collection('bannedDevices').doc(oldUser.deviceId).delete().catch(() => {});
                    }
                }

                // ২. ইউজারের পুরনো সব পোস্টে নতুন ব্যাচ ও নাম আপডেট করা
                const bInfo = getBadge(role, badge);
                const postsSnap = await db.collection('posts').where('authorId', '==', admEditUserId).get();

                if (!postsSnap.empty) {
                    const batch = db.batch();
                    postsSnap.forEach(doc => {
                        const upd = {
                            authorBadgeLabel: bInfo.label,
                            authorBadgeClass: bInfo.cls,
                            authorBadgeIcon: bInfo.icon
                        };
                        if (nameChanged) upd.authorName = name;
                        batch.update(doc.ref, upd);
                    });
                    await batch.commit();
                }

                // ৩. লোকাল ক্যাশ আপডেট করা
                const idx = admAllUsersCache.findIndex(x => x.id === admEditUserId);
                if (idx > -1) admAllUsersCache[idx] = {
                    ...admAllUsersCache[idx],
                    name,
                    role,
                    badge,
                    banned,
                    banUntil,
                    banReason
                };

                const now = firebase.firestore.FieldValue.serverTimestamp();

                if (gotBanned) bmhAudit('user.ban', 'user', admEditUserId, (selectedBanHours > 0 ? selectedBanHours + 'h' : 'permanent') + (banReason ? '; ' + banReason : ''));
                else if (gotUnbanned) bmhAudit('user.unban', 'user', admEditUserId, '');

                // ৪. স্পেশাল পপ-আপ নোটিফিকেশন পাঠানো
                if (gotBanned) {
                    const durText = selectedBanHours > 0 ? `${selectedBanHours} ঘণ্টার জন্য` : 'স্থায়ীভাবে';
                    await db.collection('notifications').add({
                        userId: admEditUserId,
                        title: '⚠️ Account Suspended',
                        message: `আপনার অ্যাকাউন্ট ${durText} সাসপেন্ড করা হয়েছে। বিস্তারিত জানতে সাপোর্টের সাথে যোগাযোগ করুন।`,
                        read: false,
                        createdAt: now,
                        sentBy: currentUser.uid,
                        isPopup: true
                    }).catch(() => {});
                } else if (gotUnbanned) {
                    await db.collection('notifications').add({
                        userId: admEditUserId,
                        title: '🎉 Account Restored!',
                        message: 'আপনার অ্যাকাউন্ট আনব্যান করা হয়েছে। আপনাকে আবার স্বাগতম!',
                        read: false,
                        createdAt: now,
                        sentBy: currentUser.uid,
                        isPopup: true
                    }).catch(() => {});
                }

                if (roleChanged || badgeChanged) {
                    await db.collection('notifications').add({
                        userId: admEditUserId,
                        title: '🎖️ Promotion!',
                        message: `অভিনন্দন! আপনাকে ${bInfo.label} ব্যাচ দেওয়া হয়েছে।`,
                        read: false,
                        createdAt: now,
                        sentBy: currentUser.uid,
                        isPopup: true
                    }).catch(() => {});
                }

                if (nameChanged) {
                    await db.collection('notifications').add({
                        userId: admEditUserId,
                        title: '✏️ Profile Name Updated',
                        message: `An admin has updated your display name to "${name}".`,
                        read: false,
                        createdAt: now,
                        sentBy: currentUser.uid
                    }).catch(() => {});
                }

                showToast('User updated ✅', 'success');
                admCloseUserModal();
                admRenderUserList(admAllUsersCache);
            } catch (e) {
                showToast(e.message, 'error');
            } finally {
                setBtnLoading('user-modal-save', false, '<i class="fas fa-save"></i> Save Changes');
            }
        }

        /* ── NOTIFICATIONS ── */
        function admSetNotifTarget(type, btn) {
            admNotifTarget = type;
            admNotifTargetUserId = null;
            admNotifTargetUserName = '';
            document.querySelectorAll('.adm-notif-target-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            $('notif-user-picker').style.display = type === 'user' ? 'block' : 'none';
            $('notif-selected').style.display = 'none';
            $('notif-search-inp').value = '';
            $('notif-user-results').innerHTML = ''
        }

        function admSearchNotifUser(q) {
            const lq = q.toLowerCase().trim();
            if (!lq) {
                $('notif-user-results').innerHTML = '';
                return
            }
            if (!admAllUsersFetched) {
                admLoadUsersView().then(() => admSearchNotifUser(q));
                return
            }
            const filtered = admAllUsersCache.filter(u => (u.name || '').toLowerCase().includes(lq) || (u.email || '').toLowerCase().includes(lq)).slice(0, 10);
            if (!filtered.length) {
                $('notif-user-results').innerHTML = '<div style="padding:12px;font-size:13px;color:var(--t3)">No users found</div>';
                return
            }
            let html = '';
            filtered.forEach(u => {
                const safeN = (u.name || '').replace(/'/g, "\\'");
                const safeE = (u.email || '').replace(/'/g, "\\'");
                html += `<div onclick="admSelectNotifUser('${u.id}','${safeN}','${safeE}')"
          style="display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;border-bottom:1px solid var(--border);transition:background .15s"
          onmouseenter="this.style.background='var(--bg2)'" onmouseleave="this.style.background=''">
          <img src="${u.photoURL||makeAvatar(u.name)}" class="avatar" style="width:36px;height:36px" data-name="${escapeHTML(u.name||'')}" onerror="onImgError(this)">
          <div><div style="font-size:13px;font-weight:700;color:var(--t1)">${escapeHTML(u.name||'Unknown')}</div><div style="font-size:11.5px;color:var(--t3)">${escapeHTML(u.email||'')}</div></div>
        </div>`
            });
            $('notif-user-results').innerHTML = html
        }

        function admSelectNotifUser(uid, name, email) {
            admNotifTargetUserId = uid;
            admNotifTargetUserName = name;
            $('notif-search-inp').value = name;
            $('notif-user-results').innerHTML = '';
            const sel = $('notif-selected');
            sel.style.display = 'block';
            sel.innerHTML = `<i class="fas fa-check-circle"></i> Sending to: <strong>${escapeHTML(name)}</strong> (${escapeHTML(email)})`
        }

        async function admSendNotification() {
            const title = $('notif-title').value.trim();
            const msg = $('notif-msg').value.trim();
            const btnText = $('notif-btn-text').value.trim();
            const btnLink = $('notif-btn-link').value.trim();

            if (!title) {
                showToast('Please enter a notification title', 'warn');
                return
            }
            if (!msg) {
                showToast('Please enter a message', 'warn');
                return
            }
            if (admNotifTarget === 'user' && !admNotifTargetUserId) {
                showToast('Please select a user first', 'warn');
                return
            }
            setBtnLoading('notif-send-btn', true);
            try {
                const now = firebase.firestore.FieldValue.serverTimestamp();
                if (admNotifTarget === 'all') {
                    if (!admAllUsersFetched) await admLoadUsersView();
                    const batch = db.batch();
                    admAllUsersCache.forEach(u => {
                        const ref = db.collection('notifications').doc();
                        batch.set(ref, {
                            userId: u.id,
                            title,
                            message: msg,
                            read: false,
                            createdAt: now,
                            sentBy: currentUser.uid,
                            target: 'all',
                            btnText,
                            btnLink
                        })
                    });
                    await batch.commit();
                    try {
                        await db.collection('publicNotices').doc('marquee').set({
                            title,
                            message: msg,
                            btnText,
                            btnLink,
                            createdAt: now,
                            sentBy: currentUser.uid
                        });
                        _marqueeAt = 0;
                    } catch (e) {
                        console.info('publicNotices/marquee not written (check Firestore rules):', e && e.code);
                    }
                    showToast(`✅ Sent to ${admAllUsersCache.length} users`, 'success')
                } else {
                    await db.collection('notifications').add({
                        userId: admNotifTargetUserId,
                        title,
                        message: msg,
                        read: false,
                        createdAt: now,
                        sentBy: currentUser.uid,
                        target: 'specific',
                        btnText,
                        btnLink
                    });
                    showToast(`✅ Sent to ${admNotifTargetUserName}`, 'success')
                }
                $('notif-title').value = '';
                $('notif-msg').value = '';
                $('notif-btn-text').value = '';
                $('notif-btn-link').value = '';
                admNotifTargetUserId = null;
                admNotifTargetUserName = '';
                admSetNotifTarget('all', $('notif-all-btn'));
                admLoadNotifHistory()
            } catch (e) {
                showToast(e.message, 'error');
                console.error(e)
            } finally {
                setBtnLoading('notif-send-btn', false, '<i class="fas fa-paper-plane"></i> Send Notification')
            }
        }

        async function admLoadNotifHistory() {
            const el = $('notif-history');
            el.innerHTML = skeletonListHTML(5);
            try {
                const snap = await db.collection('notifications').orderBy('createdAt', 'desc').limit(20).get();
                if (snap.empty) {
                    el.innerHTML = '<div style="text-align:center;padding:28px;color:var(--t3);font-size:13.5px">No notifications sent yet</div>';
                    return
                }
                let html = '';
                snap.forEach(d => {
                    const n = d.data();
                    const targetLabel = n.target === 'all' ? '📢 Everyone' : n.userId;
                    html += `<div class="card" style="margin-bottom:8px;padding:14px;border-left:3px solid var(--accent)">
            <div style="font-size:14px;font-weight:800;color:var(--t1);font-family:var(--fd)">${escapeHTML(n.title)}</div>
            <div style="font-size:13px;color:var(--t2);margin-top:5px;line-height:1.55">${escapeHTML(n.message)}</div>
            <div style="font-size:11.5px;color:var(--t3);margin-top:8px;font-weight:600;display:flex;align-items:center;gap:8px">
              <span>To: ${escapeHTML(targetLabel)}</span>
              <span>·</span><span>${timeAgo(n.createdAt)}</span>
            </div>
          </div>`
                });
                el.innerHTML = html
            } catch (e) {
                el.innerHTML = `<div style="padding:16px;color:var(--danger);font-size:13px">${escapeHTML(e.message)}</div>`
            }
        }

        /* ── MESSAGES MONITOR ── */
        async function admLoadAllChats() {
            const el = $('msg-content');
            el.innerHTML = loadingHTML('Loading conversations…');
            try {
                const snap = await db.collection('chats').orderBy('updatedAt', 'desc').limit(60).get();
                if (snap.empty) {
                    el.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-comment-slash"></i></div><h3>No conversations yet</h3></div>';
                    return
                }
                const allUids = new Set();
                const chats = [];
                snap.forEach(d => {
                    const data = {
                        id: d.id,
                        ...d.data()
                    };
                    chats.push(data);
                    (data.participants || []).forEach(uid => allUids.add(uid))
                });
                const userMap = {};
                const uidArr = [...allUids];
                for (let i = 0; i < uidArr.length; i += 10) {
                    const chunk = uidArr.slice(i, i + 10);
                    if (!chunk.length) break;
                    try {
                        const us = await db.collection('users').where(firebase.firestore.FieldPath.documentId(), 'in', chunk).get();
                        us.forEach(d => userMap[d.id] = {
                            id: d.id,
                            ...d.data()
                        })
                    } catch (_) {}
                }
                let html = '';
                chats.forEach(chat => {
                    const names = (chat.participants || []).map(uid => userMap[uid]?.name || uid.substring(0, 8) + '…');
                    const preview = (chat.lastMessage || '').substring(0, 80) || 'No messages';
                    const lastSender = chat.lastSenderId ? userMap[chat.lastSenderId]?.name || 'User' : '';
                    const safeTitle = names.join(' ↔ ').replace(/'/g, "\\'");
                    html += `<div class="adm-chat-row" onclick="admViewChat('${chat.id}','${safeTitle}')">
            <div class="adm-chat-icon"><i class="fas fa-comment-dots"></i></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:13.5px;font-weight:700;color:var(--t1);font-family:var(--fd)">${escapeHTML(names.join(' ↔ '))}</div>
              <div style="font-size:12px;color:var(--t3);margin-top:2px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">
                ${lastSender?`<strong>${escapeHTML(lastSender)}:</strong> `:''}${escapeHTML(preview)}
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-size:11px;color:var(--t3);font-weight:600">${timeAgo(chat.updatedAt)}</div>
            </div>
          </div>`
                });
                el.innerHTML = html
            } catch (e) {
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`;
                console.error(e)
            }
        }

        async function admViewChat(chatId, title) {
            admChatModalId = chatId;
            $('chat-modal-title').textContent = title;
            $('chat-modal-sub').textContent = 'Admin view — all messages visible';
            $('chat-modal').classList.remove('hidden');
            const el = $('chat-modal-messages');
            el.innerHTML = loadingHTML();
            try {
                const snap = await db.collection('chats').doc(chatId).collection('messages').orderBy('createdAt', 'asc').limit(100).get();
                if (snap.empty) {
                    el.innerHTML = '<div style="text-align:center;padding:28px;color:var(--t3);font-size:13px">No messages yet</div>';
                    return
                }
                el.innerHTML = '';
                snap.forEach(d => {
                    const m = {
                        id: d.id,
                        ...d.data()
                    };
                    const wrap = document.createElement('div');
                    wrap.style.display = 'flex';
                    wrap.style.flexDirection = 'column';
                    const bub = document.createElement('div');
                    bub.className = 'adm-msg-bubble them';
                    const imgPart = m.imageUrl ? `<img src="${escapeHTML(m.imageUrl)}" style="max-width:180px;border-radius:10px;display:block;margin-top:4px" onerror="onImgError(this)">` : '';
                    bub.innerHTML = `<div style="font-size:11px;font-weight:800;color:var(--accent);margin-bottom:4px;font-family:var(--fd)">${escapeHTML(m.senderName||'User')}</div>${escapeHTML(m.text||'')}${imgPart}`;
                    const time = document.createElement('div');
                    time.className = 'adm-msg-time';
                    time.textContent = timeAgo(m.createdAt);
                    wrap.appendChild(bub);
                    wrap.appendChild(time);
                    el.appendChild(wrap)
                });
                el.scrollTop = el.scrollHeight
            } catch (e) {
                el.innerHTML = `<div style="padding:16px;color:var(--danger);font-size:13px">${escapeHTML(e.message)}</div>`
            }
        }

        function admCloseChatModal() {
            $('chat-modal').classList.add('hidden');
            admChatModalId = null
        }

        async function admDeleteChatFromModal() {
            if (!admChatModalId) return;
            const ok = await confirmDialog('Delete Conversation', 'Permanently delete this entire conversation? This cannot be undone.');
            if (!ok) return;
            try {
                const msgs = await db.collection('chats').doc(admChatModalId).collection('messages').get();
                const batch = db.batch();
                msgs.forEach(d => batch.delete(d.ref));
                batch.delete(db.collection('chats').doc(admChatModalId));
                await batch.commit();
                showToast('Conversation deleted', 'success');
                admCloseChatModal();
                admLoadAllChats()
            } catch (e) {
                showToast(e.message, 'error')
            }
        }

        /* ═══════════════════════════════════
           LIVE SUPPORT — ADMIN SIDE (feature 1)
        ═══════════════════════════════════ */
        let admLsCurrentUid = null,
            unsubAdmLsSession = null,
            unsubAdmLsMessages = null,
            admLsMsgCache = [];

        async function admLoadLiveSupportSessions() {
            const el = $('ls-admin-content');
            el.innerHTML = loadingHTML();
            try {
                const snap = await db.collection('liveSupport').orderBy('updatedAt', 'desc').limit(60).get();
                if (snap.empty) {
                    el.innerHTML = `<div class="empty"><div class="empty-icon"><i class="fas fa-headset"></i></div><h3>No Live Support requests</h3><p>Sessions will appear here when users need help.</p></div>`;
                    return;
                }
                const rows = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                }));
                // এখন যাদের মানুষ এজেন্ট লাগবে (waiting_for_admin) সবার আগে, তারপর active, তারপর AI নিজেই সামলাচ্ছে, তারপর বন্ধ
                const order = {
                    waiting_for_admin: 0,
                    waiting: 0, // legacy
                    active: 1,
                    active_ai: 2,
                    closed: 3,
                    resolved: 3
                };
                rows.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
                let html = '';
                rows.forEach(s => {
                    const av = s.userPhoto || makeAvatar(s.userName || 'U');
                    const statusChip = (s.status === 'waiting_for_admin' || s.status === 'waiting') ?
                        `<span class="chip" style="background:var(--danger-light);color:var(--danger)"><i class="fas fa-circle" style="font-size:6px"></i> Needs Admin</span>` :
                        s.status === 'active' ?
                        `<span class="chip" style="background:rgba(5,150,105,.12);color:var(--success)"><i class="fas fa-circle" style="font-size:6px"></i> Active</span>` :
                        s.status === 'active_ai' ?
                        `<span class="chip" style="background:rgba(109,74,255,.14);color:#6d4aff"><i class="fas fa-robot" style="font-size:9px"></i> AI Handling</span>` :
                        s.status === 'resolved' ?
                        `<span class="chip" style="background:var(--bg2);color:var(--t3)">Resolved</span>` :
                        `<span class="chip" style="background:var(--bg2);color:var(--t3)">Closed</span>`;
                    const unreadDot = s.unreadForAdmin ? `<span class="ls-row-unread-dot"></span>` : '';
                    html += `<div class="adm-report-row" onclick="admOpenLiveSupportChat('${s.id}','${escapeHTML(s.userName||'User').replace(/'/g,"\\'")}')" style="display:flex;align-items:center;gap:12px;position:relative">
            ${unreadDot}
            <img src="${av}" class="avatar" style="width:44px;height:44px;flex-shrink:0" data-uid="${escapeHTML(s.id||'')}" data-name="${escapeHTML(s.userName||'')}" onerror="onImgError(this)">
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
                <div style="font-size:14px;font-weight:${s.unreadForAdmin?'900':'800'};color:var(--t1);font-family:var(--fd)" class="c1" data-uid="${escapeHTML(s.id||'')}" data-uname="1">${escapeHTML(s.userName||'User')}</div>
                ${statusChip}
              </div>
              <div style="font-size:11.5px;color:var(--t3);font-weight:500">${timeAgo(s.updatedAt)}</div>
            </div>
          </div>`
                });
                el.innerHTML = html;
            } catch (e) {
                el.innerHTML = `<div class="empty"><p style="color:var(--danger)">${escapeHTML(e.message)}</p></div>`
            }
        }

        function _updateLsAdminBadge(count) {
            const badge = $('ls-admin-badge');
            if (!badge) return;
            if (count > 0) {
                badge.textContent = count;
                badge.classList.remove('hidden');
            } else {
                badge.classList.add('hidden');
            }
        }

        function admOpenLiveSupportChat(uid, userName) {
            admLsCurrentUid = uid;
            $('ls-admin-modal-title').textContent = userName || 'User';
            $('ls-admin-modal-sub').textContent = 'Loading…';
            $('ls-admin-modal-messages').innerHTML = loadingHTML();
            $('livesupport-admin-modal').classList.remove('hidden');

            if (unsubAdmLsSession) unsubAdmLsSession();
            unsubAdmLsSession = db.collection('liveSupport').doc(uid).onSnapshot(doc => {
                if (!doc.exists) return;
                const s = doc.data();
                $('ls-admin-modal-sub').textContent =
                    (s.status === 'waiting_for_admin' || s.status === 'waiting') ? 'Waiting for an admin' :
                    s.status === 'active_ai' ? 'AI is handling this chat' :
                    s.status === 'active' ? `Active${s.claimedByName?' · '+s.claimedByName:''}` :
                    s.status === 'resolved' ? 'Resolved by AI' : 'Closed';
                $('ls-admin-end-btn').style.display = (s.status === 'closed' || s.status === 'resolved') ? 'none' : 'flex';
                // Mark seen by admin
                if (s.unreadForAdmin) doc.ref.update({
                    unreadForAdmin: false
                }).catch(() => {});
            }, () => {});

            if (unsubAdmLsMessages) unsubAdmLsMessages();
            unsubAdmLsMessages = db.collection('liveSupport').doc(uid).collection('messages').orderBy('createdAt', 'asc').limit(200).onSnapshot(snap => {
                admLsMsgCache = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data()
                }));
                _renderAdmLsMessages();
            }, () => {
                if (typeof bmhLsError === 'function') bmhLsError();
            });
        }

        function _renderAdmLsMessages() {
            const el = $('ls-admin-modal-messages');
            if (!el) return;
            el.innerHTML = '';
            admLsMsgCache.forEach(m => {
                const isAdminMsg = m.senderRole === 'admin';
                const isAiMsg = m.senderRole === 'ai';
                const imgPart = m.imageUrl ? `<img src="${escapeHTML(m.imageUrl)}" style="max-width:180px;border-radius:10px;display:block;margin-top:4px" onerror="onImgError(this)">` : '';
                const wrap = document.createElement('div');
                wrap.style.display = 'flex';
                wrap.style.flexDirection = 'column';
                wrap.style.alignItems = isAdminMsg ? 'flex-end' : 'flex-start';
                const bub = document.createElement('div');
                bub.className = `adm-msg-bubble ${isAdminMsg?'me':'them'}`;
                if (isAiMsg) bub.style.background = 'linear-gradient(135deg, rgba(109,74,255,.12), rgba(6,182,212,.10))';
                bub.innerHTML = `${!isAdminMsg?`<div style="font-size:11px;font-weight:800;color:${isAiMsg?'#6d4aff':'var(--accent)'};margin-bottom:4px;font-family:var(--fd)">${isAiMsg?'<i class=\"fas fa-robot\"></i> '+escapeHTML(m.senderName||AI_ASSISTANT_NAME):escapeHTML(m.senderName||'User')}</div>`:''}${escapeHTML(m.text||'')}${imgPart}`;
                const time = document.createElement('div');
                time.className = 'adm-msg-time';
                time.textContent = timeAgo(m.createdAt);
                wrap.appendChild(bub);
                wrap.appendChild(time);
                el.appendChild(wrap)
            });
            el.scrollTop = el.scrollHeight;
        }

        async function admSendLiveSupportMsg() {
            if (!admLsCurrentUid) return;
            const inp = $('ls-admin-inp');
            let text = inp.value.trim();
            if (!text) return;
            text = censorText(text);
            inp.value = '';
            inp.style.height = 'auto';
            try {
                const adminName = userProfile?.name || 'Support';
                const ref = db.collection('liveSupport').doc(admLsCurrentUid);
                await ref.collection('messages').add({
                    senderId: currentUser.uid,
                    senderRole: 'admin',
                    senderType: 'admin',
                    adminName,
                    senderName: adminName,
                    text,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                // ✅ অ্যাডমিন মেসেজ পাঠানোর সাথে সাথেই স্ট্যাটাস 'active' হয়ে যায় — এই মুহূর্তেই
                // AI লিসেনার লুপ থেমে যায় (triggerAiReply-তে স্ট্যাটাস চেক ব্যর্থ হবে)
                await ref.set({
                    status: 'active',
                    statusText: `${adminName} is replying...`,
                    claimedBy: currentUser.uid,
                    claimedByName: adminName,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    unreadForAdmin: false,
                    unreadForUser: true
                }, {
                    merge: true
                });
            } catch (e) {
                showToast('Failed to send: ' + e.message, 'error');
            }
        }

        async function admHandleLiveSupportImageSelect(file) {
            const inp = $('ls-admin-img-inp');
            if (!file || !admLsCurrentUid) {
                if (inp) inp.value = '';
                return;
            }
            if (inp) inp.value = '';
            try {
                const adminName = userProfile?.name || 'Support';
                const url = await uploadToImgBB(file);
                const ref = db.collection('liveSupport').doc(admLsCurrentUid);
                await ref.collection('messages').add({
                    senderId: currentUser.uid,
                    senderRole: 'admin',
                    senderType: 'admin',
                    adminName,
                    senderName: adminName,
                    text: '',
                    imageUrl: url,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                await ref.set({
                    status: 'active',
                    statusText: `${adminName} is replying...`,
                    claimedBy: currentUser.uid,
                    claimedByName: adminName,
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    unreadForAdmin: false,
                    unreadForUser: true
                }, {
                    merge: true
                });
            } catch (e) {
                showToast('Failed to send photo: ' + e.message, 'error');
            }
        }

        async function admEndLiveSupportChat() {
            if (!admLsCurrentUid) return;
            const targetUid = admLsCurrentUid; // capture now — survives even if the modal closes while the confirm dialog is open
            const ok = await confirmDialog('End Conversation', 'End this Live Support conversation? The user will not be able to start a new one until tomorrow.');
            if (!ok) return;
            try {
                await db.collection('liveSupport').doc(targetUid).update({
                    status: 'closed',
                    closedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showToast('Conversation ended', 'success');
                admCloseLiveSupportModal();
                admLoadLiveSupportSessions();
            } catch (e) {
                showToast('Failed: ' + e.message, 'error');
            }
        }

        function admCloseLiveSupportModal() {
            $('livesupport-admin-modal').classList.add('hidden');
            if (unsubAdmLsSession) {
                unsubAdmLsSession();
                unsubAdmLsSession = null
            }
            if (unsubAdmLsMessages) {
                unsubAdmLsMessages();
                unsubAdmLsMessages = null
            }
            admLsCurrentUid = null;
            admLsMsgCache = [];
        }

        /* Live Support admin badge is now driven by startAdminLiveWatcher()
           above (watches the `unreadForAdmin` flag directly, which covers
           both brand-new sessions and follow-up replies from users). */

        /* ═══════════════════════════════════
           INIT
        ═══════════════════════════════════ */
        document.addEventListener('DOMContentLoaded', () => {
            initTheme();
            initFirebase();
            addDownloadLink();
            initScrollTop();
            initReadingProgressBar();
            initKeyboardAwareViews();
            // Ripple on all buttons
            document.querySelectorAll('.btn,.icon-btn,.nav-create-btn').forEach(b => addRipple(b));
            // Keyboard
            document.addEventListener('keydown', e => {
                if (e.key === 'Escape') {
                    closeLightbox();
                    resolveConfirm(false);
                    closeShareSheet();
                    $('new-msg-modal').classList.add('hidden');
                    $('user-modal') && $('user-modal').classList.add('hidden');
                    $('post-modal') && $('post-modal').classList.add('hidden');
                    $('chat-modal') && $('chat-modal').classList.add('hidden');
                    $('chat-options-modal') && $('chat-options-modal').classList.add('hidden');
                    $('msg-action-modal') && $('msg-action-modal').classList.add('hidden');
                    $('msg-edit-modal') && $('msg-edit-modal').classList.add('hidden');
                    $('livesupport-admin-modal') && $('livesupport-admin-modal').classList.add('hidden');
                    $('export-dial-modal') && $('export-dial-modal').classList.add('hidden')
                }
            });
            // Hardware back button (Android) — always re-push state first to prevent exit
            window.addEventListener('popstate', e => {
                history.pushState(null, '', location.href); // keep a state so next back is catchable
                if ($('chat-modal') && !$('chat-modal').classList.contains('hidden')) {
                    admCloseChatModal();
                    return
                }
                if ($('post-modal') && !$('post-modal').classList.contains('hidden')) {
                    admClosePostModal();
                    return
                }
                if ($('user-modal') && !$('user-modal').classList.contains('hidden')) {
                    admCloseUserModal();
                    return
                }
                if ($('livesupport-admin-modal') && !$('livesupport-admin-modal').classList.contains('hidden')) {
                    admCloseLiveSupportModal();
                    return
                }
                if ($('msg-edit-modal') && !$('msg-edit-modal').classList.contains('hidden')) {
                    closeMsgActionModal();
                    return
                }
                if ($('msg-action-modal') && !$('msg-action-modal').classList.contains('hidden')) {
                    closeMsgActionModal();
                    return
                }
                if ($('chat-options-modal') && !$('chat-options-modal').classList.contains('hidden')) {
                    closeChatOptionsSheet();
                    return
                }
                // অ্যাডমিন প্যানেলে থাকলে হার্ডওয়্যার ব্যাক বাটন দিয়ে বের হওয়া যাবে না —
                // শুধুমাত্র "User Panel" বাটনে চাপ দিয়েই বের হতে হবে (switchToUserPanel())
                if ($('admin-view') && $('admin-view').classList.contains('active')) {
                    return
                }
                if (currentChatId) {
                    closeChat();
                    return
                }
                if ($('livesupport-view') && $('livesupport-view').classList.contains('active')) {
                    closeLiveSupport();
                    return
                }
                if (viewHistory.length > 1) {
                    goBack();
                    return
                }
                // Already on home — stay, do nothing
            });
            history.pushState(null, '', location.href);
        });
        /* ═══════════════════════════════════
   ADMIN: DELETE USER ACCOUNT & DATA
═══════════════════════════════════ */
        async function admDeleteUserFromModal() {
            const uid = document.getElementById('user-modal-uid').value;
            if (!uid) {
                showToast('ইউজার আইডি পাওয়া যায়নি!', 'error');
                return;
            }

            // ডিলিট করার আগে কনফার্মেশন নেওয়া — পোস্টগুলো রয়েই যাবে, শুধু অ্যাকাউন্ট ডিলিট হবে
            const isConfirmed = confirm("আপনি কি নিশ্চিত যে এই ইউজারের অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা সম্ভব নয়। (তার আপলোড করা পোস্টগুলো সাইটে অপরিবর্তিত থেকে যাবে — ডিলিট হবে না)");
            if (!isConfirmed) return;

            const deleteBtn = document.getElementById('user-modal-delete-btn');
            const originalText = deleteBtn.innerHTML;
            setBtnLoading('user-modal-delete-btn', true);

            try {
                // ১. ইউজারের পোস্টগুলো ডিলিট করা হয় না — শুধু "authorDeleted" ফ্ল্যাগ বসানো হয়়,
                // পোস্ট কার্ডে আগে থেকে সেভ থাকা authorName/authorPhoto দিয়ে স্বাভাবিকভাবেই দেখাতে থাকবে।
                const postsSnap = await db.collection('posts').where('authorId', '==', uid).get();
                if (!postsSnap.empty) {
                    const batch = db.batch();
                    postsSnap.forEach(doc => {
                        batch.update(doc.ref, {
                            authorDeleted: true,
                            authorDeletedAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    });
                    await batch.commit(); // একসাথে সব পোস্টে ফ্ল্যাগ বসানো (পোস্ট অক্ষত থাকে)
                }

                // ২. লাইভ সাপোর্ট চ্যাট রেকর্ড ডিলিট করা (যদি থাকে)
                await db.collection('liveSupport').doc(uid).delete().catch(() => {});

                // ৩. ফায়ারস্টোর থেকে ইউজারের মেইন প্রোফাইল ডিলিট করা (পোস্ট অক্ষত থাকে)
                await db.collection('users').doc(uid).delete();

                showToast('ইউজারের অ্যাকাউন্ট মুছে ফেলা হয়েছে ✅ (পোস্টগুলো অক্ষত আছে)', 'success');

                admCloseUserModal(); // মডাল বন্ধ করা

                // অ্যাডমিন প্যানেলে ইউজারের লিস্ট রিফ্রেশ করা (আপনার বিদ্যমান ফাংশন)
                if (typeof admFilterAndSortUsers === 'function') {
                    admFilterAndSortUsers();
                }

            } catch (e) {
                console.error("User deletion error: ", e);
                showToast('ইউজার ডিলিট করতে সমস্যা হয়েছে: ' + e.message, 'error');
            } finally {
                setBtnLoading('user-modal-delete-btn', false, '<i class="fas fa-user-times"></i> Delete Account & Data');
                deleteBtn.innerHTML = originalText;
            }
        }
        /* ═══════════════════════════════════
           ADMIN: REVIEW POSTS FIX
        ═══════════════════════════════════ */
        async function admOpenReviewModal(postId) {
            const modal = $('adm-review-modal');
            const content = $('adm-review-content');
            const actions = $('adm-review-actions');
            if (!modal || !content || !actions) return;

            content.innerHTML = loadingHTML('Loading post for review…');
            actions.innerHTML = '';
            modal.classList.remove('hidden');

            try {
                const doc = await db.collection('posts').doc(postId).get();
                if (!doc.exists) {
                    content.innerHTML = `<div class="empty"><h3>Post not found</h3></div>`;
                    return;
                }
                const p = doc.data();
                const imgs = p.images || [];
                const links = p.downloadLinks || [];
                const filePass = await resolveFilePassword(p);

                // 🌟 অ্যাডমিন রিভিউ মোডালের জন্য কিওয়ার্ড ট্যাগ তৈরি
                let reviewKeywordsHTML = '';
                if (p.keywords && p.keywords.length > 0) {
                    reviewKeywordsHTML = `
            <div style="margin: 12px 18px 0;">
                <div style="font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;margin-bottom:6px;font-family:var(--fd)">Keywords / Tags</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                        p.keywords.map(kw => `<span style="font-size:11px;font-weight:700;padding:3px 10px;background:var(--accent-light);color:var(--accent);border-radius:8px;font-family:var(--fd);">#${escapeHTML(kw)}</span>`).join('') +
                        `</div>
            </div>`;
                }

                let galleryHTML = '';
                if (imgs.length > 0) {
                    galleryHTML = `<div class="adm-review-gallery">` + imgs.map(url => `<img src="${url}" onclick="openLightbox('${url}')" onerror="onImgError(this)">`).join('') + `</div>`;
                } else {
                    galleryHTML = `<div class="adm-review-noimg">কোনো ছবি নেই</div>`;
                }

                let linksHTML = '';
                if (links.length > 0) {
                    linksHTML = `<div style="padding:16px 18px">
                <div style="font-size:11px;font-weight:800;color:var(--t3);text-transform:uppercase;margin-bottom:8px;font-family:var(--fd)">Download Links</div>
                <div class="adm-review-links">` + links.map(l => {
                        const pi = getPlatformInfo(l.platform);
                        return `<div class="adm-review-link-row">
                        <div class="adm-review-link-info"><i class="${pi.icon}" style="color:${pi.color}"></i><span>${escapeHTML(l.url)}</span></div>
                        <a href="${l.url}" target="_blank" class="btn btn-ghost btn-sm" style="padding:5px 12px">Test</a>
                    </div>`;
                    }).join('') + `</div></div>`;
                }

                content.innerHTML = `
            ${galleryHTML}
            <div style="padding:16px 18px">
                <div class="post-cat-pill" style="margin-bottom:6px">${escapeHTML(p.category)}</div>
                <div style="font-size:18px;font-weight:900;color:var(--t1);font-family:var(--fd);margin-bottom:8px">${escapeHTML(p.title)}</div>
                <div style="font-size:13px;color:var(--t3);margin-bottom:12px">Author ID: <strong>${escapeHTML(p.authorId)}</strong> (${timeAgo(p.createdAt)})</div>
                    <button type="button" class="btn btn-full bmh62-viewauth bmh62-viewauth-lg" onclick="admViewAuthorProfile('${escapeHTML(p.authorId||'')}')"><i class="fas fa-user"></i> View Author Profile</button>
                
                <!-- 🌟 কিওয়ার্ড প্যানেল এখানে রেন্ডার হচ্ছে -->
                ${reviewKeywordsHTML}

                <div class="desc-box" style="margin-top:12px">
                    <div class="desc-box-label">Description</div>
                    <div class="desc-text">${escapeHTML(postDesc(p))}</div>
                </div>
                ${filePass ? `<div style="margin-top:12px;padding:12px 14px;background:var(--bg2);border-radius:12px;font-size:13.5px"><strong>File Password:</strong> <code style="color:var(--accent);font-weight:bold">${escapeHTML(filePass)}</code></div>` : ''}
            </div>
            ${linksHTML}
        `;

                actions.innerHTML = `
            <button class="btn btn-danger" style="flex:1" onclick="admRejectPostModal('${postId}')"><i class="fas fa-times"></i> Reject</button>
            <button class="btn btn-success" style="flex:1" onclick="admApprovePost('${postId}')"><i class="fas fa-check"></i> Approve</button>
        `;

            } catch (e) {
                content.innerHTML = `<div class="empty"><h3>Error loading post</h3><p>${e.message}</p></div>`;
            }
        }

        function admCloseReviewModal() {
            const modal = document.getElementById('adm-review-modal');
            if (modal) modal.classList.add('hidden');
            const content = document.getElementById('adm-review-content');
            if (content) content.innerHTML = '';
        }

        async function admUpdatePostStatus(pid, status) {
            try {
                await db.collection('posts').doc(pid).update({
                    status: status,
                    reviewedAt: firebase.firestore.FieldValue.serverTimestamp()
                });

                showToast(status === 'approved' ? 'Post Approved ✅' : 'Post Rejected ❌', status === 'approved' ? 'success' : 'warn');
                admCloseReviewModal();

                // লিস্ট রিলোড করা
                if (typeof admSetPostTab === 'function') {
                    const activeTab = document.querySelector('.adm-tab-btn.active[data-pt]');
                    if (activeTab) admSetPostTab(activeTab);
                }
            } catch (e) {
                showToast('Failed to update status', 'error');
            }
        }

        // --- USER FACING ---
        async function loadTutorials() {
            const container = $('tutorial-list-content');
            const iframe = $('tv-iframe');
            if (iframe) iframe.src = ''; // ব্যাক করে আসলে আগের ভিডিও স্টপ হয়ে যাবে

            if (!container) return;

            container.innerHTML = '<div style="text-align: center; margin-top: 50px; color: var(--t3);"><div class="spin spin-sm"></div><p style="margin-top: 10px; font-weight: 600;">Loading tutorials...</p></div>';

            try {
                const snap = await db.collection('tutorials').orderBy('createdAt', 'desc').get();
                if (snap.empty) {
                    container.innerHTML = '<div class="empty"><div class="empty-icon"><i class="fas fa-video-slash"></i></div><h3>No Tutorials Yet</h3><p>Check back later for updates.</p></div>';
                    return;
                }

                let html = '';
                snap.forEach(doc => {
                    const t = doc.data();

                    // লাইন ব্রেক এবং স্পেশাল ক্যারেক্টার ফিক্স করা হলো যাতে onclick ক্র্যাশ না করে
                    let cleanDesc = (t.description || '')
                        .replace(/\\/g, '\\\\')
                        .replace(/'/g, "\\'")
                        .replace(/"/g, '&quot;')
                        .replace(/\n/g, '\\n')
                        .replace(/\r/g, '');

                    let cleanTitle = (t.title || '')
                        .replace(/\\/g, '\\\\')
                        .replace(/'/g, "\\'")
                        .replace(/"/g, '&quot;');

                    html += `
                    <div class="card card-hover" style="margin-bottom:12px; padding:12px; display:flex; gap:12px; align-items:center;" onclick="openTutorialVideo('${doc.id}', '${cleanTitle}', '${t.videoId}', '${cleanDesc}')">
                        <div style="width: 80px; height: 110px; border-radius: 12px; background: #000; flex-shrink: 0; position: relative; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                            <img src="https://img.youtube.com/vi/${t.videoId}/hqdefault.jpg" style="width: 100%; height: 100%; object-fit: cover; opacity: 0.7;">
                            <i class="fas fa-play-circle" style="position: absolute; color: #fff; font-size: 24px; text-shadow: 0 2px 4px rgba(0,0,0,0.5);"></i>
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-size: 14.5px; font-weight: 800; color: var(--t1); font-family: var(--fd); margin-bottom: 6px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${escapeHTML(t.title)}</div>
                            <div style="font-size: 12px; color: var(--t3); font-weight: 600;"><i class="far fa-clock"></i> ${timeAgo(t.createdAt)}</div>
                        </div>
                    </div>`;
                });
                container.innerHTML = html;
            } catch (e) {
                console.error("Tutorial load error:", e);
                container.innerHTML = '<div class="empty"><h3>Error loading tutorials</h3></div>';
            }
        }

        function openTutorialVideo(id, title, videoId, desc) {
            try {
                markTutorialsSeen();
            } catch (_) {} /* the tutorial is really being viewed now */
            if ($('tv-title')) $('tv-title').textContent = title;
            if ($('tv-desc')) $('tv-desc').textContent = desc;

            // ইউটিউবের ভিডিও অটো-প্লে এবং স্কিপ অপশন (controls=0) বন্ধ করা
            if ($('tv-iframe')) {
                $('tv-iframe').src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&controls=0`;
            }
            navTo('tutorialVideo');
        }

        // --- ADMIN FACING ---
        async function admAddTutorial() {
            const title = $('adm-tut-title').value.trim();
            const videoId = $('adm-tut-vid').value.trim();
            const desc = $('adm-tut-desc').value.trim();

            if (!title || !videoId || !desc) {
                showToast('সবগুলো ফিল্ড পূরণ করুন!', 'error');
                return;
            }

            setBtnLoading('adm-tut-btn', true);
            try {
                await db.collection('tutorials').add({
                    title,
                    videoId,
                    description: desc,
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                showToast('Tutorial published! ✅', 'success');
                $('adm-tut-title').value = '';
                $('adm-tut-vid').value = '';
                $('adm-tut-desc').value = '';
                admLoadTutorials();
            } catch (e) {
                showToast('Error: ' + e.message, 'error');
            } finally {
                setBtnLoading('adm-tut-btn', false, '<i class="fas fa-upload"></i> Publish Tutorial');
            }
        }

        async function admLoadTutorials() {
            const list = $('adm-tut-list');
            if (!list) return;
            list.innerHTML = '<div class="spin spin-sm"></div>';
            try {
                const snap = await db.collection('tutorials').orderBy('createdAt', 'desc').get();
                if (snap.empty) {
                    list.innerHTML = '<div style="padding:10px;text-align:center;color:var(--t3);">কোনো টিউটোরিয়াল নেই</div>';
                    return;
                }
                let html = '';
                snap.forEach(doc => {
                    const t = doc.data();
                    html += `
                    <div class="adm-activity-item" style="align-items:center;">
                        <img src="https://img.youtube.com/vi/${t.videoId}/default.jpg" style="width:50px;height:50px;object-fit:cover;border-radius:8px;flex-shrink:0;">
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:13.5px;font-weight:700;color:var(--t1);">${escapeHTML(t.title)}</div>
                            <div style="font-size:11px;color:var(--t3);">${timeAgo(t.createdAt)}</div>
                        </div>
                        <button class="btn btn-danger btn-sm" onclick="admDeleteTutorial('${doc.id}')"><i class="fas fa-trash"></i></button>
                    </div>`;
                });
                list.innerHTML = html;
            } catch (e) {
                list.innerHTML = '<div style="color:var(--danger)">Error loading list</div>';
            }
        }

        async function admDeleteTutorial(id) {
            if (!confirm('সত্যিই এই টিউটোরিয়ালটি ডিলিট করতে চান? (এটি আর ফিরিয়ে আনা যাবে না)')) return;
            try {
                await db.collection('tutorials').doc(id).delete();
                showToast('Deleted successfully', 'success');
                admLoadTutorials();
            } catch (e) {
                showToast('Failed to delete', 'error');
            }
        }

        // Init Firebase Call (Already in your code, keeping this comment so you know where it is)
        initFirebase();
        initTheme();
        initScrollTop();
        initReadingProgressBar();
        initKeyboardAwareViews();
        // ১. নতুন টিউটোরিয়াল চেক করার ফাংশন
        let _unsubTut = null,
            _latestTutMs = 0;
        const _tutKey = () => 'last_seen_tutorial:' + ((typeof currentUser !== 'undefined' && currentUser && currentUser.uid) || 'guest');

        function _tutSeenMs() {
            let v = localStorage.getItem(_tutKey());
            if (v == null) v = localStorage.getItem('last_seen_tutorial'); // one-time seed from the old shared key
            return Number(v) || 0;
        }

        function watchNewTutorials() {
            if (!db) return;
            if (_unsubTut) {
                try {
                    _unsubTut();
                } catch (_) {}
                _unsubTut = null;
            } // no duplicate listeners after re-login
            // V6.1.1: read state is stored per user; the green dot stays until a tutorial is actually opened
            _unsubTut = db.collection('tutorials').orderBy('createdAt', 'desc').limit(1).onSnapshot(snap => {
                if (snap.empty) return;
                const latestTut = snap.docs[0].data();
                _latestTutMs = latestTut.createdAt ? latestTut.createdAt.toMillis() : 0;
                const dot = document.getElementById('tut-unread-dot');
                if (dot) dot.classList.toggle('hidden', !(_latestTutMs > _tutSeenMs()));
            });
        }

        // Called only when a tutorial video is actually opened (see openTutorialVideo), never by merely opening a menu or the list.
        function markTutorialsSeen() {
            localStorage.setItem(_tutKey(), String(_latestTutMs || Date.now()));
            const dot = document.getElementById('tut-unread-dot');
            if (dot) dot.classList.add('hidden');
        }
        // ------------------------------------------------------------------
        // EMAILJS & OTP SECURITY SYSTEM
        // ------------------------------------------------------------------
        emailjs.init("6eAin6gNO9Mahbp4r"); // Public API Key

        /* ── OTP রিকোয়েস্ট কুলডাউন: ১ম → ১০ মিনিট, ২য় → ৩০ মিনিট, ৩য় → ১ ঘণ্টা, ৪র্থ ও পরবর্তী → ৬ ঘণ্টা ── */
        /* ── AI Live Support: client only ever calls OUR Cloudflare Worker.
           The Worker (deployed separately — see cloudflare-worker.js) holds the
           real OpenRouter key as a server-side secret. Nothing secret lives here. */
        const AI_CHAT_ENDPOINT = 'https://bussid-ai-proxy.YOUR-SUBDOMAIN.workers.dev/chat';
        const AI_ASSISTANT_NAME = 'AI সহায়ক';
        const AI_ENDING_HOOK = 'আর কোনো কিছু নিয়ে কি সাহায্য করতে পারি স্যার';
        const AI_OFFTOPIC_REPLY = 'আমি দুঃখিত ভাই, আমি শুধুমাত্র Bussid Mods Hub অ্যাপের টেকনিক্যাল এবং সাপোর্ট সংক্রান্ত বিষয়ে সাহায্য করতে পারি। এর বাইরে অন্য কোনো বিষয়ে কথা বলা আমার পক্ষে সম্ভব নয়।';
        const AI_FALLBACK_REPLY = 'দুঃখিত, এই মুহূর্তে সাড়া দিতে সমস্যা হচ্ছে। আবার চেষ্টা করুন, বা "admin" লিখে সরাসরি একজন সাপোর্ট এজেন্টের সাথে কথা বলুন।';
        const MAX_AI_FAILS = 2;

        const NEGATIVE_CLOSURE_PHRASES = [
            'na', 'naa', 'না', 'no', 'nope', 'nah', 'no thanks', 'nothanks', 'no thank you',
            'na lagbe na', 'lagbe na', 'na, lagbe na', 'না লাগবে না', 'লাগবে না',
            'প্রয়োজন নেই', 'দরকার নেই', 'lagbe na thanks', 'thik ache', 'thik ache dhonnobad',
            'ঠিক আছে', 'ঠিক আছে ধন্যবাদ', 'dhonnobad', 'ধন্যবাদ', 'না ধন্যবাদ', 'na dhonnobad'
        ];

        function isNegativeClosure(t) {
            const s = (t || '').trim().toLowerCase().replace(/[.!,।]+$/g, '').replace(/\s+/g, ' ');
            return NEGATIVE_CLOSURE_PHRASES.includes(s);
        }

        function isHumanEscalationRequest(t) {
            const s = (t || '').trim().toLowerCase();
            return /(admin|human|এজেন্ট|মানুষ|সাপোর্ট\s*এজেন্ট|রিয়েল\s*পারসন|real\s*person)/.test(s);
        }

        const OTP_RESEND_DELAYS = [10, 30, 60, 360].map(m => m * 60 * 1000);
        const OTP_MAX_WRONG = 3;
        const VERI_SEND_LABEL = '<i class="fas fa-envelope"></i> Send OTP to Email';
        const VERI_VERIFY_LABEL = '<i class="fas fa-unlock"></i> Verify & Unlock';

        function otpDelayAfterRequest(n) {
            return OTP_RESEND_DELAYS[Math.min(Math.max(n, 1), OTP_RESEND_DELAYS.length) - 1];
        }

        function fmtCountdown(ms) {
            const s = Math.max(0, Math.ceil(ms / 1000));
            const h = Math.floor(s / 3600),
                m = Math.floor((s % 3600) / 60),
                sec = s % 60;
            const p = n => String(n).padStart(2, '0');
            return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${p(m)}:${p(sec)}`;
        }

        let _veriTimer = null;
        let _veriData = {};
        let _veriState = {
            expected: false,
            invalid: false,
            next: 0,
            failed: 0
        };

        function showVerificationScreen(profile) {
            $('auth-screen').classList.add('hidden');
            $('app').style.display = 'none';
            $('verification-screen').classList.remove('hidden');

            const msg = $('veri-msg');
            $('veri-step-1').classList.remove('hidden');
            $('veri-step-2').classList.add('hidden');

            if (profile.otpBlocked) {
                msg.innerHTML = '<span style="color:var(--danger);font-weight:900;">আপনার অ্যাকাউন্ট ব্লক করা হয়েছে।</span><br><br>বিস্তারিত জানতে অ্যাডমিনের সাথে যোগাযোগ করুন।';
                $('veri-step-1').classList.add('hidden');
                return;
            }

            // পুরোনো সিস্টেমে যাদের টাইম-লক হয়ে আছে তাদের জন্য
            if (profile.otpLockedUntil && profile.otpLockedUntil > Date.now()) {
                const rem = Math.ceil((profile.otpLockedUntil - Date.now()) / 60000);
                let timeStr = rem >= 60 ? (rem / 60).toFixed(1) + ' ঘণ্টা' : rem + ' মিনিট';
                msg.innerHTML = `<span style="color:var(--warn);font-weight:900;">অ্যাকাউন্ট সাময়িক লক!</span><br><br>অনুগ্রহ করে <b>${timeStr}</b> পর আবার চেষ্টা করুন।`;
                $('veri-step-1').classList.add('hidden');
                setTimeout(() => location.reload(), (profile.otpLockedUntil - Date.now()) + 2000);
                return;
            }

            msg.innerHTML = `নিরাপত্তার স্বার্থে আপনাকে সাময়িকভাবে লক করা হয়েছে। আনলক করতে আপনার <b>${obfuscateEmail(profile.email)}</b> ইমেইলে কোড পাঠান।`;
            _veriData = {
                ...profile
            };
            renderVerificationState(_veriData);
        }

        /* ফায়ারস্টোর ডেটা অনুযায়ী ভেরিফিকেশন স্ক্রিনের অবস্থা সাজানো */
        function renderVerificationState(d) {
            d = d || {};
            _veriState = {
                expected: !!d.expectedOTP && !d.otpInvalid,
                invalid: !!d.otpInvalid,
                next: Number(d.otpNextAllowedAt) || 0,
                failed: Number(d.failedAttempts) || 0
            };
            const showVerify = _veriState.expected || _veriState.invalid;
            $('veri-step-1').classList.toggle('hidden', showVerify);
            $('veri-step-2').classList.toggle('hidden', !showVerify);

            const inp = $('veri-otp-inp'),
                vbtn = $('verify-otp-btn'),
                note = $('veri-note');
            const canVerify = _veriState.expected;
            if (inp) inp.disabled = !canVerify;
            if (vbtn && !vbtn.classList.contains('btn-loading')) vbtn.disabled = !canVerify;

            if (note) {
                if (_veriState.invalid) {
                    note.innerHTML = '<span style="color:var(--danger);font-weight:800;"><i class="fas fa-ban"></i> ৩ বার ভুল কোড দেওয়ায় এই কোডটি বাতিল হয়েছে।</span><br>নতুন কোড রিকোয়েস্ট না করা পর্যন্ত ভেরিফিকেশন কাজ করবে না।';
                } else if (_veriState.expected) {
                    const left = Math.max(0, OTP_MAX_WRONG - _veriState.failed);
                    note.innerHTML = `ইমেইলে পাঠানো ৬ ডিজিটের কোডটি দিন। <span style="color:var(--t3)">(আর ${left} বার চেষ্টা করতে পারবেন)</span>`;
                } else {
                    note.innerHTML = '';
                }
            }

            clearInterval(_veriTimer);
            tickVerification();
            _veriTimer = setInterval(tickVerification, 1000);
        }

        function tickVerification() {
            const rem = Math.max(0, _veriState.next - Date.now());
            const sendBtn = $('send-otp-btn');
            if (sendBtn && !sendBtn.classList.contains('btn-loading')) {
                sendBtn.disabled = rem > 0;
                sendBtn.innerHTML = rem > 0 ?
                    `<i class="fas fa-hourglass-half"></i> ${fmtCountdown(rem)} পর আবার পাঠান` :
                    VERI_SEND_LABEL;
            }
            const rs = $('veri-resend');
            if (rs) {
                rs.innerHTML = rem > 0 ?
                    `নতুন কোড রিকোয়েস্ট করতে পারবেন <b style="color:var(--accent);font-variant-numeric:tabular-nums">${fmtCountdown(rem)}</b> পর` :
                    `কোড পাননি? <a onclick="sendVerificationOTP()" style="color:var(--accent);font-weight:bold;cursor:pointer;">আবার পাঠান</a>`;
            }
        }

        function obfuscateEmail(email) {
            if (!email) return '';
            const parts = email.split('@');
            if (parts.length !== 2) return email;
            return parts[0].substring(0, 3) + '***@' + parts[1];
        }

        async function sendVerificationOTP() {
            if (!currentUser || !userProfile) return;
            const ref = db.collection('users').doc(currentUser.uid);
            setBtnLoading('send-otp-btn', true);
            let saved = false,
                prev = null,
                before = {};

            try {
                const snap = await ref.get();
                const data = snap.data() || {};
                before = data;

                if (data.otpBlocked || (data.otpLockedUntil && data.otpLockedUntil > Date.now())) {
                    location.reload();
                    return;
                }

                const now = Date.now();
                const nextAllowed = Number(data.otpNextAllowedAt) || 0;
                if (nextAllowed > now) {
                    _veriData = data;
                    showToast(`নতুন কোড রিকোয়েস্ট করতে আরও ${fmtCountdown(nextAllowed - now)} অপেক্ষা করুন`, 'warn');
                    return;
                }

                const count = (Number(data.otpRequestCount) || 0) + 1;
                const otp = Math.floor(100000 + Math.random() * 900000).toString();
                const nextAt = now + otpDelayAfterRequest(count);

                prev = {
                    expectedOTP: data.expectedOTP || null,
                    otpRequestCount: count - 1,
                    otpNextAllowedAt: data.otpNextAllowedAt || null,
                    failedAttempts: data.failedAttempts || 0,
                    otpInvalid: !!data.otpInvalid
                };

                // আগে কুলডাউন সেভ করা হচ্ছে, যাতে রিলোড দিয়ে বাইপাস করা না যায়
                await ref.update({
                    expectedOTP: otp,
                    otpRequestedAt: now,
                    otpRequestCount: count,
                    otpNextAllowedAt: nextAt,
                    failedAttempts: 0,
                    otpInvalid: false,
                    otpRequests: firebase.firestore.FieldValue.arrayUnion({
                        time: new Date().toLocaleString(),
                        status: `OTP Sent (#${count})`
                    })
                });
                saved = true;

                await emailjs.send(
                    "service_pvkloze",
                    "template_b0bxwn5", {
                        to_email: userProfile.email,
                        to_name: userProfile.name || 'User',
                        otp_code: otp
                    },
                    "6eAin6gNO9Mahbp4r"
                );

                _veriData = {
                    ...data,
                    expectedOTP: otp,
                    otpRequestCount: count,
                    otpNextAllowedAt: nextAt,
                    failedAttempts: 0,
                    otpInvalid: false
                };
                const vi = $('veri-otp-inp');
                if (vi) vi.value = '';
                showToast('আপনার ইমেইলে ৬ ডিজিটের কোড পাঠানো হয়েছে!', 'success');
            } catch (e) {
                console.error(e);
                // ইমেইল পাঠানো ব্যর্থ হলে ইউজারকে শাস্তি দেওয়া হবে না — কুলডাউন আগের অবস্থায় ফেরত
                if (saved && prev) {
                    try {
                        await ref.update(prev);
                    } catch (_) {}
                    _veriData = {
                        ...before
                    };
                }
                showToast('Email Error: ' + (e.text || e.message || JSON.stringify(e)), 'error');
            } finally {
                setBtnLoading('send-otp-btn', false, VERI_SEND_LABEL);
                renderVerificationState(_veriData);
                const vi = $('veri-otp-inp');
                if (vi && !vi.disabled && !$('veri-step-2').classList.contains('hidden')) vi.focus();
            }
        }

        async function verifyEnteredOTP() {
            const inp = $('veri-otp-inp').value.trim();
            if (inp.length !== 6) {
                showToast('৬ ডিজিটের সঠিক কোড দিন', 'warn');
                return;
            }

            setBtnLoading('verify-otp-btn', true);
            try {
                const docRef = db.collection('users').doc(currentUser.uid);
                const doc = await docRef.get();
                const data = doc.data() || {};
                _veriData = data;

                // ৩ বার ভুলের পর কোড বাতিল: নতুন OTP না নেওয়া পর্যন্ত ভেরিফিকেশন কাজ করবে না
                if (data.otpInvalid || !data.expectedOTP) {
                    showToast('এই কোডটি আর কার্যকর নয়। নতুন কোড রিকোয়েস্ট করুন।', 'error');
                    return;
                }

                if (data.expectedOTP === inp) {
                    await docRef.update({
                        needsVerification: false,
                        otpLockedUntil: null,
                        failedAttempts: 0,
                        lockoutLevel: 0,
                        expectedOTP: null,
                        otpInvalid: false,
                        otpRequestCount: 0,
                        otpNextAllowedAt: null
                    });
                    clearInterval(_veriTimer);
                    showToast('ভেরিফিকেশন সফল! অ্যাকাউন্ট আনলক হয়েছে।', 'success');
                    setTimeout(() => location.reload(), 1000);
                    return;
                }

                const failed = (Number(data.failedAttempts) || 0) + 1;
                if (failed >= OTP_MAX_WRONG) {
                    await docRef.update({
                        failedAttempts: failed,
                        otpInvalid: true,
                        expectedOTP: null,
                        otpRequests: firebase.firestore.FieldValue.arrayUnion({
                            time: new Date().toLocaleString(),
                            status: `Failed Attempt (${failed}/${OTP_MAX_WRONG}) — OTP invalidated`
                        })
                    });
                    _veriData = {
                        ...data,
                        failedAttempts: failed,
                        otpInvalid: true,
                        expectedOTP: null
                    };
                    showToast('৩ বার ভুল কোড! এই কোডটি বাতিল হয়েছে, নতুন কোড রিকোয়েস্ট করুন।', 'error');
                } else {
                    await docRef.update({
                        failedAttempts: failed,
                        otpRequests: firebase.firestore.FieldValue.arrayUnion({
                            time: new Date().toLocaleString(),
                            status: `Failed Attempt (${failed}/${OTP_MAX_WRONG})`
                        })
                    });
                    _veriData = {
                        ...data,
                        failedAttempts: failed
                    };
                    showToast(`ভুল কোড! আর ${OTP_MAX_WRONG - failed} বার চেষ্টা করতে পারবেন।`, 'warn');
                }
                $('veri-otp-inp').value = '';
            } catch (e) {
                showToast('এরর: ' + e.message, 'error');
            } finally {
                setBtnLoading('verify-otp-btn', false, VERI_VERIFY_LABEL);
                renderVerificationState(_veriData);
            }
        }

        // ================= ADMIN FUNCTIONS =================
        async function admForceVerification() {
            const uid = $('user-modal-uid').value;
            if (!uid || !confirm('এই ইউজারকে OTP ভেরিফিকেশনে বাধ্য করতে চান? পরবর্তী লগইনে তাকে ইমেইল ভেরিফাই করতে হবে।')) return;

            try {
                await db.collection('users').doc(uid).update({
                    needsVerification: true,
                    forcedVerificationAt: firebase.firestore.FieldValue.serverTimestamp(),
                    failedAttempts: 0,
                    lockoutLevel: 0,
                    otpLockedUntil: null,
                    otpBlocked: false,
                    otpInvalid: false,
                    otpRequestCount: 0,
                    otpNextAllowedAt: null,
                    expectedOTP: null
                });
                showToast('ইউজারকে ভেরিফিকেশনের জন্য মার্ক করা হয়েছে।', 'success');
                admCloseUserModal();
            } catch (e) {
                showToast(e.message, 'error');
            }
        }

        /* ── Force Verification-এ পাঠানো অ্যাকাউন্টসমূহ (আলাদা লিস্ট) ──
           admForceVerification() যাদের needsVerification:true করে দিয়েছে, শুধু তাদেরই এখানে
           দেখানো হয় — সাধারণ Security Logs-এর মতো OTP-লক/ফেইলড-অ্যাটেম্পট সব অ্যাকাউন্ট নয়। */
        async function admLoadForceVerifiedUsers() {
            const container = $('force-verified-container');
            if (!container) return;
            container.innerHTML = loadingHTML('Loading force-verified accounts...');
            try {
                const snap = await db.collection('users').where('needsVerification', '==', true).get();
                let rows = [];
                snap.forEach(doc => rows.push({
                    id: doc.id,
                    ...doc.data()
                }));
                // সবচেয়ে সাম্প্রতিক ফোর্স করা অ্যাকাউন্ট আগে দেখাবে
                rows.sort((a, b) => {
                    const at = a.forcedVerificationAt && a.forcedVerificationAt.toMillis ? a.forcedVerificationAt.toMillis() : 0;
                    const bt = b.forcedVerificationAt && b.forcedVerificationAt.toMillis ? b.forcedVerificationAt.toMillis() : 0;
                    return bt - at;
                });

                if (!rows.length) {
                    container.innerHTML = '<div class="empty" style="padding:24px 10px;"><i class="fas fa-user-check" style="font-size:26px;color:var(--success);margin-bottom:8px;"></i><p>বর্তমানে কোনো অ্যাকাউন্ট Force OTP Verification-এ নেই।</p></div>';
                    return;
                }

                container.innerHTML = rows.map(u => {
                    const when = (u.forcedVerificationAt && u.forcedVerificationAt.toDate) ? u.forcedVerificationAt.toDate().toLocaleString() : 'সময় জানা নেই';
                    return `<div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:10px;display:flex;align-items:center;gap:12px;">
                        <img src="${u.photoURL || 'https://api.dicebear.com/7.x/initials/svg?seed=' + encodeURIComponent(u.name||'U')}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=U'">
                        <div style="flex:1;min-width:0">
                            <div style="font-weight:900;color:var(--t1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHTML(u.name || 'Unknown')}</div>
                            <div style="font-size:11.5px;color:var(--t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHTML(u.email || '')}</div>
                            <div style="font-size:11px;color:var(--t3);margin-top:2px"><i class="fas fa-clock"></i> Forced: ${when}</div>
                        </div>
                        <button class="btn btn-sm btn-danger" style="flex-shrink:0" onclick="admCancelForcedVerification('${u.id}')"><i class="fas fa-times"></i> Cancel</button>
                    </div>`;
                }).join('');
            } catch (e) {
                container.innerHTML = `<div class="empty"><p>Error: ${e.message}</p></div>`;
            }
        }

        async function admCancelForcedVerification(uid) {
            if (!confirm('এই ইউজারের জন্য OTP ভেরিফিকেশনের বাধ্যবাধকতা বাতিল করতে চান? পরবর্তী লগইনে তাকে আর ভেরিফাই করতে হবে না।')) return;
            try {
                await db.collection('users').doc(uid).update({
                    needsVerification: false,
                    forcedVerificationAt: null,
                    otpLockedUntil: null,
                    otpBlocked: false,
                    failedAttempts: 0,
                    lockoutLevel: 0,
                    otpInvalid: false,
                    otpRequestCount: 0,
                    otpNextAllowedAt: null,
                    expectedOTP: null,
                    otpRequests: firebase.firestore.FieldValue.arrayUnion({
                        time: new Date().toLocaleString(),
                        status: 'Forced Verification Cancelled by Admin'
                    })
                });
                showToast('ভেরিফিকেশন বাধ্যবাধকতা বাতিল করা হয়েছে ✅', 'success');
                admLoadForceVerifiedUsers();
                admLoadSecurityLogs();
            } catch (e) {
                showToast(e.message, 'error');
            }
        }

        async function admLoadSecurityLogs() {
            const container = $('otp-logs-container');
            container.innerHTML = loadingHTML('Loading security logs...');
            try {
                const snap = await db.collection('users').orderBy('otpRequestedAt', 'desc').limit(20).get();
                let html = '';

                snap.forEach(doc => {
                    const u = doc.data();
                    if (!u.otpRequestedAt && !u.needsVerification && !u.otpBlocked && !u.otpLockedUntil && !u.failedAttempts) return;

                    const isLocked = u.otpLockedUntil && u.otpLockedUntil > Date.now();
                    const st = u.otpBlocked ? '<span style="color:var(--danger);font-weight:bold;">Permanently Blocked</span>' :
                        isLocked ? '<span style="color:var(--warn);font-weight:bold;">Currently Locked</span>' :
                        u.needsVerification ? '<span style="color:var(--accent);font-weight:bold;">Verification Pending</span>' :
                        '<span style="color:var(--success);font-weight:bold;">Safe</span>';

                    const reqs = u.otpRequests ? u.otpRequests.length : 0;
                    let historyHtml = '';
                    if (reqs > 0) {
                        const last3 = u.otpRequests.slice(-3).reverse();
                        historyHtml = `<div style="margin-top:8px;font-size:11px;color:var(--t3);background:var(--bg);padding:8px;border-radius:8px;border:1px dashed var(--border);">
                    <b>Last 3 Activities:</b><br>
                    ${last3.map(r => `• ${r.status} <span style="opacity:0.7">(${r.time})</span>`).join('<br>')}
                </div>`;
                    }

                    html += `<div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px;margin-bottom:10px;">
                <div style="font-weight:900;color:var(--t1)">${escapeHTML(u.name||'')} <span style="font-size:11.5px;color:var(--t3);font-weight:600">(${escapeHTML(u.email||'')})</span></div>
                <div style="font-size:12.5px;color:var(--t2);margin-top:6px;line-height:1.6;">
                    Status: ${st} <br>
                    Failed Attempts: <b>${u.failedAttempts||0}</b> | OTP Requests: <b>${u.otpRequestCount||0}</b>${u.otpInvalid ? ' | <b style="color:var(--danger)">OTP Invalidated</b>' : ''}
                </div>
                ${historyHtml}
                <button class="btn btn-sm btn-success" style="margin-top:12px;width:100%;" onclick="admUnlockBypassUser('${doc.id}')"><i class="fas fa-unlock"></i> Bypass & Unlock User</button>
            </div>`;
                });

                container.innerHTML = html || '<div class="empty" style="padding:30px 10px;"><i class="fas fa-shield-check" style="font-size:30px;color:var(--success);margin-bottom:10px;"></i><p>সব একাউন্ট নিরাপদ। কোনো সিকিউরিটি অ্যালার্ট নেই।</p></div>';
            } catch (e) {
                container.innerHTML = `<div class="empty"><p>Error: ${e.message}</p></div>`;
            }
        }

        async function admUnlockBypassUser(uid) {
            if (!confirm('আপনি কি নিশ্চিত? এই ইউজারের সকল লক ও ভেরিফিকেশন বাতিল করে সরাসরি অ্যাপে ঢোকার পারমিশন দেওয়া হবে।')) return;
            try {
                await db.collection('users').doc(uid).update({
                    needsVerification: false,
                    otpLockedUntil: null,
                    otpBlocked: false,
                    failedAttempts: 0,
                    lockoutLevel: 0,
                    otpInvalid: false,
                    otpRequestCount: 0,
                    otpNextAllowedAt: null,
                    expectedOTP: null,
                    otpRequests: firebase.firestore.FieldValue.arrayUnion({
                        time: new Date().toLocaleString(),
                        status: 'Bypassed & Unlocked by Admin'
                    })
                });
                showToast('ইউজারকে বাইপাস এবং আনলক করা হয়েছে!', 'success');
                admLoadSecurityLogs();
            } catch (e) {
                showToast(e.message, 'error');
            }
        }

        // --- ইমেজ ডাউনলোড করার ১০০% ওয়ার্কিং ফাংশন ---
        async function downloadPostImage() {
            if (!currentPostId) return;
            if (!currentUser) {
                promptGuestLogin('ছবি ডাউনলোড করতে লগইন করুন');
                return;
            }
            try {
                showToast("ডাউনলোড শুরু হচ্ছে...", "info");
                const doc = await db.collection('posts').doc(currentPostId).get();
                if (doc.exists && doc.data().images && doc.data().images.length > 0) {
                    const imgUrl = doc.data().images[0];

                    // ছবি ফেস করে ডাউনলোড করানো
                    const response = await fetch(imgUrl);
                    const blob = await response.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.style.display = 'none';
                    a.href = url;
                    a.download = (doc.data().title || 'Bussid_Mods_Hub') + '.jpg';
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);

                    showToast("ছবি ডাউনলোড সফল হয়েছে! ✅", "success");
                } else {
                    showToast("কোনো ছবি পাওয়া যায়নি", "error");
                }
            } catch (e) {
                console.warn(e);
                showToast("ডাউনলোডে সমস্যা হয়েছে", "error");
            }
        }
        // ── SCROLL ANIMATION OBSERVER (FIX) ──
        // ── SCROLL POP-UP ANIMATION OBSERVER ──
        const cardObserver = new IntersectionObserver((entries, obs) => {
            let i = 0;
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                obs.unobserve(el);
                // একসাথে অনেক কার্ড এলে একটার পর একটা স্টাগার হয়ে ভেসে উঠবে
                el.style.transitionDelay = Math.min(i * 90, 450) + 'ms';
                i++;
                requestAnimationFrame(() => el.classList.add('show-card'));
                let settled = false;
                const settle = () => {
                    if (settled) return;
                    settled = true;
                    el.style.transitionDelay = '';
                    el.classList.add('card-done');
                };
                el.addEventListener('transitionend', e => {
                    if (e.target === el && e.propertyName === 'transform') settle();
                });
                setTimeout(settle, 1500); // সেফটি ফলব্যাক
            });
        }, {
            threshold: 0.06,
            rootMargin: '0px 0px -30px 0px'
        });

        function observeCards() {
            document.querySelectorAll('.post-card:not(.show-card):not([data-obs])').forEach(card => {
                card.dataset.obs = '1';
                cardObserver.observe(card);
            });
        }

        // নতুন কার্ড DOM-এ এলেই স্বয়ংক্রিয়ভাবে ধরবে (rAF দিয়ে ডিবাউন্স করা — পারফরম্যান্স ভালো থাকবে)
        let _obsQueued = false;
        const domWatcher = new MutationObserver(() => {
            if (_obsQueued) return;
            _obsQueued = true;
            requestAnimationFrame(() => {
                _obsQueued = false;
                observeCards();
            });
        });
        domWatcher.observe(document.body, {
            childList: true,
            subtree: true
        });
        observeCards();

        // ── CATEGORY CAROUSেL — ধীরগতিতে বাম থেকে ডানে অটো-স্ক্রল ──
        let _ccAutoPaused = false;
        let _ccResumeTimer = null;

        function startCatCarouselAutoScroll() {
            const el = document.getElementById('home-cat-carousel');
            if (!el || el._autoScrollInit) return;
            el._autoScrollInit = true;

            function step() {
                if (!_ccAutoPaused && el.offsetParent !== null) {
                    const maxScroll = el.scrollWidth - el.clientWidth;
                    if (maxScroll > 2) {
                        el.scrollLeft += 0.45; // খুবই কম স্পিড
                        if (el.scrollLeft >= maxScroll - 1) {
                            el.scrollLeft = 0; // আবার শুরু থেকে
                        }
                    }
                }
                requestAnimationFrame(step);
            }
            requestAnimationFrame(step);

            const pauseAutoScroll = () => {
                _ccAutoPaused = true;
                clearTimeout(_ccResumeTimer);
            };
            const resumeAutoScrollSoon = () => {
                clearTimeout(_ccResumeTimer);
                _ccResumeTimer = setTimeout(() => {
                    _ccAutoPaused = false;
                }, 2600);
            };
            el.addEventListener('touchstart', pauseAutoScroll, {
                passive: true
            });
            el.addEventListener('touchend', resumeAutoScrollSoon, {
                passive: true
            });
            el.addEventListener('mousedown', pauseAutoScroll);
            el.addEventListener('mouseup', resumeAutoScrollSoon);
            el.addEventListener('wheel', () => {
                pauseAutoScroll();
                resumeAutoScrollSoon();
            }, {
                passive: true
            });
        }
        startCatCarouselAutoScroll();

        // ── PARALLAX COVER ANIMATION (rAF-throttled) ──
        window.addEventListener('scroll', rafThrottle(() => {
            const y = window.scrollY;
            if (y > 800) return;
            const covers = document.querySelectorAll('.cover-photo-wrap img');
            if (!covers.length) return;
            covers.forEach(img => {
                img.style.transform = `translate3d(0, ${y * 0.4}px, 0)`;
            });
        }), {
            passive: true
        });

        // Pull-to-refresh is now implemented in the bmh-enhance script (bus animation, no full reload).

        // ── 1. HAPTIC FEEDBACK (VIBRATION) ──
        document.addEventListener('click', (e) => {
            // যেকোনো বাটন, কার্ড বা মেনুতে ক্লিক করলে কাজ করবে
            if (e.target.closest('button, .nav-item, .cat-box, .dab, .post-card, .lb-card, a')) {
                // ফোনের ভাইব্রেশন সাপোর্ট করলে 15 মিলি-সেকেন্ডের হালকা কাঁপুনি দেবে
                if (navigator.vibrate) navigator.vibrate(15);
            }
        }, {
            passive: true
        });

        // ── 3. SWIPE TO CLOSE BOTTOM SHEETS ──
        document.querySelectorAll('.modal-sheet, .share-sheet').forEach(sheet => {
            let startY = 0;
            let currentY = 0;

            sheet.addEventListener('touchstart', e => {
                // ইনপুট বক্স বা চ্যাট স্ক্রল করার সময় যেন কাজ না করে
                if (e.target.closest('.chat-messages, .inp, textarea, select')) return;
                startY = e.touches[0].clientY;
                sheet.style.transition = 'none';
            }, {
                passive: true
            });

            sheet.addEventListener('touchmove', e => {
                if (startY === 0) return;
                currentY = e.touches[0].clientY;
                const diff = currentY - startY;
                if (diff > 0) { // শুধু নিচের দিকে টানলেই কাজ করবে
                    sheet.style.transform = `translateY(${diff}px)`;
                }
            }, {
                passive: true
            });

            sheet.addEventListener('touchend', e => {
                const diff = currentY - startY;
                sheet.style.transition = 'transform 0.3s ease';
                if (diff > 120) { // ১২০ পিক্সেল নিচে টানলে পপ-আপ ক্লোজ হবে
                    const parent = sheet.closest('.modal-backdrop, .share-overlay');
                    if (parent) parent.classList.add('hidden');
                }
                sheet.style.transform = '';
                startY = 0;
                currentY = 0;
            });
        });

        // ── 1. PROGRESSIVE IMAGE LOADING LOGIC (ডিবাউন্সড, ডুপ্লিকেট লিসেনার নেই) ──
        function applyBlurLoad() {
            document.querySelectorAll('img:not(.loaded):not([data-bl])').forEach(img => {
                img.dataset.bl = '1';
                img.classList.add('lazy-img');
                if (img.complete) {
                    img.classList.add('loaded');
                } else {
                    img.addEventListener('load', () => img.classList.add('loaded'), {
                        once: true
                    });
                    img.addEventListener('error', () => img.classList.add('loaded'), {
                        once: true
                    });
                }
            });
        }

        let _blQueued = false;
        const imgWatcher = new MutationObserver(() => {
            if (_blQueued) return;
            _blQueued = true;
            requestAnimationFrame(() => {
                _blQueued = false;
                applyBlurLoad();
            });
        });
        imgWatcher.observe(document.body, {
            childList: true,
            subtree: true
        });
        // ── 2. SMART SCROLL NAVIGATION (rAF-throttled, শুধু স্টেট বদলালে DOM ছোঁয়) ──
        let lastScrollY = window.scrollY;
        let navHidden = false;
        let scrollTimeout;

        function setNavHidden(h) {
            if (h === navHidden) return;
            navHidden = h;
            const topbar = document.getElementById('topbar');
            const bottomnav = document.getElementById('bottomnav');
            if (topbar) topbar.classList.toggle('nav-hidden-top', h);
            if (bottomnav) bottomnav.classList.toggle('nav-hidden-bottom', h);
        }

        window.addEventListener('scroll', rafThrottle(() => {
            const y = window.scrollY;
            const dy = y - lastScrollY;
            if (Math.abs(dy) > 6) {
                setNavHidden(y > 60 && dy > 0);
                lastScrollY = y;
            }
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => setNavHidden(false), 800);
        }), {
            passive: true
        });

        // ── FLOATING VIDEO (PiP) LOGIC ──
        window.addEventListener('scroll', () => {
            const tvView = document.getElementById('tutorialVideo-view');
            // শুধু টিউটোরিয়াল পেজেই কাজ করবে
            if (tvView && tvView.classList.contains('active')) {
                const iframe = document.getElementById('tv-iframe');
                if (iframe) {
                    const vidContainer = iframe.parentElement.parentElement; // মেইন কন্টেইনার
                    if (window.scrollY > 250) {
                        vidContainer.classList.add('video-pip');
                    } else {
                        vidContainer.classList.remove('video-pip');
                    }
                }
            }
        }, {
            passive: true
        });
        // ── RUBBER BAND BOUNCE (MOD DETAILS) ──
        let detailStartY = 0;

        document.addEventListener('touchstart', e => {
            if (window.scrollY === 0) detailStartY = e.touches[0].clientY;
        }, {
            passive: true
        });

        document.addEventListener('touchmove', e => {
            const detailView = document.getElementById('detail-view');
            // শুধু ডিটেইল পেজে এবং একদম ওপরে থাকা অবস্থায় নিচে টানলে কাজ করবে
            if (detailView && detailView.classList.contains('active') && window.scrollY === 0 && detailStartY > 0) {
                const pullDist = e.touches[0].clientY - detailStartY;
                const heroImg = document.querySelector('.detail-hero');

                if (pullDist > 0 && heroImg) {
                    // নিচে টানার সাথে সাথে জুম হবে
                    const scale = 1 + (pullDist / 400); // 400 হলো জুমের সেন্সিটিভিটি
                    heroImg.style.transform = `scale(${Math.min(scale, 1.4)})`;
                    heroImg.style.transformOrigin = 'top center';
                }
            }
        }, {
            passive: true
        });

        document.addEventListener('touchend', e => {
            const heroImg = document.querySelector('.detail-hero');
            if (heroImg && heroImg.style.transform) {
                // আঙুল ছেড়ে দিলে স্প্রিংয়ের মতো লাফ দিয়ে জায়গায় ফিরবে
                heroImg.style.transition = 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)';
                heroImg.style.transform = 'scale(1)';

                // ট্রানজিশন শেষ হলে রিসেট করে দেবে
                setTimeout(() => {
                    heroImg.style.transition = '';
                }, 400);
            }
            detailStartY = 0;
        }, {
            passive: true
        });

        // ── 3D TOUCH / LONG PRESS LOGIC ──
        let pressTimer;
        document.addEventListener('touchstart', (e) => {
            const card = e.target.closest('.post-card');
            // লাইক বাটন বা অন্য কোনো বাটনে ক্লিক করলে যেন কাজ না করে
            if (!card || e.target.closest('button, .dab')) return;

            pressTimer = setTimeout(() => {
                if (navigator.vibrate) navigator.vibrate(50); // হালকা কাঁপুনি দেবে

                // ব্লার ওভারলে তৈরি করা
                let overlay = document.getElementById('touch-overlay');
                if (!overlay) {
                    overlay = document.createElement('div');
                    overlay.id = 'touch-overlay';
                    document.body.appendChild(overlay);
                }

                requestAnimationFrame(() => overlay.style.opacity = '1');
                card.classList.add('card-3d-active');

                // আঙুল ছেড়ে দিলে বা সরালে আগের অবস্থায় ফিরে যাবে
                const close3DTouch = () => {
                    card.classList.remove('card-3d-active');
                    overlay.style.opacity = '0';
                    setTimeout(() => {
                        if (overlay) overlay.remove();
                    }, 300);
                    document.removeEventListener('touchend', close3DTouch);
                };
                document.addEventListener('touchend', close3DTouch);
            }, 500); // আধা সেকেন্ড (500ms) চেপে ধরলেই কাজ করবে
        }, {
            passive: true
        });

        document.addEventListener('touchend', () => clearTimeout(pressTimer));
        document.addEventListener('touchmove', () => clearTimeout(pressTimer));
        // ── 7. (V6.1) Swipe-to-change-category REMOVED: categories change only by tapping the category controls.
        //    Horizontal scrolling inside sliders / the category strip itself is untouched (native overflow scrolling).

        // ── 8. PINCH TO ZOOM IN LIGHTBOX ──
        const lbImgElement = document.getElementById('lb-img');
        let currentScale = 1;
        let initialPinchDistance = 0;

        if (lbImgElement) {
            lbImgElement.addEventListener('touchstart', e => {
                if (e.touches.length === 2) {
                    initialPinchDistance = Math.hypot(
                        e.touches[0].pageX - e.touches[1].pageX,
                        e.touches[0].pageY - e.touches[1].pageY
                    );
                }
            }, {
                passive: false
            });

            lbImgElement.addEventListener('touchmove', e => {
                if (e.touches.length === 2) {
                    e.preventDefault(); // ব্রাউজারের ডিফল্ট জুম বন্ধ করবে
                    const currentDistance = Math.hypot(
                        e.touches[0].pageX - e.touches[1].pageX,
                        e.touches[0].pageY - e.touches[1].pageY
                    );
                    const scaleChange = currentDistance / initialPinchDistance;
                    // জুম লিমিট 1x থেকে 4x এর মধ্যে রাখা হলো
                    currentScale = Math.min(Math.max(1, currentScale * scaleChange), 4);
                    lbImgElement.style.transform = `scale(${currentScale})`;
                    initialPinchDistance = currentDistance;
                }
            }, {
                passive: false
            });

            lbImgElement.addEventListener('touchend', e => {
                if (e.touches.length < 2) {
                    // আঙুল ছেড়ে দিলে চাইলে জুম রিসেট করে দিতে পারেন বা এভাবেই রাখতে পারেন
                    // আপাতত ১.৫ সেকেন্ড পর আস্তে করে রিসেট হয়ে যাওয়ার লজিক দেওয়া হলো
                    setTimeout(() => {
                        currentScale = 1;
                        lbImgElement.style.transition = 'transform 0.3s ease';
                        lbImgElement.style.transform = `scale(1)`;
                        setTimeout(() => lbImgElement.style.transition = '', 300);
                    }, 1000);
                }
            });
        }

        // ── RADIAL MENU LOGIC ──
        function toggleRadialMenu(e) {
            if (e) e.stopPropagation();
            if (!currentUser) {
                promptGuestLogin('মড আপলোড বা এই ফিচারগুলো ব্যবহার করতে লগইন করুন');
                return;
            }
            document.getElementById('radial-menu-wrap').classList.toggle('active');
            if (navigator.vibrate) navigator.vibrate(15);
        }
        document.addEventListener('click', (e) => {
            const wrap = document.getElementById('radial-menu-wrap');
            if (wrap && wrap.classList.contains('active') && !e.target.closest('#radial-menu-wrap')) {
                wrap.classList.remove('active');
            }
        });
        // ── OFFLINE MODE LOGIC ──
        window.addEventListener('offline', () => {
            document.getElementById('offline-screen').classList.remove('hidden');
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
        });
        window.addEventListener('online', () => {
            document.getElementById('offline-screen').classList.add('hidden');
            showToast("ইন্টারনেট কানেকশন ফিরে এসেছে! ✅", "success");
        });
        if (!navigator.onLine) document.getElementById('offline-screen').classList.remove('hidden');
        // ── CUSTOM IOS CONTEXT MENU LOGIC ──
        let contextMenuTimer;
        let activeContextMenu = null;

        document.addEventListener('touchstart', e => {
            const card = e.target.closest('.post-card');
            if (!card) return;

            // ১ সেকেন্ড চেপে ধরলে মেনু আসবে
            contextMenuTimer = setTimeout(() => {
                if (navigator.vibrate) navigator.vibrate(50);

                // আগের মেনু থাকলে ডিলিট করবে
                if (activeContextMenu) activeContextMenu.remove();

                const touch = e.touches[0];
                const menu = document.createElement('div');
                menu.className = 'ios-context-menu';

                // মেনুর অপশনগুলো
                menu.innerHTML = `
            <div class="ios-menu-item" onclick="openShareSheet()"><span>Share Mod</span><i class="fas fa-share-alt"></i></div>
            <div class="ios-menu-item" onclick="document.getElementById('radial-menu-wrap').classList.toggle('active'); this.parentElement.remove();"><span>More Actions</span><i class="fas fa-ellipsis-h"></i></div>
            <div class="ios-menu-item" onclick="this.parentElement.remove()"><span>Cancel</span><i class="fas fa-times"></i></div>
        `;

                document.body.appendChild(menu);
                activeContextMenu = menu;

                // আঙুলের পজিশন অনুযায়ী মেনু বসাবে
                let x = touch.clientX;
                let y = touch.clientY;
                if (x + 190 > window.innerWidth) x = window.innerWidth - 200;
                if (y + 150 > window.innerHeight) y = window.innerHeight - 160;

                menu.style.left = x + 'px';
                menu.style.top = y + 'px';

                // অ্যানিমেশন প্লে করা
                requestAnimationFrame(() => {
                    menu.style.opacity = '1';
                    menu.style.transform = 'scale(1)';
                });

            }, 800); // 800ms Long press
        }, {
            passive: true
        });

        // আঙুল নাড়ালে বা ছেড়ে দিলে টাইমার ক্যানসেল হবে
        document.addEventListener('touchmove', () => clearTimeout(contextMenuTimer), {
            passive: true
        });
        document.addEventListener('touchend', () => clearTimeout(contextMenuTimer), {
            passive: true
        });

        // স্ক্রিনের অন্য কোথাও ক্লিক করলে মেনু গায়েব হবে
        document.addEventListener('click', e => {
            if (activeContextMenu && !e.target.closest('.ios-context-menu')) {
                activeContextMenu.style.opacity = '0';
                activeContextMenu.style.transform = 'scale(0.9)';
                setTimeout(() => {
                    if (activeContextMenu) activeContextMenu.remove();
                    activeContextMenu = null;
                }, 200);
            }
        });
        // ── 1. SCRATCH CARD LOGIC (FIXED: CLICKABLE BUTTON) ──
        // ── 1. SCRATCH CARD LOGIC (75% PIXEL REVEAL) ──
        function initScratchCard() {
            const canvas = document.getElementById('scratch-pad');
            if (!canvas) return;
            // willReadFrequently: true দিলে পিক্সেল রিড করা অনেক ফাস্ট হয়
            const ctx = canvas.getContext('2d', {
                willReadFrequently: true
            });

            // ক্যানভাসের সাইজ ফিক্স করা
            canvas.width = canvas.offsetWidth;
            canvas.height = canvas.offsetHeight;

            // সিলভার কালারের স্ক্র্যাচ লেয়ার তৈরি
            let grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            grad.addColorStop(0, "#94a3b8");
            grad.addColorStop(0.5, "#cbd5e1");
            grad.addColorStop(1, "#94a3b8");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // টেক্সট লেখা
            ctx.font = "bold 14px sans-serif";
            ctx.fillStyle = "#334155";
            ctx.textAlign = "center";
            ctx.fillText("Rub here to reveal password", canvas.width / 2, canvas.height / 2 + 5);

            let isDrawing = false;
            let isRevealed = false;
            let scratchCount = 0;

            // 🌟 এই ফাংশনটি চেক করবে কত পার্সেন্ট জায়গা ঘষা হয়েছে
            const checkReveal = () => {
                if (isRevealed) return;
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const pixels = imageData.data;
                let clearPixels = 0;
                const totalPixels = pixels.length / 4; // প্রতি পিক্সেলে 4টি ডাটা থাকে (R,G,B,A)

                for (let i = 3; i < pixels.length; i += 4) {
                    if (pixels[i] < 128) { // যদি পিক্সেলটি ট্রান্সপারেন্ট (স্বচ্ছ) হয়ে যায়
                        clearPixels++;
                    }
                }

                const clearPercentage = (clearPixels / totalPixels) * 100;

                // 🌟 যদি 75% এর বেশি জায়গা ঘষে ফেলা হয়, তবে পুরোটা উধাও হবে
                if (clearPercentage > 75) {
                    isRevealed = true;
                    canvas.style.transition = 'opacity 0.4s ease'; // স্মুথ ফেড আউট
                    canvas.style.opacity = '0';

                    // ক্যানভাসটা ক্লিক ইগনোর করবে, ফলে নিচের কপি বাটন কাজ করবে
                    setTimeout(() => {
                        canvas.style.pointerEvents = 'none';
                    }, 400);
                }
            };

            const scratch = (e) => {
                if (!isDrawing || isRevealed) return;
                e.preventDefault();
                const rect = canvas.getBoundingClientRect();
                const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
                const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;

                ctx.globalCompositeOperation = 'destination-out';
                ctx.beginPath();
                ctx.arc(x, y, 20, 0, Math.PI * 2); // 20 হলো ব্রাশের সাইজ
                ctx.fill();

                scratchCount++;
                // প্রতি 15 বার ঘষার পর একবার পার্সেন্টেজ চেক করবে (যাতে অ্যাপ হ্যাং না করে)
                if (scratchCount % 15 === 0) {
                    checkReveal();
                }
            };

            canvas.addEventListener('mousedown', () => isDrawing = true);
            canvas.addEventListener('touchstart', () => isDrawing = true, {
                passive: false
            });
            // আঙুল তুলে নিলেও একবার ফাইনাল চেক করবে
            window.addEventListener('mouseup', () => {
                isDrawing = false;
                checkReveal();
            });
            window.addEventListener('touchend', () => {
                isDrawing = false;
                checkReveal();
            });
            canvas.addEventListener('mousemove', scratch);
            canvas.addEventListener('touchmove', scratch, {
                passive: false
            });
        }

        // যখনই ডিটেইলস পেজ ওপেন হবে, তখনই স্ক্র্যাচ কার্ড চালু হবে
        const scratchWatcher = new MutationObserver(() => initScratchCard());
        scratchWatcher.observe(document.getElementById('detail-content'), {
            childList: true
        });

        // ── SUCCESS ANIMATION LOGIC ──
        function playSuccessAnimation(message) {
            let screen = document.getElementById('success-anim-screen');
            if (!screen) {
                screen = document.createElement('div');
                screen.id = 'success-anim-screen';
                screen.innerHTML = `
            <svg class="check-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
                <circle class="check-circle" cx="26" cy="26" r="25" fill="none"/>
                <path class="check-path" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
            </svg>
            <div style="margin-top:20px; font-size:18px; font-weight:800; color:var(--t1); font-family:var(--fd);">${message}</div>
        `;
                document.body.appendChild(screen);
            }

            if (navigator.vibrate) navigator.vibrate([100, 50, 100]); // সাকসেস ভাইব্রেশন
            screen.classList.add('show');

            // ২ সেকেন্ড পর অটোমেটিক গায়েব হয়ে যাবে
            setTimeout(() => {
                screen.classList.remove('show');
            }, 2000);
        }

        // আপনি যেখানে showToast("Profile Saved") ব্যবহার করেছেন, সেখানে playSuccessAnimation("Profile Saved Successfully!") ব্যবহার করতে পারেন!

        // ── 3. DOUBLE TAP TO ZOOM (LIGHTBOX) ──
        let lastTapTime = 0;
        const lbImage = document.getElementById('lb-img');

        if (lbImage) {
            lbImage.addEventListener('touchend', (e) => {
                const currentTime = new Date().getTime();
                const tapLength = currentTime - lastTapTime;

                if (tapLength < 300 && tapLength > 0) {
                    e.preventDefault(); // ডাবল ট্যাপ ডিটেক্টেড!

                    if (lbImage.style.transform === 'scale(2)') {
                        // জুম আউট
                        lbImage.style.transform = 'scale(1)';
                    } else {
                        // জুম ইন
                        lbImage.style.transform = 'scale(2)';
                        lbImage.style.transformOrigin = 'center center';
                    }
                    lbImage.style.transition = 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)';
                }
                lastTapTime = currentTime;
            });
        }
        // ── DIRECT PWA INSTALL ON '+' BUTTON TAP ──
        let deferredInstallPrompt = null;

        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredInstallPrompt = e; // ব্রাউজারের ইনস্টল ইভেন্ট সেভ করে রাখলাম
        });

        async function triggerPWAInstall() {
            if (navigator.vibrate) navigator.vibrate(20);

            if (deferredInstallPrompt) {
                deferredInstallPrompt.prompt();
                const {
                    outcome
                } = await deferredInstallPrompt.userChoice;
                if (outcome === 'accepted') {
                    showToast("অ্যাপ ইনস্টল সফলভাবে শুরু হয়েছে! 🎉", "success");
                }
                deferredInstallPrompt = null;
            } else {
                // যদি ব্রাউজার অলরেডি ইনস্টল থাকে অথবা সাপোর্ট না করে
                showToast("অ্যাপটি ইতিমধ্যে ইনস্টল করা আছে অথবা ব্রাউজার মেনু থেকে 'Add to Home Screen' করুন!", "info");
            }
        }

        // ── TOUCH RIPPLE WAVE EFFECT ──
        document.addEventListener('click', function(e) {
            const target = e.target.closest('.btn, .card, .cat-box, .sort-btn');
            if (!target) return;
            const circle = document.createElement('span');
            const diameter = Math.max(target.clientWidth, target.clientHeight);
            const radius = diameter / 2;
            circle.style.width = circle.style.height = `${diameter}px`;
            circle.style.left = `${e.clientX - target.getBoundingClientRect().left - radius}px`;
            circle.style.top = `${e.clientY - target.getBoundingClientRect().top - radius}px`;
            circle.className = 'ripple-wave';
            target.style.position = 'relative';
            target.style.overflow = 'hidden';
            target.appendChild(circle);
            setTimeout(() => circle.remove(), 500);
        });
    
