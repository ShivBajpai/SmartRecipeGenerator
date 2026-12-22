import { Link, NavLink } from 'react-router-dom'
import { SIDEBAR_NAV_SECTIONS } from '../utilities/navigation'
import { BrandMark, ChevronLeftIcon, CloseIcon, NavIcon } from './Icons'

function getSidebarLinkClass({ isActive }, isCollapsed) {
  return [
    'group relative flex items-center rounded-xl text-[13.5px] font-medium transition-all duration-150',
    'focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20',
    isCollapsed ? 'justify-center px-2.5 py-2.5' : 'gap-3 px-3.5 py-2.5',
    isActive
      ? 'bg-sage-light text-sage-dark font-semibold'
      : 'text-ink-muted hover:bg-cream hover:text-ink',
  ].join(' ')
}

/**
 * Responsive left navigation sidebar.
 * - On desktop (lg+): sticky sidebar that collapses smoothly to an icon rail.
 * - On tablet/mobile (<lg): slide-in drawer with backdrop overlay.
 */
function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
}) {
  const sidebarContent = (isMobileDrawer = false) => {
    const collapsed = !isMobileDrawer && isCollapsed

    return (
      <div className="flex h-full flex-col bg-white">
        {/* Sidebar brand header */}
        <div
          className={[
            'flex h-16 shrink-0 items-center border-b border-sand/75',
            collapsed ? 'justify-center px-3' : 'justify-between px-5',
          ].join(' ')}
        >
          <Link
            to="/"
            onClick={isMobileDrawer ? onCloseMobile : undefined}
            className="flex min-w-0 items-center gap-2.5 rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/20"
          >
            <BrandMark className="h-8 w-8 shrink-0" />
            {!collapsed && (
              <div className="min-w-0 leading-none">
                <span className="block truncate font-display text-[17px] font-bold tracking-tight text-ink">
                  Smart Recipe
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
                  Generator
                </span>
              </div>
            )}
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
                  <p className="mb-1.5 px-3.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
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
                                  ? 'text-sage-dark'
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

        {/* Bottom footer / collapse control */}
        <div className="shrink-0 border-t border-sand/75 p-3">
          {!collapsed && (
            <div className="mb-2.5 rounded-xl border border-sand/80 bg-cream/75 px-3.5 py-2.5">
              <p className="text-[11px] font-semibold text-sage-dark">Kitchen Tip</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-muted">
                Keep pantry items updated for better recipe matches once AI search connects.
              </p>
            </div>
          )}

          {!isMobileDrawer && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={[
                'flex w-full items-center rounded-xl border border-sand bg-white py-2 text-xs font-medium text-ink-muted',
                'transition-colors hover:bg-cream hover:text-ink cursor-pointer',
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
      {/* Desktop docked sidebar */}
      <aside
        className={[
          'hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0',
          'border-r border-sand/80 bg-white transition-[width] duration-200 ease-in-out',
          isCollapsed ? 'lg:w-[74px]' : 'lg:w-60',
        ].join(' ')}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile & tablet drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-ink/35 backdrop-blur-[2px]"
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
