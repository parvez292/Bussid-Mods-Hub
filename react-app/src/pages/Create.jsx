import { useState } from 'react'
import { addDoc, collection, doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db, uploadImage } from '../firebase'
import { CATS } from '../config'
import { t } from '../i18n'

const MAX_LINKS = 4, MAX_IMAGES = 5
const blank = { title: '', category: '', desc: '', keywords: '', promoLink: '', sizeVal: '', sizeUnit: 'MB', version: '' }

// editPost: when set, the form edits that post (approved posts go to admin review as `pendingEdit`)
export default function Create({ user, profile, editPost, onDone }) {
  const sz = (editPost?.fileSize || '').split(' ')
  const [f, setF] = useState(editPost ? {
    title: editPost.title || '', category: editPost.category || '', desc: editPost.description || editPost.desc || '',
    keywords: (editPost.keywords || []).join(', '), promoLink: editPost.promoLink || '',
    sizeVal: sz[0] || '', sizeUnit: ['KB', 'MB', 'GB'].includes(sz[1]) ? sz[1] : 'MB', version: editPost.bussidVersion || '',
  } : blank)
  const [links, setLinks] = useState(editPost?.downloadLinks?.length ? editPost.downloadLinks.map((l) => ({ platform: l.platform || '', url: l.url || '' })) : [{ platform: '', url: '' }])
  const [kept, setKept] = useState(editPost?.images || [])
  const [files, setFiles] = useState([])
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setLink = (i, k, v) => setLinks(links.map((l, j) => (j === i ? { ...l, [k]: v } : l)))
  const room = MAX_IMAGES - kept.length

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    const title = f.title.trim(), desc = f.desc.trim()
    const dl = links.map((l) => ({ platform: l.platform.trim(), url: l.url.trim() })).filter((l) => l.url)
    if (title.length < 4) return setErr(t(t('Title must be at least 4 characters.')))
    if (!f.category) return setErr(t(t('Please choose a category.')))
    if (desc.length < 10) return setErr(t(t('Description is too short.')))
    if (!dl.length || dl.some((l) => !/^https?:\/\//i.test(l.url))) return setErr(t('Add at least one valid download link (https://…).'))
    if (!kept.length && !files.length) return setErr(t(t('Add at least one screenshot.')))
    setBusy(true)
    try {
      const images = [...kept]
      for (const file of files.slice(0, Math.max(room, 0))) images.push(await uploadImage(file))
      const common = {
        title, category: f.category, desc, description: desc,
        keywords: f.keywords ? f.keywords.split(',').map((k) => k.trim()).filter(Boolean) : [],
        promoLink: f.promoLink.trim(), fileSize: f.sizeVal ? `${f.sizeVal} ${f.sizeUnit}` : '', bussidVersion: f.version.trim(),
        images, downloadLinks: dl,
      }
      if (editPost) {
        const ref = doc(db, 'posts', editPost.id)
        if (editPost.status === t('approved')) await updateDoc(ref, { pendingEdit: { ...common, filePasswordEnc: editPost.filePasswordEnc ?? null } })
        else await updateDoc(ref, { ...common, updatedAt: serverTimestamp(), ...(editPost.status === t('rejected') ? { status: t('pending'), resubmittedAt: serverTimestamp() } : {}) })
      } else {
        await addDoc(collection(db, 'posts'), {
          ...common, filePasswordEnc: null, filePassword: '',
          authorId: user.uid, authorName: profile?.name || user.displayName || 'Unknown',
          authorPhoto: profile?.photoURL || profile?.photo || '', authorBadge: profile?.badge || 'newbie',
          status: t('pending'), views: 0, likes: 0, downloads: 0, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        })
        setF(blank); setLinks([{ platform: '', url: '' }]); setFiles([])
      }
      onDone()
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="rise mx-auto max-w-lg space-y-3">
      <h2 className="text-xl font-extrabold">{editPost ? t('Edit mod') : t('Upload a mod')}</h2>
      <p className="text-xs text-slate-500">{editPost?.status === t('approved') ? t('Your changes will be sent to an admin for approval. The live post stays unchanged until then.') : t('Your post is reviewed by an admin before it appears publicly.')}</p>
      <input className="inp" placeholder={t("Title")} value={f.title} onChange={set('title')} maxLength={80} />
      <select className="inp" value={f.category} onChange={set('category')}><option value="">{t("— Select category —")}</option>{CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select>
      <textarea className="inp min-h-28" placeholder={t("Description")} value={f.desc} onChange={set('desc')} />
      <input className="inp" placeholder="Keywords (comma separated)" value={f.keywords} onChange={set('keywords')} />
      <div className="space-y-2">
        {links.map((l, i) => (
          <div key={i} className="flex gap-2">
            <input className="inp !w-2/5" placeholder={t("Platform")} value={l.platform} onChange={(e) => setLink(i, 'platform', e.target.value)} />
            <input className="inp" placeholder="https://…" inputMode="url" value={l.url} onChange={(e) => setLink(i, 'url', e.target.value)} />
          </div>
        ))}
        {links.length < MAX_LINKS && <button type="button" onClick={() => setLinks([...links, { platform: '', url: '' }])} className="text-sm font-bold text-accent">{t("+ Add link")}</button>}
      </div>
      <div className="flex gap-2">
        <input className="inp" type="number" min="0" placeholder={t("File size")} value={f.sizeVal} onChange={set('sizeVal')} />
        <select className="inp !w-28" value={f.sizeUnit} onChange={set('sizeUnit')}><option>KB</option><option>MB</option><option>GB</option></select>
      </div>
      <input className="inp" placeholder="BUSSID version (optional)" value={f.version} onChange={set('version')} />
      <input className="inp" placeholder="Promo link (optional)" value={f.promoLink} onChange={set('promoLink')} />
      {kept.length > 0 && (
        <div className="flex flex-wrap gap-2">{kept.map((u) => (
          <div key={u} className="relative"><img src={u} alt="" className="h-20 w-20 rounded-lg object-cover" /><button type="button" onClick={() => setKept(kept.filter((x) => x !== u))} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[11px] text-white">✕</button></div>
        ))}</div>
      )}
      {room > 0 && <label className="block text-sm font-bold">{t('Add screenshots')} ({room} {t('more')})
        <input className="mt-1 block w-full text-sm" type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, room))} />
      </label>}
      {files.length > 0 && <p className="text-xs text-slate-500">{files.length} {t('new image(s) selected')}</p>}
      {err && <p className="text-sm font-semibold text-red-500">{err}</p>}
      <div className="flex gap-2">
        {editPost && <button type="button" onClick={onDone} className="btn flex-1 border border-slate-200 dark:border-white/10">{t("Cancel")}</button>}
        <button disabled={busy} className="btn btn-primary flex-1 disabled:opacity-60">{busy ? t('Saving…') : editPost ? t('Save changes') : t('Submit for review')}</button>
      </div>
    </form>
  )
}
