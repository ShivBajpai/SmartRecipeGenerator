import { useToggle } from '../hooks/useToggle'
import Navbar from './Navbar'
import Sidebar from './Sidebar'

/**
 * Main application shell combining the responsive left sidebar,
 * sticky top header, balanced content container, and footer.
 */
function Layout({ children }) {
  const mobileMenu = useToggle(false)
  const sidebarCollapse = useToggle(false)

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-cream text-ink">
      <Sidebar
        isCollapsed={sidebarCollapse.isOpen}
        onToggleCollapse={sidebarCollapse.toggle}
        isMobileOpen={mobileMenu.isOpen}
        onCloseMobile={mobileMenu.close}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMobileMenu={mobileMenu.open} />

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-sand/70 bg-cream-dark/35">
          <div className="mx-auto flex w-full max-w-[1180px] flex-col items-center justify-between gap-1.5 px-4 py-4 text-xs text-ink-subtle sm:flex-row sm:px-6 lg:px-8">
            <p>
              <span className="font-semibold text-ink-muted">Smart Recipe Generator</span> ·
              College Project Frontend
            </p>
            <p>Built with React, Vite &amp; Tailwind CSS</p>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default Layout
