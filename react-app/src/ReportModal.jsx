import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { t } from './i18n'

const REASONS = ['Spam', 'Inappropriate content', 'Broken or fake link', 'Copyright / stolen work', 'Other']

// target: { type:'post', id, title, authorId, authorName } | { type:'user', id, name }
export default function ReportModal({ target, user, profile, onClose }) {
  const [reason, setReason] = useState(''), [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('')

  const send = async () => {
    if (!reason) return setMsg(t(t('Please choose a reason.')))
    setBusy(true)
    const base = { reporterId: user.uid, reporterName: profile?.name || 'Unknown', reason, details: details.trim(), status: t('pending'), createdAt: serverTimestamp() }
    try {
      await addDoc(collection(db, 'reports'), target.type === 'user'
        ? { type: 'user', reportedUserId: target.id, reportedUserName: target.name || 'Unknown', ...base }
        : { type: 'post', postId: target.id, postTitle: (target.title || '').slice(0, 200), postAuthorId: target.authorId || '', postAuthorName: (target.authorName || '').slice(0, 100), ...base })
      setMsg(t(t('Report submitted. Thank you! 🚩'))); setTimeout(onClose, 1200)
    } catch (e) { setMsg(e.message); setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="rise w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 dark:bg-navy-900">
        <h2 className="text-lg font-extrabold">{t('Report')} {t(target.type === 'user' ? 'user' : 'post')}</h2>
        <p className="line-clamp-1 text-sm text-slate-500">{target.type === 'user' ? target.name : target.title}</p>
        <select className="inp" value={reason} onChange={(e) => setReason(e.target.value)}><option value="">{t("— Reason —")}</option>{REASONS.map((r) => <option key={r} value={r}>{t(r)}</option>)}</select>
        <textarea className="inp min-h-20" placeholder="Details (optional)" value={details} onChange={(e) => setDetails(e.target.value)} />
        {msg && <p className="text-sm font-semibold text-accent">{msg}</p>}
        <div className="flex gap-2"><button onClick={onClose} className="btn flex-1 border border-slate-200 dark:border-white/10">{t("Cancel")}</button><button onClick={send} disabled={busy} className="btn btn-primary flex-1 disabled:opacity-60">{t("Submit")}</button></div>
      </div>
    </div>
  )
}
