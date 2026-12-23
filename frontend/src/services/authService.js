/**
 * YumAi Google Authentication readiness module.
 *
 * IMPORTANT:
 * Inspection of the repository confirmed:
 * - Backend (`origin/main:backend/utils/auth.py`) already verifies Firebase ID tokens
 *   via `Authorization: Bearer <FIREBASE_ID_TOKEN>` using Firebase Admin SDK.
 * - Frontend (`frontend/package.json`) does NOT yet have the `firebase` client SDK
 *   installed, and no `VITE_FIREBASE_*` web app config keys exist in `frontend/.env`.
 *
 * Per project safety rules, this module NEVER fabricates fake Google login tokens
 * or fake user emails. Once `npm install firebase` is run and the public Firebase
 * web config variables are added to `frontend/.env`, wire `signInWithPopup` here
 * and pass the ID token to `setAuthTokenProvider(...)` in `apiClient.js`.
 */

const FIREBASE_WEB_CONFIG = {
  apiKey: String(import.meta.env.VITE_FIREBASE_API_KEY || '').trim(),
  authDomain: String(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: String(import.meta.env.VITE_FIREBASE_PROJECT_ID || '').trim(),
  appId: String(import.meta.env.VITE_FIREBASE_APP_ID || '').trim(),
}

export const PREVIEW_ACCESS_STORAGE_KEY = 'yumai_preview_access_v1'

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
 * Attempt real Google OAuth sign-in.
 * Throws a clear, honest configuration error when Firebase client SDK/keys
 * are not yet configured—never simulates fake authentication.
 */
export async function signInWithGoogle() {
  if (!isFirebaseClientConfigured()) {
    const missing = getMissingFirebaseConfigKeys().join(', ')
    throw new Error(
      `Google sign-in is not configured yet. Install the "firebase" package in frontend/ and set ${missing} in frontend/.env (matching your backend Firebase project).`,
    )
  }

  throw new Error(
    'Firebase configuration detected, but the "firebase" client SDK is not installed in frontend/package.json yet. Run "npm install firebase" to activate Google OAuth popup sign-in.',
  )
}
