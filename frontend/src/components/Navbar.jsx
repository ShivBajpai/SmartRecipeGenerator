import { Link, useLocation } from 'react-router-dom'
import { useUserProfile } from '../hooks/useUserProfile'
import { ALL_NAV_ITEMS } from '../utilities/navigation'
import Button from './Button'
import { BrandMark, MenuIcon, SparklesIcon } from './Icons'

/**
 * Refined sticky top header with mobile menu trigger, project identity,
 * current page breadcrumb, quick Generate Recipe action, and profile avatar.
 */
function Navbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const { profile, initials } = useUserProfile()
  const activeNavItem =
    ALL_NAV_ITEMS.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path),
    ) || null

  const currentPageTitle = activeNavItem ? activeNavItem.pageTitle : 'Page Not Found'

  return (
    <header className="sticky top-0 z-30 border-b border-sand/75 bg-cream/85 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: menu trigger (mobile/tablet) + project name / active breadcrumb */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs hover:bg-cream-dark lg:hidden cursor-pointer"
          >
            <MenuIcon className="h-[18px] w-[18px]" />
          </button>

          {/* Compact logo visible on smaller screens where sidebar is hidden */}
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 lg:hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20 rounded-xl"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="truncate font-display text-[17px] font-bold text-ink">
              Smart Recipe Generator
            </span>
          </Link>

          {/* Desktop subtle breadcrumb */}
          <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
            <span className="text-ink-subtle">Smart Recipe Generator</span>
            <span aria-hidden="true" className="text-sand-strong">
              /
            </span>
            <span className="truncate font-semibold text-ink">{currentPageTitle}</span>
          </div>
        </div>

        {/* Right: quick action + profile avatar */}
        <div className="flex shrink-0 items-center gap-2.5">
          {pathname !== '/recipes' && (
            <Link to="/recipes" className="hidden sm:inline-flex">
              <Button variant="secondary" size="sm">
                <SparklesIcon className="h-4 w-4" />
                <span>Generate Recipe</span>
              </Button>
            </Link>
          )}

          <Link
            to="/settings"
            aria-label="Open profile and settings"
            className="flex items-center gap-2.5 rounded-full border border-sand bg-white py-1 pr-1 pl-1 sm:pr-3 shadow-xs transition-colors hover:border-sand-strong hover:bg-cream/60 focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
          >
            {profile.avatarDataUrl ? (
              <img
                src={profile.avatarDataUrl}
                alt={profile.name}
                className="h-7 w-7 rounded-full object-cover border border-sand/60"
              />
            ) : (
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage-light text-[11px] font-bold text-sage-dark"
                aria-hidden="true"
              >
                {initials}
              </span>
            )}
            <span className="hidden max-w-[140px] truncate text-xs font-semibold text-ink sm:block">
              {profile.name}
            </span>
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
