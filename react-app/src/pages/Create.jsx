import { useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db, uploadImage } from '../firebase'
import { CATS } from '../config'

const MAX_LINKS = 4, MAX_IMAGES = 5
const blank = { title: '', category: '', desc: '', keywords: '', promoLink: '', sizeVal: '', sizeUnit: 'MB', version: '' }

export default function Create({ user, profile, onDone }) {
  const [f, setF] = useState(blank)
  const [links, setLinks] = useState([{ platform: '', url: '' }])
  const [files, setFiles] = useState([])
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setLink = (i, k, v) => setLinks(links.map((l, j) => (j === i ? { ...l, [k]: v } : l)))

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    const title = f.title.trim(), desc = f.desc.trim()
    const dl = links.map((l) => ({ platform: l.platform.trim(), url: l.url.trim() })).filter((l) => l.url)
    if (title.length < 4) return setErr('Title must be at least 4 characters.')
    if (!f.category) return setErr('Please choose a category.')
    if (desc.length < 10) return setErr('Description is too short.')
    if (!dl.length || dl.some((l) => !/^https?:\/\//i.test(l.url))) return setErr('Add at least one valid download link (https://…).')
    if (!files.length) return setErr('Add at least one screenshot.')
    setBusy(true)
    try {
      const images = []
      for (const file of files) images.push(await uploadImage(file))
      await addDoc(collection(db, 'posts'), {
        title, category: f.category, desc, description: desc,
        keywords: f.keywords ? f.keywords.split(',').map((k) => k.trim()).filter(Boolean) : [],
        promoLink: f.promoLink.trim(), filePasswordEnc: null, filePassword: '',
        fileSize: f.sizeVal ? `${f.sizeVal} ${f.sizeUnit}` : '', bussidVersion: f.version.trim(),
        images, downloadLinks: dl,
        authorId: user.uid, authorName: profile?.name || user.displayName || 'Unknown',
        authorPhoto: profile?.photoURL || profile?.photo || '', authorBadge: profile?.badge || 'newbie',
        status: 'pending', views: 0, likes: 0, downloads: 0,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      })
      setF(blank); setLinks([{ platform: '', url: '' }]); setFiles([])
      onDone()
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="rise mx-auto max-w-lg space-y-3">
      <h2 className="text-xl font-extrabold">Upload a mod</h2>
      <p className="text-xs text-slate-500">Your post is reviewed by an admin before it appears publicly.</p>
      <input className="inp" placeholder="Title" value={f.title} onChange={set('title')} maxLength={80} />
      <select className="inp" value={f.category} onChange={set('category')}><option value="">— Select category —</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
      <textarea className="inp min-h-28" placeholder="Description" value={f.desc} onChange={set('desc')} />
      <input className="inp" placeholder="Keywords (comma separated)" value={f.keywords} onChange={set('keywords')} />
      <div className="space-y-2">
        {links.map((l, i) => (
          <div key={i} className="flex gap-2">
            <input className="inp !w-2/5" placeholder="Platform" value={l.platform} onChange={(e) => setLink(i, 'platform', e.target.value)} />
            <input className="inp" placeholder="https://…" inputMode="url" value={l.url} onChange={(e) => setLink(i, 'url', e.target.value)} />
          </div>
        ))}
        {links.length < MAX_LINKS && <button type="button" onClick={() => setLinks([...links, { platform: '', url: '' }])} className="text-sm font-bold text-accent">+ Add link</button>}
      </div>
      <div className="flex gap-2">
        <input className="inp" type="number" min="0" placeholder="File size" value={f.sizeVal} onChange={set('sizeVal')} />
        <select className="inp !w-28" value={f.sizeUnit} onChange={set('sizeUnit')}><option>KB</option><option>MB</option><option>GB</option></select>
      </div>
      <input className="inp" placeholder="BUSSID version (optional)" value={f.version} onChange={set('version')} />
      <input className="inp" placeholder="Promo link (optional)" value={f.promoLink} onChange={set('promoLink')} />
      <label className="block text-sm font-bold">Screenshots (max {MAX_IMAGES})
        <input className="mt-1 block w-full text-sm" type="file" accept="image/*" multiple onChange={(e) => setFiles([...e.target.files].slice(0, MAX_IMAGES))} />
      </label>
      {files.length > 0 && <p className="text-xs text-slate-500">{files.length} image(s) selected</p>}
      {err && <p className="text-sm font-semibold text-red-500">{err}</p>}
      <button disabled={busy} className="btn btn-primary w-full disabled:opacity-60">{busy ? 'Uploading…' : 'Submit for review'}</button>
    </form>
  )
}
