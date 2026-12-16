import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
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
import Messages from './pages/Messages'
import Chat from './pages/Chat'
import Notifications from './pages/Notifications'
import Snow from './Snow'
import { getLang, setLang } from './i18n'
import { t } from './i18n'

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
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).get('post'))
  const [editPost, setEditPost] = useState(null)
  const [lang, setLangState] = useState(getLang())
  const toggleLang = () => { const n = lang === 'bn' ? 'en' : 'bn'; setLang(n); setLangState(n) }
  const [snow, setSnow] = useStore('bmh-snow', false)
  const [authOpen, setAuthOpen] = useState(false)
  const [viewUser, setViewUser] = useState(null)
  const [report, setReport] = useState(null)
  const [chatWith, setChatWith] = useState(null)
  const [unreadN, setUnreadN] = useState(0)
  const [unreadM, setUnreadM] = useState(0)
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

  useEffect(() => {
    if (!user) { setUnreadN(0); setUnreadM(0); return }
    const e = () => {}
    const a = onSnapshot(query(collection(db, 'notifications'), where('userId', '==', user.uid), where('read', '==', false)), (s) => setUnreadN(s.size), e)
    const b = onSnapshot(query(collection(db, 'chats'), where('participants', 'array-contains', user.uid)), (s) => setUnreadM(s.docs.filter((d) => { const c = d.data(); return c.lastSenderId && c.lastSenderId !== user.uid && c.unread?.[user.uid] }).length), e)
    return () => { a(); b() }
  }, [user?.uid])

  const isAdmin = profile?.role === 'admin'
  const banUntil = toDate(profile?.banUntil)
  const banned = profile?.banned && (!banUntil || banUntil > new Date())
  const needLogin = () => setAuthOpen(true)
  const openChat = (o) => { setChatWith(o); setTab('chat') }
  const openUser = (uid) => { if (!uid) return; setOpen(null); setViewUser(uid); setTab('user') }

  if (user === undefined || maint === null) return <Spinner />
  if (maint.maintenance && !isAdmin) return <Screen icon="🛠️" title="Under Maintenance">{maint.maintenanceMsg || t('We are upgrading BUSSID Mods Hub. Please check back soon!')}</Screen>
  if (user && profile === null) return <Spinner />
  if (banned) return <Screen icon="🚫" title="Account Banned">{profile.banReason || t('Your account has been suspended.')}<div className="mt-4 flex justify-center gap-2"><a className="btn border border-slate-200 dark:border-white/10" href={SUPPORT_LINK}>{t("Contact support")}</a><button className="btn border border-red-500/40 text-red-500" onClick={() => auth.signOut()}>{t("Sign out")}</button></div></Screen>

  const go = (k) => { if ((k === 'create' || k === 'saved' || k === 'me') && !user) return needLogin(); setTab(k) }
  const nav = [['home', '🏠', t('Home')], ['top', '🏆', t('Top')], ['create', '➕', t('Upload')], ['saved', '🔖', t('Saved')], ['me', '👤', t('Profile')]]

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-white/10 dark:bg-navy-950/80">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-soft text-lg shadow-glow">🚌</div>
          <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight">BUSSID <span className="text-accent">Mods</span> Hub</h1>
          {!online && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-500">{t("Offline")}</span>}
          {install && <button onClick={install} className="btn btn-primary !py-2">{t("Install")}</button>}
          {!user && <button onClick={needLogin} className="btn btn-primary !py-2">{t("Sign in")}</button>}
          {user && <>
            <button onClick={() => setTab('msgs')} aria-label="Messages" className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10">💬{unreadM > 0 && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500" />}</button>
            <button onClick={() => setTab('notifs')} aria-label="Notifications" className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200 dark:border-white/10">🔔{unreadN > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unreadN}</span>}</button>
          </>}
          <button onClick={toggleLang} aria-label="Language" className="grid h-9 min-w-9 place-items-center rounded-xl border border-slate-200 px-1.5 text-xs font-extrabold dark:border-white/10">{lang === 'bn' ? 'EN' : 'বাং'}</button>
          <button onClick={() => setSnow(!snow)} aria-label="Snow" className={`grid h-9 w-9 place-items-center rounded-xl border dark:border-white/10 ${snow ? 'border-accent bg-accent/10' : 'border-slate-200'}`}>❄️</button>
          <button onClick={() => setDark(!dark)} aria-label="Toggle theme" className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 hover:bg-slate-100 dark:border-white/10 dark:hover:bg-white/10">{dark ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4">
        {tab === 'create' && user ? <Create user={user} profile={profile} onDone={() => setTab('me')} />
          : tab === 'me' && user ? <Profile user={user} profile={profile} onOpen={setOpen} onEdit={() => setTab('edit')} onAdmin={() => setTab('admin')} onEditPost={(p) => { setEditPost(p); setTab('editpost') }} />
          : tab === 'editpost' && user && editPost ? <Create key={editPost.id} user={user} profile={profile} editPost={editPost} onDone={() => setTab('me')} />
          : tab === 'edit' && user ? <EditProfile user={user} profile={profile} onDone={() => setTab('me')} />
          : tab === 'admin' && user ? <Admin user={user} profile={profile} onOpen={setOpen} />
          : tab === 'msgs' && user ? <Messages user={user} onChat={openChat} />
          : tab === 'chat' && user && chatWith ? <Chat key={chatWith.id} user={user} profile={profile} other={chatWith} onBack={() => setTab('msgs')} />
          : tab === 'notifs' && user ? <Notifications user={user} />
          : tab === 'top' ? <Leaderboard onUser={openUser} />
          : tab === 'user' && viewUser ? <UserProfile key={viewUser} uid={viewUser} me={user} onOpen={setOpen} onBack={() => setTab('home')} onReport={setReport} onMessage={openChat} />
          : tab === 'saved' && user ? <Feed key="saved" mode="saved" user={user} onOpen={setOpen} needLogin={needLogin} />
          : <Feed key="home" mode="home" user={user} onOpen={setOpen} needLogin={needLogin} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-white/10 dark:bg-navy-950/90">
        <div className="mx-auto flex max-w-md">
          {nav.map(([k, ico, label]) => <button key={k} onClick={() => go(k)} className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-xs font-bold transition ${tab === k ? 'text-accent' : 'text-slate-500'}`}><span className="text-xl">{ico}</span>{t(label)}</button>)}
        </div>
      </nav>

      {open && <Detail id={open} user={user} onClose={() => setOpen(null)} onReport={setReport} onUser={openUser} />}
      {report && user && <ReportModal target={report} user={user} profile={profile} onClose={() => setReport(null)} />}
      {snow && <Snow />}
      {authOpen && <Auth onClose={() => setAuthOpen(false)} />}
    </div>
  )
}
