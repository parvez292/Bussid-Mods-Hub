import { useEffect, useMemo, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, Timestamp, where } from 'firebase/firestore'
import { db } from '../firebase'
import { Empty, Spinner } from '../ui'
import { t } from '../i18n'

const PERIODS = [['w', 'This week', 7], ['m', 'This month', 30], ['a', 'All time', 0]]

export default function Leaderboard({ onUser }) {
  const [p, setP] = useState('w'), [posts, setPosts] = useState(null)
  useEffect(() => {
    setPosts(null)
    const days = PERIODS.find((x) => x[0] === p)[2]
    const c = [where('status', '==', t('approved'))]
    if (days) c.push(where('createdAt', '>=', Timestamp.fromDate(new Date(Date.now() - days * 864e5))))
    getDocs(query(collection(db, 'posts'), ...c, orderBy('createdAt', 'desc'), limit(300)))
      .then((s) => setPosts(s.docs.map((d) => d.data()))).catch(() => setPosts([]))
  }, [p])

  const rows = useMemo(() => {
    const a = {}
    ;(posts || []).forEach((x) => {
      if (!x.authorId) return
      const r = (a[x.authorId] ||= { uid: x.authorId, name: x.authorName || 'Unknown', photo: x.authorPhoto, posts: 0, downloads: 0 })
      r.posts += 1; r.downloads += x.downloads || 0
    })
    return Object.values(a).sort((x, y) => y.posts - x.posts || y.downloads - x.downloads).slice(0, 20)
  }, [posts])

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h2 className="text-xl font-extrabold">{t("🏆 Top creators")}</h2>
      <div className="flex gap-2">{PERIODS.map(([k, label]) => <button key={k} onClick={() => setP(k)} className={`flex-1 rounded-full px-3 py-1.5 text-sm font-bold ${p === k ? 'bg-accent text-white' : 'border border-slate-200 dark:border-white/10'}`}>{t(label)}</button>)}</div>
      {posts === null ? <Spinner /> : rows.length ? rows.map((r, i) => (
        <button key={r.uid} onClick={() => onUser(r.uid)} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left dark:border-white/10">
          <span className="w-7 text-center text-lg font-extrabold">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
          {r.photo ? <img src={r.photo} alt="" className="h-10 w-10 rounded-full object-cover" /> : <div className="grid h-10 w-10 place-items-center rounded-full bg-accent/15">👤</div>}
          <div className="min-w-0 flex-1"><p className="truncate font-bold">{r.name}</p><p className="text-xs text-slate-500">{r.posts} mods · ⬇ {r.downloads}</p></div>
        </button>
      )) : <Empty>{t("No data for this period.")}</Empty>}
    </div>
  )
}
