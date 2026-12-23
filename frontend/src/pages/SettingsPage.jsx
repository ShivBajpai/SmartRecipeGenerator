import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  MoonIcon,
  PlusIcon,
  RotateCcwIcon,
  SettingsIcon,
  ShieldAlertIcon,
  SparklesIcon,
  SunIcon,
  TrashIcon,
  UserIcon,
} from '../components/Icons'
import ImageUploadField from '../components/ImageUploadField'
import { useCookingProgress } from '../hooks/useCookingProgress'
import { useUserProfile } from '../hooks/useUserProfile'
import { checkBackendHealth, getBackendBaseUrl } from '../services/apiClient'
import {
  COOKING_STYLE_OPTIONS,
  COOKING_TIME_PREFERENCE_OPTIONS,
  DIETARY_PREFERENCE_OPTIONS,
  PREFERRED_CUISINE_OPTIONS,
  SKILL_LEVEL_OPTIONS,
} from '../utilities/userPreferencesConstants'

const INPUT_CLASS =
  'w-full rounded-xl border border-sand bg-cream/55 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-sage focus:bg-white focus:outline-none focus:ring-4 focus:ring-sage/15'

/**
 * Reusable chip-list editor for Favourite Ingredients, Ingredients to Avoid,
 * and Food Allergies (kept clearly distinct with custom tone styling).
 */
function TagListEditor({
  id,
  label,
  hint,
  items = [],
  placeholder,
  tone = 'sage',
  onChange,
}) {
  const [draft, setDraft] = useState('')

  function handleAdd(event) {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    const exists = items.some((x) => x.toLowerCase() === trimmed.toLowerCase())
    if (!exists) {
      onChange([...items, trimmed])
    }
    setDraft('')
  }

  function handleRemove(target) {
    onChange(items.filter((x) => x !== target))
  }

  const chipClass =
    tone === 'danger'
      ? 'border-danger/30 bg-danger-light text-danger'
      : tone === 'amber'
        ? 'border-amber/30 bg-amber-light text-amber'
        : 'border-sage/25 bg-sage-light text-sage-dark'

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {hint && <p className="text-xs text-ink-muted">{hint}</p>}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
          className={INPUT_CLASS}
        />
        <Button type="submit" variant="outline" size="md">
          <PlusIcon className="h-4 w-4" />
          <span>Add</span>
        </Button>
      </form>

      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {items.map((item) => (
            <span
              key={item}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${chipClass}`}
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => handleRemove(item)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-0.5 hover:opacity-75 cursor-pointer"
              >
                <CloseIcon className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * Settings & Personalization page rendered at "/settings".
 * Manages Profile, Cooking Preferences (with clearly separated Allergies),
 * Light/Dark Theme, Notification preferences, and destructive resets
 * backed by localStorage (honest status: no fake auth/logout/account delete).
 */
function SettingsPage() {
  const {
    profile,
    initials,
    updateProfile,
    preferences,
    updatePreferences,
    resetPreferences,
    settings,
    updateSettings,
    storageWarning,
  } = useUserProfile()
  const { sessions, clearAllSessions } = useCookingProgress()

  // Local profile form draft for validation & explicit Save
  const [name, setName] = useState(profile.name || '')
  const [bio, setBio] = useState(profile.bio || '')
  const [cookingStyle, setCookingStyle] = useState(
    profile.cookingStyle || COOKING_STYLE_OPTIONS[0],
  )
  const [avatarDataUrl, setAvatarDataUrl] = useState(profile.avatarDataUrl || null)
  const [avatarName, setAvatarName] = useState(profile.avatarName || null)
  const [profileError, setProfileError] = useState('')

  const [feedback, setFeedback] = useState('')
  const [isClearHistoryOpen, setIsClearHistoryOpen] = useState(false)
  const [isResetPrefsOpen, setIsResetPrefsOpen] = useState(false)
  const [healthStatus, setHealthStatus] = useState(null)
  const [isCheckingHealth, setIsCheckingHealth] = useState(false)

  async function handleCheckBackendHealth() {
    setIsCheckingHealth(true)
    try {
      const status = await checkBackendHealth()
      setHealthStatus(status)
    } finally {
      setIsCheckingHealth(false)
    }
  }

  useEffect(() => {
    if (!feedback) return undefined
    const timer = window.setTimeout(() => setFeedback(''), 3200)
    return () => window.clearTimeout(timer)
  }, [feedback])

  function handleSaveProfile(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || trimmedName.length < 2) {
      setProfileError('Please enter a name with at least 2 characters.')
      return
    }
    if (trimmedName.length > 40) {
      setProfileError('Please keep your name under 40 characters.')
      return
    }
    if (bio.length > 200) {
      setProfileError('Please keep your bio under 200 characters.')
      return
    }

    setProfileError('')
    updateProfile({
      name: trimmedName,
      bio: bio.trim(),
      cookingStyle,
      avatarDataUrl,
      avatarName,
    })
    setFeedback('Profile updated across your kitchen dashboard and header.')
  }

  function handleConfirmClearHistory() {
    clearAllSessions()
    setIsClearHistoryOpen(false)
    setFeedback('Cooking history cleared.')
  }

  function handleConfirmResetPreferences() {
    resetPreferences()
    setIsResetPrefsOpen(false)
    setFeedback('Cooking preferences reset to defaults.')
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-sage/15 bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-sage-dark">
              <SettingsIcon className="h-3.5 w-3.5" />
              Profile &amp; Preferences
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[2.2rem]">
              Settings &amp; Personalization
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted sm:text-[15px]">
              Customize your profile, cooking style, dietary defaults, and appearance.
            </p>
          </div>
          <Link to="/" className="shrink-0">
            <Button variant="outline" size="sm">
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </section>

      {/* Feedback & Storage Alerts */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-2xl border border-sage/25 bg-sage-light px-4 py-3 text-sm font-medium text-sage-dark"
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {storageWarning && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-amber/25 bg-amber-light px-4 py-3 text-sm font-medium text-amber"
        >
          <AlertCircleIcon className="h-4 w-4 shrink-0" />
          <span>{storageWarning}</span>
        </div>
      )}

      {/* 1. User Profile Section */}
      <section
        aria-labelledby="profile-settings-heading"
        className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-7"
      >
        <div className="flex items-center gap-3 border-b border-sand/70 pb-4">
          {avatarDataUrl ? (
            <img
              src={avatarDataUrl}
              alt={name || profile.name}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-sand"
            />
          ) : (
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sage-light font-display text-xl font-bold text-sage-dark">
              {initials}
            </span>
          )}
          <div>
            <h2 id="profile-settings-heading" className="text-xl font-bold text-ink">
              Your Profile
            </h2>
            <p className="text-xs text-ink-muted">
              Shown in your Dashboard greeting and top navigation header.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} noValidate className="mt-5 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-ink">
                Display name <span className="text-danger">*</span>
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  if (profileError) setProfileError('')
                }}
                placeholder="e.g., Priya Sharma"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="profile-style" className="mb-1.5 block text-sm font-medium text-ink">
                Preferred cooking style
              </label>
              <div className="relative">
                <select
                  id="profile-style"
                  value={cookingStyle}
                  onChange={(event) => setCookingStyle(event.target.value)}
                  className={`${INPUT_CLASS} appearance-none pr-9 cursor-pointer`}
                >
                  {COOKING_STYLE_OPTIONS.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="profile-bio" className="mb-1.5 block text-sm font-medium text-ink">
              Short cooking bio{' '}
              <span className="font-normal text-ink-subtle">(optional)</span>
            </label>
            <textarea
              id="profile-bio"
              rows={2}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder="e.g., Weekend pasta lover experimenting with quick weeknight curries..."
              className={`${INPUT_CLASS} resize-none`}
            />
            <p className="mt-1 text-right text-[11px] text-ink-subtle">
              {bio.length} / 200
            </p>
          </div>

          <ImageUploadField
            label="Profile picture"
            imageDataUrl={avatarDataUrl}
            imageName={avatarName}
            onChange={({ imageDataUrl: url, imageName: fileName }) => {
              setAvatarDataUrl(url)
              setAvatarName(fileName)
            }}
          />

          {profileError && (
            <p role="alert" className="text-xs font-medium text-danger">
              {profileError}
            </p>
          )}

          <div className="flex justify-end border-t border-sand/70 pt-4">
            <Button type="submit" variant="primary" size="md">
              <UserIcon className="h-4 w-4" />
              <span>Save Profile</span>
            </Button>
          </div>
        </form>
      </section>

      {/* 2. Cooking Preferences */}
      <section
        aria-labelledby="cooking-prefs-heading"
        className="space-y-6 rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand/70 pb-4">
          <div>
            <h2 id="cooking-prefs-heading" className="inline-flex items-center gap-2 text-xl font-bold text-ink">
              <SparklesIcon className="h-5 w-5 text-sage" />
              <span>Cooking Preferences</span>
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Saved automatically and applied as defaults when you open the Recipe Generator.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsResetPrefsOpen(true)}
            className="text-ink-muted hover:text-danger"
          >
            <RotateCcwIcon className="h-3.5 w-3.5" />
            <span>Reset Preferences</span>
          </Button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Preferred cuisine */}
          <div>
            <label htmlFor="pref-cuisine" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Preferred cuisine
            </label>
            <div className="relative">
              <select
                id="pref-cuisine"
                value={preferences.cuisine}
                onChange={(event) => {
                  updatePreferences({ cuisine: event.target.value })
                  setFeedback('Preferred cuisine saved.')
                }}
                className={`${INPUT_CLASS} appearance-none pr-9 cursor-pointer`}
              >
                {PREFERRED_CUISINE_OPTIONS.map((cuisine) => (
                  <option key={cuisine} value={cuisine}>
                    {cuisine}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {/* Dietary preference */}
          <div>
            <label htmlFor="pref-diet" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Dietary preference
            </label>
            <div className="relative">
              <select
                id="pref-diet"
                value={preferences.dietary}
                onChange={(event) => {
                  updatePreferences({ dietary: event.target.value })
                  setFeedback('Dietary preference saved.')
                }}
                className={`${INPUT_CLASS} appearance-none pr-9 cursor-pointer`}
              >
                {DIETARY_PREFERENCE_OPTIONS.map((diet) => (
                  <option key={diet} value={diet}>
                    {diet}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {/* Preferred cooking time */}
          <div>
            <label htmlFor="pref-cook-time" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Preferred cooking time
            </label>
            <div className="relative">
              <select
                id="pref-cook-time"
                value={preferences.cookingTime}
                onChange={(event) => {
                  updatePreferences({ cookingTime: event.target.value })
                  setFeedback('Cooking time preference saved.')
                }}
                className={`${INPUT_CLASS} appearance-none pr-9 cursor-pointer`}
              >
                {COOKING_TIME_PREFERENCE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            </div>
          </div>

          {/* Default serving size */}
          <div>
            <label htmlFor="pref-servings" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Default serving size
            </label>
            <input
              id="pref-servings"
              type="number"
              min="1"
              max="12"
              value={preferences.servings}
              onChange={(event) => {
                const next = Math.max(1, Math.min(12, Number(event.target.value) || 2))
                updatePreferences({ servings: next })
              }}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Skill level cards */}
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Cooking skill level
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {SKILL_LEVEL_OPTIONS.map((option) => {
              const isSelected = preferences.skillLevel === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    updatePreferences({ skillLevel: option.value })
                    setFeedback(`Skill level set to ${option.label}.`)
                  }}
                  className={[
                    'rounded-2xl border p-4 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-sage bg-sage-light/70 shadow-xs'
                      : 'border-sand bg-cream/40 hover:border-sand-strong',
                  ].join(' ')}
                >
                  <p className="font-display text-base font-bold text-ink">
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">{option.description}</p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Favourite Ingredients & Ingredients to Avoid */}
        <div className="grid gap-6 border-t border-sand/70 pt-5 md:grid-cols-2">
          <TagListEditor
            id="fav-ingredients-input"
            label="Favourite ingredients"
            hint="Ingredients you enjoy cooking with regularly."
            items={preferences.favouriteIngredients}
            placeholder="e.g., Spinach, Garlic, Basil..."
            tone="sage"
            onChange={(next) => updatePreferences({ favouriteIngredients: next })}
          />

          <TagListEditor
            id="avoid-ingredients-input"
            label="Ingredients to avoid (preferences)"
            hint="General dislikes or foods you prefer skipping—separate from allergies."
            items={preferences.avoidIngredients}
            placeholder="e.g., Coriander, Mushrooms..."
            tone="amber"
            onChange={(next) => updatePreferences({ avoidIngredients: next })}
          />
        </div>

        {/* Separate Food Allergies Panel */}
        <div className="space-y-3 rounded-2xl border border-danger/25 bg-danger-light/45 p-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-danger shadow-xs">
              <ShieldAlertIcon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-danger">
                Food Allergies (Safety Notice)
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                Allergies are tracked separately from taste preferences. This frontend app
                displays a reminder in the Recipe Generator but{' '}
                <span className="font-semibold text-ink">never guarantees</span> that a
                recipe or ingredient is allergen-free. Always inspect packaging and verify
                ingredients before cooking.
              </p>
            </div>
          </div>

          <TagListEditor
            id="allergy-input"
            label="Listed food allergies (optional)"
            items={preferences.allergies}
            placeholder="e.g., Peanuts, Dairy, Gluten, Shellfish..."
            tone="danger"
            onChange={(next) => updatePreferences({ allergies: next })}
          />
        </div>
      </section>

      {/* 3. Theme & Notification Preferences */}
      <section
        aria-labelledby="appearance-heading"
        className="grid gap-6 md:grid-cols-2"
      >
        {/* Theme */}
        <div className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <h2 id="appearance-heading" className="text-xl font-bold text-ink">
            Appearance
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Switch between warm ivory light mode and forest dark mode.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              aria-pressed={settings.theme === 'light'}
              onClick={() => updateSettings({ theme: 'light' })}
              className={[
                'flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all cursor-pointer',
                settings.theme === 'light'
                  ? 'border-sage bg-sage-light/70 text-sage-dark font-semibold'
                  : 'border-sand bg-cream/40 text-ink-muted hover:border-sand-strong',
              ].join(' ')}
            >
              <SunIcon className="h-5 w-5" />
              <span className="text-sm">Light Theme</span>
            </button>

            <button
              type="button"
              aria-pressed={settings.theme === 'dark'}
              onClick={() => updateSettings({ theme: 'dark' })}
              className={[
                'flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all cursor-pointer',
                settings.theme === 'dark'
                  ? 'border-sage bg-sage-light/70 text-sage-dark font-semibold'
                  : 'border-sand bg-cream/40 text-ink-muted hover:border-sand-strong',
              ].join(' ')}
            >
              <MoonIcon className="h-5 w-5" />
              <span className="text-sm">Dark Theme</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)]">
          <h2 className="text-xl font-bold text-ink">Reminders &amp; Sound</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Local interface preferences saved in your browser.
          </p>

          <div className="mt-4 space-y-3">
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-sand/80 bg-cream/45 px-4 py-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Upcoming date highlights</p>
                <p className="text-xs text-ink-muted">
                  Highlight ingredients and leftovers nearing entered dates.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.expiryReminders}
                onChange={(event) =>
                  updateSettings({ expiryReminders: event.target.checked })
                }
                className="h-4 w-4 accent-sage cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-2xl border border-sand/80 bg-cream/45 px-4 py-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-ink">Cooking timer chime</p>
                <p className="text-xs text-ink-muted">
                  Play a gentle sound when the Cooking Assistant timer finishes.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.timerChime}
                onChange={(event) => updateSettings({ timerChime: event.target.checked })}
                className="h-4 w-4 accent-sage cursor-pointer"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 4. Account & Data Management */}
      <section
        aria-labelledby="account-data-heading"
        className="rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-7"
      >
        <h2 id="account-data-heading" className="text-xl font-bold text-ink">
          Account &amp; Local Data
        </h2>
        <p className="mt-2 rounded-2xl border border-dashed border-sand bg-cream/55 px-4 py-3 text-xs leading-relaxed text-ink-muted">
          <span className="font-semibold text-ink">Authentication status:</span> User
          login and Firebase account sync are not connected on the backend yet. Your
          profile, preferences, ingredients, leftovers, shopping list, favourites, and
          cooking history are stored locally in this browser.
        </p>

        {/* Live Backend Health Check */}
        <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-sand bg-cream/40 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-ink">
              Backend API:{' '}
              <span className="font-normal text-ink-muted">
                {getBackendBaseUrl() || 'Not configured (VITE_API_BASE_URL unset)'}
              </span>
            </p>
            {healthStatus && (
              <p className="mt-1 text-ink-muted">
                Server:{' '}
                <span className={healthStatus.serverOk ? 'font-semibold text-sage-dark' : 'font-semibold text-amber'}>
                  {healthStatus.serverMessage}
                </span>
                {' · '}
                DB:{' '}
                <span className={healthStatus.dbOk ? 'font-semibold text-sage-dark' : 'font-semibold text-amber'}>
                  {healthStatus.dbMessage}
                </span>
              </p>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            isLoading={isCheckingHealth}
            onClick={handleCheckBackendHealth}
            className="shrink-0"
          >
            {isCheckingHealth ? 'Checking...' : 'Check Connection'}
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={sessions.length === 0}
            onClick={() => setIsClearHistoryOpen(true)}
            className="border-danger/30 text-danger hover:bg-danger-light"
          >
            <TrashIcon className="h-4 w-4" />
            <span>Clear Cooking History ({sessions.length})</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsResetPrefsOpen(true)}
          >
            <RotateCcwIcon className="h-4 w-4" />
            <span>Reset Cooking Preferences</span>
          </Button>
        </div>
      </section>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        isOpen={isClearHistoryOpen}
        onClose={() => setIsClearHistoryOpen(false)}
        onConfirm={handleConfirmClearHistory}
        title="Clear all cooking history?"
        message="This removes all unfinished and completed cooking sessions stored in your browser. Your saved favourites and ingredients will not be affected."
        confirmLabel="Clear History"
      />

      <ConfirmDialog
        isOpen={isResetPrefsOpen}
        onClose={() => setIsResetPrefsOpen(false)}
        onConfirm={handleConfirmResetPreferences}
        title="Reset cooking preferences?"
        message="This restores your preferred cuisine, dietary preference, cooking time, skill level, serving size, ingredient tags, and allergy list back to default values."
        confirmLabel="Reset Preferences"
      />
    </div>
  )
}

export default SettingsPage
