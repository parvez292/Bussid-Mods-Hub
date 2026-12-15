import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Empty, Spinner } from '../ui'

const byDate = (l) => l.sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0))
const DURS = [['24 hours', 24], ['7 days', 168], ['30 days', 720], ['Permanent', 0]]

export default function Admin({ user, profile, onOpen }) {
  const [tab, setTab] = useState('posts')
  const [posts, setPosts] = useState(null), [reports, setReports] = useState(null), [users, setUsers] = useState(null)
  const [reasons, setReasons] = useState({}), [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  const [q, setQ] = useState(''), [banFor, setBanFor] = useState(null), [dur, setDur] = useState(24), [banWhy, setBanWhy] = useState('')
  const [edits, setEdits] = useState(null), [cfg, setCfg] = useState(null)
  if (profile?.role !== 'admin') return <Empty>Admins only.</Empty>

  const load = () => {
    getDocs(query(collection(db, 'posts'), where('status', '==', 'pending'), limit(50))).then((s) => setPosts(byDate(s.docs.map((d) => ({ id: d.id, ...d.data() }))))).catch((e) => { setMsg(e.message); setPosts([]) })
    getDocs(query(collection(db, 'reports'), where('status', '==', 'pending'), limit(50))).then((s) => setReports(byDate(s.docs.map((d) => ({ id: d.id, ...d.data() }))))).catch(() => setReports([]))
    getDocs(query(collection(db, 'users'), orderBy('joinDate', 'desc'), limit(150))).then((s) => setUsers(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => setUsers([]))
    getDocs(query(collection(db, 'posts'), where('status', '==', 'approved'), orderBy('createdAt', 'desc'), limit(200))).then((s) => setEdits(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.pendingEdit))).catch(() => setEdits([]))
    getDoc(doc(db, 'config', 'app')).then((s) => setCfg(s.exists() ? s.data() : {})).catch(() => setCfg({}))
  }
  useEffect(load, [])

  const notify = (uid, title, message) => addDoc(collection(db, 'notifications'), { userId: uid, title, message, read: false, createdAt: serverTimestamp(), sentBy: user.uid }).catch(() => {})
  const run = async (id, fn) => { setBusy(id); setMsg(''); try { await fn() } catch (e) { setMsg(e.message) } finally { setBusy('') } }

  const approve = (p) => run(p.id, async () => {
    await updateDoc(doc(db, 'posts', p.id), { status: 'approved', approvedAt: serverTimestamp(), approvedBy: user.uid })
    if (p.authorId) await notify(p.authorId, '🎉 Post Approved!', `Your post "${p.title || 'your post'}" has been approved and is now live!`)
    setPosts((l) => l.filter((x) => x.id !== p.id))
  })
  const reject = (p) => {
    const reason = (reasons[p.id] || '').trim()
    if (reason.length < 3) return setMsg('Write a rejection reason first.')
    return run(p.id, async () => {
      await updateDoc(doc(db, 'posts', p.id), { status: 'rejected', rejectionReason: reason, rejectedAt: serverTimestamp(), rejectedBy: user.uid })
      if (p.authorId) await notify(p.authorId, '❌ Post Rejected', `Your post "${p.title || 'your post'}" was rejected. Reason: ${reason}`)
      setPosts((l) => l.filter((x) => x.id !== p.id))
    })
  }
  const resolve = (r, del) => {
    if (del && !confirm('Delete the reported post and resolve this report?')) return
    return run(r.id, async () => {
      if (del && r.postId) await deleteDoc(doc(db, 'posts', r.postId)).catch(() => {})
      await updateDoc(doc(db, 'reports', r.id), { status: 'resolved', resolvedAt: serverTimestamp(), resolvedBy: user.uid, ...(del ? { actionTaken: 'post_deleted' } : {}) })
      setReports((l) => l.filter((x) => x.id !== r.id))
    })
  }
  const ban = (u) => run(u.id, async () => {
    const banUntil = dur > 0 ? Timestamp.fromMillis(Date.now() + dur * 3600000) : null
    const banReason = banWhy.trim().slice(0, 200) || null
    await updateDoc(doc(db, 'users', u.id), { banned: true, banUntil, banReason })
    await notify(u.id, '⚠️ Account Suspended', `Your account has been suspended ${dur > 0 ? `for ${dur} hours` : 'permanently'}.${banReason ? ' Reason: ' + banReason : ''}`)
    setUsers((l) => l.map((x) => (x.id === u.id ? { ...x, banned: true, banUntil, banReason } : x))); setBanFor(null); setBanWhy('')
  })
  const unban = (u) => run(u.id, async () => {
    await updateDoc(doc(db, 'users', u.id), { banned: false, banUntil: null, banReason: null })
    setUsers((l) => l.map((x) => (x.id === u.id ? { ...x, banned: false, banUntil: null, banReason: null } : x)))
  })

  const approveEdit = (p) => run(p.id, async () => {
    const e = p.pendingEdit
    await updateDoc(doc(db, 'posts', p.id), {
      title: e.title ?? p.title, category: e.category ?? p.category, desc: e.desc ?? e.description ?? '', description: e.description ?? e.desc ?? '',
      keywords: e.keywords || [], promoLink: e.promoLink || '', fileSize: e.fileSize || '', bussidVersion: e.bussidVersion || '',
      filePasswordEnc: e.filePasswordEnc || null, filePassword: '', downloadLinks: e.downloadLinks || [], images: e.images || [],
      pendingEdit: deleteField(), status: 'approved', updatedAt: serverTimestamp(),
    })
    if (p.authorId) await notify(p.authorId, '✅ Edit Approved', `Your changes to "${e.title || p.title}" are now live.`)
    setEdits((l) => l.filter((x) => x.id !== p.id))
  })
  const rejectEdit = (p) => run(p.id, async () => {
    await updateDoc(doc(db, 'posts', p.id), { pendingEdit: deleteField() })
    if (p.authorId) await notify(p.authorId, '❌ Edit Rejected', `Your edit request for "${p.title}" was not approved.`)
    setEdits((l) => l.filter((x) => x.id !== p.id))
  })
  const saveCfg = () => run('cfg', async () => {
    await setDoc(doc(db, 'config', 'app'), { maintenance: !!cfg.maintenance, maintenanceMsg: (cfg.maintenanceMsg || '').slice(0, 300) }, { merge: true })
    alert('Settings saved ✅')
  })

  const shown = useMemo(() => { const s = q.trim().toLowerCase(); return (users || []).filter((u) => !s || `${u.name} ${u.email}`.toLowerCase().includes(s)).slice(0, 40) }, [users, q])
  const tabs = [['posts', `Posts${posts ? ` (${posts.length})` : ''}`], ['edits', `Edits${edits ? ` (${edits.length})` : ''}`], ['reports', `Reports${reports ? ` (${reports.length})` : ''}`], ['users', 'Users'], ['settings', 'Settings']]

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-xl font-extrabold">🛡️ Admin</h2>
      <div className="flex gap-2 overflow-x-auto [scrollbar-width:none]">{tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold ${tab === k ? 'bg-accent text-white' : 'border border-slate-200 dark:border-white/10'}`}>{l}</button>)}</div>
      {msg && <p className="text-sm font-semibold text-red-500">{msg}</p>}

      {tab === 'posts' && (posts === null ? <Spinner /> : posts.length ? posts.map((p) => (
        <div key={p.id} className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-white/10">
          {p.pendingEdit && <p className="rounded-lg bg-amber-500/15 p-2 text-xs font-bold text-amber-600">⚠ Edit request. Review it in the old admin panel (not supported here yet).</p>}
          {p.images?.length > 0 && <div className="flex gap-2 overflow-x-auto">{p.images.map((u) => <img key={u} src={u} alt="" className="h-24 rounded-lg object-cover" />)}</div>}
          <p className="text-xs text-slate-500">{p.category} · by {p.authorName}</p>
          <h3 className="font-bold">{p.title}</h3>
          <p className="line-clamp-4 whitespace-pre-wrap text-sm">{p.description || p.desc}</p>
          <div className="flex flex-wrap gap-2">{(p.downloadLinks || []).map((l, i) => <a key={i} href={l.url} target="_blank" rel="noreferrer" className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-accent dark:border-white/10">{l.platform || 'Link'} ↗</a>)}</div>
          <input className="inp" placeholder="Rejection reason (needed to reject)" value={reasons[p.id] || ''} onChange={(e) => setReasons({ ...reasons, [p.id]: e.target.value })} />
          <div className="flex gap-2">
            <button disabled={busy === p.id || !!p.pendingEdit} onClick={() => approve(p)} className="btn btn-primary flex-1 disabled:opacity-50">✅ Approve</button>
            <button disabled={busy === p.id || !!p.pendingEdit} onClick={() => reject(p)} className="btn flex-1 border border-red-500/40 text-red-500 disabled:opacity-50">❌ Reject</button>
          </div>
        </div>
      )) : <Empty>No pending posts 🎉</Empty>)}

      {tab === 'edits' && (edits === null ? <Spinner /> : edits.length ? edits.map((p) => { const e = p.pendingEdit; return (
        <div key={p.id} className="space-y-2 rounded-2xl border border-amber-500/40 p-4 text-sm">
          <p className="text-xs font-bold text-amber-600">✏️ Edit request · {p.authorName}</p>
          <Diff label="Title" a={p.title} b={e.title} />
          <Diff label="Category" a={p.category} b={e.category} />
          <Diff label="Description" a={p.description || p.desc} b={e.description || e.desc} />
          <Diff label="File size" a={p.fileSize} b={e.fileSize} />
          <Diff label="Keywords" a={(p.keywords || []).join(', ')} b={(e.keywords || []).join(', ')} />
          <Diff label="Download links" a={(p.downloadLinks || []).map((l) => l.url).join('\n')} b={(e.downloadLinks || []).map((l) => l.url).join('\n')} />
          {JSON.stringify(p.images) !== JSON.stringify(e.images) && <div className="flex gap-2 overflow-x-auto">{(e.images || []).map((u) => <img key={u} src={u} alt="" className="h-20 rounded-lg object-cover" />)}</div>}
          <div className="flex gap-2">
            <button disabled={busy === p.id} onClick={() => approveEdit(p)} className="btn btn-primary flex-1 disabled:opacity-50">✅ Approve</button>
            <button disabled={busy === p.id} onClick={() => rejectEdit(p)} className="btn flex-1 border border-red-500/40 text-red-500 disabled:opacity-50">❌ Reject</button>
          </div>
          <button onClick={() => onOpen(p.id)} className="text-xs font-bold text-accent">Open live post →</button>
        </div>) }) : <Empty>No edit requests.</Empty>)}

      {tab === 'settings' && (cfg === null ? <Spinner /> : (
        <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-white/10">
          <label className="flex items-center gap-3 font-bold"><input type="checkbox" className="h-5 w-5" checked={!!cfg.maintenance} onChange={(e) => setCfg({ ...cfg, maintenance: e.target.checked })} /> Maintenance mode</label>
          <textarea className="inp min-h-20" placeholder="Maintenance message" maxLength={300} value={cfg.maintenanceMsg || ''} onChange={(e) => setCfg({ ...cfg, maintenanceMsg: e.target.value })} />
          <button disabled={busy === 'cfg'} onClick={saveCfg} className="btn btn-primary w-full">Save settings</button>
          <p className="text-xs text-slate-500">While maintenance is on, only admins can use the app.</p>
        </div>
      ))}

      {tab === 'reports' && (reports === null ? <Spinner /> : reports.length ? reports.map((r) => (
        <div key={r.id} className="space-y-1.5 rounded-2xl border border-slate-200 p-4 text-sm dark:border-white/10">
          <p className="font-bold">{r.type === 'user' ? `👤 ${r.reportedUserName}` : `📦 ${r.postTitle}`}</p>
          <p>Reason: <b>{r.reason}</b></p>{r.details && <p className="text-slate-500">{r.details}</p>}
          <p className="text-xs text-slate-500">By {r.reporterName}{toDate(r.createdAt) ? ` · ${toDate(r.createdAt).toLocaleString()}` : ''}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {r.type === 'post' && r.postId && <button onClick={() => onOpen(r.postId)} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-accent dark:border-white/10">Open post</button>}
            <button disabled={busy === r.id} onClick={() => resolve(r, false)} className="rounded-full border border-emerald-500/40 px-3 py-1 text-xs font-bold text-emerald-500">✔ Resolve</button>
            {r.type === 'post' && r.postId && <button disabled={busy === r.id} onClick={() => resolve(r, true)} className="rounded-full border border-red-500/40 px-3 py-1 text-xs font-bold text-red-500">🗑 Delete post + resolve</button>}
          </div>
        </div>
      )) : <Empty>No pending reports.</Empty>)}

      {tab === 'users' && (
        <>
          <input className="inp" type="search" placeholder="Search name or email (latest 150 users)…" value={q} onChange={(e) => setQ(e.target.value)} />
          {users === null ? <Spinner /> : shown.map((u) => {
            const until = toDate(u.banUntil), isBanned = u.banned && (!until || until > new Date())
            return (
              <div key={u.id} className="space-y-2 rounded-2xl border border-slate-200 p-3 text-sm dark:border-white/10">
                <div className="flex items-center gap-3">
                  {u.photoURL ? <img src={u.photoURL} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className="grid h-10 w-10 place-items-center rounded-full bg-accent/15">👤</div>}
                  <div className="min-w-0 flex-1"><p className="truncate font-bold">{u.name} {u.role === 'admin' && '🛡️'}</p><p className="truncate text-xs text-slate-500">{u.email}</p></div>
                  {u.role !== 'admin' && (isBanned ? <button disabled={busy === u.id} onClick={() => unban(u)} className="rounded-full border border-emerald-500/40 px-3 py-1 text-xs font-bold text-emerald-500">Unban</button>
                    : <button onClick={() => setBanFor(banFor === u.id ? null : u.id)} className="rounded-full border border-red-500/40 px-3 py-1 text-xs font-bold text-red-500">Ban</button>)}
                </div>
                {isBanned && <p className="text-xs text-red-500">Banned{until ? ` until ${until.toLocaleString()}` : ' permanently'}{u.banReason ? ` · ${u.banReason}` : ''}</p>}
                {banFor === u.id && (
                  <div className="space-y-2">
                    <select className="inp" value={dur} onChange={(e) => setDur(+e.target.value)}>{DURS.map(([l, h]) => <option key={l} value={h}>{l}</option>)}</select>
                    <input className="inp" placeholder="Reason (shown to the user)" value={banWhy} onChange={(e) => setBanWhy(e.target.value)} maxLength={200} />
                    <button disabled={busy === u.id} onClick={() => ban(u)} className="btn w-full border border-red-500/40 text-red-500">Confirm ban</button>
                  </div>
                )}
              </div>
            )
          })}
        </>
      )}
    </div>
  )
}

const Diff = ({ label, a, b }) => ((a ?? '') === (b ?? '') ? null : (
  <div className="rounded-lg bg-slate-50 p-2 dark:bg-navy-800"><p className="text-[11px] font-bold text-slate-500">{label}</p><p className="whitespace-pre-wrap break-all text-red-500 line-through">{String(a || '—')}</p><p className="whitespace-pre-wrap break-all text-emerald-500">{String(b || '—')}</p></div>
))
