/* Migrated verbatim from inline <script id="bmh-v62"> (original index.html line 28097). Classic script: shares global scope with the other legacy scripts. */
        /* ═══ BUSSID Mods Hub V6.2 — author inspection, category-based rejection, strict link validation, guided upload wizard, feed restoration ═══ */
        (function() {
            'use strict';
            const g = id => document.getElementById(id);
            const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
            const el = (tag, cls, txt) => {
                const e = document.createElement(tag);
                if (cls) e.className = cls;
                if (txt != null) e.textContent = txt;
                return e;
            };
            const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            } [c]));
            const toast = (m, t) => {
                try {
                    showToast(m, t);
                } catch (_) {}
            };
            const isAdmin = () => {
                try {
                    return typeof _isAdminUser === 'function' && _isAdminUser();
                } catch (_) {
                    return false;
                }
            };
            const uid = () => (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : null;
            const lang = () => window.bmhLang === 'bn' ? 'bn' : 'en';
            const FV = () => firebase.firestore.FieldValue;
            const fmtDT = ts => {
                try {
                    const d = ts && ts.toDate ? ts.toDate() : (ts ? new Date(ts) : null);
                    return d ? d.toLocaleString(lang() === 'bn' ? 'bn-BD' : 'en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                    }) : '—';
                } catch (_) {
                    return '—';
                }
            };

            /* ───────── generic modal shell (re-uses the app's .modal-backdrop / .modal-sheet look) ───────── */
            function shell(id, wide) {
                let m = g(id);
                if (m) return m;
                m = el('div', 'modal-backdrop hidden');
                m.id = id;
                m.setAttribute('role', 'dialog');
                m.setAttribute('aria-modal', 'true');
                const sh = el('div', 'modal-sheet bmh62-sheet');
                sh.style.cssText = 'padding:0;max-height:92vh;display:flex;flex-direction:column' + (wide ? ';max-width:640px' : '');
                m.appendChild(sh);
                m.addEventListener('mousedown', e => {
                    if (e.target === m) m.classList.add('hidden');
                });
                document.body.appendChild(m);
                return m;
            }
            const sheetOf = m => m.querySelector('.bmh62-sheet');

            /* ═════════ UPDATE 3 · strict download-link validation (hostname based, URL API) ═════════ */
            const YT = ['youtube.com', 'youtu.be', 'youtube-nocookie.com'];
            const TG = ['t.me', 'telegram.me', 'telegram.dog', 'telegram.org', 'telegram.com'];
            const hostIn = (h, list) => list.some(d => h === d || h.endsWith('.' + d));
            const MSG_YT = 'YouTube links are not accepted as download links. Please provide a valid download link.';
            const MSG_TG = 'Telegram links are not accepted as download links. Please provide a valid direct download destination.';
            window.bmhCheckDownloadUrl = function(raw) {
                let s = String(raw == null ? '' : raw).trim();
                if (!s) return {
                    ok: true,
                    empty: true
                };
                if (/^tg:/i.test(s)) return {
                    ok: false,
                    code: 'telegram',
                    msg: MSG_TG
                };
                if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
                let u;
                try {
                    u = new URL(s);
                } catch (_) {
                    return {
                        ok: false,
                        code: 'invalid',
                        msg: 'This is not a valid link. Enter the full link (https://…).'
                    };
                }
                if (u.protocol !== 'http:' && u.protocol !== 'https:') return {
                    ok: false,
                    code: 'invalid',
                    msg: 'This is not a valid link. Enter the full link (https://…).'
                };
                const h = u.hostname.toLowerCase().replace(/\.$/, '');
                if (hostIn(h, YT)) return {
                    ok: false,
                    code: 'youtube',
                    msg: MSG_YT
                };
                if (hostIn(h, TG)) return {
                    ok: false,
                    code: 'telegram',
                    msg: MSG_TG
                };
                if (h.indexOf('.') < 0 || h.length < 4) return {
                    ok: false,
                    code: 'invalid',
                    msg: 'This is not a valid link. Enter the full link (https://…).'
                };
                return {
                    ok: true,
                    host: h,
                    href: u.href
                };
            };
            /* inline error under every download row, validated while typing */
            function paintDlRow(row) {
                const inp = row.querySelector('.dl-url-inp');
                if (!inp) return {
                    ok: true
                };
                let box = row.querySelector('.bmh62-dl-err');
                if (!box) {
                    box = el('div', 'bmh62-dl-err');
                    box.setAttribute('role', 'alert');
                    box.hidden = true;
                    inp.insertAdjacentElement('afterend', box);
                }
                const r = window.bmhCheckDownloadUrl(inp.value);
                const bad = !r.ok;
                box.hidden = !bad;
                box.textContent = bad ? (typeof window.t === 'function' ? window.t(r.msg) : r.msg) : '';
                inp.setAttribute('aria-invalid', bad ? 'true' : 'false');
                row.classList.toggle('bmh62-bad', bad);
                return r;
            }
            document.addEventListener('input', e => {
                const inp = e.target && e.target.closest && e.target.closest('#download-links-container .dl-url-inp');
                if (inp) paintDlRow(inp.closest('.dl-group'));
            });

            /* ═════════ UPDATE 2 · rejection catalog (bilingual) ═════════ */
            const C = (id, en, bn, fixEn, fixBn, items) => ({
                id,
                en,
                bn,
                fixEn,
                fixBn,
                items: items.map((x, i) => ({
                    id: id + '_' + (i + 1),
                    en: x[0],
                    bn: x[1],
                    msgEn: x[2] || '',
                    msgBn: x[3] || ''
                }))
            });
            const CAT = [
                C('dl', 'Download Link Issues', 'ডাউনলোড লিংক সমস্যা', 'Please correct the download link and submit your post again.', 'অনুগ্রহ করে ডাউনলোড লিংকটি ঠিক করে পোস্টটি আবার জমা দিন।', [
                    ['Download link is missing.', 'ডাউনলোড লিংক দেওয়া হয়নি।'],
                    ['Invalid download link.', 'ডাউনলোড লিংকটি সঠিক নয়।'],
                    ['Personal Telegram profile link used instead of an actual download link.', 'আসল ডাউনলোড লিংকের বদলে ব্যক্তিগত টেলিগ্রাম প্রোফাইল লিংক দেওয়া হয়েছে।',
                        'Your post was rejected because you provided a personal Telegram profile link instead of a valid direct download link. Please replace it with a valid download destination and submit your post again.',
                        'আপনার পোস্ট বাতিল করা হয়েছে কারণ আপনি সরাসরি ডাউনলোড লিংকের বদলে একটি ব্যক্তিগত টেলিগ্রাম প্রোফাইল লিংক দিয়েছেন। অনুগ্রহ করে এটি পরিবর্তন করে একটি বৈধ ডাউনলোড লিংক দিয়ে পোস্টটি আবার জমা দিন।'
                    ],
                    ['Telegram channel or group link used as a download destination.', 'ডাউনলোডের গন্তব্য হিসেবে টেলিগ্রাম চ্যানেল বা গ্রুপের লিংক দেওয়া হয়েছে।',
                        'Your post was rejected because a Telegram channel or group link was used as the download destination. Please provide a valid direct download link and submit your post again.',
                        'আপনার পোস্ট বাতিল করা হয়েছে কারণ ডাউনলোডের গন্তব্য হিসেবে একটি টেলিগ্রাম চ্যানেল বা গ্রুপের লিংক দেওয়া হয়েছে। অনুগ্রহ করে সরাসরি ডাউনলোড লিংক দিয়ে পোস্টটি আবার জমা দিন।'
                    ],
                    ['YouTube video link used as a download link.', 'ডাউনলোড লিংক হিসেবে ইউটিউব ভিডিওর লিংক দেওয়া হয়েছে।',
                        'Your post was rejected because a YouTube video link was used as the download link. Please provide a valid download link and submit your post again.',
                        'আপনার পোস্ট বাতিল করা হয়েছে কারণ ডাউনলোড লিংক হিসেবে একটি ইউটিউব ভিডিওর লিংক দেওয়া হয়েছে। অনুগ্রহ করে বৈধ ডাউনলোড লিংক দিয়ে পোস্টটি আবার জমা দিন।'
                    ],
                    ['Google Drive link is inaccessible.', 'গুগল ড্রাইভ লিংকটি খোলা যাচ্ছে না (অ্যাক্সেস নেই)।'],
                    ['MediaFire link is unavailable or broken.', 'মিডিয়াফায়ার লিংকটি পাওয়া যাচ্ছে না বা ভাঙা।'],
                    ['Download link redirects to an unrelated website.', 'ডাউনলোড লিংক একটি সম্পর্কহীন ওয়েবসাইটে নিয়ে যাচ্ছে।'],
                    ['Download link requires unnecessary registration.', 'ডাউনলোড লিংকে অপ্রয়োজনীয় নিবন্ধন করতে হচ্ছে।'],
                    ['Multiple download links are confusing or incorrect.', 'একাধিক ডাউনলোড লিংক বিভ্রান্তিকর বা ভুল।'],
                    ['Download link does not contain the advertised file.', 'ডাউনলোড লিংকে বিজ্ঞাপিত ফাইলটি নেই।'],
                    ['Other download link issue.', 'ডাউনলোড লিংকের অন্য কোনো সমস্যা।']
                ]),
                C('info', 'Post Information Issues', 'পোস্টের তথ্যের সমস্যা', 'Please update the post information and submit it again.', 'অনুগ্রহ করে পোস্টের তথ্য হালনাগাদ করে আবার জমা দিন।', [
                    ['Post title is too short.', 'পোস্টের শিরোনাম খুব ছোট।'],
                    ['Post title is misleading.', 'পোস্টের শিরোনাম বিভ্রান্তিকর।'],
                    ['Incorrect category selected.', 'ভুল ক্যাটাগরি বাছাই করা হয়েছে।'],
                    ['Description is missing.', 'বিবরণ দেওয়া হয়নি।'],
                    ['Description is incomplete.', 'বিবরণ অসম্পূর্ণ।'],
                    ['Description contains irrelevant information.', 'বিবরণে অপ্রাসঙ্গিক তথ্য আছে।'],
                    ['Incorrect version information.', 'ভার্সনের তথ্য ভুল।'],
                    ['Incorrect file size information.', 'ফাইলের সাইজের তথ্য ভুল।'],
                    ['Required information is missing.', 'প্রয়োজনীয় তথ্য অনুপস্থিত।'],
                    ['Duplicate post.', 'ডুপ্লিকেট পোস্ট।'],
                    ['Other information issue.', 'তথ্য-সংক্রান্ত অন্য কোনো সমস্যা।']
                ]),
                C('img', 'Image and Thumbnail Issues', 'ছবি ও থাম্বনেইল সমস্যা', 'Please upload clear, correct images and submit your post again.', 'অনুগ্রহ করে স্পষ্ট ও সঠিক ছবি আপলোড করে পোস্টটি আবার জমা দিন।', [
                    ['Thumbnail is missing.', 'থাম্বনেইল দেওয়া হয়নি।'],
                    ['Image quality is too low.', 'ছবির মান খুব নিম্ন।'],
                    ['Image is blurry or unreadable.', 'ছবি ঝাপসা বা পড়ার অযোগ্য।'],
                    ['Thumbnail does not match the uploaded mod.', 'থাম্বনেইল আপলোড করা মডের সাথে মেলে না।'],
                    ['Incorrect screenshot uploaded.', 'ভুল স্ক্রিনশট আপলোড করা হয়েছে।'],
                    ['Watermark or branding violation.', 'ওয়াটারমার্ক বা ব্র্যান্ডিং নিয়ম লঙ্ঘন।'],
                    ['Copyright or ownership concern.', 'কপিরাইট বা মালিকানা নিয়ে উদ্বেগ।'],
                    ['Inappropriate image.', 'অনুপযুক্ত ছবি।'],
                    ['Other image issue.', 'ছবির অন্য কোনো সমস্যা।']
                ]),
                C('file', 'File and Content Issues', 'ফাইল ও কনটেন্ট সমস্যা', 'Please check your file and submit your post again.', 'অনুগ্রহ করে আপনার ফাইলটি যাচাই করে পোস্টটি আবার জমা দিন।', [
                    ['Uploaded file is corrupted.', 'আপলোড করা ফাইলটি নষ্ট (corrupted)।'],
                    ['File is inaccessible.', 'ফাইলটি অ্যাক্সেস করা যাচ্ছে না।'],
                    ['File does not match the description.', 'ফাইল বিবরণের সাথে মেলে না।'],
                    ['Incorrect file uploaded.', 'ভুল ফাইল আপলোড করা হয়েছে।'],
                    ['Unsupported file format.', 'ফাইলের ফরম্যাট সমর্থিত নয়।'],
                    ['Mod appears incomplete.', 'মডটি অসম্পূর্ণ মনে হচ্ছে।'],
                    ['Required files are missing.', 'প্রয়োজনীয় ফাইল অনুপস্থিত।'],
                    ['Other file issue.', 'ফাইলের অন্য কোনো সমস্যা।']
                ]),
                C('compat', 'BUSSID Compatibility Issues', 'BUSSID সামঞ্জস্য সমস্যা', 'Please correct the compatibility details and submit your post again.', 'অনুগ্রহ করে সামঞ্জস্যের তথ্য ঠিক করে পোস্টটি আবার জমা দিন।', [
                    ['Not compatible with the advertised BUSSID version.', 'বিজ্ঞাপিত BUSSID ভার্সনের সাথে সামঞ্জস্যপূর্ণ নয়।'],
                    ['Incorrect mod type.', 'মডের ধরন ভুল।'],
                    ['Incorrect installation information.', 'ইনস্টলেশনের তথ্য ভুল।'],
                    ['Missing compatibility details.', 'সামঞ্জস্যের তথ্য অনুপস্থিত।'],
                    ['Mod does not match the selected category.', 'মডটি বাছাই করা ক্যাটাগরির সাথে মেলে না।'],
                    ['Other compatibility issue.', 'সামঞ্জস্য-সংক্রান্ত অন্য কোনো সমস্যা।']
                ]),
                C('rules', 'Rules and Community Guidelines', 'নিয়ম ও কমিউনিটি নির্দেশিকা', 'Please review our community guidelines and submit a corrected post.', 'অনুগ্রহ করে আমাদের কমিউনিটি নির্দেশিকা দেখে সংশোধিত পোস্ট জমা দিন।', [
                    ['Contains misleading information.', 'বিভ্রান্তিকর তথ্য আছে।'],
                    ['Contains unauthorized promotional content.', 'অননুমোদিত প্রচারমূলক কনটেন্ট আছে।'],
                    ['Contains spam.', 'স্প্যাম আছে।'],
                    ['Contains unrelated external links.', 'অপ্রাসঙ্গিক বাইরের লিংক আছে।'],
                    ['Contains inappropriate content.', 'অনুপযুক্ত কনটেন্ট আছে।'],
                    ['Potential copyright infringement.', 'সম্ভাব্য কপিরাইট লঙ্ঘন।'],
                    ['Violates community posting guidelines.', 'কমিউনিটির পোস্টিং নির্দেশিকা লঙ্ঘন করেছে।'],
                    ['Other guideline violation.', 'নির্দেশিকার অন্য কোনো লঙ্ঘন।']
                ]),
                C('other', 'Other Issues', 'অন্যান্য সমস্যা', 'Please review your post and submit it again.', 'অনুগ্রহ করে পোস্টটি দেখে আবার জমা দিন।', [
                    ['Something else.', 'অন্য কোনো কারণ।']
                ])
            ];
            window.bmhRejectionCatalog = CAT;
            const trimDot = s => String(s || '').trim().replace(/\.+$/, '');
            /* builds the user-facing explanation in BOTH languages */
            function buildRejectMessage(title, cat, item, custom) {
                title = String(title || '').slice(0, 80);
                custom = String(custom || '').trim();
                let en, bn;
                if (item) {
                    if (item.msgEn) {
                        en = item.msgEn;
                        bn = item.msgBn;
                    } else {
                        en = 'Your post "' + title + '" was rejected because: ' + trimDot(item.en) + '. ' + cat.fixEn;
                        bn = 'আপনার পোস্ট "' + title + '" বাতিল করা হয়েছে। কারণ: ' + trimDot(item.bn) + '। ' + cat.fixBn;
                    }
                    if (custom) {
                        en += ' Admin note: ' + custom;
                        bn += ' অ্যাডমিনের মন্তব্য: ' + custom;
                    }
                } else {
                    en = 'Your post "' + title + '" was rejected. ' + custom;
                    bn = 'আপনার পোস্ট "' + title + '" বাতিল করা হয়েছে। ' + custom;
                }
                return {
                    en,
                    bn
                };
            }
            window.bmhBuildRejectMessage = buildRejectMessage;

            /* atomic: post status + private rejection record + user notification, with duplicate-rejection guard */
            let rejectBusy = false;
            async function commitRejection(pid, d) {
                if (rejectBusy) return {
                    dup: true
                };
                rejectBusy = true;
                try {
                    const me = uid();
                    if (!me || !isAdmin()) throw Object.assign(new Error('Admin access required!'), {
                        code: 'not-admin'
                    });
                    const postRef = db.collection('posts').doc(pid),
                        rejRef = db.collection('postRejections').doc(pid),
                        nRef = db.collection('notifications').doc();
                    let res = null;
                    await db.runTransaction(async tx => {
                        const snap = await tx.get(postRef);
                        if (!snap.exists) throw Object.assign(new Error('Post not found!'), {
                            code: 'not-found'
                        });
                        const p = snap.data() || {};
                        if (p.status !== 'pending') {
                            res = {
                                dup: true,
                                status: p.status
                            };
                            return;
                        }
                        if (!p.authorId) throw new Error('Author not found for this post');
                        tx.update(postRef, {
                            status: 'rejected',
                            rejectedAt: FV().serverTimestamp(),
                            rejectedBy: me
                        });
                        tx.set(rejRef, {
                            postId: pid,
                            authorId: p.authorId,
                            postTitle: String(p.title || '').slice(0, 120),
                            categoryId: d.cat ? d.cat.id : 'other',
                            categoryEn: d.cat ? d.cat.en : 'Other Issues',
                            categoryBn: d.cat ? d.cat.bn : 'অন্যান্য সমস্যা',
                            reasonId: d.item ? d.item.id : 'custom',
                            reasonEn: d.item ? d.item.en : 'Custom reason',
                            reasonBn: d.item ? d.item.bn : 'কাস্টম কারণ',
                            customReason: d.custom || '',
                            messageEn: d.msg.en,
                            messageBn: d.msg.bn,
                            adminId: me,
                            createdAt: FV().serverTimestamp()
                        });
                        tx.set(nRef, {
                            userId: p.authorId,
                            type: 'rejected',
                            postId: pid,
                            title: 'Post Not Approved',
                            titleBn: 'পোস্ট অনুমোদিত হয়নি',
                            message: d.msg.en,
                            messageBn: d.msg.bn,
                            read: false,
                            createdAt: FV().serverTimestamp(),
                            sentBy: me,
                            fromAdmin: true
                        });
                        res = {
                            ok: true,
                            authorId: p.authorId,
                            title: p.title
                        };
                    });
                    return res || {};
                } finally {
                    rejectBusy = false;
                }
            }

            /* ── Reject dialog (step 1 category → step 2 reason → review → confirm) ── */
            const RJ = {
                pid: null,
                post: null,
                cat: null,
                item: null,
                custom: false,
                text: '',
                prev: 'en'
            };

            function rjMsg() {
                const t = RJ.text.trim();
                if (RJ.custom) return t.length >= 10 ? buildRejectMessage(RJ.post.title, null, null, t) : null;
                if (!RJ.item) return null;
                return buildRejectMessage(RJ.post.title, RJ.cat, RJ.item, t);
            }

            function renderReject() {
                const m = shell('bmh-rj-modal', true),
                    sh = sheetOf(m);
                sh.textContent = '';
                const bn = lang() === 'bn';
                const hd = el('div', 'bmh62-hd');
                const h = el('div', 'bmh62-hd-t');
                h.innerHTML = '<i class="fas fa-ban" aria-hidden="true"></i> ';
                h.appendChild(document.createTextNode('Reject Post'));
                const x = el('button', 'icon-btn');
                x.type = 'button';
                x.setAttribute('aria-label', 'Close');
                x.innerHTML = '<i class="fas fa-times"></i>';
                x.onclick = () => m.classList.add('hidden');
                hd.append(h, x);
                const body = el('div', 'bmh62-body');
                const info = el('div', 'bmh62-sub');
                info.textContent = (RJ.post.title || 'Untitled') + ' · ' + (RJ.post.authorName || 'Unknown');
                info.setAttribute('data-no-i18n', '');
                body.appendChild(info);
                body.appendChild(el('div', 'bmh62-lbl', '1. Problem category'));
                const grid = el('div', 'bmh62-cats');
                CAT.forEach(c => {
                    const b = el('button', 'bmh62-cat' + (RJ.cat === c ? ' on' : ''));
                    b.type = 'button';
                    b.setAttribute('aria-pressed', RJ.cat === c ? 'true' : 'false');
                    b.textContent = bn ? c.bn : c.en;
                    b.setAttribute('data-no-i18n', '');
                    b.onclick = () => {
                        if (RJ.cat !== c) {
                            RJ.cat = c;
                            RJ.item = null;
                            RJ.custom = false;
                        }
                        renderReject();
                    };
                    grid.appendChild(b);
                });
                body.appendChild(grid);
                if (RJ.cat || RJ.custom) {
                    body.appendChild(el('div', 'bmh62-lbl', '2. Reason'));
                    const list = el('div', 'bmh62-reasons');
                    list.setAttribute('role', 'radiogroup');
                    (RJ.cat ? RJ.cat.items : []).forEach(it => {
                        const lb = el('label', 'bmh62-reason' + (RJ.item === it && !RJ.custom ? ' on' : ''));
                        const r = el('input');
                        r.type = 'radio';
                        r.name = 'bmh-rj-reason';
                        r.checked = RJ.item === it && !RJ.custom;
                        r.onchange = () => {
                            RJ.item = it;
                            RJ.custom = false;
                            renderReject();
                        };
                        const sp = el('span', '', bn ? it.bn : it.en);
                        sp.setAttribute('data-no-i18n', '');
                        lb.append(r, sp);
                        list.appendChild(lb);
                    });
                    const cl = el('label', 'bmh62-reason bmh62-custom' + (RJ.custom ? ' on' : ''));
                    const cr = el('input');
                    cr.type = 'radio';
                    cr.name = 'bmh-rj-reason';
                    cr.checked = RJ.custom;
                    cr.onchange = () => {
                        RJ.custom = true;
                        RJ.item = null;
                        renderReject();
                    };
                    cl.append(cr, el('span', '', 'Write Custom Reason'));
                    list.appendChild(cl);
                    body.appendChild(list);
                    if (RJ.custom || RJ.item) {
                        const ta = el('textarea', 'inp');
                        ta.rows = 3;
                        ta.maxLength = 500;
                        ta.id = 'bmh-rj-text';
                        ta.value = RJ.text;
                        ta.placeholder = RJ.custom ? 'Describe exactly what is wrong (min 10 characters)…' : 'Optional note for the author…';
                        ta.setAttribute('aria-label', RJ.custom ? 'Custom reason' : 'Optional note');
                        ta.oninput = () => {
                            RJ.text = ta.value;
                            updatePrev();
                        };
                        body.appendChild(ta);
                    }
                }
                const pv = el('div', 'bmh62-prev');
                pv.id = 'bmh-rj-prev';
                body.appendChild(el('div', 'bmh62-lbl', 'Final message to the author'));
                const tabs = el('div', 'bmh62-tabs');
                ['en', 'bn'].forEach(k => {
                    const b = el('button', 'bmh62-tab' + (RJ.prev === k ? ' on' : ''), k === 'en' ? 'English' : 'বাংলা');
                    b.type = 'button';
                    b.setAttribute('data-no-i18n', '');
                    b.onclick = () => {
                        RJ.prev = k;
                        renderReject();
                    };
                    tabs.appendChild(b);
                });
                body.append(tabs, pv);
                const ft = el('div', 'bmh62-ft');
                const cancel = el('button', 'btn btn-ghost', 'Cancel');
                cancel.type = 'button';
                cancel.onclick = () => m.classList.add('hidden');
                const go = el('button', 'btn btn-danger', 'Review & Reject');
                go.type = 'button';
                go.id = 'bmh-rj-go';
                go.onclick = openConfirm;
                ft.append(cancel, go);
                sh.append(hd, body, ft);
                updatePrev();
                m.classList.remove('hidden');
            }

            function updatePrev() {
                const pv = g('bmh-rj-prev'),
                    go = g('bmh-rj-go');
                if (!pv) return;
                const msg = rjMsg();
                pv.textContent = msg ? msg[RJ.prev] : (RJ.custom ? 'Write at least 10 characters to continue.' : 'Select a category and a reason to see the message.');
                pv.classList.toggle('empty', !msg);
                if (go) go.disabled = !msg;
            }

            function openConfirm() {
                const msg = rjMsg();
                if (!msg) {
                    toast('Select a reason or write a custom reason first.', 'warn');
                    return;
                }
                const m = shell('bmh-rj-confirm', true),
                    sh = sheetOf(m);
                sh.textContent = '';
                m.style.zIndex = '2600';
                const bn = lang() === 'bn';
                const hd = el('div', 'bmh62-hd');
                const h = el('div', 'bmh62-hd-t');
                h.innerHTML = '<i class="fas fa-triangle-exclamation" aria-hidden="true"></i> ';
                h.appendChild(document.createTextNode('Confirm Rejection'));
                hd.appendChild(h);
                const body = el('div', 'bmh62-body');
                const rows = [
                    ['Post title', RJ.post.title || 'Untitled', 1],
                    ['Author', RJ.post.authorName || 'Unknown', 1],
                    ['Problem category', RJ.cat ? (bn ? RJ.cat.bn : RJ.cat.en) : (bn ? 'অন্যান্য সমস্যা' : 'Other Issues'), 1],
                    ['Reason', RJ.custom ? (bn ? 'কাস্টম কারণ' : 'Custom reason') : (bn ? RJ.item.bn : RJ.item.en), 1]
                ];
                const dl = el('dl', 'bmh62-dl');
                rows.forEach(r => {
                    dl.appendChild(el('dt', '', r[0]));
                    const dd = el('dd', '', r[1]);
                    dd.setAttribute('data-no-i18n', '');
                    dl.appendChild(dd);
                });
                body.appendChild(dl);
                body.appendChild(el('div', 'bmh62-lbl', 'Final message to the author'));
                const pv = el('div', 'bmh62-prev', msg[lang()]);
                pv.setAttribute('data-no-i18n', '');
                body.appendChild(pv);
                const ft = el('div', 'bmh62-ft');
                const cancel = el('button', 'btn btn-ghost', 'Cancel');
                cancel.type = 'button';
                cancel.onclick = () => m.classList.add('hidden');
                const ok = el('button', 'btn btn-danger', 'Confirm Rejection');
                ok.type = 'button';
                ok.onclick = async () => {
                    ok.disabled = true;
                    cancel.disabled = true;
                    ok.textContent = '…';
                    try {
                        const r = await commitRejection(RJ.pid, {
                            cat: RJ.custom ? null : RJ.cat,
                            item: RJ.custom ? null : RJ.item,
                            custom: RJ.text.trim(),
                            msg
                        });
                        if (r.dup) toast(r.status ? 'This post was already processed (status: ' + r.status + ').' : 'Rejection already in progress.', 'warn');
                        else toast('Post rejected', 'warn');
                        m.classList.add('hidden');
                        g('bmh-rj-modal') && g('bmh-rj-modal').classList.add('hidden');
                        try {
                            admCloseReviewModal();
                        } catch (_) {}
                        try {
                            if (window.bmhAudit) window.bmhAudit('post.reject', 'post', RJ.pid, RJ.item ? RJ.item.id : 'custom');
                        } catch (_) {}
                        try {
                            admLoadPosts();
                            admLoadPendingBadge();
                        } catch (_) {}
                    } catch (e) {
                        console.warn('reject failed', e);
                        toast(e && e.code === 'permission-denied' ? 'Permission denied — check the Firestore rules for postRejections and notifications.' : ((e && e.message) || 'Failed') , 'error');
                        ok.disabled = false;
                        cancel.disabled = false;
                        ok.textContent = 'Confirm Rejection';
                    }
                };
                ft.append(cancel, ok);
                sh.append(hd, body, ft);
                m.classList.remove('hidden');
            }
            window.bmhOpenRejectDialog = async function(pid) {
                if (!isAdmin() || !ID_RE.test(String(pid))) {
                    toast('Admin access required!', 'error');
                    return;
                }
                try {
                    const s = await db.collection('posts').doc(pid).get();
                    if (!s.exists) {
                        toast('Post not found!', 'error');
                        return;
                    }
                    const p = s.data();
                    if (p.status !== 'pending') {
                        toast('Only pending posts can be rejected (status: ' + p.status + ').', 'warn');
                        return;
                    }
                    RJ.pid = pid;
                    RJ.post = {
                        title: p.title,
                        authorName: p.authorName,
                        authorId: p.authorId
                    };
                    RJ.cat = null;
                    RJ.item = null;
                    RJ.custom = false;
                    RJ.text = '';
                    RJ.prev = lang();
                    renderReject();
                } catch (e) {
                    toast('Failed to load post', 'error');
                }
            };

            /* ═════════ UPDATE 1 · admin → author profile + notification composer ═════════ */
            window.admViewAuthorProfile = function(authorId) {
                if (!isAdmin()) {
                    toast('Admin access required!', 'error');
                    return;
                }
                if (!ID_RE.test(String(authorId || ''))) {
                    toast('Author not found for this post', 'warn');
                    return;
                }
                try {
                    admCloseReviewModal();
                } catch (_) {}
                if (typeof viewUser === 'function') viewUser(String(authorId));
            };
            const TPL = [{
                id: 'thanks',
                en: ['Thank you for your contribution', 'Thank you for sharing your work with the BUSSID Mods Hub community. We really appreciate it!'],
                bn: ['আপনার অবদানের জন্য ধন্যবাদ', 'BUSSID Mods Hub কমিউনিটির সাথে আপনার কাজ শেয়ার করার জন্য ধন্যবাদ। আমরা সত্যিই কৃতজ্ঞ!']
            }, {
                id: 'rules',
                en: ['Please follow the community guidelines', 'We noticed something that does not follow our community guidelines. Please review the rules before posting again.'],
                bn: ['অনুগ্রহ করে কমিউনিটি নির্দেশিকা মেনে চলুন', 'আমরা এমন কিছু লক্ষ্য করেছি যা আমাদের কমিউনিটি নির্দেশিকার সাথে মেলে না। আবার পোস্ট করার আগে অনুগ্রহ করে নিয়মগুলো দেখে নিন।']
            }, {
                id: 'fix',
                en: ['Your post needs an update', 'Please update your post details (links, images or description) so that we can review it again.'],
                bn: ['আপনার পোস্ট হালনাগাদ করা দরকার', 'অনুগ্রহ করে আপনার পোস্টের তথ্য (লিংক, ছবি বা বিবরণ) হালনাগাদ করুন, যাতে আমরা আবার পর্যালোচনা করতে পারি।']
            }, {
                id: 'congrats',
                en: ['Congratulations!', 'Great work! Your mods are loved by the community. Keep creating!'],
                bn: ['অভিনন্দন!', 'দারুণ কাজ! কমিউনিটি আপনার মডগুলো পছন্দ করছে। এভাবেই চালিয়ে যান!']
            }, {
                id: 'account',
                en: ['Account notice', 'This is a notice about your account. Please contact support if you have any questions.'],
                bn: ['অ্যাকাউন্ট সংক্রান্ত নোটিশ', 'এটি আপনার অ্যাকাউন্ট সংক্রান্ত একটি নোটিশ। কোনো প্রশ্ন থাকলে অনুগ্রহ করে সহায়তা কেন্দ্রে যোগাযোগ করুন।']
            }];
            window.bmhOpenNotifyComposer = function(targetUid, targetName) {
                if (!isAdmin()) {
                    toast('Admin access required!', 'error');
                    return;
                }
                if (!ID_RE.test(String(targetUid || ''))) {
                    toast('User not found', 'warn');
                    return;
                }
                const m = shell('bmh-nc-modal', true),
                    sh = sheetOf(m);
                sh.textContent = '';
                const hd = el('div', 'bmh62-hd');
                const h = el('div', 'bmh62-hd-t');
                h.innerHTML = '<i class="fas fa-bell" aria-hidden="true"></i> ';
                h.appendChild(document.createTextNode('Send Notification'));
                const x = el('button', 'icon-btn');
                x.type = 'button';
                x.setAttribute('aria-label', 'Close');
                x.innerHTML = '<i class="fas fa-times"></i>';
                x.onclick = () => m.classList.add('hidden');
                hd.append(h, x);
                const body = el('div', 'bmh62-body');
                const to = el('div', 'bmh62-sub');
                to.appendChild(document.createTextNode('To: '));
                const nm = el('b', '', targetName || 'User');
                nm.setAttribute('data-no-i18n', '');
                to.appendChild(nm);
                body.appendChild(to);
                const lab = (txt, id) => {
                    const l = el('label', 'bmh62-lbl', txt);
                    l.htmlFor = id;
                    return l;
                };
                body.appendChild(lab('Template', 'bmh-nc-tpl'));
                const sel = el('select', 'inp');
                sel.id = 'bmh-nc-tpl';
                const o0 = el('option', '', 'Custom notification');
                o0.value = '';
                sel.appendChild(o0);
                TPL.forEach(t => {
                    const o = el('option');
                    o.value = t.id;
                    o.textContent = lang() === 'bn' ? t.bn[0] : t.en[0];
                    o.setAttribute('data-no-i18n', '');
                    sel.appendChild(o);
                });
                body.appendChild(sel);
                body.appendChild(lab('Title', 'bmh-nc-title'));
                const ti = el('input', 'inp');
                ti.id = 'bmh-nc-title';
                ti.maxLength = 100;
                body.appendChild(ti);
                body.appendChild(lab('Message', 'bmh-nc-msg'));
                const ms = el('textarea', 'inp');
                ms.id = 'bmh-nc-msg';
                ms.rows = 4;
                ms.maxLength = 500;
                body.appendChild(ms);
                body.appendChild(lab('Button Text (Optional)', 'bmh-nc-bt'));
                const bt = el('input', 'inp');
                bt.id = 'bmh-nc-bt';
                bt.maxLength = 30;
                body.appendChild(bt);
                body.appendChild(lab('Button Link (Optional)', 'bmh-nc-bl'));
                const bl = el('input', 'inp');
                bl.id = 'bmh-nc-bl';
                bl.type = 'url';
                body.appendChild(bl);
                let tplId = '';
                sel.onchange = () => {
                    const t = TPL.find(x => x.id === sel.value);
                    tplId = t ? t.id : '';
                    if (t) {
                        const L = lang() === 'bn' ? t.bn : t.en;
                        ti.value = L[0];
                        ms.value = L[1];
                    }
                };
                const ft = el('div', 'bmh62-ft');
                const cancel = el('button', 'btn btn-ghost', 'Cancel');
                cancel.type = 'button';
                cancel.onclick = () => m.classList.add('hidden');
                const send = el('button', 'btn btn-primary');
                send.type = 'button';
                send.innerHTML = '<i class="fas fa-paper-plane"></i> ';
                send.appendChild(document.createTextNode('Send Notification'));
                send.onclick = async () => {
                    const title = ti.value.trim(),
                        message = ms.value.trim();
                    if (!title) {
                        toast('Please enter a notification title', 'warn');
                        ti.focus();
                        return;
                    }
                    if (!message) {
                        toast('Please enter a message', 'warn');
                        ms.focus();
                        return;
                    }
                    let link = bl.value.trim();
                    if (link && !(typeof bmhSafeUrl === 'function' && bmhSafeUrl(link))) {
                        toast('This is not a valid link. Enter the full link (https://…).', 'warn');
                        bl.focus();
                        return;
                    }
                    if (!isAdmin() || !uid()) {
                        toast('Admin access required!', 'error');
                        return;
                    }
                    send.disabled = true;
                    try {
                        const doc = {
                            userId: targetUid,
                            title,
                            message,
                            read: false,
                            createdAt: FV().serverTimestamp(),
                            sentBy: uid(),
                            target: 'specific',
                            type: 'admin',
                            fromAdmin: true,
                            adminLabel: 'Admin',
                            btnText: bt.value.trim(),
                            btnLink: link
                        };
                        const t = TPL.find(x => x.id === tplId);
                        if (t && ti.value.trim() === t.en[0] && ms.value.trim() === t.en[1]) {
                            doc.titleBn = t.bn[0];
                            doc.messageBn = t.bn[1];
                        } else if (t && ti.value.trim() === t.bn[0] && ms.value.trim() === t.bn[1]) {
                            doc.title = t.en[0];
                            doc.message = t.en[1];
                            doc.titleBn = t.bn[0];
                            doc.messageBn = t.bn[1];
                        }
                        await db.collection('notifications').add(doc);
                        toast('Notification sent ✅', 'success');
                        m.classList.add('hidden');
                    } catch (e) {
                        toast(e && e.code === 'permission-denied' ? 'Permission denied — only admins can send notifications.' : ((e && e.message) || 'Failed to send'), 'error');
                    } finally {
                        send.disabled = false;
                    }
                };
                ft.append(cancel, send);
                sh.append(hd, body, ft);
                m.classList.remove('hidden');
                setTimeout(() => sel.focus(), 60);
            };
            /* admin card on a profile: identity, activity, all posts (pending / approved / rejected) + Send Notification */
            window.bmhAdminProfileTools = async function(root, u, approvedPosts) {
                try {
                    if (!isAdmin() || !root || !u || !ID_RE.test(String(u.id || ''))) return;
                    const old = root.querySelector('.bmh62-admcard');
                    if (old) old.remove();
                    const card = el('section', 'bmh62-admcard');
                    card.setAttribute('aria-label', 'Admin tools');
                    const hd = el('div', 'bmh62-admhd');
                    hd.innerHTML = '<i class="fas fa-user-shield" aria-hidden="true"></i> ';
                    hd.appendChild(document.createTextNode('Admin view'));
                    const nb = el('button', 'btn btn-primary bmh62-notifybtn');
                    nb.type = 'button';
                    nb.innerHTML = '<i class="fas fa-bell"></i> ';
                    nb.appendChild(document.createTextNode('Send Notification'));
                    nb.onclick = () => window.bmhOpenNotifyComposer(u.id, u.name);
                    const dl = el('dl', 'bmh62-dl');
                    const add = (k, v, ns) => {
                        dl.appendChild(el('dt', '', k));
                        const dd = el('dd', '', v == null || v === '' ? '—' : String(v));
                        if (ns) dd.setAttribute('data-no-i18n', '');
                        dl.appendChild(dd);
                    };
                    add('Display name', u.name, 1);
                    add('User ID', u.id, 1);
                    add('Email', u.email, 1);
                    add('Account created', fmtDT(u.createdAt), 1);
                    add('Role', (u.role || 'user') + (u.badge ? ' / ' + u.badge : ''), 1);
                    add('Last seen', fmtDT(u.lastSeen || u.lastActive || (u.loginStreak && u.loginStreak.updatedAt)), 1);
                    add('Login streak', u.loginStreak && u.loginStreak.count != null ? u.loginStreak.count : '—', 1);
                    add('Bio', u.bio, 1);
                    add('Approved posts', approvedPosts ? approvedPosts.length : 0, 1);
                    if (u.banned || u.isBanned) add('Status', 'Banned');
                    card.append(hd, nb, dl);
                    const list = el('div', 'bmh62-plist');
                    list.appendChild(el('div', 'bmh62-lbl', 'Previous posts'));
                    const ld = el('div', 'bmh62-sub', 'Loading…');
                    list.appendChild(ld);
                    card.appendChild(list);
                    const hero = root.querySelector('.user-hero');
                    const anchor = root.querySelector('.bmh-publvl') || hero;
                    if (anchor) anchor.after(card);
                    else root.prepend(card);
                    try {
                        const s = await db.collection('posts').where('authorId', '==', String(u.id)).limit(60).get();
                        const rows = [];
                        s.forEach(d => rows.push({
                            id: d.id,
                            ...d.data()
                        }));
                        rows.sort((a, b) => ((b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0) - (a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0)));
                        ld.remove();
                        if (!rows.length) list.appendChild(el('div', 'bmh62-sub', 'No posts yet'));
                        const cls = {
                            approved: 'chip-ok',
                            pending: 'chip-pend',
                            rejected: 'chip-rej'
                        };
                        rows.forEach(p => {
                            const r = el('button', 'bmh62-prow');
                            r.type = 'button';
                            r.onclick = () => {
                                if (p.status === 'pending' && typeof admReviewPost === 'function') admReviewPost(p.id);
                                else if (typeof openPost === 'function') openPost(p.id);
                            };
                            const t = el('span', 'bmh62-prow-t', p.title || 'Untitled');
                            t.setAttribute('data-no-i18n', '');
                            const chip = el('span', 'chip ' + (cls[p.status] || 'chip-pend'), p.status === 'approved' ? 'Approved' : p.status === 'rejected' ? 'Rejected' : 'Pending Review');
                            const dt = el('span', 'bmh62-prow-d', fmtDT(p.createdAt));
                            dt.setAttribute('data-no-i18n', '');
                            r.append(t, chip, dt);
                            list.appendChild(r);
                        });
                    } catch (e) {
                        ld.textContent = e && e.code === 'permission-denied' ? 'Permission denied' : 'Failed to load';
                    }
                } catch (e) {
                    console.warn('admin profile tools', e);
                }
            };
            /* admin label + bilingual text in the recipient's notification list */
            window.bmhNotifLabel = function(n) {
                const adm = n && (n.fromAdmin || n.type === 'admin' || n.target === 'specific' || n.target === 'all');
                return adm ? '<span class="bmh62-adm-chip"><i class="fas fa-user-shield" aria-hidden="true"></i> Admin</span> ' : '';
            };
            window.bmhNotifPick = function(n, k) {
                const bn = lang() === 'bn';
                const alt = k === 'title' ? n.titleBn : n.messageBn;
                return bn && alt ? alt : (n[k] || '');
            };

            /* ═════════ rejected posts in "My Posts" + rejection details dialog (owner / admin only) ═════════ */
            const REJ = {};
            window.bmhLoadMyRejections = async function() {
                if (!uid() || !db) return;
                try {
                    const s = await db.collection('postRejections').where('authorId', '==', uid()).get();
                    s.forEach(d => {
                        REJ[d.id] = d.data();
                    });
                    delete REJ.__denied;
                } catch (e) {
                    REJ.__denied = true;
                }
            };
            const pickL = (r, k) => lang() === 'bn' ? (r[k + 'Bn'] || r[k + 'En'] || '') : (r[k + 'En'] || r[k + 'Bn'] || '');
            window.bmhRejectBlockHTML = function(p) {
                const r = REJ[p.id];
                if (!r) return '<div class="bmh62-rejbox"><div class="bmh62-rejrow"><i class="fas fa-circle-info"></i> ' + esc(REJ.__denied ? 'Rejection details are not available right now.' : 'This post was rejected.') + '</div><div class="bmh62-rejbtns"><button type="button" class="btn btn-sm bmh62-b1" onclick="bmhShowRejection(\'' + p.id + '\')"><i class="fas fa-circle-info"></i> View Rejection Details</button><button type="button" class="btn btn-sm bmh62-b2" onclick="openEditPost(\'' + p.id + '\')"><i class="fas fa-pen"></i> Edit and Resubmit</button></div></div>';
                const cust = r.customReason ? '<div class="bmh62-rejrow"><i class="fas fa-comment-dots"></i> ' + esc(r.customReason) + '</div>' : '';
                return '<div class="bmh62-rejbox"><div class="bmh62-rejrow"><i class="fas fa-calendar-xmark"></i> ' + esc(fmtDT(r.createdAt || p.rejectedAt)) + '</div><div class="bmh62-rejrow"><b>' + esc(pickL(r, 'category')) + '</b></div><div class="bmh62-rejrow">' + esc(pickL(r, 'reason')) + '</div>' + cust + '<div class="bmh62-rejbtns"><button type="button" class="btn btn-sm bmh62-b1" onclick="bmhShowRejection(\'' + p.id + '\')"><i class="fas fa-circle-info"></i> View Rejection Details</button><button type="button" class="btn btn-sm bmh62-b2" onclick="openEditPost(\'' + p.id + '\')"><i class="fas fa-pen"></i> Edit and Resubmit</button></div></div>';
            };
            window.bmhMyPostsDecorate = function(root) {
                try {
                    const cards = Array.from(root.querySelectorAll('[data-st]'));
                    if (!cards.length) return;
                    const cnt = k => cards.filter(c => k === 'all' || c.getAttribute('data-st') === k).length;
                    const bar = el('div', 'bmh62-stbar');
                    bar.setAttribute('role', 'tablist');
                    [
                        ['all', 'All'],
                        ['approved', 'Approved'],
                        ['pending', 'Pending Review'],
                        ['rejected', 'Rejected']
                    ].forEach(([k, label], i) => {
                        const b = el('button', 'bmh62-st' + (i === 0 ? ' on' : ''));
                        b.type = 'button';
                        b.setAttribute('role', 'tab');
                        b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
                        b.appendChild(document.createTextNode(label));
                        b.appendChild(el('span', 'bmh62-st-n', String(cnt(k))));
                        b.onclick = () => {
                            bar.querySelectorAll('.bmh62-st').forEach(x => {
                                x.classList.toggle('on', x === b);
                                x.setAttribute('aria-selected', x === b ? 'true' : 'false');
                            });
                            cards.forEach(c => {
                                c.style.display = (k === 'all' || c.getAttribute('data-st') === k) ? '' : 'none';
                            });
                        };
                        bar.appendChild(b);
                    });
                    root.prepend(bar);
                } catch (_) {}
            };
            window.bmhShowRejection = async function(pid) {
                if (!ID_RE.test(String(pid))) return;
                const m = shell('bmh-rd-modal', true),
                    sh = sheetOf(m);
                sh.textContent = '';
                const hd = el('div', 'bmh62-hd');
                const h = el('div', 'bmh62-hd-t');
                h.innerHTML = '<i class="fas fa-circle-xmark" aria-hidden="true"></i> ';
                h.appendChild(document.createTextNode('Rejection Details'));
                const x = el('button', 'icon-btn');
                x.type = 'button';
                x.setAttribute('aria-label', 'Close');
                x.innerHTML = '<i class="fas fa-times"></i>';
                x.onclick = () => m.classList.add('hidden');
                hd.append(h, x);
                const body = el('div', 'bmh62-body');
                body.appendChild(el('div', 'bmh62-sub', 'Loading…'));
                sh.append(hd, body);
                m.classList.remove('hidden');
                let r = REJ[pid];
                try {
                    if (!r) {
                        const d = await db.collection('postRejections').doc(pid).get();
                        if (d.exists) {
                            r = d.data();
                            REJ[pid] = r;
                        }
                    }
                } catch (e) {
                    body.textContent = '';
                    body.appendChild(el('div', 'bmh62-sub', e && e.code === 'permission-denied' ? 'You do not have access to these details.' : 'Failed to load'));
                    return;
                }
                body.textContent = '';
                if (!r) {
                    body.appendChild(el('div', 'bmh62-sub', 'No rejection details were found for this post.'));
                    return;
                }
                const badge = el('span', 'chip chip-rej');
                badge.innerHTML = '<i class="fas fa-times-circle"></i> ';
                badge.appendChild(document.createTextNode('Rejected'));
                body.appendChild(badge);
                const dl = el('dl', 'bmh62-dl');
                const add = (k, v) => {
                    dl.appendChild(el('dt', '', k));
                    const dd = el('dd', '', v || '—');
                    dd.setAttribute('data-no-i18n', '');
                    dl.appendChild(dd);
                };
                add('Post title', r.postTitle);
                add('Rejection date', fmtDT(r.createdAt));
                add('Problem category', pickL(r, 'category'));
                add('Reason', pickL(r, 'reason'));
                if (r.customReason) add('Admin note', r.customReason);
                body.appendChild(dl);
                body.appendChild(el('div', 'bmh62-lbl', 'Full explanation'));
                const pv = el('div', 'bmh62-prev', pickL(r, 'message'));
                pv.setAttribute('data-no-i18n', '');
                body.appendChild(pv);
                const ft = el('div', 'bmh62-ft');
                const close = el('button', 'btn btn-ghost', 'Close');
                close.type = 'button';
                close.onclick = () => m.classList.add('hidden');
                const ed = el('button', 'btn btn-primary');
                ed.type = 'button';
                ed.innerHTML = '<i class="fas fa-pen"></i> ';
                ed.appendChild(document.createTextNode('Edit and Resubmit'));
                ed.onclick = () => {
                    m.classList.add('hidden');
                    if (typeof openEditPost === 'function') openEditPost(pid);
                };
                if (r.authorId === uid()) ft.append(close, ed);
                else ft.append(close);
                sh.appendChild(body);
                sh.appendChild(ft);
            };
            document.addEventListener('bmh:langchange', () => {
                try {
                    const mp = g('myposts-view');
                    if (mp && mp.classList.contains('active') && typeof loadMyPosts === 'function') loadMyPosts();
                } catch (_) {}
            });

            /* ═════════ UPDATE 4 · guided multi-step upload with live checklist + preview ═════════ */
            const VER_RE = /^(?:v\s*)?\d{1,2}(?:\.\d{1,3}){0,3}\+?(?:\s*[-–]\s*(?:v\s*)?\d{1,2}(?:\.\d{1,3}){0,3})?$/i;
            const WZ = {
                step: 1,
                built: false,
                imgSig: '',
                imgOk: null,
                urls: [],
                raf: 0
            };
            const val = id => {
                const e = g(id);
                return e ? String(e.value || '').trim() : '';
            };
            const imgFiles = () => {
                const i = g('post-images');
                return i && i.files ? Array.from(i.files) : [];
            };
            const OKFMT = /^image\/(jpeg|png|webp|gif|bmp)$/i;

            function computeChecks() {
                const title = val('cr-title'),
                    cat = val('cr-cat'),
                    ver = val('cr-version'),
                    desc = val('cr-desc');
                const s1 = [{
                    id: 'title',
                    label: 'Title is provided',
                    ok: title.length > 0,
                    field: 'cr-title',
                    err: 'cr-title-err'
                }, {
                    id: 'titleq',
                    label: 'Title is sufficiently descriptive (at least 8 characters)',
                    ok: title.length >= 8 && /[A-Za-z\u0980-\u09FF]/.test(title),
                    field: 'cr-title'
                }, {
                    id: 'cat',
                    label: 'Category is selected',
                    ok: !!cat,
                    field: 'cr-cat',
                    err: 'cr-cat-err'
                }, {
                    id: 'ver',
                    label: 'BUSSID version information is valid',
                    ok: VER_RE.test(ver) || /^all(\s+versions)?$/i.test(ver),
                    field: 'cr-version',
                    err: 'cr-ver-err'
                }, {
                    id: 'desc',
                    label: 'Description is provided (at least 10 characters)',
                    ok: desc.length >= 10,
                    field: 'cr-desc',
                    err: 'cr-desc-err'
                }];
                const files = imgFiles(),
                    existing = (window._currentEditImages || []).length;
                const total = files.length || existing;
                const fmtOk = files.length ? files.every(f => OKFMT.test(f.type || '')) : existing > 0;
                const readOk = files.length ? (WZ.imgOk === true) : existing > 0;
                const s2 = [{
                    id: 'thumb',
                    label: 'Main thumbnail is uploaded',
                    ok: total > 0,
                    field: 'post-images',
                    err: 'cr-img-err'
                }, {
                    id: 'fmt',
                    label: 'Image format is supported (JPG, PNG, WEBP, GIF)',
                    ok: total > 0 && fmtOk,
                    field: 'post-images'
                }, {
                    id: 'read',
                    label: 'Images are readable',
                    ok: total > 0 && readOk,
                    pending: files.length > 0 && WZ.imgOk === null,
                    field: 'post-images'
                }, {
                    id: 'req',
                    label: 'Required image uploads are complete',
                    ok: total > 0,
                    field: 'post-images'
                }];
                const rows = Array.from(document.querySelectorAll('#download-links-container .dl-group'));
                const filled = rows.filter(r => (r.querySelector('.dl-url-inp') || {}).value && r.querySelector('.dl-url-inp').value.trim());
                const res = filled.map(r => ({
                    r,
                    c: window.bmhCheckDownloadUrl(r.querySelector('.dl-url-inp').value)
                }));
                const blocked = res.some(x => !x.c.ok && (x.c.code === 'youtube' || x.c.code === 'telegram'));
                const invalid = res.some(x => !x.c.ok && x.c.code === 'invalid');
                const platOk = filled.length > 0 && res.every(x => {
                    const sel = x.r.querySelector('.dl-platform-sel');
                    return (sel && sel.value) || (x.c.ok && typeof detectPlatformFromUrl === 'function' && detectPlatformFromUrl(x.c.href));
                });
                const sz = val('cr-filesize-val');
                const szOk = sz === '' || (+sz > 0 && +sz <= 100000);
                const firstBadRow = res.find(x => !x.c.ok);
                const s3 = [{
                    id: 'dl',
                    label: 'Download link is provided',
                    ok: filled.length > 0,
                    field: '#download-links-container .dl-url-inp',
                    err: 'cr-dl-err'
                }, {
                    id: 'url',
                    label: 'URL format is valid',
                    ok: filled.length > 0 && !invalid,
                    field: firstBadRow ? firstBadRow.r : '#download-links-container .dl-url-inp'
                }, {
                    id: 'block',
                    label: 'YouTube and Telegram URLs are not used',
                    ok: filled.length > 0 && !blocked,
                    field: firstBadRow ? firstBadRow.r : '#download-links-container .dl-url-inp'
                }, {
                    id: 'plat',
                    label: 'A platform is selected for every link',
                    ok: platOk,
                    field: '#download-links-container .dl-platform-sel'
                }, {
                    id: 'size',
                    label: 'File size is valid (optional)',
                    ok: szOk,
                    optional: true,
                    field: 'cr-filesize-val'
                }];
                return {
                    s1,
                    s2,
                    s3
                };
            }
            const reqOk = list => list.every(c => c.optional || c.ok);

            function groupSummary(ck) {
                const byId = (l, id) => (l.find(c => c.id === id) || {}).ok;
                return [{
                    label: 'Basic information completed',
                    ok: byId(ck.s1, 'title') && byId(ck.s1, 'titleq') && byId(ck.s1, 'desc'),
                    step: 1
                }, {
                    label: 'Category selected',
                    ok: byId(ck.s1, 'cat'),
                    step: 1
                }, {
                    label: 'Version information valid',
                    ok: byId(ck.s1, 'ver'),
                    step: 1
                }, {
                    label: 'Images uploaded',
                    ok: reqOk(ck.s2) && !ck.s2.some(c => c.pending),
                    step: 2
                }, {
                    label: 'Download link validated',
                    ok: byId(ck.s3, 'dl') && byId(ck.s3, 'url') && byId(ck.s3, 'block'),
                    step: 3
                }, {
                    label: 'Required information completed',
                    ok: byId(ck.s3, 'plat') && byId(ck.s3, 'size'),
                    step: 3
                }];
            }

            function resolveField(f) {
                if (!f) return null;
                if (typeof f !== 'string') return f.querySelector('.dl-url-inp') || f;
                return f.charAt(0) === '#' ? document.querySelector(f) : g(f);
            }

            function focusFirstBad(list) {
                const bad = list.find(c => !c.optional && !c.ok);
                if (!bad) return;
                if (bad.err) {
                    try {
                        showErrMsg(bad.err);
                    } catch (_) {}
                }
                const t = resolveField(bad.field);
                if (t) {
                    t.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center'
                    });
                    setTimeout(() => {
                        try {
                            t.focus({
                                preventScroll: true
                            });
                        } catch (_) {}
                    }, 250);
                }
            }

            function listHTML(list) {
                return list.map(c => {
                    const st = c.pending ? 'wait' : (c.ok ? 'ok' : (c.optional ? 'opt' : 'bad'));
                    const icon = st === 'ok' ? 'fa-circle-check' : st === 'wait' ? 'fa-spinner fa-spin' : st === 'opt' ? 'fa-circle-minus' : 'fa-circle-xmark';
                    return '<li class="' + st + '"><i class="fas ' + icon + '" aria-hidden="true"></i><span>' + esc(c.label) + '</span><span class="bmh62-sr">' + (st === 'ok' ? 'Done' : st === 'wait' ? 'Checking…' : st === 'opt' ? 'Optional' : 'Missing') + '</span></li>';
                }).join('');
            }
            const stepEl = n => document.querySelector('#bmh-wz .bmh62-step[data-step="' + n + '"]');

            function paint() {
                if (!WZ.built) return;
                const ck = computeChecks();
                document.querySelectorAll('#download-links-container .dl-group').forEach(paintDlRow);
                [
                    ['cr-title-err', ck.s1[0].ok],
                    ['cr-cat-err', ck.s1[2].ok],
                    ['cr-ver-err', ck.s1[3].ok || !val('cr-version')],
                    ['cr-desc-err', ck.s1[4].ok],
                    ['cr-img-err', ck.s2[0].ok],
                    ['cr-dl-err', ck.s3[0].ok]
                ].forEach(([id, ok]) => {
                    const e = g(id);
                    if (e && ok) e.classList.remove('show');
                });
                const lists = [ck.s1, ck.s2, ck.s3];
                lists.forEach((l, i) => {
                    const u = document.querySelector('#bmh-wz .bmh62-step[data-step="' + (i + 1) + '"] .bmh62-chk');
                    if (u) u.innerHTML = listHTML(l);
                });
                const sum = groupSummary(ck);
                const fin = document.querySelector('#bmh-wz .bmh62-final');
                if (fin) fin.innerHTML = sum.map(r => '<li class="' + (r.ok ? 'ok' : 'bad') + '"><i class="fas ' + (r.ok ? 'fa-circle-check' : 'fa-circle-xmark') + '" aria-hidden="true"></i><span>' + esc(r.label) + '</span>' + (r.ok ? '' : '<button type="button" class="bmh62-fix" data-go="' + r.step + '">Fix</button>') + '<span class="bmh62-sr">' + (r.ok ? 'Done' : 'Missing') + '</span></li>').join('');
                const ok = [reqOk(ck.s1), reqOk(ck.s2) && !ck.s2.some(c => c.pending), reqOk(ck.s3)];
                document.querySelectorAll('#bmh-wz .bmh62-pill').forEach((b, i) => {
                    b.classList.toggle('done', ok[i] && WZ.step !== i + 1);
                    b.classList.toggle('cur', WZ.step === i + 1);
                    b.setAttribute('aria-current', WZ.step === i + 1 ? 'step' : 'false');
                });
                [1, 2, 3].forEach(n => {
                    const nx = document.querySelector('#bmh-wz .bmh62-step[data-step="' + n + '"] .bmh62-next');
                    if (nx) {
                        nx.classList.toggle('blocked', !ok[n - 1]);
                        nx.setAttribute('aria-disabled', ok[n - 1] ? 'false' : 'true');
                    }
                });
                const pb = g('bmh-wz-previewbtn');
                if (pb) {
                    const all = ok[0] && ok[1] && ok[2];
                    pb.disabled = !all;
                    const h = document.querySelector('#bmh-wz .bmh62-final-hint');
                    if (h) h.hidden = all;
                }
            }
            const schedule = () => {
                if (WZ.raf) return;
                WZ.raf = requestAnimationFrame(() => {
                    WZ.raf = 0;
                    paint();
                });
            };

            function showStep(n) {
                WZ.step = n;
                document.querySelectorAll('#bmh-wz .bmh62-step').forEach(s => {
                    s.hidden = +s.getAttribute('data-step') !== n;
                });
                const pv = g('bmh-wz-preview'),
                    st = document.querySelector('#bmh-wz .bmh62-steps');
                if (pv) pv.hidden = true;
                if (st) st.hidden = false;
                paint();
                const wz = g('bmh-wz');
                if (wz) wz.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }

            function goStep(n) {
                const ck = computeChecks();
                const lists = [ck.s1, ck.s2, ck.s3];
                for (let i = 1; i < n && i <= 3; i++) {
                    const ok = reqOk(lists[i - 1]) && !(i === 2 && ck.s2.some(c => c.pending));
                    if (!ok) {
                        if (i !== WZ.step) showStep(i);
                        focusFirstBad(lists[i - 1]);
                        return false;
                    }
                }
                showStep(n);
                return true;
            }
            async function checkImages() {
                const files = imgFiles();
                const sig = files.map(f => f.name + ':' + f.size + ':' + f.lastModified).join('|');
                if (sig === WZ.imgSig) return;
                WZ.imgSig = sig;
                WZ.imgOk = files.length ? null : true;
                paint();
                if (!files.length) return;
                let ok = true;
                for (const f of files.slice(0, 5)) {
                    try {
                        if (!OKFMT.test(f.type || '') || !f.size) {
                            ok = false;
                            break;
                        }
                        if (typeof createImageBitmap === 'function') {
                            const b = await createImageBitmap(f);
                            if (!b.width || !b.height) ok = false;
                            if (b.close) b.close();
                        } else {
                            await new Promise((res, rej) => {
                                const u = URL.createObjectURL(f),
                                    im = new Image();
                                im.onload = () => {
                                    URL.revokeObjectURL(u);
                                    im.naturalWidth ? res() : rej();
                                };
                                im.onerror = () => {
                                    URL.revokeObjectURL(u);
                                    rej();
                                };
                                im.src = u;
                            });
                        }
                    } catch (_) {
                        ok = false;
                        break;
                    }
                    if (!ok) break;
                }
                if (sig === WZ.imgSig) {
                    WZ.imgOk = ok;
                    paint();
                }
            }

            function freeUrls() {
                WZ.urls.forEach(u => {
                    try {
                        URL.revokeObjectURL(u);
                    } catch (_) {}
                });
                WZ.urls = [];
            }

            function previewPost() {
                const ck = computeChecks();
                if (!(reqOk(ck.s1) && reqOk(ck.s2) && reqOk(ck.s3))) {
                    goStep(4);
                    return;
                }
                freeUrls();
                const files = imgFiles();
                const urls = files.length ? files.slice(0, 5).map(f => {
                    const u = URL.createObjectURL(f);
                    WZ.urls.push(u);
                    return u;
                }) : (window._currentEditImages || []).slice(0, 5);
                const sv = val('cr-filesize-val');
                const links = (typeof collectDownloadLinks === 'function' ? collectDownloadLinks().links : []);
                const kwRaw = val('cr-keywords');
                const desc = val('cr-desc');
                const p = {
                    id: 'preview',
                    title: val('cr-title'),
                    category: val('cr-cat'),
                    bussidVersion: val('cr-version'),
                    desc,
                    description: desc,
                    fileSize: sv ? sv + ' ' + (val('cr-filesize-unit') || 'MB') : '',
                    images: urls,
                    downloadLinks: links,
                    keywords: kwRaw ? kwRaw.split(',').map(k => k.trim()).filter(Boolean) : [],
                    promoLink: val('cr-promo-link'),
                    authorId: uid(),
                    authorName: (typeof userProfile !== 'undefined' && userProfile && userProfile.name) || 'You',
                    authorPhoto: (typeof userProfile !== 'undefined' && userProfile && (userProfile.photoURL || userProfile.photo)) || '',
                    authorBadge: (typeof userProfile !== 'undefined' && userProfile && userProfile.badge) || 'newbie',
                    status: 'pending',
                    views: 0,
                    likes: 0,
                    downloads: 0
                };
                const host = g('bmh-pv-body');
                host.textContent = '';
                const cardWrap = el('div', 'bmh62-pvcard');
                cardWrap.setAttribute('aria-hidden', 'true');
                try {
                    cardWrap.innerHTML = typeof renderCard === 'function' ? renderCard(p) : '';
                } catch (e) {
                    cardWrap.innerHTML = '';
                }
                cardWrap.querySelectorAll('[onclick]').forEach(n => n.removeAttribute('onclick'));
                host.appendChild(cardWrap);
                const det = el('div', 'bmh62-pvdet');
                const pill = el('div', 'post-cat-pill', p.category);
                pill.setAttribute('data-no-i18n', '');
                const ttl = el('div', 'bmh62-pvtitle', p.title);
                ttl.setAttribute('data-no-i18n', '');
                det.append(pill, ttl);
                const meta = el('div', 'bmh62-pvmeta');
                const v = el('span', 'bmh-chip');
                v.innerHTML = '<i class="fas fa-bus"></i> ';
                v.appendChild(document.createTextNode('BUSSID ' + p.bussidVersion));
                v.setAttribute('data-no-i18n', '');
                meta.appendChild(v);
                if (typeof bmhSizeTag === 'function') {
                    const t = document.createElement('span');
                    t.innerHTML = bmhSizeTag(p);
                    meta.appendChild(t.firstElementChild || t);
                }
                det.appendChild(meta);
                const db1 = el('div', 'desc-box');
                db1.appendChild(el('div', 'desc-box-label', 'Description'));
                const dt = el('div', 'desc-text', desc);
                dt.setAttribute('data-no-i18n', '');
                db1.appendChild(dt);
                det.appendChild(db1);
                if (p.keywords.length) {
                    const kw = el('div', 'bmh62-pvkw');
                    p.keywords.forEach(k => {
                        const s = el('span', '', k);
                        s.setAttribute('data-no-i18n', '');
                        kw.appendChild(s);
                    });
                    det.appendChild(kw);
                }
                det.appendChild(el('div', 'bmh62-lbl', 'Download Links'));
                links.forEach(l => {
                    let pi = {
                        icon: 'fas fa-download',
                        label: 'Download'
                    };
                    try {
                        pi = getPlatformInfo(l.platform) || pi;
                    } catch (_) {}
                    const a = el('div', 'dl-btn bmh62-pvdl');
                    a.innerHTML = '<i class="' + esc(pi.icon || 'fas fa-download') + '"></i> ';
                    const sp = el('span', '', (pi.label || 'Download') + ' — ' + l.url);
                    sp.setAttribute('data-no-i18n', '');
                    a.appendChild(sp);
                    det.appendChild(a);
                });
                if (val('cr-filepass-val')) {
                    const fp = el('div', 'bmh62-sub', 'File password: ');
                    const b = el('b', '', val('cr-filepass-val'));
                    b.setAttribute('data-no-i18n', '');
                    fp.appendChild(b);
                    det.appendChild(fp);
                }
                host.appendChild(det);
                document.querySelector('#bmh-wz .bmh62-steps').hidden = true;
                g('bmh-wz-preview').hidden = false;
                g('bmh-wz').scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }

            function buildWizard() {
                if (WZ.built) return;
                const view = g('create-view');
                const title = g('cr-title');
                if (!view || !title) return;
                const row = id => {
                    const e = g(id);
                    return e ? e.closest('.form-row') : null;
                };
                const rows = {
                    title: row('cr-title'),
                    cat: row('cr-cat'),
                    desc: row('cr-desc'),
                    promo: row('cr-promo-link'),
                    kw: row('cr-keywords'),
                    dl: row('download-links-container'),
                    size: row('cr-filesize-val'),
                    pass: row('cr-filepass-val'),
                    img: row('post-images')
                };
                if (Object.values(rows).some(r => !r)) return;
                const verRow = el('div', 'form-row');
                verRow.id = 'bmh-ver-row';
                verRow.innerHTML = '<label class="fl" for="cr-version">BUSSID Version <span class="req">*</span></label><input id="cr-version" class="inp" type="text" maxlength="20" autocomplete="off" list="bmh-ver-list" placeholder="e.g. 4.0 or 3.8.1" aria-describedby="cr-ver-err"><datalist id="bmh-ver-list"><option value="All versions"></option></datalist><div class="err-msg" id="cr-ver-err">Enter a valid version, for example 4.0, 3.8.1 or All versions</div>';
                const info = view.querySelector('.info-box');
                const btn = g('cr-btn');
                const anchor = g('edit-pending-notice');
                const wz = el('div', 'bmh62-wz');
                wz.id = 'bmh-wz';
                const rejBanner = el('div', 'bmh62-rejnote');
                rejBanner.id = 'bmh-wz-rej';
                rejBanner.hidden = true;
                const steps = el('div', 'bmh62-steps');
                const nav = el('ol', 'bmh62-pills');
                ['Basic Information', 'Images and Thumbnail', 'Download Information', 'Final Review'].forEach((t, i) => {
                    const li = el('li');
                    const b = el('button', 'bmh62-pill');
                    b.type = 'button';
                    b.setAttribute('data-go', String(i + 1));
                    b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="t"></span>';
                    b.querySelector('.t').textContent = t;
                    li.appendChild(b);
                    nav.appendChild(li);
                });
                steps.appendChild(nav);
                const mk = (n, heading) => {
                    const s = el('section', 'bmh62-step');
                    s.setAttribute('data-step', String(n));
                    s.hidden = n !== 1;
                    s.appendChild(el('h3', 'bmh62-h', heading));
                    return s;
                };
                const addNav = (s, n, last) => {
                    const ul = el('ul', 'bmh62-chk');
                    ul.setAttribute('aria-live', 'polite');
                    s.appendChild(ul);
                    const f = el('div', 'bmh62-nav');
                    if (n > 1) {
                        const b = el('button', 'btn btn-ghost bmh62-back', 'Back');
                        b.type = 'button';
                        b.setAttribute('data-go', String(n - 1));
                        f.appendChild(b);
                    }
                    if (!last) {
                        const nx = el('button', 'btn btn-primary bmh62-next', 'Next');
                        nx.type = 'button';
                        nx.setAttribute('data-go', String(n + 1));
                        f.appendChild(nx);
                    }
                    s.appendChild(f);
                };
                const s1 = mk(1, 'Step 1 — Basic Information');
                s1.append(rows.title, rows.cat, verRow, rows.desc);
                const more = el('details', 'bmh62-more');
                more.appendChild(el('summary', '', 'More details (optional)'));
                more.append(rows.promo, rows.kw);
                s1.appendChild(more);
                addNav(s1, 1);
                const s2 = mk(2, 'Step 2 — Images and Thumbnail');
                s2.appendChild(rows.img);
                s2.appendChild(el('div', 'bmh62-sub bmh62-thumbhint', 'The first image is used as the main thumbnail. Up to 5 images are uploaded.'));
                addNav(s2, 2);
                const s3 = mk(3, 'Step 3 — Download Information');
                s3.append(rows.dl, rows.size, rows.pass);
                addNav(s3, 3);
                const s4 = mk(4, 'Step 4 — Final Review');
                const fin = el('ul', 'bmh62-chk bmh62-final');
                fin.setAttribute('aria-live', 'polite');
                s4.appendChild(fin);
                const hint = el('div', 'bmh62-sub bmh62-final-hint', 'Complete every required item to enable the preview.');
                s4.appendChild(hint);
                if (info) s4.appendChild(info);
                const f4 = el('div', 'bmh62-nav');
                const b4 = el('button', 'btn btn-ghost bmh62-back', 'Back');
                b4.type = 'button';
                b4.setAttribute('data-go', '3');
                const pb = el('button', 'btn btn-primary');
                pb.type = 'button';
                pb.id = 'bmh-wz-previewbtn';
                pb.innerHTML = '<i class="fas fa-eye"></i> ';
                pb.appendChild(document.createTextNode('Preview Post'));
                pb.disabled = true;
                pb.onclick = previewPost;
                f4.append(b4, pb);
                s4.appendChild(f4);
                steps.append(s1, s2, s3, s4);
                const pv = el('div', 'bmh62-preview');
                pv.id = 'bmh-wz-preview';
                pv.hidden = true;
                const ph = el('h3', 'bmh62-h', 'Preview Post');
                const pn = el('div', 'bmh62-sub', 'This is how your post will look. It will go to admin review first and is not public until approved.');
                const pb2 = el('div', 'bmh62-pvbody');
                pb2.id = 'bmh-pv-body';
                const pf = el('div', 'bmh62-nav');
                const back = el('button', 'btn btn-ghost', 'Back to Edit');
                back.type = 'button';
                back.onclick = () => showStep(4);
                pf.appendChild(back);
                if (btn) {
                    btn.classList.add('bmh62-submit');
                    pf.appendChild(btn);
                }
                pv.append(ph, pn, pb2, pf);
                wz.append(rejBanner, steps, pv);
                if (anchor) anchor.after(wz);
                else view.appendChild(wz);
                wz.addEventListener('click', e => {
                    const t = e.target.closest('[data-go]');
                    if (!t) return;
                    const n = +t.getAttribute('data-go');
                    if (n === WZ.step) return;
                    if (n < WZ.step) showStep(n);
                    else goStep(n);
                });
                view.addEventListener('input', schedule);
                view.addEventListener('change', e => {
                    if (e.target && e.target.id === 'post-images') checkImages();
                    schedule();
                });
                const mo = new MutationObserver(schedule);
                [g('download-links-container'), g('img-preview-row')].forEach(n => {
                    if (n) mo.observe(n, {
                        childList: true,
                        subtree: true
                    });
                });
                WZ.built = true;
                paint();
            }
            window.bmhWizardReset = function() {
                try {
                    freeUrls();
                    WZ.imgSig = '';
                    WZ.imgOk = null;
                    const v = g('cr-version');
                    if (v) v.value = '';
                    const rb = g('bmh-wz-rej');
                    if (rb) rb.hidden = true;
                    if (WZ.built) showStepSilent(1);
                } catch (_) {}
            };

            function showStepSilent(n) {
                WZ.step = n;
                document.querySelectorAll('#bmh-wz .bmh62-step').forEach(s => {
                    s.hidden = +s.getAttribute('data-step') !== n;
                });
                const pv = g('bmh-wz-preview'),
                    st = document.querySelector('#bmh-wz .bmh62-steps');
                if (pv) pv.hidden = true;
                if (st) st.hidden = false;
                paint();
            }
            window.bmhWizardRefresh = async function(p) {
                try {
                    buildWizard();
                    const v = g('cr-version');
                    if (v) v.value = (p && p.bussidVersion) || '';
                    WZ.imgSig = '';
                    WZ.imgOk = null;
                    showStepSilent(1);
                    const rb = g('bmh-wz-rej');
                    if (rb) {
                        rb.hidden = true;
                        if (p && p.status === 'rejected') {
                            let r = REJ[p.id];
                            if (!r) {
                                try {
                                    const d = await db.collection('postRejections').doc(p.id).get();
                                    if (d.exists) r = REJ[p.id] = d.data();
                                } catch (_) {}
                            }
                            rb.textContent = '';
                            rb.appendChild(el('b', '', 'This post was rejected.'));
                            rb.appendChild(document.createTextNode(' '));
                            if (r) {
                                const sp = el('span', '', pickL(r, 'reason') + (r.customReason ? ' — ' + r.customReason : ''));
                                sp.setAttribute('data-no-i18n', '');
                                rb.appendChild(sp);
                            }
                            rb.appendChild(document.createTextNode(' '));
                            rb.appendChild(el('span', '', 'After you fix it and resubmit, it goes back to admin review.'));
                            rb.hidden = false;
                        }
                    }
                } catch (e) {
                    console.warn('wizard refresh', e);
                }
            };
            /* final submit: re-validate everything, block duplicates (the original submitPost does the upload + Firestore write) */
            const _submit = window.submitPost;
            let submitBusy = false;
            if (typeof _submit === 'function') window.submitPost = async function() {
                if (submitBusy) return;
                buildWizard();
                const ck = computeChecks();
                const lists = [ck.s1, ck.s2, ck.s3];
                for (let i = 0; i < 3; i++) {
                    if (!reqOk(lists[i])) {
                        showStep(i + 1);
                        focusFirstBad(lists[i]);
                        toast('Please complete all required items first.', 'warn');
                        return;
                    }
                }
                if (ck.s2.some(c => c.pending)) {
                    toast('Checking your images…', 'info');
                    return;
                }
                submitBusy = true;
                try {
                    await _submit.apply(this, arguments);
                } finally {
                    submitBusy = false;
                }
            };
            window.bmhVersionHTML = function(p) {
                return p && p.bussidVersion ? '<span class="bmh-chip" style="margin:0 6px 6px 0"><i class="fas fa-bus"></i> BUSSID ' + esc(p.bussidVersion) + '</span>' : '';
            };

            /* ═════════ UPDATE 5 · keep the home feed (loaded pages, category, sort, scroll) when coming back from a post ═════════ */
            const HK = 'bmh-home-feed';
            const curKey = () => (typeof currentCat !== 'undefined' ? currentCat : 'All') + '|' + (typeof currentSort !== 'undefined' ? currentSort : 'newest');
            window.bmhSaveHomeState = function() {
                try {
                    const c = g('home-posts');
                    if (!c || !c.children.length || window._bmhHomeKey !== curKey()) return;
                    sessionStorage.setItem(HK, JSON.stringify({
                        k: curKey(),
                        n: c.children.length,
                        y: Math.round(window.scrollY || 0),
                        u: uid() || '',
                        t: Date.now()
                    }));
                } catch (_) {}
            };
            async function restoreFeed(st) {
                const c = g('home-posts');
                const n = Math.min(Math.max(+st.n || 0, 1), 150);
                const token = ++_homeLoadToken;
                const snap = await _homeBaseQuery().limit(n).get();
                if (token !== _homeLoadToken) return false;
                c.innerHTML = '';
                const ol = document.getElementById('home-load-more-btn');
                if (ol) ol.remove();
                const ld = g('home-loading');
                if (ld) ld.style.display = 'none';
                if (snap.empty) return false;
                _appendHomeSnap(snap, c);
                homeLastDoc = snap.docs[snap.docs.length - 1];
                HOME_PAGE_SIZE = _bmhPickHomePageSize();
                homeHasMore = snap.docs.length === n;
                homeLoadingMore = false;
                _renderHomeLoadMoreBtn();
                window._bmhHomeKey = curKey();
                const y = +st.y || 0;
                let tries = 0;
                const go = () => {
                    window.scrollTo(0, y);
                    if (++tries < 6 && Math.abs((window.scrollY || 0) - y) > 8) setTimeout(go, 120);
                };
                requestAnimationFrame(go);
                return true;
            }
            /* true = the home feed is (or has been) restored and must NOT be reloaded from page 1 */
            window.bmhHomeKeepOnBack = async function() {
                try {
                    const c = g('home-posts');
                    if (!c) return false;
                    if (c.children.length && window._bmhHomeKey === curKey()) return true; /* DOM still intact: nothing to rebuild, cards keep their place */
                    let st = null;
                    try {
                        st = JSON.parse(sessionStorage.getItem(HK) || 'null');
                    } catch (_) {}
                    if (!st || st.k !== curKey() || (st.u || '') !== (uid() || '') || !st.n || Date.now() - st.t > 30 * 60000) return false;
                    return await restoreFeed(st);
                } catch (e) {
                    return false;
                }
            };

            function boot() {
                buildWizard();
                if (g('cr-btn') && typeof window.submitPost === 'function') {
                    /* keep inline onclick="submitPost()" pointing at the validating wrapper */
                }
            }
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        })();
    