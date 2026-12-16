import { useEffect, useState } from 'react'
import { collection, doc, limit, onSnapshot, orderBy, query, where, writeBatch } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Empty, Spinner } from '../ui'
import { t } from '../i18n'

export default function Notifications({ user }) {
  const [list, setList] = useState(null)
  useEffect(() => onSnapshot(
    query(collection(db, 'notifications'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(50)),
    (s) => setList(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => setList([])
  ), [user.uid])

  const readOne = (n) => { if (!n.read) writeBatch(db).update(doc(db, 'notifications', n.id), { read: true }).commit().catch(() => {}) }
  const readAll = () => {
    const b = writeBatch(db); const un = (list || []).filter((n) => !n.read)
    un.forEach((n) => b.update(doc(db, 'notifications', n.id), { read: true }))
    if (un.length) b.commit().catch(() => {})
  }
  const unread = (list || []).filter((n) => !n.read).length

  return (
    <div className="mx-auto max-w-lg space-y-3">
      <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">{t("🔔 Notifications")}</h2>{unread > 0 && <button onClick={readAll} className="text-sm font-bold text-accent">{t("Mark all read")}</button>}</div>
      {list === null ? <Spinner /> : list.length ? list.map((n) => (
        <button key={n.id} onClick={() => readOne(n)} className={`w-full rounded-xl border p-3 text-left text-sm transition ${n.read ? 'border-slate-200 opacity-70 dark:border-white/10' : 'border-accent/40 bg-accent/5'}`}>
          <p className="font-bold">{n.title}</p><p className="text-slate-500 dark:text-slate-400">{n.message || n.msg}</p>
          {toDate(n.createdAt) && <p className="mt-1 text-[11px] text-slate-400">{toDate(n.createdAt).toLocaleString()}</p>}
        </button>
      )) : <Empty>{t("No notifications.")}</Empty>}
    </div>
  )
}
