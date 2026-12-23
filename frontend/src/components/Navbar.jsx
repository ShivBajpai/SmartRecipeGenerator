import { Link, useLocation } from 'react-router-dom'
import { useUserProfile } from '../hooks/useUserProfile'
import { ALL_NAV_ITEMS } from '../utilities/navigation'
import Button from './Button'
import {
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  SparklesIcon,
  SunIcon,
  YumAiWordmark,
} from './Icons'

/**
 * Redesigned YumAi sticky top navigation bar with breadcrumb, quick theme
 * toggle (Light / Dark / System), Generate Recipes action, and live profile chip.
 */
function Navbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const { profile, initials, settings, updateSettings } = useUserProfile()

  const activeNavItem =
    ALL_NAV_ITEMS.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path),
    ) || null

  const currentPageTitle = activeNavItem ? activeNavItem.pageTitle : 'Page Not Found'

  function cycleTheme() {
    const order = ['light', 'dark', 'system']
    const next = order[(order.indexOf(settings.theme) + 1) % order.length]
    updateSettings({ theme: next })
  }

  return (
    <header className="sticky top-0 z-30 border-b border-sand/85 bg-cream/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: mobile menu trigger + brand or desktop breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs hover:bg-cream-dark lg:hidden cursor-pointer"
          >
            <MenuIcon className="h-[18px] w-[18px]" />
          </button>

          <Link
            to="/"
            className="flex min-w-0 items-center rounded-xl lg:hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
            aria-label="YumAi home"
          >
            <YumAiWordmark compact={false} />
          </Link>

          <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
            <span className="font-semibold text-sage">YumAi</span>
            <span aria-hidden="true" className="text-sand-strong">
              /
            </span>
            <span className="truncate font-semibold text-ink">{currentPageTitle}</span>
          </div>
        </div>

        {/* Right: theme toggle, Generate Recipes CTA, and live profile chip */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={cycleTheme}
            aria-label={`Switch theme (current: ${settings.theme})`}
            title={`Theme: ${settings.theme} (click to cycle)`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sand bg-white text-ink-muted shadow-xs transition-colors hover:border-sand-strong hover:text-ink cursor-pointer"
          >
            {settings.theme === 'dark' ? (
              <MoonIcon className="h-4 w-4 text-sage" />
            ) : settings.theme === 'system' ? (
              <MonitorIcon className="h-4 w-4 text-sage" />
            ) : (
              <SunIcon className="h-4 w-4 text-apricot" />
            )}
          </button>

          {pathname !== '/recipes' && (
            <Link to="/recipes" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm">
                <SparklesIcon className="h-3.5 w-3.5" />
                <span>Generate Recipes</span>
              </Button>
            </Link>
          )}

          <Link
            to="/settings"
            aria-label="Open profile and settings"
            className="flex items-center gap-2.5 rounded-full border border-sand bg-white py-1 pr-1 pl-1 sm:pr-3 shadow-xs transition-colors hover:border-sand-strong hover:bg-cream-dark/50 focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
          >
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name}
                className="h-7 w-7 rounded-full border border-sand/60 object-cover"
              />
            ) : (
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage-light text-[11px] font-bold text-sage-dark"
                aria-hidden="true"
              >
                {initials}
              </span>
            )}
            <span className="hidden max-w-[130px] truncate text-xs font-semibold text-ink sm:block">
              {profile.name}
            </span>
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
