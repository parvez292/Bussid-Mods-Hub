import { useEffect, useRef, useState } from 'react'
import { addDoc, arrayRemove, arrayUnion, collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Spinner } from '../ui'
import { t } from '../i18n'

export default function Chat({ user, profile, other, onBack }) {
  const chatId = [user.uid, other.id].sort().join('_')
  const chatRef = doc(db, 'chats', chatId)
  const [ready, setReady] = useState(false), [msgs, setMsgs] = useState([])
  const [text, setText] = useState(''), [theirs, setTheirs] = useState(null), [err, setErr] = useState('')
  const end = useRef(null)
  const iBlocked = (profile?.blockedUsers || []).includes(other.id)
  const blockedMe = (theirs?.blockedUsers || []).includes(user.uid)

  useEffect(() => {
    let off = () => {}, off2 = () => {}, live = true
    ;(async () => {
      try {
        const s = await getDoc(chatRef)
        if (!s.exists()) await setDoc(chatRef, { participants: [user.uid, other.id], lastMessage: '', lastSenderId: '', updatedAt: serverTimestamp(), unread: {} })
        if (!live) return
        setReady(true)
        off = onSnapshot(query(collection(chatRef, 'messages'), orderBy('createdAt', 'asc'), limit(100)), (m) => setMsgs(m.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => setErr(e.message))
        off2 = onSnapshot(doc(db, 'users', other.id), (u) => setTheirs(u.data() || {}))
      } catch (e) { setErr(e.message) }
    })()
    return () => { live = false; off(); off2() }
  }, [chatId])

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
    if (ready) updateDoc(chatRef, { [`unread.${user.uid}`]: false, [`seenAt.${user.uid}`]: serverTimestamp() }).catch(() => {})
  }, [msgs.length, ready])

  const send = async (e) => {
    e.preventDefault()
    const body = text.trim()
    if (!body || iBlocked || blockedMe) return
    setText(''); setErr('')
    try {
      await addDoc(collection(chatRef, 'messages'), { text: body, senderId: user.uid, senderName: profile?.name || '', createdAt: serverTimestamp() })
      await updateDoc(chatRef, { lastMessage: body, lastSenderId: user.uid, updatedAt: serverTimestamp(), [`unread.${other.id}`]: true })
    } catch (e2) { setErr(t('Failed to send:') + ' ' + e2.message) }
  }
  const toggleBlock = async () => {
    if (!iBlocked && !confirm(`Block ${other.name}? They won't be able to message you.`)) return
    await updateDoc(doc(db, 'users', user.uid), { blockedUsers: iBlocked ? arrayRemove(other.id) : arrayUnion(other.id) }).catch((e) => setErr(e.message))
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-11rem)] max-w-lg flex-col">
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3 dark:border-white/10">
        <button onClick={onBack} className="text-lg">←</button>
        {other.photo ? <img src={other.photo} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="grid h-9 w-9 place-items-center rounded-full bg-accent/15">👤</div>}
        <div className="min-w-0 flex-1"><p className="truncate font-bold">{other.name}</p><p className="text-[11px] text-slate-500">{theirs?.online ? t('🟢 Online') : t('Offline')}</p></div>
        <button onClick={toggleBlock} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold dark:border-white/10">{iBlocked ? t('Unblock') : t('Block')}</button>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto py-3">
        {!ready && !err ? <Spinner /> : msgs.map((m) => {
          const mine = m.senderId === user.uid
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${mine ? 'rounded-br-sm bg-accent text-white' : 'rounded-bl-sm bg-slate-100 dark:bg-navy-800'}`}>
                {m.text}<span className="mt-0.5 block text-right text-[10px] opacity-60">{toDate(m.createdAt)?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || ''}</span>
              </div>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      {err && <p className="pb-1 text-xs font-semibold text-red-500">{err}</p>}
      {iBlocked ? <p className="py-2 text-center text-xs text-slate-500">{t("You blocked this user. Unblock to send messages.")}</p>
        : blockedMe ? <p className="py-2 text-center text-xs text-slate-500">{t("You can't message this user.")}</p>
        : <form onSubmit={send} className="flex gap-2"><input className="inp" placeholder={t("Type a message…")} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} /><button className="btn btn-primary">{t("Send")}</button></form>}
    </div>
  )
}
