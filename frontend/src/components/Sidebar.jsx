import { Link, NavLink, useNavigate } from 'react-router-dom'
import { setLocalPreviewAccess } from '../services/authService'
import { SIDEBAR_NAV_SECTIONS } from '../utilities/navigation'
import {
  ChevronLeftIcon,
  CloseIcon,
  LogOutIcon,
  NavIcon,
  YumAiWordmark,
} from './Icons'

function getSidebarLinkClass({ isActive }, isCollapsed) {
  return [
    'group relative flex items-center rounded-xl text-[13.5px] font-medium transition-all duration-150',
    'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20',
    isCollapsed ? 'justify-center px-2.5 py-2.5' : 'gap-3 px-3.5 py-2.5',
    isActive
      ? 'bg-sage-light text-sage-dark font-semibold'
      : 'text-ink-muted hover:bg-cream-dark hover:text-ink',
  ].join(' ')
}

/**
 * Redesigned YumAi collapsible left sidebar.
 * - Desktop (lg+): sticky collapsible rail.
 * - Tablet/Mobile (<lg): slide-in drawer with backdrop.
 */
function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const navigate = useNavigate()

  function handleExitToLogin() {
    setLocalPreviewAccess(false)
    if (isMobileOpen) onCloseMobile()
    navigate('/login')
  }

  const sidebarContent = (isMobileDrawer = false) => {
    const collapsed = !isMobileDrawer && isCollapsed

    return (
      <div className="flex h-full flex-col bg-white">
        {/* YumAi brand header */}
        <div
          className={[
            'flex h-16 shrink-0 items-center border-b border-sand/80',
            collapsed ? 'justify-center px-3' : 'justify-between px-5',
          ].join(' ')}
        >
          <Link
            to="/"
            onClick={isMobileDrawer ? onCloseMobile : undefined}
            className="flex min-w-0 items-center rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
            aria-label="YumAi home"
          >
            <YumAiWordmark compact={collapsed} />
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-cream text-ink hover:bg-cream-dark cursor-pointer"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation sections */}
        <nav
          aria-label={isMobileDrawer ? 'Mobile sidebar navigation' : 'Sidebar navigation'}
          className="flex-1 overflow-y-auto px-3 py-4"
        >
          <div className="space-y-5">
            {SIDEBAR_NAV_SECTIONS.map((section) => (
              <div key={section.id}>
                {!collapsed && (
                  <p className="mb-1.5 px-3.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                    {section.label}
                  </p>
                )}

                <ul className="space-y-0.5">
                  {section.items.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        to={item.path}
                        end={Boolean(item.end)}
                        onClick={isMobileDrawer ? onCloseMobile : undefined}
                        title={collapsed ? item.label : undefined}
                        className={(state) => getSidebarLinkClass(state, collapsed)}
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && !collapsed && (
                              <span
                                aria-hidden="true"
                                className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-sage"
                              />
                            )}
                            <NavIcon
                              name={item.icon}
                              className={[
                                'h-[18px] w-[18px] shrink-0 transition-colors',
                                isActive
                                  ? 'text-sage'
                                  : 'text-ink-subtle group-hover:text-ink',
                              ].join(' ')}
                            />
                            {!collapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        {/* Bottom footer actions */}
        <div className="shrink-0 space-y-2 border-t border-sand/80 p-3">
          {!collapsed && (
            <div className="rounded-2xl border border-sand bg-cream-dark/65 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-sage-dark">Pantry-first AI</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                Keep My Ingredients updated for instant Ready to Cook matches.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleExitToLogin}
            title={collapsed ? 'Welcome / Login' : undefined}
            className={[
              'flex w-full items-center rounded-xl border border-sand bg-cream/60 py-2 text-xs font-medium text-ink-muted',
              'transition-colors hover:border-sand-strong hover:bg-cream-dark hover:text-ink cursor-pointer',
              collapsed ? 'justify-center px-2' : 'gap-2 px-3',
            ].join(' ')}
          >
            <LogOutIcon className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span>Welcome / Sign In</span>}
          </button>

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={[
                'flex w-full items-center rounded-xl border border-sand bg-white py-2 text-xs font-medium text-ink-muted',
                'transition-colors hover:bg-cream-dark hover:text-ink cursor-pointer',
                collapsed ? 'justify-center px-2' : 'justify-between px-3',
              ].join(' ')}
            >
              {!collapsed && <span>Collapse</span>}
              <ChevronLeftIcon
                className={[
                  'h-4 w-4 transition-transform duration-200',
                  collapsed ? 'rotate-180' : '',
                ].join(' ')}
              />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <aside
        className={[
          'hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0',
          'border-r border-sand bg-white transition-[width] duration-200 ease-in-out',
          isCollapsed ? 'lg:w-[74px]' : 'lg:w-64',
        ].join(' ')}
      >
        {sidebarContent(false)}
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-ink/40 backdrop-blur-[2px]"
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-68 max-w-[84vw] flex-col border-r border-sand bg-white shadow-[var(--shadow-modal)]">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}

export default Sidebar
