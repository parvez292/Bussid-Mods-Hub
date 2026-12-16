import { useEffect, useState } from 'react'
import { doc, getDoc, increment, updateDoc } from 'firebase/firestore'
import { db, toDate } from '../firebase'
import { Spinner } from '../ui'
import { t } from '../i18n'

export default function Detail({ id, user, onClose, onReport, onUser }) {
  const [p, setP] = useState(undefined)
  useEffect(() => {
    let live = true
    const ref = doc(db, 'posts', id)
    getDoc(ref).then((s) => {
      if (!live) return
      const d = s.exists() ? { id: s.id, ...s.data() } : null
      setP(d && (d.status === t('approved') || d.authorId === user?.uid) ? d : null)
      if (d) updateDoc(ref, { views: increment(1) }).catch(() => {})
    }).catch(() => live && setP(null))
    const k = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    return () => { live = false; removeEventListener('keydown', k) }
  }, [id])

  const dl = (url) => { updateDoc(doc(db, 'posts', id), { downloads: increment(1) }).catch(() => {}); window.open(url, '_blank', 'noopener') }
  const date = p && toDate(p.createdAt)
  const share = async () => {
    const url = `${location.origin}${location.pathname}?post=${id}`
    try { if (navigator.share) await navigator.share({ title: p?.title, url }); else { await navigator.clipboard.writeText(url); alert(t(t('Link copied!'))) } } catch { /* cancelled */ }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="rise max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] dark:bg-navy-900 sm:rounded-3xl">
        {p === undefined ? <Spinner /> : p === null ? (
          <div className="p-8 text-center"><p>{t("This mod is not available.")}</p><button onClick={onClose} className="btn btn-primary mt-4">{t("Close")}</button></div>
        ) : (
          <>
            {p.images?.length > 0 && (
              <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto bg-black/5 [scrollbar-width:none]">
                {p.images.map((u) => <img key={u} src={u} alt="" loading="lazy" className="h-56 w-full shrink-0 snap-center object-cover" />)}
              </div>
            )}
            <div className="space-y-3 p-5">
              <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-bold text-accent">{p.category}</span>
              <h2 className="text-xl font-extrabold">{p.title}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">{t("by")} <button onClick={() => p.authorId && onUser(p.authorId)} className="font-bold text-accent">{p.authorName || 'Unknown'}</button>{date ? ` · ${date.toLocaleDateString()}` : ''}{p.fileSize ? ` · ${p.fileSize}` : ''}{p.bussidVersion ? ` · v${p.bussidVersion}` : ''}</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{p.description || p.desc}</p>
              {p.keywords?.length > 0 && <div className="flex flex-wrap gap-1.5">{p.keywords.map((k) => <span key={k} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs dark:border-white/10">#{k}</span>)}</div>}
              <div className="space-y-2 pt-2">
                {(p.downloadLinks || []).map((l, i) => <button key={i} onClick={() => dl(l.url)} className="btn btn-primary w-full">⬇ {l.platform || `Download ${i + 1}`}</button>)}
                <button onClick={share} className="btn w-full border border-slate-200 dark:border-white/10">{t("🔗 Share")}</button>
                {user && <button onClick={() => onReport({ type: 'post', id: p.id, title: p.title, authorId: p.authorId, authorName: p.authorName })} className="btn w-full border border-slate-200 dark:border-white/10">{t("🚩 Report")}</button>}
                <button onClick={onClose} className="btn w-full border border-slate-200 dark:border-white/10">{t("Close")}</button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
