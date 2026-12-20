import { Link, NavLink } from 'react-router-dom'
import { useToggle } from '../hooks/useToggle'
import { MODULES } from '../utilities/navigation'

/**
 * Simple inline brand icon matching our sage green & soft orange palette.
 */
function BrandMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className="h-9 w-9 shrink-0"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="18" fill="#58785F" />
      <path d="M18 35h28c0 9-6.2 15-14 15s-14-6-14-15Z" fill="#FBF7F0" />
      <path d="M32 30c0-7 5-13 12-13 0 7-5 13-12 13Z" fill="#E8844C" />
      <path d="M32 30c0-6-4-11-10-11 0 6 4 11 10 11Z" fill="#DCE9DD" />
      <rect x="16" y="32" width="32" height="4" rx="2" fill="#FBF7F0" />
    </svg>
  )
}

function getNavLinkClass({ isActive }) {
  return [
    'rounded-xl px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
    isActive
      ? 'bg-sage text-white shadow-sm'
      : 'text-ink-muted hover:bg-cream-dark hover:text-ink',
  ].join(' ')
}

function Navbar() {
  const { isOpen, toggle, close } = useToggle(false)

  return (
    <header className="sticky top-0 z-30 border-b border-sand/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          onClick={close}
          className="flex items-center gap-2.5 text-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/30 rounded-xl"
        >
          <BrandMark />
          <div className="leading-tight">
            <span className="block font-display text-lg font-bold tracking-tight text-ink">
              Smart Recipe
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-sage">
              Generator
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" end className={getNavLinkClass}>
            Home
          </NavLink>
          {MODULES.map((module) => (
            <NavLink key={module.id} to={module.path} className={getNavLinkClass}>
              {module.navLabel}
            </NavLink>
          ))}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-menu"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sand bg-white text-ink hover:bg-cream-dark lg:hidden cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
          >
            {isOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {isOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="border-t border-sand/80 bg-cream px-4 py-3 lg:hidden"
        >
          <div className="mx-auto grid max-w-6xl gap-1 sm:grid-cols-2">
            <NavLink to="/" end onClick={close} className={getNavLinkClass}>
              Home
            </NavLink>
            {MODULES.map((module) => (
              <NavLink
                key={module.id}
                to={module.path}
                onClick={close}
                className={getNavLinkClass}
              >
                {module.number}. {module.navLabel}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  )
}

export default Navbar
