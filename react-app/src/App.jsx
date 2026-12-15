import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db, toDate } from './firebase'
import { SUPPORT_LINK } from './config'
import { Screen, Spinner } from './ui'
import Feed from './pages/Feed'
import Detail from './pages/Detail'
import Create from './pages/Create'
import Profile from './pages/Profile'
import Auth from './pages/Auth'
import EditProfile from './pages/EditProfile'
import UserProfile from './pages/UserProfile'
import Leaderboard from './pages/Leaderboard'
import Admin from './pages/Admin'
import ReportModal from './ReportModal'

function useStore(key, init) {
  const [v, set] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? init } catch { return init } })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ } }, [key, v])
  return [v, set]
}
const useOnline = () => {
  const [on, set] = useState(navigator.onLine)
  useEffect(() => { const a = () => set(true), b = () => set(false); addEventListener('online', a); addEventListener('offline', b); return () => { removeEventListener('online', a); removeEventListener('offline', b) } }, [])
  return on
}
function useInstall() {
  const [evt, setEvt] = useState(null)
  useEffect(() => { const h = (e) => { e.preventDefault(); setEvt(e) }; addEventListener('beforeinstallprompt', h); addEventListener('appinstalled', () => setEvt(null)); return () => removeEventListener('beforeinstallprompt', h) }, [])
  return evt && (async () => { evt.prompt(); await evt.userChoice; setEvt(null) })
}

export default function App() {
  const [dark, setDark] = useStore('bmh-dark', true)
  const [user, setUser] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [maint, setMaint] = useState(null)
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get('tab') || 'home')
  const [open, setOpen] = useState(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [viewUser, setViewUser] = useState(null)
  const [report, setReport] = useState(null)
  const online = useOnline(), install = useInstall()

  useEffect(() => { document.documentElement.classList.toggle('dark', dark); document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#081B2D' : '#ffffff') }, [dark])
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  useEffect(() => onSnapshot(doc(db, 'config', 'app'), (s) => setMaint(s.exists() ? s.data() : {}), () => setMaint({})), [])
  useEffect(() => {
    setProfile(null)
    if (!user) return
    const ref = doc(db, 'users', user.uid)
    updateDoc(ref, { online: true, lastSeen: serverTimestamp() }).catch(() => {})
    return onSnapshot(ref, (s) => setProfile(s.exists() ? s.data() : {}), () => setProfile({}))
  }, [user?.uid])

  const isAdmin = profile?.role === 'admin'
  const banUntil = toDate(profile?.banUntil)
  const banned = profile?.banned && (!banUntil || banUntil > new Date())
  const needLogin = () => setAuthOpen(true)
  const openUser = (uid) => { if (!uid) return; setOpen(null); setViewUser(uid); setTab('user') }

  if (user === undefined || maint === null) return <Spinner />
  if (maint.maintenance && !isAdmin) return <Screen icon="🛠️" title="Under Maintenance">{maint.maintenanceMsg || 'We are upgrading BUSSID Mods Hub. Please check back soon!'}</Screen>
  if (user && profile === null) return <Spinner />
  if (banned) return <Screen icon="🚫" title="Account Banned">{profile.banReason || 'Your account has been suspended.'}<div className="mt-4 flex justify-center gap-2"><a className="btn border border-slate-200 dark:border-white/10" href={SUPPORT_LINK}>Contact support</a><button className="btn border border-red-500/40 text-red-500" onClick={() => auth.signOut()}>Sign out</button></div></Screen>

  const go = (k) => { if ((k === 'create' || k === 'saved' || k === 'me') && !user) return needLogin(); setTab(k) }
  const nav = [['home', '🏠', 'Home'], ['top', '🏆', 'Top'], ['create', '➕', 'Upload'], ['saved', '🔖', 'Saved'], ['me', '👤', 'Profile']]

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-white/10 dark:bg-navy-950/80">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-soft text-lg shadow-glow">🚌</div>
          <h1 className="flex-1 text-lg font-extrabold tracking-tight">BUSSID <span className="text-accent">Mods</span> Hub</h1>
          {!online && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">Offline</span>}
          {install && <button onClick={install} className="btn btn-primary !py-2">Install</button>}
          {!user && <button onClick={needLogin} className="btn btn-primary !py-2">Sign in</button>}
          <button onClick={() => setDark(!dark)} aria-label="Toggle theme" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 hover:bg-slate-100 dark:border-white/10 dark:hover:bg-white/10">{dark ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4">
        {tab === 'create' && user ? <Create user={user} profile={profile} onDone={() => setTab('me')} />
          : tab === 'me' && user ? <Profile user={user} profile={profile} onOpen={setOpen} onEdit={() => setTab('edit')} onAdmin={() => setTab('admin')} />
          : tab === 'edit' && user ? <EditProfile user={user} profile={profile} onDone={() => setTab('me')} />
          : tab === 'admin' && user ? <Admin user={user} profile={profile} onOpen={setOpen} />
          : tab === 'top' ? <Leaderboard onUser={openUser} />
          : tab === 'user' && viewUser ? <UserProfile key={viewUser} uid={viewUser} me={user} onOpen={setOpen} onBack={() => setTab('home')} onReport={setReport} />
          : tab === 'saved' && user ? <Feed key="saved" mode="saved" user={user} onOpen={setOpen} needLogin={needLogin} />
          : <Feed key="home" mode="home" user={user} onOpen={setOpen} needLogin={needLogin} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-navy-950/90">
        <div className="mx-auto flex max-w-md">
          {nav.map(([k, ico, label]) => <button key={k} onClick={() => go(k)} className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-bold transition ${tab === k ? 'text-accent' : 'text-slate-500'}`}><span className="text-xl">{ico}</span>{label}</button>)}
        </div>
      </nav>

      {open && <Detail id={open} user={user} onClose={() => setOpen(null)} onReport={setReport} onUser={openUser} />}
      {report && user && <ReportModal target={report} user={user} profile={profile} onClose={() => setReport(null)} />}
      {authOpen && <Auth onClose={() => setAuthOpen(false)} />}
    </div>
  )
}
