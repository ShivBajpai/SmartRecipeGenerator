import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import shakshukaPhoto from '../assets/recipes/tomato-spinach-shakshuka.jpg'
import pastaPhoto from '../assets/recipes/tomato-spinach-pasta.jpg'
import tartinePhoto from '../assets/recipes/tuscan-tartine.jpg'
import Button from '../components/Button'
import {
  AlertCircleIcon,
  ArrowRightIcon,
  GoogleIcon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
  YumAiWordmark,
} from '../components/Icons'
import { useUserProfile } from '../hooks/useUserProfile'
import {
  isFirebaseClientConfigured,
  setLocalPreviewAccess,
  signInWithGoogle,
} from '../services/authService'

/**
 * YumAi Welcome & Google Sign-In landing page rendered at "/login".
 *
 * Strictly honest about authentication status:
 * - "Continue with Google" invokes real Firebase OAuth checks (never fakes auth).
 * - When Firebase client SDK/config isn't installed yet, displays an explicit
 *   setup message while offering a clearly labelled "Explore Local Preview" path
 *   so the full YumAi frontend remains testable.
 */
function LoginPage() {
  const navigate = useNavigate()
  const { isAuthenticated, settings, updateSettings } = useUserProfile()
  const [authError, setAuthError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const firebaseReady = isFirebaseClientConfigured()

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  function cycleTheme() {
    const order = ['light', 'dark', 'system']
    const next = order[(order.indexOf(settings.theme) + 1) % order.length]
    updateSettings({ theme: next })
  }

  async function handleGoogleLogin() {
    setAuthError('')
    setIsLoading(true)
    try {
      await signInWithGoogle()
      navigate('/', { replace: true })
    } catch (error) {
      setAuthError(
        error?.message || 'Google sign-in could not be completed. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleEnterPreview() {
    setLocalPreviewAccess(true)
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen w-full bg-cream text-ink transition-colors">
      {/* Top minimal bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <YumAiWordmark />

        <button
          type="button"
          onClick={cycleTheme}
          aria-label={`Switch theme (current: ${settings.theme})`}
          title={`Theme: ${settings.theme}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-sand bg-white px-3 text-xs font-semibold text-ink-muted shadow-xs transition-colors hover:border-sand-strong hover:text-ink cursor-pointer"
        >
          {settings.theme === 'dark' ? (
            <MoonIcon className="h-3.5 w-3.5 text-sage" />
          ) : settings.theme === 'system' ? (
            <MonitorIcon className="h-3.5 w-3.5 text-sage" />
          ) : (
            <SunIcon className="h-3.5 w-3.5 text-apricot" />
          )}
          <span className="capitalize">{settings.theme}</span>
        </button>
      </header>

      {/* Main split hero */}
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-4 pb-14 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:pt-8">
        {/* Left: Copy & Sign-in card */}
        <section className="space-y-7 lg:col-span-6">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-sage/20 bg-sage-light px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-sage-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-sage" />
              Intelligent Cooking Assistant
            </span>

            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-[3.1rem]">
              Your kitchen has more possibilities than you think.
            </h1>

            <p className="max-w-lg text-base leading-relaxed text-ink-muted sm:text-[1.08rem]">
              Discover delicious recipes with the ingredients you already have.
            </p>
          </div>

          {/* Auth card */}
          <div className="max-w-md space-y-4 rounded-3xl border border-sand bg-white p-6 shadow-[var(--shadow-card)] sm:p-7">
            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-3 rounded-2xl border border-sand-strong bg-white px-5 py-3.5 text-sm font-semibold text-ink shadow-xs transition-all hover:-translate-y-0.5 hover:border-sage/50 hover:bg-cream-dark/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20 disabled:opacity-60 cursor-pointer"
            >
              <GoogleIcon className="h-5 w-5 shrink-0" />
              <span>{isLoading ? 'Checking Google Sign-In...' : 'Continue with Google'}</span>
            </button>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-amber/30 bg-amber-light px-4 py-3 text-xs leading-relaxed text-amber"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
              <span className="h-px flex-1 bg-sand" />
              <span>or</span>
              <span className="h-px flex-1 bg-sand" />
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleEnterPreview}
            >
              <span>Explore in Local Preview</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Button>

            <p className="text-center text-[11.5px] leading-relaxed text-ink-subtle">
              {firebaseReady
                ? 'Your Google login stays signed in until you choose to log out.'
                : 'Add your Firebase Web App keys to frontend/.env to enable real Google Sign-In.'}
            </p>
          </div>

          <p className="max-w-md text-xs leading-relaxed text-ink-subtle">
            Privacy notice: YumAi never stores passwords or exposes private API keys in
            your browser. Your pantry, preferences, and recipes stay scoped to your account
            once Firebase Authentication is connected.
          </p>
        </section>

        {/* Right: Editorial food photography collage */}
        <section
          aria-label="Featured dishes made with YumAi"
          className="relative grid grid-cols-12 gap-4 lg:col-span-6"
        >
          <div className="col-span-7 overflow-hidden rounded-3xl border border-sand bg-cream-dark shadow-[var(--shadow-card-hover)]">
            <img
              src={shakshukaPhoto}
              alt="Spiced tomato and spinach shakshuka in a cast-iron skillet"
              className="aspect-[4/5] h-full w-full object-cover"
            />
          </div>
          <div className="col-span-5 flex flex-col gap-4 pt-8">
            <div className="overflow-hidden rounded-3xl border border-sand bg-cream-dark shadow-[var(--shadow-card)]">
              <img
                src={pastaPhoto}
                alt="Creamy tomato and spinach penne pasta"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="overflow-hidden rounded-3xl border border-sand bg-cream-dark shadow-[var(--shadow-card)]">
              <img
                src={tartinePhoto}
                alt="Toasted sourdough tartine with spinach and roasted tomatoes"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default LoginPage
