import axios from 'axios'

/**
 * Centralized Axios client for the Smart Recipe Generator Flask backend.
 *
 * Configure VITE_API_BASE_URL (and optionally VITE_DEV_USER_ID for the
 * X-User-ID header required by /api/ingredients* until real Firebase Auth ships)
 * in frontend/.env. Never place secret API keys or credentials here.
 */
const API_BASE_URL = String(import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
const DEV_USER_ID = String(import.meta.env.VITE_DEV_USER_ID || '').trim()

// Optional async provider returning a verified Firebase ID token once client auth is enabled
let authTokenProvider = null

export function setAuthTokenProvider(providerFn) {
  authTokenProvider = typeof providerFn === 'function' ? providerFn : null
}

export function hasAuthTokenProvider() {
  return Boolean(authTokenProvider)
}

export function isBackendConfigured() {
  return Boolean(API_BASE_URL)
}

export function getConfiguredUserId() {
  return DEV_USER_ID
}

export function getBackendBaseUrl() {
  return API_BASE_URL
}

const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 30000, // Accommodates Gemini AI recipe/chat generation latency
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach verified Firebase Bearer token when available, or X-User-ID for local dev
apiClient.interceptors.request.use(async (config) => {
  if (authTokenProvider && !config.headers.Authorization) {
    try {
      const token = await authTokenProvider()
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch {
      // Leave header unset so protected routes respond cleanly with 401
    }
  }

  if (DEV_USER_ID && !config.headers['X-User-ID']) {
    config.headers['X-User-ID'] = DEV_USER_ID
  }
  return config
})

/**
 * Convert Axios / Flask JSON errors into clear, user-friendly messages.
 * Matches Flask backend error_response shape: { success: false, error: { code, message } }
 */
export function extractApiErrorMessage(error, fallback = 'Unable to reach the server. Please try again.') {
  if (!error) return fallback

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again in a moment.'
  }

  if (error.response) {
    const status = error.response.status
    const backendMessage = error.response.data?.error?.message || error.response.data?.message

    if (backendMessage) return String(backendMessage)
    if (status === 401) return 'Authentication required. Check your X-User-ID or login configuration.'
    if (status === 403) return 'You do not have permission to perform this action.'
    if (status === 404) return 'The requested resource or endpoint was not found on the backend.'
    if (status === 409) return 'This item already exists.'
    if (status === 413) return 'The uploaded file is too large for the server.'
    if (status === 502) return 'The AI service returned an error. Please try again shortly.'
    if (status === 503) return 'The backend database or service is currently unavailable.'
    return `Server returned an error (HTTP ${status}).`
  }

  if (error.request) {
    return 'Cannot connect to the backend server. Ensure Flask is running and CORS is enabled.'
  }

  return error.message || fallback
}

// Normalize rejected Axios errors with a friendly `userMessage` field
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    error.userMessage = extractApiErrorMessage(error)
    return Promise.reject(error)
  },
)

/**
 * Ping the Flask backend health endpoints discovered in backend/routes/health.py.
 * Returns { configured, serverOk, dbOk, serverMessage, dbMessage }.
 */
export async function checkBackendHealth() {
  if (!isBackendConfigured()) {
    return {
      configured: false,
      serverOk: false,
      dbOk: false,
      serverMessage: 'VITE_API_BASE_URL is not set. Running in local preview mode.',
      dbMessage: 'Database check skipped until backend URL is configured.',
    }
  }

  let serverOk = false
  let serverMessage = ''
  let dbOk = false
  let dbMessage = ''

  try {
    const healthRes = await apiClient.get('/api/health', { timeout: 6000 })
    serverOk = Boolean(healthRes.data?.success)
    serverMessage = healthRes.data?.message || 'Backend is running'
  } catch (err) {
    serverMessage = extractApiErrorMessage(err, 'Backend health check failed.')
  }

  if (serverOk) {
    try {
      const dbRes = await apiClient.get('/api/health/db', { timeout: 6000 })
      dbOk = Boolean(dbRes.data?.success)
      dbMessage = dbRes.data?.message || 'Firestore connection successful'
    } catch (err) {
      dbMessage = extractApiErrorMessage(err, 'Firestore is not connected.')
    }
  } else {
    dbMessage = 'Skipped because backend server is unreachable.'
  }

  return {
    configured: true,
    serverOk,
    dbOk,
    serverMessage,
    dbMessage,
  }
}

export default apiClient
