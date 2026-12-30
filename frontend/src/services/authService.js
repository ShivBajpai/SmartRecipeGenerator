import { initializeApp, getApps, getApp } from 'firebase/app'
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import apiClient, { isBackendConfigured, setAuthTokenProvider } from './apiClient'

/**
 * YumAi Google Authentication service powered by Firebase Auth.
 *
 * - Uses `browserLocalPersistence` so signed-in users STAY logged in across
 *   page reloads and browser restarts until they explicitly log out.
 * - Registers a token provider on `apiClient.js` so every protected Flask
 *   request automatically carries `Authorization: Bearer <FIREBASE_ID_TOKEN>`.
 * - Syncs verified Google account profiles to Firestore via POST /api/auth/sync.
 */

const FIREBASE_WEB_CONFIG = {
  apiKey: String(import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: String(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: String(import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  appId: String(import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
}

export const PREVIEW_ACCESS_STORAGE_KEY = 'yumai_preview_access_v1'

let cachedAuth = null
let googleProvider = null

export function isFirebaseClientConfigured() {
  return Boolean(
    FIREBASE_WEB_CONFIG.apiKey &&
      FIREBASE_WEB_CONFIG.authDomain &&
      FIREBASE_WEB_CONFIG.projectId &&
      FIREBASE_WEB_CONFIG.appId,
  )
}

export function getMissingFirebaseConfigKeys() {
  const missing = []
  if (!FIREBASE_WEB_CONFIG.apiKey) missing.push('VITE_FIREBASE_API_KEY')
  if (!FIREBASE_WEB_CONFIG.authDomain) missing.push('VITE_FIREBASE_AUTH_DOMAIN')
  if (!FIREBASE_WEB_CONFIG.projectId) missing.push('VITE_FIREBASE_PROJECT_ID')
  if (!FIREBASE_WEB_CONFIG.appId) missing.push('VITE_FIREBASE_APP_ID')
  return missing
}

function getFirebaseAuth() {
  if (!isFirebaseClientConfigured()) return null
  if (cachedAuth) return cachedAuth

  const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_WEB_CONFIG)
  cachedAuth = getAuth(app)
  googleProvider = new GoogleAuthProvider()
  googleProvider.setCustomParameters({ prompt: 'select_account' })

  // Persist login session across refreshes and browser restarts until logout
  setPersistence(cachedAuth, browserLocalPersistence).catch(() => {
    // Browser may restrict persistence in private contexts
  })

  // Automatically attach fresh Firebase ID tokens to all Axios API requests
  setAuthTokenProvider(async () => {
    const user = cachedAuth?.currentUser
    if (!user) return null
    return user.getIdToken()
  })

  return cachedAuth
}

export function hasLocalPreviewAccess() {
  try {
    return window.localStorage.getItem(PREVIEW_ACCESS_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function setLocalPreviewAccess(enabled) {
  try {
    if (enabled) {
      window.localStorage.setItem(PREVIEW_ACCESS_STORAGE_KEY, 'true')
    } else {
      window.localStorage.removeItem(PREVIEW_ACCESS_STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

/**
 * Sync the currently authenticated Google user's profile with Firestore via Flask.
 */
export async function syncUserWithBackend() {
  if (!isBackendConfigured()) return null
  try {
    const response = await apiClient.post('/api/auth/sync')
    return response.data?.user || null
  } catch {
    return null
  }
}

/**
 * Subscribe to Firebase auth state changes so returning users stay signed in.
 */
export function subscribeToAuthState(callback) {
  const auth = getFirebaseAuth()
  if (!auth) {
    callback(null)
    return () => {}
  }

  return onAuthStateChanged(auth, (firebaseUser) => {
    if (!firebaseUser) {
      callback(null)
      return
    }
    callback({
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      name: firebaseUser.displayName || 'YumAi User',
      picture: firebaseUser.photoURL || null,
    })
  })
}

/**
 * Sign in with a real Google account via Firebase OAuth popup, persist the
 * session locally, and store/update the account in Firestore on the backend.
 */
export async function signInWithGoogle() {
  if (!isFirebaseClientConfigured()) {
    const missing = getMissingFirebaseConfigKeys().join(', ')
    throw new Error(
      `Google sign-in needs your public Firebase Web App config in frontend/.env: ${missing}. (Find these in Firebase Console -> Project Settings -> Your apps -> Web app.)`,
    )
  }

  const auth = getFirebaseAuth()
  await setPersistence(auth, browserLocalPersistence)
  const credential = await signInWithPopup(auth, googleProvider)
  const firebaseUser = credential.user

  // Force token refresh so backend immediately accepts it
  await firebaseUser.getIdToken(true)
  const backendUser = await syncUserWithBackend()

  setLocalPreviewAccess(false)

  return {
    uid: firebaseUser.uid,
    email: firebaseUser.email || backendUser?.email || '',
    name: firebaseUser.displayName || backendUser?.name || 'YumAi User',
    picture: firebaseUser.photoURL || backendUser?.picture || null,
    preferences: backendUser?.preferences || {},
  }
}

/**
 * Sign out from Firebase Auth and clear local preview access.
 */
export async function signOutUser() {
  setLocalPreviewAccess(false)
  const auth = getFirebaseAuth()
  if (auth) {
    await signOut(auth)
  }
}
