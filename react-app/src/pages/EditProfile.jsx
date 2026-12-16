import { useState } from 'react'
import { doc, updateDoc } from 'firebase/firestore'
import { db, uploadImage } from '../firebase'
import { t } from '../i18n'

const LINK = /(https?:\/\/)|(www\.)|([a-z0-9-]+\.(com|net|org|io|me|link|xyz|info|co|bd|in|gg|tk|ru|cc|to|ly))/i

export default function EditProfile({ user, profile, onDone }) {
  const s = profile?.socialLinks || {}
  const [f, setF] = useState({ name: profile?.name || '', dob: profile?.dob || '', bio: profile?.bio || '', facebook: s.facebook || '', whatsapp: s.whatsapp || '', telegram: s.telegram || '', youtube: s.youtube || '' })
  const [photo, setPhoto] = useState(null), [cover, setCover] = useState(null)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault(); setErr('')
    const name = f.name.trim(), bio = f.bio.trim()
    if (!name) return setErr(t(t('Name cannot be empty.')))
    if (bio && LINK.test(bio)) return setErr(t(t('Bio cannot contain links.')))
    setBusy(true)
    try {
      const upd = { name, dob: f.dob, bio, socialLinks: { facebook: f.facebook.trim(), whatsapp: f.whatsapp.trim(), telegram: f.telegram.trim(), youtube: f.youtube.trim() } }
      if (photo) upd.photoURL = await uploadImage(photo)
      if (cover) upd.coverURL = await uploadImage(cover)
      await updateDoc(doc(db, 'users', user.uid), upd)
      onDone()
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className="rise mx-auto max-w-lg space-y-3">
      <h2 className="text-xl font-extrabold">{t("Edit profile")}</h2>
      <input className="inp" placeholder={t("Name")} value={f.name} onChange={set('name')} />
      <input className="inp" type="date" value={f.dob} onChange={set('dob')} />
      <textarea className="inp min-h-24" placeholder="Bio (no links)" maxLength={200} value={f.bio} onChange={set('bio')} />
      {['facebook', 'whatsapp', 'telegram', 'youtube'].map((k) => <input key={k} className="inp" placeholder={`${k[0].toUpperCase() + k.slice(1)} link`} value={f[k]} onChange={set(k)} />)}
      <label className="block text-sm font-bold">{t("Profile photo")}<input className="mt-1 block w-full text-sm" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0] || null)} /></label>
      <label className="block text-sm font-bold">{t("Cover photo")}<input className="mt-1 block w-full text-sm" type="file" accept="image/*" onChange={(e) => setCover(e.target.files[0] || null)} /></label>
      {err && <p className="text-sm font-semibold text-red-500">{err}</p>}
      <div className="flex gap-2"><button type="button" onClick={onDone} className="btn flex-1 border border-slate-200 dark:border-white/10">{t("Cancel")}</button><button disabled={busy} className="btn btn-primary flex-1 disabled:opacity-60">{busy ? t('Saving…') : t('Save')}</button></div>
    </form>
  )
}
