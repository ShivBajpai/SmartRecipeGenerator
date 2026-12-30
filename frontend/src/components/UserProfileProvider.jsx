import { useCallback, useEffect, useMemo, useState } from 'react'
import { UserProfileContext } from '../hooks/useUserProfile'
import {
  signOutUser,
  subscribeToAuthState,
  syncUserWithBackend,
} from '../services/authService'
import {
  APP_SETTINGS_STORAGE_KEY,
  DEFAULT_APP_SETTINGS,
  DEFAULT_USER_PREFERENCES,
  DEFAULT_USER_PROFILE,
  getInitials,
  USER_PREFERENCES_STORAGE_KEY,
  USER_PROFILE_STORAGE_KEY,
} from '../utilities/userPreferencesConstants'

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function resolveTheme(mode) {
  if (mode === 'dark') return 'dark'
  if (mode === 'light') return 'light'
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  return 'light'
}

/**
 * Shared React Context provider exposing live YumAi auth session, User Profile,
 * Cooking Preferences, and App Settings with persistent Firebase Auth + localStorage.
 */
function UserProfileProvider({ children }) {
  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [profile, setProfile] = useState(() =>
    readJson(USER_PROFILE_STORAGE_KEY, DEFAULT_USER_PROFILE),
  )
  const [preferences, setPreferences] = useState(() =>
    readJson(USER_PREFERENCES_STORAGE_KEY, DEFAULT_USER_PREFERENCES),
  )
  const [settings, setSettings] = useState(() =>
    readJson(APP_SETTINGS_STORAGE_KEY, DEFAULT_APP_SETTINGS),
  )
  const [storageWarning, setStorageWarning] = useState('')

  // Restore persistent Firebase Google login across refreshes until user logs out
  useEffect(() => {
    const unsubscribe = subscribeToAuthState(async (user) => {
      setAuthUser(user)
      if (user) {
        setProfile((prev) => {
          const next = {
            ...prev,
            name: user.name || prev.name,
            email: user.email || prev.email,
            avatarUrl: user.picture || prev.avatarUrl || '',
          }
          writeJson(USER_PROFILE_STORAGE_KEY, next)
          return next
        })
        // Sync account metadata with Flask + Firestore backend
        await syncUserWithBackend()
      }
      setAuthLoading(false)
    })
    return () => unsubscribe()
  }, [])

  // Apply resolved theme (supports 'light' | 'dark' | 'system') immediately
  useEffect(() => {
    const apply = () => {
      document.documentElement.setAttribute('data-theme', resolveTheme(settings.theme))
    }
    apply()

    if (settings.theme === 'system' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      mql.addEventListener('change', apply)
      return () => mql.removeEventListener('change', apply)
    }
    return undefined
  }, [settings.theme])

  useEffect(() => {
    function handleStorage(event) {
      if (event.key === USER_PROFILE_STORAGE_KEY) {
        setProfile(readJson(USER_PROFILE_STORAGE_KEY, DEFAULT_USER_PROFILE))
      } else if (event.key === USER_PREFERENCES_STORAGE_KEY) {
        setPreferences(readJson(USER_PREFERENCES_STORAGE_KEY, DEFAULT_USER_PREFERENCES))
      } else if (event.key === APP_SETTINGS_STORAGE_KEY) {
        setSettings(readJson(APP_SETTINGS_STORAGE_KEY, DEFAULT_APP_SETTINGS))
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const updateProfile = useCallback((updates) => {
    setProfile((prev) => {
      const next = { ...prev, ...updates }
      const saved = writeJson(USER_PROFILE_STORAGE_KEY, next)
      if (!saved) {
        setStorageWarning(
          'Browser storage is full. Profile changes are active for this session; try a smaller photo.',
        )
      } else {
        setStorageWarning('')
      }
      return next
    })
  }, [])

  const updatePreferences = useCallback((updates) => {
    setPreferences((prev) => {
      const next = { ...prev, ...updates }
      writeJson(USER_PREFERENCES_STORAGE_KEY, next)
      return next
    })
  }, [])

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_USER_PREFERENCES)
    writeJson(USER_PREFERENCES_STORAGE_KEY, DEFAULT_USER_PREFERENCES)
  }, [])

  const updateSettings = useCallback((updates) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates }
      writeJson(APP_SETTINGS_STORAGE_KEY, next)
      return next
    })
  }, [])

  const logout = useCallback(async () => {
    await signOutUser()
    setAuthUser(null)
  }, [])

  const initials = useMemo(() => getInitials(profile.name), [profile.name])

  const value = useMemo(
    () => ({
      authUser,
      authLoading,
      isAuthenticated: Boolean(authUser),
      logout,
      profile,
      initials,
      updateProfile,
      preferences,
      updatePreferences,
      resetPreferences,
      settings,
      updateSettings,
      storageWarning,
    }),
    [
      authUser,
      authLoading,
      logout,
      profile,
      initials,
      updateProfile,
      preferences,
      updatePreferences,
      resetPreferences,
      settings,
      updateSettings,
      storageWarning,
    ],
  )

  return (
    <UserProfileContext.Provider value={value}>
      {children}
    </UserProfileContext.Provider>
  )
}

export default UserProfileProvider
