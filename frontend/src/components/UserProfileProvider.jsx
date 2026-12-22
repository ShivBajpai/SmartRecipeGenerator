import { useCallback, useEffect, useMemo, useState } from 'react'
import { UserProfileContext } from '../hooks/useUserProfile'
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

/**
 * Shared React Context provider exposing live User Profile, Cooking Preferences,
 * and App Settings (Light/Dark theme, reminders) across Header, Dashboard,
 * Recipe Generator, and Settings—backed by localStorage with cross-tab sync.
 *
 * Authentication is not yet implemented on the backend, so no email/auth data
 * is fabricated here.
 */
function UserProfileProvider({ children }) {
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

  useEffect(() => {
    const theme = settings.theme === 'dark' ? 'dark' : 'light'
    document.documentElement.setAttribute('data-theme', theme)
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

  const initials = useMemo(() => getInitials(profile.name), [profile.name])

  const value = useMemo(
    () => ({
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
