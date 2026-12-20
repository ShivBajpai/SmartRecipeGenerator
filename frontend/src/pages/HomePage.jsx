import { Link } from 'react-router-dom'
import Button from '../components/Button'
import { MODULES } from '../utilities/navigation'

/**
 * Landing page giving an overview of the six Smart Recipe Generator modules.
 */
function HomePage() {
  return (
    <div className="space-y-12">
      {/* Hero section */}
      <section className="rounded-3xl border border-sand bg-white p-7 shadow-sm sm:p-12">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-sage/20 bg-sage-light px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sage-dark">
            <span className="h-2 w-2 rounded-full bg-sage" />
            Smart Kitchen Companion
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            Turn what&apos;s in your kitchen into{' '}
            <span className="text-sage">thoughtful meals</span>.
          </h1>

          <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
            Welcome to the frontend workspace for{' '}
            <strong className="font-semibold text-ink">Smart Recipe Generator</strong>.
            All six modules are scaffolded with clean routing and reusable UI components,
            ready to be built and connected to your team&apos;s backend.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/ingredients">
              <Button variant="primary" size="lg">
                Start with Ingredients
              </Button>
            </Link>
            <Link to="/recipes">
              <Button variant="secondary" size="lg">
                Explore Recipe Generator
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Six module cards */}
      <section aria-labelledby="modules-heading">
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="modules-heading" className="text-2xl font-bold text-ink sm:text-3xl">
              Application Modules
            </h2>
            <p className="mt-1 text-sm text-ink-muted sm:text-base">
              Select any module below to open its placeholder workspace.
            </p>
          </div>
          <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            6 Core Modules
          </span>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((module) => {
            const isSage = module.accent === 'sage'
            const numberClass = isSage
              ? 'bg-sage-light text-sage-dark'
              : 'bg-apricot-light text-apricot-dark'
            const linkHoverClass = isSage
              ? 'group-hover:text-sage-dark'
              : 'group-hover:text-apricot-dark'

            return (
              <Link
                key={module.id}
                to={module.path}
                className="group flex h-full flex-col rounded-2xl border border-sand bg-white p-6 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-sage/40 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-sage/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold ${numberClass}`}
                  >
                    {module.number}
                  </span>
                  <span className="rounded-full bg-cream-dark px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    Ready to build
                  </span>
                </div>

                <h3
                  className={`mt-4 text-xl font-bold text-ink transition-colors ${linkHoverClass}`}
                >
                  {module.title}
                </h3>

                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                  {module.summary}
                </p>

                <span
                  className={`mt-5 inline-flex items-center gap-1.5 text-sm font-semibold ${
                    isSage ? 'text-sage' : 'text-apricot-dark'
                  }`}
                >
                  Open module
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover:translate-x-1"
                  >
                    &rarr;
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default HomePage
