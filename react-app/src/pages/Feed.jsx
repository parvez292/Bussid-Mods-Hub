import { useEffect, useMemo, useState } from 'react'
import { arrayRemove, arrayUnion, collection, getDocs, limit, orderBy, query, updateDoc, doc, where } from 'firebase/firestore'
import { db } from '../firebase'
import { CATS } from '../config'
import { Card, Empty, Spinner } from '../ui'
import { t } from '../i18n'

// mode: 'home' (all approved posts) | 'saved' (posts the user bookmarked)
export default function Feed({ mode, user, onOpen, needLogin }) {
  const [posts, setPosts] = useState(null)
  const [err, setErr] = useState('')
  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')

  useEffect(() => {
    let live = true
    setPosts(null); setErr('')
    const base = [where('status', '==', t('approved'))]
    if (mode === 'saved') base.push(where('favoritedBy', 'array-contains', user.uid))
    getDocs(query(collection(db, 'posts'), ...base, orderBy('createdAt', 'desc'), limit(100)))
      .then((s) => live && setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch((e) => { console.error(e); live && (setErr(e.message), setPosts([])) })
    return () => { live = false }
  }, [mode, user?.uid])

  const toggleFav = async (p) => {
    if (!user) return needLogin()
    const has = p.favoritedBy?.includes(user.uid)
    setPosts((l) => l.map((x) => x.id === p.id ? { ...x, favoritedBy: has ? x.favoritedBy.filter((u) => u !== user.uid) : [...(x.favoritedBy || []), user.uid] } : x))
    try { await updateDoc(doc(db, 'posts', p.id), { favoritedBy: has ? arrayRemove(user.uid) : arrayUnion(user.uid) }) } catch (e) { console.error(e) }
  }

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (posts || []).filter((p) => cat === 'All' || p.category === cat)
      .filter((p) => !s || `${p.title} ${p.desc || ''} ${p.authorName || ''} ${(p.keywords || []).join(' ')}`.toLowerCase().includes(s))
  }, [posts, cat, q])

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-extrabold">{mode === 'saved' ? t('🔖 Saved Mods') : t('Latest Mods')}</h2>
      <input className="inp" type="search" placeholder={t("Search mods…")} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {['All', ...CATS].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold transition ${cat === c ? 'bg-accent text-white shadow-glow' : 'border border-slate-200 bg-white hover:border-accent dark:border-white/10 dark:bg-navy-900'}`}>{t(c)}</button>
        ))}
      </div>
      {posts === null ? <Spinner /> : list.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => <Card key={p.id} p={p} fav={!!user && p.favoritedBy?.includes(user.uid)} onFav={toggleFav} onOpen={onOpen} />)}
        </div>
      ) : <Empty>{err ? `Could not load mods: ${err}` : mode === 'saved' ? t('No saved mods yet.') : t('No mods found.')}</Empty>}
    </div>
  )
}
