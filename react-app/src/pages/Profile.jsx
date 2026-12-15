import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, updateDoc, where } from 'firebase/firestore'
import { signOut } from 'firebase/auth'
import { auth, db, toDate } from '../firebase'
import { SUPPORT_LINK } from '../config'
import { Spinner } from '../ui'

export default function Profile({ user, profile, onOpen, onEdit, onAdmin, onEditPost }) {
  const [mine, setMine] = useState(null)
  const [notes, setNotes] = useState(null)
  useEffect(() => {
    getDocs(query(collection(db, 'posts'), where('authorId', '==', user.uid), orderBy('createdAt', 'desc'), limit(50)))
      .then((s) => setMine(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => setMine([]))
    getDocs(query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(20)))
      .then((s) => setNotes(s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => setNotes([]))
  }, [user.uid])

  const read = async (n) => { if (n.read) return; setNotes((l) => l.map((x) => x.id === n.id ? { ...x, read: true } : x)); updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {}) }
  const del = async (post) => { if (!confirm('Delete this post permanently?')) return; try { await deleteDoc(doc(db, 'posts', post.id)); setMine((l) => l.filter((x) => x.id !== post.id)) } catch (e) { alert(e.message) } }
  const badge = { pending: 'bg-amber-500/15 text-amber-500', approved: 'bg-emerald-500/15 text-emerald-500', rejected: 'bg-red-500/15 text-red-500' }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-navy-900">
        {profile?.photoURL ? <img src={profile.photoURL} alt="" className="h-16 w-16 rounded-full object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-full bg-accent/15 text-2xl">👤</div>}
        <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-extrabold">{profile?.name || user.displayName || 'User'}</h2><p className="truncate text-xs text-slate-500">{user.email}</p>
          <span className="mt-1 inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-bold capitalize text-accent">{profile?.role === 'admin' ? 'Admin' : profile?.badge || 'newbie'}</span></div>
      </div>

      <div className="flex gap-2"><button onClick={onEdit} className="btn flex-1 border border-slate-200 dark:border-white/10">✏️ Edit profile</button>{profile?.role === 'admin' && <button onClick={onAdmin} className="btn btn-primary flex-1">🛡️ Admin</button>}</div>

      <section className="space-y-2"><h3 className="font-extrabold">🔔 Notifications</h3>
        {notes === null ? <Spinner /> : notes.length ? notes.map((n) => (
          <button key={n.id} onClick={() => read(n)} className={`w-full rounded-xl border p-3 text-left text-sm transition ${n.read ? 'border-slate-200 opacity-70 dark:border-white/10' : 'border-accent/40 bg-accent/5'}`}>
            <p className="font-bold">{n.title}</p><p className="text-slate-500 dark:text-slate-400">{n.message || n.msg}</p>
            {toDate(n.createdAt) && <p className="mt-1 text-[11px] text-slate-400">{toDate(n.createdAt).toLocaleString()}</p>}
          </button>
        )) : <p className="text-sm text-slate-500">No notifications.</p>}
      </section>

      <section className="space-y-2"><h3 className="font-extrabold">📦 My posts</h3>
        {mine === null ? <Spinner /> : mine.length ? mine.map((p) => (
          <div key={p.id} className="flex items-center gap-2"><button onClick={() => onOpen(p.id)} className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left dark:border-white/10">
            <span className="line-clamp-1 font-bold">{p.title}</span><span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold capitalize ${badge[p.status] || ''}`}>{p.pendingEdit ? 'edit pending' : p.status}</span>
          </button><button aria-label="Edit" onClick={() => onEditPost(p)} className="rounded-xl border border-slate-200 px-3 py-3 dark:border-white/10">✏️</button><button aria-label="Delete" onClick={() => del(p)} className="rounded-xl border border-red-500/40 px-3 py-3 text-red-500">🗑</button></div>
        )) : <p className="text-sm text-slate-500">You haven't posted yet.</p>}
      </section>

      <div className="flex gap-2">
        <a href={SUPPORT_LINK} target="_blank" rel="noreferrer" className="btn flex-1 border border-slate-200 dark:border-white/10">Support</a>
        <button onClick={() => signOut(auth)} className="btn flex-1 border border-red-500/40 text-red-500">Sign out</button>
      </div>
    </div>
  )
}
