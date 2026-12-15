import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { FIREBASE, IMGBB_KEY } from './config'

const app = initializeApp(FIREBASE)
export const auth = getAuth(app)
export const google = new GoogleAuthProvider()

let _db
try { _db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) }
catch { _db = getFirestore(app) }
export const db = _db

export const toDate = (v) => (v && v.toDate ? v.toDate() : null)

export async function uploadImage(file) {
  const fd = new FormData()
  fd.append('key', IMGBB_KEY); fd.append('image', file); fd.append('expiration', '0')
  const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: fd })
  const data = await res.json()
  if (data?.data?.url) return data.data.url
  throw new Error(data?.error?.message || 'Image upload failed')
}
