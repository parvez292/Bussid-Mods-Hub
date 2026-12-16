import { useEffect, useState } from 'react'
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Empty, Spinner } from '../ui'
import { t } from '../i18n'

const cache = {}
export default function Messages({ user, onChat }) {
  const [threads, setThreads] = useState(null), [, bump] = useState(0)
  useEffect(() => onSnapshot(
    query(collection(db, 'chats'), where('participants', 'array-contains', user.uid), orderBy('updatedAt', 'desc'), limit(30)),
    async (s) => {
      const l = s.docs.map((d) => ({ id: d.id, ...d.data() }))
      setThreads(l)
      const miss = [...new Set(l.map((th) => th.participants.find((p) => p !== user.uid)).filter((i) => i && !cache[i]))]
      await Promise.all(miss.map((i) => getDoc(doc(db, 'users', i)).then((x) => { cache[i] = x.exists() ? x.data() : { name: 'Unknown' } }).catch(() => {})))
      bump((n) => n + 1)
    },
    () => setThreads([])
  ), [user.uid])

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <h2 className="text-xl font-extrabold">{t("💬 Messages")}</h2>
      {threads === null ? <Spinner /> : threads.length ? threads.map((th) => {
        const oid = th.participants.find((p) => p !== user.uid), o = cache[oid] || {}
        const unread = th.unread?.[user.uid] && th.lastSenderId !== user.uid
        return (
          <button key={th.id} onClick={() => onChat({ id: oid, name: o.name || 'User', photo: o.photoURL })} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left dark:border-white/10">
            {o.photoURL ? <img src={o.photoURL} alt="" className="h-11 w-11 rounded-full object-cover" /> : <div className="grid h-11 w-11 place-items-center rounded-full bg-accent/15">👤</div>}
            <div className="min-w-0 flex-1"><p className={`truncate ${unread ? 'font-extrabold' : 'font-bold'}`}>{o.name || '…'}</p><p className="truncate text-sm text-slate-500">{th.lastMessage || 'No messages yet'}</p></div>
            <div className="flex flex-col items-end gap-1"><span className="text-[11px] text-slate-400">{toDate(th.updatedAt)?.toLocaleDateString() || ''}</span>{unread && <span className="h-2.5 w-2.5 rounded-full bg-accent" />}</div>
          </button>
        )
      }) : <Empty>{t("No messages yet. Open a creator's profile and tap 💬 Message.")}</Empty>}
    </div>
  )
}
