import { Link, useLocation } from 'react-router-dom'
import { ALL_NAV_ITEMS } from '../utilities/navigation'
import { SAMPLE_USER_PROFILE } from '../utilities/sampleDashboardData'
import Button from './Button'
import { BrandMark, MenuIcon, SparklesIcon } from './Icons'

/**
 * Refined sticky top header with mobile menu trigger, project identity,
 * current page breadcrumb, quick Generate Recipe action, and profile avatar.
 * Top application header with project logo/name, mobile menu trigger,
 * active page label, quick Generate Recipe button, and profile avatar placeholder.
 */
function Navbar({ onOpenMobileMenu }) {
  const { pathname } = useLocation()
  const activeNavItem =
    ALL_NAV_ITEMS.find((item) =>
      item.end ? pathname === item.path : pathname.startsWith(item.path),
    ) || null

  const currentPageTitle = activeNavItem ? activeNavItem.pageTitle : 'Page Not Found'

  return (
    <header className="sticky top-0 z-30 border-b border-sand/75 bg-cream/85 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: menu trigger (mobile/tablet) + project name / active breadcrumb */}
    <header className="sticky top-0 z-30 border-b border-sand/80 bg-cream/90 backdrop-blur-md">
      <div className="flex h-[72px] w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: menu trigger (mobile/tablet) + project name / current page */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-xs hover:bg-cream-dark lg:hidden cursor-pointer"
          >
            <MenuIcon className="h-[18px] w-[18px]" />
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sand bg-white text-ink shadow-sm hover:bg-cream-dark lg:hidden cursor-pointer"
          >
            <MenuIcon className="h-5 w-5" />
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
            className="flex min-w-0 items-center gap-2.5 lg:hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/30 rounded-xl"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-bold text-ink sm:text-lg">
                Smart Recipe Generator
              </span>
            </div>
          </Link>

          {/* Desktop header title + project context */}
          <div className="hidden min-w-0 lg:block">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
              <span className="truncate">Smart Recipe Generator</span>
              <span aria-hidden="true" className="text-sand">
                /
              </span>
              <span className="font-semibold text-sage-dark">{currentPageTitle}</span>
            </div>
            <p className="truncate font-display text-xl font-bold leading-tight text-ink">
              {currentPageTitle}
            </p>
          </div>
        </div>

        {/* Right: quick action + profile avatar placeholder */}
        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          {pathname !== '/recipes' && (
            <Link to="/recipes" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm">
                <span className="inline-flex items-center gap-1.5">
                  <SparklesIcon className="h-4 w-4" />
                  <span>Generate Recipe</span>
                </span>
              </Button>
            </Link>
          )}

          <Link
            to="/settings"
            aria-label="Open profile and settings"
            className="flex items-center gap-2.5 rounded-full border border-sand bg-white py-1 pr-1 pl-1 sm:pr-3 shadow-xs transition-colors hover:border-sand-strong hover:bg-cream/60 focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sage-light text-[11px] font-bold text-sage-dark"
            className="flex items-center gap-2.5 rounded-full border border-sand bg-white p-1 pr-1 sm:pr-3.5 shadow-sm transition-colors hover:border-sage/40 hover:bg-cream-dark/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/30"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sage-light text-xs font-bold text-sage-dark"
              aria-hidden="true"
            >
              {SAMPLE_USER_PROFILE.initials}
            </span>
            <span className="hidden text-xs font-semibold text-ink sm:block">
              {SAMPLE_USER_PROFILE.name}
            </span>
            <div className="hidden text-left leading-tight sm:block">
              <span className="block text-xs font-semibold text-ink">
                {SAMPLE_USER_PROFILE.name}
              </span>
              <span className="block text-[10px] font-medium text-ink-muted">
                {SAMPLE_USER_PROFILE.role}
              </span>
            </div>
          </Link>
        </div>
      </div>
    </header>
  )
}

export default Navbar
