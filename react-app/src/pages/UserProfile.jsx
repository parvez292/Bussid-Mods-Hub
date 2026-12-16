import { useEffect, useState } from 'react'
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Card, Empty, Spinner } from '../ui'
import { t } from '../i18n'

export default function UserProfile({ uid, me, onOpen, onBack, onReport, onMessage }) {
  const [u, setU] = useState(undefined), [posts, setPosts] = useState(null)
  useEffect(() => {
    getDoc(doc(db, 'users', uid)).then((s) => setU(s.exists() ? s.data() : null)).catch(() => setU(null))
    getDocs(query(collection(db, 'posts'), where('authorId', '==', uid), where('status', '==', t('approved'))))
      .then((s) => setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.createdAt) || 0) - (toDate(a.createdAt) || 0))))
      .catch(() => setPosts([]))
  }, [uid])

  if (u === undefined) return <Spinner />
  const links = Object.entries(u?.socialLinks || {}).filter(([, v]) => v)
  const joined = toDate(u?.joinDate)
  return (
    <div className="space-y-5">
      <button onClick={onBack} className="text-sm font-bold text-accent">{t("← Back")}</button>
      {u === null ? <Empty>{t("User not found.")}</Empty> : (
        <>
          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
            <div className="h-28 bg-gradient-to-br from-navy-800 to-accent" style={u.coverURL ? { backgroundImage: `url(${u.coverURL})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined} />
            <div className="space-y-2 p-4">
              {u.photoURL ? <img src={u.photoURL} alt="" className="-mt-12 h-20 w-20 rounded-full border-4 border-white object-cover dark:border-navy-900" /> : <div className="-mt-12 grid h-20 w-20 place-items-center rounded-full border-4 border-white bg-accent/20 text-3xl dark:border-navy-900">👤</div>}
              <h2 className="text-xl font-extrabold">{u.name}</h2>
              <span className="inline-block rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-bold capitalize text-accent">{u.role === 'admin' ? t('Admin') : u.badge || 'newbie'}</span>
              {u.bio && <p className="text-sm">{u.bio}</p>}
              {joined && <p className="text-xs text-slate-500">{t('Joined')} {joined.toLocaleDateString()}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {links.map(([k, v]) => <a key={k} href={/^https?:/i.test(v) ? v : `https://${v}`} target="_blank" rel="noreferrer" className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold capitalize dark:border-white/10">{k}</a>)}
                {me && me.uid !== uid && <button onClick={() => onMessage({ id: uid, name: u.name, photo: u.photoURL })} className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">{t("💬 Message")}</button>}
                {me && me.uid !== uid && <button onClick={() => onReport({ type: 'user', id: uid, name: u.name })} className="rounded-full border border-red-500/40 px-3 py-1 text-xs font-bold text-red-500">{t("🚩 Report")}</button>}
              </div>
            </div>
          </div>
          <h3 className="font-extrabold">{t('Mods')} ({posts?.length ?? '…'})</h3>
          {posts === null ? <Spinner /> : posts.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p) => <Card key={p.id} p={p} fav={false} onFav={() => {}} onOpen={onOpen} />)}</div> : <Empty>{t("No public mods yet.")}</Empty>}
        </>
      )}
    </div>
  )
}
