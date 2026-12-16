import { useState } from 'react'
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, updateProfile } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, google } from '../firebase'
import { t } from '../i18n'

const newUserDoc = (name, email, photoURL = '') => ({
  name, email, photoURL, coverURL: '', dob: '', role: 'user', badge: 'newbie', banned: false, banUntil: null,
  online: true, lastSeen: serverTimestamp(), joinDate: serverTimestamp(),
  socialLinks: { facebook: '', whatsapp: '', telegram: '', youtube: '' },
})
const msg = (e) => ({ 'auth/invalid-credential': t('Wrong email or password.'), 'auth/email-already-in-use': t('Email already registered.'), 'auth/weak-password': t('Password must be at least 6 characters.'), 'auth/invalid-email': t('Invalid email.'), 'auth/popup-closed-by-user': '' }[e.code] ?? e.message)

export default function Auth({ onClose }) {
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', pass: '' })
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const run = async (fn) => { setErr(''); setOk(''); setBusy(true); try { await fn() } catch (e) { setErr(msg(e)) } finally { setBusy(false) } }
  const submit = (e) => { e.preventDefault(); run(async () => {
    if (mode === 'login') { await signInWithEmailAndPassword(auth, f.email.trim(), f.pass); onClose() }
    else if (mode === 'register') {
      if (f.name.trim().length < 2) throw new Error(t('Please enter your name.'))
      const r = await createUserWithEmailAndPassword(auth, f.email.trim(), f.pass)
      await updateProfile(r.user, { displayName: f.name.trim() })
      await setDoc(doc(db, 'users', r.user.uid), newUserDoc(f.name.trim(), f.email.trim())); onClose()
    } else { await sendPasswordResetEmail(auth, f.email.trim()); setOk(t('Reset link sent. Check your email.')) }
  }) }
  const withGoogle = () => run(async () => {
    const r = await signInWithPopup(auth, google)
    const ref = doc(db, 'users', r.user.uid)
    if (!(await getDoc(ref)).exists()) await setDoc(ref, newUserDoc(r.user.displayName || 'Unknown', r.user.email, r.user.photoURL || ''))
    onClose()
  })

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="rise w-full max-w-sm space-y-3 rounded-3xl bg-white p-6 dark:bg-navy-900">
        <h2 className="text-xl font-extrabold">{mode === 'login' ? t('Welcome back') : mode === 'register' ? t('Create account') : t('Reset password')}</h2>
        {mode === 'register' && <input className="inp" placeholder={t("Full name")} value={f.name} onChange={set('name')} />}
        <input className="inp" type="email" placeholder={t("Email")} value={f.email} onChange={set('email')} autoComplete="email" />
        {mode !== 'forgot' && <input className="inp" type="password" placeholder={t("Password")} value={f.pass} onChange={set('pass')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />}
        {err && <p className="text-sm font-semibold text-red-500">{err}</p>}
        {ok && <p className="text-sm font-semibold text-emerald-500">{ok}</p>}
        <button disabled={busy} className="btn btn-primary w-full disabled:opacity-60">{busy ? t('Please wait…') : mode === 'login' ? t('Sign in') : mode === 'register' ? t('Create account') : t('Send reset link')}</button>
        {mode !== 'forgot' && <button type="button" disabled={busy} onClick={withGoogle} className="btn w-full border border-slate-200 dark:border-white/10">{t("Continue with Google")}</button>}
        <div className="flex justify-between text-xs font-bold text-accent">
          <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? t('Create account') : t('Back to sign in')}</button>
          {mode === 'login' && <button type="button" onClick={() => setMode('forgot')}>{t("Forgot password?")}</button>}
        </div>
      </form>
    </div>
  )
}
