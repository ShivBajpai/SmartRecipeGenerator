import Navbar from './Navbar'

/**
 * Shared layout wrapper so every page gets the same header,
 * spacing, responsive container, and footer.
 */
function Layout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {children}
      </main>

      <footer className="border-t border-sand/80 bg-cream-dark/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-sm text-ink-muted sm:flex-row sm:px-6">
          <p>
            <span className="font-semibold text-ink">Smart Recipe Generator</span> — Frontend
            Workspace
          </p>
          <p>Built with React, Vite, JavaScript &amp; Tailwind CSS</p>
        </div>
      </footer>
    </div>
  )
}

export default Layout
