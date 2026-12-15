import { useEffect, useState } from 'react'
import { addDoc, collection, doc, getDocs, limit, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Empty, Spinner } from '../ui'

export default function Admin({ user, profile, onOpen }) {
  const [tab, setTab] = useState('posts')
  const [posts, setPosts] = useState(null), [reports, setReports] = useState(null)
  const [reasons, setReasons] = useState({}), [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  if (profile?.role !== 'admin') return <Empty>Admins only.</Empty>

  const load = () => {
    const sort = (l) => l.sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0))
    getDocs(query(collection(db, 'posts'), where('status', '==', 'pending'), limit(50))).then((s) => setPosts(sort(s.docs.map((d) => ({ id: d.id, ...d.data() }))))).catch((e) => { setMsg(e.message); setPosts([]) })
    getDocs(query(collection(db, 'reports'), where('status', '==', 'pending'), limit(50))).then((s) => setReports(sort(s.docs.map((d) => ({ id: d.id, ...d.data() }))))).catch(() => setReports([]))
  }
  useEffect(load, [])

  const notify = (p, title, message) => addDoc(collection(db, 'notifications'), { userId: p.authorId, title, message, read: false, createdAt: serverTimestamp(), sentBy: user.uid }).catch(() => {})
  const approve = async (p) => {
    setBusy(p.id); setMsg('')
    try {
      await updateDoc(doc(db, 'posts', p.id), { status: 'approved', approvedAt: serverTimestamp(), approvedBy: user.uid })
      if (p.authorId) await notify(p, '🎉 Post Approved!', `Your post "${p.title || 'your post'}" has been approved and is now live!`)
      setPosts((l) => l.filter((x) => x.id !== p.id))
    } catch (e) { setMsg(e.message) } finally { setBusy('') }
  }
  const reject = async (p) => {
    const reason = (reasons[p.id] || '').trim()
    if (reason.length < 3) return setMsg('Write a rejection reason first.')
    setBusy(p.id); setMsg('')
    try {
      await updateDoc(doc(db, 'posts', p.id), { status: 'rejected', rejectionReason: reason, rejectedAt: serverTimestamp(), rejectedBy: user.uid })
      if (p.authorId) await notify(p, '❌ Post Rejected', `Your post "${p.title || 'your post'}" was rejected. Reason: ${reason}`)
      setPosts((l) => l.filter((x) => x.id !== p.id))
    } catch (e) { setMsg(e.message) } finally { setBusy('') }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-xl font-extrabold">🛡️ Admin</h2>
      <div className="flex gap-2">
        {[['posts', `Pending posts${posts ? ` (${posts.length})` : ''}`], ['reports', `Reports${reports ? ` (${reports.length})` : ''}`]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`flex-1 rounded-full px-3 py-1.5 text-sm font-bold ${tab === k ? 'bg-accent text-white' : 'border border-slate-200 dark:border-white/10'}`}>{l}</button>)}
      </div>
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

      {tab === 'reports' && (reports === null ? <Spinner /> : reports.length ? reports.map((r) => (
        <div key={r.id} className="space-y-1 rounded-2xl border border-slate-200 p-4 text-sm dark:border-white/10">
          <p className="font-bold">{r.type === 'user' ? `👤 ${r.reportedUserName}` : `📦 ${r.postTitle}`}</p>
          <p>Reason: <b>{r.reason}</b></p>{r.details && <p className="text-slate-500">{r.details}</p>}
          <p className="text-xs text-slate-500">By {r.reporterName}{toDate(r.createdAt) ? ` · ${toDate(r.createdAt).toLocaleString()}` : ''}</p>
          {r.type === 'post' && r.postId && <button onClick={() => onOpen(r.postId)} className="text-xs font-bold text-accent">Open post →</button>}
        </div>
      )) : <Empty>No pending reports.</Empty>)}
      <p className="text-center text-xs text-slate-400">Resolving reports, banning users and other admin tools: use the old admin panel for now.</p>
    </div>
  )
}
